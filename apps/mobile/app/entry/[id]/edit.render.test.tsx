// UNIT-LEVEL (mocked expo-router + store bridges) — never cited as native navigation/routing proof.
//
// ATDD Story 4.6 — C05 (4.6-COMP-001 handoff destination; T8): the /edit
// placeholder stub (4.7 replaces the body; E6 owns /share's counterpart).
// Created at scaffold time per the brief's step-5 dispatch: the route module
// does not exist yet, so the arm below fails on the NAMED module-absence
// oracle (the 4.5 loadProjectionModule precedent — dynamic import, never a
// load crash); the behavioral green runs land with DEV Task 3.
//
// Destination contract under proof (AD-13 ID-only crossing): ID from ROUTE
// PARAMS ONLY (no props, no store read), back-only DrillInHeader chrome with
// EXACTLY ONE exit (exit label backActionLabel; title reuses the frozen
// action-label cell — the settings precedent: one concept, one key), the
// string-keyed placeholder body (DEV-final one-liner under the voice rules,
// settingsPlaceholderBody precedent — NOT founder-frozen: the suite pins
// string-table MEMBERSHIP, never invented copy), token-only styling, ≥44pt/48dp
// back target, no params mutation, no destination logic.
//
// STORY 4.7 RE-PIN (explicit reason — 4.6 placeholder-arm precedent): the
// C05 stub describe below is the scaffold-phase pin of the stub's chrome
// contract ONLY (params-only ID, back-only DrillInHeader, no tab chrome).
// Its placeholder-body membership assertion RETIRES with Story 4.7's DEV
// Task 4 verified body replacement (`entryEditPlaceholderBody` then holds
// zero production consumers — remove-or-tombstone with receipts per the
// frozen-copy table). The chrome pins survive 4.7 byte-for-byte.
//
// Story 4.7 ATDD RED scaffolds (Task 1; interleave contract): the
// "Story 4.7 edit entry: full editability & type re-key" describe below hosts
// C01–C09 against the CONTRACTED 4.7 behavior while the route still renders
// the 4.6 placeholder stub — every behavioral arm fails on the named absence
// (no form, no read, no error surface), never on import/compile/skip/zero-work.
// The seam mock registers against the same specifier the route imports, so
// post-DEV the same arms exercise the real page over the mocked seam.

import { platformConstants } from "@forgetfuldrinker/design-tokens";
import { deriveEntryName, VERDICTS } from "@forgetfuldrinker/domain";
import { BipolarSlider, ChipGroup, VerdictSelector } from "@forgetfuldrinker/ui-native";
import { afterEach, beforeEach, describe, expect, jest, test } from "@jest/globals";
import { act, fireEvent, render, screen, userEvent, within } from "@testing-library/react-native";
import type { ComponentType } from "react";
// Story 4.8 render-lane additions (Alert/AppState/BackHandler are the 3.8
// dual-path/lifecycle simulation levers; ScrollView pins the one scroll
// container around the 4.8 bar).
import {
	AccessibilityInfo,
	ActivityIndicator,
	Alert,
	AppState,
	BackHandler,
	KeyboardAvoidingView,
	Platform,
	ScrollView,
	Text,
	TextInput,
} from "react-native";

import { __control } from "../../../src/__mocks__/expo-router.ts";
import { createDraftRuntime, type StoreRuntime } from "../../../src/data/connection.ts";
import type { EntryRow } from "../../../src/data/entry-read.ts";
import { flavorOptions } from "../../../src/data/flavor-options.ts";
import { getOriginOptionsForType, originIdFromLabel } from "../../../src/data/origin-options.ts";
import * as runtimeAccess from "../../../src/data/runtime-access.ts";
import { createWriteQueue } from "../../../src/data/writer.ts";
import { FlavorPicker } from "../../../src/log/flavor-picker.tsx";
import { strings } from "../../../src/strings/en.ts";

// The seam double: T1's read-lifecycle proof rides on its recorded call shape
// (single doorway — the route passes the route-param id and nothing else).
jest.mock("../../../src/data/entry-read.ts", () => ({
	readEntryRow: jest.fn(async () => null),
}));

import { readEntryRow } from "../../../src/data/entry-read.ts";
import EntryEdit47 from "./edit.tsx";

const mockRead47 = jest.mocked(readEntryRow);

// Frozen action-label copy (PRD FR-22 block; 2.2 spec §7). Story 4.6 wave-1
// remediation (tq46.string-cell-binding-unpinned): the typed cell exists —
// the suite binds to the NAMED string-table cell instead of the scaffold's
// key-agnostic literal.
const FROZEN_TITLE = strings.entryDetailEditLabel;

type StubModule = { default?: unknown } & Record<string, unknown>;

// 4.6 DEV correction (scaffold-oracle defect class, recorded): jest's dynamic
// `import()` cannot load an EXISTING module without --experimental-vm-modules
// (TypeError rethrow — the oracle could only ever produce the RED). The
// module-absence SEMANTICS are unchanged: `jest.requireActual` resolves the
// real sibling route and throws the same "Cannot find module" error when it is
// absent, so null still means exactly "the named route module does not exist".
function loadStubModule(): StubModule | null {
	const modulePath = "./edit.tsx";
	try {
		return jest.requireActual<StubModule>(modulePath);
	} catch (error) {
		if (error instanceof Error && /Cannot find module|ERR_MODULE_NOT_FOUND/.test(error.message))
			return null;
		throw error;
	}
}

function stringChildren(instance: { props: { children?: unknown } }): string[] {
	const children = instance.props.children;
	if (typeof children === "string") return [children];
	if (Array.isArray(children)) {
		return children.flatMap((child: unknown) => (typeof child === "string" ? [child] : []));
	}
	return [];
}

// F005 (H5): the C05 stub + 4.7 editability arms stay in this file; the
// 4.8 save/cancel/failure/interruption arms live in
// edit-save.render.test.tsx.

describe("C05 stub destination: /entry/[id]/edit (unit-level)", () => {
	// STORY 4.7 RE-PIN (explicit reason — 4.6 placeholder-arm precedent): the
	// placeholder-body membership pin below RETIRED with 4.7's verified body
	// replacement — `entryEditPlaceholderBody` is TOMBSTONED (zero production
	// consumers; the anti-regression oracle retained, the 4.6
	// entryDetailPlaceholderBody posture; decision + receipts in the story
	// record). The body pins became: the retired stub body never renders and
	// the route param never leaks as copy. The params-only, back-only-chrome,
	// no-tab-chrome, exit-label/target, and frozen-title pins are 4.7-contracted
	// chrome and survive byte-for-byte — now proven over the REAL read-gated
	// page: the found-form commit renders the titled chrome (the bare/error
	// pre-commit and gated-error arms are pinned in the 4.7 describe below).
	test("4.6-C05 [P1] the edit destination exists with params-only input, back-only chrome, and the frozen action-label title (4.7 re-pin: the verified body replacement retires the placeholder-body membership)", async () => {
		// NAMED module-presence oracle (never a load crash): non-null means the
		// named route module exists (see loadStubModule above).
		const mod = loadStubModule();
		expect(mod).not.toBeNull();
		const Screen = mod!.default as ComponentType;
		// ID from ROUTE PARAMS ONLY: the component receives NO props — the mock's
		// params channel is the sole input (the destination reads nothing else).
		const id = "FIXT-ENTRY-0001";
		// The found-form commit: a readable stored row so the titled-chrome arm
		// proves the real page's header contract (the bare pre-commit and gated
		// error arms carry their own pins in the 4.7 describe below).
		mockRead47.mockResolvedValue({
			id,
			data: { type: "scotch", verdict: "Loved", logged_at: "2026-07-30T23:30:00.000Z" },
		} as EntryRow);
		__control.setParams({ id });
		render(<Screen />);
		await act(async () => {
			await Promise.resolve();
			await Promise.resolve();
			await Promise.resolve();
		});
		// Back-only chrome: EXACTLY ONE leading exit, no tab/global chrome.
		expect(screen.queryByTestId("drill-in-header")).toBeTruthy();
		expect(screen.getAllByTestId("drill-in-header-exit")).toHaveLength(1);
		expect(screen.queryByTestId("global-bottom-bar")).toBeNull();
		expect(screen.queryByTestId("global-header")).toBeNull();
		// The exit's accessible name is the consumed backActionLabel cell and its
		// target is ≥44pt/48dp (NFR-12; the DS-owned minimum observed at the seam).
		const exit = screen.getByTestId("drill-in-header-exit");
		expect(exit.props.accessibilityLabel).toBe(strings.backActionLabel);
		const exitStyles = Array.isArray(exit.props.style) ? exit.props.style : [exit.props.style];
		const dimensions = exitStyles.flatMap((layer: unknown) =>
			layer !== null && typeof layer === "object" ? [layer as Record<string, unknown>] : [],
		);
		expect(
			dimensions.some((layer) => typeof layer.minWidth === "number" && layer.minWidth >= 44),
		).toBe(true);
		expect(
			dimensions.some((layer) => typeof layer.minHeight === "number" && layer.minHeight >= 44),
		).toBe(true);
		// The title reuses the SAME frozen action-label cell (one concept, one
		// key — settings precedent); byte-exact.
		expect(screen.getByTestId("drill-in-header-title").props.children).toBe(FROZEN_TITLE);
		// The body pins (4.7 re-pin): the retired stub body never renders (the
		// tombstoned cell is the never-renders anti-regression oracle) and the
		// route param never leaks as copy. The chrome's "←" glyph and the title
		// are DS/consumed cells, not body copy.
		const bodyTexts = screen
			.UNSAFE_getAllByType(Text as never)
			.flatMap((node: { props: { children?: unknown } }) => stringChildren(node))
			.filter((value: string) => value !== FROZEN_TITLE && value !== "←");
		expect(bodyTexts.length).toBeGreaterThan(0);
		expect(screen.queryByText(strings.entryEditPlaceholderBody)).toBeNull();
		expect(bodyTexts.join(" ")).not.toContain(id);
		// No destination logic: the page records zero router pushes/navigations.
		expect(
			__control.calls.filter((call) => call.method === "push" || call.method === "navigate"),
		).toHaveLength(0);
	});
});

// ---------------------------------------------------------------------------
// Story 4.7 ATDD RED scaffolds — "Story 4.7 edit entry: full editability &
// type re-key" (C01–C09; brief RED groups R1–R8; interleave-required trio
// R1★/R2★/R4★). Authored against the CONTRACTED 4.7 behavior (story T1–T8
// table + FR-23/FR-24 + 2.3 §2–10) at scaffold time (the route rendered the
// 4.6 placeholder stub): every behavioral arm failed on the NAMED absence —
// the stub read nothing, painted no form, and painted the placeholder body
// where the gated error surface belongs. Oracles are independent (story
// frozen-copy inventory, consumed string-table cells, artifact-derived
// corpora, the domain naming owner) — never production helpers. The nine NEW
// additive string cells landed with DEV Task 2 and their byte-exact
// named-cell halves are bound below exactly as the timing decisions recorded;
// the pre-implementation copy RED gate was the behavioral absence (R6).
// ---------------------------------------------------------------------------

const FIXT_ID_47 = "FIXT-ENTRY-4701";
const FIXT_ID_47_STALE = "FIXT-ENTRY-4702";

// The original body plus the additive Distillery or brand and Bottling name
// sections has TEN SectionLabels, plus the read-only logged-date line (NOT a
// SectionLabel). The price field's visible label is the consumed
// entryDetailPricePaidLabel cell; identity labels are consumed capture cells.
// Journal moves intensity into an accessible disclosure button.
const SECTION_LABEL_COUNT_47 = 9;

const CONSUMED_SECTION_LABELS_47 = [
	strings.logDistilleryLabel,
	strings.logExpressionInputLabel,
	strings.journalHeading,
	strings.entryDetailIntensityLabel,
	strings.entryDetailNotesLabel,
	strings.entryDetailDetailsLabel,
] as const;

// The 4.7 additive section-label cells (DEV Task 2): the four labels 2.2 never
// shows — one key per control (A11Y-3.2-01), byte-parity values (2.3 contract).
const EDIT_SECTION_LABELS_47 = [
	strings.entryEditVerdictLabel,
	strings.entryEditNameLabel,
	strings.entryEditTypeLabel,
	strings.entryEditOriginLabel,
] as const;

const RETIRED_STUB_BODY_47 = strings.entryEditPlaceholderBody;

// PRD FR-23 not-editable SR string (the DEV Task 2 additive cell composes this
// exactly for 2026-07-30; scaffold-phase oracle, never rendered copy here).
const LOGGED_NOT_EDITABLE_SR_47 = "Logged 30 July 2026, not editable";
// 2.2↔2.3 parity visible date for the same instant (UTC day + short month +
// full year behind the consumed entryDetailLoggedTemplate cell).
const LOGGED_VISIBLE_47 = "Logged 30 Jul 2026";

// Artifact-derived corpora rule: never re-typed literals — corpus labels for
// the census and re-key arms come from the bundled validated artifact through
// getOriginOptionsForType (wire ids through the shipped originIdFromLabel).

function row47(overrides: Record<string, unknown> = {}): EntryRow {
	return {
		id: FIXT_ID_47,
		data: {
			type: "scotch",
			distillery: null,
			expression: null,
			name_override: null,
			origin: null,
			flavor_tags: null,
			slider_sweet_dry: null,
			slider_light_full: null,
			slider_smooth_punchy: null,
			verdict: "Loved",
			notes: null,
			price_paid: null,
			logged_at: "2026-07-30T23:30:00.000Z",
			activity_at: "2026-09-16T00:00:00.000Z",
			...overrides,
		},
	};
}

// Sparse: every optional field empty — the inverted-sparse rule's fixture.
const SPARSE_47 = row47();
// Rich: every field carrying stored truth (override name, set sliders with a
// stored ZERO — zero is a value — multiline notes, price as entered).
const RICH_47 = row47({
	name_override: "The Last Pour",
	origin: "islay",
	flavor_tags: JSON.stringify([starter47().id, nonStarter47().id]),
	slider_sweet_dry: 0.25,
	slider_light_full: 0.75,
	slider_smooth_punchy: 0,
	notes: "Sherry depth\nwith a long finish.",
	price_paid: "£85",
});
// Drift: unknown nonblank type + retired origin + retired-CANONICAL (`flavor-`
// shaped) + free-text CUSTOM flavor ids — the 2026-11-06 class split: retired-
// canonical ids render no tile (the note's class), customs render as the
// picker's "Your flavors" tiles; both are HELD verbatim, never a crash.
const DRIFT_47 = row47({
	type: "moonshine",
	origin: "retired-speyside-1983",
	flavor_tags: JSON.stringify(["flavor-smoke", "flavor-retired-oak-1983", "flavor-vanilla"]),
});
// Customs fixture (2026-11-06 spec-exhaustive-flavor-coverage): the free-text
// entry id class — no note, one removable "Your flavors" tile.
const CUSTOMS_47 = row47({
	flavor_tags: JSON.stringify(["flavor-vanilla", "Iced barley sugar"]),
});
// Facts-join name: no override — the distillery/expression join is the display
// name (the story's recorded pre-fill decision).
const FACTS_JOIN_47 = row47({ distillery: "Ardbeg", expression: "Uigeadail" });
// T4's valid re-key fixture: bourbon + "bourbon" (valid under both corpora).
const BOURBON_47 = row47({ type: "bourbon", origin: "bourbon" });
// Automation expansion (4.7-C01 cont.): a stored EXPANDED-family type — the
// read commit must open the Other (+) corpus silently and pre-select the
// stored chip (the drift contrast pins no-chip only for UNKNOWN types).
const EXPANDED_47 = row47({ type: "japanese" });
// Wave-1 remediation (C01 cont.): a stored `other` type — the 3.9
// verdict-only-save class. The load opens the Other (+) corpus silently too:
// the Other chip renders SELECTED, so its re-tap is the single-select []
// (the page's T3 no-op) and without the load expansion the four
// expanded-family types would be unreachable without a destructive detour.
const OTHER_47 = row47({ type: "other" });

const UNREADABLE_47 = [
	{ name: "blank type", overrides: { type: "" } },
	{ name: "verdict outside the locked vocabulary", overrides: { verdict: "Transcendent" } },
	{ name: "unparseable logged_at", overrides: { logged_at: "not-a-timestamp" } },
] as const;

// The consumed-fact text set for C08's named-cell census: every rendered Text
// on the page must be a string-table cell value, a member of this set (the
// rich fixture's consumed data/vocabulary facts), or a flavor-lexicon label —
// anything else is invented copy (the no-helper-text guard's census half).
const RICH_DATA_FACTS_47 = new Set<string>([
	// verdict vocabulary + locked NFR-8 icons (domain/page precedent)
	...VERDICTS,
	"👎",
	"😐",
	"👍",
	"⭐",
	// the scotch corpus's origin labels (artifact order, artifact-derived)
	...getOriginOptionsForType("scotch"),
	// stored-truth facts the form pre-fills (rich fixture)
	"The Last Pour",
	"£85",
	"Sherry depth",
	"with a long finish.",
	LOGGED_VISIBLE_47,
]);
const FLAVOR_LABELS_47 = new Set(flavorOptions.options.map((tag) => tag.label));

function starter47() {
	return flavorOptions.starters[0]!;
}
function nonStarter47() {
	const starterIds = new Set(flavorOptions.starters.map((tag) => tag.id));
	return flavorOptions.options.find((tag) => !starterIds.has(tag.id))!;
}

async function flushRead47() {
	await act(async () => {
		await Promise.resolve();
		await Promise.resolve();
		await Promise.resolve();
	});
}

function announceSpy47() {
	// Scaffold-oracle correction (4.7 DEV, probe-evidenced): the house announce
	// channel is a PERSISTENT auto-mock, and jest.spyOn re-wraps an already
	// mocked property SHARING its cumulative call history — a no-spy test's
	// direct announce (the C06 slider arm's component-owned re-key fires with
	// no spy installed) leaked into the NEXT spy's counts. mockClear() at
	// install isolates every test's spy to its own window.
	return jest
		.spyOn(AccessibilityInfo, "announceForAccessibility")
		.mockClear()
		.mockImplementation(() => {});
}

function rekeyCalls47(announce: { mock: { calls: Array<[string]> } }) {
	return announce.mock.calls.filter((call) => call[0] === strings.logOriginRekeyAnnouncement);
}

interface ChipProps47 {
	mode: string;
	selectionMode?: string;
	adaptiveKey?: unknown;
	onResetAnnouncement?: unknown;
	options: ReadonlyArray<{ id: string; label: string }>;
	selectedValues: string[];
	accessibilityLabel?: string;
	disabled?: boolean;
}

function chipGroups47(): ChipProps47[] {
	return (
		screen.UNSAFE_getAllByType(ChipGroup as never) as unknown as Array<{ props: ChipProps47 }>
	).map((node) => node.props);
}

function typeGroup47(): ChipProps47 | undefined {
	return chipGroups47().find((group) => group.selectionMode === "single-select");
}

function originGroup47(): ChipProps47 | undefined {
	return chipGroups47().find((group) => group.selectionMode === "adaptive-single-select");
}

// Re-pinned 2026-10-31 (cask-complete flavors): the flavor multi-select is the
// always-open visual picker — the selection rides the picker's props (the
// same `selectedValues` shape the ChipGroup carried).
function flavorPicker47():
	| {
			props: {
				selectedValues: string[];
				onSelectionChange: (values: string[]) => void;
			};
	  }
	| undefined {
	const nodes = screen.UNSAFE_getAllByType(FlavorPicker as never) as unknown as Array<{
		props: {
			selectedValues: string[];
			onSelectionChange: (values: string[]) => void;
		};
	}>;
	return nodes[0];
}

function sliders47(): Array<{ props: { mode: string; value: number | null } }> {
	return screen.UNSAFE_getAllByType(BipolarSlider as never) as unknown as Array<{
		props: { mode: string; value: number | null };
	}>;
}

function sliderValues47(): Array<number | null> {
	return sliders47().map((slider) => slider.props.value);
}

interface InputProps47 {
	value?: string;
	placeholder?: string;
	multiline?: boolean;
	editable?: boolean;
}

function textInputs47(): InputProps47[] {
	return (
		screen.UNSAFE_getAllByType(TextInput as never) as unknown as Array<{ props: InputProps47 }>
	).map((node) => node.props);
}

/** The host TextInput elements (fireEvent targets), in tree order. */
function textInputNodes47(): Array<Record<string, unknown>> {
	return screen.UNSAFE_getAllByType(TextInput as never) as unknown as Array<
		Record<string, unknown>
	>;
}

function verdictSelector47():
	| {
			props: {
				mode: string;
				value?: string | null;
				options: ReadonlyArray<{
					value: string;
					word: string;
					icon: string;
					accessibilityLabel: string;
				}>;
			};
	  }
	| undefined {
	const nodes = screen.UNSAFE_getAllByType(VerdictSelector as never) as unknown as Array<{
		props: {
			mode: string;
			value?: string | null;
			options: ReadonlyArray<{
				value: string;
				word: string;
				icon: string;
				accessibilityLabel: string;
			}>;
		};
	}>;
	return nodes[0];
}

/** Deterministic reading-order oracle: every Text child string in tree order. */
function orderedTexts47(): string[] {
	const out: string[] = [];
	const walk = (node: unknown): void => {
		if (node === null || node === undefined) return;
		if (Array.isArray(node)) {
			for (const child of node) walk(child);
			return;
		}
		if (typeof node === "string") {
			out.push(node);
			return;
		}
		if (typeof node !== "object") return;
		// Scaffold-oracle correction (4.7 DEV, two defects): the walk read
		// `props.children`, but react-test-renderer's toJSON() HOISTS children
		// to the node's TOP LEVEL (`{type, props, children}` — props carries no
		// children), so the descent never left the root and every
		// indexOf-based order assertion compared against an empty array; and
		// the walk skipped STRING leaves entirely (no push). Both corrected:
		// the walk descends the toJSON `children` field and collects string
		// leaves in tree order.
		const children = (node as { children?: unknown }).children;
		if (children === undefined) return;
		walk(children);
	};
	walk(screen.toJSON() as never);
	return out;
}

describe("Story 4.7 edit entry: full editability & type re-key (unit-level RED scaffolds)", () => {
	beforeEach(() => {
		mockRead47.mockReset();
		mockRead47.mockImplementation(async () => null);
		__control.reset();
	});

	afterEach(() => {
		jest.restoreAllMocks();
	});

	// R1★ (C01; T1) — ID-only fresh read + full pre-fill, sparse fixture.
	test("4.7-C01 [P1] T1 pre-fill (sparse): the doorway reads the route-param id EXACTLY once and presents the full form in 2.3 verification order — verdict pre-selected, every section present, restore SILENT", async () => {
		const announce = announceSpy47();
		mockRead47.mockResolvedValue(SPARSE_47);
		__control.setParams({ id: FIXT_ID_47 });
		render(<EntryEdit47 />);
		// Single doorway: the seam is called EXACTLY once with the route-param id
		// as the ONLY id input (no forwarded data). RED: the stub reads nothing.
		expect(mockRead47).toHaveBeenCalledTimes(1);
		expect(mockRead47.mock.calls[0]!.length).toBe(2);
		expect(typeof mockRead47.mock.calls[0]![0]).toBe("object");
		expect(mockRead47.mock.calls[0]![0]).not.toBeNull();
		expect(mockRead47.mock.calls[0]![1]).toBe(FIXT_ID_47);
		await flushRead47();
		await user().press(screen.getByTestId("journal-intensity"));
		// The retired stub body never renders (4.7 retires entryEditPlaceholderBody
		// with the verified body replacement — entryDetailPlaceholderBody's 4.6
		// tombstone posture). RED: the placeholder IS the page today.
		expect(screen.queryByText(RETIRED_STUB_BODY_47)).toBeNull();
		// Silent restore: pre-fill never announces (3.8 restore precedent).
		expect(announce).not.toHaveBeenCalled();
		// Every section renders — the four consumed labels byte-exact, the four
		// NEW edit section-label cells byte-exact (DEV Task 2), and the
		// read-only date line.
		for (const label of [...CONSUMED_SECTION_LABELS_47, ...EDIT_SECTION_LABELS_47]) {
			expect(screen.queryByText(label)).not.toBeNull();
		}
		expect(screen.queryByText(LOGGED_VISIBLE_47)).not.toBeNull();
		// 2.3 verification order (SR matrix 4.7): verdict → [name] → type →
		// origin → logged date → flavors → sliders → notes → details.
		const order = orderedTexts47();
		let previous = -1;
		for (const marker of [
			"Loved", // the pre-selected verdict option's word child
			"Scotch", // type chip (logTypeScotch)
			"Islay", // origin chip (scotch corpus, artifact order)
			LOGGED_VISIBLE_47,
			strings.journalHeading,
			strings.logIntensitySweet, // first slider's left endpoint
			strings.entryDetailNotesLabel,
			strings.entryDetailDetailsLabel,
		]) {
			const at = order.indexOf(marker);
			expect(at).toBeGreaterThan(previous);
			previous = at;
		}
		// Verdict edit mode: current value pre-selected, four equal options.
		const selector = verdictSelector47();
		expect(selector).toBeDefined();
		expect(selector!.props.mode).toBe("edit");
		expect(selector!.props.value).toBe("Loved");
		expect(selector!.props.options.map((option) => option.word)).toEqual([...VERDICTS]);
		// Two edit-mode chip groups (type single-select, origin adaptive) and
		// three edit-mode sliders (all hollow here). Re-pinned 2026-10-31
		// (cask-complete flavors): the flavor multi-select is the always-open
		// visual picker, not a third ChipGroup.
		expect(chipGroups47()).toHaveLength(2);
		const origin = originGroup47();
		expect(origin).toBeDefined();
		expect(origin!.mode).toBe("edit");
		expect(origin!.adaptiveKey).toBe("scotch");
		expect(typeof origin!.onResetAnnouncement).toBe("function");
		expect(sliders47()).toHaveLength(3);
		expect(sliderValues47()).toEqual([null, null, null]);
	});

	// R1 (C01; T1) — rich fixture: every field carries stored truth exactly.
	test("4.7-C01 [P1] T1 pre-fill (rich): every field pre-filled from stored truth — name precedence (override → facts-join → empty+placeholder), set sliders with stored ZERO, notes line breaks, price as entered", async () => {
		mockRead47.mockResolvedValue(RICH_47);
		__control.setParams({ id: FIXT_ID_47 });
		render(<EntryEdit47 />);
		await flushRead47();
		await user().press(screen.getByTestId("journal-intensity"));
		await user().press(screen.getByTestId("journal-browse-palate"));
		// RED gate: the form exists (the stub paints the placeholder instead).
		expect(screen.queryByText(RETIRED_STUB_BODY_47)).toBeNull();
		const inputs = textInputs47();
		// Name, the two identity controls, the picker's search field, notes, price.
		expect(inputs).toHaveLength(6); // name, distillery, expression, flavor search, notes, price
		// Derived display name precedence — name_override wins (domain owner).
		const overrideExpected = deriveEntryName({
			typeLabel: "Scotch",
			fallbackTemplate: strings.entryNameFallback,
			nameOverride: "The Last Pour",
		});
		expect(inputs.some((input) => input.value === overrideExpected)).toBe(true);
		// Notes verbatim WITH the author's line break; price as entered.
		expect(inputs.some((input) => input.value === "Sherry depth\nwith a long finish.")).toBe(true);
		expect(inputs.some((input) => input.value === "£85")).toBe(true);
		// Sliders: stored values exactly — the stored ZERO is a value, never unset.
		expect(sliderValues47()).toEqual([0.25, 0.75, 0]);
		// Selections ride stored truth: flavors in stored order (the always-open
		// visual picker's props — re-pinned 2026-10-31, cask-complete flavors).
		const flavors = flavorPicker47();
		expect(flavors).toBeDefined();
		expect(flavors!.props.selectedValues).toEqual([starter47().id, nonStarter47().id]);
		// Verdict pre-selected from the stored verdict.
		expect(verdictSelector47()!.props.value).toBe("Loved");
	});

	test("4.7-C01 [P1] T1 name pre-fill precedence: facts-join (no override) and empty+type-aware-placeholder are the stored-truth fallbacks", async () => {
		// Facts join: distillery + expression present, no override.
		mockRead47.mockResolvedValue(FACTS_JOIN_47);
		__control.setParams({ id: FIXT_ID_47 });
		const view = render(<EntryEdit47 />);
		await flushRead47();
		const joinExpected = deriveEntryName({
			typeLabel: "Scotch",
			fallbackTemplate: strings.entryNameFallback,
			distillery: "Ardbeg",
			expression: "Uigeadail",
		});
		expect(joinExpected).toBe("Ardbeg Uigeadail");
		expect(textInputs47().some((input) => input.value === joinExpected)).toBe(true);
		// Empty name: the field is EMPTY (the type-aware placeholder is a hint,
		// never a value) — pinned in C04.
		view.unmount();
		mockRead47.mockResolvedValue(SPARSE_47);
		render(<EntryEdit47 />);
		await flushRead47();
		const nameField = textInputs47()[0];
		expect(nameField).toBeDefined();
		expect(nameField!.value).toBe("");
	});

	test.each([
		{
			field: "distillery",
			label: strings.logDistilleryLabel,
			next: "Glendalough",
		},
		{
			field: "expression",
			label: strings.logExpressionInputLabel,
			next: "New bottling",
		},
	])(
		"identity correction: $field-only editing dirties the form while Name and the other fact stay untouched",
		async ({ field, label, next }) => {
			const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
			mockRead47.mockResolvedValue(
				row47({
					name_override: "Independent display name",
					distillery: "Grendalough",
					expression: "Old bottling",
				}),
			);
			__control.setParams({ id: FIXT_ID_47 });
			render(<EntryEdit47 />);
			await flushRead47();
			const target = screen.getByLabelText(label);
			const otherLabel =
				field === "distillery" ? strings.logExpressionInputLabel : strings.logDistilleryLabel;
			const other = screen.getByLabelText(otherLabel);
			const otherOriginal = other.props.value;
			expect(target.props.maxLength).toBe(80);
			expect(other.props.maxLength).toBe(80);
			expect(nameFieldHost().props.value).toBe("Independent display name");

			await user().clear(target);
			await user().type(target, next);
			expect(nameFieldHost().props.value).toBe("Independent display name");
			expect(other.props.value).toBe(otherOriginal);
			fireEvent.changeText(target, "x".repeat(81));
			expect(target.props.value).toHaveLength(80);
			await user().press(screen.getByTestId("drill-in-header-exit"));
			expect(alertSpy).toHaveBeenCalledTimes(1);
			expect(__control.calls).not.toContainEqual({ method: "back", args: [] });
		},
	);

	// R1 (C01; T1 drift) — unknown/retired ids held verbatim, never choices.
	test('4.7-C01 [P1] T1 drift: unknown nonblank type holds verbatim with no selected chip; retired origin and retired-CANONICAL flavor ids are HELD in stored order — never rendered as chips/choices/tiles, and free-text customs render as the removable "Your flavors" tile (2026-11-06)', async () => {
		mockRead47.mockResolvedValue(DRIFT_47);
		__control.setParams({ id: FIXT_ID_47 });
		const view = render(<EntryEdit47 />);
		await flushRead47();
		await user().press(screen.getByTestId("journal-browse-palate"));
		// RED gate.
		expect(screen.queryByText(RETIRED_STUB_BODY_47)).toBeNull();
		// Unknown nonblank type: no selected chip, the stored value held verbatim
		// (only an explicit user tap replaces it). Re-pinned 2026-10-31
		// (cask-complete flavors): two chip groups — the flavor multi-select is
		// the always-open visual picker.
		expect(chipGroups47()).toHaveLength(2);
		const typeSelection = typeGroup47();
		expect(typeSelection).toBeDefined();
		expect(typeSelection!.selectedValues).toEqual([]);
		// The moonshine chip label never renders as a choice.
		expect(screen.queryByLabelText("moonshine")).toBeNull();
		// Retired origin id: HELD in the selection, rendered as NO chip, never a
		// choice of the (empty) moonshine corpus.
		expect(originGroup47()!.selectedValues).toEqual(["retired-speyside-1983"]);
		expect(screen.queryByLabelText("retired-speyside-1983")).toBeNull();
		// Held flavor ids: selection carries all three verbatim in stored order
		// (the picker's props — re-pinned 2026-10-31).
		expect(flavorPicker47()!.props.selectedValues).toEqual([
			"flavor-smoke",
			"flavor-retired-oak-1983",
			"flavor-vanilla",
		]);
		// Re-pinned 2026-11-06 (spec-exhaustive-flavor-coverage.md): the
		// RETIRED-CANONICAL `flavor-`-shaped id never becomes a tile — it is
		// the retired-note class (PM-1/PM-3), rendered under the picker.
		expect(screen.queryByLabelText("flavor-retired-oak-1983")).toBeNull();
		view.unmount();

		// The customs class: the free-text id renders as the removable
		// "Your flavors" tile (no retired note — the two classes never
		// double-display).
		mockRead47.mockResolvedValue(CUSTOMS_47);
		__control.setParams({ id: FIXT_ID_47 });
		render(<EntryEdit47 />);
		await flushRead47();
		await user().press(screen.getByTestId("journal-browse-palate"));
		expect(flavorPicker47()!.props.selectedValues).toEqual(["flavor-vanilla", "Iced barley sugar"]);
		const customTile = screen.getByLabelText("Iced barley sugar");
		expect(customTile).toHaveAccessibilityState({ selected: true });
		expect(screen.queryByTestId("edit-flow-retired-flavors")).toBeNull();
		await user().press(customTile);
		expect(flavorPicker47()!.props.selectedValues).toEqual(["flavor-vanilla"]);
	});

	// R1 (C04; T1/T4) — type-aware placeholder until touched + clearing validity.
	test("4.7-C04 [P1] type-aware name placeholder until touched: composes entryNameFallback with the CURRENT type label; recomposes on an untouched re-key; freezes after input; clearing to empty is accepted", async () => {
		mockRead47.mockResolvedValue(SPARSE_47);
		__control.setParams({ id: FIXT_ID_47 });
		const view = render(<EntryEdit47 />);
		await flushRead47();
		// RED gate.
		expect(screen.queryByText(RETIRED_STUB_BODY_47)).toBeNull();
		const placeholderFor = (typeLabel: string) =>
			strings.entryNameFallback.split("{type}").join(typeLabel);
		// Untouched: the placeholder is the CURRENT type-aware hint (and a hint —
		// never a label or value).
		expect(textInputs47()[0]!.placeholder).toBe(placeholderFor("Scotch"));
		// T4: an untouched re-key recomposes the placeholder to the NEW type.
		await user().press(screen.getByLabelText("Rum"));
		expect(textInputs47()[0]!.placeholder).toBe(placeholderFor("Rum"));
		// Until-touched: the first input removes the hint — the field carries the
		// user's value. Wave-1 remediation pin: the FREEZE is asserted, not
		// presumed — the placeholder is absent after input and a type-chip
		// interaction after input must never resurrect it (a dropped
		// `nameTouched` gate at the page's placeholder seam recomposes the hint
		// on every render and fails this arm).
		const nameNode = textInputNodes47()[0];
		expect(nameNode).toBeDefined();
		await user().type(nameFieldHost(), "Ardbeg Corryvreckan");
		expect(textInputs47()[0]!.value).toBe("Ardbeg Corryvreckan");
		expect(textInputs47()[0]!.placeholder).toBeUndefined();
		// The freeze survives a type-chip interaction AFTER input: the selected
		// Rum chip's re-tap (the T3 no-op class) leaves the hint gone.
		await user().press(screen.getByLabelText("Rum"));
		expect(textInputs47()[0]!.placeholder).toBeUndefined();
		expect(textInputs47()[0]!.value).toBe("Ardbeg Corryvreckan");
		// ...and a real re-key after input recomposes nothing either — the
		// until-touched gate is total once touched.
		await user().press(screen.getByLabelText("Scotch"));
		expect(textInputs47()[0]!.placeholder).toBeUndefined();
		expect(textInputs47()[0]!.value).toBe("Ardbeg Corryvreckan");
		// Clearing to empty is VALID everywhere (empty field, empty accepted).
		await user().clear(nameFieldHost());
		expect(textInputs47()[0]!.value).toBe("");
		// The price field is empty-valid too; notes carries NO placeholder.
		// Notes is input index 4 (the identity fields and flavor search precede it).
		const notes = textInputs47()[4]!;
		expect(notes.value).toBe("");
		expect(notes.placeholder).toBeUndefined();
		view.unmount();
	});

	// R2★ (C02; T1) — inverted sparse: every section always present.
	test("4.7-C02 [P1] inverted sparse: with every optional field empty, all sections render as EMPTY EDITABLE controls under their labels — never absent furniture; no spinner/toast anywhere", async () => {
		mockRead47.mockResolvedValue(SPARSE_47);
		__control.setParams({ id: FIXT_ID_47 });
		render(<EntryEdit47 />);
		await flushRead47();
		await user().press(screen.getByTestId("journal-intensity"));
		await user().press(screen.getByTestId("journal-browse-palate"));
		// RED gate: zero section labels exist on the stub.
		const labels = screen.queryAllByTestId("section-label");
		expect(labels).toHaveLength(SECTION_LABEL_COUNT_47);
		// The consumed four byte-exact; the four NEW edit section-label cells
		// (DEV Task 2) byte-exact — 8 SectionLabels in verification order.
		for (const label of [...CONSUMED_SECTION_LABELS_47, ...EDIT_SECTION_LABELS_47]) {
			if (label === strings.entryDetailIntensityLabel)
				expect(screen.getByTestId("journal-intensity")).toHaveAccessibilityState({
					expanded: true,
				});
			else expect(labels.some((node) => node.props.children === label)).toBe(true);
		}
		// Empty = empty EDITABLE controls: three hollow sliders, six enabled
		// text fields (identity fields plus the picker's search included), both
		// chip groups enabled; the
		// sparse OPTIONAL selections (origin/flavors) stay zero-selected.
		expect(sliderValues47()).toEqual([null, null, null]);
		const inputs = textInputs47();
		expect(inputs).toHaveLength(6);
		for (const input of inputs) {
			expect(input.value).toBe("");
			expect(input.editable).not.toBe(false);
		}
		for (const group of chipGroups47()) {
			expect(group.disabled).not.toBe(true);
		}
		// Scaffold-oracle correction (4.7 DEV, explicit reason): the loop's
		// uniform zero-selected half over-extended the inverted-sparse rule to
		// the TYPE group. The sparse fixture's stored type ("scotch") is
		// REQUIRED-field stored truth and pre-fills SELECTED (T1: values =
		// stored truth exactly; C05-T3's "re-tapping the CURRENT type" presumes
		// the current selection; the C01-drift contrast pins no-chip ONLY for an
		// unknown nonblank type). The type group stays enabled and shows the
		// stored truth; the sparse optional selections stay empty.
		expect(typeGroup47()!.selectedValues).toEqual(["scotch"]);
		// Origin's empty corpus presentation: the scotch corpus still renders its
		// options with NOTHING selected (empty editable control, not absence).
		expect(originGroup47()!.selectedValues).toEqual([]);
		// Re-pinned 2026-10-31 (cask-complete flavors): the flavor multi-select
		// is the always-open visual picker's props, not a ChipGroup.
		expect(flavorPicker47()!.props.selectedValues).toEqual([]);
		// No spinner/toast/empty-state furniture (NFR-3; 2.3 §States).
		expect(screen.UNSAFE_queryAllByType(ActivityIndicator as never)).toHaveLength(0);
	});
});

// ---------------------------------------------------------------------------
// Story 4.8 ATDD RED scaffolds — "Story 4.8 edit save/cancel/failure/
// interruption semantics" (C01–C07; brief RED groups R4★–R9; the interleave
// contract's REQUIRED quartet owns R4★ here). Authored against the
// CONTRACTED 4.8 behavior (story S1–S12 + FR-25–FR-28 + 2.3 §1/§11) while the
// page is still the byte-identical 4.7 body: every behavioral arm fails on
// the NAMED absence (no Save bar, no dirty gate, no dialog, no failure
// surface, no lifecycle pins) — never on import/compile/skip/zero-work.
// Protective guards may be green at scaffold time (recorded as guards, never
// faked into REDs): R6's clean-exit half, R9's C07 re-pins + censuses.
//
// COPY TIMING (brief §176) — DEV Task 2 landed: the four NEW string cells now
// exist and their byte-exact-from-string-table halves are bound below (the
// 4.5/4.6/4.7 additive-cell precedent). The scaffold-phase literal oracles are
// retired in favor of the named cells; values remain byte-identical.
// ---------------------------------------------------------------------------
const SAVE_ORACLE_48 = strings.entryEditSaveAction; // PRD FR-25 / 2.3 §11 ("Save")
const DISCARD_TITLE_ORACLE_48 = strings.entryEditDiscardConfirmTitle; // PRD FR-26 / 2.3 §1
const DISCARD_ACTION_ORACLE_48 = strings.entryEditDiscardConfirmAction; // 2.3 §Accessibility (verb)
const KEEP_ACTION_ORACLE_48 = strings.entryEditKeepEditingAction; // 2.3 §Accessibility (verb)

interface Deferred48<T> {
	promise: Promise<T>;
	resolve: (value: T) => void;
	reject: (error: unknown) => void;
}

function deferred48<T>(): Deferred48<T> {
	let resolve!: (value: T) => void;
	let reject!: (error: unknown) => void;
	const promise = new Promise<T>((res, rej) => {
		resolve = res;
		reject = rej;
	});
	return { promise, resolve, reject };
}

interface StatementRecord48 {
	sql: string;
	params: unknown[];
}

/**
 * The store-runtime seam double (the 3.8 harness pattern; the 3.9
 * `log/new.tsx` composition precedent): the page composes its 4.8 update
 * runtime over `getStoreRuntime()`'s shared `database` + `writeQueue`, so the
 * deferred/failing UPDATE gates open the Saving and failure windows through
 * the REAL pipeline post-DEV. Pre-DEV the page never touches it.
 */
function seedStoreRuntime48(options: { hangUpdate?: boolean; failUpdate?: boolean } = {}) {
	const statements: StatementRecord48[] = [];
	const gated: Array<Deferred48<unknown>> = [];
	const database = {
		async getAllAsync(): Promise<readonly unknown[]> {
			return [];
		},
		async runAsync(sql: string, params: readonly unknown[]) {
			statements.push({ sql, params: [...params] });
			if (/^(BEGIN|COMMIT|ROLLBACK)$/i.test(sql)) return undefined;
			if (options.failUpdate && sql.startsWith('UPDATE "entries"')) {
				throw new Error("4.8 harness: edit save failure");
			}
			if (options.hangUpdate && sql.startsWith('UPDATE "entries"')) {
				const gate = deferred48<unknown>();
				gated.push(gate);
				return gate.promise;
			}
			return undefined;
		},
	};
	const writeQueue = createWriteQueue();
	const draft = createDraftRuntime({
		database,
		writeQueue,
		setTimer: (fn: () => void) => setTimeout(fn, 0) as never,
		clearTimer: (id: unknown) => clearTimeout(id as ReturnType<typeof setTimeout>),
	});
	runtimeAccess.setStoreRuntime({
		database,
		meta: {},
		writeQueue,
		draft,
	} as unknown as StoreRuntime);
	return { statements, gated };
}

/**
 * M5/F036: the user-level interaction seam — one fresh userEvent instance per
 * call (RNTL 13.3.3 instances are config-stateless), avoiding per-test scope
 * placement entirely. Typing APIs require HOST TextInputs, so typing sites
 * query the labeled hosts below (the UNSAFE type-lookup nodes fail RNTL's
 * host-component check).
 */
function user() {
	return userEvent.setup();
}

function nameFieldHost() {
	return screen.getByLabelText(strings.entryEditNameLabel);
}

function notesFieldHost() {
	return screen.getByLabelText(strings.entryDetailNotesLabel);
}

function priceFieldHost() {
	return screen.getByLabelText(strings.entryDetailPricePaidLabel);
}

function notesNode48(): {
	props: { multiline?: boolean; value?: string };
} & Record<string, unknown> {
	const nodes = textInputNodes47() as unknown as Array<{ props: { multiline?: boolean } }>;
	const notes = nodes.find((node) => node.props.multiline === true);
	if (!notes) throw new Error("Story 4.8 harness: the notes field is missing");
	return notes as { props: { multiline?: boolean; value?: string } } & Record<string, unknown>;
}

function saveAction48(): ReturnType<typeof screen.getByLabelText> | null {
	const saves = screen.queryAllByLabelText(SAVE_ORACLE_48);
	if (saves.length === 0) return null;
	return saves[0]!;
}

function captureAlert48(): {
	title: unknown;
	buttons: Array<{ text: string; style?: string; onPress?: () => void }>;
} {
	const alertSpy = jest.spyOn(Alert, "alert");
	const call = alertSpy.mock.calls[0];
	if (!call) {
		throw new Error(
			"Story 4.8 RED: the dirty-exit confirm was not shown — no dirty gate exists yet",
		);
	}
	const buttons = (call[2] ?? []) as Array<{ text: string; style?: string; onPress?: () => void }>;
	return { title: call[0], buttons };
}

function styleLayers48(style: unknown): Array<Record<string, unknown>> {
	return Array.isArray(style)
		? (style as Array<Record<string, unknown>>)
		: style !== null && typeof style === "object"
			? [style as Record<string, unknown>]
			: [];
}

function hardwareBackSpy48() {
	const remove = jest.fn();
	const addSpy = jest.spyOn(BackHandler, "addEventListener").mockReturnValue({ remove } as never);
	return { addSpy, remove };
}
