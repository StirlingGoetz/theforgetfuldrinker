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

import { deriveEntryName, VERDICTS } from "@forgetfuldrinker/domain";
import { BipolarSlider, ChipGroup, VerdictSelector } from "@forgetfuldrinker/ui-native";
import { afterEach, beforeEach, describe, expect, jest, test } from "@jest/globals";
import {
	act,
	cleanupAsync,
	fireEvent,
	render,
	screen,
	userEvent,
	within,
} from "@testing-library/react-native";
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
import { CASK_LENS } from "../../../src/data/flavor-casks.ts";
import { flavorOptions } from "../../../src/data/flavor-options.ts";
import { getOriginOptionsForType, originIdFromLabel } from "../../../src/data/origin-options.ts";
import * as runtimeAccess from "../../../src/data/runtime-access.ts";
import { createWriteQueue } from "../../../src/data/writer.ts";
import { announcementGapFor } from "../../../src/log/announcement-serializer.ts";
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
const SECTION_LABEL_COUNT_47 = 10;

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
// shaped) flavor ids — all HELD verbatim (render no chip, never choices),
// never a crash. 2026-11-06: free-text CUSTOM ids render as the picker's
// "Your flavors" tiles (CUSTOMS_47) — the retired note is canonical-only.
const DRIFT_47 = row47({
	type: "moonshine",
	origin: "retired-speyside-1983",
	flavor_tags: JSON.stringify(["flavor-smoke", "flavor-retired-oak-1983", "flavor-vanilla"]),
});
// Customs fixture (2026-11-06 spec-exhaustive-flavor-coverage): free-text
// entry ids — no note, removable "Your flavors" tiles.
const CUSTOMS_47 = row47({
	flavor_tags: JSON.stringify(["flavor-vanilla", "Butterscotch sauce"]),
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
	"2",
	strings.journalIntensityCount.replace("{count}", "3"),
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
// Re-pinned 2026-10-31 (cask-complete flavors): the always-open picker also
// renders the seven lexicon FAMILY names (headers) and the five cask cards'
// signature lines — composed facts derived from the same public modules the
// page consumes (never invented literals).
const FLAVOR_FAMILY_NAMES_47 = new Set<string>(flavorOptions.families.map((group) => group.family));
const CASK_FACTS_47 = new Set<string>(
	CASK_LENS.map((cask) =>
		cask.flavorIds
			.map((id) => flavorOptions.options.find((option) => option.id === id)?.label ?? "")
			.filter((label) => label.length > 0)
			.join(" · "),
	),
);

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

// Re-pinned 2026-10-31 (cask-complete flavors): the flavor chips are now the
// always-open visual picker — the selection rides the picker's props (the
// same `selectedValues` shape the ChipGroup carried).
function flavorPicker47():
	| {
			props: {
				selectedValues: string[];
				onSelectionChange: (values: string[]) => void;
				onCaskLensChange?: (caskId: string | null) => void;
			};
	  }
	| undefined {
	const nodes = screen.UNSAFE_getAllByType(FlavorPicker as never) as unknown as Array<{
		props: {
			selectedValues: string[];
			onSelectionChange: (values: string[]) => void;
			onCaskLensChange?: (caskId: string | null) => void;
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
	maxLength?: number;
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
		expect(Platform.OS).toBe("ios");
		mockRead47.mockReset();
		mockRead47.mockImplementation(async () => null);
		__control.reset();
	});

	afterEach(async () => {
		await cleanupAsync();
		jest.restoreAllMocks();
	});

	// R3 (C03; T1) — logged date read-only, visible + SR composition.
	test("4.7-C03 [P1] logged date read-only: the visible composition is byte-identical to detail (UTC day + short month + full year); the SR exposure is the single non-interactive merged element composing the PRD not-editable string exactly; focus order skips the date", async () => {
		mockRead47.mockResolvedValue(RICH_47);
		__control.setParams({ id: FIXT_ID_47 });
		render(<EntryEdit47 />);
		await flushRead47();
		// RED gate.
		expect(screen.queryByText(RETIRED_STUB_BODY_47)).toBeNull();
		// Visible: byte-identical 2.2 composition (UTC — never local/relative).
		expect(screen.queryByText(LOGGED_VISIBLE_47)).not.toBeNull();
		// SR: the single non-interactive merged element whose accessible name
		// composes the PRD string exactly for 30 July 2026. Named-cell binding
		// (DEV Task 2): the additive full-month {date} template composes the
		// PRD string exactly.
		expect(strings.entryEditLoggedNotEditableTemplate.split("{date}").join("30 July 2026")).toBe(
			LOGGED_NOT_EDITABLE_SR_47,
		);
		const date = screen.getByLabelText(LOGGED_NOT_EDITABLE_SR_47);
		expect(date.props.onPress).toBeUndefined();
		expect(date.props.accessibilityRole).not.toBe("button");
		expect(date.props.accessibilityRole).not.toBe("adjustable");
		expect(date.props.accessibilityActions).toBeUndefined();
		// Reading order: the date sits after origin, before flavors; the
		// keyboard-focus order skips it (no pressable/adjustable semantics above).
		const order = orderedTexts47();
		const dateIndex = order.indexOf(LOGGED_VISIBLE_47);
		const originIndex = order.indexOf("Islay");
		const flavorsIndex = order.indexOf(strings.journalHeading);
		expect(dateIndex).toBeGreaterThan(originIndex);
		expect(flavorsIndex).toBeGreaterThan(dateIndex);
	});

	// R4★ (C05; T3) — idempotent re-tap.
	test("4.7-C05 [P1] T3 idempotent: re-tapping the CURRENT type is a no-op — option set unchanged, nothing cleared, no utterance", async () => {
		const announce = announceSpy47();
		mockRead47.mockResolvedValue(SPARSE_47);
		__control.setParams({ id: FIXT_ID_47 });
		render(<EntryEdit47 />);
		await flushRead47();
		// RED gate: no chips exist on the stub.
		const scotch = screen.queryByLabelText("Scotch");
		expect(scotch).not.toBeNull();
		await user().press(scotch as never);
		const type = typeGroup47();
		expect(type).toBeDefined();
		expect(type!.selectedValues).toEqual(["scotch"]);
		expect(originGroup47()!.selectedValues).toEqual([]);
		expect(announce).not.toHaveBeenCalled();
	});

	// R4★ (C05; T4) — valid re-key preserved silently; empty stays empty.
	// Re-pinned 2026-10-31 (cask-complete flavors): the always-open flavor grid
	// also renders a "Rye" flavor tile, so the ORIGIN style-chip lookups scope
	// to the origin chip group (the type lookups stay page-wide — no flavor
	// label collides with a type name).
	test("4.7-C05 [P1] T4 valid re-key: the selection survives silently (new chips in artifact order, selected chip stays filled); an EMPTY selection stays empty — no preselection seeding, no utterance; the untouched placeholder recomposes", async () => {
		const announce = announceSpy47();
		mockRead47.mockResolvedValue(BOURBON_47);
		__control.setParams({ id: FIXT_ID_47 });
		const first = render(<EntryEdit47 />);
		await flushRead47();
		// RED gate.
		expect(originChip47("Rye")).toBeTruthy();
		// bourbon→rye: "bourbon" is valid under both corpora — preserved.
		expect(originChip47("bourbon")).toHaveAccessibilityState({ selected: true });
		await user().press(originChip47("Rye") as never);
		const origin = originGroup47()!;
		expect(origin.selectedValues).toEqual(["bourbon"]);
		expect(originChip47("bourbon")).toHaveAccessibilityState({ selected: true });
		// Silent: nothing cleared, no utterance.
		expect(announce).not.toHaveBeenCalled();
		// Untouched name placeholder recomposes to the new type (C04's T4 half).
		expect(textInputs47()[0]!.placeholder).toBe(
			strings.entryNameFallback.split("{type}").join("Rye"),
		);
		// Empty stays empty: from the sparse fixture, a re-key clears nothing and
		// seeds nothing (capture's irish→Ireland seeding has NO edit surface).
		announce.mockClear();
		first.unmount();
		__control.reset();
		__control.setParams({ id: FIXT_ID_47 });
		mockRead47.mockResolvedValue(SPARSE_47);
		render(<EntryEdit47 />);
		await flushRead47();
		expect(screen.queryByLabelText("Rum")).not.toBeNull();
		await user().press(screen.getByLabelText("Rum"));
		expect(originGroup47()!.selectedValues).toEqual([]);
		expect(rekeyCalls47(announce)).toHaveLength(0);
	});

	// Re-pinned 2026-10-31 (cask-complete flavors): the always-open grid also
	// renders flavor tiles that share labels with origin style chips (the
	// "Rye"/"bourbon" trio) — the ORIGIN-chip lookups discriminate by the
	// picker's tile testID (tiles carry `flavor-tile-*`; chips carry none).
	function originChip47(label: string): { props: { accessibilityState?: unknown } } {
		const candidates = screen
			.getAllByLabelText(label)
			.filter((node) => typeof (node as { props: { testID?: unknown } }).props.testID !== "string");
		expect(candidates).toHaveLength(1);
		return candidates[0] as { props: { accessibilityState?: unknown } };
	}

	// R4★ (C05; T5) — invalid re-key clears VISIBLY + frozen announcement once.
	test("4.7-C05 [P1] T5 invalid re-key: the stale selection lifts in the same transition — never silently — and the frozen logOriginRekeyAnnouncement fires EXACTLY once through the page announcement serializer (no double-fire on render re-entry); a held retired id clears under the new key too", async () => {
		const announce = announceSpy47();
		mockRead47.mockResolvedValue(RICH_47);
		__control.setParams({ id: FIXT_ID_47 });
		const view = render(<EntryEdit47 />);
		await flushRead47();
		// RED gate.
		expect(screen.queryByLabelText("Rum")).not.toBeNull();
		expect(screen.getByLabelText("Islay")).toHaveAccessibilityState({ selected: true });
		await user().press(screen.getByLabelText("Rum"));
		// Visible lift in the SAME transition: the stale chip is gone, no chip is
		// selected, the rum corpus renders in artifact order.
		expect(screen.queryByLabelText("Islay")).toBeNull();
		expect(originGroup47()!.selectedValues).toEqual([]);
		// The frozen utterance — exactly once per clearing transition.
		expect(rekeyCalls47(announce)).toHaveLength(1);
		// Render re-entry never re-fires it.
		view.rerender(<EntryEdit47 />);
		expect(rekeyCalls47(announce)).toHaveLength(1);
		// A held retired/unknown origin id counts as invalid under the new key.
		announce.mockClear();
		view.unmount();
		__control.reset();
		__control.setParams({ id: FIXT_ID_47 });
		mockRead47.mockResolvedValue(DRIFT_47);
		render(<EntryEdit47 />);
		await flushRead47();
		expect(screen.queryByLabelText("Rum")).not.toBeNull();
		await user().press(screen.getByLabelText("Rum"));
		expect(originGroup47()!.selectedValues).toEqual([]);
		expect(rekeyCalls47(announce)).toHaveLength(1);
	});

	// R5 (C06; T4/T5) — slider-hollow preservation across re-key.
	test("4.7-C06 [P1] re-key never touches intensity: stored nulls stay hollow, stored values (zero included) stay set across a type re-key", async () => {
		mockRead47.mockResolvedValue(RICH_47);
		__control.setParams({ id: FIXT_ID_47 });
		const first = render(<EntryEdit47 />);
		await flushRead47();
		await user().press(screen.getByTestId("journal-intensity"));
		// RED gate.
		expect(screen.queryByLabelText("Rum")).not.toBeNull();
		expect(sliderValues47()).toEqual([0.25, 0.75, 0]);
		await user().press(screen.getByLabelText("Rum"));
		// The cascade is component-owned clear-only-invalid — sliders untouched.
		expect(sliderValues47()).toEqual([0.25, 0.75, 0]);
		// Hollow preservation: from sparse, unset rows stay hollow until touched.
		first.unmount();
		__control.reset();
		__control.setParams({ id: FIXT_ID_47 });
		mockRead47.mockResolvedValue(SPARSE_47);
		render(<EntryEdit47 />);
		await flushRead47();
		await user().press(screen.getByTestId("journal-intensity"));
		expect(sliderValues47()).toEqual([null, null, null]);
		await user().press(screen.getByLabelText("Rum"));
		expect(sliderValues47()).toEqual([null, null, null]);
	});

	// R5 (C06; T6/T8) — field independence + held-id survival through toggles.
	// Sanctioned re-pin (cask-complete flavors, 2026-10-31): the flavor chips
	// are the ALWAYS-OPEN visual picker — the "(+ more)" expander and its
	// announcement are retired (tombstoned cells assert never-again), and the
	// picker's own cask-lens activation announces exactly once through the
	// page's handler (the composed frozen template).
	test("4.7-C06 [P1] T6/T8 field independence: flavor taps mutate only flavors; held unknown/retired ids survive toggles verbatim — never tiles, never choices; the expander never renders; the cask-lens activation announces exactly once", async () => {
		// Fake timers: the cask→cask utterance below is the serializer's queued
		// second message (the house inter-utterance gap) — drained explicitly.
		jest.useFakeTimers();
		try {
			const announce = announceSpy47();
			mockRead47.mockResolvedValue(DRIFT_47);
			__control.setParams({ id: FIXT_ID_47 });
			const view = render(<EntryEdit47 />);
			await flushRead47();
			await user().press(screen.getByTestId("journal-browse-palate"));
			// RED gate.
			expect(screen.queryByText(RETIRED_STUB_BODY_47)).toBeNull();
			const flavors = flavorPicker47()!.props;
			expect(flavors.selectedValues).toEqual([
				"flavor-smoke",
				"flavor-retired-oak-1983",
				"flavor-vanilla",
			]);
			// Held ids never render as tiles and never become choices (2026-11-06:
			// the RETIRED-CANONICAL `flavor-` shape — the free-text custom class
			// is the "Your flavors" tile arm).
			expect(screen.queryByLabelText("flavor-retired-oak-1983")).toBeNull();
			// Toggling a visible tile appends/filters AROUND the held ids.
			await user().press(screen.getByLabelText("Smoke"));
			expect(flavorPicker47()!.props.selectedValues).toEqual([
				"flavor-retired-oak-1983",
				"flavor-vanilla",
			]);
			// The retired expander never renders and its announcement never fires
			// (tombstoned never-renders oracles — zero production consumers).
			expect(screen.queryByText(strings.logFlavorsMore)).toBeNull();
			expect(
				screen.queryAllByRole("button", { name: strings.logFlavorsMoreAccessibilityLabel }),
			).toHaveLength(0);
			// The cask-lens activation announces EXACTLY once through the frozen
			// composed template (cask name + resolved signature labels); lens
			// clears, tile taps, and render re-entry never announce.
			const rumMessage = strings.flavorCaskLensAnnouncementTemplate
				.replace("{cask}", () => strings.flavorCaskRum)
				.replace("{flavors}", () => "Dried Fruit, Raisin, Molasses");
			const portMessage = strings.flavorCaskLensAnnouncementTemplate
				.replace("{cask}", () => strings.flavorCaskPort)
				.replace("{flavors}", () => "Chocolate, Berries, Plums");
			await user().press(screen.getByRole("button", { name: strings.flavorCaskRum }));
			expect(announce).toHaveBeenCalledTimes(1);
			expect(announce).toHaveBeenCalledWith(rumMessage);
			// The lens swap narrowed the grid to exactly the Rum signature tiles.
			expect(screen.queryByLabelText("Vanilla")).toBeNull();
			expect(screen.getByLabelText("Dried Fruit")).toBeTruthy();
			expect(screen.getByLabelText("Raisin")).toBeTruthy();
			expect(screen.getByLabelText("Molasses")).toBeTruthy();
			// Held ids survive the lens swap verbatim (selection untouched).
			expect(flavorPicker47()!.props.selectedValues).toEqual([
				"flavor-retired-oak-1983",
				"flavor-vanilla",
			]);
			// Re-tap clears the lens; all families return; still exactly one utterance.
			await user().press(screen.getByRole("button", { name: strings.flavorCaskRum }));
			expect(announce).toHaveBeenCalledTimes(1);
			expect(screen.getByLabelText("Vanilla")).toBeTruthy();
			view.rerender(<EntryEdit47 />);
			expect(announce).toHaveBeenCalledTimes(1);
			// A cask→cask switch announces too (the 2026-11-01 audit: the
			// once-per-activation rule covers EVERY activation commit, not just
			// the first): Port after Rum fires the second, port-composed
			// utterance — queued behind the house gap, so drain it — and the
			// grid narrows to exactly Port's signature tiles.
			await user().press(screen.getByRole("button", { name: strings.flavorCaskPort }));
			jest.advanceTimersByTime(announcementGapFor(rumMessage) + announcementGapFor(portMessage));
			expect(announce).toHaveBeenCalledTimes(2);
			expect(announce).toHaveBeenNthCalledWith(2, portMessage);
			expect(screen.queryByLabelText("Vanilla")).toBeNull();
			expect(screen.getByLabelText("Chocolate")).toBeTruthy();
			expect(screen.getByLabelText("Berries")).toBeTruthy();
			expect(screen.getByLabelText("Plums")).toBeTruthy();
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
			mockRead47.mockResolvedValue(DRIFT_47);
			__control.setParams({ id: FIXT_ID_47 });
			const view = render(<EntryEdit47 />);
			await flushRead47();
			await user().press(screen.getByTestId("journal-browse-palate"));
			const signatures = [
				[strings.flavorCaskExBourbon, "Vanilla, Honey, Caramel"],
				[strings.flavorCaskSherry, "Dried Fruit, Walnut, Raisin"],
				[strings.flavorCaskMadeira, "Dried Fruit, Ginger, Spice"],
				[strings.flavorCaskRum, "Dried Fruit, Raisin, Molasses"],
				[strings.flavorCaskPort, "Chocolate, Berries, Plums"],
				[strings.flavorCaskCabSauvignon, "Red Berries, Grapes, Spice"],
			] as const;
			const messages = signatures.map(([label, signature]) =>
				strings.flavorCaskLensAnnouncementTemplate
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
			fireEvent.press(screen.getByRole("button", { name: strings.flavorCaskCabSauvignon }));
			fireEvent.press(screen.getByRole("button", { name: strings.flavorCaskCabSauvignon }));
			view.rerender(<EntryEdit47 />);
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
			fireEvent.press(screen.getByRole("button", { name: strings.flavorCaskPort }));
			flushFrame();
			fireEvent.press(screen.getByRole("button", { name: strings.flavorCaskSherry }));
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

	// 2026-11-01 party-review amendment (founder ruling; deferred-work ledger):
	// the drift row's hidden-truth gap — a stored flavor the current lexicon no
	// longer offers stayed in the selection verbatim but rendered NOWHERE, so
	// the user could not review it before a save. The founder ruled the edit
	// view SHOWS them: one quiet read-only note line under the picker, raw
	// stored ids verbatim (the detail read view's `?? tag` fallback
	// precedent). The held-retired contract is UNCHANGED: still never a tile,
	// never a choice, still saved verbatim.
	// 2026-11-06 re-scope (spec-exhaustive-flavor-coverage.md): the note's
	// class is the RETIRED-CANONICAL `flavor-` shape; free-text CUSTOM ids are
	// the picker's removable "Your flavors" tiles — the pinned third leg below
	// proves the two classes never double-display.
	test('PM-3 [P1] the drift row\'s held retired-CANONICAL id renders the quiet note verbatim (still never a tile, never a choice); active-only rows render no note; free-text customs render NO note — the removable "Your flavors" tile instead (2026-11-06)', async () => {
		mockRead47.mockResolvedValue(DRIFT_47);
		__control.setParams({ id: FIXT_ID_47 });
		const view = render(<EntryEdit47 />);
		await flushRead47();
		const expectedNote = strings.entryEditRetiredFlavorsNote.replace(
			"{tags}",
			() => "flavor-retired-oak-1983",
		);
		expect(screen.getByTestId("edit-flow-retired-flavors")).toBeTruthy();
		expect(screen.getByText(expectedNote)).toBeTruthy();
		// The note is furniture, not a control: no pressable surface ever
		// carries the retired id, and the id still renders no tile.
		expect(screen.queryByLabelText("flavor-retired-oak-1983")).toBeNull();
		expect(screen.queryAllByRole("button", { name: /still saved/i })).toHaveLength(0);
		view.unmount();

		// All-active rows (rich fixture) render no note at all.
		mockRead47.mockResolvedValue(RICH_47);
		__control.setParams({ id: FIXT_ID_47 });
		const richView = render(<EntryEdit47 />);
		await flushRead47();
		expect(screen.queryByTestId("edit-flow-retired-flavors")).toBeNull();
		richView.unmount();

		// The customs leg (2026-11-06): free-text ids render NO note — one
		// removable "Your flavors" tile per id, held verbatim; the two
		// unknown-id classes never double-display.
		mockRead47.mockResolvedValue(CUSTOMS_47);
		__control.setParams({ id: FIXT_ID_47 });
		render(<EntryEdit47 />);
		await flushRead47();
		await user().press(screen.getByTestId("journal-browse-palate"));
		expect(screen.queryByTestId("edit-flow-retired-flavors")).toBeNull();
		const customTile = screen.getByTestId("flavor-tile-Butterscotch sauce");
		expect(customTile).toHaveAccessibilityState({ selected: true });
		expect(customTile.props.accessibilityLabel).toBe("Butterscotch sauce");
		await user().press(customTile);
		expect(flavorPicker47()!.props.selectedValues).toEqual(["flavor-vanilla"]);
	});

	// 2026-11-01 party review (founder-adopted finding #1; deferred-work
	// ledger): the page scroll must carry keyboardShouldPersistTaps="handled"
	// — with the flavor search keyboard open, a tap on a flavor tile used to be
	// swallowed by the RN default (`never`) and selected nothing.
	test("PM-3 [P1] the sole vertical page scroll carries keyboardShouldPersistTaps=handled (the tap lands with the keyboard open)", async () => {
		mockRead47.mockResolvedValue(RICH_47);
		__control.setParams({ id: FIXT_ID_47 });
		render(<EntryEdit47 />);
		await flushRead47();
		const verticalScrolls = (
			screen.UNSAFE_getAllByType(ScrollView) as unknown as Array<{
				props: { horizontal?: boolean; keyboardShouldPersistTaps?: unknown };
			}>
		).filter((node) => node.props.horizontal !== true);
		expect(verticalScrolls).toHaveLength(1);
		expect(verticalScrolls[0]?.props.keyboardShouldPersistTaps).toBe("handled");
	});

	// R6 (C08; AC2) — copy parity: edit-rendered copy === detail cells.
	test("4.7-C08 [P1] copy parity: the edit page renders the SAME frozen cells the detail page renders for the same entry — labels, verdict words, date — byte-identical, never invented literals", async () => {
		mockRead47.mockResolvedValue(RICH_47);
		__control.setParams({ id: FIXT_ID_47 });
		render(<EntryEdit47 />);
		await flushRead47();
		// The edit page renders the SAME frozen cells the detail page renders —
		// the shared labels consumed byte-identical, the four NEW edit
		// section-label cells landed with DEV Task 2.
		for (const label of [
			...CONSUMED_SECTION_LABELS_47,
			...EDIT_SECTION_LABELS_47,
			strings.entryDetailPricePaidLabel,
		]) {
			expect(screen.queryByText(label)).not.toBeNull();
		}
		// Verdict words: the locked NFR-8 set consumed from the domain owner,
		// never re-declared — the rendered words ARE the vocabulary.
		const words = verdictSelector47()!.props.options.map((option) => option.word);
		expect(words).toEqual([...VERDICTS]);
		// The visible date composes the SAME template cell the detail composes.
		expect(strings.entryDetailLoggedTemplate).toBe("Logged {date}");
		expect(screen.queryByText(LOGGED_VISIBLE_47)).not.toBeNull();
		// Named-cell binding census: no invented copy — every rendered Text
		// string is a string-table cell value, a consumed data/vocabulary fact,
		// a flavor-lexicon label, a lexicon family name (the picker's family
		// headers), or a cask-card signature composition (both artifact-derived;
		// 2026-10-31 re-pin); punctuation-only DS glyphs (the chrome
		// "←") carry no letters/numbers and are skipped like the copy gate.
		const tableValues = new Set(Object.values(strings) as string[]);
		for (const text of orderedTexts47()) {
			if (text.trim().length === 0) continue;
			if (!/[\p{L}\p{N}]/u.test(text)) continue;
			expect(
				tableValues.has(text) ||
					RICH_DATA_FACTS_47.has(text) ||
					FLAVOR_LABELS_47.has(text) ||
					FLAVOR_FAMILY_NAMES_47.has(text) ||
					CASK_FACTS_47.has(text),
			).toBe(true);
		}
	});

	// R7 (C08; negative censuses) — no helper text, notes has NO placeholder,
	// save/cancel-absence, codes never render. The no-helper-text half is the
	// brief's sanctioned vacuous-protective guard (load-bearing once the form
	// lands); the expected-control census half is RED with R1/R2.
	test("4.7-C08 [P1] negative censuses: zero helper text; notes has NO placeholder; no Save/dirty-dialog/spinner/toast; no ERR_ code ever renders; the page's furniture is exactly the form + back chrome", async () => {
		mockRead47.mockResolvedValue(RICH_47);
		__control.setParams({ id: FIXT_ID_47 });
		render(<EntryEdit47 />);
		await flushRead47();
		await user().press(screen.getByTestId("journal-browse-palate"));
		// RED half (control census): the form fields exist and are editable —
		// notes multiline with NO placeholder; price single-line with the
		// consumed "Price paid" label. Re-pinned 2026-10-31 (cask-complete
		// flavors): the identity fields sit at indices 1–2, the picker's search
		// field is the fourth input overall at index 3 (single-line, 120-capped —
		// it FILTERS, never creates a selection id); notes/price follow at 4/5.
		const inputs = textInputs47();
		expect(inputs).toHaveLength(6);
		expect(inputs[1]!.multiline).not.toBe(true);
		expect(inputs[1]!.maxLength).toBe(80);
		expect(inputs[2]!.multiline).not.toBe(true);
		expect(inputs[2]!.maxLength).toBe(80);
		expect(inputs[3]!.multiline).not.toBe(true);
		expect(inputs[3]!.maxLength).toBe(120);
		expect(inputs[4]!.multiline).toBe(true);
		expect(inputs[4]!.placeholder).toBeUndefined();
		expect(inputs[5]!.multiline).not.toBe(true);
		expect(screen.queryByText(strings.entryDetailPricePaidLabel)).not.toBeNull();
		// Protective half (vacuously green pre-implementation; the guard the
		// form must keep): zero helper text — no rendered Text beyond the frozen
		// cells/consumed data facts (pinned by C08's named-cell census above) —
		// and the page-wide census here pins the negative surfaces.
		expect(screen.queryAllByText(/ERR_[A-Z_]+/)).toHaveLength(0);
		expect(screen.UNSAFE_queryAllByType(ActivityIndicator as never)).toHaveLength(0);
		// STORY 4.8 RE-PIN (explicit reason — the pinned Save bar legitimately
		// landed): the never-disabled single-action bar is now the page's
		// sanctioned surface — exactly ONE action-bar carrying the frozen
		// entryEditSaveAction Save action (SR name = visible label). The
		// CAPTURE flow's dirty-dialog copy is still never rendered here (the
		// 4.8 confirm consumes its own entryEditDiscardConfirmTitle cell and is
		// Alert-native, never in-tree copy), and no OTHER save-named control
		// exists.
		expect(screen.getAllByTestId("action-bar")).toHaveLength(1);
		expect(screen.queryAllByRole("button", { name: /save/i })).toHaveLength(1);
		expect(screen.queryByText(strings.logDiscardConfirmTitle)).toBeNull();
		// The back chrome stays the ONLY header furniture (UX-DR7).
		expect(screen.queryByTestId("global-header")).toBeNull();
		expect(screen.queryByTestId("global-bottom-bar")).toBeNull();
	});

	// R8 (C07; T2) — error arms: missing/unreadable/rejected → gated QuietError.
	test("4.7-C07 [P1] T2 error arms: a missing, unreadable, or rejected read commits the full-page QuietError (errorEntryNotFound + Back → router.back()) as the ONLY content — the placeholder never falls back and ERR_ENTRY_NOT_FOUND never renders", async () => {
		// Missing: the seam resolves null.
		mockRead47.mockResolvedValue(null);
		__control.setParams({ id: FIXT_ID_47 });
		const view = render(<EntryEdit47 />);
		await flushRead47();
		// RED: the placeholder body paints instead of the error surface.
		expect(screen.queryByTestId("quiet-error")).not.toBeNull();
		expect(screen.queryByText(strings.errorEntryNotFound)).not.toBeNull();
		expect(screen.queryByText(RETIRED_STUB_BODY_47)).toBeNull();
		expect(screen.queryAllByText(/ERR_[A-Z_]+/)).toHaveLength(0);
		// Full-page error is the ONLY content: no form furniture, and the
		// page-level buttons are exactly the drill-in exit + the error Back.
		expect(screen.queryAllByTestId("section-label")).toHaveLength(0);
		const pageButtons = screen.queryAllByRole("button");
		expect(pageButtons).toHaveLength(2);
		const backs = pageButtons.filter(
			(node: { props: { testID?: unknown } }) => node.props.testID !== "drill-in-header-exit",
		);
		expect(backs).toHaveLength(1);
		expect(backs[0]!.props.accessibilityLabel).toBe(strings.errorEntryNotFoundAction);
		await user().press(
			within(screen.getByTestId("quiet-error")).getByRole("button", {
				name: strings.errorEntryNotFoundAction,
			}),
		);
		expect(__control.calls[__control.calls.length - 1]).toEqual({ method: "back", args: [] });
		// Unreadable drivers funnel to the SAME surface (one render per driver).
		view.unmount();
		for (const driver of UNREADABLE_47) {
			mockRead47.mockResolvedValue(row47({ ...driver.overrides }));
			const driverView = render(<EntryEdit47 />);
			await flushRead47();
			expect(screen.queryByTestId("quiet-error")).not.toBeNull();
			expect(screen.queryByText(strings.errorEntryNotFound)).not.toBeNull();
			expect(screen.queryByText(RETIRED_STUB_BODY_47)).toBeNull();
			driverView.unmount();
		}
		// A rejected seam read resolves to the SAME surface (2.4 seam contract;
		// 4.6-C02 precedent) — never a crash, never blank.
		mockRead47.mockRejectedValueOnce(new Error("seam down (fixture)"));
		render(<EntryEdit47 />);
		await flushRead47();
		expect(screen.queryByTestId("quiet-error")).not.toBeNull();
		expect(screen.queryByText(RETIRED_STUB_BODY_47)).toBeNull();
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
