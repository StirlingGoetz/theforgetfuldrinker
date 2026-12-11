#!/usr/bin/env node
// Story 2.6 (D-26-1) — two-stage cold-start evidence gate. Default mode validates committed
// development evidence and reports non-representative captures as explicitly pending. --release
// refuses Displayed-only evidence: first display does not prove interactive readiness.
//
// Pinned contract (test-design-story-2-6.md §B; wrapper: scripts/tests/test-check-cold-start-budget.sh):
//   check-cold-start-budget [root]             development evidence mode
//   check-cold-start-budget --release [root]   representative ARM release qualification
//     baseline fixture  <root>/docs/performance-baseline.json        { "<target>": { "recorded-ms": number, "date": ISO-8601, "build-ref": non-empty } }
//     measurement records <root>/docs/cold-start-measurements.json   { "<target>": { "measured-ms": number, "date": ISO-8601, "build-ref": non-empty } }
//   Classified evidence adds evidence-status, measurement-source, and explicit target metadata.
//   Diagnostic evidence can satisfy development integrity but NEVER release qualification. Release
//   Those metadata and timing checks are necessary but cannot establish interactive event semantics.
//   check-cold-start-budget --selftest — the gate's OWN planted-drift pair + legal pair over this same
//     comparison core: drift MUST bite AND legal MUST pass; exit 0 only if both hold (anti-rot for the
//     rot guard, D-25-6 house precedent). The selftest reads NO repo files.
//   Records are MACHINE-PRODUCED ms counters from the extended cold-start timing arm in
//   scripts/e2e/run-shell-cold-start-arms.sh (its COLD_START_TO_INTERACTIVE_MS= counter line; D-26-1:
//   never console-text guessed, never estimated). Re-record procedure (docs/ci-cd.md §Performance
//   budgets): a story changing cold-start behavior commits the new record AND re-records the baseline
//   row IN THE SAME CHANGE.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
	archiveMemberProblem,
	BUILD25,
	BUILD25_SCROLL,
	BUILD25_STARTUP,
	build25Arguments,
	build25Result,
	candidateProblem,
	fileDigestProblem,
	readArchiveCsv,
	readArchiveRecord,
	readReplayRow,
	reviewBindingProblem,
	SAVED_STARTUP,
	SHA256,
	withVerifiedArchive,
} from "./build25-arm-evidence.mjs";

export const BUDGET_MS = 2000; // strict less-than (NFR-11 "< 2 s") — a measurement of exactly 2000 is RED
const BASELINE_REL = "docs/performance-baseline.json";
const RECORDS_REL = "docs/cold-start-measurements.json";
const TARGETS_REL = "docs/performance-targets.json";
const DIAGNOSTIC = "diagnostic";
const RELEASE_QUALIFIED = "release-qualified";
const MEASUREMENT_SOURCE = "activity-task-manager-displayed";
const ARM_ABIS = new Set(["arm64-v8a", "armeabi-v7a"]);
const ANDROID_ABIS = new Set(["arm64-v8a", "armeabi-v7a", "x86_64", "x86"]);
const REQUIRED_RELEASE_TARGET = "cold_start_to_interactive";

function cleanText(value) {
	return (
		typeof value === "string" &&
		value.length > 0 &&
		value === value.trim() &&
		!/\p{Cc}/u.test(value)
	);
}

function validIsoDate(value) {
	if (!cleanText(value)) return false;
	const match =
		/^(\d{4})-(\d{2})-(\d{2})(?:T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2}))?$/.exec(value);
	if (match === null || Number.isNaN(Date.parse(value))) return false;
	const year = Number(match[1]);
	const month = Number(match[2]);
	const day = Number(match[3]);
	return (
		month >= 1 && month <= 12 && day >= 1 && day <= new Date(Date.UTC(year, month, 0)).getUTCDate()
	);
}

function readJson(root, rel) {
	const abs = `${root}/${rel}`;
	if (!existsSync(abs)) return { ok: false, missing: true };
	let text;
	try {
		text = readFileSync(abs, "utf8");
	} catch (e) {
		return { ok: false, missing: false, error: String(e.message ?? e).slice(0, 120) };
	}
	if (text.trim().length === 0) return { ok: false, missing: true }; // empty file ≙ missing (named the same way)
	const requiredTargetCount = (text.match(/"cold_start_to_interactive"\s*:/g) ?? []).length;
	if (requiredTargetCount > 1) {
		return {
			ok: false,
			missing: false,
			error: "duplicate cold_start_to_interactive keys are forbidden",
		};
	}
	try {
		const v = JSON.parse(text);
		if (typeof v !== "object" || v === null || Array.isArray(v)) {
			return {
				ok: false,
				missing: false,
				error: "the fixture is not a JSON object of target → row",
			};
		}
		return { ok: true, value: v };
	} catch (e) {
		return {
			ok: false,
			missing: false,
			error: `unparseable JSON (${String(e.message ?? e).slice(0, 120)})`,
		};
	}
}

/** Validate one row's shape; returns a NAMED problem string or null. */
function rowProblem(row, msField) {
	if (typeof row !== "object" || row === null || Array.isArray(row)) return `row is not an object`;
	const ms = row[msField];
	if (typeof ms !== "number" || !Number.isInteger(ms) || ms <= 0)
		return `${msField}=${String(ms)} (must be a positive integer millisecond counter)`;
	if (!validIsoDate(row.date)) return `date=${row.date} (must be ISO 8601)`;
	const br = row["build-ref"];
	if (!cleanText(br)) return `build-ref missing/empty or contains surrounding/control whitespace`;
	if (row["source-equivalent-ref"] !== undefined && !cleanText(row["source-equivalent-ref"]))
		return `source-equivalent-ref missing/empty or contains surrounding/control whitespace`;
	const evidenceStatus = row["evidence-status"];
	if (evidenceStatus === undefined) return null; // legacy strict-budget fixtures remain supported
	if (evidenceStatus !== DIAGNOSTIC && evidenceStatus !== RELEASE_QUALIFIED)
		return `evidence-status=${String(evidenceStatus)} (expected '${DIAGNOSTIC}' or '${RELEASE_QUALIFIED}')`;
	if (row["measurement-source"] !== MEASUREMENT_SOURCE)
		return `measurement-source=${String(row["measurement-source"])} (expected '${MEASUREMENT_SOURCE}')`;
	const evidenceTarget = row.target;
	if (
		typeof evidenceTarget !== "object" ||
		evidenceTarget === null ||
		Array.isArray(evidenceTarget)
	)
		return `target missing/not an object`;
	if (evidenceTarget.platform !== "android")
		return `target.platform=${String(evidenceTarget.platform)} (expected 'android')`;
	if (!cleanText(evidenceTarget["device-model"]))
		return `target.device-model missing/empty or contains surrounding/control whitespace`;
	if (!cleanText(evidenceTarget.abi))
		return `target.abi missing/empty or contains surrounding/control whitespace`;
	if (!ANDROID_ABIS.has(evidenceTarget.abi))
		return `target.abi=${String(evidenceTarget.abi)} (unsupported Android ABI)`;
	if (evidenceTarget.id !== undefined && !cleanText(evidenceTarget.id))
		return `target.id missing/empty or contains surrounding/control whitespace`;
	if (typeof evidenceTarget.representative !== "boolean")
		return `target.representative=${String(evidenceTarget.representative)} (must be boolean)`;
	return null;
}

function classifiedPairProblem(base, rec) {
	const baseStatus = base["evidence-status"];
	const recStatus = rec["evidence-status"];
	if (baseStatus === undefined && recStatus === undefined) return null;
	if (baseStatus !== recStatus)
		return `evidence-status pair mismatch (baseline=${String(baseStatus)}, record=${String(recStatus)})`;
	for (const field of [
		"date",
		"build-ref",
		"source-equivalent-ref",
		"measurement-source",
		"capture-file",
		"capture-sha256",
		"artifact-sha256",
	]) {
		if (base[field] !== rec[field])
			return `${field} pair mismatch (baseline=${String(base[field])}, record=${String(rec[field])})`;
	}
	for (const field of ["id", "platform", "device-model", "abi", "representative"]) {
		if (base.target[field] !== rec.target[field])
			return `target.${field} pair mismatch (baseline=${String(base.target[field])}, record=${String(rec.target[field])})`;
	}
	if (base["recorded-ms"] !== rec["measured-ms"])
		return `timing pair mismatch (baseline recorded-ms=${String(base["recorded-ms"])}, record measured-ms=${String(rec["measured-ms"])})`;
	return null;
}

function releaseQualificationProblem(row, approvedTargets) {
	if (row["evidence-status"] !== RELEASE_QUALIFIED)
		return `evidence-status=${String(row["evidence-status"])} is not '${RELEASE_QUALIFIED}'`;
	if (row.target.representative !== true) return `target.representative is not true`;
	if (!ARM_ABIS.has(row.target.abi))
		return `unsupported ABI '${String(row.target.abi)}' — representative ARM requires ${[...ARM_ABIS].join(" or ")}`;
	if (!cleanText(row.target.id)) return "target.id is required for release qualification";
	const approved = approvedTargets[row.target.id];
	if (typeof approved !== "object" || approved === null || Array.isArray(approved))
		return `target.id='${row.target.id}' is absent from the approved target registry`;
	if (approved["device-class"] !== "physical" && approved["device-class"] !== "hosted-physical")
		return `approved target '${row.target.id}' is not a physical-device class`;
	for (const field of ["platform", "device-model", "abi"]) {
		if (approved[field] !== row.target[field])
			return `approved target '${row.target.id}' ${field} does not match the evidence`;
	}
	if (
		!cleanText(row["capture-file"]) ||
		row["capture-file"].startsWith("/") ||
		row["capture-file"].split("/").includes("..")
	)
		return "capture-file must be a clean repository-relative path";
	for (const field of ["capture-sha256", "artifact-sha256"]) {
		if (typeof row[field] !== "string" || !/^[0-9a-f]{64}$/.test(row[field]))
			return `${field} must be a lowercase SHA-256 digest`;
	}
	return null;
}

function repositoryProvenanceProblems(root, baseline, records, { release }) {
	if (!existsSync(`${root}/.git`)) return [];
	const problems = [];
	const runtimePaths = [
		"apps/mobile",
		"packages",
		"package.json",
		"pnpm-lock.yaml",
		"pnpm-workspace.yaml",
	];
	for (const target of Object.keys(records)) {
		const rec = records[target];
		const base = baseline[target];
		if (rec?.["evidence-status"] === undefined || base === undefined) continue;
		const captureRef = rec["build-ref"];
		const equivalentRef = rec["source-equivalent-ref"] ?? captureRef;
		if (!/^[0-9a-f]{40}$/.test(captureRef) || !/^[0-9a-f]{40}$/.test(equivalentRef)) {
			problems.push(
				`classified evidence for '${target}' requires full 40-character Git build-ref and source-equivalent-ref values`,
			);
			continue;
		}
		try {
			execFileSync("git", ["cat-file", "-e", `${equivalentRef}^{commit}`], {
				cwd: root,
				stdio: "ignore",
			});
			try {
				execFileSync("git", ["cat-file", "-e", `${captureRef}^{commit}`], {
					cwd: root,
					stdio: "ignore",
				});
				execFileSync("git", ["diff", "--quiet", captureRef, equivalentRef, "--", ...runtimePaths], {
					cwd: root,
					stdio: "ignore",
				});
			} catch (error) {
				// Historical diagnostic commits can be absent from a fresh clone after a rebase. Their
				// full original ID remains preserved, while the reachable source-equivalent ref is the
				// checkout-verifiable anchor. Release-qualified captures never receive this exception.
				if (release || rec["evidence-status"] === RELEASE_QUALIFIED) throw error;
			}
			if (release) {
				execFileSync("git", ["diff", "--quiet", equivalentRef, "HEAD", "--", ...runtimePaths], {
					cwd: root,
					stdio: "ignore",
				});
			}
		} catch {
			problems.push(
				release
					? `classified evidence for '${target}' is stale or unverifiable against the current release source`
					: `classified evidence for '${target}' has an unavailable or non-equivalent Git provenance reference`,
			);
		}
	}
	return problems;
}

function captureProblems(root, records) {
	const problems = [];
	for (const [target, row] of Object.entries(records)) {
		if (row?.["evidence-status"] !== RELEASE_QUALIFIED) continue;
		const capturePath = join(root, row["capture-file"]);
		if (!existsSync(capturePath)) {
			problems.push(
				`release qualification for '${target}' is missing capture file '${row["capture-file"]}'`,
			);
			continue;
		}
		const capture = readFileSync(capturePath);
		const digest = createHash("sha256").update(capture).digest("hex");
		if (digest !== row["capture-sha256"]) {
			problems.push(`release qualification for '${target}' capture SHA-256 does not match`);
			continue;
		}
		const text = capture.toString("utf8");
		const requiredLines = [
			`COLD_START_TO_INTERACTIVE_MS=${String(row["measured-ms"])}`,
			`TARGET_ABI=${row.target.abi}`,
			`TARGET_MODEL=${row.target["device-model"]}`,
			`ARTIFACT_SHA256=${row["artifact-sha256"]}`,
		];
		for (const line of requiredLines) {
			if (!text.split(/\r?\n/).includes(line))
				problems.push(`release qualification for '${target}' capture omits '${line}'`);
		}
	}
	return problems;
}

/** The single comparison core (root mode and selftest share it — one contract, D-25-6 shape). */
export function evaluate(baseline, records, { release = false, approvedTargets = {} } = {}) {
	const violations = [];
	const vacuities = [];
	const checked = [];
	const pending = [];
	const targets = new Set([...Object.keys(records), ...Object.keys(baseline)]);
	if (targets.size === 0)
		return {
			pass: false,
			violations,
			vacuities: [
				"no recorded baseline rows and no committed measurement records — the corpus is EMPTY",
			],
			checked,
			pending,
		};
	for (const target of [...targets].sort()) {
		const rec = records[target];
		const base = baseline[target];
		if (rec === undefined) continue; // baseline-only row: nothing newly measured to compare (informational, not a violation)
		const recProblem = rowProblem(rec, "measured-ms");
		if (recProblem !== null) {
			vacuities.push(`committed record for '${target}' is malformed — ${recProblem}`);
			continue;
		}
		if (base === undefined) {
			vacuities.push(
				`baseline row absent for target '${target}' — a committed measurement (${String(rec["measured-ms"])} ms) exists without its baseline row: the re-record procedure commits BOTH in one change`,
			);
			continue;
		}
		const baseProblem = rowProblem(base, "recorded-ms");
		if (baseProblem !== null) {
			vacuities.push(`baseline row for '${target}' is malformed — ${baseProblem}`);
			continue;
		}
		const pairProblem = classifiedPairProblem(base, rec);
		if (pairProblem !== null) {
			vacuities.push(`classified evidence for '${target}' has a ${pairProblem}`);
			continue;
		}
		checked.push(target);
		const measured = rec["measured-ms"];
		const evidenceStatus = rec["evidence-status"];
		if (evidenceStatus === DIAGNOSTIC) {
			pending.push({
				target,
				measured,
				abi: rec.target.abi,
				model: rec.target["device-model"],
			});
			if (release)
				violations.push(
					`RELEASE QUALIFICATION: ${target} — diagnostic evidence from ${rec.target.abi}/${rec.target["device-model"]} is not representative ARM release evidence`,
				);
			continue;
		}
		if (evidenceStatus === RELEASE_QUALIFIED) {
			const qualificationProblem = releaseQualificationProblem(rec, approvedTargets);
			if (qualificationProblem !== null) {
				vacuities.push(
					`release qualification for '${target}' is invalid — ${qualificationProblem}`,
				);
				continue;
			}
		} else if (release) {
			violations.push(
				`RELEASE QUALIFICATION: ${target} — legacy evidence has no explicit release-qualified status or representative ARM metadata`,
			);
			continue;
		}
		if (release && rec["measurement-source"] === MEASUREMENT_SOURCE) {
			violations.push(
				`RELEASE QUALIFICATION: ${target} — first-display-not-interactive; ActivityTaskManager Displayed does not establish fully interactive readiness`,
			);
		}
		// STRICT less-than: a measurement of EXACTLY the budget fails (NFR-11 "< 2 s").
		if (measured >= BUDGET_MS) {
			violations.push(
				`VIOLATION: ${target} — measured-ms=${String(measured)} ≥ budget-ms=${BUDGET_MS} (strict less-than; record date=${rec.date}, build-ref=${rec["build-ref"]}; baseline recorded-ms=${String(base["recorded-ms"])})`,
			);
		}
	}
	return {
		pass: violations.length === 0 && vacuities.length === 0,
		violations,
		vacuities,
		checked,
		pending,
	};
}

const SELFTEST_PAIR = {
	// planted drift: the record regressed OVER budget while its baseline row exists — MUST bite.
	baseline: {
		cold_start_to_interactive: {
			"recorded-ms": 1500,
			date: "2026-08-28",
			"build-ref": "FIXT-SX-BASELINE",
		},
	},
	records: {
		cold_start_to_interactive: {
			"measured-ms": 2400,
			date: "2026-08-29",
			"build-ref": "FIXT-SX-DRIFT",
		},
	},
};

function selftest() {
	const drift = evaluate(SELFTEST_PAIR.baseline, SELFTEST_PAIR.records);
	const legalRecs = {
		cold_start_to_interactive: {
			"measured-ms": 1500,
			date: "2026-08-29",
			"build-ref": "FIXT-SX-LEGAL",
		},
	};
	const legal = evaluate(SELFTEST_PAIR.baseline, legalRecs);
	const diagnosticBaseline = {
		cold_start_to_interactive: {
			"recorded-ms": 5191,
			date: "2026-08-31",
			"build-ref": "FIXT-SX-DIAGNOSTIC",
			"evidence-status": DIAGNOSTIC,
			"measurement-source": MEASUREMENT_SOURCE,
			target: {
				platform: "android",
				"device-model": "FIXT-x86-emulator",
				abi: "x86_64",
				representative: false,
			},
		},
	};
	const diagnosticRecords = {
		cold_start_to_interactive: {
			...diagnosticBaseline.cold_start_to_interactive,
			"measured-ms": 5191,
		},
	};
	delete diagnosticRecords.cold_start_to_interactive["recorded-ms"];
	const diagnostic = evaluate(diagnosticBaseline, diagnosticRecords);
	const diagnosticRelease = evaluate(diagnosticBaseline, diagnosticRecords, { release: true });
	const qualifiedBaseline = structuredClone(diagnosticBaseline);
	const qualifiedRecords = structuredClone(diagnosticRecords);
	for (const row of [
		qualifiedBaseline.cold_start_to_interactive,
		qualifiedRecords.cold_start_to_interactive,
	]) {
		row["evidence-status"] = RELEASE_QUALIFIED;
		row.target = {
			platform: "android",
			"device-model": "FIXT-mid-range-arm",
			abi: "arm64-v8a",
			representative: true,
		};
		row["capture-file"] = "docs/fixt-capture.log";
		row["capture-sha256"] = "a".repeat(64);
		row["artifact-sha256"] = "b".repeat(64);
	}
	qualifiedBaseline.cold_start_to_interactive["recorded-ms"] = 1480;
	qualifiedRecords.cold_start_to_interactive["measured-ms"] = 1480;
	const fixtureTargetId = "fixt-mid-range-arm";
	qualifiedBaseline.cold_start_to_interactive.target.id = fixtureTargetId;
	qualifiedRecords.cold_start_to_interactive.target.id = fixtureTargetId;
	const qualifiedRelease = evaluate(qualifiedBaseline, qualifiedRecords, {
		release: true,
		approvedTargets: {
			[fixtureTargetId]: {
				platform: "android",
				"device-model": "FIXT-mid-range-arm",
				abi: "arm64-v8a",
				"device-class": "physical",
			},
		},
	});
	let ok = true;
	if (drift.violations.length !== 1) {
		ok = false;
		console.error(
			`SELFTEST RED: the planted-drift pair did NOT bite (violations seen = ${drift.violations.length}) — the gate's comparison logic is rotting`,
		);
	} else {
		console.log(`selftest drift half: planted regression BITES — ${drift.violations[0]}`);
	}
	if (!legal.pass) {
		ok = false;
		console.error(
			`SELFTEST RED: the legal pair FAILED (it must pass over a sub-budget record with its baseline row) — violations=${JSON.stringify(legal.violations)} vacuities=${JSON.stringify(legal.vacuities)}`,
		);
	} else {
		console.log(
			`selftest legal half: sub-budget record + baseline row PASSES (targets checked = ${legal.checked.length}: ${legal.checked.join(", ")})`,
		);
	}
	if (!diagnostic.pass || diagnostic.pending.length !== 1) {
		ok = false;
		console.error(
			`SELFTEST RED: complete diagnostic evidence did not remain a named development pending state — pass=${diagnostic.pass} pending=${diagnostic.pending.length}`,
		);
	} else {
		console.log(
			"selftest diagnostic pending: complete x86_64 evidence passes development integrity without claiming budget compliance",
		);
	}
	if (diagnosticRelease.pass || diagnosticRelease.violations.length !== 1) {
		ok = false;
		console.error(
			`SELFTEST RED: release accepted non-qualified diagnostic evidence — pass=${diagnosticRelease.pass} violations=${diagnosticRelease.violations.length}`,
		);
	} else {
		console.log("selftest release rejects non-qualified evidence: diagnostic x86_64 pair BITES");
	}
	if (
		qualifiedRelease.pass ||
		!qualifiedRelease.violations.some((v) => v.includes("first-display-not-interactive"))
	) {
		ok = false;
		console.error(
			`SELFTEST RED: Displayed-only representative sub-budget ARM evidence escaped semantic refusal — violations=${JSON.stringify(qualifiedRelease.violations)} vacuities=${JSON.stringify(qualifiedRelease.vacuities)}`,
		);
	} else {
		console.log(
			"selftest release rejects non-qualified evidence: Displayed-only arm64-v8a below 2000 ms BITES (first-display-not-interactive)",
		);
	}
	if (ok)
		console.log(
			"PASS [check-cold-start-budget --selftest]: strict budget, diagnostic pending, and release qualification guards hold",
		);
	process.exit(ok ? 0 : 1);
}

export function judgeBuild25Startup(directory, candidate, review) {
	const savedArchive = fileDigestProblem(
		directory,
		"build25-arm-physical-evidence.zip",
		BUILD25_SCROLL.archive,
		"saved-arm-archive",
	);
	const savedObservations = savedArchive === null ? SAVED_STARTUP : null;
	const refuse = (reason) => ({ accepted: false, reason, savedObservations });
	if (!review) return refuse("startup-reviewed-correlated-capture-missing");
	const binding = reviewBindingProblem(review, candidate);
	if (binding) return refuse(binding);
	return withVerifiedArchive(
		directory,
		"build25-arm-targeted-startup.zip",
		review.archive,
		"startup-archive",
		refuse,
		(descriptor) => judgeArchivedStartup(descriptor, review, refuse, savedObservations, candidate),
	);
}

function judgeArchivedStartup(descriptor, review, refuse, savedObservations, candidate) {
	const record = readArchiveRecord(descriptor, "qualification.json");
	const exceptions = [
		"package namespace",
		"receiver permission namespace",
		"three provider authority namespaces",
		"deep link scheme",
		"OS backup disabled",
	];
	if (
		record?.candidate?.sourceCommit !== review.source ||
		record.candidate.sourceTree !== candidate.tree ||
		record.candidate.versionCode !== candidate.versionCode ||
		record.candidate.aabSha256 !== review.aab ||
		record.candidate.apkSha256 !== review.apk ||
		record.members?.["isolated-build25.apk"] !== review.isolatedApk ||
		record.startup?.package !== review.isolatedPackage ||
		record.isolation?.samePayloadMembers !== review.payloadComparison.matchedMembers ||
		record.isolation?.comparison !==
			"Exact member names and SHA-256 for every non-manifest, non-APK-signature member" ||
		JSON.stringify(record.isolation?.manifestChanges) !== JSON.stringify(exceptions) ||
		`Google ${record.target?.model}` !== review.target.model ||
		record.target?.abi !== review.target.abi ||
		record.target?.androidApi !== 37
	)
		return refuse("startup-archived-provenance");
	const { trace, probe, clock, launch, action, observer } = review;
	const timestamp = /^[0-9]{1,20}$/;
	const members = [
		["startup.pftrace", trace, "startup-trace"],
		["startup-probe.apk", probe, "startup-probe"],
		["isolated-build25.apk", review.isolatedApk, "startup-isolated-apk"],
		["startup.sql", review.query, "startup-query"],
		["trace-integrity.sql", review.integrityQuery, "startup-integrity-query"],
	];
	for (const [member, digest, label] of members) {
		if (!SHA256.test(digest ?? "")) return refuse(`${label}-linkage`);
		const problem = archiveMemberProblem(descriptor, member, digest, label);
		if (problem) return refuse(problem);
	}
	const replay = readArchiveCsv(
		descriptor,
		"startup-results.csv",
		review.queryOutput,
		"startup-query-output",
	);
	if (replay.problem) return refuse(replay.problem);
	const integrity = readArchiveCsv(
		descriptor,
		"trace-integrity.csv",
		review.integrityOutput,
		"startup-integrity-output",
	);
	if (integrity.problem) return refuse(integrity.problem);
	if (clock !== "perfetto-trace") return refuse("startup-clock-linkage");
	if (
		review.traceIntegrityErrors !== 0 ||
		integrity.text !== '"name","idx","severity","source","value"'
	)
		return refuse("startup-trace-integrity");
	const stamps = [
		observer?.startNs,
		launch?.tsNs,
		launch?.completedNs,
		action?.dispatchedNs,
		action?.tsNs,
		observer?.endNs,
	];
	if (
		launch?.kind !== "cold-launch-request" ||
		action?.kind !== "enabled-destination-after-successful-action" ||
		stamps.some((value) => typeof value !== "string" || !timestamp.test(value))
	)
		return refuse("startup-interactive-endpoint");
	if (
		launch.package !== review.isolatedPackage ||
		action.package !== launch.package ||
		launch.process !== review.isolatedPackage ||
		action.process !== launch.process ||
		observer.package !== "lab.armstartup25" ||
		!Number.isSafeInteger(observer.uid) ||
		!Number.isSafeInteger(launch.uid) ||
		observer.uid <= 0 ||
		launch.uid <= 0 ||
		launch.uid === observer.uid ||
		action.uid !== launch.uid
	)
		return refuse("startup-isolated-process-linkage");
	const [start, launched, launchCompleted, dispatched, endpoint, end] = stamps.map(BigInt);
	if (
		start > launched ||
		launched >= launchCompleted ||
		launchCompleted >= dispatched ||
		dispatched >= endpoint ||
		endpoint > end
	)
		return refuse("startup-clock-order");
	const elapsedNs = end - start;
	const measuredMs = Number(elapsedNs) / 1e6;
	if (elapsedNs >= BigInt(BUDGET_MS) * 1_000_000n)
		return { ...refuse("startup-interactive-budget"), measuredMs, budgetMs: BUDGET_MS };
	const recorded = readReplayRow(replay.text);
	const projection = {
		startup_type: "cold",
		package: launch.package,
		cold_launch_ns: launch.tsNs,
		launch_complete_ns: launch.completedNs,
		android_fully_drawn_ns: "[NULL]",
		observer_start_ns: observer.startNs,
		observer_end_ns: observer.endNs,
		action_ns: action.dispatchedNs,
		endpoint_ns: action.tsNs,
		probe_process: observer.package,
		probe_uid: String(observer.uid),
		target_uid: String(launch.uid),
		process_count: "1",
	};
	if (Object.entries(projection).some(([name, value]) => recorded[name] !== value))
		return refuse("startup-replay-projection");
	return {
		accepted: true,
		reason: "cold-start-to-successful-action",
		scope: "returning-user-process-cold",
		measuredMs,
		launchToEndpointMs: Number(endpoint - launched) / 1e6,
		budgetMs: BUDGET_MS,
		androidFullyDrawnMs: null,
		savedObservations,
	};
}

function main(argv) {
	if (argv[0] === "--build25-arm") {
		const inputs = build25Arguments(
			argv,
			"check-cold-start-budget --build25-arm evidence-dir [repo-root]",
		);
		if (!inputs) process.exit(2);
		const { directory, root } = inputs;
		const problem = candidateProblem(root, directory, BUILD25);
		const startup = problem
			? { accepted: false, reason: problem }
			: judgeBuild25Startup(directory, BUILD25, BUILD25_STARTUP);
		process.exitCode = build25Result(BUILD25, { startup }, ["startup"]);
		return;
	}
	const defaultRoot = fileURLToPath(new URL("../../..", import.meta.url));
	if (argv[0] === "--selftest") {
		if (argv.length !== 1) {
			console.error("usage: check-cold-start-budget [--release] [repo-root] | --selftest");
			process.exit(2);
		}
		return selftest();
	}
	const args = [...argv];
	const release = args[0] === "--release";
	if (release) args.shift();
	if (args.length > 1 || args[0]?.startsWith("--")) {
		console.error("usage: check-cold-start-budget [--release] [repo-root] | --selftest");
		process.exit(2);
	}
	const root = args[0] ?? defaultRoot;
	const baselineRes = readJson(root, BASELINE_REL);
	const recordsRes = readJson(root, RECORDS_REL);
	const targetsRes = readJson(root, TARGETS_REL);

	// Vacuity: the baseline fixture is the gate's corpus anchor — missing/empty/unparseable names loudly.
	if (!baselineRes.ok) {
		console.error(
			baselineRes.missing
				? `VACUITY: ${BASELINE_REL} is MISSING (or empty) — no recorded baseline exists, so NO target can be checked; the budget is unproven and this is never a green (no-false-green #2). Re-record procedure: docs/ci-cd.md §Performance budgets`
				: `VACUITY: ${BASELINE_REL} is unusable — ${baselineRes.error}`,
		);
		console.log(`COLD_START_${release ? "RELEASE_QUALIFICATION" : "INTEGRITY"}=fail`);
		process.exit(1);
	}
	// Mirror vacuity (F-7-1 fix): a records file that is absent/empty/unparseable while baseline rows exist
	// surfaces its readJson state NAMED — the error string rides the verdict, never dropped into {}. A
	// recorded value with zero machine-produced record behind it IS the fabrication state this gate exists
	// to catch (spec §Task-2 rationale; re-record procedure commits BOTH in one change).
	if (!recordsRes.ok && Object.keys(baselineRes.value).length > 0) {
		const n = Object.keys(baselineRes.value).length;
		console.error(
			recordsRes.missing
				? `VACUITY: ${RECORDS_REL} is MISSING (or empty) while the baseline declares ${n} recorded row(s) — evidence absent; a recorded value with no machine-produced record behind it is never green; re-record procedure commits BOTH in one change (docs/ci-cd.md §Performance budgets)`
				: `VACUITY: ${RECORDS_REL} is unusable — ${recordsRes.error}; the baseline declares ${n} recorded row(s) with zero committed measurement records behind them — evidence absent; re-record procedure commits BOTH in one change (docs/ci-cd.md §Performance budgets)`,
		);
		console.log(`COLD_START_${release ? "RELEASE_QUALIFICATION" : "INTEGRITY"}=fail`);
		process.exit(1);
	}
	const records = recordsRes.ok ? recordsRes.value : {}; // non-ok ⇒ zero committed records (named above when the baseline is non-empty)

	if (Object.keys(records).length === 0 && Object.keys(baselineRes.value).length > 0) {
		console.error(
			`VACUITY: baseline rows exist with ZERO committed measurement records — evidence absent; a recorded value with no machine-produced record behind it is never green; re-record procedure commits BOTH in one change (docs/ci-cd.md §Performance budgets)`,
		);
		console.log(`COLD_START_${release ? "RELEASE_QUALIFICATION" : "INTEGRITY"}=fail`);
		process.exit(1);
	}

	if (Object.keys(records).length === 0 && Object.keys(baselineRes.value).length === 0) {
		console.error(
			`VACUITY: no recorded baseline rows AND no committed machine-produced measurement records — the cold-start budget is UNPROVEN in this tree. Named pre-first-capture state (never a vacuous green): the first device-side capture commits BOTH rows in one change per docs/ci-cd.md §Performance budgets`,
		);
		console.log(`COLD_START_${release ? "RELEASE_QUALIFICATION" : "INTEGRITY"}=fail`);
		process.exit(1);
	}
	const hasClassifiedEvidence = Object.values(records).some(
		(row) => row?.["evidence-status"] !== undefined,
	);
	if (
		(release || hasClassifiedEvidence) &&
		(records[REQUIRED_RELEASE_TARGET] === undefined ||
			baselineRes.value[REQUIRED_RELEASE_TARGET] === undefined)
	) {
		console.error(
			`${release ? "RELEASE QUALIFICATION" : "INTEGRITY"}: required target '${REQUIRED_RELEASE_TARGET}' is absent from the baseline/measurement pair`,
		);
		console.log(`COLD_START_${release ? "RELEASE_QUALIFICATION" : "INTEGRITY"}=fail`);
		process.exit(1);
	}
	const hasQualifiedEvidence = Object.values(records).some(
		(row) => row?.["evidence-status"] === RELEASE_QUALIFIED,
	);
	const verdict = evaluate(baselineRes.value, records, {
		release,
		approvedTargets: targetsRes.ok ? targetsRes.value : {},
	});
	const corpusNames = [
		...new Set([...Object.keys(records), ...Object.keys(baselineRes.value)]),
	].sort();
	console.log(
		`check-cold-start-budget: mode=${release ? "release" : "development"} · targets checked = ${verdict.checked.length}${corpusNames.length ? ` (${corpusNames.join(", ")})` : ""} · baseline rows = ${Object.keys(baselineRes.value).length} · committed records = ${Object.keys(records).length} · budget = ${BUDGET_MS} ms (strict less-than)`,
	);
	if (!verdict.pass) {
		for (const v of verdict.violations) console.error(v);
		for (const v of verdict.vacuities) console.error(`VACUITY: ${v}`);
		console.log(`COLD_START_${release ? "RELEASE_QUALIFICATION" : "INTEGRITY"}=fail`);
		process.exit(1);
	}
	const provenanceProblems = repositoryProvenanceProblems(root, baselineRes.value, records, {
		release,
	});
	if (provenanceProblems.length > 0) {
		for (const problem of provenanceProblems) console.error(`PROVENANCE: ${problem}`);
		console.log(`COLD_START_${release ? "RELEASE_QUALIFICATION" : "INTEGRITY"}=fail`);
		process.exit(1);
	}
	const releaseCaptureProblems = captureProblems(root, records);
	if (releaseCaptureProblems.length > 0) {
		for (const problem of releaseCaptureProblems) console.error(`CAPTURE: ${problem}`);
		console.log(`COLD_START_${release ? "RELEASE_QUALIFICATION" : "INTEGRITY"}=fail`);
		process.exit(1);
	}
	if (release) {
		for (const target of verdict.checked) {
			const rec = records[target];
			console.log(
				`RELEASE QUALIFIED: ${target} — measured-ms=${String(rec["measured-ms"])} < budget-ms=${BUDGET_MS}; abi=${rec.target.abi}; device-model=${rec.target["device-model"]}; build-ref=${rec["build-ref"]}`,
			);
		}
		console.log(
			"PASS [check-cold-start-budget --release]: representative ARM evidence is below the 2000 ms strict budget",
		);
		console.log("COLD_START_INTEGRITY=pass");
		console.log("COLD_START_RELEASE_QUALIFICATION=qualified");
		return;
	}
	if (verdict.pending.length > 0) {
		for (const item of verdict.pending)
			console.log(
				`PENDING ARM QUALIFICATION: ${item.target} — measured-ms=${String(item.measured)}; abi=${item.abi}; device-model=${item.model}; diagnostic evidence only; budget compliance NOT CLAIMED`,
			);
		console.log(
			"PASS [check-cold-start-budget]: development evidence is complete; ARM release qualification remains pending — budget compliance NOT CLAIMED",
		);
		console.log("COLD_START_INTEGRITY=pass");
		console.log("COLD_START_RELEASE_QUALIFICATION=pending");
		return;
	}
	for (const target of verdict.checked) {
		const rec = records[target];
		console.log(
			`DEVELOPMENT EVIDENCE: ${target} — evidence-status=${String(rec["evidence-status"] ?? "legacy")}; measured-ms=${String(rec["measured-ms"])}; abi=${String(rec.target?.abi ?? "unspecified")}; device-model=${String(rec.target?.["device-model"] ?? "unspecified")}; build-ref=${rec["build-ref"]}`,
		);
	}
	console.log(
		"PASS [check-cold-start-budget]: every committed record is under the 2000 ms strict budget with its baseline row present",
	);
	console.log("COLD_START_INTEGRITY=pass");
	if (hasQualifiedEvidence) {
		console.log(
			"PENDING INTERACTIVE QUALIFICATION: first-display-not-interactive; release-qualified metadata alone supplies no interactive event proof",
		);
		console.log("COLD_START_RELEASE_QUALIFICATION=pending");
	}
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1]))
	main(process.argv.slice(2));
