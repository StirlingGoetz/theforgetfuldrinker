// UNIT-LEVEL (mocked expo-router + store bridges) — never cited as native navigation/routing proof.
//
// ATDD Story 2.4 — AC1 S2/S3/S4/S5 (test-design-story-2-4.md Coverage Plan
// S2-home-chrome, S3-settings-door (L2 half), S4-active-tab, S5-inactive-tab).
// Renders the REAL (tabs) group layout with the mocked expo-router (render-through
// Tabs + recording router + the §F focus channel) and the REAL home route modules
// materialized through the mock's screen registry:
//   S2: BottomBar visible with the FOUR FR-18 contract values (labels
//       "Catalog"/"Palate"/"Log a pour" + the ⚙ action SR "Settings"); the
//       GlobalHeader has exactly ONE trailing action; the NATIVE tab bar is
//       absent from the tree (structural property of the mocked Tabs — the
//       UNIT-LEVEL label carries the evidence limit; L3 C1 is the native proof,
//       R-003).
//   S3: ⚙ press ⇒ router.push("/settings") recorded (the sole door; the L1
//       wiring-chrome arm pins exactly ONE /settings push site statically).
//   S3b (step-8 EC-6, the pinned-push mechanism corner): a fast SECOND ⚙ press
//       pushes NO duplicate — the handler dedupes (synchronous ref) until the
//       route moves off /settings, then the door works again. The spec keeps
//       `router.push("/settings")` pinned; only the duplication is removed.
//   S4: active-tab reselection (onTabPress wasActive=true) ⇒ the focused home
//       screen's REGISTERED top-scroll fires exactly once; the other tab's
//       callback zero times (the resolution is observed by wrapping
//       tabTopScrollRegistry.topScrollFor on the shared jest module instance —
//       the registry is pinned as a mutable object export, S6/L1).
//   S5: inactive-tab press (wasActive=false) ⇒ router navigation to the target
//       tab recorded AND zero scroll resolutions.
// RED at baseline 8f218cb: the group layout + both home routes are absent —
// ERR_MODULE_NOT_FOUND names each; post-DEV the contract-string keys (X1) must
// also be landed or the label assertions stay red (interlock recorded).

import { beforeEach, describe, expect, jest, test } from "@jest/globals";
import { act, render, screen, userEvent } from "@testing-library/react-native";
import { __control } from "../../src/__mocks__/expo-router.ts";
import { tabTopScrollRegistry } from "../../src/navigation/scroll-registry.ts";
import { strings } from "../../src/strings/en.ts";
// Baseline 8f218cb: the three imports below are the ATDD red (file-level, 2.3
// precedent) — the group layout + the two home routes do not exist yet; jest
// names the first missing module at suite load.
import GroupLayout from "./_layout.tsx";
import Catalog from "./catalog.tsx";
import Palate from "./palate.tsx";

describe("S2/S3/S4/S5 (tabs) group layout (unit-level)", () => {
	beforeEach(() => {
		jest.clearAllMocks();
		__control.reset();
	});

	function renderGroup() {
		// The mock's screen registry materializes the REAL route components: the
		// factory must return a COMPONENT ELEMENT (React renders it under the
		// screen's name context — the §F focus channel). Invoking the component
		// as a bare function (`Catalog()`) runs its hooks in the parent's
		// dispatcher window (the screen double's) — the screen-name context
		// resolves null and the focus channel never registers (step-5 TD
		// adjustment; the ATDD suite could not observe this: it reded
		// module-absent before the factory path ever executed).
		__control.setScreen("catalog", () => <Catalog />);
		__control.setScreen("palate", () => <Palate />);
		return render(<GroupLayout />);
	}

	test("S2-home-chrome: BottomBar visible with the contract labels; GlobalHeader with exactly ONE trailing ⚙ action; the native tab bar is absent", async () => {
		renderGroup();
		__control.setSegments(["(tabs)", "catalog"]);
		await act(() => {
			__control.focus("catalog");
		});
		// BottomBar (2.1) mounted in the group layout, with the EXACT FR-18 contract values
		expect(screen.queryByTestId("global-bottom-bar")).toBeTruthy();
		expect(screen.queryByText(strings.tabCatalogLabel)).toBeTruthy();
		expect(screen.queryByText(strings.tabPalateLabel)).toBeTruthy();
		expect(screen.queryByText(strings.logActionLabel)).toBeTruthy();
		// GlobalHeader with exactly one trailing action (⚙, SR "Settings")
		expect(screen.queryByTestId("global-header")).toBeTruthy();
		expect(screen.getAllByTestId("global-header-action")).toHaveLength(1);
		const action = screen.getAllByTestId("global-header-action")[0]!;
		expect(action.props.accessibilityLabel).toBe(strings.settingsActionLabel);
		// Native tab bar absent: EVERY tab-role element in the tree is the project
		// BottomBar's own two tab buttons (2.1's BottomBar pins
		// accessibilityRole="tab" on them — the ATDD null assertion as authored was
		// ungreenable against the mandated chrome; this exact-set form pins BOTH
		// that the navigator synthesizes no native-bar tab AND that the project
		// bar is present). Non-vacuity: a mounted home screen's content must be
		// visible through Tabs (asserted next).
		const tabRoleEls = screen.getAllByRole("tab");
		expect(tabRoleEls).toHaveLength(2);
		for (const el of tabRoleEls) {
			expect(el.props.testID).toMatch(/^global-tab-(catalog|palate)$/);
		}
		// Story 4.1 replaces the placeholder with the virtualized populated body;
		// retain this non-vacuity check against its instrumentation seam.
		expect(screen.queryByText(strings.catalogHeading)).toBeTruthy();
		expect(screen.queryByTestId("catalog-performance-receipt")).toBeTruthy();
	});

	test("S3-settings-door (L2 half): the ⚙ press records router.push('/settings') — the sole settings door", async () => {
		renderGroup();
		__control.setSegments(["(tabs)", "catalog"]);
		await act(() => {
			__control.focus("catalog");
		});
		const user = userEvent.setup();
		const action = screen.getAllByTestId("global-header-action")[0]!;
		await user.press(action);
		const pushes = __control.calls.filter((c) => c.method === "push" && c.args[0] === "/settings");
		expect(pushes).toHaveLength(1);
	});

	// EC-6 (step-7 finding, the pinned-push mechanism corner): the spec pins
	// `router.push("/settings")` verbatim, but expo-router `push` always APPENDS a
	// Stack entry — and the ⚙ exists only on home-level pages, so a fast
	// double-press is the sole reachable duplication shape. The repair keeps the
	// pinned push but makes it non-duplicating (synchronous dedupe; the guard
	// clears only when the route moves off /settings). This arm proves BOTH
	// directions: the second push never records, and the door works again once
	// focus has returned to a home page.
	test("S3b-settings-door double-press (EC-6): a fast second ⚙ press pushes NO duplicate /settings entry; the door re-arms only once the route moves off settings", async () => {
		renderGroup();
		__control.setSegments(["(tabs)", "catalog"]);
		await act(() => {
			__control.focus("catalog");
		});
		const user = userEvent.setup();
		const action = screen.getAllByTestId("global-header-action")[0]!;
		// press 1 from a home page: the pinned push records exactly one entry
		await user.press(action);
		// press 2 (fast — the route change may not have re-rendered yet): NO duplicate
		await user.press(action);
		let pushes = __control.calls.filter((c) => c.method === "push" && c.args[0] === "/settings");
		expect(pushes).toHaveLength(1);
		// press 3 while the route is still on /settings (a covered-layout press): NO duplicate
		await user.press(action);
		pushes = __control.calls.filter((c) => c.method === "push" && c.args[0] === "/settings");
		expect(pushes).toHaveLength(1);
		// the back-to-catalog shape (route moves off settings): the guard clears —
		// the door works again, pushing a fresh single entry (no permanent latch)
		await act(() => {
			__control.setSegments(["(tabs)", "catalog"]);
			__control.focus("catalog");
		});
		await user.press(action);
		pushes = __control.calls.filter((c) => c.method === "push" && c.args[0] === "/settings");
		expect(pushes).toHaveLength(2);
	});

	test("S4-active-tab: reselecting the ACTIVE tab (wasActive=true) fires the registered top-scroll EXACTLY once; the other tab zero times", async () => {
		renderGroup();
		__control.setSegments(["(tabs)", "catalog"]);
		await act(() => {
			__control.focus("catalog");
		});
		// Observe the registry resolve (the pinned mutable object export — S6).
		const resolves: { tab: string; fired: boolean }[] = [];
		const original = tabTopScrollRegistry.topScrollFor;
		const spy = (tab: string) => {
			const cb = original(tab);
			// the pinned consumer contract (design §F): the handler fires the
			// RESOLVED callback when non-null — non-null resolution is the firing
			// precondition (the callback itself is the route's, owned by DEV).
			resolves.push({ tab, fired: typeof cb === "function" });
			return cb;
		};
		tabTopScrollRegistry.topScrollFor = spy;
		try {
			const user = userEvent.setup();
			const catalogTab = screen.getByTestId("global-tab-catalog");
			await user.press(catalogTab);
			await user.press(catalogTab);
		} finally {
			tabTopScrollRegistry.topScrollFor = original;
		}
		const catalogFires = resolves.filter((r) => r.tab === "catalog");
		expect(catalogFires).toHaveLength(2);
		expect(catalogFires.every((r) => r.fired)).toBe(true);
		expect(resolves.filter((r) => r.tab === "palate")).toHaveLength(0);
		// an active-tab press must NOT navigate
		expect(
			__control.calls.some(
				(c) => (c.method === "push" || c.method === "navigate") && c.args[0]!.includes("palate"),
			),
		).toBe(false);
	});

	test("S5-inactive-tab: pressing the OTHER tab (wasActive=false) navigates the router and fires NO scroll", async () => {
		renderGroup();
		__control.setSegments(["(tabs)", "catalog"]);
		await act(() => {
			__control.focus("catalog");
		});
		const resolutions: string[] = [];
		const original = tabTopScrollRegistry.topScrollFor;
		tabTopScrollRegistry.topScrollFor = (tab: string) => {
			resolutions.push(tab);
			return original(tab);
		};
		try {
			const user = userEvent.setup();
			const palateTab = screen.getByTestId("global-tab-palate");
			await user.press(palateTab);
		} finally {
			tabTopScrollRegistry.topScrollFor = original;
		}
		// navigation recorded for the target tab (push or navigate to the palate route)
		expect(
			__control.calls.some(
				(c) => (c.method === "push" || c.method === "navigate") && c.args[0]!.includes("palate"),
			),
		).toBe(true);
		// zero scroll resolutions (a tab switch is navigation, not a scroll)
		expect(resolutions).toHaveLength(0);
	});

	// 2026-10-21 device-defect regressions — the home chrome.
	// (a) The tab navigator painted its OWN header over the project's: a light
	//     band with the raw route name ("catalog"/"palate") between the header and
	//     the page body. The project GlobalHeader is the only header.
	// (b) The palate title reused the app name instead of page spec 3.1's
	//     `palate-title` copy ("Your Palate").
	test("S2b-chrome: the tab navigator requests header suppression and the palate title matches its page spec", async () => {
		renderGroup();
		__control.setSegments(["(tabs)", "catalog"]);
		await act(() => {
			__control.focus("catalog");
		});
		// Every mounted navigator must suppress its own header.
		const options = __control.navigatorOptions;
		expect(options.length).toBeGreaterThan(0);
		for (const requested of options) {
			expect(requested.headerShown).toBe(false);
		}
		// The header title is the page's own copy, never the app name.
		expect(strings.palateHeading).toBe("Your Palate");
		const title = screen.getByTestId("global-header-title");
		expect(title).toHaveTextContent(strings.catalogHeading);
		await act(() => {
			__control.setSegments(["(tabs)", "palate"]);
		});
		await act(() => {
			__control.focus("palate");
		});
		expect(screen.getByTestId("global-header-title")).toHaveTextContent(strings.palateHeading);
		expect(screen.queryByText(strings.appHeading)).toBeNull();
	});
});
