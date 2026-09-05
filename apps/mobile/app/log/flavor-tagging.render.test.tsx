import { ChipGroup } from "@forgetfuldrinker/ui-native";
import {
	FLAVOR_FAMILIES,
	FLAVOR_STARTER_10,
	FlavorLexiconSchema,
} from "@forgetfuldrinker/validation";
import { afterEach, describe, expect, jest, test } from "@jest/globals";
import { render, screen, userEvent, within } from "@testing-library/react-native";
import { ActivityIndicator, Modal, ScrollView, TextInput, View } from "react-native";

import { __control } from "../../src/__mocks__/expo-router.ts";
import corpus from "../../src/assets/data/flavor-lexicon.json";
import LogNew from "./new.tsx";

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

function expectClosedInventory(expected: typeof active) {
	expect(options().map(({ id, label }) => ({ id, label }))).toEqual(
		expected.map(({ id, label }) => ({ id, label })),
	);
	// Count every interactive control, not just labels matching the oracle.
	const buttons = within(section()).getAllByRole("button");
	const expander = within(section()).queryByRole("button", { name: "(+ more)" });
	expect(buttons).toHaveLength(expected.length + (expander ? 1 : 0));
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
		expectClosedInventory(starters);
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
		await user.press(screen.getByRole("button", { name: "(+ more)" }));
		const familyOptions = FLAVOR_FAMILIES.map((family) =>
			active.filter((tag) => tag.family === family),
		);
		expect(groups()).toHaveLength(FLAVOR_FAMILIES.length);
		expect(
			groups().map((group) => group.props.options.map((option: { id: string }) => option.id)),
		).toEqual(familyOptions.map((tags) => tags.map((tag) => tag.id)));
		for (const family of FLAVOR_FAMILIES) expect(within(section()).getByText(family)).toBeTruthy();
		expectClosedInventory(familyOptions.flat());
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
		await user.press(screen.getByRole("button", { name: "(+ more)" }));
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
		expectClosedInventory(starters);
		await user.press(screen.getByRole("button", { name: "(+ more)" }));
		expectClosedInventory(
			FLAVOR_FAMILIES.flatMap((family) => active.filter((tag) => tag.family === family)),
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
