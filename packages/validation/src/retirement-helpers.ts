// Story 2.5 (AC2 Then; spec D-25-5 + test-design-story-2-5.md §C) — the AD-6
// retirement mechanism and version-map helpers, placed in this package's public
// entry per the spine Structural Seed ("taxonomy" → packages/validation). Pure:
// they operate on already-parsed artifact values (no zod import needed), so they
// stay plain-node testable and serve E3 chips, detail/edit verbatim rendering,
// AND E5's derivePalate derivation-ignore arm against this story's fixture class.
//
//   activeTags(lexicon)         → the ACTIVE tag projection EXCLUDING retired-marked values
//   resolveTagLabel(lexicon,id) → the VERBATIM label covering ACTIVE and RETIRED ids alike;
//                                  unknown (never-seen) id ⇒ null, never a throw
//   taxonomyVersionMap(trio)    → { distilleries, flavorLexicon, originOptions } version map
//                                  feeding D-25-4's device-local meta recording

/** The tag record shape the helpers consume structurally (validated upstream by FlavorLexiconSchema). */
interface TagLike {
	id?: string;
	label?: string;
	family?: unknown;
	retired?: boolean;
}

function tagList(lexicon: unknown): TagLike[] {
	if (typeof lexicon !== "object" || lexicon === null) return [];
	const tags = (lexicon as { tags?: unknown }).tags;
	if (!Array.isArray(tags)) return [];
	return tags.filter((t): t is TagLike => typeof t === "object" && t !== null);
}

/** The ACTIVE set: every tag EXCEPT the retired-marked ones (AD-6 derivation-ignore mechanism). */
export function activeTags(lexicon: unknown): TagLike[] {
	return tagList(lexicon).filter((t) => t.retired !== true);
}

/** ID → label resolution covering ACTIVE and RETIRED ids alike VERBATIM; unknown id ⇒ null (never a throw). */
export function resolveTagLabel(lexicon: unknown, tagId: string): string | null {
	for (const t of tagList(lexicon)) {
		if (t.id === tagId && typeof t.label === "string") return t.label;
	}
	return null;
}

function versionOf(artifact: unknown): number {
	const v =
		typeof artifact === "object" && artifact !== null
			? (artifact as { version?: unknown }).version
			: undefined;
	return typeof v === "number" ? v : 0;
}

/** The per-artifact version map ({ distilleries, flavorLexicon, originOptions }) over a parsed trio. */
export function taxonomyVersionMap(parsedArtifacts: unknown): Record<string, number> {
	const rec =
		typeof parsedArtifacts === "object" && parsedArtifacts !== null
			? (parsedArtifacts as Record<string, unknown>)
			: {};
	return {
		distilleries: versionOf(rec.distilleries),
		flavorLexicon: versionOf(rec.flavorLexicon),
		originOptions: versionOf(rec.originOptions),
	};
}
