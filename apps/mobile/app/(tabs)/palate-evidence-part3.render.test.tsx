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
