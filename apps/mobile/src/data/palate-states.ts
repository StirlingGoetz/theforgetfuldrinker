// Story 5.2 (FR-30/FR-31) — the app-side threshold/state decision module for the
// palate home route. Pure, copy-free, store-free page-side decisions riding the
// locked 5.1 `derivePalate` output additively: no fork, no re-derivation, no
// threshold leakage into `packages/domain` (the engine owns claims; this module
// owns ONLY the display policy).
//
// Threshold policy (FR-30):
//   - PATTERN FLOOR = 3: no interpretive claim without >= 3 supporting entries.
//     The floor is applied INDEPENDENTLY per subsection — a subsection below the
//     floor mutes ONLY its own interpretive claim and never mutes a compliant
//     sibling subsection.
//   - Observations (raw supporting counts) pass through verbatim at ANY count,
//     including 1 and 2 (below floor): withholding a claim never withholds the
//     subsection's Observations.
//   - FULL VIEW = 10: at 10+ entries the page renders the Full view.
//   - Threshold numbers live HERE only; they never enter user-facing copy (the
//     dedicated copy gate `check-palate-copy-thresholds.sh` proves the 3-never /
//     10-whitelist rule over the strings table and inline copy channels).
//
// State policy (FR-31): five data-driven states from the entry count —
//   0 → zero · 1–2 → near-empty · 3–9 → emerging · 10+ → full — plus the two
//   failure arms: the derivation-failure arm (engine threw) and the store-read
//   failure arm (read seam rejected), which are DISTINCT decisions (pinned
//   story decision: each failure surface renders its own frozen Quiet-Error
//   pair; NFR-9 one-code-per-surface).
//
// The output is a plain serializable decision: family/axis subsections mirror
// the engine output verbatim (first-discovery family order, locked axis order,
// verbatim observations), the leaning passes through unmodified, and no string
// in the output is user-facing copy (U02-3 copy-free contract). Same input in,
// same decision out; the input is never mutated.
import type { PalateDerivation, PalateIntensityAxis } from "@forgetfuldrinker/domain";

/** FR-30: no interpretive claim without >= 3 supporting entries (per subsection). */
export const PALATE_PATTERN_FLOOR = 3;

/** FR-30: the Full view begins at 10+ entries. */
export const PALATE_FULL_VIEW_MINIMUM = 10;

export type PalateStateInput =
	| Readonly<{ stage: "ok"; entryCount: number; derivation: PalateDerivation }>
	| Readonly<{ stage: "read-failed" }>
	| Readonly<{ stage: "derive-failed" }>;

export type PalateSubsectionDecision =
	| Readonly<{
			subsection: "family";
			family: string;
			/** Supporting ENTRIES, verbatim from the engine output. */
			observations: number;
			claimAllowed: boolean;
	  }>
	| Readonly<{
			subsection: "axis";
			axis: PalateIntensityAxis;
			/** Answered entries, verbatim from the engine output. */
			observations: number;
			claimAllowed: boolean;
	  }>;

interface PalateClaimsStateBase {
	readonly entryCount: number;
	/** Engine leaning, verbatim (never re-derived, never fabricated). */
	readonly leaning: string | null;
	readonly subsections: readonly PalateSubsectionDecision[];
}

export type PalateStateDecision =
	| Readonly<{ state: "full" } & PalateClaimsStateBase>
	| Readonly<{ state: "emerging" } & PalateClaimsStateBase>
	| Readonly<{ state: "near-empty"; entryCount: number }>
	| Readonly<{ state: "zero" }>
	| Readonly<{ state: "read-failed" }>
	| Readonly<{ state: "derive-failed" }>;

function assertDerivationShape(derivation: PalateDerivation): void {
	if (
		typeof derivation !== "object" ||
		derivation === null ||
		!Array.isArray(derivation.flavor?.families) ||
		!Array.isArray(derivation.intensity) ||
		(derivation.flavor.leaning !== null && typeof derivation.flavor.leaning !== "string")
	) {
		throw new TypeError("Palate state decision received a malformed derivation");
	}
}

function assertEntryCount(entryCount: number): void {
	if (!Number.isInteger(entryCount) || entryCount < 0) {
		throw new TypeError("Palate state decision received a malformed entry count");
	}
}

/**
 * Pure five-state mapping over (entryCount, derivation | failure stage).
 * Fail-closed on malformed inputs (house TypeError convention); deterministic;
 * never mutates the derivation; never invents claims, leaning, or copy.
 */
export function decidePalateState(input: PalateStateInput): PalateStateDecision {
	if (input.stage === "derive-failed") {
		return { state: "derive-failed" };
	}
	if (input.stage === "read-failed") {
		return { state: "read-failed" };
	}
	assertEntryCount(input.entryCount);
	assertDerivationShape(input.derivation);
	const { entryCount, derivation } = input;
	if (entryCount >= PALATE_FULL_VIEW_MINIMUM) {
		return {
			state: "full",
			entryCount,
			leaning: derivation.flavor.leaning,
			subsections: subsectionDecisions(derivation),
		};
	}
	if (entryCount >= PALATE_PATTERN_FLOOR) {
		return {
			state: "emerging",
			entryCount,
			leaning: derivation.flavor.leaning,
			subsections: subsectionDecisions(derivation),
		};
	}
	if (entryCount >= 1) {
		return { state: "near-empty", entryCount };
	}
	return { state: "zero" };
}

/**
 * Mirror the engine's subsections verbatim with the INDEPENDENT per-subsection
 * floor applied: family claims keep the engine's first-discovery order and
 * verbatim observations; intensity subsections ride the locked axis order with
 * verbatim answered counts. Observations always pass through — only
 * `claimAllowed` flips at the floor.
 */
function subsectionDecisions(derivation: PalateDerivation): readonly PalateSubsectionDecision[] {
	const families: readonly PalateSubsectionDecision[] = derivation.flavor.families.map((claim) => ({
		subsection: "family" as const,
		family: claim.family,
		observations: claim.observations,
		claimAllowed: claim.observations >= PALATE_PATTERN_FLOOR,
	}));
	const axes: readonly PalateSubsectionDecision[] = derivation.intensity.map((claim) => ({
		subsection: "axis" as const,
		axis: claim.axis,
		observations: claim.answered,
		claimAllowed: claim.answered >= PALATE_PATTERN_FLOOR,
	}));
	return [...families, ...axes];
}
