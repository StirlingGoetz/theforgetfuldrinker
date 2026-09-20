// Story 6.1 ATDD RED scaffold (test-design-story-6-1 §6.1-UNIT-001/002/003;
// story Task 1; interleave contract): the share decision module
// (`share-decisions.ts`) is the DEV-phase seam and does not exist yet — every
// U01/U02/U03 arm below REDs on the named missing-module assertion (4.2/5.5
// loader precedent: the failed dynamic import is CAUGHT per test, never a
// suite-load failure). A committed scaffold counts as a freeze receipt only
// after at least one wrapper execution (standing record convention).
//
// Locked contract surface (what DEV Tasks 4–5 must implement — the independent
// oracles below are computed from the story-pinned contract, never from the
// module under test; exact export names locked at implementation, the suggested
// names are bound here and a DEV rename is a sanctioned explicit re-pin):
//   - SHARE_TARGET_ORDER = ["friend", "ai-find-similar", "ai-buy"] — the FR-36
//     radio order (Tell a friend · Ask AI · find similar · Ask AI · buy this
//     bottle).
//   - entryIsUnnamed(snapshot): unnamed = NO name_override AND NO distillery
//     AND NO expression (trimmed non-blank string = present; null/undefined/
//     omitted = absent — ARCHITECTURE §9 OQ-9); the derived `Untitled {Type}`
//     fallback NEVER qualifies (the predicate reads the three STORED facts
//     only, never a projection output). Malformed inputs fail closed:
//     a non-object snapshot or a non-string fact value (number/object/array)
//     raises TypeError — absent/null facts are legitimate unnamed input.
//   - decideTargetAvailability(snapshot): a record carrying ALL THREE targets
//     (U02-4 disabled-not-hidden) — friend and ai-find-similar available in
//     both states; ai-buy { available: false, reasonKey: "shareBuyNeedsNameReason" }
//     exactly when unnamed (the reason travels as the ADDITIVE FROZEN CELL
//     REFERENCE — the module stays copy-free and never inlines/rewords copy;
//     the visible bytes are pinned by CPIN-1).
//   - projectShareInputs(snapshot, target): the per-target allowed-input
//     projection consumed from the snapshot ALONE (input-class assertions,
//     never payload text — 6.2 owns the composer): ai-find-similar admits
//     EXACTLY type/origin/tags (flavor_tags); friend is the wider class
//     (identity facts + type/origin/tags + verdict + the three intensity
//     axes — FR-37's fuller-template input class); ai-buy's projection exists
//     ONLY when named (null when unnamed — the disabled state) and is
//     identity-centred; NO class ever admits notes or price_paid. Malformed
//     snapshot or unknown target raises TypeError; the function is a
//     synchronous pure transition (never a Promise), deterministic, and
//     consumes ONLY (snapshot, target) — the structural reset contract
//     6.3's session-local editor must ride.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";

type ShareTargetId = "friend" | "ai-find-similar" | "ai-buy";

type TargetAvailability = { available: boolean; reasonKey?: string };

type ShareDecisionsModule = {
	SHARE_TARGET_ORDER: readonly ShareTargetId[];
	entryIsUnnamed: (snapshot: Record<string, unknown>) => boolean;
	decideTargetAvailability: (
		snapshot: Record<string, unknown>,
	) => Record<ShareTargetId, TargetAvailability>;
	projectShareInputs: (
		snapshot: Record<string, unknown>,
		target: ShareTargetId,
	) => Record<string, unknown> | null;
};

const BUY_REASON_CELL_61 = "shareBuyNeedsNameReason";

// The designed friend class (FR-37's fuller-template inputs: verdict word,
// identity line, intensity + type/origin/tags) — the entry's stored columns
// minus id/logged_at/activity_at and NEVER notes/price_paid.
const FRIEND_CLASS_61 = [
	"name_override",
	"distillery",
	"expression",
	"type",
	"origin",
	"flavor_tags",
	"verdict",
	"slider_sweet_dry",
	"slider_light_full",
	"slider_smooth_punchy",
] as const;

// The designed ai-buy class (identity-centred — the bottle to buy).
const BUY_CLASS_61 = ["name_override", "distillery", "expression", "type", "origin"] as const;

// The pinned negative space: no target's projection ever admits these.
const FORBIDDEN_FIELDS_61 = ["notes", "price_paid"] as const;

async function loadShareDecisionsModule(): Promise<ShareDecisionsModule | null> {
	try {
		return (await import("./share-decisions.ts")) as ShareDecisionsModule;
	} catch (error) {
		if (error instanceof Error && /Cannot find module|ERR_MODULE_NOT_FOUND/.test(error.message)) {
			return null;
		}
		throw error;
	}
}

async function requireShareDecisionsModule(caseId: string): Promise<ShareDecisionsModule> {
	const mod = await loadShareDecisionsModule();
	assert.notEqual(
		mod,
		null,
		`${caseId} RED: the share decision module (share-decisions.ts) is not implemented`,
	);
	assert.equal(
		Array.isArray(mod?.SHARE_TARGET_ORDER),
		true,
		`${caseId} RED: SHARE_TARGET_ORDER is absent`,
	);
	assert.equal(typeof mod?.entryIsUnnamed, "function", `${caseId} RED: entryIsUnnamed is absent`);
	assert.equal(
		typeof mod?.decideTargetAvailability,
		"function",
		`${caseId} RED: decideTargetAvailability is absent`,
	);
	assert.equal(
		typeof mod?.projectShareInputs,
		"function",
		`${caseId} RED: projectShareInputs is absent`,
	);
	return mod as ShareDecisionsModule;
}

/** The stored-shape snapshot fixture (rich: every naming fact present). */
function snapshot61(overrides: Record<string, unknown> = {}): Record<string, unknown> {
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
		notes: "Sherry depth with a long finish.",
		price_paid: "£85",
		logged_at: "2026-07-30T23:30:00.000Z",
		activity_at: "2026-09-16T00:00:00.000Z",
		...overrides,
	};
}

/** The story-pinned unnamed oracle, computed HERE (never from the module). */
function unnamedOracle61(snapshot: Record<string, unknown>): boolean {
	for (const fact of ["name_override", "distillery", "expression"] as const) {
		const value = snapshot[fact];
		if (typeof value === "string" && value.trim().length > 0) return false;
	}
	return true;
}

/**
 * DEV scaffold-oracle correction (recorded in the atdd checklist corrections
 * log — the 4.6 scaffold-oracle-defect class, never silent): the rich base
 * fixture carries all three naming facts, so absence/whitespace arms must
 * compose over a FACT-STRIPPED base or the other two present facts name the
 * entry and the arm asserts the wrong class. Returns the base snapshot with
 * the three identity facts omitted, then applies the caller's variant.
 */
function absentSnapshot61(variant: Record<string, unknown> = {}): Record<string, unknown> {
	const snapshot = snapshot61();
	for (const fact of ["name_override", "distillery", "expression"] as const) {
		delete snapshot[fact];
	}
	return { ...snapshot, ...variant };
}

function sortedKeys(value: Record<string, unknown>): string[] {
	return Object.keys(value).sort();
}

describe("share-decisions: unnamed predicate (6.1-UNIT-001)", () => {
	test("6.1-UNIT-001 U01-1 [P1] naming truth table over the FACT-STRIPPED base: each single nonblank fact names the entry — name_override, distillery, expression, all three together, and one real fact over whitespace-only others (6.1 w1 remediation u01-1-rich-base-masking: no row rides the rich base, so every row isolates its naming fact — row-oracle semantics kept)", async () => {
		const mod = await requireShareDecisionsModule("6.1-U01-1");
		const matrix: Array<Record<string, unknown>> = [
			{ name_override: "The Last Pour" },
			{ distillery: "Ardbeg" },
			{ expression: "Uigeadail" },
			{ name_override: "The Last Pour", distillery: "Ardbeg", expression: "Uigeadail" },
			// One REAL fact + whitespace-only others: presence beats present-but-
			// whitespace absence, and no OTHER fact can mask the classification.
			{ name_override: "The Last Pour", distillery: "  ", expression: "\t" },
		];
		let checked = 0;
		for (const facts of matrix) {
			// 6.1 w1 remediation: the rows compose over the fact-stripped base
			// (the rich base carries all three facts, so a spread row could never
			// isolate a single naming fact — the killer mutant consults only one
			// fact and must fail THIS matrix, not pass it).
			const snapshot = absentSnapshot61({ ...facts });
			// The story-pinned oracle: any nonblank stored fact = named.
			assert.equal(
				unnamedOracle61(snapshot),
				false,
				`oracle sanity: the matrix row must be named (${JSON.stringify(facts)})`,
			);
			assert.equal(
				mod.entryIsUnnamed(snapshot),
				false,
				`a present naming fact must name the entry: ${JSON.stringify(facts)}`,
			);
			checked += 1;
		}
		assert.equal(checked, 5, "non-vacuity: the full fact-stripped matrix was exercised");
	});

	test("6.1-UNIT-001 U01-2 [P1] unnamed when all three identity facts are absent (null, undefined, omitted) — absence is never naming", async () => {
		const mod = await requireShareDecisionsModule("6.1-U01-2");
		const absentVariants: Array<Record<string, unknown>> = [
			{},
			{ name_override: null, distillery: null, expression: null },
			{
				name_override: undefined,
				distillery: undefined,
				expression: undefined,
			},
		];
		let checked = 0;
		for (const variant of absentVariants) {
			const snapshot = absentSnapshot61(variant);
			assert.equal(
				unnamedOracle61(snapshot),
				true,
				`oracle sanity: the absence variant is unnamed (${JSON.stringify(variant)})`,
			);
			assert.equal(
				mod.entryIsUnnamed(snapshot),
				true,
				`absent facts leave the entry unnamed: ${JSON.stringify(variant)}`,
			);
			checked += 1;
		}
		assert.equal(checked, 3, "non-vacuity: every absence variant was exercised");
	});

	test("6.1-UNIT-001 U01-3 [P1] whitespace-only facts are NOT naming: spaces/tabs/newlines in each fact leave the entry unnamed (trimmed non-blank = present)", async () => {
		const mod = await requireShareDecisionsModule("6.1-U01-3");
		const whitespaceValues = [" ", "\t", "\n", " \t "];
		let checked = 0;
		for (const fact of ["name_override", "distillery", "expression"] as const) {
			for (const value of whitespaceValues) {
				const snapshot = absentSnapshot61({ [fact]: value });
				assert.equal(
					unnamedOracle61(snapshot),
					true,
					`oracle sanity: the whitespace-only shape is unnamed (${fact}=${JSON.stringify(value)})`,
				);
				assert.equal(
					mod.entryIsUnnamed(snapshot),
					true,
					`a whitespace-only ${fact} is NOT a naming fact: ${JSON.stringify(value)}`,
				);
				checked += 1;
			}
		}
		assert.equal(checked, 12, "non-vacuity: 3 facts × 4 whitespace shapes exercised");
	});

	test("6.1-UNIT-001 U01-4 [P1] fallback-never-qualifies: the derived `Untitled {Type}` fallback NEVER satisfies the buy gate — the predicate reads the three STORED facts only (OQ-9), never the display name or any projection output", async () => {
		const mod = await requireShareDecisionsModule("6.1-U01-4");
		const snapshot = snapshot61({
			name_override: null,
			distillery: null,
			expression: null,
			type: "scotch",
		});
		// The derived display name for this stored shape WOULD be nonblank
		// ("Untitled scotch") — the predicate must ignore it entirely.
		const derivedWouldBe = `Untitled ${snapshot.type}`;
		assert.ok(derivedWouldBe.trim().length > 0, "oracle sanity: the fallback is nonblank");
		assert.equal(
			mod.entryIsUnnamed(snapshot),
			true,
			"the `Untitled {Type}` fallback never qualifies as a naming fact (OQ-9)",
		);
	});

	test("6.1-UNIT-001 U01-5 [P1] fail-closed malformed inputs: a non-object snapshot and non-string fact values raise TypeError — never silently classified; absent/null facts are legitimate unnamed input, not malformed", async () => {
		const mod = await requireShareDecisionsModule("6.1-U01-5");
		const malformedSnapshots: Array<unknown> = [null, undefined, 42, "scotch", true];
		let checked = 0;
		for (const malformed of malformedSnapshots) {
			assert.throws(
				() => mod.entryIsUnnamed(malformed as never),
				TypeError,
				`a non-object snapshot must fail closed: ${JSON.stringify(malformed)}`,
			);
			checked += 1;
		}
		const malformedFacts: Array<Record<string, unknown>> = [
			{ name_override: 42 },
			{ distillery: { name: "Ardbeg" } },
			{ expression: ["Uigeadail"] },
			{ name_override: true },
		];
		for (const fact of malformedFacts) {
			assert.throws(
				() => mod.entryIsUnnamed(snapshot61(fact)),
				TypeError,
				`a non-string fact value must fail closed: ${JSON.stringify(fact)}`,
			);
			checked += 1;
		}
		// null facts stay legitimate (the absent class, never malformed).
		assert.equal(typeof mod.entryIsUnnamed(snapshot61({ name_override: null })), "boolean");
		assert.equal(checked, 9, "non-vacuity: every malformed shape exercised");
	});

	test("6.1-UNIT-001 U01-6 [P1] purity: deterministic same-in/same-out and input-immutability — the snapshot is never mutated by the predicate", async () => {
		const mod = await requireShareDecisionsModule("6.1-U01-6");
		const snapshot = snapshot61({ name_override: "  ", distillery: null });
		const before = JSON.stringify(snapshot);
		const first = mod.entryIsUnnamed(snapshot);
		const second = mod.entryIsUnnamed(snapshot);
		assert.equal(first, second, "deterministic: same input, same classification");
		assert.equal(JSON.stringify(snapshot), before, "the snapshot is never mutated");
	});

	// 6.1 remediation wave 1 (u01-6-purity-clause-narrowed — the sanctioned
	// census, preferred over a recorded narrowing): the module's purity clause
	// is provable at the source level — ZERO runtime value imports; a type-only
	// import stays admissible (the milestone-suggestion.ts house shape).
	test("6.1-UNIT-001 U01-7 [P1] purity source census: the decision module declares NO runtime value import (type-only imports at most) — plain-Node, store-free/RN-free/IO-free by construction", async () => {
		const source = readFileSync(join(import.meta.dirname, "share-decisions.ts"), "utf8");
		const importLines = source
			.split("\n")
			.map((line) => line.trim())
			.filter((line) => /^import\b/.test(line));
		const runtimeImports = importLines.filter((line) => !/^import\s+type\b/.test(line));
		// Census teeth: the matcher genuinely recognizes a runtime value import
		// (and admits the type-only shape it is supposed to tolerate).
		assert.deepEqual(
			["import { spawn } from 'node:child_process';"].filter(
				(line) => !/^import\s+type\b/.test(line.trim()),
			),
			["import { spawn } from 'node:child_process';"],
			"teeth: a planted value import is recognized as runtime",
		);
		assert.deepEqual(
			["import type { MetaStore } from './first-open.ts';"].filter(
				(line) => !/^import\s+type\b/.test(line.trim()),
			),
			[],
			"teeth: a type-only import is admitted (not runtime)",
		);
		assert.deepEqual(
			runtimeImports,
			[],
			`the decision module must declare no runtime value import (found: ${JSON.stringify(runtimeImports)})`,
		);
	});
});

describe("share-decisions: target availability (6.1-UNIT-002)", () => {
	test("6.1-UNIT-002 U02-1 [P1] decision truth table: named → buy available with no reason; unnamed → buy disabled WITH the reason marker; friend and find-similar available in BOTH states", async () => {
		const mod = await requireShareDecisionsModule("6.1-U02-1");
		const named = mod.decideTargetAvailability(snapshot61());
		const unnamedSnapshot = snapshot61({
			name_override: null,
			distillery: null,
			expression: null,
		});
		const unnamed = mod.decideTargetAvailability(unnamedSnapshot);
		// Named: all three available; the buy row carries no reason.
		assert.equal(named.friend.available, true, "friend is available when named");
		assert.equal(named["ai-find-similar"].available, true, "find-similar is available when named");
		assert.equal(named["ai-buy"].available, true, "buy is available when named");
		assert.equal(
			named["ai-buy"].reasonKey,
			undefined,
			"an available buy row carries no reason marker",
		);
		// Unnamed: ONLY buy flips; the reason marker is present.
		assert.equal(unnamed.friend.available, true, "friend stays available when unnamed");
		assert.equal(
			unnamed["ai-find-similar"].available,
			true,
			"find-similar stays available when unnamed",
		);
		assert.equal(unnamed["ai-buy"].available, false, "buy is disabled when unnamed");
		assert.equal(
			unnamed["ai-buy"].reasonKey,
			BUY_REASON_CELL_61,
			"the disabled buy row carries the frozen reason cell reference",
		);
	});

	test("6.1-UNIT-002 U02-2 [P1] reason binding: the disabled reason travels as the ADDITIVE frozen cell reference — the module stays copy-free (the visible bytes never appear in the module source; CPIN-1 pins the bytes)", async () => {
		const mod = await requireShareDecisionsModule("6.1-U02-2");
		const unnamed = mod.decideTargetAvailability(
			snapshot61({ name_override: null, distillery: null, expression: null }),
		);
		assert.equal(
			unnamed["ai-buy"].reasonKey,
			BUY_REASON_CELL_61,
			"the reason is the cell reference, never inline copy",
		);
	});

	test("6.1-UNIT-002 U02-3 [P1] find-similar allowed-input class: the projection admits EXACTLY type/origin/tags — never notes, never price, never the wider friend class (input-class assertion, never payload text)", async () => {
		const mod = await requireShareDecisionsModule("6.1-U02-3");
		const projection = mod.projectShareInputs(snapshot61(), "ai-find-similar");
		assert.notEqual(projection, null, "find-similar composes for a stored entry");
		assert.deepEqual(
			sortedKeys(projection as Record<string, unknown>),
			["flavor_tags", "origin", "type"],
			"find-similar admits EXACTLY type/origin/tags (FR-36)",
		);
		for (const forbidden of [...FORBIDDEN_FIELDS_61, "verdict", "slider_sweet_dry"]) {
			assert.equal(
				forbidden in (projection as Record<string, unknown>),
				false,
				`find-similar never admits ${forbidden}`,
			);
		}
	});

	test("6.1-UNIT-002 U02-4 [P1] disabled-not-hidden: the decision never drops the buy target — the disabled state is an availability+reason pair on a PRESENT row (render companion C02-7)", async () => {
		const mod = await requireShareDecisionsModule("6.1-U02-4");
		const unnamed = mod.decideTargetAvailability(
			snapshot61({ name_override: null, distillery: null, expression: null }),
		);
		assert.deepEqual(
			Object.keys(unnamed).sort(),
			["ai-buy", "ai-find-similar", "friend"],
			"all three targets stay present in the decision (the disabled buy row is never dropped)",
		);
		assert.equal(unnamed["ai-buy"].available, false);
		assert.equal(unnamed["ai-buy"].reasonKey, BUY_REASON_CELL_61);
	});
});

describe("share-decisions: recompose seam (6.1-UNIT-003)", () => {
	test("6.1-UNIT-003 U03-1 [P1] per-target allowed-input selection: friend consumes the wider class; find-similar exactly type/origin/tags; buy's projection exists ONLY when named — all consumed from the snapshot alone (input-shape assertions, never template content)", async () => {
		const mod = await requireShareDecisionsModule("6.1-U03-1");
		const friend = mod.projectShareInputs(snapshot61(), "friend");
		assert.notEqual(friend, null, "friend composes for a stored entry");
		assert.deepEqual(
			sortedKeys(friend as Record<string, unknown>),
			[...FRIEND_CLASS_61].sort(),
			"friend consumes the designed wider class (FR-37's fuller-template inputs)",
		);
		const findSimilar = mod.projectShareInputs(snapshot61(), "ai-find-similar");
		assert.deepEqual(
			sortedKeys(findSimilar as Record<string, unknown>),
			["flavor_tags", "origin", "type"],
			"find-similar consumes exactly type/origin/tags",
		);
		const namedBuy = mod.projectShareInputs(snapshot61(), "ai-buy");
		assert.deepEqual(
			sortedKeys(namedBuy as Record<string, unknown>),
			[...BUY_CLASS_61].sort(),
			"buy consumes the designed identity-centred class when named",
		);
		const unnamedBuy = mod.projectShareInputs(
			snapshot61({ name_override: null, distillery: null, expression: null }),
			"ai-buy",
		);
		assert.equal(unnamedBuy, null, "buy's projection does not exist when unnamed");
		for (const projection of [friend, findSimilar, namedBuy] as Array<Record<
			string,
			unknown
		> | null>) {
			for (const forbidden of FORBIDDEN_FIELDS_61) {
				assert.equal(
					forbidden in (projection as Record<string, unknown>),
					false,
					`no target's projection ever admits ${forbidden}`,
				);
			}
		}
	});

	test("6.1-UNIT-003 U03-2 [P1] synchronous/local: the seam is a synchronous pure transition — returns a value, never a Promise; no store read, no network, no async wait inside recompose", async () => {
		const mod = await requireShareDecisionsModule("6.1-U03-2");
		const projection = mod.projectShareInputs(snapshot61(), "friend");
		assert.equal(
			projection instanceof Promise,
			false,
			"the seam returns a value synchronously — never a Promise",
		);
		assert.equal(typeof projection, "object", "the seam's result is a plain value");
	});

	test("6.1-UNIT-003 U03-3 [P1] structural reset: the seam consumes ONLY (snapshot, target) — no edit-carry state exists; repeated invocations with equal inputs are identical (no hidden channel to the store)", async () => {
		const mod = await requireShareDecisionsModule("6.1-U03-3");
		assert.equal(
			mod.projectShareInputs.length,
			2,
			"the seam's signature consumes exactly (snapshot, target) — no edit-carry parameter exists",
		);
		const snapshot = snapshot61();
		const first = JSON.stringify(mod.projectShareInputs(snapshot, "friend"));
		const second = JSON.stringify(mod.projectShareInputs(snapshot, "friend"));
		assert.equal(first, second, "repeated invocations with equal inputs are byte-identical");
	});

	test("6.1-UNIT-003 U03-4 [P1] switch-reset semantics: switching A→B→A from one snapshot reproduces A's original compose inputs byte-identically — nothing carries across a switch", async () => {
		const mod = await requireShareDecisionsModule("6.1-U03-4");
		const snapshot = snapshot61();
		const aFirst = JSON.stringify(mod.projectShareInputs(snapshot, "friend"));
		const bMiddle = JSON.stringify(mod.projectShareInputs(snapshot, "ai-find-similar"));
		const aAgain = JSON.stringify(mod.projectShareInputs(snapshot, "friend"));
		assert.notEqual(aFirst, bMiddle, "the targets project distinct input classes");
		assert.equal(aFirst, aAgain, "A→B→A reproduces A's inputs byte-identically — nothing carries");
		const buyFirst = JSON.stringify(mod.projectShareInputs(snapshot, "ai-buy"));
		const buyAgain = JSON.stringify(mod.projectShareInputs(snapshot61(), "ai-buy"));
		assert.equal(buyFirst, buyAgain, "the same snapshot composes buy identically across switches");
	});

	test("6.1-UNIT-003 U03-5 [P1] fail-closed/pure: a malformed snapshot or unknown target raises TypeError; deterministic; input-immutability proven", async () => {
		const mod = await requireShareDecisionsModule("6.1-U03-5");
		for (const malformed of [null, 42, "scotch"]) {
			assert.throws(
				() => mod.projectShareInputs(malformed as never, "friend"),
				TypeError,
				`a malformed snapshot must fail closed: ${JSON.stringify(malformed)}`,
			);
		}
		assert.throws(
			() => mod.projectShareInputs(snapshot61(), "wat" as never),
			TypeError,
			"an unknown target id must fail closed",
		);
		const snapshot = snapshot61();
		const before = JSON.stringify(snapshot);
		JSON.stringify(mod.projectShareInputs(snapshot, "friend"));
		JSON.stringify(mod.projectShareInputs(snapshot, "ai-find-similar"));
		assert.equal(JSON.stringify(snapshot), before, "the snapshot is never mutated");
	});
});
