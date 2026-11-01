import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { PalateDerivation, PalateIntensityAxis } from "@forgetfuldrinker/domain";

import type { PalateStateDecision } from "./palate-states.ts";

// Story 5.3 ATDD RED scaffold — 5.3-UNIT-001 (test-design-story-5-3 §L1; story Task 1;
// interleave contract). The evidence selection/composition layer does NOT exist yet: the
// suite pins the DEV-phase seam contract and every arm REDs BEHAVIORALLY (an assertion
// naming the missing capability), never at import/syntax — the module specifier is
// composed at runtime so no static missing-module error can mask the reds, and the
// failed dynamic import is CAUGHT (brief rule: import/compile/zero-work failures are
// never accepted as RED).
//
// Pinned seam contract (pinned design decision 1 — a NEW pure, copy-free, store-free
// sibling data module; final naming stays the dev agent's under the house conventions,
// but these exports are what the suite and the render arms consume):
//   buildFamilyEvidenceRows({ rows, decision, familyForTag }) ->
//     readonly { family: string; liked: number; loved: number; observations: number }[]
//     — each k = rows among the family's supporting set with verdict EXACTLY that
//       word (locked-vocabulary equality; absent/null verdict is absence, never
//       invented), BOTH counted in ONE pass under membership-set semantics with
//       the SAME caller-injected familyForTag the engine consumed (an entry
//       counts once per family; retired/unknown tags contribute nothing) so each
//       k <= n always; n = the subsection's observations from the locked 5.1
//       derivation — NEVER re-derived; only claimAllowed family subsections
//       produce rows (below-floor = evidence-or-silence, UX-DR6).
//   buildIntensityEvidenceRows({ decision, derivation, endpointWords }) ->
//     readonly { axis; pole: "low" | "high"; answered: number; entryCount: number;
//                leaningWord: string; oppositeWord: string }[]
//     — pole verbatim from the locked engine output (the builder receives NO rows, so
//       recomputation from rows is structurally impossible — no fork); k = that
//       slider's engine `answered` (explicit null never counted; 0 is a value; 0.5
//       answered leans nowhere — 5.1 unset-exclusion parity); n = entryCount, never
//       the answered count; produced ONLY while the axis subsection's 5.2
//       `claimAllowed` (floor = >=3 entries with that slider answered) AND
//       pole != null (a tie invents nothing); pole words filled positionally from the
//       INJECTED endpoint cells (engine `low` = the left/lower endpoint) — the module
//       stays copy-free, the frozen cell text is never altered here.
//   auditEvidenceRendering(node) -> void
//     — the DEV-phase forbidden-ornament + adjective rendering gate over
//       {type, props, children} node trees (render-lane planted arms, 5.3-COMP-001);
//       throws an Error whose message starts with "VIOLATION: <class>" (the 5.2
//       planted-arm precedent, fail-closed). Audits the EVIDENCE-ROW subtree only —
//       never the page's framing copy (the leaning headline's evidence rides the
//       leaning family's claim row on the same screen; the headline gains no
//       separate ornament and is OUTSIDE the audited surface).

/** Runtime-composed specifier: the missing DEV module must never fail the suite at import. */
const EVIDENCE_MODULE_SPEC = "./palate-evidence" + ".ts";

interface FamilyEvidenceRow {
	readonly family: string;
	readonly liked: number;
	readonly loved: number;
	readonly observations: number;
}

interface IntensityEvidenceRow {
	readonly axis: PalateIntensityAxis;
	readonly pole: "low" | "high";
	readonly answered: number;
	readonly entryCount: number;
	readonly leaningWord: string;
	readonly oppositeWord: string;
}

interface PalateEvidenceModule {
	buildFamilyEvidenceRows(input: {
		readonly rows: readonly {
			readonly flavor_tags: readonly string[];
			readonly verdict: string | null;
		}[];
		readonly decision: PalateStateDecision;
		readonly familyForTag: (tagId: string) => string | null | undefined;
	}): readonly FamilyEvidenceRow[];
	buildIntensityEvidenceRows(input: {
		readonly decision: PalateStateDecision;
		readonly derivation: PalateDerivation;
		readonly endpointWords: Readonly<Record<PalateIntensityAxis, readonly [string, string]>>;
	}): readonly IntensityEvidenceRow[];
	auditEvidenceRendering(node: unknown): void;
}

let cachedModule: PalateEvidenceModule | null | undefined;

async function loadEvidenceModule(): Promise<PalateEvidenceModule | null> {
	if (cachedModule !== undefined) return cachedModule;
	try {
		cachedModule = (await import(EVIDENCE_MODULE_SPEC)) as unknown as PalateEvidenceModule;
	} catch {
		// RED state: the DEV-phase evidence module is absent (expected-vs-received below).
		cachedModule = null;
	}
	return cachedModule;
}

function requireEvidenceModule(
	mod: PalateEvidenceModule | null,
	caseId: string,
): PalateEvidenceModule {
	assert.ok(
		mod,
		`RED [${caseId}]: apps/mobile/src/data/palate-evidence.ts (the Story 5.3 evidence selection/composition + rendering-gate module) does not exist yet — the evidence-honesty layer is unimplemented`,
	);
	return mod;
}

// Hand-authored fixtures (independent oracles — never production helpers). The
// derivation objects are the LOCKED 5.1 engine output SHAPE, hand-authored to the
// honest pairing of each fixture (the builder must consume them verbatim, never
// re-derive). Resolver mirrors the page's exact-match lexicon projection contract.
const familyForTag = (tagId: string): string | undefined =>
	({ "smoke-a": "Smoke", "peat-a": "Smoke", "oak-a": "Wood" })[tagId];

const row = (
	tags: readonly string[],
	verdict: string | null,
): { readonly flavor_tags: readonly string[]; readonly verdict: string | null } => ({
	flavor_tags: tags,
	verdict,
});

type PalateSubsection = Extract<PalateStateDecision, { state: "full" }>["subsections"][number];

function fullDecision(
	entryCount: number,
	subsections: readonly PalateSubsection[],
	leaning: string | null = "Smoke",
): PalateStateDecision {
	return { state: "full", entryCount, leaning, subsections };
}

const familySubsection = (family: string, observations: number, claimAllowed: boolean) => ({
	subsection: "family" as const,
	family,
	observations,
	claimAllowed,
});
const axisSubsection = (
	axis: PalateIntensityAxis,
	observations: number,
	claimAllowed: boolean,
) => ({ subsection: "axis" as const, axis, observations, claimAllowed });

const familyClaim = (
	family: string,
	observations: number,
): PalateDerivation["flavor"]["families"][number] => ({
	family,
	observations,
	tags: [],
});

const intensityClaim = (
	axis: PalateIntensityAxis,
	answered: number,
	pole: "low" | "high" | null,
): PalateDerivation["intensity"][number] => ({ axis, answered, pole });

function derivationFixture(overrides: Partial<PalateDerivation> = {}): PalateDerivation {
	return {
		...{
			flavor: { families: [], leaning: null },
			intensity: [
				intensityClaim("sweetDry", 0, null),
				intensityClaim("lightFull", 0, null),
				intensityClaim("smoothPunchy", 0, null),
			],
		},
		...overrides,
	};
}

const ENDPOINT_WORDS: Record<PalateIntensityAxis, readonly [string, string]> = {
	sweetDry: ["Sweet", "Dry"],
	lightFull: ["Light", "Full"],
	smoothPunchy: ["Smooth", "Punchy"],
};

// F063 (M4): the file's arms grouped under one module subject
// (suite-level failure label; interleaved harness defs ride inside the
// describe scope; assertions byte-preserved, nothing moved).
describe("palate evidence composition + rendering-gate detectors (5.3-UNIT-001 U01)", () => {
	test("5.3-UNIT-001 U01-1 [P0] denominator pairing: k = membership-set Liked/Loved rows counted in ONE pass over the same supporting set, n = the locked derivation observations verbatim — a fixture where naive per-tag counting diverges — RED: the evidence module does not exist", async () => {
		const mod = requireEvidenceModule(await loadEvidenceModule(), "5.3-UNIT-001 U01-1");
		// Smoke: r1 carries TWO same-family tags yet counts ONCE (membership set);
		// naive per-tag counting would claim k=3/n=4 in each word's column. Wood:
		// one Liked and one Loved across its three supporting pours.
		const rows = [
			row(["smoke-a", "peat-a"], "Loved"),
			row(["smoke-a"], "Liked"),
			row(["smoke-a"], "Loved"),
			row(["oak-a"], null),
			row(["oak-a"], "Loved"),
			row(["oak-a"], "Liked"),
		];
		const decision = fullDecision(6, [
			familySubsection("Smoke", 3, true),
			familySubsection("Wood", 3, true),
		]);

		const out = mod.buildFamilyEvidenceRows({ rows, decision, familyForTag });
		assert.deepEqual(out, [
			{ family: "Smoke", liked: 1, loved: 2, observations: 3 },
			{ family: "Wood", liked: 1, loved: 1, observations: 3 },
		]);
	});

	// 5.3 remediation wave 1 (membership-set-cross-family-row-unpinned): the
	// cross-family sibling the U01 fixtures never instantiated — ONE entry whose
	// tags resolve to TWO different families (smoke + oak) is an ordinary
	// reachable row through palate-read.ts. The delivered membership-set builder
	// counts that row's Loved verdict in BOTH families' k (the engine already
	// counts it in both families' observations), so k <= n holds per family.
	// Mutation-in-head: a first-family-wins builder yields Wood loved 0 and this
	// arm fails.
	test("5.3-UNIT-001 U01-1 sibling [P0] cross-family membership (5.3 remediation wave 1): an entry resolving to TWO families counts in BOTH families' supporting sets — its verdict contributes k to each family it supports — RED at the remediation base 18949d9 by design, GREEN only with the delivered membership-set builder", async () => {
		const mod = requireEvidenceModule(await loadEvidenceModule(), "5.3-UNIT-001 U01-1 sibling");
		const rows = [
			row(["smoke-a", "oak-a"], "Loved"),
			row(["smoke-a"], "Loved"),
			row(["oak-a"], null),
		];
		const decision = fullDecision(3, [
			familySubsection("Smoke", 2, true),
			familySubsection("Wood", 2, true),
		]);
		const out = mod.buildFamilyEvidenceRows({ rows, decision, familyForTag });
		assert.deepEqual(out, [
			{ family: "Smoke", liked: 0, loved: 2, observations: 2 },
			{ family: "Wood", liked: 0, loved: 1, observations: 2 },
		]);
	});

	test("5.3-UNIT-001 U01-2 [P0] k <= n invariant: multi-tag same-family entries count ONCE; every-supporting-row-Loved still satisfies k == n; seeded sweep asserts both counts <= n for every family — RED: the evidence module does not exist", async () => {
		const mod = requireEvidenceModule(await loadEvidenceModule(), "5.3-UNIT-001 U01-2");
		const rows = [
			row(["smoke-a", "peat-a"], "Loved"),
			row(["smoke-a"], "Loved"),
			row(["smoke-a"], "Loved"),
		];
		const decision = fullDecision(3, [familySubsection("Smoke", 3, true)]);
		const out = mod.buildFamilyEvidenceRows({ rows, decision, familyForTag });
		assert.deepEqual(out, [{ family: "Smoke", liked: 0, loved: 3, observations: 3 }]);
		for (const evidence of out) {
			assert.ok(
				evidence.loved <= evidence.observations,
				`Loved k <= n must hold for every family (got ${evidence.loved} > ${evidence.observations})`,
			);
			assert.ok(
				evidence.liked <= evidence.observations,
				`Liked k <= n must hold for every family (got ${evidence.liked} > ${evidence.observations})`,
			);
		}
	});

	test("5.3-UNIT-001 U01-3 [P0] absent/null verdict = absence: such rows stay inside n (supporting membership) but never enter either count; nothing is invented as Liked or Loved — RED: the evidence module does not exist", async () => {
		const mod = requireEvidenceModule(await loadEvidenceModule(), "5.3-UNIT-001 U01-3");
		const rows = [
			row(["oak-a"], "Loved"),
			row(["oak-a"], "Liked"),
			row(["oak-a"], "Fine"),
			row(["oak-a"], null),
		];
		const decision = fullDecision(4, [familySubsection("Wood", 4, true)]);
		const out = mod.buildFamilyEvidenceRows({ rows, decision, familyForTag });
		assert.deepEqual(out, [{ family: "Wood", liked: 1, loved: 1, observations: 4 }]);
	});

	// 2026-10-31 founder decision (I/O matrix row "Family with neither word"):
	// Disliked/Fine/null are stored absences for BOTH reporting words — the row
	// still renders with BOTH fractions at zero over the same denominator (zeros
	// are shown, never omitted). Mutation-in-head: a Loved-only builder fails the
	// Liked half; a designer who skips zero counts fails the deepEqual.
	test("5.3-UNIT-001 U01-3 sibling [P0] a family with neither reporting word composes ZERO for both verdicts (Disliked/Fine/null are never counted) — zeros are shown, never omitted", async () => {
		const mod = requireEvidenceModule(await loadEvidenceModule(), "5.3-UNIT-001 U01-3 sibling");
		const rows = [
			row(["oak-a"], "Fine"),
			row(["oak-a"], "Disliked"),
			row(["oak-a"], null),
			row(["oak-a"], "Fine"),
		];
		const decision = fullDecision(4, [familySubsection("Wood", 4, true)]);
		const out = mod.buildFamilyEvidenceRows({ rows, decision, familyForTag });
		assert.deepEqual(out, [{ family: "Wood", liked: 0, loved: 0, observations: 4 }]);
	});

	test("5.3-UNIT-001 U01-4 [P0] retired/unknown tags contribute nothing: unresolved ids join no family — no k, no n, and NO fraction row for a family with zero supporting entries — RED: the evidence module does not exist", async () => {
		const mod = requireEvidenceModule(await loadEvidenceModule(), "5.3-UNIT-001 U01-4");
		const rows = [
			row(["ghost-a"], "Loved"),
			row(["ghost-a"], "Loved"),
			row(["oak-a"], "Loved"),
			row(["oak-a"], "Loved"),
			row(["oak-a"], "Loved"),
		];
		// The engine never emits a family claim with zero supporting entries, so the
		// decision carries NO subsection for the unresolved tags' would-be family.
		const decision = fullDecision(5, [familySubsection("Wood", 3, true)]);

		const out = mod.buildFamilyEvidenceRows({ rows, decision, familyForTag });
		assert.deepEqual(out, [{ family: "Wood", liked: 0, loved: 3, observations: 3 }]);
		assert.ok(
			!out.some((evidence) => evidence.family !== "Wood"),
			"no fraction row may be fabricated for a family with zero supporting entries",
		);
	});

	test("5.3-UNIT-001 U01-5 [P0] pole verbatim passthrough: intensity row inputs carry the locked engine pole verbatim (no recomputation from rows, no fork) — the builder receives NO rows at all — RED: the evidence module does not exist", async () => {
		const mod = requireEvidenceModule(await loadEvidenceModule(), "5.3-UNIT-001 U01-5");
		const decision = fullDecision(7, [
			axisSubsection("sweetDry", 4, true),
			axisSubsection("lightFull", 2, true),
			axisSubsection("smoothPunchy", 3, true),
		]);
		const derivation: PalateDerivation = derivationFixture({
			flavor: { families: [], leaning: null },
			intensity: [
				intensityClaim("sweetDry", 4, "low"),
				intensityClaim("lightFull", 2, null),
				intensityClaim("smoothPunchy", 3, "high"),
			],
		});
		const out = mod.buildIntensityEvidenceRows({
			decision,
			derivation,
			endpointWords: ENDPOINT_WORDS,
		});
		assert.deepEqual(out, [
			{
				axis: "sweetDry",
				pole: "low",
				answered: 4,
				entryCount: 7,
				leaningWord: "Sweet",
				oppositeWord: "Dry",
			},
			{
				axis: "smoothPunchy",
				pole: "high",
				answered: 3,
				entryCount: 7,
				leaningWord: "Punchy",
				oppositeWord: "Smooth",
			},
		]);
	});

	test("5.3-UNIT-001 U01-6 [P0] row-gating predicate: intensity inputs exist ONLY while claimAllowed AND pole != null — a tie (pole null) yields NO input; a below-floor axis yields NO input regardless of pole — RED: the evidence module does not exist", async () => {
		const mod = requireEvidenceModule(await loadEvidenceModule(), "5.3-UNIT-001 U01-6");
		const decision = fullDecision(9, [
			axisSubsection("sweetDry", 4, true),
			axisSubsection("lightFull", 3, true),
			axisSubsection("smoothPunchy", 2, false),
		]);
		const derivation: PalateDerivation = derivationFixture({
			flavor: { families: [], leaning: null },
			intensity: [
				intensityClaim("sweetDry", 4, "high"),
				intensityClaim("lightFull", 3, null),
				intensityClaim("smoothPunchy", 2, "low"),
			],
		});
		const out = mod.buildIntensityEvidenceRows({
			decision,
			derivation,
			endpointWords: ENDPOINT_WORDS,
		});
		assert.deepEqual(
			out.map((evidence) => evidence.axis),
			["sweetDry"],
		);
	});

	test("5.3-UNIT-001 U01-7 [P0] answered denominators: k = that slider's engine answered count verbatim; n = entryCount, NEVER the answered count (a crossed swap fails: 4 answered vs 7 entries) — RED: the evidence module does not exist", async () => {
		const mod = requireEvidenceModule(await loadEvidenceModule(), "5.3-UNIT-001 U01-7");
		const decision = fullDecision(7, [axisSubsection("sweetDry", 4, true)]);
		const derivation: PalateDerivation = derivationFixture({
			flavor: { families: [], leaning: null },
			intensity: [intensityClaim("sweetDry", 4, "high")],
		});
		const out = mod.buildIntensityEvidenceRows({
			decision,
			derivation,
			endpointWords: ENDPOINT_WORDS,
		});
		assert.deepEqual(out, [
			{
				axis: "sweetDry",
				pole: "high",
				answered: 4,
				entryCount: 7,
				leaningWord: "Dry",
				oppositeWord: "Sweet",
			},
		]);
		assert.notEqual(
			out[0]!.answered,
			out[0]!.entryCount,
			"fixture keeps k != n so a denominator swap cannot pass",
		);
	});

	test("5.3-UNIT-001 U01-8 [P0] positional composition inputs: (leaning, opposite) map from the INJECTED endpoint cells per axis with engine low = the left/lower endpoint, for BOTH poles on all three locked axes — RED: the evidence module does not exist", async () => {
		const mod = requireEvidenceModule(await loadEvidenceModule(), "5.3-UNIT-001 U01-8");
		const build = (poles: readonly ("low" | "high" | null)[]) =>
			mod.buildIntensityEvidenceRows({
				decision: fullDecision(6, [
					axisSubsection("sweetDry", 3, true),
					axisSubsection("lightFull", 3, true),
					axisSubsection("smoothPunchy", 3, true),
				]),
				derivation: derivationFixture({
					flavor: { families: [], leaning: null },
					intensity: [
						intensityClaim("sweetDry", 3, poles[0] ?? null),
						intensityClaim("lightFull", 3, poles[1] ?? null),
						intensityClaim("smoothPunchy", 3, poles[2] ?? null),
					],
				}),
				endpointWords: ENDPOINT_WORDS,
			});
		const lowHighLow = build(["low", "high", "low"]);
		assert.deepEqual(
			lowHighLow.map((evidence) => [evidence.axis, evidence.leaningWord, evidence.oppositeWord]),
			[
				["sweetDry", "Sweet", "Dry"],
				["lightFull", "Full", "Light"],
				["smoothPunchy", "Smooth", "Punchy"],
			],
		);
		const highLowHigh = build(["high", "low", "high"]);
		assert.deepEqual(
			highLowHigh.map((evidence) => [evidence.axis, evidence.leaningWord, evidence.oppositeWord]),
			[
				["sweetDry", "Dry", "Sweet"],
				["lightFull", "Light", "Full"],
				["smoothPunchy", "Punchy", "Smooth"],
			],
		);
	});

	test("5.3-UNIT-001 U01-9 [P0] below-floor evidence-or-silence (UX-DR6): a below-floor family subsection produces NO fraction input and a below-floor axis produces NO intensity input — silence at the data layer, never invented copy — RED: the evidence module does not exist", async () => {
		const mod = requireEvidenceModule(await loadEvidenceModule(), "5.3-UNIT-001 U01-9");
		const rows = [row(["smoke-a"], "Loved"), row(["oak-a"], null)];
		const decision = fullDecision(2, [
			familySubsection("Smoke", 1, false),
			familySubsection("Wood", 1, false),
			axisSubsection("sweetDry", 1, false),
			axisSubsection("lightFull", 0, false),
			axisSubsection("smoothPunchy", 0, false),
		]);
		const derivation: PalateDerivation = derivationFixture({
			flavor: { families: [familyClaim("Smoke", 1), familyClaim("Wood", 1)], leaning: "Smoke" },
			intensity: [
				intensityClaim("sweetDry", 1, "low"),
				intensityClaim("lightFull", 0, null),
				intensityClaim("smoothPunchy", 0, null),
			],
		});
		assert.deepEqual(mod.buildFamilyEvidenceRows({ rows, decision, familyForTag }), []);
		assert.deepEqual(
			mod.buildIntensityEvidenceRows({ decision, derivation, endpointWords: ENDPOINT_WORDS }),
			[],
		);
	});

	// 5.3 remediation wave 1 (ornament-gate-disguise-breadth-gap): the extended
	// rendering-gate detectors are Node-lane provable — the rank class also covers
	// ordinal ranks SPELLED OUT and the chart class also covers the styled-bars
	// SIBLING STRUCTURE (>=2 children each carrying style.height, carrier names
	// irrelevant). Mutation-in-head: both planted trees stay green at the
	// remediation base 18949d9 (the canonical-only detectors match neither), so
	// these arms are the class closures' proving checks. The state-driven count-up
	// residual rides no serializable carrier and is recorded, never arm-planted.
	test("5.3-UNIT-001 U01-gate sibling [P0] extended rendering-gate detectors (5.3 remediation wave 1): a spelled ordinal rank throws VIOLATION: rank and a neutral-carrier styled-bars tree throws VIOLATION: chart, while the honest composed rows and a lone height-bearing child stay clean", async () => {
		const mod = requireEvidenceModule(await loadEvidenceModule(), "5.3-UNIT-001 U01-gate sibling");
		assert.throws(
			() =>
				mod.auditEvidenceRendering({
					type: "Text",
					props: {},
					children: ["Second most poured spirit"],
				}),
			/VIOLATION: rank/,
		);
		assert.throws(
			() =>
				mod.auditEvidenceRendering({
					type: "View",
					props: { testID: "palate-evidence-bars" },
					children: [
						{ type: "View", props: { style: { height: 24 } }, children: [] },
						{ type: "View", props: { style: { height: 48 } }, children: [] },
					],
				}),
			/VIOLATION: chart/,
		);
		// Pass controls: the sanctioned composed shapes carry no ordinal word and no
		// height style; a lone height-bearing sibling is not a chart (>=2 threshold).
		assert.doesNotThrow(() =>
			mod.auditEvidenceRendering({
				type: "Text",
				props: {},
				children: ["Smoke — 1 of 3 Liked · 2 of 3 Loved"],
			}),
		);
		assert.doesNotThrow(() =>
			mod.auditEvidenceRendering({
				type: "Text",
				props: {},
				children: ["You lean Dry over Sweet (3 of 14 answered)"],
			}),
		);
		assert.doesNotThrow(() =>
			mod.auditEvidenceRendering({
				type: "View",
				props: { testID: "palate-evidence-bar" },
				children: [{ type: "View", props: { style: { height: 24 } }, children: [] }],
			}),
		);
	});
});
