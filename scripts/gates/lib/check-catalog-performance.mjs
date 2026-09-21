#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const BUDGET_MS = 1000 / 60;
const RECEIPT_REL = "_bmad-output/test-artifacts/catalog-performance-story-4-1.json";
const REQUIREMENT_REL = "docs/catalog-performance-release-requirement.json";
const FLOW_REL = ".maestro/catalog-performance.yaml";
const SCROLL_FLOW_REL = ".maestro/catalog-performance-scroll.yaml";
const PROVENANCE_PATHS = [
	".maestro/catalog-performance.yaml",
	".maestro/catalog-performance-scroll.yaml",
	"apps/mobile/app/(tabs)/catalog.tsx",
	"apps/mobile/src/data/catalog-performance-device.ts",
	"apps/mobile/src/data/catalog-read.ts",
	"packages/test-utils/src/catalog-fixture.ts",
	"packages/test-utils/src/frame-timing.ts",
	"packages/test-utils/src/index.ts",
	"packages/test-utils/src/perf-scaffold.ts",
	"scripts/dev/test-e2e.sh",
	"scripts/e2e/run-catalog-performance-arm.sh",
	"scripts/e2e/lib/parse-android-framestats.mjs",
	"scripts/e2e/lib/catalog-native-markers.sh",
	"scripts/gates/check-catalog-performance.sh",
	"scripts/gates/lib/check-catalog-performance.mjs",
	"scripts/tests/test-check-catalog-performance.sh",
];

function git(root, args) {
	return spawnSync("git", ["-C", root, ...args], { encoding: null, maxBuffer: 8 * 1024 * 1024 });
}

function validateFlowShape(flow) {
	const errors = [];
	const nestedReadySelector =
		/- extendedWaitUntil:\r?\n {4}visible:\r?\n {6}id: ["']catalog-performance-ready["']\r?\n {4}timeout: 120000(?:\r?\n|$)/;
	if (!nestedReadySelector.test(flow)) {
		errors.push("Maestro extendedWaitUntil must nest catalog-performance-ready under visible.id");
	}
	if (/- extendedWaitUntil:\r?\n {4}id:/.test(flow)) {
		errors.push("Maestro extendedWaitUntil cannot use id as a direct property");
	}
	return errors;
}

function flowShapeControlsPass() {
	const legal = `- extendedWaitUntil:\n    visible:\n      id: "catalog-performance-ready"\n    timeout: 120000\n`;
	const invalid = `- extendedWaitUntil:\n    id: "catalog-performance-ready"\n    timeout: 120000\n`;
	return validateFlowShape(legal).length === 0 && validateFlowShape(invalid).length > 0;
}

function validateScrollFlowShape(flow, direction = "UP") {
	const errors = [];
	const swipes = flow.match(/^- swipe:\r?$/gm) ?? [];
	if (swipes.length !== 1) errors.push("Maestro measurement flow must contain exactly one swipe");
	const boundedSwipe = new RegExp(
		`- swipe:\\r?\\n {4}direction: ${direction}\\r?\\n {4}duration: 100(?:\\r?\\n|$)`,
	);
	if (!boundedSwipe.test(flow)) {
		errors.push(`Maestro measurement swipe must be the bounded 100 ms ${direction} fling`);
	}
	if (/^- openLink:/m.test(flow))
		errors.push("Maestro measurement flow cannot include readiness work");
	if (/^- assertVisible:/m.test(flow))
		errors.push("Maestro measurement flow cannot include pre-swipe assertions");
	return errors;
}

function validateProvenance(receipt, root, historical = false) {
	const sourceHead = receipt?.sourceHead ?? "";
	const resolved = git(root, ["rev-parse", "--verify", `${sourceHead}^{commit}`]);
	if (resolved.status !== 0) return ["sourceHead is not reachable as a commit"];
	if (git(root, ["merge-base", "--is-ancestor", sourceHead, "HEAD"]).status !== 0) {
		return ["sourceHead is not reachable from current HEAD"];
	}
	// A pinned failed diagnostic remains historical evidence, not current qualification.
	if (historical) return [];
	const changed = [];
	for (const path of PROVENANCE_PATHS) {
		const historical = git(root, ["show", `${sourceHead}:${path}`]);
		const currentPath = `${root}/${path}`;
		if (
			historical.status !== 0 ||
			!existsSync(currentPath) ||
			!historical.stdout.equals(readFileSync(currentPath))
		) {
			changed.push(path);
		}
	}
	return changed.length > 0
		? [`relevant-path bytes differ from sourceHead: ${changed.join(", ")}`]
		: [];
}

function validateDeferral(requirement) {
	const errors = [];
	if (requirement?.id !== "RQ-4.1" || requirement?.story !== "4.1")
		errors.push("deferral must identify RQ-4.1 / Story 4.1");
	if (requirement?.status !== "open" || requirement?.blockingMilestone !== "release")
		errors.push(
			"deferral must remain open and release-blocking; status alone cannot qualify performance",
		);
	if (
		requirement?.authorization?.date !== "2026-09-13" ||
		requirement?.authorization?.by !== "founder" ||
		requirement?.authorization?.scope !== "defer-performance-to-pre-release-and-merge-story-4.1"
	)
		errors.push("deferral requires the explicit founder authorization dated 2026-09-13");
	if (
		requirement?.budgetMs !== BUDGET_MS ||
		requirement?.minimumCorpusCount !== 500 ||
		requirement?.requiredTrials !== 3
	)
		errors.push("deferral must preserve the strict budget, 500-row minimum, and three trials");
	if (
		requirement?.qualificationReceipt !== null ||
		requirement?.claim !== "no performance compliance claim"
	)
		errors.push("open deferral cannot claim performance qualification");
	if (
		requirement?.retainedDiagnostic?.path !== RECEIPT_REL ||
		!/^[0-9a-f]{40}$/.test(requirement?.retainedDiagnostic?.sourceHead ?? "") ||
		!/^[0-9a-f]{64}$/.test(requirement?.retainedDiagnostic?.sha256 ?? "")
	)
		errors.push("deferral must pin the retained diagnostic path, sourceHead, and SHA-256");
	return errors;
}

function provenanceControlsPass(receipt, root) {
	const unreachable = validateProvenance({ ...receipt, sourceHead: "f".repeat(40) }, root).some(
		(error) => error.includes("sourceHead is not reachable"),
	);
	const ancestors = git(root, ["rev-list", `${receipt.sourceHead}^`]);
	const stale =
		ancestors.status === 0 &&
		ancestors.stdout
			.toString("utf8")
			.trim()
			.split("\n")
			.some((sourceHead) =>
				validateProvenance({ ...receipt, sourceHead }, root).some((error) =>
					error.includes("relevant-path bytes differ"),
				),
			);
	return unreachable && stale;
}

function validate(receipt, requireNative = false) {
	const errors = [];
	if (receipt?.story !== "4.1") errors.push("story must equal 4.1");
	if (!/^[0-9a-f]{40}$/.test(receipt?.sourceHead ?? ""))
		errors.push("sourceHead must be an exact 40-character commit hash");
	if (receipt?.platform !== "android") errors.push("platform must equal android");
	if (receipt?.target !== "Pixel_9_Pro_XL_015" || !/^emulator-(\d+|none)$/.test(receipt?.serial ?? "")) {
		errors.push("target/serial must prove Pixel_9_Pro_XL_015 on a resolved emulator placement (serial moves with AVD start order; emulator-none only for PRECONDITION-MISSING)");
	}
	if (receipt?.serial === "emulator-none" && receipt?.status === "PASS")
		errors.push("emulator-none cannot back a PASS receipt");
	if (receipt?.budgetMs !== BUDGET_MS) errors.push(`budgetMs must equal ${BUDGET_MS}`);
	if (!Array.isArray(receipt?.exclusions)) errors.push("exclusions must be an array");
	else if (receipt.exclusions.length !== 0)
		errors.push("whole-series evidence cannot exclude frames");
	if (!Array.isArray(receipt?.frameDurationsMs)) errors.push("frameDurationsMs must be an array");
	if (receipt?.status === "PRECONDITION-MISSING") {
		if (requireNative) errors.push("PRECONDITION-MISSING cannot satisfy the native gate");
		if (receipt.frameCount !== 0 || receipt.frameDurationsMs?.length !== 0)
			errors.push("pending receipt must carry zero frames");
		if (receipt.measuredMeanMs !== null) errors.push("pending receipt measuredMeanMs must be null");
		if (
			receipt.corpusCount !== 0 ||
			(receipt.runs !== undefined && (!Array.isArray(receipt.runs) || receipt.runs.length !== 0))
		)
			errors.push("pending receipt cannot claim a measured corpus or runs");
		if (
			typeof receipt.observedPrerequisite !== "string" ||
			receipt.observedPrerequisite.trim().length === 0
		) {
			errors.push("pending receipt must name observedPrerequisite");
		}
		return errors;
	}
	if (receipt?.status !== "PASS" && receipt?.status !== "FAIL")
		errors.push("status must be PASS, FAIL, or PRECONDITION-MISSING");
	if (!Number.isInteger(receipt?.corpusCount) || receipt.corpusCount < 500)
		errors.push("corpusCount must be at least 500");
	const frames = Array.isArray(receipt?.frameDurationsMs) ? receipt.frameDurationsMs : [];
	if (frames.length === 0) errors.push("native receipt frame series is empty");
	if (receipt?.frameCount !== frames.length)
		errors.push("frameCount does not match frameDurationsMs");
	if (!frames.every((value) => typeof value === "number" && Number.isFinite(value) && value >= 0)) {
		errors.push("frameDurationsMs contains non-finite or negative evidence");
	}
	const exclusions = Array.isArray(receipt?.exclusions) ? receipt.exclusions : [];
	if (
		!exclusions.every((value) => Number.isInteger(value) && value >= 0 && value < frames.length)
	) {
		errors.push("exclusions must contain only valid nonnegative frame indices");
	}
	if (new Set(exclusions).size !== exclusions.length) errors.push("exclusions must be unique");
	const excluded = new Set(exclusions);
	const judged = frames.filter((_, index) => !excluded.has(index));
	if (judged.length === 0) errors.push("exclusions removed the entire frame series");
	const mean = judged.reduce((sum, value) => sum + value, 0) / judged.length;
	if (!Number.isFinite(receipt?.measuredMeanMs) || Math.abs(receipt.measuredMeanMs - mean) > 1e-9) {
		errors.push(`measuredMeanMs does not match full recorded evidence (${String(mean)})`);
	}
	if (!Array.isArray(receipt?.runs) || receipt.runs.length !== 3) {
		errors.push("native receipt must contain exactly three bounded runs");
	}
	const runFrames = [];
	let allRunsPass = Array.isArray(receipt?.runs) && receipt.runs.length === 3;
	for (const [index, run] of (Array.isArray(receipt?.runs) ? receipt.runs : []).entries()) {
		const values = Array.isArray(run?.frameDurationsMs) ? run.frameDurationsMs : [];
		const runMean = values.reduce((sum, value) => sum + value, 0) / values.length;
		if (run?.trial !== index + 1) errors.push(`run ${index + 1} trial number is invalid`);
		if (!Number.isInteger(run?.sourceFrameCount) || run.sourceFrameCount !== values.length + 1) {
			errors.push(`run ${index + 1} does not prove a complete timestamp series`);
		}
		if (
			!Number.isInteger(run?.capturedFrameCount) ||
			run.capturedFrameCount < run.sourceFrameCount
		) {
			errors.push(`run ${index + 1} captured frame census is invalid`);
		}
		if (run?.frameCount !== values.length || values.length === 0) {
			errors.push(`run ${index + 1} frame census is invalid`);
		}
		if (!values.every((value) => Number.isFinite(value) && value >= 0)) {
			errors.push(`run ${index + 1} contains non-physical frame evidence`);
		}
		if (!Number.isFinite(run?.measuredMeanMs) || Math.abs(run.measuredMeanMs - runMean) > 1e-9) {
			errors.push(`run ${index + 1} measured mean does not match its whole series`);
		}
		const runStatus = Number.isFinite(runMean) && runMean < BUDGET_MS ? "PASS" : "FAIL";
		if (run?.status !== runStatus)
			errors.push(`run ${index + 1} status does not match strict judge`);
		if (runStatus !== "PASS") allRunsPass = false;
		runFrames.push(...values);
	}
	if (JSON.stringify(runFrames) !== JSON.stringify(frames)) {
		errors.push("top-level frame series does not equal the three whole run series");
	}
	const expected = Number.isFinite(mean) && mean < BUDGET_MS && allRunsPass ? "PASS" : "FAIL";
	if (receipt?.status !== expected)
		errors.push(`status ${String(receipt?.status)} does not match strict judge ${expected}`);
	if (expected === "FAIL")
		errors.push(
			`VIOLATION: one or more whole native runs failed the strict ${String(BUDGET_MS)} ms budget (aggregate ${String(mean)} ms)`,
		);
	return errors;
}

function selftest() {
	const runs = [1, 2, 3].map((trial) => ({
		trial,
		capturedFrameCount: 3,
		sourceFrameCount: 3,
		frameCount: 2,
		frameDurationsMs: [16, 16],
		measuredMeanMs: 16,
		status: "PASS",
	}));
	const base = {
		story: "4.1",
		sourceHead: "0".repeat(40),
		target: "Pixel_9_Pro_XL_015",
		serial: "emulator-5554",
		platform: "android",
		corpusCount: 512,
		frameCount: 6,
		exclusions: [],
		frameDurationsMs: runs.flatMap((run) => run.frameDurationsMs),
		measuredMeanMs: 16,
		budgetMs: BUDGET_MS,
		status: "PASS",
		runs,
	};
	if (validate(base, true).length !== 0) return false;
	const boundary = {
		...base,
		status: "FAIL",
		frameCount: 6,
		frameDurationsMs: [BUDGET_MS, BUDGET_MS, 16, 16, 16, 16],
		measuredMeanMs: (BUDGET_MS * 2 + 16 * 4) / 6,
		runs: [
			{
				trial: 1,
				capturedFrameCount: 3,
				sourceFrameCount: 3,
				frameCount: 2,
				frameDurationsMs: [BUDGET_MS, BUDGET_MS],
				measuredMeanMs: BUDGET_MS,
				status: "FAIL",
			},
			...runs.slice(1),
		],
	};
	if (!validate(boundary, true).some((error) => error.includes("VIOLATION"))) return false;
	const invalid = { ...base, frameCount: 1, frameDurationsMs: [-1], measuredMeanMs: -1 };
	if (!validate(invalid, true).some((error) => error.includes("non-finite or negative")))
		return false;
	const pending = {
		...base,
		status: "PRECONDITION-MISSING",
		corpusCount: 0,
		frameCount: 0,
		frameDurationsMs: [],
		measuredMeanMs: null,
		observedPrerequisite: "FIXT missing device",
		runs: [],
	};
	return validate(pending, false).length === 0 && validate(pending, true).length > 0;
}

const args = process.argv.slice(2);
if (args[0] === "--selftest") {
	if (!selftest() || !flowShapeControlsPass()) {
		console.error("catalog-performance selftest: FAIL");
		process.exit(1);
	}
	console.log(
		"catalog-performance selftest: PASS — legal, boundary, invalid, and pending halves checked=4; Maestro flow-shape controls=2",
	);
	process.exit(0);
}
if (!selftest() || !flowShapeControlsPass()) {
	console.error("catalog-performance: FAIL — strict judge selftest did not bite");
	process.exit(1);
}
let requireNative = false;
let release = false;
let requirementOverride = null;
let receiptOverride = null;
let flowOverride = null;
let scrollFlowOverride = null;
let rootArg = null;
for (let index = 0; index < args.length; index += 1) {
	const arg = args[index];
	if (arg === "--require-native") requireNative = true;
	else if (arg === "--release") release = true;
	else if (arg === "--requirement") requirementOverride = args[++index] ?? null;
	else if (arg === "--receipt") receiptOverride = args[++index] ?? null;
	else if (arg === "--flow") flowOverride = args[++index] ?? null;
	else if (arg === "--scroll-flow") scrollFlowOverride = args[++index] ?? null;
	else if (arg?.startsWith("--")) {
		console.error(`catalog-performance: unknown option ${arg}`);
		process.exit(2);
	} else rootArg = arg;
}
const root = resolve(rootArg ?? process.cwd());
const requirementPath =
	requirementOverride === null ? `${root}/${REQUIREMENT_REL}` : resolve(requirementOverride);
let requirement;
if (!requireNative || release) {
	try {
		requirement = JSON.parse(readFileSync(requirementPath, "utf8"));
	} catch (error) {
		console.error(
			`catalog-performance: FAIL — owner-authorized deferral missing or invalid JSON: ${String(error)}`,
		);
		process.exit(1);
	}
	const requirementErrors = validateDeferral(requirement);
	if (requirementErrors.length > 0) {
		for (const error of requirementErrors) console.error(`catalog-performance: FAIL — ${error}`);
		process.exit(1);
	}
}
if (release) {
	// No supported physical-device release collector exists yet. Keep publishing
	// closed until RQ-4.1 gains that implementation and machine-verified evidence;
	// neither a status edit nor the emulator diagnostic's PASS can open this gate.
	console.error(
		"catalog-performance: FAIL — RQ-4.1 is open; optimized-release representative physical-device qualification required before publish",
	);
	process.exit(1);
}
const path = receiptOverride === null ? `${root}/${RECEIPT_REL}` : resolve(receiptOverride);
const flowPath = flowOverride === null ? `${root}/${FLOW_REL}` : resolve(flowOverride);
const scrollFlowPath =
	scrollFlowOverride === null ? `${root}/${SCROLL_FLOW_REL}` : resolve(scrollFlowOverride);
if (!existsSync(path)) {
	console.error(`catalog-performance: PRECONDITION-MISSING receipt ${RECEIPT_REL}`);
	process.exit(1);
}
let receipt;
try {
	receipt = JSON.parse(readFileSync(path, "utf8"));
	if (receipt === null || typeof receipt !== "object" || Array.isArray(receipt))
		throw new Error("receipt must be a JSON object");
} catch (error) {
	console.error(`catalog-performance: invalid JSON — ${String(error)}`);
	process.exit(1);
}
const deferred = !requireNative;
const errors = [
	...validate(receipt, requireNative).filter(
		(error) => !deferred || !error.startsWith("VIOLATION:"),
	),
	...validateProvenance(receipt, root, deferred),
];
if (deferred) {
	const digest = createHash("sha256").update(readFileSync(path)).digest("hex");
	if (
		requirement.retainedDiagnostic.sha256 !== digest ||
		requirement.retainedDiagnostic.sourceHead !== receipt.sourceHead
	)
		errors.push(
			"retained historical diagnostic does not match the authorized SHA-256/sourceHead pin",
		);
	if (receipt.status !== "FAIL" && receipt.status !== "PRECONDITION-MISSING")
		errors.push(
			"development deferral retains only failing or missing diagnostics, never a native PASS claim",
		);
}
if (!existsSync(flowPath)) {
	errors.push(`Maestro flow missing at ${flowPath}`);
} else {
	errors.push(...validateFlowShape(readFileSync(flowPath, "utf8")));
}
if (!existsSync(scrollFlowPath)) {
	errors.push(`Maestro scroll flow missing at ${scrollFlowPath}`);
} else {
	errors.push(...validateScrollFlowShape(readFileSync(scrollFlowPath, "utf8")));
}
if (!provenanceControlsPass(receipt, root)) {
	errors.push(
		"provenance planted controls did not reject unreachable and reachable-stale receipts",
	);
}
if (errors.length > 0) {
	for (const error of errors) console.error(`catalog-performance: FAIL — ${error}`);
	process.exit(1);
}
if (deferred) {
	console.log(
		`catalog-performance: PASS integrity / DEFERRED performance — RQ-4.1 blocks release; historical diagnostic=${receipt.status}; no performance compliance claim; receipts checked=1 provenance controls=3`,
	);
} else {
	console.log(
		`catalog-performance: PASS — corpus=${receipt.corpusCount} frames=${receipt.frameCount} exclusions=${receipt.exclusions.length} mean=${receipt.measuredMeanMs} budget=${receipt.budgetMs}; receipts checked=1 provenance paths=${PROVENANCE_PATHS.length} controls=3`,
	);
}
