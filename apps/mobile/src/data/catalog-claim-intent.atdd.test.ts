// Story 5.4 ATDD RED scaffold (test-design-story-5-4 §5.4-UNIT-001; story Task 1):
// the consume-once claim-intent delivery envelope (`catalog-claim-intent.ts`) is
// the DEV-phase seam and does not exist yet — every U01 arm below REDs on the
// named missing-module assertion (4.2 loader precedent: the failed dynamic import
// is CAUGHT per test, never a suite-load failure; 5.3 gate-loader precedent for
// the named RED diagnostics). A committed scaffold counts as a freeze receipt only
// after at least one wrapper execution (standing record convention).

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";

type ClaimIntentPayload = {
	queryText: string;
	verdict: null;
};

type ClaimIntentModule = {
	setClaimIntent: (payload: ClaimIntentPayload) => void;
	takeClaimIntent: () => ClaimIntentPayload | null;
};

async function loadClaimIntentModule(): Promise<ClaimIntentModule | null> {
	try {
		return (await import("./catalog-claim-intent.ts")) as ClaimIntentModule;
	} catch (error) {
		if (error instanceof Error && /Cannot find module|ERR_MODULE_NOT_FOUND/.test(error.message)) {
			return null;
		}
		throw error;
	}
}

async function requireClaimIntentModule(caseId: string): Promise<ClaimIntentModule> {
	const mod = await loadClaimIntentModule();
	assert.notEqual(
		mod,
		null,
		`${caseId} RED: the consume-once catalog-claim-intent module is not implemented`,
	);
	assert.equal(typeof mod?.setClaimIntent, "function", `${caseId} RED: setClaimIntent is absent`);
	assert.equal(typeof mod?.takeClaimIntent, "function", `${caseId} RED: takeClaimIntent is absent`);
	return mod as ClaimIntentModule;
}

describe("Story 5.4 claim-intent consume-once envelope acceptance (active RED)", () => {
	test("5.4-UNIT-001 U01-1 [P0] consume-once: set then take returns the payload exactly once and the take clears atomically", async () => {
		const mod = await requireClaimIntentModule("5.4-U01-1");
		mod.setClaimIntent({ queryText: "Fruit", verdict: null });
		assert.deepEqual(
			mod.takeClaimIntent(),
			{ queryText: "Fruit", verdict: null },
			"the take delivers the written payload verbatim",
		);
	});

	test("5.4-UNIT-001 U01-2 [P0] empty after take / no post-landing authority: a second take sees nothing — the consumer can never re-read a consumed intent", async () => {
		const mod = await requireClaimIntentModule("5.4-U01-2");
		mod.setClaimIntent({ queryText: "Fruit", verdict: null });
		assert.notDeepEqual(mod.takeClaimIntent(), null, "the first take delivers the payload");
		assert.equal(
			mod.takeClaimIntent(),
			null,
			"the take must clear atomically (consume-once, no post-landing authority)",
		);
	});

	test("5.4-UNIT-001 U01-3 [P0] fail-closed validation: malformed payloads raise TypeError and nothing is stored from a rejected write", async () => {
		const mod = await requireClaimIntentModule("5.4-U01-3");
		const malformed: readonly unknown[] = [
			null,
			"Fruit",
			42,
			{ verdict: null },
			{ queryText: 42, verdict: null },
			{ queryText: "   ", verdict: null },
			{ queryText: "Fruit", verdict: "Loved" },
			{ queryText: "Fruit", verdict: undefined },
		];
		for (const payload of malformed) {
			assert.throws(
				() => mod.setClaimIntent(payload as ClaimIntentPayload),
				TypeError,
				`a malformed payload (${String(payload)}) must fail closed with TypeError`,
			);
		}
		assert.equal(mod.takeClaimIntent(), null, "no rejected write may leave anything stored");
	});

	test("5.4-UNIT-001 U01-4 [P0] no persistence surface: the envelope imports nothing and owns no storage/router/serializer machinery (process-local by construction — FR-16 relaunch-starts-empty needs no reset ceremony)", () => {
		let source: string;
		try {
			source = readFileSync(new URL("./catalog-claim-intent.ts", import.meta.url).pathname, "utf8");
		} catch {
			assert.fail("5.4-U01-4 RED: catalog-claim-intent.ts does not exist yet");
		}
		// Module-specifier scan only (prose-safe, 4.2-G01 word-boundary discipline):
		// a pure process-local cell declares no module imports and no storage surface.
		assert.doesNotMatch(
			source,
			/\bfrom\s+["']|\brequire\s*\(|\bimport\s*\(/,
			"the envelope must be a pure process-local cell with zero module imports",
		);
		assert.doesNotMatch(
			source,
			/secure-store|AsyncStorage|localStorage|sessionStorage|expo-router|expo-sqlite|SQLiteProvider/,
			"no storage or router surface may participate",
		);
	});

	test("5.4-UNIT-001 U01-5 [P1] last-write-wins: a second set before any take replaces the first (a single cell, never a queue — newest explicit action wins)", async () => {
		const mod = await requireClaimIntentModule("5.4-U01-5");
		mod.setClaimIntent({ queryText: "Fruit", verdict: null });
		mod.setClaimIntent({ queryText: "Smoke & Earth", verdict: null });
		assert.deepEqual(
			mod.takeClaimIntent(),
			{ queryText: "Smoke & Earth", verdict: null },
			"the newest explicit write must win",
		);
		assert.equal(mod.takeClaimIntent(), null, "the cell re-arms empty after the take");
	});
});
