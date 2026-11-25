// Story 7.1 DEV suite — test-design-story-7-1 §7.1-UNIT-005 (V01): the
// deterministic snapshot serializer + content contract. The envelope is LOCKED
// here for 7.5's restore to consume (strategy contract 2; E7-R05/R07): fixed
// key order, record-owned meta ONLY (the FR-34 flag travels; the transient
// draft and the device-local meta classes NEVER travel — the serializer fails
// closed on any device-local key), entries = full stored truth from the
// dedicated read seam in authoritative order (never the byte-frozen
// CATALOG_SELECT, never display projections).

import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { RECORD_OWNED_SNAPSHOT_META_KEYS as DATA_RECORD_OWNED_META_KEYS } from "../../data/meta.ts";
import {
	BACKUP_META_KEY_AUTO_CONFIGURED,
	BACKUP_META_KEY_FOLDER_REFERENCE,
	BACKUP_META_KEY_LAST_TIMESTAMP,
} from "./atomicity.ts";
import {
	DEVICE_LOCAL_SNAPSHOT_EXCLUDED_META_KEYS,
	RECORD_OWNED_SNAPSHOT_META_KEYS,
	readRecordOwnedSnapshotMeta,
	SNAPSHOT_FORMAT_ID,
	SNAPSHOT_FORMAT_VERSION,
	serializeSnapshot,
} from "./serializer.ts";

const EXPORTED_AT = "2026-09-20T12:00:00.000Z";

const STORED_ENTRY = {
	id: "fixt-entry-71a",
	type: "scotch",
	distillery: "Ardbeg",
	expression: "Uigeadail",
	name_override: "The Last Pour",
	origin: "islay",
	flavor_tags: ["flavor-smoke", "flavor-vanilla"],
	slider_sweet_dry: 0.25,
	slider_light_full: 0.75,
	slider_smooth_punchy: null,
	verdict: "Loved",
	notes: "Sherry depth\nwith a long finish.",
	price_paid: "£85",
	logged_at: "2026-07-30T23:30:00.000Z",
	activity_at: "2026-09-08T04:00:00.000Z",
};

describe("Story 7.1 snapshot serializer acceptance (7.1-UNIT-005)", () => {
	test("7.1-UNIT-005 V01-1 [P0] the locked envelope shape with integer version 1", () => {
		const payload = JSON.parse(
			serializeSnapshot([STORED_ENTRY], EXPORTED_AT, {
				milestone_backup_suggestion_dismissed: "1",
			}),
		) as Record<string, unknown>;
		assert.equal(payload.format, SNAPSHOT_FORMAT_ID);
		assert.equal(payload.format, "forgetfuldrinker-backup");
		assert.equal(payload.version, SNAPSHOT_FORMAT_VERSION);
		assert.equal(payload.version, 1);
		assert.equal(Number.isInteger(payload.version), true);
		assert.equal(payload.exportedAt, EXPORTED_AT);
		assert.equal(payload.entryCount, 1);
		assert.deepEqual(payload.entries, [STORED_ENTRY]);
		assert.deepEqual(payload.meta, { milestone_backup_suggestion_dismissed: "1" });
		// The exact envelope key set — nothing more, nothing less (7.5 consumes it).
		assert.deepEqual(Object.keys(payload), [
			"format",
			"version",
			"exportedAt",
			"entryCount",
			"entries",
			"meta",
		]);
	});

	test("7.1-UNIT-005 V01-2 [P0] fixed key order; same corpus in → same bytes out (determinism)", () => {
		const first = serializeSnapshot([STORED_ENTRY], EXPORTED_AT, {
			milestone_backup_suggestion_dismissed: "1",
		});
		const second = serializeSnapshot([{ ...STORED_ENTRY }], EXPORTED_AT, {
			milestone_backup_suggestion_dismissed: "1",
		});
		assert.equal(first, second, "same corpus in, same bytes out — forever");
		// The envelope's key order is fixed in the serialized bytes.
		assert.ok(
			first.indexOf('"format"') < first.indexOf('"version"') &&
				first.indexOf('"version"') < first.indexOf('"exportedAt"') &&
				first.indexOf('"exportedAt"') < first.indexOf('"entryCount"') &&
				first.indexOf('"entryCount"') < first.indexOf('"entries"') &&
				first.indexOf('"entries"') < first.indexOf('"meta"'),
			`fixed key order violated: ${first.slice(0, 80)}`,
		);
		// Meta keys are sorted (deterministic regardless of reader insertion order).
		const multi = JSON.parse(
			serializeSnapshot([], EXPORTED_AT, {
				milestone_backup_suggestion_dismissed: "1",
			}),
		) as { meta: Record<string, string> };
		assert.deepEqual(Object.keys(multi.meta), Object.keys(multi.meta).sort());
		// Input immutability: serializing never mutates the caller's corpus.
		const corpus = [STORED_ENTRY];
		const before = JSON.stringify(corpus);
		serializeSnapshot(corpus, EXPORTED_AT, {});
		assert.equal(JSON.stringify(corpus), before);
	});

	test("7.1-UNIT-005 V01-3 [P0] record-owned meta ONLY: the FR-34 flag travels; device-local meta NEVER travels (fail-closed leakage negatives + the exact-sentinel reader)", async () => {
		// The record-owned flag travels…
		const withFlag = serializeSnapshot([], EXPORTED_AT, {
			milestone_backup_suggestion_dismissed: "1",
		});
		assert.ok(
			withFlag.includes("milestone_backup_suggestion_dismissed"),
			"the FR-34 record-owned flag travels in the snapshot meta",
		);
		// …and EVERY device-local class is rejected fail-closed (a miswired meta
		// reader can never leak device-local state into the user's folder).
		for (const key of DEVICE_LOCAL_SNAPSHOT_EXCLUDED_META_KEYS) {
			assert.throws(
				() => serializeSnapshot([], EXPORTED_AT, { [key]: "1" }),
				TypeError,
				`device-local key "${key}" must never travel`,
			);
		}
		// DEV gap: a non-string meta VALUE can never travel either (the fail-closed
		// value defense — a numeric flag is absence-shaped garbage, never bytes).
		assert.throws(
			() =>
				serializeSnapshot([], EXPORTED_AT, {
					milestone_backup_suggestion_dismissed: 1,
				} as unknown as Record<string, string>),
			TypeError,
			"a non-string meta value must never travel",
		);
		// The pinned device-local exclusion set covers the 7.1 bookkeeping keys
		// (the schema.ts ownership split).
		for (const key of [
			BACKUP_META_KEY_FOLDER_REFERENCE,
			BACKUP_META_KEY_LAST_TIMESTAMP,
			BACKUP_META_KEY_AUTO_CONFIGURED,
		]) {
			assert.ok(
				DEVICE_LOCAL_SNAPSHOT_EXCLUDED_META_KEYS.includes(key),
				`device-local key "${key}" is pinned excluded`,
			);
		}
		// The production meta reader selects ONLY record-owned keys with the EXACT
		// "1" sentinel (exact-sentinel counting: a stray value is absence).
		const sets = new Map<string, string>([
			["milestone_backup_suggestion_dismissed", "1"],
			[BACKUP_META_KEY_FOLDER_REFERENCE, '{"platform":"android-saf"}'],
			[BACKUP_META_KEY_LAST_TIMESTAMP, EXPORTED_AT],
			[BACKUP_META_KEY_AUTO_CONFIGURED, "1"],
		]);
		const flags = await readRecordOwnedSnapshotMeta({
			async get(key) {
				return sets.get(key) ?? null;
			},
			async set() {
				throw new Error("the snapshot-meta reader never writes");
			},
		});
		assert.deepEqual(flags, { milestone_backup_suggestion_dismissed: "1" });
		// A stray dismissal value is NOT set — never fabricated into the envelope.
		const stray = await readRecordOwnedSnapshotMeta({
			async get() {
				return "0";
			},
			async set() {
				throw new Error("the snapshot-meta reader never writes");
			},
		});
		assert.deepEqual(stray, {});
		// The pinned record-owned set names exactly the 5.5 record-owned key.
		assert.deepEqual(RECORD_OWNED_SNAPSHOT_META_KEYS, ["milestone_backup_suggestion_dismissed"]);
		assert.equal(
			RECORD_OWNED_SNAPSHOT_META_KEYS,
			DATA_RECORD_OWNED_META_KEYS,
			"R3: serializer compatibility export consumes the data owner's exact allowlist object",
		);
	});

	test("7.1-UNIT-005 V01-4 [P0] entries ride the dedicated read seam's authoritative order — full stored truth incl. nullable sliders/notes/price + flavor JSON + activity_at; never the byte-frozen CATALOG_SELECT", async () => {
		// The dedicated seam is exercised end-to-end over real migrated SQLite in
		// 7.1-I01 (backup-read.test.ts); this pin binds the SERIALIZER to its
		// output shape: stored truth embedded verbatim, in the seam's order.
		const rows = [
			{ ...STORED_ENTRY, id: "fixt-newest" },
			{ ...STORED_ENTRY, id: "fixt-older", slider_sweet_dry: null },
		];
		const payload = JSON.parse(serializeSnapshot(rows, EXPORTED_AT, {})) as {
			entries: Array<Record<string, unknown>>;
		};
		assert.deepEqual(
			payload.entries.map((entry) => entry.id),
			["fixt-newest", "fixt-older"],
			"the serializer embeds the seam's authoritative order verbatim — never re-sorted",
		);
		const embedded = payload.entries[0];
		if (!embedded) throw new Error("expected an embedded entry");
		for (const column of [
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
		]) {
			assert.ok(Object.hasOwn(embedded, column), `full stored truth carries "${column}"`);
		}
	});

	test("7.1-UNIT-005 V01-5 [P0] entries are stored truth, never display projections (no Untitled fallback, no display labels)", () => {
		// A facts-join entry with NO name_override serializes with the STORED null —
		// the read-time `Untitled {type}` fallback never enters the snapshot.
		const unnamed = { ...STORED_ENTRY, name_override: null, distillery: null, expression: null };
		const payload = JSON.parse(serializeSnapshot([unnamed], EXPORTED_AT, {})) as {
			entries: Array<Record<string, unknown>>;
		};
		const embedded = payload.entries[0];
		if (!embedded) throw new Error("expected an embedded entry");
		assert.equal(
			embedded.name_override,
			null,
			"stored absence stays absence — never a display name",
		);
		assert.equal(
			JSON.stringify(payload.entries),
			JSON.stringify([unnamed]),
			"entries are embedded verbatim — zero projection or label work",
		);
		// Fail-closed input corpus: malformed inputs never serialize silently.
		assert.throws(
			() => serializeSnapshot("not-an-array" as unknown as readonly unknown[], EXPORTED_AT, {}),
			TypeError,
		);
		assert.throws(() => serializeSnapshot([], "", {}), TypeError);
		assert.throws(
			() =>
				serializeSnapshot([], EXPORTED_AT, "not-an-object" as unknown as Record<string, string>),
			TypeError,
		);
	});
});
