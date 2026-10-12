import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
	FAMILIES_7,
	LEGAL_DISTILLERIES,
	LEGAL_LEXICON,
	LEGAL_ORIGINS,
	namedEntry,
	optionNames,
	PRESELECT_MAP,
	RUM_COUNTRIES,
	requireExport,
	SCOTCH_REGIONS,
	STARTER_10,
	STYLE_TRIO,
	setEq,
	TYPE_KEYS_TEN,
} from "./taxonomy-fixtures.ts";

/* H5/F028 + M4/F094 lineages:
 * - H5/F028: this file previously carried S1-S16 (1157 lines). The S9-S16
 *   mutation-acceptance matrix now lives in `taxonomy-mutations.test.ts`
 *   (same directory); the shared fixtures/loaders live in
 *   `taxonomy-fixtures.ts` (non-test helper). Filesystem-relative imports
 *   are unchanged (`./index.ts` via the helper).
 * - M4/F094: the S-tests are grouped under the suite subject below.
 */

// ATDD Story 2.5 — AC1 Then (S family, schema-validation; test-design-story-2-5.md
// §B locked sets + §C API pin-down; Coverage Plan S1–S8). The package's FIRST real
// content lands here in step 5 (DEV implements to these contracts); this suite is
// the red-phase scaffold.
// NAMED RED at baseline (binding, design Testability #1): the taxonomy modules are
// ABSENT from the public entry AND `zod` is NOT declared in packages/validation —
// D-25-1 lands step 5. Every arm below therefore fails with a named resolution/
// absence error (ERR_MODULE_NOT_FOUND for 'zod' once DEV's modules import it, or an
// absent-export message today) — the honest red, never a config crash, and NEVER a
// skip-green (no-false-green #1). If DEV finalizes different export names than the
// §C proposal, re-anchor these imports in the same pass with the deviation recorded
// (2.4 assumption-3 pattern; design Testability #1 mitigation).
// Closedness is proven NEGATIVE as well as positively: every locked-set arm asserts
// set equality in BOTH directions and its mutation fixtures MUST be rejected by the
// schemas themselves (R-002 — closedness is a schema property, not a fixture hope).

function mutationLexicon(overrides: { id?: string; label?: string; family?: unknown }) {
	return {
		...LEGAL_LEXICON,
		tags: [{ id: "FIXT-caramel", label: "Caramel", ...overrides }],
	};
}

describe("taxonomy pinned artifact exactness (§B locked sets + §C surface, S1-S8)", () => {
	test("S1-starter-exact: FLAVOR_STARTER_10 == §B ten labels exactly (both directions) + a legal lexicon parses green", async () => {
		const mod = await namedEntry();
		requireExport(mod, "FLAVOR_STARTER_10", "S1");
		setEq(mod.FLAVOR_STARTER_10 as readonly string[], STARTER_10, "S1 FLAVOR_STARTER_10");
		console.log(
			`[S1] starter labels checked: ${mod.FLAVOR_STARTER_10.length}/10 (set equality both directions)`,
		);
		requireExport(mod, "FlavorLexiconSchema", "S1");
		const parsed = mod.FlavorLexiconSchema.parse(LEGAL_LEXICON);
		assert.ok(
			parsed !== undefined && parsed !== null,
			"S1: legal lexicon parses to a non-empty value",
		);
	});

	test("S2-family-closed: FLAVOR_FAMILIES == §B seven exactly; schema REJECTS all four mutation fixtures", async () => {
		const mod = await namedEntry();
		requireExport(mod, "FLAVOR_FAMILIES", "S2");
		setEq(mod.FLAVOR_FAMILIES as readonly string[], FAMILIES_7, "S2 FLAVOR_FAMILIES");
		requireExport(mod, "FlavorLexiconSchema", "S2");
		const mutations = [
			{
				label: "8th invented family",
				lex: mutationLexicon({ id: "FIXT-x1", label: "X1", family: "Umami" }),
			},
			{ label: "renamed pinned family", lex: mutationLexicon({ family: "Sugary" }) },
			{ label: "tag with two families", lex: mutationLexicon({ family: ["Sweet", "Fruit"] }) },
			// No family key is added: absence stays distinct from family: undefined.
			{ label: "tag with zero families", lex: mutationLexicon({}) },
		];
		for (const m of mutations) {
			const r = mod.FlavorLexiconSchema.safeParse(m.lex);
			assert.equal(
				r.success,
				false,
				`S2: schema ACCEPTED the ${m.label} fixture — closedness is a schema property (R-002)`,
			);
		}
		console.log(
			`[S2] families pinned: 7/7; mutation fixtures rejected: ${mutations.length}/${mutations.length}`,
		);
	});

	test("S3-type-keys-exact: SPIRIT_TYPE_KEYS == ten exactly; origin-options missing-key AND invented 11th-key mutations REJECTED", async () => {
		const mod = await namedEntry();
		requireExport(mod, "SPIRIT_TYPE_KEYS", "S3");
		setEq(mod.SPIRIT_TYPE_KEYS as readonly string[], TYPE_KEYS_TEN, "S3 SPIRIT_TYPE_KEYS");
		requireExport(mod, "OriginOptionsSchema", "S3");
		const missingKey = JSON.parse(JSON.stringify(LEGAL_ORIGINS));
		delete missingKey.types.irish;
		assert.equal(
			mod.OriginOptionsSchema.safeParse(missingKey).success,
			false,
			"S3: schema ACCEPTED origin-options with a MISSING pinned key (irish) — closedness broken",
		);
		const inventedKey = JSON.parse(JSON.stringify(LEGAL_ORIGINS));
		inventedKey.types.whisky = { kind: "region", options: [{ name: "Anywhere" }] };
		assert.equal(
			mod.OriginOptionsSchema.safeParse(inventedKey).success,
			false,
			"S3: schema ACCEPTED an INVENTED 11th type key (whisky) — closedness broken (R-002)",
		);
		console.log(
			`[S3] type keys pinned: ${mod.SPIRIT_TYPE_KEYS.length}/10; closedness mutations rejected: 2/2`,
		);
	});

	test("S4-scotch-regions: scotch kind 'region' + options == six pinned regions exactly; invented/missing region REJECTED", async () => {
		const mod = await namedEntry();
		requireExport(mod, "SCOTCH_REGIONS", "S4");
		setEq(mod.SCOTCH_REGIONS as readonly string[], SCOTCH_REGIONS, "S4 SCOTCH_REGIONS");
		requireExport(mod, "OriginOptionsSchema", "S4");
		const scotch = LEGAL_ORIGINS.types.scotch; // literal-typed key access (no Record cast — defined by construction)
		assert.equal(scotch.kind, "region", "S4: scotch origin kind must be 'region' (§B)");
		const inventedRegion = JSON.parse(JSON.stringify(LEGAL_ORIGINS));
		inventedRegion.types.scotch.options.push({ name: "Aberdeen" });
		assert.equal(
			mod.OriginOptionsSchema.safeParse(inventedRegion).success,
			false,
			"S4: schema ACCEPTED an invented scotch region (Aberdeen) — closedness broken",
		);
		const missingRegion = JSON.parse(JSON.stringify(LEGAL_ORIGINS));
		missingRegion.types.scotch.options = SCOTCH_REGIONS.filter((r) => r !== "Islay").map(
			(name) => ({
				name,
			}),
		);
		assert.equal(
			mod.OriginOptionsSchema.safeParse(missingRegion).success,
			false,
			"S4: schema ACCEPTED scotch options with a MISSING pinned region (Islay dropped) — closedness broken",
		);
		console.log(`[S4] scotch regions pinned: 6/6; kind=region held; mutations rejected: 2/2`);
	});

	test("S5-style-trio-verbatim: bourbon/rye/americian_single_malt each kind 'style' with options EXACTLY the founder-ruled trio; a state-name mutation REJECTED", async () => {
		const mod = await namedEntry();
		requireExport(mod, "STYLE_TRIO", "S5");
		setEq(mod.STYLE_TRIO as readonly string[], STYLE_TRIO, "S5 STYLE_TRIO");
		requireExport(mod, "OriginOptionsSchema", "S5");
		const types = LEGAL_ORIGINS.types; // literal-typed: each key is defined by construction (no Record cast)
		for (const key of ["bourbon", "rye", "american_single_malt"] as const) {
			const t = types[key];
			assert.equal(
				t.kind,
				"style",
				`S5: ${key} kind must be 'style' (verbatim founder ruling 2026-08-02 — a style picker)`,
			);
			setEq(optionNames(t), STYLE_TRIO, `S5 ${key} options`);
		}
		const stateMutation = JSON.parse(JSON.stringify(LEGAL_ORIGINS));
		stateMutation.types.bourbon.options.push({ name: "Kentucky" });
		assert.equal(
			mod.OriginOptionsSchema.safeParse(stateMutation).success,
			false,
			"S5: schema ACCEPTED a STATE-NAME option (Kentucky) — the founder-ruled style trio is not closed",
		);
		console.log(
			"[S5] trio pinned 3/3 across the three malt-family types; state-name mutation rejected: 1/1",
		);
	});

	test("S6-rum-set: six pinned countries + Other exactly, 'Agricole' present as a style-kind chip; missing/extra/invented mutations REJECTED", async () => {
		const mod = await namedEntry();
		requireExport(mod, "RUM_ORIGINS", "S6");
		const rumPinnedNames = RUM_COUNTRIES.slice(0, 6);
		setEq(
			mod.RUM_ORIGINS.map((r) => r.name),
			rumPinnedNames.concat(["Other", "Agricole"]),
			"S6 RUM_ORIGINS (six countries + Other + Agricole chip)",
		);
		requireExport(mod, "OriginOptionsSchema", "S6");
		const rum = LEGAL_ORIGINS.types.rum as { options: Array<{ name?: string; kind?: string }> };
		assert.ok(
			rum.options.some((o) => o.name === "Agricole" && o.kind === "style"),
			"S6: the 'Agricole' chip must be a style-kind entry in the rum set (glossary verbatim)",
		);
		const missingOther = JSON.parse(JSON.stringify(LEGAL_ORIGINS));
		missingOther.types.rum.options = (
			missingOther.types.rum.options as Array<{ name?: string }>
		).filter((o) => o.name !== "Other");
		assert.equal(
			mod.OriginOptionsSchema.safeParse(missingOther).success,
			false,
			"S6: schema ACCEPTED rum options with 'Other' missing — closedness broken",
		);
		const invented = JSON.parse(JSON.stringify(LEGAL_ORIGINS));
		invented.types.rum.options.push({ name: "Cuba" });
		assert.equal(
			mod.OriginOptionsSchema.safeParse(invented).success,
			false,
			"S6: schema ACCEPTED an invented rum origin (Cuba) — closedness broken",
		);
		const missingAgricole = JSON.parse(JSON.stringify(LEGAL_ORIGINS));
		missingAgricole.types.rum.options = (
			missingAgricole.types.rum.options as Array<{ name?: string }>
		).filter((o) => o.name !== "Agricole");
		assert.equal(
			mod.OriginOptionsSchema.safeParse(missingAgricole).success,
			false,
			"S6: schema ACCEPTED rum options with the 'Agricole' chip missing — closedness broken",
		);
		console.log("[S6] rum set pinned (7 names incl. Other + Agricole); mutations rejected: 3/3");
	});

	test("S7-preselect-map: PRESELECT_MAP == EXACTLY {irish→Ireland, japanese→Japan, canadian→Canada}; wrong-country mutation REJECTED", async () => {
		const mod = await namedEntry();
		requireExport(mod, "PRESELECT_MAP", "S7");
		assert.deepEqual(
			Object.fromEntries(Object.entries(mod.PRESELECT_MAP).sort()),
			PRESELECT_MAP,
			"S7: PRESELECT_MAP must be EXACTLY the three pinned pairs — no other type key carries a preselection (any extra = named red)",
		);
		requireExport(mod, "OriginOptionsSchema", "S7");
		const wrongCountry = JSON.parse(JSON.stringify(LEGAL_ORIGINS));
		wrongCountry.types.irish.options = [{ name: "France" }, { name: "Other" }];
		assert.equal(
			mod.OriginOptionsSchema.safeParse(wrongCountry).success,
			false,
			"S7: schema ACCEPTED a WRONG-COUNTRY preselection (irish options lack Ireland) — the pinned mapping is not enforced",
		);
		console.log("[S7] preselect pairs pinned: 3/3 exact; wrong-country mutation rejected: 1/1");
	});

	test("S8-version-required-matrix: per-artifact schema × {missing · '1' · 1.5 · null · <1} ⇒ rejected; legal version 1 passes", async () => {
		const mod = await namedEntry();
		requireExport(mod, "FlavorLexiconSchema", "S8");
		requireExport(mod, "OriginOptionsSchema", "S8");
		requireExport(mod, "DistilleriesSchema", "S8");
		const artifacts: Array<[string, object, { safeParse(v: unknown): { success: boolean } }]> = [
			["flavorLexicon", LEGAL_LEXICON, mod.FlavorLexiconSchema],
			["originOptions", LEGAL_ORIGINS, mod.OriginOptionsSchema],
			["distilleries", LEGAL_DISTILLERIES, mod.DistilleriesSchema],
		];
		let checked = 0;
		for (const [name, legal, schema] of artifacts) {
			const badVersions: Record<string, unknown> = {
				missing: "delete",
				string: '"1"',
				float: "1.5",
				null: "null",
				belowOne: "0",
			} as never;
			for (const [label, spec] of Object.entries(badVersions)) {
				const mutated = JSON.parse(JSON.stringify(legal));
				if (spec === "delete") delete mutated.version;
				else if (spec === '"1"') mutated.version = "1";
				else if (spec === "1.5") mutated.version = 1.5;
				else if (spec === "null") mutated.version = null;
				else if (spec === "0") mutated.version = 0;
				checked += 1;
				assert.equal(
					schema.safeParse(mutated).success,
					false,
					`S8: ${name} schema ACCEPTED version case '${label}' — integer ≥1 not enforced`,
				);
			}
			checked += 1;
			assert.equal(
				schema.safeParse(legal).success,
				true,
				`S8: ${name} legal fixture with version 1 must parse green`,
			);
		}
		console.log(
			`[S8] version matrix cases checked = ${checked} (3 artifacts × {5 reject classes + 1 legal pass}) — all rejects held`,
		);
	});

	// ── S9–S12 (A1, P0; Coverage Plan A1 rows — identifier-uniqueness closure per design Addendum A1) ──
	// Baseline semantics at this step-4 RE-ENTRY (design §A1-6, binding): the original interleave
	// contract was satisfied in the first step-4 run; these arms join an ALREADY-implemented story ⇒
	// S9/S10/S11 are RED here for BEHAVIORAL reasons — the planted dups parse GREEN under the pre-fix
	// schemas (the gap live-proven across all seven dup fixtures in §A1-3); each red names its A1-pinned
	// rejection shape + the closure point that lands it at step 5. S12 is a GREEN drift guard
	// (preselectEntry's inline Set check already rejects dups — §A1-3 GUARD-HOLDS ×3): it exists to make
	// step-5's shared-helper consolidation provably behavior-preserving for the family's one existing dup check.

	/** A1 §A1-3 verified mechanic (zod@3.25.76, binding on step 4/5 — NOT re-derived here): a failing
	 * `.refine` surfaces as an issue with `code:"custom"` at the full field chain of the refined field;
	 * message wording is DEV-final within "names the duplicated identifier for this site". */
});
