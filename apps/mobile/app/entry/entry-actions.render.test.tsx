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
	Alert,
	FlatList,
	ScrollView,
	StyleSheet,
	Text,
} from "react-native";
import { __control } from "../../src/__mocks__/expo-router.ts";
import type { StoreRuntime } from "../../src/data/connection.ts";
import type { EntryRow } from "../../src/data/entry-read.ts";
import * as runtimeAccess from "../../src/data/runtime-access.ts";
import { createWriteQueue } from "../../src/data/writer.ts";
import { BACKUP_META_KEY_FOLDER_REFERENCE } from "../../src/services/backup/atomicity.ts";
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

// F003 (H5): the Story 4.6 detail-actions + entry-missing arms split from
// [id].render.test.tsx into this focused file (whole describe, assertions
// byte-preserved). The harness below is the VERBATIM twin of the original
// file's header, the carried col-0 fixture/action consts + helpers are the
// verbatim defs the 4.6 arms consume, and the sibling naming follows the
// render lane's `.render.test.tsx` suffix rule.

const tableStrings = strings as unknown as Record<string, string | undefined>;

const LABEL_TASTED = "What I tasted";

const LABEL_INTENSE = "How intense"; // WITHOUT the question mark — distinct from capture's logIntensityLabel ("How intense?")

const LABEL_NOTES = "My notes";

const LABEL_DETAILS = "Details";

const FIXT_ID_SECOND = "fixt-entry-4502";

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

function deferred<T>() {
	let resolve!: (value: T) => void;
	const promise = new Promise<T>((resolveFn) => {
		resolve = resolveFn;
	});
	return { promise, resolve };
}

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

const ACTION_SHARE_LABEL = strings.entryDetailShareLabel;

const ACTION_EDIT_LABEL = strings.entryDetailEditLabel;

// Story delete-logged-pour (2026-11-06 founder request): the THIRD action —
// Delete, LAST after Share and Edit. The founder-frozen cells live in the
// string table (CPIN-delete-pour pins them byte-exact).
const ACTION_DELETE_LABEL = strings.entryDetailDeleteLabel;

const ACTION_DELETE_ICON = strings.entryDetailDeleteIcon;

const ACTION_SHARE_ICON = strings.entryDetailShareIcon;

const ACTION_EDIT_ICON = strings.entryDetailEditIcon;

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

	// 2026-10-22 device-defect regression: the detail screen can BE the stack
	// root — a cold deep link (`forgetfuldrinker://entry/<id>`) mounts it with no
	// history behind it. The not-found arm's Back used to call `router.back()`
	// unconditionally, so on that open the error page was a DEAD END: pressing
	// Back did nothing at all (reproduced on the AVD). The page now resolves the
	// exit through the same decision the capture flow uses.
	test("4.6-DEV-001 [P0] as the navigation root the not-found Back replaces onto the Catalog instead of a no-op back", async () => {
		__control.setCanGoBack(false);
		await renderNotFound46();
		const errorRegion = screen.getByTestId("quiet-error");
		const user = userEvent.setup();
		await user.press(
			within(errorRegion).getByRole("button", { name: strings.errorEntryNotFoundAction }),
		);
		// No bare back: it would be unhandled with no history.
		expect(__control.calls.some((c) => c.method === "back")).toBe(false);
		const last = __control.calls[__control.calls.length - 1];
		expect(last).toEqual({ method: "replace", args: ["/(tabs)/catalog"] });
	});

	// …and the history-present arm is byte-unchanged (the error page still backs
	// out normally when it was opened from the Catalog row doorway).
	test("4.6-DEV-002 [P1] with history present the not-found Back is still a plain back", async () => {
		__control.setCanGoBack(true);
		await renderNotFound46();
		const errorRegion = screen.getByTestId("quiet-error");
		const user = userEvent.setup();
		await user.press(
			within(errorRegion).getByRole("button", { name: strings.errorEntryNotFoundAction }),
		);
		expect(__control.calls.some((c) => c.method === "replace")).toBe(false);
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
	// Story delete-logged-pour RE-PIN (explicit 2026-11-06 reason): the
	// inventory is now EXACTLY THREE actions — Share / Edit / Delete — the
	// founder-requested destructive delete rides the SAME DS bar as its LAST
	// action; every prior "exactly two" byte is superseded by this re-pin
	// (the Share/Edit cells, keys, and geometry stay byte-identical).
	test("4.6-C01 [P1] action-bar inventory (T1; delete-logged-pour re-pin: exactly THREE actions) — '↑ Share' / '✎ Edit' / '🗑 Delete' frozen labels byte-exact from the string table, rendered glyphs, equal-width calm row by UNMODIFIED ActionBar consumption, rendered action-bar-action-{key} testIDs; exactly one back chrome; found body unchanged; the reading order gains the Share → Edit → Delete tail", async () => {
		const view = await renderFound46(FULL_ROW);
		// RED: no action bar exists — the page renders none (R1).
		expect(screen.queryByTestId("action-bar")).toBeTruthy();
		// Frozen copy census: the six founder-frozen values exist as string-table
		// cells (DEV Task 2 adds them; the loose census never guesses key names).
		for (const frozen of [
			ACTION_SHARE_LABEL,
			ACTION_EDIT_LABEL,
			ACTION_DELETE_LABEL,
			ACTION_SHARE_ICON,
			ACTION_EDIT_ICON,
			ACTION_DELETE_ICON,
		]) {
			expect(tableValues()).toContain(frozen);
		}
		// Rendered seam: the 2.2 spec's entry-detail-share/-edit Object IDs map
		// through the shared ActionBar's action-bar-action-{key} scheme (mapping
		// noted in the story spec; the component is never forked).
		expect(screen.queryByTestId("action-bar-action-share")).toBeTruthy();
		expect(screen.queryByTestId("action-bar-action-edit")).toBeTruthy();
		expect(screen.queryByTestId("action-bar-action-delete")).toBeTruthy();
		expect(screen.queryByTestId("action-bar-action-share-label")).toBeTruthy();
		expect(screen.queryByTestId("action-bar-action-edit-label")).toBeTruthy();
		expect(screen.queryByTestId("action-bar-action-delete-label")).toBeTruthy();
		expect(screen.queryByTestId("action-bar-action-share-icon")).toBeTruthy();
		expect(screen.queryByTestId("action-bar-action-edit-icon")).toBeTruthy();
		expect(screen.queryByTestId("action-bar-action-delete-icon")).toBeTruthy();
		// EXACTLY three actions — no fourth control, no overflow (the DS bar's
		// own 1–3 bound carries the delete). 4.6 DEV correction
		// (scaffold-oracle defect class, never executed green at scaffold): the
		// raw findAll census also visits RN HOST duplicates of the DS Pressables
		// (6 nodes for 2 actions); the RNTL query API is the deduplicated
		// composite surface — same "exactly N" semantics, counted correctly.
		const actions = screen.queryAllByTestId(/^action-bar-action-(share|edit|delete)$/);
		expect(actions).toHaveLength(3);
		// Byte-exact frozen labels + rendered glyphs at the label/icon seams.
		expect(
			within(screen.getByTestId("action-bar-action-share")).getByText(ACTION_SHARE_LABEL),
		).toBeTruthy();
		expect(
			within(screen.getByTestId("action-bar-action-edit")).getByText(ACTION_EDIT_LABEL),
		).toBeTruthy();
		expect(
			within(screen.getByTestId("action-bar-action-delete")).getByText(ACTION_DELETE_LABEL),
		).toBeTruthy();
		expect(
			within(screen.getByTestId("action-bar-action-share")).getByText(ACTION_SHARE_ICON),
		).toBeTruthy();
		expect(
			within(screen.getByTestId("action-bar-action-edit")).getByText(ACTION_EDIT_ICON),
		).toBeTruthy();
		expect(
			within(screen.getByTestId("action-bar-action-delete")).getByText(ACTION_DELETE_ICON),
		).toBeTruthy();
		// A11Y-3.2-01 (SR matrix): each action exposes ONE accessible name — the
		// frozen visible label; the ↑/✎/🗑 glyph carries no accessible name of its
		// own (never a shared SR label; native traversal stays B01 pending).
		for (const [key, label, icon] of [
			["share", ACTION_SHARE_LABEL, ACTION_SHARE_ICON],
			["edit", ACTION_EDIT_LABEL, ACTION_EDIT_ICON],
			["delete", ACTION_DELETE_LABEL, ACTION_DELETE_ICON],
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
			["delete", ACTION_DELETE_LABEL],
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
			"action-bar-action-delete",
			"action-bar-action-edit",
			"action-bar-action-share",
		]);
		// Equal-width calm row: the shipped multi-action DS geometry (flex: 1 per
		// action) observed at the rendered seam — UNMODIFIED ActionBar consumption.
		for (const key of ["share", "edit", "delete"]) {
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
		// SR reading order: the 4.5 order gains the interactive Share → Edit →
		// Delete tail AFTER the body (2.2 spec §260; epic SR matrix row 4.6;
		// the delete-logged-pour re-pin extends the tail with Delete LAST).
		const readingOrder = [
			"←",
			"Ardbeg Uigeadail",
			ACTION_SHARE_ICON,
			ACTION_SHARE_LABEL,
			ACTION_EDIT_ICON,
			ACTION_EDIT_LABEL,
			ACTION_DELETE_ICON,
			ACTION_DELETE_LABEL,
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
	// Story delete-logged-pour RE-PIN (explicit 2026-11-06 reason): Delete is
	// now the SANCTIONED third action-bar action (C01 pins the exact
	// three-action inventory), so the census drops the "delete" token from the
	// negative regex and instead pins the delete word to the action-bar seam
	// ONLY — one rendered "Delete" text, inside the bar's action, never a
	// second delete surface.
	test("4.6-C06 [P1] negative-inventory census (AC2; protective guard; delete-logged-pour re-pin: Delete is the sanctioned third action): every role-button element is the back chrome or an action-bar action; the delete word renders ONLY at the action-bar seam; zero inline/related/external surfaces, zero custom long-press handlers, chips/sliders stay non-interactive read mode, no loading chatter", async () => {
		const view = await renderFound46(FULL_ROW);
		// Pressable/role census: every role-button node is a sanctioned control —
		// the drill-in exit today; the three action-bar actions once they land.
		const buttons = view.UNSAFE_queryAllByProps({ accessibilityRole: "button" });
		expect(buttons.length).toBeGreaterThanOrEqual(1);
		for (const node of buttons) {
			const testID = typeof node.props.testID === "string" ? node.props.testID : "";
			expect(testID === "drill-in-header-exit" || testID.startsWith("action-bar-action-")).toBe(
				true,
			);
		}
		expect(screen.getAllByTestId("drill-in-header-exit")).toHaveLength(1);
		// Negative inventory: no inline-edit, related-entries rail, or external
		// deep-link affordance anywhere in the mounted tree.
		expect(screen.queryAllByText(/related|https?:\/\/|www\./i)).toHaveLength(0);
		// The delete word renders at the action-bar seam ONLY: one label text
		// (the merged-element label child), no other delete surface.
		const deleteTexts = screen.queryAllByText(/delete/i);
		expect(deleteTexts).toHaveLength(1);
		expect(screen.getByTestId("action-bar-action-delete-label").props.children).toMatch(/delete/i);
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
	// Story delete-logged-pour RE-PIN (explicit 2026-11-06 reason): the third
	// action's closure rides the SAME referential-stability contract — the
	// delete confirm closure is captured and re-asserted across the
	// fresh-truth re-render alongside Share/Edit.
	test("4.6-C08 [P1] return-from-Edit re-read/re-render (T4; delete-logged-pour re-pin: the delete closure joins the stability census): the Edit handoff is the only entry into the return arm — the re-render exposes ONLY fresh truth and the three new onPress closures stay referentially stable across it", async () => {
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
		// 4.1 lesson: the new onPress closures stay referentially stable
		// across the fresh-truth re-render (identity captured before/after).
		const shareBefore = screen.getByTestId("action-bar-action-share").props.onPress;
		const editBefore = screen.getByTestId("action-bar-action-edit").props.onPress;
		const deleteBefore = screen.getByTestId("action-bar-action-delete").props.onPress;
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
		expect(screen.getByTestId("action-bar-action-delete").props.onPress).toBe(deleteBefore);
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

// ─────────────────────────────────────────────────────────────────────────────
// Story delete-logged-pour (2026-11-06 founder request; spec
// spec-delete-logged-pour.md) — the confirmed destructive Delete action.
// UNIT-LEVEL (mocked expo-router + store bridges) — never cited as native
// navigation/routing proof. The harness is the 4.8 store-runtime double
// (seedStoreRuntime48's shape): a recording driver over the REAL
// single-writer FIFO queue, bound through `runtimeAccess.setStoreRuntime`.
// The delete seam's own FIFO/rollback/held/probe proofs live in the Node lane
// (entry-delete.test.ts); these arms pin the PAGE: the one OS-native confirm
// (Keep safe / Delete destructive, the one-dialog latch, Android onDismiss
// acts as Keep), zero writes on cancel, one FIFO delete + exit on confirm
// (back AND root-replace arms), the full-page Quiet Error failure arm with
// one-user-initiated retry, no delete action in the pre-read/error arms, and
// the founder-decision-A snapshot refresh consult at commit (the eligibility
// meta read is the enqueuer's first event-time touch). Native confirm-dialog
// presentation, native AT traversal, and representative-ARM evidence stay
// pending/no-claim.
// ─────────────────────────────────────────────────────────────────────────────

interface DeleteStatementRecord {
	sql: string;
	params: unknown[];
}

function seedStoreRuntimeForDelete(options: { failDelete?: boolean; gateDelete?: boolean } = {}) {
	const statements: DeleteStatementRecord[] = [];
	const metaGets: string[] = [];
	// Mutable driver fault (the retry-SUCCEEDS arm repairs it mid-test).
	let failDelete = options.failDelete === true;
	// The busy-guard/unmount arms: a release handle for a DELETE parked
	// mid-transaction (assigned when the gated statement runs).
	let releaseGatedDelete: (() => void) | null = null;
	const database = {
		async getAllAsync(): Promise<readonly unknown[]> {
			return [];
		},
		async runAsync(sql: string, params: readonly unknown[]) {
			if (/^(BEGIN|COMMIT|ROLLBACK)$/i.test(sql)) {
				statements.push({ sql, params: [...params] });
				return undefined;
			}
			if (failDelete && sql.startsWith('DELETE FROM "entries"')) {
				// The failing statement is attempted, never recorded (the 4.8
				// harness idiom): the guarded window ROLLBACKs it.
				throw new Error("delete harness: delete failure");
			}
			if (options.gateDelete === true && sql.startsWith('DELETE FROM "entries"')) {
				// The gated DELETE is recorded, then PARKED until the test
				// releases it (the transaction stays in flight).
				statements.push({ sql, params: [...params] });
				const gate = deferred<void>();
				releaseGatedDelete = () => gate.resolve();
				await gate.promise;
				return undefined;
			}
			statements.push({ sql, params: [...params] });
			return undefined;
		},
	};
	const meta = {
		get: async (key: string) => {
			metaGets.push(key);
			return null; // unconfigured: the enqueuer's honest silent no-enqueue arm
		},
		set: async () => undefined,
	};
	runtimeAccess.setStoreRuntime({
		database,
		meta,
		writeQueue: createWriteQueue(),
	} as unknown as StoreRuntime);
	return {
		statements,
		metaGets,
		repair: () => {
			failDelete = false;
		},
		releaseGatedDelete: () => {
			releaseGatedDelete?.();
		},
	};
}

async function flushDelete(): Promise<void> {
	await act(async () => {
		await Promise.resolve();
		await Promise.resolve();
		await Promise.resolve();
		await Promise.resolve();
	});
}

interface CapturedAlert {
	title: unknown;
	buttons: Array<{ text: string; style?: string; onPress?: () => void }>;
	options: { onDismiss?: () => void } | undefined;
}

function captureDeleteAlert(spy: ReturnType<typeof jest.spyOn>, index = 0): CapturedAlert {
	const call = spy.mock.calls[index];
	if (!call) {
		throw new Error("delete-logged-pour RED: the OS confirm was not shown");
	}
	return {
		title: call[0],
		buttons: (call[2] ?? []) as CapturedAlert["buttons"],
		options: call[3] as CapturedAlert["options"],
	};
}

describe("Story delete-logged-pour: the confirmed destructive Delete action", () => {
	let announceSpy: ReturnType<typeof jest.spyOn>;

	beforeEach(() => {
		jest.clearAllMocks();
		__control.reset();
		announceSpy = jest
			.spyOn(AccessibilityInfo, "announceForAccessibility")
			.mockImplementation(() => undefined);
	});

	afterEach(() => {
		jest.restoreAllMocks();
		__control.reset();
		// Self-cleaning: the store-runtime seam swap is reset on every exit path.
		runtimeAccess.setStoreRuntime(null);
	});

	async function renderFoundForDelete(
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
		await flushDelete();
		return utils;
	}

	async function openConfirmForDelete(alertIndex = 0): Promise<{
		alertSpy: ReturnType<typeof jest.spyOn>;
		keep: { text: string; style?: string; onPress?: () => void };
		destructive: { text: string; style?: string; onPress?: () => void };
		onDismiss: (() => void) | undefined;
	}> {
		const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
		const user = userEvent.setup();
		await user.press(screen.getByTestId("action-bar-action-delete"));
		const alert = captureDeleteAlert(alertSpy, alertIndex);
		const keep = alert.buttons.find((button) => button.style === "cancel")!;
		const destructive = alert.buttons.find((button) => button.style === "destructive")!;
		return { alertSpy, keep, destructive, onDismiss: alert.options?.onDismiss };
	}

	test("DEL-C01 [P1] the Delete tap opens EXACTLY ONE OS-native confirm with the frozen title and Keep (cancel, safe) / Delete (destructive) verb actions — zero writes while the dialog stands", async () => {
		const seeded = seedStoreRuntimeForDelete();
		await renderFoundForDelete(FULL_ROW);
		const { alertSpy, keep, destructive } = await openConfirmForDelete();
		expect(alertSpy.mock.calls).toHaveLength(1);
		expect(captureDeleteAlert(alertSpy).title).toBe(strings.entryDeleteConfirmTitle);
		expect(keep.text).toBe(strings.entryDeleteKeepAction);
		expect(destructive.text).toBe(strings.entryDeleteConfirmAction);
		// Zero writes while the confirm stands: nothing reached the FIFO.
		expect(seeded.statements).toHaveLength(0);
	});

	test("DEL-C02 [P1] Keep = the zero-write arm — the entry stays, nothing is held, and the latch RE-ARMS: a later Delete tap re-opens the confirm", async () => {
		const seeded = seedStoreRuntimeForDelete();
		await renderFoundForDelete(FULL_ROW);
		const { alertSpy, keep } = await openConfirmForDelete();
		await act(async () => {
			keep.onPress?.();
		});
		await flushDelete();
		// Zero writes; the body is unchanged; no exit fired.
		expect(seeded.statements).toHaveLength(0);
		expect(screen.queryByTestId("action-bar")).toBeTruthy();
		expect(screen.getByText("Ardbeg Uigeadail")).toBeTruthy();
		expect(__control.calls.some((call) => call.method === "back")).toBe(false);
		expect(__control.calls.some((call) => call.method === "replace")).toBe(false);
		// The latch re-arms: the next Delete tap opens the confirm AGAIN.
		const user = userEvent.setup();
		await user.press(screen.getByTestId("action-bar-action-delete"));
		expect(alertSpy.mock.calls).toHaveLength(2);
		expect(captureDeleteAlert(alertSpy, 1).title).toBe(strings.entryDeleteConfirmTitle);
	});

	test("DEL-C03 [P1] the Android dismissal arm: onDismiss acts as Keep — zero writes, the latch re-arms (the 4.8 RN 0.86.2 onDismiss-fires-only rule)", async () => {
		const seeded = seedStoreRuntimeForDelete();
		await renderFoundForDelete(FULL_ROW);
		const { alertSpy, onDismiss } = await openConfirmForDelete();
		expect(typeof onDismiss).toBe("function");
		await act(async () => {
			onDismiss?.();
		});
		await flushDelete();
		// Zero writes; the found body stands; the latch re-arms.
		expect(seeded.statements).toHaveLength(0);
		expect(screen.getByTestId("action-bar")).toBeTruthy();
		const user = userEvent.setup();
		await user.press(screen.getByTestId("action-bar-action-delete"));
		expect(alertSpy.mock.calls).toHaveLength(2);
	});

	test("DEL-C04 [P1] confirm Delete = ONE FIFO delete transaction (BEGIN → DELETE the one row → COMMIT) + the exitDecision exit (back with history) + NO announcement + the founder-decision-A snapshot refresh consult at commit", async () => {
		const seeded = seedStoreRuntimeForDelete();
		await renderFoundForDelete(FULL_ROW);
		const { destructive } = await openConfirmForDelete();
		await act(async () => {
			destructive.onPress?.();
		});
		await flushDelete();
		await waitFor(() => expect(__control.calls.some((call) => call.method === "back")).toBe(true));
		// ONE FIFO job: BEGIN → DELETE the one row → COMMIT — nothing else.
		expect(seeded.statements.map((recorded) => recorded.sql)).toEqual([
			"BEGIN",
			'DELETE FROM "entries" WHERE "id" = ?',
			"COMMIT",
		]);
		expect(seeded.statements[1]!.params).toEqual([FIXT_ID]);
		// No drafts/meta writes: the delete writes the entries table only.
		expect(seeded.statements.some((recorded) => /"draft"|"meta"/i.test(recorded.sql))).toBe(false);
		// No announcement, no toast: the updated Catalog IS the confirmation.
		expect(announceSpy).not.toHaveBeenCalled();
		// Founder decision A: the committed delete consults the 7.2 enqueuer —
		// the eligibility read at the event is the run's first meta touch (the
		// unconfigured double takes the honest silent no-enqueue arm).
		expect(seeded.metaGets).toContain(BACKUP_META_KEY_FOLDER_REFERENCE);
	});

	test("DEL-C05 [P1] Entry Detail as the navigation ROOT: the committed delete replaces onto the home Catalog — never a dead end", async () => {
		const seeded = seedStoreRuntimeForDelete();
		__control.setCanGoBack(false);
		await renderFoundForDelete(FULL_ROW);
		const { destructive } = await openConfirmForDelete();
		await act(async () => {
			destructive.onPress?.();
		});
		await flushDelete();
		await waitFor(() =>
			expect(__control.calls.some((call) => call.method === "replace")).toBe(true),
		);
		expect(__control.calls[__control.calls.length - 1]).toEqual({
			method: "replace",
			args: ["/(tabs)/catalog"],
		});
		expect(seeded.statements.map((recorded) => recorded.sql)).toEqual([
			"BEGIN",
			'DELETE FROM "entries" WHERE "id" = ?',
			"COMMIT",
		]);
		expect(__control.calls.some((call) => call.method === "back")).toBe(false);
	});

	test("DEL-C06 [P1] the failing delete: full rollback, the full-page Quiet Error with the frozen additive copy, Try again = ONE user-initiated retry per tap, Back exits without deleting", async () => {
		const seeded = seedStoreRuntimeForDelete({ failDelete: true });
		await renderFoundForDelete(FULL_ROW);
		const { destructive } = await openConfirmForDelete();
		await act(async () => {
			destructive.onPress?.();
		});
		// The failure arm's render settle rides waitFor on the quiet-error
		// testID (never a fixed microtask budget).
		await waitFor(() => expect(screen.getByTestId("quiet-error")).toBeTruthy());
		// The failure arm: the ONLY content — frozen copy, no action bar.
		expect(screen.queryByText(strings.errorEntryWriteDelete)).toBeTruthy();
		expect(screen.getByTestId("quiet-error")).toBeTruthy();
		expect(screen.queryByTestId("action-bar")).toBeNull();
		// The guarded window rolled back: BEGIN → ROLLBACK, zero COMMITs.
		expect(seeded.statements.map((recorded) => recorded.sql)).toEqual(["BEGIN", "ROLLBACK"]);
		// A failed delete never consults the snapshot enqueuer.
		expect(seeded.metaGets).toHaveLength(0);
		// Try again = exactly ONE user-initiated retry per tap.
		const errorRegion = screen.getByTestId("quiet-error");
		const user = userEvent.setup();
		await user.press(
			within(errorRegion).getByRole("button", { name: strings.errorEntryWriteDeleteAction }),
		);
		await flushDelete();
		expect(seeded.statements.map((recorded) => recorded.sql)).toEqual([
			"BEGIN",
			"ROLLBACK",
			"BEGIN",
			"ROLLBACK",
		]);
		// Back (the drill-in exit) leaves WITHOUT deleting: still zero COMMITs.
		await user.press(screen.getByTestId("drill-in-header-exit"));
		expect(__control.calls[__control.calls.length - 1]).toEqual({ method: "back", args: [] });
		expect(seeded.statements.some((recorded) => recorded.sql === "COMMIT")).toBe(false);
	});

	test("DEL-C07 [P1] no delete action exists in the pre-read bare chrome or the not-found error arm — the actions render only in the found body", async () => {
		// Pre-read: the read has not committed — bare drill-in chrome only.
		mockRead.mockImplementation(() => new Promise<EntryRow | null>(() => undefined));
		__control.setParams({ id: FIXT_ID });
		const utils = render(<EntryDetail />);
		await act(async () => {
			__control.focus("root");
		});
		await flushDelete();
		expect(screen.queryByTestId("action-bar")).toBeNull();
		expect(screen.queryByTestId("action-bar-action-delete")).toBeNull();
		utils.unmount();
		// The not-found arm: the existing full-page error — no delete surface.
		mockRead.mockResolvedValue(null);
		__control.setParams({ id: FIXT_ID });
		const errorView = render(<EntryDetail />);
		await act(async () => {
			__control.focus("root");
		});
		await waitFor(() => expect(mockRead).toHaveBeenCalledTimes(2));
		await flushDelete();
		expect(screen.queryByTestId("action-bar")).toBeNull();
		expect(screen.queryByTestId("action-bar-action-delete")).toBeNull();
		expect(screen.queryAllByText(/delete/i)).toHaveLength(0);
		errorView.unmount();
	});

	test("DEL-C08 [P1] the one-dialog latch: a second Delete press while the confirm stands never stacks a second dialog — the alert is still exactly one call, zero writes", async () => {
		const seeded = seedStoreRuntimeForDelete();
		await renderFoundForDelete(FULL_ROW);
		const { alertSpy } = await openConfirmForDelete();
		// A second Delete tap while the confirm stands: the latch holds.
		const user = userEvent.setup();
		await user.press(screen.getByTestId("action-bar-action-delete"));
		expect(alertSpy.mock.calls).toHaveLength(1);
		// Zero writes while the confirm stands.
		expect(seeded.statements).toHaveLength(0);
	});

	test("DEL-C09 [P1] the in-flight busy-guard: a confirm-Delete press while a delete transaction is still running is a SILENT NO-OP — no second FIFO job (the 4.8 saveBusy precedent)", async () => {
		const seeded = seedStoreRuntimeForDelete({ gateDelete: true });
		await renderFoundForDelete(FULL_ROW);
		const { destructive } = await openConfirmForDelete();
		await act(async () => {
			destructive.onPress?.();
		});
		// The first delete parks mid-transaction (BEGIN + the gated DELETE).
		await waitFor(() =>
			expect(seeded.statements.map((recorded) => recorded.sql)).toEqual([
				"BEGIN",
				'DELETE FROM "entries" WHERE "id" = ?',
			]),
		);
		// A second confirm-Delete while in flight: the busy-guard takes it.
		const { destructive: destructiveAgain } = await openConfirmForDelete(1);
		await act(async () => {
			destructiveAgain.onPress?.();
		});
		await flushDelete();
		// Release the parked job: exactly ONE FIFO delete transaction lands —
		// a broken guard would enqueue a second BEGIN → DELETE → COMMIT here.
		seeded.releaseGatedDelete();
		await waitFor(() => expect(__control.calls.some((call) => call.method === "back")).toBe(true));
		expect(seeded.statements.map((recorded) => recorded.sql)).toEqual([
			"BEGIN",
			'DELETE FROM "entries" WHERE "id" = ?',
			"COMMIT",
		]);
	});

	test("DEL-C10 [P1] the retry SUCCEEDS: after one failed delete, repairing the driver and pressing Try again lands the FIFO BEGIN → DELETE → COMMIT, fires the exit, and consults the snapshot enqueuer (the DEL-C04 metaGets channel)", async () => {
		const seeded = seedStoreRuntimeForDelete({ failDelete: true });
		await renderFoundForDelete(FULL_ROW);
		const { destructive } = await openConfirmForDelete();
		await act(async () => {
			destructive.onPress?.();
		});
		await waitFor(() => expect(screen.getByTestId("quiet-error")).toBeTruthy());
		expect(seeded.statements.map((recorded) => recorded.sql)).toEqual(["BEGIN", "ROLLBACK"]);
		// A failed delete never consults the snapshot enqueuer.
		expect(seeded.metaGets).toHaveLength(0);
		// Repair the driver (the SAME store persists), then Try again.
		seeded.repair();
		const errorRegion = screen.getByTestId("quiet-error");
		const user = userEvent.setup();
		await user.press(
			within(errorRegion).getByRole("button", { name: strings.errorEntryWriteDeleteAction }),
		);
		await waitFor(() => expect(__control.calls.some((call) => call.method === "back")).toBe(true));
		expect(seeded.statements.map((recorded) => recorded.sql)).toEqual([
			"BEGIN",
			"ROLLBACK",
			"BEGIN",
			'DELETE FROM "entries" WHERE "id" = ?',
			"COMMIT",
		]);
		// The committed retry consults the 7.2 enqueuer at the event.
		expect(seeded.metaGets).toContain(BACKUP_META_KEY_FOLDER_REFERENCE);
	});

	test("DEL-C11 [P1] the failure arm is SILENT: zero announcements across the failure render and the Try-again press", async () => {
		seedStoreRuntimeForDelete({ failDelete: true });
		await renderFoundForDelete(FULL_ROW);
		const { destructive } = await openConfirmForDelete();
		await act(async () => {
			destructive.onPress?.();
		});
		await waitFor(() => expect(screen.getByTestId("quiet-error")).toBeTruthy());
		expect(announceSpy).not.toHaveBeenCalled();
		const errorRegion = screen.getByTestId("quiet-error");
		const user = userEvent.setup();
		await user.press(
			within(errorRegion).getByRole("button", { name: strings.errorEntryWriteDeleteAction }),
		);
		await flushDelete();
		// The retry fails again (the driver stays broken) — still zero
		// announcements: the failure arm is furniture, never an utterance.
		expect(screen.getByTestId("quiet-error")).toBeTruthy();
		expect(announceSpy).not.toHaveBeenCalled();
	});

	test("DEL-C12 [P1] the after-unmount refresh: a delete committing while the page is gone still consults the snapshot enqueuer and never double-pops the navigator", async () => {
		const seeded = seedStoreRuntimeForDelete({ gateDelete: true });
		const view = await renderFoundForDelete(FULL_ROW);
		const { destructive } = await openConfirmForDelete();
		await act(async () => {
			destructive.onPress?.();
		});
		// Park the delete mid-transaction, then leave the page.
		await waitFor(() =>
			expect(seeded.statements.map((recorded) => recorded.sql)).toEqual([
				"BEGIN",
				'DELETE FROM "entries" WHERE "id" = ?',
			]),
		);
		view.unmount();
		// Release: the delete commits with the page gone — the page-scoped
		// enqueuer ref is deliberately NOT cleared on unmount, so the
		// founder-decision-A refresh still fires (metaGets is its channel).
		seeded.releaseGatedDelete();
		await waitFor(() => expect(seeded.metaGets).toContain(BACKUP_META_KEY_FOLDER_REFERENCE));
		expect(seeded.statements.map((recorded) => recorded.sql)).toEqual([
			"BEGIN",
			'DELETE FROM "entries" WHERE "id" = ?',
			"COMMIT",
		]);
		// The page-alive gate suppresses the exit — never a double-pop.
		expect(__control.calls.some((call) => call.method === "back")).toBe(false);
		expect(__control.calls.some((call) => call.method === "replace")).toBe(false);
	});
});
