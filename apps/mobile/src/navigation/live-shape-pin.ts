// D-25-3 dual-shape contract (§F; test-design-story-2-5.md §F + Risk R-001).
// NFR-9 makes the error-code extension a FOUNDER-LEVEL decision: it is flagged to
// Stirling at step 10 close/merge. BOTH shapes are pinned now so neither surprises
// step 5 or the ruling; the live scaffolds branch on ONE constant below.
//   Shape A (proposed default): NEW internal code + one additive externalized string
//     key pair; the domain locked set grows seven → EIGHT.
//   Shape B (recorded fallback): reuse ERR_STORE_READ_FAILED + 2.3's seeded journey
//     copy VERBATIM, zero new keys — carries a NAMED open item (NFR-10 literal-truth
//     tension) recorded for Stirling either way; never silent.
// THE flip trigger is Stirling's ruling ONLY: change LIVE_SHAPE → re-run B2/B3/B4/B5/X2
// (bounded L1/L2 scope, no harness rewrite) and record the flip in the rulings ledger.
// Code/string names are DEV-final within these semantics; a rename = recorded deviation
// + same-pass re-anchor of every consumer below (2.4 assumption-3 pattern).

export type ShapeId = "A" | "B";

/** THE single pin constant — default 'A' per D-25-3's proposal; ruling is the only flip trigger. */
export const LIVE_SHAPE: ShapeId = "A";

export interface ShapePins {
	/** internal error code surfaced by the boot outcome on a taxonomy-load failure */
	code: string;
	/** additive externalized message key (shape A) — the 2.3-seeded cell under B */
	messageKey: string;
	/** recovery-action key (exactly ONE action, Quiet Error convention) */
	actionKey: string;
}

export const SHAPES: Record<ShapeId, ShapePins> = {
	A: {
		code: "ERR_TAXONOMY_LOAD_FAILED",
		messageKey: "errorTaxonomyLoad",
		actionKey: "errorTaxonomyLoadAction",
	},
	B: {
		code: "ERR_STORE_READ_FAILED",
		messageKey: "errorStoreRead",
		actionKey: "errorStoreReadAction",
	},
};
