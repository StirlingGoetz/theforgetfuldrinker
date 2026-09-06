import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { describe, test } from "node:test";
import { createIntensityState, projectIntensity } from "../log/intensity-state.ts";
import { MIGRATION_CHAIN } from "./migrations/chain.ts";

// Real SQLite, real existing migration chain, and production projection. No writer
// or schema change is introduced: each parameter-bound row is a synthetic fixture.
const fixtures = [
	{ id: "D03-untouched", input: null, expected: [null, null, null] },
	{ id: "D04-midpoint-zero-null", input: [0.5, 0, null], expected: [0.5, 0, null] },
	{ id: "D05-null-midpoint-zero", input: [null, 0.5, 0], expected: [null, 0.5, 0] },
	{ id: "D05-zero-null-midpoint", input: [0, null, 0.5], expected: [0, null, 0.5] },
	{ id: "D05-one-zero-null", input: [1, 0, null], expected: [1, 0, null] },
	{ id: "D05-null-one-zero", input: [null, 1, 0], expected: [null, 1, 0] },
	{ id: "D05-zero-null-one", input: [0, null, 1], expected: [0, null, 1] },
] as const;

describe("Story 3.6 production intensity projection in migrated SQLite", () => {
	for (const fixture of fixtures) {
		test(`${fixture.id} [P0] SQL values, types and null predicates match independent tuple`, () => {
			const db = new DatabaseSync(":memory:");
			try {
				for (const step of MIGRATION_CHAIN) db.exec(step.sql);
				const state =
					fixture.input === null
						? createIntensityState()
						: {
								sweetDry: fixture.input[0],
								lightFull: fixture.input[1],
								smoothPunchy: fixture.input[2],
							};
				const projected = projectIntensity(state);
				db.prepare(`INSERT INTO entries (
					id, type, flavor_tags, verdict, logged_at, activity_at,
					slider_sweet_dry, slider_light_full, slider_smooth_punchy
				) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
					fixture.id,
					"Scotch",
					"[]",
					"Liked",
					"2026-09-06T00:00:00Z",
					"2026-09-06T00:00:00Z",
					projected.sliderSweetDry,
					projected.sliderLightFull,
					projected.sliderSmoothPunchy,
				);
				const row = db
					.prepare(`SELECT
					slider_sweet_dry AS a, slider_light_full AS b, slider_smooth_punchy AS c,
					typeof(slider_sweet_dry) AS ta, typeof(slider_light_full) AS tb,
					typeof(slider_smooth_punchy) AS tc,
					slider_sweet_dry IS NULL AS na, slider_light_full IS NULL AS nb,
					slider_smooth_punchy IS NULL AS nc FROM entries WHERE id = ?`)
					.get(fixture.id);
				assert.ok(row, "the parameter-bound fixture must be persisted before assertions");
				assert.deepEqual(
					{
						values: [row.a, row.b, row.c],
						types: [row.ta, row.tb, row.tc],
						isNull: [row.na, row.nb, row.nc],
					},
					{
						values: [...fixture.expected],
						types: fixture.expected.map((value) => (value === null ? "null" : "real")),
						isNull: fixture.expected.map((value) => (value === null ? 1 : 0)),
					},
				);
				assert.deepEqual(JSON.parse(JSON.stringify(projected)), {
					sliderSweetDry: fixture.expected[0],
					sliderLightFull: fixture.expected[1],
					sliderSmoothPunchy: fixture.expected[2],
				});
			} finally {
				db.close();
			}
		});
	}
});
