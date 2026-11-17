import assert from "node:assert/strict";
import { chmod, mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { leafRoutes, rootRoute, storyRoute, verifyCanaryTrace } from "../dev/codex-loop-canary.mjs";
import { effectiveIdentity, verifyPrimaryResidue, verifyReceipt, verifyRoleLayers } from "../dev/codex-loop-launch.mjs";
import { listModels, sha256, withCodexStdio } from "../dev/codex-loop-transport.mjs";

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
		id: [epic, story, leaf][depth], cwd, cliVersion: "0.167.1", ephemeral: true, path: null,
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
	const receipt = { schemaVersion: 1, status: "qualified", binding,
		cleanup: { scopedCatalogRemoved: true, processGroupClear: true },
		nativeChains: leafRoutes.map((route, i) => verifyCanaryTrace(canaryFixture(route, (i + 1) * 10))) };
	verifyReceipt(receipt, binding);
	assert.throws(() => verifyReceipt(receipt, { ...binding, tree: "other" }), /does not match/u);
	for (const mutate of [
		(value) => { value.cleanup.processGroupClear = false; },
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

async function fakeNative(t, behavior) {
	const cwd = await mkdtemp(join(tmpdir(), "project015-codex-fake-"));
	t.after(() => rm(cwd, { recursive: true, force: true }));
	const executable = join(cwd, "native.cjs");
	await writeFile(executable, "#!" + process.execPath + "\n" + [
		"const readline = require('node:readline');",
		"const send = (msg) => console.log(JSON.stringify(msg));",
		"readline.createInterface({input:process.stdin}).on('line', line => {",
		" const msg = JSON.parse(line);",
		" if (msg.method === 'initialize') send({ id: msg.id, result: { userAgent: 'codex/0.167.1' } });",
		" if (msg.method === 'check') { " + behavior + " }",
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

test("product client relays scoped operator approvals and forwards the same root turn", async () => {
	const { EventEmitter } = await import("node:events");
	const { PassThrough } = await import("node:stream");
	const { runRootTurn } = await import("../dev/codex-loop-product.mjs");
	const { cwd, root, rootTurn } = canaryFixture(leafRoutes[0]);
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
				reasoningEffort: rootRoute.effort, approvalPolicy: "on-request", instructionSources: [cwd + "/AGENTS.md"],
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
		stdin,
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
	}, { stdin: blockedInput, stdout: { write: () => true } }), /role source changed/u);
	blockedInput.destroy();
	assert.deepEqual(requests.slice(requestStart).map(([method]) => method), ["thread/start"]);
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
						reasoningEffort: rootRoute.effort, approvalPolicy: "on-request", instructionSources: [cwd + "/AGENTS.md"],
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
