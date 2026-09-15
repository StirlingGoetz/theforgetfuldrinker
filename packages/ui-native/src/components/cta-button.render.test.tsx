import { colors, platformConstants, typeScale } from "@forgetfuldrinker/design-tokens";
import { describe, expect, jest, test } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { Platform, StyleSheet } from "react-native";

import type { CtaButtonProps } from "../index.ts";
import { CtaButton } from "../index.ts";

// Story 4.4 C09 — the DS-spec render test for the tenth built component
// (design-artifacts/D-Design-System/components/interactive/cta-button.md,
// implemented verbatim): copy-free (no wording owned — the caller's label
// renders verbatim as both visible text and SR name), exactly two variants
// (empty-state centered below the statement; page-action in-flow), token-only
// styling, ≥44pt/48dp target, exactly-one-primary-per-screen usage rule, and
// no invented variants/icons/urgency.
//
// Byte-identity note: "Log a pour" (the empty-state CTA) is byte-identical to
// the bottom-bar ＋ label but is a DISTINCT control with its OWN string key —
// that cross-control identity is pinned at the page level (4.4-C04 asserts
// `catalogEmptyLogCta === logActionLabel` against the app string table), not
// here: a shared component importing app copy would violate the import
// boundaries (ui-native depends on nothing above design-tokens).

const LABEL = "Log a pour";
const OTHER_LABEL = "Choose a backup folder";

const noop = () => {};

const BOTH_VARIANTS = ["empty-state", "page-action"] as const;

describe("CtaButton — render harness self-proof (red is a missing export, never a config crash)", () => {
	test("public entry exports CtaButton", () => {
		expect(CtaButton).toBeDefined();
	});
});

describe("CtaButton — copy-free contract (caller owns the wording)", () => {
	test("renders any caller label verbatim as the visible text AND the SR name", () => {
		for (const label of [LABEL, OTHER_LABEL]) {
			const { unmount } = render(<CtaButton variant="empty-state" label={label} onPress={noop} />);
			expect(screen.getByText(label)).toBeTruthy();
			expect(screen.getByLabelText(label)).toBeTruthy();
			unmount();
		}
	});

	test("the component owns no copy: every rendered text node is exactly the caller's label", () => {
		render(<CtaButton variant="page-action" label={OTHER_LABEL} onPress={noop} />);
		const textNodes = screen.queryAllByText(/.+/) as Array<{ props: { children?: unknown } }>;
		expect(textNodes.length).toBeGreaterThanOrEqual(1);
		for (const node of textNodes) expect(node.props.children).toBe(OTHER_LABEL);
		// Vacuity guard: the pipeline demonstrably rendered the caller's copy.
		expect(screen.getByText(OTHER_LABEL)).toBeTruthy();
	});

	test("requireNonEmpty guard: a whitespace label throws at construction (EC-11)", () => {
		expect(() => render(<CtaButton variant="empty-state" label="   " onPress={noop} />)).toThrow(
			/non-empty string/,
		);
	});
});

describe("CtaButton — variant matrix (DS spec §Variants)", () => {
	for (const variant of BOTH_VARIANTS) {
		test(`variant "${variant}" renders exactly ONE primary control (exactly-one-primary rule)`, () => {
			render(<CtaButton variant={variant} label={LABEL} onPress={noop} />);
			expect(screen.getAllByRole("button").length).toBe(1);
			expect(screen.getAllByLabelText(LABEL).length).toBe(1);
		});

		test(`variant "${variant}" presses through to onPress exactly once`, () => {
			const onPress = jest.fn();
			render(<CtaButton variant={variant} label={LABEL} onPress={onPress} />);
			fireEvent.press(screen.getByLabelText(LABEL));
			expect(onPress).toHaveBeenCalledTimes(1);
		});
	}

	test("empty-state centers below the statement (alignSelf center)", () => {
		render(<CtaButton variant="empty-state" label={LABEL} onPress={noop} />);
		const flat = StyleSheet.flatten(screen.getByTestId("cta-button").props.style) as Record<
			string,
			unknown
		>;
		expect(flat.alignSelf).toBe("center");
	});

	test("page-action renders in-flow where the action lives (no centering)", () => {
		render(<CtaButton variant="page-action" label={LABEL} onPress={noop} />);
		const flat = StyleSheet.flatten(screen.getByTestId("cta-button").props.style) as Record<
			string,
			unknown
		>;
		expect(flat.alignSelf).not.toBe("center");
	});
});

describe("CtaButton — token styling and tap target (DS spec §Rules)", () => {
	test("resolved min target ≥ platform minimum (≥44pt/48dp)", () => {
		for (const variant of BOTH_VARIANTS) {
			const { unmount } = render(<CtaButton variant={variant} label={LABEL} onPress={noop} />);
			const control = screen.getByLabelText(LABEL);
			const expectedMin =
				Platform.OS === "ios"
					? platformConstants.tapTarget.minPt
					: platformConstants.tapTarget.minDp;
			const flat = StyleSheet.flatten(control.props.style) as Record<string, unknown>;
			expect(flat.minHeight).toBeGreaterThanOrEqual(expectedMin);
			expect(flat.minWidth).toBeGreaterThanOrEqual(expectedMin);
			unmount();
		}
	});

	test("filled but calm: the amber accent is the fill, the on-accent token carries the label", () => {
		for (const variant of BOTH_VARIANTS) {
			const { unmount } = render(<CtaButton variant={variant} label={LABEL} onPress={noop} />);
			const flat = StyleSheet.flatten(screen.getByTestId("cta-button").props.style) as Record<
				string,
				unknown
			>;
			expect(flat.backgroundColor).toBe(colors.accent);
			const labelEl = screen.getByText(LABEL);
			const labelFlat = StyleSheet.flatten(labelEl.props.style) as Record<string, unknown>;
			expect(labelFlat.color).toBe(colors.onAccent);
			expect(labelFlat.fontSize).toBe(typeScale["text-md"]);
			unmount();
		}
	});
});

describe("CtaButton — no invented API (DS spec is closed: two variants, no icons, no urgency)", () => {
	test("a third variant is a compile error", () => {
		const inventedVariant: CtaButtonProps = {
			// @ts-expect-error — only "empty-state" | "page-action" exist; an invented variant is a compile error
			variant: "urgent",
			label: LABEL,
			onPress: noop,
		};
		void inventedVariant;
	});

	test("an icon prop does not exist (compile error)", () => {
		const inventedIcon: CtaButtonProps = {
			variant: "empty-state",
			label: LABEL,
			onPress: noop,
			// @ts-expect-error — CtaButtonProps carries no `icon` member; DS spec has none
			icon: "⭐",
		};
		void inventedIcon;
	});
});
