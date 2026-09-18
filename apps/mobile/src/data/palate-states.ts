// RED SCAFFOLD — not production behavior; Story 5.2 dev task must REPLACE it,
// never extend it (the 3.8 `draft-payload.ts` / 4.7 `edit-form-decisions.ts`
// deliberately-wrong-scaffold precedent). This stub exists ONLY so the
// 5.2-UNIT-001/002 acceptance scaffolds (`palate-states.test.ts`) fail as
// behavioral expected-vs-received REDs instead of import/compile failures
// (test-design-story-5-2 L143: import/compile/skip/zero-work failures are never
// accepted as RED). It is importable, never throws, and is deliberately wrong
// on EVERY planned axis:
//   - WRONG floor (>= 4 instead of PATTERN FLOOR = 3),
//   - WRONG independence (one global AND-floor mutes every subsection),
//   - WRONG observations pass-through (below-floor counts zeroed),
//   - WRONG axis projection (the intensity subsections are dropped entirely),
//   - WRONG leaning pass-through (always null),
//   - WRONG state boundaries (>= 9 Full, 1–8 Emerging, 0 Near-empty),
//   - WRONG failure mapping (both failure stages collapse into a fabricated
//     Near-empty state instead of their own arms),
//   - WRONG purity (imports the strings table and embeds a copy cell in the
//     decision output — U02-3's copy-free/import-scan arms fail against this).
// The production module is pure, copy-free, store-free page-side decisions:
// PATTERN FLOOR = 3 applied INDEPENDENTLY per subsection, FULL VIEW = 10, the
// five-state mapping, and the two failure arms — thresholds NEVER enter
// `packages/domain`.
import type { PalateDerivation, PalateIntensityAxis } from "@forgetfuldrinker/domain";

import { strings } from "../strings/en.ts";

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

export type PalateStateDecision =
	| Readonly<{
			state: "full";
			entryCount: number;
			leaning: string | null;
			subsections: readonly PalateSubsectionDecision[];
	  }>
	| Readonly<{
			state: "emerging";
			entryCount: number;
			leaning: string | null;
			subsections: readonly PalateSubsectionDecision[];
	  }>
	// WRONG (stub-only): the near-empty/failure variants carry a `note` copy cell —
	// the production decision is copy-free; U02-3 fails against exactly this.
	| Readonly<{ state: "near-empty"; entryCount: number; note: string }>
	| Readonly<{ state: "zero"; note: string }>
	| Readonly<{ state: "derive-failed"; note: string }>
	| Readonly<{ state: "read-failed"; note: string }>;

export function decidePalateState(input: PalateStateInput): PalateStateDecision {
	// WRONG: both failure stages collapse into a fabricated near-empty state
	// (planned: derive-failed and read-failed are their OWN decision arms).
	if (input.stage !== "ok") {
		return { state: "near-empty", entryCount: 0, note: strings.palatePlaceholderBody };
	}
	// WRONG boundaries: >= 9 Full, 1–8 Emerging, 0 Near-empty (planned:
	// 0 Zero, 1–2 Near-empty, 3–9 Emerging, 10+ Full).
	if (input.entryCount >= 9) {
		const globalFloor = input.derivation.flavor.families.every((claim) => claim.observations >= 4);
		return {
			state: "full",
			entryCount: input.entryCount,
			// WRONG: the leaning is discarded (planned: verbatim engine leaning).
			leaning: null,
			// WRONG: one global AND-floor; below-floor observations zeroed; axes dropped.
			subsections: input.derivation.flavor.families.map((claim) => ({
				subsection: "family" as const,
				family: claim.family,
				observations: globalFloor ? claim.observations : 0,
				claimAllowed: globalFloor,
			})),
		};
	}
	if (input.entryCount >= 1) {
		const globalFloor = input.derivation.flavor.families.every((claim) => claim.observations >= 4);
		return {
			state: "emerging",
			entryCount: input.entryCount,
			leaning: null,
			subsections: input.derivation.flavor.families.map((claim) => ({
				subsection: "family" as const,
				family: claim.family,
				observations: globalFloor ? claim.observations : 0,
				claimAllowed: globalFloor,
			})),
		};
	}
	return { state: "near-empty", entryCount: 0, note: strings.palatePlaceholderBody };
}
