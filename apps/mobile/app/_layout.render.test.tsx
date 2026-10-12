// UNIT-LEVEL (mocked expo-router + store bridges) — never cited as native navigation/routing proof.
//
// ATDD Story 2.4 — AC2 B3 boot composition mount (spec D-24-2; test-design-story-2-4.md
// §G TD-3 + Coverage Plan B3-boot-mount — THE D-ii user-journey: 2.3's party dissent
// "machinery-proven, NOT user-journey-proven until 2.4 mounts boot init" closes HERE
// at unit level). Renders the REAL root _layout with the TD-3 boot factory and a
// LATE-resolving initStore bridge (deterministic — no real-timer race, design
// Testability #4; the real ms-scale window is outside unit proof — recorded).
// Journey: in-flight tree = bare app background (NO ActivityIndicator, NO title,
// NO content — FR-1 absolute) → {ok:false, code: ERR_STORE_READ_FAILED} ⇒ the REAL
// 2.3 StoreInitFailureView MOUNTED full-page (REAL seeded errorStoreRead /
// errorStoreReadAction copy through the REAL QuietError; exactly one recovery
// action) → TRY AGAIN press re-invokes the init seam → success ⇒ the boot surface
// renders the RETIRED placeholder NO MORE (appTitle ABSENT from the rendered
// index — the baseline-inverted red) and router.replace(destination) is recorded.
// REAL here: the layout module (once DEV seeds it), the TD-3 boot factory, the 2.3
// StoreInitFailureView + QuietError + seeded strings. MOCKED: the expo-router
// auto-mock (recording router) + the connection initStore bridge (recording double).
// RED at baseline 8f218cb: the boot composition is absent — the _layout import
// fails naming the missing module / initStore is never invoked on mount (the
// baseline layout is a bare headerless Stack — the journey arms each name the
// missing piece; never a config crash).

// Story 2.6 (H family, D-26-5 consuming host) — additive extension import: the REAL baseline chrome
// component rendered THROUGH the test-utils public-entry helper (below). Placed FIRST in the import
// block per Biome organizeImports ordering (package specifiers before relatives); all pre-existing
// lines below are byte-identical; this line + the appended describe block(s) ARE the whole extension diff.
import { BottomBar } from "@forgetfuldrinker/ui-native";
import { beforeEach, describe, expect, jest, test } from "@jest/globals";
import { act, render, screen, userEvent, waitFor } from "@testing-library/react-native";
import { __control } from "../src/__mocks__/expo-router.ts";
import { initStore } from "../src/data/connection.ts";
import { strings } from "../src/strings/en.ts";
// Baseline 8f218cb: the layout module EXISTS (the 1.2 scaffold — a headerless
// Stack with no boot composition) — so the suite loads and the reds are the
// BEHAVIORAL ones: initStore is never invoked on mount (the boot composition is
// absent), the failure view never mounts, the retry never fires — each arm names
// the missing piece (never a config crash). Post-DEV (step 5) the same suite
// exercises the boot journey; if the layout's boot wiring imports the still-
// absent src/navigation/boot.ts, the suite reds file-level naming THAT module
// (the TD-3 factory — the other missing piece of the D-ii journey).
import RootLayout from "./_layout.tsx";

// The initStore bridge is the ONLY mocked seam: requireActual keeps every other
// connection.ts export (the module graph stays intact); only initStore is doubled.
jest.mock("../src/data/connection.ts", () => {
	const actual = jest.requireActual(
		"../src/data/connection.ts",
	) as typeof import("../src/data/connection.ts");
	return { ...actual, initStore: jest.fn() };
});

const mockInit = jest.mocked(initStore);

/** A gate the test holds: a late-resolving init promise. */
// Keep named failure diagnostics and TypeScript narrowing while using the suite's Jest dialect.
function expectCondition(condition: unknown, message: string): asserts condition {
	try {
		expect(condition).toBeTruthy();
	} catch (cause) {
		throw new Error(message, { cause });
	}
}

function makeDeferred() {
	let resolve: (v: unknown) => void = () => {};
	const promise = new Promise((r) => {
		resolve = r;
	});
	return { resolve, promise };
}

const FAKE_RUNTIME = {
	database: {},
	meta: { get: async () => null, set: async () => {} },
	writeQueue: {},
	draft: {},
};

describe("B3-boot-mount (the D-ii user-journey, unit-level)", () => {
	let defers: ReturnType<typeof makeDeferred>[];
	let calls: number;

	beforeEach(() => {
		jest.clearAllMocks();
		__control.reset();
		defers = [];
		calls = 0;
		mockInit.mockImplementation(() => {
			calls += 1;
			defers[calls - 1] ??= makeDeferred();
			// indexed access isn't narrowed by ??= under noUncheckedIndexedAccess
			const deferred = defers[calls - 1] as ReturnType<typeof makeDeferred>;
			return deferred.promise as never;
		});
	});

	test("in-flight: initStore invoked ONCE on mount; the tree is the bare background (NO ActivityIndicator, NO title, NO content)", async () => {
		render(<RootLayout />);
		await act(async () => {});
		expect(mockInit).toHaveBeenCalledTimes(1);
		const tree = screen.toJSON();
		expect(tree).not.toBeNull();
		const flat = JSON.stringify(tree);
		expect(flat).not.toContain("ActivityIndicator");
		expect(flat).not.toContain(strings.appTitle);
		expect(collectTexts(tree)).toEqual([]);
	});

	test("failure: {ok:false, code: ERR_STORE_READ_FAILED} ⇒ the REAL 2.3 StoreInitFailureView MOUNTED with the seeded copy", async () => {
		render(<RootLayout />);
		await act(async () => {
			defers[0]?.resolve({ ok: false, code: "ERR_STORE_READ_FAILED" });
		});
		await waitFor(() => {
			expect(screen.queryByText(strings.errorStoreRead)).toBeTruthy();
		});
		expect(screen.getByText(strings.errorStoreRead)).toBeTruthy();
		expect(screen.getByText(strings.errorStoreReadAction)).toBeTruthy();
		expect(screen.queryByTestId("quiet-error")).toBeTruthy();
		// exactly one recovery action (Quiet Error convention)
		expect(screen.getAllByRole("button")).toHaveLength(1);
		// the internal code is never rendered (vacuity-guarded: message proven present above)
		expect(/ERR_[A-Z_]+/.test(JSON.stringify(screen.toJSON()))).toBe(false);
		// the failure mount carries no spinner either (FR-1 absolute)
		expect(JSON.stringify(screen.toJSON())).not.toContain("ActivityIndicator");
	});

	test("retry: TRY AGAIN re-invokes the init seam; a successful retry re-routes — the RETIRED placeholder is NO MORE", async () => {
		render(<RootLayout />);
		await act(async () => {
			defers[0]?.resolve({ ok: false, code: "ERR_STORE_READ_FAILED" });
		});
		await waitFor(() => {
			expect(screen.getByText(strings.errorStoreRead)).toBeTruthy();
		});
		const user = userEvent.setup();
		await user.press(screen.getByText(strings.errorStoreReadAction));
		expect(mockInit).toHaveBeenCalledTimes(2);
		await act(async () => {
			defers[1]?.resolve({ ok: true, runtime: FAKE_RUNTIME });
		});
		await waitFor(() => {
			expect(screen.queryByTestId("quiet-error")).toBeNull();
		});
		// the seeded appTitle copy is ABSENT from the rendered tree (placeholder retired)
		expect(JSON.stringify(screen.toJSON())).not.toContain(strings.appTitle);
		// and the decision routed: a replace is recorded (first-ever ⇒ /log/new)
		const replaces = __control.calls.filter((c) => c.method === "replace");
		expect(replaces).toHaveLength(1);
		expect(replaces[0]!.args[0]).toBe("/log/new");
	});

	test("deep-link cold open (TD-8/C3): a scheme-URI landing keeps its doorway — a successful boot NEVER replaces over a non-boot-surface route", async () => {
		// Cold start on forgetfuldrinker://entry/FIXT-ENTRY-0001: the entry/[id]
		// doorway owns the landing (["entry", id] segments at boot time); the
		// launch-table destination must NOT stomp it (the C3 red shape: the
		// unconditional replace surfaced the catalog over the not-found body).
		__control.setSegments(["entry", "FIXT-ENTRY-0001"]);
		render(<RootLayout />);
		await act(async () => {
			defers[0]?.resolve({ ok: true, runtime: FAKE_RUNTIME });
		});
		await waitFor(() => {
			expect(screen.queryByTestId("quiet-error")).toBeNull();
		});
		expect(mockInit).toHaveBeenCalledTimes(1);
		expect(__control.calls.filter((c) => c.method === "replace")).toHaveLength(0);
	});

	test('boot-surface segments (["index"], the real expo-router file-segment shape) still route: the suppression never strands the launch table', async () => {
		// useSegments is file-segment based: the index boot surface arrives as
		// ["index"] (NOT []) — a []-only suppression predicate would strand the
		// normal cold open on the bare boot surface (verified RED natively).
		__control.setSegments(["index"]);
		render(<RootLayout />);
		await act(async () => {
			defers[0]?.resolve({ ok: true, runtime: FAKE_RUNTIME });
		});
		await waitFor(() => {
			expect(screen.queryByTestId("quiet-error")).toBeNull();
		});
		const replaces = __control.calls.filter((c) => c.method === "replace");
		expect(replaces).toHaveLength(1);
		expect(replaces[0]!.args[0]).toBe("/log/new"); // first-ever ⇒ /log/new
	});
	// 6a hardening (step 6a, Murat TEA): the repeated-failure journey at the
	// MOUNT — the factory arms above prove the state machine; these two prove
	// the user-visible half (the real failure view persists across retry
	// failures; the mount's defensive branch catches an initStore rejection
	// beyond the seam's resolve-shape contract — neither may strand, crash,
	// or leak the internal code).

	test("retry again: a 2nd failed init ⇒ the failure view PERSISTS (cleanly re-mounted) — the recovery action stays armed exactly once, nothing leaks, nothing routes, the journey waits", async () => {
		render(<RootLayout />);
		await act(async () => {
			defers[0]?.resolve({ ok: false, code: "ERR_STORE_READ_FAILED" });
		});
		await waitFor(() => {
			expect(screen.queryByText(strings.errorStoreRead)).toBeTruthy();
		});
		const user = userEvent.setup();
		await user.press(screen.getByText(strings.errorStoreReadAction));
		expect(mockInit).toHaveBeenCalledTimes(2);
		await act(async () => {
			(defers[1] as ReturnType<typeof makeDeferred>).resolve({
				ok: false,
				code: "ERR_STORE_READ_FAILED",
			});
		});
		await waitFor(() => {
			expect(screen.queryByText(strings.errorStoreRead)).toBeTruthy();
		});
		// the failure view persists after the 2nd failed init (the phase re-settles
		// to failed; the view re-mounts from its seeded copy — not a degraded state)
		expect(screen.getByText(strings.errorStoreRead)).toBeTruthy();
		expect(screen.getByText(strings.errorStoreReadAction)).toBeTruthy();
		// the re-mount is clean: EXACTLY ONE recovery action (no duplication
		// from the re-mount)
		expect(screen.getAllByRole("button")).toHaveLength(1);
		// the internal code is never rendered (vacuity-guarded: the message
		// proven present above)
		expect(/ERR_[A-Z_]+/.test(JSON.stringify(screen.toJSON()))).toBe(false);
		// the failure mount carries no spinner either (FR-1 absolute)
		expect(JSON.stringify(screen.toJSON())).not.toContain("ActivityIndicator");
		// two failed inits leave NOTHING routed (the boot surface holds)
		const replaces = __control.calls.filter((c) => c.method === "replace");
		expect(replaces).toHaveLength(0);
	});

	test("init THROW (beyond the seam's resolve-shape contract) ⇒ the mount's DEFENSIVE branch routes the user into the real failure journey — no unhandled rejection, no crash, no code leak", async () => {
		mockInit.mockRejectedValueOnce(
			new Error("fixture: host-side store fault (beyond the seam contract)"),
		);
		render(<RootLayout />);
		await waitFor(() => {
			expect(screen.queryByText(strings.errorStoreRead)).toBeTruthy();
		});
		expect(mockInit).toHaveBeenCalledTimes(1);
		// the REAL 2.3 failure view is what a throwing init produces (the
		// defensive branch settles the SAME failed phase)
		expect(screen.getByText(strings.errorStoreRead)).toBeTruthy();
		expect(screen.getByText(strings.errorStoreReadAction)).toBeTruthy();
		expect(screen.getAllByRole("button")).toHaveLength(1);
		// the failure code is never rendered (the defensive branch maps the
		// throw to the locked domain code, which the Quiet Error view hides)
		expect(/ERR_[A-Z_]+/.test(JSON.stringify(screen.toJSON()))).toBe(false);
		// never a spinner, nothing routed
		expect(JSON.stringify(screen.toJSON())).not.toContain("ActivityIndicator");
		const replaces = __control.calls.filter((c) => c.method === "replace");
		expect(replaces).toHaveLength(0);
	});
});

/** Collect all rendered text-node strings (the non-content check's channel). */
function collectTexts(node: unknown): string[] {
	if (node === null || node === undefined) return [];
	if (typeof node === "string") return [node];
	if (Array.isArray(node)) return node.flatMap(collectTexts);
	const el = node as { children?: unknown; props?: { children?: unknown } };
	return collectTexts(el.props?.children ?? el.children);
}

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Story 2.6 (H family — design §D render-helper contract + D-26-3/D-26-5; Coverage Plan H1/H2).
// ADDITIVE extension block: the pre-existing B3-boot-mount tests above stay byte-identical and
// green = the D-26-5 consuming-host proof (a brand-new suite's self-consumption does NOT count).
// RED at baseline (NAMED, both stages named): @forgetfuldrinker/test-utils is UNDECLARED in
// apps/mobile until step 5 promotes it (D-26-4), and the render-helpers export is absent from the
// placeholder entry — each arm fails loudly naming which stage failed; never a config crash.
// The fontScale DRIVING MECHANIC is DEV-FINAL per §D (verify against installed RNTL 13.3.3 /
// jest-expo 57.0.4 type defs + preset behavior, context-resolution hierarchy — never guessed); the
// helper's option name + return shape are PINNED PROPOSALS below (same-pass re-anchor if DEV-final
// differs, recorded in the ATDD checklist). If the mechanic proves undriveable deterministically,
// H2 stays RED on its planted-scale delta selftest and is a NAMED CONCERNS re-adjudication at close
// (design concern #2) — NEVER a tolerated green.

import * as testUtils from "@forgetfuldrinker/test-utils"; // D-26a-9 re-anchor (F-S5A-2): STATIC literal import — variable-specified dynamic import() is unsatisfiable in this lane (plain-jest VM carries no ESM import callback; even a literal import("react") throws ERR_VM_DYNAMIC_IMPORT_CALLBACK_MISSING_FLAG); post-step-5 promotion the specifier resolves in tsc AND jest, so the baseline-hygiene rationale for the string-typed specifier no longer binds
import { StyleSheet } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

/** Pinned proposal: helper name + option key (re-anchor point — recorded deviation if DEV-final differs). */
const HELPER_NAME = "renderWithTheme";

type RenderUtils = { unmount(): void };
function requireHelper(
	mod: object,
	arm: string,
): (ui: unknown, opts?: { fontScale?: number }) => RenderUtils {
	const h = (mod as Record<string, unknown>)[HELPER_NAME]; // D-26a-9: a static namespace import carries no string index signature — the single cast sits at the delivery site so arm bodies stay clean; the export-absent NAMED stage below is unchanged and stays armed as the post-promotion negative control
	expectCondition(
		typeof h === "function",
		`${arm} NAMED RED: export '${HELPER_NAME}' absent from the test-utils public entry — the render-helpers family lands step 5 (design §D)`,
	);
	return h as (ui: unknown, opts?: { fontScale?: number }) => RenderUtils;
}

/** The REAL baseline chrome component with its REAL call-site props (verbatim from app/(tabs)/_layout.tsx),
 * under the same SafeAreaProvider wrap the house bottom-bar suite uses (BottomBar reads insets). */
function realBottomBar() {
	return (
		<SafeAreaProvider>
			<BottomBar
				activeTab="catalog"
				labels={{
					catalog: strings.tabCatalogLabel,
					log: strings.logActionLabel,
					palate: strings.tabPalateLabel,
				}}
				logAccessibilityLabel={strings.logActionLabel}
				onTabPress={() => {}}
				onLogPress={() => {}}
			/>
		</SafeAreaProvider>
	);
}

/** Read a rendered node's numeric fontSize by testID — the house idiom (bottom-bar suite):
 * StyleSheet.flatten over the queried node's props.style. */
function readFontSize(testId: string): number | null {
	const node = screen.queryByTestId(testId);
	if (!node) return null;
	const s = StyleSheet.flatten(node.props.style) as Record<string, unknown>;
	return typeof s.fontSize === "number" ? s.fontSize : null;
}

describe("H1/H2 — render helpers at font scale 1.0 AND 1.3 (D-26-3; NFR-12 groundwork lane)", () => {
	test("H1-render-chrome-at-scale-1.0: REAL BottomBar through the public-entry helper ⇒ a11y role/label assertions RESOLVE at fontScale 1.0 + named metric = token value", async () => {
		const renderWithTheme = requireHelper(testUtils, "H1"); // D-26a-9 delivery form (static namespace import)
		const utils = renderWithTheme(realBottomBar(), { fontScale: 1.0 });
		// a11y role/label resolution through the wrapper (assertions ENABLED per §D):
		expect(screen.getAllByRole("tab")).toHaveLength(2);
		expect(screen.getByLabelText(strings.tabCatalogLabel)).toBeTruthy();
		expect(screen.getByLabelText(strings.tabPalateLabel)).toBeTruthy();
		expect(screen.getByTestId("global-tab-catalog-icon")).toBeTruthy();
		// the named metric at scale 1.0 IS the token value (text-lg = 18 — design's pinned example):
		const m1 = readFontSize("global-tab-catalog-icon");
		console.log(`[H1] catalog tab icon fontSize @1.0 = ${String(m1)}`);
		expectCondition(
			m1 !== null,
			"H1 NAMED RED: the named text element (global-tab-catalog-icon) carries no readable fontSize in the rendered tree — the metric channel is blind; re-anchor the metric reader or name a CONCERN",
		);
		expectCondition(
			Math.abs(m1 - 18) < 0.01,
			`H1 NAMED RED: catalog icon fontSize ${m1} ≠ typeScale text-lg (18) at scale 1.0 — real token consumption not honored`,
		);
		utils.unmount();
	});

	test("H2-font-scale-130-honored: at fontScale 1.3 the named metrics are SCALED (×1.3 within tolerance) AND roles/labels unchanged; EMBEDDED planted-scale delta selftest ⇒ HONORED not merely tolerated (R-003)", async () => {
		const renderWithTheme = requireHelper(testUtils, "H2"); // D-26a-9 delivery form (static namespace import)
		// Drive BOTH scales in ONE arm — the embedded selftest (design concern #2 / R-003):
		const u1 = renderWithTheme(realBottomBar(), { fontScale: 1.0 });
		const m1 = readFontSize("global-tab-catalog-icon"); // single mounted tree at this point (u2 not rendered yet)
		u1.unmount();
		const u2 = renderWithTheme(realBottomBar(), { fontScale: 1.3 });
		// role/label resolution unchanged at scale (the a11y lane holds):
		expect(screen.getAllByRole("tab")).toHaveLength(2);
		expect(screen.getByLabelText(strings.tabCatalogLabel)).toBeTruthy();
		const m2 = readFontSize("global-tab-catalog-icon"); // u1 unmounted — the query sees exactly one tree
		u2.unmount();
		console.log(`[H2] catalog icon fontSize 1.0→${String(m1)} · 1.3→${String(m2)}`);
		expectCondition(
			m1 !== null && m2 !== null,
			"H2 NAMED RED: a named text element carries no readable fontSize in the rendered tree — metric channel blind; re-anchor or name a CONCERN",
		);
		const expected = 18 * 1.3; // 23.4 — the design's pinned example (text-lg 18 → ≈23.4)
		expectCondition(
			Math.abs(m2 - expected) <= 0.75,
			`H2 NAMED RED: scale-1.3 metric ${m2} outside ×1.3 tolerance band around ${expected} (±0.75 px pinned) — scaling not honored at the observed magnitude`,
		);
		expectCondition(
			m2 - m1 > 0,
			`H2 NAMED RED (R-003 planted-scale delta selftest): metric DELTA is ZERO or negative (1.0→${m1}, 1.3→${m2}) — the fontScale mechanic no-op'd in jest-expo; scaling was TOLERATED, not honored. Per design concern #2 this is a NAMED CONCERNS re-adjudication at close — NEVER a tolerated green`,
		);
		expectCondition(
			m1 > 0 && Math.abs(m2 / m1 - 1.3) <= 0.05,
			`H2 NAMED RED: scale ratio ${m2}/${m1} outside ×1.3 ±5% (pinned tolerance band)`,
		);
	});
});
