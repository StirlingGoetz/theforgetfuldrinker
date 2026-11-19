// Invoked ONLY by tests entered through the existing truncated wrappers.
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { release } from "node:os";

export const SELECTED_NODE = "/usr/local/bin/node";
const SELECTED_HASH = "41a74efb34cbde5c7632cdac0cf8bd1a14d0b8d73dc1e82755014d9a9ce70f5c";
export type ResourceResult = {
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
	// No invented product counters. Missing authority is an explicit observation gap.
	internalSchedule: null;
};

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
	if (
		/memory|heap|max-old|max-semi/.test(process.env.NODE_OPTIONS ?? "") ||
		process.execArgv.some((arg) => /memory|heap|max-old|max-semi/.test(arg))
	) {
		throw new Error(
			"R2-RESOURCE-ENVIRONMENT: inherited NODE_OPTIONS or memory flags require qualification",
		);
	}
	const child = spawn(SELECTED_NODE, args, {
		cwd,
		env: { ...process.env, ...extraEnv, R2_RESOURCE_CASE: caseId },
		stdio: ["ignore", "ignore", "pipe", "ipc"],
	});
	let result: ResourceResult | undefined;
	let cause = "";
	let stderr = "";
	let started = false;
	let timer: ReturnType<typeof setTimeout> | undefined;
	let monitor: ReturnType<typeof setInterval> | undefined;
	let baseline = 0;
	const kill = (reason: string) => {
		cause ||= reason;
		child.kill("SIGKILL");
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
				const message = raw as { type?: string; R0?: number; result?: ResourceResult };
				if (message.type === "r2-ready") child.send({ type: "r2-begin" });
				if (message.type === "r2-start") {
					if (started) {
						kill("R2-RESOURCE-DUPLICATE-START");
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
					result = message.result;
					if (timer) clearTimeout(timer);
					// Cleanup/result must also be followed by a bounded process exit.
					timer = setTimeout(() => kill("R2-RESOURCE-EXIT-WATCHDOG"), 5000);
				}
			});
			child.once("close", (code, signal) => {
				if (cause || code !== 0 || signal || !started || !result) {
					reject(
						new Error(
							`${cause || "R2-RESOURCE-MISSING-RESULT-OR-CHILD-FAILURE"}; case=${caseId}; code=${code}; signal=${signal}; loader/runner trace=${stderr.split("\n").slice(-35).join("\n")}`,
						),
					);
				} else resolve();
			});
		});
		return result as ResourceResult;
	} finally {
		clearTimeout(loadTimer);
		if (timer) clearTimeout(timer);
		if (monitor) clearInterval(monitor);
		process.off("SIGINT", interrupted);
		process.off("SIGTERM", interrupted);
		if (child.exitCode === null && child.signalCode === null) {
			const reaped = new Promise<void>((resolve) => child.once("close", () => resolve()));
			child.kill("SIGKILL");
			await reaped;
		}
		child.removeAllListeners();
		child.stderr?.removeAllListeners();
	}
}
