import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { basename, join } from "node:path";
import { test } from "node:test";

// ATDD Story 2.3 — L1 static data-layer corpus arms (test-design-story-2-3.md:
// §D exactly-one canonical PRAGMA key site; §A composition-root purity invariant;
// A2-schema NEGATIVE (no entries table); §G boundary specifier needle + never
// string-produced code; A1-securestore channel discipline (static half);
// A2-schema import whitelist).
// L1 static (fs-only, zero external imports — runs without node_modules; the
// corpus-scan arms are RED at baseline ae77ae4 naming the emptiness, never a
// vacuous pass: the corpus apps/mobile/src/data/** does not exist yet).

const DATA_DIR = join(import.meta.dirname);

function walk(dir: string): string[] {
	const out: string[] = [];
	let entries: string[];
	try {
		entries = readdirSync(dir);
	} catch {
		return out;
	}
	for (const name of entries) {
		const full = join(dir, name);
		if (statSync(full).isDirectory()) out.push(...walk(full));
		else out.push(full);
	}
	return out;
}

function corpusFiles() {
	return walk(DATA_DIR).filter(
		(f) =>
			/\.(ts|tsx)$/.test(f) &&
			!f.includes(".test.") &&
			!f.includes(".render.test.") &&
			!f.endsWith(".d.ts"),
	);
}

const files = corpusFiles();

test("corpus vacuity guard: apps/mobile/src/data/** has scannable non-test sources (named emptiness)", () => {
	assert.ok(
		files.length > 0,
		"corpus emptiness: apps/mobile/src/data/** holds zero non-test sources " +
			"— every corpus arm below is RED naming this emptiness (loop §3 no-false-green #2), never a pass",
	);
	console.log(`[static-corpus] files scanned: ${files.length}`);
});

function corpusText() {
	assert.ok(files.length > 0, "corpus empty — guarded arm reds on the named emptiness");
	return files.map((f) => ({ file: f, text: readFileSync(f, "utf8") }));
}

test("§D single canonical site: exactly one PRAGMA-key statement site data-layer-wide", () => {
	const corpus = corpusText();
	const sites = [];
	for (const { file, text } of corpus) {
		const matches = text.match(/PRAGMA\s+key\b/gi) ?? [];
		for (const _ of matches) sites.push(basename(file));
	}
	assert.equal(
		sites.length,
		1,
		`exactly one PRAGMA key site allowed in the data layer (§D single canonical builder); sites found: [${sites.join(", ")}]`,
	);
	console.log(`[§D] PRAGMA key sites: ${sites.length}`);
});

test("§D no second formatting site: PRAGMA key = '<value>' emission occurs exactly once", () => {
	const corpus = corpusText();
	let emissions = 0;
	const filesWithEmission = new Set();
	for (const { file, text } of corpus) {
		const matches = text.match(/PRAGMA\s+key\s*=/gi) ?? [];
		emissions += matches.length;
		if (matches.length > 0) filesWithEmission.add(basename(file));
	}
	assert.equal(
		emissions,
		1,
		`exactly one key-formatting emission site allowed (§D no string-spliced PRAGMA); ` +
			`emissions found: ${emissions} in [${[...filesWithEmission].join(", ")}]`,
	);
});

test("§A composition-root purity (extended — F-7-2/BH-2/AA-2; needle widened over literal-form variants F-7re-1; trailing-argument run tolerated F-7re2-1): expo native-module resolution sites across ALL channels confined to the pinned ledger", () => {
	const corpus = corpusText();
	// F-7-2 extension (step 8): the pre-fix arm scanned ONLY static `from "…"`
	// forms while the story's real runtime channels are call-time require()
	// and dynamic import() — a second off-root require/import channel (e.g. a
	// second open seam, breaking AD-14) would have greened the arm. The needle
	// set spans all three resolution channels, and the SANCTIONED SITES are
	// pinned as an explicit per-file/per-channel ledger: any new site anywhere
	// = RED naming it; any vacated ledger entry = RED (vacuity guard both ways).
	// F-7re-1 extension (step 8 bounce #4): the bounce-#3 needles matched ONLY
	// exact double-quoted bare-literal call forms, so runnable literal-form
	// variants silently evaded while the claim said "any new site anywhere":
	// template-literal specifiers — require(`expo-sqlite`) — (a template
	// literal IS a literal under the D2 "LITERAL specifier" doc), parenthesized
	// specifiers — require(("expo-sqlite")) — and comment-interleaved
	// specifiers — import(/* seam */ "expo-sqlite"). The needles below tolerate
	// (a) double-quoted OR unsubstituted template-literal specifier forms,
	// (b) any whitespace/block-comment/line-comment fill inside the call
	// parens or after `from`, (c) any extra paren run around the specifier.
	// Comment-bait (a comment restating a pinned call form) still matches the
	// raw-text scan = loud RED BY DESIGN — the corpus convention is that
	// comments never restate the literal call forms, and no comment-aware
	// lexer is in play (one would silently re-open the bait class). Recorded
	// closure classes, never silently, each live-proved with captured tool
	// output: single-quoted specifiers are environment-closed (biome
	// quoteStyle:"double" enforced by `biome check .` in the lint task — the
	// formatter gate fires before any scan; R2 semicolons-always precedent;
	// re-proved bounce #5: rc=1 double-quote rewrite diff); extra-argument
	// require calls — require("expo-sqlite", undefined) — are
	// environment-closed by tsc TS2554 "Expected 1 arguments, but got 2"
	// (ambient global require is 1-arity; single-arg control rc=0) AND
	// needle-RED via the trailing-argument run below; trailing-comma call
	// holes — require(… ,) / import(… ,) — are environment-closed by the
	// biome formatter (rc=1 comma-removal rewrite, both channels) AND
	// needle-RED via the same run; alias/indirection + ASSEMBLED specifiers
	// (require(s), require.call, template `${...}` substitution, string
	// concatenation/escapes) are the documented deliberate-adversary class
	// carried from BH-2 — the needles pin the honest-contributor surface.
	// F-7re2-1 extension (step 8 bounce #5): the bounce-#4 CALL_CLOSE
	// consumed fill + ONE `)`, so a real trailing ARGUMENT after the literal
	// specifier silently evaded — import("expo-sqlite", {}) and
	// import("expo-sqlite", { with: { type: "json" } }) greened the needle
	// (counter stuck at 4) with biome rc=0 AND tsc rc=0 and no recorded
	// class (reproduced RED-first on the pre-edit needles; the finding's
	// expo-sqlite/next subpath spelling is additionally tsc-TS2307-closed in
	// this toolchain — subpath types unresolvable independent of the call
	// form, single-arg control proven). CALL_CLOSE now tolerates ONE
	// optional comma-led trailing-argument run on both call channels: the
	// dynamic-import second-argument / import-attributes family is
	// needle-enforced RED naming channel + specifier (transient bite
	// proofs), and the non-comma operator tail family (concatenation
	// require("x" + s), arithmetic/logical tails) still never matches —
	// deliberate-adversary class, proven deliberately GREEN.
	const NATIVE = "(expo-sqlite(?:\\/[\\w/.-]*)?|expo-secure-store|expo-crypto)";
	// Fill tolerated between the channel anchor and the specifier: whitespace
	// (newlines included), block comments, line comments; the call channels
	// additionally tolerate extra parens around the specifier. `CALL_CLOSE`
	// consumes the trailing fill run, ONE optional comma-led trailing-argument
	// run (lazy — nearest `)` wins; an arg string embedding `)` may close the
	// text scan early but the site is still counted — capture groups sit
	// upstream), then the call's own closing paren. Non-comma operator tails
	// (`+ "…"`, arithmetic/logical) never match = recorded class above.
	// Capture contract per needle: group 1 = double-quoted form's module,
	// group 2 = template-literal form's module (exactly one is defined).
	const GAP = String.raw`(?:\s|/\*[\s\S]*?\*/|//[^\n]*)*`;
	const CALL_GAP = String.raw`(?:[\s(]|/\*[\s\S]*?\*/|//[^\n]*)*`;
	const CALL_FILL = String.raw`[\s)]|/\*[\s\S]*?\*/|//[^\n]*`;
	// F-7re2-1: ONE optional comma-led trailing-argument run after the literal
	// specifier — the dynamic-import second-argument / import-attributes idiom
	// (also covers trailing-comma holes and the require extra-arg form).
	const TAIL_ARG = String.raw`(?:,[\s\S]*?)?`;
	const CALL_CLOSE = String.raw`(?:${CALL_FILL})*${TAIL_ARG}(?:${CALL_FILL})*\)`;
	const DQ_SPEC = `"${NATIVE}"`;
	const TPL_SPEC = String.raw`\`${NATIVE}(?:[^\`\\]|\\.)*\``;
	const channels = {
		staticImport: new RegExp(`from${GAP}(?:${DQ_SPEC}|${TPL_SPEC})`, "g"),
		callTimeRequire: new RegExp(
			`\\brequire\\(${CALL_GAP}(?:${DQ_SPEC}|${TPL_SPEC})${CALL_CLOSE}`,
			"g",
		),
		dynamicImport: new RegExp(
			`\\bimport\\(${CALL_GAP}(?:${DQ_SPEC}|${TPL_SPEC})${CALL_CLOSE}`,
			"g",
		),
	} as const;
	type Channel = keyof typeof channels;
	// The pinned ledger — the ONLY sanctioned resolution sites (exact multisets).
	const LEDGER: Record<string, Record<Channel, readonly string[]>> = {
		"connection.ts": {
			staticImport: ["expo-sqlite"], // type-only import (erased at runtime)
			callTimeRequire: ["expo-sqlite"], // the single open seam (deferred, D2)
			dynamicImport: [],
		},
		"key.ts": {
			staticImport: [],
			callTimeRequire: ["expo-secure-store", "expo-crypto"], // deferred key-channel seams (D2)
			dynamicImport: [],
		},
	};
	const violations: string[] = [];
	let totalSites = 0;
	let ledgerSitesVerified = 0;
	const byFile = new Map<string, Record<Channel, string[]>>();
	for (const { file, text } of corpus) {
		const name = basename(file);
		const found: Record<Channel, string[]> = {
			staticImport: [],
			callTimeRequire: [],
			dynamicImport: [],
		};
		for (const channel of Object.keys(channels) as Channel[]) {
			for (const match of text.matchAll(channels[channel])) {
				// group 1 = double-quoted branch, group 2 = template-literal branch (exactly one defined)
				found[channel].push((match[1] ?? match[2]) as string);
				totalSites += 1;
			}
		}
		byFile.set(name, found);
	}
	for (const [name, expected] of Object.entries(LEDGER)) {
		const actual = byFile.get(name);
		for (const channel of Object.keys(channels) as Channel[]) {
			const actualSorted = [...(actual?.[channel] ?? [])].sort();
			const expectedSorted = [...expected[channel]].sort();
			if (JSON.stringify(actualSorted) !== JSON.stringify(expectedSorted)) {
				violations.push(
					`${name} ${channel}: ledger drift — exact multiset pin expected [${expectedSorted.join(", ")}], found [${actualSorted.join(", ")}]`,
				);
			} else {
				ledgerSitesVerified += actualSorted.length;
			}
		}
	}
	for (const [name, found] of byFile) {
		if (name in LEDGER) continue;
		for (const channel of Object.keys(channels) as Channel[]) {
			for (const specifier of found[channel]) {
				violations.push(
					`${name}: UNSANCTIONED ${channel} site "${specifier}" — no expo native-module resolution outside the pinned ledger (§A/F-7-2)`,
				);
			}
		}
	}
	assert.deepEqual(
		violations,
		[],
		"§A invariant (F-7re2-1 extended): every expo native-module resolution site — static import, call-time require, dynamic import — in double-quoted or template-literal form, " +
			"tolerant of interior comments/parens/multiline fill and ONE optional trailing-argument run (second argument / import attributes) after the literal, is confined to the pinned ledger; " +
			"comment-bait stays loud-RED by design; named environment closures (live-proved, captured): single-quote → biome quoteStyle rc=1 rewrite; require extra-arg → tsc TS2554 (ambient require is 1-arity) AND needle-RED; trailing-comma → biome rewrite rc=1 AND needle-RED; " +
			"alias/assembled/non-literal specifiers and non-comma operator tails (concatenation etc.) are the recorded deliberate-adversary class; " +
			`violations: ${violations.join("; ")}`,
	);
	assert.ok(
		ledgerSitesVerified > 0,
		"ledger sites verified occupied (vacuity guard — an empty occupied ledger is never a pass)",
	);
	console.log(
		`[§A extended] native resolution sites scanned: ${totalSites}; ledger sites verified: ${ledgerSitesVerified}`,
	);
});

test("A2-schema NEGATIVE: the entries table is never created in this story's schema/migration corpus", () => {
	const corpus = corpusText();
	const offenders = [];
	for (const { file, text } of corpus) {
		const ddlSites = text.match(
			/create\s+table\b[^;]*\bentries\b|sqliteTable\(\s*"entries"|DROP\s+TABLE\b[^;]*\bentries\b/gi,
		);
		if (ddlSites && ddlSites.length > 0) offenders.push(basename(file));
	}
	assert.deepEqual(
		offenders,
		[],
		"the entries table is E3 Story 3.1's migration through this machinery — 2.3 ships draft + meta ONLY (create-tables-when-needed);" +
			` offenders: ${offenders.join(", ")}`,
	);
});

test("§G boundary import specifier needle: exactly one exact public-entry specifier, code never string-produced", () => {
	const corpus = corpusText();
	const boundaries = corpus.filter(({ file }) => basename(file) === "init-failure-boundary.ts");
	assert.equal(
		boundaries.length,
		1,
		"init-failure-boundary.ts absent from the data layer corpus (§G failure surface; the boundary composes REAL QuietError + REAL seeded strings)",
	);
	assert.ok(boundaries[0], "boundary element present (count asserted above)");
	const source = boundaries[0].text;
	// Needle repair (DEV-in-flight, intent-preserving — loop step 5 recorded decision):
	// the original lookahead `(?!\/|\S)` after the closing quote is un-satisfiable
	// under the enforced biome `semicolons: "always"` shape (`";` follows the quote —
	// biome normalizes every alternate terminator shape away; verified empirically
	// against space-;/newline-;/import-attributes). The literal's own closing quote
	// already excludes every NEGATIVE the arm names: deep subpaths
	// (`...@forgetfuldrinker/domain/errors"`), suffixed aliases (`...domainXYZ"`), and
	// absolute/escaping specifiers all fail to match the quote-terminated literal; the
	// count assertion == 1 keeps the exact-public-entry pin. No assertion removed or
	// loosened; the second half (never string-produced code) is untouched.
	const specifierSites = source.match(/import\s[^;]*from\s+"@forgetfuldrinker\/domain"/g) ?? [];
	assert.equal(
		specifierSites.length,
		1,
		'§G: the boundary\'s domain import specifier is EXACTLY "@forgetfuldrinker/domain" (public entry, 2.2 Amendment #1 edge) —' +
			` deep-subpath/absolute specifiers are red; sites found: ${specifierSites.length}`,
	);
	assert.ok(
		!source.includes('"ERR_STORE_READ_FAILED"') && !source.includes("'ERR_STORE_READ_FAILED'"),
		"§G: ERR_STORE_READ_FAILED is never string-produced in the boundary — it is consumed as the domain public-entry value (exact-match code equality)",
	);
});

test("A1-securestore channel discipline (static half): key storage channel is expo-secure-store only", () => {
	const corpus = corpusText();
	const forbidden =
		/from\s+"(@react-native-async-storage\/async-storage|expo-file-system[^"]*|node:fs)"/g;
	const offenders = [];
	for (const { file, text } of corpus) {
		if (basename(file) === "connection.ts") continue; // composition root may import what it wires
		const matches = text.match(forbidden) ?? [];
		if (matches.length > 0) offenders.push(`${basename(file)}: ${matches.join(", ")}`);
	}
	assert.deepEqual(
		offenders,
		[],
		"storage channel discipline (§C): the key lives in expo-secure-store ONLY — " +
			"no AsyncStorage/file/env/node:fs channel beside the composition root; offenders: " +
			`${offenders.join("; ")}`,
	);
});

test("A2-schema import whitelist: schema.ts imports ONLY drizzle-orm/sqlite-core externally", () => {
	const corpus = corpusText();
	const schemas = corpus.filter(({ file }) => basename(file) === "schema.ts");
	assert.equal(schemas.length, 1, "schema.ts absent from the data layer corpus (A2-schema)");
	assert.ok(schemas[0], "schema element present (count asserted above)");
	const sites = schemas[0].text.match(/import\s[^;]*from\s+"((?:[^./@]|\.)[^"]*)"/g) ?? [];
	const allowed = /^import\s[^;]*from\s+"drizzle-orm\/sqlite-core"$/;
	const violations = sites.filter(
		(site) => !allowed.test(site) && !/^import\s[^;]*from\s+"\./.test(site),
	);
	assert.deepEqual(
		violations,
		[],
		"schema.ts stays node-safe composable: external imports limited to drizzle-orm/sqlite-core (design assumption 2); " +
			`violations: ${violations.join("; ")}`,
	);
	console.log(`[A2-schema whitelist] import sites scanned: ${sites.length}`);
});
