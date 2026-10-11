import { colors, platformConstants } from "@forgetfuldrinker/design-tokens";
import { describe, expect, jest, test } from "@jest/globals";
import { render, screen, userEvent, within } from "@testing-library/react-native";
import { Platform, StyleSheet } from "react-native";

import type { QuietErrorProps } from "../index.ts";
import { QuietError } from "../index.ts";

// ATDD Story 2.2 AC2 (contract pin-down §F of test-design-story-2-2.md).
// Quiet Error — the ONLY error style (UX-DR8): full-page or inline plain-language
// notice with exactly one recovery action; never blank, never crash, never a toast
// as sole confirmation; canceled OS pickers/sheets are never errors.
// Copy-free component per 2.1 convention: message + action label arrive as props.
// RED phase: the suite must fail on the MISSING EXPORT from the public entry,
// never on a harness/config crash (P2 self-proof arm below guards exactly that).

const MESSAGE = "Couldn't load your record.";
const ACTION_LABEL = "Try again";

const noop = () => {};

// The ATDD-pinned prop identifiers (contract points only — see ATDD checklist):
// variant "full-page" | "inline"; message (requireNonEmpty); action { label, onPress };
// testID (default "quiet-error", multi-instance-safe per BH-8) — and NO code prop.

// codes are physically unrenderable: QuietErrorProps carries no `code` member
// (NFR-9/AC1 API-shape half of "codes are never rendered"). Amendment #2: the
// directive must sit immediately above the offending property — the excess-prop
// error lands on the property line, not the const line (scaffold's top-placed
// directive could never suppress it); the probe semantics are unchanged.
const codePropProbe: QuietErrorProps = {
	variant: "inline",
	message: "arbitrary",
	action: { label: "arbitrary", onPress: noop },
	// @ts-expect-error — QuietErrorProps carries no `code` member; a code prop is a compile error
	code: "ERR_STORE_READ_FAILED",
};
void codePropProbe;

const BOTH_VARIANTS = ["full-page", "inline"] as const;

describe("QuietError — render harness self-proof (P2: red is missing export, never config crash)", () => {
	test("public entry exports QuietError", () => {
		expect(QuietError).toBeDefined();
	});
});

describe("QuietError — variant matrix (§F fixed points)", () => {
	for (const variant of BOTH_VARIANTS) {
		describe(`variant "${variant}"`, () => {
			test("renders the plain-language message visibly", () => {
				render(
					<QuietError
						variant={variant}
						message={MESSAGE}
						action={{ label: ACTION_LABEL, onPress: noop }}
					/>,
				);
				expect(screen.getByText(MESSAGE)).toBeTruthy();
			});

			test("exactly ONE recovery action: one visible label, one SR-labeled control", () => {
				render(
					<QuietError
						variant={variant}
						message={MESSAGE}
						action={{ label: ACTION_LABEL, onPress: noop }}
					/>,
				);
				expect(screen.getAllByText(ACTION_LABEL).length).toBe(1);
				expect(screen.getAllByLabelText(ACTION_LABEL).length).toBe(1);
			});

			test("pressing the recovery action fires onPress exactly once", async () => {
				const onPress = jest.fn();
				render(
					<QuietError
						variant={variant}
						message={MESSAGE}
						action={{ label: ACTION_LABEL, onPress }}
					/>,
				);
				const user = userEvent.setup();
				await user.press(screen.getByLabelText(ACTION_LABEL));
				expect(onPress).toHaveBeenCalledTimes(1);
			});

			test("never a toast: notice persists after a 60s timer advance (no auto-dismiss)", () => {
				jest.useFakeTimers();
				try {
					render(
						<QuietError
							variant={variant}
							message={MESSAGE}
							action={{ label: ACTION_LABEL, onPress: noop }}
						/>,
					);
					jest.advanceTimersByTime(60_000);
					expect(screen.getByText(MESSAGE)).toBeTruthy();
					expect(screen.getAllByLabelText(ACTION_LABEL).length).toBe(1);
				} finally {
					jest.useRealTimers();
				}
			});

			test("a11y: SR label === the visible label; resolved min target ≥ platform minimum", () => {
				render(
					<QuietError
						variant={variant}
						message={MESSAGE}
						action={{ label: ACTION_LABEL, onPress: noop }}
					/>,
				);
				const control = screen.getByLabelText(ACTION_LABEL);
				const expectedMin =
					Platform.OS === "ios"
						? platformConstants.tapTarget.minPt
						: platformConstants.tapTarget.minDp;
				const flat = StyleSheet.flatten(control.props.style) as Record<string, unknown>;
				expect(flat.minHeight).toBeGreaterThanOrEqual(expectedMin);
				expect(flat.minWidth).toBeGreaterThanOrEqual(expectedMin);
			});

			test("requireNonEmpty guards: whitespace message and whitespace action label throw (EC-11)", () => {
				expect(() =>
					render(
						<QuietError
							variant={variant}
							message="   "
							action={{ label: ACTION_LABEL, onPress: noop }}
						/>,
					),
				).toThrow(/non-empty string/);
				expect(() =>
					render(
						<QuietError
							variant={variant}
							message={MESSAGE}
							action={{ label: " ", onPress: noop }}
						/>,
					),
				).toThrow(/non-empty string/);
			});
		});
	}
});

describe("QuietError — variant chrome", () => {
	test("full-page occupies the page content region (flex-fill root)", () => {
		render(
			<QuietError
				variant="full-page"
				message={MESSAGE}
				action={{ label: ACTION_LABEL, onPress: noop }}
			/>,
		);
		const flat = StyleSheet.flatten(screen.getByTestId("quiet-error").props.style) as Record<
			string,
			unknown
		>;
		expect(flat.flex === 1 || flat.flexGrow === 1).toBe(true);
	});

	test("inline renders within flow (never absolute, never page-filling)", () => {
		render(
			<QuietError
				variant="inline"
				message={MESSAGE}
				action={{ label: ACTION_LABEL, onPress: noop }}
			/>,
		);
		const flat = StyleSheet.flatten(screen.getByTestId("quiet-error").props.style) as Record<
			string,
			unknown
		>;
		expect(flat.position === "absolute").toBe(false);
		expect(flat.flex === 1 || flat.flexGrow === 1).toBe(false);
	});
});

describe("QuietError — testID contract (BH-8: multi-instance-safe)", () => {
	test('default testID is "quiet-error"; an explicit testID wins', () => {
		render(
			<QuietError
				variant="inline"
				message={MESSAGE}
				action={{ label: ACTION_LABEL, onPress: noop }}
			/>,
		);
		expect(screen.getByTestId("quiet-error")).toBeTruthy();
		expect(screen.getAllByTestId("quiet-error").length).toBe(1);
		screen.unmount();
		render(
			<QuietError
				variant="inline"
				message={MESSAGE}
				action={{ label: ACTION_LABEL, onPress: noop }}
				testID="palate-error"
			/>,
		);
		expect(screen.getByTestId("palate-error")).toBeTruthy();
		expect(screen.queryByTestId("quiet-error")).toBeNull();
	});
});

describe("QuietError — codes never rendered (AC1/AC2 content half)", () => {
	test("rendered text carries no /ERR_/ content anywhere in the tree (vacuity-guarded)", () => {
		for (const variant of BOTH_VARIANTS) {
			const { unmount } = render(
				<QuietError
					variant={variant}
					message={MESSAGE}
					action={{ label: ACTION_LABEL, onPress: noop }}
				/>,
			);
			// Vacuity guard: the pipeline demonstrably rendered our copy before the sweep.
			expect(screen.getByText(MESSAGE)).toBeTruthy();
			expect(screen.queryAllByText(/ERR_/).length).toBe(0);
			unmount();
		}
	});
});

// Composition-suppression proof (AC2 canceled-picker contract made observable).
// ATDD contract amendment #1: design seats this arm in the render suite keyed to
// the real domain classifier, but the zero-new-manifest-deps constraint and the
// frozen ui-native manifest make a domain import unresolvable from the RNTL
// harness in 2.2. The proof therefore lands as a PAIR: the real classifier's
// mapping (suppress ×3 shapes, surface ×6) is asserted exhaustively against the
// domain module in packages/domain/src/errors.test.ts, and THIS arm proves the
// render-layer idiom keyed on the classifier's exact §C result tokens — a parent
// renders QuietError iff the seam says "surface"; "suppress" renders nothing.
const COMPOSE_MESSAGE = "This entry can't be read.";
const COMPOSE_ACTION = "Back to entry";

function NoticeBoundary({ decision }: { decision: "suppress" | "surface" }) {
	if (decision === "suppress") return null;
	return (
		<QuietError
			variant="inline"
			message={COMPOSE_MESSAGE}
			action={{ label: COMPOSE_ACTION, onPress: noop }}
		/>
	);
}

describe("QuietError — composition suppression (AC2, two-part proof with errors.test.ts §C)", () => {
	test('parent renders QuietError iff the seam returns "surface"; "suppress" renders nothing', () => {
		const surfaced = render(<NoticeBoundary decision="surface" />);
		// Surface arm first: proves the rendering pipeline emits the notice when surfaced,
		// so the suppress-side null assertions below are non-vacuous.
		expect(screen.getByText(COMPOSE_MESSAGE)).toBeTruthy();
		expect(screen.getAllByLabelText(COMPOSE_ACTION).length).toBe(1);
		surfaced.unmount();

		render(<NoticeBoundary decision="suppress" />);
		expect(screen.queryByText(COMPOSE_MESSAGE)).toBeNull();
		expect(screen.queryByLabelText(COMPOSE_ACTION)).toBeNull();
		expect(screen.queryAllByText(/.+/).length).toBe(0);
	});
});

// Story 4.6 wave-1 remediation (risk-accessibility/action-bar-merged-element-
// composition sibling class): the recovery action composes ONE merged
// accessibility element on the chip-group/verdict read-mode precedent (4.5-O1)
// — the control is the only accessible element carrying the action label as
// its accessible name; the label Text child is excluded from separate
// traversal (never a separately focusable duplicate of the name).
describe("QuietError — merged recovery-action accessibility element (4.6 wave-1 sibling pin)", () => {
	test("recovery action: accessible control with the label as its accessible name; the label child is not separately traversable", () => {
		for (const variant of BOTH_VARIANTS) {
			const { unmount } = render(
				<QuietError
					variant={variant}
					message={MESSAGE}
					action={{ label: ACTION_LABEL, onPress: noop }}
				/>,
			);
			const merged = screen.getByLabelText(ACTION_LABEL);
			expect(merged.props.accessible).toBe(true);
			expect(merged.props.accessibilityLabel).toBe(ACTION_LABEL);
			expect(within(merged).getByText(ACTION_LABEL).props.accessible).toBe(false);
			// Exactly one accessible name carrier for the action (no duplicates).
			expect(screen.getAllByLabelText(ACTION_LABEL).length).toBe(1);
			unmount();
		}
	});
});

// --- Loop step 6a hardening (testarch-automate) --------------------------------

describe("QuietError — a11y hardening: color is never the sole signal (NFR-12 groundwork)", () => {
	test("meaning is carried by plain-language text in both variants; the error token is accent-only", () => {
		// Named precondition (BH-11/step-8): the accent-only assertions below are
		// observable only if the two tokens genuinely differ — a token collision
		// must fail HERE with a named reason, not as a cryptic matcher dump.
		// Same differs-guard shape as the android arm below (minDp !== minPt).
		expect(colors.textPrimary).not.toBe(colors.error);
		for (const variant of BOTH_VARIANTS) {
			const { unmount } = render(
				<QuietError
					variant={variant}
					message={MESSAGE}
					action={{ label: ACTION_LABEL, onPress: noop }}
				/>,
			);
			// The meaning-carrier: the message text renders in primary body color —
			// stripping colors.error entirely still leaves a complete, actionable notice.
			const messageEl = screen.getByText(MESSAGE);
			const flat = StyleSheet.flatten(messageEl.props.style) as Record<string, unknown>;
			expect(flat.color).toBe(colors.textPrimary);
			expect(flat.color).not.toBe(colors.error);
			// The recovery affordance is color-independent: label visible, SR-labeled
			// control present and pressable — the notice never relies on hue alone.
			expect(screen.getAllByText(ACTION_LABEL).length).toBe(1);
			expect(screen.getAllByLabelText(ACTION_LABEL).length).toBe(1);
			unmount();
		}
	});
});

describe("QuietError — platform swap: android branch resolves the 48dp minimum (BH-6 precedent)", () => {
	test("Platform.select is called with ios 44pt / default 48dp and the default branch renders at minDp", () => {
		// Non-vacuity guard: the swap arm is observable only if the constants differ.
		expect(platformConstants.tapTarget.minDp).not.toBe(platformConstants.tapTarget.minPt);
		jest.isolateModules(() => {
			const { Platform } = require("react-native") as typeof import("react-native");
			const spy = jest.spyOn(Platform, "select").mockReturnValue(platformConstants.tapTarget.minDp);
			// Re-executes the component module scope under the mocked default branch so
			// its module-level tap-target constant resolves through android's arm. The
			// renderer must live in the SAME isolated registry as the component (a
			// second React copy breaks hooks; RNTL self-registers afterAll on require
			// and cannot load mid-test), so react-test-renderer is required here —
			// it pairs with the isolated react copy and registers no jest hooks.
			const isolated = require("../components/quiet-error.tsx") as {
				QuietError: typeof QuietError;
			};
			expect(spy).toHaveBeenCalledWith({
				ios: platformConstants.tapTarget.minPt,
				default: platformConstants.tapTarget.minDp,
			});
			const TestRenderer = require("react-test-renderer") as typeof import("react-test-renderer");
			let tree: import("react-test-renderer").ReactTestRenderer | undefined;
			TestRenderer.act(() => {
				tree = TestRenderer.create(
					<isolated.QuietError
						variant="inline"
						message={MESSAGE}
						action={{ label: ACTION_LABEL, onPress: noop }}
					/>,
				);
			});
			const control = tree?.root.findByProps({ accessibilityLabel: ACTION_LABEL });
			expect(control).toBeTruthy();
			const flat = StyleSheet.flatten(control?.props.style) as Record<string, unknown>;
			expect(flat.minHeight).toBeGreaterThanOrEqual(platformConstants.tapTarget.minDp);
			expect(flat.minWidth).toBeGreaterThanOrEqual(platformConstants.tapTarget.minDp);
			TestRenderer.act(() => tree?.unmount());
			spy.mockRestore();
		});
	});
});

describe("QuietError — long copy stays fully visible and wraps (never truncated) in both variants", () => {
	// Well beyond any single line: proves wrapping, not clipping, carries long NFR-9 notices.
	const LONG_MESSAGE =
		"Couldn't save because the journal ran out of room while keeping every pour you wrote down — everything you recorded is still here, untouched and waiting for you to tap again. Nothing you poured was lost along the way.";

	test("a >180-character message renders in full with no numberOfLines truncation, action intact", () => {
		// Non-vacuity guard: the copy is genuinely long before the wrap proof runs.
		expect(LONG_MESSAGE.length).toBeGreaterThan(180);
		for (const variant of BOTH_VARIANTS) {
			const { unmount } = render(
				<QuietError
					variant={variant}
					message={LONG_MESSAGE}
					action={{ label: ACTION_LABEL, onPress: noop }}
				/>,
			);
			const messageEl = screen.getByText(LONG_MESSAGE);
			expect((messageEl.props as { numberOfLines?: number }).numberOfLines).toBeUndefined();
			// Whole notice stays operable after the wrap: exactly one pressable action.
			expect(screen.getAllByLabelText(ACTION_LABEL).length).toBe(1);
			unmount();
		}
	});
});
