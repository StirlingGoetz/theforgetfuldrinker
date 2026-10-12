import { colors, platformConstants, typeScale } from "@forgetfuldrinker/design-tokens";
import { describe, expect, test } from "@jest/globals";
import { render, screen, within } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { DrillInHeader } from "../index.ts";

// Mode matrix: design-artifacts/D-Design-System/components/navigation/drill-in-header.md
// pinned top 56dp · hairline · exactly one leading exit (← or ✕) ≥44x44, space-md inset,
// SR label always · optional quiet title · never trailing actions.

describe("DrillInHeader — mode matrix (DS components/navigation/drill-in-header)", () => {
	test("back mode: ← glyph with SR label (read-context back)", () => {
		render(
			<DrillInHeader exit={{ kind: "back", accessibilityLabel: "Back", onPress: () => {} }} />,
		);
		expect(screen.getByLabelText("Back")).toBeTruthy();
		expect(screen.getByText("←")).toBeTruthy();
	});

	test("cancel mode: ✕ glyph with SR label (edit-context cancel)", () => {
		render(
			<DrillInHeader exit={{ kind: "cancel", accessibilityLabel: "Cancel", onPress: () => {} }} />,
		);
		expect(screen.getByLabelText("Cancel")).toBeTruthy();
		expect(screen.getByText("✕")).toBeTruthy();
	});

	test("optional title: quiet-chrome text-lg semibold when provided; absent otherwise", () => {
		const { rerender } = render(
			<DrillInHeader exit={{ kind: "back", accessibilityLabel: "Back", onPress: () => {} }} />,
		);
		expect(screen.queryByTestId("drill-in-header-title")).toBeNull();
		rerender(
			<DrillInHeader
				exit={{ kind: "back", accessibilityLabel: "Back", onPress: () => {} }}
				title="Share"
			/>,
		);
		const title = screen.getByTestId("drill-in-header-title");
		expect(title).toHaveTextContent("Share");
		const flat = StyleSheet.flatten(title.props.style) as Record<string, unknown>;
		expect(flat.fontSize).toBe(typeScale["text-lg"]);
		expect(flat.fontWeight).toBe("600");
	});

	test("exit target >= 44x44pt", () => {
		render(
			<DrillInHeader exit={{ kind: "back", accessibilityLabel: "Back", onPress: () => {} }} />,
		);
		const exitBtn = screen.getByLabelText("Back");
		const flat = StyleSheet.flatten(exitBtn.props.style) as Record<string, unknown>;
		expect(flat.minWidth as number).toBeGreaterThanOrEqual(platformConstants.tapTarget.minPt);
		expect(flat.minHeight as number).toBeGreaterThanOrEqual(platformConstants.tapTarget.minPt);
	});

	test("chrome: pinned 56dp height + hairline separator in the hairline token", () => {
		render(
			<DrillInHeader exit={{ kind: "back", accessibilityLabel: "Back", onPress: () => {} }} />,
		);
		const root = StyleSheet.flatten(screen.getByTestId("drill-in-header").props.style) as Record<
			string,
			unknown
		>;
		expect(root.height).toBe(platformConstants.chromeHeightDp);
		expect(root.borderBottomWidth).toBe(StyleSheet.hairlineWidth);
		expect(root.borderBottomColor).toBe(colors.borderHairline);
	});

	test("top safe-area inset extends the frame; the 56dp chrome band survives below it (positive proof)", () => {
		const metrics = {
			insets: { top: 48, left: 0, right: 0, bottom: 0 },
			frame: { x: 0, y: 0, width: 390, height: 844 },
		};
		render(
			<SafeAreaProvider initialMetrics={metrics}>
				<DrillInHeader exit={{ kind: "back", accessibilityLabel: "Back", onPress: () => {} }} />
			</SafeAreaProvider>,
		);
		const root = StyleSheet.flatten(screen.getByTestId("drill-in-header").props.style) as Record<
			string,
			unknown
		>;
		expect(root.paddingTop).toBe(48);
		expect(root.height).toBe(platformConstants.chromeHeightDp + 48);
	});

	test("exit SR label empty-string throws (EC-11)", () => {
		expect(() =>
			render(<DrillInHeader exit={{ kind: "back", accessibilityLabel: "", onPress: () => {} }} />),
		).toThrow(/non-empty string/);
	});

	// Story 4.6 wave-1 remediation (risk-accessibility/action-bar-merged-element-
	// composition sibling class): the exit action composes ONE merged
	// accessibility element on the chip-group/verdict read-mode precedent
	// (4.5-O1) — the control is the only accessible element carrying the exit
	// label as its accessible name; the glyph Text child is excluded from
	// separate traversal (never a separately focusable duplicate).
	test("exit action is one merged accessibility element: accessible control, glyph child not separately traversable", () => {
		for (const { kind, label, glyph } of [
			{ kind: "back", label: "Back", glyph: "←" },
			{ kind: "cancel", label: "Cancel", glyph: "✕" },
		] as const) {
			const { unmount } = render(
				<DrillInHeader exit={{ kind, accessibilityLabel: label, onPress: () => {} }} />,
			);
			const merged = screen.getByLabelText(label);
			expect(merged.props.accessible).toBe(true);
			expect(merged.props.accessibilityLabel).toBe(label);
			expect(within(merged).getByText(glyph).props.accessible).toBe(false);
			// Exactly one accessible name carrier for the exit (no duplicates).
			expect(screen.getAllByLabelText(label).length).toBe(1);
			unmount();
		}
	});
});
