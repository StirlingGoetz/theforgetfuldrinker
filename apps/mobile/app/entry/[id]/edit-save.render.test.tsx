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

// F005 (H5): the Story 4.8 save/cancel/failure/interruption arms split from
// edit.render.test.tsx into this focused file (whole describe, assertions
// byte-preserved). The harness below is the VERBATIM twin of the original
// header; the carried inter-describe region (every col-0 fixture,
// oracle, seed, and labeled helper def, in original order) is the
// verbatim copy of the original file's own decl spans — zero block surgery;
// the render lane's `.render.test.tsx` suffix rule names the sibling.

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
// never a crash. 2026-11-06 (spec-exhaustive-flavor-coverage): the free-text
// CUSTOM class renders as the picker tiles; save/exit semantics are
// class-agnostic (ids ride verbatim).
const DRIFT_47 = row47({
	type: "moonshine",
	origin: "retired-speyside-1983",
	flavor_tags: JSON.stringify(["flavor-smoke", "flavor-retired-oak-1983", "flavor-vanilla"]),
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

function flavorGroup47(): ChipProps47 | undefined {
	return chipGroups47().find((group) => group.selectionMode === "multi-select");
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

// Re-pinned 2026-10-31 (cask-complete flavors): the visual flavor picker's
// cask strip is a horizontal carousel INSIDE the page's single vertical scroll
// (spec-pinned section anatomy) — the UX-DR4 "one scroll container" census
// counts VERTICAL containers only, so the carousel never masquerades as a
// second page scroll. The instance type is derived from the harness's render
// result (ReactTestInstance type is not a direct dependency of the app).
type Instance48 = ReturnType<typeof render>["root"];

function isVerticalScrollView48(node: Instance48): boolean {
	return (node.props as { horizontal?: boolean }).horizontal !== true;
}

function verticalScrolls48(): Instance48[] {
	return (screen.UNSAFE_getAllByType(ScrollView as never) as unknown as Instance48[]).filter(
		isVerticalScrollView48,
	);
}

function verticalScrolls48within(root: Instance48): Instance48[] {
	return (root.findAllByType(ScrollView as never) as unknown as Instance48[]).filter(
		isVerticalScrollView48,
	);
}

function hardwareBackSpy48() {
	const remove = jest.fn();
	const addSpy = jest.spyOn(BackHandler, "addEventListener").mockReturnValue({ remove } as never);
	return { addSpy, remove };
}

describe("Story 4.8 edit save/cancel/failure/interruption semantics (unit-level RED scaffolds)", () => {
	beforeEach(() => {
		mockRead47.mockReset();
		mockRead47.mockImplementation(async () => null);
		__control.reset();
	});

	afterEach(() => {
		jest.restoreAllMocks();
		__control.reset();
		runtimeAccess.setStoreRuntime(null);
		mockRead47.mockReset();
		mockRead47.mockImplementation(async () => null);
	});

	test("restored empty Journal arrays survive toggle-back without an update", async () => {
		const harness = seedStoreRuntime48();
		mockRead47.mockResolvedValue({
			...RICH_47,
			data: { ...RICH_47.data, nose_flavor_tags: "[]", finish_afterfeel: "[]" },
		});
		__control.setParams({ id: FIXT_ID_47 });
		render(<EntryEdit47 />);
		await flushRead47();
		await user().press(screen.getByTestId("journal-finish"));
		for (const id of ["oily", "oily"]) await user().press(screen.getByTestId("journal-" + id));
		await user().press(screen.getByLabelText(SAVE_ORACLE_48));
		await flushRead47();
		expect(harness.statements.filter(({ sql }) => sql.startsWith('UPDATE "entries"'))).toEqual([]);
	});
	test("Journal edit changes the touched stage only and preserves historical Palate bytes", async () => {
		const harness = seedStoreRuntime48();
		mockRead47.mockResolvedValue({
			...RICH_47,
			data: {
				...RICH_47.data,
				nose_flavor_tags: '["flavor-vanilla"]',
				finish_afterfeel: '["oily"]',
				finish_persistence: "long",
			},
		});
		__control.setParams({ id: FIXT_ID_47 });
		render(<EntryEdit47 />);
		await flushRead47();
		expect(screen.getByTestId("journal-nose")).toHaveTextContent(/Vanilla/);
		expect(screen.getByTestId("journal-finish")).toHaveTextContent(
			/Afterfeel · Oily, Length · Long/,
		);
		await user().press(screen.getByTestId("journal-finish"));
		await user().press(screen.getByTestId("journal-long"));
		await user().press(screen.getByLabelText(SAVE_ORACLE_48));
		await flushRead47();
		const writes = harness.statements.filter(({ sql }) => sql.startsWith('UPDATE "entries"'));
		expect(writes).toHaveLength(1);
		expect(writes[0]?.sql).toBe(
			'UPDATE "entries" SET "finish_persistence" = ?, "activity_at" = ? WHERE "id" = ?',
		);
		expect(writes[0]?.params[0]).toBeNull();
	});
	// R5 (C01) — the Save bar: single, full-width, never disabled, merged
	// element, Save last. RED: no bar exists.
	test("4.8-C01 [P1] the pinned Save bar: exactly ONE full-width action below the one scroll container labeled 'Save' (scaffold oracle), NEVER disabled, ONE merged accessibility element, last in SR order — RED: no bar exists", async () => {
		mockRead47.mockResolvedValue(RICH_47);
		__control.setParams({ id: FIXT_ID_47 });
		render(<EntryEdit47 />);
		await flushRead47();
		// The merged-element SR contract: the host control carries the visible
		// label as its accessible name — exactly ONE traversable "Save".
		const saves = screen.queryAllByLabelText(SAVE_ORACLE_48);
		expect(saves).toHaveLength(1); // Story 4.8 RED: 0 — no bar exists yet
		const save = saves[0]!;
		// NEVER disabled (2.3 §11 doubt rule): no disabled accessibilityState.
		const state = save.props.accessibilityState as Record<string, unknown> | undefined;
		expect(state?.disabled ?? false).toBe(false);
		// ONE merged element: the visible label child is not separately
		// traversable (accessible={false} at the merged-element house rule).
		const label = screen.getByText(SAVE_ORACLE_48);
		expect(label.props.accessible).toBe(false);
		// ≥44pt/48dp target (NFR-12) at the action seam.
		const dimensions = styleLayers48(save.props.style).flatMap((layer) => [layer]);
		expect(
			dimensions.some((layer) => typeof layer.minWidth === "number" && layer.minWidth >= 44),
		).toBe(true);
		expect(
			dimensions.some((layer) => typeof layer.minHeight === "number" && layer.minHeight >= 44),
		).toBe(true);
		// Exactly one VERTICAL scroll container (UX-DR4) and the pinned bar
		// OUTSIDE it (wave-1 qualification: the outside-ness is ASSERTED here,
		// not just named — the bar region has no ScrollView ancestor).
		// Re-pinned 2026-10-31 (cask-complete flavors): the visual flavor
		// picker's cask strip is a horizontal carousel INSIDE the one vertical
		// scroll (spec-pinned section anatomy), never a second page scroll —
		// the census counts vertical containers only.
		expect(verticalScrolls48()).toHaveLength(1);
		expect(screen.queryByTestId("action-bar")).not.toBeNull();
		for (
			let ancestor = screen.getByTestId("action-bar").parent;
			ancestor !== null;
			ancestor = ancestor.parent
		) {
			expect(ancestor.type).not.toBe(ScrollView);
		}
		// Save is LAST in reading order after the 4.7 tail.
		const order = orderedTexts47();
		expect(order[order.length - 1]).toBe(SAVE_ORACLE_48);
	});

	// spec-fix-edit-notes-keyboard AC-4: replace the broken bar-only avoidance
	// pin. The common frame must resize the form too, while the bar itself
	// retains the original auto-height/no-unused-flex-region invariant.
	// RNTL proves this boundary, never native keyboard/caret geometry.
	test("4.8-C01 [P1] AC-4 keyboard avoidance contains the full form and bottom-pinned auto-height Save outside the only scroll", async () => {
		mockRead47.mockResolvedValue(RICH_47);
		__control.setParams({ id: FIXT_ID_47 });
		render(<EntryEdit47 />);
		await flushRead47();
		const avoiding = screen.UNSAFE_queryAllByType(KeyboardAvoidingView as never);
		expect(avoiding).toHaveLength(1);
		// This is the defect-defining assertion: the old KAV contained Save only.
		// Re-pinned 2026-10-31 (cask-complete flavors): the picker's cask strip
		// is a horizontal carousel inside the one vertical scroll — the
		// avoidance census counts vertical containers only.
		expect(verticalScrolls48within(avoiding[0]!)).toHaveLength(1);
		expect(within(avoiding[0] as never).getByTestId("drill-in-header")).toBeTruthy();
		expect(verticalScrolls48()).toHaveLength(1);
		expect(within(avoiding[0] as never).queryAllByLabelText(SAVE_ORACLE_48)).toHaveLength(1);
		const scroll = verticalScrolls48()[0]!;
		const frame = scroll.parent!;
		let barRegion = screen.getByTestId("action-bar");
		while (barRegion.parent !== null && barRegion.parent !== frame) {
			for (const layer of styleLayers48(barRegion.props.style)) {
				expect(layer.flex ?? 0).toBe(0);
				expect(layer.flexGrow ?? 0).toBe(0);
			}
			expect(barRegion.props.className ?? "").not.toMatch(/\bflex-1\b/);
			barRegion = barRegion.parent;
		}
		expect(barRegion.parent).toBe(frame);
		expect(frame.children[frame.children.length - 1]).toBe(barRegion);
		for (const layer of styleLayers48(barRegion.props.style)) {
			expect(layer.flex ?? 0).toBe(0);
			expect(layer.flexGrow ?? 0).toBe(0);
		}
		expect(barRegion.props.className ?? "").not.toMatch(/\bflex-1\b/);
	});

	// C01 protective re-pin — every prior body section survives the identity additions.
	test("4.8-C01 [P1] the prior body contracts above the Save bar stay intact (protective re-pin: every existing and additive identity section label + the read-only date render)", async () => {
		mockRead47.mockResolvedValue(RICH_47);
		__control.setParams({ id: FIXT_ID_47 });
		render(<EntryEdit47 />);
		await flushRead47();
		for (const label of [...CONSUMED_SECTION_LABELS_47, ...EDIT_SECTION_LABELS_47]) {
			expect(screen.queryByText(label)).not.toBeNull();
		}
		expect(screen.queryByText(LOGGED_VISIBLE_47)).not.toBeNull();
		expect(screen.queryByText(RETIRED_STUB_BODY_47)).toBeNull();
	});

	// R6 (C02) protective guard — S5 clean exit is instant, quiet, dialog-free.
	test("4.8-C02 [P1] S5 clean exit: ✕ exits instantly — exactly one router.back, no dialog, no announcement (protective guard: vacuously green pre-gate)", async () => {
		const announce = announceSpy47();
		jest.spyOn(Alert, "alert").mockImplementation(() => {});
		mockRead47.mockResolvedValue(SPARSE_47);
		__control.setParams({ id: FIXT_ID_47 });
		render(<EntryEdit47 />);
		await flushRead47();
		await user().press(screen.getByTestId("drill-in-header-exit"));
		expect(__control.calls).toContainEqual({ method: "back", args: [] });
		expect(jest.spyOn(Alert, "alert")).not.toHaveBeenCalled();
		expect(announce).not.toHaveBeenCalled();
	});

	// R6 (C02) — S1→S2: editing arms the gate; the next exit confirms. RED.
	test("4.8-C02 [P1] S1→S2 dirty exit gate (✕ path): editing any field arms the gate — the next exit shows EXACTLY ONE frozen OS-native confirm titled 'Discard changes?' (scaffold oracle) and NO exit precedes the choice", async () => {
		// Scaffold-oracle correction (4.8 DEV, evidence-pinned — the 4.7 C07
		// UNSAFE_getAllByType precedent class): captureAlert48's cold-spy
		// assumption is a harness defect — Alert.alert is NOT a persistent
		// auto-mock in this preset, so a post-press spy sees an empty call
		// history (the recorded announceSpy47 lesson covers only the announce
		// channel). The spy installs BEFORE the press, exactly as every other
		// dialog arm already does; all assertions are unchanged.
		jest.spyOn(Alert, "alert").mockImplementation(() => {});
		mockRead47.mockResolvedValue(RICH_47);
		__control.setParams({ id: FIXT_ID_47 });
		render(<EntryEdit47 />);
		await flushRead47();
		await user().clear(notesFieldHost());
		await user().type(notesFieldHost(), "Dirty gate edit");
		await user().press(screen.getByTestId("drill-in-header-exit"));
		// Story 4.8 RED: no gate exists — captureAlert48 throws the named
		// absence and the exit already recorded router.back() with no dialog.
		const { title, buttons } = captureAlert48();
		expect(title).toBe(DISCARD_TITLE_ORACLE_48);
		expect(buttons).toHaveLength(2);
		expect(__control.calls.filter((call) => call.method === "back")).toHaveLength(0);
		// tq48.save-never-disabled-single-state: Save stays NEVER disabled in
		// the dirty state too (mirrors C01's clean-state check; 2.3 §11 doubt
		// rule — a disabled-until-dirty Save teaches doubt).
		const dirtySaveState = (saveAction48()?.props.accessibilityState ?? {}) as Record<
			string,
			unknown
		>;
		expect(dirtySaveState.disabled ?? false).toBe(false);
	});

	// R6 (C02) — dual-path parity: Android hardware back gates the same arms.
	test("4.8-C02 [P1] S2 dual-path parity: Android hardware back CONSUMES the dirty exit and gates the SAME frozen confirm — and the clean handler stays the default (RED: no BackHandler subscription exists)", async () => {
		const { addSpy } = hardwareBackSpy48();
		jest.spyOn(Alert, "alert").mockImplementation(() => {});
		mockRead47.mockResolvedValue(RICH_47);
		__control.setParams({ id: FIXT_ID_47 });
		const view = render(<EntryEdit47 />);
		await flushRead47();
		await user().clear(notesFieldHost());
		await user().type(notesFieldHost(), "Hardware back edit");
		const subscription = addSpy.mock.calls.find(([event]) => event === "hardwareBackPress");
		// Story 4.8 RED: the page subscribes no hardware-back handler yet.
		expect(subscription).toBeTruthy();
		const handler = subscription?.[1] as () => boolean;
		expect(handler()).toBe(true);
		expect(captureAlert48().title).toBe(DISCARD_TITLE_ORACLE_48);
		view.unmount();
	});

	// R6 (C02) — no stacking on double-back.
	test("4.8-C02 [P1] S2 no stacking: a double-back while dirty still shows exactly ONE dialog (RED: no gate exists — nothing is shown)", async () => {
		jest.spyOn(Alert, "alert").mockImplementation(() => {});
		mockRead47.mockResolvedValue(RICH_47);
		__control.setParams({ id: FIXT_ID_47 });
		render(<EntryEdit47 />);
		await flushRead47();
		await user().clear(notesFieldHost());
		await user().type(notesFieldHost(), "Double back edit");
		await user().press(screen.getByTestId("drill-in-header-exit"));
		await user().press(screen.getByTestId("drill-in-header-exit"));
		const alertSpy = jest.spyOn(Alert, "alert");
		expect(alertSpy.mock.calls).toHaveLength(1); // Story 4.8 RED: 0 shown, 0 expected pre-gate
	});

	// Wave-1 remediation proving check (risk-accessibility/exit-gate-dismiss-
	// latch HIGH): the ONE-dialog latch must RE-ARM when the OS-native confirm
	// is dismissed WITHOUT any button choice. RN 0.86.2 Android fires ONLY the
	// alert options' `onDismiss` on a hardware-back dismissal — never a button
	// onPress — so before the remediation (Alert.alert invoked with NO options
	// object) the latch stayed closed and every later dirty exit was silently
	// swallowed (the stranded-user class). Dismissal acts as Keep: the form
	// stays, nothing is written, and the next gated exit re-confirms. The
	// dismissal is simulated at the recorded seam: the OS invokes the
	// onDismiss callback the page handed Alert.alert; no button handler ever
	// fires. The no-stacking guarantee above is unchanged (the latch still
	// blocks a second dialog while the confirm is open).
	test("4.8-C02 [P1] S2 dismiss-latch re-arm: a native dismissal WITHOUT any button choice resets the gate — the next dirty exit re-confirms (≥ 2 alerts) and hardware back still gates", async () => {
		const { addSpy } = hardwareBackSpy48();
		jest.spyOn(Alert, "alert").mockImplementation(() => {});
		mockRead47.mockResolvedValue(RICH_47);
		__control.setParams({ id: FIXT_ID_47 });
		const view = render(<EntryEdit47 />);
		await flushRead47();
		await user().clear(notesFieldHost());
		await user().type(notesFieldHost(), "Dismissal survivor");
		// First gated exit: the ONE frozen confirm shows.
		await user().press(screen.getByTestId("drill-in-header-exit"));
		const alertSpy = jest.spyOn(Alert, "alert");
		expect(alertSpy.mock.calls).toHaveLength(1);
		expect(alertSpy.mock.calls[0]?.[0]).toBe(DISCARD_TITLE_ORACLE_48);
		// Native dismissal WITHOUT any button onPress: the OS closes the dialog
		// through the options seam and the exit aborts (dismissal = Keep).
		const dismissalOptions = alertSpy.mock.calls[0]?.[3] as { onDismiss?: () => void } | undefined;
		dismissalOptions?.onDismiss?.();
		expect(__control.calls.filter((call) => call.method === "back")).toHaveLength(0);
		expect(notesNode48().props.value).toBe("Dismissal survivor");
		// The re-armed gate: the next dirty exit re-confirms — RED at the latch
		// (the second exit was silently swallowed: 1 call, never 2).
		await user().press(screen.getByTestId("drill-in-header-exit"));
		expect(alertSpy.mock.calls.length).toBeGreaterThanOrEqual(2);
		expect(alertSpy.mock.calls[1]?.[0]).toBe(DISCARD_TITLE_ORACLE_48);
		// The re-shown confirm closes through the same native dismissal seam
		// (no button choice), and hardware back STILL GATES the dirty exit
		// afterwards: the handler consumes the event and re-confirms (≥ 3).
		// While a dialog is OPEN the one-dialog latch rightly blocks a second —
		// the gate is proven on the closed-dialog path only.
		const rearmOptions = alertSpy.mock.calls[1]?.[3] as { onDismiss?: () => void } | undefined;
		rearmOptions?.onDismiss?.();
		const subscription = addSpy.mock.calls.find(([event]) => event === "hardwareBackPress");
		expect(subscription).toBeTruthy();
		const handler = subscription?.[1] as () => boolean;
		expect(handler()).toBe(true);
		expect(alertSpy.mock.calls.length).toBeGreaterThanOrEqual(3);
		expect(alertSpy.mock.calls[2]?.[0]).toBe(DISCARD_TITLE_ORACLE_48);
		view.unmount();
	});

	// R6 (C02) — the gate stays live during Saving.
	test("4.8-C02 [P1] S2/S6 the gate stays live during Saving: back while the save is in flight still confirms (RED: no Save action exists to arm the window)", async () => {
		seedStoreRuntime48({ hangUpdate: true });
		jest.spyOn(Alert, "alert").mockImplementation(() => {});
		mockRead47.mockResolvedValue(RICH_47);
		__control.setParams({ id: FIXT_ID_47 });
		render(<EntryEdit47 />);
		await flushRead47();
		await user().clear(notesFieldHost());
		await user().type(notesFieldHost(), "Saving gate edit");
		const save = saveAction48();
		// Story 4.8 RED: the pinned Save bar does not exist yet.
		expect(save).not.toBeNull();
		await user().press(save as never);
		await act(async () => {});
		// tq48.save-never-disabled-single-state: Save is NEVER disabled during
		// the Saving window either (mirrors C01's clean-state check; the bar
		// exposes no busy/disabled state — 2.3 §11).
		const savingState = (saveAction48()?.props.accessibilityState ?? {}) as Record<string, unknown>;
		expect(savingState.disabled ?? false).toBe(false);
		await user().press(screen.getByTestId("drill-in-header-exit"));
		expect(captureAlert48().title).toBe(DISCARD_TITLE_ORACLE_48);
	});

	// R6 (C03) — S3 Keep editing preserves everything. RED.
	test("4.8-C03 [P1] S3 Keep editing returns to the form STILL dirty with values intact — nothing cleared, nothing written, no exit (RED)", async () => {
		const seeded = seedStoreRuntime48();
		jest.spyOn(Alert, "alert").mockImplementation(() => {});
		mockRead47.mockResolvedValue(RICH_47);
		__control.setParams({ id: FIXT_ID_47 });
		render(<EntryEdit47 />);
		await flushRead47();
		await user().clear(notesFieldHost());
		await user().type(notesFieldHost(), "Keep-editing survivor");
		await user().press(screen.getByTestId("drill-in-header-exit"));
		const { buttons } = captureAlert48(); // Story 4.8 RED: not shown
		const keep = buttons.find((button) => button.text === KEEP_ACTION_ORACLE_48);
		expect(keep).toBeTruthy();
		keep!.onPress?.();
		await act(async () => {});
		// Still on the form: no exit, values intact, nothing written.
		expect(__control.calls.filter((call) => call.method === "back")).toHaveLength(0);
		expect(notesNode48().props.value).toBe("Keep-editing survivor");
		expect(seeded.statements).toHaveLength(0);
	});

	// R6 (C03) — S4 Discard exits with zero writes and no resurrection. RED.
	test("4.8-C03 [P1] S4 Discard exits to the re-rendered Detail with zero writes and no resurrection (RED)", async () => {
		const seeded = seedStoreRuntime48();
		jest.spyOn(Alert, "alert").mockImplementation(() => {});
		mockRead47.mockResolvedValue(RICH_47);
		__control.setParams({ id: FIXT_ID_47 });
		const view = render(<EntryEdit47 />);
		await flushRead47();
		await user().clear(notesFieldHost());
		await user().type(notesFieldHost(), "Discarded edit");
		await user().press(screen.getByTestId("drill-in-header-exit"));
		const { buttons } = captureAlert48(); // Story 4.8 RED: not shown
		const discard = buttons.find((button) => button.text === DISCARD_ACTION_ORACLE_48);
		expect(discard).toBeTruthy();
		discard!.onPress?.();
		await act(async () => {});
		expect(__control.calls).toContainEqual({ method: "back", args: [] });
		// Zero writes: no UPDATE/INSERT/DELETE ever reached the shared runtime.
		expect(
			seeded.statements.filter((statement) => /^(UPDATE|INSERT|DELETE)/i.test(statement.sql)),
		).toHaveLength(0);
		// No resurrection: a remount fresh-reads stored truth.
		view.unmount();
		mockRead47.mockClear();
		mockRead47.mockResolvedValue(RICH_47);
		render(<EntryEdit47 />);
		await flushRead47();
		expect(mockRead47).toHaveBeenCalledTimes(1);
		expect(notesNode48().props.value).toBe("Sherry depth\nwith a long finish.");
	});
});
