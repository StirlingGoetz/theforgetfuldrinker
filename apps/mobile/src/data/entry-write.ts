// Story 3.9 (FR-8/AD-4) — the capture save seam: the identity-only entry INSERT
// projection and the atomic save runtime. ONE transaction through the
// single-writer FIFO queue carries the entry INSERT and the draft singleton
// DELETE (reusing buildDraftDeleteStatement byte-exactly — AD-4), after a
// deliver-or-cancel of the pending debounced draft payload and with save-session
// suppression (DraftRuntime.suppressForSave; beginDraftSession re-arms at the
// next mount — the CR-3.8-01 discipline). A failure inside the transaction
// ROLLBACKs both statements: no entry row, the draft intact, the rejection
// surfaces to the caller (the page's only error, ERR_ENTRY_WRITE_FAILED) and
// through the composition-root failure channel (draft-parity: observed +
// counted). The input is held across a failure so the verdict tap and the
// recovery action retry it; a successful save holds nothing (timestamps are set
// once). Identity columns only: the display name is derived at read time (3.7)
// and is NEVER an input or a stored column here; notes/price are not collected
// on this page; sliders stay NULL when unanswered (3.6); flavor tags are
// closed-lexicon ids (3.1 CHECK shape); logged_at/activity_at are ISO 8601 UTC,
// set together once at save (AD-12). Zod never blocks the save.

import type { Verdict } from "@forgetfuldrinker/domain";
import type { DraftRuntime, DraftWriteDriver } from "./connection.ts";
import { buildDraftDeleteStatement } from "./draft-writer.ts";
import type { WriteQueue } from "./writer.ts";

/** The composed capture values the save consumes (identity facts only — 3.7). */
export interface EntrySaveInput {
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
	return {
		sql:
			'INSERT INTO "entries" ("id", "type", "distillery", "expression", "name_override", ' +
			'"origin", "flavor_tags", "slider_sweet_dry", "slider_light_full", ' +
			'"slider_smooth_punchy", "verdict", "notes", "price_paid", "logged_at", "activity_at") ' +
			"VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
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
	saveEntry(input: EntrySaveInput): Promise<void>;
	/** Re-attempt the held (failed) write; a no-op when nothing is held. */
	retryEntry(): Promise<void>;
	/** The held failed input, or null (nothing held / already saved). */
	heldEntry(): EntrySaveInput | null;
	/** Composition-root failure channel, parity with the draft writes. */
	setSaveErrorObserver(observer: ((error: unknown) => void) | null): void;
	saveErrorCount(): number;
}

/**
 * Build the save runtime over the booted store seams. The transaction job runs
 * BEGIN → entry INSERT → draft DELETE → COMMIT as ONE FIFO job on the
 * single-writer queue (it holds the write slot — inner statements go straight
 * to the driver, never re-enqueue); the entry id resolves inside the job (the
 * SDK crypto seam is async — key.ts mintEntryUuidAsync), so a retry re-mints
 * only on a FAILED attempt's replacement and a committed entry is never
 * rewritten. Any failure ROLLBACKs the transaction and rejects to the caller
 * with the original error.
 */
export function createEntrySaveRuntime({
	database,
	writeQueue,
	draft,
	uuid,
	now = () => new Date(),
}: {
	database: DraftWriteDriver;
	writeQueue: WriteQueue;
	draft: DraftRuntime;
	uuid: () => string | Promise<string>;
	now?: () => Date;
}): EntrySaveRuntime {
	let observer: ((error: unknown) => void) | null = null;
	let saveErrors = 0;
	let held: EntrySaveInput | null = null;
	const report = (error: unknown): void => {
		saveErrors += 1;
		try {
			observer?.(error);
		} catch {
			// An observer's own fault never escapes the failure channel.
		}
	};
	const enqueueAtomicSave = async (input: EntrySaveInput): Promise<void> => {
		const id = await uuid();
		const insert = buildEntryInsertStatement(input, now(), () => id);
		const removeDraft = buildDraftDeleteStatement();
		await writeQueue.enqueue(async () => {
			const exec = (sql: string, params: readonly unknown[]): Promise<unknown> =>
				database.runAsync(sql, [...params] as never);
			await exec("BEGIN", []);
			try {
				await exec(insert.sql, insert.params);
				await exec(removeDraft.sql, removeDraft.params);
			} catch (error) {
				// Roll back BOTH statements: no entry row, the draft intact.
				try {
					await exec("ROLLBACK", []);
				} catch {
					// A failed rollback never masks the original rejection.
				}
				throw error;
			}
			await exec("COMMIT", []);
		});
	};
	const attempt = async (input: EntrySaveInput): Promise<void> => {
		// Deliver-or-cancel precedes the transaction (FIFO: anything already
		// queued lands ahead of it; the cancelled pending payload never lands at
		// all) and the saving session's scheduling/flush stay suppressed.
		draft.suppressForSave();
		try {
			await enqueueAtomicSave(input);
		} catch (error) {
			// The session continues after a failed save: the draft row was never
			// cleared, so re-arm persistence for the held form's edits.
			draft.beginDraftSession();
			report(error);
			held = input;
			throw error;
		}
		held = null;
	};
	return {
		async saveEntry(input) {
			await attempt(input);
		},
		async retryEntry() {
			const target = held;
			if (target === null) return;
			await attempt(target);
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
	};
}
