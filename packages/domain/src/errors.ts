// Story 2.2 AC1/AC2 — locked error vocabulary (NFR-9) + OS-cancellation classifier seam.
// These are the ENTIRE error vocabulary of the product: eight internal codes, each the
// only error its surface can raise. Codes are internal-only — NEVER rendered to users;
// users see Quiet Errors (plain-language, blame-free notices with a recovery action).
// Extending the set is a founder-level decision (NFR-9). THE eighth member
// (ERR_TAXONOMY_LOAD_FAILED) IS that process in motion: Story 2.5's D-25-3 shape A — the
// taxonomy-load failure class has no name among the original seven, and reusing
// ERR_STORE_READ_FAILED for a reference-data failure would falsify NFR-10 literal truth.
// The extension is FLAGGED to Stirling at step 10 close/merge (rulings ledger); if the
// fallback (shape B) is ordered instead, this const + its union member + the two suite
// pins revert to seven verbatim — a recorded bounded flip, never silent.
// Spine AD-9: ERR_SHARE_SEND_FAILED does NOT exist and must never be added here. AD-11 + Consistency Conventions (Errors):
// internal codes from this locked set only; Quiet Error UI only; canceled OS pickers/sheets
// are never errors (the classifier below is the seam that enforces the cancellation half).
// Purity discipline (AD-2/check-purity): this module imports nothing — the classifier
// operates on inbound values only; node:assert belongs to tests, never here.

export const ERR_ENTRY_WRITE_FAILED = "ERR_ENTRY_WRITE_FAILED";
export const ERR_ENTRY_NOT_FOUND = "ERR_ENTRY_NOT_FOUND";
export const ERR_PALATE_DERIVE_FAILED = "ERR_PALATE_DERIVE_FAILED";
export const ERR_SHARE_COMPOSE_FAILED = "ERR_SHARE_COMPOSE_FAILED";
export const ERR_BACKUP_FAILED = "ERR_BACKUP_FAILED";
export const ERR_RESTORE_INVALID = "ERR_RESTORE_INVALID";
export const ERR_STORE_READ_FAILED = "ERR_STORE_READ_FAILED";

/** Story 2.5 D-25-3 shape A — the taxonomy-load failure class (boot-time artifact validation). */
export const ERR_TAXONOMY_LOAD_FAILED = "ERR_TAXONOMY_LOAD_FAILED";

/** Union of the eight locked codes (NFR-9; the eighth is the flagged D-25-3 extension — see header). */
export type ErrorCode =
	| typeof ERR_ENTRY_WRITE_FAILED
	| typeof ERR_ENTRY_NOT_FOUND
	| typeof ERR_PALATE_DERIVE_FAILED
	| typeof ERR_SHARE_COMPOSE_FAILED
	| typeof ERR_BACKUP_FAILED
	| typeof ERR_RESTORE_INVALID
	| typeof ERR_STORE_READ_FAILED
	| typeof ERR_TAXONOMY_LOAD_FAILED;

/**
 * Decision of the OS-cancellation classifier (test-design-story-2-2 §C, pinned tokens):
 * - "suppress": the inbound value is an OS picker/sheet CANCELLATION — the user backed out
 *   deliberately; UX-DR8 + the Errors consistency convention say that is never an error,
 *   so NO Quiet Error is shown.
 * - "surface": every other value is a real outcome — failures route to the Quiet Error path.
 */
export type QuietErrorDecision = "suppress" | "surface";

/**
 * The single OS-cancellation classifier seam (exactly one function export — AC1 export
 * purity). Suppression shapes are pinned against Expo SDK 57 (design §C):
 *  1. expo-document-picker cancellation result: `{ canceled: true, assets: null }`;
 *  2. React Native share-sheet dismissal result: `{ action: "dismissedAction" }`
 *     (the value of `Share.dismissedAction`);
 *  3. expo-modules-core cancellation error class: an error whose `name === "CanceledError"`
 *     or whose `code === "ERR_CANCELED"`.
 * Everything else — picker success `{ canceled: false }`, `sharedAction` results, genuine
 * errors, arbitrary objects, null/undefined — surfaces. Pure: no I/O, no imports.
 */
export function classifyOsOutcome(value: unknown): QuietErrorDecision {
	if (value !== null && typeof value === "object") {
		const record = value as Record<string, unknown>;
		// (1) document-picker cancellation.
		if (record.canceled === true) return "suppress";
		// (2) share-sheet dismissal.
		if (record.action === "dismissedAction") return "suppress";
		// (3) expo-modules-core cancellation error classes (name- or code-carried).
		if (record.name === "CanceledError" || record.code === "ERR_CANCELED") return "suppress";
	}
	return "surface";
}
