import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";

// ATDD Story 2.4 — X1 strings additive contract (test-design-story-2-4.md §C;
// Coverage Plan X1-strings-additive). The 2.4-copy story in the one externalized
// module (src/strings/en.ts): the module is PARSED for its key→value declaration
// sites (key-anchored lines — the same discipline the reworked Maestro extractor
// uses, §J) and asserted per group:
//   GROUP 1 (RED at baseline): the 4 FR-18 CONTRACT keys present with EXACT values —
//     tabCatalogLabel "Catalog" · tabPalateLabel "Palate" ·
//     logActionLabel "Log a pour" · settingsActionLabel "Settings"
//     (the 2.1 RNTL suites + FR-18 assert these VALUES; the shell must pass them
//     through — X1 lands the keys, the flow + render arms pin the values;
//     placeholder-body VALUES are pinned by the 2.4 FLOW single-sourcing — see the
//     ATDD checklist flow-pinned-copy record; DEV adopts the flow's values).
//   GROUP 2 (RED at baseline): the 5 placeholder-body keys present + non-empty
//     (catalogPlaceholderBody · palatePlaceholderBody · logPlaceholderBody ·
//     entryDetailPlaceholderBody · settingsPlaceholderBody). 4.6 note:
//     entryDetailPlaceholderBody is TOMBSTONED there (production consumer
//     ended with the verified placeholder-arm replacement; zero consumers,
//     retained as the never-renders anti-regression oracle) — the
//     present+non-empty assertion stays LOAD-BEARING for exactly that reason.
//   GROUP 3 (GREEN GUARD, classified): the 12 seeded ERROR cells BYTE-IDENTICAL
//     (NFR-10 frozen-copy parity, R-010 — a counter 12/12 printed); appTitle cell
//     untouched (additive-only discipline — nothing renders it after the boot
//     surface retires it in step 5).
// L1 static (fs-only). Non-vacuity: the parsed-key counter prints; an unparseable
// or empty module REDs naming the emptiness before any per-key arm can run.

const EN = join(import.meta.dirname, "../strings/en.ts");

const pairs = new Map<string, string>();
{
	const text = readFileSync(EN, "utf8");
	assert.ok(text.length > 0, "strings/en.ts: haystack non-empty guard");
	// Key-anchored declaration lines:  `key: "value"`  (comments can't match —
	// the line starts with the identifier, so `// …` spans are excluded).
	for (const line of text.split("\n")) {
		const m = line.match(/^\s*([A-Za-z_$][A-Za-z0-9_$]*):\s*"((?:[^"\\]|\\.)*)"\s*[,;]?\s*$/);
		if (m) {
			const key = m[1];
			const value = m[2];
			if (key !== undefined && value !== undefined) pairs.set(key, value);
		}
	}
}
console.log(`[X1-strings] module keys parsed: ${pairs.size} (non-vacuity guard below)`);
assert.ok(
	pairs.size > 0,
	'strings/en.ts: ZERO key→value pairs parsed — the module shape is not `key: "value"` lines anymore; every arm below is vacuous (RED naming the emptiness, never a pass)',
);

// F081 (M4): the file's arms grouped under one module subject
// (suite-level failure label; interleaved harness defs ride inside the
// describe scope; assertions byte-preserved, nothing moved).
describe("contract/placeholder/error cell pins (X1)", () => {
	test("X1-group1: the 4 FR-18 CONTRACT keys are present with the EXACT contract values", () => {
		const contract: [string, string][] = [
			["tabCatalogLabel", "Catalog"],
			["tabPalateLabel", "Palate"],
			["logActionLabel", "Log a pour"],
			["settingsActionLabel", "Settings"],
		];
		for (const [key, value] of contract) {
			assert.ok(
				pairs.has(key),
				`contract key ABSENT from the strings module: ${key} (FR-18 contract string; the BottomBar/GlobalHeader wiring + the flow all consume it — step 5 additive keys pending)`,
			);
			assert.equal(
				pairs.get(key),
				value,
				`contract value drifted: ${key} = ${JSON.stringify(pairs.get(key))} (expected exactly ${JSON.stringify(value)} — FR-18 contract string, 2.1 RNTL-asserted)`,
			);
		}
		console.log(`[X1-group1] contract keys checked: ${contract.length}`);
	});

	test("X1-group2: the 5 placeholder-body keys are present with non-empty values", () => {
		const bodyKeys = [
			"catalogPlaceholderBody",
			"palatePlaceholderBody",
			"logPlaceholderBody",
			"entryDetailPlaceholderBody",
			"settingsPlaceholderBody",
		];
		const missing = bodyKeys.filter((k) => !pairs.has(k));
		assert.deepEqual(
			missing,
			[],
			`placeholder-body keys ABSENT (named in full): ${missing.join(", ")} (step 5 additive keys pending — the 2.4 flow asserts their values, single-sourced by the M4 extractor)`,
		);
		for (const k of bodyKeys) {
			const v = pairs.get(k) as string;
			assert.ok(
				v.trim().length > 0,
				`${k}: value must be non-empty (key-anchored; the VALUE voice is DEV-final under the voice rules — auto-covered by the existing voice/content suites)`,
			);
		}
		console.log(`[X1-group2] placeholder-body keys checked: ${bodyKeys.length}`);
	});

	test("X1-group3 (GREEN GUARD): the 12 seeded ERROR cells are BYTE-IDENTICAL (NFR-10 frozen-copy parity)", () => {
		// Baseline (frozen, 2.2-seeded) values — copied verbatim at ATDD baseline 8f218cb.
		const frozen: [string, string][] = [
			["errorEntryWriteLog", "Couldn't save — free up space and tap again."],
			["errorEntryWriteEdit", "Couldn't save. Your changes are still here."],
			["errorEntryWriteEditAction", "Try again"],
			["errorEntryNotFound", "This entry can't be found."],
			["errorEntryNotFoundAction", "Back"],
			["errorPalateDerive", "Your pours are still here — the palate view couldn't be drawn."],
			["errorPalateDeriveAction", "Go to Catalog"],
			["errorShareCompose", "This entry can't be read."],
			["errorShareComposeAction", "Back to entry"],
			["errorRestoreInvalidSentence", "Your current record was not changed."],
			["errorStoreRead", "Couldn't load your record."],
			["errorStoreReadAction", "Try again"],
		];
		let parity = 0;
		for (const [key, value] of frozen) {
			assert.equal(
				pairs.get(key),
				value,
				`FROZEN cell drifted (NFR-10, founder-level): ${key} = ${JSON.stringify(pairs.get(key))} (expected byte-identical ${JSON.stringify(value)})`,
			);
			parity += 1;
		}
		console.log(
			`[X1-group3] frozen ERROR cells byte-identical: ${parity}/12 (guard held — additive-only, R-010)`,
		);
	});

	test("X1-appTitle (GREEN GUARD): the appTitle cell is untouched (additive-only discipline)", () => {
		assert.equal(
			pairs.get("appTitle"),
			"The Forgetful Drinker — placeholder",
			"appTitle cell modified — additive-only discipline: 2.4 never edits a seeded cell (the boot surface retires its RENDERING in step 5, not the cell)",
		);
		console.log("[X1-appTitle] appTitle untouched (guard held)");
	});
});
