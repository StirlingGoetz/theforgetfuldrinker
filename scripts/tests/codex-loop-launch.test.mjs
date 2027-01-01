import assert from "node:assert/strict";
import { chmod, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir, userInfo } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { leafRoutes, releaseSafeguardsPath, releaseSafeguardsPin, rootRoute, startRoot, storyRoute, verifyCanaryTrace } from "../dev/codex-loop-canary.mjs";
import { checkReleaseWindow, effectiveIdentity, readReleaseSafeguards, runShutdownCanary, verifyPrimaryResidue, verifyReceipt, verifyRoleLayers, verifySourceAdmission } from "../dev/codex-loop-launch.mjs";
import { listModels, NativeShutdownError, NativeThreadNotLoadedError, sha256, withCodexStdio } from "../dev/codex-loop-transport.mjs";

const cutoff = Date.parse("2026-12-30T02:03:03.219Z");
const preCutoffCheck = Date.parse("2026-12-29T22:30:05.299Z");
const tools = new URL("../../.devcontainer/tools/", import.meta.url);

async function admissionFixture(checkedAt = preCutoffCheck) {
	const review = await readFile(new URL("codex-0.180.0-review.json", tools));
	const { packages, sourceRelease } = JSON.parse(review);
	const early = checkedAt < cutoff;
	const reviewSha256 = sha256(review);
	const receipt = {
		status: "PASS",
		binarySha256: "046cfe6da4cb02263537141873d63f8a7b457062aabc4a47d99a08c37ccec51b",
		launcherSha256: "f9b71b1aa583ce0044f5b064997068db96696706e1922eff0dd071e25d9e6004",
	};
	const approval = {
		version: "0.180.0",
		artifactReview: { path: "codex-0.180.0-review.json", sha256: reviewSha256 },
		[early ? "preCutoffReview" : "postCutoffRefresh"]: {
			sourceCommit: sourceRelease.sourceCommit,
			checkedAt: new Date(checkedAt).toISOString(),
			completeClosureEligibleAt: new Date(cutoff).toISOString(),
			exactTuples: packages.map(({ version, published }) => ({
				version, observedAgeMilliseconds: checkedAt - Date.parse(published),
				verifiedRegistrySignatures: 2, verifiedAttestations: 2,
			})),
		},
		decision: { preparationStatus: "ADMITTED for Project 015 source preparation" },
		compatibilityReceipt: receipt,
	};
	if (early) {
		approval.decision.liveActivationApproved = true;
		approval.decision.releaseAgeException = {
			authority: "owner-approved",
			scope: "@openai/codex@0.180.0 and its six reviewed optional platform packages",
			reviewSha256, expiresAt: new Date(cutoff).toISOString(),
		};
		Object.assign(receipt, {
			mode: "ephemeral read-only exec", platform: "linux-x64", model: "gpt-6-astra", reasoningEffort: "xhigh",
			command: "sha256sum nonce.txt", commandsCompleted: 1, commandMatched: true, otherToolCount: 0,
			replyMatched: true, turnCompleted: true, exit: 0, temporaryWorkspaceRemoved: true,
		});
	}
	return { review, packages, approval };
}

test("Codex admission binds the reviewed package, exact launcher and native binary to the current clock", async () => {
	const { review, approval } = await admissionFixture(Date.now() < cutoff ? preCutoffCheck : cutoff);
	const verify = (record) => verifySourceAdmission(review, JSON.stringify(record));
	const expected = { nativeSha256: approval.compatibilityReceipt.binarySha256,
		packageLauncherSha256: approval.compatibilityReceipt.launcherSha256 };
	assert.deepEqual(verify(approval), expected);
	const tracked = JSON.parse(await readFile(new URL("codex-0.180.0-admission.json", tools)));
	assert.equal(tracked.compatibilityReceipt.status, "PASS");
	if (tracked.preCutoffReview && Date.now() >= cutoff) {
		assert.throws(() => verify(tracked), /expired.*postCutoffRefresh/u);
	} else {
		assert.deepEqual(verify(tracked), expected);
	}
	for (const change of [
		(a) => { a.version += "-alpha.1"; },
		(a) => { a.artifactReview.path = "codex-0.171.0-review.json"; },
		(a) => { a.artifactReview.sha256 = "0".repeat(64); },
		(a) => { a.decision.preparationStatus = "PENDING"; },
		(a) => { a.compatibilityReceipt.status = "PENDING"; },
		(a) => { a.compatibilityReceipt.status = "FAIL"; },
		(a) => { a.compatibilityReceipt.launcherSha256 = a.compatibilityReceipt.binarySha256; },
		(a) => { a.compatibilityReceipt.binarySha256 = a.compatibilityReceipt.launcherSha256; },
	]) {
		const changed = structuredClone(approval);
		change(changed);
		assert.throws(() => verify(changed), /source admission|identities disagree/u, change.toString());
	}
});

test("changing any of seven Codex archives cannot be authorized by rehashing both approval references", async () => {
	const { review, packages, approval } = await admissionFixture();
	for (const { version } of packages) {
		const changed = JSON.parse(review);
		changed.packages.find((tuple) => tuple.version === version).archive.sha256 = "0".repeat(64);
		const bytes = JSON.stringify(changed);
		const copy = structuredClone(approval);
		copy.artifactReview.sha256 = sha256(bytes);
		copy.decision.releaseAgeException.reviewSha256 = sha256(bytes);
		assert.throws(() => verifySourceAdmission(bytes, JSON.stringify(copy)), /source admission/u, version);
	}
});

test("Codex exception ends at the exact final package cutoff and requires an ordinary fresh review", async () => {
	const { packages, approval } = await admissionFixture();
	const { approval: refreshed } = await admissionFixture(cutoff);
	const check = (record, instant) => checkReleaseWindow(packages, record, instant);
	assert.throws(() => check(approval, preCutoffCheck - 1), /package ages/u);
	check(approval, preCutoffCheck);
	check(approval, cutoff - 1);
	assert.throws(() => check(approval, cutoff), /expired.*postCutoffRefresh/u);
	assert.throws(() => check(approval, cutoff + 1), /expired.*postCutoffRefresh/u);
	assert.throws(() => check(refreshed, cutoff - 1), /package ages/u);
	check(refreshed, cutoff);
	check(refreshed, cutoff + 1);
	refreshed.decision.releaseAgeException = false;
	check(refreshed, cutoff);
	refreshed.decision.releaseAgeException = approval.decision.releaseAgeException;
	assert.throws(() => check(refreshed, cutoff), /without an exception/u);
	const premature = (await admissionFixture(cutoff - 1)).approval;
	premature.postCutoffRefresh = premature.preCutoffReview;
	delete premature.preCutoffReview;
	delete premature.decision.releaseAgeException;
	assert.throws(() => check(premature, cutoff), /package ages/u);
});

test("both Codex review paths reject ambiguous, unrelated, unverified or inaccurately aged tuples", async () => {
	for (const instant of [preCutoffCheck, cutoff]) {
		const { packages, approval } = await admissionFixture(instant);
		const key = instant === cutoff ? "postCutoffRefresh" : "preCutoffReview";
		const review = approval[key];
		const check = (record) => checkReleaseWindow(packages, record, instant);
		assert.throws(() => check({ ...approval, [key]: undefined }), /package ages/u);
		assert.throws(() => check({ ...approval, preCutoffReview: review, postCutoffRefresh: review }), /exactly one/u);
		assert.throws(() => check({ decision: approval.decision }), /exactly one/u);
		for (const change of [
			(r) => { r.sourceCommit = "0".repeat(40); },
			(r) => { r.checkedAt = "invalid"; },
			(r) => { r.completeClosureEligibleAt = new Date(cutoff - 1).toISOString(); },
			(r) => { r.exactTuples.pop(); },
			(r) => { r.exactTuples.push(r.exactTuples[0]); },
			(r) => { r.exactTuples[1] = r.exactTuples[0]; },
			(r) => { r.exactTuples[0].version = "0.177.2-linux-x64"; },
		]) {
			const changed = structuredClone(review);
			change(changed);
			assert.throws(() => check({ ...approval, [key]: changed }), /package ages/u, change.toString());
		}
		for (const i of review.exactTuples.keys()) {
			for (const field of ["observedAgeMilliseconds", "verifiedRegistrySignatures", "verifiedAttestations"]) {
				const changed = structuredClone(review);
				changed.exactTuples[i][field] -= 1;
				assert.throws(() => check({ ...approval, [key]: changed }), /package ages/u, field + " at " + i);
			}
		}
	}
});

test("the early Codex review requires explicit owner scope, expiry and a successful single-command probe", async () => {
	const { packages, approval } = await admissionFixture();
	const check = (record) => checkReleaseWindow(packages, record, cutoff - 1);
	for (const change of [
		undefined, false, { authority: "unapproved" }, { scope: "*" }, { reviewSha256: "0".repeat(64) },
		{ expiresAt: new Date(cutoff + 1).toISOString() }, { additionalPackages: ["other"] },
	]) {
		const changed = structuredClone(approval);
		changed.decision.releaseAgeException = change && { ...changed.decision.releaseAgeException, ...change };
		assert.throws(() => check(changed), /owner-approved/u);
	}
	for (const liveActivationApproved of [false, undefined, "true"]) {
		const decision = { ...approval.decision, liveActivationApproved };
		assert.throws(() => check({ ...approval, decision }), /live activation approval/u);
	}
	const { approval: retimed } = await admissionFixture(preCutoffCheck + 1);
	assert.throws(() => check(retimed), /owner-approved/u);
	for (const [field, value] of Object.entries({
		mode: "workspace-write exec", platform: "linux-arm64", model: "unverified", reasoningEffort: "low", command: "true",
		commandsCompleted: 2, commandMatched: false, otherToolCount: 1, replyMatched: false,
		turnCompleted: false, exit: 1, temporaryWorkspaceRemoved: false,
	})) {
		const receipt = { ...approval.compatibilityReceipt, [field]: value };
		assert.throws(() => check({ ...approval, compatibilityReceipt: receipt }), /compatibility probe/u, field);
	}
});

test("model list follows all pages and rejects truncation and cursor loops", async () => {
	const calls = [];
	const result = await listModels(async (method, { cursor }) => {
		calls.push([method, cursor]);
		return { data: [{ model: cursor ?? "first" }], nextCursor: cursor ? null : "next" };
	});
	assert.deepEqual(calls, [["model/list", undefined], ["model/list", "next"]]);
	assert.equal(result.data.length, 2);
	await assert.rejects(listModels(async () => ({ data: [{}], nextCursor: "same" })), /cursor/u);
	await assert.rejects(listModels(async () => ({ data: [] })), /Incomplete/u);
	await assert.rejects(listModels(async () => ({ data: [{}] })), /cursor/u);
});

function effectiveFixture() {
	const cwd = "/workspace/.worktrees/codex-proof";
	const selector = "/tmp/owned/catalog.json";
	const project = { name: { type: "project", dotCodexFolder: cwd + "/.codex" } };
	const config = {
		agents: { max_depth: 2, max_concurrent_threads_per_session: 3, default_subagent_model: null },
		mcp_servers: {}, plugins: {}, model_provider: null,
		features: { apps: false, codex_apps_mcp_2026_07_28: false, remote_control: false },
		orchestrator: null, chatgpt_base_url: "https://chatgpt.com/backend-api/", openai_base_url: null,
		model_catalog_json: selector,
	};
	const origins = { "agents.max_depth": project, "agents.max_concurrent_threads_per_session": project,
		model_catalog_json: { name: { type: "sessionFlags" } }, "features.apps": { name: { type: "sessionFlags" } } };
	return { cwd, selector, config, origins };
}

test("effective project and session origins match the actual selected catalog and native route", () => {
	const { cwd, selector, config, origins } = effectiveFixture();
	const expected = effectiveIdentity({ config, origins }, cwd, selector);
	assert.equal(expected, effectiveIdentity({ config: { ...config, model_catalog_json: null }, origins }, cwd));
	assert.throws(() => effectiveIdentity({ config, origins }, cwd), /already has a catalog override/u);
	assert.throws(() => effectiveIdentity({ config, origins }, cwd, selector + "wrong"), /scoped catalog mismatch/u);
	assert.throws(() => effectiveIdentity({ config, origins: { ...origins, "agents.max_depth": { name: { type: "user" } } } },
		cwd, selector), /project agent configuration mismatch/u);
	for (const [key, value] of [["mcp_servers", { extra: {} }], ["plugins", { extra: {} }],
		["features", { ...config.features, multi_agent_v2: true }],
		["agents", { ...config.agents, default_subagent_model: "other" }],
		["chatgpt_base_url", "https://unexpected.invalid/"]]) {
		assert.throws(() => effectiveIdentity({ config: { ...config, [key]: value }, origins }, cwd, selector), /mismatch|override|unqualified|differs/iu);
	}
});

const oid = (number) => "0193ac00-0000-7123-abcd-" + String(number).padStart(12, "0");

function canaryFixture(leafRoute, seed = 0) {
	const cwd = "/workspace/.worktrees/example";
	const [epic, story, leaf] = [oid(seed + 1), oid(seed + 2), oid(seed + 3)];
	const rootTurn = oid(seed + 4);
	const skillSha256 = "e".repeat(64);
	const started = [rootRoute, storyRoute, leafRoute].map(({ model, effort }, depth, _routes) => ({
		id: [epic, story, leaf][depth], cwd, cliVersion: "0.180.0", ephemeral: true, path: null,
		forkedFromId: null, parentThreadId: [null, epic, story][depth], model, reasoningEffort: effort,
		modelProvider: "openai", agentRole: depth ? "default" : null, source: depth ? { subAgent: { thread_spawn: {
			parent_thread_id: [null, epic, story][depth], depth, agent_role: "default",
		} } } : "vscode",
	}));
	const completed = started.map(({ id }, index) => ({ thread: id, id: oid(seed + 4 + index), status: "completed" })).reverse();
	const collaboration = [[epic, story, rootTurn, storyRoute], [story, leaf, oid(seed + 5), leafRoute]].flatMap(
		([sender, receiver, turn, route], index) => {
			const edges = { sender, thread: sender, turn, receivers: [receiver] };
			const spawn = { ...edges, id: "spawn" + index, tool: "spawnAgent", model: route.model, effort: route.effort };
			const wait = { ...edges, id: "wait" + index, tool: "wait" };
			return [
				{ ...spawn, event: "item/started", status: "inProgress", receivers: [] },
				{ ...spawn, event: "item/completed", status: "completed" },
				{ ...wait, event: "item/started", status: "inProgress" },
				{ ...wait, event: "item/completed", status: "completed" },
			];
		});
	return { cwd, leafRoute, root: started[0], rootTurn, trace: { started, completed, collaboration,
		commands: [{ thread: leaf, turn: oid(seed + 6), status: "completed", exitCode: 0, command: "sha256sum -- SKILL.md", output: skillSha256 + "  SKILL.md" }] },
		skillSha256 };
}

test("positive V1 canary requires real targeted waits, ancestry, freshness, BMAD read and complete turns", () => {
	const good = canaryFixture(leafRoutes[0]);
	assert.equal(verifyCanaryTrace(good).actors.length, 3);
	const defaulted = structuredClone(good);
	defaulted.trace.started[2].agentRole = null;
	defaulted.trace.started[2].source.subAgent.thread_spawn.agent_role = null;
	const [reported, effective] = [verifyCanaryTrace(defaulted).actors[2].reportedRole,
		verifyCanaryTrace(defaulted).actors[2].effectiveRole];
	assert.equal(reported, null);
	assert.equal(effective, "default");
	assert.equal(verifyCanaryTrace(good).actors[2].reportedRole, "default");
	const withTimeout = structuredClone(good);
	withTimeout.trace.collaboration.splice(4, 0,
		{ ...good.trace.collaboration[2], id: "timeout" },
		{ ...good.trace.collaboration[3], id: "timeout", receivers: [] });
	assert.equal(verifyCanaryTrace(withTimeout).actors.length, 3);
	const changes = [
		(test) => { test.trace.collaboration[3].receivers = []; },
		(test) => { test.trace.collaboration[0].id = "wrong"; },
		(test) => { test.trace.collaboration[7].turn = test.rootTurn; },
		(test) => { test.trace.started[1].path = "persisted"; },
		(test) => { test.trace.started[2].parentThreadId = test.root.id; },
		(test) => { test.trace.started[2].source.subAgent.thread_spawn.agent_role = null; },
		(test) => { test.trace.started[2].agentRole = "custom"; test.trace.started[2].source.subAgent.thread_spawn.agent_role = "custom"; },
		(test) => { delete test.trace.started[2].source.subAgent.thread_spawn.agent_role; },
		(test) => { test.trace.completed.pop(); },
		(test) => { test.trace.commands[0].status = "failed"; },
		(test) => { test.trace.collaboration.push({ ...test.trace.collaboration[7], sender: test.trace.started[2].id }); },
	];
	for (const mutate of changes) {
		const planted = structuredClone(good);
		mutate(planted);
		assert.throws(() => verifyCanaryTrace(planted), /Native|descendant/u);
	}
});

test("receipt rejects source, cleanup, route and native proof drift", () => {
	const binding = { cwd: "/workspace/.worktrees/example", tree: "expected", skillSha256: "e".repeat(64) };
	const receipt = { schemaVersion: 2, status: "qualified", binding,
		shutdownCanary: { sandbox: "read-only", approvalPolicy: "never", waitItemId: "wait-proof", closeItemId: "close-proof",
			threadId: oid(100), turnId: oid(101), rootStatus: "completed",
			descendants: [{ id: oid(102), parentId: oid(100), depth: 1, lastTurnId: oid(103),
				lastTurnStatus: "completed", state: "closed", closeEvidence: "ownedCloseAndUnreadableThread" }] },
		cleanup: { scopedCatalogRemoved: true, processGroupClear: true },
		nativeChains: leafRoutes.map((route, i) => verifyCanaryTrace(canaryFixture(route, (i + 1) * 10))) };
	verifyReceipt(receipt, binding);
	assert.throws(() => verifyReceipt(receipt, { ...binding, tree: "other" }), /does not match/u);
	assert.throws(() => verifyReceipt(receipt, { ...binding, releaseSafeguardsSha256: "e".repeat(64) }), /does not match/u);
	for (const mutate of [
		(value) => { value.cleanup.processGroupClear = false; },
		(value) => { value.schemaVersion = 1; },
		(value) => { delete value.shutdownCanary; },
		(value) => { delete value.shutdownCanary.waitItemId; },
		(value) => { value.shutdownCanary.closeItemId = value.shutdownCanary.waitItemId; },
		(value) => { value.shutdownCanary.waitItemId = "x".repeat(257); },
		(value) => { value.shutdownCanary.sandbox = "workspace-write"; },
		(value) => { value.shutdownCanary.approvalPolicy = "on-request"; },
		(value) => { value.shutdownCanary.descendants[0].closeEvidence = "threadClosedNotification"; },
		(value) => { value.shutdownCanary.descendants[0].parentId = oid(103); },
		(value) => { value.nativeChains[0].actors[2].parent = "unknown"; },
		(value) => { value.nativeChains[1].spawns[1].effort = "low"; },
		(value) => { value.nativeChains[2].waits[3].receivers = []; },
		(value) => { value.nativeChains[3].turns[0].status = "failed"; },
	]) {
		const changed = structuredClone(receipt);
		mutate(changed);
		assert.throws(() => verifyReceipt(changed, binding), /Native/u);
	}
});

async function fakeNative(t, behavior, requestCondition = "msg.method === 'check'") {
	const cwd = await mkdtemp(join(tmpdir(), "project015-codex-fake-"));
	t.after(() => rm(cwd, { recursive: true, force: true }));
	const executable = join(cwd, "native.cjs");
	await writeFile(executable, "#!" + process.execPath + "\n" + [
		"const readline = require('node:readline');",
		"const send = (msg) => console.log(JSON.stringify(msg));",
		"readline.createInterface({input:process.stdin}).on('line', line => {",
		" const msg = JSON.parse(line);",
		" if (msg.method === 'initialize') send({ id: msg.id, result: { userAgent: 'codex/0.180.0' } });",
		" if (" + requestCondition + ") { " + behavior + " }",
		"});",
	].join("\n"));
	await chmod(executable, 0o700);
	return { cwd, executable };
}

test("bounded stdio rejects malformed frames and aborts active requests", async (t) => {
	const malformed = await fakeNative(t, "console.log('{incomplete');");
	await assert.rejects(withCodexStdio({ ...malformed, signal: AbortSignal.timeout(2000) },
		(connection) => connection.request("check", {})), /Invalid native stdio/u);
	const slow = await fakeNative(t, "");
	const abort = new AbortController();
	await assert.rejects(withCodexStdio({ ...slow, signal: abort.signal }, async (connection) => {
		const request = connection.request("check", {});
		abort.abort();
		return request;
	}), /interrupted/u);
});

test("stdio accepts a native request and verifies clean process-group exit", async (t) => {
	const seed = await fakeNative(t, "send({ id: msg.id, result: { pid: process.pid } });");
	const pid = await withCodexStdio({ ...seed, signal: AbortSignal.timeout(2500) },
		async ({ request }) => (await request("check", {})).pid);
	assert.throws(() => process.kill(-pid, 0), { code: "ESRCH" });
});

test("only the pinned Play safeguards can precede the mandatory project instructions", async () => {
	const { cwd, root } = canaryFixture(leafRoutes[0]);
	const project = join(cwd, "AGENTS.md");
	const global = join(userInfo().homedir, ".codex", "AGENTS.md");
	const pin = "7642efada49baebcc81c1fe3b4819d89ef02cdf8ebc7cc745d897ee4224270f2";
	const run = (instructionSources, digest) => startRoot({
		async request(method) {
			assert.equal(method, "thread/start");
			return { cwd, thread: root, model: rootRoute.model, modelProvider: "openai",
				reasoningEffort: rootRoute.effort, approvalsReviewer: "user", approvalPolicy: "on-request",
				instructionSources, sandbox: { type: "readOnly", networkAccess: false } };
		},
	}, cwd, rootRoute, "read-only", "on-request", digest);
	assert.equal(await run([project], null), root);
	assert.equal(await run([global, project], pin), root);
	for (const sources of [[], [global], [project], [project, global], [global, global], [global, project, project],
		[global + ".other", project], [global, project + ".other"], [global, "/other/AGENTS.md", project],
		{ 0: global, 1: project, length: 2 }, undefined]) {
		await assert.rejects(run(sources, pin), /source or permission mismatch/u);
	}
	for (const digest of [null, "0".repeat(64)]) {
		await assert.rejects(run([global, project], digest), /source or permission mismatch/u);
	}
});

test("a changed, linked or non-private safeguards file cannot become a trusted source", async (t) => {
	const directory = await mkdtemp(join(tmpdir(), "codex-instructions-"));
	t.after(() => rm(directory, { recursive: true, force: true }));
	const path = join(directory, "AGENTS.md");
	assert.equal(await readReleaseSafeguards(path), null);
	await writeFile(path, "Fictional instruction", { mode: 0o600 });
	await assert.rejects(readReleaseSafeguards(path), /fingerprint/u);
	await chmod(path, 0o644);
	await assert.rejects(readReleaseSafeguards(path), /owner-private/u);
	const link = join(directory, "other.md");
	await symlink(path, link);
	await assert.rejects(readReleaseSafeguards(link), /canonical|owner-private/u);
	await rm(path);
	await assert.rejects(readReleaseSafeguards(link), /canonical|owner-private/u);
});

test("native roots request manual approval review and refuse automatic or missing review routing", async () => {
	const { cwd, root } = canaryFixture(leafRoutes[0]);
	for (const approvalsReviewer of ["auto_review", "guardian_subagent", undefined]) {
		const connection = {
			async request(method, request) {
				assert.equal(method, "thread/start");
				assert.equal(request.approvalsReviewer, "user");
				return { cwd, thread: root, model: rootRoute.model, modelProvider: "openai",
					reasoningEffort: rootRoute.effort, approvalsReviewer, approvalPolicy: "on-request",
					instructionSources: [cwd + "/AGENTS.md"],
					sandbox: { type: "workspaceWrite", networkAccess: false, writableRoots: [] } };
			},
		};
		await assert.rejects(startRoot(connection, cwd, rootRoute), /permission mismatch/u);
	}
});

test("product client relays scoped operator approvals and forwards the same root turn", async () => {
	const { EventEmitter } = await import("node:events");
	const { PassThrough } = await import("node:stream");
	const { runRootTurn } = await import("../dev/codex-loop-product.mjs");
	const { cwd, root, rootTurn } = canaryFixture(leafRoutes[0]);
	const binding = { head: "a".repeat(40), tree: "b".repeat(40), releaseSafeguardsSha256: releaseSafeguardsPin };
	const child = oid(501);
	const childTurn = oid(502);
	const events = new EventEmitter();
	const stdin = new PassThrough();
	const outbound = [];
	const requests = [];
	const approved = [];
	const params = { threadId: root.id, turnId: rootTurn, itemId: "shell-1",
		command: "git status --short", cwd, availableDecisions: ["accept", "acceptForSession", "decline"],
		additionalPermissions: { fileSystem: { read: [cwd] } } };
	const connection = {
		events,
		async request(method, request) {
			requests.push([method, request]);
			if (method === "thread/start") return { cwd, thread: root, model: rootRoute.model, modelProvider: "openai",
				reasoningEffort: rootRoute.effort, approvalsReviewer: "user", approvalPolicy: "on-request",
				instructionSources: [releaseSafeguardsPath, cwd + "/AGENTS.md"],
				sandbox: { type: "workspaceWrite", networkAccess: false, writableRoots: [] } };
			if (method === "thread/read") return { thread: { id: child, parentThreadId: root.id,
				source: { subAgent: { thread_spawn: { parent_thread_id: root.id, depth: 1 } } }, status: { type: "idle" } } };
			assert.equal(method, "turn/start");
			setImmediate(() => events.emit("event", { method: "item/commandExecution/requestApproval", id: 40, params }));
			return { turn: { id: rootTurn } };
		},
		send(message) {
			approved.push(message);
			events.emit("event", { method: "serverRequest/resolved", params: { threadId: root.id, requestId: 40 } });
			events.emit("event", { method: "item/completed", params: { threadId: root.id, turnId: rootTurn,
				item: { type: "collabAgentToolCall", tool: "spawnAgent", status: "completed", senderThreadId: root.id,
					receiverThreadIds: [child], model: storyRoute.model, reasoningEffort: storyRoute.effort } } });
			events.emit("event", { method: "turn/completed", params: { threadId: child, turn: { id: childTurn, status: "completed" } } });
			events.emit("event", { method: "turn/completed", params: { threadId: root.id, turn: { id: rootTurn, status: "completed" } } });
		},
	};
	let selectorVerified = 0;
	const closure = await runRootTurn(connection, cwd, rootRoute, "Authorized validation", async () => { selectorVerified++; }, {
		binding, stdin,
		stdout: { write(value) {
			const event = JSON.parse(value);
			outbound.push(event);
			if (event.kind === "approval") stdin.write(JSON.stringify({ kind: "approval", id: event.id, decision: "accept" }) + "\n");
			return true;
		} },
	});
	stdin.destroy();
	assert.equal(selectorVerified, 1);
	assert.equal(requests[1][1].threadId, root.id);
	assert.match(requests[1][1].input[0].text, new RegExp(root.id, "u"));
	assert.deepEqual(closure.descendants, [{ id: child, parentId: root.id, depth: 1,
		lastTurnId: childTurn, lastTurnStatus: "completed", state: "idle" }]);
	assert.deepEqual(approved, [{ id: 40, result: { decision: "accept" } }]);
	assert.deepEqual(outbound[1].params, params);
	assert.deepEqual(outbound[1].availableOneTimeDecisions, ["accept", "decline"]);
	assert.equal(outbound.at(-1).status, "completed");
	assert.equal(events.listenerCount("event"), 0);
	const blockedInput = new PassThrough();
	const requestStart = requests.length;
	await assert.rejects(runRootTurn(connection, cwd, rootRoute, "Never dispatched", async () => {
		throw new Error("Live Codex configuration or role source changed");
	}, { binding, stdin: blockedInput, stdout: { write: () => true } }), /role source changed/u);
	blockedInput.destroy();
	assert.deepEqual(requests.slice(requestStart).map(([method]) => method), ["thread/start"]);
});

test("native operator approvals relay protocol-valid payloads above the old 32 KiB cap", async (t) => {
	const { EventEmitter } = await import("node:events");
	const { PassThrough } = await import("node:stream");
	const { runRootTurn } = await import("../dev/codex-loop-product.mjs");
	const { cwd, root, rootTurn } = canaryFixture(leafRoutes[0]);
	for (const [name, command, accepted] of [
		["large command", "printf '%s' " + "x".repeat(64 * 1024), true],
		["oversized command", "printf '%s' " + "x".repeat(4 * 1024 * 1024), false],
	]) {
		await t.test(name, async (subtest) => {
			const events = new EventEmitter();
			const stdin = new PassThrough();
			subtest.after(() => stdin.destroy());
			const outbound = [];
			const sent = [];
			const params = { threadId: root.id, turnId: rootTurn, itemId: "shell-large", command, cwd,
				availableDecisions: ["accept", "acceptForSession", "decline"] };
			const connection = {
				events,
				async request(method) {
					if (method === "thread/start") return { cwd, thread: root, model: rootRoute.model,
						modelProvider: "openai", reasoningEffort: rootRoute.effort, approvalsReviewer: "user",
						approvalPolicy: "on-request", instructionSources: [cwd + "/AGENTS.md"],
						sandbox: { type: "workspaceWrite", networkAccess: false, writableRoots: [] } };
					assert.equal(method, "turn/start");
					setImmediate(() => {
						try {
							events.emit("event", { method: "item/commandExecution/requestApproval", id: 41, params });
						} catch (error) {
							events.emit("fault", error);
						}
					});
					return { turn: { id: rootTurn } };
				},
				send(message) {
					sent.push(message);
					events.emit("event", { method: "serverRequest/resolved", params: { threadId: root.id, requestId: 41 } });
					events.emit("event", { method: "item/completed", params: { threadId: root.id, turnId: rootTurn,
						item: { type: "commandExecution", id: "shell-large", status: "completed", exitCode: 0,
							command, aggregatedOutput: "" } } });
					events.emit("event", { method: "turn/completed",
						params: { threadId: root.id, turn: { id: rootTurn, status: "completed" } } });
				},
			};
			const run = runRootTurn(connection, cwd, rootRoute, "Authorized large command", async () => {}, {
				stdin,
				stdout: { write(value) {
					const event = JSON.parse(value);
					outbound.push(event);
					if (event.kind === "approval") {
						stdin.write(JSON.stringify({ kind: "approval", id: event.id, decision: "accept" }) + "\n");
					}
					return true;
				} },
			});
			if (!accepted) {
				await assert.rejects(run, /Oversized native operator request/u);
				assert.equal(outbound.some(({ kind }) => kind === "approval"), false);
				assert.deepEqual(sent, []);
			} else {
				await run;
				assert.equal(outbound.find(({ kind }) => kind === "approval")?.params.command, command);
				assert.deepEqual(sent, [{ id: 41, result: { decision: "accept" } }]);
			}
		});
	}
});

test("native command choices keep one-time approval and offered refusals", async (t) => {
	const { EventEmitter } = await import("node:events");
	const { PassThrough } = await import("node:stream");
	const { runRootTurn } = await import("../dev/codex-loop-product.mjs");
	const { cwd, root, rootTurn } = canaryFixture(leafRoutes[0]);
	const amendment = { acceptWithExecpolicyAmendment: { execpolicy_amendment: { command: ["pwd"] } } };
	const cancelOnly = ["accept", "acceptForSession", amendment, "cancel"];
	const cases = [
		{ name: "offered accept is relayed", choices: cancelOnly, reply: "accept", sent: "accept" },
		{ name: "approval queued before EOF survives pending steer", choices: cancelOnly, eof: "with-reply", reply: "accept", sent: "accept" },
		{ name: "offered cancel preserves interruption", choices: cancelOnly, reply: "cancel", sent: "cancel" },
		{ name: "EOF uses offered cancel", choices: cancelOnly, eof: "pending", sent: "cancel" },
		{ name: "EOF prefers offered decline", choices: [...cancelOnly, "decline"], eof: "pending", sent: "decline" },
		{ name: "already closed input refuses with offered cancel", choices: cancelOnly, eof: "before", sent: "cancel" },
		{ name: "file grant root is refused without operator exposure", grantRoot: cwd, sent: "decline" },
		{ name: "unadvertised decline is rejected", choices: cancelOnly, reply: "decline", error: /No matching native approval/u },
		{ name: "session approval is rejected", choices: cancelOnly, reply: "acceptForSession", error: /No matching native approval/u },
		{ name: "policy amendment is rejected", choices: cancelOnly, reply: amendment, error: /No matching native approval/u },
		{ name: "missing one-time refusal fails closed", choices: ["accept", amendment], error: /no supported one-time refusal/u },
	];

	for (const scenario of cases) {
		await t.test(scenario.name, async (subtest) => {
			const events = new EventEmitter();
			const stdin = new PassThrough();
			subtest.after(() => stdin.destroy());
			const sent = [];
			const published = [];
			const terminalStatus = scenario.sent === "cancel" ? "interrupted" : "completed";
			const offer = () => {
				try {
					events.emit("event", {
						method: scenario.grantRoot ? "item/fileChange/requestApproval" : "item/commandExecution/requestApproval",
						id: 0,
						params: { threadId: root.id, turnId: rootTurn, itemId: "probe", command: "pwd", cwd,
							availableDecisions: scenario.choices, grantRoot: scenario.grantRoot },
					});
				} catch (error) {
					events.emit("fault", error);
				}
			};
			const connection = {
				events,
				async request(method) {
					if (method === "thread/start") return {
						cwd, thread: root, model: rootRoute.model, modelProvider: "openai",
						reasoningEffort: rootRoute.effort, approvalsReviewer: "user", approvalPolicy: "on-request", instructionSources: [cwd + "/AGENTS.md"],
						sandbox: { type: "workspaceWrite", networkAccess: false, writableRoots: [] },
					};
					if (method === "turn/steer") return new Promise((resolve) => setImmediate(resolve));
					assert.equal(method, "turn/start");
					if (scenario.eof === "before") {
						stdin.once("end", () => setImmediate(offer));
						stdin.end();
					} else setImmediate(offer);
					return { turn: { id: rootTurn } };
				},
				send(message) {
					sent.push(message);
					events.emit("event", { method: "serverRequest/resolved", params: { threadId: root.id, requestId: 0 } });
					const accepted = scenario.sent === "accept";
					events.emit("event", { method: "item/completed", params: {
						threadId: root.id, turnId: rootTurn, item: { type: "commandExecution", id: "probe",
							status: accepted ? "completed" : "declined", exitCode: accepted ? 0 : null,
							command: "private command", aggregatedOutput: "private output" },
					} });
					events.emit("event", { method: "turn/completed",
						params: { threadId: root.id, turn: { id: rootTurn, status: terminalStatus } } });
				},
			};
			const result = runRootTurn(connection, cwd, rootRoute, "Harmless command", async () => {}, {
				stdin,
				stdout: { write(line) {
					const event = JSON.parse(line);
					published.push(event);
					if (event.kind === "approval") {
						if (scenario.eof === "pending") stdin.end();
						else if (scenario.reply !== undefined) {
							const line = JSON.stringify({ kind: "approval", id: event.id, decision: scenario.reply }) + "\n";
							if (scenario.eof === "with-reply") {
								stdin.end(JSON.stringify({ kind: "steer", text: "Bounded operator sequencing" }) + "\n" + line);
							} else stdin.write(line);
						}
					}
					return true;
				} },
			});
			if (scenario.error) await assert.rejects(result, scenario.error);
			else if (terminalStatus === "interrupted") await assert.rejects(result, /turn ended with status interrupted/u);
			else await result;

			const approval = published.find((event) => event.kind === "approval");
			if (scenario.eof === "before" || scenario.grantRoot || scenario.sent === undefined && scenario.reply === undefined) {
				assert.equal(approval, undefined);
			} else {
				assert.deepEqual(approval.availableOneTimeDecisions,
					scenario.choices.filter((choice) => ["accept", "decline", "cancel"].includes(choice)));
			}
			assert.deepEqual(sent, scenario.sent ? [{ id: 0, result: { decision: scenario.sent } }] : []);
			assert.deepEqual(published.find((event) => event.kind === "command-completed"), scenario.sent ? {
				kind: "command-completed", threadId: root.id, turnId: rootTurn, itemId: "probe",
				status: scenario.sent === "accept" ? "completed" : "declined",
				exitCode: scenario.sent === "accept" ? 0 : null,
			} : undefined);
			assert.equal(published.find((event) => event.kind === "completed")?.status, scenario.error ? undefined : terminalStatus);
		});
	}
});

test("primary preserves only the expressly approved paths, statuses and bytes", async (t) => {
	const cwd = await mkdtemp(join(tmpdir(), "project015-preserve-"));
	t.after(() => rm(cwd, { recursive: true, force: true }));
	const path = "_bmad-output/implementation-artifacts/unrelated-note.md";
	await mkdir(join(cwd, "_bmad-output/implementation-artifacts"), { recursive: true });
	await mkdir(join(cwd, ".agents"));
	await writeFile(join(cwd, path), "original");
	const preserved = [{ path, status: "??", sha256: sha256("original") },
		{ path: ".agents", status: " D", sha256: null }];
	const raw = " D .agents\0?? " + path + "\0";
	assert.equal((await verifyPrimaryResidue(cwd, raw, preserved, process.getuid())).length, 2);
	await assert.rejects(verifyPrimaryResidue(cwd, raw + " M AGENTS.md\0", preserved, process.getuid()), /unapproved/u);
	await assert.rejects(verifyPrimaryResidue(cwd, raw, [], process.getuid()), /differ/u);
	await writeFile(join(cwd, path), "unexpected change");
	await assert.rejects(verifyPrimaryResidue(cwd, raw, preserved, process.getuid()), /differ/u);
});

test("native layer proof refuses both declared and discovered custom roles", async (t) => {
	const folder = await mkdtemp(join(tmpdir(), "project015-native-roles-"));
	t.after(() => rm(folder, { recursive: true, force: true }));
	const dir = join(folder, "agents");
	const roleLayer = { name: { type: "project", dotCodexFolder: folder }, config: { agents: { max_depth: 2 } } };
	const otherLayers = [
		{ name: { type: "user", file: join(folder, "user", "config.toml") }, config: {} },
		{ name: { type: "system", file: join(folder, "system", "config.toml") }, config: {} },
		{ name: { type: "sessionFlags" }, config: {} },
	];
	const expected = [dir, join(folder, "system", "agents"), join(folder, "user", "agents")].sort();
	await assert.rejects(verifyRoleLayers([roleLayer]), /Incomplete native role source layers/u);
	assert.deepEqual(await verifyRoleLayers([roleLayer, ...otherLayers]), expected);
	await assert.rejects(verifyRoleLayers([{ ...roleLayer, config: { agents: { default: { description: "override" } } } }, ...otherLayers]),
		/declared native agent role/u);
	await mkdir(join(dir, "nested"), { recursive: true });
	await writeFile(join(dir, "README.md"), "Role documentation");
	assert.deepEqual(await verifyRoleLayers([roleLayer, ...otherLayers]), expected);
	await writeFile(join(dir, "nested", "custom.toml"), 'name = "default"');
	await assert.rejects(verifyRoleLayers([roleLayer, ...otherLayers]), /discovered native agent role/u);
	const disabled = structuredClone(otherLayers);
	const user = disabled[0];
	user.disabledReason = "disabled source";
	user.name.file = join(folder, "config.toml");
	user.config.agents = { default: { description: "disabled override" } };
	assert.deepEqual(await verifyRoleLayers([{ ...roleLayer, name: { ...roleLayer.name, dotCodexFolder: join(folder, "clean") } }, ...disabled]),
		[join(folder, "clean", "agents"), join(folder, "system", "agents")].sort());
});

function productShutdownBehavior(boot) {
	return "const fixture = " + JSON.stringify(boot) + ";" + `
		const { cwd, root, rootTurn, ids: [story, leaf], close, read, rootRoute, storyRoute, leafRoute, direct } = fixture;
		const reply = (result) => send({ id: msg.id, result });
		const event = (method, params) => send({ method, params });
		const collab = (threadId, turnId, item) => event("item/completed", {
			threadId, turnId, item: { type: "collabAgentToolCall", ...item },
		});
		const complete = (threadId, id) => event("turn/completed", { threadId, turn: { id, status: "completed" } });
		const spawn = (senderThreadId, turn, id, route) => collab(senderThreadId, turn, {
			tool: "spawnAgent", status: "completed", senderThreadId, receiverThreadIds: [id],
			model: route.model, reasoningEffort: route.effort,
		});
		if (msg.method === "thread/start") reply({ cwd, thread: root, model: rootRoute.model,
			modelProvider: "openai", reasoningEffort: rootRoute.effort,
			approvalsReviewer: "user", approvalPolicy: read.probe ? "never" : "on-request",
			instructionSources: [cwd + "/AGENTS.md"],
			sandbox: { type: read.probe ? "readOnly" : "workspaceWrite", networkAccess: Boolean(read.network), writableRoots: [] },
		});
		if (msg.method === "turn/start") {
			if (read.unclean) process.stdin.on("end", () => { process.exitCode = 7; });
			reply({ turn: { id: rootTurn } });
			spawn(root.id, rootTurn, read.invalidId ? "malformed" : story, storyRoute);
			spawn(story, fixture.storyTurn, leaf, leafRoute);
			complete(story, fixture.storyTurn);
			complete(leaf, "leaf-turn");
			if (read.notify) {
				event("thread/closed", { threadId: story });
				event("thread/closed", { threadId: leaf });
			}
			collab(close.source, close.turn, {
				id: close.id, tool: "closeAgent", status: close.status, senderThreadId: close.sender,
				receiverThreadIds: close.receivers,
			});
			complete(root.id, rootTurn);
		}
		if (msg.method === "thread/read") {
			const id = msg.params.threadId;
			const parent = id === story ? root.id : story;
			if ((direct && id === story) || (read.active && id === leaf)) reply({ thread: {
				id, parentThreadId: parent, status: { type: read.active ? "active" : "idle" },
				source: { subAgent: { thread_spawn: { parent_thread_id: parent, depth: id === story ? 1 : 2 } } },
			} });
			else send({ id: msg.id, error: { code: read.code, message: read.message + (read.wrong ? root.id : id) } });
		}
	`;
}

test("native product shutdown requires an owned close and independent thread state", async (t) => {
	const { PassThrough } = await import("node:stream");
	const { runRootTurn } = await import("../dev/codex-loop-product.mjs");
	const { cwd, root, rootTurn } = canaryFixture(leafRoutes[0]);
	const story = oid(2);
	const leaf = oid(3);
	const ids = [story, leaf];
	const completed = { id: "close-1", status: "completed", turn: rootTurn,
		sender: root.id, source: root.id, receivers: [story] };
	const missing = { code: -32600, message: "thread not loaded: " };
	const cases = [
		["parent close with independently unloaded leaf", completed, missing, true],
		["root closes its grandchild directly", { ...completed, receivers: [leaf] }, missing, true],
		["failed close", { ...completed, status: "failed" }, missing],
		["owned thread/closed with individual unreadable views", { ...completed, status: "failed" }, { ...missing, notify: true }, true],
		["owned thread/closed with unrelated read error", { ...completed, status: "failed" }, { ...missing, notify: true, wrong: true }],
		["self close", { ...completed, sender: story, source: story }, missing],
		["nested agent closing its parent", { ...completed, sender: leaf, source: leaf }, missing],
		["native shutdown exits unsuccessfully", completed, { ...missing, unclean: true }],
		["forged sender", { ...completed, sender: story }, missing],
		["unowned origin", { ...completed, sender: oid(50), source: oid(50) }, missing],
		["unowned target", { ...completed, receivers: [oid(50)] }, missing],
		["multiple receivers", { ...completed, receivers: ids }, missing],
		["nonarray receiver", { ...completed, receivers: { 0: story, length: 1 } }, missing],
		["missing item identity", { ...completed, id: null }, missing],
		["malformed close turn", { ...completed, turn: "another-turn" }, missing],
		["valid UUID from another root turn", { ...completed, turn: oid(50) }, missing],
		["malformed worker identity", completed, { ...missing, invalidId: true }],
		["verified read-only, no-approval close", completed, { ...missing, probe: true }, true],
		["network-enabled read-only response", completed, { ...missing, probe: true, network: true }],
		["different rejected request", completed, { ...missing, message: "thread not found: " }],
		["different rejected thread", completed, { ...missing, wrong: true }],
		["incorrect error code type", completed, { ...missing, code: "-32600" }],
		["partial close leaves a descendant active", completed, { ...missing, active: true }],
	];
	for (const [name, close, read, expected] of cases) {
		await t.test(name, async (sub) => {
			const boot = { cwd, root, rootTurn, ids, close, read, rootRoute, storyRoute, storyTurn: oid(5),
				leafRoute: leafRoutes[0], direct: close.receivers[0] === leaf };
			const seed = await fakeNative(sub, productShutdownBehavior(boot), "msg.method !== 'initialize'");
			const output = [];
			const stdin = new PassThrough();
			const run = withCodexStdio({ ...seed, signal: AbortSignal.timeout(5000) },
				(connection) => runRootTurn(connection, cwd, rootRoute, "Harmless test", async () => {}, {
					stdin, stdout: { write: (value) => output.push(JSON.parse(value)) },
					...(read.probe ? { sandbox: "read-only", approvalPolicy: "never" } : {}),
				}));
			try {
				if (expected) {
					const result = await run;
					assert.deepEqual(result.descendants.map(({ state }) => state), [boot.direct ? "idle" : "closed", "closed"]);
					assert.equal(output.at(-1).kind, "completed");
					if (read.notify) assert.ok(result.descendants.every(({ closeEvidence }) => closeEvidence === "threadClosedNotification"));
				} else if (read.unclean) {
					await assert.rejects(run, /Native process did not exit cleanly/u);
					assert.equal(output.at(-1).kind, "completed");
				} else {
					await assert.rejects(run, /Native request rejected|is still active|invalid or duplicate worker identity|root route, source or permission mismatch/u);
					assert.ok(output.every(({ kind }) => kind !== "completed"));
				}
			} finally {
				stdin.destroy();
			}
		});
	}
});

test("transport recognizes only the exact metadata-only thread read rejection", async (t) => {
	const threadId = oid(33);
	const seed = await fakeNative(t, 'send({ id: msg.id, error: { code: -32600, message: msg.params.detail } });',
		"msg.method !== 'initialize' && msg.method !== 'initialized'");
	const detail = "thread not loaded: " + threadId;
	await withCodexStdio({ ...seed, signal: AbortSignal.timeout(5000) }, async ({ request }) => {
		await assert.rejects(request("thread/read", { threadId, includeTurns: false, detail }),
			(error) => error instanceof NativeThreadNotLoadedError && error.threadId === threadId &&
				error.message === "Native request rejected (code -32600)");
		for (const [method, includeTurns, requestedId = threadId] of [
			["thread/read", undefined], ["thread/read", true], ["check", false], ["thread/read", false, "invalid-native-id"],
		]) {
			await assert.rejects(request(method, { threadId: requestedId, includeTurns, detail: "thread not loaded: " + requestedId }),
				(error) => !(error instanceof NativeThreadNotLoadedError) && error.threadId === undefined &&
					error.message === "Native request rejected (code -32600)");
		}
	});
});

test("scoped stdio withholds its result when the owned group cannot be verified", async (t) => {
	const seed = await fakeNative(t, "send({ id: msg.id, result: { pid: process.pid } });");
	const kill = process.kill;
	let ownedPid;
	let observed;
	try {
		const exchange = withCodexStdio({ ...seed, signal: AbortSignal.timeout(5000) }, async ({ request }) => {
			const { pid } = await request("check", {});
			ownedPid = pid;
			t.mock.method(process, "kill", (group, signal) => {
				if (group === -pid && signal === 0) {
					const error = new Error("simulated process-group query denial");
					error.code = "EPERM";
					throw error;
				}
				return kill(group, signal);
			});
			return { result: "verified exchange before group check" };
		}).then((result) => { observed = result; });
		await assert.rejects(exchange, (error) => error instanceof NativeShutdownError && error.groupId === ownedPid);
		assert.equal(observed, undefined);
	} finally {
		t.mock.reset();
		if (ownedPid) assert.throws(() => kill(-ownedPid, 0), { code: "ESRCH" });
	}
});

test("shutdown canary requires a targeted completed wait before close and rejects other requests", async (t) => {
	const cases = [
		["wait then close"],
		["timeout then completed wait"],
		["skipped wait", /shutdown canary.*wait/u],
		["late wait", /shutdown canary.*wait/u],
		["unrelated wait", /shutdown canary.*wait/u],
		["nonterminal wait", /shutdown canary.*wait/u],
		["missing wait start", /shutdown canary.*wait/u],
		["mismatched wait IDs", /shutdown canary.*wait/u],
		["duplicate wait completion", /shutdown canary.*wait/u],
		["mismatched close IDs", /shutdown canary.*wait/u],
		["forbidden tool", /Unexpected native tool/u],
		["server request", /Unexpected native server request/u],
	];
	for (const [mode, error] of cases) {
		await t.test(mode, async (sub) => {
			const { cwd, root, rootTurn } = canaryFixture(leafRoutes[0]);
			const boot = { cwd, root, rootTurn, storyRoute, rootRoute, childId: oid(2), childTurn: oid(3), foreign: oid(4), mode };
			const seed = await fakeNative(sub, shutdownCanaryBehavior(boot), "msg.method !== 'initialize'");
			const result = withCodexStdio({ ...seed, signal: AbortSignal.timeout(5000) },
				(connection) => runShutdownCanary(connection, { cwd, head: "candidate", tree: "candidate-tree" }, async () => {}));
			if (error) await assert.rejects(result, error);
			else {
				const proof = await result;
				assert.equal(proof.descendants[0].closeEvidence, "ownedCloseAndUnreadableThread");
				assert.equal(proof.waitItemId, "native-wait");
				assert.equal(proof.closeItemId, "native-close");
			}
		});
	}
});

function shutdownCanaryBehavior(boot) {
	return "const fixture = " + JSON.stringify(boot) + ";" + `
		const { cwd, root, rootTurn, storyRoute, rootRoute, childId, childTurn, foreign, mode } = fixture;
		const reply = (result) => send({ id: msg.id, result });
		const event = (method, params) => send({ method, params });
		const collab = (method, id, tool, status, receiverThreadId, extra = {}) => event(method, {
			threadId: root.id, turnId: rootTurn,
			item: { type: "collabAgentToolCall", senderThreadId: root.id, id, tool, status,
				receiverThreadIds: [receiverThreadId], ...extra },
		});
		const finish = (threadId, id) => event("turn/completed", { threadId, turn: { id, status: "completed" } });
		const wait = () => {
			const target = mode === "unrelated wait" ? foreign : childId;
			if (mode !== "missing wait start") {
				collab("item/started", mode === "mismatched wait IDs" ? "other-wait" : "native-wait", "wait", "inProgress", target);
			}
			const completeWait = () => collab("item/completed", "native-wait", "wait", "completed", target, {
				agentsStates: { [target]: { status: mode === "nonterminal wait" ? "running" : "completed", message: null } },
			});
			completeWait();
			if (mode === "duplicate wait completion") completeWait();
		};
		if (msg.method === "thread/start") reply({ cwd, thread: root, model: rootRoute.model,
			modelProvider: "openai", reasoningEffort: rootRoute.effort, approvalsReviewer: "user", approvalPolicy: "never",
			instructionSources: [cwd + "/AGENTS.md"], sandbox: { type: "readOnly", networkAccess: false },
		});
		if (msg.method === "turn/start") {
			reply({ turn: { id: rootTurn } });
			if (mode === "forbidden tool") event("item/started", { item: { type: "commandExecution" } });
			if (mode === "server request") send({ id: 501, method: "item/commandExecution/requestApproval", params: {} });
			collab("item/completed", "native-spawn", "spawnAgent", "completed", childId, {
				model: storyRoute.model, reasoningEffort: storyRoute.effort,
			});
			finish(childId, childTurn);
			if (mode === "timeout then completed wait") {
				collab("item/started", "timed-out-wait", "wait", "inProgress", childId);
				collab("item/completed", "timed-out-wait", "wait", "completed", childId, { receiverThreadIds: [], agentsStates: {} });
			}
			if (mode !== "skipped wait" && mode !== "late wait") wait();
			collab("item/started", "native-close", "closeAgent", "inProgress", childId);
			if (mode === "late wait") wait();
			collab("item/completed", mode === "mismatched close IDs" ? "other-close" : "native-close", "closeAgent", "completed", childId, {
				agentsStates: { [childId]: { status: "completed", message: null } },
			});
			finish(root.id, rootTurn);
		}
		if (msg.method === "thread/read") send({ id: msg.id, error: {
			code: -32600, message: "thread not loaded: " + msg.params.threadId,
		} });
	`;
}
