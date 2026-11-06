// Exhaustive flavor coverage (spec-exhaustive-flavor-coverage.md, 2026-11-06)
// — the pure custom-flavor decisions. The picker's escape hatch for a flavor
// the pre-made list does not carry: a free-text id rides the EXISTING
// unknown-id rails (stored verbatim in `flavor_tags`, rendered verbatim by the
// detail view's `?? tag` fallback, held/removed as a "Your flavors" tile) and
// is EXCLUDED from palate derivation by construction — it never resolves in
// the lexicon, so `derivePalate` treats it exactly like a retired id: zero
// contribution to leanings, patterns, or observations (founder-ruled
// 2026-11-06). Pure/copy-free/store-free/RN-free (Node-lane tested); the
// candidate id IS the normalized visible text — pretty in every verbatim rail.

/** The custom-text product cap. Well inside the restore validator's 128-char
 * flavor-id bound (restore-decisions.ts), so the app's own entries always
 * restore. A longer query keeps the no-match line but never gains the Add
 * affordance (never a silent truncation). */
export const FLAVOR_CUSTOM_MAX_LENGTH = 40;

/** The canonical (bundled-lexicon) id shape. Retired-canonical ids keep this
 * prefix; free-text customs can NEVER take it (the Add affordance is
 * shape-guarded), so the two unknown-id classes stay disjoint. One owner for
 * the shape contract — `edit-form-decisions.ts` consumes it for the
 * retired-note re-scope. */
export const RETIRED_FLAVOR_ID_PREFIX = "flavor-";

/** True only for ids shaped like bundled-lexicon (possibly retired) tags. */
export function isRetiredFlavorIdShape(id: string): boolean {
	return id.startsWith(RETIRED_FLAVOR_ID_PREFIX);
}

/**
 * The whitespace-collapsed, trimmed candidate text — NO cap. The picker guards
 * the cap EXPLICITLY against this value (the Add affordance hides beyond
 * `FLAVOR_CUSTOM_MAX_LENGTH`; a long query is never silently truncated into a
 * shorter custom).
 */
export function collapseCustomFlavorText(input: unknown): string {
	if (typeof input !== "string") return "";
	return input.replace(/\s+/g, " ").trim();
}

/**
 * The normalized custom-flavor id: internal whitespace runs collapse to
 * single spaces, the value is trimmed, then capped at
 * `FLAVOR_CUSTOM_MAX_LENGTH` characters (the cap re-trims so it never lands on
 * a trailing space). A non-string or whitespace-only input resolves to "" —
 * never a throw, never a blank custom.
 */
export function normalizeCustomFlavorText(input: unknown): string {
	const collapsed = collapseCustomFlavorText(input);
	return collapsed.slice(0, FLAVOR_CUSTOM_MAX_LENGTH).trimEnd();
}

/**
 * Case/whitespace-insensitive "already held" check for a candidate custom id,
 * so a re-typed variant of a held custom never duplicates (the custom's
 * module-own fold: trim + collapse + lowercase — a pure dedupe class, not the
 * search matcher). Non-string entries contribute nothing; a malformed
 * selection is never a hit.
 */
export function customIdHeld(selection: readonly unknown[], candidateId: string): boolean {
	if (!Array.isArray(selection) || typeof candidateId !== "string") return false;
	const fold = (value: string) => value.replace(/\s+/g, " ").trim().toLowerCase();
	const candidate = fold(candidateId);
	if (candidate.length === 0) return false;
	for (const tag of selection) {
		if (typeof tag !== "string" || tag.length === 0) continue;
		if (fold(tag) === candidate) return true;
	}
	return false;
}

/**
 * The held ids that belong to the CUSTOM class: unknown to the lexicon AND
 * not `flavor-`-shaped (the retired-canonical class keeps the edit page's
 * "Still saved:" note — the two classes never double-display). First
 * occurrence wins (display-only dedupe), junk/non-string entries contribute
 * nothing, and malformed inputs resolve to the empty list.
 */
export function listCustomFlavorIds(
	selection: readonly unknown[],
	knownFlavorOptionIds: readonly string[],
): string[] {
	if (!Array.isArray(selection) || !Array.isArray(knownFlavorOptionIds)) return [];
	const known = new Set(knownFlavorOptionIds);
	const seen = new Set<string>();
	const customIds: string[] = [];
	for (const tag of selection) {
		if (typeof tag !== "string" || tag.length === 0) continue;
		if (known.has(tag)) continue;
		if (isRetiredFlavorIdShape(tag)) continue;
		if (seen.has(tag)) continue;
		seen.add(tag);
		customIds.push(tag);
	}
	return customIds;
}
