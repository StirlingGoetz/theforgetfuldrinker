#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";
import {
	archiveMemberProblem,
	BUILD25,
	BUILD25_SCROLL,
	BUILD25_STARTUP,
	build25Arguments,
	build25Result,
	candidateProblem,
	readArchiveCsv,
	readArchiveRecord,
	readReplayRow,
	reviewBindingProblem,
	SHA256,
	withVerifiedArchive,
} from "./build25-arm-evidence.mjs";
import { judgeBuild25Startup } from "./check-cold-start-budget.mjs";

const BUDGET_MS = 1000 / 60;
const SCROLL_CRITERIA = {
	p95MaxMs: BUDGET_MS,
	deadlineMissRatioMax: 0.01,
	aggregation: "each-trial",
	frameCensus: "complete",
	excludedFrames: 0,
};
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
	if (
		requirement?.candidateEquivalence !== "UNKNOWN" ||
		requirement?.interactiveStartup !== "UNMEASURED" ||
		requirement?.release !== "HOLD" ||
		requirement?.invitations !== "HOLD" ||
		!isDeepStrictEqual(requirement?.retainedMeasurement, {
			path: RETAINED_REL,
			sha256: RETAINED_SHA256,
			claims: ["time-to-initial-display", "scroll-percentiles-and-deadlines"],
		})
	)
		errors.push(
			"release-lineage-mismatch: retained claims must remain separate from candidate and interactive qualification",
		);
	if (!isDeepStrictEqual(requirement?.scrollCriteria, SCROLL_CRITERIA))
		errors.push(
			"release-lineage-mismatch: complete per-trial percentile/deadline criteria required",
		);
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
	if (
		receipt?.target !== "Pixel_9_Pro_XL_015" ||
		!/^emulator-(\d+|none)$/.test(receipt?.serial ?? "")
	) {
		errors.push(
			"target/serial must prove Pixel_9_Pro_XL_015 on a resolved emulator placement (serial moves with AVD start order; emulator-none only for PRECONDITION-MISSING)",
		);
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

const RETAINED_REL = "_bmad-output/test-artifacts/perfetto-performance-20261116.json";
const RETAINED_SHA256 = "b26b316be36fe45ef0a209509f95cb87ae8f9e8173ac2c1c8b2217214c516a26";

// Scalar decisions never establish capture provenance or candidate qualification.
export function judgePerfettoTrial(trial) {
	const refuse = (reason) => ({ accepted: false, reason });
	if (trial === null || typeof trial !== "object" || Array.isArray(trial))
		return refuse("scroll-malformed");
	const counts = [
		"frameCount",
		"matchedFrameCount",
		"missingExpected",
		"invalidDurations",
		"deadlineMisses",
		"excludedFrames",
	];
	if (
		counts.some((key) => !Number.isSafeInteger(trial[key]) || trial[key] < 0) ||
		["p95Ms", "maxMs"].some(
			(key) => typeof trial[key] !== "number" || !Number.isFinite(trial[key]) || trial[key] < 0,
		) ||
		trial.p95Ms > trial.maxMs
	)
		return refuse("scroll-malformed");
	if (
		trial.frameCount === 0 ||
		trial.matchedFrameCount !== trial.frameCount ||
		trial.missingExpected !== 0 ||
		trial.invalidDurations !== 0 ||
		trial.excludedFrames !== 0
	)
		return refuse("scroll-frame-census");
	if (trial.deadlineMisses > trial.frameCount) return refuse("scroll-malformed");
	if (trial.p95Ms > BUDGET_MS) return refuse("scroll-p95-budget");
	if (trial.deadlineMisses / trial.frameCount > 0.01) return refuse("scroll-deadline-budget");
	return { accepted: true, reason: "accepted" };
}

// Production aggregation after immutable receipt admission; scalar-only inputs
// here cannot authenticate a measurement or qualify a candidate.
export function judgePerfettoTrials(trials) {
	if (!Array.isArray(trials) || trials.length !== 3)
		return { accepted: false, reason: "retained-trial-census" };
	let frames = 0;
	for (const trial of trials) {
		const judged = judgePerfettoTrial(trial);
		if (!judged.accepted) return judged;
		frames += trial.frameCount;
		if (!Number.isSafeInteger(frames)) return { accepted: false, reason: "scroll-malformed" };
	}
	return { accepted: true, reason: "accepted", frames };
}

export function judgeBuild25Catalog(directory, candidate, review) {
	const refuse = (reason) => ({ accepted: false, reason });
	if (!review) return refuse("scroll-independent-replay-missing");
	const binding = reviewBindingProblem(review, candidate);
	if (binding) return refuse(binding);
	return withVerifiedArchive(
		directory,
		"build25-arm-physical-evidence.zip",
		review.archive,
		"scroll-archive",
		refuse,
		(descriptor) => judgeArchivedCatalog(descriptor, review, refuse, candidate.versionCode),
	);
}

function judgeArchivedCatalog(descriptor, review, refuse, versionCode) {
	if (!Number.isSafeInteger(review.entries) || review.entries < 500)
		return refuse("scroll-fixture-count");
	const summary = readArchiveRecord(descriptor, "summary.json");
	if (
		summary?.sourceCommit !== review.source ||
		summary.versionCode !== versionCode ||
		summary.signedAabSha256 !== review.aab ||
		summary.derivedApkSha256 !== review.apk ||
		summary.isolatedApkSha256 !== review.isolatedApk ||
		summary.isolatedPackage !== review.isolatedPackage ||
		summary.payload?.verifiedEqualNonManifestMembers !== review.payloadComparison.matchedMembers ||
		summary.payload?.isolatedSigning !== review.payloadComparison.isolatedSigning ||
		!isDeepStrictEqual(
			summary.payload?.manifestChanges,
			review.payloadComparison.manifestExceptions,
		) ||
		summary.workload?.entries !== review.entries ||
		summary.device?.model !== review.target.model ||
		summary.device?.platform !== review.target.platform ||
		summary.device?.abi !== review.target.abi ||
		summary.device?.physical !== review.target.physical
	)
		return refuse("scroll-archived-provenance");
	const query = archiveMemberProblem(descriptor, "frames.sql", review.query, "scroll-query");
	if (query) return refuse(query);
	const { trials } = review;
	if (!Array.isArray(trials) || trials.length !== 3) return refuse("scroll-trial-census");
	const trialIds = new Set();
	const traces = new Set();
	const outputs = new Set();
	const projections = [];
	for (const trial of trials) {
		if (!trial || ![1, 2, 3].includes(trial.trial) || trialIds.has(trial.trial))
			return refuse("scroll-trial-census");
		if (
			!SHA256.test(trial.trace ?? "") ||
			!SHA256.test(trial.queryOutput ?? "") ||
			traces.has(trial.trace) ||
			outputs.has(trial.queryOutput)
		)
			return refuse("scroll-trace-linkage");
		const trace = archiveMemberProblem(
			descriptor,
			`scroll-${trial.trial}.pftrace`,
			trial.trace,
			"scroll-trace",
		);
		if (trace) return refuse(trace);
		const { problem, text } = readArchiveCsv(
			descriptor,
			`scroll-${trial.trial}-results.csv`,
			trial.queryOutput,
			"scroll-query-output",
		);
		if (problem) return refuse(problem);
		projections.push(text);
		trialIds.add(trial.trial);
		traces.add(trial.trace);
		outputs.add(trial.queryOutput);
		if (
			trial.expectedFrameCount !== trial.frameCount ||
			trial.expectedWithoutActual !== 0 ||
			trial.droppedFrames !== 0
		)
			return refuse("scroll-frame-census");
		if (
			[trial.formulaMisses, trial.platformLateFinishes, trial.deadlineFlagOverlap].some(
				(count) => !Number.isSafeInteger(count) || count < 0,
			) ||
			trial.deadlineFlagOverlap > Math.min(trial.formulaMisses, trial.platformLateFinishes)
		)
			return refuse("scroll-malformed");
	}
	const judgedTrials = trials.map((trial) => ({
		...trial,
		deadlineMisses: trial.formulaMisses + trial.platformLateFinishes - trial.deadlineFlagOverlap,
	}));
	const verdict = judgePerfettoTrials(judgedTrials);
	if (!verdict.accepted) return refuse(verdict.reason);
	for (const [index, trial] of trials.entries()) {
		const [initial, , census, integrity] = projections[index].split(/\r?\n\r?\n/);
		const recorded = { ...readReplayRow(initial ?? ""), ...readReplayRow(census ?? "") };
		const projection = {
			joined_rows: trial.frameCount,
			distinct_actual_frames: trial.matchedFrameCount,
			missing_expected: trial.missingExpected,
			invalid_durations: trial.invalidDurations,
			p95_ms: trial.p95Ms,
			max_ms: trial.maxMs,
			computed_deadline_misses: trial.formulaMisses,
			reported_late_finishes: trial.platformLateFinishes,
			expected_frames: trial.expectedFrameCount,
			expected_without_actual: trial.expectedWithoutActual,
		};
		if (
			Object.entries(projection).some(
				([name, value]) => !recorded[name] || Number(recorded[name]) !== value,
			)
		)
			return refuse("scroll-replay-projection");
		if (integrity !== '"name","severity","value"') return refuse("scroll-frame-census");
	}
	return {
		accepted: true,
		reason: "all-three-catalog-trials-within-budget",
		entries: review.entries,
		frames: verdict.frames,
		trials: judgedTrials.map(({ trial, frameCount, p95Ms, deadlineMisses }) => ({
			trial,
			frameCount,
			p95Ms,
			deadlineMisses,
			deadlineMissRatio: deadlineMisses / frameCount,
		})),
	};
}

export function evaluateBuild25Catalog(
	root,
	directory,
	{
		candidate = BUILD25,
		scroll = BUILD25_SCROLL,
		startup = BUILD25_STARTUP,
		combined = false,
	} = {},
) {
	const problem = candidateProblem(root, directory, candidate);
	const result = {
		catalog: problem
			? { accepted: false, reason: problem }
			: judgeBuild25Catalog(directory, candidate, scroll),
	};
	if (combined)
		result.startup = problem
			? { accepted: false, reason: problem }
			: judgeBuild25Startup(directory, candidate, startup);
	return result;
}

function performanceResult(reason, record = null) {
	const result = {
		schemaVersion: 1,
		kind: "retained-perfetto",
		retained:
			record === null
				? null
				: {
						firstDisplay: {
							status: "ACCEPTED_MEASURED",
							metric: "time-to-initial-display",
							valueMs: record.startup.timeToInitialDisplayMs,
						},
						scrollTrials: {
							status: "ACCEPTED_MEASURED",
							trials: record.trials.length,
							frames: record.matchedFrames,
						},
					},
		candidateEquivalence: "UNKNOWN",
		interactiveStartup: "UNMEASURED",
		rq4_1: "OPEN",
		release: "HOLD",
		invitations: "HOLD",
		reason,
		checked: {
			receipts: 1,
			trials: record?.trials.length ?? 0,
			frames: record?.matchedFrames ?? 0,
		},
	};
	console.log(`PERFORMANCE_RESULT=${JSON.stringify(result)}`);
	if (reason === "retained-measurement-only") {
		console.log(
			"PASS measured / RELEASE HOLD: first display and 3 scroll trials; candidate UNKNOWN; interactive UNMEASURED; RQ-4.1 OPEN; invitations HOLD",
		);
		return 0;
	}
	console.error(`VIOLATION: ${reason}`);
	return 1;
}

function retainedProblem(receipt, root) {
	const keys = ["schemaVersion", "kind", "retainedRecord", "measurement", "candidateEquivalence"];
	if (
		receipt?.schemaVersion !== 1 ||
		receipt?.kind !== "retained-perfetto" ||
		!isDeepStrictEqual(Object.keys(receipt).sort(), keys.sort()) ||
		receipt?.retainedRecord?.path !== RETAINED_REL ||
		!isDeepStrictEqual(Object.keys(receipt.retainedRecord).sort(), ["path", "sha256"])
	)
		return { reason: "retained-schema-unsupported" };
	const path = resolve(root, RETAINED_REL);
	if (!existsSync(path)) return { reason: "retained-record-missing" };
	let bytes;
	try {
		bytes = readFileSync(path);
	} catch {
		return { reason: "retained-record-missing" };
	}
	if (
		receipt.retainedRecord.sha256 !== RETAINED_SHA256 ||
		createHash("sha256").update(bytes).digest("hex") !== RETAINED_SHA256
	)
		return { reason: "retained-record-digest" };
	const record = JSON.parse(bytes.toString("utf8")); // full immutable bytes authenticated above
	const m = receipt.measurement;
	if (m === null || typeof m !== "object" || Array.isArray(m))
		return { reason: "retained-schema-unsupported" };
	const groups = [
		["retained-source-mismatch", m.sourceCommit, record.measuredSourceCommit],
		["retained-artifact-mismatch", m.apkSha256, record.apkSha256],
		["retained-archive-mismatch", m.archiveSha256, record.evidence.archiveSha256],
		["retained-trace-mismatch", m.traces, record.evidence.traces],
		["retained-query-mismatch", m.queries, record.evidence.queries],
		["retained-query-mismatch", m.traceProcessorVersion, record.evidence.traceProcessorVersion],
		["retained-query-mismatch", m.traceProcessorSha256, record.evidence.traceProcessorSha256],
		["retained-query-mismatch", m.method, record.method],
		["retained-build-mismatch", m.build, record.build],
		["retained-target-mismatch", m.device, record.device],
	];
	for (const [reason, actual, expected] of groups) {
		if (!isDeepStrictEqual(actual, expected)) return { reason };
	}
	if (git(root, ["rev-parse", "--verify", `${m.sourceCommit}^{commit}`]).status !== 0)
		return { reason: "retained-source-mismatch" };
	if (
		m.startup?.fullyInteractive !== "unmeasured" ||
		m.startup?.type !== "cold" ||
		m.startup?.dataset !== record.startup.dataset
	)
		return { reason: "retained-startup-semantics" };
	if (!Array.isArray(m.trials) || m.trials.length !== 3) return { reason: "retained-trial-census" };
	const projection = {
		date: record.date,
		sourceCommit: record.measuredSourceCommit,
		apkSha256: record.apkSha256,
		archiveSha256: record.evidence.archiveSha256,
		traces: record.evidence.traces,
		queries: record.evidence.queries,
		traceProcessorVersion: record.evidence.traceProcessorVersion,
		traceProcessorSha256: record.evidence.traceProcessorSha256,
		method: record.method,
		build: record.build,
		device: record.device,
		workload: record.workload,
		startup: record.startup,
		trials: record.trials,
		matchedFrames: record.matchedFrames,
	};
	if (!isDeepStrictEqual(m, projection)) return { reason: "retained-values-mismatch" };
	// Conversion applies only to authenticated, exact official SQL output strings.
	const judged = judgePerfettoTrials(
		m.trials.map((trial) => ({
			frameCount: Number(trial.joined_rows),
			matchedFrameCount: Number(trial.distinct_actual_frames),
			missingExpected: Number(trial.missing_expected),
			invalidDurations: Number(trial.invalid_durations),
			p95Ms: Number(trial.p95_ms),
			maxMs: Number(trial.max_ms),
			deadlineMisses: Number(trial.computed_deadline_misses),
			excludedFrames: 0,
		})),
	);
	if (!judged.accepted) return { reason: judged.reason };
	if (judged.frames !== m.matchedFrames) return { reason: "retained-values-mismatch" };
	// No supported bridge exists: UNKNOWN is an explicit absence, never a wildcard.
	if (!isDeepStrictEqual(receipt.candidateEquivalence, { status: "UNKNOWN", bridge: null }))
		return { reason: "candidate-bridge-unsupported" };
	return { record };
}

function lineageProblem(root, requirement, requireDocument) {
	const path = resolve(root, "docs/catalog-performance-release-requirement.md");
	if (!existsSync(path)) return requireDocument ? "release-lineage-mismatch" : null;
	let human;
	try {
		human = readFileSync(path, "utf8");
	} catch {
		return "release-lineage-mismatch";
	}
	if (
		requirement?.status !== "open" ||
		requirement?.qualificationReceipt !== null ||
		!isDeepStrictEqual(human.match(/^Status: [^\n]+$/gm), ["Status: **OPEN — RELEASE BLOCKER**"])
	)
		return "release-lineage-mismatch";
	// Check the existing active narrative declarations as well as the table.
	// A surviving correct sentence cannot mask a second conflicting declaration.
	const declarations = [
		[
			"The session thresholds were declared before capture: ",
			"P95 <= 1000/60 ms and completion-deadline misses <= 1% per trial.",
		],
		[
			"Fully interactive readiness and final release-owner/candidate reconciliation ",
			"remain unverified, so this tracker and its machine release gate stay OPEN.",
		],
		[
			"This resolves construction only; ",
			"it supplies no interactive timing or benchmark-to-candidate equivalence proof.",
		],
		[
			"Supported interactive endpoint proof and exact ordinary-candidate equivalence ",
			"remain unavailable, pending HOST.",
		],
		["A non-null or purported equivalent bridge ", "is unsupported and refused."],
		[
			"The release mode ",
			"stays fail-closed while qualification is missing, even if a development emulator run passes.",
		],
		[
			"P95 and deadline limits ",
			"apply independently to every trial with complete frame coverage and no exclusions; a cross-trial mean cannot rescue a failure.",
		],
		[
			"Its single `PERFORMANCE_RESULT` line agrees with human output: ",
			`measured claims accepted, candidate equivalence ${requirement.candidateEquivalence}, interactive startup ${requirement.interactiveStartup}, RQ-4.1 ${requirement.status.toUpperCase()}, release/invitations ${requirement.release}.`,
		],
	];
	for (const [prefix, expected] of declarations) {
		const parts = human.split(prefix);
		if (parts.length !== 2 || parts[1].match(/^[^\n]*?\.(?=\s|$)/)?.[0] !== expected)
			return "release-lineage-mismatch";
	}
	// Each decision and cutoff has one complete declaration. The existing heading,
	// threshold sentence and summary must independently agree with the same record.
	const sections = human.split("## Claim and threshold contract\n");
	if (sections.length !== 2) return "release-lineage-mismatch";
	const rows = sections[1]
		.split(/\r?\n## /)[0]
		.trim()
		.split(/\r?\n/);
	const expected = [
		["candidateEquivalence", requirement.candidateEquivalence],
		["interactiveStartup", requirement.interactiveStartup],
		["rq4_1", requirement.status.toUpperCase()],
		["qualificationReceipt", String(requirement.qualificationReceipt)],
		["release", requirement.release],
		["invitations", requirement.invitations],
		["p95MaxMs", "1000/60"],
		["deadlineMissRatioMax", String(requirement.scrollCriteria.deadlineMissRatioMax)],
		["aggregation", requirement.scrollCriteria.aggregation],
		["frameCensus", requirement.scrollCriteria.frameCensus],
		["excludedFrames", String(requirement.scrollCriteria.excludedFrames)],
	];
	if (
		!isDeepStrictEqual(rows, [
			"| Field | Value |",
			"| --- | --- |",
			...expected.map(([field, value]) => `| ${field} | ${value} |`),
		])
	)
		return "release-lineage-mismatch";
	return null;
}

function main() {
	const args = process.argv.slice(2);
	if (args[0] === "--build25-arm" || args[0] === "--build25-arm-combined") {
		const inputs = build25Arguments(
			args,
			"check-catalog-performance --build25-arm or --build25-arm-combined, then evidence-dir [repo-root]",
		);
		if (!inputs) process.exit(2);
		const combined = inputs.mode === "--build25-arm-combined";
		const result = evaluateBuild25Catalog(inputs.root, inputs.directory, { combined });
		process.exitCode = build25Result(
			BUILD25,
			result,
			combined ? ["catalog", "startup"] : ["catalog"],
		);
		return;
	}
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
	let retainedReceipt = null;
	if (receiptOverride !== null) {
		let input;
		try {
			input = JSON.parse(readFileSync(resolve(receiptOverride), "utf8"));
		} catch (error) {
			process.exit(
				performanceResult(
					error.code === "ENOENT" ? "retained-receipt-missing" : "retained-json-invalid",
				),
			);
		}
		if (input === null || typeof input !== "object" || Array.isArray(input)) {
			console.error("catalog-performance: receipt must be a JSON object");
			process.exit(performanceResult("retained-json-invalid"));
		}
		if (
			input.kind !== undefined ||
			input.schemaVersion !== undefined ||
			input.measurement !== undefined
		)
			retainedReceipt = input;
	}
	const requirementPath =
		requirementOverride === null ? `${root}/${REQUIREMENT_REL}` : resolve(requirementOverride);
	let requirement;
	if (!requireNative || release || retainedReceipt !== null) {
		try {
			requirement = JSON.parse(readFileSync(requirementPath, "utf8"));
		} catch (error) {
			console.error(
				`catalog-performance: FAIL — owner-authorized deferral missing or invalid JSON: ${String(error)}`,
			);
			if (retainedReceipt !== null) process.exit(performanceResult("release-lineage-mismatch"));
			process.exit(1);
		}
		const requirementErrors = validateDeferral(requirement);
		if (requirementErrors.length > 0) {
			for (const error of requirementErrors) console.error(`catalog-performance: FAIL — ${error}`);
			if (retainedReceipt !== null) process.exit(performanceResult("release-lineage-mismatch"));
			process.exit(1);
		}
	}
	if (!requireNative || release || retainedReceipt !== null) {
		const problem = lineageProblem(
			root,
			requirement,
			receiptOverride === null || retainedReceipt !== null,
		);
		if (problem) {
			if (retainedReceipt !== null) process.exit(performanceResult(problem));
			console.error(`VIOLATION: ${problem}`);
			process.exit(1);
		}
	}
	if (retainedReceipt !== null) {
		const { reason, record } = retainedProblem(retainedReceipt, root);
		if (reason) process.exit(performanceResult(reason));
		if (requireNative) process.exit(performanceResult("retained-not-legacy-native"));
		process.exit(
			performanceResult(
				release ? "release-qualification-unproven" : "retained-measurement-only",
				record,
			),
		);
	}
	if (release) {
		// Candidate equivalence and fully interactive evidence remain unsupported.
		// Keep publishing closed until their independent proof is admitted;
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
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) main();
