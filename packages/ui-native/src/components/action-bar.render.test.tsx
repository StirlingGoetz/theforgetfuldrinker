import { colors, typeScale } from "@forgetfuldrinker/design-tokens";
import { describe, expect, test } from "@jest/globals";
import { render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { ActionBar } from "../index.ts";

// Mode matrix: design-artifacts/D-Design-System/components/interactive/action-bar.md
// pinned bottom 56dp + safe-area · 1–3 actions equal-width icon+label · calm styling
// (NOT primary-filled) · single action full-width never disabled · hairline top.

describe("ActionBar — mode matrix (DS components/interactive/action-bar)", () => {
	test("2 actions: equal-width, icon + label both visible (labels never replaced by icons)", () => {
		render(
			<ActionBar
				actions={[
					{ key: "share", label: "Share", icon: "↑", onPress: () => {} },
					{ key: "edit", label: "Edit", icon: "✎", onPress: () => {} },
				]}
			/>,
		);
		const share = StyleSheet.flatten(
			screen.getByTestId("action-bar-action-share").props.style,
		) as Record<string, unknown>;
		const edit = StyleSheet.flatten(
			screen.getByTestId("action-bar-action-edit").props.style,
		) as Record<string, unknown>;
		expect(share.flex).toBe(1);
		expect(edit.flex).toBe(1);
		expect(screen.getByText("Share")).toBeTruthy();
		expect(screen.getByText("Edit")).toBeTruthy();
		expect(screen.getByTestId("action-bar-action-share-icon")).toBeTruthy();
		const labelStyle = StyleSheet.flatten(
			screen.getByTestId("action-bar-action-share-label").props.style,
		) as Record<string, unknown>;
		expect(labelStyle.fontSize).toBe(typeScale["text-md"]);
	});

	test("actions are CALM — never primary/amber filled (the page content is the hero)", () => {
		render(
			<ActionBar
				actions={[
					{ key: "share", label: "Share", icon: "↑", onPress: () => {} },
					{ key: "edit", label: "Edit", icon: "✎", onPress: () => {} },
				]}
			/>,
		);
		for (const key of ["share", "edit"]) {
			const flat = StyleSheet.flatten(
				screen.getByTestId(`action-bar-action-${key}`).props.style,
			) as Record<string, unknown>;
			expect(flat.backgroundColor).not.toBe(colors.accent);
		}
	});

	test("1 action: full-width and NEVER disabled (save-with-no-changes is a harmless no-op)", () => {
		render(<ActionBar actions={[{ key: "save", label: "Save", onPress: () => {} }]} />);
		const save = screen.getByTestId("action-bar-action-save");
		expect(save.props.accessibilityState?.disabled ?? false).toBe(false);
		const flat = StyleSheet.flatten(save.props.style) as Record<string, unknown>;
		expect(flat.alignSelf).toBe("stretch");
	});

	test("3 actions (icons required per DS icon+label rule) render; 0 actions throws (capacity 1–3 by contract)", () => {
		render(
			<ActionBar
				actions={[
					{ key: "a", label: "A", icon: "•", onPress: () => {} },
					{ key: "b", label: "B", icon: "•", onPress: () => {} },
					{ key: "c", label: "C", icon: "•", onPress: () => {} },
				]}
			/>,
		);
		expect(screen.getByTestId("action-bar-action-c")).toBeTruthy();
		expect(() => render(<ActionBar actions={[]} />)).toThrow();
	});

	test("4 actions throws (overflow menus are out of v1 — the throw names the capacity)", () => {
		const overflow = Array.from({ length: 4 }, (_, i) => ({
			key: `a${i}`,
			label: `A${i}`,
			onPress: () => {},
		}));
		expect(() => render(<ActionBar actions={overflow} />)).toThrow(/1–3 actions/);
	});

	test("multi-action WITHOUT an icon throws and names the action (DS icon + label)", () => {
		expect(() =>
			render(
				<ActionBar
					actions={[
						{ key: "plain", label: "Plain", onPress: () => {} },
						{ key: "edit", label: "Edit", icon: "✎", onPress: () => {} },
					]}
				/>,
			),
		).toThrow(/multi-action "plain" requires an icon/);
	});

	test("empty/whitespace label throws (EC-11 — accessible name can never be empty)", () => {
		expect(() =>
			render(<ActionBar actions={[{ key: "x", label: "   ", onPress: () => {} }]} />),
		).toThrow(/non-empty string/);
	});

	test("chrome: hairline top separator + safe-area padding", () => {
		render(<ActionBar actions={[{ key: "save", label: "Save", onPress: () => {} }]} />);
		const root = StyleSheet.flatten(screen.getByTestId("action-bar").props.style) as Record<
			string,
			unknown
		>;
		expect(root.borderTopWidth).toBe(StyleSheet.hairlineWidth);
		expect(root.borderTopColor).toBe(colors.borderHairline);
		expect(root.backgroundColor).toBe(colors.bgBase);
		expect(typeof root.paddingBottom).toBe("number");
	});

	test("chrome: pinned height IS the DS-mandated 56dp (BH-1 — like both header specs)", () => {
		render(<ActionBar actions={[{ key: "save", label: "Save", onPress: () => {} }]} />);
		const root = StyleSheet.flatten(screen.getByTestId("action-bar").props.style) as Record<
			string,
			unknown
		>;
		expect(root.height).toBe(56);
	});

	test("safe-area insets actually flow to the bottom padding (positive proof, not just typeof)", () => {
		const metrics = {
			insets: { top: 0, left: 0, right: 0, bottom: 24 },
			frame: { x: 0, y: 0, width: 390, height: 844 },
		};
		render(
			<SafeAreaProvider initialMetrics={metrics}>
				<ActionBar actions={[{ key: "save", label: "Save", onPress: () => {} }]} />
			</SafeAreaProvider>,
		);
		const root = StyleSheet.flatten(screen.getByTestId("action-bar").props.style) as Record<
			string,
			unknown
		>;
		expect(root.paddingBottom).toBe(24);
	});
});
