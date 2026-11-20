import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, jest, test } from "@jest/globals";

declare const R5_PRIVACY_JEST_BARRIER: unique symbol;

import { colors, platformConstants, spacing, typeScale } from "@forgetfuldrinker/design-tokens";
import { BottomBar, DrillInHeader, GlobalHeader } from "@forgetfuldrinker/ui-native";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react-native";
import type { ComponentType } from "react";
import {
	AccessibilityInfo,
	Linking,
	Platform,
	ScrollView,
	Share,
	StyleSheet,
	Text,
	View,
} from "react-native";
import { __control } from "../src/__mocks__/expo-router.ts";
import * as runtime from "../src/data/runtime-access.ts";
import { strings } from "../src/strings/en.ts";
import { CONTACT, POLICY, POLICY_TEXT } from "../src/strings/privacy-policy.test.helpers.ts";

// The ONLY permitted absent-module case is the route itself. Dependency/parse
// errors from an existing route propagate. Absence fails each named behavior
// assertion while the other suites and their real seams continue executing.
function route(): ComponentType {
	const path = join(__dirname, "privacy.tsx");
	let component: ComponentType | undefined;
	if (existsSync(path))
		component = jest.requireActual<{ default: ComponentType }>("./privacy.tsx").default;
	expect(typeof component).toBe("function"); // R5-P11 behavioral route-existence RED
	return component!;
}
function text(node: { children: readonly unknown[] }): string {
	return node.children
		.map((child) =>
			typeof child === "string"
				? child
				: child && typeof child === "object" && "children" in child
					? text(child as never)
					: "",
		)
		.join("");
}
beforeEach(() => {
	__control.reset();
	jest.spyOn(runtime, "getStoreRuntime").mockImplementation(() => {
		throw new Error("R5-POLICY-STORE-ACCESS");
	});
	jest.spyOn(Linking, "openURL").mockRejectedValue(new Error("R5-NO-REAL-MAIL"));
	jest.spyOn(Share, "share").mockRejectedValue(new Error("R5-NO-REAL-SHARE"));
	jest.spyOn(AccessibilityInfo, "announceForAccessibility").mockImplementation(() => undefined);
});
afterEach(() => {
	try {
		cleanup();
	} finally {
		jest.restoreAllMocks();
		__control.reset();
	}
});

describe("R5 offline back-only policy", () => {
	test("R5-P11 renders every complete literal policy cell exactly once and in declared order", async () => {
		const Privacy = route();
		render(<Privacy />);
		await act(async () => {});
		const texts = screen.UNSAFE_queryAllByType(Text).map((node) => text(node));
		expect(texts.length).toBe(POLICY_TEXT.length + 1);
		expect(texts[0] === "←" && texts.slice(1).every((value, i) => value === POLICY_TEXT[i])).toBe(
			true,
		);
		const policyTexts = texts.filter((value) => POLICY_TEXT.includes(value));
		// Boolean diagnostic avoids printing the literal public contact.
		expect(policyTexts.length).toBe(POLICY_TEXT.length);
		expect(policyTexts.every((value, i) => value === POLICY_TEXT[i])).toBe(true);
		for (const [key, value] of POLICY) {
			if (key.endsWith("Heading"))
				expect(screen.queryAllByRole("header", { name: value }).length).toBe(1);
		}
		const contact = screen.UNSAFE_queryAllByType(Text).filter((node) => text(node) === CONTACT);
		expect(contact.length).toBe(1);
		expect(contact[0]!.props.selectable).toBe(true);
	});
	test("R5-P11 one ordinary ScrollView under consumed DrillInHeader, no tabs or other control", () => {
		const Privacy = route();
		render(<Privacy />);
		const headers = screen.UNSAFE_queryAllByType(DrillInHeader);
		expect(headers.length).toBe(1);
		const header = headers[0]!;
		expect(header.props.title === "Privacy policy").toBe(true);
		expect(header.props.exit.kind).toBe("back");
		expect(header.props.exit.accessibilityLabel).toBe(strings.backActionLabel);
		expect(screen.UNSAFE_queryAllByType(ScrollView)).toHaveLength(1);
		expect(screen.UNSAFE_queryAllByType(BottomBar)).toHaveLength(0);
		expect(screen.UNSAFE_queryAllByType(GlobalHeader)).toHaveLength(0);
		expect(screen.queryAllByRole("button").length).toBe(1);
		// R5 scaffold correction: the installed Pressable renders responder handlers,
		// not an onPress host prop. The consumed header owns the sole button;
		// forbid every additional page-local control constructor in route source.
		expect(screen.queryAllByTestId("drill-in-header-exit")).toHaveLength(1);
		const pageSource = readFileSync(join(__dirname, "privacy.tsx"), "utf8");
		expect(pageSource).not.toMatch(/\b(?:Pressable|Touchable\w*|Button|TextInput|Switch)\b/);

		expect(screen.queryAllByRole("link")).toHaveLength(0);
		const scroll = screen.UNSAFE_queryAllByType(ScrollView)[0]!;
		expect(scroll.props.refreshControl).toBeUndefined();
		expect(scroll.props.horizontal ?? false).toBe(false);
		expect(scroll.findAllByType(DrillInHeader)).toHaveLength(0);
	});
	for (const platform of ["ios"] as const) {
		test(`R5-P11 ${platform} minimum back target and token styles with font scaling`, () => {
			jest.replaceProperty(Platform, "OS", platform);
			const Privacy = route();
			render(<Privacy />);
			const exits = screen.queryAllByTestId("drill-in-header-exit");
			expect(exits.length).toBe(1);
			const exit = exits[0]!;
			const minimum =
				platform === "ios" ? platformConstants.tapTarget.minPt : platformConstants.tapTarget.minDp;
			const exitStyle = StyleSheet.flatten(exit.props.style);
			expect(exitStyle.minHeight).toBeGreaterThanOrEqual(minimum);
			expect(exitStyle.minWidth).toBeGreaterThanOrEqual(minimum);
			const allowedSize = Object.values(typeScale);
			const allowedSpace = Object.values(spacing);
			const allowedColor = Object.values(colors);
			for (const node of screen.UNSAFE_queryAllByType(Text)) {
				expect(node.props.allowFontScaling ?? true).toBe(true);
				expect(node.props.maxFontSizeMultiplier ?? 0).toBe(0);
				const style = StyleSheet.flatten(node.props.style) ?? {};
				for (const [key, value] of Object.entries(style)) {
					if (key === "fontSize") expect(allowedSize).toContain(value);
					if (/^(?:margin|padding)/.test(key)) expect(allowedSpace).toContain(value);
					if (/color/i.test(key)) expect(allowedColor).toContain(value);
				}
			}
			for (const node of [
				...screen.UNSAFE_queryAllByType(View),
				...screen.UNSAFE_queryAllByType(ScrollView),
			]) {
				for (const carried of [node.props.style, node.props.contentContainerStyle]) {
					for (const [key, value] of Object.entries(StyleSheet.flatten(carried) ?? {})) {
						if (/^(?:margin|padding|gap|rowGap|columnGap)/.test(key))
							expect([0, ...allowedSpace]).toContain(value);
						if (/color/i.test(key)) expect(allowedColor).toContain(value);
					}
				}
			}
		});
	}
	test("R5-P12 explicit back once; render and focus never invoke store/network/mail/share/announcements", async () => {
		const Privacy = route();
		render(<Privacy />);
		await act(async () => {
			__control.focus(null);
		});
		await act(async () => {
			__control.focus("root");
		});
		expect(__control.calls).toEqual([]);
		const backs = screen.queryAllByRole("button", { name: strings.backActionLabel });
		expect(backs.length).toBe(1);
		fireEvent.press(backs[0]!);
		expect(__control.calls).toEqual([{ method: "back", args: [] }]);
		expect(runtime.getStoreRuntime).not.toHaveBeenCalled();
		expect(jest.mocked(Linking.openURL).mock.calls.length).toBe(0);
		expect(Share.share).not.toHaveBeenCalled();
		expect(AccessibilityInfo.announceForAccessibility).not.toHaveBeenCalled();
		const source = readFileSync(join(__dirname, "privacy.tsx"), "utf8")
			.replace(/\/\*[\s\S]*?\*\//g, "")
			.replace(/\/\/[^\n]*/g, "");
		expect(source).not.toMatch(
			/\b(?:useEffect|useFocusEffect|useState|fetch|XMLHttpRequest|WebView|Linking|Share|setTimeout|setInterval)\b/,
		);
		expect(source).not.toMatch(
			/(?:from|import\()\s*["'][^"']*(?:\/data\/|\/services\/|network|axios|telemetry|analytics)/,
		);
	});
});
