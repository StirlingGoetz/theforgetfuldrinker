// Story 1.4 GATE — palette governance structure. The governed palette module
// apps/mobile/palette.ts is proven, not assumed: the filename exists, the
// layout is one self-contained pure Derivation class (zero imports of any
// kind, no default export, no extra runtime value exports), the static surface
// is exactly the governed derivation API, and consumers reach the module ONLY
// through the dedicated module alias — never a relative path.
//
// Usage:
//   check-palette-structure.sh [target-root]
//       Main scan: the module surface (existence/layout/exports/static API)
//       plus the consumer rule over apps/mobile production sources (test files
//       never scanned). Fails closed when the module is missing; counters are
//       printed and positive.
//   check-palette-structure.sh --selftest
//       Closed ten-case judge/vacuity selftest, printing a positive checked=10
//       counter.
//   check-palette-structure.sh --plant import|consumer
//       Planted-violation arm: a scratch tree carries the planted offender —
//       the scan must FAIL with a named VIOLATION that names the planted
//       offender and never the sanctioned surface (the arm itself exits
//       non-zero — the red demonstration).
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { collectSpecifiers, makeReporter, maskedSource, walkSources } from "./scan.mjs";

const GATE_NAME = "palette-structure";
const MODULE_REL = ["apps", "mobile", "palette.ts"];
const CLASS_NAME = "Derivation";
const STATIC_SURFACE = ["colors", "spacing", "typeScale", "fromSource", "palette"];

function moduleAbsPath(root) {
	return path.join(root, ...MODULE_REL);
}

function findViolationsInModule(absModule, add) {
	let assertions = 0;
	const masked = maskedSource(absModule);

	// Zero imports of any kind — the self-contained derivation contract.
	const specifiers = collectSpecifiers(absModule);
	assertions += 1;
	for (const spec of specifiers) {
		add(
			"apps/mobile/palette.ts",
			`forbidden import "${spec}" — the governed palette derivation imports nothing (self-contained by contract)`,
		);
	}

	// Exactly one top-level class, named Derivation.
	const classes = [...masked.matchAll(/\bclass\s+([A-Za-z_$][A-Za-z0-9_$]*)/g)].map((m) => m[1]);
	assertions += 1;
	if (classes.length !== 1 || classes[0] !== CLASS_NAME) {
		add(
			"apps/mobile/palette.ts",
			`expected exactly one top-level class named ${CLASS_NAME}, found ${classes.length === 0 ? "none" : classes.join(", ")}`,
		);
	}

	// Derivation is exported; no default export; no extra runtime value exports.
	assertions += 1;
	const exportedNamed =
		/\bexport\s+class\s+Derivation\b/.test(masked) ||
		/\bexport\s*\{[^}]*\bDerivation\b[^}]*\}/.test(masked);
	if (!exportedNamed) {
		add("apps/mobile/palette.ts", `the governed class ${CLASS_NAME} must be exported`);
	}
	assertions += 1;
	if (/\bexport\s+default\b/.test(masked)) {
		add("apps/mobile/palette.ts", "a default export is banned (named governance surface only)");
	}
	assertions += 1;
	for (const match of masked.matchAll(
		/\bexport\s+(class|interface|type|const|let|var|function|default)\b/g,
	)) {
		const kind = match[1];
		if (kind === "class" || kind === "interface" || kind === "type") continue;
		add(
			"apps/mobile/palette.ts",
			`unexpected runtime export "${kind}" — only the ${CLASS_NAME} class and its type contracts may be exported`,
		);
	}

	// The static derivation surface is exactly the governed API.
	assertions += 1;
	const classIndex = masked.search(/\bclass\s+Derivation\b/);
	const body = classIndex >= 0 ? masked.slice(classIndex) : "";
	for (const name of STATIC_SURFACE) {
		if (!new RegExp(`\\bstatic\\s+${name}\\s*\\(`).test(body)) {
			add(
				"apps/mobile/palette.ts",
				`the governed static ${CLASS_NAME}.${name}() is missing from the derivation surface`,
			);
		}
	}
	return assertions;
}

function findConsumerViolations(root, add) {
	const appDir = path.join(root, "apps", "mobile");
	const moduleAbs = moduleAbsPath(root);
	let filesScanned = 0;
	let hits = 0;
	if (!fs.existsSync(appDir)) {
		add("apps/mobile", "no apps/mobile source tree — the consumer rule would pass vacuously");
		return { filesScanned, hits };
	}
	for (const file of walkSources(appDir)) {
		if (/\.test\.[jt]sx?$/.test(path.basename(file))) continue; // test files never scanned
		if (file === moduleAbs) continue; // the module itself is judged above
		filesScanned += 1;
		for (const spec of collectSpecifiers(file)) {
			if (!spec.startsWith(".")) continue;
			const resolved = path.resolve(path.dirname(file), spec);
			if (resolved === moduleAbs) {
				hits += 1;
				add(
					path.relative(root, file),
					`relative import "${spec}" of the governed palette — consumers must use the dedicated module alias @forgetfuldrinker/palette`,
				);
			}
		}
	}
	if (filesScanned === 0) {
		add(
			"apps/mobile",
			"no scannable source files under apps/mobile — the consumer rule would pass vacuously",
		);
	}
	return { filesScanned, hits };
}

function scanRoot(root, add) {
	const moduleAbs = moduleAbsPath(root);
	let moduleAssertions = 0;
	if (!fs.existsSync(moduleAbs)) {
		add(
			"apps/mobile/palette.ts",
			"governed palette module missing (the governance surface must hold from the first commit)",
		);
	} else {
		moduleAssertions = findViolationsInModule(moduleAbs, add);
	}
	const consumerCounters = findConsumerViolations(root, add);
	return { moduleAssertions, ...consumerCounters };
}

const VALID_MODULE = [
	"// governed palette derivation (the contract comment mentions imports: none)",
	"export interface PaletteSnapshot {",
	"\treadonly colors: Readonly<Record<string, string>>;",
	"}",
	"export class Derivation {",
	"\tstatic fromSource() {",
	"\t\treturn null;",
	"\t}",
	"\tstatic colors() {",
	"\t\treturn null;",
	"\t}",
	"\tstatic spacing() {",
	"\t\treturn null;",
	"\t}",
	"\tstatic typeScale() {",
	"\t\treturn null;",
	"\t}",
	"\tstatic palette() {",
	"\t\treturn null;",
	"\t}",
	"}",
	"",
].join("\n");

function selftest() {
	// Closed judge cases — every expected verdict is hand-pinned over scratch trees.
	const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "palette-structure-selftest-"));
	let checked = 0;
	let failed = 0;
	const judge = (files) => {
		const root = path.join(scratch, `root-${checked}`);
		const written = new Set(files.map(([rel]) => rel));
		for (const [rel, body] of files) {
			const abs = path.join(root, ...rel.split("/"));
			fs.mkdirSync(path.dirname(abs), { recursive: true });
			fs.writeFileSync(abs, body);
		}
		// Every scratch tree carries one unrelated consumer source so the
		// consumer-rule counters stay non-vacuous unless the case proves vacuity.
		if (!written.has("apps/mobile/src/screen.ts") && files.length > 0) {
			const abs = path.join(root, "apps", "mobile", "src", "screen.ts");
			fs.mkdirSync(path.dirname(abs), { recursive: true });
			fs.writeFileSync(abs, "export const probe = 1;\n");
		}
		const violations = [];
		const counters = scanRoot(root, (subject, detail) => violations.push({ subject, detail }));
		return { violations, counters };
	};
	const expect = (label, detail, ok) => {
		console.log(`  selftest case: ${label} → ${ok ? "ok" : "MISMATCH"} (${detail})`);
		if (!ok) failed += 1;
		checked += 1;
	};

	const clean = judge([["apps/mobile/palette.ts", VALID_MODULE]]);
	expect(
		"a zero-import one-class module is clean",
		JSON.stringify(clean.violations),
		clean.violations.length === 0 && clean.counters.moduleAssertions >= 6,
	);

	const imported = judge([
		[
			"apps/mobile/palette.ts",
			`import { colors } from "@forgetfuldrinker/design-tokens";\n${VALID_MODULE}`,
		],
	]);
	expect(
		"an import declaration is named",
		JSON.stringify(imported.violations),
		imported.violations.some((v) => v.detail.includes('"@forgetfuldrinker/design-tokens"')),
	);

	const required = judge([
		["apps/mobile/palette.ts", `const fs = require("node:fs");\n${VALID_MODULE}`],
	]);
	expect(
		"a require() call is named",
		JSON.stringify(required.violations),
		required.violations.some((v) => v.detail.includes('"node:fs"')),
	);

	const secondClass = judge([["apps/mobile/palette.ts", `${VALID_MODULE}\nclass Helper {}\n`]]);
	expect(
		"a second class is named",
		JSON.stringify(secondClass.violations),
		secondClass.violations.some((v) => v.detail.includes("exactly one top-level class")),
	);

	const wrongName = judge([
		["apps/mobile/palette.ts", VALID_MODULE.replaceAll("Derivation", "PaletteMaker")],
	]);
	expect(
		"a wrongly named class is named",
		JSON.stringify(wrongName.violations),
		wrongName.violations.some((v) => v.detail.includes("found PaletteMaker")),
	);

	const missingStatic = judge([
		["apps/mobile/palette.ts", VALID_MODULE.replace("static palette() {", "static dropped() {")],
	]);
	expect(
		"a missing governed static is named",
		JSON.stringify(missingStatic.violations),
		missingStatic.violations.some((v) => v.detail.includes("Derivation.palette()")),
	);

	const defaultExport = judge([
		["apps/mobile/palette.ts", `${VALID_MODULE}export default Derivation;\n`],
	]);
	expect(
		"a default export is named",
		JSON.stringify(defaultExport.violations),
		defaultExport.violations.some((v) => v.detail.includes("default export is banned")),
	);

	const consumerHit = judge([
		["apps/mobile/palette.ts", VALID_MODULE],
		[
			"apps/mobile/app/(tabs)/catalog.tsx",
			`import { Derivation } from "../../palette.ts";\nexport const probe = Derivation;\n`,
		],
	]);
	expect(
		"a consumer relative import of the palette is named",
		JSON.stringify(consumerHit.violations),
		consumerHit.violations.some((v) => v.detail.includes("dedicated module alias")),
	);

	const consumerClean = judge([
		["apps/mobile/palette.ts", VALID_MODULE],
		[
			"apps/mobile/app/(tabs)/catalog.tsx",
			`import { strings } from "../../src/strings/en.ts";\nexport const probe = strings;\n`,
		],
	]);
	expect(
		"unrelated relative imports stay clean for the consumer rule",
		JSON.stringify(consumerClean.violations),
		consumerClean.violations.length === 0,
	);

	const vacuous = judge([]);
	expect(
		"a missing module fails closed",
		JSON.stringify(vacuous.violations),
		vacuous.violations.some((v) => v.detail.includes("governed palette module missing")),
	);

	fs.rmSync(scratch, { recursive: true, force: true });
	console.log(`checked=${checked}`);
	if (checked !== 10 || failed > 0) {
		console.log(
			`VIOLATION: palette-structure selftest semantics drifted (${failed} mismatched cases)`,
		);
		process.exit(1);
	}
	console.log(`PASS ${GATE_NAME} --selftest (closed judge/vacuity cases hand-pinned)`);
}

function plantedArm(kind) {
	// Planted-violation arm: a scratch tree carries the planted offender — the
	// scan must FAIL with a named VIOLATION naming the planted offender and
	// never the sanctioned surface. The arm IS the red demonstration.
	const scratch = fs.mkdtempSync(path.join(os.tmpdir(), `palette-structure-plant-${kind}-`));
	try {
		const root = path.join(scratch, "root");
		const violations = [];
		let counters;
		if (kind === "import") {
			fs.mkdirSync(path.join(root, ...MODULE_REL.slice(0, -1)), { recursive: true });
			fs.writeFileSync(
				moduleAbsPath(root),
				`import { colors } from "@forgetfuldrinker/design-tokens";\n${VALID_MODULE}`,
			);
			fs.writeFileSync(path.join(root, "apps", "mobile", "screen.ts"), "export const x = 1;\n");
			counters = scanRoot(root, (subject, detail) => violations.push({ subject, detail }));
		} else if (kind === "consumer") {
			fs.mkdirSync(path.join(root, "apps", "mobile", "app", "(tabs)"), { recursive: true });
			fs.writeFileSync(moduleAbsPath(root), VALID_MODULE);
			fs.writeFileSync(
				path.join(root, "apps", "mobile", "app", "(tabs)", "catalog.tsx"),
				`import { Derivation } from "../../palette.ts";\nexport const probe = Derivation;\n`,
			);
			counters = scanRoot(root, (subject, detail) => violations.push({ subject, detail }));
		} else {
			console.log("VIOLATION: --plant expects import or consumer");
			process.exit(1);
		}
		const planted =
			kind === "import"
				? violations.some((v) => v.detail.includes('"@forgetfuldrinker/design-tokens"'))
				: violations.some((v) => v.detail.includes("dedicated module alias"));
		console.log(`planted ${kind} scan counters: ${JSON.stringify(counters)}`);
		for (const violation of violations)
			console.log(`VIOLATION: ${GATE_NAME}: ${violation.subject}: ${violation.detail}`);
		if (violations.length === 0 || !planted) {
			console.log(
				`VIOLATION: planted ${kind} arm did not fail with the right named violation — the gate is broken`,
			);
			process.exit(1);
		}
		process.exit(1);
	} finally {
		fs.rmSync(scratch, { recursive: true, force: true });
	}
}

function main() {
	const args = process.argv.slice(2);
	let plant = null;
	let selftestFlag = false;
	let rootArg = null;
	for (let index = 0; index < args.length; index += 1) {
		const arg = args[index];
		if (arg === "--plant") {
			plant = args[index + 1];
			index += 1;
		} else if (arg === "--selftest") {
			selftestFlag = true;
		} else if (rootArg === null) {
			rootArg = path.resolve(arg);
		}
	}
	if (selftestFlag) {
		selftest();
		return;
	}
	if (plant !== null) {
		plantedArm(plant);
		return;
	}
	const root = rootArg ?? path.resolve(import.meta.dirname, "..", "..", "..");
	const r = makeReporter(GATE_NAME);
	const counters = scanRoot(root, (subject, detail) => r.add(subject, detail));
	console.log(
		`scanned the governed palette module (${counters.moduleAssertions} surface assertions) and ${counters.filesScanned} apps/mobile production sources for the alias rule`,
	);
	r.finish(
		"apps/mobile/palette.ts is one self-contained pure Derivation class with the governed surface, and consumers use the dedicated module alias only",
	);
}

main();
