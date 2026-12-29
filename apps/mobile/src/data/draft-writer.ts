// Story 2.3 (AC2; test-design contract pin-down §E + A2-singleton/updatedat arm) —
// the draft write helper: the 3.8 contract's persistence half ships here.
// Trailing-edge ≤500 ms debounce: a burst of changes coalesces into exactly ONE
// write carrying the LAST payload; a boundary flush (app-background/close seam,
// 3.8's own job) executes any pending write immediately; no-op interactions
// (unchanged serialized payload) never schedule. Timer/clock injected — zero
// real timers in tests (§E flake ban).
//
// Singleton discipline: the emitted statement is upsert-shaped and ALWAYS
// carries id=1 — a second draft row is never writable (R-011); `updated_at` is
// ISO 8601 UTC from the injected clock (Consistency Conventions Dates row).
//
// L1 pure core: zero imports; the store call behind the scheduler is injected
// (the store side is native — connection.ts composition root wires it).

/** The debounce window — the 3.8 contract's ≤500 ms batching. */
export const DRAFT_DEBOUNCE_WINDOW_MS = 500;

export type SetTimer = (fn: () => void, ms: number) => unknown;
export type ClearTimer = (id: unknown) => void;

export interface DraftWriteScheduler {
	/** Coalesce a draft-payload change into the ≤500 ms trailing-edge window. */
	schedule(payloadJson: string): void;
	/** Boundary flush: write any pending payload immediately (no-op when idle). */
	flush(): void;
	/**
	 * Discard support (3.8): cancel any pending payload WITHOUT delivering it
	 * (the pending write must never land after the discard's delete) and stop
	 * the window. The "already delivered" tracking is cleared too: the delete
	 * empties the singleton row, so NO payload is persisted anymore — a later
	 * draft session's first payload must schedule even when it byte-equals a
	 * pre-discard payload. Suppression of later schedule/flush calls is the
	 * runtime seam's job (connection.ts). Return only the undelivered payload
	 * so a failed save can restore it without rewriting a delivered draft.
	 */
	discard(): string | null;
}

export function createDraftWriteScheduler({
	write,
	setTimer,
	clearTimer,
}: {
	write: (payloadJson: string) => void;
	setTimer: SetTimer;
	clearTimer: ClearTimer;
}): DraftWriteScheduler {
	let pendingPayload: string | null = null;
	let deliveredPayload: string | null = null;
	let timerId: unknown = null;

	function deliverNow(): void {
		if (pendingPayload === null) return;
		const payload = pendingPayload;
		pendingPayload = null;
		write(payload);
		deliveredPayload = payload;
	}

	function onTrailingEdge(): void {
		timerId = null;
		deliverNow();
	}

	return {
		schedule(payloadJson: string): void {
			// No-op discipline: identical to the current tracked state (pending or last
			// delivered) never schedules a write (§E).
			if (pendingPayload === null && payloadJson === deliveredPayload) return;
			if (payloadJson === pendingPayload) return;
			pendingPayload = payloadJson;
			if (timerId !== null) clearTimer(timerId);
			timerId = setTimer(onTrailingEdge, DRAFT_DEBOUNCE_WINDOW_MS);
		},
		flush(): void {
			if (timerId !== null) {
				clearTimer(timerId);
				timerId = null;
			}
			deliverNow();
		},
		discard(): string | null {
			const interrupted = pendingPayload;
			if (timerId !== null) {
				clearTimer(timerId);
				timerId = null;
			}
			pendingPayload = null;
			// The delete empties the row: nothing is "already persisted" anymore, so
			// the delivered-payload no-op tracking must reset with it.
			deliveredPayload = null;
			return interrupted;
		},
	};
}

export const DRAFT_SINGLETON_ID = 1;

/**
 * The canonical upsert-shaped emission for the draft singleton (spine-ER column
 * order: id, draft_entry, updated_at). Every draft write goes through this
 * builder — the singleton id=1 is inserted by construction, never passed in.
 */
export function buildDraftUpsertStatement(
	payloadJson: string,
	now: Date,
): { sql: string; params: readonly [1, string, string] } {
	const updatedAtIso = now.toISOString();
	return {
		sql:
			'INSERT INTO "draft" ("id", "draft_entry", "updated_at") VALUES (?, ?, ?) ' +
			'ON CONFLICT("id") DO UPDATE SET ' +
			'"draft_entry" = excluded."draft_entry", "updated_at" = excluded."updated_at"',
		params: [DRAFT_SINGLETON_ID, payloadJson, updatedAtIso] as const,
	};
}

/**
 * The canonical delete emission for the draft singleton (3.8 discard; AD-4):
 * the singleton id=1 is inserted by construction, never passed in, and the
 * statement carries no payload. Every discard goes through this builder beside
 * the upsert builder so the write path stays in one place.
 */
export function buildDraftDeleteStatement(): { sql: string; params: readonly [1] } {
	return {
		sql: 'DELETE FROM "draft" WHERE "id" = ?',
		params: [DRAFT_SINGLETON_ID] as const,
	};
}
