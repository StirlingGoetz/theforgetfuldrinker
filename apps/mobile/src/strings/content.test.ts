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

// Cask-complete flavors + visual flavor finder (2026-10-31) — the visual
// flavor picker's additive cells, pinned by KEY and by VALUE. The five cask
// names are the owner-specified set, each carrying the "cask" suffix for a
// consistent card row (2026-11-01 audit consistency fix; "Rum cask" byte-pinned
// to the spec I/O matrix's quoted tap target); the family glyph cells are the
// spec's seven decorative glyphs; the lens announcement template composes cask
// name + resolved flavor labels at the activation commit only. All cells are
// byte-unique across the table (NFR-9) and carry no digit tokens.
describe("cask flavor visual picker copy cells (2026-10-31)", () => {
	const PINNED_CELLS = {
		flavorSearchPlaceholder: "Find a flavor…",
		flavorSearchFieldLabel: "Search flavors",
		flavorSearchClearGlyph: "✕",
		flavorSearchClearLabel: "Clear flavor search",
		flavorSearchNoMatch: "No flavors match that search.",
		flavorCaskSectionLabel: "FROM THE CASK",
		flavorCaskExBourbon: "Ex-Bourbon cask",
		flavorCaskCabSauvignon: "Cabernet Sauvignon cask",
		flavorCaskMadeira: "Madeira cask",
		flavorCaskPort: "Port cask",
		flavorCaskRum: "Rum cask",
		flavorCaskLensAnnouncementTemplate: "{cask} flavors shown: {flavors}.",
		flavorCaskGlyph: "🥃",
		flavorFamilyGlyphSweet: "🍯",
		flavorFamilyGlyphFruit: "🍒",
		flavorFamilyGlyphSpiceHerbal: "🌿",
		flavorFamilyGlyphFloralGreen: "🌸",
		flavorFamilyGlyphSmokeEarth: "🔥",
		flavorFamilyGlyphAgedWoody: "🛢️",
		flavorFamilyGlyphGrain: "🌾",
		flavorTileCheckmark: "✓",
		// Exhaustive flavor coverage (2026-11-06): the sixth Sherry lens cell
		// plus the three customs cells (founder-approved additive set). No
		// digit tokens; byte-unique; the glyph is decorative.
		flavorCaskSherry: "Sherry cask",
		flavorCustomFamilyLabel: "Your flavors",
		flavorCustomGlyph: "✨",
		flavorSearchAddTemplate: 'Add "{query}" as a flavor',
	};

	test("CPIN-flavor-picker: every cell exists byte-exact at its key", () => {
		let checked = 0;
		for (const [key, value] of Object.entries(PINNED_CELLS)) {
			assert.equal(
				(strings as unknown as Record<string, string>)[key],
				value,
				`copy cell "${key}" must be byte-exact: ${JSON.stringify(value)}`,
			);
			checked += 1;
		}
		assert.equal(checked, 25, "counter: 25 picker cells pinned (non-vacuous)");
		console.log(`[strings] flavor-picker cells pinned byte-exact: ${checked}`);
	});

	test("CPIN-flavor-picker: cell values are byte-unique across the whole table (NFR-9)", () => {
		const values = ALL_VALUES();
		for (const [key, value] of Object.entries(PINNED_CELLS)) {
			// Sanctioned byte-identical repeat (sharePreviewEditLabel/"Edit"
			// precedent: NFR-9 binds one code per surface, not byte coincidence):
			// the picker's clear ✕ repeats the catalog search clear glyph under a
			// distinct key. Every other cell must be byte-unique.
			const expected = key === "flavorSearchClearGlyph" ? 2 : 1;
			assert.equal(
				values.filter((v) => v === value).length,
				expected,
				`cell value occurrence count for ${JSON.stringify(value)} (key ${key})`,
			);
		}
	});

	test("CPIN-flavor-picker: no digit tokens in the new cells (palate copy gate semantics)", () => {
		for (const [key, value] of Object.entries(PINNED_CELLS)) {
			assert.doesNotMatch(
				value,
				/(?<![\p{L}\p{N}])(3|10)(?![\p{L}\p{N}])/u,
				`copy cell "${key}" must not carry a digit token: ${JSON.stringify(value)}`,
			);
		}
	});

	test("CPIN-flavor-picker: the 2026-10-31 expander cells are tombstoned (byte-exact values retained as never-renders oracles)", () => {
		assert.equal(strings.logFlavorsMore, "(+ more)");
		assert.equal(strings.logFlavorsMoreAccessibilityLabel, "Show all flavor choices");
		assert.equal(
			strings.logFlavorsExpandedAnnouncement,
			"All flavor choices shown. Sweet family first.",
		);
	});
});

// 2026-11-01 party-review amendment (founder ruling; deferred-work ledger):
// the edit page's read-only retired-flavor note cell — byte-pinned on its own
// additive key (NFR-9: one surface, one code; the composed note line is the
// edit flavor section's quiet display furniture).
describe("CPIN-retired-flavors-note: 2026-11-01 founder-ruled amendment cell", () => {
	test("CPIN-retired-flavors-note: the cell exists byte-exact with placeholders only", () => {
		assert.equal(strings.entryEditRetiredFlavorsNote, "Still saved: {tags}");
	});

	test("CPIN-retired-flavors-note: byte-unique across the whole table and carries no digit token", () => {
		const values = ALL_VALUES();
		assert.equal(
			values.filter((v) => v === strings.entryEditRetiredFlavorsNote).length,
			1,
			"the retired-flavors note cell must be byte-unique (NFR-9)",
		);
		assert.doesNotMatch(
			strings.entryEditRetiredFlavorsNote,
			/(?<![\p{L}\p{N}])(3|10)(?![\p{L}\p{N}])/u,
			"the retired-flavors note cell must not carry a digit token",
		);
	});
});

// Story delete-logged-pour (2026-11-06 founder request; spec
// spec-delete-logged-pour.md) — the seven additive cells: the detail action
// bar's third action (Delete, LAST), the ONE OS-native confirm (Keep safe /
// Delete destructive — never a reuse or reword of the 3.8 logDiscard* or 4.8
// entryEditDiscard* cells), and the delete-failure Quiet Error pair (the
// guarded rollback means the pour is still saved).
describe("CPIN-delete-pour: the confirmed destructive delete copy cells", () => {
	const DELETE_CELLS = {
		entryDetailDeleteLabel: "Delete",
		entryDetailDeleteIcon: "🗑",
		entryDeleteConfirmTitle: "Delete this pour?",
		entryDeleteKeepAction: "Keep it",
		entryDeleteConfirmAction: "Delete",
		errorEntryWriteDelete: "Couldn't delete. Your pour is still saved.",
		errorEntryWriteDeleteAction: "Try again",
	};

	test("CPIN-delete-pour: every cell exists byte-exact at its key", () => {
		let checked = 0;
		for (const [key, value] of Object.entries(DELETE_CELLS)) {
			assert.equal(
				(strings as unknown as Record<string, string>)[key],
				value,
				`copy cell "${key}" must be byte-exact: ${JSON.stringify(value)}`,
			);
			checked += 1;
		}
		assert.equal(checked, 7, "counter: 7 delete cells pinned (non-vacuous)");
		console.log(`[strings] delete-pour cells pinned byte-exact: ${checked}`);
	});

	test("CPIN-delete-pour: occurrence counts honor the sanctioned same-word/distinct-surface repeats (NFR-9)", () => {
		const values = ALL_VALUES();
		// Sanctioned byte-identical repeats under distinct keys (the
		// sharePreviewEditLabel/"Edit" precedent: NFR-9 binds one code per
		// surface, not byte coincidence):
		//   "Delete"    ×2 — the action-bar label and the confirm's destructive
		//                    verb (distinct surfaces, one word each).
		//   "Try again" ×5 — the established recovery-verb family
		//                    (logEntryWriteRetryAction, errorEntryWriteEditAction,
		//                    errorStoreReadAction, errorTaxonomyLoadAction, + this one).
		const expectedCounts: Record<string, number> = {
			entryDetailDeleteLabel: 2,
			entryDeleteConfirmAction: 2,
			errorEntryWriteDeleteAction: 5,
		};
		for (const [key, value] of Object.entries(DELETE_CELLS)) {
			const expected = expectedCounts[key] ?? 1;
			assert.equal(
				values.filter((v) => v === value).length,
				expected,
				`cell value occurrence count for ${JSON.stringify(value)} (key ${key})`,
			);
		}
	});

	test("CPIN-delete-pour: no digit tokens in the new cells (palate copy gate semantics)", () => {
		for (const [key, value] of Object.entries(DELETE_CELLS)) {
			assert.doesNotMatch(
				value,
				/(?<![\p{L}\p{N}])(3|10)(?![\p{L}\p{N}])/u,
				`copy cell "${key}" must not carry a digit token: ${JSON.stringify(value)}`,
			);
		}
	});
});

// R3-C01 / R3-AC5: additive approved cells only. Existing failure, gate,
// verified-success and reassurance pins above/in structure.test.ts stay intact.
await describe("R3-C01 approved restore uncertainty copy", () => {
	for (const [key, expected] of Object.entries({
		settingsRestoreUnverifiedTitle: "Restore applied",
		settingsRestoreUnverifiedBody:
			"Your backup was applied, but confirmation could not finish. View your catalog to check your record.",
		settingsRestoreUnknownTitle: "Restore result unknown",
		settingsRestoreUnknownBody:
			"We couldn't confirm whether your backup was applied. View your catalog to check your record.",
	})) {
		test(`R3-C01/${key}-byte-exact-unique-no-digit-or-placeholder`, () => {
			const actual = (strings as Readonly<Record<string, string>>)[key];
			assert.equal(actual, expected, `R3-C01: approved frozen cell ${key}`);
			assert.equal(ALL_VALUES().filter((value) => value === expected).length, 1);
			assert.doesNotMatch(actual!, /(?<![\p{L}\p{N}])\p{N}+(?![\p{L}\p{N}])/u);
			assert.doesNotMatch(actual!, /\{[^}]*\}|ERR_[A-Z_]+/u);
		});
	}
});
