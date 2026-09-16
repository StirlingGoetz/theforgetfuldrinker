// Story 4.7 ATDD RED scaffold (4.7-UNIT-001) — DELIBERATELY WRONG. REPLACE,
// NEVER EXTEND. This is the 3.8 `draft-payload.ts` scaffold precedent: the
// module below is a runnable stub whose body embodies exactly the story's
// named failure modes (silent re-key loss, captured-data fabrication, held-id
// drop, placeholder-as-value), so every contracted decision arm in
// `edit-form-decisions.atdd.test.ts` FAILS for the right reason before DEV
// Task 3/4 land. Story 4.7's DEV step REPLACES this file's contents with the
// production decisions (the suite's oracles are computed in-test from the
// story-pinned contract and never from this module). Zero RN/Expo imports —
// the mobile Node wrapper consumes it.
//
// Contracted decision surface (story T3–T5/T8 + U01/U02):
//   - decideOriginRekey: clear-only-invalid (component-owned adaptive effect's
//     decision, mirrored pure) — valid selections survive silently, empty
//     stays empty (no preselection seeding — capture's `irish→Ireland` map has
//     NO edit surface), invalid/held-retired ids clear exactly once.
//   - decideSliderValue: unset-null — stored `null` resolves hollow, stored
//     `0` is a value, malformed resolves absent (never fabricated).
//   - decideTextValue: cleared-accepted — an explicitly cleared empty string
//     is a value (never dropped, never coerced); absent resolves absent.
//   - decideFlavorTags / toggleFlavorSelection: held unknown/retired ids ride
//     verbatim in stored order — never choices, never dropped (round-trip-safe
//     for 4.8's touched-only save).

import { flavorOptions } from "./flavor-options.ts";

export interface EditOriginRekeyDecision {
	/** The origin selection under the new type's option set. */
	selection: string | null;
	/** True exactly when this transition cleared a previously selected origin. */
	cleared: boolean;
}

const flavorOptionIds: ReadonlySet<string> = new Set(flavorOptions.options.map((tag) => tag.id));

export function decideOriginRekey(
	_newType: string,
	_selectedOrigin: string | null,
	_originIdsForType: readonly string[],
): EditOriginRekeyDecision {
	// WRONG (capture-cascade fabrication class): clears unconditionally AND
	// seeds the new corpus's first option — a change to stored data the user
	// never made, plus a false "cleared" announcement trigger on empty re-keys.
	return { selection: _originIdsForType[0] ?? null, cleared: true };
}

export function decideSliderValue(stored: unknown): number | null {
	// WRONG (R47-3 fabrication class): fabricates the answered midpoint for
	// unset and malformed values — editing must never fabricate data the user
	// never gave.
	return typeof stored === "number" && Number.isFinite(stored) ? stored : 0.5;
}

export function decideTextValue(stored: unknown): string | null {
	// WRONG (R47-2/R47-4 inversions): an absent stored value fabricates an
	// empty-value presence, and an explicitly cleared empty string is dropped
	// to absent — cleared-to-empty is a VALUE the 4.8 save must see.
	if (stored === null) return "";
	if (stored === undefined) return null;
	if (typeof stored === "string") return stored === "" ? null : stored;
	return "";
}

export function decideFlavorTags(stored: unknown): string[] {
	// WRONG (R47-2 held-id drop): filters the stored selection against the
	// bundled lexicon, silently dropping unknown/retired ids that must ride
	// verbatim in stored order (round-trip-safe for 4.8).
	if (!Array.isArray(stored)) return [];
	return stored.filter((tag): tag is string => typeof tag === "string" && flavorOptionIds.has(tag));
}

export function toggleFlavorSelection(
	selected: readonly string[],
	id: string,
	visibleOptionIds: readonly string[],
): string[] {
	// WRONG (R47-2 held-id drop through toggles): strips every selection member
	// that is not a visible option — held unknown/retired ids must SURVIVE
	// toggles verbatim (they never render as chips and never become choices).
	const next = selected.includes(id) ? selected.filter((value) => value !== id) : [...selected, id];
	const visible = new Set(visibleOptionIds);
	return next.filter((value) => visible.has(value));
}
