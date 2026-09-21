// Story 7.2 ATDD scaffold — 7.2-UNIT-001, edit half (E01-2, E01-3, E01-4,
// E01-5, E01-6, E01-7). The 4.8 real-save emission seam on
// `createEditUpdateRuntime` is an EXISTING proven contract with zero production
// consumers until 7.2 — per the test brief, its arms are consumption
// RE-ASSERTIONS riding DEV: they are consumed BYTE-GREEN from scaffold time and
// are never carried as red receipts (a red against the proven seam would be a
// scaffold defect). What these arms pin for 7.2: the hook contract is consumed
// AS-IS (exactly one event per committed real save; never no-op/failure/cancel),
// a THROWING handler never rejects or delays the committed save (the
// fire-and-forget `.catch(() => undefined)` discipline — new coverage, not
// pinned elsewhere), and the retry semantics emit exactly once. The composition
// roots do not pass the hook yet — that FIRST-CONSUMER wiring is 7.2-COMP-001
// W01-2's render arm. The capture half's RED lives in
// `entry-write-real-save.atdd.test.ts`.

import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { EditSaveDecisionInput, EditStoredRow } from "./edit-form-decisions.ts";
import { createEditUpdateRuntime } from "./entry-update.ts";
import { createWriteQueue } from "./writer.ts";

const SAVE_AT = "2026-09-21T12:00:00.000Z";

interface RecordedStatement {
	sql: string;
	params: unknown[];
}

function deferred(): { promise: Promise<void>; release: () => void } {
	let release!: () => void;
	const promise = new Promise<void>((resolve) => {
		release = resolve;
	});
	return { promise, release };
}

function storedRow(): EditStoredRow {
	return {
		type: "scotch",
		distillery: "Ardbeg",
		expression: "Uigeadail",
		name_override: "The Last Pour",
		origin: "islay",
		flavor_tags: JSON.stringify(["flavor-smoke"]),
		slider_sweet_dry: 0.25,
		slider_light_full: 0.75,
		slider_smooth_punchy: 0,
		verdict: "Loved",
		notes: "Original note.",
		price_paid: "£85",
	};
}

function saveInput(
	overrides: { form?: Partial<EditSaveDecisionInput["form"]>; touched?: string[] } = {},
): EditSaveDecisionInput {
	const stored = storedRow();
	return {
		id: "fixt-72-edit",
		form: {
			verdict: stored.verdict,
			name: stored.name_override ?? "",
			type: stored.type,
			origin: stored.origin,
			distillery: stored.distillery,
			expression: stored.expression,
			flavorTags: ["flavor-smoke"],
			sliders: {
				sweetDry: stored.slider_sweet_dry,
				lightFull: stored.slider_light_full,
				smoothPunchy: stored.slider_smooth_punchy,
			},
			notes: stored.notes,
			pricePaid: stored.price_paid,
			...overrides.form,
		},
		touched: overrides.touched ?? [],
		stored,
		loadedName: stored.name_override ?? "",
	};
}

interface EditHarnessOptions {
	failUpdate?: boolean;
	hookThrows?: boolean;
}

function harness(options: EditHarnessOptions = {}) {
	const statements: RecordedStatement[] = [];
	let failUpdate = options.failUpdate ?? false;
	const database = {
		async runAsync(sql: string, params: readonly unknown[]) {
			if (failUpdate && sql.startsWith('UPDATE "entries"')) {
				statements.push({ sql, params: [...params] });
				throw new Error("7.2 edit harness: update failure");
			}
			statements.push({ sql, params: [...params] });
			return undefined;
		},
	};
	const writeQueue = createWriteQueue();
	const hookCalls: number[] = [];
	const onRealSave = (): void => {
		hookCalls.push(hookCalls.length + 1);
		if (options.hookThrows) throw new Error("7.2 edit harness: hook fault");
	};
	const runtime = createEditUpdateRuntime({
		database,
		writeQueue,
		now: () => new Date(SAVE_AT),
		onRealSave,
	});
	const drain = async (): Promise<void> => {
		await new Promise((resolve) => setImmediate(resolve));
		await new Promise((resolve) => setImmediate(resolve));
	};
	return {
		statements,
		writeQueue,
		runtime,
		drain,
		hookCalls: () => hookCalls.length,
		allowUpdate: () => {
			failUpdate = false;
		},
	};
}

describe("Story 7.2 edit real-save emission seam consumption (7.2-UNIT-001, edit half — byte-green re-assertions)", () => {
	test("7.2-UNIT-001 E01-2 [P0] a committed real EDIT save emits exactly one real-save event (the 4.8 hook contract consumed as-is)", async () => {
		const h = harness();
		const outcome = await h.runtime.saveEdits(
			saveInput({ form: { notes: "Edited note." }, touched: ["notes"] }),
		);
		await h.drain();
		assert.equal(outcome, "saved");
		assert.ok(h.statements.some((statement) => statement.sql === "COMMIT"));
		assert.equal(
			h.runtime.realSaveEventCount(),
			1,
			"exactly ONE real-save event per committed edit save",
		);
		assert.equal(h.hookCalls(), 1, "the wired hook handler fired exactly once");
	});

	test("7.2-UNIT-001 E01-3 [P0] a zero-diff edit save returns 'no-op' BEFORE any emission — zero events, zero statements", async () => {
		const h = harness();
		const outcome = await h.runtime.saveEdits(saveInput({ touched: ["notes"] }));
		await h.drain();
		assert.equal(outcome, "no-op");
		assert.equal(
			h.runtime.realSaveEventCount(),
			0,
			"the no-op gate returns before any emission — zero events",
		);
		assert.equal(h.hookCalls(), 0);
		assert.equal(
			h.statements.length,
			0,
			"the no-op never reaches the queue (zero writes, zero statements)",
		);
	});

	test("7.2-UNIT-001 E01-4 [P0] a failed edit save (UPDATE/COMMIT window) emits ZERO events — report+hold+throw, nothing emits", async () => {
		const h = harness({ failUpdate: true });
		await assert.rejects(
			h.runtime.saveEdits(saveInput({ form: { notes: "Edited note." }, touched: ["notes"] })),
			/update failure/,
		);
		await h.drain();
		assert.equal(h.runtime.realSaveEventCount(), 0, "a failed save never emits");
		assert.equal(h.hookCalls(), 0);
		assert.ok(h.statements.some((statement) => statement.sql === "ROLLBACK"));
		assert.ok(h.runtime.saveErrorCount() >= 1, "the failure channel observes + counts");
		assert.ok(h.runtime.heldEdits() !== null, "the input is held for the user-initiated retry");
	});

	test("7.2-UNIT-001 E01-5 [P0] cancel arms (pre-enqueue cancel AND job-start skip) emit ZERO events", async () => {
		// Window 1 — pre-enqueue cancel.
		const h1 = harness();
		const outcome1 = await h1.runtime.saveEdits(
			saveInput({ form: { notes: "Edited note." }, touched: ["notes"] }),
			{ isCancelled: () => true },
		);
		await h1.drain();
		assert.equal(outcome1, "cancelled");
		assert.equal(h1.runtime.realSaveEventCount(), 0, "a cancelled save never emits");
		assert.equal(h1.statements.length, 0, "the pre-enqueue cancel enqueued nothing");

		// Window 2 — job-start skip: the cancel flips after enqueue, before the job runs.
		const h2 = harness();
		const gate = deferred();
		void h2.writeQueue.enqueue(async () => {
			await gate.promise;
		});
		let cancelled = false;
		const pending = h2.runtime.saveEdits(
			saveInput({ form: { notes: "Edited note." }, touched: ["notes"] }),
			{ isCancelled: () => cancelled },
		);
		await h2.drain();
		cancelled = true;
		gate.release();
		assert.equal(await pending, "cancelled");
		await h2.drain();
		assert.equal(h2.runtime.realSaveEventCount(), 0, "a job-start-skipped save never emits");
		assert.equal(
			h2.statements.some((statement) => /^UPDATE "entries"/.test(statement.sql)),
			false,
			"the skipped job committed nothing",
		);
	});

	test("7.2-UNIT-001 E01-6 [P0] a THROWING hook handler never rejects or delays the committed save — the fire-and-forget emission swallows the observer's fault", async () => {
		const h = harness({ hookThrows: true });
		const outcome = await h.runtime.saveEdits(
			saveInput({ form: { notes: "Edited note." }, touched: ["notes"] }),
		);
		await h.drain();
		assert.equal(
			outcome,
			"saved",
			"the save promise resolves 'saved' identically with the handler faulting",
		);
		assert.ok(h.statements.some((statement) => statement.sql === "COMMIT"));
		assert.equal(
			h.runtime.realSaveEventCount(),
			1,
			"the event counter still increments — the emission fired off the critical path",
		);
	});

	test("7.2-UNIT-001 E01-7 [P0] retry-of-held commits emits exactly one event; retry with nothing held is the harmless no-op with zero events", async () => {
		const h = harness({ failUpdate: true });
		await assert.rejects(
			h.runtime.saveEdits(saveInput({ form: { notes: "Edited note." }, touched: ["notes"] })),
			/update failure/,
		);
		await h.drain();
		h.allowUpdate();
		const retried = await h.runtime.retryEdits();
		await h.drain();
		assert.equal(retried, "saved");
		assert.equal(
			h.runtime.realSaveEventCount(),
			1,
			"the successful retry is a committed real save and emits exactly one event",
		);
		const idle = await h.runtime.retryEdits();
		await h.drain();
		assert.equal(idle, "no-op", "retry with nothing held is the harmless no-op");
		assert.equal(h.runtime.realSaveEventCount(), 1, "the no-op retry emits nothing");
	});
});
