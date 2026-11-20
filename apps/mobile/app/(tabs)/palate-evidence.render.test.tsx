// UNIT-LEVEL (mocked expo-router + store bridges) — never cited as native navigation/routing proof.
//
// ATDD Story 2.4 — AC1 S2 home route (palate) — the palate half of the
// Coverage Plan S2-home-chrome route arms (design §Not in Scope: content/states
// belong to E5; the arm asserts the placeholder line + chrome absence only).
// Same contract shape as the catalog route arm; RED at baseline 8f218cb:
// app/(tabs)/palate.tsx absent — ERR_MODULE_NOT_FOUND names the route module.

import { afterEach, beforeEach, describe, expect, jest, test } from "@jest/globals";

// Load-bearing statement barrier (w4ca-001/w4tq-001, wave 3): this type-only declaration splits
// the import list into two organizeImports chunks so biome cannot sort "@forgetfuldrinker/domain"
// (alphabetically first) above "@jest/globals". jest-hoist raises both jest.mock factories above
// the transpiled requires and lazily invokes the domain factory at that import's require, so
// `jest` must initialize FIRST; per-import biome-ignore pins and blank lines provably do not
// hold this order (biome 2.5.11 sorts across both — wave-3 evidence). Stripped at compile time;
// no runtime effect.
declare const biomeImportOrderBarrier: true;

import { derivePalate } from "@forgetfuldrinker/domain";
import { CtaButton } from "@forgetfuldrinker/ui-native";
import { act, render, screen, userEvent, waitFor } from "@testing-library/react-native";
import {
	AccessibilityInfo,
	ActivityIndicator,
	FlatList,
	Platform,
	Pressable,
	RefreshControl,
	ScrollView,
	Text,
} from "react-native";
import { __control } from "../../src/__mocks__/expo-router.ts";
import { takeClaimIntent } from "../../src/data/catalog-claim-intent.ts";
import {
	type CatalogRawRow,
	projectCatalogRows,
	readCatalogRows,
} from "../../src/data/catalog-read.ts";
import { type PalateRawRow, readPalateRows } from "../../src/data/palate-read.ts";
import * as runtimeAccess from "../../src/data/runtime-access.ts";
import { tabTopScrollRegistry } from "../../src/navigation/scroll-registry.ts";
import { strings } from "../../src/strings/en.ts";
import { catalogRow } from "../../src/test-fixtures/catalog-row.ts";
// Story 5.4 composed-journey harness: the landing half renders the catalog page
// against the same mocked read boundary the catalog render suite mocks (the
// palate page itself never imports catalog-read — the mock affects only the 5.4
// describe's Catalog renders).
import Catalog from "./catalog.tsx";
// Baseline 8f218cb: the route module below is the ATDD red — jest names the missing module
// at suite load (file-level red, 2.3 precedent).
import { default as Palate } from "./palate.tsx";

// Story 5.1 ATDD RED scaffold (test-design-story-5-1 §5.1-COMP-001): the recompute arms below
// ride ONLY existing seams (4.8 precedent — no not-yet-existing module mocks are pre-registered).
// The read seam is deferred-capable; the derivation spy seam (jest.mock("@forgetfuldrinker/domain") +
// derivePalate call-count/mapped-input pins, completing focus-count == recompute-count) plus the
// copy-free `palate-derivation-result` claims container are the RECORDED DEV-Task-3 seam
// injection. Today the placeholder page performs no read and renders no derivation body — the
// behavioral REDs below are exactly that absence, asserted as expected-vs-received.
//
// 5.1 remediation re-pin (ca-001; 4.7-C08 census precedent — sanctioned seam change with a
// recorded reason): the ATDD scaffold rode `readCatalogRows`, but the shared Catalog batched
// read is byte-frozen by the 4.1/4.2 anchored SELECT pins and the 4.3/4.4 AC6 read-seam
// fences ("the SELECT must gain nothing") and never selected the slider columns — intensity
// was permanently empty in production. The page now rides the dedicated `palate-read.ts`
// seam (same RowQuery/createStoreQuery pattern), so this harness mocks THAT boundary.
jest.mock("../../src/data/palate-read.ts", () => ({
	...jest.requireActual<typeof import("../../src/data/palate-read.ts")>(
		"../../src/data/palate-read.ts",
	),
	readPalateRows: jest.fn(
		jest.requireActual<typeof import("../../src/data/palate-read.ts")>(
			"../../src/data/palate-read.ts",
		).readPalateRows,
	),
}));

// Story 5.4 composed-journey harness (J01/C01-1 landing arms): the catalog page
// renders against a mocked catalog read boundary — same shape as the catalog
// render suite's mock; the palate-side describes never assert catalog internals
// beyond the landed visible state.
jest.mock("../../src/data/catalog-read.ts", () => ({
	...jest.requireActual<typeof import("../../src/data/catalog-read.ts")>(
		"../../src/data/catalog-read.ts",
	),
	readCatalogRows: jest.fn(
		jest.requireActual<typeof import("../../src/data/catalog-read.ts")>(
			"../../src/data/catalog-read.ts",
		).readCatalogRows,
	),
	projectCatalogRows: jest.fn(),
}));

// Story 5.1 DEV-Task-3 seam injection (recorded at ATDD — ledger Planned Green Path step 2):
// the derivation spy wraps the REAL engine (requireActual default) so the recompute arms pin
// derivation-count == focus-count and the mapped-input shape over the locked contract.
jest.mock("@forgetfuldrinker/domain", () => ({
	...jest.requireActual<typeof import("@forgetfuldrinker/domain")>("@forgetfuldrinker/domain"),
	derivePalate: jest.fn(
		jest.requireActual<typeof import("@forgetfuldrinker/domain")>("@forgetfuldrinker/domain")
			.derivePalate,
	),
}));

const mockReadPalateRows = jest.mocked(readPalateRows);
const mockDerivePalate = jest.mocked(derivePalate);
// Story 5.4 composed-journey handles (the landing half of the hop).
const mockReadCatalogRows = jest.mocked(readCatalogRows);
const mockProjectCatalogRows = jest.mocked(projectCatalogRows);
// The real engine delegation (restored per-test by the 5.2 describe below —
// clearAllMocks alone keeps a prior test's planted mockImplementation alive).
const realDerivePalate = jest.requireActual<typeof import("@forgetfuldrinker/domain")>(
	"@forgetfuldrinker/domain",
).derivePalate;

// 5.1 remediation (ca-001): the validated raw rows exactly as the REAL palate read
// boundary (`palate-read.ts`) hands them — the four stored-truth columns it selects
// and validates (flavor_tags parsed to string arrays; nullable slider REALs with the
// int defense: `null` unset, finite [0,1] values, malformed → absent). The scaffold's
// fabricated catalog-row shape (id/type/verdict/… fields the Catalog boundary never
// delivered, with the false "4.1 widened boundary shape" comment) is removed — this
// fixture IS the boundary shape now. No pinned mapped value changes.
const palateRows: readonly PalateRawRow[] = [
	{
		flavor_tags: ["smoke-a"],
		slider_sweet_dry: 0,
		slider_light_full: null,
		slider_smooth_punchy: 0.5,
		// 5.2 widening: the boundary shape now carries the validated verdict column;
		// absence stays absence (null) — the mapped derive input is unchanged.
		verdict: null,
	},
	{
		flavor_tags: ["oak-a"],
		slider_sweet_dry: null,
		slider_light_full: 1,
		slider_smooth_punchy: null,
		verdict: null,
	},
];

// F002 (H5): the Story 5.3 evidence-honesty, 5.4 claim-to-catalog, and
// 5.5 milestone-suggestion arms split from palate.render.test.tsx into this
// focused file (whole describes, assertions byte-preserved); the harness
// below (mocks, fixtures, helpers) is the VERBATIM twin of the original
// file's — the jest.mock hoisting discipline requires the full header per
// file. Sibling naming: the render lane's testMatch requires the
// `.render.test.tsx` suffix (the F001-discovered house form).

interface TreeNode {
	// `onPress` rides the probe seam: the C02-1 negative-promotion oracle asserts
	// the rendered fraction carries NO tap seam (navigation is 5.4's).
	// `style` rides the 5.4 w1 tap-target pin (serialized host styles).
	props?: { children?: unknown; testID?: string; onPress?: unknown; style?: unknown };
	children?: unknown;
}
// F002 (H5): the col-0 render-tree helpers the 5.3-5.5 arms consume
// ride here VERBATIM (collected from the original file's inter-describe
// region) — the shared harness twin plus these defs make this sibling
// self-contained.
function collectTexts(node: unknown): string[] {
	if (node === null || node === undefined) return [];
	if (typeof node === "string") return [node];
	if (Array.isArray(node)) return node.flatMap(collectTexts);
	const el = node as { children?: unknown; props?: { children?: unknown } };
	return collectTexts(el.props?.children ?? el.children);
}

function flattenedStyleOf(node: TreeNode): Record<string, unknown> {
	const style = node.props?.style;
	if (Array.isArray(style)) {
		return Object.assign(
			{},
			...style.filter((entry) => entry !== null && typeof entry === "object"),
		) as Record<string, unknown>;
	}
	return style !== null && typeof style === "object" ? (style as Record<string, unknown>) : {};
}

function findTestNode(node: unknown, testID: string): TreeNode | null {
	if (node === null || node === undefined || typeof node !== "object") return null;
	if (Array.isArray(node)) {
		for (const child of node) {
			const hit = findTestNode(child, testID);
			if (hit) return hit;
		}
		return null;
	}
	const element = node as TreeNode;
	if (element.props?.testID === testID) return element;
	for (const child of nodeChildren(element)) {
		const hit = findTestNode(child, testID);
		if (hit) return hit;
	}
	return null;
}

function countRolesIn(node: unknown, role: string): number {
	if (node === null || node === undefined || typeof node !== "object") return 0;
	if (Array.isArray(node)) return node.reduce((sum, child) => sum + countRolesIn(child, role), 0);
	const element = node as { props?: { accessibilityRole?: unknown; children?: unknown } };
	let count = element.props?.accessibilityRole === role ? 1 : 0;
	for (const child of nodeChildren(element)) count += countRolesIn(child, role);
	return count;
}

function groupIndexOf(container: TreeNode, match: string | RegExp): number | null {
	const children = nodeChildren(container);
	for (let index = 0; index < children.length; index += 1) {
		const child = children[index];
		if (typeof child === "string") continue;
		const texts = collectTexts(child);
		const hit =
			typeof match === "string" ? texts.includes(match) : texts.some((t) => match.test(t));
		if (hit) return index;
	}
	return null;
}

function pressabilityViolations(node: unknown): string[] {
	const violations: string[] = [];
	const walk = (current: unknown): void => {
		if (current === null || current === undefined || typeof current !== "object") return;
		const el = current as {
			props?: { onPress?: unknown; children?: unknown };
			children?: unknown;
		};
		if (el.props?.onPress !== undefined) violations.push("node carries an onPress handler");
		const children = el.props?.children ?? el.children;
		if (Array.isArray(children)) children.forEach(walk);
		else walk(children);
	};
	walk(node);
	return violations;
}
function nodeChildren(node: TreeNode): unknown[] {
	const raw = node.children !== undefined ? node.children : node.props?.children;
	if (raw === null || raw === undefined) return [];
	return Array.isArray(raw) ? raw : [raw];
}

function findOwnTextNode(node: unknown, text: string): TreeNode | null {
	if (node === null || node === undefined || typeof node !== "object") return null;
	if (Array.isArray(node)) {
		for (const child of node) {
			const hit = findOwnTextNode(child, text);
			if (hit) return hit;
		}
		return null;
	}
	const element = node as TreeNode;
	const own = collectTexts(element);
	if (own.length === 1 && own[0] === text) return element;
	for (const child of nodeChildren(element)) {
		const hit = findOwnTextNode(child, text);
		if (hit) return hit;
	}
	return null;
}

describe("Story 5.3 evidence honesty & claim rows (ATDD RED scaffold)", () => {
	// Hand-authored composed oracles from the pinned denominators (the probed real
	// engine output for this exact fixture: Smoke & Earth obs 7/k 5, Aged & Woody
	// obs 4/k 2, sweetDry answered 3 pole high, lightFull answered 1 below floor,
	// smoothPunchy answered 0; entryCount 14 → Full, leaning unchanged).
	// Em dash is U+2014. 5.3 remediation wave 1 (membership-set-cross-family-row-
	// unpinned): the fixture gains ONE cross-family row (smoke + oak tags) that
	// counts in BOTH families' supporting sets — every oracle re-pinned from the
	// ACTUAL probed engine output (a derivation error REDs with expected/received;
	// the assertion shape is never corrected instead).
	const FULL_CONTEXT_53 = "From your 14 pours:";
	// 2026-10-31 founder decision: both reporting verdicts compose inline.
	// Smoke & Earth supporting 7: 2 Liked / 5 Loved. Aged & Woody supporting 4:
	// 0 Liked / 2 Loved (same denominators, both words).
	const FRACTION_SMOKE = "Smoke & Earth — 2 of 7 Liked · 5 of 7 Loved";
	const FRACTION_WOOD = "Aged & Woody — 0 of 4 Liked · 2 of 4 Loved";
	const INTENSITY_ROW = "You lean Dry over Sweet (3 of 14 answered)";
	// Hand-authored (the 5.2 describe-scope constant is not visible here; the value
	// is the same frozen cell — independent oracle, never a cross-scope reference).
	const OBSERVATIONS_LABEL_53 = "So far, in counts";

	const row53 = (
		tags: readonly string[],
		verdict: "Disliked" | "Fine" | "Liked" | "Loved" | null,
		sliders: { sweetDry?: number; lightFull?: number } = {},
	): PalateRawRow => ({
		flavor_tags: tags,
		slider_sweet_dry: sliders.sweetDry ?? null,
		slider_light_full: sliders.lightFull ?? null,
		slider_smooth_punchy: null,
		verdict,
	});
	// 6 smoke (4 Loved/2 Liked) · 3 oak (1 Loved/1 Fine/1 absent) ·
	// 3 sweetDry 0.8 (2 Loved/1 Liked) · 1 lightFull 0.2 (absent) ·
	// 1 cross-family Loved row appended LAST (smoke + oak tags — 5.3 remediation
	// wave 1: counts in BOTH families' supporting sets) = 14 rows.
	const EVIDENCE_ROWS: readonly PalateRawRow[] = [
		row53(["flavor-smoke"], "Loved"),
		row53(["flavor-smoke"], "Loved"),
		row53(["flavor-smoke"], "Loved"),
		row53(["flavor-smoke"], "Loved"),
		row53(["flavor-smoke"], "Liked"),
		row53(["flavor-smoke"], "Liked"),
		row53(["flavor-oak"], "Loved"),
		row53(["flavor-oak"], "Fine"),
		row53(["flavor-oak"], null),
		row53([], "Loved", { sweetDry: 0.8 }),
		row53([], "Loved", { sweetDry: 0.8 }),
		row53([], "Liked", { sweetDry: 0.8 }),
		row53([], null, { lightFull: 0.2 }),
		row53(["flavor-smoke", "flavor-oak"], "Loved"),
	];

	interface PlantedNode {
		readonly type: string;
		readonly props: Record<string, unknown>;
		readonly children: readonly unknown[];
	}
	const plantedText = (text: string): PlantedNode => ({
		type: "Text",
		props: {},
		children: [text],
	});

	interface EvidenceGateModule {
		auditEvidenceRendering: (node: unknown) => void;
	}
	let cachedGate: EvidenceGateModule | null | undefined;
	function loadEvidenceGate(): EvidenceGateModule | null {
		if (cachedGate !== undefined) return cachedGate;
		try {
			// RED state: the DEV-phase evidence module (and its rendering gate) is
			// absent — the failed require is CAUGHT, never a suite-load failure.
			cachedGate = jest.requireActual<EvidenceGateModule>("../../src/data/palate-evidence.ts");
		} catch {
			cachedGate = null;
		}
		return cachedGate;
	}
	function requireEvidenceGate(caseId: string): EvidenceGateModule {
		const gate = loadEvidenceGate();
		if (!gate || typeof gate.auditEvidenceRendering !== "function") {
			throw new Error(
				`RED [${caseId}]: the DEV-phase forbidden-ornament/adjective rendering gate (auditEvidenceRendering in the Story 5.3 evidence module) does not exist yet — the planted violation renders uncaught`,
			);
		}
		return gate;
	}

	beforeEach(() => {
		expect(Platform.OS).toBe("ios");
		jest.clearAllMocks();
		__control.reset();
		runtimeAccess.setStoreRuntime(null);
		tabTopScrollRegistry.unregisterTabTopScroll("palate");
		mockDerivePalate.mockImplementation(realDerivePalate);
		mockReadPalateRows.mockResolvedValue(EVIDENCE_ROWS);
	});

	test("5.3-COMP-001 C01-2 [P0] family fraction rows render inline verbatim in engine first-discovery order — 5.4 SANCTIONED RE-PIN (explicit reason): the claim rows now carry the claim-to-catalog tap affordance (5.4-COMP-003 C03-3), so the 5.3 whole-tree no-tap pin narrows to the non-claim surfaces", async () => {
		const view = render(<Palate />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(screen.queryByTestId("palate-derivation-result")).not.toBeNull());
		// 5.2 anchor: the Full body itself renders (fixture truth — never a vacuous red).
		expect(screen.getByText(FULL_CONTEXT_53)).toBeTruthy();
		// The composed fractions ride their family claim rows verbatim.
		expect(screen.getByText(FRACTION_SMOKE)).toBeTruthy();
		expect(screen.getByText(FRACTION_WOOD)).toBeTruthy();
		// Engine first-discovery order: Smoke & Earth before Aged & Woody.
		const texts = collectTexts(view.toJSON());
		expect(texts.indexOf(FRACTION_SMOKE)).toBeGreaterThanOrEqual(0);
		expect(texts.indexOf(FRACTION_WOOD)).toBeGreaterThan(texts.indexOf(FRACTION_SMOKE));
		// Observations rows are untouched by 5.3 (still labeled as counts).
		expect(screen.getAllByText(OBSERVATIONS_LABEL_53).length).toBeGreaterThanOrEqual(1);
		// 5.4 SANCTIONED RE-PIN (explicit reason; 4.7→4.8 precedent): the family
		// claim rows and the headline now carry the sanctioned tap affordance, so
		// the 5.3 whole-tree "no tap handler" pin narrows to the non-claim
		// surfaces — the intensity tallies keep NO tap seam. The by-type Pressable
		// census was proven vacuous at 5.1 (the DS host node is not type-matchable
		// in this renderer), so the meaningful prohibition rides the pressability
		// probe over the tallies subtree.
		const talliesNode = findTestNode(view.toJSON(), "palate-tallies");
		if (!talliesNode) throw new Error("the tallies container must exist");
		expect(pressabilityViolations(talliesNode)).toEqual([]);
		await act(async () => __control.focus(null));
		view.unmount();
	});

	test("5.3-COMP-001 C01-3 [P0] intensity row renders the frozen template positionally only for claimAllowed + non-null-pole axes; below-floor arms keep exactly the 5.2 rendering — RED: no intensity row renders", async () => {
		const view = render(<Palate />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(screen.queryByTestId("palate-derivation-result")).not.toBeNull());
		expect(screen.getByText(FULL_CONTEXT_53)).toBeTruthy();
		// sweetDry: answered 3, pole high → positional fill from the endpoint cells
		// (engine high = the right/upper endpoint: Dry over Sweet).
		expect(screen.getByText(INTENSITY_ROW)).toBeTruthy();
		// The below-floor lightFull axis (answered 1) renders NO interpretive row —
		// its tally keeps counts only, exactly as 5.2 left it.
		const lightFullTally = findTestNode(view.toJSON(), "palate-axis-lightFull");
		if (!lightFullTally) throw new Error("the lightFull tally container must exist");
		expect(collectTexts(lightFullTally).some((t) => /You lean/.test(t))).toBe(false);
		expect(screen.queryByText(/You lean [^)]*Light/)).toBeNull();
		await act(async () => __control.focus(null));
		view.unmount();
	});

	test("5.3-COMP-001 C01-4 [P0] planted percentage ornament is REJECTED by the rendering gate — RED: no gate exists", () => {
		const gate = requireEvidenceGate("5.3-COMP-001 C01-4 percentage");
		expect(() => gate.auditEvidenceRendering(plantedText("62%"))).toThrow(/VIOLATION: percentage/);
	});

	test("5.3-COMP-001 C01-4 [P0] planted score ornament is REJECTED by the rendering gate — RED: no gate exists", () => {
		const gate = requireEvidenceGate("5.3-COMP-001 C01-4 score");
		expect(() => gate.auditEvidenceRendering(plantedText("Score: 8.2/10"))).toThrow(
			/VIOLATION: score/,
		);
	});

	test("5.3-COMP-001 C01-4 [P0] planted numeric-rank ornament is REJECTED by the rendering gate — RED: no gate exists", () => {
		const gate = requireEvidenceGate("5.3-COMP-001 C01-4 rank");
		expect(() => gate.auditEvidenceRendering(plantedText("Ranked 2nd"))).toThrow(/VIOLATION: rank/);
	});

	test("5.3-COMP-001 C01-4 [P0] planted chart artifact is REJECTED by the rendering gate — RED: no gate exists", () => {
		const gate = requireEvidenceGate("5.3-COMP-001 C01-4 chart");
		expect(() =>
			gate.auditEvidenceRendering({
				type: "View",
				props: { testID: "palate-evidence-chart" },
				children: [],
			}),
		).toThrow(/VIOLATION: chart/);
	});

	test("5.3-COMP-001 C01-4 [P0] planted radar plot is REJECTED by the rendering gate — RED: no gate exists", () => {
		const gate = requireEvidenceGate("5.3-COMP-001 C01-4 radar");
		expect(() =>
			gate.auditEvidenceRendering({
				type: "View",
				props: { testID: "palate-evidence-radar" },
				children: [],
			}),
		).toThrow(/VIOLATION: radar/);
	});

	test("5.3-COMP-001 C01-4 [P0] planted count-up animation is REJECTED by the rendering gate — RED: no gate exists", () => {
		const gate = requireEvidenceGate("5.3-COMP-001 C01-4 count-up");
		expect(() =>
			gate.auditEvidenceRendering({
				type: "Animated.Text",
				props: { testID: "palate-evidence-count-up" },
				children: ["7"],
			}),
		).toThrow(/VIOLATION: count-up/);
	});

	// 5.3 remediation wave 1 (ornament-gate-disguise-breadth-gap): the two
	// DISGUISED siblings the canonical planted arms never covered. Mutation-in-head
	// proven by the review: both planted carriers stay green at the remediation
	// base 18949d9 (the canonical-only detectors match neither), so these arms are
	// the class closures' proving checks — they fail without the fix.
	test("5.3-COMP-001 C01-4 [P0] planted DISGUISED spelled ordinal rank is REJECTED (rank word, no numeral — 5.3 remediation wave 1: stays green at 18949d9 by design, green only with the extended ordinal detector)", () => {
		const gate = requireEvidenceGate("5.3-COMP-001 C01-4 rank-spelled");
		expect(() => gate.auditEvidenceRendering(plantedText("Second most poured spirit"))).toThrow(
			/VIOLATION: rank/,
		);
	});

	test("5.3-COMP-001 C01-4 [P0] planted styled-bars chart with a NEUTRAL carrier is REJECTED (proportional sibling heights, no chart word — 5.3 remediation wave 1: stays green at 18949d9 by design, green only with the sibling-structure audit)", () => {
		const gate = requireEvidenceGate("5.3-COMP-001 C01-4 bars-structure");
		expect(() =>
			gate.auditEvidenceRendering({
				type: "View",
				props: { testID: "palate-evidence-bars" },
				children: [
					{ type: "View", props: { style: { height: 24 } }, children: [] },
					{ type: "View", props: { style: { height: 48 } }, children: [] },
				],
			}),
		).toThrow(/VIOLATION: chart/);
	});

	test("5.3-COMP-001 C01-4 [P0] rendered evidence surface contains NONE of the six ornament classes (gate over the real patterns/tallies subtrees) — RED: no gate exists", async () => {
		const gate = requireEvidenceGate("5.3-COMP-001 C01-4 inventory");
		const view = render(<Palate />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(screen.queryByTestId("palate-derivation-result")).not.toBeNull());
		const patterns = findTestNode(view.toJSON(), "palate-patterns");
		const tallies = findTestNode(view.toJSON(), "palate-tallies");
		if (!patterns || !tallies) throw new Error("the 5.2 patterns/tallies containers must exist");
		// 5.3 remediation wave 1: the extended detectors (spelled ordinal ranks;
		// bar-height sibling structure) must stay CLEAN over the real surface —
		// the audited evidence rows carry no ordinal words and zero height styles.
		expect(() => gate.auditEvidenceRendering(patterns)).not.toThrow();
		expect(() => gate.auditEvidenceRendering(tallies)).not.toThrow();
		await act(async () => __control.focus(null));
		view.unmount();
	});

	test("5.3-COMP-001 C01-5 [P0] adjective gate: an interpretive word rendering WITHOUT its attached count is REJECTED; the frozen composed rows are the pass controls — RED: no gate exists", () => {
		const gate = requireEvidenceGate("5.3-COMP-001 C01-5");
		// Planted: an interpretive claim with no attached count (a headline-shaped
		// rogue EVIDENCE row — the real headline lives outside the audited surface).
		expect(() => gate.auditEvidenceRendering(plantedText("Your palate leans Sweet."))).toThrow(
			/VIOLATION: adjective/,
		);
		// Pass controls: every sanctioned composed row rides its count.
		expect(() => gate.auditEvidenceRendering(plantedText(INTENSITY_ROW))).not.toThrow();
		expect(() => gate.auditEvidenceRendering(plantedText(FRACTION_SMOKE))).not.toThrow();
	});

	test("5.3-COMP-001 C01-6 [P1] NFR-12 word-form truthful semantics: the claim rows are readable text riding their counts with NO invented announcement — 5.4 SANCTIONED RE-PIN (explicit reason): the rows now carry the tap affordance, so the no-button-role pin becomes the exact per-claimAllowed-row button census", async () => {
		const view = render(<Palate />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(screen.queryByTestId("palate-derivation-result")).not.toBeNull());
		expect(screen.getByText(FULL_CONTEXT_53)).toBeTruthy();
		// Word-form truthful: the composed fraction/intensity rows are readable text.
		expect(screen.getByText(FRACTION_SMOKE)).toBeTruthy();
		expect(screen.getByText(INTENSITY_ROW)).toBeTruthy();
		// 5.4 SANCTIONED RE-PIN (explicit reason): the claim rows are now the
		// claim-to-catalog tap controls, so the patterns group carries EXACTLY one
		// button per claimAllowed family claim row (this fixture: Smoke & Earth
		// and Aged & Woody — both at the floor) — never a bare invented control.
		// The no-invented-announcement half stays byte-intact: no live region.
		const patterns = findTestNode(view.toJSON(), "palate-patterns");
		if (!patterns) throw new Error("the patterns container must exist");
		expect(countRolesIn(patterns, "button")).toBe(2);
		expect(screen.UNSAFE_queryAllByProps({ accessibilityLiveRegion: "polite" })).toHaveLength(0);
		expect(screen.UNSAFE_queryAllByProps({ accessibilityLiveRegion: "assertive" })).toHaveLength(0);
		await act(async () => __control.focus(null));
		view.unmount();
	});

	test("5.3-COMP-002 C02-1 [P0] negative promotion: the claim rows are the page's (render assertions ride the page body) and packages/ui-native stays untouched — 5.4 SANCTIONED RE-PIN (explicit reason): the tap seam now lives on the claim row's host control", async () => {
		const view = render(<Palate />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(screen.queryByTestId("palate-derivation-result")).not.toBeNull());
		expect(screen.getByText(FULL_CONTEXT_53)).toBeTruthy();
		// The claim-row render assertions live on the PAGE (RED at scaffold: no row).
		expect(screen.getByText(FRACTION_SMOKE)).toBeTruthy();
		expect(screen.getByText(INTENSITY_ROW)).toBeTruthy();
		// UX-DR9 negative promotion oracle: no new claim/evidence/fraction component
		// or export lands in packages/ui-native.
		const uiNative = jest.requireActual<typeof import("@forgetfuldrinker/ui-native")>(
			"@forgetfuldrinker/ui-native",
		) as unknown as Record<string, unknown>;
		expect(Object.keys(uiNative).filter((key) => /claim|evidence|fraction/i.test(key))).toEqual([]);
		// 5.4 SANCTIONED RE-PIN (explicit reason; 4.7→4.8 precedent): the 5.3
		// "no onPress seam on the fraction" pin is superseded — the tap seam is the
		// claim row's host control now. Function props are not serialized into the
		// render-tester JSON, so the seam is pinned structurally (EXACTLY ONE
		// button role on the family container — the host Pressable that replaced
		// the 5.3 header role) and behaviorally (pressing the composed fraction
		// pushes /(tabs)/catalog with NO params; the envelope write is
		// 5.4-COMP-001's pin).
		const familyNode = findTestNode(view.toJSON(), "palate-family-Smoke & Earth");
		if (!familyNode) throw new Error("the family container must exist");
		expect(countRolesIn(familyNode, "button")).toBe(1);
		expect(countRolesIn(familyNode, "header")).toBe(0);
		const user = userEvent.setup();
		await user.press(screen.getByText(FRACTION_SMOKE));
		expect(__control.calls).toEqual([{ method: "push", args: ["/(tabs)/catalog"] }]);
		await act(async () => __control.focus(null));
		view.unmount();
	});

	test("5.3-COMP-002 C02-2 [P0] structural preservation: evidence rows render INSIDE the preserved palate-patterns/palate-tallies separation, never as a new shared section — RED: no evidence rows render", async () => {
		const view = render(<Palate />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(screen.queryByTestId("palate-derivation-result")).not.toBeNull());
		const container = findTestNode(view.toJSON(), "palate-derivation-result");
		const patterns = findTestNode(view.toJSON(), "palate-patterns");
		const tallies = findTestNode(view.toJSON(), "palate-tallies");
		if (!container || !patterns || !tallies) {
			throw new Error("the 5.2 derivation-result/patterns/tallies containers must exist");
		}
		// Family fractions live inside the patterns group; intensity rows inside the
		// tallies group (5.2 structural separation preserved byte-green).
		expect(collectTexts(patterns)).toContain(FRACTION_SMOKE);
		expect(collectTexts(patterns)).toContain(FRACTION_WOOD);
		expect(collectTexts(tallies)).toContain(INTENSITY_ROW);
		// The two remain DISTINCT child groups of the derivation result.
		const patternsGroup = groupIndexOf(container, FRACTION_SMOKE);
		const talliesGroup = groupIndexOf(container, INTENSITY_ROW);
		expect(patternsGroup).not.toBeNull();
		expect(talliesGroup).not.toBeNull();
		expect(patternsGroup).not.toBe(talliesGroup);
		// The 2.4 chrome stays byte-identical: still exactly one plain ScrollView.
		expect(view.UNSAFE_queryAllByType(ScrollView as never)).toHaveLength(1);
		await act(async () => __control.focus(null));
		view.unmount();
	});
});

// Story 5.4 ATDD RED scaffold (test-design-story-5-4 §5.4-COMP-001/003 +
// E5-JOURNEY-001; story Task 1 interleave contract). RED reasons are behavioral:
// the claim rows and the headline are display-only Texts today (5.3-pinned), so
// every tap arm fails on the recorded router calls / landed visible state, while
// the non-tappable negatives and their planted probe arms pass against the
// display-only body BY DESIGN (their planted probes still prove the probes work).
// Seeded-corpus oracles are HAND-AUTHORED from the probed real engine output for
// these exact fixtures (5.3 precedent; a derivation error REDs with
// expected-vs-received, never silently corrected).
//
// Nav corpus (10 pours → Full, leaning Fruit — unique max): Fruit supporting set
// 5 (labels "Tropical Fruit" ×4 + "Dried Fruit" ×1 — label geography COOPERATES
// with the family-word query), Smoke & Earth 3 (at floor), Aged & Woody 2 (below
// floor), sweetDry answered 3 pole high.
describe("Story 5.4 claim-to-catalog navigation (ATDD RED scaffold)", () => {
	const NAV_CONTEXT = "From your 10 pours:";
	const HEADLINE_FRUIT = "Your palate leans Fruit.";
	const CLAIM_FRUIT = "Fruit — 1 of 5 Liked · 4 of 5 Loved";
	const CLAIM_SMOKE = "Smoke & Earth — 1 of 3 Liked · 1 of 3 Loved";
	const CLAIM_SMOKE_FAMILY_QUERY = "Smoke & Earth";
	const INTENSITY_ROW_54 = "You lean Dry over Sweet (3 of 10 answered)";
	const BELOW_FLOOR_FAMILY = "Aged & Woody";
	const FRUIT_LANDED_IDS = ["e1", "e2", "e3", "e4", "e5"];

	const row54 = (
		tags: readonly string[],
		verdict: "Disliked" | "Fine" | "Liked" | "Loved" | null,
		sweetDry: number | null = null,
	): PalateRawRow => ({
		flavor_tags: tags,
		slider_sweet_dry: sweetDry,
		slider_light_full: null,
		slider_smooth_punchy: null,
		verdict,
	});

	const NAV_ROWS: readonly PalateRawRow[] = [
		row54(["flavor-tropical"], "Loved", 0.8),
		row54(["flavor-tropical"], "Loved", 0.8),
		row54(["flavor-tropical"], "Loved"),
		row54(["flavor-tropical"], "Liked", 0.8),
		row54(["flavor-dried-fruit"], "Loved"),
		row54(["flavor-smoke"], "Loved"),
		row54(["flavor-smoke"], "Liked"),
		row54(["flavor-smoke"], null),
		row54(["flavor-vanilla"], "Fine"),
		row54(["flavor-vanilla"], null),
	];

	// Held-label arm's deferred corpus: Fruit drops below the floor and Smoke &
	// Earth becomes the unique-max leaning — a mid-recompute re-derivation would
	// compose "Smoke & Earth"; the HELD row's label must win.
	const SWAPPED_ROWS: readonly PalateRawRow[] = [
		row54(["flavor-tropical"], "Loved"),
		row54(["flavor-tropical"], "Liked"),
		row54(["flavor-smoke"], "Loved"),
		row54(["flavor-smoke"], "Loved"),
		row54(["flavor-smoke"], "Liked"),
		row54(["flavor-smoke"], "Liked"),
		row54(["flavor-smoke"], null),
		row54(["flavor-vanilla"], "Fine"),
		row54(["flavor-vanilla"], "Liked"),
		row54(["flavor-vanilla"], null),
	];

	// Below-floor-leaning corpus (4 pours → Emerging): Fruit obs 2 is the unique
	// max yet below the floor — NO headline, NO claim rows, nothing tappable.
	const BELOW_FLOOR_ROWS: readonly PalateRawRow[] = [
		row54(["flavor-tropical"], "Loved"),
		row54(["flavor-tropical"], "Liked"),
		row54(["flavor-smoke"], "Fine"),
		row54(["flavor-vanilla"], "Liked"),
	];

	const navCatalogRow = (
		id: string,
		distillery: string,
		expression: string,
		verdict: "Disliked" | "Fine" | "Liked" | "Loved",
		flavor_tags: readonly string[],
	): CatalogRawRow =>
		catalogRow({
			id,
			distillery,
			expression,
			verdict,
			flavor_tags: [...flavor_tags],
		});

	// The catalog half of the seeded corpus: the SAME ten pours as NAV_ROWS
	// (hand-aligned; the equality oracle is the hand-authored supporting id set,
	// never a production helper). Names/notes/origins stay clean of the word
	// "fruit" so the cooperating label geography holds exactly.
	const NAV_CATALOG_ROWS: readonly CatalogRawRow[] = [
		navCatalogRow("e1", "Ardbeg", "Wee Beastie", "Loved", ["flavor-tropical"]),
		navCatalogRow("e2", "Glenmorangie", "The Original", "Loved", ["flavor-tropical"]),
		navCatalogRow("e3", "Springbank", "10", "Loved", ["flavor-tropical"]),
		navCatalogRow("e4", "Highland Park", "12", "Liked", ["flavor-tropical"]),
		navCatalogRow("e5", "Talisker", "10", "Loved", ["flavor-dried-fruit"]),
		navCatalogRow("e6", "Lagavulin", "16", "Loved", ["flavor-smoke"]),
		navCatalogRow("e7", "Ardbeg", "Uigeadail", "Liked", ["flavor-smoke"]),
		navCatalogRow("e8", "Caol Ila", "12", "Fine", ["flavor-smoke"]),
		navCatalogRow("e9", "Glenfiddich", "15", "Fine", ["flavor-vanilla"]),
		navCatalogRow("e10", "Balvenie", "DoubleWood", "Liked", ["flavor-vanilla"]),
	];

	const projectNavRows = (rows: readonly CatalogRawRow[]) =>
		rows.map((row) => {
			const displayName = [row.distillery, row.expression].filter(Boolean).join(" ");
			return {
				id: row.id,
				displayName,
				meta: ["Scotch", row.origin].filter(Boolean).join(" · "),
				verdict: row.verdict,
				verdictIcon:
					row.verdict === "Loved"
						? "⭐"
						: row.verdict === "Liked"
							? "👍"
							: row.verdict === "Fine"
								? "😐"
								: "👎",
				accessibilityLabel: displayName,
			};
		});

	/** Null-guarded lookup (5.3 precedent): a missing container must fail the arm,
	 *  never satisfy a probe vacuously. */
	function requireTestNode(testID: string): TreeNode {
		const node = findTestNode(view!.toJSON(), testID);
		if (!node) throw new Error(`the ${testID} container must exist`);
		return node;
	}

	function selectedChipNames54(): string[] {
		return ["Filter: All"].filter(
			(name) => screen.getByRole("button", { name }).props.accessibilityState?.selected === true,
		);
	}

	function landedCatalogIds(): string[] {
		const list = view!.UNSAFE_getByType(FlatList as never).props as {
			data: Array<{ id: string }>;
		};
		return list.data.map((row) => row.id);
	}

	let view: ReturnType<typeof render> | undefined;

	beforeEach(() => {
		expect(Platform.OS).toBe("ios");
		jest.clearAllMocks();
		__control.reset();
		runtimeAccess.setStoreRuntime(null);
		tabTopScrollRegistry.unregisterTabTopScroll("palate");
		mockDerivePalate.mockImplementation(realDerivePalate);
		mockReadPalateRows.mockResolvedValue(NAV_ROWS);
		mockReadCatalogRows.mockResolvedValue(NAV_CATALOG_ROWS);
		mockProjectCatalogRows.mockImplementation(async (rows) =>
			projectNavRows(rows as readonly CatalogRawRow[]),
		);
	});

	test("5.4-COMP-001 C01-1 [P0] tapping a claimAllowed family claim row pushes /(tabs)/catalog with NO params — RED: no tap affordance exists", async () => {
		view = render(<Palate />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(screen.queryByTestId("palate-derivation-result")).not.toBeNull());
		// Fixture truth guard: the Smoke & Earth row is a claimAllowed NON-leaning
		// claim row (the leaning Fruit headline is C01-4's arm).
		expect(screen.getByText(CLAIM_SMOKE)).toBeTruthy();
		const user = userEvent.setup();
		await user.press(screen.getByText(CLAIM_SMOKE));
		expect(__control.calls).toEqual([{ method: "push", args: ["/(tabs)/catalog"] }]);
		await act(async () => __control.focus(null));
		view.unmount();
	});

	test("5.4-COMP-001 C01-1b [P1] the family landing is the claim's supporting n-set — tapping the Smoke & Earth claim row lands its three family pours (defect-fix re-pin, 2026-11-13: the former recorded no-results limitation is superseded because the family label is now a searchable fact, per the 5.4 contract)", async () => {
		view = render(<Palate />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(screen.queryByTestId("palate-derivation-result")).not.toBeNull());
		expect(screen.getByText(CLAIM_SMOKE)).toBeTruthy();
		const user = userEvent.setup();
		await user.press(screen.getByText(CLAIM_SMOKE));
		expect(__control.calls).toEqual([{ method: "push", args: ["/(tabs)/catalog"] }]);
		await act(async () => __control.focus(null));
		view.unmount();
		__control.reset();
		view = render(<Catalog />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(mockReadCatalogRows).toHaveBeenCalledTimes(1));
		// Defect fix (2026-11-13): the family label "Smoke & Earth" resolves to a
		// family fact for every stored flavor-smoke tag, so the landing is the
		// claim's SUPPORTING SET (e6/e7/e8) — never the frozen no-results state
		// the former recorded limitation pinned.
		expect(
			(screen.getByPlaceholderText(strings.catalogSearchPlaceholder).props.value as string) ?? "",
		).toBe(CLAIM_SMOKE_FAMILY_QUERY);
		expect(selectedChipNames54()).toEqual(["Filter: All"]);
		expect(landedCatalogIds()).toEqual(["e6", "e7", "e8"]);
		expect(screen.queryByText(strings.catalogNoResultsBody)).toBeNull();
	});

	test("5.4-COMP-001 C01-1 [P0] the tap composes the HELD subsection label verbatim during an async recompute and the landing shows it — RED: no affordance, no consumption", async () => {
		view = render(<Palate />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(screen.queryByTestId("palate-derivation-result")).not.toBeNull());
		// Defer the second recompute; the previous result stays rendered display-only.
		let resolveSecond!: (rows: readonly PalateRawRow[]) => void;
		mockReadPalateRows.mockImplementationOnce(
			() => new Promise<readonly PalateRawRow[]>((resolve) => (resolveSecond = resolve)),
		);
		await act(async () => __control.focus(null));
		await act(async () => __control.focus("root"));
		expect(mockReadPalateRows).toHaveBeenCalledTimes(2);
		// Tap the HELD Fruit claim row while the recompute is pending.
		const user = userEvent.setup();
		await user.press(screen.getByText(CLAIM_FRUIT));
		expect(__control.calls).toEqual([{ method: "push", args: ["/(tabs)/catalog"] }]);
		// Resolve into the swapped corpus: a mid-recompute re-derivation would
		// compose "Smoke & Earth" — the landed query must stay the HELD label.
		await act(async () => resolveSecond(SWAPPED_ROWS));
		await waitFor(() => expect(mockDerivePalate).toHaveBeenCalledTimes(2));
		await act(async () => __control.focus(null));
		view.unmount();
		__control.reset();
		view = render(<Catalog />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(mockReadCatalogRows).toHaveBeenCalledTimes(1));
		const field = screen.getByPlaceholderText(strings.catalogSearchPlaceholder);
		expect((field.props.value as string) ?? "").toBe("Fruit");
	});

	test("5.4-COMP-001 C01-4 [P0] the rendered headline claim is tappable with the SAME composition — the tap writes {queryText: leaning family, verdict: null} and the landing filters exactly the leaning family's supporting set with the chip assigned All (w1 remediation: the landing-composition half is pinned, mirroring the held-label arm)", async () => {
		view = render(<Palate />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(screen.queryByTestId("palate-derivation-result")).not.toBeNull());
		expect(screen.getByText(HEADLINE_FRUIT)).toBeTruthy();
		const user = userEvent.setup();
		await user.press(screen.getByText(HEADLINE_FRUIT));
		expect(__control.calls).toEqual([{ method: "push", args: ["/(tabs)/catalog"] }]);
		// w1 remediation (headline-tap-composition-unpinned): the composition half.
		// The landed query must be the LEANING FAMILY LABEL — never the composed
		// headline sentence — so the landing filters exactly the leaning family's
		// supporting n-set with the chip assigned All. Plant proof (w1
		// falsifiability, recorded + reverted): with the headline onPress composing
		// the sentence itself, this arm FAILS on the landed field while the
		// push-only half above stays green.
		await act(async () => __control.focus(null));
		view.unmount();
		__control.reset();
		view = render(<Catalog />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(mockReadCatalogRows).toHaveBeenCalledTimes(1));
		expect(
			(screen.getByPlaceholderText(strings.catalogSearchPlaceholder).props.value as string) ?? "",
		).toBe("Fruit");
		expect(selectedChipNames54()).toEqual(["Filter: All"]);
		expect(landedCatalogIds()).toEqual(FRUIT_LANDED_IDS);
	});

	test("5.4-REM-001 T01-1 [P0] BOTH claim tap targets meet the platform minimum touch target — the family claim row and the headline host each carry minHeight = platformConstants.tapTarget (44pt/48dp, the catalog-row precedent; w1 remediation: the bare-Pressable hosts rendered at the child Text's bare line box, below the floor every other tappable surface enforces)", async () => {
		view = render(<Palate />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(screen.queryByTestId("palate-derivation-result")).not.toBeNull());
		// The serialized host style is the toJSON-layout pin (RNTL runs no layout
		// pass; the 4.1-C02 catalog-row precedent pins the same floor the same way
		// through the same platformConstants source).
		const tapTargetFloor = 44;
		const claimHost = requireTestNode("palate-claim-Fruit");
		const headlineHost = requireTestNode("palate-headline-claim");
		expect(flattenedStyleOf(claimHost).minHeight).toBe(tapTargetFloor);
		expect(flattenedStyleOf(headlineHost).minHeight).toBe(tapTargetFloor);
		// The composed text/styles ride the child Text unchanged (typography and
		// spacing preserved; only the HOST gains the floor).
		expect(screen.getByText(CLAIM_FRUIT)).toBeTruthy();
		expect(screen.getByText(HEADLINE_FRUIT)).toBeTruthy();
		await act(async () => __control.focus(null));
		view.unmount();
	});

	test("5.4-COMP-001 C01-4 [P0] a leaning WITHOUT its claimAllowed subsection renders NO headline and NO affordance — a headline tap there would invent a claim (guard: passes while nothing is tappable)", async () => {
		mockReadPalateRows.mockResolvedValue(BELOW_FLOOR_ROWS);
		view = render(<Palate />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(screen.queryByTestId("palate-derivation-result")).not.toBeNull());
		expect(screen.queryByText(/Your palate leans/)).toBeNull();
		expect(screen.queryByText(CLAIM_FRUIT)).toBeNull();
		expect(view.UNSAFE_queryAllByType(Pressable as never)).toHaveLength(0);
		expect(pressabilityViolations(view.toJSON())).toEqual([]);
		await act(async () => __control.focus(null));
		view.unmount();
	});
});
