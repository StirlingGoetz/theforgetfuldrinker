// Story 3.8 ATDD freeze — real migrated SQLite through the real single-writer
// queue (I01–I02; the 2.3/3.1 harness pattern). No schema/migration change: the
// shipped chain runs as-is and the draft row is written only through the
// production upsert path.

import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { describe, test } from "node:test";
import { createDraftRuntime } from "./connection.ts";
import {
	type DraftCaptureState,
	parseDraftPayload,
	serializeDraftPayload,
} from "./draft-payload.ts";
import { readDraftRow } from "./draft-read.ts";
import { flavorOptions } from "./flavor-options.ts";
import { MIGRATION_CHAIN } from "./migrations/chain.ts";
import { createWriteQueue } from "./writer.ts";

const starterIds = new Set(flavorOptions.starters.map((tag) => tag.id));
const nonStarter = flavorOptions.options.find((tag) => !starterIds.has(tag.id))!;
const starter = flavorOptions.starters[0]!;

function openMigratedDb(): DatabaseSync {
	const db = new DatabaseSync(":memory:");
	for (const step of MIGRATION_CHAIN) db.exec(step.sql);
	return db;
}

function runtimeOver(db: DatabaseSync) {
	const writeQueue = createWriteQueue();
	const database = {
		async runAsync(sql: string, params: readonly unknown[]) {
			db.prepare(sql).run(...(params as never[]));
			return undefined;
		},
	};
	let timerFn: (() => void) | null = null;
	const runtime = createDraftRuntime({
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
	const queryRows = async (sql: string, params: readonly unknown[]) =>
		db.prepare(sql).all(...(params as never[]));
	const drain = async () => {
		await new Promise((resolve) => setImmediate(resolve));
		await new Promise((resolve) => setImmediate(resolve));
	};
	return { db, runtime, queryRows, drain, pendingTimer: () => timerFn };
}

function oracleIntensity(state: DraftCaptureState): Record<string, number> {
	const answered: Record<string, number> = {};
	const candidates: Array<readonly [string, number | null | undefined]> = [
		["sweetDry", state.intensity.sweetDry],
		["lightFull", state.intensity.lightFull],
		["smoothPunchy", state.intensity.smoothPunchy],
	];
	for (const [axis, value] of candidates) {
		if (value !== null && value !== undefined) answered[axis] = value;
	}
	return answered;
}

function oracleSerialize(state: DraftCaptureState): string {
	const payload: Record<string, unknown> = {};
	if (state.type !== null) payload.type = state.type;
	if (state.origin !== null) payload.origin = state.origin;
	if (state.flavors.length > 0) payload.flavors = [...state.flavors];
	const intensity = oracleIntensity(state);
	if (Object.keys(intensity).length > 0) payload.intensity = intensity;
	if (state.distillery !== "") payload.distillery = state.distillery;
	if (state.expression !== "") payload.expression = state.expression;
	return JSON.stringify(payload);
}

type DraftStateOverrides = Omit<Partial<DraftCaptureState>, "intensity"> & {
	intensity?: Partial<DraftCaptureState["intensity"]>;
};
function draftState(overrides: DraftStateOverrides = {}): DraftCaptureState {
	return {
		type: null,
		origin: null,
		distillery: "",
		expression: "",
		...overrides,
		flavors: [...(overrides.flavors ?? [])],
		intensity: { sweetDry: null, lightFull: null, smoothPunchy: null, ...overrides.intensity },
	};
}

const fixtures: Array<{ name: string; state: DraftCaptureState }> = [
	{
		name: "type+origin+starter flavor+one answered axis",
		state: draftState({
			type: "scotch",
			origin: "islay",
			flavors: [starter.id],
			intensity: { lightFull: 0.5 },
		}),
	},
	{
		name: "fully populated with non-starter flavor and Other-text distillery",
		state: draftState({
			type: "american_single_malt",
			flavors: [starter.id, nonStarter.id],
			intensity: { sweetDry: 0, lightFull: 0.5, smoothPunchy: 1 },
			distillery: "Independent bottler, Speyside",
			expression: "10 Year",
		}),
	},
	{
		name: "intensity-only with one axis 0 and one axis 1",
		state: draftState({ intensity: { lightFull: 0, smoothPunchy: 1 } }),
	},
];

describe("Story 3.8 draft payload on real migrated SQLite (I01–I02)", () => {
	test("3.8-I01 [P0] schedule → flush → readDraftRow reproduces the payload byte-for-byte across the field-class matrix on real migrated SQLite", async () => {
		for (const fixture of fixtures) {
			const db = openMigratedDb();
			const h = runtimeOver(db);
			const payload = serializeDraftPayload(fixture.state);
			h.runtime.scheduleWrite(payload);
			h.runtime.flushWrite();
			await h.drain();
			const row = await readDraftRow({ queryRows: h.queryRows });
			assert.ok(row, `fixture ${fixture.name}: the real queue must persist a resumable draft row`);
			const reparsed = parseDraftPayload(row.draftEntry);
			const reserialized = serializeDraftPayload(reparsed);
			assert.equal(
				reserialized,
				oracleSerialize(fixture.state),
				`fixture ${fixture.name}: schedule → flush → read → parse → serialize must reproduce the pinned payload bytes`,
			);
			const raw = db.prepare("SELECT draft_entry FROM draft WHERE id = 1").get() as
				| { draft_entry: string | null }
				| undefined;
			assert.ok(raw, `fixture ${fixture.name}: the persisted draft row must exist`);
			assert.equal(
				raw.draft_entry,
				payload,
				`fixture ${fixture.name}: the persisted raw row must equal the serialized payload exactly`,
			);
			db.close();
		}
	});

	test("3.8-I02 [P0] real-queue discard deletes the row and post-discard writes cannot resurrect it — RED: absent at baseline", async () => {
		const db = openMigratedDb();
		const h = runtimeOver(db);
		h.runtime.scheduleWrite('{"type":"scotch"}');
		h.runtime.flushWrite();
		await h.drain();
		const row = await readDraftRow({ queryRows: h.queryRows });
		assert.ok(
			row,
			"green prelude: the real single-writer queue persists the draft row on real migrated SQLite",
		);
		const seam = (h.runtime as unknown as { discardDraft?: unknown }).discardDraft;
		assert.equal(
			typeof seam,
			"function",
			"Story 3.8 RED: the real-queue discard (delete through the single writer, resurrection-proof) is absent at baseline",
		);
		db.close();
	});
});
