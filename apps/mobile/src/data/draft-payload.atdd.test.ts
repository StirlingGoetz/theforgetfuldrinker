// Story 3.8 ATDD freeze — draft payload projection (U01–U06). Independent
// oracles are computed in-test from the story-pinned contract (fixed key order,
// omit-when-unset, all-unset ⇒ {}) and are never derived from the module under
// test, which at baseline is a deliberately wrong RED scaffold.

import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
	type DraftCaptureState,
	deriveRestoredExpansion,
	hasDraftUserContent,
	parseDraftPayload,
	serializeDraftPayload,
} from "./draft-payload.ts";
import { type RowQuery, readDraftRow } from "./draft-read.ts";
import { flavorOptions } from "./flavor-options.ts";

const axes = ["sweetDry", "lightFull", "smoothPunchy"] as const;

const emptyState: DraftCaptureState = {
	type: null,
	origin: null,
	flavors: [],
	intensity: {},
	distillery: "",
	expression: "",
};

const starterIds = new Set(flavorOptions.starters.map((tag) => tag.id));
const nonStarter = flavorOptions.options.find((tag) => !starterIds.has(tag.id))!;
const starter = flavorOptions.starters[0]!;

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

function intensityFixture(
	axis: (typeof axes)[number],
	value: number,
): DraftCaptureState["intensity"] {
	if (axis === "sweetDry") return { sweetDry: value, lightFull: null };
	if (axis === "lightFull") return { lightFull: value, sweetDry: null, smoothPunchy: null };
	return { smoothPunchy: value, lightFull: null };
}

const fullyPopulated: DraftCaptureState = {
	type: "scotch",
	origin: "islay",
	flavors: [starter.id, nonStarter.id],
	intensity: { sweetDry: 0, lightFull: 1, smoothPunchy: 0.5 },
	distillery: "Ardbeg",
	expression: "Uigeadail",
};

const matrix: Array<{ name: string; state: DraftCaptureState }> = [
	{ name: "all-unset", state: emptyState },
	{ name: "type only", state: { ...emptyState, type: "scotch" } },
	{ name: "type+origin", state: { ...emptyState, type: "scotch", origin: "islay" } },
	{
		name: "type+origin+flavors",
		state: { ...emptyState, type: "scotch", origin: "islay", flavors: [starter.id] },
	},
	{ name: "flavors only", state: { ...emptyState, flavors: [starter.id] } },
	{ name: "single intensity axis", state: { ...emptyState, intensity: { sweetDry: 0.5 } } },
	{
		name: "all three intensity axes",
		state: { ...emptyState, intensity: { sweetDry: 0, lightFull: 0.5, smoothPunchy: 1 } },
	},
	{ name: "distillery named", state: { ...emptyState, distillery: "Ardbeg" } },
	{
		name: "distillery Other text",
		state: { ...emptyState, distillery: "Independent bottler, Speyside" },
	},
	{ name: "expression only", state: { ...emptyState, expression: "10 Year" } },
	{ name: "fully populated", state: fullyPopulated },
];

const roundTripFixtures: Array<{ name: string; state: DraftCaptureState }> = [
	{ name: "expanded-family type only", state: { ...emptyState, type: "american_single_malt" } },
	{
		name: "scotch with preselected origin",
		state: { ...emptyState, type: "scotch", origin: "islay" },
	},
	{
		name: "scotch with deselected origin and named distillery",
		state: { ...emptyState, type: "scotch", origin: null, distillery: "Ardbeg" },
	},
	{ name: "starter flavor only", state: { ...emptyState, flavors: [starter.id] } },
	{
		name: "non-starter mixed with starter",
		state: { ...emptyState, flavors: [starter.id, nonStarter.id] },
	},
	{
		name: "Other-text distillery only",
		state: { ...emptyState, distillery: "Independent bottler, Speyside" },
	},
	{ name: "expression only", state: { ...emptyState, expression: "10 Year" } },
	{ name: "empty", state: emptyState },
];

describe("Story 3.8 draft payload projection (U01–U06)", () => {
	test("3.8-U01 [P0] omit-when-unset serialization matches the independent oracle across the field-class matrix", () => {
		for (const fixture of matrix) {
			assert.equal(
				serializeDraftPayload(fixture.state),
				oracleSerialize(fixture.state),
				`fixture ${fixture.name}: serialization must omit every unset field (omit-when-unset)`,
			);
		}
	});

	test("3.8-U01 [P0] unchanged state re-serializes byte-identically and the all-unset form is exactly the empty payload", () => {
		const first = serializeDraftPayload(fullyPopulated);
		const second = serializeDraftPayload(fullyPopulated);
		assert.equal(first, second, "re-serializing an unchanged state must be byte-identical");
		assert.equal(
			serializeDraftPayload(emptyState),
			"{}",
			"the all-unset state must serialize to exactly the empty payload {}",
		);
	});

	test("3.8-U02 [P0] serialize→parse→serialize round-trips byte-equal for every field class", () => {
		for (const fixture of roundTripFixtures) {
			const once = serializeDraftPayload(fixture.state);
			const parsed = parseDraftPayload(JSON.parse(once));
			assert.equal(
				serializeDraftPayload(parsed),
				oracleSerialize(fixture.state),
				`fixture ${fixture.name}: serialize→parse→serialize must reproduce the pinned payload bytes`,
			);
			assert.equal(
				parsed.type,
				fixture.state.type,
				`fixture ${fixture.name}: type must round-trip`,
			);
			assert.equal(
				parsed.origin,
				fixture.state.origin,
				`fixture ${fixture.name}: origin must round-trip`,
			);
			assert.deepEqual(
				parsed.flavors,
				fixture.state.flavors,
				`fixture ${fixture.name}: flavors must round-trip`,
			);
			assert.equal(
				parsed.distillery,
				fixture.state.distillery,
				`fixture ${fixture.name}: distillery must round-trip`,
			);
			assert.equal(
				parsed.expression,
				fixture.state.expression,
				`fixture ${fixture.name}: expression must round-trip`,
			);
			for (const axis of axes) {
				assert.equal(
					parsed.intensity[axis],
					fixture.state.intensity[axis] ?? null,
					`fixture ${fixture.name}: axis ${axis} must round-trip with unanswered axes reading null`,
				);
			}
		}
	});

	test("3.8-U03 [P0] intensity is present only when at least one axis is answered and answered 0/0.5/1 stay distinct from unanswered", () => {
		for (const axis of axes) {
			for (const value of [0, 0.5, 1]) {
				const state: DraftCaptureState = {
					...emptyState,
					intensity: intensityFixture(axis, value),
				};
				assert.deepEqual(
					JSON.parse(serializeDraftPayload(state)),
					JSON.parse(oracleSerialize(state)),
					`axis ${axis} at ${value}: the payload carries the answered axis exactly and omits every unanswered sibling`,
				);
			}
		}
	});

	test("3.8-U04 [P0] tolerant parse: missing keys, explicit nulls, unknown ids and malformed payloads resolve to unset/verbatim analogues without crashing", () => {
		const cases: Array<{ name: string; payload: unknown; expected: DraftCaptureState }> = [
			{ name: "empty object payload", payload: "{}", expected: emptyState },
			{ name: "null payload", payload: null, expected: emptyState },
			{ name: "undefined payload", payload: undefined, expected: emptyState },
			{ name: "empty string payload", payload: "", expected: emptyState },
			{ name: "non-JSON text payload", payload: "not json", expected: emptyState },
			{ name: "JSON array payload", payload: "[]", expected: emptyState },
			{ name: "JSON number payload", payload: "42", expected: emptyState },
			{ name: "JSON string payload", payload: '"string"', expected: emptyState },
			{
				name: "explicit nulls for every key",
				payload:
					'{"type":null,"origin":null,"flavors":null,"intensity":null,"distillery":null,"expression":null}',
				expected: emptyState,
			},
			{
				name: "unknown type id kept verbatim",
				payload: '{"type":"retired_type_xyz"}',
				expected: { ...emptyState, type: "retired_type_xyz" },
			},
			{
				name: "non-array flavors collapse to none",
				payload: '{"flavors":"nope"}',
				expected: emptyState,
			},
			{
				name: "partial intensity axes complete with null",
				payload: '{"intensity":{"sweetDry":0.25}}',
				expected: {
					...emptyState,
					intensity: { sweetDry: 0.25, lightFull: null, smoothPunchy: null },
				},
			},
		];
		for (const c of cases) {
			assert.deepEqual(
				parseDraftPayload(c.payload),
				c.expected,
				`case ${c.name}: parse must resolve to the unset/verbatim analogue without crashing`,
			);
		}
	});

	test("3.8-U05 [P0] the content predicate agrees with the read seam's resumable-payload rule across the matrix", async () => {
		for (const fixture of matrix) {
			const payload = oracleSerialize(fixture.state);
			const query: RowQuery = {
				queryRows: async () => [{ id: 1, draft_entry: payload, updated_at: null }],
			};
			const row = await readDraftRow(query);
			assert.equal(
				hasDraftUserContent(fixture.state),
				row !== null,
				`fixture ${fixture.name}: hasDraftUserContent must agree with the read seam's resumable-payload rule`,
			);
		}
		assert.equal(
			hasDraftUserContent(emptyState),
			false,
			"pin: the all-unset state carries no user content (empty payload {} rule)",
		);
		assert.equal(
			hasDraftUserContent({
				...emptyState,
				intensity: { sweetDry: null, lightFull: 0.5, smoothPunchy: null },
			}),
			true,
			"pin: an intensity-only state carries user content",
		);
		assert.equal(
			hasDraftUserContent({ ...emptyState, distillery: "Ardbeg" }),
			true,
			"pin: a distillery-only state carries user content",
		);
	});

	// Sanctioned re-pin (cask-complete flavors + visual flavor finder,
	// 2026-10-31): `deriveRestoredExpansion` sheds its `flavorsExpanded` half —
	// the always-open visual flavor picker renders every active tag at once, so
	// no restored flavor selection can ever require an expansion. The
	// typesExpanded projection (the type Other-corpus) is unchanged; the
	// flavor-side cases below pin that flavor state NEVER contributes to the
	// derived expansion.
	test("3.8-U06 [P0] expansion is derived from the restored type only: expanded-family types expand; flavor selections never contribute (the always-open picker needs no expansion)", () => {
		const cases: Array<{
			name: string;
			state: DraftCaptureState;
			typesExpanded: boolean;
		}> = [
			{
				name: "expanded-family type",
				state: { ...emptyState, type: "american_single_malt" },
				typesExpanded: true,
			},
			{
				name: "primary type",
				state: { ...emptyState, type: "scotch" },
				typesExpanded: false,
			},
			{ name: "no type", state: emptyState, typesExpanded: false },
			{
				name: "non-starter flavor only",
				state: { ...emptyState, flavors: [nonStarter.id] },
				typesExpanded: false,
			},
			{
				name: "starter flavor only",
				state: { ...emptyState, flavors: [starter.id] },
				typesExpanded: false,
			},
			{
				name: "starter plus non-starter",
				state: { ...emptyState, flavors: [starter.id, nonStarter.id] },
				typesExpanded: false,
			},
			{ name: "no flavors", state: emptyState, typesExpanded: false },
		];
		for (const c of cases) {
			assert.deepEqual(
				deriveRestoredExpansion(c.state),
				{ typesExpanded: c.typesExpanded },
				`case ${c.name}: restored expansion must derive from the restored type selection only`,
			);
		}
	});
});
