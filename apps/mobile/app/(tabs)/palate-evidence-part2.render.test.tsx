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
		expect(Platform.OS).toBe("ios");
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
			const tapTargetFloor = 44;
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
		const arms: Array<[string, () => void, string]> = [
			[
				"zero",
				() => {
					mockReadPalateRows.mockResolvedValue([]);
				},
				"palate-derivation-result",
			],
			[
				"near-empty",
				() => {
					mockReadPalateRows.mockResolvedValue(NEAR_EMPTY_ROWS_M55);
				},
				"palate-derivation-result",
			],
			[
				"emerging",
				() => {
					mockReadPalateRows.mockResolvedValue(EMERGING_ROWS_M55);
				},
				"palate-derivation-result",
			],
			[
				"derive-failed",
				() => {
					mockReadPalateRows.mockResolvedValue(NEAR_EMPTY_ROWS_M55);
					mockDerivePalate.mockImplementation(() => {
						throw new Error("planted engine failure");
					});
				},
				"quiet-error",
			],
			[
				"read-failed",
				() => {
					mockReadPalateRows.mockRejectedValue(new Error("planted read failure"));
				},
				"quiet-error",
			],
		];
		for (const [, seed, expectedReadyTestId] of arms) {
			mountRuntime(makeFakeMeta());
			seed();
			const view = render(<Palate />);
			await act(async () => __control.focus("root"));
			await waitFor(() => expect(screen.queryByTestId(expectedReadyTestId)).not.toBeNull());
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
});
