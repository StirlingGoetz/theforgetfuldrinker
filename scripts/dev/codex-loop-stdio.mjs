import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { createReadStream, rmSync } from "node:fs";
import { access, chmod, lstat, mkdtemp, readFile, realpath, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { selectCodexLoopCatalog } from "./codex-loop-catalog.mjs";

const projectRoot = fileURLToPath(new URL("../../", import.meta.url));
const maxStdoutBytes = 2 * 1024 * 1024;
const maxStderrBytes = 128 * 1024;
const deadlineMs = 10_000;
const shutdownMs = 500;
const hash = (data) => createHash("sha256").update(data).digest("hex");

const activeInspections = new Set();
const hostSignals = ["SIGINT", "SIGTERM"];
let pendingHostSignal;

function interruptInspections(signal) {
	// Run before host listeners so even a one-shot listener retains its normal behavior.
	if (process.listenerCount(signal) === 1) pendingHostSignal ??= signal;
	for (const inspection of activeInspections) inspection.abort();
}

function check(condition, message) {
	if (!condition) throw new Error(message);
}

export async function verifyExecutable(path, sha256, signal) {
	check(typeof path === "string" && path === resolve(path) && /^[a-f0-9]{64}$/u.test(sha256),
		"Invalid native executable binding");
	const stat = await lstat(path);
	check(stat.isFile() && stat.size > 0 && stat.size <= 512 * 1024 * 1024 && await realpath(path) === path,
		"Invalid native executable path");
	await access(path, 1);
	const digest = createHash("sha256");
	for await (const chunk of createReadStream(path, { signal, end: stat.size - 1 })) digest.update(chunk);
	const final = await lstat(path);
	check(digest.digest("hex") === sha256 && final.size === stat.size && final.ino === stat.ino &&
		final.dev === stat.dev && final.ctimeMs === stat.ctimeMs,
		"Native executable digest mismatch");
}

export function verifyConfig({ config, origins } = {}, cwd, selector) {
	const dotCodexFolder = join(cwd, ".codex");
	for (const [key, value] of [["max_depth", 2], ["max_concurrent_threads_per_session", 3]]) {
		const origin = origins?.["agents." + key]?.name;
		check(config?.agents?.[key] === value && origin?.type === "project" &&
			origin.dotCodexFolder === dotCodexFolder, "Effective project agent configuration mismatch");
	}
	check(config.model_catalog_json === selector && origins?.model_catalog_json?.name?.type === "sessionFlags",
		"Effective scoped catalog mismatch");
	check(config.model_provider == null || config.model_provider === "openai", "Effective Codex provider mismatch");
	check(config.agents.enabled !== false && config.features?.multi_agent !== false &&
		config.features?.multi_agent_v2 == null && origins?.["features.multi_agent_v2"] == null,
		"Effective Codex agent feature configuration mismatch");
}

async function inspect(executable, cwd, selector, signal, validate) {
	const child = spawn(executable, ["-c", "model_catalog_json=" + JSON.stringify(selector), "app-server", "--stdio"],
		{ cwd, shell: false, stdio: ["pipe", "pipe", "pipe"] });
	let pending;
	let failure;
	let responseId = 0;
	let stdoutBytes = 0;
	let stderrBytes = 0;
	let buffered = Buffer.alloc(0);
	let shuttingDown = false;
	const fail = (message) => {
		failure ??= new Error(message);
		pending?.reject(failure);
		pending = undefined;
	};
	const onAbort = () => fail("Native stdio preflight cancelled");
	signal?.addEventListener("abort", onAbort, { once: true });
	if (signal?.aborted) onAbort();
	const closed = new Promise((resolveClose) => child.once("close", (code, closedSignal) => {
		if (!shuttingDown) fail("Native stdio closed during preflight");
		resolveClose({ code, signal: closedSignal });
	}));
	child.on("error", () => fail("Native stdio process could not be started or stopped"));
	child.stdin.on("error", () => fail("Native stdio request could not be written"));
	child.stdout.on("error", () => fail("Native stdio response could not be read"));
	child.stderr.on("error", () => fail("Native stdio diagnostic stream failed"));
	child.stderr.on("data", (chunk) => {
		stderrBytes += chunk.length;
		if (stderrBytes > maxStderrBytes) fail("Native stdio diagnostics exceeded limit");
	});
	child.stdout.on("data", (chunk) => {
		stdoutBytes += chunk.length;
		if (stdoutBytes > maxStdoutBytes) fail("Native stdio responses exceeded limit");
		if (failure) return;
		buffered = Buffer.concat([buffered, chunk]);
		let newline;
		while ((newline = buffered.indexOf(10)) !== -1) {
			const line = buffered.subarray(0, newline);
			buffered = buffered.subarray(newline + 1);
			try {
				const response = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(line));
				if (!pending || response?.id !== responseId || Object.hasOwn(response, "error") ||
					Object.hasOwn(response, "method") || !Object.hasOwn(response, "result")) {
					fail("Unexpected native stdio response");
					return;
				}
				pending.resolve(response.result);
				pending = undefined;
			} catch {
				fail("Malformed native stdio response");
				return;
			}
		}
	});
	const timeout = setTimeout(() => fail("Native stdio preflight timed out"), deadlineMs);
	const send = (message) => child.stdin.write(JSON.stringify(message) + "\n");
	const request = (method, params) => {
		if (failure) throw failure;
		return new Promise((accept, reject) => {
			pending = { resolve: accept, reject };
			send({ id: ++responseId, method, params });
		});
	};

	let evidence;
	let completed = false;
	try {
		const initialized = await request("initialize", {
			clientInfo: { name: "project_015_loop_preflight", version: "1" },
		});
		check(typeof initialized?.userAgent === "string" && initialized.userAgent.length > 0,
			"Invalid native stdio initialize result");
		send({ method: "initialized" });
		const config = await request("config/read", { cwd, includeLayers: false });
		const list = await request("model/list", { limit: 100, includeHidden: false });
		evidence = validate(config, list);
		completed = true;
	} finally {
		clearTimeout(timeout);
		shuttingDown = true;
		child.stdin.end();
		const kill = setTimeout(() => child.kill("SIGKILL"), shutdownMs);
		let stop;
		const cleanupBound = new Promise((_, reject) => {
			stop = setTimeout(() => {
				child.stdout.destroy();
				child.stderr.destroy();
				reject(new Error("Native stdio process could not be reaped"));
			}, shutdownMs * 2);
		});
		try {
			const exit = await Promise.race([closed, cleanupBound]);
			if (completed) {
				check(!buffered.length, "Incomplete native stdio response");
				check(exit.code === 0, "Native stdio process did not exit cleanly");
			}
		} finally {
			clearTimeout(kill);
			clearTimeout(stop);
			signal?.removeEventListener("abort", onAbort);
		}
	}
	if (failure) throw failure;
	return evidence;
}

export function verifyScopedList(list, ordinary, scoped) {
	check(list?.nextCursor == null && Array.isArray(list.data) && list.data.length === ordinary.data.length,
		"Incomplete scoped model/list");
	const scopedModes = new Map(scoped.models.map((row) => [row.slug, row.multi_agent_version ?? null]));
	const expected = new Map(ordinary.data.map((row) => [row.model, row]));
	for (const row of list.data) {
		const baseline = expected.get(row?.model);
		check(baseline && row.id === baseline.id && (row.multiAgentVersion ?? null) === scopedModes.get(row.model),
			"Scoped model/list identity or mode mismatch");
		const efforts = new Set(baseline.supportedReasoningEfforts.map((effort) => effort.reasoningEffort));
		check(Array.isArray(row.supportedReasoningEfforts) && row.supportedReasoningEfforts.length === efforts.size &&
			row.supportedReasoningEfforts.every((effort) => efforts.delete(effort?.reasoningEffort)),
			"Scoped model/list effort mismatch");
		expected.delete(row.model);
	}
}

async function inspectStdio({ executable, executableSha256, cwd, catalogJson,
	modelListJson, provider, frozenRoutes, signal }) {
	check(cwd === resolve(projectRoot) && await realpath(cwd) === cwd, "Invalid Project 015 worktree cwd");
	check(!signal?.aborted, "Native stdio preflight cancelled");
	const scoped = selectCodexLoopCatalog({ catalogJson, modelListJson, provider, frozenRoutes });
	try {
		await verifyExecutable(executable, executableSha256, signal);
	} catch (error) {
		check(!signal?.aborted, "Native stdio preflight cancelled");
		check(error?.code === undefined, "Native executable could not be verified");
		throw error;
	}
	const directory = await mkdtemp(join(tmpdir(), "project-015-codex-stdio-"));
	const cleanup = () => rmSync(directory, { recursive: true, force: true });
	process.once("exit", cleanup);
	try {
		await chmod(directory, 0o700);
		const selector = join(directory, "catalog.json");
		await writeFile(selector, scoped, { mode: 0o600, flag: "wx" });
		const sha256 = hash(scoped);
		check(!signal?.aborted, "Native stdio preflight cancelled");
		const evidence = await inspect(executable, cwd, selector, signal, (config, list) => {
			verifyConfig(config, cwd, selector);
			verifyScopedList(list, JSON.parse(modelListJson), JSON.parse(scoped));
			return { executableSha256, scopedCatalogSha256: sha256, agentDepth: 2, agentCapacity: 3 };
		});
		const finalSelector = await lstat(selector);
		check(finalSelector.isFile() && (finalSelector.mode & 0o777) === 0o600 &&
			finalSelector.size === Buffer.byteLength(scoped) && hash(await readFile(selector)) === sha256,
			"Scoped catalog changed during native stdio preflight");
		check(!signal?.aborted, "Native stdio preflight cancelled");
		return evidence;
	} finally {
		try {
			cleanup();
		} finally {
			process.removeListener("exit", cleanup);
		}
	}
}

/** Inspect the dedicated Project 015 process, close it, and return normalized pre-admission evidence. */
export async function inspectCodexLoopStdio(options) {
	const interruption = new AbortController();
	if (!activeInspections.size) {
		for (const signal of hostSignals) process.prependListener(signal, interruptInspections);
	}
	activeInspections.add(interruption);
	try {
		if (pendingHostSignal) interruption.abort();
		const signal = options.signal ? AbortSignal.any([options.signal, interruption.signal]) : interruption.signal;
		return await inspectStdio({ ...options, signal });
	} finally {
		activeInspections.delete(interruption);
		if (!activeInspections.size) {
			for (const signal of hostSignals) process.removeListener(signal, interruptInspections);
			// Deliver the default signal only after every owned process and catalog has been cleaned up.
			const signal = pendingHostSignal;
			pendingHostSignal = undefined;
			if (signal) process.kill(process.pid, signal);
		}
	}
}
