import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
	collapseCustomFlavorText,
	customIdHeld,
	FLAVOR_CUSTOM_MAX_LENGTH,
	isRetiredFlavorIdShape,
	listCustomFlavorIds,
	normalizeCustomFlavorText,
} from "./flavor-custom.ts";

// Exhaustive flavor coverage (spec-exhaustive-flavor-coverage.md 2026-11-06)
// — the pure custom-flavor decision proofs: normalization/cap, the folded
// already-held dedupe, and the custom/retired-canonical CLASS SPLIT over the
// held selection. The palate always treats both classes as unknown ids
// (zero derivation contribution — that property rides the familyForTag
// injection contract and needs no test here).

describe("custom flavor decisions (free-text escape hatch)", () => {
	test("U01 collapse/normalizeCustomFlavorText trim, collapse runs, and cap; degenerate input resolves to the empty string", () => {
		assert.equal(collapseCustomFlavorText("  Iced   barley\t\tSugar  "), "Iced barley Sugar");
		assert.equal(
			collapseCustomFlavorText("b".repeat(50)),
			"b".repeat(50),
			"collapse alone never caps",
		);
		assert.equal(normalizeCustomFlavorText("  Iced   barley\t\tSugar  "), "Iced barley Sugar");
		assert.equal(normalizeCustomFlavorText("Butterscotch sauce"), "Butterscotch sauce");
		// Non-strings and whitespace-only never become customs.
		assert.equal(normalizeCustomFlavorText(undefined), "");
		assert.equal(normalizeCustomFlavorText(42), "");
		assert.equal(normalizeCustomFlavorText("   \t \n "), "");
		// The cap: a 50-char candidate lands at the 40-char bound, re-trimmed so
		// it never ends on a trailing space.
		const long = "a".repeat(50);
		const capped = normalizeCustomFlavorText(long);
		assert.equal(capped, "a".repeat(40));
		assert.ok(capped.length <= FLAVOR_CUSTOM_MAX_LENGTH);
		// cap boundary: exactly-40 passes through.
		assert.equal(normalizeCustomFlavorText("b".repeat(40)), "b".repeat(40));
		assert.ok(
			FLAVOR_CUSTOM_MAX_LENGTH < 128,
			"the custom cap stays inside the restore validator's 128-char id bound",
		);
	});

	test("U02 customIdHeld folds case and whitespace; malformed input is never a hit", () => {
		const held = ["flavor-vanilla", "Iced Barley Sugar", "flavor-retired-oak-1983"];
		assert.equal(
			customIdHeld(held, "iced barley sugar"),
			true,
			"case-folded variant of a held custom is a hit",
		);
		assert.equal(
			customIdHeld(held, "Iced   Barley  Sugar"),
			true,
			"whitespace-run variant of a held custom is a hit",
		);
		assert.equal(customIdHeld(held, "Iced barley candy"), false, "a different custom is not a hit");
		assert.equal(
			customIdHeld(held, "flavor-vanilla"),
			true,
			"an exact canonical id is still an already-held id",
		);
		assert.equal(customIdHeld(held, ""), false, "a blank candidate is never a hit");
		assert.equal(
			customIdHeld("junk" as unknown as readonly unknown[], "iced barley sugar"),
			false,
			"a non-array selection is never a hit",
		);
		assert.equal(
			customIdHeld(["x", 42, null], "iced barley sugar"),
			false,
			"junk entries contribute nothing",
		);
	});

	test("U03 listCustomFlavorIds splits the held selection: unknown non-canonical ids only, first occurrence wins", () => {
		const known = ["flavor-vanilla", "flavor-raisin"];
		assert.deepEqual(
			listCustomFlavorIds(
				[
					"Butterscotch sauce",
					"flavor-vanilla",
					"Another custom",
					"Butterscotch sauce",
					"flavor-retired-oak-1983",
				],
				known,
			),
			["Butterscotch sauce", "Another custom"],
		);
		assert.deepEqual(listCustomFlavorIds(["flavor-vanilla", "flavor-raisin"], known), []);
		// The retired-canonical shape alone is the note's class, never a custom.
		assert.deepEqual(listCustomFlavorIds(["flavor-retired-oak-1983"], known), []);
		assert.deepEqual(listCustomFlavorIds("junk" as unknown as readonly unknown[], known), []);
		assert.deepEqual(listCustomFlavorIds(["x", 42, null, ""], known), ["x"]);
		// ^ any nonblank unknown non-prefixed STRING is a held custom (case and
		// junk-carry tolerance are the caller's); non-strings/empties vanish.
		assert.deepEqual(
			listCustomFlavorIds(["Butterscotch sauce"], "junk" as unknown as readonly string[]),
			[],
		);
	});

	test("U04 the class shapes stay disjoint: only `flavor-`-prefixed ids are retired-canonical", () => {
		assert.equal(isRetiredFlavorIdShape("flavor-"), true);
		assert.equal(isRetiredFlavorIdShape("flavor-retired-oak-1983"), true);
		assert.equal(isRetiredFlavorIdShape("Butterscotch sauce"), false);
		assert.equal(
			isRetiredFlavorIdShape("flavor-vanilla"),
			true,
			"the prefix alone defines the class — resolution against the lexicon happens at the call site",
		);
		let checked = 0;
		for (const id of ["flavor-a", "flavor-b", "flavor-c"]) {
			assert.ok(isRetiredFlavorIdShape(id));
			checked += 1;
		}
		assert.equal(checked, 3, "counter: shape classifier exercised (non-vacuous)");
		console.log(
			`[flavor-custom] cap=${FLAVOR_CUSTOM_MAX_LENGTH} classes=custom|retired-canonical split pinned`,
		);
	});
});
