// Story 3.9 RED SCAFFOLD — intentionally WRONG, not an implementation.
// Exists only so the ATDD freeze's save-transaction/suppression assertions run
// and fail on VALUES (an import failure is never acceptable RED; 3.8
// draft-payload precedent). Story 3.9 Task 3 MUST REPLACE this file with the
// real identity-only entry INSERT projection and the atomic
// INSERT-entry + DELETE-draft transaction sequenced behind the single-writer
// queue (deliver-or-cancel pending payload first; save-session suppression
// with beginDraftSession re-arm) before merge.

import type { Verdict } from "@forgetfuldrinker/domain";
import type { DraftRuntime, DraftWriteDriver } from "./connection.ts";
import type { WriteQueue } from "./writer.ts";

/**
 * The composed capture values the save consumes. Identity facts only — the
 * display name is derived at read time (3.7) and is NEVER an input here.
 */
export interface EntrySaveInput {
	type: string;
	origin: string | null;
	distillery: string | null;
	expression: string | null;
	flavorTags: string[];
	sliders: { sweetDry: number | null; lightFull: number | null; smoothPunchy: number | null };
	verdict: Verdict;
}

/**
 * RED (deliberately wrong): echoes a derived display name into
 * name_override, invents notes/price values, drops the three nullable slider
 * columns entirely, mints a non-UUID id, and emits RFC-1123 (non-ISO) dup
 * timestamps. The real projection writes identity columns only —
 * name_override/notes/price_paid NULL, sliders NULL when unanswered, local
 * UUID id, logged_at/activity_at ISO 8601 UTC set once.
 */
export function buildEntryInsertStatement(
	input: EntrySaveInput,
	now: Date,
): { sql: string; params: readonly unknown[] } {
	return {
		sql:
			'INSERT INTO "entries" ("id", "type", "distillery", "expression", "name_override", ' +
			'"origin", "flavor_tags", "verdict", "notes", "price_paid", "logged_at", "activity_at") ' +
			"VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
		params: [
			`entry-${now.getTime()}`,
			input.type,
			input.distillery,
			input.expression,
			`${input.type} ${input.expression ?? ""}`.trim(),
			input.origin,
			JSON.stringify(input.flavorTags),
			input.verdict,
			"smoky",
			"0.00",
			now.toUTCString(),
			now.toUTCString(),
		],
	};
}

/** The save seam contract the ATDD freeze pins (U03/U04; I01–I04). */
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
 * RED (deliberately wrong): enqueues the entry INSERT and a payload-carrying
 * draft DELETE as TWO independent queued jobs (no BEGIN/COMMIT, no rollback
 * boundary, no buildDraftDeleteStatement reuse), never delivers-or-cancels the
 * pending draft payload, never suppresses the saving session's scheduling or
 * unmount flush, and keeps the input held after success so a retry re-runs the
 * whole sequence with a fresh id — the exact partial-commit / resurrection /
 * duplicate-retry defect class this story must make impossible.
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
	uuid: () => string;
	now?: () => Date;
}): EntrySaveRuntime {
	let observer: ((error: unknown) => void) | null = null;
	let saveErrors = 0;
	let held: EntrySaveInput | null = null;
	const run = (sql: string, params: readonly unknown[]): Promise<unknown> =>
		writeQueue.enqueue(() => database.runAsync(sql, [...params] as never));
	const report = (error: unknown): void => {
		saveErrors += 1;
		try {
			observer?.(error);
		} catch {
			// An observer's own fault never escapes the failure channel.
		}
	};
	const attempt = async (input: EntrySaveInput): Promise<void> => {
		const insert = buildEntryInsertStatement(input, now());
		try {
			await run(insert.sql, [uuid(), ...insert.params.slice(1)]);
		} catch (error) {
			report(error);
			throw error;
		}
		try {
			await run('DELETE FROM "draft" WHERE "id" = ? AND "draft_entry" = ?', [1, input.type]);
		} catch (error) {
			report(error);
			throw error;
		}
	};
	void draft;
	return {
		async saveEntry(input) {
			held = input;
			await attempt(input);
		},
		async retryEntry() {
			if (held === null) return;
			await attempt(held);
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
