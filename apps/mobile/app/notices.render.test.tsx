import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, expect, jest, test } from "@jest/globals";

declare const THIRD_PARTY_NOTICE_JEST_BARRIER: unique symbol;

import { DrillInHeader } from "@forgetfuldrinker/ui-native";
import { cleanup, fireEvent, render, screen } from "@testing-library/react-native";
import type { ComponentType } from "react";
import { FlatList } from "react-native";
import { __control } from "../src/__mocks__/expo-router.ts";
import { strings } from "../src/strings/en.ts";

function route(): ComponentType {
	const path = join(__dirname, "notices.tsx");
	expect(existsSync(path)).toBe(true);
	const component = jest.requireActual<{ default: ComponentType }>("./notices.tsx").default;
	expect(typeof component).toBe("function");
	return component;
}

afterEach(() => {
	try {
		cleanup();
	} finally {
		__control.reset();
		jest.restoreAllMocks();
	}
});

test("the app-distribution notice is readable offline with back-only chrome", () => {
	const Notices = route();
	render(<Notices />);
	const headers = screen.UNSAFE_queryAllByType(DrillInHeader);
	expect(headers).toHaveLength(1);
	const header = headers.at(0);
	expect(header?.props.title).toBe(strings.thirdPartyNoticesTitle);
	expect(header?.props.exit.kind).toBe("back");
	expect(header?.props.exit.accessibilityLabel).toBe(strings.backActionLabel);

	expect(screen.getByTestId("third-party-notices-list")).toBeTruthy();
	const list = screen.UNSAFE_getByType(FlatList);
	const blocks = list.props.data as readonly { kind: string; text: string }[];
	expect(blocks.length).toBeGreaterThan(1000);
	expect(blocks[0]).toEqual({
		kind: "heading",
		level: 1,
		text: "The Forgetful Drinker — third-party notices",
	});
	expect(blocks.some((block) => block.text.includes("@expo/xcpretty@4.4.4"))).toBe(true);
	expect(blocks.some((block) => block.text.includes("OpenSSL 3.3.2"))).toBe(true);

	fireEvent.press(screen.getByTestId("drill-in-header-exit"));
	expect(__control.calls).toEqual([{ method: "back", args: [] }]);
});

test("the notice page has no store, network, share or lifecycle side effects", () => {
	const source = readFileSync(join(__dirname, "notices.tsx"), "utf8")
		.replace(/\/\*[\s\S]*?\*\//g, "")
		.replace(/\/\/[^\n]*/g, "");
	expect(source).not.toMatch(
		/\b(?:useEffect|useFocusEffect|useState|fetch|XMLHttpRequest|WebView|Linking|Share|setTimeout|setInterval)\b/,
	);
	expect(source).not.toMatch(
		/(?:from|import\()\s*["'][^"']*(?:\/data\/|\/services\/|network|axios|telemetry|analytics)/,
	);
});
