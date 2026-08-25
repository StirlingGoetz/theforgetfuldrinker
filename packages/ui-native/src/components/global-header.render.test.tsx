import { colors, platformConstants, typeScale } from "@forgetfuldrinker/design-tokens";
import { describe, expect, test } from "@jest/globals";
import { render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { GlobalHeader } from "../index.ts";

// Mode matrix: design-artifacts/D-Design-System/components/navigation/global-header.md
// pinned top 56dp · hairline separator · title text-lg semibold left · 0–1 trailing icon action.
function flatStyle(testID: string) {
	return StyleSheet.flatten(screen.getByTestId(testID).props.style) as Record<string, unknown>;
}

describe("GlobalHeader — mode matrix (DS components/navigation/global-header)", () => {
	test("title renders quiet-chrome treatment: text-lg (18) semibold, primary token color", () => {
		render(<GlobalHeader title="Your Record" />);
		const title = flatStyle("global-header-title");
		expect(title.fontSize).toBe(typeScale["text-lg"]);
		expect(title.fontWeight).toBe("600");
		expect(title.color).toBe(colors.textPrimary);
	});

	test("0-action mode: no trailing action", () => {
		render(<GlobalHeader title="Your Palate" />);
		expect(screen.queryByTestId("global-header-action")).toBeNull();
	});

	test("1-action mode: ⚙ carries SR label verbatim 'Settings' (FR-18 contract string)", () => {
		render(
			<GlobalHeader
				title="Your Record"
				action={{ icon: "⚙", accessibilityLabel: "Settings", onPress: () => {} }}
			/>,
		);
		const btn = screen.getByLabelText("Settings");
		expect(btn).toBeTruthy();
		const flat = StyleSheet.flatten(btn.props.style) as Record<string, unknown>;
		expect(flat.minWidth as number).toBeGreaterThanOrEqual(platformConstants.tapTarget.minPt);
		expect(flat.minHeight as number).toBeGreaterThanOrEqual(platformConstants.tapTarget.minPt);
	});

	test("icon never replaces text semantics: action exposes its SR label through the a11y tree", () => {
		render(
			<GlobalHeader
				title="Your Record"
				action={{ icon: "⚙", accessibilityLabel: "Settings", onPress: () => {} }}
			/>,
		);
		expect(screen.getByLabelText("Settings")).toBeTruthy();
	});

	test("chrome: pinned 56dp height with hairline separator in the hairline token", () => {
		render(<GlobalHeader title="Your Record" />);
		const root = flatStyle("global-header");
		expect(root.height).toBe(platformConstants.chromeHeightDp);
		expect(root.borderBottomWidth).toBe(StyleSheet.hairlineWidth);
		expect(root.borderBottomColor).toBe(colors.borderHairline);
		expect(root.backgroundColor).toBe(colors.bgBase);
	});

	test("top safe-area inset extends the frame; the 56dp chrome band survives below it (positive proof)", () => {
		const metrics = {
			insets: { top: 48, left: 0, right: 0, bottom: 0 },
			frame: { x: 0, y: 0, width: 390, height: 844 },
		};
		render(
			<SafeAreaProvider initialMetrics={metrics}>
				<GlobalHeader title="Your Record" />
			</SafeAreaProvider>,
		);
		const root = flatStyle("global-header");
		expect(root.paddingTop).toBe(48);
		expect(root.height).toBe(platformConstants.chromeHeightDp + 48);
	});
});
