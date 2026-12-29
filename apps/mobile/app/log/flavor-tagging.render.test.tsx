import { colors, platformConstants } from "@forgetfuldrinker/design-tokens";
import {
	FLAVOR_FAMILIES,
	FLAVOR_STARTER_10,
	FlavorLexiconSchema,
} from "@forgetfuldrinker/validation";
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
import { announcementGapFor } from "../../src/log/announcement-serializer.ts";
import { FlavorPicker } from "../../src/log/flavor-picker.tsx";
import { strings as copy } from "../../src/strings/en.ts";
import LogNew from "./new.tsx";

// Heavy composed suites mount the full /log/new screen; the 5,000 ms default
// timed out under post-merge load on byte-identical trees (story 3.8 close).
jest.setTimeout(15000);

// Sanctioned re-pin (cask-complete flavors + visual flavor finder, 2026-10-31):
// the starter-only view and its "(+ more)" expander are RETIRED — capture
// renders the full visual picker (search field, cask lens strip, seven
// glyph-headed family groups of 2-col tiles). Every arm's intent below is
// preserved: the closed-lexicon inventory, cross-family toggling, the amber
// commitment treatment, platform tap targets, type-re-key independence, and
// the offline/no-navigation boundaries. The expander census is replaced by
// never-render oracles (tombstoned cells) and the NEW lens/search boundaries
// (announcement-once, instant in-memory filtering, frozen no-match line).

// Independent oracle: never import the production flavor adapter into this suite.
const active = FlavorLexiconSchema.parse(corpus).tags.filter((tag) => !tag.retired);
const starters = FLAVOR_STARTER_10.map((label) => {
	const tag = active.find((candidate) => candidate.label === label);
	if (!tag) throw new Error(`Missing canonical starter fixture: ${label}`);
	return tag;
});
const section = () => screen.getByTestId("log-flow-flavors");
const pickerProps = (): { selectedValues: string[] } =>
	(
		within(section()).UNSAFE_getByType(FlavorPicker as never) as unknown as {
			props: { selectedValues: string[] };
		}
	).props;
const selected = (): string[] => [...pickerProps().selectedValues].sort();
const tile = (label: string) => within(section()).getByRole("button", { name: label });
const expectedIds = (labels: string[]) =>
	active
		.filter((tag) => labels.includes(tag.label))
		.map((tag) => tag.id)
		.sort();
// The picker's OWN buttons (tiles + cask cards + conditional search clear) are
// selected through the ChipGroup double's recorded options — the oracle for
// the emitted IDs rides the page's selectedFlavors state as before.
const caskButtons = () =>
	within(section())
		.getAllByRole("button")
		.filter((button) =>
			[
				copy.flavorCaskExBourbon,
				copy.flavorCaskSherry,
				copy.flavorCaskCabSauvignon,
				copy.flavorCaskMadeira,
				copy.flavorCaskPort,
				copy.flavorCaskRum,
			].includes(button.props.accessibilityLabel),
		);
const visibleTiles = () =>
	within(section())
		.getAllByRole("button")
		.filter(
			(button) =>
				typeof button.props.testID === "string" && button.props.testID.startsWith("flavor-tile-"),
		);

/** The full inventory: every expected tile exactly once in
 * family-grouped artifact order, six cask cards (Sherry second — 2026-11-06),
 * exactly ONE search TextInput (a filter — never a flavor-entry control),
 * zero expanders. */
function expectOpenInventory(expected: typeof active) {
	const familyGrouped = FLAVOR_FAMILIES.flatMap((family) =>
		expected.filter((tag) => tag.family === family),
	);
	expect(visibleTiles().map((node) => node.props.accessibilityLabel)).toEqual(
		familyGrouped.map(({ label }) => label),
	);
	expect(caskButtons()).toHaveLength(6);
	// Count every interactive control, not just labels matching the oracle.
	const buttons = within(screen.getByTestId("log-flow-flavor-chips")).getAllByRole("button");
	expect(buttons).toHaveLength(expected.length + 6);
	// The expander is RETIRED: the tombstoned cells never render.
	expect(
		within(section()).queryAllByRole("button", { name: copy.logFlavorsMoreAccessibilityLabel }),
	).toHaveLength(0);
	expect(within(section()).queryByText(copy.logFlavorsMore)).toBeNull();
	// Exactly ONE TextInput — the search field (a filter, never a flavor-entry
	// control; it emits no selection id).
	expect(within(section()).UNSAFE_queryAllByType(TextInput)).toHaveLength(1);
	for (const family of FLAVOR_FAMILIES) {
		expect(within(section()).getByRole("header", { name: family })).toBeTruthy();
	}
}

afterEach(async () => {
	await cleanupAsync();
	jest.restoreAllMocks();
	__control.reset();
});

describe("Story 3.5 closed-lexicon flavor acceptance (full visual picker)", () => {
	test("3.5-C01 [P1] fresh form renders every active tag in the full seven-family grid after Origin and accepts a tap without type", async () => {
		const user = userEvent.setup();
		render(<LogNew />);
		await userEvent.setup().press(screen.getByTestId("journal-browse-palate"));
		expect(screen.queryByText("Tasting notes")).not.toBeNull();
		const scroll = screen.getByTestId("log-flow-scroll");
		expect(within(scroll).getByTestId("log-flow-flavors")).toBe(section());
		const sections = within(scroll)
			.UNSAFE_getAllByType(View)
			.map((node) => node.props.testID);
		expect(sections.indexOf("log-flow-flavors")).toBeGreaterThan(
			sections.indexOf("log-flow-origin-section"),
		);
		const familyOptions = FLAVOR_FAMILIES.map((family) =>
			active.filter((tag) => tag.family === family),
		);
		// Every family group renders exactly its own tags in artifact order.
		expect(visibleTiles().map((node) => node.props.accessibilityLabel)).toEqual(
			familyOptions.flat().map(({ label }) => label),
		);
		expectOpenInventory(active);
		expect(screen.getByTestId("log-flow-flavor-chips")).toBeTruthy();
		for (const tag of starters) {
			expect(tile(tag.label)).toHaveAccessibilityState({ selected: false });
			expect(tile(tag.label)).toBeEnabled();
		}
		await user.press(tile("Smoke"));
		expect(tile("Smoke")).toHaveAccessibilityState({ selected: true });
		expect(selected()).toEqual(expectedIds(["Smoke"]));
	});

	test("3.5-C02 [P1] the full grid opens in one tap: seven ordered families with each active tag once, zero modal/loading chrome, zero navigation", async () => {
		const user = userEvent.setup();
		render(<LogNew />);
		await userEvent.setup().press(screen.getByTestId("journal-browse-palate"));
		expectOpenInventory(active);
		expect(selected()).toEqual([]);
		// The page's sole VERTICAL scroll is unchanged; the picker's cask strip
		// is a horizontal carousel inside it (never a second page scroll).
		const scrollViews = screen.UNSAFE_getAllByType(ScrollView) as unknown as Array<{
			props: { horizontal?: boolean };
		}>;
		expect(scrollViews.filter((node) => node.props.horizontal !== true)).toHaveLength(1);
		expect(screen.UNSAFE_queryAllByType(Modal)).toHaveLength(0);
		expect(screen.UNSAFE_queryAllByType(ActivityIndicator)).toHaveLength(0);
		expect(__control.calls).toEqual([]);
		// A tile tap works immediately — no expansion gesture exists to perform.
		await user.press(tile("Lavender"));
		expect(selected()).toEqual(expectedIds(["Lavender"]));
	});

	test("3.5-C03 [P0] populated cross-family toggles remove only their own ID", async () => {
		const user = userEvent.setup();
		render(<LogNew />);
		await userEvent.setup().press(screen.getByTestId("journal-browse-palate"));
		await user.press(tile("Smoke"));
		await user.press(tile("Honey"));
		expect(selected()).toEqual(expectedIds(["Smoke", "Honey"]));
		await user.press(tile("Lavender"));
		await user.press(tile("Rye"));
		await user.press(tile("Honey"));
		expect(selected()).toEqual(expectedIds(["Smoke", "Lavender", "Rye"]));
		for (const label of ["Smoke", "Lavender", "Rye"])
			expect(tile(label)).toHaveAccessibilityState({ selected: true });
		await user.press(tile("Lavender"));
		expect(selected()).toEqual(expectedIds(["Smoke", "Rye"]));
		await user.press(tile("Lavender"));
		expect(selected()).toEqual(expectedIds(["Smoke", "Lavender", "Rye"]));
	});

	test("3.5-C08 [P0] the complete real selection path emits only active artifact IDs — the search field filters but never creates a selection", async () => {
		const user = userEvent.setup();
		render(<LogNew />);
		await userEvent.setup().press(screen.getByTestId("journal-browse-palate"));
		expect(screen.queryByTestId("log-flow-flavors")).not.toBeNull();
		expectOpenInventory(active);
		const accumulated: string[] = [];
		for (const tag of active) {
			await user.press(tile(tag.label));
			accumulated.push(tag.id);
			expect(selected()).toEqual([...accumulated].sort());
			expect(tile(tag.label)).toHaveAccessibilityState({ selected: true });
		}
		expect(selected()).toHaveLength(active.length);
		await user.press(tile("Honey"));
		expect(selected()).toEqual(
			active
				.filter((tag) => tag.label !== "Honey")
				.map((tag) => tag.id)
				.sort(),
		);
	});
});

describe("Story 3.5 commitment, independence and offline boundaries", () => {
	test("3.5-C05 amber, checkmark and selected state toggle together on the real tile", async () => {
		const user = userEvent.setup();
		render(<LogNew />);
		await userEvent.setup().press(screen.getByTestId("journal-browse-palate"));
		const id = starters.find((tag) => tag.label === "Smoke")?.id;
		expect(tile("Smoke")).toHaveStyle({ backgroundColor: colors.bgSurface });
		expect(screen.queryByTestId(`flavor-tile-checkmark-${id}`)).toBeNull();
		await user.press(tile("Smoke"));
		expect(tile("Smoke")).toHaveStyle({ backgroundColor: colors.accent });
		expect(tile("Smoke")).toHaveAccessibilityState({ selected: true });
		expect(screen.getByTestId(`flavor-tile-checkmark-${id}`)).toHaveTextContent("✓");
		await user.press(tile("Smoke"));
		expect(tile("Smoke")).toHaveStyle({ backgroundColor: colors.bgSurface });
		expect(tile("Smoke")).toHaveAccessibilityState({ selected: false });
		expect(screen.queryByTestId(`flavor-tile-checkmark-${id}`)).toBeNull();
	});

	test.each([
		{ platform: "ios", target: 44 },
		{ platform: "android", target: 48 },
	] as const)(
		"3.5-C06 %s tile and cask-card tap targets, label scaling (expander retired)",
		async ({ platform, target }) => {
			jest.replaceProperty(Platform, "OS", platform);
			render(<LogNew />);
			await userEvent.setup().press(screen.getByTestId("journal-browse-palate"));
			// Every tile meets the platform floor on BOTH axes (NFR-12); the
			// retired expander's target pin transfers to the tiles + cask cards.
			for (const node of visibleTiles()) {
				const style = StyleSheet.flatten(node.props.style);
				expect(style.minHeight).toBe(target);
			}
			for (const node of caskButtons()) {
				const style = StyleSheet.flatten(node.props.style);
				expect(style.minHeight).toBe(target);
			}
			// Labels scale: no forced line clamps on tile or cask-card text.
			for (const label of ["Apple & Pear", "Tropical Fruit", copy.flavorCaskCabSauvignon]) {
				const text = within(section()).getByText(label);
				expect(text.props.allowFontScaling).not.toBe(false);
				expect(text.props.numberOfLines).toBeUndefined();
			}
			// The platform floor token resolves as pinned.
			expect(platformConstants.tapTarget[platform === "ios" ? "minPt" : "minDp"]).toBe(target);
			jest.restoreAllMocks();
		},
	);

	test("3.5-C07 flavors survive type selection/re-key/deselection and all established capture field changes", async () => {
		const user = userEvent.setup();
		render(<LogNew />);
		await userEvent.setup().press(screen.getByTestId("journal-browse-palate"));
		await user.press(tile("Smoke"));
		await user.press(tile("Lavender"));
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
		await user.press(tile("Smoke"));
		await user.press(tile("Lavender"));
		await user.press(screen.getByRole("button", { name: "Irish" }));
		await user.press(screen.getByRole("button", { name: "Irish" }));
		expect(selected()).toEqual([]);
	});

	test("3.5-C09 [P0] the cask lens swaps the grid to exactly the cask's signature tiles, announces ONCE on activation, and retains selections across lens clears", async () => {
		// Fake timers: the cask→cask utterance below is the serializer's queued
		// second message (the house inter-utterance gap) — drained explicitly.
		jest.useFakeTimers();
		try {
			const announce = jest
				.spyOn(AccessibilityInfo, "announceForAccessibility")
				.mockImplementation(() => {});
			announce.mockClear();
			const user = userEvent.setup();
			const first = render(<LogNew />);
			await userEvent.setup().press(screen.getByTestId("journal-browse-palate"));
			await user.press(tile("Smoke"));
			// Lens activation: the grid swaps to exactly the Rum signature tiles.
			await user.press(screen.getByRole("button", { name: copy.flavorCaskRum }));
			expect(visibleTiles().map((node) => node.props.accessibilityLabel)).toEqual([
				"Dried Fruit",
				"Raisin",
				"Molasses",
			]);
			expect(announce).toHaveBeenCalledTimes(1);
			expect(announce).toHaveBeenCalledWith(
				copy.flavorCaskLensAnnouncementTemplate
					.replace("{cask}", () => copy.flavorCaskRum)
					.replace("{flavors}", () => "Dried Fruit, Raisin, Molasses"),
			);
			// Selections survive the swap; a signature tile toggles inside the lens.
			expect(selected()).toEqual(expectedIds(["Smoke"]));
			await user.press(tile("Raisin"));
			expect(selected()).toEqual(expectedIds(["Smoke", "Raisin"]));
			expect(tile("Raisin")).toHaveAccessibilityState({ selected: true });
			// Tile taps never announce; lens clears never announce.
			announce.mockClear();
			// Re-tap the active card: the lens clears, all seven families return,
			// selections retained — still exactly ZERO further utterances.
			await user.press(screen.getByRole("button", { name: copy.flavorCaskRum }));
			expect(visibleTiles().length).toBe(active.length);
			for (const family of FLAVOR_FAMILIES)
				expect(within(section()).getByRole("header", { name: family })).toBeTruthy();
			expect(selected()).toEqual(expectedIds(["Smoke", "Raisin"]));
			expect(announce).toHaveBeenCalledTimes(0);
			// The cask→cask proof rides a FRESH mount (the handler is per-mount
			// page state, the ref reset with it): Port first, then Cabernet
			// Sauvignon — EVERY activation commit announces exactly once.
			first.unmount();
			announce.mockClear();
			render(<LogNew />);
			await userEvent.setup().press(screen.getByTestId("journal-browse-palate"));
			const portMessage = copy.flavorCaskLensAnnouncementTemplate
				.replace("{cask}", () => copy.flavorCaskPort)
				.replace("{flavors}", () => "Chocolate, Berries, Plums");
			const cabMessage = copy.flavorCaskLensAnnouncementTemplate
				.replace("{cask}", () => copy.flavorCaskCabSauvignon)
				.replace("{flavors}", () => "Red Berries, Grapes, Spice");
			await user.press(screen.getByRole("button", { name: copy.flavorCaskPort }));
			// Port's signature order is the owner's stated list (Chocolate, Berries,
			// Plums) — the 2026-11-01 audit re-pin.
			expect(visibleTiles().map((node) => node.props.accessibilityLabel)).toEqual([
				"Chocolate",
				"Berries",
				"Plums",
			]);
			expect(announce).toHaveBeenCalledTimes(1);
			expect(announce).toHaveBeenCalledWith(portMessage);
			// The corrected cab-sauvignon signature rides the real page too (the
			// 2026-11-01 audit: Red Berries · Grapes · Spice, the owner's list).
			await user.press(screen.getByRole("button", { name: copy.flavorCaskCabSauvignon }));
			expect(visibleTiles().map((node) => node.props.accessibilityLabel)).toEqual([
				"Red Berries",
				"Grapes",
				"Spice",
			]);
			// A cask→cask switch announces too (the 2026-11-01 audit): the queued
			// second utterance rides the serializer's house gap — drain it.
			jest.advanceTimersByTime(announcementGapFor(portMessage) + announcementGapFor(cabMessage));
			expect(announce).toHaveBeenCalledTimes(2);
			expect(announce).toHaveBeenNthCalledWith(2, cabMessage);
		} finally {
			jest.useRealTimers();
		}
	});

	test("Android C09 committed casks: all six exact phrases FIFO, silent clear/repeat bookkeeping and true page teardown", async () => {
		jest.replaceProperty(Platform, "OS", "android");
		jest.useFakeTimers();
		let frame: ((time: number) => void) | undefined;
		jest.spyOn(globalThis, "requestAnimationFrame").mockImplementation((callback) => {
			frame = callback;
			return 1;
		});
		jest.spyOn(globalThis, "cancelAnimationFrame").mockImplementation(() => {
			frame = undefined;
		});
		const flushFrame = () =>
			act(() => {
				const callback = frame;
				frame = undefined;
				callback?.(0);
			});
		const announce = jest
			.spyOn(AccessibilityInfo, "announceForAccessibility")
			.mockImplementation(() => {});
		announce.mockClear();
		try {
			const view = render(<LogNew />);
			await userEvent.setup().press(screen.getByTestId("journal-browse-palate"));
			const signatures = [
				[copy.flavorCaskExBourbon, "Vanilla, Honey, Caramel"],
				[copy.flavorCaskSherry, "Dried Fruit, Walnut, Raisin"],
				[copy.flavorCaskMadeira, "Dried Fruit, Ginger, Spice"],
				[copy.flavorCaskRum, "Dried Fruit, Raisin, Molasses"],
				[copy.flavorCaskPort, "Chocolate, Berries, Plums"],
				[copy.flavorCaskCabSauvignon, "Red Berries, Grapes, Spice"],
			] as const;
			const messages = signatures.map(([label, signature]) =>
				copy.flavorCaskLensAnnouncementTemplate
					.replace("{cask}", () => label)
					.replace("{flavors}", () => signature),
			);
			expect(announce).not.toHaveBeenCalled();
			for (const [label] of signatures) {
				fireEvent.press(screen.getByRole("button", { name: label }));
				expect(screen.getByRole("button", { name: label })).toHaveAccessibilityState({
					selected: true,
				});
				expect(announce).not.toHaveBeenCalled();
			}
			// Clear then reactivate before the handoff: clear adds no speech and
			// must reset page bookkeeping so the repeated Cabernet activation survives.
			fireEvent.press(screen.getByRole("button", { name: copy.flavorCaskCabSauvignon }));
			fireEvent.press(screen.getByRole("button", { name: copy.flavorCaskCabSauvignon }));
			view.rerender(<LogNew />);
			flushFrame();
			const repeatedMessage = messages[5];
			if (repeatedMessage === undefined) {
				throw new Error("Missing Cabernet announcement fixture");
			}
			const expected = [...messages, repeatedMessage];
			act(() =>
				jest.advanceTimersByTime(
					expected.reduce((sum, message) => sum + announcementGapFor(message), 0),
				),
			);
			expect(announce.mock.calls).toEqual(expected.map((message) => [message]));
			// A message queued in the page serializer is canceled on departure.
			fireEvent.press(screen.getByRole("button", { name: copy.flavorCaskPort }));
			flushFrame();
			fireEvent.press(screen.getByRole("button", { name: copy.flavorCaskSherry }));
			flushFrame();
			const delivered = announce.mock.calls.map(([message]) => message);
			view.unmount();
			act(() => jest.runAllTimers());
			expect(announce.mock.calls.map(([message]) => message)).toEqual(delivered);
		} finally {
			await cleanupAsync();
			frame = undefined;
			jest.clearAllTimers();
			jest.useRealTimers();
		}
	});

	test("3.5-C10 [P1] flavor search filters instantly in memory; zero matches render the frozen line; clear restores the full grid", async () => {
		const announce = jest
			.spyOn(AccessibilityInfo, "announceForAccessibility")
			.mockImplementation(() => {});
		announce.mockClear();
		const user = userEvent.setup();
		render(<LogNew />);
		await userEvent.setup().press(screen.getByTestId("journal-browse-palate"));
		const search = within(section()).getByTestId("flavor-search-field");
		expect(search.props.accessibilityLabel).toBe(copy.flavorSearchFieldLabel);
		expect(search.props.placeholder).toBe(copy.flavorSearchPlaceholder);
		expect(search.props.maxLength).toBe(120);
		// No clear affordance before any query.
		expect(within(section()).queryByTestId("flavor-search-clear")).toBeNull();
		await user.type(search, "GRAPES");
		expect(visibleTiles().map((node) => node.props.accessibilityLabel)).toEqual(["Grapes"]);
		// Empty families hide; the lens state is untouched; nothing announces.
		// (2026-11-01 audit re-pin: Grapes lives in Fruit — the surviving
		// family header is Fruit, not Spice & Herbal.)
		expect(announce).not.toHaveBeenCalled();
		expect(within(section()).getAllByRole("header", { name: "Fruit" })).toHaveLength(1);
		expect(within(section()).queryByRole("header", { name: "Spice & Herbal" })).toBeNull();
		// Zero matches: the single frozen muted line; selections retained.
		await user.clear(search);
		await user.type(search, "zzz");
		expect(visibleTiles()).toHaveLength(0);
		expect(within(section()).getByTestId("flavor-search-no-match")).toHaveTextContent(
			copy.flavorSearchNoMatch,
		);
		expect(announce).not.toHaveBeenCalled();
		// The clear affordance restores the full grid.
		await user.press(within(section()).getByTestId("flavor-search-clear"));
		expect(visibleTiles()).toHaveLength(active.length);
		expect(within(section()).queryByTestId("flavor-search-no-match")).toBeNull();
		expect(announce).not.toHaveBeenCalled();
	});

	// 2026-11-01 party-review amendment (founder-adopted finding; deferred-work
	// ledger): with the flavor search keyboard OPEN, a tile tap used to be
	// swallowed by the RN default (`never`) — the first tap only dismissed the
	// keyboard and nothing was selected. The page's sole vertical scroll must
	// carry `keyboardShouldPersistTaps="handled"` so the pressed control gets
	// the tap immediately (the picker's own cask strip already rode this seam,
	// and the distillery-sheet device fix set the precedent).
	test("3.5-C11 [P1] the sole vertical page scroll carries keyboardShouldPersistTaps=handled — a tile tap with the search keyboard open lands (2026-11-01 party finding)", async () => {
		render(<LogNew />);
		await userEvent.setup().press(screen.getByTestId("journal-browse-palate"));
		const verticalScrolls = (
			screen.UNSAFE_getAllByType(ScrollView) as unknown as Array<{
				props: { horizontal?: boolean; keyboardShouldPersistTaps?: unknown };
			}>
		).filter((node) => node.props.horizontal !== true);
		expect(verticalScrolls).toHaveLength(1);
		expect(verticalScrolls[0]?.props.keyboardShouldPersistTaps).toBe("handled");
		// The picker's horizontal cask strip keeps its own handled seam too.
		const horizontalScrolls = (
			screen.UNSAFE_getAllByType(ScrollView) as unknown as Array<{
				props: { horizontal?: boolean; keyboardShouldPersistTaps?: unknown };
			}>
		).filter((node) => node.props.horizontal === true);
		expect(horizontalScrolls).toHaveLength(1);
		expect(horizontalScrolls[0]?.props.keyboardShouldPersistTaps).toBe("handled");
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
			await userEvent.setup().press(screen.getByTestId("journal-browse-palate"));
			await user.press(tile("Smoke"));
			await user.press(tile("Rye"));
			await user.press(screen.getByRole("button", { name: "Irish" }));
			await user.press(screen.getByRole("button", { name: "Rum" }));
			expect(selected()).toEqual(expectedIds(["Smoke", "Rye"]));
			// The lens + search journey stays local too.
			await user.press(screen.getByRole("button", { name: copy.flavorCaskRum }));
			await user.press(tile("Molasses"));
			expect(selected()).toEqual(expectedIds(["Smoke", "Rye", "Molasses"]));
			expect(calls).toEqual([]);
			expect(__control.calls).toEqual([]);
			const scrollViews = screen.UNSAFE_getAllByType(ScrollView) as unknown as Array<{
				props: { horizontal?: boolean };
			}>;
			expect(scrollViews.filter((node) => node.props.horizontal !== true)).toHaveLength(1);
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

	test("3.5-C12 [P0] custom free-text flavors (2026-11-06): a zero-match search adds the collapsed id to the PAGE's selection, silently, and the custom renders as a removable tile", async () => {
		const announce = jest
			.spyOn(AccessibilityInfo, "announceForAccessibility")
			.mockImplementation(() => {});
		announce.mockClear();
		const user = userEvent.setup();
		render(<LogNew />);
		await userEvent.setup().press(screen.getByTestId("journal-browse-palate"));
		const search = within(section()).getByTestId("flavor-search-field");
		await user.type(search, "  iced   barley sugar ");
		// No corpus label contains the query — the zero-match line pairs with
		// the Add affordance (the input still never emits a selection itself).
		expect(within(section()).getByTestId("flavor-search-no-match")).toHaveTextContent(
			copy.flavorSearchNoMatch,
		);
		const add = within(section()).getByTestId("flavor-search-add-custom");
		expect(add).toHaveTextContent(
			copy.flavorSearchAddTemplate.replace("{query}", () => "iced barley sugar"),
		);
		await user.press(add);
		expect(selected()).toEqual(["iced barley sugar"]);
		// SILENT: the add never announces (the one composed utterance on the
		// picker stays the cask-lens activation — 2026-11-01 ruling holds).
		expect(announce).not.toHaveBeenCalled();
		// The custom renders as a committed "Your flavors" tile and a re-tap
		// removes it from the page's selection.
		const customTile = within(section()).getByTestId("flavor-tile-iced barley sugar");
		expect(customTile).toHaveAccessibilityState({ selected: true });
		await user.press(customTile);
		expect(selected()).toEqual([]);
		expect(announce).not.toHaveBeenCalled();
	});
});
