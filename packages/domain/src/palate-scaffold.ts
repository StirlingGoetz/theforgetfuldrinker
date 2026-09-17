// ATDD RED SCAFFOLD — Story 5.1 (3.8 draft-payload.ts / 4.8 edit-save-scaffold.ts precedent:
// replaced + deleted at implementation, NEVER extended). NOT PRODUCTION; zero production files
// are edited at scaffold time; `packages/domain/src/palate.ts` stays uncreated until DEV Task 2.
//
// Deliberately implements the Story 5.1 `derivePalate` contract with exactly the WRONG honesty
// semantics the 5.1-UNIT-001..005 red families falsify (test-design-story-5-1 brief):
//   - purity: mutates the caller's tag arrays in place (P01-2 mutation negative control);
//   - family grouping: groups by RAW TAG ID and counts raw tag instances — the ARCHITECTURE §8
//     dishonesty ("a lexicon with many smoke tags biases the profile") — never the caller's
//     family groupings (P02-1/P02-2);
//   - leaning: raw instance counts, ties resolved to the first family instead of null (P02-2);
//   - unset exclusion: explicit `null` fabricated as the 0.5 midpoint, stored `0` treated as
//     unset (P03-1/P03-2/P03-3 — both directions wrong);
//   - retired exclusion: tag ids absent from the injected mapping are bucketed as "__retired"
//     and fully counted — floor support, leanings, observations (P04-1..P04-3);
//   - defensive inputs: no validation at all — malformed corpora are silently tolerated
//     instead of failing closed with `TypeError` (P05-1/P05-2).
// The TYPES below are the CONTRACT (the locked, additive-friendly shape 5.2–5.4 consume);
// only the runtime semantics are wrong.

export type PalateIntensityAxis = "sweetDry" | "lightFull" | "smoothPunchy";

export const PALATE_INTENSITY_AXES: readonly PalateIntensityAxis[] = [
	"sweetDry",
	"lightFull",
	"smoothPunchy",
] as const;

export type PalateIntensityInput = Readonly<Partial<Record<PalateIntensityAxis, number | null>>>;

export type PalateEntryInput = Readonly<{
	flavorTags?: readonly string[] | null;
	intensity?: PalateIntensityInput | null;
}>;

export type PalateFamilyResolver = (tagId: string) => string | null | undefined;

export type PalateDerivationInput = Readonly<{
	entries: readonly PalateEntryInput[];
	familyForTag: PalateFamilyResolver;
}>;

export type PalateFamilyClaim = Readonly<{
	family: string;
	/** Supporting ENTRIES (an entry counts once per family — membership set, never tag instances). */
	observations: number;
	/** Distinct resolved tag ids in this family, first-observation order. */
	tags: readonly string[];
}>;

export type PalateIntensityClaim = Readonly<{
	axis: PalateIntensityAxis;
	/** Answered entries: explicit `null` never counted; stored `0` is a value; 0.5 is answered. */
	answered: number;
	/** Majority side of answered positions (<0.5 low / >0.5 high); tie or no answers → null. */
	pole: "low" | "high" | null;
}>;

export type PalateDerivation = Readonly<{
	flavor: Readonly<{
		families: readonly PalateFamilyClaim[];
		/** Unique most-supported family; no resolved tags or a tie → null (never invented). */
		leaning: string | null;
	}>;
	/** Exactly the three locked axes, fixed order. */
	intensity: readonly PalateIntensityClaim[];
}>;

export function derivePalate(input: PalateDerivationInput): PalateDerivation {
	// WRONG (purity + defensive): no validation, and the entries are consumed destructively.
	const entries = input.entries;
	const byTag = new Map<string, number>();
	const intensityAnswered: Record<string, number> = {};
	const intensityPole: Record<string, "low" | "high" | null> = {};
	for (const axis of PALATE_INTENSITY_AXES) {
		intensityAnswered[axis] = 0;
		intensityPole[axis] = null;
	}
	for (const entry of entries) {
		const tags = entry.flavorTags ?? [];
		// WRONG (purity): in-place sort of the CALLER's array (mutation negative control).
		if (Array.isArray(tags)) (tags as string[]).sort();
		for (const tag of tags) {
			// WRONG (family grouping): the raw tag id IS the "family"; instances accumulate.
			// WRONG (retired exclusion): unresolved ids are bucketed and fully counted.
			const resolved = input.familyForTag(tag);
			const key = typeof resolved === "string" && resolved.length > 0 ? resolved : "__retired";
			byTag.set(key, (byTag.get(key) ?? 0) + 1);
		}
		const intensity = entry.intensity ?? {};
		for (const axis of PALATE_INTENSITY_AXES) {
			const raw = intensity[axis];
			// WRONG (unset exclusion): null fabricated as the 0.5 midpoint; 0 treated as unset.
			const value = raw === null || raw === undefined ? 0.5 : raw;
			if (typeof value !== "number" || !Number.isFinite(value) || value === 0) continue;
			intensityAnswered[axis] += 1;
			intensityPole[axis] = value < 0.5 ? "low" : value > 0.5 ? "high" : null;
		}
	}
	const families = [...byTag.entries()].map(([family, observations]) =>
		Object.freeze({ family, observations, tags: Object.freeze([family]) }),
	);
	// WRONG (leaning): raw instance counts; ties keep the first family instead of resolving null.
	let leaning: string | null = null;
	let best = 0;
	for (const claim of families) {
		if (claim.observations > best) {
			best = claim.observations;
			leaning = claim.family;
		}
	}
	return deepFreeze({
		flavor: Object.freeze({ families: Object.freeze(families), leaning }),
		intensity: Object.freeze(
			PALATE_INTENSITY_AXES.map((axis) =>
				Object.freeze({
					axis,
					answered: intensityAnswered[axis],
					pole: intensityPole[axis],
				}),
			),
		),
	});
}

function deepFreeze<T>(value: T): T {
	if (value !== null && typeof value === "object") {
		for (const key of Object.keys(value as Record<string, unknown>)) {
			deepFreeze((value as Record<string, unknown>)[key]);
		}
		Object.freeze(value);
	}
	return value;
}
