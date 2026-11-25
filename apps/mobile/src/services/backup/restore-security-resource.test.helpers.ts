// Invoked ONLY by tests entered through the existing truncated wrappers.
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync, readFileSync } from "node:fs";
import { release } from "node:os";
import type { Accumulation, Preload } from "./restore-transport.test.helpers.ts";

export const SELECTED_NODE = "/usr/local/bin/node";
const SELECTED_HASH = "41a74efb34cbde5c7632cdac0cf8bd1a14d0b8d73dc1e82755014d9a9ce70f5c";
// Node 24.18.0's file-isolated runner serializes these inert defaults into
// execArgv even when the invoking shell supplied no memory/heap options.
// They configure no V8 heap limit and are not forwarded to the measured child.
const ISOLATED_RUNNER_DEFAULTS = new Set([
	"--heap-prof-interval=524288",
	"--secure-heap-min=2",
	"--secure-heap=0",
	"--heapsnapshot-near-heap-limit=0",
]);
export type ResourceRuntime = {
	execPath: string;
	version: string;
	v8: string;
	execArgv: string[];
	typescript: string | false;
	nodeTestContext: string | null;
	nodeOptions: string | null;
};
export type ResourceResult = {
	runtime?: ResourceRuntime | undefined;
	caseId: string;
	R0: number;
	H0: number;
	H1: number;
	deltaPeakRSS: number;
	elapsed: number;
	ok: boolean;
	facts: boolean;
	parseCalls: number;
	cleanup: boolean;
	prohibited?: number;
	closes?: number;
	returned?: number;
	badRequests?: number;
	decoderInput?: number;
	decoderOutput?: number;
	flushes?: number;
	reads?: number;
	maxRequest?: number;
	eof?: boolean;
	fixtureBytes?: number;
	unicodeSplits?: number[] | undefined;
	fixtureSha256?: string;
	accumulation?: Accumulation | undefined;
	preload?: Preload;
	finalRequest?: number;
	countReads?: number;
	validateCalls?: number;
	effects?: number;
	// No invented product counters. Missing authority is an explicit observation gap.
	internalSchedule: null | {
		coverage: string;
		complete: boolean;
		counts: Record<string, number>;
		V: number;
		W: number;
		totalV?: number | null;
		totalW?: number | null;
		terms?: string[];
		stages?: Record<string, number>;
		stageOrder?: string[];
		failureCounts?: Record<string, number>;
		firstFailure?: { kind: string; context: string; key: string; index: number } | null;
		failures?: { kind: string; context: string; key: string; index: number }[];
		prefixes?: { rows: number[]; tags: number[] };
		exposedDirectPredicateSchemaIssues?: Record<string, unknown>;
		residual: string[];
	};
};

// S1 W terms (counted own operations). The measured child reports every term.
export const S1_W_TERMS = [
	"readDispatch",
	"returnedBytes",
	"copiedBytes",
	"decoderInput",
	"decoderOutput",
	"joinedUnits",
	"flattenCopyUnits",
	"utf8Units",
	"depthUnits",
	"shapeInspectedUnits",
	"scalarUnits",
	"hashUnits",
	"comparisonUnits",
] as const;
// Classes the census previously could not observe; a residual naming one of
// these would mean the count is still a subset, never a quiet pass.
const S1_UNCENSORED_MARKERS = [
	"preparse",
	"syntax-error",
	"prefix",
	"discarded",
	"remaining root",
	"map/set",
	"not exhaustively intercepted",
];
// Installed allowlisted record-owned meta-key capacity (K in V<=64+32E+F+K).
const S1_META_KEY_CAPACITY = 1;

/**
 * Require a complete source-bound own-operation census for one measured case.
 * Runs only when the opt-in observer is active; the default lane still reports
 * `internalSchedule: null` and is unchanged. E is the admitted-row census and F
 * the visited flavor-slot census, so both schedule bounds stay conservative.
 */
export function requireCompleteCensus(result: ResourceResult, caseId: string): void {
	const s = result.internalSchedule;
	const detail = () =>
		JSON.stringify({
			caseId,
			complete: s?.complete ?? null,
			V: s?.V ?? null,
			W: s?.W ?? null,
			totalV: s?.totalV ?? null,
			totalW: s?.totalW ?? null,
			parseCalls: result.parseCalls,
			rowAdmission: s?.counts?.rowAdmission ?? null,
			tags: s?.counts?.tags ?? null,
		});
	const censusError = (code: string): Error => new Error(`R2-S1-CENSUS-${code}; ${detail()}`);
	if (!s) throw censusError("MISSING");
	if (s.complete !== true) throw censusError("INCOMPLETE");
	if (s.totalV !== s.V || s.totalW !== s.W) throw censusError("TOTAL-MISMATCH");
	if (![s.V, s.W, s.totalV, s.totalW].every((n) => typeof n === "number" && Number.isFinite(n)))
		throw censusError("NON-FINITE-TOTAL");
	if (s.W < 1) throw censusError("VACUOUS-W");
	// A pre-validation refusal or an unparseable file legitimately yields zero visits.
	if (result.ok === true && s.V < 1) throw censusError("VACUOUS-V");
	for (const term of S1_W_TERMS) {
		const value = s.counts[term] ?? 0;
		if (typeof value !== "number" || !Number.isFinite(value) || value < 0)
			throw censusError(`TERM-${term}`);
	}
	const sum = S1_W_TERMS.reduce((total, term) => total + (s.counts[term] ?? 0), 0) + s.V;
	if (sum !== s.W) throw censusError("W-TERM-SUM");
	// Stage and failure exposure.
	if (!s.stages || typeof s.stages !== "object") throw censusError("STAGES-MISSING");
	// Transport-level refusals never reach the validator, so the admission
	// stages are required exactly when the decision itself ran.
	if ((result.validateCalls ?? 0) > 0) {
		if (!s.stages["admission:utf8"] || !s.stages["admission:depth"])
			throw censusError("ADMISSION-STAGES");
	}
	if (result.parseCalls > 0 && !s.stages?.["decisions:parse"]) throw censusError("PARSE-STAGE");
	if ((s.counts.rowAdmission ?? 0) > 0 && !s.stages?.["decisions:rows"])
		throw censusError("ROW-STAGE");
	if (!s.failureCounts || typeof s.failureCounts !== "object")
		throw censusError("FAILURES-MISSING");
	if (!s.prefixes || !Array.isArray(s.prefixes.rows) || !Array.isArray(s.prefixes.tags))
		throw censusError("PREFIXES-MISSING");
	if (s.prefixes.rows.length > 32 || s.prefixes.tags.length > 32)
		throw censusError("PREFIXES-UNBOUNDED");
	if (result.ok === false && (result.validateCalls ?? 0) > 0 && !s.firstFailure)
		throw censusError("REFUSAL-WITHOUT-PREFIX");
	// Issue census: this path holds no aggregate schema, so creation is zero and
	// exactly one fixed reason may be retained on a refusal.
	const issues = s.exposedDirectPredicateSchemaIssues;
	if (!issues) throw censusError("ISSUES-MISSING");
	if (issues.zodAggregateCalls !== 0 || issues.created !== 0) throw censusError("ISSUE-CREATION");
	if (result.ok === false && (result.validateCalls ?? 0) > 0 && issues.retained !== 1)
		throw censusError("ISSUE-RETAINED-ON-REFUSAL");
	if (result.ok === true && issues.retained !== 0) throw censusError("ISSUE-RETAINED-ON-ACCEPT");
	// Bounds: V<=64+32E+F+K and W<=16(B+E+F+1), with observed E/F (conservative).
	const E = s.counts.rowAdmission ?? 0;
	const F = s.counts.tags ?? 0;
	const B = result.fixtureBytes ?? 0;
	if (s.V > 64 + 32 * E + F + S1_META_KEY_CAPACITY) throw censusError("V-BOUND");
	if (s.W > 16 * (B + E + F + 1)) throw censusError("W-BOUND");
	const residual = s.residual.join("\n").toLowerCase();
	for (const marker of S1_UNCENSORED_MARKERS) {
		if (residual.includes(marker)) throw censusError("UNCENSORED-RESIDUAL");
	}
}

export async function isolatedResourceCase(
	caseId: string,
	args: string[],
	cwd: string,
	extraEnv: Record<string, string> = {},
): Promise<ResourceResult> {
	if (
		process.platform !== "linux" ||
		process.arch !== "x64" ||
		release() !== "6.18.33.2-microsoft-standard-WSL2" ||
		process.version !== "v24.18.0" ||
		process.versions.v8 !== "13.6.233.17-node.50" ||
		createHash("sha256").update(readFileSync(SELECTED_NODE)).digest("hex") !== SELECTED_HASH
	) {
		throw new Error(
			"R2-RESOURCE-ENVIRONMENT: selected S1 host/binary mismatch; explicit requalification required",
		);
	}
	// Opt-in source-bound observation is loaded only in the measured child.
	// It never instruments this parent, changes limits, or replaces the SDK loader.
	const observer = process.env.R2_RESOURCE_OBSERVER;
	if (observer)
		args = [...args.slice(0, -1), "--import", observer, args[args.length - 1] as string];
	const env: NodeJS.ProcessEnv = {
		...process.env,
		...extraEnv,
		R2_RESOURCE_CASE: caseId,
	};
	const memoryFlags = process.execArgv.filter(
		(arg) =>
			/memory|heap|max-old|max-semi/.test(arg) &&
			!(process.env.NODE_TEST_CONTEXT === "child-v8" && ISOLATED_RUNNER_DEFAULTS.has(arg)),
	);
	if (
		/memory|heap|max-old|max-semi/.test(process.env.NODE_OPTIONS ?? "") ||
		/memory|heap|max-old|max-semi/.test(env.NODE_OPTIONS ?? "") ||
		memoryFlags.length > 0 ||
		args.some((arg) => /memory|heap|max-old|max-semi/.test(arg))
	) {
		throw new Error(
			`R2-RESOURCE-ENVIRONMENT: inherited NODE_OPTIONS or memory flags require qualification; parentMemoryFlags=${JSON.stringify(memoryFlags)}`,
		);
	}
	// A measured worker is not a node:test/Jest worker. Inherited child-v8 context
	// changes Node's bootstrap/IPC handling even without --test in argv.
	Reflect.deleteProperty(env, "NODE_TEST_CONTEXT");
	Reflect.deleteProperty(env, "NODE_CHANNEL_FD");
	Reflect.deleteProperty(env, "NODE_CHANNEL_SERIALIZATION_MODE");
	Reflect.deleteProperty(env, "JEST_WORKER_ID");
	const child = spawn(SELECTED_NODE, args, {
		cwd,
		env,
		detached: true,
		stdio: ["ignore", "ignore", "pipe", "ipc"],
	});
	let result: ResourceResult | undefined;
	let cause = "";
	let stderr = "";
	let ready = false;
	let started = false;
	let closed = false;
	let runtime: ResourceRuntime | undefined;
	let timer: ReturnType<typeof setTimeout> | undefined;
	let monitor: ReturnType<typeof setInterval> | undefined;
	let baseline = 0;
	const kill = (reason: string) => {
		cause ||= reason;
		if (child.pid) {
			try {
				process.kill(-child.pid, "SIGKILL");
			} catch (error) {
				if ((error as NodeJS.ErrnoException).code !== "ESRCH") throw error;
			}
		}
	};
	const interrupted = () => kill("R2-RESOURCE-INTERRUPTED");
	process.once("SIGINT", interrupted);
	process.once("SIGTERM", interrupted);
	child.stderr?.on("data", (data: Buffer) => {
		stderr = (stderr + data.toString()).slice(-8192);
	});
	const loadTimer = setTimeout(() => kill("R2-RESOURCE-LOADER-WATCHDOG"), 15000);
	try {
		await new Promise<void>((resolve, reject) => {
			child.once("error", () => {
				cause = "R2-RESOURCE-CHILD-START";
				reject(new Error(cause));
			});
			child.on("message", (raw: unknown) => {
				const message = raw as {
					type?: string;
					R0?: number;
					result?: ResourceResult;
					runtime?: ResourceRuntime;
				};
				if (message.type === "r2-ready") {
					if (
						ready ||
						!message.runtime ||
						message.runtime.execPath !== SELECTED_NODE ||
						message.runtime.version !== process.version ||
						message.runtime.v8 !== process.versions.v8 ||
						message.runtime.typescript !== "strip" ||
						message.runtime.nodeTestContext !== null ||
						message.runtime.nodeOptions !== (env.NODE_OPTIONS ?? null) ||
						JSON.stringify(message.runtime.execArgv) !== JSON.stringify(args.slice(0, -1))
					) {
						kill("R2-RESOURCE-READY-RUNTIME-MISMATCH");
						return;
					}
					ready = true;
					runtime = message.runtime;
					child.send({ type: "r2-begin" }, (error) => {
						if (error) kill("R2-RESOURCE-BEGIN-SEND-FAILED");
					});
				}
				if (message.type === "r2-start") {
					if (!ready || started || !Number.isFinite(message.R0) || (message.R0 ?? 0) <= 0) {
						kill("R2-RESOURCE-INVALID-OR-DUPLICATE-START");
						return;
					}
					started = true;
					baseline = message.R0 ?? 0;
					clearTimeout(loadTimer);
					timer = setTimeout(() => kill("R2-RESOURCE-WATCHDOG-5000MS"), 5000);
					monitor = setInterval(() => {
						try {
							const match = /^VmRSS:\s+(\d+) kB/m.exec(
								readFileSync(`/proc/${child.pid}/status`, "utf8"),
							);
							if (match && Number(match[1]) * 1024 - baseline > 512 * 1048576)
								kill("R2-RESOURCE-OUTER-RSS-512MIB");
						} catch {
							/* exit/close is adjudicated below; absence never supplies metrics */
						}
					}, 20);
				}
				if (message.type === "r2-result") {
					if (
						!started ||
						result ||
						!message.result ||
						message.result.caseId !== caseId ||
						message.result.R0 !== baseline
					) {
						kill("R2-RESOURCE-INVALID-RESULT");
						return;
					}
					result = runtime === undefined ? { ...message.result } : { ...message.result, runtime };
					if (timer) clearTimeout(timer);
					// Cleanup/result must also be followed by a bounded process exit.
					timer = setTimeout(() => kill("R2-RESOURCE-EXIT-WATCHDOG"), 5000);
				}
			});
			child.once("close", (code, signal) => {
				closed = true;
				if (cause || code !== 0 || signal || !started || !result) {
					reject(
						new Error(
							`${cause || "R2-RESOURCE-MISSING-RESULT-OR-CHILD-FAILURE"}; case=${caseId}; code=${code}; signal=${signal}; loader/runner trace=${stderr.split("\n").slice(-35).join("\n")}`,
						),
					);
				} else resolve();
			});
		});
		const settled = result as ResourceResult;
		// Receipt first: a census-gate failure must still carry its numbers.
		if (process.env.R2_CENSUS_LOG) {
			const schedule = settled.internalSchedule;
			appendFileSync(
				process.env.R2_CENSUS_LOG,
				`${JSON.stringify({
					caseId,
					elapsed: settled.elapsed,
					deltaPeakRSS: settled.deltaPeakRSS,
					ok: settled.ok,
					cleanup: settled.cleanup,
					fixtureBytes: settled.fixtureBytes ?? null,
					fixtureSha256: settled.fixtureSha256 ?? null,
					V: schedule?.V ?? null,
					W: schedule?.W ?? null,
					complete: schedule?.complete ?? null,
					counts: schedule?.counts ?? null,
					stages: schedule?.stages ?? null,
					firstFailure: schedule?.firstFailure ?? null,
					issues: schedule?.exposedDirectPredicateSchemaIssues ?? null,
				})}\n`,
			);
		}
		// Opt-in only: a complete S1 own-operation census is required when the
		// source-bound observer is active. The default lane is unchanged.
		if (observer) requireCompleteCensus(settled, caseId);
		return settled;
	} finally {
		clearTimeout(loadTimer);
		if (timer) clearTimeout(timer);
		if (monitor) clearInterval(monitor);
		process.off("SIGINT", interrupted);
		process.off("SIGTERM", interrupted);
		if (child.pid && !closed) {
			const reaped = new Promise<void>((resolve) => child.once("close", () => resolve()));
			kill("R2-RESOURCE-FINAL-CLEANUP");
			await reaped;
		}
		child.removeAllListeners();
		child.stderr?.removeAllListeners();
	}
}
