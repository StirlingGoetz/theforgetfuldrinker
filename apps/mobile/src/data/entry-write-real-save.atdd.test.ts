// Story 7.2 ATDD RED scaffold — 7.2-UNIT-001, capture half (E01-1, E01-4, E01-5,
// E01-6, E01-7, E01-8). Story 7.2 adds the ADDITIVE mirrored real-save emission
// hook (`onRealSave` + `realSaveEventCount()`, the byte-equivalent sibling of the
// 4.8 `createEditUpdateRuntime` seam) to `createEntrySaveRuntime` — it does NOT
// exist yet, so every arm below fails BEHAVIORALLY on the missing emission
// surface (expected counter/hook observation vs received `undefined`), never on
// an import/compile/skip/zero-work failure. The save-pipeline assertions ride the
// existing 3.9 machinery (GREEN prelude inside each arm) so the RED is precisely
// the emission contract, not the save. Story 7.2 DEV Task 2 replaces this
// scaffold arm set, never extends it.
//
// The edit half's re-assertions live in `entry-update-real-save.atdd.test.ts`
// (the 4.8 hook contract is consumed BYTE-GREEN from scaffold time); the
// eligibility/enqueue arms live in
// `apps/mobile/src/services/backup/auto-snapshot.test.ts`.

import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { createDraftRuntime } from "./connection.ts";
import { createEditUpdateRuntime } from "./entry-update.ts";
import {
	createEntrySaveRuntime,
	type EntrySaveInput,
	type EntrySaveRuntime,
} from "./entry-write.ts";
import { flavorOptions } from "./flavor-options.ts";
import { createWriteQueue } from "./writer.ts";

/**
 * The PLANNED additive option (Story 7.2 DEV Task 2): the mirrored real-save
 * emission hook. Declared on the options INTERSECTION (never on the production
 * type) so this scaffold is typecheck-clean while the hook is absent.
 */
type CaptureSaveOptions = Parameters<typeof createEntrySaveRuntime>[0] & {
	onRealSave?: () => void;
};

type CaptureRuntimeWithCounter = EntrySaveRuntime & {
	realSaveEventCount?: () => number;
};

const MISSING_SURFACE =
	"Story 7.2 RED (missing emission surface): createEntrySaveRuntime exposes no " +
	"realSaveEventCount() and consumes no onRealSave hook — the mirrored capture " +
	"real-save emission seam (the byte-equivalent sibling of the 4.8 edit seam) is " +
	"not implemented yet; Story 7.2 DEV Task 2 lands it (exactly one event per " +
	"committed real save, fire-and-forget, never no-op/failure/cancel/discard).";

/** Guard first: the RED must name the missing emission surface, never crash. */
function emissionCounter(save: EntrySaveRuntime): () => number {
	const candidate = save as CaptureRuntimeWithCounter;
	assert.equal(typeof candidate.realSaveEventCount, "function", MISSING_SURFACE);
	return candidate.realSaveEventCount as () => number;
}

const starter = flavorOptions.starters[0]!;

function populatedInput(): EntrySaveInput {
	return {
		type: "scotch",
		origin: "islay",
		distillery: "Ardbeg",
		expression: "Uigeadail",
		flavorTags: [starter.id],
		sliders: { sweetDry: 0, lightFull: 1, smoothPunchy: 0.5 },
		verdict: "Liked",
	};
}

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

interface CaptureHarnessOptions {
	failEntryInsert?: boolean;
	hookThrows?: boolean;
}

function harness(options: CaptureHarnessOptions = {}) {
	const statements: RecordedStatement[] = [];
	let failEntryInsert = options.failEntryInsert ?? false;
	const database = {
		async runAsync(sql: string, params: readonly unknown[]) {
			if (failEntryInsert && sql.startsWith('INSERT INTO "entries"')) {
				throw new Error("7.2 capture harness: entry write failure");
			}
			statements.push({ sql, params: [...params] });
			return undefined;
		},
	};
	const writeQueue = createWriteQueue();
	const timer: { fn: (() => void) | null } = { fn: null };
	const draft = createDraftRuntime({
		database,
		writeQueue,
		setTimer: (fn) => {
			timer.fn = fn;
			return 1;
		},
		clearTimer: () => {
			timer.fn = null;
		},
	});
	const hookCalls: number[] = [];
	const onRealSave = (): void => {
		hookCalls.push(hookCalls.length + 1);
		if (options.hookThrows) throw new Error("7.2 capture harness: hook fault");
	};
	let uuidSeq = 0;
	const clock = new Date("2026-09-21T12:00:00.000Z");
	const factoryOptions: CaptureSaveOptions = {
		database,
		writeQueue,
		draft,
		uuid: () => `00000000-0000-4000-8000-${String(uuidSeq++).padStart(12, "0")}`,
		now: () => clock,
		onRealSave,
	};
	const save = createEntrySaveRuntime(factoryOptions);
	const drain = async (): Promise<void> => {
		await new Promise((resolve) => setImmediate(resolve));
		await new Promise((resolve) => setImmediate(resolve));
	};
	return {
		statements,
		draft,
		writeQueue,
		save,
		drain,
		hookCalls: () => hookCalls.length,
		allowEntryInsert: () => {
			failEntryInsert = false;
		},
	};
}

describe("Story 7.2 mirrored capture real-save emission seam (7.2-UNIT-001, capture half)", () => {
	test("7.2-UNIT-001 E01-1 [P0] a committed real CAPTURE save emits exactly one real-save event (counter exact) — RED: the mirrored emission surface is absent", async () => {
		const h = harness();
		await h.save.saveEntry(populatedInput());
		await h.drain();
		// GREEN prelude: the 3.9 save pipeline itself committed (BEGIN…COMMIT).
		assert.ok(
			h.statements.some((statement) => statement.sql === "COMMIT"),
			"prelude: the capture save committed through the single-writer queue",
		);
		const counter = emissionCounter(h.save);
		assert.equal(
			counter(),
			1,
			"Story 7.2 RED: expected exactly ONE real-save event per committed capture save, received 0 — the verdict tap IS the save (INSERT+DELETE commit) and must emit",
		);
		assert.equal(
			h.hookCalls(),
			1,
			"Story 7.2 RED: the onRealSave handler passed to the capture runtime must be invoked exactly once per committed real save",
		);
	});

	test("7.2-UNIT-001 E01-4 [P0] a failed capture save (INSERT window) emits ZERO events — report+hold+throw, nothing emits — RED: the counter surface is absent", async () => {
		const h = harness({ failEntryInsert: true });
		await assert.rejects(
			h.save.saveEntry(populatedInput()),
			/entry write failure/,
			"prelude: the 3.9 failure surface is unchanged",
		);
		await h.drain();
		const counter = emissionCounter(h.save);
		assert.equal(
			counter(),
			0,
			"Story 7.2 RED: a failed save must never emit a real-save event (expected 0)",
		);
		assert.equal(h.hookCalls(), 0, "the hook handler never fires on a failed save");
		assert.ok(h.save.saveErrorCount() >= 1, "the failure channel still observes + counts");
	});

	test("7.2-UNIT-001 E01-5 [P0] Discard/cancel arms (pre-enqueue cancel AND job-start skip) emit ZERO events — RED: the counter surface is absent", async () => {
		// Window 1 — pre-enqueue cancel: the probe refuses before anything enqueues.
		const h1 = harness();
		await h1.save.saveEntry(populatedInput(), { isCancelled: () => true });
		await h1.drain();
		assert.equal(
			h1.statements.length,
			0,
			"prelude: the pre-enqueue cancel left zero statements (3.9 discipline)",
		);
		const counter1 = emissionCounter(h1.save);
		assert.equal(counter1(), 0, "Story 7.2 RED: a cancelled save must never emit (expected 0)");
		assert.equal(h1.hookCalls(), 0, "the hook handler never fires on a cancelled save");

		// Window 2 — job-start skip: the cancel flips after enqueue, before the job runs.
		const h2 = harness();
		const gate = deferred();
		void h2.writeQueue.enqueue(async () => {
			await gate.promise;
		});
		let cancelled = false;
		const pending = h2.save.saveEntry(populatedInput(), { isCancelled: () => cancelled });
		await h2.drain();
		cancelled = true;
		gate.release();
		await pending;
		await h2.drain();
		assert.equal(
			h2.statements.some((statement) => /^INSERT INTO "entries"/.test(statement.sql)),
			false,
			"prelude: the job-start skip committed nothing against the Discard",
		);
		const counter2 = emissionCounter(h2.save);
		assert.equal(counter2(), 0, "Story 7.2 RED: a job-start-skipped save must never emit");
		assert.equal(h2.hookCalls(), 0, "the hook handler never fires on a skipped save");
	});

	test("7.2-UNIT-001 E01-6 [P0] a throwing hook handler never rejects or delays the committed save (fire-and-forget, the save promise is byte-identical) — RED: no hook is consumed yet", async () => {
		const h = harness({ hookThrows: true });
		// Must resolve — the observer's own fault never escapes the save path.
		await h.save.saveEntry(populatedInput());
		await h.drain();
		assert.ok(
			h.statements.some((statement) => statement.sql === "COMMIT"),
			"prelude: the save still committed",
		);
		const counter = emissionCounter(h.save);
		assert.equal(
			counter(),
			1,
			"Story 7.2 RED: expected the event counter to increment even when the handler faults (fire-and-forget emission, the fault is swallowed by .catch(() => undefined))",
		);
	});

	test("7.2-UNIT-001 E01-7 [P0] retry-of-held commits emits exactly one event; retry with nothing held is a no-op with zero events — RED: the counter surface is absent", async () => {
		const h = harness({ failEntryInsert: true });
		await assert.rejects(h.save.saveEntry(populatedInput()), /entry write failure/);
		await h.drain();
		assert.ok(h.save.heldEntry() !== null, "prelude: the failed input is held for retry");
		h.allowEntryInsert();
		await h.save.retryEntry();
		await h.drain();
		const counter = emissionCounter(h.save);
		assert.equal(
			counter(),
			1,
			"Story 7.2 RED: the successful retry is a committed real save and must emit exactly one event",
		);
		assert.ok(h.save.heldEntry() === null, "a successful save holds nothing");
		// Retry with nothing held: the harmless no-op — no event.
		await h.save.retryEntry();
		await h.drain();
		assert.equal(counter(), 1, "Story 7.2 RED: a no-op retry must not emit another event");
		assert.equal(h.hookCalls(), 1, "the hook handler fired only for the committed retry");
	});

	test("7.2-UNIT-001 E01-8 [P0] the mirrored capture hook is the byte-equivalent sibling of the 4.8 edit contract: same option name, same silent counter, same emission semantics — RED: the capture surface is absent", async () => {
		// The 4.8 reference surface (consumed BYTE-GREEN — never re-derived here):
		// the edit runtime accepts `onRealSave` and exposes `realSaveEventCount()`.
		const editDatabase = {
			async runAsync(sql: string) {
				return undefined;
			},
		};
		const editRuntime = createEditUpdateRuntime({
			database: editDatabase,
			writeQueue: createWriteQueue(),
		});
		assert.equal(
			typeof (editRuntime as unknown as Record<string, unknown>).realSaveEventCount,
			"function",
			"prelude: the 4.8 edit seam exposes realSaveEventCount() — the parity reference",
		);
		// The mirrored capture surface must expose the SAME counter method.
		const h = harness();
		const candidate = h.save as CaptureRuntimeWithCounter;
		assert.equal(
			typeof candidate.realSaveEventCount,
			"function",
			`Story 7.2 RED (missing emission surface): the capture runtime lacks realSaveEventCount() — the mirrored sibling of the 4.8 contract. ${MISSING_SURFACE}`,
		);
		assert.equal(
			typeof candidate.realSaveEventCount?.(),
			"number",
			"Story 7.2 RED: the capture counter must return a number like the edit seam's",
		);
	});
});
