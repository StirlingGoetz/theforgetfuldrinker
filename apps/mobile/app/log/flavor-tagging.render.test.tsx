import { colors, platformConstants } from "@forgetfuldrinker/design-tokens";
import { ChipGroup } from "@forgetfuldrinker/ui-native";
import {
	FLAVOR_FAMILIES,
	FLAVOR_STARTER_10,
	FlavorLexiconSchema,
} from "@forgetfuldrinker/validation";
import { afterEach, describe, expect, jest, test } from "@jest/globals";
import { render, screen, userEvent, within } from "@testing-library/react-native";
import {
	AccessibilityInfo,
	ActivityIndicator,
	Modal,
	Platform,
	ScrollView,
	StyleSheet,
	TextInput,
	View,
} from "react-native";

import { __control } from "../../src/__mocks__/expo-router.ts";
import corpus from "../../src/assets/data/flavor-lexicon.json";
import { strings as copy } from "../../src/strings/en.ts";
import LogNew from "./new.tsx";

// Heavy composed suites mount the full /log/new screen; the 5,000 ms default
// timed out under post-merge load on byte-identical trees (story 3.8 close).
jest.setTimeout(15000);

// Independent oracle: never import the production flavor adapter into this suite.
const active = FlavorLexiconSchema.parse(corpus).tags.filter((tag) => !tag.retired);
const starters = FLAVOR_STARTER_10.map((label) => {
	const tag = active.find((candidate) => candidate.label === label);
	if (!tag) throw new Error(`Missing canonical starter fixture: ${label}`);
	return tag;
});
const section = () => screen.getByTestId("log-flow-flavors");
const groups = () => within(section()).UNSAFE_getAllByType(ChipGroup);
const options = () => groups().flatMap((group) => group.props.options);
const selected = (): string[] =>
	[...new Set<string>(groups().flatMap((group) => group.props.selectedValues))].sort();
const chip = (label: string) => within(section()).getByRole("button", { name: label });
const expectedIds = (labels: string[]) =>
	active
		.filter((tag) => labels.includes(tag.label))
		.map((tag) => tag.id)
		.sort();

function expectClosedInventory(expected: typeof active, expanderCount: number) {
	expect(options().map(({ id, label }) => ({ id, label }))).toEqual(
		expected.map(({ id, label }) => ({ id, label })),
	);
	// Count every interactive control, not just labels matching the oracle.
	const buttons = within(section()).getAllByRole("button");
	expect(
		within(section()).queryAllByRole("button", { name: copy.logFlavorsMoreAccessibilityLabel }),
	).toHaveLength(expanderCount);
	expect(buttons).toHaveLength(expected.length + expanderCount);
	expect(within(section()).UNSAFE_queryAllByType(TextInput)).toHaveLength(0);
	for (const group of groups()) expect(group.props.mode).toBe("multi-select");
}

afterEach(() => {
	jest.restoreAllMocks();
	__control.reset();
});

describe("Story 3.5 closed-lexicon flavor acceptance", () => {
	test("3.5-C01 [P1] fresh form renders exactly ten ordered, enabled starters after Origin and accepts a tap without type", async () => {
		const user = userEvent.setup();
		render(<LogNew />);
		expect(screen.queryByText("What do you taste?")).not.toBeNull();
		const scroll = screen.getByTestId("log-flow-scroll");
		expect(within(scroll).getByTestId("log-flow-flavors")).toBe(section());
		const sections = within(scroll)
			.UNSAFE_getAllByType(View)
			.map((node) => node.props.testID);
		expect(sections.indexOf("log-flow-flavors")).toBeGreaterThan(
			sections.indexOf("log-flow-origin-section"),
		);
		expectClosedInventory(starters, 1);
		expect(screen.getByTestId("log-flow-flavor-chips")).toBeTruthy();
		for (const tag of starters) {
			expect(chip(tag.label)).toHaveAccessibilityState({ selected: false });
			expect(chip(tag.label)).toBeEnabled();
		}
		for (const family of FLAVOR_FAMILIES) expect(within(section()).queryByText(family)).toBeNull();
		await user.press(chip("Smoke"));
		expect(chip("Smoke")).toHaveAccessibilityState({ selected: true });
		expect(selected()).toEqual(expectedIds(["Smoke"]));
	});

	test("3.5-C02 [P1] empty expansion reveals seven ordered inline families with each active tag once", async () => {
		const user = userEvent.setup();
		render(<LogNew />);
		await user.press(screen.getByRole("button", { name: copy.logFlavorsMoreAccessibilityLabel }));
		const familyOptions = FLAVOR_FAMILIES.map((family) =>
			active.filter((tag) => tag.family === family),
		);
		expect(groups()).toHaveLength(FLAVOR_FAMILIES.length);
		expect(
			groups().map((group) => group.props.options.map((option: { id: string }) => option.id)),
		).toEqual(familyOptions.map((tags) => tags.map((tag) => tag.id)));
		for (const family of FLAVOR_FAMILIES) expect(within(section()).getByText(family)).toBeTruthy();
		expectClosedInventory(familyOptions.flat(), 0);
		expect(selected()).toEqual([]);
		expect(screen.UNSAFE_getAllByType(ScrollView)).toHaveLength(1);
		expect(screen.UNSAFE_queryAllByType(Modal)).toHaveLength(0);
		expect(screen.UNSAFE_queryAllByType(ActivityIndicator)).toHaveLength(0);
		expect(__control.calls).toEqual([]);
	});

	test("3.5-C03 [P0] populated expansion preserves selections and cross-family toggles remove only their own ID", async () => {
		const user = userEvent.setup();
		render(<LogNew />);
		await user.press(screen.getByRole("button", { name: "Smoke" }));
		await user.press(chip("Honey"));
		await user.press(screen.getByRole("button", { name: copy.logFlavorsMoreAccessibilityLabel }));
		expect(selected()).toEqual(expectedIds(["Smoke", "Honey"]));
		await user.press(chip("Lavender"));
		await user.press(chip("Rye"));
		await user.press(chip("Honey"));
		expect(selected()).toEqual(expectedIds(["Smoke", "Lavender", "Rye"]));
		for (const label of ["Smoke", "Lavender", "Rye"])
			expect(chip(label)).toHaveAccessibilityState({ selected: true });
		await user.press(chip("Lavender"));
		expect(selected()).toEqual(expectedIds(["Smoke", "Rye"]));
		await user.press(chip("Lavender"));
		expect(selected()).toEqual(expectedIds(["Smoke", "Lavender", "Rye"]));
		for (const group of groups())
			expect(new Set(group.props.selectedValues).size).toBe(group.props.selectedValues.length);
	});

	test("3.5-C08 [P0] the complete real selection path emits only active artifact IDs with no custom/free-text control", async () => {
		const user = userEvent.setup();
		render(<LogNew />);
		expect(screen.queryByTestId("log-flow-flavors")).not.toBeNull();
		expectClosedInventory(starters, 1);
		await user.press(screen.getByRole("button", { name: copy.logFlavorsMoreAccessibilityLabel }));
		expectClosedInventory(
			FLAVOR_FAMILIES.flatMap((family) => active.filter((tag) => tag.family === family)),
			0,
		);
		const accumulated: string[] = [];
		for (const tag of active) {
			await user.press(chip(tag.label));
			accumulated.push(tag.id);
			expect(selected()).toEqual([...accumulated].sort());
			expect(chip(tag.label)).toHaveAccessibilityState({ selected: true });
		}
		expect(selected()).toHaveLength(active.length);
		await user.press(chip("Honey"));
		expect(selected()).toEqual(
			active
				.filter((tag) => tag.label !== "Honey")
				.map((tag) => tag.id)
				.sort(),
		);
	});
});

describe("Story 3.5 commitment, independence and offline boundaries", () => {
	test("3.5-C05 amber, checkmark and selected state toggle together on the real chip", async () => {
		const user = userEvent.setup();
		render(<LogNew />);
		const id = starters.find((tag) => tag.label === "Smoke")?.id;
		expect(chip("Smoke")).toHaveStyle({ backgroundColor: colors.bgBase });
		expect(screen.queryByTestId(`chip-checkmark-${id}`)).toBeNull();
		await user.press(chip("Smoke"));
		expect(chip("Smoke")).toHaveStyle({ backgroundColor: colors.accent });
		expect(chip("Smoke")).toHaveAccessibilityState({ selected: true });
		expect(screen.getByTestId(`chip-checkmark-${id}`)).toHaveTextContent("✓");
		await user.press(chip("Smoke"));
		expect(chip("Smoke")).toHaveStyle({ backgroundColor: colors.bgBase });
		expect(chip("Smoke")).toHaveAccessibilityState({ selected: false });
		expect(screen.queryByTestId(`chip-checkmark-${id}`)).toBeNull();
	});

	test.each([
		{ platform: "ios", target: 44 },
		{ platform: "android", target: 48 },
	] as const)(
		"3.5-C06 %s expander target, label scaling and inline reveal",
		async ({ platform, target }) => {
			jest.replaceProperty(Platform, "OS", platform);
			const announce = jest
				.spyOn(AccessibilityInfo, "announceForAccessibility")
				.mockImplementation((message) => {
					if (message === copy.logFlavorsExpandedAnnouncement) {
						expect(
							within(section()).getByRole("header", { name: FLAVOR_FAMILIES[0] }),
						).toBeTruthy();
					}
				});
			announce.mockClear();
			const user = userEvent.setup();
			const rendered = render(<LogNew />);
			const expander = screen.getByRole("button", {
				name: copy.logFlavorsMoreAccessibilityLabel,
			});
			expect(expander).toHaveAccessibilityState({ expanded: false });
			expect(expander.props.accessibilityLabel).toBe(copy.logFlavorsMoreAccessibilityLabel);
			expect(expander).toHaveStyle({ minWidth: target, minHeight: target });
			for (const label of [copy.logFlavorsMore, "Apple & Pear", "Tropical Fruit"]) {
				const text = within(section()).getByText(label);
				expect(text.props.allowFontScaling).not.toBe(false);
				expect(text.props.numberOfLines).toBeUndefined();
			}
			expect(StyleSheet.flatten(groups()[0]?.findByType(View).props.style)).toMatchObject({
				flexWrap: "wrap",
			});
			await user.press(expander);
			expect(
				screen.queryByRole("button", { name: copy.logFlavorsMoreAccessibilityLabel }),
			).toBeNull();
			for (const family of FLAVOR_FAMILIES)
				expect(within(section()).getByText(family)).toBeTruthy();
			expect(within(section()).getByRole("header", { name: FLAVOR_FAMILIES[0] })).toBeTruthy();
			expect(announce).toHaveBeenCalledTimes(1);
			expect(announce).toHaveBeenCalledWith(copy.logFlavorsExpandedAnnouncement);
			rendered.rerender(<LogNew />);
			expect(announce).toHaveBeenCalledTimes(1);
		},
	);

	test("3.5-C07 flavors survive type selection/re-key/deselection and all established capture field changes", async () => {
		const user = userEvent.setup();
		render(<LogNew />);
		await user.press(chip("Smoke"));
		await user.press(screen.getByRole("button", { name: copy.logFlavorsMoreAccessibilityLabel }));
		await user.press(chip("Lavender"));
		const expected = expectedIds(["Smoke", "Lavender"]);
		await user.press(screen.getByRole("button", { name: "Scotch" }));
		expect(selected()).toEqual(expected);
		await user.press(
			within(screen.getByTestId("log-flow-origin-chips")).getByRole("button", { name: "Islay" }),
		);
		await user.press(screen.getByTestId("log-flow-distillery-field"));
		await user.press(screen.getByRole("button", { name: "Ardbeg" }));
		expect(screen.getByTestId("log-flow-distillery-field")).toHaveTextContent("Ardbeg");
		const expression = screen.getByTestId("log-flow-expression-input");
		await user.type(expression, "Ten");
		expect(expression.props.value).toBe("Ten");
		expect(selected()).toEqual(expected);
		await user.press(screen.getByRole("button", { name: "Bourbon" }));
		expect(selected()).toEqual(expected);
		expect(expression.props.value).toBe("");
		expect(screen.getByTestId("log-flow-distillery-field")).not.toHaveTextContent("Ardbeg");
		expect(
			within(screen.getByTestId("log-flow-origin-chips")).queryAllByRole("button", {
				selected: true,
			}),
		).toHaveLength(0);
		await user.press(screen.getByRole("button", { name: "Bourbon" }));
		expect(selected()).toEqual(expected);
		await user.press(chip("Smoke"));
		await user.press(chip("Lavender"));
		await user.press(screen.getByRole("button", { name: "Irish" }));
		await user.press(screen.getByRole("button", { name: "Irish" }));
		expect(selected()).toEqual([]);
	});

	test("3.5-I01 complete local selection journey cannot call network, navigate or add loading/scroll containers", async () => {
		const names = ["fetch", "XMLHttpRequest", "WebSocket"] as const;
		const descriptors = new Map(
			names.map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]),
		);
		const calls: string[] = [];
		try {
			for (const name of names)
				Object.defineProperty(globalThis, name, {
					configurable: true,
					writable: true,
					value: function networkForbidden() {
						calls.push(name);
						throw new Error(`Network forbidden: ${name}`);
					},
				});
			const user = userEvent.setup();
			render(<LogNew />);
			await user.press(chip("Smoke"));
			await user.press(screen.getByRole("button", { name: copy.logFlavorsMoreAccessibilityLabel }));
			await user.press(chip("Rye"));
			await user.press(screen.getByRole("button", { name: "Irish" }));
			await user.press(screen.getByRole("button", { name: "Rum" }));
			expect(selected()).toEqual(expectedIds(["Smoke", "Rye"]));
			expect(calls).toEqual([]);
			expect(__control.calls).toEqual([]);
			expect(screen.UNSAFE_getAllByType(ScrollView)).toHaveLength(1);
			expect(screen.UNSAFE_queryAllByType(Modal)).toHaveLength(0);
			expect(screen.UNSAFE_queryAllByType(ActivityIndicator)).toHaveLength(0);
		} finally {
			for (const name of names) {
				const descriptor = descriptors.get(name);
				if (descriptor) Object.defineProperty(globalThis, name, descriptor);
				else Reflect.deleteProperty(globalThis, name);
			}
		}
	});
});
