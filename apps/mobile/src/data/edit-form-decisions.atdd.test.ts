// Story 4.7 ATDD freeze — 4.7-UNIT-001 RED scaffolds (U01/U02; plain Node,
// RN-free). Independent oracles are computed in-test from the story-pinned
// contract (story 4.7 T3–T5/T8 state-transition table + U01/U02 planned
// assertions + FR-23/FR-24) and are NEVER derived from the module under test,
// which at baseline is the deliberately wrong RED scaffold
// (`edit-form-decisions.ts` — the 3.8 `draft-payload.ts` precedent: replaced
// by production code at implementation, never extended).
//
// RED receipt (scaffold phase): the U01 arms fail on preserve-valid /
// empty-stays-empty / invalid-clear fabrication; the U02 arms fail on
// unset-null fabrication, cleared-value inversion, and held-id drops. The
// degenerate-input arms are the sanctioned protective halves (never-throw is
// already true of the stub); they are guards, never faked into REDs.

import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
	decideFlavorTags,
	decideOriginRekey,
	decideSliderValue,
	decideTextValue,
	toggleFlavorSelection,
} from "./edit-form-decisions.ts";

// Artifact-derived origin corpora (never re-typed literals — the U01 planned
// oracle): labels from the bundled validated artifact, wire ids through the
// shipped `originIdFromLabel` normalization.
const RYE_IDS = ["bourbon", "rye", "tennessee"];
const RUM_IDS = [
	"jamaica",
	"barbados",
	"guyana",
	"martinique",
	"venezuela",
	"panama",
	"agricole",
	"other",
];

/** The contracted clear-only-invalid decision, computed from the story table. */
function oracleRekey(
	originIds: readonly string[],
	selected: string | null,
): { selection: string | null; cleared: boolean } {
	if (selected === null) return { selection: null, cleared: false };
	return originIds.includes(selected)
		? { selection: selected, cleared: false }
		: { selection: null, cleared: true };
}

describe("Story 4.7 edit-form decisions (4.7-UNIT-001 RED scaffold)", () => {
	test("4.7-U01 [P1] clear-only-invalid: a selection valid under the new type's option set survives the re-key silently (T4)", () => {
		// bourbon→rye: "bourbon" is valid under both corpora — preserved, never
		// cleared, never re-seeded.
		assert.deepEqual(decideOriginRekey("rye", "bourbon", RYE_IDS), {
			selection: "bourbon",
			cleared: false,
		});
		// Same-corpus re-selection (the T3 idempotence decision at the seam).
		assert.deepEqual(decideOriginRekey("rye", "rye", RYE_IDS), oracleRekey(RYE_IDS, "rye"));
	});

	test("4.7-U01 [P1] clear-only-invalid: an invalid selection — including a held retired/unknown id — is cleared exactly by the transition (T5)", () => {
		assert.deepEqual(decideOriginRekey("rum", "islay", RUM_IDS), oracleRekey(RUM_IDS, "islay"));
		assert.deepEqual(oracleRekey(RUM_IDS, "islay"), { selection: null, cleared: true });
		// A held retired origin wire value counts as invalid under the new key.
		assert.deepEqual(decideOriginRekey("rum", "retired-speyside-1983", RUM_IDS), {
			selection: null,
			cleared: true,
		});
	});

	test("4.7-U01 [P1] empty stays empty: a cleared/absent origin is preserved with NO fabricated clear (no preselection seeding, no announcement)", () => {
		assert.deepEqual(decideOriginRekey("rum", null, RUM_IDS), { selection: null, cleared: false });
		// Degenerate corpora (world_whisky/other ship empty sets) never seed.
		assert.deepEqual(decideOriginRekey("world_whisky", null, []), {
			selection: null,
			cleared: false,
		});
	});

	test("4.7-U01 [P1] the re-key decision never throws on degenerate input (protective guard — never faked into a RED)", () => {
		assert.doesNotThrow(() => decideOriginRekey("", null, []));
		assert.doesNotThrow(() => decideOriginRekey("rum", null, []));
	});

	test("4.7-U02 [P1] unset-sliders-null: stored null resolves hollow; stored 0 is a VALUE; malformed resolves absent — never fabricated (R47-3)", () => {
		assert.equal(decideSliderValue(null), null);
		assert.equal(decideSliderValue(0), 0);
		assert.equal(decideSliderValue(1), 1);
		assert.equal(decideSliderValue(0.25), 0.25);
		assert.equal(decideSliderValue("0.5"), null);
		assert.equal(decideSliderValue({}), null);
	});

	test("4.7-U02 [P1] cleared-accepted: an explicitly cleared field keeps its empty-string value; absent resolves absent — never fabricated, never dropped (R47-2/R47-4)", () => {
		assert.equal(decideTextValue(""), "");
		assert.equal(decideTextValue(null), null);
		assert.equal(decideTextValue(undefined), null);
		assert.equal(decideTextValue("Ardbeg"), "Ardbeg");
		assert.equal(decideTextValue(" "), " ");
		assert.equal(decideTextValue(7), null);
	});

	test("4.7-U02 [P1] held flavor ids survive verbatim: tolerant parse carries unknown/retired ids in stored order — never dropped, never choices-filtered (R47-2)", () => {
		assert.deepEqual(decideFlavorTags(["flavor-smoke"]), ["flavor-smoke"]);
		assert.deepEqual(decideFlavorTags(["flavor-smoke", "retired-oak-1983", "flavor-vanilla"]), [
			"flavor-smoke",
			"retired-oak-1983",
			"flavor-vanilla",
		]);
		// Tolerant parse: non-arrays resolve absent; non-string members drop.
		assert.deepEqual(decideFlavorTags(null), []);
		assert.deepEqual(decideFlavorTags("smoke"), []);
		assert.deepEqual(decideFlavorTags([1, "flavor-smoke"]), ["flavor-smoke"]);
	});

	test("4.7-U02 [P1] toggle carries the full selection: held ids survive toggles (T8; round-trip-safe for 4.8's touched-only save)", () => {
		assert.deepEqual(
			toggleFlavorSelection(["retired-oak-1983"], "flavor-vanilla", ["flavor-vanilla"]),
			["retired-oak-1983", "flavor-vanilla"],
		);
		assert.deepEqual(
			toggleFlavorSelection(["retired-oak-1983", "flavor-vanilla"], "flavor-vanilla", [
				"flavor-vanilla",
			]),
			["retired-oak-1983"],
		);
	});

	test("4.7-U02 [P1] the pre-fill decisions never throw on junk input (protective guard — never faked into a RED)", () => {
		const junk: unknown[] = [undefined, NaN, {}, [], Symbol("junk"), 1n];
		for (const value of junk) {
			assert.doesNotThrow(() => decideSliderValue(value));
			assert.doesNotThrow(() => decideTextValue(value));
			assert.doesNotThrow(() => decideFlavorTags(value));
		}
		assert.doesNotThrow(() => toggleFlavorSelection([], "flavor-vanilla", []));
	});
});

// Fixture note: the lexicon ids above come from the bundled validated lexicon's
// public projection, and the retired/unknown ids are FIXT-class fictional
// values that no lexicon version contains — the same fixture discipline as the
// render suite's drift row.
