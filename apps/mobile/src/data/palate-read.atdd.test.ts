// Story 5.1 remediation regression pin (ca-001; FR-29 AC1) — the palate READ seam.
// ca-001 (HIGH): the page mapped intensity against a fictional row shape — the shared
// Catalog batched read never selected the slider columns, so stored slider truth never
// reached `derivePalate` and AC1's unset-exclusion held only vacuously. This suite pins
// the REAL boundary truth: one zero-parameter read-only SELECT over exactly the four
// consumed columns in the authoritative order, real migrated SQLite round-trips the
// stored slider values (stored 0 → 0, null → absent), the stored-truth int defense
// normalizes malformed/out-of-range slider values to absent without throwing, malformed
// flavor_tags rejects the read exactly as the 4.1/4.2 Catalog boundary does, and the
// page rides this typed seam with no fabricated-shape cast. The pure engine suite
// (`packages/domain/src/palate.test.ts`) is unchanged by this remediation.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { describe, test } from "node:test";
import { MIGRATION_CHAIN } from "./migrations/chain.ts";
import { type PalateRawRow, readPalateRows } from "./palate-read.ts";

describe("Story 5.1 palate read seam (ca-001 regression pin)", () => {
	test("5.1-rem-U01 [P1] one zero-parameter read-only SELECT over the derivation columns PLUS the 5.2-widened verdict column, in the authoritative order", async () => {
		const calls: Array<{ sql: string; params: readonly unknown[] }> = [];
		await readPalateRows({
			queryRows: async (sql: string, params: readonly unknown[]) => {
				calls.push({ sql, params });
				return [];
			},
		});
		assert.equal(calls.length, 1, "exactly one batched query per read, zero per-row access");
		assert.deepEqual(calls[0]!.params, []);
		// 5.2 SANCTIONED RE-PIN (4.6 tombstone precedent; story Dev Notes "{k}"
		// decision): the near-empty counts line "{n} pours logged · {k} Loved" needs
		// the stored verdict, so the dedicated palate seam gains ONE additive column
		// — `verdict` appended AFTER the four derivation columns, whose sequence and
		// the authoritative ORDER BY stay untouched. The shared Catalog SELECT and
		// the RQ-4.1 machinery are NOT touched (the widening lives only here).
		assert.match(
			calls[0]!.sql,
			/^\s*SELECT\s+"?flavor_tags"?,\s*"?slider_sweet_dry"?,\s*"?slider_light_full"?,\s*"?slider_smooth_punchy"?,\s*"?verdict"?\s+FROM\s+"?entries"?\s+ORDER BY\s+"?activity_at"? DESC,\s*"?logged_at"? DESC,\s*"?id"? ASC\s*;?\s*$/i,
			"the palate seam selects the real stored-truth columns (plus the 5.2 verdict widening) in the authoritative entry order",
		);
		assert.doesNotMatch(calls[0]!.sql, /INSERT|UPDATE|DELETE|WHERE|LIKE|MATCH/i);
	});

	test("5.1-rem-I01 [P0] real migrated SQLite round-trips stored slider truth: stored 0 → 0, null → absent, validated rows only", async () => {
		const db = new DatabaseSync(":memory:");
		try {
			for (const step of MIGRATION_CHAIN) db.exec(step.sql);
			const insert = db.prepare(
				"INSERT INTO entries (id,type,flavor_tags,verdict,logged_at,activity_at,slider_sweet_dry,slider_light_full,slider_smooth_punchy) VALUES (?,?,?,?,?,?,?,?,?)",
			);
			for (const row of [
				[
					"newest",
					"scotch",
					'["f-peat","f-vanilla"]',
					"Loved",
					"2026-08-03T00:00:00.000Z",
					"2026-09-01T00:00:00.000Z",
					0,
					null,
					0.5,
				],
				[
					"middle",
					"bourbon",
					"[]",
					"Fine",
					"2026-08-02T00:00:00.000Z",
					"2026-08-15T00:00:00.000Z",
					null,
					null,
					null,
				],
				[
					"oldest",
					"rye",
					'["f-oak"]',
					"Liked",
					"2026-08-01T00:00:00.000Z",
					"2026-08-01T00:00:00.000Z",
					1,
					0.25,
					null,
				],
			])
				insert.run(...row);
			const rows = await readPalateRows({
				queryRows: async (sql: string, params: readonly unknown[]) =>
					db.prepare(sql).all(...(params as never[])),
			});
			assert.deepEqual(
				rows.map((row) => row.flavor_tags),
				[["f-peat", "f-vanilla"], [], ["f-oak"]],
				"flavor_tags JSON text round-trips as validated string arrays",
			);
			assert.deepEqual(
				rows.map((row) => [row.slider_sweet_dry, row.slider_light_full, row.slider_smooth_punchy]),
				[
					[0, null, 0.5],
					[null, null, null],
					[1, 0.25, null],
				],
				"stored 0 is a value; explicit null is absent; every stored number round-trips verbatim",
			);
			assert.deepEqual(
				Object.keys(rows[0] as PalateRawRow).sort(),
				["flavor_tags", "slider_light_full", "slider_smooth_punchy", "slider_sweet_dry", "verdict"],
				// 5.2 SANCTIONED RE-PIN (4.6 tombstone precedent): the validated raw shape
				// gains the widened `verdict` column beside the four derivation columns —
				// the additive widening recorded in the story Dev Notes "{k}" decision.
				"the validated raw shape carries the four derivation columns plus the 5.2-widened verdict",
			);
		} finally {
			db.close();
		}
	});

	test("5.1-rem-U02 [P0] the stored-truth int defense: malformed/out-of-range slider values arrive as absent (null), never thrown, never handed on; one corrupt column never suppresses the row's valid stored siblings", () => {
		const rawRow = (overrides: Record<string, unknown>) => ({
			flavor_tags: "[]",
			slider_sweet_dry: null,
			slider_light_full: null,
			slider_smooth_punchy: null,
			...overrides,
		});
		const malformed: Array<[string, Record<string, unknown>]> = [
			["string", { slider_sweet_dry: "0.5" }],
			["NaN", { slider_light_full: Number.NaN }],
			["Infinity", { slider_smooth_punchy: Number.POSITIVE_INFINITY }],
			["below-range", { slider_sweet_dry: -1 }],
			["above-range", { slider_light_full: 2 }],
			["missing-key", { slider_smooth_punchy: undefined }],
		];
		// rtq-001 (wave 2): the single-corrupt-column matrix above cannot distinguish
		// per-column normalization from row-level suppression — a refactor that nulled
		// ALL sliders of a row holding one malformed value would stay green. Each mixed
		// row pairs one corrupt column with a valid in-range sibling and pins the exact
		// surviving projection: the stored sibling truth must SURVIVE beside the corrupt
		// column (per-column defense).
		const mixed: Array<
			[string, Record<string, unknown>, [number | null, number | null, number | null]]
		> = [
			[
				"string-with-valid-sibling",
				{ slider_sweet_dry: "0.5", slider_light_full: 0.75 },
				[null, 0.75, null],
			],
			[
				"Infinity-with-valid-sibling",
				{ slider_smooth_punchy: Number.POSITIVE_INFINITY, slider_light_full: 0.25 },
				[null, 0.25, null],
			],
			[
				"below-range-with-valid-sibling",
				{ slider_sweet_dry: -1, slider_smooth_punchy: 0.5 },
				[null, null, 0.5],
			],
		];
		const rows = [
			...malformed.map(([, overrides]) => rawRow(overrides)),
			rawRow({}),
			...mixed.map(([, overrides]) => rawRow(overrides)),
		] as unknown[];
		const read = readPalateRows({
			queryRows: async () => rows,
		});
		return read.then((parsed) => {
			assert.equal(
				parsed.length,
				malformed.length + 1 + mixed.length,
				"malformed and mixed-corruption rows never reject the read",
			);
			for (const row of parsed.slice(0, malformed.length + 1)) {
				assert.deepEqual(
					[row.slider_sweet_dry, row.slider_light_full, row.slider_smooth_punchy],
					[null, null, null],
					"every malformed/out-of-range/missing slider value normalizes to absent (null)",
				);
			}
			mixed.forEach(([label, , expected], index) => {
				const row = parsed[malformed.length + 1 + index]!;
				assert.deepEqual(
					[row.slider_sweet_dry, row.slider_light_full, row.slider_smooth_punchy],
					expected,
					`mixed row (${label}): the valid stored sibling survives beside the corrupt column — suppression is per column, never per row`,
				);
			});
		});
	});

	test("5.1-rem-U03 [P1] malformed flavor_tags rejects the read exactly as the 4.1/4.2 Catalog boundary does", async () => {
		for (const [label, malformed] of [
			["not-json", "not-json"],
			["json-object", "{}"],
			["non-strings", '["f-peat",2]'],
			["json-null", "null"],
			["non-string-non-array", 5],
		] as const) {
			await assert.rejects(
				() =>
					readPalateRows({
						queryRows: async () => [{ flavor_tags: malformed }],
					}) as never,
				TypeError,
				`malformed flavor_tags (${label}) must reject the read`,
			);
		}
	});

	test("5.2-rem-U01 [P1] the 5.2-widened verdict column carries the stored-truth defense: absent/null is absence, a locked vocabulary string passes verbatim, anything else rejects the read", async () => {
		// The widening convention (story Dev Notes "{k}" decision): the counts line's
		// Loved count rides the SAME boundary discipline as the other columns.
		const rows = await readPalateRows({
			queryRows: async () => [
				{
					flavor_tags: "[]",
					slider_sweet_dry: null,
					slider_light_full: null,
					slider_smooth_punchy: null,
					verdict: "Loved",
				},
				{
					flavor_tags: "[]",
					slider_sweet_dry: null,
					slider_light_full: null,
					slider_smooth_punchy: null,
					verdict: null,
				},
				// Absent key = absence (the render harness seeds rows without a verdict).
				{
					flavor_tags: "[]",
					slider_sweet_dry: null,
					slider_light_full: null,
					slider_smooth_punchy: null,
				},
			],
		});
		assert.deepEqual(
			rows.map((row) => row.verdict),
			["Loved", null, null],
			"stored verdict passes verbatim; absent/null is absence (never invented)",
		);
		for (const [label, malformed] of [
			["outside-vocabulary", "Drank"],
			["non-string", 7],
		] as const) {
			await assert.rejects(
				() =>
					readPalateRows({
						queryRows: async () => [
							{
								flavor_tags: "[]",
								slider_sweet_dry: null,
								slider_light_full: null,
								slider_smooth_punchy: null,
								verdict: malformed,
							},
						],
					}) as never,
				TypeError,
				`malformed verdict (${label}) must reject the read`,
			);
		}
	});

	test("5.1-rem-G01 [P1] the page rides the typed palate seam with no fabricated-shape cast and no string-keyed column reads", () => {
		const route = readFileSync(
			new URL("../../app/(tabs)/palate.tsx", import.meta.url).pathname,
			"utf8",
		);
		assert.match(route, /readPalateRows/, "the page reads through the dedicated palate seam");
		assert.doesNotMatch(
			route,
			/readCatalogRows/,
			"the page no longer rides the Catalog batched read",
		);
		assert.doesNotMatch(
			route,
			/Record<string, unknown>/,
			"the fictional-shape cast (ca-001 root cause) is gone",
		);
		assert.doesNotMatch(
			route,
			/["']slider_/,
			"slider columns are consumed as typed fields, never string-keyed dynamic reads",
		);
	});
});
