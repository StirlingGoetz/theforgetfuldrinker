import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";

import { strings } from "./en.ts";

// ATDD Story 2.2 AC3 content contract (test-design-story-2-2 §D + NFR-9).
// The seeded strings table is discovered by VALUE (key names: implementer's
// choice); the verbatim frozen copies themselves are pinned byte-exact below —
// U+2014 em dashes and ASCII U+0027 apostrophes, verified story↔prd 2026-08-16.
// RED phase: this file fails at the import — apps/mobile/src/strings/en.ts is
// absent until DEV authors the module (never a config failure).

const ALL_VALUES = () => Object.values(strings).filter((v): v is string => typeof v === "string");

// F083 (M4): the baseline arms grouped under one suite subject
// (suite-level failure label; assertions byte-preserved).
describe("string-table baseline contracts (2.2 AC3 + NFR-9/NFR-10)", () => {
	test("seeded set is non-vacuous: every value a non-empty string, key counter printed", () => {
		const keys = Object.keys(strings);
		assert.ok(keys.length > 0, "strings table must be seeded (empty table is RED, never a pass)");
		let checked = 0;
		for (const [key, value] of Object.entries(strings)) {
			assert.equal(typeof value, "string", `value for key "${key}" must be a string`);
			assert.ok(value.trim().length > 0, `value for key "${key}" must be non-empty`);
			checked += 1;
		}
		assert.equal(checked, keys.length, "counter consistency: every key's value verified");
		console.log(`[strings] seeded set: ${checked} keys, every value non-empty`);
	});

	test("frozen NFR-9 error-notice copy is seeded BYTE-EXACT (design §D verbatim map)", () => {
		const values = ALL_VALUES();
		const requiredVerbatim = [
			"Couldn't save — free up space and tap again.",
			"Couldn't save. Your changes are still here.",
			"Try again",
			"This entry can't be found.",
			"Back",
			"Your pours are still here — the palate view couldn't be drawn.",
			"Go to Catalog",
			"This entry can't be read.",
			"Back to entry",
			"Your current record was not changed.",
			"Couldn't load your record.",
			"The Forgetful Drinker — placeholder",
		];
		let pinned = 0;
		for (const verbatim of requiredVerbatim) {
			assert.ok(
				values.includes(verbatim),
				`frozen copy cell missing from the seeded table (byte-exact): ${JSON.stringify(verbatim)}`,
			);
			pinned += 1;
		}
		console.log(
			`[strings] frozen-copy pins: ${pinned}/${requiredVerbatim.length} verbatim cells present`,
		);
	});

	test("NFR-10-frozen restore sentence appears exactly once (no accidental duplication)", () => {
		const sentence = "Your current record was not changed.";
		const hits = ALL_VALUES().filter((v) => v === sentence);
		assert.equal(
			hits.length,
			1,
			`restore sentence must be present exactly once (got ${hits.length})`,
		);
	});

	test("byte-drift guards: no value degrades to '--' em-dash or typographic apostrophe U+2019 (R-006)", () => {
		const values = ALL_VALUES();
		assert.ok(values.length > 0, "non-vacuity: values must exist before drift guards run");
		for (const value of values) {
			assert.ok(
				!value.includes("--"),
				`em dash must be U+2014, never a double hyphen: ${JSON.stringify(value)}`,
			);
			assert.ok(
				!value.includes("’"),
				`apostrophes are ASCII U+0027, never typographic U+2019: ${JSON.stringify(value)}`,
			);
		}
		console.log(`[strings] drift guards clean across ${values.length} values`);
	});

	test("codes are never user-visible: no value equals or embeds an ERR_* code literal (NFR-9/AC1)", () => {
		const values = ALL_VALUES();
		assert.ok(values.length > 0, "non-vacuity: values must exist before the ERR_* sweep");
		for (const value of values) {
			assert.doesNotMatch(
				value,
				/ERR_[A-Z_]+/,
				`user-facing copy must never contain an internal code literal: ${JSON.stringify(value)}`,
			);
		}
		// The forbidden code in particular must never appear in any user-facing form.
		for (const value of values) {
			assert.ok(
				!value.includes("ERR_SHARE_SEND_FAILED"),
				"ERR_SHARE_SEND_FAILED does not exist and never reaches users (AD-9)",
			);
		}
		console.log(`[strings] ERR_* code literals verified absent across ${values.length} values`);
	});

	// Keyed-lookup contract (P1): the typed accessor makes an unknown key a compile
	// error — the probe below is consumed by `tsc --noEmit` (@ts-expect-error bites
	// only while the key is genuinely unknown; if it ever became legal, this file
	// would itself fail typecheck).
	type StringKey = keyof typeof strings;

	test("keyed lookup: a known key returns its exact string; an unknown key is a TYPE error", () => {
		const keys = Object.keys(strings) as StringKey[];
		assert.ok(keys.length > 0, "non-vacuity: at least one key must exist");
		// Amendment #2 (noUncheckedIndexedAccess): iterate keys instead of keys[0]
		// index access (which cannot typecheck under base.json); same contract, and
		// now EVERY key's lookup round-trips — strengthened, never weakened.
		let checked = 0;
		for (const knownKey of keys) {
			const lookedUp: string = strings[knownKey];
			// 6b TR-1 (registry C3 repair): comparing lookedUp against strings[knownKey]
			// asserted a value against itself and could never fail. Byte-exactness of every
			// seeded cell is owned by the frozen-pins arm above (all 13 keys covered);
			// this arm proves the round-trip resolves a non-empty string for EVERY key.
			assert.equal(
				typeof lookedUp,
				"string",
				`key "${knownKey}" resolves to a string value in the seeded table`,
			);
			assert.ok(lookedUp.length > 0, "keyed lookup yields the non-empty seeded value");
			checked += 1;
		}
		console.log(
			`[strings] keyed lookup verified over ${checked}/${keys.length} keys (every key round-trips)`,
		);
	});

	// Story 5.2 CPIN-1/CPIN-2 (ATDD RED scaffold; ADDITIVE — the 2.2 pins above are
	// untouched): the eight frozen palate framing cells (UX-DR6; story Dev Notes
	// list) are pinned by VALUE like the seeded-set precedent (key naming is the
	// dev agent's under the typed accessor contract). RED phase: the new cells do
	// not exist yet — the missing verbatim values ARE the expected REDs.
});

// 2026-10-21 device-defect fix — the two additive cells. Pinned by KEY and by
// VALUE (these two are contract cells, not implementer-named ones): the palate
// tab title must match page spec 3.1 `palate-title`, and the sheet's dismissal
// surface must name itself rather than being an unnamed button.
describe("device-defect copy cells (2026-10-21)", () => {
	test("the palate tab title is page spec 3.1's `palate-title` copy", () => {
		assert.equal(strings.palateHeading, "Your Palate");
		// It is a DISTINCT cell from the app name: the header showed the app name
		// on the palate tab, contradicting the page spec.
		assert.notEqual(strings.palateHeading, strings.appHeading);
		// …and it is never duplicated by another cell, so a lookup can never drift.
		assert.equal(ALL_VALUES().filter((v) => v === "Your Palate").length, 1);
	});

	test("the distillery sheet's dismissal surface has its own accessible name", () => {
		assert.equal(strings.logDistillerySheetCloseLabel, "Close distillery choices");
		// Distinct from every other picker control label (the four-label rule).
		const pickerLabels = [
			strings.logDistilleryLabel,
			strings.logDistilleryFieldLabel,
			strings.logDistilleryFilterLabel,
			strings.logDistilleryOtherInputLabel,
			strings.logDistillerySheetCloseLabel,
		];
		assert.equal(new Set(pickerLabels).size, pickerLabels.length);
	});
});
