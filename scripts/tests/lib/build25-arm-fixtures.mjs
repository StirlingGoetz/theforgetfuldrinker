import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
	copyFileSync,
	existsSync,
	mkdirSync,
	readFileSync,
	renameSync,
	writeFileSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import {
	archiveMemberProblem,
	BUILD25,
	BUILD25_SCROLL,
	build25Report,
	repositoryGitEnv,
	withVerifiedArchive,
} from "../../gates/lib/build25-arm-evidence.mjs";
import {
	evaluateBuild25Catalog,
	judgeBuild25Catalog,
} from "../../gates/lib/check-catalog-performance.mjs";
import { judgeBuild25Startup } from "../../gates/lib/check-cold-start-budget.mjs";

const projectRoot = fileURLToPath(new URL("../../..", import.meta.url));
const [lane, scratchRoot] = process.argv.slice(2);
const scratch = resolve(scratchRoot, "build25-arm");
mkdirSync(scratch);
const repo = join(scratch, "repo");
const evidence = join(scratch, "evidence");
mkdirSync(repo);
mkdirSync(evidence);
const git = (...args) =>
	execFileSync("git", ["-C", repo, ...args], {
		encoding: "utf8",
		env: repositoryGitEnv(),
		stdio: ["ignore", "pipe", "pipe"],
	}).trim();
git("init", "-q");
git(
	"-c",
	"user.name=Fixture",
	"-c",
	"user.email=fixture@users.noreply.github.com",
	"commit",
	"--allow-empty",
	"-qm",
	"Source",
);
const gitIdentity = [
	"-c",
	"user.name=Fixture",
	"-c",
	"user.email=fixture@users.noreply.github.com",
];
const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");
const fixtureFile = (name, bytes) => writeFileSync(join(evidence, name), bytes);
const zip = (name, files) => {
	const path = join(evidence, name);
	execFileSync(
		"python3",
		[
			"-c",
			"import json, sys, zipfile; z = zipfile.ZipFile(sys.argv[1], 'w'); [z.writestr(name, data) for name, data in json.load(sys.stdin).items()]; z.close()",
			path,
		],
		{ input: JSON.stringify(files) },
	);
	return sha(readFileSync(path));
};

const aabName = "the-forgetful-drinker-code25.aab";
const apkName = "the-forgetful-drinker-code25.apk";
const scrollName = "build25-arm-physical-evidence.zip";
const startupName = "build25-arm-targeted-startup.zip";
const aab = "fictional signed AAB";
const apk = "fictional derived APK";
fixtureFile(aabName, aab);
fixtureFile(apkName, apk);
const candidate = {
	...BUILD25,
	source: git("rev-parse", "HEAD"),
	tree: git("rev-parse", "HEAD^{tree}"),
	aab: sha(aab),
	apk: sha(apk),
};
const binding = {
	source: candidate.source,
	aab: candidate.aab,
	apk: candidate.apk,
	target: structuredClone(candidate.target),
	isolatedPackage: BUILD25_SCROLL.isolatedPackage,
	isolatedApk: sha("fictional isolated APK"),
	payloadComparison: structuredClone(BUILD25_SCROLL.payloadComparison),
};
const csv = (row) =>
	`${Object.keys(row)
		.map((name) => JSON.stringify(name))
		.join(",")}\n${Object.values(row)
		.map((value) => JSON.stringify(value))
		.join(",")}`;
const frames = {
	"frames.sql": "fictional census query",
	"summary.json": JSON.stringify({
		sourceCommit: candidate.source,
		versionCode: candidate.versionCode,
		signedAabSha256: candidate.aab,
		derivedApkSha256: candidate.apk,
		isolatedApkSha256: binding.isolatedApk,
		isolatedPackage: binding.isolatedPackage,
		payload: {
			verifiedEqualNonManifestMembers: binding.payloadComparison.matchedMembers,
			manifestChanges: binding.payloadComparison.manifestExceptions,
			isolatedSigning: true,
		},
		workload: { entries: 500 },
		device: binding.target,
	}),
};
const trials = [];
for (const trial of [1, 2, 3]) {
	const trace = `fictional trace ${trial}`;
	const output = [
		csv({
			joined_rows: 1000,
			distinct_actual_frames: 1000,
			missing_expected: 0,
			invalid_durations: 0,
			p95_ms: 1000 / 60,
			max_ms: 21,
			computed_deadline_misses: 6,
			reported_late_finishes: 10,
		}),
		csv({ jank_type: `fictional trial ${trial}` }),
		csv({ expected_frames: 1000, expected_without_actual: 0 }),
		'"name","severity","value"',
	].join("\n\n");
	frames[`scroll-${trial}.pftrace`] = trace;
	frames[`scroll-${trial}-results.csv`] = output;
	trials.push({
		trial,
		trace: sha(trace),
		queryOutput: sha(output),
		frameCount: 1000,
		matchedFrameCount: 1000,
		expectedFrameCount: 1000,
		expectedWithoutActual: 0,
		missingExpected: 0,
		invalidDurations: 0,
		excludedFrames: 0,
		droppedFrames: 0,
		p95Ms: 1000 / 60,
		maxMs: 21,
		formulaMisses: 6,
		platformLateFinishes: 10,
		deadlineFlagOverlap: 6,
	});
}
const scroll = {
	...binding,
	archive: zip(scrollName, frames),
	query: sha(frames["frames.sql"]),
	entries: 500,
	trials,
};
const startupTrace = "fictional startup trace";
const startupProbe = "fictional startup probe";
const startupFiles = {
	"startup.pftrace": startupTrace,
	"startup-probe.apk": startupProbe,
	"isolated-build25.apk": "fictional isolated APK",
	"startup.sql": "fictional startup replay query",
	"startup-results.csv": csv({
		startup_type: "cold",
		package: binding.isolatedPackage,
		cold_launch_ns: 1000000000000000,
		launch_complete_ns: 1000000200000000,
		android_fully_drawn_ns: "[NULL]",
		observer_start_ns: 1000000000000000,
		observer_end_ns: 1000001999999999,
		action_ns: 1000000800000000,
		endpoint_ns: 1000001999999999,
		probe_process: "lab.armstartup25",
		probe_uid: 10002,
		target_uid: 10001,
		process_count: 1,
	}),
	"trace-integrity.sql": "fictional integrity query",
	"trace-integrity.csv": '"name","idx","severity","source","value"',
	"qualification.json": JSON.stringify({
		candidate: {
			sourceCommit: candidate.source,
			sourceTree: candidate.tree,
			versionCode: candidate.versionCode,
			aabSha256: candidate.aab,
			apkSha256: candidate.apk,
		},
		members: { "isolated-build25.apk": binding.isolatedApk },
		startup: { package: binding.isolatedPackage },
		target: { model: "Pixel 9 Pro XL", abi: "arm64-v8a", androidApi: 37 },
		isolation: {
			samePayloadMembers: binding.payloadComparison.matchedMembers,
			comparison: "Exact member names and SHA-256 for every non-manifest, non-APK-signature member",
			manifestChanges: [
				"package namespace",
				"receiver permission namespace",
				"three provider authority namespaces",
				"deep link scheme",
				"OS backup disabled",
			],
		},
	}),
};
const startup = {
	...binding,
	archive: zip(startupName, startupFiles),
	trace: sha(startupTrace),
	probe: sha(startupProbe),
	clock: "perfetto-trace",
	traceIntegrityErrors: 0,
	query: sha(startupFiles["startup.sql"]),
	queryOutput: sha(startupFiles["startup-results.csv"]),
	integrityQuery: sha(startupFiles["trace-integrity.sql"]),
	integrityOutput: sha(startupFiles["trace-integrity.csv"]),
	observer: {
		package: "lab.armstartup25",
		uid: 10002,
		startNs: "1000000000000000",
		endNs: "1000001999999999",
	},
	launch: {
		kind: "cold-launch-request",
		package: binding.isolatedPackage,
		process: binding.isolatedPackage,
		uid: 10001,
		tsNs: "1000000000000000",
		completedNs: "1000000200000000",
	},
	action: {
		kind: "enabled-destination-after-successful-action",
		package: binding.isolatedPackage,
		process: binding.isolatedPackage,
		uid: 10001,
		dispatchedNs: "1000000800000000",
		tsNs: "1000001999999999",
	},
};

function assertRefusal(result, reason) {
	assert.equal(result.accepted, false);
	assert.equal(result.reason, reason);
}
function cli(gate, mode, codeRoot = projectRoot, env = process.env) {
	const wrapper = join(codeRoot, `scripts/gates/check-${gate}.sh`);
	const command = existsSync(wrapper) ? "bash" : "node";
	const entry = existsSync(wrapper)
		? wrapper
		: join(codeRoot, `scripts/gates/lib/check-${gate}.mjs`);
	return spawnSync(command, [entry, mode, evidence, repo], { cwd: scratch, encoding: "utf8", env });
}

function readReport(result, status, qualification) {
	assert.equal(result.status, status, result.stderr);
	const reports = result.stdout.match(/^BUILD25_PERFORMANCE_RESULT=(.+)$/gm) ?? [];
	assert.equal(reports.length, 1);
	const report = JSON.parse(reports[0].slice("BUILD25_PERFORMANCE_RESULT=".length));
	assert.equal(report.qualification, qualification);
	assert.equal(report.release, "HOLD");
	assert.equal(report.invitations, "HOLD");
	return report;
}

function fixtureCode() {
	const root = join(scratch, "dispatch");
	const gateDir = join(root, "scripts/gates");
	mkdirSync(join(gateDir, "lib"), { recursive: true });
	for (const gate of ["catalog-performance", "cold-start-budget"]) {
		for (const file of [`check-${gate}.sh`, `lib/check-${gate}.mjs`]) {
			const original = join(projectRoot, "scripts/gates", file);
			if (existsSync(original)) copyFileSync(original, join(gateDir, file));
		}
	}
	let source = readFileSync(
		join(projectRoot, "scripts/gates/lib/build25-arm-evidence.mjs"),
		"utf8",
	);
	for (const [name, value] of [
		["BUILD25", candidate],
		["BUILD25_SCROLL", scroll],
		["BUILD25_STARTUP", startup],
	]) {
		const literal = new RegExp(
			`export const ${name} = (?:Object\\.freeze\\()?\\{[\\s\\S]*?^\\}\\)?;`,
			"m",
		);
		assert.match(source, literal);
		source = source.replace(literal, () => `export const ${name} = ${JSON.stringify(value)};`);
	}
	writeFileSync(join(gateDir, "lib/build25-arm-evidence.mjs"), source);
	return root;
}

if (lane === "catalog") {
	test("Build 25 Catalog accepts all three independently judged inclusive boundaries", () => {
		const result = judgeBuild25Catalog(evidence, candidate, scroll);
		assert.equal(result.accepted, true);
		assert.equal(result.frames, 3000);
		assert.ok(result.trials.every((trial) => trial.deadlineMisses === 10));
	});
	for (const [label, mutation, reason] of [
		[
			"source",
			(r) => {
				r.source = "0".repeat(40);
			},
			"review-candidate-linkage",
		],
		[
			"artifact lineage",
			(r) => {
				r.apk = sha("wrong");
			},
			"review-candidate-linkage",
		],
		[
			"ABI",
			(r) => {
				r.target.abi = "x86_64";
			},
			"review-target-linkage",
		],
		[
			"emulator",
			(r) => {
				r.target.physical = false;
			},
			"review-target-linkage",
		],
		[
			"model",
			(r) => {
				r.target.model = "Other target";
			},
			"review-target-linkage",
		],
		[
			"isolation",
			(r) => {
				r.isolatedPackage = "ordinary.package";
			},
			"review-isolated-build-linkage",
		],
		[
			"comparison method",
			(r) => {
				r.payloadComparison.method = "verdict";
			},
			"review-payload-comparison",
		],
		[
			"manifest exception",
			(r) => {
				r.payloadComparison.manifestExceptions.pop();
			},
			"review-payload-comparison",
		],
		[
			"too few entries",
			(r) => {
				r.entries = 499;
			},
			"scroll-fixture-count",
		],
		[
			"missing trial",
			(r) => {
				r.trials.pop();
			},
			"scroll-trial-census",
		],
		[
			"duplicate trial",
			(r) => {
				r.trials[2].trial = 2;
			},
			"scroll-trial-census",
		],
		[
			"duplicate trace",
			(r) => {
				r.trials[2].trace = r.trials[1].trace;
			},
			"scroll-trace-linkage",
		],
		[
			"different trace",
			(r) => {
				r.trials[2].trace = sha("wrong");
			},
			"scroll-trace-digest",
		],
		[
			"different replay",
			(r) => {
				r.trials[2].queryOutput = sha("wrong");
			},
			"scroll-query-output-digest",
		],
		[
			"different query",
			(r) => {
				r.query = sha("wrong");
			},
			"scroll-query-digest",
		],
		[
			"expected without actual",
			(r) => {
				r.trials[2].expectedWithoutActual++;
			},
			"scroll-frame-census",
		],
		[
			"truncated census",
			(r) => {
				r.trials[2].matchedFrameCount--;
			},
			"scroll-frame-census",
		],
		[
			"excluded frame",
			(r) => {
				r.trials[2].excludedFrames++;
			},
			"scroll-frame-census",
		],
		[
			"dropped frame",
			(r) => {
				r.trials[2].droppedFrames++;
			},
			"scroll-frame-census",
		],
		[
			"P95 limit",
			(r) => {
				r.trials[2].p95Ms += 0.000001;
			},
			"scroll-p95-budget",
		],
		[
			"platform-only deadline ratio breach",
			(r) => {
				r.trials[2].platformLateFinishes++;
			},
			"scroll-deadline-budget",
		],
		[
			"formula-only deadline ratio breach",
			(r) => {
				r.trials[2].formulaMisses = 11;
			},
			"scroll-deadline-budget",
		],
		[
			"disjoint flag deadline ratio breach",
			(r) => {
				r.trials[2].platformLateFinishes = 6;
				r.trials[2].deadlineFlagOverlap = 0;
			},
			"scroll-deadline-budget",
		],
		[
			"impossible deadline flag overlap",
			(r) => {
				r.trials[2].deadlineFlagOverlap = 7;
			},
			"scroll-malformed",
		],
		[
			"P95 projection drift within budget",
			(r) => {
				r.trials[2].p95Ms = 10;
			},
			"scroll-replay-projection",
		],
		[
			"isolated APK comparison drift",
			(r) => {
				r.isolatedApk = sha("other isolated APK");
			},
			"scroll-archived-provenance",
		],
	])
		test(`Build 25 Catalog refuses ${label}`, () => {
			const receipt = structuredClone(scroll);
			mutation(receipt);
			assertRefusal(judgeBuild25Catalog(evidence, candidate, receipt), reason);
		});

	test("Build 25 Catalog refuses absent independently replayed evidence", () => {
		assertRefusal(
			judgeBuild25Catalog(evidence, candidate, null),
			"scroll-independent-replay-missing",
		);
	});
	test("Build 25 source verification refuses a different tree", () => {
		const result = evaluateBuild25Catalog(repo, evidence, {
			candidate: { ...candidate, tree: "0".repeat(40) },
			scroll,
		});
		assertRefusal(result.catalog, "candidate-source-lineage");
	});
	test("Build 25 refuses an existing source and exact tree outside HEAD ancestry", () => {
		const other = git(...gitIdentity, "commit-tree", candidate.tree, "-m", "Disconnected history");
		assert.equal(git("rev-parse", `${other}^{tree}`), candidate.tree);
		const result = evaluateBuild25Catalog(repo, evidence, {
			candidate: { ...candidate, source: other },
			scroll,
		});
		assertRefusal(result.catalog, "candidate-source-lineage");
	});

	test("Build 25 verified member reads keep the opened ZIP during path replacement", () => {
		const original = "race.zip";
		const archiveHash = zip(original, { member: "original contents" });
		zip("replacement.zip", { member: "replacement contents" });
		let memberProblems;
		const verdict = withVerifiedArchive(
			evidence,
			original,
			archiveHash,
			"fixture-archive",
			(reason) => reason,
			(fd) => {
				renameSync(join(evidence, original), join(evidence, "original.zip"));
				renameSync(join(evidence, "replacement.zip"), join(evidence, original));
				memberProblems = [
					archiveMemberProblem(fd, "member", sha("original contents"), "fixture-member"),
					archiveMemberProblem(fd, "member", sha("replacement contents"), "fixture-member"),
				];
				return null;
			},
		);
		assert.deepEqual(memberProblems, [null, "fixture-member-digest"]);
		assert.ok(verdict === null || verdict === "fixture-archive-changed");
	});

	for (const [name, reason] of [
		[aabName, "signed-aab-digest"],
		[apkName, "derived-apk-digest"],
		[scrollName, "scroll-archive-digest"],
	])
		test(`Build 25 refuses mutation of ${name} bytes`, () => {
			const original = readFileSync(join(evidence, name));
			try {
				fixtureFile(name, Buffer.concat([original, Buffer.from("mutated")]));
				assertRefusal(
					evaluateBuild25Catalog(repo, evidence, { candidate, scroll }).catalog,
					reason,
				);
			} finally {
				fixtureFile(name, original);
			}
		});

	test("Build 25 combined evaluation preserves either independently passing gate", () => {
		const variants = [
			[scroll, startup, true, true],
			[scroll, null, true, false],
			[null, startup, false, true],
		];
		for (const [scrollReview, startupReview, catalogPass, startupPass] of variants) {
			const result = evaluateBuild25Catalog(repo, evidence, {
				candidate,
				scroll: scrollReview,
				startup: startupReview,
				combined: true,
			});
			assert.equal(result.catalog.accepted, catalogPass);
			assert.equal(result.startup.accepted, startupPass);
			const report = build25Report(candidate, result, ["catalog", "startup"]);
			assert.equal(report.accepted, catalogPass && startupPass);
			assert.equal(report.report.release, "HOLD");
			assert.equal(report.report.invitations, "HOLD");
			assert.equal(
				report.report.qualification,
				catalogPass && startupPass ? "SCOPED_PASS" : "HOLD",
			);
		}
	});

	test("Build 25 fixture-pinned CLIs independently pass, combine, and preserve either gate on a hold", () => {
		const code = fixtureCode();
		const env = { ...process.env, GIT_DIR: join(scratch, "foreign.git"), GIT_WORK_TREE: scratch };
		const catalog = readReport(
			cli("catalog-performance", "--build25-arm", code, env),
			0,
			"INDEPENDENT_ONLY",
		);
		assert.equal(catalog.catalog.accepted, true);
		assert.equal(Object.hasOwn(catalog, "startup"), false);
		const startupOnly = readReport(
			cli("cold-start-budget", "--build25-arm", code, env),
			0,
			"INDEPENDENT_ONLY",
		);
		assert.equal(startupOnly.startup.accepted, true);
		assert.equal(Object.hasOwn(startupOnly, "catalog"), false);
		const combined = () => cli("catalog-performance", "--build25-arm-combined", code, env);
		const pass = readReport(combined(), 0, "SCOPED_PASS");
		assert.equal(pass.catalog.accepted, true);
		assert.equal(pass.startup.accepted, true);
		for (const [held, unaffected, filename] of [
			["catalog", "startup", scrollName],
			["startup", "catalog", startupName],
		]) {
			const archive = join(evidence, filename);
			const displaced = join(evidence, `displaced-${filename}`);
			renameSync(archive, displaced);
			try {
				const report = readReport(combined(), 1, "HOLD");
				assertRefusal(
					report[held],
					held === "catalog" ? "scroll-archive-missing" : "startup-archive-missing",
				);
				assert.equal(report[unaffected].accepted, true);
			} finally {
				renameSync(displaced, archive);
			}
		}
	});
	test("Build 25 CLI refuses arbitrary local artifacts and a foreign source", () => {
		const result = cli("catalog-performance", "--build25-arm-combined");
		assert.equal(result.status, 1);
		assert.match(result.stderr, /VIOLATION \[Build 25 ARM catalog\]: candidate-source-lineage/);
		assert.match(result.stderr, /VIOLATION \[Build 25 ARM startup\]: candidate-source-lineage/);
		const report = JSON.parse(result.stdout.trim().split("=")[1]);
		assert.equal(report.qualification, "HOLD");
		assert.equal(report.release, "HOLD");
		assert.equal(report.invitations, "HOLD");
	});
} else if (lane === "startup") {
	test("Build 25 startup uses exact shared-clock interval strictly below 2000 ms", () => {
		const result = judgeBuild25Startup(evidence, candidate, startup);
		assert.equal(result.accepted, true);
		assert.equal(result.measuredMs, 1999.999999);
	});
	test("Build 25 startup holds without a newly reviewed correlated capture", () => {
		assertRefusal(
			judgeBuild25Startup(evidence, candidate, null),
			"startup-reviewed-correlated-capture-missing",
		);
	});
	for (const [label, mutation, reason] of [
		[
			"first display only",
			(r) => {
				r.action.kind = "activity-displayed";
			},
			"startup-interactive-endpoint",
		],
		[
			"missing action",
			(r) => {
				delete r.action;
			},
			"startup-interactive-endpoint",
		],
		[
			"Android fully drawn only",
			(r) => {
				r.action.kind = "android-fully-drawn";
			},
			"startup-interactive-endpoint",
		],
		[
			"wrong package",
			(r) => {
				r.action.package = "ordinary.package";
			},
			"startup-isolated-process-linkage",
		],
		[
			"different process",
			(r) => {
				r.action.process += ":other";
			},
			"startup-isolated-process-linkage",
		],
		[
			"uncorrelated clocks",
			(r) => {
				r.clock = "unlinked-clocks";
			},
			"startup-clock-linkage",
		],
		[
			"reversed clock",
			(r) => {
				r.action.tsNs = "999999999999999";
			},
			"startup-clock-order",
		],
		[
			"exact boundary",
			(r) => {
				r.observer.endNs = "1000002000000000";
			},
			"startup-interactive-budget",
		],
		[
			"over budget",
			(r) => {
				r.observer.endNs = "1000002000000001";
			},
			"startup-interactive-budget",
		],
		[
			"trace mismatch",
			(r) => {
				r.trace = sha("wrong");
			},
			"startup-trace-digest",
		],
		[
			"probe mismatch",
			(r) => {
				r.probe = sha("wrong");
			},
			"startup-probe-digest",
		],
		[
			"archive mismatch",
			(r) => {
				r.archive = sha("wrong");
			},
			"startup-archive-digest",
		],
		[
			"candidate mismatch",
			(r) => {
				r.aab = sha("wrong");
			},
			"review-candidate-linkage",
		],
		[
			"wrong architecture",
			(r) => {
				r.target.abi = "x86_64";
			},
			"review-target-linkage",
		],
	])
		test(`Build 25 startup refuses ${label}`, () => {
			const receipt = structuredClone(startup);
			mutation(receipt);
			assertRefusal(judgeBuild25Startup(evidence, candidate, receipt), reason);
		});
	test("Build 25 startup refuses errors in the authenticated integrity replay", () => {
		const original = readFileSync(join(evidence, startupName));
		const files = {
			...startupFiles,
			"trace-integrity.csv": `${startupFiles["trace-integrity.csv"]}\n"trace_loss",0,"data_loss","trace",1`,
		};
		try {
			const receipt = {
				...startup,
				archive: zip(startupName, files),
				integrityOutput: sha(files["trace-integrity.csv"]),
			};
			assertRefusal(judgeBuild25Startup(evidence, candidate, receipt), "startup-trace-integrity");
		} finally {
			fixtureFile(startupName, original);
		}
	});
	test("Build 25 startup refuses timestamp projection drift inside the budget", () => {
		const receipt = structuredClone(startup);
		receipt.action.dispatchedNs = "1000000800000001";
		assertRefusal(judgeBuild25Startup(evidence, candidate, receipt), "startup-replay-projection");
	});
	test("Build 25 startup CLI refuses a foreign source independently", () => {
		const result = cli("cold-start-budget", "--build25-arm");
		assert.equal(result.status, 1);
		assert.match(result.stderr, /VIOLATION \[Build 25 ARM startup\]: candidate-source-lineage/);
		assert.doesNotMatch(result.stdout, /"catalog":|SCOPED_PASS/);
	});
} else {
	throw new Error("Expected Build 25 fixture lane catalog or startup");
}
