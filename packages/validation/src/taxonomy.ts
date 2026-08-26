// Story 2.5 (AC1 Then; spec D-25-1 + test-design-story-2-5.md §B locked sets /
// §C API pin-down) — the taxonomy schema family: this package's FIRST real content.
// ONLY the three taxonomy artifacts' schemas land here (AD-7); the deferred
// `entry`/`backup-snapshot` schema families belong to their owning stories
// (E3/E7) and are NOT exported from the public entry (V1 creep guard).
//
// Closedness is a SCHEMA property, not a fixture hope (§B + risk R-002): every
// locked set is enforced STRICT — unknown keys/families/regions/type-keys REJECT
// (zod .strict() objects), and per-type option sets are exact-set refinements
// (no more, no less). The wire shapes mirror the shipped artifacts in
// apps/mobile/src/assets/data/ exactly:
//   lexicon:    { version, meta?: { sources }, tags: [{ id, label, family, retired? }] }
//   origins:    { version, meta?, types: { <key>: { kind, options, freeText? } } }
//   distilleries:{ version, meta?, distilleries: [{ name, types }] }
// Purity (ratified narrowing): this package imports zod + node builtins only.

import { z } from "zod";

/** The closed Spirit Type enum — PRD §3:113 verbatim identifiers ARE the wire keys (§B). */
export const SPIRIT_TYPE_KEYS = [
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
] as const;

/** The frozen starter-10 flavor labels (PRD §3:118 + addendum §C:68 reversal; FROZEN). */
export const FLAVOR_STARTER_10 = [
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
] as const;

/** The closed 7-family enum (FROZEN); every tag carries EXACTLY one family. */
export const FLAVOR_FAMILIES = [
	"Sweet",
	"Fruit",
	"Spice & Herbal",
	"Floral & Green",
	"Smoke & Earth",
	"Aged & Woody",
	"Grain",
] as const;

/** The six pinned scotch regions (glossary :117 verbatim content). */
export const SCOTCH_REGIONS = [
	"Islay",
	"Speyside",
	"Highlands",
	"Lowlands",
	"Campbeltown",
	"Islands",
] as const;

/** The founder-ruled style trio shared by bourbon/rye/americian_single_malt (2026-08-02 ruling). */
export const STYLE_TRIO = ["bourbon", "rye", "Tennessee"] as const;

/** RUM_ORIGINS entry shape — the 'Agricole' chip is a style-kind entry (§B glossary verbatim). */
interface RumOriginEntry {
	name: string;
	kind?: "style";
}

/** The pinned rum option names: six countries + Other + the Agricole style chip. */
export const RUM_ORIGINS: Array<RumOriginEntry> = [
	{ name: "Jamaica" },
	{ name: "Barbados" },
	{ name: "Guyana" },
	{ name: "Martinique" },
	{ name: "Venezuela" },
	{ name: "Panama" },
	{ name: "Other" },
	{ name: "Agricole", kind: "style" },
];

/** The pinned preselection pairs EXACTLY (AC1 named clause; no other type carries one). */
export const PRESELECT_MAP: Record<string, string> = {
	irish: "Ireland",
	japanese: "Japan",
	canadian: "Canada",
};

// ── shared schema pieces ─────────────────────────────────────────────────────

/** Integer version ≥ 1 (S8 matrix: missing / "1" / 1.5 / null / <1 all reject). */
const VERSION = z.number().int("version must be an integer").min(1, "version must be ≥ 1");

/** Provenance block: non-empty source attribution strings (AD-7; no URLs by content discipline). */
const META = z
	.object({
		sources: z.array(z.string()).min(1, "meta.sources must be a non-empty provenance array"),
	})
	.strict();

/** One flavor tag — exactly one family (the closed enum); optional retired marker (D-25-5). */
const TAG = z
	.object({
		id: z.string().min(1),
		label: z.string().min(1),
		family: z.enum([...FLAVOR_FAMILIES]),
		retired: z.boolean().optional(),
	})
	.strict();

export const FlavorLexiconSchema = z
	.object({ version: VERSION, meta: META.optional(), tags: z.array(TAG) })
	.strict();

/** One origin option — plain name (region/style/country entries). */
const OPTION_NAME = z.object({ name: z.string().min(1) }).strict();

/** Set-equality over option names — closedness in both directions (R-002). */
function exactNames(actual: string[], pinned: readonly string[]): boolean {
	const missing = [...pinned].filter((p) => !actual.includes(p));
	const extra = actual.filter((a) => !pinned.includes(a));
	return missing.length === 0 && extra.length === 0;
}

const SCOTCH_OPTIONS = z.array(OPTION_NAME).refine(
	(opts) =>
		exactNames(
			opts.map((o) => o.name),
			SCOTCH_REGIONS,
		),
	{ message: "scotch options must be EXACTLY the six pinned regions (closedness)" },
);

export const OriginOptionsSchema = z
	.object({
		version: VERSION,
		meta: META.optional(),
		types: z
			.object({
				scotch: z.object({ kind: z.literal("region"), options: SCOTCH_OPTIONS }).strict(),
				bourbon: styleTrioEntry(),
				rye: styleTrioEntry(),
				american_single_malt: styleTrioEntry(),
				rum: rumEntry(),
				irish: preselectEntry("Ireland"),
				japanese: preselectEntry("Japan"),
				canadian: preselectEntry("Canada"),
				world_whisky: freeEntry(),
				other: freeEntry(),
			})
			.strict(), // an invented 11th type key REJECTS (S3 closedness)
	})
	.strict();

/** The pinned style trio, exact-set options (a state-name like "Kentucky" rejects). */
function styleTrioEntry() {
	return z
		.object({
			kind: z.literal("style"),
			options: z.array(OPTION_NAME).refine(
				(opts) =>
					exactNames(
						opts.map((o) => o.name),
						STYLE_TRIO,
					),
				{ message: "options must be EXACTLY the founder-ruled style trio (closedness)" },
			),
		})
		.strict();
}

/** Rum option entries may carry a style kind (the Agricole chip); exact 8-name set. */
const RUM_PINNED_NAMES = [
	"Jamaica",
	"Barbados",
	"Guyana",
	"Martinique",
	"Venezuela",
	"Panama",
	"Other",
	"Agricole",
];

function rumEntry() {
	const rumOption = z
		.object({ name: z.string().min(1), kind: z.literal("style").optional() })
		.strict();
	return z
		.object({
			kind: z.literal("country"),
			options: z.array(rumOption).refine(
				(opts) => {
					const names = opts.map((o) => o.name);
					if (!exactNames(names, RUM_PINNED_NAMES)) return false;
					return opts.some((o) => o.name === "Agricole" && o.kind === "style");
				},
				{
					message:
						"rum options must be EXACTLY the six pinned countries + Other + the Agricole style chip (closedness)",
				},
			),
		})
		.strict();
}

/** A preselected-country type: first option = the pinned country, ≥1 alternative + Other. */
function preselectEntry(country: string) {
	return z
		.object({
			kind: z.literal("country"),
			options: z.array(OPTION_NAME).refine(
				(opts) => {
					const names = opts.map((o) => o.name);
					if (names.length < 3 || new Set(names).size !== names.length) return false;
					return names[0] === country && names.includes("Other");
				},
				{
					message: `options must lead with the preselection '${country}', carry ≥1 alternative + 'Other'`,
				},
			),
		})
		.strict();
}

/** world_whisky/other — free-text marker, EMPTY options (values stay open by glossary rule). */
function freeEntry() {
	return z
		.object({
			kind: z.literal("free"),
			freeText: z.literal(true),
			options: z.array(z.unknown()).length(0),
		})
		.strict();
}

/** One distillery record — non-empty trimmed name; non-empty types within the closed enum. */
const DISTILLERY = z
	.object({
		name: z
			.string()
			.refine((s) => s.trim().length > 0, {
				message: "distillery names are non-empty trimmed strings",
			}),
		types: z.array(z.enum([...SPIRIT_TYPE_KEYS])).min(1),
	})
	.strict();

export const DistilleriesSchema = z
	.object({ version: VERSION, meta: META.optional(), distilleries: z.array(DISTILLERY) })
	.strict();
