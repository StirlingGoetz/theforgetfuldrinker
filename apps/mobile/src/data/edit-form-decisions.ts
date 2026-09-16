// Story 4.7 — the edit form's production decision module (4.7-UNIT-001; the
// deliberately wrong RED scaffold is REPLACED, never extended — the 3.8
// `draft-payload.ts` precedent). Pure, RN-free, copy-free: stored shapes in,
// contracted decisions out. The pre-fill decisions (slider/text/flavor) are
// consumed by the edit page (`app/entry/[id]/edit.tsx`); `decideOriginRekey`
// and `toggleFlavorSelection` are the RN-free mirrors of the COMPONENT-OWNED
// behaviors (the E3 `ChipGroup` adaptive clear-only-invalid effect and its
// `nextSelection` carry) — the edit page never re-implements the cascade
// (story guardrail: clearing binds to the re-key EVENT, load never clears,
// no preselection seeding); the mirrors exist so the re-key/toggle contract
// stays provable in the plain-Node lane over the same seam the L3 suite feeds.
//
// Contracted decisions (story T3–T5/T8 + U01/U02):
//   - decideOriginRekey: clear-only-invalid — a selection valid under the new
//     type's option set survives silently; empty stays empty (no preselection
//     seeding — capture's `irish→Ireland` map has NO edit surface); an invalid
//     or held-retired id clears exactly once per transition.
//   - decideSliderValue: unset-null — stored `null` resolves hollow, stored
//     `0` is a value, malformed resolves absent (never fabricated).
//   - decideTextValue: cleared-accepted — an explicitly cleared empty string
//     is a value (never dropped, never coerced); absent resolves absent.
//   - decideFlavorTags / toggleFlavorSelection: held unknown/retired ids ride
//     verbatim in stored order — never choices, never dropped (round-trip-safe
//     for 4.8's touched-only save).

export interface EditOriginRekeyDecision {
	/** The origin selection under the new type's option set. */
	selection: string | null;
	/** True exactly when this transition cleared a previously selected origin. */
	cleared: boolean;
}

export function decideOriginRekey(
	_newType: string,
	selectedOrigin: string | null,
	originIdsForType: readonly string[],
): EditOriginRekeyDecision {
	if (selectedOrigin === null) return { selection: null, cleared: false };
	return originIdsForType.includes(selectedOrigin)
		? { selection: selectedOrigin, cleared: false }
		: { selection: null, cleared: true };
}

export function decideSliderValue(stored: unknown): number | null {
	return typeof stored === "number" && Number.isFinite(stored) ? stored : null;
}

export function decideTextValue(stored: unknown): string | null {
	return typeof stored === "string" ? stored : null;
}

export function decideFlavorTags(stored: unknown): string[] {
	if (!Array.isArray(stored)) return [];
	return stored.filter((tag): tag is string => typeof tag === "string");
}

export function toggleFlavorSelection(
	selected: readonly string[],
	id: string,
	_visibleOptionIds: readonly string[],
): string[] {
	// The full selection carries held ids verbatim — never filtered against the
	// visible options (the component-owned `nextSelection` behaves identically).
	return selected.includes(id) ? selected.filter((value) => value !== id) : [...selected, id];
}
