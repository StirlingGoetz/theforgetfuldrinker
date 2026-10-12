import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { strings } from "../strings/en.ts";
import { LIVE_SHAPE, SHAPES } from "./live-shape-pin.ts";

// ATDD Story 2.5 — D-25-3/NFR-10 (X2; Coverage Plan X2-strings-parity-additive, P1). The frozen
// 2.2/2.3 seeded error cells must stay BYTE-IDENTICAL per cell in BOTH D-25-3 shapes (NFR-10);
// the additive taxonomy-journey key pair is present with non-empty values IFF LIVE_SHAPE = A
// (absent under B — zero new keys). New keys ride the existing voice/content suites at terminal
// (auto-cover; counters pass through there). NAMED RED at baseline (shape A): the additive key
// pair does not exist yet — it lands step 5 with the extension.

/** Frozen seeded cells (verbatim pins copied from en.ts at base — byte-identity, per-cell counter). */
const FROZEN_CELLS: Record<string, string> = {
	errorEntryNotFound: "This entry can't be found.",
	errorEntryNotFoundAction: "Back",
	errorPalateDerive: "Your pours are still here — the palate view couldn't be drawn.",
	errorPalateDeriveAction: "Go to Catalog",
	errorShareCompose: "This entry can't be read.",
	errorShareComposeAction: "Back to entry",
	errorRestoreInvalidSentence: "Your current record was not changed.",
	errorStoreRead: "Couldn't load your record.",
	errorStoreReadAction: "Try again",
};

const TAXONOMY_KEYS = ["errorTaxonomyLoad", "errorTaxonomyLoadAction"] as const;
function assertKeyContract(
	table: Record<string, string>,
	present: readonly string[],
	absent: readonly string[],
): void {
	for (const key of present) {
		assert.equal(typeof table[key], "string", key + ": required externalized cell");
		assert.ok((table[key] as string).length > 0, key + ": required nonempty cell");
	}
	for (const key of absent) assert.equal(key in table, false, key + ": forbidden additive cell");
}
describe("taxonomy strings: shipped parity and explicit fallback", () => {
	test("X2-strings-parity-additive: shipped A is pinned; frozen cells remain byte-identical and taxonomy cells are present", () => {
		assert.equal(
			LIVE_SHAPE,
			"A",
			"The shipped founder-controlled shape remains A; a deliberate ruling must re-anchor the oracle.",
		);
		assert.deepEqual(SHAPES.A, {
			code: "ERR_TAXONOMY_LOAD_FAILED",
			messageKey: "errorTaxonomyLoad",
			actionKey: "errorTaxonomyLoadAction",
		});
		const table = strings as unknown as Record<string, string>;
		for (const [key, pinned] of Object.entries(FROZEN_CELLS))
			assert.equal(table[key], pinned, key + ": frozen byte identity");
		assertKeyContract(table, TAXONOMY_KEYS, []);
	});
	test("X2 explicit B counterfactual: fallback reuses seeded cells and rejects residual A keys", () => {
		assert.deepEqual(SHAPES.B, {
			code: "ERR_STORE_READ_FAILED",
			messageKey: "errorStoreRead",
			actionKey: "errorStoreReadAction",
		});
		const fallback = { ...FROZEN_CELLS };
		assertKeyContract(fallback, ["errorStoreRead", "errorStoreReadAction"], TAXONOMY_KEYS);
		assert.throws(
			() =>
				assertKeyContract(
					{ ...fallback, errorTaxonomyLoad: "planted residual A cell" },
					["errorStoreRead", "errorStoreReadAction"],
					TAXONOMY_KEYS,
				),
			assert.AssertionError,
			"the same B absence oracle must reject an incomplete flip-revert",
		);
	});
});
