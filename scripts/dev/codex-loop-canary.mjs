import { randomUUID } from "node:crypto";
import { userInfo } from "node:os";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { demand, nativeIdPattern, sha256 } from "./codex-loop-transport.mjs";

// Resolve the reviewed file from the OS account, never a caller-supplied home override.
export const releaseSafeguardsPath = join(userInfo().homedir, ".codex", "AGENTS.md");
export const releaseSafeguardsPin = "7642efada49baebcc81c1fe3b4819d89ef02cdf8ebc7cc745d897ee4224270f2";

export const rootRoute = Object.freeze({ model: "gpt-6.1-sol", effort: "high" });
export const storyRoute = Object.freeze({ model: "gpt-6.1-sol", effort: "medium" });
export const leafRoutes = Object.freeze([
	{ model: "gpt-6.1-sol", effort: "low" },
	{ model: "gpt-6-luna", effort: "medium" },
	{ model: "gpt-6.1-terra", effort: "high" },
	{ model: "gpt-6-astra", effort: "high" },
]);
export const frozenRoutes = Object.freeze([rootRoute, storyRoute, ...leafRoutes]);

export function textInput(text) {
	demand(typeof text === "string" && text.trim() && Buffer.byteLength(text) <= 128 * 1024, "Invalid native root input");
	return [{ type: "text", text, text_elements: [] }];
}

export async function startRoot(connection, cwd, route, sandbox = "workspace-write", approvalPolicy = "on-request",
	releaseSafeguardsSha256 = null) {
	const writable = sandbox === "workspace-write";
	demand(writable || sandbox === "read-only", "Unsupported native sandbox");
	demand(approvalPolicy === "on-request" || !writable && approvalPolicy === "never", "Unsupported native approval policy");
	const started = await connection.request("thread/start", {
		cwd, model: route.model, modelProvider: "openai", allowProviderModelFallback: false,
		config: { model_reasoning_effort: route.effort }, ephemeral: true,
		historyMode: "paginated", sandbox,
		approvalPolicy, approvalsReviewer: "user",
	});
	const root = started?.thread;
	const expectedSources = [join(cwd, "AGENTS.md")];
	if (releaseSafeguardsSha256 !== null) {
		demand(releaseSafeguardsSha256 === releaseSafeguardsPin, "Native root route, source or permission mismatch");
		expectedSources.unshift(releaseSafeguardsPath);
	}
	demand(root && nativeIdPattern.test(root.id) && root.cwd === cwd && started.cwd === cwd &&
		root.ephemeral === true && root.path === null && root.parentThreadId === null &&
		root.forkedFromId === null && root.source === "vscode" && root.model === route.model && started.model === route.model &&
		root.modelProvider === "openai" && started.modelProvider === "openai" &&
		started.reasoningEffort === route.effort && root.reasoningEffort === route.effort &&
		started.sandbox?.type === (writable ? "workspaceWrite" : "readOnly") && started.sandbox.networkAccess === false &&
		(!writable || started.sandbox.writableRoots?.length === 0) && started.approvalPolicy === approvalPolicy &&
		started.approvalsReviewer === "user" &&
		isDeepStrictEqual(started.instructionSources, expectedSources),
	"Native root route, source or permission mismatch");
	return root;
}

export function collectCanaryEvent(trace, { method, params, id }) {
	demand(id == null, "Unexpected native server request during harmless canary");
	if (method === "model/rerouted") {
		demand(params?.fromModel === params?.toModel, "Native canary model route was substituted");
	}
	if (method === "thread/started") trace.started.push(params.thread);
	if (method === "turn/completed") trace.completed.push({ thread: params.threadId, id: params.turn.id, status: params.turn.status });
	if (method !== "item/completed" && method !== "item/started") return;
	const item = params.item;
	if (item.type === "collabAgentToolCall") {
		trace.collaboration.push({
			event: method, thread: params.threadId, turn: params.turnId, id: item.id, tool: item.tool,
			status: item.status, sender: item.senderThreadId, receivers: item.receiverThreadIds,
			model: item.model, effort: item.reasoningEffort,
		});
	}
	if (method === "item/completed" && item.type === "commandExecution") trace.commands.push({ thread: params.threadId, turn: params.turnId,
		status: item.status, exitCode: item.exitCode, command: item.command, output: item.aggregatedOutput });
}

function normalizeThread(thread, cwd, route, parent, depth) {
	const spawn = thread?.source?.subAgent?.thread_spawn;
	const reportedRole = thread?.agentRole;
	const sourceRole = spawn?.agent_role;
	// V1 records an omitted role as null. The admitted release applies default
	// to both forms before spawning, and the launcher excludes role overrides.
	demand(depth === 0 ? reportedRole === null :
		(reportedRole === null || reportedRole === "default") && sourceRole === reportedRole,
	"Native canary role metadata disagrees at depth " + depth + " (thread " +
		String(reportedRole).slice(0, 32) + ", source " + String(sourceRole).slice(0, 32) + ")");
	demand(thread && nativeIdPattern.test(thread.id) && thread.cwd === cwd && thread.cliVersion === "0.180.0" &&
		thread.ephemeral === true && thread.path === null && thread.forkedFromId === null &&
		thread.parentThreadId === parent && thread.modelProvider === "openai" && thread.model === route.model &&
		thread.reasoningEffort === route.effort &&
		(depth === 0 ? !spawn : spawn?.parent_thread_id === parent && spawn.depth === depth),
	"Native canary thread source, ancestry or route mismatch at depth " + depth);
	return { id: thread.id, parent, depth, model: route.model, effort: route.effort,
		ephemeral: true, path: null, fork: null, provider: "openai",
		reportedRole, sourceRole: sourceRole ?? null, effectiveRole: depth === 0 ? null : "default" };
}

export function verifyCanaryTrace({ cwd, root, rootTurn, leafRoute, trace, skillSha256 }) {
	const { started, completed, collaboration, commands } = trace;
	const spawns = collaboration.filter(({ event, tool }) => event === "item/completed" && tool === "spawnAgent");
	const waits = collaboration.filter(({ tool }) => tool === "wait");
	demand(spawns.length === 2 && waits.length >= 4 && collaboration.every(({ tool }) => ["spawnAgent", "wait"].includes(tool)),
	"Incomplete or unexpected native collaboration");
	const [rootSpawn, storySpawn] = spawns;
	const [storyId] = rootSpawn.receivers ?? [];
	const [leafId] = storySpawn.receivers ?? [];
	const ids = [root.id, storyId, leafId];
	demand(ids.every((id) => nativeIdPattern.test(id)) && new Set(ids).size === 3 &&
		started.length === 3 && ids.every((id) => started.some((thread) => thread.id === id)),
	"Native canary requires exactly three observed unique threads");
	const turns = ids.map((thread) => completed.find((turn) => turn.thread === thread));
	demand(completed.length === 3 && turns.every((turn) => turn?.status === "completed" && nativeIdPattern.test(turn.id)) &&
		new Set(turns.map(({ id }) => id)).size === 3 && turns[0].id === rootTurn &&
		completed[0].thread === leafId && completed[1].thread === storyId && completed[2].thread === root.id,
	"Native canary completion or turn correlation mismatch");
	for (const [index, spawn] of spawns.entries()) {
		const route = index === 0 ? storyRoute : leafRoute;
		const spawnBegins = collaboration.filter((event) => event.event === "item/started" &&
			event.tool === "spawnAgent" && event.id === spawn.id && event.sender === spawn.sender &&
			event.thread === spawn.thread && event.turn === spawn.turn && event.status === "inProgress");
		demand(spawnBegins.length === 1, "Native spawn is missing its corresponding start");
		const fromParent = (event) => event.thread === ids[index] && event.sender === ids[index] &&
			event.turn === turns[index].id;
		const targetsChild = (event) => event.receivers?.length === 1 && event.receivers[0] === ids[index + 1];
		const waitBegins = waits.filter((event) => fromParent(event) && event.event === "item/started");
		const waitEnds = waits.filter((event) => fromParent(event) && event.event === "item/completed");
		demand(fromParent(spawn) && targetsChild(spawn) && spawn.status === "completed" &&
			spawn.model === route.model && spawn.effort === route.effort &&
			waitBegins.length > 0 && waitBegins.length === waitEnds.length &&
			new Set(waitEnds.map(({ id }) => id)).size === waitEnds.length &&
			waitBegins.every((event) => event.status === "inProgress" && targetsChild(event)) &&
			new Set(waitBegins.map(({ id }) => id)).size === waitBegins.length &&
			waitEnds.every((event) => event.status === "completed" &&
				(targetsChild(event) || event.receivers?.length === 0) &&
				waitBegins.filter(({ id }) => id === event.id).length === 1) &&
			waitEnds.some(targetsChild), "Native canary spawn or targeted V1 wait mismatch");
	}
	demand(collaboration.every((event) => event.sender === event.thread && ids.slice(0, 2).includes(event.sender)) &&
		collaboration.filter(({ tool, event }) => tool === "spawnAgent" && event === "item/started").length === 2,
	"Unexpected descendant collaboration or incomplete spawn-start events");
	const actors = ids.map((id, index) => normalizeThread(started.find((thread) => thread.id === id), cwd,
		[rootRoute, storyRoute, leafRoute][index], ids[index - 1] ?? null, index));
	demand(commands.length === 1 && commands[0].thread === leafId && commands[0].turn === turns[2].id &&
		commands[0].status === "completed" && commands[0].exitCode === 0 &&
		typeof commands[0].command === "string" && /\bsha256sum\b/u.test(commands[0].command) &&
		commands[0].output?.trim().split(/\s+/u)[0] === skillSha256,
	"Native canary leaf did not produce the installed BMAD digest through one successful shell command (" +
		commands.length + " command completions, " + commands.filter((command) => command.thread === leafId).length + " leaf)");
	const proof = {
		actors, turns, spawns, waits, skillSha256,
		skillRead: { threadId: leafId, turnId: turns[2].id, status: commands[0].status,
			exitCode: commands[0].exitCode, commandSha256: sha256(commands[0].command) },
		freshness: "ephemeral parents with no persisted history; a V1 full-history fork requires a parent rollout",
		leafDelegation: "attested V1 tool planner omits collaboration at depth 2 with next depth 3",
		providerObservedModel: null, providerObservedEffort: null, directLeafToolInventory: null,
		attemptedLeafDenial: null,
	};
	verifyNativeChain(proof, leafRoute, skillSha256);
	return proof;
}

export function verifyNativeChain(chain, leafRoute, skillSha256) {
	demand(chain?.actors?.length === 3 && chain.turns?.length === 3 && chain.spawns?.length === 2 &&
		Array.isArray(chain.waits) && chain.waits.length >= 4 && chain.skillSha256 === skillSha256 &&
		chain.providerObservedModel === null && chain.providerObservedEffort === null &&
		chain.directLeafToolInventory === null, "Native qualification chain is incomplete");
	const ids = chain.actors.map((actor) => actor.id);
	demand(chain.skillRead?.threadId === ids[2] && chain.skillRead.turnId === chain.turns[2].id &&
		chain.skillRead.status === "completed" && chain.skillRead.exitCode === 0 &&
		/^[a-f0-9]{64}$/u.test(chain.skillRead.commandSha256), "Native receipt lacks the leaf skill command execution");
	const routes = [rootRoute, storyRoute, leafRoute];
	demand(new Set(ids).size === 3 && new Set(chain.turns.map(({ id }) => id)).size === 3,
		"Native chain reused an actor or turn");
	for (const [index, actor] of chain.actors.entries()) {
		const turn = chain.turns[index];
		demand(nativeIdPattern.test(actor.id) && actor.parent === (ids[index - 1] ?? null) && actor.depth === index &&
			actor.ephemeral === true && actor.path === null && actor.fork === null && actor.provider === "openai" &&
			actor.model === routes[index].model && actor.effort === routes[index].effort &&
			actor.reportedRole === actor.sourceRole &&
			(index === 0 ? actor.reportedRole === null && actor.effectiveRole === null :
				(actor.reportedRole === null || actor.reportedRole === "default") && actor.effectiveRole === "default") &&
			turn.thread === actor.id && nativeIdPattern.test(turn.id) && turn.status === "completed",
		"Native receipt actor lineage, freshness or route mismatch");
		if (index === 2) continue;
		const provesTarget = (event) => event.event === "item/completed" && event.status === "completed" &&
			event.thread === actor.id && event.turn === turn.id && event.sender === actor.id &&
			event.receivers?.length === 1 && event.receivers[0] === ids[index + 1];
		const spawn = chain.spawns[index];
		demand(spawn.tool === "spawnAgent" && provesTarget(spawn) && spawn.model === routes[index + 1].model &&
			spawn.effort === routes[index + 1].effort && chain.waits.some((event) => event.tool === "wait" && provesTarget(event)),
		"Native receipt lacks a corresponding typed spawn or targeted V1 wait");
	}
}

function traceSummary(trace) {
	return {
		counts: { collab: trace.collaboration.length, turns: trace.completed.length, commands: trace.commands.length },
		collab: trace.collaboration.slice(0, 20).map(({ receivers, ...event }) => ({
			...event, receivers: Array.isArray(receivers) ? receivers.slice(0, 4) : null,
			receiverCount: Array.isArray(receivers) ? receivers.length : null,
		})),
		turns: trace.completed.slice(0, 8),
		commands: trace.commands.slice(0, 8).map(({ thread, turn, status, exitCode }) => ({ thread, turn, status, exitCode })),
	};
}

export async function runCanary(connection, cwd, leafRoute, skillPath, skillSha256, sandbox, verifyControls, releaseSafeguardsSha256) {
	const trace = { started: [], completed: [], collaboration: [], commands: [] };
	const nonce = randomUUID();
	const leaf = "Harmless Project 015 BMAD canary " + nonce +
		". Use the native exec_command shell tool exactly once with cmd sha256sum -- " + skillPath +
		". Return the result; make no changes, spawn no agents, and run no other command.";
	const spawnAndWait = (route, message) => "Call native multi_agent_v1.spawn_agent exactly once with the JSON below. " +
		"Submit every field unchanged.\n" + JSON.stringify({
			agent_type: "default", fork_context: false, model: route.model, reasoning_effort: route.effort, message,
		}) + "\n" +
		'Call native multi_agent_v1.wait_agent with {"targets":["<returned agent ID>"],"timeout_ms":120000}. ' +
		"Substitute the actual returned ID. Call the targeted wait at least once even if you already received a completion notification. " +
		"Repeat the same wait if it times out. Return completion. Use no other tools.";
	const story = "Harmless Project 015 story canary. " + spawnAndWait(leafRoute, leaf);
	const prompt = "Harmless Project 015 BMAD root canary. " + spawnAndWait(storyRoute, story);
	let rootId;
	let resolveFinish;
	let rejectFinish;
	const finished = new Promise((resolve, reject) => { resolveFinish = resolve; rejectFinish = reject; });
	finished.catch(() => {});
	const observe = (event) => {
		collectCanaryEvent(trace, event);
		if (event.method === "turn/completed" && event.params.threadId === rootId) resolveFinish(event.params.turn);
	};
	connection.events.on("event", observe);
	connection.events.on("fault", rejectFinish);
	try {
		const root = await startRoot(connection, cwd, rootRoute, sandbox, "on-request", releaseSafeguardsSha256);
		rootId = root.id;
		await verifyControls();
		const response = await connection.request("turn/start", { threadId: rootId, input: textInput(prompt) });
		const rootTurn = response?.turn?.id;
		demand(nativeIdPattern.test(rootTurn), "Invalid native canary root turn");
		const completion = await finished;
		demand(completion.id === rootTurn, "Native canary root turn changed");
		const childIds = trace.collaboration.filter(({ event, tool, status }) =>
			event === "item/completed" && tool === "spawnAgent" && status === "completed")
			.flatMap(({ receivers }) => receivers);
		demand(childIds.length === 2 && childIds.every((id) => nativeIdPattern.test(id)), "Native canary did not spawn two readable children");
		for (const child of childIds) {
			const prior = trace.started.findIndex(({ id }) => id === child);
			const response = await connection.request("thread/read", { threadId: child, includeTurns: false });
			demand(response?.thread?.id === child, "Native thread/read returned the wrong child");
			if (prior === -1) trace.started.push(response.thread);
			else {
				const observed = trace.started[prior];
				demand(observed.parentThreadId === response.thread.parentThreadId &&
					observed.ephemeral === response.thread.ephemeral &&
					(observed.model == null || observed.model === response.thread.model) &&
					(observed.reasoningEffort == null || observed.reasoningEffort === response.thread.reasoningEffort),
				"Native child start disagrees with its authoritative thread/read metadata");
				trace.started[prior] = response.thread;
			}
		}
		return { ...verifyCanaryTrace({ cwd, root, rootTurn, leafRoute, trace, skillSha256 }), promptSha256: sha256(prompt) };
	} catch (error) {
		process.stderr.write(JSON.stringify({
			kind: "native-canary-failure", leafRoute, rootId: rootId ?? null, observed: traceSummary(trace),
		}) + "\n");
		throw error;
	} finally {
		connection.events.removeListener("event", observe);
		connection.events.removeListener("fault", rejectFinish);
	}
}
