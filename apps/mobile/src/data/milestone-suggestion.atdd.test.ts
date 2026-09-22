// Story 5.5 ATDD RED scaffold (test-design-story-5-5 §5.5-UNIT-001; story Task 1;
// interleave contract): the one-time milestone-suggestion decision module
// (`milestone-suggestion.ts`) is the DEV-phase seam and does not exist yet —
// every U01 arm below REDs on the named missing-module assertion (4.2 loader
// precedent: the failed dynamic import is CAUGHT per test, never a suite-load
// failure; 5.4 catalog-claim-intent shape for the named RED diagnostics).
// A committed scaffold counts as a freeze receipt only after at least one
// wrapper execution (standing record convention).
//
// Locked contract surface (what DEV Task 2 must implement — the independent
// oracles below are computed from the story-pinned contract, never from the
// module under test):
//   - MILESTONE_DISMISSAL_META_KEY = "milestone_backup_suggestion_dismissed"
//     (record-owned: travels in 7.x backup snapshots — never re-fires after
//     restore) and BACKUP_SUPPRESSION_META_KEY = "backup_auto_configured"
//     (device-local: never travels; E7 owns its write — 5.5 reads only);
//     both values pinned to the TD-9 sentinel "1".
//   - decideMilestoneSuggestion({ readOk, palateState, dismissedValue,
//     suppressedValue }) → "show" | "hidden-dismissed" | "hidden-suppressed" |
//     "hidden-not-full" | "unavailable"; precedence suppression > dismissal >
//     eligibility (Full View + read success); ONLY the exact "1" sentinel counts
//     (any other present value — e.g. a stray "0" — is not-set: never fabricates
//     a dismissal or a suppression); readOk=false or an unknown/non-string
//     palateState resolves to the safe "unavailable" arm (never show, never
//     throw); valid non-Full states resolve to "hidden-not-full".
//   - readMilestoneGate(meta) reads BOTH keys through MetaStore.get and maps any
//     rejection to { ok: false } — a read failure never invents a dismissal and
//     never shows the suggestion (row 7).
//   - recordMilestoneDismissed(meta) writes the pinned "1" marker exactly once
//     via the meta upsert seam (StoreRuntime.meta — a direct upsert, NEVER the
//     FIFO writeQueue); a present marker is never re-written (first-open.ts
//     precedent); rejections propagate (retry only via further user action —
//     no auto-retry, NFR-2).

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";

const DISMISSAL_KEY = "milestone_backup_suggestion_dismissed";
const SUPPRESSION_KEY = "backup_auto_configured";
const SENTINEL = "1";

type MilestoneArm =
	| "show"
	| "hidden-dismissed"
	| "hidden-suppressed"
	| "hidden-not-full"
	| "unavailable";

type MilestoneModule = {
	MILESTONE_DISMISSAL_META_KEY: string;
	BACKUP_SUPPRESSION_META_KEY: string;
	decideMilestoneSuggestion: (input: {
		readOk: boolean;
		palateState: string;
		dismissedValue: string | null;
		suppressedValue: string | null;
	}) => MilestoneArm;
	readMilestoneGate: (meta: {
		get: (key: string) => Promise<string | null>;
		set: (key: string, value: string) => Promise<void>;
		delete: (key: string) => Promise<void>;
	}) => Promise<
		{ ok: true; dismissedValue: string | null; suppressedValue: string | null } | { ok: false }
	>;
	recordMilestoneDismissed: (meta: {
		get: (key: string) => Promise<string | null>;
		set: (key: string, value: string) => Promise<void>;
		delete: (key: string) => Promise<void>;
	}) => Promise<void>;
};

async function loadMilestoneModule(): Promise<MilestoneModule | null> {
	try {
		return (await import("./milestone-suggestion.ts")) as MilestoneModule;
	} catch (error) {
		if (error instanceof Error && /Cannot find module|ERR_MODULE_NOT_FOUND/.test(error.message)) {
			return null;
		}
		throw error;
	}
}

async function requireMilestoneModule(caseId: string): Promise<MilestoneModule> {
	const mod = await loadMilestoneModule();
	assert.notEqual(
		mod,
		null,
		`${caseId} RED: the one-time milestone-suggestion decision module is not implemented`,
	);
	assert.equal(
		typeof mod?.decideMilestoneSuggestion,
		"function",
		`${caseId} RED: decideMilestoneSuggestion is absent`,
	);
	assert.equal(
		typeof mod?.readMilestoneGate,
		"function",
		`${caseId} RED: readMilestoneGate is absent`,
	);
	assert.equal(
		typeof mod?.recordMilestoneDismissed,
		"function",
		`${caseId} RED: recordMilestoneDismissed is absent`,
	);
	return mod as MilestoneModule;
}

/** Recording MetaStore double: the write seam under observation (U01-3). */
function recordingMeta(seed: Record<string, string> = {}) {
	const map = new Map(Object.entries(seed));
	const sets: Array<{ key: string; value: string }> = [];
	return {
		meta: {
			async get(key: string): Promise<string | null> {
				return map.get(key) ?? null;
			},
			async set(key: string, value: string): Promise<void> {
				sets.push({ key, value });
				map.set(key, value);
			},
			// Story 7.5's ADDITIVE MetaStore.delete member — a no-op on this
			// recording double (5.5 never deletes).
			async delete(): Promise<void> {},
		},
		sets,
		map,
	};
}

describe("Story 5.5 one-time milestone suggestion decision core (active RED)", () => {
	test("5.5-UNIT-001 U01-1 [P0] eligibility: not-dismissed + not-suppressed + read-ok + Full View → suggest; ANY non-Full five-state arm never suggests (rows 1/8)", async () => {
		const mod = await requireMilestoneModule("5.5-U01-1");
		assert.deepEqual(
			mod.decideMilestoneSuggestion({
				readOk: true,
				palateState: "full",
				dismissedValue: null,
				suppressedValue: null,
			}),
			"show",
			"the first eligible Full View read suggests exactly once",
		);
		for (const state of ["zero", "near-empty", "emerging", "read-failed", "derive-failed"]) {
			assert.equal(
				mod.decideMilestoneSuggestion({
					readOk: true,
					palateState: state,
					dismissedValue: null,
					suppressedValue: null,
				}),
				"hidden-not-full",
				`the banner is display-state-gated INSIDE the page: "${state}" never suggests`,
			);
		}
	});

	test("5.5-UNIT-001 U01-2 [P0] precedence matrix: suppression > dismissal > eligibility — suppression wins over BOTH S0 and S1 (row 4); dismissed → hidden; eligible+undismissed → show", async () => {
		const mod = await requireMilestoneModule("5.5-U01-2");
		const decide = (dismissedValue: string | null, suppressedValue: string | null) =>
			mod.decideMilestoneSuggestion({
				readOk: true,
				palateState: "full",
				dismissedValue,
				suppressedValue,
			});
		assert.equal(decide(null, SENTINEL), "hidden-suppressed", "S0 + suppression → suppressed wins");
		assert.equal(
			decide(SENTINEL, SENTINEL),
			"hidden-suppressed",
			"S1 + suppression → suppressed still wins",
		);
		assert.equal(
			decide(SENTINEL, null),
			"hidden-dismissed",
			"S1 without suppression → dismissed hides",
		);
		assert.equal(decide(null, null), "show", "S0 without suppression → the one show");
	});

	test("5.5-UNIT-001 U01-3 [P0] exactly-once write semantics: the dismissal rides the meta upsert seam with the pinned sentinel, never the FIFO writeQueue; a present marker is never re-written", async () => {
		const mod = await requireMilestoneModule("5.5-U01-3");
		assert.equal(mod.MILESTONE_DISMISSAL_META_KEY, DISMISSAL_KEY, "the record-owned key is pinned");
		assert.equal(
			mod.BACKUP_SUPPRESSION_META_KEY,
			SUPPRESSION_KEY,
			"the device-local key is pinned",
		);
		const first = recordingMeta();
		await mod.recordMilestoneDismissed(first.meta);
		assert.deepEqual(
			first.sets,
			[{ key: DISMISSAL_KEY, value: SENTINEL }],
			"exactly one meta.set of the pinned marker — the meta seam is a direct upsert, never writeQueue machinery",
		);
		const second = recordingMeta({ [DISMISSAL_KEY]: SENTINEL });
		await mod.recordMilestoneDismissed(second.meta);
		assert.deepEqual(
			second.sets,
			[],
			"a present marker is never re-written (first-open.ts exactly-once precedent)",
		);
		const stray = recordingMeta({ [DISMISSAL_KEY]: "0" });
		await mod.recordMilestoneDismissed(stray.meta);
		assert.deepEqual(
			stray.sets,
			[{ key: DISMISSAL_KEY, value: SENTINEL }],
			"a stray non-sentinel value is not the marker: the write normalizes it to the pinned sentinel",
		);
	});

	test("5.5-UNIT-001 U01-4 [P0] fail-closed inputs: a read failure, a stray non-sentinel value, and non-string values never crash and never fabricate a dismissal or a suppression — degenerate inputs resolve to the safe arm (row 7)", async () => {
		const mod = await requireMilestoneModule("5.5-U01-4");
		const decide = (input: {
			readOk: boolean;
			palateState: unknown;
			dismissedValue: unknown;
			suppressedValue: unknown;
		}) =>
			mod.decideMilestoneSuggestion(input as Parameters<typeof mod.decideMilestoneSuggestion>[0]);
		assert.doesNotThrow(
			() =>
				decide({ readOk: false, palateState: "full", dismissedValue: null, suppressedValue: null }),
			"a meta read failure never crashes the decision",
		);
		assert.equal(
			decide({ readOk: false, palateState: "full", dismissedValue: null, suppressedValue: null }),
			"unavailable",
			"row 7: a failed read shows NOTHING and writes NOTHING — it never invents a dismissal",
		);
		assert.equal(
			decide({ readOk: true, palateState: "full", dismissedValue: null, suppressedValue: "0" }),
			"show",
			"only the exact '1' suppresses: a stray '0' suppression row is not-set (absent = not configured)",
		);
		assert.equal(
			decide({ readOk: true, palateState: "full", dismissedValue: "0", suppressedValue: null }),
			"show",
			"only the exact '1' dismisses: a stray '0' dismissal row never fabricates a dismissal",
		);
		for (const garbage of [1, true, {}, [], null]) {
			assert.doesNotThrow(
				() =>
					decide({
						readOk: true,
						palateState: "full",
						dismissedValue: garbage,
						suppressedValue: garbage,
					}),
				`non-string meta values (${String(garbage)}) never crash the decision`,
			);
			assert.equal(
				decide({
					readOk: true,
					palateState: "full",
					dismissedValue: garbage,
					suppressedValue: garbage,
				}),
				"show",
				`non-string meta values (${String(garbage)}) are not-set — they never fabricate dismissal or suppression`,
			);
		}
		for (const badState of ["nonsense", 123, {}, null, undefined]) {
			assert.doesNotThrow(
				() =>
					decide({
						readOk: true,
						palateState: badState as string,
						dismissedValue: null,
						suppressedValue: null,
					}),
				`a malformed palate state (${String(badState)}) never crashes the decision`,
			);
			assert.notEqual(
				decide({
					readOk: true,
					palateState: badState as string,
					dismissedValue: null,
					suppressedValue: null,
				}),
				"show",
				`a malformed palate state (${String(badState)}) resolves to the safe arm — it never suggests`,
			);
		}
	});

	test("5.5-UNIT-001 U01-5 [P1] purity: copy-free/store-free core with a type-only MetaStore import (first-open.ts precedent shape) — no runtime imports, no RN, no router, no copy table", () => {
		let source: string;
		try {
			source = readFileSync(new URL("./milestone-suggestion.ts", import.meta.url).pathname, "utf8");
		} catch {
			assert.fail("5.5-U01-5 RED: milestone-suggestion.ts does not exist yet");
		}
		assert.match(
			source,
			/import\s+type\s+\{\s*MetaStore\s*\}\s+from\s+["']\.\/meta\.ts["']/,
			"the MetaStore seam is a TYPE-only import (node-safe first-open.ts precedent)",
		);
		assert.doesNotMatch(
			source,
			/from\s+["']react-native["']|from\s+["']expo-router["']|from\s+["'].*strings\/en\.ts["']/,
			"the decision core is store-free/RN-free/copy-free: no RN, no router, no copy table",
		);
	});
});
