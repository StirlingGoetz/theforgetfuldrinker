// UNIT-LEVEL (mocked expo-router + store bridges) — never cited as native navigation/routing proof.
//
// ATDD Story 2.4 — AC1 S7 single-doorway drill-in (entry/[id]) — Coverage Plan
// S7-doorway + S7-seam (design §E; R-012: the NATIVE doorway coverage — tap-through
// from a catalog row — is impossible at E2 (no entries data) and stays NAMED,
// deferred to 4.5/4.6; this L2 doorway arm is the binding E2 proof). Contract:
//   - the route receives the entry ID from route params ONLY (the mock
//     useLocalSearchParams supplies {id: FIXT...}; no data props exist — the
//     doorway is single and parent-agnostic);
//   - the entry-read seam (mocked module, recording double) is called EXACTLY
//     ONCE with the route-param id as a parameter (params deep-equal [id] —
//     the seam signature readEntryRow(query, id): the screen passes the id,
//     never forwarded data — the L1 S7-seam arm pins the query-side capture);
//   - the E2 not-found resolution renders the string-keyed placeholder detail
//     body (strings.entryDetailPlaceholderBody — 4.5/4.6 replace the body,
//     the doorway stays);
//   - back-only DrillInHeader chrome; NO BottomBar/GlobalHeader.
// RED at baseline 8f218cb: app/entry/[id].tsx absent — ERR_MODULE_NOT_FOUND
// names the route module (and the entry-read mock registry names its module
// if the real seam is still absent at mock-application time — both name the
// missing piece; never a config crash).

import { typeScale } from "@forgetfuldrinker/design-tokens";
// Story 4.6 automation-expansion additive import (C02's planned `variant
// "full-page"` pin — the 4.4-C05 component-pin precedent; consumed UNMODIFIED).
import { QuietError } from "@forgetfuldrinker/ui-native";
import { afterEach, beforeEach, describe, expect, jest, test } from "@jest/globals";
import { act, render, screen, userEvent, waitFor, within } from "@testing-library/react-native";
// Story 4.5 additive imports (the 2.4 describes above are untouched).
import {
	AccessibilityInfo,
	ActivityIndicator,
	FlatList,
	ScrollView,
	StyleSheet,
	Text,
} from "react-native";
import { __control } from "../../src/__mocks__/expo-router.ts";
import type { EntryRow } from "../../src/data/entry-read.ts";
import { strings } from "../../src/strings/en.ts";
// Baseline 8f218cb: the route module below is the ATDD red — jest names the missing module
// at suite load (file-level red, 2.3 precedent). The seam mock above registers against the
// same specifier the route imports, so post-DEV the mock applies to the route's call.
import EntryDetail from "./[id].tsx";

const FIXT_ID = "FIXT-ENTRY-0001"; // FIXT-class fictional id (2.3 fixture discipline)

// The seam double: the single-doorway proof rides on its recorded call shape.
jest.mock("../../src/data/entry-read.ts", () => ({
	readEntryRow: jest.fn(async () => null),
}));

import { readEntryRow } from "../../src/data/entry-read.ts";

const mockRead = jest.mocked(readEntryRow);

describe("S7-doorway: entry/[id] single-doorway drill-in (unit-level)", () => {
	beforeEach(() => {
		jest.clearAllMocks();
		__control.reset();
	});

	// The screen is rendered directly (not inside a registered Screen), so the
	// mock's focus channel names it "root" — the arms drive explicit focus:
	// a screen MOUNTS FOCUSED in the real stack (mount and first-focus are the
	// same event), and every entry into this depth-1 route at E2 is a fresh
	// mount (the step-7 EC-5 repair re-reads via useFocusEffect — the spec's
	// "on mount/focus" pin; this focus drive is what the faithful hook channel
	// requires to OBSERVE that contract, the mock does not auto-focus).
	test("mount (focused) params-only input ⇒ the seam is called EXACTLY once with the route-param id; the not-found commit renders the full-page Quiet Error (4.6 re-pin — the 4.5 placeholder arm is replaced; the tombstoned cell never renders)", async () => {
		__control.setParams({ id: FIXT_ID });
		render(<EntryDetail />);
		act(() => {
			__control.focus("root");
		});
		expect(mockRead).toHaveBeenCalledTimes(1);
		const [first, ...rest] = mockRead.mock.calls[0]!;
		expect(mockRead.mock.calls[0]!.length).toBe(2);
		expect(rest.length).toBe(1);
		// the seam's first argument is the app's query seam object (pinned seam shape —
		// the L1 S7-seam arm pins its statement/param capture); it must be an object,
		// never a data payload
		expect(typeof first).toBe("object");
		expect(first).not.toBeNull();
		// the id travels as the seam's id argument (no forwarded data — single doorway)
		expect(mockRead.mock.calls[0]![1]).toBe(FIXT_ID);
		// 4.6 re-pin (explicit reason: the not-found placeholder arm is REPLACED
		// by the gated full-page Quiet Error; `entryDetailPlaceholderBody` is
		// tombstoned with zero production consumers and must never render): the
		// commit lands and the frozen errorEntryNotFound surface renders.
		await act(async () => {
			await Promise.resolve();
			await Promise.resolve();
			await Promise.resolve();
		});
		expect(screen.queryByText(strings.entryDetailPlaceholderBody)).toBeNull();
		expect(screen.queryByText(strings.errorEntryNotFound)).toBeTruthy();
		expect(screen.queryByTestId("quiet-error")).toBeTruthy();
		// drill-in chrome contract
		expect(screen.queryByTestId("drill-in-header")).toBeTruthy();
		expect(screen.getAllByTestId("drill-in-header-exit")).toHaveLength(1);
		expect(screen.queryByTestId("global-bottom-bar")).toBeNull();
		expect(screen.queryByTestId("global-header")).toBeNull();
	});

	test("no route params ⇒ no seam call with an id (the doorway is id-driven — vacuous ids never reach the store)", async () => {
		__control.setParams({});
		render(<EntryDetail />);
		await act(async () => {
			__control.focus("root");
			// let any pending read resolution settle so a fabricated/default-id
			// call cannot escape past the assertion window (H3/F004: the
			// expectation is an unconditional zero-call, never a per-call loop)
			await Promise.resolve();
			await Promise.resolve();
			await Promise.resolve();
		});
		expect(mockRead).not.toHaveBeenCalled();
	});

	// EC-5 (step-7 finding, the spec's "on mount/focus re-reads" pin; AD-13
	// "parents re-read on return"): the stack KEEPS this screen mounted while a
	// child owns the route — a plain useEffect([id]) re-reads on mount and param
	// change but NOT on focus return, so a child edit would leave a stale detail.
	// The repaired useFocusEffect must re-read on the FOCUS RETURN: blur (a child
	// owns the stack) re-reads nothing; re-focus returns to the mounted screen
	// and the seam is called EXACTLY one more time, with the same id and the
	// same pinned call shape (params-only — no data forwarded).
	test("focus RE-RETURN re-reads: blur ⇒ no re-read; refocus ⇒ the seam is called exactly ONE more time with the same id (the spec's focus half, AD-13)", () => {
		__control.setParams({ id: FIXT_ID });
		render(<EntryDetail />);
		act(() => {
			__control.focus("root");
		});
		expect(mockRead).toHaveBeenCalledTimes(1);
		// blur: a (future 3.1/E4) child owns the stack — the mounted doorway must
		// NOT re-read on losing focus
		act(() => {
			__control.focus("child");
		});
		expect(mockRead).toHaveBeenCalledTimes(1);
		// focus RETURN: the doorway is re-focused while still mounted — the
		// re-read fires (not a remount), exactly once more, same id, same shape
		act(() => {
			__control.focus("root");
		});
		expect(mockRead).toHaveBeenCalledTimes(2);
		expect(mockRead.mock.calls[1]!.length).toBe(2);
		expect(typeof mockRead.mock.calls[1]![0]).toBe("object");
		expect(mockRead.mock.calls[1]![0]).not.toBeNull();
		expect(mockRead.mock.calls[1]![1]).toBe(FIXT_ID);
	});
});

// ─────────────────────────────────────────────────────────────────────────────
// Story 4.5 — Entry Detail: Complete Fresh Read View (the read-view body).
// The 2.4 describes above are UNTOUCHED; this extension covers ONLY the
// found-row body slot (the doorway/seam/chrome re-pins below carry an explicit
// 4.5 reason — R45-8). Frozen copy is the story spec's inventory; the six NEW
// string cells land additively in DEV (byte oracles pinned through the loose
// table accessor — exact key names are DEV's to finalize; the checklist
// proposes entryDetail{Tasted,Intensity,Notes,Details,PricePaid}Label +
// entryDetailLoggedTemplate). Component evidence never establishes native
// scrolling, spoken output, or 130% device scaling (4.5-B01 pending/no-claim).
// ─────────────────────────────────────────────────────────────────────────────

const LABEL_TASTED = "What I tasted";
const LABEL_INTENSE = "How intense"; // WITHOUT the question mark — distinct from capture's logIntensityLabel ("How intense?")
const LABEL_NOTES = "My notes";
const LABEL_DETAILS = "Details";
const LABEL_PRICE = "Price paid";
const LOGGED_LABEL = "Logged 30 Jul 2026"; // UTC composition of logged_at "2026-07-30T23:30:00.000Z"
const FIXT_ID_SECOND = "fixt-entry-4502";
const LONG_NAME = "Glenfarclas Family Casks Single Cask Sherry Butt 4218 Forty Year Old";
const NOTES_BODY = "Sherry depth.\nLong peat finish.";

const FULL_ROW: EntryRow = {
	id: FIXT_ID,
	data: {
		type: "scotch",
		distillery: "Ardbeg",
		expression: "Uigeadail",
		name_override: null,
		origin: "islay",
		verdict: "Loved",
		flavor_tags: JSON.stringify(["flavor-smoke", "flavor-vanilla", "retired-smoked-plum"]),
		slider_sweet_dry: 0.25,
		slider_light_full: 0.75,
		slider_smooth_punchy: 0.5,
		notes: NOTES_BODY,
		price_paid: "£85",
		logged_at: "2026-07-30T23:30:00.000Z",
		activity_at: "2026-09-08T04:00:00.000Z",
	},
};

// Absent = absent: no flavors, only the lightFull slider (zero IS a value),
// no notes, no price. Identity survives via name_override.
const SPARSE_ROW: EntryRow = {
	id: FIXT_ID,
	data: {
		type: "scotch",
		distillery: null,
		expression: null,
		name_override: "Lagavulin 16",
		origin: "islay",
		verdict: "Liked",
		flavor_tags: "[]",
		slider_sweet_dry: null,
		slider_light_full: 0,
		slider_smooth_punchy: null,
		notes: null,
		price_paid: null,
		logged_at: "2026-07-30T23:30:00.000Z",
		activity_at: "2026-09-08T04:00:00.000Z",
	},
};

function deferred<T>() {
	let resolve!: (value: T) => void;
	const promise = new Promise<T>((resolveFn) => {
		resolve = resolveFn;
	});
	return { promise, resolve };
}

const tableStrings = strings as unknown as Record<string, string | undefined>;
function tableValues(): string[] {
	return Object.values(tableStrings).filter((value): value is string => typeof value === "string");
}

function textNodes(view: { UNSAFE_getAllByType: (type: never) => unknown }): Array<{
	props: {
		children?: unknown;
		style?: unknown;
		numberOfLines?: unknown;
		ellipsizeMode?: unknown;
		allowFontScaling?: unknown;
		onLongPress?: unknown;
	};
}> {
	return view.UNSAFE_getAllByType(Text as never) as never;
}

describe("Story 4.5 entry detail complete fresh read view acceptance", () => {
	let announceSpy: ReturnType<typeof jest.spyOn>;

	beforeEach(() => {
		jest.clearAllMocks();
		__control.reset();
		announceSpy = jest
			.spyOn(AccessibilityInfo, "announceForAccessibility")
			.mockImplementation(() => undefined);
	});

	afterEach(() => {
		announceSpy.mockRestore();
	});

	async function renderFound(row: EntryRow, expectedCalls = 1): Promise<ReturnType<typeof render>> {
		mockRead.mockResolvedValue(row);
		// The doorway's param arrives BEFORE the mount (the 2.4 arm convention);
		// a vacuous id would correctly suppress every read (the guard, not a bug).
		__control.setParams({ id: FIXT_ID });
		const utils = render(<EntryDetail />);
		await act(async () => {
			__control.focus("root");
		});
		await waitFor(() => expect(mockRead).toHaveBeenCalledTimes(expectedCalls));
		// Flush the mocked resolution inside act so setRow lands deterministically.
		await act(async () => {
			await Promise.resolve();
			await Promise.resolve();
			await Promise.resolve();
		});
		return utils;
	}

	test("4.5-C02 [P1] the body renders each section only with ≥1 present item (per-section AND per-slider); absent data is absent — no empty furniture, no CTAs, the unanswered template is never used", async () => {
		const view = await renderFound(FULL_ROW);
		// RED: the found-row body slot is empty — no section container, label,
		// slider row, or grouped chip list exists anywhere in the mounted tree.
		expect(screen.queryByText(LABEL_TASTED)).toBeTruthy();
		// Green-phase remainder (the full sparse contract this arm pins once the
		// body lands):
		expect(screen.queryByText(LABEL_NOTES)).toBeTruthy();
		expect(screen.queryByText(LABEL_DETAILS)).toBeTruthy();
		expect(screen.getByText(NOTES_BODY)).toBeTruthy();
		expect(screen.getByText(LABEL_PRICE)).toBeTruthy();
		expect(screen.getByText("£85")).toBeTruthy();
		// Sparse row: the intensity section renders for the ONE present slider
		// (zero is a value) and every null slider is absent — never a midpoint.
		view.unmount();
		const sparse = await renderFound(SPARSE_ROW, 2);
		expect(sparse.queryByText(LABEL_INTENSE)).toBeTruthy();
		expect(sparse.queryByText(strings.logIntensityLight)).toBeTruthy();
		expect(sparse.queryByText(strings.logIntensityFull)).toBeTruthy();
		for (const absentEndpoint of [
			strings.logIntensitySweet,
			strings.logIntensityDry,
			strings.logIntensitySmooth,
			strings.logIntensityPunchy,
		]) {
			expect(sparse.queryByText(absentEndpoint)).toBeNull();
		}
		for (const absentSection of [LABEL_TASTED, LABEL_NOTES, LABEL_DETAILS]) {
			expect(sparse.queryByText(absentSection)).toBeNull();
		}
		// Absence is never framed as deficiency: no empty furniture, no CTAs, the
		// unanswered template stays unused on this page.
		expect(sparse.queryAllByText(/Add notes|Nothing tasted|No notes yet/i)).toHaveLength(0);
		expect(sparse.queryByText(strings.logIntensityUnanswered)).toBeNull();
		// A3 (wave-1 remediation): the pure intensity-absence arm — all three
		// sliders null while flavors are present: the "How intense" section is
		// absent and "What I tasted" still renders (per-section AND per-slider
		// absence is decided per row, never per page).
		sparse.unmount();
		const noIntensity = await renderFound(
			{
				id: FIXT_ID,
				data: {
					...FULL_ROW.data,
					slider_sweet_dry: null,
					slider_light_full: null,
					slider_smooth_punchy: null,
				},
			},
			3, // cumulative: FULL_ROW + SPARSE_ROW reads precede this arm
		);
		expect(noIntensity.queryByText(LABEL_INTENSE)).toBeNull();
		expect(noIntensity.queryByText(LABEL_TASTED)).toBeTruthy();
	});

	test("4.5-C01 [P1] reading order Back → verdict word → name → type · origin → 'Logged 30 Jul 2026' → flavors → intensity → notes → details; the six frozen labels are string-table cells; the verdict icon is decorative", async () => {
		const view = await renderFound(FULL_ROW);
		// RED: the six new strings appear nowhere and no "Logged 30 Jul 2026"
		// composition exists — the body slot has no read view.
		// Correction-class fix (4.4 sibling precedent, recorded): the table-side
		// oracle for the locked date is the TEMPLATE cell (the string table holds
		// "Logged {date}"; the composed "Logged 30 Jul 2026" is row-dependent and
		// is pinned below on the rendered page, never as a seventh cell).
		for (const frozen of [
			LABEL_TASTED,
			LABEL_INTENSE,
			LABEL_NOTES,
			LABEL_DETAILS,
			LABEL_PRICE,
			strings.entryDetailLoggedTemplate,
		]) {
			expect(tableValues()).toContain(frozen);
		}
		// Green-phase remainder (byte-exact page render + reading order):
		expect(screen.getByText("Loved")).toBeTruthy();
		expect(screen.getByText("Ardbeg Uigeadail")).toBeTruthy();
		expect(screen.getByText("Scotch · Islay")).toBeTruthy();
		expect(screen.getByText(LOGGED_LABEL)).toBeTruthy();
		// Locked vocabulary rendered verbatim; unknown/retired ids stay verbatim.
		expect(screen.getByText("Smoke")).toBeTruthy();
		expect(screen.getByText("Vanilla")).toBeTruthy();
		expect(screen.getByText("retired-smoked-plum")).toBeTruthy();
		// Reading order over the Text-node sequence (the 4.4 house idiom).
		// Correction-class fix (4.4 sibling precedent, recorded): the back chrome
		// exposes its "Back" name as the exit Pressable accessibilityLabel prop —
		// the consumed-UNMODIFIED DrillInHeader renders only the glyph as a Text
		// child — so the order anchor for the chrome is the rendered glyph.
		const readingOrder = [
			"←",
			"Loved",
			"Ardbeg Uigeadail",
			"Scotch · Islay",
			LOGGED_LABEL,
			"Smoke",
			LABEL_INTENSE,
			NOTES_BODY,
			LABEL_DETAILS,
			"£85",
		];
		const contents = textNodes(view)
			.map((node) => node.props.children)
			.filter((child): child is string => typeof child === "string");
		const order = readingOrder.map((needle) => contents.indexOf(needle));
		order.forEach((index, position) => {
			if (index < 0)
				throw new Error(
					`reading-order element missing from the mounted tree: ${readingOrder[position]}`,
				);
		});
		const ascending = [...order].sort((a, b) => a - b);
		expect(ascending).toEqual(order);
		// The verdict word carries the meaning; the icon is decorative — exposed
		// to no accessible label of its own (NFR-8 word-form rule).
		expect(screen.queryByLabelText("⭐")).toBeNull();
		// Wave-1 remediation pin (O1): the display verdict composes ONE merged
		// accessibility element at page level — the verdict word is the accessible
		// name, the icon/word children are excluded from separate traversal, and
		// the read-only element announces no selection state (chip-group read-mode
		// precedent; native spoken output stays 4.5-E2E-001 pending/no-claim).
		const mergedVerdicts = screen
			.getByTestId("entry-detail-verdict")
			.findAll((node: { props: { accessible?: unknown } }) => node.props.accessible === true);
		// The composite View and its host element both expose the forwarded props
		// under distinct props objects (house census shape): deduplicate over the
		// composed label value — ONE logical merged element.
		expect([...new Set(mergedVerdicts.map((node) => node.props.accessibilityLabel))]).toEqual([
			"Loved",
		]);
		const merged = mergedVerdicts[0]!;
		expect(merged.props.accessibilityLabel).toBe("Loved");
		expect(merged.props.accessibilityState).toBeUndefined();
		expect(within(merged).getByText("Loved").props.accessible).toBe(false);
		expect(within(merged).getByText("⭐").props.accessible).toBe(false);
		// O2 sibling pin: the back chrome's exit control exposes the caller's
		// "Back" accessible name as a prop (DrillInHeader renders the glyph only).
		expect(screen.getByTestId("drill-in-header-exit").props.accessibilityLabel).toBe(
			strings.backActionLabel,
		);
	});

	test("4.5-C03 [P1] read-mode slider honesty: track + dot + both endpoint labels; the plain-language SR position is composed exactly as capture composes it; never percentages, never 'adjustable', never a numeric value, no drag handlers", async () => {
		const view = await renderFound(FULL_ROW);
		// RED: no slider row with endpoint labels/plain-language text exists.
		expect(screen.queryByText(LABEL_INTENSE)).toBeTruthy();
		// Green-phase remainder (read-mode honesty per present row):
		expect(screen.getByText(strings.logIntensitySweet)).toBeTruthy();
		expect(screen.getByText(strings.logIntensityDry)).toBeTruthy();
		// getValueText composes the consumed templates exactly as capture does
		// (log/new.tsx composition): 0.25 → closer to the left pole; 0.75 → the
		// right pole; 0.5 → the midway template.
		// Correction-class fix (4.4 sibling precedent, recorded): the original
		// oracle handed a fresh object literal to UNSAFE_queryAllByProps, whose
		// prop matcher is reference-based (react-test-renderer findAllByProps
		// compares node.props[key] !== props[key]) — it could never match any
		// element regardless of implementation. The same exposure (the slider
		// row's accessibilityValue.text) is asserted through the house
		// zero-match-safe root.findAll census, deduplicated over the forwarded
		// accessibilityValue object (the composite View and its host element
		// share one prop object, so one logical row counts once).
		const accessibilityValueTexts = (root: typeof view.root, needle: string) => {
			const exposed = root.findAll(
				(node: { props: { accessibilityValue?: { text?: unknown } } }) => {
					const value = node.props.accessibilityValue;
					return value !== undefined && value !== null && value.text === needle;
				},
			);
			return new Set(exposed.map((node) => node.props.accessibilityValue)).size;
		};
		expect(accessibilityValueTexts(view.root, "closer to Sweet")).toBe(1);
		expect(accessibilityValueTexts(view.root, "closer to Full")).toBe(1);
		expect(accessibilityValueTexts(view.root, "midway between Smooth and Punchy")).toBe(1);
		// O2 sibling pin: each read row's composed caller label (the frozen
		// `logIntensityAxis` "{left} to {right}" template) rides the ONE accessible
		// element per row — never a separately traversable child.
		for (const [axisId, expectedLabel] of [
			["sweetDry", `${strings.logIntensitySweet} to ${strings.logIntensityDry}`],
			["lightFull", `${strings.logIntensityLight} to ${strings.logIntensityFull}`],
			["smoothPunchy", `${strings.logIntensitySmooth} to ${strings.logIntensityPunchy}`],
		] as const) {
			const labels = screen
				.getByTestId(`entry-detail-slider-${axisId}`)
				.findAll((node: { props: { accessible?: unknown } }) => node.props.accessible === true);
			// The composite View and its host element both expose the forwarded
			// props under distinct props objects (house census shape): deduplicate
			// over the composed label value — one logical accessible element.
			expect([...new Set(labels.map((node) => node.props.accessibilityLabel))]).toEqual([
				expectedLabel,
			]);
		}
		// Never percentages, never a numeric value, never "adjustable" — rows are
		// announced as text, not controls.
		expect(screen.queryAllByText(/%|adjustable/i)).toHaveLength(0);
		expect(view.UNSAFE_queryAllByProps({ accessibilityRole: "adjustable" })).toHaveLength(0);
		// The present ZERO row is honest too (zero is a value, never a midpoint —
		// the intensity acceptance contract): capture composes endpoint values
		// verbatim, so the sparse row's SR position is its LEFT pole exactly as
		// capture composes it — never the midway template, never a percentage.
		view.unmount();
		const sparse = await renderFound(SPARSE_ROW, 2);
		expect(accessibilityValueTexts(sparse.root, strings.logIntensityLight)).toBe(1);
		expect(
			accessibilityValueTexts(
				sparse.root,
				strings.logIntensityMidway
					.replace("{left}", strings.logIntensitySmooth)
					.replace("{right}", strings.logIntensityPunchy),
			),
		).toBe(0);
		expect(sparse.queryAllByText(/%|adjustable/i)).toHaveLength(0);
	});

	test("4.5-C05 [P1] identity never truncates: text-3xl wraps, text-2xl is the ONLY permitted reduction; exactly one scroll container; OS font scaling reaches the body", async () => {
		const view = await renderFound({
			id: FIXT_ID,
			data: { ...FULL_ROW.data, name_override: LONG_NAME },
		});
		// RED: no name text exists to wrap or scale — the identity block is absent.
		expect(screen.queryByText(LONG_NAME)).toBeTruthy();
		// Green-phase remainder (identity + page mechanics):
		const nameNode = textNodes(view).find((node) => node.props.children === LONG_NAME);
		expect(nameNode).toBeTruthy();
		const flattened = StyleSheet.flatten(nameNode!.props.style as never) as Record<string, unknown>;
		// text-3xl default; text-2xl is the only permitted reduction — never smaller.
		expect([typeScale["text-3xl"], typeScale["text-2xl"]]).toContain(flattened.fontSize);
		expect(nameNode!.props.numberOfLines).toBeUndefined();
		expect(nameNode!.props.ellipsizeMode).not.toBe("tail");
		// A1 (wave-1 remediation): text-2xl is EXACTLY the 73-char long-name arm.
		expect(flattened.fontSize).toBe(typeScale["text-2xl"]);
		// Exactly one scroll container; no nested scroll region (UX-DR4). The
		// zero-match-safe census rides root.findAll (UNSAFE type queries throw
		// on zero matches — the house census shape counts, it never throws).
		expect(view.root.findAll((node: { type: unknown }) => node.type === ScrollView)).toHaveLength(
			1,
		);
		expect(view.root.findAll((node: { type: unknown }) => node.type === FlatList)).toHaveLength(0);
		// OS font scaling reaches the body (never disabled); the native 130%
		// visual arm stays 4.5-B01 pending/no-claim.
		for (const node of textNodes(view)) {
			expect(node.props.allowFontScaling).not.toBe(false);
		}
		// A1 (wave-1 remediation): the default case — the 16-char FULL_ROW name
		// renders text-3xl with the pinned bold weight (the reduction, not the
		// default, is the exceptional arm). Rides after the LONG_NAME view's own
		// census so the unmount ordering never disturbs the asserts above.
		view.unmount();
		const full = await renderFound(FULL_ROW, 2);
		const defaultNameNode = textNodes(full).find(
			(node) => node.props.children === "Ardbeg Uigeadail",
		);
		expect(defaultNameNode).toBeTruthy();
		const defaultStyle = StyleSheet.flatten(defaultNameNode!.props.style as never) as Record<
			string,
			unknown
		>;
		expect(defaultStyle.fontSize).toBe(typeScale["text-3xl"]);
		expect(defaultStyle.fontWeight).toBe("700");
	});

	test("4.5-C07 [P1] doorway preservation (2.4 re-pin, explicit 4.5 reason): the param-change re-read fires exactly once more with the new id; the input stays ID-only; the not-found arm and back chrome are unchanged", async () => {
		mockRead.mockResolvedValue(null);
		__control.setParams({ id: FIXT_ID });
		render(<EntryDetail />);
		await act(async () => {
			__control.focus("root");
		});
		await waitFor(() => expect(mockRead).toHaveBeenCalledTimes(1));
		expect(mockRead.mock.calls[0]![1]).toBe(FIXT_ID);
		// Param change while focused: exactly one more read, with the NEW id.
		await act(async () => {
			__control.setParams({ id: FIXT_ID_SECOND });
		});
		await waitFor(() => expect(mockRead).toHaveBeenCalledTimes(2));
		expect(mockRead.mock.calls[1]![1]).toBe(FIXT_ID_SECOND);
		// ID-only: every call passes exactly (query seam object, id) — no data
		// ever crosses the doorway (AD-13).
		for (const call of mockRead.mock.calls) {
			expect(call.length).toBe(2);
			expect(typeof call[0]).toBe("object");
			expect(call[0]).not.toBeNull();
		}
		// 4.6 re-pin (explicit reason: the not-found placeholder arm is REPLACED
		// by the gated full-page Quiet Error; the tombstoned cell never renders)
		// — the doorway contract now proves the error surface + the back chrome.
		await waitFor(() => expect(screen.queryByText(strings.errorEntryNotFound)).toBeTruthy());
		expect(screen.queryByText(strings.entryDetailPlaceholderBody)).toBeNull();
		expect(screen.getAllByTestId("drill-in-header-exit")).toHaveLength(1);
	});

	test("4.5-C07 [P1] cancelled stale suppression (2.4 re-pin): a deferred stale result resolving after the newer read never re-adopts it — exactly two reads, no placeholder fallback", async () => {
		const stale = deferred<EntryRow>();
		const fresh = deferred<EntryRow>();
		let callIndex = 0;
		mockRead.mockImplementation(() => {
			callIndex += 1;
			return callIndex === 1 ? stale.promise : fresh.promise;
		});
		__control.setParams({ id: FIXT_ID });
		render(<EntryDetail />);
		await act(async () => {
			__control.focus("root");
		});
		await waitFor(() => expect(mockRead).toHaveBeenCalledTimes(1));
		await act(async () => {
			__control.setParams({ id: FIXT_ID_SECOND });
		});
		await waitFor(() => expect(mockRead).toHaveBeenCalledTimes(2));
		// The newer read resolves first; the stale first result resolves late and
		// must lose (its effect was cancelled by the param change).
		fresh.resolve({
			id: FIXT_ID_SECOND,
			data: { ...FULL_ROW.data, name_override: "Springbank 15" },
		});
		await act(async () => {
			await Promise.resolve();
			await Promise.resolve();
			await Promise.resolve();
		});
		stale.resolve(FULL_ROW);
		await act(async () => {
			await Promise.resolve();
			await Promise.resolve();
			await Promise.resolve();
		});
		expect(mockRead).toHaveBeenCalledTimes(2);
		// Mechanism-level green pin: the cancelled stale resolution never flips
		// the found-row state back to the not-found surface — 4.6 re-pin
		// (explicit reason): that surface is now the full-page Quiet Error, so
		// the tombstoned placeholder cell AND the error both stay unpainted while
		// the found row holds. The A-vs-B DISPLAY discrimination is 4.5-I01's
		// load-bearing arm below (the current body exposes no fields — recorded
		// in the checklist receipt).
		expect(screen.queryByText(strings.entryDetailPlaceholderBody)).toBeNull();
		expect(screen.queryByText(strings.errorEntryNotFound)).toBeNull();
	});

	test("4.5-C07 [P1] unreadable-row arm (defensive parse at the page boundary; 4.6 re-pin — the 4.5 placeholder shape is REPLACED by the full-page Quiet Error): a found row that cannot project funnels to the SAME FR-22 error surface as a missing row — back chrome stays, no body section paints, no announcement", async () => {
		// A FOUND row whose verdict sits outside the locked NFR-8 vocabulary —
		// the seam resolved a row, so this is NOT the not-found arm: the page's
		// unreadable-row branch (blank type / outside-vocabulary verdict /
		// unparseable logged_at are pinned unreadable at L1) renders the same
		// full-page Quiet Error (FR-22 "missing/corrupt"; the placeholder shape
		// this arm pinned ended with 4.6's verified replacement — the tombstoned
		// cell never renders).
		mockRead.mockResolvedValue({
			id: FIXT_ID,
			data: { ...FULL_ROW.data, verdict: "Transcendent" },
		});
		__control.setParams({ id: FIXT_ID });
		render(<EntryDetail />);
		await act(async () => {
			__control.focus("root");
		});
		await waitFor(() => expect(mockRead).toHaveBeenCalledTimes(1));
		await waitFor(() => expect(screen.queryByText(strings.errorEntryNotFound)).toBeTruthy());
		expect(screen.queryByText(strings.entryDetailPlaceholderBody)).toBeNull();
		expect(screen.queryByTestId("quiet-error")).toBeTruthy();
		expect(screen.getAllByTestId("drill-in-header-exit")).toHaveLength(1);
		for (const absent of [LABEL_TASTED, LABEL_INTENSE, LABEL_NOTES, LABEL_DETAILS]) {
			expect(screen.queryByText(absent)).toBeNull();
		}
		expect(announceSpy).not.toHaveBeenCalled();
	});

	test("4.5-I01 [P1] body-reflects-re-read (the display half; the L3 lifecycle/read-only halves are green-protective): the displayed facts are the re-read truth — the stale earlier body never wins", async () => {
		await renderFound(FULL_ROW);
		// RED: the placeholder body exposes no fields, so freshness of DISPLAYED
		// facts cannot yet hold (the first displayed-fact assertion fails).
		expect(screen.queryByText("Ardbeg Uigeadail")).toBeTruthy();
		// Green-phase remainder: the focus-return re-read returning mutated truth
		// replaces the displayed facts; the stale earlier row never wins.
		mockRead.mockResolvedValue({
			id: FIXT_ID,
			data: { ...FULL_ROW.data, name_override: "Glenmorangie Signet" },
		});
		await act(async () => {
			__control.focus("child");
		});
		await act(async () => {
			__control.focus("root");
		});
		await waitFor(() => expect(mockRead).toHaveBeenCalledTimes(2));
		await act(async () => {
			await Promise.resolve();
			await Promise.resolve();
			await Promise.resolve();
		});
		expect(screen.getByText("Glenmorangie Signet")).toBeTruthy();
		expect(screen.queryByText("Ardbeg Uigeadail")).toBeNull();
	});

	test("4.5-C04 [P1] flavor read-mode census (protective until the section lands; load-bearing once it does): no interactive chip surface — no checkmarks, no selectable/checkbox semantics, flavor labels are never buttons", async () => {
		await renderFound(FULL_ROW);
		for (const label of ["Smoke", "Vanilla", "retired-smoked-plum"]) {
			expect(screen.queryByRole("button", { name: label })).toBeNull();
		}
		expect(screen.queryAllByTestId(/chip-checkmark/)).toHaveLength(0);
		expect(screen.queryAllByRole("checkbox")).toHaveLength(0);
		// Wave-1 remediation pin (O2 — the landed green-phase remainder): the
		// flavors ARE one grouped non-interactive read list — the page's caller
		// label composes the grouped SR list name exactly as the chip-group ATDD
		// pins it, and every read chip is excluded from separate traversal.
		expect(screen.getByTestId("entry-detail-flavor-chips").props).toMatchObject({
			accessible: true,
			accessibilityLabel: `${strings.entryDetailTastedLabel}: Smoke, Vanilla, retired-smoked-plum`,
			accessibilityRole: "list",
		});
		for (const index of [0, 1, 2]) {
			expect(screen.getByTestId(`chip-read-entry-detail-flavor-${index}`).props).toMatchObject({
				accessible: false,
			});
		}
	});

	test("4.5-C06 [P1] negative inventory (4.6 re-pin — Edit/Share are the SANCTIONED action-bar actions, C01 pins the exact inventory; load-bearing as the body lands): no delete action, no other action surface, no custom long-press copy handler, no loading chatter, no percentages, no raw codes, no fabricated announcements", async () => {
		const view = await renderFound(FULL_ROW);
		// 4.6 re-pin (explicit reason): Edit/Share exist ONLY as the action bar's
		// exactly-two actions (C01 pins the frozen labels/glyphs; C06 pins the
		// pressable census) — no Delete and no third action surface may exist.
		// Counted through the deduplicated RNTL query surface (the raw
		// UNSAFE_queryAllByProps walk also visits RN host duplicates of the DS
		// Pressables — same scaffold-oracle correction class as C01).
		expect(screen.queryByText("Delete")).toBeNull();
		expect(screen.queryByRole("button", { name: "Delete" })).toBeNull();
		expect(screen.queryAllByTestId(/^action-bar-action-(share|edit)$/)).toHaveLength(2);
		// No long-press copy handler anywhere (the OS notes-copy path is the
		// notes Text's own selectable seam — 4.6-C07).
		for (const node of textNodes(view)) {
			expect(node.props.onLongPress).toBeUndefined();
		}
		// No loading chatter (NFR-3): no spinner/skeleton/toast surface (the
		// zero-match-safe census rides root.findAll — unsafe type queries throw
		// on zero matches).
		expect(
			view.root.findAll((node: { type: unknown }) => node.type === ActivityIndicator),
		).toHaveLength(0);
		expect(screen.queryAllByTestId(/spinner|skeleton|toast/i)).toHaveLength(0);
		// No percentages, no raw internal codes, no fabricated announcements.
		expect(screen.queryAllByText(/%|ERR_[A-Z]+/)).toHaveLength(0);
		expect(announceSpy).not.toHaveBeenCalled();
	});
});

// ─────────────────────────────────────────────────────────────────────────────
// Story 4.6 — Detail Actions & Entry-Missing Handling (FR-21/FR-22; T1–T10).
// The 2.4 describes and the 4.5 describe above are UNTOUCHED; this extension
// covers ONLY the action chrome (exactly ↑ Share / ✎ Edit), the gated
// full-page Quiet Error arm replacing the placeholder, the encoded-ID-only
// handoffs, the notes OS-copy seam, the negative inventory, and the explicit
// 4.6 re-pins. Frozen copy: "Share"/"Edit" + "↑"/"✎" are founder-frozen (PRD
// FR-22 copy block; 2.2 spec §7) but their additive string-table cells DO NOT
// EXIST at scaffold time — the RED contract constants below mirror the frozen
// copy and the census asserts the VALUES exist in the table through the loose
// accessor (never a compile-breaking missing-key import); DEV finalizes the
// key names + adds the cells byte-exact in Task 2. The error cells EXIST and
// are consumed directly (errorEntryNotFound(+Action) — never re-added). The
// stub-body wording is DEV-final under the voice rules (settingsPlaceholderBody
// precedent) and is pinned by string-table MEMBERSHIP in the stub suites —
// never invented here. Native navigation/Back state preservation, the native
// OS notes-copy sheet, native AT traversal, and 130% device scaling stay
// 4.6-E2E-001 (4.6-B01) pending/no-claim; RQ-4.1 untouched.
// ─────────────────────────────────────────────────────────────────────────────

// Frozen founder copy. Story 4.6 wave-1 remediation (tq46.string-cell-binding-
// unpinned): the additive cells landed byte-exact with typed keys — the suite
// now binds to the NAMED string-table cells instead of the scaffold's
// key-agnostic literals (the loose tableValues() census below stays as the
// load-bearing membership proof).
const ACTION_SHARE_LABEL = strings.entryDetailShareLabel;
const ACTION_EDIT_LABEL = strings.entryDetailEditLabel;
const ACTION_SHARE_ICON = strings.entryDetailShareIcon;
const ACTION_EDIT_ICON = strings.entryDetailEditIcon;
// Fictional id whose encoded form exercises encodeURIComponent (R46-3).
const FIXT_ID_NEEDS_ENCODING = "fixt/entry 45?02";

function styleLayers(style: unknown): Array<Record<string, unknown>> {
	if (style === null || style === undefined) return [];
	const layers = Array.isArray(style) ? style : [style];
	return layers.filter(
		(layer): layer is Record<string, unknown> => layer !== null && typeof layer === "object",
	);
}

describe("Story 4.6 detail actions & entry-missing handling acceptance", () => {
	let announceSpy: ReturnType<typeof jest.spyOn>;

	beforeEach(() => {
		jest.clearAllMocks();
		__control.reset();
		announceSpy = jest
			.spyOn(AccessibilityInfo, "announceForAccessibility")
			.mockImplementation(() => undefined);
	});

	afterEach(() => {
		announceSpy.mockRestore();
	});

	// House flush idiom (4.5 sibling): the mocked seam resolution lands inside
	// act so the row state commit is deterministic.
	async function flushProjection(): Promise<void> {
		await act(async () => {
			await Promise.resolve();
			await Promise.resolve();
			await Promise.resolve();
		});
	}

	async function renderFound46(
		row: EntryRow,
		id: string = FIXT_ID,
	): Promise<ReturnType<typeof render>> {
		mockRead.mockResolvedValue(row);
		__control.setParams({ id });
		const utils = render(<EntryDetail />);
		await act(async () => {
			__control.focus("root");
		});
		await waitFor(() => expect(mockRead).toHaveBeenCalledTimes(1));
		await flushProjection();
		return utils;
	}

	// The not-found commit shape (T2's precondition): the seam resolves null.
	async function renderNotFound46(id: string = FIXT_ID): Promise<ReturnType<typeof render>> {
		mockRead.mockResolvedValue(null);
		__control.setParams({ id });
		const utils = render(<EntryDetail />);
		await act(async () => {
			__control.focus("root");
		});
		await waitFor(() => expect(mockRead).toHaveBeenCalledTimes(1));
		await flushProjection();
		return utils;
	}

	// T10 (REQUIRED; R46-1) — the brief's recommended-first RED. Before the
	// FIRST read commit the page is bare drill-in chrome only: no error, no
	// found furniture, no action bar, and NOT the 4.5 placeholder (the exact
	// false state the monotonic page-local firstReadLanded gate fences — 4.4
	// catalog precedent). The gate is set at the FIRST commit (success OR
	// failure) and never resets.
	test("4.6-C03 [P1] no-false-error gate (T10): a pending first read paints NOTHING — not the placeholder, not the error, no found furniture, no action bar; the gate is set at the first commit (failure and success halves)", async () => {
		const pending = deferred<EntryRow | null>();
		mockRead.mockImplementation(() => pending.promise);
		__control.setParams({ id: FIXT_ID });
		const view = render(<EntryDetail />);
		await act(async () => {
			__control.focus("root");
		});
		await waitFor(() => expect(mockRead).toHaveBeenCalledTimes(1));
		// RED (R3): the 4.5 placeholder paints pre-commit — the fenced false state.
		expect(screen.queryByText(strings.entryDetailPlaceholderBody)).toBeNull();
		// Pre-commit exposure census: bare chrome only.
		expect(screen.queryByText(strings.errorEntryNotFound)).toBeNull();
		expect(screen.queryByTestId("quiet-error")).toBeNull();
		expect(screen.queryByTestId("action-bar")).toBeNull();
		expect(screen.queryByTestId("entry-detail-name")).toBeNull();
		expect(screen.getAllByTestId("drill-in-header-exit")).toHaveLength(1);
		// Failure half: the FIRST commit is a not-found resolution — only now may
		// the error paint (T2's arm pins its shape).
		await act(async () => {
			pending.resolve(null);
			await Promise.resolve();
			await Promise.resolve();
			await Promise.resolve();
		});
		// RED: the post-failure-commit surface is the Quiet Error, not the
		// placeholder.
		expect(screen.queryByText(strings.errorEntryNotFound)).toBeTruthy();
		expect(screen.queryByText(strings.entryDetailPlaceholderBody)).toBeNull();
		// Success half: a later focus-return committing a FOUND row repaints the
		// body through the same committed flag — the gate never resets.
		const found = deferred<EntryRow | null>();
		mockRead.mockImplementation(() => found.promise);
		await act(async () => {
			__control.focus("child");
		});
		await act(async () => {
			__control.focus("root");
		});
		await waitFor(() => expect(mockRead).toHaveBeenCalledTimes(2));
		await act(async () => {
			found.resolve(FULL_ROW);
			await Promise.resolve();
			await Promise.resolve();
			await Promise.resolve();
		});
		// RED (success side): the found body repaints and the action bar lands.
		expect(screen.getByText("Ardbeg Uigeadail")).toBeTruthy();
		expect(screen.queryByTestId("action-bar")).toBeTruthy();
		expect(screen.queryByText(strings.errorEntryNotFound)).toBeNull();
		view.unmount();
	});

	// T2 (R2; 4.6-COMP-002): a not-found commit renders the full-page Quiet
	// Error — the frozen errorEntryNotFound message + errorEntryNotFoundAction
	// Back routing back, message-then-Back SR exposure, never a blank page,
	// never a crash, never the internal code, never the placeholder. The
	// `quiet-error` testID is the consumed-UNMODIFIED component's default; a
	// DEV custom testID re-anchors with a recorded reason (2.6 §B precedent).
	test("4.6-C02 [P1] not-found commit (T2) renders the full-page Quiet Error 'This entry can't be found.' + Back — never the placeholder, never blank, never the internal code; message-then-Back; Back routes back", async () => {
		const view = await renderNotFound46();
		// RED: the not-found surface is the Quiet Error (the 4.5 placeholder
		// renders instead — the arm R2 replaces).
		expect(screen.queryByText(strings.errorEntryNotFound)).toBeTruthy();
		// The placeholder never coexists with the error (one surface, replaced).
		expect(screen.queryByText(strings.entryDetailPlaceholderBody)).toBeNull();
		// The full-page variant of the consumed-UNMODIFIED QuietError.
		expect(screen.queryByTestId("quiet-error")).toBeTruthy();
		// Brief C02's planned `variant "full-page"` pin (4.4-C05 component-pin
		// precedent): all three FR-22 arms flow through the page's single
		// QuietError construction, so one prop pin here proves the arm — the
		// default `quiet-error` testID alone cannot distinguish a regression to
		// the inline variant (the page's sole, centered, flex-filled content
		// region is UX-DR8's "never a blank page" shape). Zero-diff fence: the
		// DS component is only observed here, never modified.
		const quietError = view.UNSAFE_getByType(QuietError as never) as {
			props: { variant?: string };
		};
		expect(quietError.props.variant).toBe("full-page");
		// Drill-in chrome stays; the internal NFR-9 code NEVER renders.
		expect(screen.getAllByTestId("drill-in-header-exit")).toHaveLength(1);
		expect(screen.queryAllByText(/ERR_[A-Z_]+/)).toHaveLength(0);
		// Story 4.6 wave-1 remediation (tq46.error-state-furniture-census): the
		// committed error state renders the full-page Quiet Error + Back as the
		// page's ONLY content — no action bar, and the page-level role-button
		// census is EXACTLY the drill-in exit + the error Back (no other
		// pressable furniture anywhere).
		expect(screen.queryByTestId("action-bar")).toBeNull();
		const pageButtons = screen.queryAllByRole("button");
		expect(pageButtons).toHaveLength(2);
		const censusExits = pageButtons.filter(
			(node: { props: { testID?: unknown } }) => node.props.testID === "drill-in-header-exit",
		);
		const censusBacks = pageButtons.filter(
			(node: { props: { testID?: unknown } }) => node.props.testID !== "drill-in-header-exit",
		);
		expect(censusExits).toHaveLength(1);
		expect(censusBacks).toHaveLength(1);
		expect(censusBacks[0]!.props.accessibilityLabel).toBe(strings.errorEntryNotFoundAction);
		// SR exposure: message first, then Back (the 4.4 house Text-node order).
		const contents = textNodes(view)
			.map((node) => node.props.children)
			.filter((child): child is string => typeof child === "string");
		const messageIndex = contents.indexOf(strings.errorEntryNotFound);
		const backIndex = contents.indexOf(strings.errorEntryNotFoundAction);
		expect(messageIndex).toBeGreaterThanOrEqual(0);
		expect(backIndex).toBeGreaterThan(messageIndex);
		// Exactly one recovery control inside the error surface: Back routes back.
		const errorRegion = screen.getByTestId("quiet-error");
		const user = userEvent.setup();
		await user.press(
			within(errorRegion).getByRole("button", { name: strings.errorEntryNotFoundAction }),
		);
		expect(__control.calls[__control.calls.length - 1]).toEqual({ method: "back", args: [] });
	});

	// T3 (R2): a FOUND row that cannot project (corrupt verdict — outside the
	// locked NFR-8 vocabulary) funnels to the SAME full-page Quiet Error
	// (FR-22 "missing/corrupt"); no body section may paint beside it.
	test("4.6-C02 [P1] unreadable commit (T3; corrupt verdict) renders the SAME full-page Quiet Error — the projection's null never falls back to the placeholder and no body section paints beside it", async () => {
		const view = await renderFound46({
			id: FIXT_ID,
			data: { ...FULL_ROW.data, verdict: "Transcendent" },
		});
		// RED: the corrupt-row surface is the Quiet Error (the placeholder renders).
		expect(screen.queryByText(strings.errorEntryNotFound)).toBeTruthy();
		expect(screen.queryByText(strings.entryDetailPlaceholderBody)).toBeNull();
		expect(screen.queryByTestId("quiet-error")).toBeTruthy();
		// Story 4.6 wave-1 remediation (tq46.variant-pin-single-arm): the
		// full-page variant is pinned in EVERY error arm, not only T2's.
		expect(
			(view.UNSAFE_getByType(QuietError as never) as { props: { variant?: string } }).props.variant,
		).toBe("full-page");
		expect(screen.getAllByTestId("drill-in-header-exit")).toHaveLength(1);
		// Story 4.6 wave-1 remediation (tq46.error-state-furniture-census): no
		// action bar and the exact two-control page census in this arm too.
		expect(screen.queryByTestId("action-bar")).toBeNull();
		const t3Buttons = screen.queryAllByRole("button");
		expect(t3Buttons).toHaveLength(2);
		expect(
			t3Buttons.filter(
				(node: { props: { testID?: unknown } }) => node.props.testID === "drill-in-header-exit",
			),
		).toHaveLength(1);
		expect(
			t3Buttons.filter(
				(node: { props: { testID?: unknown } }) => node.props.testID !== "drill-in-header-exit",
			),
		).toHaveLength(1);
		// No found-body section may paint beside the error (stale rows dropped).
		for (const absent of [LABEL_TASTED, LABEL_INTENSE, LABEL_NOTES, LABEL_DETAILS]) {
			expect(screen.queryByText(absent)).toBeNull();
		}
		// The internal code never renders; no fabricated announcement.
		expect(screen.queryAllByText(/ERR_[A-Z_]+/)).toHaveLength(0);
		expect(announceSpy).not.toHaveBeenCalled();
		expect(within(view.root).queryByText("Loved")).toBeNull();
	});

	// T2's seam-rejection half (R2): a rejected read resolves to the SAME
	// surface — the page owns the rejection rendering (2.4 seam contract).
	test("4.6-C02 [P1] a rejected seam read resolves to the SAME full-page Quiet Error — never a crash, never blank", async () => {
		mockRead.mockRejectedValue(new Error("seam down (fixture)"));
		__control.setParams({ id: FIXT_ID });
		const view = render(<EntryDetail />);
		await act(async () => {
			__control.focus("root");
		});
		await waitFor(() => expect(mockRead).toHaveBeenCalledTimes(1));
		await flushProjection();
		// RED: the rejection surface is the Quiet Error (the placeholder renders).
		expect(screen.queryByText(strings.errorEntryNotFound)).toBeTruthy();
		expect(screen.queryByTestId("quiet-error")).toBeTruthy();
		// Story 4.6 wave-1 remediation (tq46.variant-pin-single-arm): the
		// full-page variant is pinned in EVERY error arm, not only T2's.
		expect(
			(view.UNSAFE_getByType(QuietError as never) as { props: { variant?: string } }).props.variant,
		).toBe("full-page");
		expect(screen.getAllByTestId("drill-in-header-exit")).toHaveLength(1);
		// Story 4.6 wave-1 remediation (tq46.error-state-furniture-census): no
		// action bar and the exact two-control page census in this arm too.
		expect(screen.queryByTestId("action-bar")).toBeNull();
		const rejectionButtons = screen.queryAllByRole("button");
		expect(rejectionButtons).toHaveLength(2);
		expect(
			rejectionButtons.filter(
				(node: { props: { testID?: unknown } }) => node.props.testID === "drill-in-header-exit",
			),
		).toHaveLength(1);
		expect(
			rejectionButtons.filter(
				(node: { props: { testID?: unknown } }) => node.props.testID !== "drill-in-header-exit",
			),
		).toHaveLength(1);
		view.unmount();
	});

	// T1 (R1; 4.6-COMP-001): the action-bar inventory. The bar is consumed, not
	// invented — the DS multi-action geometry (equal-width calm row, icon-with-
	// label) is the shipped ActionBar's own behavior observed at the rendered
	// seam; G01's zero-diff census pins no packages/ui-native change.
	test("4.6-C01 [P1] action-bar inventory (T1): exactly two actions '↑ Share' / '✎ Edit' — frozen labels byte-exact from the string table, rendered glyphs, equal-width calm row by UNMODIFIED ActionBar consumption, rendered action-bar-action-{key} testIDs; exactly one back chrome; found body unchanged; the reading order gains the Share → Edit tail", async () => {
		const view = await renderFound46(FULL_ROW);
		// RED: no action bar exists — the page renders none (R1).
		expect(screen.queryByTestId("action-bar")).toBeTruthy();
		// Frozen copy census: the four founder-frozen values exist as string-table
		// cells (DEV Task 2 adds them; the loose census never guesses key names).
		for (const frozen of [
			ACTION_SHARE_LABEL,
			ACTION_EDIT_LABEL,
			ACTION_SHARE_ICON,
			ACTION_EDIT_ICON,
		]) {
			expect(tableValues()).toContain(frozen);
		}
		// Rendered seam: the 2.2 spec's entry-detail-share/-edit Object IDs map
		// through the shared ActionBar's action-bar-action-{key} scheme (mapping
		// noted in the story spec; the component is never forked).
		expect(screen.queryByTestId("action-bar-action-share")).toBeTruthy();
		expect(screen.queryByTestId("action-bar-action-edit")).toBeTruthy();
		expect(screen.queryByTestId("action-bar-action-share-label")).toBeTruthy();
		expect(screen.queryByTestId("action-bar-action-edit-label")).toBeTruthy();
		expect(screen.queryByTestId("action-bar-action-share-icon")).toBeTruthy();
		expect(screen.queryByTestId("action-bar-action-edit-icon")).toBeTruthy();
		// EXACTLY two actions — no third control, no overflow. 4.6 DEV correction
		// (scaffold-oracle defect class, never executed green at scaffold): the
		// raw findAll census also visits RN HOST duplicates of the DS Pressables
		// (6 nodes for 2 actions); the RNTL query API is the deduplicated
		// composite surface — same "exactly two" semantics, counted correctly.
		const actions = screen.queryAllByTestId(/^action-bar-action-(share|edit)$/);
		expect(actions).toHaveLength(2);
		// Byte-exact frozen labels + rendered glyphs at the label/icon seams.
		expect(
			within(screen.getByTestId("action-bar-action-share")).getByText(ACTION_SHARE_LABEL),
		).toBeTruthy();
		expect(
			within(screen.getByTestId("action-bar-action-edit")).getByText(ACTION_EDIT_LABEL),
		).toBeTruthy();
		expect(
			within(screen.getByTestId("action-bar-action-share")).getByText(ACTION_SHARE_ICON),
		).toBeTruthy();
		expect(
			within(screen.getByTestId("action-bar-action-edit")).getByText(ACTION_EDIT_ICON),
		).toBeTruthy();
		// A11Y-3.2-01 (SR matrix): each action exposes ONE accessible name — the
		// frozen visible label; the ↑/✎ glyph carries no accessible name of its
		// own (never a shared SR label; native traversal stays B01 pending).
		for (const [key, label, icon] of [
			["share", ACTION_SHARE_LABEL, ACTION_SHARE_ICON],
			["edit", ACTION_EDIT_LABEL, ACTION_EDIT_ICON],
		] as const) {
			const action = screen.getByTestId(`action-bar-action-${key}`);
			expect(action.props.accessibilityRole).toBe("button");
			expect(action.props.accessibilityLabel).toBe(label);
			expect(
				screen.getByTestId(`action-bar-action-${key}-icon`).props.accessibilityLabel,
			).toBeUndefined();
			expect(within(action).getByText(icon)).toBeTruthy();
		}
		// Story 4.6 wave-1 remediation (risk-accessibility/action-bar-merged-
		// element-composition): each action composes ONE merged accessibility
		// element on the chip-group/verdict read-mode precedent (4.5-O1) — the
		// host control is the ONLY accessible element carrying the frozen
		// visible label as its accessible name, and the icon/label Text children
		// are excluded from separate traversal (accessible={false}), never
		// separately focusable duplicates of the name.
		for (const [key, label] of [
			["share", ACTION_SHARE_LABEL],
			["edit", ACTION_EDIT_LABEL],
		] as const) {
			const merged = screen.getByTestId(`action-bar-action-${key}`);
			expect(merged.props.accessible).toBe(true);
			expect(merged.props.accessibilityLabel).toBe(label);
			expect(screen.getByTestId(`action-bar-action-${key}-icon`).props.accessible).toBe(false);
			expect(screen.getByTestId(`action-bar-action-${key}-label`).props.accessible).toBe(false);
		}
		// Zero additional accessible elements in the bar: the only accessible
		// nodes in the bar's subtree are the two action controls themselves.
		// Raw findAll also visits RN host duplicates of the DS Pressables (C01's
		// recorded scaffold-oracle class) — the census deduplicates by the
		// forwarded action testID, so the semantics survive any duplication
		// factor while still proving "no other accessible element exists".
		const barAccessibleIds = screen
			.getByTestId("action-bar")
			.findAll((node: { props: { accessible?: unknown } }) => node.props.accessible === true)
			.map((node: { props: { testID?: unknown } }) => String(node.props.testID));
		expect([...new Set(barAccessibleIds)].sort()).toEqual([
			"action-bar-action-edit",
			"action-bar-action-share",
		]);
		// Equal-width calm row: the shipped multi-action DS geometry (flex: 1 per
		// action) observed at the rendered seam — UNMODIFIED ActionBar consumption.
		for (const key of ["share", "edit"]) {
			const layers = styleLayers(screen.getByTestId(`action-bar-action-${key}`).props.style);
			expect(layers.some((layer) => layer.flex === 1)).toBe(true);
		}
		// Exactly one back chrome with the consumed exit label; the found body is
		// unchanged (identity block still renders).
		expect(screen.getAllByTestId("drill-in-header-exit")).toHaveLength(1);
		expect(screen.getByTestId("drill-in-header-exit").props.accessibilityLabel).toBe(
			strings.backActionLabel,
		);
		expect(screen.getByText("Ardbeg Uigeadail")).toBeTruthy();
		// SR reading order: the 4.5 order gains the interactive Share → Edit tail
		// AFTER the body (2.2 spec §260; epic SR matrix row 4.6).
		const readingOrder = [
			"←",
			"Ardbeg Uigeadail",
			ACTION_SHARE_ICON,
			ACTION_SHARE_LABEL,
			ACTION_EDIT_ICON,
			ACTION_EDIT_LABEL,
		];
		const contents = textNodes(view)
			.map((node) => node.props.children)
			.filter((child): child is string => typeof child === "string");
		const order = readingOrder.map((needle) => contents.indexOf(needle));
		order.forEach((index, position) => {
			if (index < 0)
				throw new Error(
					`reading-order element missing from the mounted tree: ${readingOrder[position]}`,
				);
		});
		expect([...order].sort((a, b) => a - b)).toEqual(order);
	});

	// T5 (R4): the focus-return re-read committing missing drops the stale body
	// and renders the full-page Quiet Error — stale rows never shown beside it.
	test("4.6-C04 [P1] found → error on focus-return (T5): the re-read committing missing drops the stale body and renders the full-page Quiet Error — stale rows never shown beside it, the chrome stays", async () => {
		await renderFound46(FULL_ROW);
		expect(screen.getByText("Ardbeg Uigeadail")).toBeTruthy();
		mockRead.mockResolvedValue(null);
		await act(async () => {
			__control.focus("child");
		});
		await act(async () => {
			__control.focus("root");
		});
		await waitFor(() => expect(mockRead).toHaveBeenCalledTimes(2));
		await flushProjection();
		// RED: the error arm does not exist — the transition cannot paint it (R4).
		expect(screen.queryByText(strings.errorEntryNotFound)).toBeTruthy();
		// Stale rows dropped — never shown beside the error; the placeholder is
		// replaced, not parallel.
		expect(screen.queryByText("Ardbeg Uigeadail")).toBeNull();
		expect(screen.queryByText(strings.entryDetailPlaceholderBody)).toBeNull();
		expect(screen.getAllByTestId("drill-in-header-exit")).toHaveLength(1);
		// Story 4.6 wave-1 remediation (tq46.error-state-furniture-census): the
		// T5 error arm carries the same furniture census — no action bar, and
		// exactly the drill-in exit + the error Back as the page's pressables.
		expect(screen.queryByTestId("action-bar")).toBeNull();
		const t5Buttons = screen.queryAllByRole("button");
		expect(t5Buttons).toHaveLength(2);
		expect(
			t5Buttons.filter(
				(node: { props: { testID?: unknown } }) => node.props.testID === "drill-in-header-exit",
			),
		).toHaveLength(1);
		const t5Backs = t5Buttons.filter(
			(node: { props: { testID?: unknown } }) => node.props.testID !== "drill-in-header-exit",
		);
		expect(t5Backs).toHaveLength(1);
		expect(t5Backs[0]!.props.accessibilityLabel).toBe(strings.errorEntryNotFoundAction);
	});

	// T6 (R4): the focus-return re-read finding the reappeared entry restores
	// the found body AND the action bar (the error state is the precondition).
	test("4.6-C04 [P1] error → found on focus-return (T6): the re-read finding the reappeared entry restores the found body AND the action bar — the error never lingers", async () => {
		await renderNotFound46();
		// Precondition: the committed error state exists (RED: today the
		// placeholder paints — the error arm does not exist).
		expect(screen.queryByText(strings.errorEntryNotFound)).toBeTruthy();
		mockRead.mockResolvedValue(FULL_ROW);
		await act(async () => {
			__control.focus("child");
		});
		await act(async () => {
			__control.focus("root");
		});
		await waitFor(() => expect(mockRead).toHaveBeenCalledTimes(2));
		await flushProjection();
		// RED: the restored body brings the action bar back.
		expect(screen.queryByTestId("action-bar")).toBeTruthy();
		expect(screen.getByText("Ardbeg Uigeadail")).toBeTruthy();
		expect(screen.queryByText(strings.errorEntryNotFound)).toBeNull();
		expect(screen.queryByText(strings.entryDetailPlaceholderBody)).toBeNull();
	});

	// Hold guard (monotonic flag, 4.4 precedent): a focus-return re-read that
	// has not committed holds the previous found body — no flash to the
	// placeholder, the error, or a blank (protective green at scaffold).
	test("4.6-C04 [P1] hold guard (monotonic firstReadLanded semantics, 4.4 precedent): a focus-return re-read that has not committed holds the previous found body — no flash to the placeholder, the error, or a blank", async () => {
		await renderFound46(FULL_ROW);
		const pending = deferred<EntryRow | null>();
		mockRead.mockImplementation(() => pending.promise);
		await act(async () => {
			__control.focus("child");
		});
		await act(async () => {
			__control.focus("root");
		});
		await waitFor(() => expect(mockRead).toHaveBeenCalledTimes(2));
		// Previous rows hold until the commit lands (green now — 4.5 holds the
		// row state; the 4.6 gate inherits the same monotonic semantics).
		expect(screen.getByText("Ardbeg Uigeadail")).toBeTruthy();
		expect(screen.queryByText(strings.errorEntryNotFound)).toBeNull();
		expect(screen.queryByText(strings.entryDetailPlaceholderBody)).toBeNull();
		await act(async () => {
			pending.resolve(null);
			await Promise.resolve();
			await Promise.resolve();
			await Promise.resolve();
		});
		// Story 4.6 wave-1 remediation (tq46.hold-guard-unasserted-tail): the
		// post-resolve state is asserted — the hold was never a permanent
		// suppression; the trailing flush commits the not-found read and the
		// held body is replaced by the full-page Quiet Error.
		expect(screen.queryByText("Ardbeg Uigeadail")).toBeNull();
		expect(screen.queryByText(strings.errorEntryNotFound)).toBeTruthy();
		expect(screen.queryByText(strings.entryDetailPlaceholderBody)).toBeNull();
	});

	// T7 (R5): the Share handoff — encoded, ID-only, to the placeholder stub.
	// Story 4.6 wave-1 remediation (tq46.share-encoding-asymmetry): the arm
	// drives the encoding-NEEDING fixture so both handoff closures carry a real
	// encoding oracle (the Edit arm's asymmetry is closed).
	test("4.6-C05 [P1] Share tap (T7) pushes exactly the encoded entry-ID-only path to the placeholder destination — no query params, exactly one push; the encoding is real (unsafe id characters never leak raw)", async () => {
		await renderFound46(FULL_ROW, FIXT_ID_NEEDS_ENCODING);
		// RED: no Share action exists to tap (R5).
		const user = userEvent.setup();
		await user.press(screen.getByTestId("action-bar-action-share"));
		expect(__control.calls[__control.calls.length - 1]).toEqual({
			method: "push",
			args: [`/entry/${encodeURIComponent(FIXT_ID_NEEDS_ENCODING)}/share`],
		});
		// The handoff carries the id and NOTHING else (ID-only crossing, AD-13);
		// the raw id never appears unencoded in the pushed path.
		const pushes = __control.calls.filter((call) => call.method === "push");
		expect(pushes).toHaveLength(1);
		expect(pushes[0]!.args[0]!.includes("?")).toBe(false);
		expect(pushes[0]!.args[0]).not.toContain(FIXT_ID_NEEDS_ENCODING);
	});

	// T8 (R5): the Edit handoff — the encoding is real (unsafe characters never
	// leak raw into the pushed path).
	test("4.6-C05 [P1] Edit tap (T8) pushes exactly the encoded entry-ID-only path; the encoding is real (unsafe id characters never leak raw)", async () => {
		await renderFound46(FULL_ROW, FIXT_ID_NEEDS_ENCODING);
		// RED: no Edit action exists to tap (R5).
		const user = userEvent.setup();
		await user.press(screen.getByTestId("action-bar-action-edit"));
		expect(__control.calls[__control.calls.length - 1]).toEqual({
			method: "push",
			args: [`/entry/${encodeURIComponent(FIXT_ID_NEEDS_ENCODING)}/edit`],
		});
		// The raw id never appears unencoded in the pushed path.
		expect(__control.calls[__control.calls.length - 1]!.args[0]).not.toContain(
			FIXT_ID_NEEDS_ENCODING,
		);
	});

	// AC2 (guard): the negative-inventory census — green at the pre-change
	// shape (exactly the back chrome exists), load-bearing as the actions land
	// (every interactive element must be the chrome or an action-bar action).
	test("4.6-C06 [P1] negative-inventory census (AC2; protective guard): every role-button element is the back chrome or an action-bar action; zero delete/inline/related/external surfaces, zero custom long-press handlers, chips/sliders stay non-interactive read mode, no loading chatter", async () => {
		const view = await renderFound46(FULL_ROW);
		// Pressable/role census: every role-button node is a sanctioned control —
		// the drill-in exit today; the two action-bar actions once they land.
		const buttons = view.UNSAFE_queryAllByProps({ accessibilityRole: "button" });
		expect(buttons.length).toBeGreaterThanOrEqual(1);
		for (const node of buttons) {
			const testID = typeof node.props.testID === "string" ? node.props.testID : "";
			expect(testID === "drill-in-header-exit" || testID.startsWith("action-bar-action-")).toBe(
				true,
			);
		}
		expect(screen.getAllByTestId("drill-in-header-exit")).toHaveLength(1);
		// Negative inventory: no delete, inline-edit, related-entries rail, or
		// external deep-link affordance anywhere in the mounted tree.
		expect(screen.queryAllByText(/delete|related|https?:\/\/|www\./i)).toHaveLength(0);
		// No custom long-press menu anywhere (the OS notes-copy path is the notes
		// Text's own selectable seam — C07): zero onLongPress handlers on ANY node.
		const longPresses = view.root.findAll(
			(node: { props: { onLongPress?: unknown } }) => node.props.onLongPress !== undefined,
		);
		expect(longPresses).toHaveLength(0);
		// Chips stay non-interactive read mode (4.5-C04 re-assertion).
		for (const label of ["Smoke", "Vanilla", "retired-smoked-plum"]) {
			expect(screen.queryByRole("button", { name: label })).toBeNull();
		}
		expect(screen.queryAllByTestId(/chip-checkmark/)).toHaveLength(0);
		expect(screen.queryAllByRole("checkbox")).toHaveLength(0);
		// Sliders stay non-adjustable read rows (4.5-C03 re-assertion).
		expect(view.UNSAFE_queryAllByProps({ accessibilityRole: "adjustable" })).toHaveLength(0);
		// No loading chatter (NFR-3): no spinner/skeleton/toast surface.
		expect(
			view.root.findAll((node: { type: unknown }) => node.type === ActivityIndicator),
		).toHaveLength(0);
		expect(screen.queryAllByTestId(/spinner|skeleton|toast/i)).toHaveLength(0);
		expect(announceSpy).not.toHaveBeenCalled();
	});

	// AC1c (R6): the notes OS-native copy seam — selectable on the notes body
	// Text; the native copy sheet is 4.6-E2E-001/B01 pending/no-claim.
	test("4.6-C07 [P1] notes OS-native copy seam: the notes body Text carries selectable; no custom long-press handler exists anywhere on the page", async () => {
		const view = await renderFound46(FULL_ROW);
		expect(screen.getByText(NOTES_BODY)).toBeTruthy();
		// RED: the notes Text does not carry selectable — the OS selection/copy
		// path cannot engage (R6).
		expect(screen.getByTestId("entry-detail-notes-body").props.selectable).toBe(true);
		// Protective negative: zero custom long-press handlers on the page.
		const longPresses = view.root.findAll(
			(node: { props: { onLongPress?: unknown } }) => node.props.onLongPress !== undefined,
		);
		expect(longPresses).toHaveLength(0);
	});

	// T4 (R7): return-from-Edit re-read/re-render. RED because no Edit action
	// exists to return from; the green-phase remainder pins the fresh-truth
	// re-render and the 4.1 callback-stability lesson.
	test("4.6-C08 [P1] return-from-Edit re-read/re-render (T4): the Edit handoff is the only entry into the return arm — the re-render exposes ONLY fresh truth and the two new onPress closures stay referentially stable across it", async () => {
		await renderFound46(FULL_ROW);
		const readsAtStart = mockRead.mock.calls.length;
		// RED: no Edit action exists — the return-from-Edit arm cannot start (R7).
		const user = userEvent.setup();
		await user.press(screen.getByTestId("action-bar-action-edit"));
		// The press is a push, not a re-read (the child owns the stack).
		expect(mockRead.mock.calls.length).toBe(readsAtStart);
		expect(__control.calls[__control.calls.length - 1]).toEqual({
			method: "push",
			args: [`/entry/${encodeURIComponent(FIXT_ID)}/edit`],
		});
		// Green-phase remainder: the unchanged focus lifecycle re-reads on the
		// return and the re-rendered body is ONLY fresh truth.
		mockRead.mockResolvedValue({
			id: FIXT_ID,
			data: { ...FULL_ROW.data, name_override: "Glenmorangie Signet" },
		});
		await act(async () => {
			__control.focus("child");
		});
		await act(async () => {
			__control.focus("root");
		});
		await waitFor(() => expect(mockRead.mock.calls.length).toBe(readsAtStart + 1));
		await flushProjection();
		expect(screen.getByText("Glenmorangie Signet")).toBeTruthy();
		expect(screen.queryByText("Ardbeg Uigeadail")).toBeNull();
		// 4.1 lesson: the two new onPress closures stay referentially stable
		// across the fresh-truth re-render (identity captured before/after).
		const shareBefore = screen.getByTestId("action-bar-action-share").props.onPress;
		const editBefore = screen.getByTestId("action-bar-action-edit").props.onPress;
		mockRead.mockResolvedValue(FULL_ROW);
		await act(async () => {
			__control.focus("child");
		});
		await act(async () => {
			__control.focus("root");
		});
		await waitFor(() => expect(mockRead.mock.calls.length).toBe(readsAtStart + 2));
		await flushProjection();
		expect(screen.getByTestId("action-bar-action-share").props.onPress).toBe(shareBefore);
		expect(screen.getByTestId("action-bar-action-edit").props.onPress).toBe(editBefore);
	});

	// Preservation re-pin (explicit 4.6 reason): the 2.4 doorway/seam/chrome
	// contracts must ride UNCHANGED through the 4.6 action chrome + gated error
	// arm — param-change re-reads once more with the NEW id (ID-only shape),
	// focus-return re-reads once more, and a deferred stale result resolving
	// after the newer read never re-adopts.
	test("4.6-C08 [P1] preservation re-pin (explicit 4.6 reason): the doorway, seam, and chrome contracts ride unchanged through the 4.6 chrome — param-change re-reads exactly once more with the NEW id (ID-only shape), focus-return re-reads exactly once more, and a deferred stale result never wins", async () => {
		mockRead.mockResolvedValue(FULL_ROW);
		__control.setParams({ id: FIXT_ID });
		const view = render(<EntryDetail />);
		await act(async () => {
			__control.focus("root");
		});
		await waitFor(() => expect(mockRead).toHaveBeenCalledTimes(1));
		// Param change: exactly one more read, with the NEW id, ID-only shape.
		await act(async () => {
			__control.setParams({ id: FIXT_ID_SECOND });
		});
		await waitFor(() => expect(mockRead).toHaveBeenCalledTimes(2));
		expect(mockRead.mock.calls[1]![1]).toBe(FIXT_ID_SECOND);
		for (const call of mockRead.mock.calls) {
			expect(call.length).toBe(2);
			expect(typeof call[0]).toBe("object");
			expect(call[0]).not.toBeNull();
		}
		// Focus return: exactly one more read (the mounted screen re-reads).
		await act(async () => {
			__control.focus("child");
		});
		await act(async () => {
			__control.focus("root");
		});
		await waitFor(() => expect(mockRead).toHaveBeenCalledTimes(3));
		expect(mockRead.mock.calls[2]![1]).toBe(FIXT_ID_SECOND);
		// Stale-suppression re-pin: a deferred STALE result resolving after the
		// newer read never re-adopts — the cancelled closure loses and the newer
		// truth wins the re-render.
		const stale = deferred<EntryRow>();
		const fresh = deferred<EntryRow>();
		let phaseCalls = 0;
		mockRead.mockImplementation(() => {
			phaseCalls += 1;
			return phaseCalls === 1 ? stale.promise : fresh.promise;
		});
		await act(async () => {
			__control.setParams({ id: FIXT_ID });
		});
		await waitFor(() => expect(mockRead).toHaveBeenCalledTimes(4));
		await act(async () => {
			__control.setParams({ id: FIXT_ID_SECOND });
		});
		await waitFor(() => expect(mockRead).toHaveBeenCalledTimes(5));
		fresh.resolve({
			id: FIXT_ID_SECOND,
			data: { ...FULL_ROW.data, name_override: "Springbank 15" },
		});
		await flushProjection();
		stale.resolve(FULL_ROW);
		await flushProjection();
		expect(mockRead).toHaveBeenCalledTimes(5);
		expect(screen.getByText("Springbank 15")).toBeTruthy();
		expect(screen.queryByText("Ardbeg Uigeadail")).toBeNull();
		view.unmount();
	});
});
