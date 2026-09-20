// Story 6.4 (FR-39/FR-40; NFR-9; UX-DR8; ARCHITECTURE §9 AD-9) — the share
// SEND's pure/copy-free/store-free decision module (the share-decisions.ts
// house shape: plain-Node, type-only imports at most, zero store/RN/IO/copy
// dependencies, deterministic, fail-closed).
//
//   - resolveShareErrorArm(stage): the D6 funnel re-partition as a DECISION —
//     a READ-stage failure class (missing `null` row, rejected statement,
//     unreadable row at the 4.7 readability gate) keeps the UNCHANGED
//     entry-not-found arm; a COMPOSE-stage failure class (the fail-closed
//     TypeErrors the composition path raises: composeSharePayload plus the
//     composition-adjacent projectShareInputs/decideTargetAvailability, which
//     validate the same stored facts) moves to the compose-failed arm
//     consuming the seeded errorShareCompose/errorShareComposeAction pair.
//     The mapping is EXACTLY two arms — never crossed (NFR-9 one code per
//     surface); both arms render the same full-page QuietError pattern with a
//     router.back() recovery action; no ERR code ever renders.
//   - resolveShareSendOutcome(action): the D2 calm outcome contract — the OS
//     sheet promise's `sharedAction` navigates back to Entry Detail (the push
//     origin; the parent focus re-read IS the confirmation; no toast, no
//     announcement); `dismissedAction` stays on the share page with the
//     compose state intact and NO error surface of any kind (UX-DR8 —
//     canceled OS sheets are never errors). PLATFORM QUIRK (RN 0.86.2
//     declarations, recorded): Android's promise ALWAYS resolves
//     `sharedAction` — the app's contract stays calm in every case and the
//     platform owns the sheet's action reporting; the device-level sheet UX
//     stays pending/no-claim.
//   - SHARE_SEND_REJECTION_OUTCOME: a REJECTED sheet promise takes the SAME
//     stay-calm arm by construction — no ERR code exists for the send path
//     (AD-9: ERR_SHARE_SEND_FAILED must never exist), so a send-path
//     rejection can never become the compose-failure error either (the
//     compose arm is for COMPOSITION failures only).
//
// Malformed inputs fail closed (house norm): a non-"read"/"compose" stage or
// a non-"sharedAction"/"dismissedAction" action raises TypeError — the page
// never guesses an arm or an outcome from unknown shapes.

export const SHARE_FAILURE_STAGES = ["read", "compose"] as const;

/** The declared stage input domain of resolveShareErrorArm (the U01-3 pin). */
export const RESOLVE_SHARE_ERROR_ARM_STAGE_VALUES = SHARE_FAILURE_STAGES;

export type ShareFailureStage = (typeof SHARE_FAILURE_STAGES)[number];

/**
 * The two error arms of the D6 re-partition (NFR-9 one code per surface):
 * the arm IDs are the page's internal routing keys — never rendered bytes.
 */
export type ShareErrorArm = "entry-not-found" | "compose-failed";

/** The D2 outcome decision values (page-internal routing keys, never copy). */
export type ShareSendOutcome = "navigate-back" | "stay-calm";

/**
 * The rejected-sheet-promise arm (D2/AD-9): stay-calm by construction — no
 * ERR code exists for the send path, so a rejection can never surface an
 * error and never steals the compose-failure arm.
 */
export const SHARE_SEND_REJECTION_OUTCOME: ShareSendOutcome = "stay-calm";

/** Fail-closed stage boundary: only the two declared stage literals are legal. */
export function resolveShareErrorArm(stage: unknown): ShareErrorArm {
	if (stage === "read") return "entry-not-found";
	if (stage === "compose") return "compose-failed";
	throw new TypeError(`share-send-decisions: unknown share failure stage ${JSON.stringify(stage)}`);
}

/** Fail-closed outcome boundary: only the two locked Share actions are legal. */
export function resolveShareSendOutcome(action: unknown): ShareSendOutcome {
	if (action === "sharedAction") return "navigate-back";
	if (action === "dismissedAction") return "stay-calm";
	throw new TypeError(`share-send-decisions: unknown share sheet action ${JSON.stringify(action)}`);
}
