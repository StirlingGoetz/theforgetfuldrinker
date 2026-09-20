import assert from "node:assert/strict";
import { test } from "node:test";

import * as domainEntry from "./index.ts";
import { PACKAGE_NAME } from "./index.ts";

test("domain public entry loads in plain Node (purity-proof smoke)", () => {
	assert.equal(PACKAGE_NAME, "domain");
});

// Additive extension (Story 2.2, BH-9 precedent): the public entry's runtime export
// surface is named EXACTLY — a silent additional value export fails loudly here. Type-only
// exports (ErrorCode, QuietErrorDecision, Verdict) are erased at runtime and exempt by design.
// Eight keys: the 2.2 original seven + Story 2.5's D-25-3 shape-A extension (founder-level
// decision flagged for Stirling at step 10 close; a fallback-B ruling reverts this list —
// recorded in the story rulings ledger as part of the bounded LIVE_SHAPE flip).
const LOCKED_CODE_KEYS = [
	"ERR_ENTRY_WRITE_FAILED",
	"ERR_ENTRY_NOT_FOUND",
	"ERR_PALATE_DERIVE_FAILED",
	"ERR_SHARE_COMPOSE_FAILED",
	"ERR_BACKUP_FAILED",
	"ERR_RESTORE_INVALID",
	"ERR_STORE_READ_FAILED",
	"ERR_TAXONOMY_LOAD_FAILED",
] as const;

test("3.7-U08 [P0] public entry export surface extends additively-by-design (3.7 naming + 5.1 derivePalate)", () => {
	const keys = Object.keys(domainEntry).sort();
	const expected = [
		"PACKAGE_NAME",
		"VERDICTS",
		"classifyOsOutcome",
		"composeSharePayload",
		"deriveEntryName",
		// Story 5.1 (FR-29): the pure palate derivation engine's additive runtime exports —
		// the locked structured-claims function + the locked three-axis iteration constant.
		"PALATE_INTENSITY_AXES",
		"derivePalate",
		...LOCKED_CODE_KEYS,
	].sort();
	assert.deepEqual(
		keys,
		expected,
		`domain public entry exports change additively-by-design (got ${JSON.stringify(keys)}) — any new runtime export extends this set deliberately`,
	);
	assert.equal(
		typeof (domainEntry as unknown as Record<string, unknown>).deriveEntryName,
		"function",
		"deriveEntryName is a runtime public function; its input type remains erased",
	);
	// Story 6.2 (FR-37): the locked-template share payload composer joins the
	// public entry additively (recorded extension of this census, never silent).
	assert.equal(
		typeof (domainEntry as unknown as Record<string, unknown>).composeSharePayload,
		"function",
		"composeSharePayload is a runtime public function; its input types remain erased",
	);
	assert.equal(typeof domainEntry.classifyOsOutcome, "function", "classifier seam is a function");
	assert.deepEqual(
		domainEntry.VERDICTS,
		["Disliked", "Fine", "Liked", "Loved"],
		"public VERDICTS runtime vocabulary matches the locked Story 3.1 verdict set",
	);
	// Static access (biome useStaticAccess): verbatim spelling assert per locked code.
	const verbatimChecks: ReadonlyArray<[string, string]> = [
		[domainEntry.ERR_ENTRY_WRITE_FAILED, "ERR_ENTRY_WRITE_FAILED"],
		[domainEntry.ERR_ENTRY_NOT_FOUND, "ERR_ENTRY_NOT_FOUND"],
		[domainEntry.ERR_PALATE_DERIVE_FAILED, "ERR_PALATE_DERIVE_FAILED"],
		[domainEntry.ERR_SHARE_COMPOSE_FAILED, "ERR_SHARE_COMPOSE_FAILED"],
		[domainEntry.ERR_BACKUP_FAILED, "ERR_BACKUP_FAILED"],
		[domainEntry.ERR_RESTORE_INVALID, "ERR_RESTORE_INVALID"],
		[domainEntry.ERR_STORE_READ_FAILED, "ERR_STORE_READ_FAILED"],
		[domainEntry.ERR_TAXONOMY_LOAD_FAILED, "ERR_TAXONOMY_LOAD_FAILED"],
	];
	let checked = 0;
	for (const [actual, exact] of verbatimChecks) {
		assert.equal(actual, exact, `code "${exact}" re-exported with its verbatim spelling`);
		checked += 1;
	}
	console.log(
		`[domain] public entry exact: 1 placeholder const + 1 verdict tuple + ${checked}/8 locked codes (incl. the D-25-3 extension) + 1 classifier + 1 naming function + 1 derivation function + 1 derivation axis constant + 1 share payload composer = ${keys.length} runtime exports`,
	);
});
