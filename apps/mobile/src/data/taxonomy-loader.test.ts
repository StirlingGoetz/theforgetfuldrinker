import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, test } from "node:test";
import { DistilleriesSchema, FlavorLexiconSchema } from "@forgetfuldrinker/validation";
import { LIVE_SHAPE, SHAPES } from "../navigation/live-shape-pin.ts";

// Step-6a expansion (loop step 6a; automation-expansion-story-2-5.md): L5/L6/L7 add the
// MULTI-FIELD and PARTIAL-VALIDITY permutations of the never-throws typed-failure contract
// that single-field-per-artifact arms (L1–L4) leave under-tested. Every new arm first proves
// its planted defects via a DIRECT parse through the validation public entry (positive
// observable over the real Zod result — issue paths / read-back, counters printed), THEN
// asserts the loader's surfaced typed failure names the failing artifact and never throws.
// Contract-matched: the assertions mirror what the schemas ACTUALLY emit under zod@4.6.5
// (probed: missing required ⇒ { code:"invalid_type", path:[...] }; off-enum ⇒
// "invalid_value" at the field path; strict() unknown key ⇒ "unrecognized_keys" with an
// EMPTY object path + the key named in the message).

// ATDD Story 2.5 — AC1 And (L family, loader fail-closed; Coverage Plan L1–L4) + B4 live-code
// pin (§F) + N1/N3 boundary arms. App-internal loader under src/data/ (no new package — AD-2):
// input = the three statically-imported JSON values as `unknown`; output union { ok:true,
// taxonomy, versions } | { ok:false, code, artifact }; validates all three via the validation
// PUBLIC ENTRY only; EVERY Zod rejection maps to a typed fail result naming the failing
// artifact — the loader NEVER throws into the app (a propagated throw is a contract violation).
// NAMED REDS at baseline: the loader module is ABSENT (lands step 5); the two boundary arms
// name their missing haystack. Sync-vs-async agnostic invocation keeps the scaffold valid for
// either DEV-final shape; if the final export name diverges from 'loadTaxonomy', re-anchor the
// LOADER_FN constant here in one place with the deviation recorded (2.4 assumption-3 pattern).

const DATA_DIR = import.meta.dirname; // apps/mobile/src/data/
const LOADER_REL = "taxonomy-loader.ts"; // proposed path + module name (DEV-final; §D)
const LOADER_FN = "loadTaxonomy" as const; // proposed export (re-anchor point — one place)

/** NAMED RED: the loader module is absent at baseline. The import specifier is a STRING-TYPED
 * expression deliberately: tsc would statically resolve a literal and red typecheck over the
 * (expected, named) missing module; with an expression it types `Promise<any>` while Node
 * still resolves at runtime — the absence then surfaces as this arm's named red. */
const LOADER_SPEC: string = "./" + LOADER_REL;

async function loadLoader(arm: string): Promise<Record<string, unknown>> {
	const path = join(DATA_DIR, LOADER_REL);
	if (!existsSync(path)) {
		throw new Error(
			`${arm} NAMED RED: src/data/${LOADER_REL} ABSENT — the app-internal taxonomy loader lands step 5 (AC1 And; §D contract)`,
		);
	}
	return (await import(/* webpackIgnore */ LOADER_SPEC)) as Record<string, unknown>;
}

/** Invoke the pinned export sync-or-async agnostic. */
async function invoke(
	mod: Record<string, unknown>,
	arm: string,
	artifacts: unknown,
): Promise<unknown> {
	const fn = mod[LOADER_FN];
	assert.ok(
		typeof fn === "function",
		`${arm} NAMED RED: export '${LOADER_FN}' absent from src/data/${LOADER_REL} (lands step 5; re-anchor the LOADER_FN constant if DEV-final naming differs — recorded deviation, same pass)`,
	);
	const result = await Promise.resolve((fn as (a: unknown) => unknown)(artifacts));
	return result;
}

// ── legal trio (§B locked sets; Origin uses the exact bundled strict-schema artifact) ──
const LEGAL_TRIO = {
	distilleries: {
		version: 1,
		meta: { sources: ["FIXT compendium"] },
		distilleries: [
			{ name: "FIXT Distillery One", types: ["scotch"] },
			{ name: "FIXT Distillery Two", types: ["bourbon", "rye"] },
		],
	},
	flavorLexicon: {
		version: 1,
		meta: { sources: ["FIXT lexicon source"] },
		tags: [
			{ id: "FIXT-smoke", label: "Smoke", family: "Smoke & Earth" },
			{ id: "FIXT-caramel", label: "Caramel", family: "Sweet" },
		],
	},
	originOptions: JSON.parse(
		readFileSync(join(DATA_DIR, "../assets/data/origin-options.json"), "utf8"),
	) as unknown,
};

interface FailResult {
	ok: false;
	code?: string;
	artifact?: string;
}

// ── L1–L4 + B4 (P0) — every call wrapped: a propagated throw is an arm failure naming the escape ──

// F067 (M4): the file's arms grouped under one module subject
// (suite-level failure label; interleaved harness defs ride inside the
// describe scope; assertions byte-preserved, nothing moved).
describe("taxonomy loader happy/defect/import-surface arms (L1-L7/B4/N1/N3)", () => {
	test("L1-loader-happy: injected legal trio ⇒ { ok:true } with parsed data + version map matching fixture versions", async () => {
		const mod = await loadLoader("L1");
		let result: unknown;
		try {
			result = await invoke(mod, "L1", LEGAL_TRIO);
		} catch (e) {
			throw new Error(
				`L1 NAMED RED (contract): the loader THREW on a fully legal trio — never-throws is a pinned §D contract (${String(e).slice(0, 160)})`,
			);
		}
		const r = result as { ok?: boolean; taxonomy?: unknown; versions?: Record<string, number> };
		assert.equal(
			r.ok,
			true,
			`L1: legal trio must resolve to a typed OK result (got ${JSON.stringify(result).slice(0, 200)})`,
		);
		assert.ok(
			r.taxonomy !== undefined && r.taxonomy !== null,
			"L1: the parsed taxonomy payload must be present on ok",
		);
		assert.deepEqual(
			r.versions,
			{ distilleries: 1, flavorLexicon: 1, originOptions: 1 },
			"L1: the version map must match the trio's fixture versions (feeds D-25-4 recording)",
		);
		console.log("[L1] artifacts validated = 3/3; ok:true with parsed data + exact version map");
	});

	test("L2-defect-distilleries: planted bad shape (record missing 'types') ⇒ typed fail naming artifact 'distilleries'; NEVER throws", async () => {
		const mod = await loadLoader("L2");
		const defective = JSON.parse(JSON.stringify(LEGAL_TRIO)) as Record<string, unknown>;
		delete (defective.distilleries as { distilleries: Array<Record<string, unknown>> })
			.distilleries[0]!.types; // bad shape: required field missing
		let result: unknown;
		try {
			result = await invoke(mod, "L2", defective);
		} catch (e) {
			throw new Error(
				`L2 NAMED RED (contract): the loader THREW on a planted defect — every Zod rejection must map to a typed fail result naming the artifact (${String(e).slice(0, 160)})`,
			);
		}
		const r = result as FailResult;
		assert.equal(
			r.ok,
			false,
			"L2: a planted bad-shape defect must resolve to a typed FAIL (never ok)",
		);
		assert.equal(
			r.artifact,
			"distilleries",
			`L2: the fail result must NAME the failing artifact 'distilleries' (got '${r.artifact}')`,
		);
		console.log(
			"[L2] planted distillery defect → typed fail naming the artifact; no throw escaped",
		);
	});

	test("L3-defect-lexicon: planted missing version ⇒ typed fail naming 'flavorLexicon'; never throws", async () => {
		const mod = await loadLoader("L3");
		const defective = JSON.parse(JSON.stringify(LEGAL_TRIO)) as Record<
			string,
			Record<string, unknown>
		>;
		delete (defective.flavorLexicon as Record<string, unknown>).version;
		let result: unknown;
		try {
			result = await invoke(mod, "L3", defective);
		} catch (e) {
			throw new Error(
				`L3 NAMED RED (contract): the loader THREW on a planted defect — never-throws is pinned (§D) (${String(e).slice(0, 160)})`,
			);
		}
		const r = result as FailResult;
		assert.equal(r.ok, false, "L3: a missing-version artifact must resolve to a typed FAIL");
		assert.equal(
			r.artifact,
			"flavorLexicon",
			`L3: the fail result must NAME 'flavorLexicon' (got '${r.artifact}')`,
		);
		console.log(
			"[L3] planted lexicon version defect → typed fail naming the artifact; no throw escaped",
		);
	});

	test("L4-defect-origin: planted off-enum value (invented type key) ⇒ typed fail naming 'originOptions'; never throws", async () => {
		const mod = await loadLoader("L4");
		const defective = JSON.parse(JSON.stringify(LEGAL_TRIO)) as Record<string, unknown>;
		(defective.originOptions as { types: Record<string, unknown> }).types.whisky = {
			kind: "region",
			options: [{ name: "Anywhere" }],
		};
		let result: unknown;
		try {
			result = await invoke(mod, "L4", defective);
		} catch (e) {
			throw new Error(
				`L4 NAMED RED (contract): the loader THREW on a planted defect — never-throws is pinned (§D) (${String(e).slice(0, 160)})`,
			);
		}
		const r = result as FailResult;
		assert.equal(
			r.ok,
			false,
			"L4: an off-enum (invented type key) artifact must resolve to a typed FAIL",
		);
		assert.equal(
			r.artifact,
			"originOptions",
			`L4: the fail result must NAME 'originOptions' (got '${r.artifact}')`,
		);
		console.log(
			"[L4] planted origin deflection defect → typed fail naming the artifact; no throw escaped",
		);
	});

	test("B4-live-code-pin (§F THE shape pin): REAL loader on a planted-defect trio ⇒ fail.code === LIVE_SHAPE.code EXACT + failing artifact named (no doubles — green only when implementation matches the ratified shape)", async () => {
		const mod = await loadLoader("B4");
		const defective = JSON.parse(JSON.stringify(LEGAL_TRIO)) as Record<
			string,
			Record<string, unknown>
		>;
		delete (defective.flavorLexicon as Record<string, unknown>).version; // a real planted defect class (L3's)
		let result: unknown;
		try {
			result = await invoke(mod, "B4", defective);
		} catch (e) {
			throw new Error(
				`B4 NAMED RED (contract): the loader THREW — the live-code pin cannot hold over a throwing implementation (${String(e).slice(0, 160)})`,
			);
		}
		const r = result as FailResult;
		assert.equal(
			r.ok,
			false,
			"B4: the planted defect must fail the real loader (a green ok would mean the Zod path is bypassed)",
		);
		assert.equal(
			r.code,
			SHAPES[LIVE_SHAPE].code, // asserts against the LIVE shape only (§F); Stirling's step-10 ruling is the ONLY flip trigger — re-run this arm on a flip
			`B4 NAMED RED: live code pin broken — implementation surfaces '${r.code}' but LIVE_SHAPE='${LIVE_SHAPE}' pins ${SHAPES[LIVE_SHAPE].code} (D-25-3; if DEV-final naming diverges, re-anchor SHAPES.${LIVE_SHAPE} in live-shape-pin.ts with the deviation recorded)`,
		);
		assert.equal(
			r.artifact,
			"flavorLexicon",
			"B4: the failing artifact must be named on the live failure path",
		);
		console.log(
			`[B4] LIVE_SHAPE='${LIVE_SHAPE}' pin held over the REAL loader (code exact-match ${SHAPES[LIVE_SHAPE].code}; artifact named)`,
		);
	});

	// ── L5–L7 (step-6a expansion): multi-field + partial-validity permutations of the never-throws contract ──

	type ZodIssues = Array<{ code?: string; path?: unknown[]; message?: string }>;

	/** The direct-parse half: assert every planted defect is PRESENT in the real schema result
	 * (mutation verification — a silent no-op plant would vacuate the whole arm). Returns the
	 * confirmed-defect count for the printed counter. */
	function confirmPlanted(
		arm: string,
		issues: ZodIssues,
		plants: Array<{ label: string; match(i: ZodIssues[number]): boolean }>,
	): number {
		let confirmed = 0;
		for (const p of plants) {
			const hit = issues.some(p.match);
			assert.ok(
				hit,
				`${arm} NAMED RED (vacuity): planted defect '${p.label}' is NOT present in the direct schema result — the mutation did not land, this arm would be vacuous`,
			);
			confirmed += 1;
		}
		return confirmed;
	}

	test("L5-defect-multi-field: THREE field defects planted in ONE artifact (missing version + off-enum family + strict unknown key) ⇒ direct parse shows all three issue signatures; the loader maps them to a single typed fail naming 'flavorLexicon', never throws", async () => {
		const mod = await loadLoader("L5");
		const defective = JSON.parse(JSON.stringify(LEGAL_TRIO)) as Record<string, unknown>;
		const lex = defective.flavorLexicon as Record<string, unknown> & {
			tags: Array<Record<string, unknown>>;
		};
		delete lex.version; // plant 1: required version missing ⇒ invalid_type at path ["version"]
		lex.tags[0]!.family = "Tequila"; // plant 2: off the closed family enum ⇒ invalid_value (zod 4) at ["tags",0,"family"]
		defective.flavorLexicon = { ...lex, extra: "planted" }; // plant 3: unknown top-level key ⇒ strict() unrecognized_keys (empty path; key named in message)

		// Direct parse over the REAL public-entry schema — positive observable that all three plants landed.
		const direct = FlavorLexiconSchema.safeParse(defective.flavorLexicon);
		assert.equal(
			direct.success,
			false,
			"L5: the triple-defect lexicon must NOT parse through the strict schema",
		);
		if (!direct.success) {
			const issues = direct.error.issues as ZodIssues;
			assert.ok(
				issues.length > 0,
				"L5 (vacuity): the rejected parse reported ZERO issues — nothing to assert over",
			);
			const confirmed = confirmPlanted("L5", issues, [
				{
					label: "missing version",
					match: (i) => i.code === "invalid_type" && JSON.stringify(i.path ?? []) === '["version"]',
				},
				{
					label: "off-enum family",
					match: (i) =>
						i.code === "invalid_value" && JSON.stringify(i.path ?? []) === '["tags",0,"family"]',
				},
				{
					label: "unknown top-level key 'extra'",
					match: (i) => i.code === "unrecognized_keys" && String(i.message ?? "").includes("extra"),
				},
			]);
			console.log(
				`[L5] planted defects confirmed = ${confirmed}/3 over the real Zod result (issues seen = ${issues.length}); loader mapping next`,
			);

			let result: unknown;
			try {
				result = await invoke(mod, "L5", defective);
			} catch (e) {
				throw new Error(
					`L5 NAMED RED (contract): the loader THREW on a multi-field defect — never-throws is pinned (§D) (${String(e).slice(0, 160)})`,
				);
			}
			const r = result as FailResult;
			assert.equal(
				r.ok,
				false,
				"L5: multiple field defects in one artifact must resolve to a typed FAIL (never ok)",
			);
			assert.equal(
				r.artifact,
				"flavorLexicon",
				`L5: the fail result must NAME the multi-field-failing artifact 'flavorLexicon' (got '${r.artifact}')`,
			);
			assert.equal(
				r.code,
				SHAPES[LIVE_SHAPE].code,
				`L5: the surfaced code must be EXACTLY ${SHAPES[LIVE_SHAPE].code} under LIVE_SHAPE='${LIVE_SHAPE}' (§F pin holds over multi-field failures too)`,
			);
			console.log(
				`[L5] loader mapped all three field defects to ONE typed fail naming flavorLexicon (code ${r.code}); no throw escaped`,
			);
		} else {
			throw new Error("L5 unreachable: safeParse succeeded on the triple-defect lexicon");
		}
	});

	test("L6-defect-two-artifacts-priority: distilleries AND flavorLexicon defective simultaneously, originOptions legal ⇒ direct parses confirm BOTH artifacts reject; the loader names 'distilleries' (first in its pinned validation order) — one typed fail, never throws", async () => {
		const mod = await loadLoader("L6");
		const defective = JSON.parse(JSON.stringify(LEGAL_TRIO)) as Record<string, unknown>;
		delete (defective.distilleries as { distilleries: Array<Record<string, unknown>> })
			.distilleries[0]!.types; // bad shape in artifact 1
		delete (defective.flavorLexicon as Record<string, unknown>).version; // missing version in artifact 2

		const dDirect = DistilleriesSchema.safeParse(defective.distilleries);
		const fDirect = FlavorLexiconSchema.safeParse(defective.flavorLexicon);
		assert.equal(
			dDirect.success,
			false,
			"L6 (vacuity): the planted distilleries defect did not reject — plant did not land",
		);
		assert.equal(
			fDirect.success,
			false,
			"L6 (vacuity): the planted lexicon defect did not reject — plant did not land",
		);
		if (!dDirect.success && !fDirect.success) {
			const confirmed = confirmPlanted(
				"L6",
				[...(dDirect.error.issues as ZodIssues), ...(fDirect.error.issues as ZodIssues)],
				[
					{
						label: "distilleries record missing types",
						match: (i) =>
							i.code === "invalid_type" &&
							JSON.stringify(i.path ?? []) === '["distilleries",0,"types"]',
					},
					{
						label: "lexicon missing version",
						match: (i) =>
							i.code === "invalid_type" && JSON.stringify(i.path ?? []) === '["version"]',
					},
				],
			);
			assert.equal(
				confirmed,
				2,
				"L6 (vacuity): both artifacts must independently reject before the loader is invoked",
			);
			console.log(
				`[L6] defective artifacts confirmed = 2/3 via direct parses; originOptions legal — priority question live`,
			);

			let result: unknown;
			try {
				result = await invoke(mod, "L6", defective);
			} catch (e) {
				throw new Error(
					`L6 NAMED RED (contract): the loader THREW on two simultaneously-defective artifacts — never-throws is pinned (§D) (${String(e).slice(0, 160)})`,
				);
			}
			const r = result as FailResult;
			assert.equal(r.ok, false, "L6: two defective artifacts must resolve to a typed FAIL");
			assert.equal(
				r.artifact,
				"distilleries",
				"L6 NAMED RED check: with distilleries AND flavorLexicon both failing, the named artifact must be 'distilleries' — the loader's pinned validation order (distilleries → flavorLexicon → originOptions) makes the FIRST failing artifact win; a different answer means ordering rot or a hardcoded name",
			);
			assert.equal(
				r.code,
				SHAPES[LIVE_SHAPE].code,
				`L6: surfaced code must be EXACTLY ${SHAPES[LIVE_SHAPE].code} under LIVE_SHAPE='${LIVE_SHAPE}'`,
			);
			console.log(
				`[L6] partial validity (2 of 3 defective): named artifact 'distilleries' per validation order; single typed fail, no throw escaped`,
			);
		} else {
			throw new Error("L6 unreachable: a direct parse unexpectedly succeeded");
		}
	});

	test("L7-defect-two-artifacts-middle: flavorLexicon AND originOptions defective simultaneously, distilleries legal ⇒ lexicon rejection confirmed by direct parse + the origin plant verified by read-back; the loader names 'flavorLexicon' (middle of the order wins over third — refutes a hardcoded first artifact), never throws", async () => {
		const mod = await loadLoader("L7");
		const defective = JSON.parse(JSON.stringify(LEGAL_TRIO)) as Record<string, unknown>;
		delete (defective.flavorLexicon as Record<string, unknown>).version; // plant 1: missing version in artifact 2
		(defective.originOptions as { types: Record<string, unknown> }).types.whisky = {
			kind: "region",
			options: [{ name: "Anywhere" }],
		}; // plant 2: invented type key in artifact 3

		const fDirect = FlavorLexiconSchema.safeParse(defective.flavorLexicon);
		assert.equal(
			fDirect.success,
			false,
			"L7 (vacuity): the planted lexicon defect did not reject — plant did not land",
		);
		if (!fDirect.success) {
			const origin = defective.originOptions as {
				version?: unknown;
				types: Record<string, unknown>;
			};
			const originVersionOk =
				typeof origin.version === "number" &&
				Number.isInteger(origin.version) &&
				origin.version >= 1;
			assert.ok(
				"whisky" in origin.types && originVersionOk,
				"L7 NAMED RED (vacuity): the planted invented type key 'whisky' is not present with a still-valid integer version ≥ 1 — the origin plant did not land",
			);
			const confirmed = confirmPlanted("L7", fDirect.error.issues as ZodIssues, [
				{
					label: "lexicon missing version",
					match: (i) => i.code === "invalid_type" && JSON.stringify(i.path ?? []) === '["version"]',
				},
			]);
			assert.equal(
				confirmed,
				1,
				"L7 (vacuity): the lexicon rejection must be present before the loader is invoked",
			);
			console.log(
				"[L7] defective artifacts confirmed = 2/3 (lexicon via direct parse; origin plant by read-back); distilleries legal — middle-of-order question live",
			);

			let result: unknown;
			try {
				result = await invoke(mod, "L7", defective);
			} catch (e) {
				throw new Error(
					`L7 NAMED RED (contract): the loader THREW on two simultaneously-defective artifacts — never-throws is pinned (§D) (${String(e).slice(0, 160)})`,
				);
			}
			const r = result as FailResult;
			assert.equal(
				r.ok,
				false,
				"L7: flavorLexicon + originOptions defective must resolve to a typed FAIL",
			);
			assert.equal(
				r.artifact,
				"flavorLexicon",
				"L7 NAMED RED check: with distilleries LEGAL and both later artifacts failing, the named artifact must be 'flavorLexicon' — if the loader hardcoded its first artifact or skipped past the middle stage, this arm catches it (the L6 twin already pins earliest-of-two; together they pin the whole order)",
			);
			assert.equal(
				r.code,
				SHAPES[LIVE_SHAPE].code,
				`L7: surfaced code must be EXACTLY ${SHAPES[LIVE_SHAPE].code} under LIVE_SHAPE='${LIVE_SHAPE}'`,
			);
			console.log(
				`[L7] partial validity (middle + third defective): named artifact 'flavorLexicon'; single typed fail, no throw escaped`,
			);
		} else {
			throw new Error("L7 unreachable: the direct lexicon parse unexpectedly succeeded");
		}
	});

	// ── N1/N3 boundary arms (three-guarded; N2 lives beside the artifacts in assets/data/) ──

	const NETWORK_NEEDLES = [
		"fetch(",
		"new XMLHttpRequest",
		"WebSocket",
		"axios",
		"undici",
		"cross-fetch",
		"node:http",
		"node:https",
		"node:net",
		"node:dgram",
	];

	test("N1-loader-import-surface (three-guarded): loader + its transitive workspace import closure scanned for network-capable specifiers/callsites ⇒ ZERO matches", () => {
		const loaderPath = join(DATA_DIR, LOADER_REL);
		if (!existsSync(loaderPath)) {
			throw new Error(
				`N1 NAMED RED: src/data/${LOADER_REL} ABSENT — the scan's haystack cannot be proven non-empty (lands step 5; no-false-green #2: an empty target is a red, never a pass)`,
			);
		}
		const loaderText = readFileSync(loaderPath, "utf8");
		assert.ok(
			loaderText.length > 0,
			`N1: loader file is ZERO BYTES — vacuous haystack (no-false-green #2)`,
		);
		// closure: every quoted RELATIVE specifier in the loader source (static from / dynamic
		// import( / side-effect — all quote their path); resolved with or without a .ts suffix;
		// missing targets are skipped, not errors. An extension-less network helper could NOT
		// hide from this scan (both spellings resolve).
		const specifiers = [
			...new Set([...loaderText.matchAll(/["'](\.[^"']+)["']/g)].map((m) => m[1] ?? "")),
		];
		const closureFiles = new Map<string, string>();
		closureFiles.set(loaderPath, loaderText);
		for (const spec of specifiers) {
			for (const candidate of [
				join(dirname(loaderPath), spec),
				join(dirname(loaderPath), `${spec}.ts`),
			]) {
				if (existsSync(candidate) && !closureFiles.has(candidate))
					closureFiles.set(candidate, readFileSync(candidate, "utf8"));
			}
		}
		assert.ok(
			closureFiles.size > 0,
			"N1: closure resolved to ZERO files — vacuous scan (no-false-green #2)",
		);
		let hits = 0;
		for (const [file, text] of closureFiles) {
			for (const needle of NETWORK_NEEDLES) {
				if (text.includes(needle)) {
					hits += 1;
					assert.fail(
						`N1: network-capable construct '${needle}' found in ${file} — AD-1 offline-always is structural over the loader graph`,
					);
				}
			}
		}
		console.log(
			`[N1] closure modules scanned = ${closureFiles.size}; bytes = ${[...closureFiles.values()].reduce((n, t) => n + t.length, 0)}; network-capable matches = ${hits}`,
		);
	});

	test("N3-public-entry-only (three-guarded): the loader's validation import specifiers == EXACTLY the package root (no subpath deep-imports; count ≥ 1)", () => {
		const loaderPath = join(DATA_DIR, LOADER_REL);
		if (!existsSync(loaderPath)) {
			throw new Error(
				`N3 NAMED RED: src/data/${LOADER_REL} ABSENT — import-surface proof cannot run (lands step 5)`,
			);
		}
		const text = readFileSync(loaderPath, "utf8");
		assert.ok(
			text.length > 0,
			"N3: loader file is ZERO BYTES — vacuous haystack (no-false-green #2)",
		);
		const specs = [
			...text.matchAll(/(?:from\s+|import\()\s*["'](@forgetfuldrinker\/validation[^"']*)["']/g),
		].map((m) => m[1] ?? "");
		assert.ok(
			specs.length > 0,
			"N3: the loader carries NO import of @forgetfuldrinker/validation — §D pins validation THROUGH THE PUBLIC ENTRY; zero imports is a contract violation (not a vacuous pass)",
		);
		const subpaths = specs.filter((s) => s !== "@forgetfuldrinker/validation");
		assert.deepEqual(
			subpaths,
			[],
			`N3: deep-import specifiers into the package internals found (AD-2 public-entry boundary broken): ${JSON.stringify(subpaths)} — use the entry, not src/…`,
		);
		console.log(
			`[N3] validation import specifiers seen = ${specs.length}; all == package root; subpath deep-imports = 0`,
		);
	});
});
