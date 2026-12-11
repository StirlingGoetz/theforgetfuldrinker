import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { closeSync, constants, fstatSync, openSync, readSync } from "node:fs";
import { resolve } from "node:path";
import { isDeepStrictEqual } from "node:util";

const PACKAGE = "lab.forgetfuldrinker";
export const SHA256 = /^[0-9a-f]{64}$/;

// This registry is code-reviewed input, never loaded from caller-supplied metadata.
// Artifact hashes bind the signed binaries built from this tree with only versionCode 24 -> 25.
export const BUILD25 = Object.freeze({
	source: "d70d6c65b865e69a9b5e6d5edd465bcbdf02569c",
	tree: "388f6d286ec4401e1dfffb949a0a6c5c16ae4a9e",
	versionCode: 25,
	aab: "14ec156ee7e7096ab905226ffce93b934591b90cea95539c086b1fe0b14010c3",
	apk: "4da0922c48c116ce53f2294599041a150ea72c7a3041aba4714329e80e9e07ad",
	target: Object.freeze({
		model: "Google Pixel 9 Pro XL",
		platform: "Android 17",
		abi: "arm64-v8a",
		physical: true,
	}),
});

const manifestExceptions = [
	"package namespace",
	"runtime receiver permission",
	"three provider authorities",
	"deep-link scheme",
	"OS backup disabled",
];

export const BUILD25_SCROLL = {
	archive: "3087540ed62709cf1a8e8c61eef94dd59c7ed8bf7437b72b888d2408445d01c5",
	source: "d70d6c65b865e69a9b5e6d5edd465bcbdf02569c",
	aab: "14ec156ee7e7096ab905226ffce93b934591b90cea95539c086b1fe0b14010c3",
	apk: "4da0922c48c116ce53f2294599041a150ea72c7a3041aba4714329e80e9e07ad",
	target: {
		model: "Google Pixel 9 Pro XL",
		platform: "Android 17",
		abi: "arm64-v8a",
		physical: true,
	},
	isolatedPackage: PACKAGE,
	isolatedApk: "74d20e45ff0faa8fedfcd610926f2f2572a160bef824ca4e1356822ee28ae218",
	payloadComparison: {
		method: "non-manifest-payload-member-byte-comparison",
		matchedMembers: 1191,
		manifestExceptions: [...manifestExceptions],
		isolatedSigning: true,
	},
	query: "21879ad573ba7a21b5dd61281b6b456d6f726f6812c518887cc13ebf39d86621",
	entries: 512,
	// Independently replayed FrameTimeline census for the isolated package. Each
	// projection is tied to its own trace and archived query output by the full ZIP pin.
	trials: [
		{
			trial: 1,
			trace: "8756b9c051a210b8740f4847a4c3a04255eeef8b17b3b2a44552613f8fb8f47c",
			queryOutput: "43f8aa74b2db60e7daf944af20743b80a0760a78acfbec6266cebc409c8a9313",
			frameCount: 1207,
			matchedFrameCount: 1207,
			expectedFrameCount: 1207,
			expectedWithoutActual: 0,
			missingExpected: 0,
			invalidDurations: 0,
			excludedFrames: 0,
			droppedFrames: 0,
			p95Ms: 9.811632,
			maxMs: 18.832022,
			formulaMisses: 2,
			platformLateFinishes: 2,
			deadlineFlagOverlap: 2,
		},
		{
			trial: 2,
			trace: "714611d5902b8e9b14f58c5dd661248d665e568ac34306d1acb295b738c660be",
			queryOutput: "f3656d3dcd17c55585c9a448148559f634610c5a8c75d41fbad20afbe8873567",
			frameCount: 1225,
			matchedFrameCount: 1225,
			expectedFrameCount: 1225,
			expectedWithoutActual: 0,
			missingExpected: 0,
			invalidDurations: 0,
			excludedFrames: 0,
			droppedFrames: 0,
			p95Ms: 9.740411,
			maxMs: 21.113724,
			formulaMisses: 5,
			platformLateFinishes: 5,
			deadlineFlagOverlap: 5,
		},
		{
			trial: 3,
			trace: "8da019e9d570ed44a5a6a51e5891e12842501d3b1134df7d3c129e6aaaccd508",
			queryOutput: "6d24e7ac27def8ce1ab8be0692606d7fe72521074af28bc672092b09e26b9deb",
			frameCount: 1214,
			matchedFrameCount: 1214,
			expectedFrameCount: 1214,
			expectedWithoutActual: 0,
			missingExpected: 0,
			invalidDurations: 0,
			excludedFrames: 0,
			droppedFrames: 0,
			p95Ms: 10.020741,
			maxMs: 24.229971,
			formulaMisses: 3,
			platformLateFinishes: 2,
			deadlineFlagOverlap: 2,
		},
	],
};

export const SAVED_STARTUP = Object.freeze({
	firstDisplayMs: 356.674845,
	observedActionUpperBoundMs: 1268.654338,
	androidFullyDrawnMs: null,
	interactiveQualification: "unsupported-saved-clock-linkage",
});

// Independent replay confirmed one process-cold launch, the successful probe action
// and the enabled destination inside the same observer slice and Perfetto clock.
export const BUILD25_STARTUP = {
	archive: "3320fa0cf7faa33443250329dd3b872e8e7764e6a0069916900d0da0aeaeafcf",
	source: "d70d6c65b865e69a9b5e6d5edd465bcbdf02569c",
	aab: "14ec156ee7e7096ab905226ffce93b934591b90cea95539c086b1fe0b14010c3",
	apk: "4da0922c48c116ce53f2294599041a150ea72c7a3041aba4714329e80e9e07ad",
	target: {
		model: "Google Pixel 9 Pro XL",
		platform: "Android 17",
		abi: "arm64-v8a",
		physical: true,
	},
	isolatedPackage: PACKAGE,
	isolatedApk: "3c60594064947652ce98172b57619c1b925371a5eb869d0ab42e8b6de8456609",
	payloadComparison: {
		method: "non-manifest-payload-member-byte-comparison",
		matchedMembers: 1191,
		manifestExceptions: [...manifestExceptions],
		isolatedSigning: true,
	},
	trace: "cd00c9c2ab76fd6906d99b88e4677a55d6382862e5cb281aa9dd99029e9b1e8d",
	probe: "3422385b1193d49f719b13385e143a190f4c58a80756dc05b7575c56be01ebd9",
	query: "060f51ac69dbc5b8aa6ea0da44459b871199eb90a030777966158f920911d5f0",
	queryOutput: "a6f1ebafd95939006756862e9e9b26adeb3f21bdb544692b8d573add6e9798bd",
	integrityQuery: "ee7328b4aeb20ea7eb3142fe2c9ad7823180689a627aaded0440af0976610339",
	integrityOutput: "617ef33bc7487e315de54ea4b403579de3d5da1432ca55127f5ad56dda257a5d",
	clock: "perfetto-trace",
	traceIntegrityErrors: 0,
	observer: {
		package: "lab.armstartup25",
		uid: 10386,
		startNs: "26806406034848",
		endNs: "26807822854917",
	},
	launch: {
		kind: "cold-launch-request",
		package: PACKAGE,
		process: PACKAGE,
		uid: 10383,
		tsNs: "26806466992693",
		completedNs: "26807000395851",
	},
	action: {
		kind: "enabled-destination-after-successful-action",
		package: PACKAGE,
		process: PACKAGE,
		uid: 10383,
		dispatchedNs: "26807506729795",
		tsNs: "26807822626320",
	},
};

function withEvidenceFile(directory, file, label, refuse, verify) {
	let descriptor;
	try {
		descriptor = openSync(resolve(directory, file), constants.O_RDONLY | constants.O_NONBLOCK);
		const initial = fstatSync(descriptor, { bigint: true });
		if (!initial.isFile()) return refuse(`${label}-unreadable`);
		return verify(descriptor, initial);
	} catch (error) {
		return refuse(error.code === "ENOENT" ? `${label}-missing` : `${label}-unreadable`);
	} finally {
		if (descriptor !== undefined) closeSync(descriptor);
	}
}

function digestProblem(descriptor, expected, label) {
	const hash = createHash("sha256");
	const block = Buffer.alloc(128 * 1024);
	for (let position = 0; ; ) {
		const count = readSync(descriptor, block, 0, block.length, position);
		if (count === 0) break;
		hash.update(block.subarray(0, count));
		position += count;
	}
	return SHA256.test(expected) && hash.digest("hex") === expected ? null : `${label}-digest`;
}

export function fileDigestProblem(directory, file, expected, label) {
	return withEvidenceFile(
		directory,
		file,
		label,
		(problem) => problem,
		(descriptor) => digestProblem(descriptor, expected, label),
	);
}

export function withVerifiedArchive(directory, file, expected, label, refuse, verify) {
	return withEvidenceFile(directory, file, label, refuse, (descriptor, initial) => {
		const problem = digestProblem(descriptor, expected, label);
		if (problem) return refuse(problem);
		const result = verify(descriptor);
		const final = fstatSync(descriptor, { bigint: true });
		if (
			initial.size !== final.size ||
			initial.mtimeNs !== final.mtimeNs ||
			initial.ctimeNs !== final.ctimeNs
		)
			return refuse(`${label}-changed`);
		return result;
	});
}

function archiveOptions(descriptor) {
	return {
		maxBuffer: 8192,
		stdio: ["ignore", "pipe", "pipe", descriptor],
		env: { ...process.env, BASH_ENV: "", UNZIP: "", UNZIPOPT: "" },
	};
}

export function archiveMemberProblem(descriptor, member, expected, label) {
	// The inherited descriptor always refers to the exact regular file hashed above.
	// Stream large members without extracting copies or buffering them in memory.
	const result = spawnSync(
		"bash",
		["-o", "pipefail", "-c", 'unzip -p /proc/self/fd/3 "$1" | sha256sum', "build25-member", member],
		{ ...archiveOptions(descriptor), encoding: "utf8" },
	);
	if (result.status !== 0) return `${label}-unreadable`;
	return result.stdout.split(" ", 1)[0] === expected ? null : `${label}-digest`;
}

export function readArchiveRecord(descriptor, member) {
	const result = spawnSync("unzip", ["-p", "/proc/self/fd/3", member], archiveOptions(descriptor));
	if (result.status !== 0) return null;
	try {
		return JSON.parse(result.stdout.toString("utf8"));
	} catch {
		return null;
	}
}

export function readArchiveCsv(descriptor, member, expected, label) {
	const result = spawnSync("unzip", ["-p", "/proc/self/fd/3", member], archiveOptions(descriptor));
	if (result.status !== 0) return { problem: `${label}-unreadable` };
	if (createHash("sha256").update(result.stdout).digest("hex") !== expected)
		return { problem: `${label}-digest` };
	return { text: result.stdout.toString("utf8").trim() };
}

// Perfetto's projected rows contain only simple quoted identifiers or numeric fields.
export function readReplayRow(text) {
	const lines = text.split(/\r?\n/);
	if (lines.length !== 2) return {};
	const fields = (line) => line.split(",").map((field) => field.replace(/^"|"$/g, ""));
	const names = fields(lines[0]);
	const values = fields(lines[1]);
	if (names.length !== values.length || new Set(names).size !== names.length) return {};
	return Object.fromEntries(names.map((name, index) => [name, values[index]]));
}

export function repositoryGitEnv(env = process.env) {
	return Object.fromEntries(Object.entries(env).filter(([key]) => !key.startsWith("GIT_")));
}

export function candidateProblem(root, directory, candidate) {
	const git = (args) =>
		spawnSync("git", ["--no-replace-objects", "-C", root, ...args], {
			encoding: "utf8",
			env: repositoryGitEnv(),
		});
	const tree = git(["rev-parse", "--verify", `${candidate.source}^{tree}`]);
	if (
		tree.status !== 0 ||
		tree.stdout.trim() !== candidate.tree ||
		git(["merge-base", "--is-ancestor", candidate.source, "HEAD"]).status !== 0
	)
		return "candidate-source-lineage";
	return (
		fileDigestProblem(directory, "the-forgetful-drinker-code25.aab", candidate.aab, "signed-aab") ??
		fileDigestProblem(directory, "the-forgetful-drinker-code25.apk", candidate.apk, "derived-apk")
	);
}

export function reviewBindingProblem(review, candidate) {
	if (
		review.source !== candidate.source ||
		review.aab !== candidate.aab ||
		review.apk !== candidate.apk
	)
		return "review-candidate-linkage";
	if (!isDeepStrictEqual(review.target, candidate.target)) return "review-target-linkage";
	if (review.isolatedPackage !== PACKAGE || !SHA256.test(review.isolatedApk ?? ""))
		return "review-isolated-build-linkage";
	const comparison = review.payloadComparison;
	if (
		comparison?.method !== "non-manifest-payload-member-byte-comparison" ||
		!Number.isSafeInteger(comparison.matchedMembers) ||
		comparison.matchedMembers < 1 ||
		comparison.isolatedSigning !== true ||
		!isDeepStrictEqual(comparison.manifestExceptions, manifestExceptions)
	)
		return "review-payload-comparison";
	return null;
}

export function build25Arguments(args, usage) {
	const [mode, directory, root = process.cwd()] = args;
	if (!directory || directory.startsWith("--") || root.startsWith("--") || args.length > 3) {
		console.error(`usage: ${usage}`);
		return null;
	}
	return { mode, directory, root };
}

export function build25Report(candidate, evaluations, required) {
	const accepted = required.every((gate) => evaluations[gate].accepted);
	const report = {
		schemaVersion: 1,
		kind: "build25-arm-performance",
		candidate,
		...evaluations,
		qualification: required.length === 2 ? (accepted ? "SCOPED_PASS" : "HOLD") : "INDEPENDENT_ONLY",
		release: "HOLD",
		invitations: "HOLD",
	};
	return { accepted, report };
}

export function build25Result(candidate, evaluations, required) {
	const { accepted, report } = build25Report(candidate, evaluations, required);
	console.log(`BUILD25_PERFORMANCE_RESULT=${JSON.stringify(report)}`);
	for (const [gate, verdict] of Object.entries(evaluations)) {
		if (verdict.accepted) console.log(`PASS [Build 25 ARM ${gate}]: ${verdict.reason}`);
		else console.error(`VIOLATION [Build 25 ARM ${gate}]: ${verdict.reason}`);
	}
	return accepted ? 0 : 1;
}
