// Story 3.9 ATDD freeze — save-transaction seam contracts (U01–U05). Existing
// 2.3/3.8 pins (scheduler window/no-op/flush/singleton, discard sequencing,
// writer FIFO) are NOT duplicated; this file freezes only the save capability
// that is absent/wrong at baseline. Independent oracles: the entries column
// set comes from the shipped schema contract (schema.ts / 3.1 chain), the
// draft delete oracle is buildDraftDeleteStatement itself, and the locked
// verdict vocabulary comes from @forgetfuldrinker/domain — never from the
// module under test, which at baseline is a deliberately wrong RED scaffold
// (entry-write.ts — replaced, not extended, by Task 3).

import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { VERDICTS } from "@forgetfuldrinker/domain";
import { createDraftRuntime } from "./connection.ts";
import { buildDraftDeleteStatement } from "./draft-writer.ts";
import {
	buildEntryInsertStatement,
	createEntrySaveRuntime,
	type EntrySaveInput,
} from "./entry-write.ts";
import { flavorOptions } from "./flavor-options.ts";
import { createWriteQueue } from "./writer.ts";

const INSERT_COLUMN_ORACLE = [
	"id",
	"type",
	"distillery",
	"expression",
	"name_override",
	"origin",
	"flavor_tags",
	"slider_sweet_dry",
	"slider_light_full",
	"slider_smooth_punchy",
	"verdict",
	"notes",
	"price_paid",
	"logged_at",
	"activity_at",
] as const;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ISO_UTC_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/;

const starter = flavorOptions.starters[0]!;
const starterIds = new Set(flavorOptions.starters.map((tag) => tag.id));
const nonStarter = flavorOptions.options.find((tag) => !starterIds.has(tag.id))!;

function populatedInput(): EntrySaveInput {
	return {
		type: "scotch",
		origin: "islay",
		distillery: "Ardbeg",
		expression: "Uigeadail",
		flavorTags: [starter.id, nonStarter.id],
		sliders: { sweetDry: 0, lightFull: 1, smoothPunchy: 0.5 },
		verdict: "Liked",
	};
}

function minimalInput(): EntrySaveInput {
	return {
		type: "rum",
		origin: null,
		distillery: "Independent bottler, Speyside",
		expression: null,
		flavorTags: [],
		sliders: { sweetDry: null, lightFull: null, smoothPunchy: null },
		verdict: VERDICTS[0],
	};
}

interface RecordedStatement {
	sql: string;
	params: unknown[];
}

function harness(
	options: {
		failEntryInsert?: boolean;
		failCommit?: boolean;
		failBegin?: boolean;
		minter?: () => string | Promise<string>;
	} = {},
) {
	const statements: RecordedStatement[] = [];
	let failEntryInsert = options.failEntryInsert ?? false;
	let failCommit = options.failCommit ?? false;
	let failBegin = options.failBegin ?? false;
	const database = {
		async runAsync(sql: string, params: readonly unknown[]) {
			if (failBegin && sql === "BEGIN") {
				// Record the attempt (visibility), then surface the phase failure.
				statements.push({ sql, params: [...params] });
				throw new Error("Story 3.9 harness: begin failure");
			}
			if (failCommit && sql === "COMMIT") {
				// Record the attempt (visibility), then surface the phase failure —
				// the dangling-transaction wedge OB-1 closes.
				statements.push({ sql, params: [...params] });
				throw new Error("Story 3.9 harness: commit failure");
			}
			if (failEntryInsert && sql.startsWith('INSERT INTO "entries"')) {
				throw new Error("Story 3.9 harness: entry write failure");
			}
			statements.push({ sql, params: [...params] });
			return undefined;
		},
	};
	const writeQueue = createWriteQueue();
	let timerFn: (() => void) | null = null;
	const draft = createDraftRuntime({
		database,
		writeQueue,
		setTimer: (fn) => {
			timerFn = fn;
			return 1;
		},
		clearTimer: () => {
			timerFn = null;
		},
	});
	let uuidSeq = 0;
	let clock = new Date("2026-09-07T12:00:00.000Z");
	const save = createEntrySaveRuntime({
		database,
		writeQueue,
		draft,
		uuid:
			options.minter ?? (() => `00000000-0000-4000-8000-${String(uuidSeq++).padStart(12, "0")}`),
		now: () => clock,
	});
	const drain = async () => {
		await new Promise((resolve) => setImmediate(resolve));
		await new Promise((resolve) => setImmediate(resolve));
	};
	return {
		statements,
		draft,
		save,
		drain,
		setClock: (next: Date) => {
			clock = next;
		},
		allowEntryInsert: () => {
			failEntryInsert = false;
		},
		allowCommit: () => {
			failCommit = false;
		},
		allowBegin: () => {
			failBegin = false;
		},
		beginIndex: () => statements.findIndex((s) => s.sql === "BEGIN"),
		commitIndex: () => statements.findIndex((s) => s.sql === "COMMIT"),
		fireTimer: () => {
			const fn = timerFn;
			timerFn = null;
			fn?.();
		},
	};
}

describe("Story 3.9 entry save seam (U01–U05)", () => {
	test("3.9-U01 [P0] the INSERT projection targets exactly the identity columns from the schema contract with story-pinned values", () => {
		const statement = buildEntryInsertStatement(
			populatedInput(),
			new Date("2026-09-07T12:00:00.000Z"),
		);
		const match = statement.sql.match(/INSERT INTO "entries" \(([^)]+)\) VALUES/);
		assert.ok(match, "the statement must be a plain INSERT INTO entries with a column list");
		const columns = (match[1] ?? "").split(",").map((column) => column.trim().replaceAll('"', ""));
		assert.deepEqual(
			columns,
			[...INSERT_COLUMN_ORACLE],
			"the column set is fixed by the schema contract (identity columns only)",
		);
		const params = statement.params as unknown[];
		assert.equal(params.length, INSERT_COLUMN_ORACLE.length);
		assert.match(String(params[0]), UUID_RE, "id is a local UUID");
		assert.equal(params[1], "scotch");
		assert.equal(params[2], "Ardbeg");
		assert.equal(params[3], "Uigeadail");
		assert.equal(
			params[4],
			null,
			"name_override is NULL — the display name is derived at read, never stored",
		);
		assert.equal(params[5], "islay");
		assert.equal(
			params[6],
			JSON.stringify([starter.id, nonStarter.id]),
			"flavor_tags is the JSON array of closed-lexicon ids (3.1 CHECK shape)",
		);
		assert.equal(params[7], 0);
		assert.equal(params[8], 1);
		assert.equal(params[9], 0.5);
		assert.equal(params[10], "Liked", "verdict is the locked vocabulary value");
		assert.equal(params[11], null, "notes is NULL (not collected on this page)");
		assert.equal(params[12], null, "price_paid is NULL (not collected on this page)");
		assert.equal(params[13], params[14], "logged_at and activity_at are set together once");
		assert.match(String(params[13]), ISO_UTC_RE, "timestamps are ISO 8601 UTC");
		assert.match(String(params[14]), ISO_UTC_RE, "timestamps are ISO 8601 UTC");
	});

	test("3.9-U01 [P0] unanswered sliders stay NULL and the Other-text distillery/absent expression flow through untouched", () => {
		const statement = buildEntryInsertStatement(
			minimalInput(),
			new Date("2026-09-07T12:00:00.000Z"),
		);
		const params = statement.params as unknown[];
		assert.equal(
			params[2],
			"Independent bottler, Speyside",
			"Other-text distillery is stored verbatim",
		);
		assert.equal(params[3], null, "an absent expression stays NULL");
		assert.equal(params[5], null, "an absent origin stays NULL");
		assert.equal(
			params[6],
			"[]",
			"no flavors serializes to the empty JSON array (3.1 CHECK shape)",
		);
		for (const [, axis] of [7, 8, 9].entries()) {
			assert.equal(
				params[axis],
				null,
				`unanswered slider ${axis} stays NULL (3.6 semantics — never 0)`,
			);
		}
		assert.equal(params[10], "Disliked");
	});

	test("3.9-U02 [P0] ONE transaction bundles the entry INSERT and the draft DELETE reusing buildDraftDeleteStatement — RED: absent at baseline", async () => {
		const h = harness();
		await h.save.saveEntry(populatedInput());
		await h.drain();
		const beginIdx = h.beginIndex();
		assert.ok(
			beginIdx >= 0,
			"Story 3.9 RED: the save must run inside ONE transaction (BEGIN … COMMIT) — absent at baseline",
		);
		const commitIdx = h.commitIndex();
		assert.ok(commitIdx > beginIdx, "the transaction must commit");
		const window = h.statements.slice(beginIdx, commitIdx + 1);
		assert.equal(
			h.statements.filter((s) => s.sql === "BEGIN").length,
			1,
			"exactly one transaction per save",
		);
		assert.equal(window.length, 4, "the transaction is exactly BEGIN → INSERT → DELETE → COMMIT");
		assert.match(window[1]?.sql ?? "", /^INSERT INTO "entries"/);
		assert.equal(
			window[2]?.sql,
			buildDraftDeleteStatement().sql,
			"the draft clear reuses buildDraftDeleteStatement byte-exactly (singleton id=1, no payload columns)",
		);
		assert.deepEqual(window[2]?.params, [1], "the delete carries the singleton id and no payload");
	});

	test("3.9-U02 [P0] an in-transaction failure rolls back BOTH statements — RED: absent at baseline", async () => {
		const h = harness({ failEntryInsert: true });
		await assert.rejects(
			h.save.saveEntry(populatedInput()),
			/entry write failure/,
			"the failure surfaces to the caller (ERR_ENTRY_WRITE_FAILED arm)",
		);
		await h.drain();
		const beginIdx = h.beginIndex();
		assert.ok(
			beginIdx >= 0,
			"Story 3.9 RED: the failed save still runs inside a transaction — absent at baseline",
		);
		assert.ok(
			h.statements.some((s) => s.sql === "ROLLBACK"),
			"Story 3.9 RED: the failure must roll the transaction back — absent at baseline",
		);
		assert.ok(!h.statements.some((s) => s.sql === "COMMIT"), "no COMMIT survives the failure");
		const rollbackIdx = h.statements.findIndex((s) => s.sql === "ROLLBACK");
		for (const statement of h.statements.slice(beginIdx, rollbackIdx + 1)) {
			assert.doesNotMatch(
				statement.sql,
				/INSERT INTO "draft"/,
				"the aborted window never leaves a draft write behind",
			);
		}
		assert.ok(
			h.save.saveErrorCount() >= 1,
			"the composition-root failure channel observes and counts the rejection",
		);
	});

	test("3.9-U03 [P0] deliver-or-cancel precedes the transaction and nothing delivers after it — RED: absent at baseline", async () => {
		const h = harness();
		h.draft.scheduleWrite('{"type":"scotch"}');
		await h.save.saveEntry(populatedInput());
		await h.drain();
		const beginIdx = h.beginIndex();
		assert.ok(beginIdx >= 0, "Story 3.9 RED: the transaction boundary is absent at baseline");
		for (const [index, statement] of h.statements.entries()) {
			if (/INSERT INTO "draft"/.test(statement.sql)) {
				assert.ok(
					index < beginIdx,
					"Story 3.9 RED: a pending payload may deliver (harmlessly) before the transaction but never at or after it",
				);
			}
		}
		h.fireTimer();
		await h.drain();
		for (const [index, statement] of h.statements.entries()) {
			if (/INSERT INTO "draft"/.test(statement.sql)) {
				assert.ok(
					index < beginIdx,
					"Story 3.9 RED: the late trailing edge resurrected the cleared draft — deliver-or-cancel + suppression absent at baseline",
				);
			}
		}
	});

	test("3.9-U03 [P0] the saving session suppresses scheduling and the boundary flush until beginDraftSession re-arms — RED: absent at baseline", async () => {
		const h = harness();
		await h.save.saveEntry(populatedInput());
		await h.drain();
		const countAfterSave = h.statements.length;
		h.draft.scheduleWrite('{"type":"bourbon"}');
		h.draft.flushWrite();
		h.fireTimer();
		await h.drain();
		assert.equal(
			h.statements.length,
			countAfterSave,
			"Story 3.9 RED: the saving session must suppress further scheduling and the unmount flush — absent at baseline",
		);
		h.draft.beginDraftSession();
		h.draft.scheduleWrite('{"type":"bourbon"}');
		h.draft.flushWrite();
		await h.drain();
		assert.equal(
			h.statements.length,
			countAfterSave + 1,
			"beginDraftSession() re-arms persistence for the next session",
		);
		assert.match(
			h.statements.at(-1)?.sql ?? "",
			/^INSERT INTO "draft"/,
			"the re-armed session persists through the normal draft seam",
		);
	});

	test("3.9-U04 [P0] failed transaction then retry enqueues exactly ONE additional transaction carrying the held input — RED: absent at baseline", async () => {
		const h = harness({ failEntryInsert: true });
		await assert.rejects(h.save.saveEntry(populatedInput()), /entry write failure/);
		await h.drain();
		const afterFailure = h.statements.length;
		h.allowEntryInsert();
		await h.save.retryEntry();
		await h.drain();
		const begins = h.statements
			.map((s, index) => (s.sql === "BEGIN" ? index : -1))
			.filter((index) => index >= 0);
		assert.equal(
			begins.length,
			2,
			"Story 3.9 RED: failed attempt + retry ⇒ exactly one additional transaction — absent at baseline",
		);
		const retryWindow = h.statements.slice(begins[1] ?? 0);
		assert.equal(
			retryWindow.length,
			4,
			"the retry contributes exactly the one transaction — nothing else",
		);
		assert.equal(h.statements.length - afterFailure, 4);
		assert.match(retryWindow[1]?.sql ?? "", /^INSERT INTO "entries"/);
		assert.equal(retryWindow[1]?.params[1], "scotch", "the held input is retried verbatim (type)");
		assert.equal(
			retryWindow[1]?.params[10],
			"Liked",
			"the held input is retried verbatim (verdict)",
		);
		assert.deepEqual(
			retryWindow[2]?.params,
			[1],
			"the retry's draft clear is the singleton delete",
		);
	});

	test("3.9-U05 [P0] timestamps are set once: retry after a successful save holds nothing and writes nothing — RED: absent at baseline", async () => {
		const h = harness();
		await h.save.saveEntry(populatedInput());
		await h.drain();
		const afterSave = h.statements.length;
		h.setClock(new Date("2026-09-07T18:30:00.000Z"));
		await h.save.retryEntry();
		await h.drain();
		assert.equal(
			h.statements.length,
			afterSave,
			"Story 3.9 RED: a successful save holds nothing — a later retry must not re-write (or duplicate) the entry with fresh timestamps",
		);
		assert.equal(h.save.heldEntry(), null, "nothing stays held after a successful save");
	});

	// Remediation OB-1: a COMMIT-phase failure used to leave a dangling open
	// transaction on the shared connection (every later save failed BEGIN and
	// re-armed edits were silently lost for the boot). The guarded window now
	// covers COMMIT and best-effort rolls the open transaction back.
	test("3.9-U02 [P0] a COMMIT-phase failure rolls the open transaction back, counts exactly one error, holds the input, and a later save succeeds (connection unwedged)", async () => {
		const h = harness({ failCommit: true });
		await assert.rejects(
			h.save.saveEntry(populatedInput()),
			/commit failure/,
			"the original COMMIT-phase error surfaces (ERR_ENTRY_WRITE_FAILED arm)",
		);
		await h.drain();
		const commitIdx = h.commitIndex();
		assert.ok(commitIdx >= 0, "the COMMIT attempt is on the record");
		const rollbackIdx = h.statements.findIndex((s) => s.sql === "ROLLBACK");
		assert.ok(
			rollbackIdx > commitIdx,
			"the open transaction is rolled back after the failed COMMIT — no dangling transaction may survive",
		);
		assert.equal(h.save.saveErrorCount(), 1, "observed + counted exactly once");
		assert.deepEqual(
			h.save.heldEntry(),
			populatedInput(),
			"the input is held across the failure for the retry",
		);
		h.allowCommit();
		await h.save.saveEntry(minimalInput());
		await h.drain();
		const allBegins = h.statements
			.map((s, index) => (s.sql === "BEGIN" ? index : -1))
			.filter((index) => index >= 0);
		const recoveryWindow = h.statements.slice(allBegins.at(-1) ?? 0);
		assert.equal(recoveryWindow[0]?.sql, "BEGIN");
		assert.equal(
			recoveryWindow.at(-1)?.sql,
			"COMMIT",
			"after driver recovery a later save completes — the connection is not wedged",
		);
	});

	// Remediation OB-1: a BEGIN failure surfaces with NO self-opened transaction
	// to clean — no ROLLBACK may chase a transaction this job never opened.
	test("3.9-U02 [P0] a BEGIN failure surfaces the original error with no rollback attempt, and a later save succeeds", async () => {
		const h = harness({ failBegin: true });
		await assert.rejects(h.save.saveEntry(populatedInput()), /begin failure/);
		await h.drain();
		assert.ok(
			!h.statements.some((s) => s.sql === "ROLLBACK"),
			"a BEGIN failure has no self-opened transaction to roll back",
		);
		assert.ok(
			!h.statements.some((s) => /^INSERT INTO "entries"/.test(s.sql)),
			"no statement runs after a failed BEGIN",
		);
		assert.equal(h.save.saveErrorCount(), 1, "the failure is observed and counted once");
		h.allowBegin();
		await h.save.saveEntry(minimalInput());
		await h.drain();
		assert.equal(
			h.statements.at(-1)?.sql,
			"COMMIT",
			"the next save runs its full transaction window",
		);
	});

	// Remediation OB-6 (seam half): the save pipeline consults the caller's
	// Discard probe — pre-enqueue cancellation and an already-enqueued
	// transaction that starts after the Discard skips entirely. Nothing is
	// committed against an explicit Discard and no error is reported.
	test("3.9-U03 [P0] a Discard during the mint window cancels the save pre-enqueue: nothing enqueued, no error counted, nothing held", async () => {
		let discarded = false;
		let releaseMint: (id: string) => void = () => {};
		const h = harness({
			minter: () =>
				new Promise<string>((resolve) => {
					releaseMint = () => resolve("00000000-0000-4000-8000-000000000099");
				}),
		});
		const pending = h.save.saveEntry(populatedInput(), { isCancelled: () => discarded });
		await new Promise((resolve) => setImmediate(resolve));
		// The explicit Discard lands while the mint is still resolving.
		discarded = true;
		releaseMint("00000000-0000-4000-8000-000000000099");
		await pending;
		await h.drain();
		assert.ok(
			!h.statements.some((s) => /^INSERT INTO "entries"/.test(s.sql)),
			"the cancelled save never enqueues its transaction",
		);
		assert.equal(h.save.saveErrorCount(), 0, "a cancelled save reports no error");
		assert.equal(h.save.heldEntry(), null, "a cancelled save holds nothing");
	});

	test("3.9-U03 [P0] a transaction enqueued before the Discard skips at job start: no BEGIN/INSERT/DELETE/COMMIT against the Discard", async () => {
		const h = harness();
		let probes = 0;
		const probe = () => {
			probes += 1;
			return probes > 1; // pre-enqueue consult: not discarded; job-start consult: discarded
		};
		await h.save.saveEntry(populatedInput(), { isCancelled: probe });
		await h.drain();
		assert.equal(
			h.statements.length,
			0,
			"the enqueued transaction must skip entirely — no commit-against-Discard",
		);
		assert.equal(h.save.saveErrorCount(), 0);
		assert.equal(h.save.heldEntry(), null);
	});

	// Remediation OB-7: BOTH minter shapes accepted by uuid: () => string |
	// Promise<string> carry identical transaction semantics — the async SDK
	// crypto seam (the production shape, key.ts mintEntryUuidAsync) mints per
	// attempt and a retry re-mints.
	test("3.9-U02 [P0] the async minter shape carries the same BEGIN→INSERT→DELETE→COMMIT window and a retry re-mints", async () => {
		let mints = 0;
		const h = harness({
			failEntryInsert: true,
			minter: async () => {
				mints += 1;
				return `00000000-0000-4000-8000-${String(mints).padStart(12, "0")}`;
			},
		});
		await assert.rejects(h.save.saveEntry(populatedInput()), /entry write failure/);
		await h.drain();
		assert.equal(mints, 1, "the failed attempt minted once");
		assert.ok(
			h.statements.some((s) => s.sql === "ROLLBACK"),
			"the failed attempt rolled back",
		);
		h.allowEntryInsert();
		await h.save.retryEntry();
		await h.drain();
		assert.equal(mints, 2, "the retry re-mints a fresh id");
		const begins = h.statements
			.map((s, index) => (s.sql === "BEGIN" ? index : -1))
			.filter((index) => index >= 0);
		assert.equal(begins.length, 2, "the retry contributes exactly one more transaction");
		const retryWindow = h.statements.slice(begins[1] ?? 0);
		assert.equal(retryWindow.length, 4, "the retry contributes exactly the one transaction");
		assert.equal(retryWindow[0]?.sql, "BEGIN");
		assert.match(retryWindow[1]?.sql ?? "", /^INSERT INTO "entries"/);
		assert.match(retryWindow[2]?.sql ?? "", /^DELETE FROM "draft"/);
		assert.equal(retryWindow[3]?.sql, "COMMIT", "the async-minter window matches the sync shape");
		assert.equal(
			retryWindow[1]?.params[0],
			"00000000-0000-4000-8000-000000000002",
			"the retry INSERT carries the re-minted id",
		);
	});
});
