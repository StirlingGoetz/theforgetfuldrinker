// Story 5.2 ATDD RED scaffold — 5.2-UNIT-001 (threshold policy) + 5.2-UNIT-002
// (state decision boundaries), plain-Node lane (scripts/dev/test-unit.sh
// --filter=mobile). Independent oracles are hand-authored expected tables and
// the story AC text (test-design-story-5-2 §L1) — NEVER derived from the module
// under test, which at baseline is the deliberately wrong RED scaffold
// (`palate-states.ts` — the 3.8 `draft-payload.ts` precedent: replaced by
// production code at implementation, never extended).
//
// RED receipt (scaffold phase): U01-1 fails on the exactly-3 floor boundary;
// U01-2 fails on per-subsection independence (the global AND-floor mutes a
// compliant subsection); U01-3 fails on the below-floor observations
// pass-through and the dropped axis subsections; U01-4 fails on the 9→Full
// boundary; U01-5 fails on the dropped axes/zeroed counts/discarded leaning
// over the REAL 5.1 engine output; U02-1 fails on the 0→Near-empty boundary;
// U02-2 fails on the fabricated near-empty failure mapping; U02-3 fails on the
// planted strings-table import + copy-cell leak in the decision output. The
// never-throw/determinism/immutability arms are the sanctioned protective
// guard halves (4.7-UNIT-001 precedent) — guards, never faked into REDs.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";

import {
	derivePalate,
	PALATE_INTENSITY_AXES,
	type PalateDerivation,
	type PalateIntensityAxis,
} from "@forgetfuldrinker/domain";

import { strings } from "../strings/en.ts";
import { decidePalateState } from "./palate-states.ts";

/** Hand-authored PalateDerivation oracle (never computed by the module). */
function derivationWith(
	familyObservations: readonly number[],
	// Oracle defect corrected in-file at DEV (4.8-C07 UNSAFE_queryAllByType
	// precedent class; assertion set unchanged): the single-arg calls below
	// (U01-1/U01-2/U01-3) rely on the axis default — without it the fixture
	// crashed with `undefined[index]` BEFORE reaching the module, so the three
	// floor-policy arms never executed their assertions. `[]` + the helper's own
	// `?? 0` fallback is the intended zero-answered default.
	axisAnswered: readonly number[] = [],
	leaning: string | null = null,
): PalateDerivation {
	return {
		flavor: {
			families: familyObservations.map((observations, index) => ({
				family: `Family ${index}`,
				observations,
				tags: [`tag-${index}`],
			})),
			leaning,
		},
		intensity: PALATE_INTENSITY_AXES.map((axis, index) => ({
			axis,
			answered: axisAnswered[index] ?? 0,
			pole: null,
		})),
	};
}

type SubsectionProbe =
	| { subsection: "family"; family: string }
	| { subsection: "axis"; axis: PalateIntensityAxis };

function subsectionFor(
	decision: ReturnType<typeof decidePalateState>,
	probe: SubsectionProbe,
): { observations: number; claimAllowed: boolean } {
	const subsections = "subsections" in decision ? decision.subsections : [];
	for (const candidate of subsections) {
		if (
			probe.subsection === "family" &&
			candidate.subsection === "family" &&
			candidate.family === probe.family
		) {
			return candidate;
		}
		if (
			probe.subsection === "axis" &&
			candidate.subsection === "axis" &&
			candidate.axis === probe.axis
		) {
			return candidate;
		}
	}
	assert.fail(`expected a ${JSON.stringify(probe)} subsection decision in the output`);
}

function palateInput<T extends object>(overrides: T) {
	return { stage: "ok" as const, entryCount: 9, derivation: derivationWith([3]), ...overrides };
}

describe("Story 5.2 palate states (5.2-UNIT-001 RED scaffold)", () => {
	test("5.2-U01-1 [P0] PATTERN FLOOR = 3 exact boundary: exactly 3 supporting entries keeps the interpretive claim, 2 suppresses it", () => {
		// Exactly 3 supporting entries → the claim is allowed (the red hits here).
		assert.equal(
			subsectionFor(decidePalateState(palateInput({ derivation: derivationWith([3]) })), {
				subsection: "family",
				family: "Family 0",
			}).claimAllowed,
			true,
			"exactly 3 supporting entries must keep the interpretive claim",
		);
		// 2 supporting entries → the claim is suppressed (never rendered).
		assert.equal(
			subsectionFor(decidePalateState(palateInput({ derivation: derivationWith([2]) })), {
				subsection: "family",
				family: "Family 0",
			}).claimAllowed,
			false,
			"2 supporting entries must suppress the interpretive claim",
		);
	});

	test("5.2-U01-2 [P0] INDEPENDENT per-subsection floors: a subsection at 2 supporting entries mutes ONLY itself; a compliant subsection at 3+ keeps its claim", () => {
		const decision = decidePalateState(palateInput({ derivation: derivationWith([2, 3]) }));
		assert.equal(
			subsectionFor(decision, { subsection: "family", family: "Family 0" }).claimAllowed,
			false,
			"the below-floor subsection must mute its own interpretive claim",
		);
		assert.equal(
			subsectionFor(decision, { subsection: "family", family: "Family 1" }).claimAllowed,
			true,
			"a compliant subsection at 3+ keeps its claim (below floor never mutes a neighbor)",
		);
		// Intensity subsections floor independently too (the ≥3-answered subsection floor).
		const axes = decidePalateState(palateInput({ derivation: derivationWith([4], [2, 4, 0]) }));
		assert.equal(
			subsectionFor(axes, { subsection: "axis", axis: "sweetDry" }).claimAllowed,
			false,
			"an intensity axis below the floor mutes only itself",
		);
		assert.equal(
			subsectionFor(axes, { subsection: "axis", axis: "lightFull" }).claimAllowed,
			true,
			"an intensity axis at 3+ answered keeps its claim",
		);
		// Remediation wave-1 oracle (finding axis-floor-exactly-3-untested): the
		// intensity (axis) subsection's EXACTLY-3 at-floor boundary was the one
		// never-asserted corpus on the changed surface (family exactly-3 is pinned
		// in U01-1; the axis 2→false / 4→true corpora above skip 3). Exactly 3
		// answered keeps the claim — the planted `> PALATE_PATTERN_FLOOR` mutation
		// must fail HERE and only here.
		const atFloorAxes = decidePalateState(
			palateInput({ derivation: derivationWith([4], [3, 0, 0]) }),
		);
		assert.equal(
			subsectionFor(atFloorAxes, { subsection: "axis", axis: "sweetDry" }).claimAllowed,
			true,
			"an intensity axis with exactly 3 answered (at the floor) keeps its interpretive claim",
		);
	});

	test("5.2-U01-3 [P0] Observations at ANY count incl. 1 and 2 (below floor): counts pass through verbatim and claim suppression never withholds them", () => {
		const belowFloorFamily = decidePalateState(palateInput({ derivation: derivationWith([1]) }));
		const family = subsectionFor(belowFloorFamily, { subsection: "family", family: "Family 0" });
		assert.equal(family.observations, 1, "the raw supporting count passes through below the floor");
		assert.equal(family.claimAllowed, false, "the claim stays withheld below the floor");
		const belowFloorAxis = decidePalateState(
			palateInput({ derivation: derivationWith([4], [2, 0, 0]) }),
		);
		const axis = subsectionFor(belowFloorAxis, { subsection: "axis", axis: "sweetDry" });
		assert.equal(axis.observations, 2, "the raw answered count passes through below the floor");
		assert.equal(axis.claimAllowed, false, "the axis claim stays withheld below the floor");
	});

	test("5.2-U01-4 [P0] FULL VIEW = 10 boundary: entry count exactly 10 maps Full, 9 maps Emerging", () => {
		const derivation = derivationWith([4], [4, 0, 0]);
		assert.equal(decidePalateState(palateInput({ entryCount: 10, derivation })).state, "full");
		assert.equal(decidePalateState(palateInput({ derivation })).state, "emerging");
	});

	test("5.2-U01-5 [P0] the 5.1 engine output is consumed UNMODIFIED: family order/counts, locked axis order/answered counts, and the leaning pass through verbatim — no fork, no re-derivation", () => {
		// The REAL 5.1 engine derives the input (the decision module must consume
		// its locked structured shape additively — never re-derive from entries).
		const FIXTURE_FAMILY_BY_TAG: Record<string, string | undefined> = {
			"flavor-smoke": "Smoke & Earth",
			"flavor-oak": "Aged & Woody",
		};
		const derivation = derivePalate({
			entries: [
				...Array.from({ length: 4 }, () => ({
					flavorTags: ["flavor-smoke"],
					intensity: { sweetDry: 0.8 },
				})),
				{ flavorTags: ["flavor-oak"], intensity: {} },
			],
			familyForTag: (tagId: string) => FIXTURE_FAMILY_BY_TAG[tagId],
		});
		const decision = decidePalateState(palateInput({ entryCount: 5, derivation }));
		assert.equal(decision.state, "emerging");
		const subsections = "subsections" in decision ? decision.subsections : [];
		// Family subsections mirror the engine families exactly (first-discovery
		// order; observations verbatim — the below-floor 1 is NOT zeroed or dropped).
		assert.deepEqual(
			subsections
				.filter((s) => s.subsection === "family")
				.map((s) => ({ family: s.family, observations: s.observations })),
			derivation.flavor.families.map((claim) => ({
				family: claim.family,
				observations: claim.observations,
			})),
			"family subsections must mirror the engine output verbatim",
		);
		// Axis subsections ride the locked axis order with the engine answered counts.
		assert.deepEqual(
			subsections
				.filter((s) => s.subsection === "axis")
				.map((s) => ({ axis: s.axis, observations: s.observations })),
			derivation.intensity.map((claim) => ({ axis: claim.axis, observations: claim.answered })),
			"axis subsections must mirror the locked axis order with verbatim answered counts",
		);
		// The leaning passes through verbatim (never discarded, never re-derived).
		assert.equal(
			"leaning" in decision ? decision.leaning : undefined,
			derivation.flavor.leaning,
			"the engine leaning passes through verbatim",
		);
	});
});

describe("Story 5.2 palate states (5.2-UNIT-002 RED scaffold)", () => {
	test("5.2-U02-1 [P0] exact state boundary corpus: 0 → Zero; 1, 2 → Near-empty; 3, 9 → Emerging; 10, 11 → Full (off-by-one guard)", () => {
		const derivation = derivationWith([], []);
		const stateFor = (entryCount: number) =>
			decidePalateState(palateInput({ entryCount, derivation })).state;
		assert.equal(stateFor(0), "zero");
		assert.equal(stateFor(1), "near-empty");
		assert.equal(stateFor(2), "near-empty");
		assert.equal(stateFor(3), "emerging");
		assert.equal(stateFor(9), "emerging");
		assert.equal(stateFor(10), "full");
		assert.equal(stateFor(11), "full");
	});

	test("5.2-U02-2 [P0] failure mapping: a derivation failure maps to the derivation-failure arm decision and a store-read failure to its OWN arm — never a fabricated state, never a blank", () => {
		assert.equal(decidePalateState({ stage: "derive-failed" }).state, "derive-failed");
		assert.equal(decidePalateState({ stage: "read-failed" }).state, "read-failed");
		assert.notEqual(
			decidePalateState({ stage: "read-failed" }).state,
			decidePalateState({ stage: "derive-failed" }).state,
			"the store-read failure arm is its OWN arm (pinned decision), never the derivation pair",
		);
	});

	// Remediation wave-2 advisory A1 (fail-closed-guards-unasserted): the module's
	// two fail-closed assert bodies (assertEntryCount / assertDerivationShape)
	// were never proven — a no-op plant over both bodies stayed green. Each arm
	// below expects the module's OWN fail-closed TypeError (message-anchored, so
	// a no-op guard's different crash — e.g. the subsection walk's property read
	// over a null derivation — never satisfies the arm); malformed runtime inputs
	// ride the house `as never` convention (defensive runtime checks reject
	// malformed dynamically sourced inputs; entryCount arms are compile-typed
	// numbers whose guards are purely runtime).
	test("5.2-U02-4 [P0] fail-closed guards: malformed entry counts and derivations raise the module's OWN fail-closed TypeError at every guard — never a fabricated state (remediation wave-2 advisory A1: the assert bodies were implemented-but-unasserted)", () => {
		const entryCountArm = (entryCount: number) =>
			decidePalateState(palateInput({ entryCount, derivation: derivationWith([3]) }));
		assert.throws(
			() => entryCountArm(-1),
			/^TypeError: Palate state decision received a malformed entry count$/,
			"entryCount -1 must raise the fail-closed entry-count TypeError",
		);
		assert.throws(
			() => entryCountArm(1.5),
			/^TypeError: Palate state decision received a malformed entry count$/,
			"entryCount 1.5 must raise the fail-closed entry-count TypeError",
		);
		assert.throws(
			() => decidePalateState(palateInput({ entryCount: 3, derivation: null as never })),
			/^TypeError: Palate state decision received a malformed derivation$/,
			"a null derivation must raise the fail-closed derivation TypeError",
		);
		const base = derivationWith([3]);
		assert.throws(
			() =>
				decidePalateState(
					palateInput({
						entryCount: 3,
						derivation: { ...base, flavor: { ...base.flavor, families: "nope" } } as never,
					}),
				),
			/^TypeError: Palate state decision received a malformed derivation$/,
			"non-array flavor.families must raise the fail-closed derivation TypeError",
		);
		assert.throws(
			() =>
				decidePalateState(
					palateInput({ entryCount: 3, derivation: { ...base, intensity: "nope" } as never }),
				),
			/^TypeError: Palate state decision received a malformed derivation$/,
			"non-array intensity must raise the fail-closed derivation TypeError",
		);
		assert.throws(
			() =>
				decidePalateState(
					palateInput({
						entryCount: 3,
						derivation: { ...base, flavor: { ...base.flavor, leaning: 123 } } as never,
					}),
				),
			/^TypeError: Palate state decision received a malformed derivation$/,
			"a non-string leaning must raise the fail-closed derivation TypeError",
		);
	});
});

describe("Story 5.2 palate states (5.2-UNIT-002 decision purity)", () => {
	test("5.2-U02-3 [P0] decision purity: no store/RN/copy imports, deterministic, input-immutability, copy-free output, thresholds never enter packages/domain", () => {
		// Mechanical scaffold correction at DEV (5.2; assertion set unchanged): the
		// scaffold passed a global `URL` object straight to readFileSync, which the
		// repo's @types/node 24 + TS 7 combination rejects (TS2769) — the house
		// pattern (palate-read.atdd.test.ts 5.1-rem-G01) reads the `.pathname`.
		const source = readFileSync(new URL("./palate-states.ts", import.meta.url).pathname, "utf8");
		// No store/RN/copy/store-seam import specifiers (the deliberately wrong
		// scaffold plants the strings-table import + copy-cell leak this arm fails
		// against; the additive type-only domain import stays legal). Remediation
		// wave-1 advisory A2: the set now covers the store-seam specifiers too
		// (store/palate-read/catalog-read/db) — a store-coupled decision module
		// must fail this arm, not ride an unpinned import list.
		const forbidden = source.match(
			/(?:^|\n)\s*import\s+(?:type\s+)?[^;]*?from\s+["'][^"']*(react|react-native|expo-|runtime-access|strings|store|palate-read|catalog-read|db)[^"']*["']/g,
		);
		assert.equal(
			forbidden?.length ?? 0,
			0,
			`the decision module must import no store/RN/copy modules — found: ${JSON.stringify(forbidden)}`,
		);
		// Determinism + input-immutability guards (the sanctioned protective halves).
		const derivation = derivationWith([2, 3], [1, 4, 0]);
		const before = JSON.stringify(derivation);
		const first = decidePalateState(palateInput({ derivation }));
		const second = decidePalateState(palateInput({ derivation }));
		assert.deepEqual(
			first,
			{
				state: "emerging",
				entryCount: 9,
				leaning: null,
				subsections: [
					{ subsection: "family", family: "Family 0", observations: 2, claimAllowed: false },
					{ subsection: "family", family: "Family 1", observations: 3, claimAllowed: true },
					{ subsection: "axis", axis: "sweetDry", observations: 1, claimAllowed: false },
					{ subsection: "axis", axis: "lightFull", observations: 4, claimAllowed: true },
					{ subsection: "axis", axis: "smoothPunchy", observations: 0, claimAllowed: false },
				],
			},
			"seeded input yields the complete independently declared emerging decision",
		);
		assert.deepEqual(JSON.stringify(first), JSON.stringify(second), "same input, same decision");
		assert.equal(JSON.stringify(derivation), before, "the decision never mutates its input");
		// Copy-free output: no decision string is a strings-table cell value.
		const copyCells = new Set(
			Object.values(strings).filter((v): v is string => typeof v === "string"),
		);
		const outputStrings: string[] = [];
		const walk = (value: unknown): void => {
			if (typeof value === "string") outputStrings.push(value);
			if (Array.isArray(value)) value.forEach(walk);
			if (typeof value === "object" && value !== null) Object.values(value).forEach(walk);
		};
		walk(first);
		assert.ok(
			outputStrings.length > 0,
			"the emerging decision has strings to inspect for copy leakage",
		);
		for (const text of outputStrings) {
			assert.ok(
				!copyCells.has(text),
				`the decision output must stay copy-free — found strings-table cell ${JSON.stringify(text)}`,
			);
		}
		// Threshold non-leakage: packages/domain exports no threshold/state decision.
		for (const domainFile of ["palate.ts", "index.ts"]) {
			const domainSource = readFileSync(
				new URL(`../../../../packages/domain/src/${domainFile}`, import.meta.url).pathname,
				"utf8",
			);
			const leaked = domainSource.match(
				/export\s+(?:const|function|type|interface)\s+\w*(FLOOR|FULL_VIEW|THRESHOLD|PalateState)\w*/g,
			);
			assert.equal(
				leaked?.length ?? 0,
				0,
				`thresholds/state decisions never enter packages/domain — found: ${JSON.stringify(leaked)}`,
			);
		}
	});
});
