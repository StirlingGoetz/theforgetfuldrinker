// Story 4.8 ATDD freeze — 4.8-UNIT-001 (L1 plain-Node; U01/U02/U03; RED
// groups R1★/R2★ per the brief's interleave inventory). GREEN (DEV Task 3/4):
// the suite re-pointed from the deliberately-wrong scaffold stub to the
// production modules — `./edit-form-decisions.ts` (the page-consumed save
// decisions) and `./entry-update.ts` (the pure UPDATE emission) — and the
// stub was deleted (replaced, never extended; the 3.8 `draft-payload.ts`
// precedent). Every assertion is unchanged from the executed RED freeze.
// RN-free, copy-free, store-free.

import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
	diffEditSave,
	type EditSaveDecisionInput,
	type EditStoredRow,
	projectEditSave,
} from "./edit-form-decisions.ts";
import { buildEntryUpdateStatement } from "./entry-update.ts";

const NOW = new Date("2026-09-16T12:00:00.000Z");

function storedRow(overrides: Partial<EditStoredRow> = {}): EditStoredRow {
	return {
		type: "scotch",
		distillery: "Ardbeg",
		expression: "Uigeadail",
		name_override: "The Last Pour",
		origin: "islay",
		flavor_tags: JSON.stringify(["flavor-smoke", "flavor-vanilla"]),
		slider_sweet_dry: 0.25,
		slider_light_full: 0.75,
		slider_smooth_punchy: 0,
		verdict: "Loved",
		notes: "Sherry depth\nwith a long finish.",
		price_paid: "£85",
		...overrides,
	};
}

function formValues(
	overrides: Partial<EditSaveDecisionInput["form"]> = {},
): EditSaveDecisionInput["form"] {
	return {
		verdict: "Loved",
		name: "The Last Pour",
		type: "scotch",
		origin: "islay",
		distillery: "Ardbeg",
		expression: "Uigeadail",
		flavorTags: ["flavor-smoke", "flavor-vanilla"],
		sliders: { sweetDry: 0.25, lightFull: 0.75, smoothPunchy: 0 },
		notes: "Sherry depth\nwith a long finish.",
		pricePaid: "£85",
		...overrides,
	};
}

function input48(
	overrides: {
		id?: string;
		form?: Partial<EditSaveDecisionInput["form"]>;
		touched?: readonly string[];
		stored?: Partial<EditStoredRow>;
		loadedName?: string;
	} = {},
): EditSaveDecisionInput {
	const stored = storedRow(overrides.stored);
	return {
		id: overrides.id ?? "fixt-entry-4801",
		form: formValues(overrides.form),
		touched: overrides.touched ?? [],
		stored,
		loadedName:
			overrides.loadedName ?? stored.name_override ?? `${stored.distillery} ${stored.expression}`,
	};
}

function setNamesOf(sql: string): string[] {
	const match = sql.match(/^UPDATE "entries" SET (.+) WHERE /);
	assert.ok(match, "the statement is an UPDATE over the entries table with a WHERE clause");
	return match[1]!.split(", ").map((piece) => piece.replace(/ = \?$/, "").replaceAll('"', ""));
}

describe("Story 4.8 edit save decisions (4.8-UNIT-001: U01–U03)", () => {
	// R1★ (U01) — touched-only projection: MAY-change columns for touched
	// fields ONLY (RED: the stub is all-or-nothing).
	test("4.8-U01 [P1] touched-only projection: the projection names MAY-change columns for touched fields ONLY — never the untouched form", () => {
		const input = input48({
			form: {
				notes: "Corrected note.",
				sliders: { sweetDry: 0.5, lightFull: 0.75, smoothPunchy: 0 },
			},
			touched: ["notes", "sliders.sweetDry"],
		});
		const projection = projectEditSave(input);
		assert.deepEqual(
			Object.keys(projection.columns).sort(),
			["notes", "slider_sweet_dry"].sort(),
			"Story 4.8 RED: the projection must be touched-only — the stub is all-or-nothing",
		);
		assert.equal(projection.columns.notes, "Corrected note.");
		assert.equal(projection.columns.slider_sweet_dry, 0.5);
	});

	// R1★ (U01) protective guard — the held-id carry survives even the wrong
	// projection; recorded as a GUARD (never faked into a RED).
	test("4.8-U01 [P1] held unknown/retired flavor/origin ids and verbatim values are carried, never dropped (protective guard at scaffold time)", () => {
		const input = input48({
			form: {
				flavorTags: ["flavor-smoke", "retired-oak-1983", "flavor-vanilla"],
				origin: "retired-speyside-1983",
			},
			touched: ["flavorTags", "origin"],
		});
		const projection = projectEditSave(input);
		assert.equal(
			projection.columns.flavor_tags,
			JSON.stringify(["flavor-smoke", "retired-oak-1983", "flavor-vanilla"]),
			"held retired flavor ids ride verbatim in stored order",
		);
		assert.equal(projection.columns.origin, "retired-speyside-1983");
	});

	// R1★/R48-3 (U01 name matrix) — changed+trimmed writes the trimmed value.
	test("4.8-U01 [P1] name mapping — changed+trimmed: a changed name writes name_override TRIMMED", () => {
		const input = input48({ form: { name: "  Special Release  " }, touched: ["name"] });
		const projection = projectEditSave(input);
		assert.equal(projection.nameOverrideWritten, true);
		assert.equal(
			projection.columns.name_override,
			"Special Release",
			"Story 4.8 RED: the stub writes the raw untrimmed field",
		);
	});

	// R1★/R48-3 (U01 name matrix) — cleared name maps to explicit NULL.
	test("4.8-U01 [P1] name mapping — cleared: an empty name maps to explicit NULL (never the empty string)", () => {
		const input = input48({ form: { name: "" }, touched: ["name"] });
		const projection = projectEditSave(input);
		assert.equal(projection.nameOverrideWritten, true);
		assert.equal(
			projection.columns.name_override,
			null,
			"Story 4.8 RED: the stub writes the empty string instead of NULL",
		);
	});

	// R1★/R48-3 (U01 name matrix) — untouched name NEVER writes the column.
	test("4.8-U01 [P1] name mapping — untouched: a facts-join entry's loaded name NEVER projects name_override (no fabrication from the pre-fill)", () => {
		const input = input48({
			form: { name: "Ardbeg Uigeadail" },
			touched: ["notes"],
			stored: { name_override: null },
			loadedName: "Ardbeg Uigeadail",
		});
		const projection = projectEditSave(input);
		assert.equal(
			"name_override" in projection.columns,
			false,
			"Story 4.8 RED: the stub fabricates name_override from the loaded display name",
		);
		assert.equal(projection.nameOverrideWritten, false);
	});

	// R1★/R48-3 (U01 name matrix) — retyped-same NEVER fabricates.
	test("4.8-U01 [P1] name mapping — retyped-same: retyping the loaded name verbatim NEVER writes name_override", () => {
		const input = input48({ form: { name: "The Last Pour" }, touched: ["name"] });
		const projection = projectEditSave(input);
		assert.equal(
			"name_override" in projection.columns,
			false,
			"Story 4.8 RED: the stub fabricates name_override from a retyped-same value",
		);
	});

	// U01 protective guard — degenerate input never crashes.
	test("4.8-U01 [P1] degenerate input never crashes (unknown touched keys, malformed values, empty everything)", () => {
		assert.doesNotThrow(() => {
			projectEditSave(input48({ touched: ["nonexistent-field", "sliders.bogus"] }));
			projectEditSave(
				input48({
					form: {
						flavorTags: [],
						sliders: { sweetDry: null, lightFull: null, smoothPunchy: null },
					},
					touched: ["flavorTags"],
				}),
			);
			projectEditSave(input48({ touched: [] }));
		}, "degenerate inputs resolve harmlessly (never throw)");
	});

	// R2★ (U02) — the diff authority: real change = the exact changed columns.
	test("4.8-U02 [P1] real change: the stored-shape diff names EXACTLY the changed columns — a touched-but-unchanged column is never in the diff", () => {
		const input = input48({
			form: { verdict: "Liked", notes: "Sherry depth\nwith a long finish." },
			touched: ["verdict", "notes"],
		});
		const diff = diffEditSave(input);
		assert.deepEqual(
			[...diff],
			["verdict"],
			"Story 4.8 RED: the stub's diff is the touched set — the dirty predicate leaked into the save authority",
		);
	});

	// R2★ (U02) — touch-without-change is a NO-OP (the dirty/diff split).
	test("4.8-U02 [P1] touch-without-change: the diff is EMPTY — typing and reverting is never a real change", () => {
		// Protective half first: a completely untouched form diffs to nothing.
		assert.deepEqual([...diffEditSave(input48({ touched: [] }))], []);
		const input = input48({
			form: { notes: "Sherry depth\nwith a long finish." },
			touched: ["notes"],
		});
		assert.deepEqual(
			[...diffEditSave(input)],
			[],
			"Story 4.8 RED: the stub reports the touched-but-reverted column as a real change",
		);
	});

	test("identity correction: edited distillery and expression values are trimmed at the save boundary", () => {
		const input = input48({
			form: { distillery: "  Glendalough  ", expression: "  10 years old  " },
			touched: ["distillery", "expression"],
		});
		const projection = projectEditSave(input);
		assert.deepEqual(projection.columns, {
			distillery: "Glendalough",
			expression: "10 years old",
		});
		assert.deepEqual([...diffEditSave(input)], ["distillery", "expression"]);
	});

	test("identity correction: padded or whitespace-only values map to a no-op or explicit NULL", () => {
		assert.deepEqual(
			[
				...diffEditSave(
					input48({
						form: { distillery: "  Ardbeg  ", expression: "   " },
						touched: ["distillery", "expression"],
					}),
				),
			],
			["expression"],
		);
		const projection = projectEditSave(
			input48({
				form: { distillery: "  Ardbeg  ", expression: "   " },
				touched: ["distillery", "expression"],
			}),
		);
		assert.equal(projection.columns.distillery, "Ardbeg");
		assert.equal(projection.columns.expression, null);
	});

	test("identity correction: malformed touched runtime values normalize to NULL without throwing", () => {
		for (const degenerate of [undefined, 0, false, Number.NaN, {}, []]) {
			const input = input48({ touched: ["distillery", "expression"] });
			const form = input.form as unknown as Record<string, unknown>;
			form.distillery = degenerate;
			form.expression = degenerate;
			let projection: ReturnType<typeof projectEditSave> | undefined;
			assert.doesNotThrow(() => {
				projection = projectEditSave(input);
			});
			assert.deepEqual(projection?.columns, { distillery: null, expression: null });
			assert.deepEqual([...diffEditSave(input)], ["distillery", "expression"]);
		}
	});

	test("NAME_ONLY: changing the display override never projects either stored identity fact", () => {
		const projection = projectEditSave(
			input48({ form: { name: "A corrected display name" }, touched: ["name"] }),
		);
		assert.deepEqual(projection.columns, { name_override: "A corrected display name" });
		assert.deepEqual(diffEditSave(input48({ touched: ["distillery", "expression"] })), []);
	});

	// R2★/R48-3 (U02) — facts-join name cleared: dirty, zero stored diff, no-op.
	test("4.8-U02 [P1] facts-join name cleared: DIRTY by the exit-gate predicate yet ZERO stored diff — the diff, not the dirty predicate, is the save's real/no-op authority", () => {
		const input = input48({
			form: { name: "" },
			touched: ["name"],
			stored: { name_override: null },
			loadedName: "Ardbeg Uigeadail",
		});
		// The touched set is this Node lane's dirty PROXY (the page's real
		// exit-gate predicate is the VALUE diff the render lane exercises) —
		// the point here is only that the form is not untouched.
		assert.ok(input.touched.length > 0, "the dirty proxy (nonempty touched set) is nonempty");
		assert.deepEqual(
			[...diffEditSave(input)],
			[],
			"Story 4.8 RED: the stub reads the cleared facts-join name as a name_override write",
		);
	});

	// R1★/R3★ (U03) — the UPDATE emission: changed + activity_at ONLY.
	test("4.8-U03 [P1] the UPDATE statement emits changed columns + activity_at ONLY — never logged_at, never id, never untouched columns; deterministic shape", () => {
		const changed = { notes: "Corrected note.", slider_sweet_dry: 0.5 };
		const statement = buildEntryUpdateStatement(changed, "fixt-entry-4801", NOW);
		const setNames = setNamesOf(statement.sql);
		assert.deepEqual(
			[...setNames].sort(),
			["notes", "slider_sweet_dry", "activity_at"].sort(),
			"Story 4.8 RED: the stub SETs logged_at and omits activity_at",
		);
		assert.equal(setNames.includes("logged_at"), false, "logged_at is immutable (AD-12)");
		assert.equal(setNames.includes("id"), false, "the id is never rewritten");
		assert.match(statement.sql, /WHERE "id" = \?$/, "exactly one id predicate");
		// Deterministic: the same inputs produce the identical emission.
		const again = buildEntryUpdateStatement(changed, "fixt-entry-4801", NOW);
		assert.equal(statement.sql, again.sql);
		assert.deepEqual([...statement.params], [...again.params]);
	});

	// R1★ (U03) — stored-shape param shapes per schema.
	test("4.8-U03 [P1] statement params carry the stored shapes exactly — flavor_tags as JSON text, REAL-typed slider numbers, explicit NULLs for cleared nullable columns, activity_at ISO UTC, id last", () => {
		const changed = {
			flavor_tags: JSON.stringify(["flavor-smoke", "retired-oak-1983"]),
			slider_light_full: 0.75,
			name_override: null,
			notes: null,
		};
		const statement = buildEntryUpdateStatement(changed, "fixt-entry-4802", NOW);
		const setNames = setNamesOf(statement.sql);
		assert.deepEqual(
			[...setNames].sort(),
			["flavor_tags", "slider_light_full", "name_override", "notes", "activity_at"].sort(),
			"Story 4.8 RED: the stub's SET clause carries logged_at instead of activity_at",
		);
		const params = [...statement.params] as unknown[];
		const position = (name: string) => setNames.indexOf(name);
		assert.equal(
			params[position("flavor_tags")],
			JSON.stringify(["flavor-smoke", "retired-oak-1983"]),
		);
		assert.equal(params[position("slider_light_full")], 0.75);
		assert.equal(params[position("name_override")], null, "name_override NULL mapping");
		assert.equal(params[position("notes")], null, "cleared notes is an explicit NULL");
		assert.equal(
			params[position("activity_at")],
			"2026-09-16T12:00:00.000Z",
			"save-time ISO 8601 UTC",
		);
		assert.equal(params[params.length - 1], "fixt-entry-4802", "the id is the final parameter");
	});
});
