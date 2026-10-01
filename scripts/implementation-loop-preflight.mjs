#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

export const TASK_MODELS = {
	"implementation-task": "synthetic/syn:large:text",
	"implementation-task-primary-low": "synthetic/syn:large:text",
	"implementation-task-primary-medium": "synthetic/syn:large:text",
	"implementation-task-primary-high": "synthetic/syn:large:text",
	"implementation-task-primary-max": "synthetic/syn:large:text",
	"implementation-task-narrow-medium": "synthetic/syn:small:text",
	"implementation-task-narrow-high": "synthetic/hf:zai-org/GLM-5.3-Flash",
	"implementation-task-emergency-high": "synthetic/hf:moonshotai/Kimi-K3",
};
export const TASK_EFFORTS = {
	"implementation-task-primary-low": "low",
	"implementation-task-primary-medium": "low",
	"implementation-task-primary-high": "high",
	"implementation-task-primary-max": "xhigh",
	"implementation-task-narrow-medium": "medium",
	"implementation-task-narrow-high": "high",
	"implementation-task-emergency-high": "high",
};
const planning = "_bmad-output/planning-artifacts";
export const ROLE_FILES = {
	"epic-orchestrator": `${planning}/implementation-loop.md`,
	"story-orchestrator": `${planning}/implementation-loop-story.md`,
	...Object.fromEntries(
		Object.keys(TASK_MODELS).map((name) => [name, `${planning}/implementation-loop-task.md`]),
	),
};
export const REQUIRED_SKILLS = [
	"bmad-create-story",
	"bmad-dev-story",
	"bmad-testarch-test-design",
	"bmad-testarch-atdd",
	"bmad-testarch-automate",
	"bmad-code-review",
	"bmad-testarch-test-review",
	"bmad-testarch-trace",
	"bmad-party-mode",
	"bmad-retrospective",
	"bmad-sprint-planning",
];
export const CONTRACT_FILES = [
	"AGENTS.md",
	"opencode.json",
	"package.json",
	"pnpm-lock.yaml",
	"pnpm-workspace.yaml",
	".devcontainer/AGENTS.md",
	".devcontainer/Dockerfile",
	".devcontainer/devcontainer.json",
	".devcontainer/install-bmad.sh",
	".devcontainer/post-start.sh",
	"scripts/implementation-loop.mjs",
	"scripts/implementation-loop-contracts.mjs",
	"scripts/implementation-loop-store.mjs",
	"scripts/implementation-loop-preflight.mjs",
	"scripts/implementation-loop-self-test.mjs",
	"scripts/dev/test-loop.sh",
	"scripts/tests/test-implementation-loop.sh",
	"scripts/tests/implementation-loop.test.mjs",
	"scripts/tests/implementation-loop-preflight.test.mjs",
	...Object.values(ROLE_FILES),
];
const hash = (value) => createHash("sha256").update(value).digest("hex");
export function run(command, args, cwd, timeout = 10000) {
	return spawnSync(command, args, {
		cwd,
		encoding: "utf8",
		timeout,
		killSignal: "SIGKILL",
		maxBuffer: 1024 * 1024,
		env: { ...process.env, GIT_OPTIONAL_LOCKS: "0", GIT_TERMINAL_PROMPT: "0" },
	});
}

export function validateHierarchy(config) {
	const issues = [];
	if (config.subagent_depth !== 2) issues.push("subagent-depth-must-be-two");
	if (config.autoupdate !== false) issues.push("automatic-updates-must-remain-disabled");
	if (config.default_agent !== undefined) issues.push("epic-mode-must-remain-opt-in");
	if (config.permission?.task !== undefined) issues.push("global-task-permission-forbidden");
	for (const [name, file] of Object.entries(ROLE_FILES)) {
		const role = config.agent?.[name];
		if (!role || role.mode !== (name === "epic-orchestrator" ? "primary" : "subagent")) {
			issues.push(`${name}-mode-missing`);
			continue;
		}
		if (role.prompt !== `{file:./${file}}`) issues.push(`${name}-canonical-prompt-missing`);
		const allowed =
			name === "epic-orchestrator"
				? ["story-orchestrator"]
				: name === "story-orchestrator"
					? Object.keys(TASK_MODELS)
					: [];
		const permission = role.permission?.task;
		if (!allowed.length) {
			if (permission !== "deny") issues.push(`${name}-leaf-delegation-must-be-denied`);
		} else if (
			!permission ||
			typeof permission !== "object" ||
			permission["*"] !== "deny" ||
			allowed.some((key) => permission[key] !== "allow") ||
			Object.keys(permission).some((key) => key !== "*" && !allowed.includes(key))
		) {
			issues.push(`${name}-task-allowlist-invalid`);
		}
	}
	if (Object.entries(TASK_MODELS).some(([name, model]) => config.agent?.[name]?.model !== model)) {
		issues.push("explicit-reviewed-leaf-model-routes-required");
	}
	if (
		Object.entries(TASK_EFFORTS).some(
			([name, effort]) => config.agent?.[name]?.reasoningEffort !== effort,
		)
	) {
		issues.push("explicit-reviewed-leaf-reasoning-requests-required");
	}
	if (
		Object.keys(TASK_EFFORTS).some((name) => {
			const role = config.agent?.[name];
			return (
				role?.variant !== undefined ||
				role?.options?.reasoningEffort !== undefined ||
				role?.reasoning_effort !== undefined
			);
		})
	) {
		issues.push("leaf-reasoning-overrides-forbidden");
	}
	if (config.agent?.["implementation-task"]?.permission?.["*"] !== "deny") {
		issues.push("canary-tools-must-be-denied");
	}
	return issues;
}

export function readinessIdentity(root) {
	const digest = createHash("sha256");
	const dynamic = ["scripts", "scripts/tests"].flatMap((directory) =>
		fs
			.readdirSync(path.join(root, directory))
			.filter((name) => /^implementation-loop.*\.mjs$/.test(name))
			.map((name) => `${directory}/${name}`),
	);
	for (const file of [...new Set([...CONTRACT_FILES, ...dynamic])].sort()) {
		digest
			.update(`${file}\0`)
			.update(fs.readFileSync(path.join(root, file)))
			.update("\0");
	}
	const init = process.platform === "linux" ? fs.statSync("/proc/1") : null;
	return {
		sourceDigest: digest.digest("hex"),
		runtimeId: hash(
			JSON.stringify({
				host: os.hostname(),
				platform: process.platform,
				arch: process.arch,
				initCreated: init?.ctimeMs ?? null,
				node: process.version,
			}),
		),
	};
}

// Metadata only, limited to known loop storage. Never read payloads or traverse credentials.
export function verifyStorageAccess(directory, expectedUid = process.getuid?.()) {
	let visited = 0;
	const inspect = (file, depth) => {
		if (++visited > 10000 || depth > 8) throw new Error("loop-storage-inspection-limit");
		const metadata = fs.lstatSync(file);
		if (metadata.isSymbolicLink() || (!metadata.isDirectory() && !metadata.isFile())) {
			throw new Error("unsafe-loop-storage-node");
		}
		if (expectedUid !== undefined && metadata.uid !== expectedUid)
			throw new Error("loop-storage-owner-mismatch");
		if (!(metadata.mode & 0o200)) throw new Error("loop-storage-owner-write-bit-missing");
		fs.accessSync(
			file,
			fs.constants.R_OK | fs.constants.W_OK | (metadata.isDirectory() ? fs.constants.X_OK : 0),
		);
		if (metadata.isDirectory())
			for (const entry of fs.readdirSync(file)) inspect(path.join(file, entry), depth + 1);
	};
	try {
		fs.lstatSync(directory);
	} catch (error) {
		if (error.code === "ENOENT") return;
		throw error;
	}
	if (fs.realpathSync(directory) !== directory) throw new Error("noncanonical-loop-storage");
	inspect(directory, 0);
}

export function preflight({ cwd = process.cwd(), executor, runner = run } = {}) {
	if (!["opencode", "codex", "post-rebuild"].includes(executor)) {
		throw new Error("select --executor opencode, codex, or post-rebuild explicitly");
	}
	const checks = [];
	const record = (id, passed, detail) =>
		checks.push({ id, status: passed ? "passed" : "failed", detail });
	const git = (...args) => runner("git", args, cwd);
	const result = {
		schemaVersion: 1,
		executor,
		status: "not-ready",
		checkedAt: new Date().toISOString(),
		modelExecutionVerified: false,
		effectiveConfigVerified: false,
		requiredNextChecks: ["matching-deterministic-self-test", "native-three-level-route-smoke"],
		checks,
	};
	const rootProbe = git("rev-parse", "--show-toplevel");
	if (rootProbe.status !== 0) {
		record(
			"git-trust",
			false,
			"Git refused repository access. Inspect checkout ownership and exact Git trust; no repair was attempted.",
		);
		return result;
	}
	const root = rootProbe.stdout.trim();
	let installRoots = [root];
	try {
		const commonProbe = git("rev-parse", "--path-format=absolute", "--git-common-dir");
		if (commonProbe.status !== 0) throw new Error("unavailable-common-directory");
		const common = fs.realpathSync(commonProbe.stdout.trim());
		installRoots = [...new Set([root, path.dirname(common)])];
		const uid = process.getuid?.();
		for (const directory of [root, common]) {
			fs.accessSync(directory, fs.constants.R_OK | fs.constants.W_OK | fs.constants.X_OK);
			if (uid !== undefined && fs.statSync(directory).uid !== uid)
				throw new Error("owner-mismatch");
		}
		const index = git("rev-parse", "--path-format=absolute", "--git-path", "index");
		if (index.status !== 0) throw new Error("unavailable-index");
		fs.accessSync(index.stdout.trim(), fs.constants.R_OK | fs.constants.W_OK);
		if (uid !== undefined && fs.statSync(index.stdout.trim()).uid !== uid)
			throw new Error("index-owner-mismatch");
		verifyStorageAccess(path.join(common, "implementation-loop-015"), uid);
		for (const installation of installRoots)
			verifyStorageAccess(path.join(installation, ".worktrees/loop-control"), uid);
		record(
			"git-trust-and-access",
			true,
			"Checkout, common Git directory, index and existing loop storage are owner-accessible. No files or settings were changed.",
		);
	} catch {
		record(
			"git-trust-and-access",
			false,
			"Ownership, access or contained loop storage is invalid; inspect the exact paths. No ownership or Git trust changes were attempted.",
		);
	}
	try {
		const digest = createHash("sha256");
		const missing = [];
		for (const skill of REQUIRED_SKILLS) {
			const file = installRoots
				.map((base) => path.join(base, ".agents/skills", skill, "SKILL.md"))
				.find((candidate) => fs.existsSync(candidate));
			if (!file) missing.push(skill);
			else digest.update(`${skill}\0`).update(fs.readFileSync(file)).update("\0");
		}
		result.skillsDigest = digest.digest("hex");
		record(
			"bmad-skills",
			!missing.length,
			missing.length
				? `Missing required skills: ${missing.join(", ")}`
				: "Required installed BMAD skills are readable.",
		);
	} catch {
		record("bmad-skills", false, "Required BMAD skills are unreadable.");
	}
	try {
		Object.assign(result, readinessIdentity(root));
		record(
			"loop-contracts",
			true,
			"Role contracts, helpers, lifecycle configuration and test fixtures are present and fingerprinted.",
		);
	} catch {
		record(
			"loop-contracts",
			false,
			"A required loop contract, helper or fixture is missing or unreadable.",
		);
	}
	try {
		const issues = validateHierarchy(
			JSON.parse(fs.readFileSync(path.join(root, "opencode.json"), "utf8")),
		);
		record(
			"tracked-hierarchy",
			!issues.length,
			issues.length
				? issues.join(", ")
				: "Tracked three-level permissions are valid. Effective overrides still require native verification.",
		);
	} catch {
		record("tracked-hierarchy", false, "Tracked OpenCode configuration is missing or invalid.");
	}
	let pins = {};
	try {
		const source = fs.readFileSync(path.join(root, ".devcontainer/Dockerfile"), "utf8");
		pins = Object.fromEntries(
			["node", "pnpm", "codex", "opencode"].map((tool) => [
				tool,
				source.match(
					new RegExp(`^ARG ${tool.toUpperCase()}_VERSION=(\\d+\\.\\d+\\.\\d+)$`, "m"),
				)?.[1],
			]),
		);
	} catch {
		/* Required pin failures are reported by tool checks. */
	}
	result.tools = {};
	for (const tool of [
		"node",
		"pnpm",
		"git",
		"bash",
		"timeout",
		"gh",
		...(executor === "post-rebuild" ? ["opencode", "codex"] : [executor]),
	]) {
		const probe = runner(tool, ["--version"], root);
		const version =
			probe.status === 0
				? probe.stdout?.match(/(?:^|[^a-z0-9])v?(\d+\.\d+(?:\.\d+)?(?:-[a-z0-9.]+)?)/i)?.[1]
				: null;
		result.tools[tool] = version ?? null;
		const valid =
			!!version &&
			(!["node", "pnpm", "codex", "opencode"].includes(tool) || pins[tool] === version);
		record(
			`tool-${tool}`,
			valid,
			valid
				? `Available: ${version}`
				: "Tool unavailable, timed out, returned no version or differs from its reviewed image pin.",
		);
	}
	if (executor === "opencode" || executor === "post-rebuild") {
		const catalog = runner("opencode", ["models", "synthetic"], root, 30000);
		const available = new Set((catalog.stdout ?? "").split(/\r?\n/).map((line) => line.trim()));
		const required = [...new Set(Object.values(TASK_MODELS))];
		const missing = required.filter((model) => !available.has(model));
		result.catalogDigest = hash(
			JSON.stringify(required.filter((model) => available.has(model)).sort()),
		);
		record(
			"opencode-model-catalog",
			catalog.status === 0 && !missing.length,
			catalog.status !== 0
				? "Synthetic catalog lookup failed or timed out; no raw provider response was retained."
				: missing.length
					? `Reviewed routes missing from installed catalog: ${missing.join(", ")}`
					: "All reviewed Synthetic model routes are listed. This does not prove account access or model execution.",
		);
	}
	const localBmad = installRoots.some((base) => {
		try {
			fs.accessSync(
				path.join(base, "node_modules/.bin/bmad"),
				fs.constants.R_OK | fs.constants.X_OK,
			);
			return true;
		} catch {
			return false;
		}
	});
	record(
		"local-bmad-cli",
		localBmad,
		localBmad
			? "Repository-local BMAD CLI is executable."
			: "Frozen dependencies have not supplied an executable local BMAD CLI. No install was attempted.",
	);
	for (const file of [
		"scripts/implementation-loop.mjs",
		"scripts/implementation-loop-contracts.mjs",
		"scripts/implementation-loop-store.mjs",
		"scripts/implementation-loop-preflight.mjs",
	]) {
		const probe = runner("node", ["--check", file], root);
		record(
			`syntax-${path.basename(file)}`,
			probe.status === 0,
			probe.status === 0 ? "Syntax valid." : "Loop helper syntax failed or timed out.",
		);
	}
	result.status = checks.every((check) => check.status === "passed") ? "static-ready" : "not-ready";
	result.identityDigest = hash(
		JSON.stringify([
			result.sourceDigest,
			result.skillsDigest,
			result.runtimeId,
			result.tools,
			result.catalogDigest ?? null,
		]),
	);
	return result;
}

export function main(argv = process.argv.slice(2)) {
	let executor;
	for (let index = 0; index < argv.length; index++) {
		if (argv[index] === "--json") continue;
		if (argv[index] === "--executor" && executor === undefined) executor = argv[++index];
		else
			throw new Error(
				"usage: implementation-loop-preflight.mjs --executor opencode|codex|post-rebuild [--json]",
			);
	}
	const result = preflight({ executor });
	process.stdout.write(`${JSON.stringify(result)}\n`);
	return result.status === "static-ready" ? 0 : 1;
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
	try {
		process.exitCode = main();
	} catch {
		process.stderr.write(
			"implementation-loop-preflight: invalid arguments or unavailable runtime; no changes made.\n",
		);
		process.exitCode = 2;
	}
}
