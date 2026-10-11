import assert from "node:assert/strict";
export interface RumOriginEntry {
	name: string;
	kind?: "style"; // the 'Agricole' chip is a style-kind entry (§B)
}

export interface TaxonomySurface {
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

export const load = () => import("./index.ts");

/** Load the public entry, turning resolution failures into NAMED reds (design Testability #1). */
export async function namedEntry(): Promise<TaxonomySurface> {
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
export function requireExport(
	mod: TaxonomySurface,
	name: keyof TaxonomySurface,
	arm: string,
): unknown {
	const value = mod[name];
	assert.ok(
		value !== undefined,
		`${arm} NAMED RED: export '${name}' absent from the validation public entry — taxonomy modules land step 5 (zod undeclared until D-25-1)`,
	);
	return value;
}

// ── §B locked sets (FROZEN verbatim from spec §Locked taxonomy sets — fixture source of truth) ──

export const STARTER_10 = [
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

export const FAMILIES_7 = [
	"Sweet",
	"Fruit",
	"Spice & Herbal",
	"Floral & Green",
	"Smoke & Earth",
	"Aged & Woody",
	"Grain",
];

export const TYPE_KEYS_TEN = [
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

export const SCOTCH_REGIONS = [
	"Islay",
	"Speyside",
	"Highlands",
	"Lowlands",
	"Campbeltown",
	"Islands",
];

export const STYLE_TRIO = ["bourbon", "rye", "Tennessee"];

export const RUM_COUNTRIES = [
	"Jamaica",
	"Barbados",
	"Guyana",
	"Martinique",
	"Venezuela",
	"Panama",
	"Other",
];

export const PRESELECT_MAP: Record<string, string> = {
	irish: "Ireland",
	japanese: "Japan",
	canadian: "Canada",
};

// ── self-contained legal fixtures (fictional; schema-legality only — content is OQ-5 DEV-curated) ──
// Wire-shape assumption (DEV-final within §B semantics; re-anchor in one place if it diverges):
//   lexicon:    { version, tags: [{ id, label, family }] }            (each tag EXACTLY ONE family)
//   origins:    { version, types: { <key>: { kind, options: [...] , preselected?, freeText? } } }
//   distilleries:{ version, distilleries: [{ name, types: [<keys>] }] }

export const LEGAL_LEXICON = {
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

export const LEGAL_ORIGINS = {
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

export const LEGAL_DISTILLERIES = {
	version: 1,
	distilleries: [
		{ name: "FIXT Distillery One", types: ["scotch"] },
		{ name: "FIXT Distillery Two", types: ["bourbon", "rye"] },
		{ name: "FIXT Distillery Three", types: ["rum", "other"] },
	],
};

export const setEq = (actual: readonly string[], pinned: readonly string[], label: string) => {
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

export const optionNames = (t: { options?: Array<{ name?: string }> }): string[] =>
	(t.options ?? []).map((o) => o.name).filter((n): n is string => typeof n === "string");
