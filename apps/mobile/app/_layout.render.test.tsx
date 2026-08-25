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

import { beforeEach, describe, expect, jest, test } from "@jest/globals";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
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
		await act(async () => {
			fireEvent.press(screen.getByText(strings.errorStoreReadAction));
		});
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

	test("boot-surface segments ([\"index\"], the real expo-router file-segment shape) still route: the suppression never strands the launch table", async () => {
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
		await act(async () => {
			fireEvent.press(screen.getByText(strings.errorStoreReadAction));
		});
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
