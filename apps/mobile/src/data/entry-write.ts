// Story 3.9 (FR-8/AD-4) — the capture save seam: the identity-only entry INSERT
// projection and the atomic save runtime. ONE transaction through the
// single-writer FIFO queue carries the entry INSERT and the draft singleton
// DELETE (reusing buildDraftDeleteStatement byte-exactly — AD-4), after a
// deliver-or-cancel of the pending debounced draft payload and with save-session
// suppression (DraftRuntime.suppressForSave; beginDraftSession re-arms at the
// next mount — the CR-3.8-01 discipline). ANY failure inside the transaction
// window (BEGIN, INSERT, DELETE or COMMIT phase) leaves the shared connection
// clean and non-transactional: the open transaction is rolled back best-effort
// (a failed rollback never masks the original error) — no entry row, the draft
// intact, the rejection surfaces to the caller (the page's only error,
// ERR_ENTRY_WRITE_FAILED) and through the composition-root failure channel
// (draft-parity: observed + counted). An explicit user Discard during the save
// window always wins: the save pipeline consults the page's cancellation probe
// and nothing is enqueued or committed against the Discard. The input is held
// across a failure so the verdict tap and the
// recovery action retry it; a successful save holds nothing (timestamps are set
// once). Identity columns only: the display name is derived at read time (3.7)
// and is NEVER an input or a stored column here; notes/price are not collected
// on this page; sliders stay NULL when unanswered (3.6); flavor tags are
// closed-lexicon ids (3.1 CHECK shape); logged_at/activity_at are ISO 8601 UTC,
// set together once at save (AD-12). Zod never blocks the save.
//
// Story 7.2 (FR-42): the ADDITIVE mirrored real-save emission seam — the
// byte-equivalent sibling of the 4.8 `entry-update.ts` hook. Exactly ONE event
// per COMMITTED real save (the capture save is always real: the verdict tap IS
// the INSERT+DELETE commit), fired AFTER the transaction commits, strictly
// fire-and-forget (an observer's own fault never rejects or delays the save),
// and NEVER on a failure or either cancel window (pre-enqueue cancel, job-start
// skip). The emission is a pure EMISSION seam — the backup automation (E7)
// consumes it through the composition root; the save pipeline itself stays
// byte-identical (the event rides the commit outcome, never the transaction).

import type { Verdict } from "@forgetfuldrinker/domain";
/** The composed capture values the save consumes (identity facts only — 3.7). */
import { type JournalNotes, journalInsert } from "../journal.ts";
import type { DraftRuntime, DraftWriteDriver } from "./connection.ts";
import { buildDraftDeleteStatement } from "./draft-writer.ts";
import type { WriteQueue } from "./writer.ts";
export interface EntrySaveInput {
	journal?: JournalNotes;
	type: string;
	origin: string | null;
	distillery: string | null;
	expression: string | null;
	flavorTags: string[];
	sliders: { sweetDry: number | null; lightFull: number | null; smoothPunchy: number | null };
	verdict: Verdict;
}

/** The pure INSERT emission for one capture save (schema-contract column set). */
export function buildEntryInsertStatement(
	input: EntrySaveInput,
	now: Date,
	uuid: () => string = defaultEntryUuid,
): { sql: string; params: readonly unknown[] } {
	const savedAtIso = now.toISOString();
	const extra = journalInsert(input.journal);
	return {
		sql:
			'INSERT INTO "entries" ("id", "type", "distillery", "expression", "name_override", ' +
			'"origin", "flavor_tags", "slider_sweet_dry", "slider_light_full", ' +
			'"slider_smooth_punchy", "verdict", "notes", "price_paid", "logged_at", "activity_at"' +
			extra.columns +
			") " +
			"VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?" +
			extra.placeholders +
			")",
		params: [
			uuid(),
			input.type,
			input.distillery,
			input.expression,
			// Identity-only persistence: the display name is derived at read (3.7).
			null,
			input.origin,
			JSON.stringify(input.flavorTags),
			input.sliders.sweetDry,
			input.sliders.lightFull,
			input.sliders.smoothPunchy,
			input.verdict,
			// Not collected on the capture page — always NULL from this seam.
			null,
			null,
			// Set once, together (AD-12): logged_at immutable, activity_at ordering-only.
			savedAtIso,
			savedAtIso,
			...extra.params,
		],
	};
}

/**
 * The projection's default id minter: WebCrypto randomUUID when the host
 * exposes it (the plain-node L1 lane), else a self-contained v4 fallback.
 * The production path never uses it — the screen injects the SDK crypto seam
 * (key.ts mintEntryUuid, expo-crypto randomUUID; no new package).
 */
function defaultEntryUuid(): string {
	const host = globalThis as {
		crypto?: { randomUUID?: () => string; getRandomValues?: (into: Uint8Array) => Uint8Array };
	};
	const webCrypto = host.crypto;
	if (typeof webCrypto?.randomUUID === "function") return webCrypto.randomUUID();
	const bytes = new Uint8Array(16);
	if (typeof webCrypto?.getRandomValues === "function") {
		webCrypto.getRandomValues.call(webCrypto, bytes);
	} else {
		for (let index = 0; index < bytes.length; index += 1) {
			bytes[index] = Math.floor(Math.random() * 256);
		}
	}
	bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x40;
	bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;
	const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0"));
	return (
		`${hex.slice(0, 4).join("")}-${hex.slice(4, 6).join("")}-${hex.slice(6, 8).join("")}` +
		`-${hex.slice(8, 10).join("")}-${hex.slice(10, 16).join("")}`
	);
}

/** The save seam contract (U01–U05; I01–I04). */
export interface EntrySaveRuntime {
	/** Sequence one capture save: deliver-or-cancel pending draft payload → atomic transaction. */
	saveEntry(input: EntrySaveInput, options?: EntrySaveAttemptOptions): Promise<void>;
	/** Re-attempt the held (failed) write; a no-op when nothing is held. */
	retryEntry(options?: EntrySaveAttemptOptions): Promise<void>;
	/** The held failed input, or null (nothing held / already saved). */
	heldEntry(): EntrySaveInput | null;
	/** Composition-root failure channel, parity with the draft writes. */
	setSaveErrorObserver(observer: ((error: unknown) => void) | null): void;
	saveErrorCount(): number;
	/** Exactly one increment per COMMITTED real save — never failure/cancel. */
	realSaveEventCount(): number;
}

/** Per-attempt save controls (the Discard gate — no commit against an explicit Discard). */
export interface EntrySaveAttemptOptions {
	/**
	 * Consulted after the id mint (pre-enqueue) and again when the transaction
	 * job starts: while the page has requested an explicit Discard, the save is
	 * CANCELLED — nothing is enqueued or committed against the Discard, no
	 * error is reported, and nothing is held (the screen is leaving; the draft
	 * row belongs to the discard's own DELETE).
	 */
	isCancelled?: () => boolean;
}

/**
 * Build the save runtime over the booted store seams. The entry id is minted
 * per attempt BEFORE the transaction is enqueued (the SDK crypto seam is async
 * — key.ts mintEntryUuidAsync): one fresh id per attempt, so a retry re-mints
 * and a committed entry is never rewritten. The transaction job then runs
 * BEGIN → entry INSERT → draft DELETE → COMMIT as ONE FIFO job on the
 * single-writer queue (it holds the write slot — inner statements go straight
 * to the driver, never re-enqueue). EVERY failure in that window (BEGIN,
 * INSERT, DELETE or COMMIT phase) is cleaned up before the rejection reaches
 * the caller: the still-open transaction is rolled back best-effort (a failed
 * rollback never masks the original error), so the shared connection stays
 * clean and non-transactional and a later save never wedges behind a stale
 * transaction; a BEGIN failure surfaces with no self-opened transaction to
 * clean.
 */
export function createEntrySaveRuntime({
	database,
	writeQueue,
	draft,
	uuid,
	now = () => new Date(),
	onRealSave,
}: {
	database: DraftWriteDriver;
	writeQueue: WriteQueue;
	draft: DraftRuntime;
	uuid: () => string | Promise<string>;
	now?: () => Date;
	/** The 7.2 mirrored real-save emission hook (the 4.8 `onRealSave` sibling). */
	onRealSave?: () => void;
}): EntrySaveRuntime {
	let observer: ((error: unknown) => void) | null = null;
	let saveErrors = 0;
	let held: EntrySaveInput | null = null;
	let realSaveEvents = 0;
	const report = (error: unknown): void => {
		saveErrors += 1;
		try {
			observer?.(error);
		} catch {
			// An observer's own fault never escapes the failure channel.
		}
	};
	const emitRealSaveEvent = (): void => {
		realSaveEvents += 1;
		// Fire-and-forget (the 4.8 byte-equivalent emission shape): the event
		// resolves off the save path and an observer's own fault never rejects
		// or delays the committed save.
		void Promise.resolve()
			.then(() => {
				onRealSave?.();
			})
			.catch(() => undefined);
	};
	const enqueueAtomicSave = async (
		input: EntrySaveInput,
		isCancelled?: (() => boolean) | undefined,
	): Promise<"committed" | "cancelled"> => {
		const id = await uuid();
		// An explicit Discard during the mint window cancels the save
		// pre-enqueue: the discard's own DELETE lands with nothing after it.
		if (isCancelled?.()) return "cancelled";
		const insert = buildEntryInsertStatement(input, now(), () => id);
		const removeDraft = buildDraftDeleteStatement();
		return await writeQueue.enqueue(async (): Promise<"committed" | "cancelled"> => {
			// An already-enqueued transaction that starts after an explicit
			// Discard skips entirely: no commit-against-Discard.
			if (isCancelled?.()) return "cancelled";
			const exec = (sql: string, params: readonly unknown[]): Promise<unknown> =>
				database.runAsync(sql, [...params] as never);
			// The guarded window covers BEGIN → INSERT → DELETE → COMMIT; `open`
			// tracks whether THIS job opened a transaction so a BEGIN failure
			// surfaces with nothing to clean while every later phase failure
			// still rolls the transaction back.
			let open = false;
			try {
				await exec("BEGIN", []);
				open = true;
				await exec(insert.sql, insert.params);
				await exec(removeDraft.sql, removeDraft.params);
				await exec("COMMIT", []);
				open = false;
			} catch (error) {
				if (open) {
					try {
						await exec("ROLLBACK", []);
					} catch {
						// A failed rollback never masks the original rejection.
					}
				}
				throw error;
			}
			return "committed";
		});
	};
	const attempt = async (
		input: EntrySaveInput,
		options?: EntrySaveAttemptOptions,
	): Promise<void> => {
		// Deliver-or-cancel precedes the transaction (FIFO: anything already
		// queued lands ahead of it; the cancelled pending payload never lands at
		// all) and the saving session's scheduling/flush stay suppressed.
		draft.suppressForSave();
		let outcome: "committed" | "cancelled";
		try {
			outcome = await enqueueAtomicSave(input, options?.isCancelled);
		} catch (error) {
			// The session continues after a failed save: the draft row was never
			// cleared, so re-arm persistence for the held form's edits.
			draft.beginDraftSession();
			report(error);
			held = input;
			throw error;
		}
		held = null;
		// Story 7.2: exactly one real-save event per COMMITTED save — both
		// cancel windows (pre-enqueue, job-start skip) settle silently.
		if (outcome === "committed") emitRealSaveEvent();
	};
	return {
		async saveEntry(input, options) {
			await attempt(input, options);
		},
		async retryEntry(options) {
			const target = held;
			if (target === null) return;
			await attempt(target, options);
		},
		heldEntry() {
			return held;
		},
		setSaveErrorObserver(next) {
			observer = next;
		},
		saveErrorCount() {
			return saveErrors;
		},
		realSaveEventCount() {
			return realSaveEvents;
		},
	};
}
