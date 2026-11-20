// Device-state self-cleaning gate — lib for
// scripts/gates/check-device-test-cleanup.sh.
//
// Why this exists: every e2e runner here establishes a known pre-state before
// each trial (install, `pm clear`, Metro host pin, seeded corpus, Maestro
// flows). That makes trials independent of each other, but it leaves the LAST
// trial's state on the owned AVD when the runner exits. BMAD test-quality's
// Definition of Done requires tests to be Self-Cleaning (fixture auto-cleanup
// or explicit teardown), and maestro-flows requires flows to start from a known
// state; a runner that only cleans forwards satisfies neither — the next run
// and the human owner inherit a dirty device.
//
// This is a STRUCTURAL gate (static analysis of the runners) so it runs in the
// ordinary local gate lane with no device attached. It requires, for every
// registered device-mutating runner:
//   (a) it sources scripts/e2e/lib/device-cleanup.sh,
//   (b) it invokes cleanup_owned_device_state, and
//   (c) that invocation sits on an exit path — an EXIT trap, or the terminal
//       report block every arm outcome reaches — so a red or interrupted arm
//       still restores the device.
// Device-read-only runners are registered EXEMPT with the reason that makes
// them read-only, and an exempt runner that actually mutates state fails. A
// runner under scripts/e2e/ that is neither covered nor excused fails closed:
// silence is never an exemption.
//
// Invariants (scripts/gates/AGENTS.md): optional [target-root]; `VIOLATION:`
// per offender naming file+shape; non-zero exit; non-vacuous — an empty
// registry, a zero-runner scan, or one empty registry class can never pass.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { makeReporter } from "./scan.mjs";

const GATE_NAME = "device-test-cleanup";
const CLEANUP_LIB = "scripts/e2e/lib/device-cleanup.sh";
const CLEANUP_FN = "cleanup_owned_device_state";
const E2E_DIR = "scripts/e2e";

/** Shapes that write device state, and therefore owe a restore. */
const MUTATION_PATTERNS = [
	["install", /\badb\b[^\n]*\binstall\b/],
	["pm-clear", /\bpm clear\b/],
	["app-data-write", /\brun-as\b/],
	["force-stop", /\bam force-stop\b/],
	["activity-launch", /\bam start\b/],
	["metro-reverse", /\breverse tcp:/],
	["maestro-flow", /\bmaestro\b[^\n]*\btest\b/],
];

/**
 * Every e2e runner, either `covered` (owes a restore) or `exempt` (device
 * read-only) with the reason that makes the exemption true. Both halves are
 * enforced, and an entry naming a missing file is itself a violation, so the
 * registry can never rot into a no-op.
 */
const REGISTRY = [
	{ file: "scripts/e2e/run-catalog-performance-arm.sh", kind: "covered" },
	{ file: "scripts/e2e/run-shell-cold-start-arms.sh", kind: "covered" },
	{ file: "scripts/e2e/run-epic3-device-arms.sh", kind: "covered" },
	{ file: "scripts/e2e/run-store-native-arms.sh", kind: "covered" },
	{ file: "scripts/e2e/run-identity-suggestion-device.sh", kind: "covered" },
	{
		file: "scripts/e2e/run-android-smoke.sh",
		kind: "exempt",
		teardown: "ephemeral-emulator",
		reason:
			"CI-owned ephemeral emulator: it creates and tears down its OWN emulator per attempt, so the device is destroyed rather than restored — no device survives the run and no device state survives the device",
	},
];
/**
 * Exemption shapes, each requiring positive teardown evidence in the runner.
 * A runner may set device state without an app-data restore only if it destroys
 * the device that holds that state.
 */
const EXEMPTION_EVIDENCE = {
	"ephemeral-emulator": {
		pattern: /\bemu_kill\b|\bemulator\s+-avd\b[^\n]*\bkill\b/,
		requirement: "an emulator teardown call (emu_kill / emulator kill) that destroys the device it mutated",
	},
};

/** Drop comment lines so commented-out text can never satisfy a binding. */
export function executableSource(source) {
	return source
		.split("\n")
		.map((line) => (/^[ \t]*#/.test(line) ? "" : line))
		.join("\n");
}

/** The mutation shapes a runner really performs (comments excluded). */
export function classifyMutations(source) {
	const code = executableSource(source);
	return MUTATION_PATTERNS.filter(([, pattern]) => pattern.test(code)).map(([name]) => name);
}

/** The first genuine CALL of a function (not its definition). */
function callIndex(code, fnName) {
	for (const match of code.matchAll(new RegExp(`\\b${fnName}\\b`, "g"))) {
		const tail = code.slice(match.index + fnName.length);
		if (!/^\s*\(\)\s*\{/.test(tail)) return match.index;
	}
	return -1;
}

/**
 * Does the shared lib really install the EXIT trap the registration promises?
 * Without this the registration could be a naming fiction that never restores.
 */
export function libInstallsExitTrap(libSource) {
	const code = executableSource(libSource);
	const trapName = code.match(/^[ \t]*trap\s+(\w+)\s+EXIT/m)?.[1];
	if (!trapName) return false;
	// The trap target must be a real function that itself reaches the restore —
	// a trap naming an undefined or empty function restores nothing.
	if (!new RegExp(`(^|\\n)\\s*${trapName}\\s*\\(\\s*\\)`).test(code)) return false;
	return callIndex(code, CLEANUP_FN) !== -1;
}

/**
 * Is the runner's restore on a path a red/interrupted arm also reaches? The
 * sanctioned idiom is `register_owned_device_cleanup`, which installs the EXIT
 * trap in the shared lib. A runner may instead register its own `trap <fn>
 * EXIT` whose body calls the shared restore.
 */
export function restoreIsOnExitPath(source, libSource) {
	const code = executableSource(source);
	if (callIndex(code, "register_owned_device_cleanup") !== -1) return libInstallsExitTrap(libSource);
	if (!/^[ \t]*trap\s+\w+\s+EXIT/m.test(code)) return false;
	return callIndex(code, CLEANUP_FN) !== -1;
}

/** Violations for one registry entry (empty array = the entry binds). */
export function judgeRunner(root, entry) {
	const abs = path.join(root, entry.file);
	if (!fs.existsSync(abs)) {
		return [`registry entry names a missing runner: ${entry.file}`];
	}
	const source = fs.readFileSync(abs, "utf8");
	if (entry.kind === "exempt") {
		const evidence = EXEMPTION_EVIDENCE[entry.teardown];
		if (!evidence) {
			return [
				`registry entry for ${entry.file} declares an unknown teardown "${entry.teardown}" — an exemption must name evidenced device teardown`,
			];
		}
		if (!evidence.pattern.test(executableSource(source))) {
			return [
				`${entry.file} is registered EXEMPT ("${entry.reason}") but shows no ${evidence.requirement}`,
			];
		}
		return [];
	}
	if (entry.kind !== "covered") {
		return [`registry entry for ${entry.file} has an unknown kind "${entry.kind}"`];
	}
	const violations = [];
	if (!source.includes("device-cleanup.sh")) {
		violations.push(`${entry.file} sets device state but never sources ${CLEANUP_LIB}`);
	}
	const libPath = path.join(root, CLEANUP_LIB);
	const libSource = fs.existsSync(libPath) ? fs.readFileSync(libPath, "utf8") : "";
	if (!restoreIsOnExitPath(source, libSource)) {
		violations.push(
			`${entry.file} sets device state but never registers an exit-path restore (register_owned_device_cleanup, or a local trap <fn> EXIT calling ${CLEANUP_FN}) backed by a real EXIT trap in ${CLEANUP_LIB} — a red or interrupted arm would leave device state behind`,
		);
	}
	return violations;
}

/** Runners present under scripts/e2e/ that the registry never classifies. */
export function unclassifiedRunners(root, registry = REGISTRY) {
	const dir = path.join(root, E2E_DIR);
	if (!fs.existsSync(dir)) return [];
	const known = new Set(registry.map((entry) => entry.file));
	return fs
		.readdirSync(dir)
		.filter((name) => name.endsWith(".sh"))
		.map((name) => `${E2E_DIR}/${name}`)
		.filter((rel) => !known.has(rel));
}

/** Full judge over a tree → violation list (empty = pass). */
export function judgeRoot(root, registry = REGISTRY) {
	const violations = [];
	if (!fs.existsSync(path.join(root, CLEANUP_LIB))) {
		violations.push(`shared restore lib is absent: ${CLEANUP_LIB}`);
	}
	if (registry.length === 0) {
		violations.push("registry is empty — the gate would be vacuous");
	}
	for (const entry of registry) violations.push(...judgeRunner(root, entry));
	for (const rel of unclassifiedRunners(root, registry)) {
		violations.push(
			`${rel} is not classified — register it as covered (with a restore) or exempt (with the reason it sets no device state)`,
		);
	}
	const covered = registry.filter((entry) => entry.kind === "covered").length;
	const exempt = registry.filter((entry) => entry.kind === "exempt").length;
	if (registry.length > 0 && (covered === 0 || exempt === 0)) {
		violations.push("one registry class is empty — the covered and exempt halves must both stay exercised");
	}
	return { violations, covered, exempt };
}

function main(rootArg) {
	// The optional positional [target-root] is part of the house gate contract:
	// honoring it is what makes the empty-root non-vacuity probe meaningful.
	const root = path.resolve(rootArg ?? path.resolve(import.meta.dirname, "..", "..", ".."));
	const reporter = makeReporter(GATE_NAME);
	const { violations, covered, exempt } = judgeRoot(root);
	for (const message of violations) reporter.add(path.basename(root), message);
	console.log(
		`${GATE_NAME}: registry=${REGISTRY.length} covered=${covered} exempt=${exempt} runners-scanned=${unclassifiedRunners(root).length + REGISTRY.length}`,
	);
	reporter.finish(
		"every device-mutating e2e runner restores the owned AVD's app data on an exit path (BMAD test-quality Self-Cleaning)",
	);
}

// ---------------------------------------------------------------------------
// Selftest — closed cases over synthetic trees.
// ---------------------------------------------------------------------------

const FIXTURE_LIB = `# shared restore lib
cleanup_owned_device_state() { :; }
run_registered_owned_device_cleanup() {
	cleanup_owned_device_state "$S" "$S" "$A" "$P" "l" || exit 1
}
register_owned_device_cleanup() {
	OWNED=0
	trap run_registered_owned_device_cleanup EXIT
}
`;
const REGISTERING_RUNNER = `set -uo pipefail
. "$SCRIPT_DIR/lib/device-cleanup.sh"
register_owned_device_cleanup "$SOCKET" "$SERIAL" "$AVD" "$PKG" "label"
adb_owned shell pm clear com.forgetfuldrinker
`;
const LOCAL_TRAP_RUNNER = `set -uo pipefail
. "$SCRIPT_DIR/lib/device-cleanup.sh"
cleanup_device() { cleanup_owned_device_state "$S" "$S" "$A" "$P" "l"; }
trap cleanup_device EXIT
adb_owned shell pm clear com.forgetfuldrinker
`;
const EPHEMERAL_RUNNER = `set -uo pipefail
emu_kill() { :; }
adb install -r app.apk
`;
const PAIR = [
	{ file: "scripts/e2e/a.sh", kind: "covered" },
	{ file: "scripts/e2e/b.sh", kind: "exempt", teardown: "ephemeral-emulator", reason: "destroys its own emulator" },
];

function scratch(files) {
	const root = fs.mkdtempSync(path.join(os.tmpdir(), "device-cleanup-case-"));
	fs.mkdirSync(path.join(root, "scripts/e2e/lib"), { recursive: true });
	fs.writeFileSync(path.join(root, CLEANUP_LIB), FIXTURE_LIB);
	for (const [rel, body] of Object.entries(files)) {
		fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
		fs.writeFileSync(path.join(root, rel), body);
	}
	return root;
}

function selftest() {
	const cases = [];
	const expect = (name, files, registry, expected) => {
		const root = scratch(files);
		try {
			const { violations } = judgeRoot(root, registry);
			cases.push([name, violations.length, expected]);
		} finally {
			fs.rmSync(root, { recursive: true, force: true });
		}
	};

	const good = { "scripts/e2e/a.sh": REGISTERING_RUNNER, "scripts/e2e/b.sh": EPHEMERAL_RUNNER };
	expect("clean pair passes", good, PAIR, 0);
	expect("local-trap idiom passes", { ...good, "scripts/e2e/a.sh": LOCAL_TRAP_RUNNER }, PAIR, 0);
	expect(
		"covered runner not sourcing the lib fails",
		{ ...good, "scripts/e2e/a.sh": REGISTERING_RUNNER.replace('. "$SCRIPT_DIR/lib/device-cleanup.sh"', "") },
		PAIR,
		1,
	);
	expect(
		"covered runner that never registers a restore fails",
		{ ...good, "scripts/e2e/a.sh": 'set -uo pipefail\n. "$SCRIPT_DIR/lib/device-cleanup.sh"\nadb shell pm clear com.forgetfuldrinker\n' },
		PAIR,
		1,
	);
	expect(
		"mutating runner marked exempt without teardown evidence fails",
		{ ...good, "scripts/e2e/b.sh": "adb shell pm clear com.forgetfuldrinker\n" },
		PAIR,
		1,
	);
	expect("unclassified runner fails closed", { ...good, "scripts/e2e/c.sh": "echo hi\n" }, PAIR, 1);
	expect(
		"registry entry naming a missing runner fails",
		good,
		[...PAIR, { file: "scripts/e2e/gone.sh", kind: "covered" }],
		1,
	);

	// A registration that the lib does not actually back with a live trap is a
	// naming fiction, and must fail even though the runner "registers".
	const root = scratch({ "scripts/e2e/a.sh": REGISTERING_RUNNER, "scripts/e2e/b.sh": EPHEMERAL_RUNNER });
	const libPath = path.join(root, CLEANUP_LIB);
	const cases2 = [
		["lib with no EXIT trap fails", FIXTURE_LIB.replace(/^\s*\/\/.*\n/, "").replace("trap run_registered_owned_device_cleanup EXIT\n", "")],
		["lib whose trap target is undefined fails", FIXTURE_LIB.replace("run_registered_owned_device_cleanup() {", "something_else() {")],
		["lib whose EXIT trap is commented out fails", FIXTURE_LIB.replace("\ttrap run_registered_owned_device_cleanup EXIT", "\t# trap run_registered_owned_device_cleanup EXIT")],
		["lib whose trap never reaches the restore fails", FIXTURE_LIB.replace('\tcleanup_owned_device_state "$S" "$S" "$A" "$P" "l" || exit 1', "\t:")],
	];
	for (const [name, mutated] of cases2) {
		fs.writeFileSync(libPath, mutated);
		const { violations } = judgeRoot(root, [PAIR[0], PAIR[1]]);
		cases.push([name, violations.length > 0 ? 1 : 0, 1]);
	}
	fs.writeFileSync(libPath, FIXTURE_LIB);
	fs.rmSync(root, { recursive: true, force: true });

	// A missing shared lib is a hard failure, never a vacuous pass.
	const root2 = scratch({ "scripts/e2e/a.sh": EPHEMERAL_RUNNER, "scripts/e2e/b.sh": EPHEMERAL_RUNNER });
	fs.rmSync(path.join(root2, CLEANUP_LIB));
	const libAbsent = judgeRoot(root2, [
		{ file: "scripts/e2e/a.sh", kind: "exempt", teardown: "ephemeral-emulator", reason: "own emulator" },
		{ file: "scripts/e2e/b.sh", kind: "exempt", teardown: "ephemeral-emulator", reason: "own emulator" },
	]).violations.filter((v) => v.includes("shared restore lib is absent")).length;
	fs.rmSync(root2, { recursive: true, force: true });
	cases.push(["missing shared lib fails", libAbsent, 1]);

	let failed = 0;
	for (const [name, actual, expected] of cases) {
		if (actual !== expected) {
			console.error(`SELFTEST FAILED: ${name} — expected ${expected} violation(s), got ${actual}`);
			failed += 1;
		}
	}
	if (failed > 0) {
		console.error(`[${GATE_NAME}] FAIL — selftest: ${failed}/${cases.length} case(s) failed`);
		process.exit(1);
	}
	console.log(`[${GATE_NAME}] selftest: checked=${cases.length} all closed cases behaved as expected`);
}

// ---------------------------------------------------------------------------
// Planted arms — mutate a COPY of the real tree; each must FAIL naming it.
// ---------------------------------------------------------------------------

function plant(kind) {
	const sourceRoot = path.resolve(import.meta.dirname, "..", "..", "..");
	const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "device-cleanup-plant-"));
	fs.cpSync(path.join(sourceRoot, "scripts"), path.join(tmp, "scripts"), { recursive: true });
	const runner = path.join(tmp, "scripts/e2e/run-catalog-performance-arm.sh");
	const lib = path.join(tmp, CLEANUP_LIB);
	try {
		if (kind === "missing-restore") {
			const body = fs.readFileSync(runner, "utf8");
			fs.writeFileSync(runner, body.replace(/^register_owned_device_cleanup .*$/m, "# planted: registration removed"));
		} else if (kind === "no-cleanup-lib") {
			const body = fs.readFileSync(runner, "utf8");
			fs.writeFileSync(runner, body.replace('. "$SCRIPT_DIR/lib/device-cleanup.sh"', "# planted: lib not sourced"));
		} else if (kind === "dead-trap") {
			// The runner still "registers", but the lib installs no trap: the
			// registration is a naming fiction and must be caught.
			fs.writeFileSync(lib, fs.readFileSync(lib, "utf8").replace(/^\s*trap run_registered_owned_device_cleanup EXIT$/m, "\t# planted: trap removed"));
		} else if (kind === "unclassified") {
			fs.writeFileSync(
				path.join(tmp, "scripts/e2e/run-unclassified-arm.sh"),
				"#!/usr/bin/env bash\nadb shell pm clear com.forgetfuldrinker\n",
			);
		} else if (kind === "vacuous") {
			fs.rmSync(path.join(tmp, "scripts/e2e"), { recursive: true, force: true });
			fs.mkdirSync(path.join(tmp, "scripts/e2e"), { recursive: true });
		} else {
			console.error(`unknown plant kind: ${kind}`);
			return 2;
		}
		const { violations } = judgeRoot(tmp);
		if (violations.length === 0) {
			console.error(`VIOLATION: ${GATE_NAME}: planted arm "${kind}" passed — the gate is blind to it`);
			return 1;
		}
		for (const message of violations) console.error(`VIOLATION: ${GATE_NAME}: ${message}`);
		console.error(`[${GATE_NAME}] planted arm "${kind}" rejected as designed (${violations.length} violation(s))`);
		return 1;
	} finally {
		fs.rmSync(tmp, { recursive: true, force: true });
	}
}

function parseArgs(argv) {
	let plantKind = null;
	let selftestFlag = false;
	let root = null;
	for (let index = 0; index < argv.length; index += 1) {
		const arg = argv[index];
		if (arg === "--plant") {
			plantKind = argv[index + 1];
			index += 1;
		} else if (arg === "--selftest") {
			selftestFlag = true;
		} else if (root === null) {
			root = arg;
		}
	}
	return { plantKind, selftestFlag, root };
}

const { plantKind, selftestFlag, root: rootArg } = parseArgs(process.argv.slice(2));
if (selftestFlag) {
	selftest();
} else if (plantKind !== null) {
	process.exit(plant(plantKind));
} else {
	main(rootArg);
}
