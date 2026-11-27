import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { EventEmitter } from "node:events";
import { setTimeout as delay } from "node:timers/promises";

const lineLimit = 4 * 1024 * 1024;
const stderrLimit = 2 * 1024 * 1024;
const decoder = new TextDecoder("utf-8", { fatal: true });
const handshakeMs = 15_000;

export class NativeShutdownError extends Error {
	constructor(groupId, cause) {
		super("Could not verify closure of owned native process group " + (groupId ?? "(unknown)"), { cause });
		this.groupId = groupId;
	}
}
// Do not retain arbitrary server error text in launcher errors.
export class NativeThreadNotLoadedError extends Error {
	constructor(threadId) {
		super("Native request rejected (code -32600)");
		this.threadId = threadId;
	}
}

export const nativeIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/u;
export const sha256 = (value) => createHash("sha256").update(value).digest("hex");

export function demand(condition, message) {
	if (!condition) throw new Error(message);
}

function signalGroup(pid, signal) {
	if (!pid) return false;
	try {
		process.kill(-pid, signal);
		return true;
	} catch (error) {
		if (error.code === "ESRCH") return false;
		throw new NativeShutdownError(pid, error);
	}
}

function nativeProcess(executable, args, cwd) {
	const process = spawn(executable, args, {
		cwd, detached: true, shell: false, stdio: ["pipe", "pipe", "pipe"],
	});
	const events = new EventEmitter();
	const closed = new Promise((resolve) => process.once("close", (code, signal) => resolve({ code, signal })));
	process.on("error", () => events.emit("failed", "Native process error"));
	for (const stream of [process.stdin, process.stdout, process.stderr]) {
		stream.on("error", () => events.emit("failed", "Native process stream error"));
	}
	let diagnostics = 0;
	process.stderr.on("data", (chunk) => {
		diagnostics += chunk.length;
		if (diagnostics > stderrLimit) events.emit("failed", "Native diagnostics exceeded limit");
	});
	return { process, events, closed };
}

async function reap({ process, closed }, graceful) {
	process.stdin.end();
	let exit;
	const observed = closed.then((value) => { exit = value; });
	await Promise.race([observed, delay(graceful ? 1500 : 200)]);
	if (!exit || signalGroup(process.pid, 0)) {
		signalGroup(process.pid, "SIGTERM");
		await Promise.race([observed, delay(450)]);
		if (signalGroup(process.pid, 0)) {
			signalGroup(process.pid, "SIGKILL");
			for (let tries = 0; tries < 25 && signalGroup(process.pid, 0); tries++) await delay(40);
		}
	}
	if (signalGroup(process.pid, 0) || !exit) throw new NativeShutdownError(process.pid);
	if (graceful) demand(exit.code === 0 && !exit.signal, "Native process did not exit cleanly");
}

export async function readTypedCatalog(executable, cwd, signal) {
	const owned = nativeProcess(executable, ["debug", "models"], cwd);
	const buffers = [];
	let length = 0;
	const timed = AbortSignal.any([signal, AbortSignal.timeout(handshakeMs)]);
	try {
		const exit = await new Promise((resolve, reject) => {
			const fail = (message) => reject(new Error(message));
			const cancel = () => fail("Typed catalog observation interrupted or timed out");
			timed.addEventListener("abort", cancel, { once: true });
			owned.events.on("failed", fail);
			owned.closed.then(resolve);
			owned.process.stdout.on("data", (chunk) => {
				length += chunk.length;
				if (length > lineLimit) fail("Typed catalog exceeded limit");
				else buffers.push(chunk);
			});
			if (timed.aborted) cancel();
		});
		demand(exit.code === 0 && length > 0, "Typed catalog command failed");
		return decoder.decode(Buffer.concat(buffers));
	} finally {
		await reap(owned, false);
	}
}

export async function withCodexStdio({ executable, cwd, selector, signal }, use) {
	demand(!signal.aborted, "Native stdio cancelled before launch");
	const args = ["-c", "features.apps=false", "app-server", "--stdio"];
	if (selector) args.unshift("-c", "model_catalog_json=" + JSON.stringify(selector));
	const owned = nativeProcess(executable, args, cwd);
	const { process, events, closed } = owned;
	const pending = new Map();
	let buffer = Buffer.alloc(0);
	let failure;
	let finish = false;
	let nextId = 0;

	function fail(message) {
		if (failure || finish) return;
		failure = new Error(message);
		for (const request of pending.values()) request.reject(failure);
		events.emit("fault", failure);
	}
	const onAbort = () => fail("Native stdio interrupted or timed out");
	events.on("failed", fail);
	signal.addEventListener("abort", onAbort, { once: true });
	closed.then(() => fail("Native stdio closed unexpectedly"));

	function send(value) {
		if (failure) throw failure;
		const line = JSON.stringify(value) + "\n";
		demand(Buffer.byteLength(line) <= lineLimit && process.stdin.writable, "Native request exceeds limit or pipe is closed");
		process.stdin.write(line);
	}

	function request(method, params) {
		demand(pending.size < 32, "Too many pending native requests");
		const id = ++nextId;
		return new Promise((resolve, reject) => {
			const timeout = setTimeout(() => fail("Native " + method + " timed out"), handshakeMs);
			const threadId = method === "thread/read" && params?.includeTurns === false &&
				typeof params.threadId === "string" && nativeIdPattern.test(params.threadId) ? params.threadId : undefined;
			pending.set(id, { resolve, reject, timeout, threadId });
			try {
				send({ id, method, params });
			} catch (error) {
				reject(error);
			}
		}).finally(() => {
			clearTimeout(pending.get(id)?.timeout);
			pending.delete(id);
		});
	}

	process.stdout.on("data", (chunk) => {
		if (failure) return;
		buffer = Buffer.concat([buffer, chunk]);
		let newline;
		try {
			while ((newline = buffer.indexOf(10)) !== -1) {
				demand(newline <= lineLimit, "Native stdio line exceeded limit");
				const message = JSON.parse(decoder.decode(buffer.subarray(0, newline)));
				buffer = buffer.subarray(newline + 1);
				if (typeof message?.method === "string" && !("result" in message) && !("error" in message)) {
					try {
						events.emit("event", message);
					} catch (error) {
						fail(error instanceof Error ? error.message : "Rejected native notification");
						return;
					}
					continue;
				}
				const matching = pending.get(message?.id);
				demand(matching && Number.isSafeInteger(message?.id) &&
					Object.hasOwn(message, "result") !== Object.hasOwn(message, "error"), "Unexpected native response");
				pending.delete(message.id);
				clearTimeout(matching.timeout);
				if (Object.hasOwn(message, "error")) {
					const { code, message: detail } = message.error ?? {};
					const { threadId } = matching;
					// The admitted version uses this exact error for an unavailable thread view.
					matching.reject(threadId && code === -32600 && detail === "thread not loaded: " + threadId
						? new NativeThreadNotLoadedError(threadId)
						: new Error("Native request rejected (code " + Number(code) + ")"));
				} else {
					matching.resolve(message.result);
				}
			}
			demand(buffer.length <= lineLimit, "Native stdio line exceeded limit");
		} catch {
			fail("Invalid native stdio message or notification");
		}
	});

	const fault = new Promise((_, reject) => events.once("fault", reject));
	fault.catch(() => {});
	let success = false;
	try {
		if (signal.aborted) onAbort();
		const initialized = await request("initialize", {
			clientInfo: { name: "project_015_loop", version: "1" },
			capabilities: { experimentalApi: true },
		});
		demand(typeof initialized?.userAgent === "string" && /\b0\.171\.0\b/u.test(initialized.userAgent), "Unexpected native version");
		send({ method: "initialized" });
		const result = await Promise.race([use({ request, send, events, signal }), fault]);
		demand(!failure && !pending.size && !buffer.length, "Native stdio ended with an incomplete exchange");
		success = true;
		return result;
	} finally {
		finish = true;
		signal.removeEventListener("abort", onAbort);
		for (const { timeout, reject } of pending.values()) {
			clearTimeout(timeout);
			reject(new Error("Owned native connection closed"));
		}
		await reap(owned, success);
		demand(!success || !buffer.length, "Incomplete native stdio frame at shutdown");
	}
}

export async function listModels(request) {
	const data = [];
	const cursors = new Set();
	let cursor;
	for (let page = 0; page < 16; page++) {
		const result = await request("model/list", { cursor, limit: 32, includeHidden: false });
		demand(Array.isArray(result?.data) && result.data.length > 0, "Incomplete native model/list page");
		data.push(...result.data);
		demand(data.length <= 128, "Native model/list exceeds supported row limit");
		cursor = result.nextCursor;
		if (cursor === null) return { data, nextCursor: null };
		demand(typeof cursor === "string" && cursor.length > 0 && cursor.length <= 1024 && !cursors.has(cursor),
			"Invalid native model/list cursor");
		cursors.add(cursor);
	}
	throw new Error("Incomplete native model/list pagination");
}
