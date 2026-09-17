// Story 5.1 — the pure palate derivation engine (FR-29; ARCHITECTURE §8:158-160).
// Purity (AD-2/AD-6): reads the entries argument only, writes nothing, holds no module state —
// same entries in, same claims out, forever. Imports NOTHING (store-free/RN-free/IO-free;
// scripts/gates/check-purity.sh keeps the domain scanned set import-pure). Copy-free: the engine
// owns no visible-language copy — 5.2/5.3 own all framing copy and threshold semantics.
//
// Honesty mechanics (§8): leanings come from flavor-FAMILY groupings, never raw tag counts —
// an entry counts once per family (membership set), and the leaning is the UNIQUE
// most-supported family (tie or none → null, never invented). Unset sliders (explicit `null`)
// are never counted; stored `0` is a value; 0.5 is answered but leans nowhere. Retired/unknown
// tag ids (absent from the CALLER-INJECTED tag→family mapping — the caller projects the bundled
// lexicon, entry-name/catalog-search injection precedent; ARCHITECTURE §6:126) contribute
// NOTHING: no floor support, no leanings, no observations — old data never fabricates new claims.
//
// Defensive fail-closed (entry-name.ts precedent): malformed inputs raise `TypeError` —
// non-array entries, non-object entries, non-function/non-string-returning resolver,
// non-array `flavorTags`, non-string tag elements, non-object intensity, and non-finite/
// out-of-range/NaN axis values. Degenerate corpora (empty record, single entry, all-unset)
// derive the valid structured result and never throw falsely.
//
// The output shape is the locked structured-claims contract 5.2–5.4 consume additively
// (epic contract 1): `flavor.families[]` (first-discovery order; per-family `observations`
// = supporting ENTRIES; `tags` = distinct resolved ids, first-observation order) +
// `flavor.leaning` + `intensity[]` over exactly the three locked axes in fixed order.
// Every object/array in the result is deeply frozen (additive-friendly lock).
// The budget is judged by packages/test-utils `judgeDerivationBudget` (NFR-11 < 100 ms,
// STRICT less-than) over the 2.6 v1-volume fixture — development-integrity gate lane ONLY
// (scripts/gates/check-palate-derivation-performance.sh); never device/frame evidence.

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

interface FamilyAccumulator {
	readonly family: string;
	observations: number;
	readonly tags: string[];
}

interface AxisStats {
	answered: number;
	low: number;
	high: number;
}

const EMPTY_AXIS_STATS: AxisStats = { answered: 0, low: 0, high: 0 };

export function derivePalate(input: PalateDerivationInput): PalateDerivation {
	if (typeof input !== "object" || input === null || Array.isArray(input)) {
		throw new TypeError("derivePalate: input must be an object");
	}
	if (!Array.isArray(input.entries)) {
		throw new TypeError("derivePalate: entries must be an array");
	}
	if (typeof input.familyForTag !== "function") {
		throw new TypeError("derivePalate: familyForTag must be a function");
	}

	const axisStats: Record<PalateIntensityAxis, AxisStats> = {
		sweetDry: { ...EMPTY_AXIS_STATS },
		lightFull: { ...EMPTY_AXIS_STATS },
		smoothPunchy: { ...EMPTY_AXIS_STATS },
	};
	const familyOrder: string[] = [];
	const familyIndex = new Map<string, FamilyAccumulator>();

	for (const entry of input.entries) {
		if (typeof entry !== "object" || entry === null || Array.isArray(entry)) {
			throw new TypeError("derivePalate: each entry must be an object");
		}

		// Flavor families: resolution is the caller's exact-match projection — the engine
		// normalizes nothing (case/whitespace variants never resolve). Unresolved ids are
		// excluded entirely: no family, no observation, no tag, no leaning support.
		if (entry.flavorTags !== null && entry.flavorTags !== undefined) {
			if (!Array.isArray(entry.flavorTags)) {
				throw new TypeError("derivePalate: entry flavorTags must be an array or null");
			}
			const supportingFamilies = new Set<string>();
			for (const tag of entry.flavorTags) {
				if (typeof tag !== "string") {
					throw new TypeError("derivePalate: each flavor tag must be a string");
				}
				const family = input.familyForTag(tag);
				if (family === null || family === undefined) continue;
				if (typeof family !== "string") {
					throw new TypeError(
						`derivePalate: familyForTag must return a string, null, or undefined (got ${typeof family} for a resolved tag)`,
					);
				}
				if (family.trim().length === 0) continue;
				let accumulator = familyIndex.get(family);
				if (accumulator === undefined) {
					accumulator = { family, observations: 0, tags: [] };
					familyIndex.set(family, accumulator);
					familyOrder.push(family);
				}
				if (!supportingFamilies.has(family)) {
					// Membership-set semantics: multiple tags of one family never multiply
					// that family's contribution — the entry counts once.
					supportingFamilies.add(family);
					accumulator.observations += 1;
				}
				if (!accumulator.tags.includes(tag)) accumulator.tags.push(tag);
			}
		}

		// Intensity: only the locked axes are read; explicit `null`/absent are unset and
		// never counted; a present value must be a finite number in [0, 1] (0 IS a value).
		if (entry.intensity !== null && entry.intensity !== undefined) {
			if (typeof entry.intensity !== "object" || Array.isArray(entry.intensity)) {
				throw new TypeError("derivePalate: entry intensity must be an object or null");
			}
			const values = entry.intensity as Record<string, unknown>;
			for (const axis of PALATE_INTENSITY_AXES) {
				const value = values[axis];
				if (value === null || value === undefined) continue;
				if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 1) {
					throw new TypeError(
						`derivePalate: intensity value for ${axis} must be null or a finite number in [0, 1]`,
					);
				}
				const stats = axisStats[axis];
				stats.answered += 1;
				if (value < 0.5) stats.low += 1;
				else if (value > 0.5) stats.high += 1;
			}
		}
	}

	// Leaning: the UNIQUE max by observations — a tie invents nothing, an empty derivation
	// invents nothing. Discovery order with tie-reset keeps the first-observed max honest.
	let leaning: string | null = null;
	let bestObservations = 0;
	let tie = false;
	for (const family of familyOrder) {
		const observations = familyIndex.get(family)?.observations ?? 0;
		if (observations > bestObservations) {
			bestObservations = observations;
			leaning = family;
			tie = false;
		} else if (observations === bestObservations) {
			tie = true;
		}
	}
	if (tie || bestObservations === 0) leaning = null;

	const families: PalateFamilyClaim[] = familyOrder.map((family) => {
		const accumulator = familyIndex.get(family);
		return Object.freeze({
			family: accumulator?.family ?? family,
			observations: accumulator?.observations ?? 0,
			tags: Object.freeze([...(accumulator?.tags ?? [])]),
		});
	});
	const intensity: PalateIntensityClaim[] = PALATE_INTENSITY_AXES.map((axis) => {
		const stats = axisStats[axis];
		const pole: "low" | "high" | null =
			stats.low > stats.high ? "low" : stats.high > stats.low ? "high" : null;
		return Object.freeze({ axis, answered: stats.answered, pole });
	});

	return Object.freeze({
		flavor: Object.freeze({ families: Object.freeze(families), leaning }),
		intensity: Object.freeze(intensity),
	});
}
