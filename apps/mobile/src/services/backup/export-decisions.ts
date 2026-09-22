// Story 7.4 (FR-46; AD-5) — the manual export's pure/copy-free/store-free/RN-free
// decision module (the 6.4 share-send-decisions.ts house shape: plain-Node, type-only
// imports at most, zero store/RN/IO/copy dependencies, deterministic, fail-closed).
//
// The manual export has NO error code: the OS owns the export outcome (FR-46 /
// ARCHITECTURE §5 item 7 — "manual export works unconfigured via OS save sheet;
// OS owns failure"), so the locked ERR_* vocabulary gains no member and no existing
// code gains a second surface (NFR-9). The outcome resolver maps the OS save
// sheet's result onto exactly two page-internal routing keys:
//
//   - resolveExportOutcome("sharedAction") → "show-transient": the ONLY success
//     signal. Success = the sheet-level shared resolution; the OS owns the actual
//     save, so the app never learns more than "the handoff completed". The page
//     arms the transient confirmation (the frozen transient cell) on this value.
//   - resolveExportOutcome("dismissedAction") → "stay-calm" (UX-DR8 — a canceled
//     OS sheet is never an error).
//
//   - EXPORT_REJECTION_OUTCOME ("stay-calm"): a REJECTED sheet promise takes the
//     SAME calm arm by construction — no ERR code exists for the export path, so
//     a rejection can never surface an error. The caller catches the rejection and
//     maps it onto this constant instead of guessing an outcome.
//
// Malformed inputs fail closed (house norm): a non-"sharedAction"/"dismissedAction"
// action raises TypeError — the page never guesses an outcome from unknown shapes,
// and the caller maps a fail-closed-rejected resolved shape onto the calm constant.
//
// Determinism: same sheet resolution in → same decision out, forever. Purity: the
// module imports nothing Expo/RN/store and owns no copy bytes (the transient bytes
// live in the strings table, consumed by the page).

/** The declared input domain of resolveExportOutcome (the locked sheet actions). */
export const EXPORT_SHEET_ACTIONS: readonly string[] = ["sharedAction", "dismissedAction"];

/** The two outcome decisions (page-internal routing keys, never copy). */
export type ExportOutcome = "show-transient" | "stay-calm";

/**
 * The rejected-sheet-promise arm: stay-calm by construction — no ERR code exists
 * for the export path (the OS owns failure per FR-46), so a rejection can never
 * surface an error.
 */
export const EXPORT_REJECTION_OUTCOME: ExportOutcome = "stay-calm";

/** Fail-closed outcome boundary: only the two locked sheet actions are legal. */
export function resolveExportOutcome(action: unknown): ExportOutcome {
	if (action === "sharedAction") return "show-transient";
	if (action === "dismissedAction") return "stay-calm";
	throw new TypeError(`export-decisions: unknown export sheet action ${JSON.stringify(action)}`);
}
