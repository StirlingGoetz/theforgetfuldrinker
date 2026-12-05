import { colors, platformConstants } from "@forgetfuldrinker/design-tokens";
import { FLAVOR_FAMILIES, FlavorLexiconSchema } from "@forgetfuldrinker/validation";
import { afterEach, describe, expect, jest, test } from "@jest/globals";
import {
	act,
	cleanupAsync,
	fireEvent,
	render,
	screen,
	userEvent,
	within,
} from "@testing-library/react-native";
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
	copy.flavorCaskSherry,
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

afterEach(async () => {
	await cleanupAsync();
	jest.restoreAllMocks();
});

describe("visual flavor picker (shared capture/edit) — presentation census", () => {
	test("P01 [P0] fresh render: search field, six cask cards (Sherry second — 2026-11-06), seven glyph-headed family groups of every active tag in family-grouped artifact order", () => {
		renderPicker();
		// Exactly one search TextInput; no clear affordance before any query.
		expect(screen.UNSAFE_queryAllByType(TextInput)).toHaveLength(1);
		expect(search().props.accessibilityLabel).toBe(copy.flavorSearchFieldLabel);
		expect(search().props.placeholder).toBe(copy.flavorSearchPlaceholder);
		expect(search().props.maxLength).toBe(120);
		expect(screen.queryByTestId("flavor-search-clear")).toBeNull();
		// No held customs on a fresh render: the "Your flavors" group is absent.
		expect(screen.queryByTestId("flavor-custom-family-label")).toBeNull();
		// The caps cask section label + horizontally scrollable strip.
		expect(screen.getByRole("header", { name: copy.flavorCaskSectionLabel })).toBeTruthy();
		expect(screen.getByTestId("flavor-cask-strip")).toBeTruthy();
		expect(caskCards()).toHaveLength(6);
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
			`[flavor-picker] tiles=${tiles().length}/${active.length} casks=${caskCards().length}/6 families=${FLAVOR_FAMILIES.length}/7`,
		);
	});

	test("P02 [P0] tile toggles: amber fill + ✓ + selected state together; held retired-CANONICAL ids survive append/filter verbatim and never become tiles", async () => {
		// Re-pinned 2026-11-06 (spec-exhaustive-flavor-coverage): the held
		// unknown fixture carries the canonical `flavor-` shape — that class
		// never becomes a tile/choice; the free-text CUSTOM class is the
		// "Your flavors" tile arm (P08).
		const { onSelectionChange } = renderPicker(["flavor-retired-oak-1983", "flavor-vanilla"]);
		const user = userEvent.setup();
		// The held retired-canonical id never becomes a tile.
		expect(screen.queryByLabelText("flavor-retired-oak-1983")).toBeNull();
		expect(screen.queryByTestId("flavor-custom-family-label")).toBeNull();
		// Selected tile: amber fill + checkmark + accessibilityState.
		expect(tileByLabel("Vanilla")).toHaveStyle({ backgroundColor: colors.accent });
		expect(screen.getByTestId("flavor-tile-checkmark-flavor-vanilla")).toBeTruthy();
		expect(tileByLabel("Vanilla")).toHaveAccessibilityState({ selected: true });
		// Unselected tile: surface fill, no checkmark.
		expect(tileByLabel("Smoke")).toHaveStyle({ backgroundColor: colors.bgSurface });
		expect(screen.queryByTestId("flavor-tile-checkmark-flavor-smoke")).toBeNull();
		await user.press(tileByLabel("Smoke"));
		expect(onSelectionChange).toHaveBeenLastCalledWith([
			"flavor-retired-oak-1983",
			"flavor-vanilla",
			"flavor-smoke",
		]);
		await user.press(tileByLabel("Vanilla"));
		expect(onSelectionChange).toHaveBeenLastCalledWith(["flavor-retired-oak-1983"]);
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
		expect(caskCards()).toHaveLength(6);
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

	// ── custom free-text flavors (spec-exhaustive-flavor-coverage.md 2026-11-06) ──

	test('P08 [P0] held customs render as selected, removable "Your flavors" tiles — the raw id IS the tile label', async () => {
		const { onSelectionChange } = renderPicker(["flavor-vanilla", "Butterscotch sauce"]);
		const user = userEvent.setup();
		// The customs group header is present exactly once and is NOT one of
		// the seven families (distinct testID keeps the page censuses stable).
		expect(screen.getByTestId("flavor-custom-family-label")).toBeTruthy();
		expect(screen.getByRole("header", { name: copy.flavorCustomFamilyLabel })).toBeTruthy();
		// The customs glyph decorates the header and is never the sole signal.
		expect(screen.getByText(copy.flavorCustomGlyph).props.accessible).toBe(false);
		// The tile: label = the verbatim free-text id, committed selected state
		// (amber + ✓ + accessibilityState), tap removes it from the selection.
		const customTile = screen.getByTestId("flavor-tile-Butterscotch sauce");
		expect(customTile.props.accessibilityLabel).toBe("Butterscotch sauce");
		expect(customTile).toHaveAccessibilityState({ selected: true });
		expect(customTile).toHaveStyle({ backgroundColor: colors.accent });
		expect(screen.getByTestId("flavor-tile-checkmark-Butterscotch sauce")).toBeTruthy();
		await user.press(customTile);
		expect(onSelectionChange).toHaveBeenLastCalledWith(["flavor-vanilla"]);
	});

	test("P09 [P0] zero-corpus-match Add affordance: composed label, merged element, target floor, silent append (no lens report)", async () => {
		const { onSelectionChange, onCaskLensChange } = renderPicker(["flavor-smoke"]);
		const user = userEvent.setup();
		await user.type(search(), "iced barley sugar");
		// No corpus label contains the query — the no-match line and the Add
		// affordance pair up.
		expect(tiles()).toHaveLength(0);
		expect(screen.getByTestId("flavor-search-no-match")).toBeTruthy();
		const add = screen.getByTestId("flavor-search-add-custom");
		const composed = copy.flavorSearchAddTemplate.replace("{query}", () => "iced barley sugar");
		expect(add.props.accessibilityLabel).toBe(composed);
		expect(add).toHaveTextContent(composed);
		// Merged element + platform target floor (the tile/clear precedent).
		for (const child of add.findAll(
			(node) => typeof node.type === "string" && (node.type as string) === "Text",
		)) {
			expect(child.props.accessible).toBe(false);
		}
		const expectedFloor = resolveFlavorTapTarget(Platform.OS === "ios" ? "ios" : "android");
		expect(StyleSheet.flatten(add.props.style).minHeight).toBe(expectedFloor);
		await user.press(add);
		expect(onSelectionChange).toHaveBeenLastCalledWith(["flavor-smoke", "iced barley sugar"]);
		// SILENT: the cask-lens report stays the picker's only announcement
		// seam (the tile appearing IS the feedback — 2026-11-01 ruling holds).
		expect(onCaskLensChange).not.toHaveBeenCalled();
	});

	test("P10 [P1] Add guards: hidden while the corpus matches, for canonical-shaped candidates, beyond the 40-char cap, and on a lens-only miss; the 40-char boundary shows it", async () => {
		renderPicker();
		const user = userEvent.setup();
		// (a) A corpus match offers the tile, never the Add.
		await user.type(search(), "butterscotch");
		expect(tileByLabel("Butterscotch")).toBeTruthy();
		expect(screen.queryByTestId("flavor-search-add-custom")).toBeNull();
		await user.clear(search());
		// (b) A `flavor-`-shaped candidate can never become a custom id.
		await user.type(search(), "flavor-birthday-cake");
		expect(screen.getByTestId("flavor-search-no-match")).toBeTruthy();
		expect(screen.queryByTestId("flavor-search-add-custom")).toBeNull();
		await user.clear(search());
		// (c) Beyond the cap: the line stays, the Add hides (no silent trim).
		await user.type(search(), "z".repeat(45));
		expect(screen.getByTestId("flavor-search-no-match")).toBeTruthy();
		expect(screen.queryByTestId("flavor-search-add-custom")).toBeNull();
		await user.clear(search());
		// (d) Exactly at the cap the Add shows (boundary).
		await user.type(search(), "z".repeat(40));
		const add = screen.getByTestId("flavor-search-add-custom");
		expect(add.props.accessibilityLabel).toBe(
			copy.flavorSearchAddTemplate.replace("{query}", () => "z".repeat(40)),
		);
		await user.clear(search());
		// (e) A lens-only miss is not a corpus miss: clear the lens instead.
		await user.press(screen.getByRole("button", { name: copy.flavorCaskRum }));
		await user.type(search(), "vanilla");
		expect(screen.getByTestId("flavor-search-no-match")).toBeTruthy();
		expect(screen.queryByTestId("flavor-search-add-custom")).toBeNull();
	});

	test("P11 [P1] a held custom's case/whitespace variant is deduped: the Add hides and the held tile is the feedback", async () => {
		const { onSelectionChange } = renderPicker(["Iced barley sugar"]);
		const user = userEvent.setup();
		expect(screen.getByTestId("flavor-tile-Iced barley sugar")).toBeTruthy();
		await user.type(search(), "iCED   barley SUGAR");
		expect(screen.queryByTestId("flavor-search-add-custom")).toBeNull();
		await user.press(screen.getByTestId("flavor-tile-Iced barley sugar"));
		expect(onSelectionChange).toHaveBeenLastCalledWith([]);
	});
});

// Independent expected signatures; do not derive the oracle from the picker.
const COMMITTED_CASKS = [
	["ex-bourbon", copy.flavorCaskExBourbon, ["Vanilla", "Honey", "Caramel"]],
	["sherry", copy.flavorCaskSherry, ["Dried Fruit", "Walnut", "Raisin"]],
	["cab-sauvignon", copy.flavorCaskCabSauvignon, ["Red Berries", "Grapes", "Spice"]],
	["madeira", copy.flavorCaskMadeira, ["Dried Fruit", "Ginger", "Spice"]],
	["port", copy.flavorCaskPort, ["Chocolate", "Berries", "Plums"]],
	["rum", copy.flavorCaskRum, ["Dried Fruit", "Raisin", "Molasses"]],
] as const;

function ownFrames() {
	const pending = new Map<number, (time: number) => void>();
	let id = 0;
	jest.spyOn(globalThis, "requestAnimationFrame").mockImplementation((callback) => {
		pending.set(++id, callback);
		return id;
	});
	const cancel = jest.spyOn(globalThis, "cancelAnimationFrame").mockImplementation((key) => {
		if (key != null) {
			pending.delete(key);
		}
	});
	return {
		pending,
		cancel,
		flush() {
			const callbacks = [...pending.values()];
			pending.clear();
			act(() =>
				callbacks.forEach((callback) => {
					callback(0);
				}),
			);
		},
	};
}

describe("Android committed cask handoff", () => {
	test("all six committed grids register once, retain selections, and deliver captured transitions FIFO across clears and reactivation", () => {
		jest.replaceProperty(Platform, "OS", "android");
		const frames = ownFrames();
		const held = ["flavor-smoke", "Cocoa nib", "flavor-retired-oak-1983"];
		const onSelectionChange = jest.fn();
		const report = jest.fn();
		const props = { selectedValues: held, onSelectionChange, onCaskLensChange: report };
		const view = render(<FlavorPicker {...props} />);
		expect(frames.pending.size).toBe(0);
		const expected: Array<string | null> = [];
		for (const [id, label, signature] of COMMITTED_CASKS) {
			fireEvent.press(screen.getByRole("button", { name: label }));
			expect(screen.getByRole("button", { name: label })).toHaveAccessibilityState({
				selected: true,
			});
			expect(
				tiles()
					.filter((tile) => tile.props.testID !== "flavor-tile-Cocoa nib")
					.map((tile) => tile.props.accessibilityLabel),
			).toEqual(signature);
			expected.push(id);
			view.rerender(<FlavorPicker {...props} />);
			expect(report).not.toHaveBeenCalled();
		}
		fireEvent.press(screen.getByRole("button", { name: copy.flavorCaskRum }));
		expected.push(null);
		expect(tiles()).toHaveLength(active.length + 1);
		fireEvent.press(screen.getByRole("button", { name: copy.flavorCaskRum }));
		expected.push("rum");
		frames.flush();
		expect(report.mock.calls.map(([id]) => id)).toEqual(expected);
		expect(onSelectionChange).not.toHaveBeenCalled();
		frames.flush();
		expect(report).toHaveBeenCalledTimes(expected.length);
	});

	test("no handler-stack callback or registration; batched uncommitted Port is absent, committed Cabernet registers only after its grid", () => {
		jest.replaceProperty(Platform, "OS", "android");
		const frames = ownFrames();
		const { onCaskLensChange } = renderPicker();
		const pressHandler = (label: string) => {
			let node = screen.getByRole("button", { name: label });
			while (typeof node.props.onPress !== "function" && node.parent) node = node.parent;
			if (typeof node.props.onPress !== "function") throw new Error("Missing cask handler");
			return node.props.onPress;
		};
		const port = pressHandler(copy.flavorCaskPort);
		const cab = pressHandler(copy.flavorCaskCabSauvignon);
		act(() => {
			port();
			cab();
			expect(frames.pending.size).toBe(0);
			expect(onCaskLensChange).not.toHaveBeenCalled();
		});
		expect(
			screen.getByRole("button", { name: copy.flavorCaskCabSauvignon }),
		).toHaveAccessibilityState({ selected: true });
		expect(tiles().map((tile) => tile.props.accessibilityLabel)).toEqual([
			"Red Berries",
			"Grapes",
			"Spice",
		]);
		frames.flush();
		expect(onCaskLensChange.mock.calls).toEqual([["cab-sauvignon"]]);
	});

	test("real teardown removes pending callbacks and a retained canceled callback cannot speak on a fresh owner", () => {
		jest.replaceProperty(Platform, "OS", "android");
		const frames = ownFrames();
		const oldReport = jest.fn();
		const view = render(
			<FlavorPicker
				selectedValues={[]}
				onSelectionChange={jest.fn()}
				onCaskLensChange={oldReport}
			/>,
		);
		fireEvent.press(screen.getByRole("button", { name: copy.flavorCaskPort }));
		const obsolete = [...frames.pending.values()][0];
		if (obsolete === undefined) {
			throw new Error("Missing pending cask handoff callback");
		}
		view.unmount();
		expect(frames.cancel).toHaveBeenCalledTimes(1);
		expect(frames.pending.size).toBe(0);
		const { onCaskLensChange } = renderPicker();
		act(() => obsolete(0));
		expect(oldReport).not.toHaveBeenCalled();
		expect(onCaskLensChange).not.toHaveBeenCalled();
		fireEvent.press(screen.getByRole("button", { name: copy.flavorCaskPort }));
		frames.flush();
		expect(onCaskLensChange.mock.calls).toEqual([["port"]]);
	});
});
