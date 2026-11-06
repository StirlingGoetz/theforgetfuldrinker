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

// 2.3 registry inventory: 9 body sections — 8 under SectionLabels (verdict,
// name, type, origin, what-I-tasted, how-intense, my-notes, details) plus the
// read-only logged-date line (NOT a SectionLabel); the price field's visible
// label is the consumed entryDetailPricePaidLabel cell. The four NEW label
// cells landed with DEV Task 2 — bound byte-exact below.
const SECTION_LABEL_COUNT_47 = 8;

const CONSUMED_SECTION_LABELS_47 = [
	strings.entryDetailTastedLabel,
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

	// Automation-expansion arm (4.8-C05; the brief's S10 tail) — discard still
	// wins over a retry. From the failure page the chrome exit is still the
	// GATED exit (the held edits keep the form dirty): Discard exits with the
	// held input never re-attempted — the retry never fires after a discard.
	test("4.8-C05 [P1] S10 discard still wins over a retry: exiting the failure page through the gated chrome and choosing Discard exits with the held input never re-attempted", async () => {
		const seeded = seedStoreRuntime48({ failUpdate: true });
		jest.spyOn(Alert, "alert").mockImplementation(() => {});
		mockRead47.mockResolvedValue(RICH_47);
		__control.setParams({ id: FIXT_ID_47 });
		const view = render(<EntryEdit47 />);
		await flushRead47();
		await user().clear(notesFieldHost());
		await user().type(notesFieldHost(), "Retry race edit");
		await user().press(saveAction48() as never);
		await act(async () => {
			await Promise.resolve();
			await Promise.resolve();
		});
		// The failure window ran exactly once (BEGIN → UPDATE → ROLLBACK).
		const updatesAfterFailure = seeded.statements.filter((statement) =>
			statement.sql.startsWith('UPDATE "entries"'),
		).length;
		expect(updatesAfterFailure).toBe(1);
		// The failure page is the full-page Quiet Error with the chrome exit
		// still present and GATED (the held edits are still dirty).
		expect(screen.queryByTestId("quiet-error")).not.toBeNull();
		await user().press(screen.getByTestId("drill-in-header-exit"));
		const { buttons } = captureAlert48();
		const discard = buttons.find((button) => button.text === DISCARD_ACTION_ORACLE_48);
		expect(discard).toBeTruthy();
		discard!.onPress?.();
		await act(async () => {
			await Promise.resolve();
			await Promise.resolve();
		});
		// Discard wins: the exit lands and the held input is NEVER re-attempted.
		expect(__control.calls).toContainEqual({ method: "back", args: [] });
		expect(
			seeded.statements.filter((statement) => statement.sql.startsWith('UPDATE "entries"')),
		).toHaveLength(updatesAfterFailure);
		view.unmount();
	});

	// R4★ (C06) — S11: layout events clear NOTHING. RED.
	test("4.8-C06 [P1] S11 layout events clear NOTHING: rotation + backgrounding + keyboard dismiss preserve typed values and dirty state; the Save bar stays reachable; keyboard dismiss never discards input (RED)", async () => {
		// Simulation levers are OPTIONAL at the component boundary: the S11
		// contract is "layout events clear nothing" — the page may own NO
		// listener at all (nothing mutates), so subscription existence is
		// never asserted; fired events are no-ops the state must survive.
		const addAppState = jest
			.spyOn(AppState, "addEventListener")
			.mockReturnValue({ remove: jest.fn() } as never);
		mockRead47.mockResolvedValue(RICH_47);
		__control.setParams({ id: FIXT_ID_47 });
		render(<EntryEdit47 />);
		await flushRead47();
		await user().clear(notesFieldHost());
		await user().type(notesFieldHost(), "Layout survivor");
		// Simulated rotation: a layout change on the one scroll container.
		const scroll = screen.UNSAFE_getAllByType(ScrollView as never)[0];
		expect(scroll).toBeTruthy();
		// M5/F036 retained-raw: a layout event is a lifecycle event outside any user-event API (the 4.8 layout-blanket arms).
		fireEvent(scroll as never, "layout", {
			// The full-form KAV receives the event; match RN's synthetic event API.
			persist: () => {},
			nativeEvent: { layout: { x: 0, y: 0, width: 800, height: 400 } },
		});
		// Simulated backgrounding: background then active, when a listener exists.
		const appStateChange = addAppState.mock.calls.find(([event]) => event === "change");
		await act(async () => {
			(appStateChange?.[1] as ((state: string) => void) | undefined)?.("background");
			(appStateChange?.[1] as ((state: string) => void) | undefined)?.("active");
		});
		// Simulated keyboard dismiss: the field blurs (the component boundary).
		// M5/F036 retained-raw: focus/blur lifecycle events driven directly (the 4.8 keyboard-focus/dismiss seam).
		fireEvent(notesNode48() as never, "blur");
		await act(async () => {});
		// Nothing cleared: the typed value survives; no exit, no dialog.
		expect(notesNode48().props.value).toBe("Layout survivor");
		expect(__control.calls.filter((call) => call.method === "back")).toHaveLength(0);
		expect(jest.spyOn(Alert, "alert")).not.toHaveBeenCalled();
		// The pinned Save bar stays reachable (Story 4.8 RED: no bar exists).
		expect(saveAction48()).not.toBeNull();
	});

	// R4★ (C06) — S11: the gate is never bypassed after a layout event. RED.
	test("4.8-C06 [P1] S11 the gate is never bypassed: back after a layout event still confirms when dirty (RED)", async () => {
		jest.spyOn(Alert, "alert").mockImplementation(() => {});
		mockRead47.mockResolvedValue(RICH_47);
		__control.setParams({ id: FIXT_ID_47 });
		render(<EntryEdit47 />);
		await flushRead47();
		await user().clear(notesFieldHost());
		await user().type(notesFieldHost(), "Rotation gate survivor");
		// Simulated rotation: a layout change on the one scroll container.
		const scroll = screen.UNSAFE_getAllByType(ScrollView as never)[0];
		// M5/F036 retained-raw: a layout event is a lifecycle event outside any user-event API (the 4.8 layout-blanket arms).
		fireEvent(scroll as never, "layout", {
			// The full-form KAV receives the event; match RN's synthetic event API.
			persist: () => {},
			nativeEvent: { layout: { x: 0, y: 0, width: 800, height: 400 } },
		});
		await user().press(screen.getByTestId("drill-in-header-exit"));
		// Story 4.8 RED: no gate exists — the layout event bypassed nothing
		// because there is no gate at all; the confirm must still appear.
		expect(captureAlert48().title).toBe(DISCARD_TITLE_ORACLE_48);
	});

	// spec-fix-edit-notes-keyboard AC-1/2/3: exercise NOTES itself through
	// focus, dismiss/reopen and scrolling, then Keep editing and real Save.
	// These are component state/dispatch checks; device evidence owns caret
	// visibility, actual keyboard displacement and the updated Detail screen.
	test.each([
		{ platform: "ios", keyboardBehavior: "padding" },
		{ platform: "android", keyboardBehavior: "height" },
	] as const)(
		"4.8-C06 [P1] AC-1/2/3 $platform Notes survives keyboard reopen, scroll and Keep editing; Save submits exact multiline notes with active avoidance",
		async ({ platform, keyboardBehavior }) => {
			jest.replaceProperty(Platform, "OS", platform);
			const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
			const seeded = seedStoreRuntime48();
			mockRead47.mockResolvedValue(RICH_47);
			__control.setParams({ id: FIXT_ID_47 });
			render(<EntryEdit47 />);
			await flushRead47();
			const editedNotes = "First keyboard line\nSecond keyboard line\nThird keyboard line";
			await user().clear(notesFieldHost());
			await user().type(notesFieldHost(), editedNotes, { skipBlur: true });
			// Focus/blur are lifecycle events, not proof of native IME geometry.
			fireEvent(notesFieldHost(), "blur");
			fireEvent(notesFieldHost(), "focus");
			// Re-pinned 2026-10-31 (cask-complete flavors): the picker's cask
			// strip is a horizontal carousel inside the ONE vertical scroll —
			// the scroll target selects vertical containers only. The instance
			// type derives from the harness render result (ReactTestInstance
			// type is not a direct dependency of the app).
			type Instance473 = ReturnType<typeof render>["root"];
			const scroll = (
				screen.UNSAFE_getAllByType(ScrollView as never) as unknown as Instance473[]
			).filter((node: { props: { horizontal?: boolean } }) => node.props.horizontal !== true)[0]!;
			fireEvent.scroll(scroll, { nativeEvent: { contentOffset: { x: 0, y: 0 } } });
			fireEvent.scroll(scroll, { nativeEvent: { contentOffset: { x: 0, y: 900 } } });
			await user().type(notesFieldHost(), "\nStill editable", { skipBlur: true });
			const finalNotes = `${editedNotes}\nStill editable`;
			expect(notesNode48().props.value).toBe(finalNotes);
			expect(seeded.statements).toHaveLength(0);
			expect(__control.calls.filter((call) => call.method === "back")).toHaveLength(0);
			expect(alert).not.toHaveBeenCalled();
			// Dirty state survives: exit still gates, and Keep preserves all text.
			await user().press(screen.getByTestId("drill-in-header-exit"));
			expect(captureAlert48().title).toBe(DISCARD_TITLE_ORACLE_48);
			const keep = captureAlert48().buttons.find(
				(button) => button.text === KEEP_ACTION_ORACLE_48,
			)!;
			await act(async () => keep.onPress?.());
			expect(notesNode48().props.value).toBe(finalNotes);
			expect(seeded.statements).toHaveLength(0);
			expect(__control.calls.filter((call) => call.method === "back")).toHaveLength(0);
			const save = saveAction48()!;
			expect(save.props.accessibilityState?.disabled ?? false).toBe(false);
			await user().press(save);
			await flushRead47();
			const updates = seeded.statements.filter((statement) =>
				statement.sql.startsWith('UPDATE "entries"'),
			);
			expect(updates).toHaveLength(1);
			expect(updates[0]!.sql).toContain('"notes" = ?');
			expect(updates[0]!.params[0]).toBe(finalNotes);
			expect(
				seeded.statements
					.map((statement) => statement.sql)
					.filter((sql) => /^(BEGIN|COMMIT|ROLLBACK)$/.test(sql)),
			).toEqual(["BEGIN", "COMMIT"]);
			expect(__control.calls.filter((call) => call.method === "back")).toHaveLength(1);
			// Re-pin the failed Android mechanism; iOS keeps padding avoidance.
			const avoiding = screen.UNSAFE_getByType(KeyboardAvoidingView as never);
			expect(avoiding.props.behavior).toBe(keyboardBehavior);
			// Re-pinned 2026-10-31 (cask-complete flavors): vertical containers
			// only inside the avoidance frame (the cask strip is a horizontal
			// carousel, never a second page scroll).
			expect(
				(
					avoiding.findAllByType(ScrollView as never) as unknown as Array<{
						props: { horizontal?: boolean };
					}>
				).filter((node) => node.props.horizontal !== true),
			).toHaveLength(1);
			// One avoidance owner avoids duplicate iOS keyboard displacement.
			expect(scroll.props.automaticallyAdjustKeyboardInsets ?? false).toBe(false);
			expect(within(avoiding as never).queryAllByLabelText(SAVE_ORACLE_48)).toHaveLength(1);
		},
	);

	// R9 (C07) protective re-pin — S12 kept load arms byte-identical.
	test("4.8-C07 [P1] S12 kept load arms byte-identical: a missing row commits the full-page errorEntryNotFound QuietError as the ONLY content (protective re-pin)", async () => {
		mockRead47.mockResolvedValue(null);
		__control.setParams({ id: FIXT_ID_47 });
		render(<EntryEdit47 />);
		await flushRead47();
		const quiet = screen.queryByTestId("quiet-error");
		expect(quiet).not.toBeNull();
		expect(screen.getByText(strings.errorEntryNotFound)).toBeTruthy();
		expect(screen.queryByText(strings.entryEditVerdictLabel)).toBeNull();
		await user().press(screen.getByText(strings.errorEntryNotFoundAction));
		expect(__control.calls).toContainEqual({ method: "back", args: [] });
	});

	// R9 (C07) protective guard — page-wide negative censuses.
	test("4.8-C07 [P1] page-wide negative censuses on the loaded page: no toast, no success announcement, no spinner, no raw ERR_ code (protective guard)", async () => {
		const announce = announceSpy47();
		mockRead47.mockResolvedValue(RICH_47);
		__control.setParams({ id: FIXT_ID_47 });
		render(<EntryEdit47 />);
		await flushRead47();
		expect(announce).not.toHaveBeenCalled();
		// UNSAFE_queryAllByType (not getAllByType): a zero-census must read as
		// an empty array, never a "No instances found" throw.
		expect(screen.UNSAFE_queryAllByType(ActivityIndicator as never)).toHaveLength(0);
		expect(screen.queryByText(strings.logVerdictSavedMorph)).toBeNull();
		const texts = orderedTexts47().join(" ");
		expect(texts).not.toContain("ERR_");
		expect(texts).not.toContain("Toast");
	});
});
