import { colors, platformConstants } from "@forgetfuldrinker/design-tokens";
import { describe, expect, jest, test } from "@jest/globals";
import { render, screen, userEvent } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { BottomBar } from "../index.ts";

// Mode matrix: design-artifacts/D-Design-System/components/navigation/bottom-bar.md
// pinned bottom + safe-area · hairline · Catalog/＋Log/Palate icon+label always both ·
// active = icon+label+indicator (never color alone) · ＋ visually prominent → 1.1.
const baseProps = {
	labels: { catalog: "Catalog", log: "Log", palate: "Palate" },
	logAccessibilityLabel: "Log a pour",
	onTabPress: () => {},
	onLogPress: () => {},
};

function flatStyle(testID: string) {
	return StyleSheet.flatten(screen.getByTestId(testID).props.style) as Record<string, unknown>;
}

describe("BottomBar — mode matrix (DS components/navigation/bottom-bar)", () => {
	test("3 tabs render with BOTH icon and label (icons never replace text)", () => {
		render(<BottomBar activeTab="catalog" {...baseProps} />);
		expect(screen.getByText("Catalog")).toBeTruthy();
		expect(screen.getByText("Palate")).toBeTruthy();
		expect(screen.getByTestId("global-tab-catalog-icon")).toBeTruthy();
		expect(screen.getByTestId("global-tab-palate-icon")).toBeTruthy();
	});

	test("active catalog: icon + label + INDICATOR — state never carried by color alone", () => {
		render(<BottomBar activeTab="catalog" {...baseProps} />);
		expect(screen.getByTestId("global-tab-catalog-indicator")).toBeTruthy();
		expect(screen.queryByTestId("global-tab-palate-indicator")).toBeNull();
	});

	test("amber spent only on commitment: active indicator uses accent; inactive tab uses muted (never accent)", () => {
		render(<BottomBar activeTab="catalog" {...baseProps} />);
		const indicator = flatStyle("global-tab-catalog-indicator");
		expect(indicator.backgroundColor).toBe(colors.accent);
		const inactiveLabel = flatStyle("global-tab-palate-label");
		expect(inactiveLabel.color).toBe(colors.textMuted);
		const inactiveIcon = flatStyle("global-tab-palate-icon");
		expect(inactiveIcon.color).not.toBe(colors.accent);
	});

	test("＋ carries SR label verbatim 'Log a pour' (FR-18 contract string) and is NOT amber-filled (never large fills)", () => {
		render(<BottomBar activeTab="catalog" {...baseProps} />);
		const log = screen.getByLabelText("Log a pour");
		expect(log).toBeTruthy();
		const flat = StyleSheet.flatten(log.props.style) as Record<string, unknown>;
		expect(flat.backgroundColor).not.toBe(colors.accent);
	});

	test("tap targets: all three interactive elements resolve >= 44x44pt", () => {
		render(<BottomBar activeTab="palate" {...baseProps} />);
		for (const id of ["global-tab-catalog", "global-tab-palate", "global-log-button"]) {
			const flat = flatStyle(id);
			expect(flat.minWidth as number).toBeGreaterThanOrEqual(platformConstants.tapTarget.minPt);
			expect(flat.minHeight as number).toBeGreaterThanOrEqual(platformConstants.tapTarget.minPt);
		}
	});

	test("active palate mirrors the matrix: palate indicator rendered, catalog's absent, palate label accent (selected state)", () => {
		render(<BottomBar activeTab="palate" {...baseProps} />);
		expect(screen.getByTestId("global-tab-palate-indicator")).toBeTruthy();
		expect(screen.queryByTestId("global-tab-catalog-indicator")).toBeNull();
		const label = flatStyle("global-tab-palate-label");
		expect(label.color).toBe(colors.accent);
	});

	test("active-tab tap reports reselection (tap-to-top channel for 2.4 page wiring): onTabPress receives wasActive", async () => {
		const calls: Array<[string, boolean]> = [];
		render(
			<BottomBar
				activeTab="catalog"
				{...baseProps}
				onTabPress={(tab, wasActive) => calls.push([tab, wasActive])}
			/>,
		);
		const user = userEvent.setup();
		await user.press(screen.getByTestId("global-tab-catalog"));
		await user.press(screen.getByTestId("global-tab-palate"));
		expect(calls).toEqual([
			["catalog", true],
			["palate", false],
		]);
	});

	test("android branch wires 48dp: Platform.select called with ios 44 / default 48 (BH-6)", () => {
		jest.isolateModules(() => {
			const { Platform } = require("react-native") as typeof import("react-native");
			const spy = jest.spyOn(Platform, "select").mockReturnValue(platformConstants.tapTarget.minDp);
			require("../components/bottom-bar.tsx");
			expect(spy).toHaveBeenCalledWith({
				ios: platformConstants.tapTarget.minPt,
				default: platformConstants.tapTarget.minDp,
			});
			spy.mockRestore();
		});
	});

	test("chrome: hairline top separator + safe-area padding on the container", () => {
		render(<BottomBar activeTab="catalog" {...baseProps} />);
		const root = flatStyle("global-bottom-bar");
		expect(root.borderTopWidth).toBe(StyleSheet.hairlineWidth);
		expect(root.borderTopColor).toBe(colors.borderHairline);
		expect(root.backgroundColor).toBe(colors.bgBase);
		expect(typeof root.paddingBottom).toBe("number");
	});

	test("safe-area insets actually flow to the bottom padding (positive proof, not just typeof)", () => {
		const metrics = {
			insets: { top: 0, left: 0, right: 0, bottom: 24 },
			frame: { x: 0, y: 0, width: 390, height: 844 },
		};
		render(
			<SafeAreaProvider initialMetrics={metrics}>
				<BottomBar activeTab="catalog" {...baseProps} />
			</SafeAreaProvider>,
		);
		const root = flatStyle("global-bottom-bar");
		expect(root.paddingBottom).toBe(24);
	});
});
