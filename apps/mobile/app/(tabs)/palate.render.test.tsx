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

import { platformConstants } from "@forgetfuldrinker/design-tokens";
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

describe("S2-home route (tabs)/palate (unit-level)", () => {
	// 5.1 re-pin (4.7-C08 census precedent; sanctioned by the atdd ledger Planned Green Path
	// step 2): Story 5.1 replaced the placeholder body with the derivation recompute harness —
	// the tombstoned placeholder cell is a NEVER-RENDERS anti-regression oracle. On a bare
	// mount (pre-first-focus) no read has landed, so the copy-free page holds bare 2.4 chrome.
	test("renders a tree on bare mount; the tombstoned 2.4 placeholder body never renders (5.1 re-pin of the placeholder arm)", () => {
		const { toJSON } = render(<Palate />);
		const tree = toJSON();
		expect(tree).not.toBeNull();
		// (message kept as a comment: @jest/expect@29.7 types both expect() and
		// matchers 1-arg — custom failure messages are untypeable in this lane)
		expect(collectTexts(toJSON())).not.toContain(strings.palatePlaceholderBody);
		expect(screen.queryByTestId("palate-derivation-result")).toBeNull();
	});

	test("renders NO chrome of its own (the group layout owns BottomBar + GlobalHeader)", () => {
		render(<Palate />);
		expect(screen.queryByTestId("global-bottom-bar")).toBeNull();
		expect(screen.queryByTestId("global-header")).toBeNull();
	});
});

function collectTexts(node: unknown): string[] {
	if (node === null || node === undefined) return [];
	if (typeof node === "string") return [node];
	if (Array.isArray(node)) return node.flatMap(collectTexts);
	const el = node as { children?: unknown; props?: { children?: unknown } };
	return collectTexts(el.props?.children ?? el.children);
}

describe("Story 5.1 palate recompute discipline (ATDD RED scaffold — the placeholder body recomputes nothing)", () => {
	beforeEach(() => {
		jest.clearAllMocks();
		__control.reset();
		runtimeAccess.setStoreRuntime(null);
		// Harness reset of the app-local registry singleton: the intended REDs below abort
		// mid-test, and __control.reset() drops the focus double's cleanup records without
		// running them — without this reset a leaked "palate" registration would poison the
		// P06-4 chrome guard's pre-focus assertion (oracle defect corrected in-file, 4.8-C07
		// UNSAFE_queryAllByType precedent class).
		tabTopScrollRegistry.unregisterTabTopScroll("palate");
		mockReadPalateRows.mockResolvedValue(palateRows);
	});

	test("5.1-COMP-001 P06-1 [P0] every open recomputes: one read + one derivation per focus, never cached across focus/unmount/remount — RED: the placeholder read nothing", async () => {
		const first = render(<Palate />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(mockReadPalateRows).toHaveBeenCalledTimes(1));
		// DEV-Task-3 seam (recorded at ATDD): derivation-count == focus-count — one
		// derivePalate per open, recomputed from the freshly read rows every time.
		expect(mockDerivePalate).toHaveBeenCalledTimes(1);
		await act(async () => __control.focus(null));
		await act(async () => __control.focus("root"));
		expect(mockReadPalateRows).toHaveBeenCalledTimes(2);
		expect(mockDerivePalate).toHaveBeenCalledTimes(2);
		// Blur before unmount: the focus double unregisters on blur (never on unmount) —
		// the 4.1-C03/C04 house pattern — so the chrome guard below starts from a clean slate.
		await act(async () => __control.focus(null));
		first.unmount();
		const second = render(<Palate />);
		await act(async () => __control.focus("root"));
		expect(mockReadPalateRows).toHaveBeenCalledTimes(3);
		expect(mockDerivePalate).toHaveBeenCalledTimes(3);
		// The mapped-input shape: raw rows project to the plain palate entries (validated
		// flavor_tags verbatim; stored slider truth — explicit null unset, 0 and 0.5 values)
		// and the caller-injected lexicon resolver rides every derivation (exact-match
		// projection over the bundled lexicon; the engine normalizes nothing).
		const lastCall = mockDerivePalate.mock.calls[2]?.[0];
		expect(lastCall).toEqual({
			entries: [
				{
					flavorTags: ["smoke-a"],
					intensity: { sweetDry: 0, lightFull: null, smoothPunchy: 0.5 },
				},
				{
					flavorTags: ["oak-a"],
					intensity: { sweetDry: null, lightFull: 1, smoothPunchy: null },
				},
			],
			familyForTag: expect.any(Function),
		});
		// The caller-side lexicon projection rides every derivation (exact-match over the
		// validated bundled lexicon; the engine normalizes nothing): a bundled id resolves
		// to its family, and an unknown/retired id — like the fixture rows' fictional
		// "smoke-a"/"oak-a" — resolves to nothing and contributes nothing.
		expect(lastCall?.familyForTag("flavor-smoke")).toBe("Smoke & Earth");
		expect(lastCall?.familyForTag("smoke-a")).toBeUndefined();
		await act(async () => __control.focus(null));
		second.unmount();
	});

	test("5.1-COMP-001 P06-2 [P0] during an async recompute the previous result stays rendered display-only — no blank frame, no loading furniture — RED: no derivation body exists", async () => {
		const resolvers: Array<(rows: readonly PalateRawRow[]) => void> = [];
		mockReadPalateRows.mockImplementation(
			() =>
				new Promise<readonly PalateRawRow[]>((resolve) =>
					resolvers.push(resolve as (rows: readonly PalateRawRow[]) => void),
				),
		);
		// Oracle defect corrected in-file at DEV (4.8-C07 UNSAFE_queryAllByType precedent
		// class; ledger-noted): the render result must be captured — the scaffold reached
		// `view.unmount()` below with `view` unbound (masked at RED because the missing
		// derivation body threw first). Assertion set unchanged.
		const view = render(<Palate />);
		await act(async () => __control.focus("root"));
		expect(mockReadPalateRows).toHaveBeenCalledTimes(1);
		await act(async () => resolvers[0]!(palateRows));
		// The 5.1 harness seam: the derived result is on screen (copy-free container; 5.2/5.3
		// own the framing copy and claim-row dressing).
		expect(screen.queryByTestId("palate-derivation-result")).not.toBeNull();
		await act(async () => __control.focus(null));
		await act(async () => __control.focus("root"));
		expect(mockReadPalateRows).toHaveBeenCalledTimes(2);
		// Display-only hold: the previous result is still on screen while the recompute's
		// read is pending, and no loading furniture appears anywhere.
		expect(screen.queryByTestId("palate-derivation-result")).not.toBeNull();
		expect(screen.UNSAFE_queryAllByType(ActivityIndicator as never)).toHaveLength(0);
		expect(screen.UNSAFE_queryAllByType(RefreshControl as never)).toHaveLength(0);
		// Brief flagged obligation (test-design §Specialist obligations): the recompute
		// harness adds NO new pressable and NO live region — probed here at the hold
		// window, the state where the harness container IS mounted (the UNSAFE walk
		// visits DS host duplicates too, 4.6 precedent).
		// 5.2 SANCTIONED RE-PIN (4.7-C08 census precedent): the five data-driven states
		// retire the zero-pressable hold-window probe — the held fixture (2 entries) is
		// the Near-empty state, whose state body legitimately owns its ONE CtaButton
		// while held display-only (C01-3 pins that control; the hold rule keeps the
		// held body mounted unchanged). The probe rides the CtaButton component type:
		// the Pressable HOST node is not type-matchable in this renderer (the 5.1
		// by-type Pressable probe was vacuously green at 0 — verified at DEV against
		// the rendered tree), so the state-owned interactive furniture is pinned by
		// the component that owns it — exactly ONE, still NO loading furniture and
		// NO live region.
		expect(screen.UNSAFE_queryAllByType(CtaButton as never)).toHaveLength(1);
		expect(screen.UNSAFE_queryAllByProps({ accessibilityLiveRegion: "polite" })).toHaveLength(0);
		expect(screen.UNSAFE_queryAllByProps({ accessibilityLiveRegion: "assertive" })).toHaveLength(0);
		// Blur before unmount (the mock unregisters on blur, never on unmount).
		await act(async () => __control.focus(null));
		view.unmount();
	});

	test("5.1-COMP-001 P06-3 [P1] negative inventory: no spinner/skeleton/RefreshControl/toast anywhere and nothing persisted (guard)", () => {
		const view = render(<Palate />);
		expect(screen.UNSAFE_queryAllByType(ActivityIndicator as never)).toHaveLength(0);
		expect(screen.UNSAFE_queryAllByType(RefreshControl as never)).toHaveLength(0);
		expect(screen.queryByTestId(/toast|spinner|skeleton|refresh/i)).toBeNull();
		// Brief flagged obligation (test-design §Specialist obligations): the recompute
		// harness adds NO new pressable and NO live region — the negative inventory
		// proves absence (bare-mount static furniture; the mounted-harness window is
		// probed in P06-2).
		expect(screen.UNSAFE_queryAllByType(Pressable as never)).toHaveLength(0);
		expect(screen.UNSAFE_queryAllByProps({ accessibilityLiveRegion: "polite" })).toHaveLength(0);
		expect(screen.UNSAFE_queryAllByProps({ accessibilityLiveRegion: "assertive" })).toHaveLength(0);
		// Nothing persisted: with no store runtime installed any write would throw, and the
		// page persists no derivation result anywhere (display-only local state). 5.1 re-pin
		// (4.7-C08 census precedent; ledger-sanctioned): the placeholder body is replaced by
		// the recompute harness — the tombstoned placeholder cell never renders, and on a
		// bare mount (no focus ⇒ no read ⇒ no result) the copy-free page holds bare 2.4
		// chrome with no loading furniture anywhere.
		expect(screen.queryByText(strings.palatePlaceholderBody)).toBeNull();
		expect(screen.queryByTestId("palate-derivation-result")).toBeNull();
		view.unmount();
	});

	test("5.1-COMP-001 P06-4 [P1] the 2.4 chrome stays byte-identical: scroll registration on focus, unregister on blur, one plain ScrollView, no own chrome (guard)", async () => {
		const view = render(<Palate />);
		expect(tabTopScrollRegistry.topScrollFor("palate")).toBeNull();
		await act(async () => __control.focus("root"));
		expect(tabTopScrollRegistry.topScrollFor("palate")).not.toBeNull();
		expect(view.UNSAFE_queryAllByType(ScrollView as never)).toHaveLength(1);
		await act(async () => __control.focus(null));
		expect(tabTopScrollRegistry.topScrollFor("palate")).toBeNull();
		expect(screen.queryByTestId("global-bottom-bar")).toBeNull();
		expect(screen.queryByTestId("global-header")).toBeNull();
		view.unmount();
	});
});

// Story 5.2 ATDD RED scaffold — 5.2-COMP-001 (five data-driven states) +
// 5.2-COMP-002 (failure arms) over the preserved 5.1 seam. ADDITIVE ONLY: every
// 5.1 pin above is untouched. The frozen copy constants below are hand-authored
// independent oracles from the story AC text (test-design-story-5-2 §L2) — the
// NEW cells are pinned by VALUE (key naming stays the dev agent's under the
// typed accessor contract); the four EXISTING error cells ride their locked
// strings keys. RED reason: the 5.1 body renders no framing copy, no state
// arms, and no error surfaces — every arm below fails as expected-vs-received.
describe("Story 5.2 five data-driven states (ATDD RED scaffold)", () => {
	// Hand-authored frozen copy (UX-DR6; the seven new cells' AC-pinned values).
	const FULL_CONTEXT = "From your 10 pours:";
	const EMERGING_CONTEXT = "Early signal from 5 pours:";
	const SHARPENING_LINE =
		"The picture sharpens as you log — around 10 pours it gets genuinely interesting.";
	const OBSERVATIONS_LABEL = "So far, in counts";
	const NEAR_EMPTY_STATEMENT = "Your palate emerges from what you log.";
	const NEAR_EMPTY_COUNTS = /^2 pours logged · \d+ Loved$/;
	const NEAR_EMPTY_CTA = "Log a pour";
	const KEPT_FAMILY = "Smoke & Earth";
	const BELOW_FLOOR_FAMILY = "Aged & Woody";

	// Real lexicon tag ids (the engine resolves them; the 5.1 body renders only
	// the raw ids — the family names below appear NOWHERE at RED).
	const row = (tags: string[], sweetDry: number | null = null): PalateRawRow => ({
		flavor_tags: tags,
		slider_sweet_dry: sweetDry,
		slider_light_full: null,
		slider_smooth_punchy: null,
		// 5.2 widening: no verdict in these fixtures → absence (null) → k = 0.
		verdict: null,
	});
	const FULL_ROWS: readonly PalateRawRow[] = [
		...Array.from({ length: 7 }, () => row(["flavor-smoke"], 0.2)),
		...Array.from({ length: 3 }, () => row(["flavor-oak"], 0.2)),
	];
	// Emerging: kept family obs 4, below-floor family obs 1, sweetDry answered 2 —
	// the digit token "2" is reachable ONLY through the intensity tallies.
	const EMERGING_ROWS: readonly PalateRawRow[] = [
		row(["flavor-smoke"], 0.8),
		row(["flavor-smoke"], 0.8),
		row(["flavor-smoke"]),
		row(["flavor-smoke"]),
		row(["flavor-oak"]),
	];
	const NEAR_EMPTY_ROWS: readonly PalateRawRow[] = [row([]), row([])];

	beforeEach(() => {
		jest.clearAllMocks();
		__control.reset();
		runtimeAccess.setStoreRuntime(null);
		tabTopScrollRegistry.unregisterTabTopScroll("palate");
		mockDerivePalate.mockImplementation(realDerivePalate);
		mockReadPalateRows.mockResolvedValue(NEAR_EMPTY_ROWS);
	});

	test("5.2-COMP-001 C01-1 [P0] Full (10+): context line verbatim, leaning headline claim + ranked claims in engine order, no evidence ornaments — RED: no framing copy renders", async () => {
		mockReadPalateRows.mockResolvedValue(FULL_ROWS);
		const view = render(<Palate />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(screen.queryByTestId("palate-derivation-result")).not.toBeNull());
		// The frozen Full context line composed from the locked template with n=10.
		expect(screen.getByText(FULL_CONTEXT)).toBeTruthy();
		// Observations ride along as raw counts labeled as counts (any count).
		expect(screen.getAllByText(OBSERVATIONS_LABEL).length).toBeGreaterThanOrEqual(1);
		// The headline claim composes from the engine leaning; the ranked claims
		// render in engine order (obs 7 before the exactly-at-floor obs 3).
		// 5.3 SANCTIONED RE-PIN (explicit reason): family claim rows now carry
		// the inline fractions, so the ranked-claims order rides the COMPOSED
		// fraction texts (frozen composed values, never test-side recomposition;
		// verdicts are null in this fixture, so each claim composes "0 of n") —
		// the bare family word no longer renders as a Full-state claim.
		const texts = collectTexts(view.toJSON());
		const leaningIndex = texts.indexOf("Smoke & Earth — 0 of 7 Loved");
		const secondClaimIndex = texts.indexOf("Aged & Woody — 0 of 3 Loved");
		expect(leaningIndex).toBeGreaterThanOrEqual(0);
		expect(secondClaimIndex).toBeGreaterThan(leaningIndex);
		// Remediation wave-1 oracle (finding full-headline-template-oracle-gap):
		// the composed Full headline rides the FROZEN palateFullHeadlineTemplate —
		// the EXACT composed text is pinned and the Emerging "so far" wording must
		// never leak into Full (the planted Emerging-template mutation fails HERE;
		// the composed-claim-order oracle above stays green under it). Case-sensitive
		// lowercase regex: the Observations label "So far, in counts" is not "so far".
		expect(screen.getByText("Your palate leans Smoke & Earth.")).toBeTruthy();
		expect(screen.queryByText(/so far/)).toBeNull();
		// 5.3 SANCTIONED RE-PIN (explicit reason): family claim rows now carry the
		// inline fractions, so the "no evidence ornaments" fence becomes "the
		// HEADLINE gains no separate ornament" — the composed headline text node
		// itself carries no k-of-n count (the fractions ride the family claim
		// rows below it, pinned by the exact composed order assertions above).
		const headlineNode = findOwnTextNode(view.toJSON(), "Your palate leans Smoke & Earth.");
		if (!headlineNode) throw new Error("the Full headline text node must exist");
		expect(collectTexts(headlineNode).some((t) => /\d+\s+of\s+\d+/.test(t))).toBe(false);
		expect(screen.queryByText(SHARPENING_LINE)).toBeNull();
		expect(screen.queryByText(/Early signal from/)).toBeNull();
		expect(screen.queryByText(NEAR_EMPTY_STATEMENT)).toBeNull();
		expect(screen.queryAllByRole("button", { name: NEAR_EMPTY_CTA })).toHaveLength(0);
		await act(async () => __control.focus(null));
		view.unmount();
	});

	test('5.2-COMP-001 C01-2 [P0] Emerging (3–9): early-signal context verbatim, "so far" inside the headline, sharpening line verbatim, patterns structurally separated from the tallies — NOT a shrunken Full view — RED: none of it renders', async () => {
		mockReadPalateRows.mockResolvedValue(EMERGING_ROWS);
		const view = render(<Palate />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(screen.queryByTestId("palate-derivation-result")).not.toBeNull());
		expect(screen.getByText(EMERGING_CONTEXT)).toBeTruthy();
		// "so far" inside the headline — case-sensitive, never the Observations label.
		expect(screen.getByText(/so far/)).toBeTruthy();
		expect(screen.getByText(SHARPENING_LINE)).toBeTruthy();
		// The Full context line is absent (this is not a shrunken Full view).
		expect(screen.queryByText(/From your/)).toBeNull();
		// The kept claim renders WITH its inline fraction and the below-floor
		// subsection stays visible. 5.3 SANCTIONED RE-PIN (explicit reason): the
		// claimAllowed family claim now composes the fraction (obs 4, verdicts
		// null → "0 of 4"), so the bare family word no longer renders as a claim;
		// the below-floor demotion keeps exactly the 5.2 bare pass-through.
		expect(screen.getByText("Smoke & Earth — 0 of 4 Loved")).toBeTruthy();
		expect(screen.getByText(BELOW_FLOOR_FAMILY)).toBeTruthy();
		// Structural separation: the patterns (family claims) and the tallies
		// (intensity counts — the digit token "2" is reachable only there) live in
		// DISTINCT child groups of the derivation result, never one flat group.
		const container = findTestNode(view.toJSON(), "palate-derivation-result");
		if (!container) throw new Error("the derivation result container must exist");
		// 5.3 SANCTIONED RE-PIN (explicit reason): the kept claim's fraction is the
		// patterns-group marker now (the bare family word no longer renders as a
		// claim) — the structural separation pin rides the composed fraction text.
		const keptGroup = groupIndexOf(container, "Smoke & Earth — 0 of 4 Loved");
		const tallyGroup = groupIndexOf(container, /(?<![\p{N}])2(?![\p{N}])/u);
		expect(keptGroup).not.toBeNull();
		expect(tallyGroup).not.toBeNull();
		expect(keptGroup).not.toBe(tallyGroup);
		// Remediation wave-2 advisory A2 tally-axis-label pin: each axis
		// container's FIRST text node is the composed frozen endpoint-word label
		// (the "{left} to {right}" template over that axis's OWN endpoint cells) —
		// the planted sweetDry/lightFull endpoint-cell swap fails HERE (composed
		// label presence alone could not fail: the swapped pairs stay a closed
		// set). Frozen composed values, never test-side re-composition.
		for (const [axis, label] of [
			["sweetDry", "Sweet to Dry"],
			["lightFull", "Light to Full"],
			["smoothPunchy", "Smooth to Punchy"],
		] as const) {
			const axisContainer = findTestNode(view.toJSON(), `palate-axis-${axis}`);
			if (!axisContainer) throw new Error(`the ${axis} tally container must exist`);
			expect(collectTexts(axisContainer)[0]).toBe(label);
		}
		// Remediation wave-2 advisory A2: each axis container's FIRST text node is
		// the composed frozen endpoint-word label (the "{left} to {right}" template
		// over the axis's OWN endpoint cells). A composed-label PRESENCE assert
		// could never fail the planted sweetDry/lightFull cell-pair swap in
		// AXIS_ENDPOINT_CELLS (the swapped pairs stay a closed set — the swapped
		// pair still renders the same two composed labels somewhere); pinning each
		// axis container's own composition makes the swap RED at its exact site.
		for (const [axis, composedLabel] of [
			["sweetDry", "Sweet to Dry"],
			["lightFull", "Light to Full"],
			["smoothPunchy", "Smooth to Punchy"],
		] as const) {
			const axisContainer = findTestNode(view.toJSON(), `palate-axis-${axis}`);
			if (!axisContainer) throw new Error(`the ${axis} tally container must exist`);
			expect(collectTexts(axisContainer)[0]).toBe(composedLabel);
		}
		await act(async () => __control.focus(null));
		view.unmount();
	});

	test("5.2-COMP-001 C01-2b [P0] Emerging below-floor UNIQUE-max leaning invents NO headline: the per-subsection floor applies to the leaning headline too — evidence-or-silence (remediation wave-2 finding O1 headline-floor-gate-oracle-gap: the C01-2 fixture's leaning family rides obs 4 AT the floor, so a deleted headlineAllowed && stayed green; the composed headline is pinned ABSENT only over a below-floor leaning)", async () => {
		// n=3 → Emerging: Smoke & Earth obs 2 (below floor, UNIQUE max → the
		// engine leaning) vs Aged & Woody obs 1. The leaning family's OWN
		// subsection claim is NOT allowed → the composed Emerging headline must be
		// ABSENT while the family name still renders DEMOTED with its
		// Observations (never muted entirely; 5.1 contract semantics).
		mockReadPalateRows.mockResolvedValue([
			row(["flavor-smoke"], 0.8),
			row(["flavor-smoke"], 0.8),
			row(["flavor-oak"]),
		]);
		const view = render(<Palate />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(screen.queryByTestId("palate-derivation-result")).not.toBeNull());
		// The Emerging arm really rendered — composed n=3 context (fixture truth,
		// never a vacuous headline absence).
		expect(screen.getByText(/Early signal from 3 pours:/)).toBeTruthy();
		// The composed headline is ABSENT: below-floor unique-max leaning invents nothing.
		expect(screen.queryByText(/Your palate leans/)).toBeNull();
		// The leaning family still renders demoted with its Observations.
		const leaningContainer = findTestNode(view.toJSON(), `palate-family-${KEPT_FAMILY}`);
		if (!leaningContainer) throw new Error("the leaning family container must exist");
		expect(countRolesIn(leaningContainer, "header")).toBe(0);
		const leaningTexts = collectTexts(leaningContainer);
		expect(leaningTexts).toContain(KEPT_FAMILY);
		expect(leaningTexts).toContain(OBSERVATIONS_LABEL);
		expect(leaningTexts).toContain("2");
		// The below-floor sibling renders the same demoted pass-through.
		expect(screen.getByText(BELOW_FLOOR_FAMILY)).toBeTruthy();
		await act(async () => __control.focus(null));
		view.unmount();
	});

	test("5.2-COMP-001 C01-2c [P0] Emerging two-family observations TIE → the engine invents NO leaning: the composed headline is ABSENT and both families render demoted (remediation wave-2 finding O1 tie half: a tie invents nothing — leaning null; evidence-or-silence)", async () => {
		// n=4 → Emerging: Smoke & Earth obs 2 AND Aged & Woody obs 2 — a tie by
		// observations → leaning null → the composed headline must be ABSENT. The
		// null-leaning half of the headline gate: leaning null stays silent at
		// HEAD and under the planted gate deletion (null never satisfies the
		// leaning non-null half), while the below-floor unique-max arm C01-2b is
		// the arm that goes RED under that plant.
		mockReadPalateRows.mockResolvedValue([
			row(["flavor-smoke"]),
			row(["flavor-smoke"]),
			row(["flavor-oak"]),
			row(["flavor-oak"]),
		]);
		const view = render(<Palate />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(screen.queryByTestId("palate-derivation-result")).not.toBeNull());
		// The Emerging arm really rendered — composed n=4 context (fixture truth).
		expect(screen.getByText(/Early signal from 4 pours:/)).toBeTruthy();
		// The composed headline is ABSENT: a tie invents no leaning, no headline.
		expect(screen.queryByText(/Your palate leans/)).toBeNull();
		// BOTH tied families render demoted with their Observations (each obs 2).
		for (const family of [KEPT_FAMILY, BELOW_FLOOR_FAMILY]) {
			const familyContainer = findTestNode(view.toJSON(), `palate-family-${family}`);
			if (!familyContainer) throw new Error(`the ${family} family container must exist`);
			expect(countRolesIn(familyContainer, "header")).toBe(0);
			const familyTexts = collectTexts(familyContainer);
			expect(familyTexts).toContain(family);
			expect(familyTexts).toContain(OBSERVATIONS_LABEL);
			expect(familyTexts).toContain("2");
		}
		await act(async () => __control.focus(null));
		view.unmount();
	});

	test("5.2-COMP-001 C01-3 [P0] Near-empty (1–2): statement + counts line + exactly ONE CtaButton [Log a pour] → /log/new; NO headline, NO claims — RED: nothing renders", async () => {
		const view = render(<Palate />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(screen.getByText(NEAR_EMPTY_STATEMENT)).toBeTruthy());
		// The frozen counts template composed with n=2 (k rides the page's data).
		expect(screen.getByText(NEAR_EMPTY_COUNTS)).toBeTruthy();
		// Exactly ONE CTA — the shared CtaButton empty-state variant, byte-identical
		// wording to logActionLabel under a DISTINCT key (catalogEmptyLogCta precedent).
		const ctas = view.UNSAFE_getAllByType(CtaButton as never) as Array<{
			props: { variant?: string; label?: string };
		}>;
		expect(ctas).toHaveLength(1);
		expect(ctas[0]?.props.variant).toBe("empty-state");
		expect(ctas[0]?.props.label).toBe(NEAR_EMPTY_CTA);
		const user = userEvent.setup();
		await user.press(screen.getByRole("button", { name: NEAR_EMPTY_CTA }));
		expect(__control.calls).toEqual([{ method: "push", args: ["/log/new"] }]);
		// NO headline, NO claims, NO context lines.
		expect(screen.queryByText(/From your|Early signal from/)).toBeNull();
		expect(screen.queryByText(KEPT_FAMILY)).toBeNull();
		expect(screen.queryByText(BELOW_FLOOR_FAMILY)).toBeNull();
		view.unmount();
	});

	test("5.2-COMP-001 C01-3b [P0] Near-empty counts compose the stored-Loved count: exactly one Loved row → 2 pours logged · 1 Loved (remediation wave-1: the EXACT composed k is pinned — C01-3's unpinned digits regex could never fail)", async () => {
		// The counts template's k rides the PAGE's stored-Loved count (the
		// palate.tsx lovedCount filter — no other lane consumes it today): the
		// fixture carries exactly ONE stored Loved verdict among two entries and
		// the EXACT composed text is asserted. Verdicts are not derivation input,
		// so the fixture keeps the decision Near-empty (n=2). The planted
		// Loved→Liked mutation miscounts this arm to 0 and fails HERE.
		const oneLovedRows: readonly PalateRawRow[] = [{ ...row([]), verdict: "Loved" }, row([])];
		mockReadPalateRows.mockResolvedValue(oneLovedRows);
		const view = render(<Palate />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(screen.getByText(NEAR_EMPTY_STATEMENT)).toBeTruthy());
		expect(screen.getByText("2 pours logged · 1 Loved")).toBeTruthy();
		await act(async () => __control.focus(null));
		view.unmount();
	});

	test("5.2-COMP-001 C01-3c [P0] Near-empty counts negative: Loved ABSENT beside a Liked row composes 2 pours logged · 0 Loved (remediation wave-1: a Liked row is not a Loved row)", async () => {
		// Loved absent composes 0 Loved — the planted Loved→Liked mutation
		// miscounts this arm to 1 and fails HERE too (the truth stays 0). Verdicts
		// are not derivation input: the fixture keeps the decision Near-empty (n=2).
		const likedNotLovedRows: readonly PalateRawRow[] = [{ ...row([]), verdict: "Liked" }, row([])];
		mockReadPalateRows.mockResolvedValue(likedNotLovedRows);
		const negative = render(<Palate />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(screen.getByText(NEAR_EMPTY_STATEMENT)).toBeTruthy());
		expect(screen.getByText("2 pours logged · 0 Loved")).toBeTruthy();
		await act(async () => __control.focus(null));
		negative.unmount();
	});

	test("5.2-COMP-001 C01-4 [P0] Zero (0): near-empty minus counts — statement + single CTA render, the counts line is absent, no headline/claims — RED: nothing renders", async () => {
		mockReadPalateRows.mockResolvedValue([]);
		const view = render(<Palate />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(screen.getByText(NEAR_EMPTY_STATEMENT)).toBeTruthy());
		// The counts line is absent (Zero = near-empty minus counts).
		expect(screen.queryByText(/pours logged/)).toBeNull();
		expect(screen.getByRole("button", { name: NEAR_EMPTY_CTA })).toBeTruthy();
		expect(screen.queryByText(/From your|Early signal from/)).toBeNull();
		view.unmount();
	});

	test("5.2-COMP-001 C01-5 [P0] Observations labeled as counts at ANY entry count — a below-floor subsection keeps its Observations while its claim is withheld — RED: no Observations render", async () => {
		mockReadPalateRows.mockResolvedValue(EMERGING_ROWS);
		const view = render(<Palate />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(screen.queryByTestId("palate-derivation-result")).not.toBeNull());
		// The label renders per subsection (the kept family AND the below-floor one).
		expect(screen.getAllByText(OBSERVATIONS_LABEL).length).toBeGreaterThanOrEqual(2);
		// The below-floor subsection's raw count (digit token 1) still renders.
		const texts = collectTexts(view.toJSON());
		expect(texts.some((t) => /(?<![\p{N}])1(?![\p{N}])/u.test(t))).toBe(true);
		// 5.2 automation expansion (a11y semantic pin; additive). 5.4 SANCTIONED
		// RE-PIN (explicit reason; 4.7→4.8 precedent): the at-floor family claim is
		// now the claim-to-catalog tap control — the host Pressable carries button
		// semantics (merged-element house rule: the host is the only accessible
		// element carrying the composed claim text), so the 5.3 heading semantics
		// yield; the below-floor demotion keeps NO role and NO tap affordance.
		const atFloorContainer = findTestNode(view.toJSON(), `palate-family-${KEPT_FAMILY}`);
		const belowFloorContainer = findTestNode(view.toJSON(), `palate-family-${BELOW_FLOOR_FAMILY}`);
		if (!atFloorContainer || !belowFloorContainer) {
			throw new Error("both family containers must exist for the header-role pin");
		}
		// The withheld claim never degrades into an adjective without its count.
		// 5.3 SANCTIONED RE-PIN (explicit reason): the claimAllowed kept claim now
		// carries its inline fraction, so the page-wide k-of-n negative narrows to
		// the BELOW-FLOOR subsection — the withheld claim gains NO evidence row and
		// NO invented interpretive wording (evidence-or-silence); the at-floor
		// fraction's presence is pinned by the Story 5.3 COMP-001 arms.
		const belowFloorTexts = collectTexts(belowFloorContainer);
		expect(belowFloorTexts.some((t) => /\d+\s+of\s+\d+/.test(t))).toBe(false);
		expect(countRolesIn(atFloorContainer, "header")).toBe(0);
		expect(countRolesIn(atFloorContainer, "button")).toBe(1);
		expect(countRolesIn(belowFloorContainer, "header")).toBe(0);
		expect(countRolesIn(belowFloorContainer, "button")).toBe(0);
		// Placement is pinned over the JSON tree only: the UNSAFE fiber walk visits
		// DS host duplicates too (4.6 precedent) and double-counts the role —
		// the host-tree count is not the a11y truth in this lane.
		await act(async () => __control.focus(null));
		view.unmount();
	});

	test("5.2-COMP-001 C01-6 [P0] first-commit gate: pre-first-read-commit renders the bare 2.4 chrome — never a false Zero/Near-empty — RED: the post-commit state never renders", async () => {
		// No read has landed on a bare mount: no state copy of any kind.
		const view = render(<Palate />);
		expect(screen.queryByText(NEAR_EMPTY_STATEMENT)).toBeNull();
		expect(screen.queryAllByRole("button", { name: NEAR_EMPTY_CTA })).toHaveLength(0);
		expect(screen.queryByText(/pours logged/)).toBeNull();
		// The first read commit then renders the matching state (never a false Zero).
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(screen.getByText(NEAR_EMPTY_STATEMENT)).toBeTruthy());
		expect(screen.getByText(NEAR_EMPTY_COUNTS)).toBeTruthy();
		view.unmount();
	});

	test("5.2-auto-01 [P1] automation expansion: Near-empty over a CLAIMS-BEARING derivation renders the state arm only — no patterns, no tallies, no Observations label, no context/headline/claims (fixture emptiness can never mask the arm's absence)", async () => {
		// C01-3's fixture rides tag-free/slider-free rows, whose empty derivation
		// could never render patterns anyway — its absence probes cannot separate
		// the state ARM from fixture emptiness. This arm closes that confound and
		// pins the implemented truth for the Observations label in Near-empty/Zero:
		// two entries ride REAL flavor tags + an answered slider, so the engine
		// derives real family/axis subsections (Smoke & Earth obs 1, Aged & Woody
		// obs 1 — every family claim below the floor; sweetDry answered 1), yet
		// the near-empty arm renders ONLY the statement/counts/CTA trio — the
		// decision carries NO subsections for near-empty/zero states, so the
		// "So far, in counts" label never renders in those arms at the arm level.
		mockReadPalateRows.mockResolvedValue([row(["flavor-smoke"], 0.8), row(["flavor-oak"])]);
		const view = render(<Palate />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(screen.getByText(NEAR_EMPTY_STATEMENT)).toBeTruthy());
		// The state trio renders (counts template composed with n=2; k=0 — the
		// fixtures carry no verdicts).
		expect(screen.getByText(NEAR_EMPTY_COUNTS)).toBeTruthy();
		expect(screen.getByRole("button", { name: NEAR_EMPTY_CTA })).toBeTruthy();
		// No patterns section, no tallies section, no Observations label.
		expect(screen.queryByTestId("palate-patterns")).toBeNull();
		expect(screen.queryByTestId("palate-tallies")).toBeNull();
		expect(screen.queryByText(OBSERVATIONS_LABEL)).toBeNull();
		// No claims, no demoted families, no context lines.
		expect(screen.queryByText(KEPT_FAMILY)).toBeNull();
		expect(screen.queryByText(BELOW_FLOOR_FAMILY)).toBeNull();
		expect(screen.queryByText(/From your|Early signal from/)).toBeNull();
		expect(screen.queryByText(SHARPENING_LINE)).toBeNull();
		view.unmount();
	});

	test("5.2-auto-02 [P1] automation expansion: focus-return recompute supersession — a blurred-away read's LATE commit never lands over the five-state arms (epoch discipline)", async () => {
		// Epoch-based stale-result suppression (palate.tsx): every focus effect run
		// starts a new epoch and a superseded or blurred-away attempt's commit never
		// lands. The preserved 5.1 pins prove recompute COUNTS (P06-1) and the hold
		// window over a PENDING recompute (P06-2); C02-3 holds over a FAILED
		// focus-return read — none proves a superseded SUCCESS commit never lands
		// while the new state arms render. This arm does: read#1 (Full rows) is
		// blurred away before it commits; read#2 (Near-empty rows) commits; then
		// read#1's late resolution must never land.
		const resolvers: Array<(rows: readonly PalateRawRow[]) => void> = [];
		mockReadPalateRows.mockImplementation(
			() =>
				new Promise<readonly PalateRawRow[]>((resolve) =>
					resolvers.push(resolve as (rows: readonly PalateRawRow[]) => void),
				),
		);
		const view = render(<Palate />);
		await act(async () => __control.focus("root"));
		expect(mockReadPalateRows).toHaveBeenCalledTimes(1);
		await act(async () => __control.focus(null));
		await act(async () => __control.focus("root"));
		expect(mockReadPalateRows).toHaveBeenCalledTimes(2);
		// The fresh focus's read commits first: the Near-empty arm lands.
		await act(async () => resolvers[1]!(NEAR_EMPTY_ROWS));
		await waitFor(() => expect(screen.getByText(NEAR_EMPTY_STATEMENT)).toBeTruthy());
		expect(screen.getByTestId("palate-derivation-result")).toBeTruthy();
		// The blurred-away read#1 resolves LATE with Full rows: the epoch guard
		// discards it — the Near-empty body stays, and no Full copy ever renders.
		await act(async () => resolvers[0]!(FULL_ROWS));
		expect(screen.getByText(NEAR_EMPTY_STATEMENT)).toBeTruthy();
		expect(screen.queryByText(FULL_CONTEXT)).toBeNull();
		expect(screen.queryByTestId("palate-patterns")).toBeNull();
		expect(screen.getByTestId("palate-derivation-result")).toBeTruthy();
		expect(screen.queryByTestId("quiet-error")).toBeNull();
		// No auto-retry: exactly the two user-initiated focus recomputes ran.
		expect(mockReadPalateRows).toHaveBeenCalledTimes(2);
		await act(async () => __control.focus(null));
		view.unmount();
	});

	test('5.2-COMP-002 C02-1 [P0] engine-throw arm: the frozen errorPalateDerive pair renders as a Quiet Error, never a blank page, the code never user-visible, "Go to Catalog" navigates with no params — RED: no error surface renders', async () => {
		mockReadPalateRows.mockResolvedValue(NEAR_EMPTY_ROWS);
		mockDerivePalate.mockImplementation(() => {
			throw new Error("planted engine failure");
		});
		const view = render(<Palate />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(screen.getByTestId("quiet-error")).toBeTruthy());
		expect(screen.getByText(strings.errorPalateDerive)).toBeTruthy();
		expect(screen.getByRole("button", { name: strings.errorPalateDeriveAction })).toBeTruthy();
		// ERR_PALATE_DERIVE_FAILED (any ERR_ code) is never user-visible.
		const texts = collectTexts(view.toJSON());
		expect(texts.some((t) => /ERR_/.test(t))).toBe(false);
		// Recovery is navigation only: exactly /catalog, no params.
		const user = userEvent.setup();
		await user.press(screen.getByRole("button", { name: strings.errorPalateDeriveAction }));
		expect(__control.calls).toEqual([{ method: "push", args: ["/(tabs)/catalog"] }]);
		view.unmount();
	});

	test("5.2-COMP-002 C02-2 [P0] store-read failure arm: the EXISTING errorStoreRead pair in its OWN arm — never the derivation pair; Try again is the one user-initiated re-read — RED: no error surface renders", async () => {
		mockReadPalateRows.mockRejectedValue(new TypeError("planted read failure"));
		const view = render(<Palate />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(screen.getByTestId("quiet-error")).toBeTruthy());
		expect(screen.getByText(strings.errorStoreRead)).toBeTruthy();
		expect(screen.getByRole("button", { name: strings.errorStoreReadAction })).toBeTruthy();
		// Its OWN arm: the derivation pair never renders for a read failure.
		expect(screen.queryByText(strings.errorPalateDerive)).toBeNull();
		expect(screen.queryByRole("button", { name: strings.errorPalateDeriveAction })).toBeNull();
		// No auto-retry: exactly one read so far; the press is the one user action.
		expect(mockReadPalateRows).toHaveBeenCalledTimes(1);
		const user = userEvent.setup();
		await user.press(screen.getByRole("button", { name: strings.errorStoreReadAction }));
		await waitFor(() => expect(mockReadPalateRows).toHaveBeenCalledTimes(2));
		view.unmount();
	});

	test("5.2-COMP-002 C02-3 [P0] shared hold rule: a failure with a held result stays display-only; a Quiet Error renders only when nothing is held; no auto-retry — RED: the nothing-held Quiet Error never renders", async () => {
		// Success first: the result is held display-only.
		mockReadPalateRows.mockResolvedValue(FULL_ROWS);
		const view = render(<Palate />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(screen.queryByTestId("palate-derivation-result")).not.toBeNull());
		// A read failure on the next focus keeps the held result display-only.
		mockReadPalateRows.mockRejectedValue(new TypeError("planted read failure"));
		await act(async () => __control.focus(null));
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(mockReadPalateRows).toHaveBeenCalledTimes(2));
		expect(screen.queryByTestId("palate-derivation-result")).not.toBeNull();
		expect(screen.queryByText(strings.errorStoreRead)).toBeNull();
		// No auto-retry: the failed read did not re-issue by itself.
		expect(mockReadPalateRows).toHaveBeenCalledTimes(2);
		// Fresh mount with nothing held: the read failure renders its Quiet Error.
		await act(async () => __control.focus(null));
		view.unmount();
		const second = render(<Palate />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(screen.getByText(strings.errorStoreRead)).toBeTruthy());
		expect(screen.getByTestId("quiet-error")).toBeTruthy();
		second.unmount();
	});
});

// --- 5.2 structural-oracle helpers (module-level, additive) ---

interface TreeNode {
	// `onPress` rides the probe seam: the C02-1 negative-promotion oracle asserts
	// the rendered fraction carries NO tap seam (navigation is 5.4's).
	// `style` rides the 5.4 w1 tap-target pin (serialized host styles).
	props?: { children?: unknown; testID?: string; onPress?: unknown; style?: unknown };
	children?: unknown;
}

/** The flattened style object of a serialized node (array- and object-tolerant). */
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

function nodeChildren(node: TreeNode): unknown[] {
	const raw = node.children !== undefined ? node.children : node.props?.children;
	if (raw === null || raw === undefined) return [];
	return Array.isArray(raw) ? raw : [raw];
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

/**
 * The count of nodes anywhere in the subtree whose props carry
 * `accessibilityRole: role`. 5.2 automation expansion helper (a11y semantic
 * pins): the host-tree props walk is render-lane evidence only — never a
 * native assistive-technology or spoken-output claim.
 */
function countRolesIn(node: unknown, role: string): number {
	if (node === null || node === undefined || typeof node !== "object") return 0;
	if (Array.isArray(node)) return node.reduce((sum, child) => sum + countRolesIn(child, role), 0);
	const element = node as { props?: { accessibilityRole?: unknown; children?: unknown } };
	let count = element.props?.accessibilityRole === role ? 1 : 0;
	for (const child of nodeChildren(element)) count += countRolesIn(child, role);
	return count;
}

/**
 * The index of the derivation-result's DIRECT child group whose subtree text
 * matches, or null when the text is not found. A text rendered directly under
 * the container counts as NO group (flat furniture — never a section).
 */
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

/**
 * Serialized-handler probe over a JSON subtree: any node whose serialized props
 * carry a raw `onPress` handler is a violation — a raw handler passed directly
 * to a HOST node IS serialized by toJSON, so this half keeps real teeth.
 *
 * w1 remediation (pressability-probe-blind-to-pressable-tap-targets): the
 * former `type === "Pressable"` half is REMOVED as provably impossible —
 * react-test-renderer 19.2.3 toJSON serializes only host INSTANCE/TEXT nodes,
 * so a composite Pressable never appears as type "Pressable", and RN 0.86.2
 * Pressable destructures `onPress` and forwards only responder handlers to its
 * host View, so the host carries no serialized `onPress` either. Composite
 * tappability (the sanctioned mechanism) is pinned BEHAVIORALLY
 * (the user-level press is dispatch-real — zero pushes, zero envelope writes) and by
 * the button role census over the non-claim body; see 5.4-COMP-003 C03-1/C03-2.
 * The w1 plant proof (recorded, reverted): with a real Pressable wired around
 * an intensity answered-count row, BOTH the old probe and this probe stay
 * green while the behavioral dispatch pushes /(tabs)/catalog, the envelope
 * holds the payload, and the census counts 1 button role.
 */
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

/**
 * The first node whose OWN flattened subtree text is EXACTLY `text` (a single
 * text — the innermost text node, never a container that merely contains it).
 */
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

// Story 5.3 ATDD RED scaffold — 5.3-COMP-001 (forbidden-ornament + adjective
// rendering gate; fraction/intensity render arms; NFR-12) + 5.3-COMP-002
// (page-local negative promotion), over the preserved 5.1/5.2 seam. ADDITIVE
// ONLY: every 5.1/5.2 pin above is untouched (the sanctioned C01-1 re-pin is a
// DEV-phase obligation once family rows actually render — no existing oracle is
// edited in this red phase). RED reasons are behavioral, never import/syntax:
//   - the render arms RED on expected-vs-received absence (no claim rows exist),
//     behind a 5.2 anchor assertion so the fixture can never fail for the wrong
//     reason;
//   - the planted ornament/adjective arms RED on the MISSING DEV-phase gate,
//     loaded lazily per test with a CAUGHT requireActual (a missing module is
//     never a suite-load red); at DEV each arm goes GREEN exactly when
//     `auditEvidenceRendering` exists and rejects the planted violation with a
//     named `VIOLATION: <class>` (the 5.2 planted-arm precedent, fail-closed).
// The DEV-phase gate seam is `auditEvidenceRendering(node)` in the NEW pure
// evidence module `apps/mobile/src/data/palate-evidence.ts` (pinned design
// decision 1; the Node-lane 5.3-UNIT-001 suite pins the same module). It audits
// {type, props, children} node trees (render-tester JSON shape) over the
// EVIDENCE-ROW subtree only — never the page's framing copy (the leaning
// headline's evidence rides the leaning family's claim row on the same screen;
// the headline gains no separate ornament and stays OUTSIDE the audited
// surface). Pinned violation carriers (hand-authored independent oracles):
//   percentage — text with `%` or the word "percent";
//   score      — text with the word "score" or an X/Y style score;
//   rank       — ordinal suffixes (#1, 1st/2nd/3rd…) or the word "rank";
//   chart      — node type/testID matching /chart|graph/i;
//   radar      — node type/testID matching /radar/i;
//   count-up   — node type/testID matching /animat|count-?up/i;
//   adjective-without-count — evidence text carrying an interpretive marker
//     (lean/leans/leaning/mostly/favorite/dominant/prefers/tends, or the
//     verdict qualifiers Loved/Liked) WITHOUT a `k of n` count in the same text;
//     the frozen composed rows (fraction + positional intensity template) are
//     the sanctioned pass controls.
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
	const FRACTION_SMOKE = "Smoke & Earth — 5 of 7 Loved";
	const FRACTION_WOOD = "Aged & Woody — 2 of 4 Loved";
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
	const CLAIM_FRUIT = "Fruit — 4 of 5 Loved";
	const CLAIM_SMOKE = "Smoke & Earth — 1 of 3 Loved";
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
	): CatalogRawRow => ({
		id,
		type: "scotch",
		distillery,
		expression,
		name_override: null,
		origin: "Islay",
		verdict,
		logged_at: "2026-07-30T12:00:00.000Z",
		activity_at: "2026-09-08T03:00:00.000Z",
		notes: null,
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

	test("5.4-COMP-001 C01-1b [P1] the non-cooperative family landing is honestly empty — tapping the Smoke & Earth claim row lands the frozen no-results state (the composed family label matches no display fact; w1 remediation: the recorded general-corpus limitation is observable in evidence for the very claim row the fixture renders, never silently treated as exact)", async () => {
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
		// Family "Smoke & Earth" composes the query verbatim; no display fact
		// contains it (the tag label is "Smoke"), so the honest landing is the
		// frozen no-results state — the recorded limitation, not exactness.
		expect(
			(screen.getByPlaceholderText(strings.catalogSearchPlaceholder).props.value as string) ?? "",
		).toBe(CLAIM_SMOKE_FAMILY_QUERY);
		expect(selectedChipNames54()).toEqual(["Filter: All"]);
		expect(landedCatalogIds()).toEqual([]);
		expect(screen.getByText(strings.catalogNoResultsBody)).toBeTruthy();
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
		const tapTargetFloor =
			Platform.OS === "ios" ? platformConstants.tapTarget.minPt : platformConstants.tapTarget.minDp;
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

	test("5.4-COMP-003 C03-1 [P0] intensity answered-count rows carry NO pressable/handler and NO router push, and no filter axis is fabricated for them — REAL-TREE teeth (w1 remediation: dispatch-real behavioral press + button census replace the synthetic planted-teeth arms whose matched shapes real rendered output cannot contain)", async () => {
		view = render(<Palate />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(screen.queryByTestId("palate-derivation-result")).not.toBeNull());
		expect(screen.getByText(INTENSITY_ROW_54)).toBeTruthy();
		const sweetDryTally = requireTestNode("palate-axis-sweetDry");
		expect(pressabilityViolations(sweetDryTally)).toEqual([]);
		expect(pressabilityViolations(requireTestNode("palate-tallies"))).toEqual([]);
		// REAL-TREE teeth (w1 remediation): the serialized-handler probe cannot see
		// a composite Pressable (toJSON serializes host nodes only, and RN 0.86.2
		// Pressable never forwards onPress to its host), so the prohibition rides
		// dispatch-real behavior + serialized semantics:
		//   - the user-level user.press probe on the row is a SILENT no-op while nothing is
		//     tappable — zero router pushes AND ZERO claim-intent envelope writes;
		//   - the tallies census carries ZERO button roles (the 5.2 re-pin proves
		//     the census sees serialized accessibilityRole on real hosts).
		// Plant proof (w1 falsifiability, recorded + reverted): with a real
		// Pressable wired around this row the dispatch pushes /(tabs)/catalog, the
		// envelope holds the payload, and the census counts 1 — while the old
		// type/onPress probe stayed green (89/89 at the planted run).
		takeClaimIntent(); // drain any stale intent from an earlier arm (last-write-wins cell)
		const user = userEvent.setup();
		await user.press(screen.getByText(INTENSITY_ROW_54));
		expect(__control.calls).toEqual([]);
		expect(takeClaimIntent()).toBeNull();
		expect(countRolesIn(requireTestNode("palate-tallies"), "button")).toBe(0);
		await act(async () => __control.focus(null));
		view.unmount();
	});

	test("5.4-COMP-003 C03-2 [P0] below-floor demoted family labels and all other body content expose no tap affordance — REAL-TREE teeth (w1 remediation: dispatch-real behavioral press + button census replace the synthetic planted-teeth arms)", async () => {
		view = render(<Palate />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(screen.queryByTestId("palate-derivation-result")).not.toBeNull());
		const demoted = requireTestNode(`palate-family-${BELOW_FLOOR_FAMILY}`);
		expect(collectTexts(demoted)).toContain(BELOW_FLOOR_FAMILY);
		expect(pressabilityViolations(demoted)).toEqual([]);
		expect(pressabilityViolations(requireTestNode("palate-tallies"))).toEqual([]);
		// REAL-TREE teeth (w1 remediation): same dispatch-real + census halves as
		// C03-1 — a tap on the demoted label is a silent no-op with zero envelope
		// writes, and neither the demoted container nor the tallies carries a
		// button role.
		takeClaimIntent(); // drain any stale intent from an earlier arm
		const user = userEvent.setup();
		await user.press(screen.getByText(BELOW_FLOOR_FAMILY));
		expect(__control.calls).toEqual([]);
		expect(takeClaimIntent()).toBeNull();
		expect(countRolesIn(demoted, "button")).toBe(0);
		expect(countRolesIn(requireTestNode("palate-tallies"), "button")).toBe(0);
		expect(screen.getByText(NAV_CONTEXT)).toBeTruthy();
		await act(async () => __control.focus(null));
		view.unmount();
	});

	test("5.4-COMP-003 C03-3 [P0] SANCTIONED RE-PIN (explicit 5.4 reason, 4.7→4.8 precedent): claim rows and the headline NOW carry the tap affordance while intensity rows, below-floor labels, and other body content keep the no-tap/no-push prohibition byte-intact — RED: the affordance half fails", async () => {
		view = render(<Palate />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(screen.queryByTestId("palate-derivation-result")).not.toBeNull());
		// 5.3's display-only pin is re-pinned for the claim surfaces only: the claim
		// row and the headline carry the affordance (RED today).
		const user = userEvent.setup();
		await user.press(screen.getByText(CLAIM_SMOKE));
		expect(__control.calls).toEqual([{ method: "push", args: ["/(tabs)/catalog"] }]);
		// The prohibition stays byte-intact everywhere else.
		expect(pressabilityViolations(requireTestNode("palate-tallies"))).toEqual([]);
		const demoted = requireTestNode(`palate-family-${BELOW_FLOOR_FAMILY}`);
		expect(pressabilityViolations(demoted)).toEqual([]);
		await act(async () => __control.focus(null));
		view.unmount();
	});

	test("E5-JOURNEY-001 J01-1 [P0] composed hop: seeded pours → palate claim tap → filtered catalog — RED: the hop cannot complete before the affordance and consumption point exist", async () => {
		view = render(<Palate />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(screen.queryByTestId("palate-derivation-result")).not.toBeNull());
		expect(screen.getByText(CLAIM_FRUIT)).toBeTruthy();
		const user = userEvent.setup();
		await user.press(screen.getByText(CLAIM_FRUIT));
		expect(__control.calls).toEqual([{ method: "push", args: ["/(tabs)/catalog"] }]);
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

	test("E5-JOURNEY-001 J01-2 [P0] composed round trip: filtered catalog → Entry Detail → back preserves the landed state — RED: the hop cannot complete", async () => {
		view = render(<Palate />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(screen.queryByTestId("palate-derivation-result")).not.toBeNull());
		const user = userEvent.setup();
		await user.press(screen.getByText(CLAIM_FRUIT));
		expect(__control.calls).toEqual([{ method: "push", args: ["/(tabs)/catalog"] }]);
		await act(async () => __control.focus(null));
		view.unmount();
		// Scaffold correction (recorded; the arm was RED at the tap assertion above,
		// so this sequencing was never exercised): the composed journey ACCUMULATES
		// router calls across the hop — the arm's own expectation pins BOTH the
		// palate tap's catalog push and the row doorway's entry push, so the
		// palate-phase calls must NOT be reset here.
		view = render(<Catalog />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(mockReadCatalogRows).toHaveBeenCalledTimes(1));
		// The landed doorway: rows open Entry Detail normally (ID-only, no params).
		await user.press(screen.getByRole("button", { name: "Ardbeg Wee Beastie" }));
		expect(__control.calls).toEqual([
			{ method: "push", args: ["/(tabs)/catalog"] },
			{ method: "push", args: ["/entry/e1"] },
		]);
		// Back/return focus → the re-read fires under stale suppression; the landed
		// query and filter survive the round trip (FR-16).
		let resolveReturn!: (rows: readonly CatalogRawRow[]) => void;
		mockReadCatalogRows.mockImplementationOnce(
			() => new Promise<readonly CatalogRawRow[]>((resolve) => (resolveReturn = resolve)),
		);
		await act(async () => __control.focus(null));
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(mockReadCatalogRows).toHaveBeenCalledTimes(2));
		expect(
			(screen.getByPlaceholderText(strings.catalogSearchPlaceholder).props.value as string) ?? "",
		).toBe("Fruit");
		expect(selectedChipNames54()).toEqual(["Filter: All"]);
		await act(async () => resolveReturn(NAV_CATALOG_ROWS));
		await waitFor(() => expect(landedCatalogIds()).toEqual(FRUIT_LANDED_IDS));
	});
});

// Story 5.5 ATDD RED scaffold (test-design-story-5-5 §5.5-COMP-001; story
// Task 1; interleave contract) — EXTENDED onto the preserved 5.1–5.4 pins
// (byte-untouched above): the one-time milestone suggestion does not exist in
// the page yet. The show/deep-link/dismiss arms RED on the absent banner
// (expected-vs-received); the suppression and absence-census arms are the
// planned passing negatives whose planted probes prove the matchers are not
// vacuously null (5.4 precedent); the epoch arm REDs on the missing persisted
// meta consumption (rows 7/9/11). The independent copy oracles are the AC
// verbatim text (the string-table key binding is CPIN-1's red in
// strings/content.test.ts). No not-yet-existing module is imported or
// pre-registered — the only observed seam is the EXISTING StoreRuntime.meta
// holder (runtime-access), which the DEV one-time gate will consume per epoch.
describe("Story 5.5 one-time milestone suggestion (ATDD RED scaffold)", () => {
	// Hand-authored frozen copy oracle (UX-DR6; AC verbatim, em dash U+2014).
	const HEADLINE = "Your palate is taking shape — protect it";
	const CTA = "Set up automatic backups";
	// 5.5 REMEDIATION WAVE 1 (access finding 5.5-access-dismiss-host-action-undisclosed,
	// explicit re-pin reason on every host name lookup): the dismiss host's sole
	// activation permanently dismisses the one-time suggestion, so its accessible
	// name composes the frozen headline with the additive SR disclosure cell —
	// the composed string is built from the SAME two string-table cells the page
	// composes (HEADLINE pins the first half byte-exact per CPIN-1).
	const HOST_SR_NAME = `${strings.milestoneSuggestionHeadline}. ${strings.milestoneSuggestionDismissAction}`;
	const DISMISSAL_KEY = "milestone_backup_suggestion_dismissed";
	const SUPPRESSION_KEY = "backup_auto_configured";

	type FakeMetaStore = {
		get: (key: string) => Promise<string | null>;
		set: (key: string, value: string) => Promise<void>;
	};

	// Controllable meta double bound through the EXISTING StoreRuntime.meta
	// holder: records every get/set so the render arms can pin the per-epoch
	// persisted-truth re-read and the zero-write deep-link semantics.
	function makeFakeMeta(seed: Record<string, string> = {}) {
		const map = new Map(Object.entries(seed));
		const gets: string[] = [];
		const sets: Array<{ key: string; value: string }> = [];
		const store: FakeMetaStore = {
			get: jest.fn(async (key: string) => {
				gets.push(key);
				return map.get(key) ?? null;
			}),
			set: jest.fn(async (key: string, value: string) => {
				sets.push({ key, value });
				map.set(key, value);
			}),
		};
		return { store, map, gets, sets };
	}

	function mountRuntime(fake: ReturnType<typeof makeFakeMeta>): void {
		runtimeAccess.setStoreRuntime({
			database: {},
			meta: fake.store,
			writeQueue: {},
			draft: {},
		} as never);
	}

	const row = (tags: string[], sweetDry: number | null = null): PalateRawRow => ({
		flavor_tags: tags,
		slider_sweet_dry: sweetDry,
		slider_light_full: null,
		slider_smooth_punchy: null,
		verdict: null,
	});
	const FULL_ROWS_M55: readonly PalateRawRow[] = [
		...Array.from({ length: 7 }, () => row(["flavor-smoke"], 0.2)),
		...Array.from({ length: 3 }, () => row(["flavor-oak"], 0.2)),
	];
	const NEAR_EMPTY_ROWS_M55: readonly PalateRawRow[] = [row([]), row([])];
	const EMERGING_ROWS_M55: readonly PalateRawRow[] = [
		row(["flavor-smoke"], 0.8),
		row(["flavor-smoke"], 0.8),
		row(["flavor-smoke"]),
		row(["flavor-smoke"]),
		row(["flavor-oak"]),
	];

	beforeEach(() => {
		jest.clearAllMocks();
		__control.reset();
		runtimeAccess.setStoreRuntime(null);
		tabTopScrollRegistry.unregisterTabTopScroll("palate");
		mockDerivePalate.mockImplementation(realDerivePalate);
		mockReadPalateRows.mockResolvedValue(FULL_ROWS_M55);
	});

	afterEach(() => {
		// The REDs abort mid-test: drop every app-local seam the arm touched
		// (5.1 describe-note precedent — __control.reset() alone is not enough).
		runtimeAccess.setStoreRuntime(null);
		tabTopScrollRegistry.unregisterTabTopScroll("palate");
	});

	// Planted probe (5.4 precedent): the SAME matcher finds the frozen headline
	// when it exists, so every absence assertion below is non-vacuous.
	test("5.5-COMP-001 planted probe [P0] the banner matchers are live: the frozen headline and CTA are findable by text and by role when planted", () => {
		const probe = render(<Text>{HEADLINE}</Text>);
		expect(screen.getByText(HEADLINE)).toBeTruthy();
		probe.unmount();
	});

	test("5.5-COMP-001 C01-1 [P0] Full-arm banner mounts exactly once with the frozen headline + CTA, composed as the prompt seam's merged element, the CTA at the platform touch target, and NO announcement on render — RED: no banner exists", async () => {
		mountRuntime(makeFakeMeta());
		const announceSpy = jest
			.spyOn(AccessibilityInfo, "announceForAccessibility")
			.mockImplementation(() => undefined);
		try {
			const view = render(<Palate />);
			await act(async () => __control.focus("root"));
			await waitFor(() => expect(screen.queryByTestId("palate-derivation-result")).not.toBeNull());
			// RED: the suggestion is absent (expected once, received none).
			expect(screen.queryAllByText(HEADLINE)).toHaveLength(1);
			// The prompt seam composes ONE merged accessible element per the house
			// rule: the host control carries the frozen headline as its accessible
			// name (button role); the CTA is its own button with the frozen label.
			// 5.5 REMEDIATION WAVE 1 re-pin (explicit reason): the host's SR name is
			// now the action-composed disclosure (permanent one-time consequence),
			// not the bare headline.
			const host = screen.getByRole("button", { name: HOST_SR_NAME });
			expect(host).toBeTruthy();
			const cta = screen.getByRole("button", { name: CTA });
			expect(cta).toBeTruthy();
			// CtaButton consumed UNMODIFIED: the platform minimum touch target.
			const tapTargetFloor =
				Platform.OS === "ios"
					? platformConstants.tapTarget.minPt
					: platformConstants.tapTarget.minDp;
			expect(flattenedStyleOf(cta).minHeight).toBe(tapTargetFloor);
			// 5.5 REMEDIATION WAVE 1 (access finding 5.5-access-host-touch-target-unpinned,
			// explicit reason): the page-owned dismiss host carries the SAME platform
			// floor via styles.milestoneBanner — pinned here so a dropped minHeight on
			// the accidental-dismiss surface can never stay green (the CTA pin above
			// is the in-suite precedent).
			expect(flattenedStyleOf(host).minHeight).toBe(tapTargetFloor);
			// Exactly-one-primary-per-screen: the Full arm's CTA is the only
			// "Set up automatic backups" button.
			expect(screen.getAllByRole("button", { name: CTA })).toHaveLength(1);
			// No announcement utterance on render — control state is the exposure
			// (chip-row precedent; a one-time prompt must not spam SR output).
			AccessibilityInfo.announceForAccessibility("probe");
			expect(announceSpy).toHaveBeenCalledTimes(1);
			announceSpy.mockClear();
			await act(async () => __control.focus(null));
			view.unmount();
			expect(announceSpy).not.toHaveBeenCalled();
		} finally {
			announceSpy.mockRestore();
		}
	});

	test("5.5-COMP-001 C01-2 [P0] suppression render: `backup_auto_configured` present → the banner is absent even in the Full arm (row 4; planned passing negative with a planted probe)", async () => {
		mountRuntime(makeFakeMeta({ [SUPPRESSION_KEY]: "1" }));
		const probe = render(<Text>{HEADLINE}</Text>);
		expect(screen.getByText(HEADLINE)).toBeTruthy();
		probe.unmount();
		const view = render(<Palate />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(screen.queryByTestId("palate-derivation-result")).not.toBeNull());
		expect(screen.queryByText(HEADLINE)).toBeNull();
		// 5.5 REMEDIATION WAVE 1 re-pin (explicit reason): the absent host is
		// looked up by its action-composed SR name, not the bare headline.
		expect(screen.queryByRole("button", { name: HOST_SR_NAME })).toBeNull();
		expect(screen.queryByRole("button", { name: CTA })).toBeNull();
		await act(async () => __control.focus(null));
		view.unmount();
	});

	test("5.5-COMP-001 C01-3 [P0] deep-link probe: the CTA tap pushes /settings EXACTLY once with NO params and is NOT a dismissal — zero meta writes, and returning still shows the suggestion (row 3) — RED: no CTA exists", async () => {
		const fake = makeFakeMeta();
		mountRuntime(fake);
		const view = render(<Palate />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(screen.queryByTestId("palate-derivation-result")).not.toBeNull());
		// RED: the banner (and its CTA) does not exist.
		expect(screen.queryAllByText(HEADLINE)).toHaveLength(1);
		const user = userEvent.setup();
		await user.press(screen.getByRole("button", { name: CTA }));
		expect(__control.calls).toEqual([{ method: "push", args: ["/settings"] }]);
		// The push is NOT a dismissal: zero meta writes through the observed seam.
		expect(fake.sets).toEqual([]);
		// Returning (focus recompute) still shows the suggestion.
		await act(async () => __control.focus(null));
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(screen.queryByTestId("palate-derivation-result")).not.toBeNull());
		expect(screen.queryByText(HEADLINE)).not.toBeNull();
		await act(async () => __control.focus(null));
		view.unmount();
	});

	test("5.5-COMP-001 C01-4 [P0] non-Full absence census: the banner is absent in EVERY non-Full arm — Zero, Near-empty, Emerging, derive-failed, read-failed (row 8; planned passing negative with a planted probe)", async () => {
		const probe = render(<Text>{HEADLINE}</Text>);
		expect(screen.getByText(HEADLINE)).toBeTruthy();
		probe.unmount();
		const arms: Array<[string, () => void]> = [
			[
				"zero",
				() => {
					mockReadPalateRows.mockResolvedValue([]);
				},
			],
			[
				"near-empty",
				() => {
					mockReadPalateRows.mockResolvedValue(NEAR_EMPTY_ROWS_M55);
				},
			],
			[
				"emerging",
				() => {
					mockReadPalateRows.mockResolvedValue(EMERGING_ROWS_M55);
				},
			],
			[
				"derive-failed",
				() => {
					mockReadPalateRows.mockResolvedValue(NEAR_EMPTY_ROWS_M55);
					mockDerivePalate.mockImplementation(() => {
						throw new Error("planted engine failure");
					});
				},
			],
			[
				"read-failed",
				() => {
					mockReadPalateRows.mockRejectedValue(new Error("planted read failure"));
				},
			],
		];
		for (const [arm, seed] of arms) {
			mountRuntime(makeFakeMeta());
			seed();
			const view = render(<Palate />);
			await act(async () => __control.focus("root"));
			if (arm === "read-failed" || arm === "derive-failed") {
				await waitFor(() => expect(screen.queryByTestId("quiet-error")).not.toBeNull());
			} else {
				await waitFor(() =>
					expect(screen.queryByTestId("palate-derivation-result")).not.toBeNull(),
				);
			}
			expect(screen.queryByText(HEADLINE)).toBeNull();
			// 5.5 REMEDIATION WAVE 1 re-pin (explicit reason): the absent host is
			// looked up by its action-composed SR name, not the bare headline.
			expect(screen.queryByRole("button", { name: HOST_SR_NAME })).toBeNull();
			expect(screen.queryByRole("button", { name: CTA })).toBeNull();
			await act(async () => __control.focus(null));
			view.unmount();
		}
	});

	test("5.5-COMP-001 C01-5 [P1] the read-failure arm owns the surface: the frozen errorStoreRead pair renders unchanged, no banner beside the error, no invented state, Try again is the one user-initiated re-read (row 7)", async () => {
		mountRuntime(makeFakeMeta());
		mockReadPalateRows.mockRejectedValue(new Error("planted read failure"));
		const view = render(<Palate />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(screen.queryByTestId("quiet-error")).not.toBeNull());
		expect(screen.getByText(strings.errorStoreRead)).toBeTruthy();
		expect(screen.getByRole("button", { name: strings.errorStoreReadAction })).toBeTruthy();
		expect(screen.queryByText(HEADLINE)).toBeNull();
		// 5.5 REMEDIATION WAVE 1 re-pin (explicit reason): the absent host is
		// looked up by its action-composed SR name, not the bare headline.
		expect(screen.queryByRole("button", { name: HOST_SR_NAME })).toBeNull();
		expect(screen.queryByRole("button", { name: CTA })).toBeNull();
		// No invented state: no ERR_ code is user-visible anywhere in the tree.
		const texts = collectTexts(view.toJSON());
		expect(texts.some((t) => /ERR_/.test(t))).toBe(false);
		// Try again = exactly one user-initiated re-read (no auto-retry).
		const user = userEvent.setup();
		await user.press(screen.getByRole("button", { name: strings.errorStoreReadAction }));
		await waitFor(() => expect(mockReadPalateRows).toHaveBeenCalledTimes(2));
		await act(async () => __control.focus(null));
		view.unmount();
	});

	test("5.5-COMP-001 C01-6 [P0] focus-return re-read + epoch discipline: the persisted milestone gate is re-consulted through the meta seam on EVERY epoch (no module memory, no untracked memo) and a superseded epoch's commit never renders or writes (rows 9/11) — RED: no meta consumption exists", async () => {
		const fake = makeFakeMeta();
		mountRuntime(fake);
		// Deferred reads: epoch #1 is blurred away before it commits.
		const resolvers: Array<(rows: readonly PalateRawRow[]) => void> = [];
		mockReadPalateRows.mockImplementation(
			() =>
				new Promise<readonly PalateRawRow[]>((resolve) =>
					resolvers.push(resolve as (rows: readonly PalateRawRow[]) => void),
				),
		);
		const view = render(<Palate />);
		await act(async () => __control.focus("root"));
		// RED: the one-time gate never consults the persisted meta seam — the
		// expected shape is BOTH pinned keys re-read per epoch, received none.
		expect(fake.gets).toEqual(expect.arrayContaining([DISMISSAL_KEY, SUPPRESSION_KEY]));
		// Epoch #2 commits first: the Near-empty arm lands.
		await act(async () => __control.focus(null));
		await act(async () => __control.focus("root"));
		await act(async () => resolvers[1]!(NEAR_EMPTY_ROWS_M55));
		await waitFor(() => expect(screen.getByTestId("palate-derivation-result")).toBeTruthy());
		// The blurred-away epoch #1 resolves LATE with Full rows: the epoch guard
		// discards it — no banner may appear from a stale commit, and no meta
		// write may ride it (row 11: a cancelled epoch never writes/renders).
		await act(async () => resolvers[0]!(FULL_ROWS_M55));
		expect(screen.queryByText(HEADLINE)).toBeNull();
		expect(fake.sets).toEqual([]);
		// Focus return re-reads persisted truth: the meta consultation grows with
		// every epoch (no module memory, no untracked memo).
		const readsAfterTwoEpochs = fake.gets.length;
		await act(async () => __control.focus(null));
		await act(async () => __control.focus("root"));
		await act(async () => resolvers[2]!(FULL_ROWS_M55));
		await waitFor(() => expect(screen.queryByText(HEADLINE)).not.toBeNull());
		expect(fake.gets.length).toBeGreaterThan(readsAfterTwoEpochs);
		await act(async () => __control.focus(null));
		view.unmount();
	});

	test("5.5-COMP-001 C01-7 [P0] dismiss tap: the banner's host control writes the persisted dismissal exactly once, the banner leaves, and a re-open never re-fires (row 2 render half; U02-2 companion) — RED: no banner exists", async () => {
		const fake = makeFakeMeta();
		mountRuntime(fake);
		const view = render(<Palate />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(screen.queryByTestId("palate-derivation-result")).not.toBeNull());
		// RED: the banner (and its dismiss host) does not exist.
		expect(screen.queryAllByText(HEADLINE)).toHaveLength(1);
		// 5.5 REMEDIATION WAVE 1 re-pin (explicit reason): the pressed host is
		// looked up by its action-composed SR name — the same name a screen
		// reader activates — not the bare headline.
		const user = userEvent.setup();
		await user.press(screen.getByRole("button", { name: HOST_SR_NAME }));
		expect(fake.sets).toEqual([{ key: DISMISSAL_KEY, value: "1" }]);
		expect(screen.queryByText(HEADLINE)).toBeNull();
		// A re-open re-reads persisted truth and never re-fires (U02-2 companion).
		await act(async () => __control.focus(null));
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(screen.queryByTestId("palate-derivation-result")).not.toBeNull());
		expect(screen.queryByText(HEADLINE)).toBeNull();
		expect(fake.sets).toEqual([{ key: DISMISSAL_KEY, value: "1" }]);
		await act(async () => __control.focus(null));
		view.unmount();
	});

	// Step-7 automation-expansion addendum (explicit reason, never a silent
	// extension): the planned map owned transition row 10 by U02-7 alone — the
	// module + real-DB write-failure proof. The PAGE-level user-visible half of
	// row 10 (a failed dismissal write must REVERT the optimistic hide while the
	// epoch is current — the root AGENTS.md 5.5 clause and the page's own
	// contract comment) had no automated proof: a dropped `.catch` revert would
	// leave the banner hidden despite the failed write with every existing suite
	// green (U02-7 tests the module directly, C01-7 the success path only).
	test("5.5-COMP-001 C01-8 [P1] write-failure render half: a failed dismissal write reverts the optimistic hide while the epoch is current — the banner stays visible, the flag stays absent, and no auto-retry fires (row 10 page half; U02-7 companion)", async () => {
		const fake = makeFakeMeta();
		mountRuntime(fake);
		const view = render(<Palate />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(screen.queryByTestId("palate-derivation-result")).not.toBeNull());
		expect(screen.queryAllByText(HEADLINE)).toHaveLength(1);
		// Plant the write failure AFTER landing: the eligibility-only open writes
		// nothing (U02-1's negative half), so the tap attempts EXACTLY one write.
		// M5/F032: the planted write REJECTS ON A DEFERRED WE CONTROL — the
		// user-level press drains its own event cascade, so an IMMEDIATELY
		// rejected write would already have reverted the optimistic hide by the
		// time await user.press resolves. Holding the rejection re-observes the
		// SAME pinned sequence (optimistic hide → revert while the epoch is
		// current) through the user-sequenced tap.
		let rejectWrite!: (reason: Error) => void;
		fake.store.set = (key: string, value: string) => {
			fake.sets.push({ key, value });
			return new Promise<never>((_, reject) => {
				rejectWrite = reject;
			});
		};
		// 5.5 REMEDIATION WAVE 1 re-pin (explicit reason): the pressed host is
		// looked up by its action-composed SR name, not the bare headline.
		const user = userEvent.setup();
		await user.press(screen.getByRole("button", { name: HOST_SR_NAME }));
		// The optimistic hide is synchronous — observable while the planted
		// write is HELD unresolved...
		expect(screen.queryByText(HEADLINE)).toBeNull();
		// ...and the rejection reverts it while the epoch is still current.
		rejectWrite(new Error("planted dismissal write failure"));
		await act(async () => {});
		expect(screen.queryByText(HEADLINE)).not.toBeNull();
		// 5.5 REMEDIATION WAVE 1 re-pin (explicit reason): the reverted host is
		// looked up by its action-composed SR name, not the bare headline.
		expect(screen.getByRole("button", { name: HOST_SR_NAME })).toBeTruthy();
		// The failed write left the flag ABSENT — persisted truth untouched.
		expect(fake.map.has(DISMISSAL_KEY)).toBe(false);
		expect(fake.sets).toEqual([{ key: DISMISSAL_KEY, value: "1" }]);
		// No auto-retry (NFR-2): the attempt count never grows on its own.
		await act(async () => {});
		expect(fake.sets).toHaveLength(1);
		await act(async () => __control.focus(null));
		view.unmount();
	});

	// 5.5 REMEDIATION WAVE 1 addendum (explicit reason, never a silent
	// extension): C01-6's epoch arm defers the ROWS read while the meta gate
	// resolves synchronously — the gate-await commit window (the second await
	// the 5.5 gate read inserted after the rows guard) had no automated proof.
	// C01-9 parks an epoch ON the gate await, supersedes it, and lets the late
	// gate resolution race a committed newer epoch (the code/secrecy packet's
	// stale-epoch-gate-commit-window proving check; red-by-removal recorded:
	// with the post-gate-await re-guard removed the stale commit re-renders the
	// banner over the newer epoch's arm and this probe fails).
	test("5.5-COMP-001 C01-9 [P0] 5.5 remediation wave 1 — the commit path re-guards the epoch after the GATE await: a superseded epoch's late gate resolution commits NOTHING (no stale banner, no clobbered display state, zero meta writes) (rows 9/11 two-await/two-guard shape)", async () => {
		const fake = makeFakeMeta();
		mountRuntime(fake);
		// Epoch 1 resolves its rows fast but parks on the gate read: the FIRST
		// dismissal-key get is deferred; every later get rides the normal map.
		mockReadPalateRows.mockResolvedValueOnce(FULL_ROWS_M55);
		mockReadPalateRows.mockResolvedValueOnce(NEAR_EMPTY_ROWS_M55);
		let releaseEpoch1Gate!: (value: string | null) => void;
		let epoch1GateDeferred = false;
		const innerGet = fake.store.get;
		fake.store.get = (key: string) => {
			if (key === DISMISSAL_KEY && !epoch1GateDeferred) {
				epoch1GateDeferred = true;
				return new Promise<string | null>((resolve) => (releaseEpoch1Gate = resolve));
			}
			return innerGet(key);
		};
		const view = render(<Palate />);
		await act(async () => __control.focus("root"));
		// Epoch 1 passed its rows guard and is parked on `await gatePromise`.
		expect(epoch1GateDeferred).toBe(true);
		expect(screen.queryByTestId("palate-derivation-result")).toBeNull();
		// A superseding focus-away/focus-back epoch starts and COMMITS: epoch 2
		// reads the gate synchronously and lands the Near-empty arm.
		await act(async () => __control.focus(null));
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(screen.queryByTestId("palate-derivation-result")).not.toBeNull());
		expect(screen.queryByText(HEADLINE)).toBeNull();
		// The stale epoch's gate resolution lands LATE: the re-guard after the
		// gate await must discard the whole commit.
		await act(async () => {
			releaseEpoch1Gate!(null);
		});
		// The banner stays epoch-2 truth (Near-empty: no banner), the held
		// derivation result was never clobbered, and the stale epoch wrote
		// nothing (row 11: a cancelled epoch never renders and never writes).
		expect(screen.queryByText(HEADLINE)).toBeNull();
		expect(screen.queryByRole("button", { name: HOST_SR_NAME })).toBeNull();
		expect(screen.queryByTestId("palate-derivation-result")).not.toBeNull();
		expect(fake.sets).toEqual([]);
		await act(async () => __control.focus(null));
		view.unmount();
	});

	// 5.5 REMEDIATION WAVE 1 addendum (explicit reason, never a silent
	// extension): the row-11 WRITE half — C01-6 proves the derivation/commit
	// epoch arm and C01-8 the write failure while the epoch is CURRENT, but no
	// automated arm superseded an epoch between the dismissal tap and the
	// write settling (the page contract's documented guard branch at the
	// dismissal catch). C01-10 is the defense-in-depth pin: a counterfactual
	// removal of the epoch guard produces no observable display divergence
	// today (the newer epoch re-derives pending from persisted truth), so this
	// probe pins the branch's OBSERVABLE contract — the newer epoch's display
	// state is neither reverted nor re-hidden and the write attempt is never
	// duplicated.
	test("5.5-COMP-001 C01-10 [P1] 5.5 remediation wave 1 — the stale dismissal-write catch neither reverts nor re-hides the newer epoch's display state and never duplicates the write (row 11 write half; C01-6/C01-8 companions)", async () => {
		const fake = makeFakeMeta();
		mountRuntime(fake);
		const view = render(<Palate />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(screen.queryByTestId("palate-derivation-result")).not.toBeNull());
		expect(screen.queryAllByText(HEADLINE)).toHaveLength(1);
		// Plant the DEFERRED write rejection: the attempt is recorded, the set
		// promise stays pending until released.
		let rejectWrite!: (reason?: unknown) => void;
		fake.store.set = (key: string, value: string) => {
			fake.sets.push({ key, value });
			return new Promise<void>((_resolve, reject) => {
				rejectWrite = reject;
			});
		};
		// The tap: the optimistic hide plus the in-flight dismissal write.
		const user = userEvent.setup();
		await user.press(screen.getByRole("button", { name: HOST_SR_NAME }));
		expect(screen.queryByText(HEADLINE)).toBeNull();
		// A newer epoch starts and COMMITS from the PRE-write persisted truth
		// (the flag is still absent): the banner re-shows — the newer epoch's
		// display state.
		await act(async () => __control.focus(null));
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(screen.queryByText(HEADLINE)).not.toBeNull());
		// NOW the stale rejection settles into the epoch-1 catch.
		await act(async () => {
			rejectWrite!(new Error("planted dismissal write failure"));
		});
		// The stale catch neither reverts nor re-hides the newer epoch's display
		// state: the banner stays exactly as the newer epoch committed it.
		expect(screen.queryByText(HEADLINE)).not.toBeNull();
		expect(screen.getByRole("button", { name: HOST_SR_NAME })).toBeTruthy();
		// No duplicate write: exactly ONE dismissal attempt rode the one tap.
		expect(fake.sets).toEqual([{ key: DISMISSAL_KEY, value: "1" }]);
		// The failed write left the flag ABSENT — persisted truth untouched.
		expect(fake.map.has(DISMISSAL_KEY)).toBe(false);
		await act(async () => __control.focus(null));
		view.unmount();
	});
});
