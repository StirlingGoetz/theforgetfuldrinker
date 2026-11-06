// Cask-complete flavors + visual flavor finder (spec 2026-10-31; sixth lens per
// spec-exhaustive-flavor-coverage.md 2026-11-06) — the pure cask lens data
// module. Single source of truth for the SIX casks (Ex-Bourbon, Sherry, Cabernet
// Sauvignon, Madeira, Port, Rum): ordered id + flavorIds only — every
// user-facing word (cask names, glyphs, announcement template) stays in the
// strings table (`apps/mobile/src/strings/en.ts`), and every flavor id is
// validated against the bundled validated lexicon projection
// (`flavorOptions`) AT IMPORT, fail-closed: an id that does not resolve to an
// active tag can never reach a lens card. Closed taxonomy holds — the lens
// invents no flavors, it only GROUPS existing bundled tags into cask
// signatures. L1 pure module: zero RN/Expo imports (Node-lane tested).
//
// Out of scope (spec Never): the Sherry/Tokaj/Cognac recorded-future set was
// renegotiated 2026-11-06 (founder request) — Sherry landed as the sixth lens
// (position 2, the classic Irish-pot-still pairing) with the oloroso/PX
// signature Dried Fruit · Walnut · Raisin. Casks beyond these six remain out of
// scope (Tokaj/Cognac/virgin-oak are recorded future additions); a seventh
// cask is an explicit spec change, never a silent data edit — the count/order
// is pinned by the colocated test.

import { flavorOptions } from "./flavor-options.ts";

/** One cask lens entry: the stable cask id and its signature flavor ids in
 * card/signature-line order. Labels are resolved at render time from the
 * validated lexicon projection — never stored here. */
export interface CaskLensItem {
	readonly id: string;
	readonly flavorIds: readonly string[];
}

/** The six casks, in card order (Sherry second — the founder-named Irish
 * quick-access gap). The Rum cask's signature (Dried Fruit · Raisin ·
 * Molasses) and Ex-Bourbon's (Vanilla · Honey · Caramel) are spec-pinned;
 * the remaining four compose the owner-named signatures from the bundled
 * tags. */
const CASK_LENS_DEFINITION: readonly CaskLensItem[] = [
	{ id: "ex-bourbon", flavorIds: ["flavor-vanilla", "flavor-honey", "flavor-caramel"] },
	{
		id: "sherry",
		flavorIds: ["flavor-dried-fruit", "flavor-walnut", "flavor-raisin"],
	},
	{
		id: "cab-sauvignon",
		flavorIds: ["flavor-red-berries", "flavor-grapes", "flavor-spice"],
	},
	{ id: "madeira", flavorIds: ["flavor-dried-fruit", "flavor-ginger", "flavor-spice"] },
	{ id: "port", flavorIds: ["flavor-chocolate", "flavor-berries", "flavor-plums"] },
	{ id: "rum", flavorIds: ["flavor-dried-fruit", "flavor-raisin", "flavor-molasses"] },
];

/**
 * Fail-closed lens validation: every cask id unique and nonblank, every
 * flavorIds entry a nonblank string that RESOLVES in the validated
 * `flavorOptions` projection, every signature non-empty. Malformed input
 * raises `TypeError` at the call site — for the bundled lens that is import
 * time, so a drifted lexicon/lens pairing fails loudly at boot instead of
 * rendering a dead card. Returns a frozen copy; the input is never mutated.
 */
export function validateCaskLens(
	definitions: readonly unknown[],
	options: ReadonlyArray<{ id: string; label: string }>,
): readonly CaskLensItem[] {
	if (!Array.isArray(definitions)) {
		throw new TypeError("Cask lens definitions must be an array");
	}
	const knownIds = new Set(
		(Array.isArray(options) ? options : [])
			.filter((option): option is { id: string; label: string } => typeof option?.id === "string")
			.map((option) => option.id),
	);
	const seenCaskIds = new Set<string>();
	const validated: CaskLensItem[] = [];
	for (const definition of definitions) {
		if (definition === null || typeof definition !== "object") {
			throw new TypeError("Cask lens entry must be an object");
		}
		const candidate = definition as { id?: unknown; flavorIds?: unknown };
		if (typeof candidate.id !== "string" || candidate.id.length === 0) {
			throw new TypeError("Cask lens entry requires a nonblank string id");
		}
		if (seenCaskIds.has(candidate.id)) {
			throw new TypeError(`Cask lens carries a duplicated cask id: ${candidate.id}`);
		}
		seenCaskIds.add(candidate.id);
		if (!Array.isArray(candidate.flavorIds) || candidate.flavorIds.length === 0) {
			throw new TypeError(`Cask lens '${candidate.id}' requires a non-empty flavorIds array`);
		}
		const flavorIds: string[] = [];
		for (const flavorId of candidate.flavorIds) {
			if (typeof flavorId !== "string" || flavorId.length === 0) {
				throw new TypeError(
					`Cask lens '${candidate.id}' carries a non-string/blank flavor id: ${String(flavorId)}`,
				);
			}
			if (!knownIds.has(flavorId)) {
				throw new TypeError(
					`Cask lens '${candidate.id}' carries flavor id '${flavorId}' absent from the validated bundled lexicon — fail-closed`,
				);
			}
			flavorIds.push(flavorId);
		}
		validated.push({ id: candidate.id, flavorIds: Object.freeze(flavorIds) });
	}
	if (validated.length === 0) {
		throw new TypeError("Cask lens definitions must be non-empty");
	}
	return Object.freeze(validated);
}

/** The validated lens, resolved once at import against the bundled projection. */
export const CASK_LENS: readonly CaskLensItem[] = validateCaskLens(
	CASK_LENS_DEFINITION,
	flavorOptions.options,
);
