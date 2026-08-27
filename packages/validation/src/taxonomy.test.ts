import assert from "node:assert/strict";
import { test } from "node:test";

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

/** §C proposed public surface (names DEV-final within these semantics; re-anchor clause above). */
interface RumOriginEntry {
	name: string;
	kind?: "style"; // the 'Agricole' chip is a style-kind entry (§B)
}

interface TaxonomySurface {
	SPIRIT_TYPE_KEYS: readonly string[];
	FLAVOR_STARTER_10: readonly string[];
	FLAVOR_FAMILIES: readonly string[];
	SCOTCH_REGIONS: readonly string[];
	STYLE_TRIO: readonly string[];
	RUM_ORIGINS: Array<RumOriginEntry>;
	PRESELECT_MAP: Record<string, string>;
	FlavorLexiconSchema: { parse(v: unknown): unknown; safeParse(v: unknown): { success: boolean } };
	OriginOptionsSchema: { parse(v: unknown): unknown; safeParse(v: unknown): { success: boolean } };
	DistilleriesSchema: { parse(v: unknown): unknown; safeParse(v: unknown): { success: boolean } };
}

const load = () => import("./index.ts");

/** Load the public entry, turning resolution failures into NAMED reds (design Testability #1). */
async function namedEntry(): Promise<TaxonomySurface> {
	try {
		return (await load()) as unknown as TaxonomySurface;
	} catch (e) {
		const err = e as NodeJS.ErrnoException & { code?: string };
		throw new Error(
			`NAMED RED: validation public entry failed to resolve — ${err.code ?? ""} ${(err.message ?? String(e)).slice(0, 160)} ` +
				`(zod is undeclared in packages/validation until D-25-1 lands step 5; the taxonomy modules are absent at baseline)`,
		);
	}
}

/** Fail a single arm with its named reason instead of crashing on an undefined export. */
function requireExport(mod: TaxonomySurface, name: keyof TaxonomySurface, arm: string): unknown {
	const value = mod[name];
	assert.ok(
		value !== undefined,
		`${arm} NAMED RED: export '${name}' absent from the validation public entry — taxonomy modules land step 5 (zod undeclared until D-25-1)`,
	);
	return value;
}

// ── §B locked sets (FROZEN verbatim from spec §Locked taxonomy sets — fixture source of truth) ──

const STARTER_10 = [
	"Smoke",
	"Vanilla",
	"Caramel",
	"Honey",
	"Citrus",
	"Apple & Pear",
	"Tropical Fruit",
	"Dried Fruit",
	"Spice",
	"Oak",
];

const FAMILIES_7 = [
	"Sweet",
	"Fruit",
	"Spice & Herbal",
	"Floral & Green",
	"Smoke & Earth",
	"Aged & Woody",
	"Grain",
];

const TYPE_KEYS_TEN = [
	"scotch",
	"bourbon",
	"rye",
	"rum",
	"irish",
	"other",
	"american_single_malt",
	"japanese",
	"canadian",
	"world_whisky",
];

const SCOTCH_REGIONS = ["Islay", "Speyside", "Highlands", "Lowlands", "Campbeltown", "Islands"];

const STYLE_TRIO = ["bourbon", "rye", "Tennessee"];

const RUM_COUNTRIES = [
	"Jamaica",
	"Barbados",
	"Guyana",
	"Martinique",
	"Venezuela",
	"Panama",
	"Other",
];

const PRESELECT_MAP: Record<string, string> = {
	irish: "Ireland",
	japanese: "Japan",
	canadian: "Canada",
};

// ── self-contained legal fixtures (fictional; schema-legality only — content is OQ-5 DEV-curated) ──
// Wire-shape assumption (DEV-final within §B semantics; re-anchor in one place if it diverges):
//   lexicon:    { version, tags: [{ id, label, family }] }            (each tag EXACTLY ONE family)
//   origins:    { version, types: { <key>: { kind, options: [...] , preselected?, freeText? } } }
//   distilleries:{ version, distilleries: [{ name, types: [<keys>] }] }

const LEGAL_LEXICON = {
	version: 1,
	tags: [
		{ id: "FIXT-smoke", label: "Smoke", family: "Smoke & Earth" },
		{ id: "FIXT-vanilla", label: "Vanilla", family: "Aged & Woody" },
		{ id: "FIXT-caramel", label: "Caramel", family: "Sweet" },
		{ id: "FIXT-honey", label: "Honey", family: "Sweet" },
		{ id: "FIXT-citrus", label: "Citrus", family: "Fruit" },
		{ id: "FIXT-apple-pear", label: "Apple & Pear", family: "Fruit" },
		{ id: "FIXT-tropical", label: "Tropical Fruit", family: "Fruit" },
		{ id: "FIXT-dried", label: "Dried Fruit", family: "Fruit" },
		{ id: "FIXT-spice", label: "Spice", family: "Spice & Herbal" },
		{ id: "FIXT-oak", label: "Oak", family: "Aged & Woody" },
		// non-starter members (OQ-5 class) — keep every one of the seven families ≥2 in a legal corpus:
		{ id: "FIXT-coriander", label: "Coriander", family: "Spice & Herbal" },
		{ id: "FIXT-lavender", label: "Lavender", family: "Floral & Green" },
		{ id: "FIXT-mint", label: "Mint", family: "Floral & Green" },
		{ id: "FIXT-peat", label: "Peat", family: "Smoke & Earth" },
		{ id: "FIXT-barley", label: "Barley", family: "Grain" },
	],
};

const LEGAL_ORIGINS = {
	version: 1,
	types: {
		scotch: { kind: "region", options: SCOTCH_REGIONS.map((name) => ({ name })) },
		bourbon: { kind: "style", options: STYLE_TRIO.map((name) => ({ name })) },
		rye: { kind: "style", options: STYLE_TRIO.map((name) => ({ name })) },
		american_single_malt: { kind: "style", options: STYLE_TRIO.map((name) => ({ name })) },
		rum: {
			kind: "country",
			options: [
				...RUM_COUNTRIES.filter((n) => n !== "Other").map((name) => ({ name })),
				{ name: "Agricole", kind: "style" as const },
				{ name: "Other" },
			],
		},
		irish: {
			kind: "country",
			options: [{ name: "Ireland" }, { name: "Scotland" }, { name: "Other" }],
		},
		japanese: {
			kind: "country",
			options: [{ name: "Japan" }, { name: "Taiwan" }, { name: "Other" }],
		},
		canadian: {
			kind: "country",
			options: [{ name: "Canada" }, { name: "United States" }, { name: "Other" }],
		},
		world_whisky: { kind: "free", freeText: true, options: [] },
		other: { kind: "free", freeText: true, options: [] },
	},
};

const LEGAL_DISTILLERIES = {
	version: 1,
	distilleries: [
		{ name: "FIXT Distillery One", types: ["scotch"] },
		{ name: "FIXT Distillery Two", types: ["bourbon", "rye"] },
		{ name: "FIXT Distillery Three", types: ["rum", "other"] },
	],
};

const setEq = (actual: readonly string[], pinned: readonly string[], label: string) => {
	const missing = pinned.filter((p) => !actual.includes(p));
	const extra = actual.filter((a) => !pinned.includes(a));
	assert.equal(
		actual.length,
		pinned.length,
		`${label}: cardinality ${actual.length} ≠ pinned ${pinned.length}`,
	);
	assert.deepEqual(missing, [], `${label}: missing locked members: ${JSON.stringify(missing)}`);
	assert.deepEqual(
		extra,
		[],
		`${label}: invented/unlocked members (closedness broken): ${JSON.stringify(extra)}`,
	);
};

const optionNames = (t: { options?: Array<{ name?: string }> }): string[] =>
	(t.options ?? []).map((o) => o.name).filter((n): n is string => typeof n === "string");

// ── S1–S8 (P0, L1 node; Coverage Plan red-state column = NAMED module/dep absence at baseline) ──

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
			lex: { ...LEGAL_LEXICON, tags: [{ id: "FIXT-x1", label: "X1", family: "Umami" }] },
		},
		{
			label: "renamed pinned family",
			lex: { ...LEGAL_LEXICON, tags: [{ id: "FIXT-caramel", label: "Caramel", family: "Sugary" }] },
		},
		{
			label: "tag with two families",
			lex: {
				...LEGAL_LEXICON,
				tags: [{ id: "FIXT-caramel", label: "Caramel", family: ["Sweet", "Fruit"] }],
			},
		},
		{
			label: "tag with zero families",
			lex: { ...LEGAL_LEXICON, tags: [{ id: "FIXT-caramel", label: "Caramel" }] },
		},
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
	missingRegion.types.scotch.options = SCOTCH_REGIONS.filter((r) => r !== "Islay").map((name) => ({
		name,
	}));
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
type SafeParseOutcome =
	| { success: true }
	| { success: false; error: { issues: Array<{ code?: string; path?: PropertyKey[] }> } };

/** Assert A1's pinned rejection shape for a uniqueness closure point: REJECTED with ≥1 issue
 * `code:"custom"` at EXACTLY the named field chain. */
function assertCustomReject(
	arm: string,
	r: unknown,
	path: readonly string[],
	whatWasAccepted: string,
): void {
	const res = r as SafeParseOutcome;
	if (res.success) {
		assert.fail(
			`${arm}: schema ACCEPTED ${whatWasAccepted} — identifier-uniqueness closure (A1 ruling) is NOT enforced at path [${path.join(", ")}]; expected a rejection carrying an issue code:"custom" there (§A1-3 verified mechanic; live gap pre-fix)`,
		);
	}
	const wanted = JSON.stringify(path);
	const hits = res.error.issues.filter(
		(i) => i.code === "custom" && JSON.stringify(i.path ?? []) === wanted,
	);
	assert.ok(
		hits.length >= 1,
		`${arm}: rejected but NO issue with code:"custom" at path [${path.join(", ")}] — failure shape diverges from A1's pinned contract; issues seen: ${JSON.stringify(res.error.issues.map((i) => ({ code: i.code, path: i.path })))}`,
	);
}

test("S9-dup-tag-id-rejected (A1): lexicon with one planted duplicate tag id ⇒ REJECT code:'custom' @['tags']; the de-duplicated sibling parses GREEN in the same arm — attribution by green-sibling control", async () => {
	const mod = await namedEntry();
	requireExport(mod, "FlavorLexiconSchema", "S9");
	// Planted: one verbatim duplicate of an existing tag (id 'FIXT-smoke' ×2; every other entry legal).
	const dup = JSON.parse(JSON.stringify(LEGAL_LEXICON));
	dup.tags.push({ ...dup.tags[0] });
	assert.equal(
		dup.tags.length,
		LEGAL_LEXICON.tags.length + 1,
		"S9: planting failed — the dup fixture must be exactly one entry longer than its de-duplicated sibling (vacuity guard)",
	);
	// Control (no-false-green #3 · L5 pattern): the rejection matcher must DISCRIMINATE — it fires on an ACCEPTED result.
	// Probe B2 proved this arm otherwise passes VACUOUSLY over a live pre-A1 defect ("fixtures run = 2" stays printed);
	// if this assertion is ever neutralized, THIS line reds loudly instead of the lane going silently green.
	assert.throws(
		() =>
			assertCustomReject("S9-control", { success: true }, ["tags"], "an ACCEPTED control result"),
		/ACCEPTED/,
		"S9 control: assertCustomReject did NOT fire on an accepted parse result — rejection matcher neutralized/corrupted (no-false-green #2); the arm below would pass vacuously over a live defect",
	);
	const r = mod.FlavorLexiconSchema.safeParse(dup);
	assertCustomReject(
		"S9",
		r,
		["tags"],
		`a lexicon whose tags carry a duplicated id '${dup.tags[0].id}' (CP-1 lands step 5)`,
	);
	// De-duplicated sibling (= the legal base itself) parses GREEN in the same arm — any red is attributable
	// to the planted dup, not fixture malformation.
	assert.equal(
		mod.FlavorLexiconSchema.safeParse(LEGAL_LEXICON).success,
		true,
		"S9: the de-duplicated sibling (all ids unique) must parse GREEN — a red here is fixture malformation or over-rejection, not the closure defect",
	);
	console.log("[S9] fixtures run = 2 (planted-dup REJECTED at ['tags'] · de-dup sibling GREEN)");
});

test("S10-dup-distillery-name-rejected (A1): distilleries with one planted duplicate name across two otherwise-legal records ⇒ REJECT code:'custom' @['distilleries']; the de-duplicated sibling parses GREEN in the same arm", async () => {
	const mod = await namedEntry();
	requireExport(mod, "DistilleriesSchema", "S10");
	// Planted: one verbatim duplicate record (name 'FIXT Distillery One' ×2; both copies individually legal).
	const dup = JSON.parse(JSON.stringify(LEGAL_DISTILLERIES));
	dup.distilleries.push({ ...dup.distilleries[0] });
	assert.equal(
		dup.distilleries.length,
		LEGAL_DISTILLERIES.distilleries.length + 1,
		"S10: planting failed — the dup fixture must be exactly one record longer than its de-duplicated sibling (vacuity guard)",
	);
	// Control (no-false-green #3 · L5 pattern): the rejection matcher must DISCRIMINATE — it fires on an ACCEPTED result.
	// Probe B2 proved this arm otherwise passes VACUOUSLY over a live pre-A1 defect; if neutralized, THIS line reds loudly instead.
	assert.throws(
		() =>
			assertCustomReject(
				"S10-control",
				{ success: true },
				["distilleries"],
				"an ACCEPTED control result",
			),
		/ACCEPTED/,
		"S10 control: assertCustomReject did NOT fire on an accepted parse result — rejection matcher neutralized/corrupted (no-false-green #2); the arm below would pass vacuously over a live defect",
	);
	const r = mod.DistilleriesSchema.safeParse(dup);
	assertCustomReject(
		"S10",
		r,
		["distilleries"],
		`a distilleries corpus carrying a duplicated name '${dup.distilleries[0].name}' across two otherwise-legal records (CP-2 lands step 5)`,
	);
	assert.equal(
		mod.DistilleriesSchema.safeParse(LEGAL_DISTILLERIES).success,
		true,
		"S10: the de-duplicated sibling (all names unique) must parse GREEN — a red here is fixture malformation or over-rejection, not the closure defect",
	);
	console.log(
		"[S10] fixtures run = 2 (planted-dup REJECTED at ['distilleries'] · de-dup sibling GREEN)",
	);
});

test("S11-dup-option-names-rejected (A1): parameterized over ALL FIVE closed option-array sites — a shipped-v1-base clone with one real entry duplicated verbatim ⇒ REJECT code:'custom' @['types',<type>,'options']; the de-duplicated base (= shipped v1 bytes) parses GREEN in the same arm", async () => {
	const mod = await namedEntry();
	requireExport(mod, "OriginOptionsSchema", "S11");
	// LEGAL_ORIGINS is this suite's clone of the shipped-v1 option sets (§B pins: scotch six regions ·
	// style trio verbatim ×3 · rum eight names incl. Other + the Agricole chip — proven exact by S4/S5/S6 in every run).
	const sites = ["scotch", "bourbon", "rye", "american_single_malt", "rum"] as const;
	/** Judge one site's planted-dup result WITHOUT throwing: "" = meets A1's pinned shape, else the named defect. */
	const judge = (type: string, r: unknown): string => {
		const res = r as SafeParseOutcome;
		if (res.success)
			return `S11 ${type}: schema ACCEPTED a verbatim-duplicated option entry at types.${type}.options — identifier-uniqueness closure missing at this closed site (CP-3 lands step 5)`;
		const wanted = JSON.stringify(["types", type, "options"]);
		const hit = res.error.issues.some(
			(i) => i.code === "custom" && JSON.stringify(i.path ?? []) === wanted,
		);
		return hit
			? ""
			: `S11 ${type}: rejected but NO issue with code:"custom" at ["types","${type}","options"] — shape diverges from A1's pinned contract; issues seen: ${JSON.stringify(res.error.issues.map((i) => ({ code: i.code, path: i.path })))}`;
	};
	// Control (no-false-green #3 · L5 pattern): the judge must discriminate BOTH ways — it flags an ACCEPTED parse and a
	// rejected result lacking the pinned shape, and passes only A1's pinned shape. Probe B2 proved that without these, a
	// neutralized judge lets the arm pass vacuously with "REJECTED = 5" printed; any one-sided rot in the judge reds here.
	assert.notEqual(
		judge("scotch", { success: true } as SafeParseOutcome),
		"",
		"S11 control: judge did NOT flag an ACCEPTED parse result — acceptance-detection neutralized; the arm would pass vacuously over a live defect",
	);
	assert.equal(
		judge("scotch", {
			success: false,
			error: { issues: [{ code: "custom", path: ["types", "scotch", "options"] }] },
		} as SafeParseOutcome),
		"",
		"S11 control: judge rejected a correctly-shaped custom issue at the pinned field chain — shape check broken (the arm would red on a CORRECT implementation)",
	);
	const failures: string[] = [];
	let rejected = 0;
	for (const type of sites) {
		const base = JSON.parse(JSON.stringify(LEGAL_ORIGINS)); // de-duplicated base (= shipped v1 bytes for this option set)
		const dup = JSON.parse(JSON.stringify(LEGAL_ORIGINS));
		const opts = dup.types[type].options as Array<Record<string, unknown>>;
		dup.types[type].options = [...opts, { ...opts[0] }]; // one REAL entry duplicated verbatim (first of the pinned set)
		assert.equal(
			(dup.types[type].options as unknown[]).length,
			(base.types[type].options as unknown[]).length + 1,
			`S11 ${type}: planting failed — the dup clone must be exactly one option longer than its de-duplicated base (vacuity guard)`,
		);
		const rBase = mod.OriginOptionsSchema.safeParse(base) as SafeParseOutcome;
		if (!rBase.success) {
			failures.push(
				`S11 ${type}: the de-duplicated base (= shipped v1 bytes) FAILED to parse — control broken (fixture malformation or over-rejection beyond A1's closure); issues seen: ${JSON.stringify(rBase.error.issues.map((i) => ({ code: i.code, path: i.path })))}`,
			);
		}
		const problem = judge(type, mod.OriginOptionsSchema.safeParse(dup));
		if (problem === "") rejected += 1;
		else failures.push(problem);
	}
	console.log(
		`[S11] sites checked = ${sites.length} (scotch · bourbon · rye · american_single_malt · rum) · REJECTED = ${rejected}`,
	);
	assert.equal(
		failures.length,
		0,
		`S11: ${failures.length}/${sites.length} closed option sites failed to meet A1's pinned rejection shape — ${failures.join(" | ")}`,
	);
});

test("S12-dup-preselect-rejected (A1): irish · japanese · canadian each with the preselection name planted twice ⇒ REJECT code:'custom' @['types',<type>,'options'] per site — GREEN at re-entry baseline (the guard exists pre-consolidation; drift guard on step-5's shared-helper consolidation)", async () => {
	const mod = await namedEntry();
	requireExport(mod, "OriginOptionsSchema", "S12");
	// The legal base is proven green by S8 in every run (cross-arm attribution control — A1-4 gives no
	// same-arm sibling to this guard: the dup check it pins ALREADY exists pre-consolidation).
	const sites = Object.entries(PRESELECT_MAP) as Array<[string, string]>; // irish→Ireland · japanese→Japan · canadian→Canada
	let walked = 0;
	// Control (no-false-green #3 · L5 pattern): the rejection matcher must DISCRIMINATE — it fires on an ACCEPTED result.
	// Probe B2 proved this arm otherwise passes VACUOUSLY over a live defect ("walked = 3 … all dups rejected" stays printed);
	// if the per-site assertion is ever neutralized, THIS line reds loudly instead of the lane going silently green.
	assert.throws(
		() =>
			assertCustomReject(
				"S12-control",
				{ success: true },
				["types", "irish", "options"],
				"an ACCEPTED control result",
			),
		/ACCEPTED/,
		"S12 control: assertCustomReject did NOT fire on an accepted parse result — rejection matcher neutralized/corrupted (no-false-green #2); the per-site assertions below would pass vacuously over a live defect",
	);
	for (const [type] of sites) {
		walked += 1;
		const dup = JSON.parse(JSON.stringify(LEGAL_ORIGINS));
		const opts = dup.types[type].options as Array<Record<string, unknown>>;
		dup.types[type].options = [...opts, { ...opts[0] }]; // the preselection entry (first) planted a second time — verbatim
		assert.equal(
			(dup.types[type].options as unknown[]).length,
			opts.length + 1,
			`S12 ${type}: planting failed — the dup clone must be exactly one option longer than the legal base (vacuity guard)`,
		);
		const r = mod.OriginOptionsSchema.safeParse(dup);
		assertCustomReject(
			`S12 ${type}`,
			r,
			["types", type, "options"],
			`an origin-options fixture with the ${type} preselection name planted twice (the existing inline dup guard must survive step-5's consolidation)`,
		);
		console.log(
			`[S12] site '${type}' walked: preselection planted twice ⇒ REJECTED at ["types","${type}","options"]`,
		);
	}
	console.log(
		`[S12] preselect types walked = ${walked} (irish · japanese · canadian) — all dups rejected by the existing guard`,
	);
});

// ── S13/S14 (step-6a RE-ENTRY — shared-helper decision surface: CP-3's closedNameSet/closureFailure machinery) ──
// The A1 arms prove the duplicate CLASS is rejected, but no arm plants a fixture violating MULTIPLE classes at once — so
// the helper's classification PRIORITY (missing → extra → duplicate; first declared kind wins, each with its own message)
// was untested by fixtures and unreachable from v1 content. S13 pins the mixed-class winners byte-exact over both distinct
// pinned-set CODE PATHS (scotch = hand-written SCOTCH_OPTIONS · bourbon = styleTrioEntry factory); S14 pins the duplicate
// vertex's OWN dup-naming message (the closureFailure template) — completing all three vertices of the declared priority,
// walked after step-4 RE-ENTRY #3 over ALL FIVE closed option sites (F-6b-3: a site-local dup-routing fork must not escape the
// byte-pin; at rum the pure-dup clone keeps every name + the Agricole chip's kind, so its dup vertex is reachable).
// Both exercise the helper through the public OriginOptionsSchema entry only (the helpers are module-private; V1's pinned
// surface is unchanged), and both carry L5-pattern self-probes proving their judges discriminate under neutralization.

test("S13-closedness-classification-priority (6a re-entry): mixed violation classes ⇒ FIRST declared kind wins (missing→extra→duplicate) — the winner surfaces ITS OWN message byte-exact, with EXACTLY ONE custom issue at the site path", async () => {
	const mod = await namedEntry();
	requireExport(mod, "OriginOptionsSchema", "S13");

	type S13Issue = { code?: string; path?: PropertyKey[]; message?: unknown };
	type S13Outcome = { success: true } | { success: false; error: { issues: S13Issue[] } };
	const sites: Array<{ site: string; pinned: readonly string[]; closednessMsg: string }> = [
		{
			site: "scotch",
			pinned: SCOTCH_REGIONS,
			closednessMsg: "scotch options must be EXACTLY the six pinned regions (closedness)",
		},
		{
			site: "bourbon",
			pinned: STYLE_TRIO,
			closednessMsg: "options must be EXACTLY the founder-ruled style trio (closedness)",
		},
	];
	type S13Combo = {
		label: string;
		intended: [boolean, boolean, boolean];
		buildNames: (P: readonly string[]) => string[];
	};
	const combos: Array<S13Combo> = [
		// missing + duplicate (no extra) — winner MUST be 'missing'; its closedness wording surfaces, never the dup naming.
		{
			label: "missing+duplicate",
			intended: [true, false, true],
			buildNames: (P) => [P[0]!, ...P.slice(1, P.length - 1), P[P.length - 2]!],
		},
		// extra + duplicate (no missing) — winner MUST be 'extra'.
		{
			label: "extra+duplicate",
			intended: [false, true, true],
			buildNames: (P) => [...P, P[0]!, "Kentucky"],
		},
		// all three classes at once — winner MUST be 'missing' AND a single-site violation yields exactly ONE issue total.
		{
			label: "all-three",
			intended: [true, true, true],
			buildNames: (P) => [P[0]!, ...P.slice(1, P.length - 1), P[P.length - 2]!, "Kentucky"],
		},
	];

	/** Recompute which violation classes a constructed name array actually carries (the planting self-check). */
	const actualClasses = (
		names: string[],
		pinned: readonly string[],
	): [boolean, boolean, boolean] => {
		const missing = [...pinned].some((x) => !names.includes(x));
		const extra = names.some((a) => ![...pinned].includes(a));
		const dup = names.length > new Set(names).size;
		return [missing, extra, dup];
	};

	/** Judge one (site × combo) parse WITHOUT throwing: "" = meets the pinned priority contract, else the named defect. */
	const judge = (s: (typeof sites)[number], r: unknown): string => {
		const res = r as S13Outcome;
		if (res.success)
			return `S13 ${s.site}: schema ACCEPTED a fixture violating closedness — classification not enforced at types.${s.site}.options`;
		const issues = res.error.issues;
		const atSite = issues.filter(
			(i) =>
				i.code === "custom" &&
				JSON.stringify(i.path ?? []) === JSON.stringify(["types", s.site, "options"]),
		);
		if (atSite.length !== 1)
			return `S13 ${s.site}: expected EXACTLY ONE custom issue at ["types","${s.site}","options"] — saw ${issues.length} total: ${JSON.stringify(issues.map((i) => ({ code: i.code, path: i.path, message: String(i.message ?? "").slice(0, 90) })))}`;
		if (issues.length !== 1)
			return `S13 ${s.site}: a single-site violation fanned out to ${issues.length} issues total — the pinned contract is exactly one at the site path`;
		const msg = String(atSite[0]!.message ?? "");
		if (msg !== s.closednessMsg)
			return `S13 ${s.site}: winner message diverges from the pinned closedness wording — expected byte-exact '${s.closednessMsg}', saw '${msg.slice(0, 120)}'`;
		return "";
	};

	// Control (no-false-green #3 · L5 pattern): the judge must discriminate in all four directions — it flags an ACCEPTED parse,
	// a wrong-message rejection, and a double-issue fan-out; it passes only the pinned shape. Any one-sided rot in the judge
	// reds loudly HERE instead of letting the arm pass vacuously over a live defect (the probe states B1/B2 established this class).
	assert.notEqual(
		judge(sites[0]!, { success: true }),
		"",
		"S13 control: judge did NOT flag an ACCEPTED parse result — acceptance-detection neutralized; the arm would pass vacuously over a live defect",
	);
	assert.notEqual(
		judge(sites[0]!, {
			success: false,
			error: {
				issues: [
					{
						code: "custom",
						path: ["types", "scotch", "options"],
						message: "deliberately-wrong-wording",
					},
				],
			},
		}),
		"",
		"S13 control: judge did NOT flag a rejected result carrying the WRONG message — the byte-exact message pin is neutralized; a reworded implementation would pass silently",
	);
	assert.equal(
		judge(sites[0]!, {
			success: false,
			error: {
				issues: [
					{
						code: "custom",
						path: ["types", "scotch", "options"],
						message: sites[0]!.closednessMsg,
					},
				],
			},
		}),
		"",
		"S13 control: judge rejected the correctly-shaped pinned result — shape/message check broken (the arm would red on a CORRECT implementation)",
	);
	assert.notEqual(
		judge(sites[0]!, {
			success: false,
			error: {
				issues: [
					{
						code: "custom",
						path: ["types", "scotch", "options"],
						message: sites[0]!.closednessMsg,
					},
					{
						code: "custom",
						path: ["types", "scotch", "options"],
						message: sites[0]!.closednessMsg,
					},
				],
			},
		}),
		"",
		"S13 control: judge accepted a DOUBLE issue where exactly one is pinned — the single-verdict contract is unenforced",
	);

	// Base control (same-arm attribution): the pristine legal base parses GREEN — any red below is attributable to the planted combo.
	const rBase = mod.OriginOptionsSchema.safeParse(
		JSON.parse(JSON.stringify(LEGAL_ORIGINS)),
	) as S13Outcome;
	assert.equal(
		rBase.success,
		true,
		`S13 base control: the pristine legal LEGAL_ORIGINS clone FAILED to parse — fixture malformation or over-rejection (a red below would be unattributable); issues seen: ${JSON.stringify((rBase as { error?: { issues: S13Issue[] } }).error?.issues ?? [])}`,
	);

	const failures: string[] = [];
	let asserted = 0;
	for (const s of sites) {
		for (const c of combos) {
			const names = c.buildNames(s.pinned);
			assert.deepEqual(
				actualClasses(names, s.pinned),
				c.intended,
				`S13 ${s.site} '${c.label}': planting failed — constructed classes [missing=${actualClasses(names, s.pinned)[0]}, extra=${actualClasses(names, s.pinned)[1]}, dup=${actualClasses(names, s.pinned)[2]}] diverge from intent [${c.intended.join(", ")}] (vacuity guard)`,
			);
			const fixture = JSON.parse(JSON.stringify(LEGAL_ORIGINS));
			fixture.types[s.site].options = names.map((n) => ({ name: n }));
			const problem = judge(s, mod.OriginOptionsSchema.safeParse(fixture));
			if (problem === "") asserted += 1;
			else failures.push(problem);
		}
	}
	console.log(
		`[S13] sites checked = ${sites.length} · combinations checked = ${sites.length * combos.length} (${combos.map((c) => c.label).join(" / ")}) · first-kind-wins asserted = ${asserted}`,
	);
	assert.equal(
		failures.length,
		0,
		`S13: ${failures.length}/${sites.length * combos.length} mixed-class combinations failed to meet the pinned priority contract — ${failures.join(" | ")}`,
	);
});

test("S14-dup-naming-vertex (6a re-entry): a PURE duplicate (the only violated class) surfaces closureFailure's OWN dup-naming message byte-exact — the third vertex of the missing→extra→duplicate priority", async () => {
	const mod = await namedEntry();
	requireExport(mod, "OriginOptionsSchema", "S14");

	type S14Issue = { code?: string; path?: PropertyKey[]; message?: unknown };
	type S14Outcome = { success: true } | { success: false; error: { issues: S14Issue[] } };
	const sites: Array<{ site: string; phrase: string }> = [
		{ site: "scotch", phrase: "scotch option names" },
		{ site: "bourbon", phrase: "bourbon option names" },
		// step-4 RE-ENTRY #3 (F-6b-3): walk extended from the two code paths to ALL FIVE closed sites — rye/american_single_malt are
		// further styleTrioEntry factory instances; rum's pure-dup clone satisfies its Agricole conjunct, so the dup vertex routes
		// through closureFailure's template there too. A site-local fork can no longer keep dups under a closedness wording unpinned.
		{ site: "rye", phrase: "rye option names" },
		{ site: "american_single_malt", phrase: "american_single_malt option names" },
		{ site: "rum", phrase: "rum option names" },
	];

	/** Judge one pure-dup parse WITHOUT throwing: "" = the pinned dup-naming message is byte-exact, else the named defect. */
	const judge = (s: (typeof sites)[number], plantedName: string, r: unknown): string => {
		const expected = `${s.phrase} carry a duplicated identifier '${plantedName}' — identifiers must be unique within the collection`;
		const res = r as S14Outcome;
		if (res.success)
			return `S14 ${s.site}: schema ACCEPTED a verbatim-duplicated option entry at types.${s.site}.options — the duplicate vertex is not enforced`;
		const issues = res.error.issues;
		const atSite = issues.filter(
			(i) =>
				i.code === "custom" &&
				JSON.stringify(i.path ?? []) === JSON.stringify(["types", s.site, "options"]),
		);
		if (atSite.length !== 1 || issues.length !== 1)
			return `S14 ${s.site}: expected EXACTLY ONE custom issue at ["types","${s.site}","options"] — saw ${issues.length} total: ${JSON.stringify(issues.map((i) => ({ code: i.code, path: i.path, message: String(i.message ?? "").slice(0, 90) })))}`;
		const msg = String(atSite[0]!.message ?? "");
		if (msg !== expected)
			return `S14 ${s.site}: dup-naming message diverges from the closureFailure template — expected byte-exact '${expected}', saw '${msg.slice(0, 120)}'`;
		return "";
	};

	const failures: string[] = [];
	let pinned = 0;
	for (const s of sites) {
		const base = JSON.parse(JSON.stringify(LEGAL_ORIGINS));
		const opts = base.types[s.site].options as Array<Record<string, unknown>>;
		const dup = JSON.parse(JSON.stringify(base));
		dup.types[s.site].options = [...opts, { ...opts[0] }]; // one REAL entry duplicated verbatim (first of the pinned set)
		assert.equal(
			(dup.types[s.site].options as unknown[]).length,
			opts.length + 1,
			`S14 ${s.site}: planting failed — the dup clone must be exactly one option longer than the legal base (vacuity guard)`,
		);
		const names = (dup.types[s.site].options as Array<{ name?: string }>).map((o) => o.name ?? "");
		assert.equal(
			names.length > new Set(names).size,
			true,
			`S14 ${s.site}: planting failed — no duplication present in the constructed fixture (vacuity guard)`,
		);
		const plantedName = String(opts[0]!.name);

		// Control (no-false-green #3 · L5 pattern): the judge must discriminate both ways for THIS site's expected message.
		assert.notEqual(
			judge(s, plantedName, { success: true }),
			"",
			`S14 ${s.site} control: judge did NOT flag an ACCEPTED parse result — acceptance-detection neutralized; the arm would pass vacuously over a live defect`,
		);
		assert.equal(
			judge(s, plantedName, {
				success: false,
				error: {
					issues: [
						{
							code: "custom",
							path: ["types", s.site, "options"],
							message: `${s.phrase} carry a duplicated identifier '${plantedName}' — identifiers must be unique within the collection`,
						},
					],
				},
			}),
			"",
			`S14 ${s.site} control: judge rejected its own byte-exact expected message — template check broken (the arm would red on a CORRECT implementation)`,
		);

		const rBase = mod.OriginOptionsSchema.safeParse(base) as S14Outcome;
		assert.equal(
			rBase.success,
			true,
			`S14 ${s.site} base control: the de-duplicated legal base FAILED to parse — fixture malformation or over-rejection (a red below would be unattributable)`,
		);

		const problem = judge(s, plantedName, mod.OriginOptionsSchema.safeParse(dup));
		if (problem === "") pinned += 1;
		else failures.push(problem);
	}
	console.log(
		`[S14] sites checked = ${sites.length} · dup-naming messages pinned byte-exact = ${pinned} (closureFailure duplicate branch — the priority's third vertex)`,
	);
	assert.equal(
		failures.length,
		0,
		`S14: ${failures.length}/${sites.length} sites failed to meet the pinned dup-naming message contract — ${failures.join(" | ")}`,
	);
});

// ── S15/S16 (step-4 RE-ENTRY #3 — closing the 6b re-entry findings F-6b-2 + F-6b-3 · pure test additions, zero application-code edits) ──
// F-6b-2: rum's Agricole style-kind conjunct had NO rejection arm pinning its discrimination (review probe M4 executed: dropping it left the
// full lane green while a wrong-kind chip parsed accepted). S15 pins that pre-A1 boundary with one wrong-kind fixture. F-6b-3: per-site
// dup-wording routing was byte-pinned at scotch+bourbon only; review probe M5 proved a site-local fork (dups surfacing under the site's
// closedness wording) passes every arm. S14's walk above now covers all five closed sites IN PLACE; the three preselect sites get their
// template pin here in S16 (their dups route through the same closureFailure template via self-comparison). The 6a record's "simultaneous
// trip" corroboration sentence is corrected on this basis — see Rulings Ledger + checklist register #12.

test("S15-wrongkind-agricole-rejected (step-4 re-entry #3 · F-6b-2): all eight rum names present AND unique + the 'Agricole' chip WITHOUT kind:'style' ⇒ REJECT code:'custom' @['types','rum','options'], routed under the rum closednessMsg byte-exact — the style-kind conjunct's own discrimination", async () => {
	const mod = await namedEntry();
	requireExport(mod, "OriginOptionsSchema", "S15");

	type S15Issue = { code?: string; path?: PropertyKey[]; message?: unknown };
	// Planted: the legal base with ONLY the 'Agricole' chip's kind stripped — all eight names stay present and unique, so closedNameSet passes
	// and any rejection must come from the style-kind conjunct alone (the M4 rot class in fixture form).
	const wrongKind = JSON.parse(JSON.stringify(LEGAL_ORIGINS));
	wrongKind.types.rum.options = (
		wrongKind.types.rum.options as Array<{ name?: string; kind?: string }>
	).map((o) => (o.name === "Agricole" ? { name: o.name } : o));
	// Planting self-checks (no-false-green #2): the fixture must ACTUALLY differ from its legal base (= shipped v1 bytes for this option set —
	// S11's pin) and the difference must be exactly the stripped kind, nothing else.
	assert.ok(
		JSON.stringify(wrongKind) !== JSON.stringify(LEGAL_ORIGINS),
		"S15: planting failed — the wrong-kind fixture is BYTE-IDENTICAL to its legal base (the mutation did not land)",
	);
	const mutOpts = wrongKind.types.rum.options as Array<{ name?: string; kind?: string }>;
	assert.equal(
		mutOpts.length,
		LEGAL_ORIGINS.types.rum.options.length,
		"S15: planting failed — the rum options count changed (the mutation must only strip the chip's kind)",
	);
	setEq(
		optionNames(wrongKind.types.rum),
		RUM_COUNTRIES.concat(["Agricole"]),
		"S15 rum names after the kind-strip",
	);
	assert.ok(
		mutOpts.some((o) => o.name === "Agricole"),
		"S15: planting failed — the 'Agricole' chip is GONE from the mutated fixture (the mutation must keep it, minus its kind)",
	);
	assert.equal(
		mutOpts.find((o) => o.name === "Agricole")?.kind,
		undefined,
		"S15: planting failed — the 'Agricole' entry still carries a kind field (the conjunct under test would not be isolated)",
	);
	assert.equal(
		mutOpts.filter((o) => o.name !== "Agricole" && o.kind !== undefined).length,
		0,
		"S15: planting failed — a NON-Agricole entry carries a kind field (the legal base never does; attribution broken)",
	);
	// Control (no-false-green #3 · L5 pattern): the rejection matcher must DISCRIMINATE — it fires on an ACCEPTED result. If this control is ever
	// neutralized, THIS line reds loudly instead of the arm passing vacuously over a dropped conjunct (the M4 class).
	assert.throws(
		() =>
			assertCustomReject(
				"S15-control",
				{ success: true },
				["types", "rum", "options"],
				"an ACCEPTED control result",
			),
		/ACCEPTED/,
		"S15 control: assertCustomReject did NOT fire on an accepted parse result — rejection matcher neutralized/corrupted (no-false-green #2); the wrong-kind assertion below would pass vacuously over a live defect",
	);
	const r = mod.OriginOptionsSchema.safeParse(wrongKind);
	assertCustomReject(
		"S15",
		r,
		["types", "rum", "options"],
		`rum options whose 'Agricole' chip LACKS the style kind (all eight names present and unique) — rumEntry's Agricole style-kind conjunct is not enforced`,
	);
	// Byte-pin TAKEN (the guidance's optional half): M4's behavior probe showed the conjunct failure routes under the rum closednessMsg via
	// closureFailure's non-duplicate branch — pin that routing so a reworded/relocated message reds loudly instead of silently changing diagnostics.
	const issues = (r as { success: false; error: { issues: S15Issue[] } }).error.issues;
	assert.equal(
		issues.length,
		1,
		`S15: expected EXACTLY ONE issue for the dropped style-kind conjunct — saw ${issues.length} total: ${JSON.stringify(issues.map((i) => ({ code: i.code, path: i.path, message: String(i.message ?? "").slice(0, 90) })))}`,
	);
	assert.equal(
		String(issues[0]?.message ?? ""),
		"rum options must be EXACTLY the six pinned countries + Other + the Agricole style chip (closedness)",
		"S15: the rejection routes under a DIFFERENT message than rum's closednessMsg — expected byte-exact closureFailure non-duplicate-branch routing; issues seen above",
	);
	// Kind-intact sibling (= the legal base itself) parses GREEN in the same arm — any red is attributable to the stripped kind, not malformation.
	assert.equal(
		mod.OriginOptionsSchema.safeParse(LEGAL_ORIGINS).success,
		true,
		"S15: the kind-intact legal base FAILED to parse — fixture malformation or over-rejection (a red above would be unattributable)",
	);
	console.log(
		"[S15] rum Agricole style-kind conjunct pinned: wrong-kind chip REJECTED @['types','rum','options'] under the closednessMsg byte-exact · S6-scope mutation census 3/3 → 4/4 (this arm carries the fourth; S6 keeps its own three fixtures)",
	);
});

test("S16-preselect-dup-wording (step-4 re-entry #3 · F-6b-3): irish · japanese · canadian dups surface closureFailure's OWN dup-naming template byte-exact at their own sites — never under the preselection wording; a site-local fork can no longer escape every arm", async () => {
	const mod = await namedEntry();
	requireExport(mod, "OriginOptionsSchema", "S16");

	type S16Issue = { code?: string; path?: PropertyKey[]; message?: unknown };
	type S16Outcome = { success: true } | { success: false; error: { issues: S16Issue[] } };
	const sites = Object.entries(PRESELECT_MAP) as Array<[string, string]>; // irish→Ireland · japanese→Japan · canadian→Canada

	/** Judge one pure-dup parse WITHOUT throwing: "" = this site's pinned dup-naming message is byte-exact, else the named defect. */
	const judge = (type: string, plantedName: string, r: unknown): string => {
		const expected = `${type} option names carry a duplicated identifier '${plantedName}' — identifiers must be unique within the collection`;
		const res = r as S16Outcome;
		if (res.success)
			return `S16 ${type}: schema ACCEPTED a verbatim-duplicated preselection entry at types.${type}.options — the dup-wording vertex is not enforced here`;
		const issues = res.error.issues;
		const atSite = issues.filter(
			(i) =>
				i.code === "custom" &&
				JSON.stringify(i.path ?? []) === JSON.stringify(["types", type, "options"]),
		);
		if (atSite.length !== 1 || issues.length !== 1)
			return `S16 ${type}: expected EXACTLY ONE custom issue at ["types","${type}","options"] — saw ${issues.length} total: ${JSON.stringify(issues.map((i) => ({ code: i.code, path: i.path, message: String(i.message ?? "").slice(0, 90) })))}`;
		const msg = String(atSite[0]?.message ?? "");
		if (msg !== expected)
			return `S16 ${type}: dup-wording diverges from the closureFailure template — dups surface under a FORKED message at this site (the F-6b-3 rot class); expected byte-exact '${expected}', saw '${msg.slice(0, 120)}'`;
		return "";
	};

	const failures: string[] = [];
	let walked = 0;
	let pinnedWording = 0;
	for (const [type] of sites) {
		walked += 1;
		const base = JSON.parse(JSON.stringify(LEGAL_ORIGINS));
		const opts = base.types[type].options as Array<Record<string, unknown>>;
		const dup = JSON.parse(JSON.stringify(base));
		dup.types[type].options = [...opts, { ...opts[0] }]; // the preselection entry (first) planted a second time — verbatim
		assert.equal(
			(dup.types[type].options as unknown[]).length,
			opts.length + 1,
			`S16 ${type}: planting failed — the dup clone must be exactly one option longer than the legal base (vacuity guard)`,
		);
		const names = (dup.types[type].options as Array<{ name?: string }>).map((o) => o.name ?? "");
		assert.equal(
			names.length > new Set(names).size,
			true,
			`S16 ${type}: planting failed — no duplication present in the constructed fixture (vacuity guard)`,
		);
		const plantedName = String(opts[0]?.name ?? "");

		// Control (no-false-green #3 · L5 pattern): the judge must discriminate BOTH ways for this site's expected message — it flags an ACCEPTED
		// parse and a wrong/forked message, and passes only its own byte-exact template. Any one-sided rot in the judge reds here instead of the
		// arm passing vacuously (S14's house pattern, applied per preselect site).
		assert.notEqual(
			judge(type, plantedName, { success: true }),
			"",
			`S16 ${type} control: judge did NOT flag an ACCEPTED parse result — acceptance-detection neutralized; the arm would pass vacuously over a live defect`,
		);
		assert.equal(
			judge(type, plantedName, {
				success: false,
				error: {
					issues: [
						{
							code: "custom",
							path: ["types", type, "options"],
							message: `${type} option names carry a duplicated identifier '${plantedName}' — identifiers must be unique within the collection`,
						},
					],
				},
			}),
			"",
			`S16 ${type} control: judge rejected its own byte-exact expected message — template check broken (the arm would red on a CORRECT implementation)`,
		);

		const rBase = mod.OriginOptionsSchema.safeParse(base) as S16Outcome;
		assert.equal(
			rBase.success,
			true,
			`S16 ${type} base control: the de-duplicated legal base FAILED to parse — fixture malformation or over-rejection (a red below would be unattributable)`,
		);

		const problem = judge(type, plantedName, mod.OriginOptionsSchema.safeParse(dup));
		if (problem === "") pinnedWording += 1;
		else failures.push(problem);
	}
	console.log(
		`[S16] preselect types walked = ${walked} · dup-wording messages pinned byte-exact = ${pinnedWording} (closureFailure template at irish/japanese/canadian — the last un-walked sites of F-6b-3)`,
	);
	assert.equal(
		failures.length,
		0,
		`S16: ${failures.length}/${sites.length} preselect sites failed to meet the pinned dup-wording contract — ${failures.join(" | ")}`,
	);
});
