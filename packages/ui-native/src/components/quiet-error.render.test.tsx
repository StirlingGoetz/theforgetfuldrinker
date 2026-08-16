import { platformConstants } from "@forgetfuldrinker/design-tokens";
import { describe, expect, jest, test } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";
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

			test("pressing the recovery action fires onPress exactly once", () => {
				const onPress = jest.fn();
				render(
					<QuietError
						variant={variant}
						message={MESSAGE}
						action={{ label: ACTION_LABEL, onPress }}
					/>,
				);
				fireEvent.press(screen.getByLabelText(ACTION_LABEL));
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
