import { existsSync } from "node:fs";
import { join } from "node:path";
import { afterEach, expect, jest, test } from "@jest/globals";

declare const R5_ANDROID_JEST_BARRIER: unique symbol;

// Bind Android BEFORE module-level Platform.select/tapTarget evaluation.
// This is a fresh Jest file/runtime, not an OS switch after importing chrome.
jest.mock("react-native", () => {
	const actual = jest.requireActual<typeof import("react-native")>("react-native");
	jest.replaceProperty(actual.Platform, "OS", "android");
	// RN's installed iOS Platform.select closes over iOS; OS assignment alone cannot change it.
	jest
		.spyOn(actual.Platform, "select")
		.mockImplementation(
			(options: {
				android?: unknown;
				ios?: unknown;
				macos?: unknown;
				native?: unknown;
				web?: unknown;
				windows?: unknown;
				default?: unknown;
			}) => options.android ?? options.native ?? options.default,
		);
	return actual;
});

import { platformConstants } from "@forgetfuldrinker/design-tokens";
import { cleanup, render, screen } from "@testing-library/react-native";
import type { ComponentType } from "react";
import { Platform, StyleSheet } from "react-native";
import { __control } from "../src/__mocks__/expo-router.ts";
import { PRIVACY_LINK } from "../src/strings/privacy-policy.test.helpers.ts";
import Settings from "./settings.tsx";

afterEach(() => {
	try {
		cleanup();
	} finally {
		__control.reset();
		jest.restoreAllMocks();
	}
});

test("R5-P11 Android initializes actual route back and merged Settings policy link at 48dp minimum", () => {
	expect(Platform.OS).toBe("android");
	let Privacy: ComponentType | undefined;
	if (existsSync(join(__dirname, "privacy.tsx")))
		Privacy = jest.requireActual<{ default: ComponentType }>("./privacy.tsx").default;
	expect(typeof Privacy).toBe("function");
	const Policy = Privacy!;
	const view = render(<Policy />);
	const exits = screen.queryAllByTestId("drill-in-header-exit");
	expect(exits.length).toBe(1);
	const style = StyleSheet.flatten(exits[0]!.props.style);
	expect(style.minHeight).toBeGreaterThanOrEqual(platformConstants.tapTarget.minDp);
	expect(style.minWidth).toBeGreaterThanOrEqual(platformConstants.tapTarget.minDp);
	view.unmount();
	render(<Settings />);
	const links = screen.queryAllByRole("link", { name: PRIVACY_LINK });
	expect(links.length).toBe(1);
	const linkStyle = StyleSheet.flatten(links[0]!.props.style);
	expect(linkStyle.minHeight).toBeGreaterThanOrEqual(platformConstants.tapTarget.minDp);
	expect(linkStyle.minWidth).toBeGreaterThanOrEqual(platformConstants.tapTarget.minDp);
});
