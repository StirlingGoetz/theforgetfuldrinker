// Story 2.5 (AC1 Then; spec D-25-1 + test-design-story-2-5.md §B locked sets /
// §C API pin-down) — the taxonomy schema family: this package's FIRST real content.
// ONLY the three taxonomy artifacts' schemas land here (AD-7); the deferred
// `entry`/`backup-snapshot` schema families belong to their owning stories
// (E3/E7) and are NOT exported from the public entry (V1 creep guard).
//
// Closedness is a SCHEMA property, not a fixture hope (§B + risk R-002): every
// locked set is enforced STRICT — unknown keys/families/regions/type-keys REJECT
// (zod .strict() objects), and per-type option sets are exact-set refinements
// (no more, no less). Identifier-uniqueness closes in the SAME direction (A1 CP-1…CP-3):
// every repeatable collection rejects duplicated ids/names via ONE shared verdict helper.
// The wire shapes mirror the shipped artifacts in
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

/** A1 CP-3 — ONE shared uniqueness-aware set-equality verdict over a name/id collection: R-002's
 *  both directions (missing + extra vs the pinned set) AND identifier-uniqueness in one pass.
 *  Called with a collection against ITSELF it isolates the pure-uniqueness half — how the open
 *  collections (CP-1 tag ids · CP-2 distillery names) and the preselect sites reuse this same
 *  helper. Priority missing → extra → duplicate keeps every pre-A1 fixture's rejection class
 *  byte-identical to the old exactNames boolean (R-002 not weakened; §A1-3 re-proved both). */
type NameSetVerdict =
	| { ok: true }
	| { ok: false; kind: "missing"; missing: string[] }
	| { ok: false; kind: "extra"; extra: string[] }
	| { ok: false; kind: "duplicate"; duplicates: string[] };

function closedNameSet(actual: readonly string[], pinned: readonly string[]): NameSetVerdict {
	const missing = [...pinned].filter((p) => !actual.includes(p));
	if (missing.length > 0) return { ok: false, kind: "missing", missing };
	const extra = actual.filter((a) => !pinned.includes(a));
	if (extra.length > 0) return { ok: false, kind: "extra", extra };
	const seen = new Set<string>();
	const duplicates: string[] = [];
	for (const a of actual) {
		if (seen.has(a)) {
			if (!duplicates.includes(a)) duplicates.push(a);
		} else {
			seen.add(a);
		}
	}
	if (duplicates.length > 0) return { ok: false, kind: "duplicate", duplicates };
	return { ok: true };
}

/** Per-site failure wording (A1 CP-3): a duplication gets its OWN message naming the duplicated
 *  identifier — it must never surface under the site's closedness/preselection wording; missing/extra
 *  keep each site's pre-A1 closedness wording byte-for-byte. */
function closureFailure(
	verdict: NameSetVerdict,
	collectionPhrase: string,
	closednessMsg: string,
): string {
	if (!verdict.ok && verdict.kind === "duplicate")
		return `${collectionPhrase} carry a duplicated identifier '${verdict.duplicates[0]}' — identifiers must be unique within the collection`;
	return closednessMsg;
}

/** One flavor tag — exactly one family (the closed enum); optional retired marker (D-25-5). */
const TAG = z
	.object({
		id: z.string().min(1),
		label: z.string().min(1),
		family: z.enum([...FLAVOR_FAMILIES]),
		retired: z.boolean().optional(),
	})
	.strict();

/** A1 CP-1 — the tags array closes identifier-uniqueness at ARRAY level: a duplicated tag id REJECTS. */
const TAGS_ARRAY = z.array(TAG).refine(
	(tags) => {
		const ids = tags.map((t) => t.id);
		return closedNameSet(ids, ids).ok; // self-comparison isolates the uniqueness half
	},
	(tags) => {
		const ids = tags.map((t) => t.id);
		return { message: closureFailure(closedNameSet(ids, ids), "flavor lexicon tag ids", "") };
	},
);

export const FlavorLexiconSchema = z
	.object({ version: VERSION, meta: META.optional(), tags: TAGS_ARRAY })
	.strict();

/** One origin option — plain name (region/style/country entries). */
const OPTION_NAME = z.object({ name: z.string().min(1) }).strict();

const SCOTCH_OPTIONS = z.array(OPTION_NAME).refine(
	(opts) =>
		closedNameSet(
			opts.map((o) => o.name),
			SCOTCH_REGIONS,
		).ok,
	(opts) => ({
		message: closureFailure(
			closedNameSet(
				opts.map((o) => o.name),
				SCOTCH_REGIONS,
			),
			"scotch option names",
			"scotch options must be EXACTLY the six pinned regions (closedness)",
		),
	}),
);

export const OriginOptionsSchema = z
	.object({
		version: VERSION,
		meta: META.optional(),
		types: z
			.object({
				scotch: z.object({ kind: z.literal("region"), options: SCOTCH_OPTIONS }).strict(),
				bourbon: styleTrioEntry("bourbon"),
				rye: styleTrioEntry("rye"),
				american_single_malt: styleTrioEntry("american_single_malt"),
				rum: rumEntry(),
				irish: preselectEntry("irish", "Ireland"),
				japanese: preselectEntry("japanese", "Japan"),
				canadian: preselectEntry("canadian", "Canada"),
				world_whisky: freeEntry(),
				other: freeEntry(),
			})
			.strict(), // an invented 11th type key REJECTS (S3 closedness)
	})
	.strict();

/** The pinned style trio, exact-set options (a state-name like "Kentucky" rejects); A1 CP-3 —
 *  the typeKey labels this site's dups via the shared helper. */
function styleTrioEntry(typeKey: string) {
	return z
		.object({
			kind: z.literal("style"),
			options: z.array(OPTION_NAME).refine(
				(opts) =>
					closedNameSet(
						opts.map((o) => o.name),
						STYLE_TRIO,
					).ok,
				(opts) => ({
					message: closureFailure(
						closedNameSet(
							opts.map((o) => o.name),
							STYLE_TRIO,
						),
						`${typeKey} option names`,
						"options must be EXACTLY the founder-ruled style trio (closedness)",
					),
				}),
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
					if (
						!closedNameSet(
							opts.map((o) => o.name),
							RUM_PINNED_NAMES,
						).ok
					)
						return false;
					return opts.some((o) => o.name === "Agricole" && o.kind === "style");
				},
				(opts) => ({
					message: closureFailure(
						closedNameSet(
							opts.map((o) => o.name),
							RUM_PINNED_NAMES,
						),
						"rum option names",
						"rum options must be EXACTLY the six pinned countries + Other + the Agricole style chip (closedness)",
					),
				}),
			),
		})
		.strict();
}

/** A preselected-country type: first option = the pinned country, ≥1 alternative + Other. A1 CP-3 —
 *  the dup check consolidates onto the shared helper (self-comparison isolates uniqueness) and dups
 *  get their own per-site wording instead of surfacing under the preselection message; the rest of
 *  the entry's semantics are unchanged (behavior-preserving — S12's drift guard proves it). */
function preselectEntry(typeKey: string, country: string) {
	return z
		.object({
			kind: z.literal("country"),
			options: z.array(OPTION_NAME).refine(
				(opts) => {
					const names = opts.map((o) => o.name);
					if (!closedNameSet(names, names).ok) return false;
					return names.length >= 3 && names[0] === country && names.includes("Other");
				},
				(opts) => {
					const names = opts.map((o) => o.name);
					return {
						message: closureFailure(
							closedNameSet(names, names),
							`${typeKey} option names`,
							`options must lead with the preselection '${country}', carry ≥1 alternative + 'Other'`,
						),
					};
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
		name: z.string().refine((s) => s.trim().length > 0, {
			message: "distillery names are non-empty trimmed strings",
		}),
		types: z.array(z.enum([...SPIRIT_TYPE_KEYS])).min(1),
	})
	.strict();

/** A1 CP-2 — the distilleries array closes identifier-uniqueness at ARRAY level: a duplicated name REJECTS. */
const DISTILLERIES_ARRAY = z.array(DISTILLERY).refine(
	(records) => {
		const names = records.map((r) => r.name);
		return closedNameSet(names, names).ok; // self-comparison isolates the uniqueness half
	},
	(records) => {
		const names = records.map((r) => r.name);
		return { message: closureFailure(closedNameSet(names, names), "distillery names", "") };
	},
);

export const DistilleriesSchema = z
	.object({ version: VERSION, meta: META.optional(), distilleries: DISTILLERIES_ARRAY })
	.strict();
