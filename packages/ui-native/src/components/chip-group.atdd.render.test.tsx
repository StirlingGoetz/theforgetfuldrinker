import { colors, platformConstants, spacing, typeScale } from "@forgetfuldrinker/design-tokens";
import { describe, expect, jest, test } from "@jest/globals";
import { render, screen, userEvent, within } from "@testing-library/react-native";
import type React from "react";
import { useState } from "react";
import { Platform, StyleSheet } from "react-native";

import * as UiNative from "../index.ts";
import { resolveChipStyle, resolveChipTapTarget } from "./chip-group.tsx";

const SPIRIT = {
	scotch: { id: "scotch", label: "Scotch" },
	bourbon: { id: "bourbon", label: "Bourbon" },
	rum: { id: "rum", label: "Rum" },
} as const;
const OPTIONS = [SPIRIT.scotch, SPIRIT.bourbon, SPIRIT.rum];
const LOCALIZED_GROUPED_LIST_LABEL = "Recorded types, liste groupée";
// WCAG 2.2, 1.4.11: graphical objects and UI components require 3:1 non-text contrast.
const WCAG_NON_TEXT_CONTRAST_MINIMUM = 3;
const EXPECTED_MODES = [
	"single-select",
	"adaptive-single-select",
	"multi-select",
	"read",
	"edit",
] as const;
const ADAPTIVE_PROPS = {
	mode: "adaptive-single-select",
	options: OPTIONS,
	selectedValues: [],
} as const;

const ADAPTIVE_EDIT_WITHOUT_KEY = {
	mode: "edit",
	selectionMode: "adaptive-single-select",
	options: OPTIONS,
	selectedValues: [SPIRIT.scotch.id],
	onSelectionChange: () => {},
	onResetAnnouncement: () => {},
} as const;

// @ts-expect-error -- adaptive edit requires a dependency key.
const INVALID_ADAPTIVE_EDIT_WITHOUT_KEY: UiNative.ChipGroupProps = ADAPTIVE_EDIT_WITHOUT_KEY;
void INVALID_ADAPTIVE_EDIT_WITHOUT_KEY;

const ADAPTIVE_EDIT_WITHOUT_ANNOUNCEMENT = {
	mode: "edit",
	selectionMode: "adaptive-single-select",
	adaptiveKey: SPIRIT.scotch.id,
	options: OPTIONS,
	selectedValues: [SPIRIT.scotch.id],
	onSelectionChange: () => {},
} as const;

// @ts-expect-error -- adaptive edit requires a reset announcement callback.
const INVALID_ADAPTIVE_EDIT_WITHOUT_ANNOUNCEMENT: UiNative.ChipGroupProps =
	ADAPTIVE_EDIT_WITHOUT_ANNOUNCEMENT;
void INVALID_ADAPTIVE_EDIT_WITHOUT_ANNOUNCEMENT;

function contrastRatio(foreground: string, background: string): number {
	const luminance = (hex: string) => {
		const channels = hex
			.slice(1)
			.match(/.{2}/g)
			?.map((channel) => Number.parseInt(channel, 16) / 255);
		if (channels?.length !== 3) throw new Error(`Invalid hex color: ${hex}`);
		const [red = 0, green = 0, blue = 0] = channels.map((channel) =>
			channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
		);
		return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
	};
	const foregroundLuminance = luminance(foreground);
	const backgroundLuminance = luminance(background);
	return (
		(Math.max(foregroundLuminance, backgroundLuminance) + 0.05) /
		(Math.min(foregroundLuminance, backgroundLuminance) + 0.05)
	);
}

function chipGroup(): React.ComponentType<Record<string, unknown>> {
	const component = (UiNative as Record<string, unknown>).ChipGroup;
	expect(component).toBeDefined();
	return component as React.ComponentType<Record<string, unknown>>;
}

function Controlled({ mode = "single-select" }: { mode?: string }) {
	const ChipGroup = chipGroup();
	const [selectedValues, setSelectedValues] = useState<string[]>([]);
	return (
		<ChipGroup
			accessibilityLabel="Spirit Type"
			mode={mode}
			onSelectionChange={setSelectedValues}
			options={OPTIONS}
			selectedValues={selectedValues}
			testID="chip-group"
		/>
	);
}

describe("Story 3.1 ChipGroup ATDD mode matrix", () => {
	test("3.1-COMP-002 [P1] single-select selects, clears its peer, and re-tap deselects", async () => {
		const ChipGroup = chipGroup();
		const user = userEvent.setup();
		render(<Controlled />);
		await user.press(screen.getByLabelText("Scotch"));
		expect(screen.getByLabelText("Scotch")).toHaveAccessibilityState({ selected: true });
		expect(screen.getByTestId("chip-checkmark-scotch")).toBeTruthy();
		await user.press(screen.getByLabelText("Bourbon"));
		expect(screen.getByLabelText("Scotch")).toHaveAccessibilityState({ selected: false });
		expect(screen.getByLabelText("Bourbon")).toHaveAccessibilityState({ selected: true });
		await user.press(screen.getByLabelText("Bourbon"));
		expect(screen.getByLabelText("Bourbon")).toHaveAccessibilityState({ selected: false });
		for (const mode of ["single-select", "adaptive-single-select", "edit"] as const) {
			expect(() =>
				render(
					<ChipGroup
						mode={mode}
						onSelectionChange={() => {}}
						options={OPTIONS}
						selectedValues={[SPIRIT.scotch.id, SPIRIT.rum.id]}
					/>,
				),
			).toThrow(/at most one selected value/);
		}
	});

	test("3.1-COMP-003 [P1] adaptive single-select is inert while disabled and interactive when enabled", async () => {
		const ChipGroup = chipGroup();
		const onChange = jest.fn();
		const user = userEvent.setup();
		const view = render(<ChipGroup {...ADAPTIVE_PROPS} disabled onSelectionChange={onChange} />);
		const scotch = screen.getByLabelText(SPIRIT.scotch.label);
		expect(scotch).toHaveAccessibilityState({ disabled: true });
		expect(
			StyleSheet.flatten(within(scotch).getByText(SPIRIT.scotch.label).props.style),
		).toMatchObject({ color: colors.textDisabled });
		await user.press(scotch);
		expect(onChange).not.toHaveBeenCalled();
		view.rerender(<ChipGroup {...ADAPTIVE_PROPS} disabled={false} onSelectionChange={onChange} />);
		expect(
			StyleSheet.flatten(
				within(screen.getByLabelText(SPIRIT.scotch.label)).getByText(SPIRIT.scotch.label).props
					.style,
			),
		).toMatchObject({ color: colors.textPrimary });
		await user.press(screen.getByLabelText(SPIRIT.scotch.label));
		expect(onChange).toHaveBeenCalledWith([SPIRIT.scotch.id]);
		view.rerender(<ChipGroup {...ADAPTIVE_PROPS} />);
		expect(screen.getByLabelText(SPIRIT.scotch.label)).toHaveAccessibilityState({ disabled: true });
	});

	test("3.1-COMP-004 [P1] multi-select toggles independently with no one-value limit", async () => {
		const user = userEvent.setup();
		render(<Controlled mode="multi-select" />);
		await user.press(screen.getByLabelText("Scotch"));
		await user.press(screen.getByLabelText("Rum"));
		expect(screen.getByLabelText("Scotch")).toHaveAccessibilityState({ selected: true });
		expect(screen.getByLabelText("Rum")).toHaveAccessibilityState({ selected: true });
		await user.press(screen.getByLabelText("Scotch"));
		expect(screen.getByLabelText("Scotch")).toHaveAccessibilityState({ selected: false });
		expect(screen.getByLabelText("Rum")).toHaveAccessibilityState({ selected: true });
	});

	test("3.1-COMP-005 [P1] read mode is a static grouped list with filled values and no buttons/checkmarks", () => {
		const ChipGroup = chipGroup();
		render(
			<ChipGroup
				mode="read"
				options={OPTIONS}
				selectedValues={[SPIRIT.scotch.id, SPIRIT.rum.id]}
				accessibilityLabel={LOCALIZED_GROUPED_LIST_LABEL}
			/>,
		);
		expect(screen.getByTestId("chip-group").props).toMatchObject({
			accessible: true,
			accessibilityLabel: `${LOCALIZED_GROUPED_LIST_LABEL}: Scotch, Rum`,
			accessibilityRole: "list",
		});
		expect(screen.queryAllByRole("button")).toHaveLength(0);
		expect(screen.getByTestId(`chip-read-${SPIRIT.scotch.id}`).props).toMatchObject({
			accessible: false,
		});
		expect(screen.getByTestId(`chip-read-${SPIRIT.rum.id}`).props).toMatchObject({
			accessible: false,
		});
		expect(screen.getByTestId(`chip-read-${SPIRIT.scotch.id}`)).toHaveTextContent(
			SPIRIT.scotch.label,
		);
		expect(screen.getByTestId(`chip-read-${SPIRIT.rum.id}`)).toHaveTextContent(SPIRIT.rum.label);
		expect(screen.queryAllByTestId(/chip-checkmark-/)).toHaveLength(0);
	});

	test.each([
		{ platform: "android", selectedValues: [SPIRIT.scotch.id], labels: ["Scotch"] },
		{
			platform: "android",
			selectedValues: [SPIRIT.rum.id, SPIRIT.scotch.id],
			labels: ["Scotch", "Rum"],
		},
		{ platform: "ios", selectedValues: [SPIRIT.scotch.id], labels: ["Scotch"] },
		{
			platform: "ios",
			selectedValues: [SPIRIT.rum.id, SPIRIT.scotch.id],
			labels: ["Scotch", "Rum"],
		},
	] as const)(
		"8.6 read group on $platform retains $labels with decorative descendants",
		({ platform, selectedValues, labels }) => {
			const platformProperty = jest.replaceProperty(Platform, "OS", platform);
			try {
				const ChipGroup = chipGroup();
				render(
					<ChipGroup
						mode="read"
						options={OPTIONS}
						selectedValues={selectedValues}
						accessibilityLabel={LOCALIZED_GROUPED_LIST_LABEL}
					/>,
				);
				const group = screen.getByRole("list");
				expect(group.props).toMatchObject({
					accessible: true,
					accessibilityLabel: `${LOCALIZED_GROUPED_LIST_LABEL}: ${labels.join(", ")}`,
				});
				expect(group.props.importantForAccessibility).toBeUndefined();
				const values = screen.getAllByTestId(/^chip-read-/, { includeHiddenElements: true });
				expect(values).toHaveLength(labels.length);
				values.forEach((value, index) => {
					const label = labels[index];
					if (label === undefined) throw new Error("Unexpected decorative value");
					expect(value.props.accessible).toBe(false);
					expect(value.props.importantForAccessibility).toBe(
						platform === "android" ? "no-hide-descendants" : undefined,
					);
					expect(value).toHaveTextContent(label);
					// Accessibility exclusion must retain the rendered text and its visual styles.
					const text = within(value).getByText(label, { includeHiddenElements: true });
					for (const node of [group, value, text]) {
						const style = StyleSheet.flatten(node.props.style);
						expect(style?.display).not.toBe("none");
						expect(style?.opacity).not.toBe(0);
					}
				});
				expect(screen.queryAllByRole("button", { includeHiddenElements: true })).toHaveLength(0);
				expect(
					screen.queryAllByTestId(/chip-checkmark-/, { includeHiddenElements: true }),
				).toHaveLength(0);
			} finally {
				platformProperty.restore();
			}
		},
	);

	test.each(["single-select", "adaptive-single-select", "multi-select", "edit"] as const)(
		"8.6 Android %s chips remain independently accessible and operable",
		async (mode) => {
			const platformProperty = jest.replaceProperty(Platform, "OS", "android");
			try {
				const ChipGroup = chipGroup();
				const onChange = jest.fn();
				const user = userEvent.setup();
				render(
					<ChipGroup
						mode={mode}
						options={OPTIONS}
						selectedValues={[SPIRIT.scotch.id]}
						onSelectionChange={onChange}
					/>,
				);
				expect(screen.getAllByRole("button")).toHaveLength(OPTIONS.length);
				const scotch = screen.getByRole("button", { name: "Scotch" });
				expect(scotch).toHaveAccessibilityState({ selected: true, disabled: false });
				expect(scotch.props.importantForAccessibility).toBeUndefined();
				await user.press(screen.getByRole("button", { name: "Rum" }));
				expect(onChange).toHaveBeenCalledTimes(1);
				expect(onChange).toHaveBeenCalledWith(
					mode === "multi-select" ? [SPIRIT.scotch.id, SPIRIT.rum.id] : [SPIRIT.rum.id],
				);
			} finally {
				platformProperty.restore();
			}
		},
	);

	test("3.1-COMP-006 [P1] edit mode starts preselected and adaptive re-key clears visibly and announces", () => {
		const ChipGroup = chipGroup();
		expect(() => render(<ChipGroup {...ADAPTIVE_EDIT_WITHOUT_KEY} />)).toThrow(/adaptiveKey/);
		expect(() => render(<ChipGroup {...ADAPTIVE_EDIT_WITHOUT_ANNOUNCEMENT} />)).toThrow(
			/onResetAnnouncement/,
		);
		const onChange = jest.fn();
		const onResetAnnouncement = jest.fn();
		const view = render(
			<ChipGroup
				mode="edit"
				selectionMode="adaptive-single-select"
				adaptiveKey={SPIRIT.scotch.id}
				options={OPTIONS}
				selectedValues={[SPIRIT.scotch.id]}
				onSelectionChange={onChange}
				onResetAnnouncement={onResetAnnouncement}
			/>,
		);
		expect(screen.getByLabelText("Scotch")).toHaveAccessibilityState({ selected: true });
		view.rerender(
			<ChipGroup
				mode="edit"
				selectionMode="adaptive-single-select"
				adaptiveKey={SPIRIT.rum.id}
				options={[SPIRIT.rum]}
				selectedValues={[SPIRIT.scotch.id]}
				onSelectionChange={onChange}
				onResetAnnouncement={onResetAnnouncement}
			/>,
		);
		expect(onChange).toHaveBeenCalledWith([]);
		expect(onResetAnnouncement).toHaveBeenCalledTimes(1);
		expect(screen.queryByLabelText("Scotch")).toBeNull();
	});

	test("3.1-COMP-007 [P1] executes all five modes and a positive per-state census", () => {
		const ChipGroup = chipGroup();
		expect(UiNative.CHIP_GROUP_MODES).toEqual(EXPECTED_MODES);
		const renderedModeIds: string[] = [];
		for (const mode of UiNative.CHIP_GROUP_MODES) {
			const view = render(
				<ChipGroup
					accessibilityLabel={mode === "read" ? LOCALIZED_GROUPED_LIST_LABEL : undefined}
					mode={mode}
					options={OPTIONS}
					selectedValues={mode === "read" || mode === "edit" ? [SPIRIT.scotch.id] : []}
					disabled={mode === "adaptive-single-select"}
					onSelectionChange={() => {}}
					testID={`mode-${mode}`}
				/>,
			);
			const rendered = view.getByTestId(`mode-${mode}`);
			expect(rendered).toBeTruthy();
			renderedModeIds.push(rendered.props.testID);
			view.unmount();
		}
		expect(renderedModeIds).toEqual(EXPECTED_MODES.map((mode) => `mode-${mode}`));
		const pressPhases = [
			{ pressed: false, backgroundColor: colors.bgBase },
			{ pressed: true, backgroundColor: colors.accentPress },
			{ pressed: false, backgroundColor: colors.bgBase },
		] as const;
		for (const phase of pressPhases) {
			expect(
				StyleSheet.flatten(
					resolveChipStyle({ selected: false, pressed: phase.pressed, disabled: false }),
				),
			).toMatchObject({ backgroundColor: phase.backgroundColor });
		}
		console.info(
			`[Story 3.1 ChipGroup] modes=${renderedModeIds.length}; states=default,pressed,selected,read,disabled,edit`,
		);
	});

	test("3.1-COMP-008 [P1] exposes selected state through accessibility and a visible checkmark", () => {
		const ChipGroup = chipGroup();
		const view = render(
			<ChipGroup
				mode="single-select"
				options={OPTIONS}
				selectedValues={[SPIRIT.scotch.id]}
				onSelectionChange={() => {}}
				testID="chip-group"
			/>,
		);
		const selected = screen.getByLabelText("Scotch");
		expect(selected).toHaveAccessibilityState({ selected: true, disabled: false });
		expect(screen.getByTestId("chip-checkmark-scotch")).toBeTruthy();
		view.rerender(
			<ChipGroup
				disabled
				mode="single-select"
				options={OPTIONS}
				selectedValues={[SPIRIT.scotch.id]}
				onSelectionChange={() => {}}
				testID="chip-group"
			/>,
		);
		const disabledSelected = screen.getByLabelText(SPIRIT.scotch.label);
		const disabledSelectedStyle = StyleSheet.flatten(disabledSelected.props.style);
		const disabledCheckmarkStyle = StyleSheet.flatten(
			screen.getByTestId(`chip-checkmark-${SPIRIT.scotch.id}`).props.style,
		);
		expect(disabledSelected).toHaveAccessibilityState({ selected: true, disabled: true });
		expect(disabledCheckmarkStyle.color).toBe(colors.textPrimary);
		expect(disabledSelectedStyle.backgroundColor).toBe(colors.bgSurface);
		expect(
			contrastRatio(disabledCheckmarkStyle.color, disabledSelectedStyle.backgroundColor),
		).toBeGreaterThanOrEqual(WCAG_NON_TEXT_CONTRAST_MINIMUM);
		view.rerender(
			<ChipGroup
				mode="single-select"
				options={[{ ...SPIRIT.scotch, expanded: false }]}
				selectedValues={[]}
				onSelectionChange={() => {}}
			/>,
		);
		expect(screen.getByLabelText(SPIRIT.scotch.label)).toHaveAccessibilityState({
			expanded: false,
		});
		view.rerender(
			<ChipGroup
				mode="single-select"
				options={[{ ...SPIRIT.scotch, expanded: true }]}
				selectedValues={[SPIRIT.scotch.id]}
				onSelectionChange={() => {}}
			/>,
		);
		expect(screen.getByLabelText(SPIRIT.scotch.label)).toHaveAccessibilityState({
			expanded: true,
		});
	});

	test("Given an interactive chip, its layout uses platform minimums and design tokens", () => {
		const ChipGroup = chipGroup();
		render(
			<ChipGroup
				mode="single-select"
				options={OPTIONS}
				selectedValues={[SPIRIT.scotch.id]}
				onSelectionChange={() => {}}
				testID="chip-group"
			/>,
		);
		const selected = screen.getByLabelText(SPIRIT.scotch.label);
		const chipStyle = StyleSheet.flatten(selected.props.style) as Record<string, unknown>;
		const groupStyle = StyleSheet.flatten(screen.getByTestId("chip-group").props.style) as Record<
			string,
			unknown
		>;
		expect(resolveChipTapTarget("ios")).toBe(platformConstants.tapTarget.minPt);
		expect(resolveChipTapTarget("android")).toBe(platformConstants.tapTarget.minDp);
		expect(platformConstants.tapTarget.minPt).toBe(44);
		expect(platformConstants.tapTarget.minDp).toBe(48);
		expect(Platform.OS).toBe("ios");
		const activeMinimum = 44;
		expect(chipStyle.minWidth).toBe(activeMinimum);
		expect(chipStyle.minHeight).toBe(activeMinimum);
		expect(chipStyle.fontSize).toBe(typeScale["text-md"]);
		expect(groupStyle.gap ?? groupStyle.columnGap).toBe(spacing["space-xs"]);
	});
});
