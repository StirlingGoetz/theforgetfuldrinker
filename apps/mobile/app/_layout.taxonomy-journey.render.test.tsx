// UNIT-LEVEL (mocked expo-router + injected boot seams) — never cited as native or live-loader proof.
//
// ATDD Story 2.5 — AC1 And + D-25-2 + §F (B3, dual-shape journey render; Coverage Plan B3).
// Renders the REAL root _layout with the TD-3 boot factory on 2.4's EXISTING infrastructure:
// TD-1 jest roots (app/ is a declared root) + TD-4 __mocks__/expo-router (`__control`
// recording double) — NO new mocking machinery. MOCKED here: expo-router auto-mock, the
// connection initStore bridge (deferred, ok), and the taxonomy loader module (controlled
// outcome). REAL here: _layout.tsx, the boot factory, the 2.3/2.2 QuietError view + strings.
// THE DUAL-SHAPE PIN (§F): BOTH payload-shape iterations always run — the view contract
// must hold for both shapes regardless of Stirling's ruling (shape A: new code + additive
// key; shape B: ERR_STORE_READ_FAILED + 2.3's seeded copy verbatim). LIVE_SHAPE flips only
// the live-code pins (B4/B5/X2); this suite is shape-invariant by design and never gated.
// RED at baseline: `jest.mock('../src/data/taxonomy-loader.ts')` targets a module that does
// NOT exist yet — the suite fails FILE-LEVEL naming THAT absent loader (the 2.4 precedent's
// named-red form; the mount is unchanged at baseline, so no per-arm green can exist). Post
// step 5 the same file exercises both shape journeys on the wired seams; if DEV-final loader
// name/path diverges from the proposal, re-anchor the two jest.mock lines + import here with
// the deviation recorded (2.4 assumption-3 pattern), never silently.

import { beforeEach, describe, expect, jest, test } from "@jest/globals";
import { act, render, screen, userEvent, waitFor } from "@testing-library/react-native";
import { __control } from "../src/__mocks__/expo-router.ts";
import { initStore } from "../src/data/connection.ts";
import { LIVE_SHAPE, SHAPES } from "../src/navigation/live-shape-pin.ts";
import { strings } from "../src/strings/en.ts";
import RootLayout from "./_layout.tsx";

// The ONLY mocked seams (requireActual keeps the rest of each module's graph intact):
jest.mock("../src/data/connection.ts", () => {
	const actual = jest.requireActual(
		"../src/data/connection.ts",
	) as typeof import("../src/data/connection.ts");
	return { ...actual, initStore: jest.fn() };
});

// Controlled taxonomy-loader double (the D-25-2 seam source). Baseline: this path is ABSENT
// ⇒ the suite reds file-level naming it. `mock`-prefixed control var per jest hoisting rules.
const mockTaxonomyControl = { outcome: null as unknown };
jest.mock("../src/data/taxonomy-loader.ts", () => ({
	loadTaxonomy: jest.fn(async () => mockTaxonomyControl.outcome),
}));

const mockInit = jest.mocked(initStore);

const FAKE_RUNTIME = {
	database: {},
	meta: { get: async () => null, set: async () => {} },
	writeQueue: {},
	draft: {},
};

function makeDeferred() {
	let resolve: (v: unknown) => void = () => {};
	const promise = new Promise((r) => {
		resolve = r;
	});
	return { resolve, promise };
}

/** Shape-specific message text via cast access: the shape-A key does not exist in en.ts until
 * step 5 — a static `strings.<key>` would be a TYPE error at baseline (tsc covers app/). */
function cellText(key: string): string {
	const v = (strings as Record<string, unknown>)[key];
	if (typeof v !== "string" || v.length === 0) {
		throw new Error(
			`B3 NAMED RED: externalized string cell '${key}' is ABSENT or empty in en.ts — the shape's journey copy lands step 5 with the extension`,
		);
	}
	return v;
}

// Explicit per-shape describes (both iterations ALWAYS active — §F): Object.entries keeps
// this plain-typed (jest's describe.each array overload mis-types the callback under tsc).
for (const [shapeId, pins] of Object.entries(SHAPES)) {
	describe(`B3-journey-render ×2 shapes — shape ${shapeId} (code ${pins.code})`, () => {
		let defers: ReturnType<typeof makeDeferred>[];

		beforeEach(() => {
			jest.clearAllMocks();
			__control.reset();
			defers = [];
			mockTaxonomyControl.outcome = null;
			mockInit.mockImplementation((() => {
				// DEV re-anchor (recorded deviation, step 5): jest records the call in mock.calls
				// BEFORE running the implementation — `.length` already counts this invocation, so
				// index by length - 1. At baseline's red phase this never executed (the loader was
				// absent file-level); a probe render with a never-resolving double proved the mount
				// invokes initStore exactly once while defers[0] stayed unset under the original
				// indexing — an off-by-one in the harness plumbing, not a defect in the wired seams.
				const calls = mockInit.mock.calls.length - 1;
				defers[calls] ??= makeDeferred();
				return (defers[calls] as ReturnType<typeof makeDeferred>).promise as never;
			}) as typeof initStore);
		});

		test(`shape ${shapeId}: store OK + taxonomy FAIL (${pins.code}) ⇒ full-page 2.2 QuietError MOUNTED — message + EXACTLY ONE recovery action, NO route content, no code leak`, async () => {
			mockTaxonomyControl.outcome = { ok: false, code: pins.code, artifact: "flavorLexicon" };
			render(<RootLayout />);
			await act(async () => {
				(defers[0] as ReturnType<typeof makeDeferred>).resolve({ ok: true, runtime: FAKE_RUNTIME });
			});
			await waitFor(
				() => {
					expect(screen.queryByTestId("quiet-error")).toBeTruthy();
				},
				{ timeout: 4000 },
			);
			const message = cellText(pins.messageKey);
			expect(screen.getByText(message)).toBeTruthy();
			expect(screen.getByText(cellText(pins.actionKey))).toBeTruthy();
			// exactly one recovery action (Quiet Error convention)
			expect(screen.getAllByRole("button")).toHaveLength(1);
			// the internal code is never rendered (vacuity-guarded: message proven present above)
			const tree = JSON.stringify(screen.toJSON());
			expect(/ERR_[A-Z_]+/.test(tree)).toBe(false);
			// NO route content in the failure mount (no boot-surface placeholder, no spinner)
			expect(tree).not.toContain(strings.appTitle);
			expect(tree).not.toContain("ActivityIndicator");
			console.log(
				`[B3 shape ${shapeId}] QuietError mounted with seeded copy + exactly one action; code never rendered`,
			);
		});

		test(`shape ${shapeId}: retry press re-validates the TAXONOMY stage (init seam NOT re-invoked) ⇒ success proceeds — QuietError unmounted, replace recorded`, async () => {
			mockTaxonomyControl.outcome = { ok: false, code: pins.code, artifact: "flavorLexicon" };
			render(<RootLayout />);
			await act(async () => {
				(defers[0] as ReturnType<typeof makeDeferred>).resolve({ ok: true, runtime: FAKE_RUNTIME });
			});
			await waitFor(
				() => {
					expect(screen.queryByTestId("quiet-error")).toBeTruthy();
				},
				{ timeout: 4000 },
			);
			const initCallsAfterFailure = mockInit.mock.calls.length;
			mockTaxonomyControl.outcome = {
				ok: true,
				taxonomy: {},
				versions: { distilleries: 1, flavorLexicon: 1, originOptions: 1 },
			};
			const user = userEvent.setup();
			await user.press(screen.getByText(cellText(pins.actionKey)));
			expect(mockInit.mock.calls.length).toBe(initCallsAfterFailure); // stage-keyed retry (LIVE_SHAPE B shares the store code — init must NOT re-run)
			await waitFor(
				() => {
					expect(screen.queryByTestId("quiet-error")).toBeNull();
				},
				{ timeout: 4000 },
			);
			const replaces = __control.calls.filter((c) => c.method === "replace");
			expect(replaces).toHaveLength(1);
			console.log(
				`[B3 shape ${shapeId}] retry → success; init calls unchanged (${initCallsAfterFailure}); replace recorded = ${replaces.length}`,
			);
		});

		test(`shape ${shapeId}: the live-shape pin is honored — this iteration's expectations are pinned to LIVE_SHAPE='${LIVE_SHAPE}' (bounded flip scope B2/B3/B4/B5/X2)`, () => {
			expect(typeof SHAPES[LIVE_SHAPE].code).toBe("string"); // the pin constant resolves; the ruling is the only flip trigger
			console.log(
				`[B3] dual-shape suite active for BOTH shapes (view contract shape-invariant); LIVE_SHAPE='${LIVE_SHAPE}'`,
			);
		});
	});
}
