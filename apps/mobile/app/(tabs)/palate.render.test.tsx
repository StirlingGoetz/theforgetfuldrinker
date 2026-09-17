// UNIT-LEVEL (mocked expo-router + store bridges) — never cited as native navigation/routing proof.
//
// ATDD Story 2.4 — AC1 S2 home route (palate) — the palate half of the
// Coverage Plan S2-home-chrome route arms (design §Not in Scope: content/states
// belong to E5; the arm asserts the placeholder line + chrome absence only).
// Same contract shape as the catalog route arm; RED at baseline 8f218cb:
// app/(tabs)/palate.tsx absent — ERR_MODULE_NOT_FOUND names the route module.

import { beforeEach, describe, expect, jest, test } from "@jest/globals";

// Load-bearing statement barrier (w4ca-001/w4tq-001, wave 3): this type-only declaration splits
// the import list into two organizeImports chunks so biome cannot sort "@forgetfuldrinker/domain"
// (alphabetically first) above "@jest/globals". jest-hoist raises both jest.mock factories above
// the transpiled requires and lazily invokes the domain factory at that import's require, so
// `jest` must initialize FIRST; per-import biome-ignore pins and blank lines provably do not
// hold this order (biome 2.5.11 sorts across both — wave-3 evidence). Stripped at compile time;
// no runtime effect.
declare const biomeImportOrderBarrier: true;

import { derivePalate } from "@forgetfuldrinker/domain";
import { act, render, screen, waitFor } from "@testing-library/react-native";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView } from "react-native";
import { __control } from "../../src/__mocks__/expo-router.ts";
import { type PalateRawRow, readPalateRows } from "../../src/data/palate-read.ts";
import * as runtimeAccess from "../../src/data/runtime-access.ts";
import { tabTopScrollRegistry } from "../../src/navigation/scroll-registry.ts";
import { strings } from "../../src/strings/en.ts";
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
	},
	{
		flavor_tags: ["oak-a"],
		slider_sweet_dry: null,
		slider_light_full: 1,
		slider_smooth_punchy: null,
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
		expect(screen.UNSAFE_queryAllByType(Pressable as never)).toHaveLength(0);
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
