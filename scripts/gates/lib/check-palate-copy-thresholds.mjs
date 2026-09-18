// Story 5.2 GATE-1 copy gate (FR-30 threshold policy; AC1 And) — lib for
// scripts/gates/check-palate-copy-thresholds.sh. Palate-scoped threshold
// policy with its own whitelist (test-design-story-5-2 §Copy-gate mechanics
// decision: a DEDICATED gate, never an extension of the repo-wide
// externalized-strings gate, which owns the externalization contract and must
// not carry a story-scoped whitelist).
//
// Rules (Unicode digit-token semantics per the check-externalized-strings.mjs
// mechanics — the judged unit is the WHOLE digit token, never the digit
// character: a `10` inside `100`/`110` is the token `100`/`110` and a `3`
// inside `13`/`30`/`353` is not token `3`):
//   - token `3` must NEVER appear in user-facing copy;
//   - token `10` is allowed ONLY in the whitelisted threshold cell — the
//     sharpening line "The picture sharpens as you log — around 10 pours it
//     gets genuinely interesting." is the sole sanctioned threshold copy
//     (whitelist: palateSharpeningLine — the dev agent aligns the name to the
//     actual en.ts key it chooses; the gate FAILS CLOSED while that key does
//     not exist, so the whitelist can never bind to nothing).
//
// Judged surfaces (production only — never test files, same exclusions as the
// externalized-strings gate): every `apps/mobile/src/strings/en.ts` cell value
// (the externalized user-facing copy table — the only place user-facing copy
// may live) plus the user-facing inline channels over apps/mobile/app/** +
// apps/mobile/src/** (minus the strings module sanctuary) + packages/ui-native/
// src/**: JSX text nodes, named user-facing prop literals, and bare JSX
// expression-brace literals (channels 1/2/1.5 mechanics mirrored).
//
// Invariants (monorepo.md §Hygiene gates): optional [target-root]; VIOLATION:
// per offender naming file+key/value; non-zero exit; non-vacuous — a zero-cell
// table or a zero-file scan can never pass; counters printed.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { classifySource, makeReporter, walkSources } from "./scan.mjs";

const GATE_NAME = "palate-copy-thresholds";
const WHITELIST_LINE = "whitelist=sharpening-line-cell (token 10 only)";
/** The sole sanctioned threshold copy may live ONLY under these en.ts keys. */
const TEN_WHITELISTED_KEYS = ["palateSharpeningLine"];

/** Whole digit tokens (Unicode \p{Nd} runs), never bare digit characters. */
export function digitTokens(text) {
	return [...text.matchAll(/\p{Nd}+/gu)].map((m) => m[0]);
}

/** Judge ONE copy cell against the threshold rules → "clean" | "token-3" | "token-10". */
export function judgeCell(key, value) {
	const tokens = digitTokens(value);
	if (tokens.includes("3")) return "token-3";
	if (tokens.includes("10") && !TEN_WHITELISTED_KEYS.includes(key)) return "token-10";
	return "clean";
}

/** Parse the tab-indented `key: "value"` cells of the strings table. */
export function parseStringsCells(source) {
	const cells = [];
	for (const match of source.matchAll(
		/^\t([A-Za-z_$][\w$]*)\s*:\s*"((?:[^"\\]|\\.)*)"\s*,?\s*$/gm,
	)) {
		cells.push({ key: match[1], value: match[2] });
	}
	return cells;
}

function prevNonSpace(text, from) {
	for (let i = from - 1; i >= 0; i--) {
		if (!/\s/.test(text[i])) return { ch: text[i], index: i };
	}
	return null;
}

function nextNonSpace(text, from) {
	for (let i = from; i < text.length; i++) {
		if (!/\s/.test(text[i])) return { ch: text[i], index: i };
	}
	return null;
}

const USER_FACING_PROPS = ["accessibilityLabel", "accessibilityHint", "placeholder"];
const NAMED_PROP_RE = new RegExp(
	`(?:^|[^A-Za-z])(${USER_FACING_PROPS.join("|")})\\s*=\\s*\\{?\\s*$`,
);

/** The whole scan over one root: strings-table cells + the inline copy channels. */
export function scanRoot(root, add) {
	const stringsPath = path.join(root, "apps", "mobile", "src", "strings", "en.ts");
	const appDir = path.join(root, "apps", "mobile", "app");
	const srcDir = path.join(root, "apps", "mobile", "src");
	const sharedUiDir = path.join(root, "packages", "ui-native", "src");
	const stringsModuleDir = path.join(root, "apps", "mobile", "src", "strings");

	// Channel A — the externalized copy table itself. Every cell value is
	// user-facing copy; the threshold rules judge it directly.
	let cellsParsed = 0;
	if (!fs.existsSync(stringsPath)) {
		add(
			"apps/mobile/src/strings/en.ts",
			"the strings table is missing — the copy surface cannot be judged",
		);
	} else {
		const cells = parseStringsCells(fs.readFileSync(stringsPath, "utf8"));
		cellsParsed = cells.length;
		if (cellsParsed === 0) {
			add(path.relative(root, stringsPath), "zero copy cells parsed (gate would pass vacuously)");
		}
		for (const cell of cells) {
			const verdict = judgeCell(cell.key, cell.value);
			if (verdict === "token-3") {
				add(
					path.relative(root, stringsPath),
					`user-facing copy carries the forbidden threshold token \`3\` in key "${cell.key}": ${JSON.stringify(cell.value)}`,
				);
			} else if (verdict === "token-10") {
				add(
					path.relative(root, stringsPath),
					`user-facing copy carries token \`10\` outside the whitelisted threshold cell in key "${cell.key}": ${JSON.stringify(cell.value)} — only ${JSON.stringify(TEN_WHITELISTED_KEYS)} may mention 10`,
				);
			}
		}
		// Fail closed: the whitelist must bind to a REAL cell (never to nothing).
		for (const whitelistedKey of TEN_WHITELISTED_KEYS) {
			if (!cells.some((cell) => cell.key === whitelistedKey)) {
				add(
					path.relative(root, stringsPath),
					`the token-10 whitelist names key "${whitelistedKey}" which does not exist in the strings table — the gate fails closed`,
				);
			}
		}
	}

	// Channels B/C — the user-facing inline copy channels over the production
	// corpus (mirrored mechanics from the externalized-strings gate; the strings
	// module directory is the sanctuary here — channel A judges its values).
	let filesScanned = 0;
	let jsxTextsChecked = 0;
	let propLiteralsChecked = 0;
	let braceLiteralsChecked = 0;
	function* inlineCorpus() {
		for (const dir of [appDir, srcDir, sharedUiDir]) {
			if (!fs.existsSync(dir)) continue;
			for (const file of walkSources(dir)) {
				if (file.startsWith(stringsModuleDir + path.sep)) continue; // sanctuary
				const base = path.basename(file);
				if (base.endsWith(".d.ts")) continue;
				if (base.includes(".test.") || base.includes(".render.test.")) continue;
				yield file;
			}
		}
	}
	for (const file of inlineCorpus()) {
		filesScanned += 1;
		const rel = path.relative(root, file);
		const src = fs.readFileSync(file, "utf8");
		const { code, strings } = classifySource(file);
		const judgeInline = (value, channel) => {
			const tokens = digitTokens(value);
			if (tokens.includes("3")) {
				add(
					rel,
					`user-facing ${channel} carries the forbidden threshold token \`3\`: ${JSON.stringify(value)}`,
				);
			} else if (tokens.includes("10")) {
				add(
					rel,
					`user-facing ${channel} carries token \`10\` outside the whitelisted threshold cell: ${JSON.stringify(value)}`,
				);
			}
		};
		for (const m of code.matchAll(/>([^<>{}]*)<(?=\/)/g)) {
			if (m.index > 0 && code[m.index - 1] === "=") continue; // `=>` arrow
			const value = src
				.slice(m.index + 1, m.index + 1 + m[1].length)
				.replace(/\s+/g, " ")
				.trim();
			if (value.length === 0) continue;
			jsxTextsChecked += 1;
			judgeInline(value, "JSX text node");
		}
		for (const s of strings) {
			const prefix = src.slice(Math.max(0, s.start - 96), s.start);
			if (NAMED_PROP_RE.test(prefix)) {
				propLiteralsChecked += 1;
				judgeInline(s.content, "named user-facing prop literal");
				continue;
			}
			// Bare expression-brace literal (channel 1.5 mechanics mirrored).
			if (s.content.trim().length === 0) continue;
			const open = prevNonSpace(code, s.start);
			if (!open || open.ch !== "{") continue;
			const before = prevNonSpace(code, open.index);
			if (before && before.ch === "=") continue;
			const close = nextNonSpace(code, s.end + 1);
			if (!close || close.ch !== "}") continue;
			braceLiteralsChecked += 1;
			judgeInline(s.content, "JSX expression-brace literal");
		}
	}
	if (filesScanned === 0 && cellsParsed === 0) {
		add(
			"apps/mobile/{app,src} + packages/ui-native/src",
			"no scannable source files (vacuous scan)",
		);
	}
	return { cellsParsed, filesScanned, jsxTextsChecked, propLiteralsChecked, braceLiteralsChecked };
}

function parseArgs(argv) {
	let plant = null;
	let selftest = false;
	let root = null;
	for (let index = 0; index < argv.length; index += 1) {
		const arg = argv[index];
		if (arg === "--plant") {
			plant = argv[index + 1];
			index += 1;
		} else if (arg === "--selftest") {
			selftest = true;
		} else if (root === null) {
			root = arg;
		}
	}
	return { plant, selftest, root };
}

function selftest() {
	// Closed judge/parser/whitelist cases — every expected verdict is hand-pinned.
	const cases = [
		[
			"clean digits inside larger numbers never fire",
			judgeCell("any", "Logged 30 Jul 2026"),
			"clean",
		],
		[
			"13/30/353/100/110 are whole tokens, never 3/10",
			judgeCell("any", "13 30 353 100 110"),
			"clean",
		],
		["a literal token 3 violates", judgeCell("any", "Rated 3 of 5"), "token-3"],
		["a decimal 3.5 still carries token 3", judgeCell("any", "3.5 pours"), "token-3"],
		["token 10 outside the whitelist violates", judgeCell("any", "Around 10 pours"), "token-10"],
		[
			"the whitelisted sharpening cell is the sole 10",
			judgeCell(
				TEN_WHITELISTED_KEYS[0],
				"The picture sharpens as you log — around 10 pours it gets genuinely interesting.",
			),
			"clean",
		],
	];
	const parsed = parseStringsCells(
		[
			"export const strings = {",
			'\tfirst: "From your {n} pours:",',
			'\tsecond: "So far, in counts",',
			"};",
		].join("\n"),
	);
	if (parsed.length !== 2 || parsed[0].key !== "first" || parsed[1].value !== "So far, in counts") {
		console.log("VIOLATION: strings-table parser selftest drifted");
		process.exit(1);
	}
	let checked = 6;
	let failed = 0;
	for (const [label, actual, expected] of cases) {
		const ok = actual === expected;
		console.log(
			`  selftest case: ${label} → ${actual} (expected ${expected}) ${ok ? "ok" : "MISMATCH"}`,
		);
		if (!ok) failed += 1;
	}
	// Vacuity + fail-closed whitelist semantics over a scratch root.
	const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "palate-copy-gate-selftest-"));
	try {
		const emptyRoot = path.join(scratch, "empty");
		fs.mkdirSync(path.join(emptyRoot, "apps", "mobile", "src", "strings"), { recursive: true });
		fs.writeFileSync(
			path.join(emptyRoot, "apps", "mobile", "src", "strings", "en.ts"),
			"export const strings = {};\n",
		);
		const emptyViolations = [];
		scanRoot(emptyRoot, (subject, detail) => emptyViolations.push({ subject, detail }));
		const vacuousOk = emptyViolations.some((v) => v.detail.includes("zero copy cells parsed"));
		console.log(
			`  selftest case: an empty table can never pass → ${vacuousOk ? "ok" : "MISMATCH"}`,
		);
		if (!vacuousOk) failed += 1;
		checked += 1;
		const missingRoot = path.join(scratch, "missing-whitelist");
		fs.mkdirSync(path.join(missingRoot, "apps", "mobile", "src", "strings"), { recursive: true });
		fs.writeFileSync(
			path.join(missingRoot, "apps", "mobile", "src", "strings", "en.ts"),
			'export const strings = {\n\tunrelated: "No thresholds here",\n};\n',
		);
		const missingViolations = [];
		scanRoot(missingRoot, (subject, detail) => missingViolations.push({ subject, detail }));
		const failClosedOk = missingViolations.some((v) =>
			v.detail.includes("does not exist in the strings table"),
		);
		console.log(
			`  selftest case: a missing whitelisted key fails closed → ${failClosedOk ? "ok" : "MISMATCH"}`,
		);
		if (!failClosedOk) failed += 1;
		checked += 1;
	} finally {
		fs.rmSync(scratch, { recursive: true, force: true });
	}
	console.log(`checked=${checked}`);
	if (checked !== 8 || failed > 0) {
		console.log(`VIOLATION: copy-gate selftest semantics drifted (${failed} mismatched cases)`);
		process.exit(1);
	}
	console.log(`PASS ${GATE_NAME} --selftest (${WHITELIST_LINE})`);
}

function plantedArm(kind) {
	// Planted-violation arm: a scratch copy table carries the whitelisted
	// sharpening cell PLUS the planted violating cell — the scan must FAIL with
	// a named VIOLATION that names the planted key and never the whitelist.
	const scratch = fs.mkdtempSync(path.join(os.tmpdir(), `palate-copy-gate-plant-${kind}-`));
	try {
		const root = path.join(scratch, "root");
		fs.mkdirSync(path.join(root, "apps", "mobile", "src", "strings"), { recursive: true });
		const plantedKey = kind === "3" ? "plantedThrees" : "plantedTens";
		const plantedValue =
			kind === "3"
				? "Rated 3 of 5 by our tasting panel."
				: "Around 10 pours it gets genuinely interesting.";
		fs.writeFileSync(
			path.join(root, "apps", "mobile", "src", "strings", "en.ts"),
			`export const strings = {\n\t${TEN_WHITELISTED_KEYS[0]}: "The picture sharpens as you log — around 10 pours it gets genuinely interesting.",\n\t${plantedKey}: ${JSON.stringify(plantedValue)},\n};\n`,
		);
		const violations = [];
		const counters = scanRoot(root, (subject, detail) => violations.push({ subject, detail }));
		const named = violations.filter((v) => v.detail.includes(`in key "${plantedKey}"`));
		const whitelistedFlagged = violations.some((v) =>
			v.detail.includes(`in key "${TEN_WHITELISTED_KEYS[0]}"`),
		);
		console.log(`planted ${kind} scan counters: ${JSON.stringify(counters)}`);
		for (const violation of violations)
			console.log(`VIOLATION: ${GATE_NAME}: ${violation.subject}: ${violation.detail}`);
		if (violations.length === 0 || named.length === 0 || whitelistedFlagged) {
			console.log(
				`VIOLATION: planted ${kind} arm did not fail with the right named violation — the gate is broken`,
			);
			process.exit(1);
		}
		// The arm IS the red demonstration: it exits non-zero with the named VIOLATION.
		process.exit(1);
	} finally {
		fs.rmSync(scratch, { recursive: true, force: true });
	}
}

function main() {
	const { plant, selftest: selftestFlag, root: rootArg } = parseArgs(process.argv.slice(2));
	if (selftestFlag) {
		selftest();
		return;
	}
	if (plant !== null) {
		if (plant !== "3" && plant !== "10") {
			console.log("VIOLATION: --plant expects 3 or 10");
			process.exit(1);
		}
		plantedArm(plant);
		return;
	}
	const root = rootArg ?? path.resolve(import.meta.dirname, "..", "..", "..");
	const r = makeReporter(GATE_NAME);
	const counters = scanRoot(root, (subject, detail) => r.add(subject, detail));
	console.log(
		`scanned ${counters.filesScanned} source files, ${counters.cellsParsed} copy-table cells, ${counters.jsxTextsChecked} JSX text nodes, ${counters.propLiteralsChecked} named prop literals, ${counters.braceLiteralsChecked} brace literals checked (${WHITELIST_LINE})`,
	);
	r.finish(
		`token 3 never appears in user-facing copy; token 10 only in the whitelisted threshold cell`,
	);
}

main();
