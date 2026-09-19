// Story 5.4 (FR-33/E4) — the consume-once claim-intent delivery envelope. A pure
// PROCESS-LOCAL transient cell: a palate claim tap writes the delivery payload,
// the Catalog consumes it exactly once at landing, and the cell is empty again.
// It is NOT filter state and owns no persistence surface: no storage, no route
// params, no serializer, no timers — it dies with the process, so FR-16's
// relaunch-starts-empty rule holds by construction (module-accessor precedent).
// Last-write-wins: a single cell, never a queue — the newest explicit action
// wins. Fail-closed: a malformed payload raises TypeError and nothing is stored
// from a rejected write.

/** The delivery payload a palate claim tap composes: the tapped claim's family
 * label verbatim; the verdict is always null — the Catalog landing ASSIGNS the
 * chip to All (verdictFilter := null; w1 remediation: a required always-null
 * assignment composing the landed state, never leave-untouched — a retained
 * chip must not intersect the family's supporting n-set). */
export type ClaimIntentPayload = Readonly<{
	queryText: string;
	verdict: null;
}>;

let stored: ClaimIntentPayload | null = null;

function assertPayload(payload: ClaimIntentPayload): void {
	if (payload === null || typeof payload !== "object" || Array.isArray(payload)) {
		throw new TypeError("Claim intent payload must be a plain object");
	}
	const candidate = payload as { queryText?: unknown; verdict?: unknown };
	if (typeof candidate.queryText !== "string" || candidate.queryText.trim().length === 0) {
		throw new TypeError("Claim intent payload requires a nonblank queryText string");
	}
	if (candidate.verdict !== null) {
		throw new TypeError("Claim intent payload requires verdict exactly null");
	}
}

/** Write the delivery payload (last-write-wins). Fail-closed: a malformed
 * payload raises TypeError and the cell keeps its previous contents — nothing
 * is stored from a rejected write. */
export function setClaimIntent(payload: ClaimIntentPayload): void {
	assertPayload(payload);
	stored = { queryText: payload.queryText, verdict: null };
}

/** Consume the payload exactly once: the take delivers the stored payload and
 * clears the cell atomically; every later take sees absence (no post-landing
 * authority — an already-landed page can never re-read a consumed intent). */
export function takeClaimIntent(): ClaimIntentPayload | null {
	const delivered = stored;
	stored = null;
	return delivered;
}
