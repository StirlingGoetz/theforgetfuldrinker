import { colors, platformConstants } from "@forgetfuldrinker/design-tokens";
import { FLAVOR_FAMILIES, FlavorLexiconSchema } from "@forgetfuldrinker/validation";
import { afterEach, describe, expect, jest, test } from "@jest/globals";
import { fireEvent, render, screen, userEvent, within } from "@testing-library/react-native";
import { Platform, StyleSheet, TextInput } from "react-native";

import corpus from "../assets/data/flavor-lexicon.json";
import { strings as copy } from "../strings/en.ts";
import { FlavorPicker, resolveFlavorTapTarget } from "./flavor-picker.tsx";

// Cask-complete flavors + visual flavor finder (2026-10-31) — the redesign-core
// render suite for the SHARED page-local picker. Mounted directly (no route,
// no store): the picker is props-driven (`selectedValues`/`onSelectionChange`
// mirroring the ChipGroup contract) so the capture/edit wiring censuses live in
// the page suites (flavor-tagging / edit-part2), while THIS suite pins the
// picker's own presentation contract: section anatomy, accessibility roles,
// merged elements, 44pt/48dp targets, the announcement REPORTING seam (the
// composed utterance itself is the pages'), and the search/lens state machine.

jest.setTimeout(15000);

// Independent oracle: never import the production flavor adapter into this suite.
const active = FlavorLexiconSchema.parse(corpus).tags.filter((tag) => !tag.retired);
const familyGroupedLabels = FLAVOR_FAMILIES.flatMap((family) =>
	active.filter((tag) => tag.family === family),
);
const CASK_LABELS = [
	copy.flavorCaskExBourbon,
	copy.flavorCaskCabSauvignon,
	copy.flavorCaskMadeira,
	copy.flavorCaskPort,
	copy.flavorCaskRum,
] as const;

function renderPicker(selectedValues: string[] = []) {
	const onSelectionChange = jest.fn();
	const onCaskLensChange = jest.fn();
	render(
		<FlavorPicker
			testID="picker-under-test"
			selectedValues={selectedValues}
			onSelectionChange={onSelectionChange}
			onCaskLensChange={onCaskLensChange}
		/>,
	);
	return { onSelectionChange, onCaskLensChange };
}

const tiles = () =>
	screen
		.getAllByRole("button")
		.filter(
			(button) =>
				typeof button.props.testID === "string" && button.props.testID.startsWith("flavor-tile-"),
		);
const caskCards = () => CASK_LABELS.map((label) => screen.getByRole("button", { name: label }));
const tileByLabel = (label: string) => screen.getByRole("button", { name: label });
const search = () => screen.getByTestId("flavor-search-field");

afterEach(() => {
	jest.restoreAllMocks();
});

describe("visual flavor picker (shared capture/edit) — presentation census", () => {
	test("P01 [P0] fresh render: search field, five cask cards, seven glyph-headed family groups of every active tag in family-grouped artifact order", () => {
		renderPicker();
		// Exactly one search TextInput; no clear affordance before any query.
		expect(screen.UNSAFE_queryAllByType(TextInput)).toHaveLength(1);
		expect(search().props.accessibilityLabel).toBe(copy.flavorSearchFieldLabel);
		expect(search().props.placeholder).toBe(copy.flavorSearchPlaceholder);
		expect(search().props.maxLength).toBe(120);
		expect(screen.queryByTestId("flavor-search-clear")).toBeNull();
		// The caps cask section label + horizontally scrollable strip.
		expect(screen.getByRole("header", { name: copy.flavorCaskSectionLabel })).toBeTruthy();
		expect(screen.getByTestId("flavor-cask-strip")).toBeTruthy();
		expect(caskCards()).toHaveLength(5);
		for (const [index, card] of caskCards().entries()) {
			expect(card.props.accessibilityLabel).toBe(CASK_LABELS[index]);
			expect(card.props.accessibilityState).toEqual({ selected: false });
		}
		// Seven family groups (glyph + family-name header), every active tag
		// exactly once, in family-grouped artifact order.
		for (const family of FLAVOR_FAMILIES) {
			expect(screen.getByRole("header", { name: family })).toBeTruthy();
		}
		expect(tiles().map((node) => node.props.accessibilityLabel)).toEqual(
			familyGroupedLabels.map(({ label }) => label),
		);
		console.log(
			`[flavor-picker] tiles=${tiles().length}/${active.length} casks=${caskCards().length}/5 families=${FLAVOR_FAMILIES.length}/7`,
		);
	});

	test("P02 [P0] tile toggles: amber fill + ✓ + selected state together; held unknown/retired ids survive append/filter verbatim", async () => {
		const { onSelectionChange } = renderPicker(["retired-oak-1983", "flavor-vanilla"]);
		const user = userEvent.setup();
		// The held retired id never becomes a tile.
		expect(screen.queryByLabelText("retired-oak-1983")).toBeNull();
		// Selected tile: amber fill + checkmark + accessibilityState.
		expect(tileByLabel("Vanilla")).toHaveStyle({ backgroundColor: colors.accent });
		expect(screen.getByTestId("flavor-tile-checkmark-flavor-vanilla")).toBeTruthy();
		expect(tileByLabel("Vanilla")).toHaveAccessibilityState({ selected: true });
		// Unselected tile: surface fill, no checkmark.
		expect(tileByLabel("Smoke")).toHaveStyle({ backgroundColor: colors.bgSurface });
		expect(screen.queryByTestId("flavor-tile-checkmark-flavor-smoke")).toBeNull();
		await user.press(tileByLabel("Smoke"));
		expect(onSelectionChange).toHaveBeenLastCalledWith([
			"retired-oak-1983",
			"flavor-vanilla",
			"flavor-smoke",
		]);
		await user.press(tileByLabel("Vanilla"));
		expect(onSelectionChange).toHaveBeenLastCalledWith(["retired-oak-1983"]);
	});

	test("P03 [P0] cask lens: activation reports the cask id and swaps the grid to exactly the signature tiles; re-tap reports null and returns all seven families; selections ride the caller's props untouched", async () => {
		const { onCaskLensChange } = renderPicker(["flavor-raisin"]);
		const user = userEvent.setup();
		// Raisin is pre-selected (held) and visible in the Fruit family.
		expect(tileByLabel("Raisin")).toHaveAccessibilityState({ selected: true });
		await user.press(screen.getByRole("button", { name: copy.flavorCaskRum }));
		expect(onCaskLensChange).toHaveBeenLastCalledWith("rum");
		expect(tiles().map((node) => node.props.accessibilityLabel)).toEqual([
			"Dried Fruit",
			"Raisin",
			"Molasses",
		]);
		expect(screen.getByRole("button", { name: copy.flavorCaskRum })).toHaveAccessibilityState({
			selected: true,
		});
		// Re-tap: the lens clears, all families return, the held selection is
		// exactly what the caller passed (the picker never mutates it).
		await user.press(screen.getByRole("button", { name: copy.flavorCaskRum }));
		expect(onCaskLensChange).toHaveBeenLastCalledWith(null);
		expect(tiles()).toHaveLength(active.length);
		for (const family of FLAVOR_FAMILIES) {
			expect(screen.getByRole("header", { name: family })).toBeTruthy();
		}
		expect(tileByLabel("Raisin")).toHaveAccessibilityState({ selected: true });
	});

	test("P04 [P1] search narrows in memory (normalization both sides), hides empty families, renders the frozen no-match line, and the clear affordance restores the full grid", async () => {
		renderPicker();
		const user = userEvent.setup();
		await user.type(search(), "GRAPES");
		expect(tiles().map((node) => node.props.accessibilityLabel)).toEqual(["Grapes"]);
		expect(screen.queryByRole("header", { name: "Sweet" })).toBeNull();
		await user.clear(search());
		await user.type(search(), "zzz");
		expect(tiles()).toHaveLength(0);
		expect(screen.getByTestId("flavor-search-no-match")).toHaveTextContent(
			copy.flavorSearchNoMatch,
		);
		// The lens cards remain live while the grid is empty (state retained).
		expect(caskCards()).toHaveLength(5);
		await user.press(screen.getByTestId("flavor-search-clear"));
		expect(tiles()).toHaveLength(active.length);
		expect(screen.queryByTestId("flavor-search-no-match")).toBeNull();
		expect(screen.queryByTestId("flavor-search-clear")).toBeNull();
	});

	test("P05 [P0] merged elements: cask cards and tiles expose ONE accessible name each — glyph/label/signature children are accessible={false} and never separately traversable", () => {
		renderPicker(["flavor-smoke"]);
		// Cask card: the host is the only accessible element; its glyph, name,
		// and signature children carry accessible={false}.
		const rum = screen.getByRole("button", { name: copy.flavorCaskRum });
		for (const child of rum.findAll(
			(node) => typeof node.type === "string" && (node.type as string) === "Text",
		)) {
			expect(child.props.accessible).toBe(false);
		}
		// Tile: the visible label is the accessible name; the selected ✓ is a
		// decorative child (never the sole signal — color/✓/state agree).
		const smoke = screen.getByRole("button", { name: "Smoke" });
		const smokeTexts = smoke.findAll(
			(node) => typeof node.type === "string" && (node.type as string) === "Text",
		);
		for (const child of smokeTexts) {
			expect(child.props.accessible).toBe(false);
		}
		// Family glyph: decorative — it renders as the sibling Text inside the
		// family header row (the SectionLabel carries the header role + name).
		const glyph = screen.getByText(copy.flavorFamilyGlyphSweet);
		expect(glyph.props.accessible).toBe(false);
		// The search clear glyph renders only with a query and stays decorative.
		fireEvent.changeText(search(), "grape");
		const clear = screen.getByTestId("flavor-search-clear");
		const clearGlyph = within(clear).getByText(copy.flavorSearchClearGlyph);
		expect(clearGlyph.props.accessible).toBe(false);
	});

	test.each([
		{ platform: "ios", target: 44 },
		{ platform: "android", target: 48 },
	] as const)(
		"P06 %s every interactive control meets the platform tap-target floor",
		({ platform, target }) => {
			jest.replaceProperty(Platform, "OS", platform);
			renderPicker();
			const flat = (style: unknown) => StyleSheet.flatten(style) as Record<string, unknown>;
			for (const node of tiles()) {
				expect(flat(node.props.style).minHeight).toBe(target);
			}
			for (const node of caskCards()) {
				expect(flat(node.props.style).minHeight).toBe(target);
			}
			expect(flat(search().props.style).minHeight).toBe(target);
			expect(resolveFlavorTapTarget(platform)).toBe(
				platformConstants.tapTarget[platform === "ios" ? "minPt" : "minDp"],
			);
			jest.restoreAllMocks();
		},
	);

	test("P07 [P1] the lens swap composes with search: narrowing applies to the signature corpus and the no-match line holds while the lens is active", async () => {
		renderPicker();
		const user = userEvent.setup();
		await user.press(screen.getByRole("button", { name: copy.flavorCaskRum }));
		await user.type(search(), "rais");
		expect(tiles().map((node) => node.props.accessibilityLabel)).toEqual(["Raisin"]);
		await user.clear(search());
		await user.type(search(), "vanilla");
		expect(tiles()).toHaveLength(0);
		expect(screen.getByTestId("flavor-search-no-match")).toBeTruthy();
		// Clearing the lens restores the full family grid (search still active).
		await user.press(screen.getByRole("button", { name: copy.flavorCaskRum }));
		expect(tiles().map((node) => node.props.accessibilityLabel)).toEqual(["Vanilla"]);
		expect(screen.queryByTestId("flavor-search-no-match")).toBeNull();
	});
});
