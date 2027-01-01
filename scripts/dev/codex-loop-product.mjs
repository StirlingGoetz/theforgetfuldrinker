import { createInterface } from "node:readline";
import { frozenRoutes, startRoot, textInput } from "./codex-loop-canary.mjs";
import { demand, nativeIdPattern, NativeThreadNotLoadedError } from "./codex-loop-transport.mjs";

const approvalsSupported = new Set(["item/commandExecution/requestApproval", "item/fileChange/requestApproval"]);
const oneTimeDecisions = ["accept", "decline", "cancel"];
// Keep the relay bound aligned with the transport's 4 MiB stdio frame limit.
const approvalParamsLimit = 4 * 1024 * 1024;
const pendingApprovalLimit = 64;

/** One generic native root turn. The client relays operator input only. */
export async function runRootTurn(connection, cwd, route, prompt, verifyControls,
	{ stdin = process.stdin, stdout = process.stdout, binding, sandbox = "workspace-write",
		approvalPolicy = "on-request" } = {}) {
	const publish = (kind, data) => stdout.write(JSON.stringify({ kind, ...data }) + "\n");
	const root = await startRoot(connection, cwd, route, sandbox, approvalPolicy, binding?.releaseSafeguardsSha256);
	const approvals = new Map();
	const spawned = new Map();
	const terminal = new Map();
	const closed = new Set();
	const closeCalls = [];
	let turnId;
	let completion;
	let resolveCompletion;
	let rejectCompletion;
	const finished = new Promise((resolve, reject) => { resolveCompletion = resolve; rejectCompletion = reject; });
	finished.catch(() => {});
	const observe = ({ method, id, params }) => {
		if (id != null) {
			demand(approvalsSupported.has(method) && !approvals.has(id) && approvals.size < pendingApprovalLimit,
				"Unsupported or duplicate native operator request");
			demand(params && Buffer.byteLength(JSON.stringify(params)) <= approvalParamsLimit,
				"Oversized native operator request");
			const advertised = params.availableDecisions ?? oneTimeDecisions;
			demand(Array.isArray(advertised), "Invalid native approval choices");
			const allowed = advertised.filter((decision) => oneTimeDecisions.includes(decision));
			const refusal = allowed.includes("decline") ? "decline" : allowed.find((decision) => decision === "cancel");
			demand(refusal, "Native approval offers no supported one-time refusal");
			if (inputEnded || params.grantRoot != null) {
				connection.send({ id, result: { decision: refusal } });
				return;
			}
			approvals.set(id, { allowed, refusal });
			publish("approval", { id, method, availableOneTimeDecisions: allowed, params });
			return;
		}
		if (method === "model/rerouted") {
			demand(params?.fromModel === params?.toModel, "Native product model route was substituted");
		}
		if (method === "item/completed" && params?.item?.type === "agentMessage" && params.threadId === root.id) {
			publish("message", { threadId: root.id, turnId: params.turnId, text: params.item.text });
		}
		if (method === "item/completed" && params?.item?.type === "commandExecution") {
			const { id: itemId, status, exitCode } = params.item;
			publish("command-completed", { threadId: params.threadId, turnId: params.turnId,
				itemId, status, exitCode: exitCode ?? null });
		}
		if (method === "serverRequest/resolved") approvals.delete(params.requestId);
		if (method === "thread/closed" && spawned.has(params?.threadId)) closed.add(params.threadId);
		if (method === "item/completed" && params?.item?.type === "collabAgentToolCall") {
			const item = params.item;
			if (item.tool === "spawnAgent" && item.status === "completed") {
				demand(frozenRoutes.some(({ model, effort }) => model === item.model && effort === item.reasoningEffort),
					"Native worker started on a route outside the qualified set");
				demand(Array.isArray(item.receiverThreadIds) && item.receiverThreadIds.length === 1 &&
						item.senderThreadId === params.threadId && typeof item.receiverThreadIds[0] === "string" &&
						nativeIdPattern.test(item.receiverThreadIds[0]) &&
					item.receiverThreadIds[0] !== root.id && !spawned.has(item.receiverThreadIds[0]),
					"Native spawn returned invalid or duplicate worker identity");
				spawned.set(item.receiverThreadIds[0], item.senderThreadId);
			}
			if (item.tool === "closeAgent" && item.status === "completed" && Array.isArray(item.receiverThreadIds) &&
				item.receiverThreadIds.length === 1 && item.senderThreadId === params.threadId &&
				typeof item.id === "string" && item.id.length && typeof params.turnId === "string" && nativeIdPattern.test(params.turnId)) {
				const [target] = item.receiverThreadIds;
				const parent = spawned.get(target);
				const sender = item.senderThreadId;
				if (parent && (parent === sender || sender === root.id && spawned.get(parent) === root.id)) {
					closeCalls.push({ target, sender, turn: params.turnId });
				}
			}
			publish("collaboration", { threadId: params.threadId, turnId: params.turnId,
				tool: item.tool, status: item.status, sender: item.senderThreadId, receivers: item.receiverThreadIds,
				model: item.model, effort: item.reasoningEffort });
		}
		if (method === "turn/completed" && params.threadId !== root.id) {
			terminal.set(params.threadId, params.turn);
			publish("descendant-completed", { threadId: params.threadId, turnId: params.turn.id, status: params.turn.status });
		}
		if (method === "turn/completed" && params.threadId === root.id) {
			completion = params.turn;
			resolveCompletion(completion);
		}
	};
	const input = createInterface({ input: stdin, terminal: false, crlfDelay: Infinity });
	let operator = Promise.resolve();
	const handle = (line) => {
		operator = operator.then(async () => {
			demand(Buffer.byteLength(line) <= 256 * 1024, "Oversized operator input");
			const command = JSON.parse(line);
			demand(turnId && !completion, "Operator input arrived outside the active root turn");
			if (command.kind === "steer") {
				await verifyControls();
				await connection.request("turn/steer", {
					threadId: root.id, expectedTurnId: turnId, input: textInput(command.text),
				});
			} else if (command.kind === "approval") {
				demand(approvals.get(command.id)?.allowed.includes(command.decision),
					"No matching native approval request");
				approvals.delete(command.id);
				connection.send({ id: command.id, result: { decision: command.decision } });
			} else if (command.kind === "interrupt") {
				await connection.request("turn/interrupt", { threadId: root.id, turnId });
			} else {
				throw new Error("Unsupported operator input");
			}
		});
		operator.catch(rejectCompletion);
	};
	let inputEnded = false;
	const endInput = () => {
		inputEnded = true;
		operator = operator.then(() => {
			for (const [id, { refusal }] of approvals) {
				connection.send({ id, result: { decision: refusal } });
				approvals.delete(id);
			}
		});
		operator.catch(rejectCompletion);
	};

	connection.events.on("event", observe);
	connection.events.on("fault", rejectCompletion);
	input.pause();
	input.on("close", endInput);
	try {
		await verifyControls();
		const ownerContext = "Project 015 launcher context. Your authoritative native root thread ID is " + root.id +
			". Record this actual ID for loop ownership. Follow the authorized scope below. " +
			(binding ? "The launch checkout is bound to Git commit " + binding.head + " and tree " + binding.tree +
				". Read pinned committed planning and implementation records through Git. Existing uncommitted notes, if any, belong to other work. " : "") +
			"Finish or checkpoint the authorized work in the native loop, and reconcile all descendants before the root turn ends.\n\n";
		const started = await connection.request("turn/start", { threadId: root.id, input: textInput(ownerContext + prompt) });
		turnId = started?.turn?.id;
		demand(typeof turnId === "string" && turnId.length > 0, "Invalid native product turn identity");
		publish("started", { threadId: root.id, turnId, model: route.model, effort: route.effort });
		input.on("line", handle);
		input.resume();
		const turn = await finished;
		await operator;
		demand(turn.id === turnId && !approvals.size, "Native product turn or operator state did not reconcile");
		const descendants = [];
		const closeTargets = new Set(closeCalls.filter((call) => call.sender !== root.id || call.turn === turnId)
			.map(({ target }) => target));
		demand([...terminal.keys()].every((id) => spawned.has(id)), "Observed an unowned native descendant turn");
		for (const [id, parentId] of spawned) {
			const depth = parentId === root.id ? 1 : spawned.get(parentId) === root.id ? 2 : null;
			demand(depth !== null, "Observed native worker lineage is outside the project hierarchy");
			const lastTurn = terminal.get(id);
			let metadata;
			let closeEvidence;
			try {
				metadata = await connection.request("thread/read", { threadId: id, includeTurns: false });
			} catch (error) {
				// The tool item reflects a pre-close status, even after some shutdown failures.
				const ownedClose = closeTargets.has(id) || closeTargets.has(parentId);
				if (!(error instanceof NativeThreadNotLoadedError && error.threadId === id &&
					(ownedClose || closed.has(id)))) throw error;
				closeEvidence = ownedClose ? "ownedCloseAndUnreadableThread" : "threadClosedNotification";
			}
			let state = "closed";
			if (!closeEvidence) {
				demand(lastTurn && ["completed", "failed", "interrupted"].includes(lastTurn.status),
					"Observed native worker has no terminal turn or explicit close");
				state = metadata?.thread?.status?.type;
				const ancestry = metadata?.thread?.source?.subAgent?.thread_spawn;
				demand(metadata?.thread?.id === id && metadata.thread.parentThreadId === parentId &&
					ancestry?.parent_thread_id === parentId && ancestry.depth === depth && ["idle", "notLoaded"].includes(state),
					"Observed native worker is still active or could not be reconciled");
			}
			descendants.push({ id, parentId, depth, lastTurnId: lastTurn?.id ?? null, lastTurnStatus: lastTurn?.status ?? null,
				state, ...(closeEvidence ? { closeEvidence } : {}) });
		}
		publish("completed", { threadId: root.id, turnId, status: turn.status });
		demand(turn.status === "completed", "Native product turn ended with status " + turn.status);
		return { threadId: root.id, turnId, rootStatus: turn.status, descendants };
	} finally {
		connection.events.removeListener("event", observe);
		connection.events.removeListener("fault", rejectCompletion);
		input.removeListener("line", handle);
		input.removeListener("close", endInput);
		input.close();
	}
}
