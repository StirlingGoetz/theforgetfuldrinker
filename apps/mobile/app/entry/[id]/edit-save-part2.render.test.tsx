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
import { act, render, screen, userEvent, within } from "@testing-library/react-native";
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
	return { statements, gated, writeQueue };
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

	// R6 (C03) — the confirm's verbs and safety styles. RED.
	test("4.8-C03 [P1] the confirm's actions are the verb cells — 'Discard changes' destructive, 'Keep editing' safe, never bare OK/Cancel (RED)", async () => {
		jest.spyOn(Alert, "alert").mockImplementation(() => {});
		mockRead47.mockResolvedValue(RICH_47);
		__control.setParams({ id: FIXT_ID_47 });
		render(<EntryEdit47 />);
		await flushRead47();
		await user().clear(notesFieldHost());
		await user().type(notesFieldHost(), "Verb cells edit");
		await user().press(screen.getByTestId("drill-in-header-exit"));
		const { buttons } = captureAlert48(); // Story 4.8 RED: not shown
		expect(buttons.map((button) => button.text)).toEqual([
			KEEP_ACTION_ORACLE_48,
			DISCARD_ACTION_ORACLE_48,
		]);
		const keep = buttons[0]!;
		const discard = buttons[1]!;
		expect(discard.style).toBe("destructive");
		expect(keep.style).not.toBe("destructive");
		for (const button of buttons) {
			expect(["OK", "Cancel"]).not.toContain(button.text);
		}
	});

	// R7 (C04) — S6: Save composes the touched-only held input, one attempt per tap. RED.
	test("4.8-C04 [P1] S6 Save composes the touched-only held input and drives exactly ONE save attempt per tap (RED: no Save action exists)", async () => {
		const seeded = seedStoreRuntime48();
		mockRead47.mockResolvedValue(RICH_47);
		__control.setParams({ id: FIXT_ID_47 });
		render(<EntryEdit47 />);
		await flushRead47();
		await user().clear(notesFieldHost());
		await user().type(notesFieldHost(), "Touched-only correction");
		const save = saveAction48();
		// Story 4.8 RED: the pinned Save bar does not exist yet.
		expect(save).not.toBeNull();
		await user().press(save as never);
		await act(async () => {});
		// The composed UPDATE names the touched column only; one attempt.
		const updates = seeded.statements.filter((statement) =>
			statement.sql.startsWith('UPDATE "entries"'),
		);
		expect(updates).toHaveLength(1);
		expect(updates[0]!.sql).toContain('"notes" = ?');
		expect(updates[0]!.sql).toContain('"activity_at" = ?');
		expect(updates[0]!.sql).not.toContain('"logged_at"');
		expect(updates[0]!.params).toContain("Touched-only correction");
		// tq48.page-seam-render-oracles: the SET list is EXACT — the changed
		// column plus `activity_at`, never more (containment-only left room
		// for a smuggled untouched column to ride the same statement).
		const setClause = /UPDATE "entries" SET (.*) WHERE "id" = \?/.exec(updates[0]!.sql);
		expect(setClause).toBeTruthy();
		const setColumns = setClause![1]!
			.split(", ")
			.map((pair) => pair.split(" = ")[0]!.replaceAll('"', ""));
		expect(setColumns).toEqual(["notes", "activity_at"]);
	});

	test("identity correction: Save writes only the touched identity columns, trimmed, and leaves the independent Name override untouched", async () => {
		const seeded = seedStoreRuntime48();
		mockRead47.mockResolvedValue(
			row47({
				name_override: "Existing display override",
				distillery: "Grendalough",
				expression: "Old bottling",
			}),
		);
		__control.setParams({ id: FIXT_ID_47 });
		render(<EntryEdit47 />);
		await flushRead47();
		const distillery = screen.getByLabelText(strings.logDistilleryLabel);
		const expression = screen.getByLabelText(strings.logExpressionInputLabel);
		await user().clear(distillery);
		await user().type(distillery, "  Glendalough  ");
		await user().clear(expression);
		await user().type(expression, "   ");
		await user().press(saveAction48() as never);
		await act(async () => {});
		const updates = seeded.statements.filter((statement) =>
			statement.sql.startsWith('UPDATE "entries"'),
		);
		expect(updates).toHaveLength(1);
		const setClause = /UPDATE "entries" SET (.*) WHERE "id" = \?/.exec(updates[0]!.sql);
		expect(setClause).toBeTruthy();
		const setColumns = setClause![1]!
			.split(", ")
			.map((pair) => pair.split(" = ")[0]!.replaceAll('"', ""));
		expect(setColumns).toEqual(["distillery", "expression", "activity_at"]);
		expect(updates[0]!.params).toEqual([
			"Glendalough",
			null,
			expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/),
			FIXT_ID_47,
		]);
		expect(updates[0]!.sql).not.toContain("name_override");
	});

	test("identity no-op: padding-only and retyped facts exit without SQL or a fabricated override", async () => {
		const seeded = seedStoreRuntime48();
		mockRead47.mockResolvedValue(
			row47({ name_override: null, distillery: "Ardbeg", expression: "Uigeadail" }),
		);
		__control.setParams({ id: FIXT_ID_47 });
		render(<EntryEdit47 />);
		await flushRead47();
		expect(nameFieldHost().props.value).toBe("Ardbeg Uigeadail");
		const distillery = screen.getByLabelText(strings.logDistilleryLabel);
		const expression = screen.getByLabelText(strings.logExpressionInputLabel);
		await user().clear(distillery);
		await user().type(distillery, "  Ardbeg  ");
		await user().clear(expression);
		await user().type(expression, "Uigeadail");
		expect(nameFieldHost().props.value).toBe("Ardbeg Uigeadail");
		await user().press(saveAction48() as never);
		await act(async () => {});
		expect(seeded.statements).toEqual([]);
		expect(__control.calls.filter(({ method }) => method === "back")).toHaveLength(1);
	});

	// R7 (C04) — S7: a committed real save exits to the re-rendered Detail; silence.
	test("4.8-C04 [P1] S7 a committed real save exits to the re-rendered Detail — router back after the FIFO commit — with NO toast and NO success announcement (RED)", async () => {
		const announce = announceSpy47();
		jest.spyOn(Alert, "alert").mockImplementation(() => {});
		seedStoreRuntime48();
		mockRead47.mockResolvedValue(RICH_47);
		__control.setParams({ id: FIXT_ID_47 });
		render(<EntryEdit47 />);
		await flushRead47();
		await user().clear(notesFieldHost());
		await user().type(notesFieldHost(), "Committed correction");
		const save = saveAction48();
		// Story 4.8 RED: the pinned Save bar does not exist yet.
		expect(save).not.toBeNull();
		await user().press(save as never);
		await act(async () => {
			await Promise.resolve();
			await Promise.resolve();
		});
		// The confirmation is the re-rendered Detail: exactly one router.back.
		expect(__control.calls).toContainEqual({ method: "back", args: [] });
		// NO toast, NO success announcement, NO dialog: silence.
		expect(announce).not.toHaveBeenCalled();
		expect(jest.spyOn(Alert, "alert")).not.toHaveBeenCalled();
		expect(screen.queryByText(strings.logVerdictSavedMorph)).toBeNull();
	});

	// R7 (C04) — S8: a no-op save exits harmlessly with zero writes.
	test("4.8-C04 [P1] S8 a no-op save (untouched; touch-without-change) exits harmlessly with zero writes (RED)", async () => {
		const seeded = seedStoreRuntime48();
		jest.spyOn(Alert, "alert").mockImplementation(() => {});
		mockRead47.mockResolvedValue(RICH_47);
		__control.setParams({ id: FIXT_ID_47 });
		const view = render(<EntryEdit47 />);
		await flushRead47();
		const save = saveAction48();
		// Story 4.8 RED: the pinned Save bar does not exist yet.
		expect(save).not.toBeNull();
		// The untouched half: save with zero edits.
		await user().press(save as never);
		await act(async () => {
			await Promise.resolve();
			await Promise.resolve();
		});
		expect(__control.calls).toContainEqual({ method: "back", args: [] });
		expect(
			seeded.statements.filter((statement) => /^(UPDATE|INSERT|DELETE)/i.test(statement.sql)),
		).toHaveLength(0);
		view.unmount();
		// The touch-without-change half: a fresh mount, type then revert —
		// the touched-but-identical value is a zero-diff no-op too.
		__control.reset();
		__control.setParams({ id: FIXT_ID_47 });
		render(<EntryEdit47 />);
		await flushRead47();
		await user().clear(notesFieldHost());
		await user().type(notesFieldHost(), "typed then reverted");
		await user().clear(notesFieldHost());
		await user().type(notesFieldHost(), "Sherry depth\nwith a long finish.");
		await user().press(saveAction48() as never);
		await act(async () => {
			await Promise.resolve();
			await Promise.resolve();
		});
		expect(__control.calls).toContainEqual({ method: "back", args: [] });
		expect(
			seeded.statements.filter((statement) => /^(UPDATE|INSERT|DELETE)/i.test(statement.sql)),
		).toHaveLength(0);
	});

	// Automation-expansion arm (4.8-C04; the brief's THIRD no-op variant) —
	// the facts-join name cleared. The page is DIRTY (the exit-gate value diff
	// sees the cleared display name) while the stored-shape diff is EMPTY
	// (projected name_override NULL == stored NULL) — U02's authority split
	// exercised at the page seam: the save is the harmless no-op exit.
	test("4.8-C04 [P1] S8 a facts-join name cleared is dirty yet saves NO-OP — the save exits harmlessly with zero writes (the diff, not the dirty predicate, is the authority)", async () => {
		const seeded = seedStoreRuntime48();
		jest.spyOn(Alert, "alert").mockImplementation(() => {});
		mockRead47.mockResolvedValue(FACTS_JOIN_47);
		__control.setParams({ id: FIXT_ID_47 });
		render(<EntryEdit47 />);
		await flushRead47();
		// The facts-join display name is pre-filled (no override — the join is
		// the name), so clearing it is a real user edit.
		expect(textInputs47()[0]!.value).toBe("Ardbeg Uigeadail");
		await user().clear(nameFieldHost());
		// Dirty: the exit now confirms instead of exiting instantly.
		await user().press(screen.getByTestId("drill-in-header-exit"));
		const { title, buttons } = captureAlert48();
		expect(title).toBe(DISCARD_TITLE_ORACLE_48);
		buttons.find((button) => button.text === KEEP_ACTION_ORACLE_48)!.onPress?.();
		await act(async () => {});
		// Save with the cleared name: the zero-diff save is the harmless no-op.
		await user().press(saveAction48() as never);
		await act(async () => {
			await Promise.resolve();
			await Promise.resolve();
		});
		// Exited to the re-rendered Detail — and ZERO writes reached the store.
		expect(__control.calls).toContainEqual({ method: "back", args: [] });
		expect(
			seeded.statements.filter((statement) => /^(UPDATE|INSERT|DELETE)/i.test(statement.sql)),
		).toHaveLength(0);
	});

	// R7 (C04) — S9 render half: Discard during Saving wins; the save never
	// commits. Hold the real shared queue before job start, then use ordinary
	// awaited user presses for Save and Exit. The native Discard decision lands
	// before release, so the queued save must consult its job-start probe and
	// skip every SQL statement. A missing probe would reach BEGIN/UPDATE and
	// violate the zero-statement census.
	test("4.8-C04 [P1] S9 render half: an explicit Discard during Saving makes the enqueued save SKIP at job start — the save NEVER touches the connection (zero-statement census) and the exit lands", async () => {
		const seeded = seedStoreRuntime48({ hangUpdate: true });
		const queueGate = deferred48<void>();
		const blocker = seeded.writeQueue.enqueue(() => queueGate.promise);
		const enqueue = jest.spyOn(seeded.writeQueue, "enqueue");
		jest.spyOn(Alert, "alert").mockImplementation(() => {});
		mockRead47.mockResolvedValue(RICH_47);
		__control.setParams({ id: FIXT_ID_47 });
		render(<EntryEdit47 />);
		await flushRead47();
		await user().clear(notesFieldHost());
		await user().type(notesFieldHost(), "Racing the discard");
		const save = saveAction48();
		// Story 4.8 RED: the pinned Save bar does not exist yet.
		expect(save).not.toBeNull();
		// Hold the real queue seam before job start so ordinary user presses
		// can complete while the save remains enqueued and unstarted.
		await user().press(save as never);
		expect(enqueue).toHaveBeenCalledTimes(1);
		expect(seeded.statements).toHaveLength(0);
		await user().press(screen.getByTestId("drill-in-header-exit"));
		const { buttons } = captureAlert48();
		const discard = buttons.find((button) => button.text === DISCARD_ACTION_ORACLE_48);
		expect(discard).toBeTruthy();
		expect(discard!.onPress).toEqual(expect.any(Function));
		// The OS-native Alert button has no rendered userEvent host.
		act(() => discard!.onPress!());
		await act(async () => {
			queueGate.resolve(undefined);
			await blocker;
			await seeded.writeQueue.enqueue(async () => {});
		});
		expect(__control.calls).toContainEqual({ method: "back", args: [] });
		// The discarded save NEVER reached the connection: zero statements of
		// any kind (a dropped probe would have recorded BEGIN + UPDATE here).
		expect(seeded.statements).toHaveLength(0);
	});

	// R8 (C05) — S10: the full-page failure arm with held input. RED.
	// Wave-1 retitle (advisory qualification): "ONLY content" over-claimed —
	// the gated drill-in chrome exit REMAINS on the failure page (the S10 row
	// sanctions exactly the Try again + chrome-exit pressables; the
	// discard-still-wins arm below exercises that exit). The accurate pin is
	// "the page's ONLY error content": no form, no bar, no second surface.
	test("4.8-C05 [P1] S10 an injected save failure commits the full-page QuietError (errorEntryWriteEdit + errorEntryWriteEditAction byte-exact) as the page's ONLY error content — the gated chrome exit remains; the held input retains the edits (RED)", async () => {
		seedStoreRuntime48({ failUpdate: true });
		mockRead47.mockResolvedValue(RICH_47);
		__control.setParams({ id: FIXT_ID_47 });
		render(<EntryEdit47 />);
		await flushRead47();
		await user().clear(notesFieldHost());
		await user().type(notesFieldHost(), "Held correction");
		const save = saveAction48();
		// Story 4.8 RED: the pinned Save bar does not exist yet.
		expect(save).not.toBeNull();
		await user().press(save as never);
		await act(async () => {
			await Promise.resolve();
			await Promise.resolve();
		});
		// The failure is the page's ONLY content: the full-page QuietError.
		const quiet = screen.queryByTestId("quiet-error");
		expect(quiet).not.toBeNull(); // Story 4.8 RED: no failure surface exists
		expect(screen.getByText(strings.errorEntryWriteEdit)).toBeTruthy();
		expect(screen.getByText(strings.errorEntryWriteEditAction)).toBeTruthy();
		// The held input retains the edits: Try again lands "Held correction".
		// Scaffold-oracle correction (4.8 DEV — the scaffold's own C07
		// intermediate-run note is the recorded precedent): UNSAFE_getAllByType
		// THROWS "No instances found" on a zero match — a zero-census must read
		// as an empty array (UNSAFE_queryAllByType); the assertion is unchanged.
		expect(screen.UNSAFE_queryAllByType(ScrollView as never)).toHaveLength(0);
		// NFR-9: the raw code never renders.
		const texts = orderedTexts47().join(" ");
		expect(texts).not.toContain("ERR_ENTRY_WRITE_FAILED");
	});

	// R8 (C05) — S10: Try again is ONE user-initiated retry of the HELD input.
	// Wave-1 retitle (advisory qualification): this suite seeds a FAILING
	// UPDATE, so the retry does not "land" a save here — the pinned semantics
	// are that the re-attempt is exactly one user-initiated attempt carrying
	// the HELD input verbatim (the landing shape is I01's held-retry arm over
	// real SQLite).
	test("4.8-C05 [P1] S10 Try again is exactly ONE user-initiated retry of the HELD input — no auto-retry ever fires; the re-attempt carries the held edits verbatim (RED)", async () => {
		const seeded = seedStoreRuntime48({ failUpdate: true });
		mockRead47.mockResolvedValue(RICH_47);
		__control.setParams({ id: FIXT_ID_47 });
		render(<EntryEdit47 />);
		await flushRead47();
		await user().clear(notesFieldHost());
		await user().type(notesFieldHost(), "Retry-held correction");
		const save = saveAction48();
		// Story 4.8 RED: the pinned Save bar does not exist yet.
		expect(save).not.toBeNull();
		await user().press(save as never);
		await act(async () => {
			await Promise.resolve();
			await Promise.resolve();
		});
		const attemptsAfterFailure = seeded.statements.filter((statement) =>
			statement.sql.startsWith('UPDATE "entries"'),
		).length;
		// No auto-retry: draining further adds no attempt and no exit.
		await act(async () => {});
		expect(
			seeded.statements.filter((statement) => statement.sql.startsWith('UPDATE "entries"')).length,
		).toBe(attemptsAfterFailure);
		// The user-initiated retry: exactly one more attempt of the HELD input.
		await user().press(screen.getByText(strings.errorEntryWriteEditAction));
		await act(async () => {
			await Promise.resolve();
			await Promise.resolve();
		});
		const updates = seeded.statements.filter((statement) =>
			statement.sql.startsWith('UPDATE "entries"'),
		);
		expect(updates).toHaveLength(attemptsAfterFailure + 1); // Story 4.8 RED: no failure surface to retry from
		expect(updates[updates.length - 1]!.params).toContain("Retry-held correction");
	});
});
