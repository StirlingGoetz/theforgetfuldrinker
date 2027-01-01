#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { isDeepStrictEqual } from "node:util";
import { lstat, mkdtemp, readFile, readdir, realpath, rmdir, unlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { PassThrough } from "node:stream";
import { fileURLToPath, pathToFileURL } from "node:url";
import { readinessIdentity } from "../implementation-loop-preflight.mjs";
import { frozenRoutes, leafRoutes, releaseSafeguardsPath, releaseSafeguardsPin, rootRoute, runCanary,
	storyRoute, verifyNativeChain } from "./codex-loop-canary.mjs";
import { selectCodexLoopCatalog } from "./codex-loop-catalog.mjs";
import { runRootTurn } from "./codex-loop-product.mjs";
import { verifyConfig, verifyExecutable, verifyScopedList } from "./codex-loop-stdio.mjs";
import { demand, listModels, nativeIdPattern, NativeShutdownError, readTypedCatalog, sha256, withCodexStdio } from "./codex-loop-transport.mjs";

const project = fileURLToPath(new URL("../../", import.meta.url));
const uid = process.getuid?.();
const version = "0.180.0";
const releaseCommit = "cc8ab2ea5654c15673ca3095fee461c88429a0c3";
const boundFiles = [".codex/config.toml", "AGENTS.md", ".devcontainer/tools/codex-0.180.0-review.json",
	".devcontainer/tools/codex-0.180.0-admission.json", ".devcontainer/tools/verify-codex-install.mjs", "scripts/implementation-loop-preflight.mjs",
	"catalog", "stdio", "transport", "canary", "launch", "product",
].map((path) => path.includes("/") || path === "AGENTS.md" ? path : "scripts/dev/codex-loop-" + path + ".mjs");
const selectedSlugs = [...new Set(frozenRoutes.map(({ model }) => model))].sort();
const changes = selectedSlugs.map((slug) => ({ slug, field: "multi_agent_version", from: "v2", to: "v1" }));
const agentKeys = new Set(["enabled", "max_depth", "max_concurrent_threads_per_session"]);
const catalogSources = "same verified native binary: debug models typed current-or-cache/fallback snapshot, corroborated by complete ordinary model/list";

function canonicalJson(value) {
	return JSON.stringify(value, (_, item) => item && typeof item === "object" && !Array.isArray(item)
		? Object.fromEntries(Object.entries(item).sort(([left], [right]) => left < right ? -1 : Number(left > right)))
		: item);
}

function git(cwd, ...args) {
	const child = spawnSync("git", args, { cwd, encoding: "utf8", timeout: 10_000, maxBuffer: 512 * 1024,
		env: { ...process.env, GIT_OPTIONAL_LOCKS: "0", GIT_TERMINAL_PROMPT: "0" } });
	demand(child.status === 0, "Could not verify Git project identity");
	return child.stdout;
}

const gitValue = (cwd, ...args) => git(cwd, ...args).trim();

export async function verifyPrimaryResidue(cwd, rawStatus, preserved, uid) {
	demand(Array.isArray(preserved) && preserved.length <= 16, "Invalid approved primary residue inventory");
	const actual = [];
	for (const item of rawStatus.split("\0").filter(Boolean)) {
		const status = item.slice(0, 2);
		const path = item.slice(3);
		const absolute = join(cwd, path);
		if (status === " D" && path === ".agents") {
			const installed = await lstat(absolute);
			demand(installed.isDirectory() && installed.uid === uid && await realpath(absolute) === absolute,
				"Expected owner-installed BMAD skill directory");
			actual.push({ path, status, sha256: null });
			continue;
		}
		demand([" M", "??"].includes(status) &&
			/^_bmad-output\/implementation-artifacts\/[a-z0-9][a-z0-9-]*\.md$/u.test(path),
		"Primary checkout contains unapproved changes outside the implementation notes");
		demand(await realpath(absolute) === absolute, "Approved primary note is not a regular in-project path");
		actual.push({ path, status, sha256: sha256(await boundedFile(absolute, 1024 * 1024)) });
	}
	const byPath = (left, right) => left.path.localeCompare(right.path, "en");
	demand(isDeepStrictEqual(actual.sort(byPath), [...preserved].sort(byPath)),
	"Primary checkout changes differ from the exact approved preserved paths and bytes");
	return actual;
}

async function sourceState(cwd, preserved, checkMainTip) {
	demand(cwd === resolve(project) && cwd === gitValue(cwd, "rev-parse", "--show-toplevel"), "Launcher must run from its exact Project 015 checkout");
	const common = gitValue(cwd, "rev-parse", "--path-format=absolute", "--git-common-dir");
	const primary = dirname(common);
	const primaryControl = cwd === primary;
	demand(common === join(primary, ".git") && (primaryControl || dirname(cwd) === join(primary, ".worktrees")),
		"Launcher requires the primary checkout or a dedicated Project 015 worktree");
	const head = gitValue(cwd, "rev-parse", "HEAD");
	const tree = gitValue(cwd, "rev-parse", "HEAD^{tree}");
	const status = git(cwd, "status", "--porcelain=v1", "-z", "--untracked-files=all");
	if (primaryControl) {
		demand(gitValue(cwd, "symbolic-ref", "--short", "HEAD") === "main" &&
			(!checkMainTip || head === gitValue(cwd, "rev-parse", "refs/remotes/origin/main")),
		"Primary control checkout is not synchronized to the reviewed main tip");
		await verifyPrimaryResidue(cwd, status, preserved, uid);
	} else {
		demand(!status && !preserved?.length, "Candidate checkout is not clean");
	}
	for (const file of boundFiles) {
		demand(gitValue(cwd, "rev-parse", head + ":" + file) === gitValue(cwd, "hash-object", "--no-filters", "--", file),
			"Actual launcher source differs from the candidate blob: " + file);
	}
	const releaseSafeguardsSha256 = await readReleaseSafeguards(releaseSafeguardsPath);
	return { cwd, head, tree, primaryControl, preserved, releaseSafeguardsSha256 };
}

function equivalentPrimaryInputs(older, current) {
	if (!older?.primaryControl || !current.primaryControl || older.cwd !== current.cwd ||
		!/^[a-f0-9]{40}$/u.test(older.head) || !/^[a-f0-9]{40}$/u.test(older.tree)) return false;
	const omitRevision = ({ head: _head, tree: _tree, ...rest }) => rest;
	if (!isDeepStrictEqual(omitRevision(older), omitRevision(current))) return false;
	const ancestry = spawnSync("git", ["merge-base", "--is-ancestor", older.head, current.head], {
		cwd: current.cwd, timeout: 10_000, stdio: "ignore",
	});
	return ancestry.status === 0 && gitValue(current.cwd, "rev-parse", older.head + "^{tree}") === older.tree;
}

async function boundedFile(path, limit, privateFile = false) {
	const stat = await lstat(path);
	demand(stat.isFile() && stat.size > 0 && stat.size <= limit &&
		(!privateFile || (stat.uid === uid && (stat.mode & 0o777) === 0o600 && stat.nlink === 1)),
	"Expected a bounded " + (privateFile ? "owner-private " : "") + "file");
	const bytes = await readFile(path);
	demand(bytes.length === stat.size && bytes.length <= limit, "Bound file changed while being read");
	return bytes;
}

export async function readReleaseSafeguards(path) {
	const stat = await lstat(path).catch((error) => {
		if (error.code !== "ENOENT") throw error;
		return null;
	});
	if (!stat) return null;
	demand(stat.isFile() && await realpath(path) === path, "Expected a canonical release safeguards file");
	const digest = sha256(await boundedFile(path, 16 * 1024, true));
	demand(digest === releaseSafeguardsPin, "Unreviewed Play release safeguards fingerprint");
	return digest;
}

const reviewedReleaseSha256 = "bc309204a56a27d6d713b2aa4781a1b150fcc4d0952d754b032ba9e9317bce50";
const releaseAgeMs = 7 * 86_400_000;

// Accept UTC records with whole seconds, milliseconds, or zero-padded microseconds.
function utcMilliseconds(value) {
	if (typeof value !== "string") return NaN;
	const iso = value.replace(/\+00:00$/u, "Z").replace(/(\.\d{3})000Z$/u, "$1Z").replace(/(:\d{2})Z$/u, "$1.000Z");
	const time = Date.parse(iso);
	return Number.isSafeInteger(time) && new Date(time).toISOString() === iso ? time : NaN;
}

// Pure policy evaluation keeps cutoff boundary tests independent of the machine clock.
// Only verifySourceAdmission admits a runtime, using the current time and the pinned review bytes.
export function checkReleaseWindow(packages, approval, now) {
	const published = new Map(packages.map((tuple) => [tuple.version, utcMilliseconds(tuple.published)]));
	const cutoff = Math.max(...published.values()) + releaseAgeMs;
	const early = Object.hasOwn(approval, "preCutoffReview");
	demand(early !== Object.hasOwn(approval, "postCutoffRefresh"), "Expected exactly one Codex release review");
	const refresh = early ? approval.preCutoffReview : approval.postCutoffRefresh;
	const checkedAt = utcMilliseconds(refresh?.checkedAt);
	const tuples = refresh?.exactTuples;
	demand(Number.isSafeInteger(now) && checkedAt <= now && refresh?.sourceCommit === releaseCommit &&
		utcMilliseconds(refresh.completeClosureEligibleAt) === cutoff &&
		packages.length === 7 && published.size === 7 && Array.isArray(tuples) && tuples.length === 7 &&
		new Set(tuples.map((tuple) => tuple?.version)).size === 7 &&
		tuples.every((tuple) => tuple?.verifiedRegistrySignatures === 2 && tuple.verifiedAttestations === 2 &&
			tuple.observedAgeMilliseconds === checkedAt - published.get(tuple.version) &&
			tuple.observedAgeMilliseconds >= (early ? 0 : releaseAgeMs)),
	"Codex requires seven exact verified package ages from its reviewed release");

	const exception = approval.decision?.releaseAgeException;
	if (!early) {
		demand(checkedAt >= cutoff && (exception === undefined || exception === false),
			"Post-cutoff Codex refresh requires seven full days without an exception");
		return;
	}
	demand(now < cutoff, "Codex 0.180.0 release-age exception expired. Refresh signatures, attestations and ages for all seven packages and record postCutoffRefresh.");
	demand(checkedAt === Date.parse("2026-12-29T22:30:05.299Z") && isDeepStrictEqual(exception, {
		authority: "owner-approved",
		scope: "@openai/codex@0.180.0 and its six reviewed optional platform packages",
		reviewSha256: reviewedReleaseSha256,
		expiresAt: new Date(cutoff).toISOString(),
	}), "Missing exact owner-approved Codex 0.180.0 release-age exception");
	demand(approval.decision.liveActivationApproved === true, "Codex early admission requires explicit live activation approval");
	const receipt = approval.compatibilityReceipt;
	demand(receipt?.mode === "ephemeral read-only exec" && receipt.platform === "linux-x64" &&
		receipt.model === "gpt-6-astra" && receipt.reasoningEffort === "xhigh" &&
		receipt.command === "sha256sum nonce.txt" && receipt.commandsCompleted === 1 && receipt.commandMatched === true &&
		receipt.otherToolCount === 0 && receipt.replyMatched === true && receipt.turnCompleted === true &&
		receipt.exit === 0 && receipt.temporaryWorkspaceRemoved === true,
	"Codex early admission requires a successful exact compatibility probe");
}

export function verifySourceAdmission(review, admission) {
	const reviewName = "codex-" + version + "-review.json";
	const record = JSON.parse(review);
	const approval = JSON.parse(admission);
	demand(process.platform === "linux" && process.arch === "x64" && record.version === version && approval.version === version &&
		record.sourceRelease.sourceCommit === releaseCommit && sha256(review) === reviewedReleaseSha256 &&
		approval.decision?.preparationStatus === "ADMITTED for Project 015 source preparation" &&
		approval.artifactReview?.path === reviewName && approval.artifactReview.sha256 === reviewedReleaseSha256 &&
		approval.compatibilityReceipt?.status === "PASS", "Codex release is missing its exact reviewed source admission");
	checkReleaseWindow(record.packages, approval, Date.now());
	const { binarySha256: nativeSha256, launcherSha256: packageLauncherSha256 } = approval.compatibilityReceipt;
	demand(record.packages.find((tuple) => tuple.version === version + "-linux-x64")?.archive?.launcherOrExecutable?.sha256 === nativeSha256 &&
		record.packages.find((tuple) => tuple.version === version)?.archive?.launcherOrExecutable?.sha256 === packageLauncherSha256,
		"Runtime and launcher identities disagree with admitted archive bytes");
	return { nativeSha256, packageLauncherSha256 };
}

async function reviewedRuntime(cwd, signal) {
	const artifact = join(cwd, ".devcontainer/tools");
	const reviewName = "codex-" + version + "-review.json";
	const review = await boundedFile(join(artifact, reviewName), 192 * 1024);
	const admission = await boundedFile(join(artifact, "codex-" + version + "-admission.json"), 32 * 1024);
	const { nativeSha256, packageLauncherSha256 } = verifySourceAdmission(review, admission);
	const checked = spawnSync(process.execPath, [join(artifact, "verify-codex-install.mjs"), version,
		"/home/node/.local/share/pnpm/bin/codex", "--paths"], { cwd, encoding: "utf8", timeout: 15_000, maxBuffer: 16_384 });
	demand(checked.status === 0, "Installed pnpm launcher and native package differ from the admitted release");
	const { executable, packageLauncher } = JSON.parse(checked.stdout);
	await verifyExecutable(executable, nativeSha256, signal);
	demand(await realpath(packageLauncher) === packageLauncher &&
		sha256(await boundedFile(packageLauncher, 1024 * 1024)) === packageLauncherSha256, "Reviewed package launcher bytes changed");
	return { releaseCommit, executable, nativeSha256, packageLauncher, packageLauncherSha256,
		reviewSha256: sha256(review), admissionSha256: sha256(admission) };
}

export function effectiveIdentity(result, cwd, selector) {
	const config = result?.config;
	demand(config && config.agents && result.origins, "Missing effective native configuration");
	if (selector) verifyConfig(result, cwd, selector);
	else demand(config.model_catalog_json === null, "Ordinary discovery already has a catalog override");
	for (const [key, value] of Object.entries(config.agents)) {
		demand(agentKeys.has(key) || value === null, "An effective agent override can change native routing or role");
	}
	for (const key of ["mcp_servers", "plugins"]) {
		demand(config[key] && Object.keys(config[key]).length === 0, "Unqualified configured " + key + " were detected");
	}
	demand(config.features?.apps === false && result.origins["features.apps"]?.name?.type === "sessionFlags" &&
		config.features?.codex_apps_mcp_2026_07_28 === false && config.features?.remote_control === false &&
		config.orchestrator === null && config.openai_base_url === null &&
		config.chatgpt_base_url === "https://chatgpt.com/backend-api/" &&
		(config.model_provider == null || config.model_provider === "openai"),
	"Effective native provider or tool registration differs from the qualified configuration");
	return sha256(canonicalJson({ ...config, model_catalog_json: null }));
}

async function verifyRoleDirectories(directories) {
	for (const directory of directories) {
		let stat;
		try {
			stat = await lstat(directory);
		} catch (error) {
			if (error.code === "ENOENT") continue;
			throw error;
		}
		demand(stat.isDirectory(), "Native agent role directory must be a real directory");
		const entries = await readdir(directory, { recursive: true, withFileTypes: true });
		demand(!entries.some((entry) => entry.isSymbolicLink() || entry.isFile() && entry.name.endsWith(".toml")),
			"Unqualified discovered native agent role");
	}
}

export async function verifyRoleLayers(layers) {
	demand(Array.isArray(layers) && layers.length > 0 && layers.length <= 32, "Missing native role source layers");
	const expectedLayers = ["system", "user", "project", "sessionFlags"];
	const observedLayers = new Set(layers.map((layer) => layer?.name?.type));
	demand(expectedLayers.every((type) => observedLayers.has(type)), "Incomplete native role source layers");
	// config/read also reports disabled layers. The native role loader skips them.
	const activeLayers = layers.filter(({ disabledReason }) => disabledReason == null);
	demand(["project", "sessionFlags"].every((type) => activeLayers.some((layer) => layer.name?.type === type)),
		"Missing active native role source layers");
	const directories = new Set();
	for (const { name, config } of activeLayers) {
		demand(name && config && typeof config === "object" && !Array.isArray(config) &&
			Object.keys(config.agents ?? {}).every((key) => agentKeys.has(key)),
			"Unqualified declared native agent role");
		if (name.type === "sessionFlags") continue;
		demand(["system", "user", "project"].includes(name.type), "Unsupported native role source layer");
		const path = name.type === "project" ? name.dotCodexFolder : name.file;
		demand(typeof path === "string" && path === resolve(path), "Invalid native role source path");
		directories.add(join(name.type === "project" ? path : dirname(path), "agents"));
	}
	const result = [...directories].sort();
	await verifyRoleDirectories(result);
	return result;
}

async function observeControls(connection, cwd, selector) {
	const config = await connection.request("config/read", { cwd, includeLayers: true });
	const roleDirectories = await verifyRoleLayers(config.layers);
	const roleSourcesSha256 = sha256(canonicalJson(config.layers.map(({ name, disabledReason }) => ({
		name, disabledReason: disabledReason ?? null,
	}))));
	const effectiveSha256 = effectiveIdentity(config, cwd, selector);
	return { effectiveSha256, roleDirectories, roleSourcesSha256 };
}

function sameControls(left, right) {
	return left.effectiveSha256 === right.effectiveSha256 &&
		left.roleSourcesSha256 === right.roleSourcesSha256 &&
		isDeepStrictEqual(left.roleDirectories, right.roleDirectories);
}

async function observeSession(connection, cwd, selector) {
	const controls = await observeControls(connection, cwd, selector);
	const catalog = await listModels(connection.request);
	const toolServers = await connection.request("mcpServerStatus/list", { limit: 32 });
	demand(Array.isArray(toolServers?.data) && !toolServers.data.length && toolServers.nextCursor === null,
		"Unqualified native tool servers were registered");
	const account = await connection.request("account/read", { refreshToken: false });
	demand(account?.account?.type === "chatgpt" && typeof account.account.email === "string", "Unqualified native provider account");
	return { catalog, ...controls, accountSha256: sha256(canonicalJson(account)) };
}

async function withSelector(scoped, use) {
	const directory = await mkdtemp(join(tmpdir(), "project-015-codex-loop-"));
	const selector = join(directory, "catalog.json");
	let created = false;
	let shutdownUnverified = false;
	try {
		const parent = await lstat(directory);
		demand(parent.isDirectory() && parent.uid === uid && (parent.mode & 0o777) === 0o700, "Catalog directory is not private");
		await writeFile(selector, scoped, { flag: "wx", mode: 0o600 });
		created = true;
		const initial = await lstat(selector);
		const verifySelector = async () => {
			const bytes = await boundedFile(selector, 4 * 1024 * 1024, true);
			const final = await lstat(selector);
			demand(bytes.equals(Buffer.from(scoped)) && final.ino === initial.ino && final.dev === initial.dev &&
				final.mtimeMs === initial.mtimeMs && final.ctimeMs === initial.ctimeMs,
			"Process-scoped selector changed during the owned session");
		};
		await verifySelector();
		try {
			const result = await use(selector, verifySelector);
			await verifySelector();
			return result;
		} catch (error) {
			if (error instanceof NativeShutdownError) {
				shutdownUnverified = true;
				throw new Error(error.message + "; recovery catalog retained at " + selector, { cause: error });
			}
			await verifySelector();
			throw error;
		}
	} finally {
		if (!shutdownUnverified) {
			if (created) await unlink(selector);
			await rmdir(directory);
		}
	}
}

async function withProjectSession(signal, preserved, use, observeClosure = () => {}) {
	const cwd = await realpath(process.cwd());
	const source = await sourceState(cwd, preserved, true);
	const fingerprint = readinessIdentity(cwd);
	const configHome = join(cwd, ".codex");
	demand(await realpath(configHome) === configHome && isDeepStrictEqual(await readdir(configHome), ["config.toml"]),
		"Unexpected project Codex configuration or agent definitions");
	const configSha256 = sha256(await boundedFile(join(configHome, "config.toml"), 16_384));
	const ownLauncherSha256 = sha256(await boundedFile(fileURLToPath(import.meta.url), 128 * 1024));
	const skillPath = join(cwd, ".agents/skills/bmad-build/SKILL.md");
	const skillSha256 = sha256(await boundedFile(skillPath, 64 * 1024));
	const runtime = await reviewedRuntime(cwd, signal);
	const { executable } = runtime;
	const catalogJson = await readTypedCatalog(executable, cwd, signal);
	const ordinary = await withCodexStdio({ executable, cwd, signal }, (connection) => observeSession(connection, cwd));
	const scoped = selectCodexLoopCatalog({ catalogJson, modelListJson: JSON.stringify(ordinary.catalog),
		provider: "openai", frozenRoutes });
	let departureError;
	const result = await withSelector(scoped, (selector, verifySelector) =>
		withCodexStdio({ executable, cwd, selector, signal }, async (connection) => {
			const observed = await observeSession(connection, cwd, selector);
			verifyScopedList(observed.catalog, ordinary.catalog, JSON.parse(scoped));
			demand(ordinary.accountSha256 === observed.accountSha256 && sameControls(ordinary, observed),
				"Same-launch provider account, roles or effective configuration drift");
			const binding = { ...source, ...runtime, configSha256, ownLauncherSha256,
				sourceSha256: fingerprint.sourceDigest, runtimeId: fingerprint.runtimeId, skillSha256,
				catalogSources, ordinaryCatalogSha256: sha256(catalogJson), scopedCatalogSha256: sha256(scoped),
				selectorChangesSha256: sha256(canonicalJson(changes)),
				ordinaryListSha256: sha256(canonicalJson(ordinary.catalog)), scopedListSha256: sha256(canonicalJson(observed.catalog)),
				accountSha256: observed.accountSha256, effectiveSha256: observed.effectiveSha256,
				agentDepth: 2, agentCapacity: 3, provider: "openai", mode: "v1", routes: frozenRoutes,
				registeredMcpServers: 0, accountAppsEnabled: false,
				roleSourcesSha256: observed.roleSourcesSha256,
				permission: { sandbox: source.primaryControl ? "workspace-write" : "read-only", approval: "on-request", network: false } };
			const verifyControls = async () => {
				demand(await readReleaseSafeguards(releaseSafeguardsPath) === binding.releaseSafeguardsSha256,
					"Play release safeguards changed during the native session");
				const current = await observeControls(connection, cwd, selector);
				demand(sameControls(observed, current), "Live Codex configuration or role source changed");
				await verifySelector();
			};
			const result = await use(connection, binding, skillPath, verifyControls);
			try {
				await verifyControls();
			} catch (error) {
				// Independent departure drift must not erase confirmed shutdown evidence.
				departureError = error;
			}
			return result;
		}),
	);
	observeClosure(result);
	if (departureError) throw departureError;
	await verifyRoleDirectories(ordinary.roleDirectories);
	const finalSource = await sourceState(cwd, preserved, false);
	demand((isDeepStrictEqual(finalSource, source) || equivalentPrimaryInputs(source, finalSource)) &&
		readinessIdentity(cwd).sourceDigest === fingerprint.sourceDigest &&
		sha256(await boundedFile(skillPath, 64 * 1024)) === skillSha256, "Project, launcher or BMAD skill changed while in use");
	demand(isDeepStrictEqual(await reviewedRuntime(cwd, signal), runtime),
		"Codex artifact approval or installed executable/launcher changed while in use");
	return result;
}

const validShutdownItemId = (id) => typeof id === "string" && id.length > 0 && id.length <= 256;

export async function runShutdownCanary(connection, binding, verifyControls) {
	const operations = [];
	const observe = ({ method, id, params }) => {
		demand(id == null, "Unexpected native server request during shutdown canary");
		if (method !== "item/started" && method !== "item/completed") return;
		const { item, threadId, turnId } = params;
		const { type, tool } = item;
		demand(["userMessage", "agentMessage", "reasoning"].includes(type) ||
			type === "collabAgentToolCall" && ["spawnAgent", "wait", "closeAgent"].includes(tool),
		"Unexpected native tool during shutdown canary");
		if (type === "collabAgentToolCall" && (tool === "wait" || tool === "closeAgent")) {
			const { senderThreadId, status, receiverThreadIds, agentsStates } = item;
			const itemId = validShutdownItemId(item.id) ? item.id : null;
			const receiver = Array.isArray(receiverThreadIds) && receiverThreadIds.length === 1 ? receiverThreadIds[0] : null;
			const receiverCompleted = typeof receiver === "string" && agentsStates?.[receiver]?.status === "completed";
			operations.push({ method, itemId, threadId, turnId, senderThreadId, tool, status, receiver, receiverCompleted });
		}
	};
	const spawn = JSON.stringify({
		agent_type: "default", fork_context: false, model: storyRoute.model, reasoning_effort: storyRoute.effort,
		message: "Reply READY without tools or changes.",
	});
	const prompt = "Harmless Project 015 shutdown canary. Call native multi_agent_v1.spawn_agent once with " + spawn +
		'. Call native multi_agent_v1.wait_agent with {"targets":["<returned agent ID>"],"timeout_ms":120000}. ' +
		"Substitute the actual returned ID. Call the targeted wait even if you already received a completion notification. Repeat it after a timeout. " +
		'After the wait confirms completion, call multi_agent_v1.close_agent once with {"target":"<returned agent ID>"}. ' +
		"Return DONE. Use no other tools.";
	const stdin = new PassThrough();
	const sandbox = "read-only";
	const approvalPolicy = "never";
	connection.events.on("event", observe);
	try {
		const proof = await runRootTurn(connection, binding.cwd, rootRoute, prompt, verifyControls, {
			binding, sandbox, approvalPolicy, stdin, stdout: { write() {} },
		});
		const child = proof.descendants[0];
		const matchesChild = ({ threadId, turnId, senderThreadId, receiver }) => threadId === proof.threadId &&
			senderThreadId === threadId && turnId === proof.turnId && receiver === child?.id;
		const closes = operations.filter(({ tool }) => tool === "closeAgent");
		const [beginClose, endClose] = closes;
		const wait = operations.slice(0, operations.indexOf(beginClose)).find((operation) => matchesChild(operation) &&
			operation.tool === "wait" && operation.method === "item/completed" && operation.status === "completed" &&
			operation.receiverCompleted && operation.itemId);
		const waitEvents = operations.filter(({ itemId }) => itemId === wait?.itemId);
		const [beginWait, endWait] = waitEvents;
		demand(wait && waitEvents.length === 2 && endWait === wait && matchesChild(beginWait) &&
			beginWait.tool === "wait" && beginWait.method === "item/started" && beginWait.status === "inProgress" &&
			closes.length === 2 && closes.every(matchesChild) &&
			beginClose.method === "item/started" && beginClose.status === "inProgress" &&
			endClose.method === "item/completed" && endClose.status === "completed" &&
			endClose.itemId && beginClose.itemId === endClose.itemId && wait.itemId !== endClose.itemId,
		"Native shutdown canary lacked a completed targeted wait before explicit close");
		return { ...proof, sandbox, approvalPolicy, waitItemId: wait.itemId, closeItemId: endClose.itemId };
	} finally {
		connection.events.removeListener("event", observe);
		stdin.destroy();
	}
}

export function verifyReceipt(receipt, binding) {
	demand(receipt?.schemaVersion === 2 && receipt.status === "qualified" &&
		(isDeepStrictEqual(receipt.binding, binding) || equivalentPrimaryInputs(receipt.binding, binding)) &&
		receipt.cleanup?.processGroupClear === true &&
		receipt.cleanup.scopedCatalogRemoved === true && receipt.nativeChains?.length === leafRoutes.length,
	"Native qualification receipt is missing or does not match the current project connection");
	const proof = receipt.shutdownCanary;
	const child = proof?.descendants?.[0];
	const proofIds = [proof?.threadId, proof?.turnId, child?.id, child?.lastTurnId];
	demand(proofIds.every((id) => typeof id === "string" && nativeIdPattern.test(id)) && new Set(proofIds).size === proofIds.length &&
		proof.sandbox === "read-only" && proof.approvalPolicy === "never" && proof.rootStatus === "completed" && Array.isArray(proof.descendants) && proof.descendants.length === 1 &&
		child.parentId === proof.threadId && child.depth === 1 && child.lastTurnStatus === "completed" && child.state === "closed" &&
		child.closeEvidence === "ownedCloseAndUnreadableThread" && validShutdownItemId(proof.waitItemId) &&
		validShutdownItemId(proof.closeItemId) && proof.waitItemId !== proof.closeItemId,
	"Native qualification lacks explicit shutdown proof");
	const allIds = new Set([proof.threadId, child.id]);
	for (const [index, chain] of receipt.nativeChains.entries()) {
		verifyNativeChain(chain, leafRoutes[index], binding.skillSha256);
		for (const actor of chain.actors) {
			demand(!allIds.has(actor.id), "Native qualification receipt reused a thread");
			allIds.add(actor.id);
		}
	}
}

async function main([mode, receiptPath, argument, preservedPath, ...rest]) {
	const absolute = (path) => typeof path === "string" && path === resolve(path);
	const promptPath = mode === "run" ? argument : undefined;
	demand(absolute(receiptPath) && !rest.length &&
		(mode === "run" ? absolute(promptPath) && !preservedPath
			: mode === "qualify" && (argument === undefined && preservedPath === undefined ||
				argument === "--preserve" && absolute(preservedPath))),
	"Usage: node scripts/dev/codex-loop-launch.mjs qualify /absolute/receipt.json [--preserve /absolute/approved-changes.json] | run /absolute/receipt.json /absolute/prompt.txt");
	const stop = new AbortController();
	const cancelled = () => stop.abort();
	process.once("SIGINT", cancelled);
	process.once("SIGTERM", cancelled);
	process.stdout.once("error", cancelled);
	try {
		const signal = AbortSignal.any([stop.signal, AbortSignal.timeout(mode === "qualify" ? 8 * 60_000 : 6 * 60 * 60_000)]);
		if (mode === "qualify") {
			const preserved = preservedPath ? JSON.parse(await boundedFile(preservedPath, 32 * 1024, true)) : [];
			const evidence = await withProjectSession(signal, preserved, async (connection, binding, skillPath, verifyControls) => {
				const nativeChains = [];
				for (const route of leafRoutes) {
					nativeChains.push(await runCanary(connection, binding.cwd, route, skillPath, binding.skillSha256,
						binding.permission.sandbox, verifyControls, binding.releaseSafeguardsSha256));
					process.stderr.write("Native hierarchy verified for " + route.model + "/" + route.effort + "\n");
				}
				const shutdownCanary = await runShutdownCanary(connection, binding, verifyControls);
				return { binding, nativeChains, shutdownCanary };
			});
			const receipt = { schemaVersion: 2, status: "qualified", ...evidence,
				cleanup: { processGroupClear: true, scopedCatalogRemoved: true } };
			verifyReceipt(receipt, evidence.binding);
			await writeFile(receiptPath, JSON.stringify(receipt, null, 2) + "\n", { flag: "wx", mode: 0o600 });
			console.log(JSON.stringify({ qualification: "pass",
				scope: receipt.binding.primaryControl ? "primary-workspace-write" : "candidate-read-only",
				receipt: receiptPath, head: receipt.binding.head, tree: receipt.binding.tree }));
		} else {
			const receipt = JSON.parse(await boundedFile(receiptPath, 128 * 1024, true));
			const prompt = new TextDecoder("utf-8", { fatal: true }).decode(await boundedFile(promptPath, 128 * 1024));
			const preserved = receipt?.binding?.preserved;
			demand(Array.isArray(preserved), "Missing preserved path inventory");
			await withProjectSession(signal, preserved, async (connection, binding, _skillPath, verifyControls) => {
				demand(binding.primaryControl, "Product turns require an independently qualified primary control checkout");
				verifyReceipt(receipt, binding);
				return runRootTurn(connection, binding.cwd, rootRoute, prompt, verifyControls, { binding });
			}, (closure) => console.log(JSON.stringify({
				kind: "closed", scope: "native-shutdown", ...closure, processGroupClear: true, scopedCatalogRemoved: true,
			})));
		}
	} finally {
		process.removeListener("SIGINT", cancelled);
		process.removeListener("SIGTERM", cancelled);
		process.stdout.removeListener("error", cancelled);
	}
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
	main(process.argv.slice(2)).catch((error) => {
		process.stderr.write("Project 015 Codex loop: " + error.message + "\n");
		process.exitCode = 1;
	});
}
