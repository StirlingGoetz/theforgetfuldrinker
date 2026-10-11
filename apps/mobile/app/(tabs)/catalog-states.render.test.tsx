// Story 4.1 active ATDD RED: RNTL proves component structure/handlers only.
// Native scrolling, spoken output, and frame timing require later device receipts.

import { platformConstants } from "@forgetfuldrinker/design-tokens";
import { generateCatalogFixture } from "@forgetfuldrinker/test-utils";
import { CtaButton, QuietError, VerdictSelector } from "@forgetfuldrinker/ui-native";
import { beforeEach, describe, expect, jest, test } from "@jest/globals";
import {
	act,
	fireEvent,
	render,
	screen,
	userEvent,
	waitFor,
	within,
} from "@testing-library/react-native";
import {
	AccessibilityInfo,
	ActivityIndicator,
	FlatList,
	Keyboard,
	Platform,
	RefreshControl,
	Text,
} from "react-native";
import { __control } from "../../src/__mocks__/expo-router.ts";
import { flavorOptions } from "../../src/data/flavor-options.ts";
import * as runtimeAccess from "../../src/data/runtime-access.ts";
import { tabTopScrollRegistry } from "../../src/navigation/scroll-registry.ts";
import { strings } from "../../src/strings/en.ts";

const fixtureRows = [
	{
		id: "fixt-a",
		type: "scotch",
		distillery: "Ardbeg",
		expression: "Wee Beastie",
		name_override: null,
		origin: "Islay",
		verdict: "Loved",
		logged_at: "2026-07-30T12:00:00.000Z",
		activity_at: "2026-09-08T03:00:00.000Z",
		// 4.2 re-pin: 4.1-C04 drives the REAL widened reader, whose boundary now
		// validates nullable notes + JSON-text flavor_tags on every raw row.
		notes: null,
		flavor_tags: [] as string[],
	},
	{
		id: "fixt-b",
		type: "bourbon",
		distillery: "Four Roses",
		expression: null,
		name_override: null,
		origin: null,
		verdict: "Liked",
		logged_at: "2026-08-10T12:00:00.000Z",
		activity_at: "2026-09-08T02:00:00.000Z",
		notes: null,
		flavor_tags: [] as string[],
	},
	{
		id: "fixt-c",
		type: "other",
		distillery: null,
		expression: null,
		name_override: null,
		origin: null,
		verdict: "Fine",
		logged_at: "2026-06-01T12:00:00.000Z",
		activity_at: "2026-09-08T01:00:00.000Z",
		notes: null,
		flavor_tags: [] as string[],
	},
] as const;

function displayType(type: string): string {
	return type === "scotch" ? "Scotch" : type === "bourbon" ? "Bourbon" : "Other";
}

function projectFixtureRows(rows: readonly (typeof fixtureRows)[number][]) {
	return rows.map((row) => ({
		id: row.id,
		displayName:
			row.name_override ??
			([row.distillery, row.expression].filter(Boolean).join(" ") ||
				`Untitled ${displayType(row.type)}`),
		meta: [displayType(row.type), row.origin, "30 Jul"].filter(Boolean).join(" · "),
		verdict: row.verdict,
		verdictIcon:
			row.verdict === "Loved"
				? "⭐"
				: row.verdict === "Liked"
					? "👍"
					: row.verdict === "Fine"
						? "😐"
						: "👎",
		accessibilityLabel: [
			row.distillery && row.expression
				? `${row.distillery} ${row.expression}`
				: (row.distillery ?? `Untitled ${displayType(row.type)}`),
			row.verdict,
			displayType(row.type),
			row.origin,
			"30 July",
		]
			.filter(Boolean)
			.join(", "),
	}));
}

jest.mock("../../src/data/catalog-read.ts", () => ({
	...jest.requireActual<typeof import("../../src/data/catalog-read.ts")>(
		"../../src/data/catalog-read.ts",
	),
	readCatalogRows: jest.fn(
		jest.requireActual<typeof import("../../src/data/catalog-read.ts")>(
			"../../src/data/catalog-read.ts",
		).readCatalogRows,
	),
	projectCatalogRows: jest.fn(),
	createCatalogPerformanceReceipt: jest.fn(
		(input: { target: string; platform: string; corpusCount: number }) => ({
			status: "PRECONDITION-MISSING",
			target: input.target || "PRECONDITION-MISSING: target identity unavailable",
			platform: input.platform,
			corpusCount: input.corpusCount,
			frameCount: 0,
			exclusions: [],
			measuredMeanMs: Number.NaN,
			budgetMs: 1000 / 60,
		}),
	),
}));

jest.mock("../../src/data/catalog-performance-device.ts", () => ({
	CATALOG_PERFORMANCE_RUNNER_AUTHORIZATION: "story-4.1-native-runner-v1",
	seedCatalogPerformanceCorpus: jest.fn(),
}));

import {
	CATALOG_PERFORMANCE_RUNNER_AUTHORIZATION,
	seedCatalogPerformanceCorpus,
} from "../../src/data/catalog-performance-device.ts";
import {
	type CatalogRawRow,
	projectCatalogRows,
	readCatalogRows,
} from "../../src/data/catalog-read.ts";
import GroupLayout from "./_layout.tsx";
import Catalog from "./catalog.tsx";

const mockReadCatalogRows = jest.mocked(readCatalogRows);
const mockProjectCatalogRows = jest.mocked(projectCatalogRows);
const mockSeedCatalogPerformanceCorpus = jest.mocked(seedCatalogPerformanceCorpus);

// F001 (H5): the Story 4.4 query-state continuity + FR-17 states arms and
// the Story 5.4 claim-landing arms split from catalog.render.test.tsx into
// this focused file (whole describes, assertions byte-preserved); the
// harness below (mocks, fixtures, helpers) is the VERBATIM twin of the
// original file's — the jest.mock hoisting discipline requires the full
// header per file.

describe("Story 4.4 query-state continuity & catalog states acceptance", () => {
	const fieldPlaceholder = "Search name, origin, flavor…";
	const FILTER_ALL_NAME = "Filter: All";
	const NO_RESULTS_BODY = "No matches — try a different search or clear the filter.";
	const NO_RESULTS_ACTION = "Clear search & filters";
	const EMPTY_HEADING = "Nothing here yet";
	const EMPTY_BODY = "Log your first pour — it takes less than a minute.";
	const EMPTY_CTA = "Log a pour";
	const EMPTY_RESTORE_LINK = "Restoring from a backup? Open Settings →";
	// Byte oracle for the frozen cells the green implementation must add (the
	// consumed errorStoreRead pair already exists and is asserted via `strings`).
	const stateStrings = strings as unknown as Record<string, string | undefined>;

	function listIds(): string[] {
		const list = view!.UNSAFE_getByType(FlatList as never).props as {
			data: Array<{ id: string }>;
		};
		return list.data.map((row) => row.id);
	}

	function chip(verdict: string) {
		return screen.getByRole("button", { name: `Filter: ${verdict}` });
	}

	function selectedChipNames(): string[] {
		const names = [
			FILTER_ALL_NAME,
			"Filter: Disliked",
			"Filter: Fine",
			"Filter: Liked",
			"Filter: Loved",
		];
		return names.filter(
			(name) => screen.getByRole("button", { name }).props.accessibilityState?.selected === true,
		);
	}

	/** Contract form of "offset top / no restore": no scrollToOffset call may
	 *  carry a non-zero offset (the registry's {offset:0} top-scroll is legal). */
	function assertNoNonZeroOffsetRestore(spy: { mock: { calls: unknown[][] } }): void {
		for (const call of spy.mock.calls) {
			expect((call[0] as { offset?: number } | undefined)?.offset ?? 0).toBe(0);
		}
	}

	function fireScroll(y: number): void {
		// M5/F031 retained-raw: FlatList contentOffset scroll is a synthetic native-virtualized event userEvent cannot express (the FR-16 offset-capture trial machinery).
		fireEvent.scroll(view!.UNSAFE_getByType(FlatList as never), {
			nativeEvent: { contentOffset: { x: 0, y } },
		});
	}

	let view: ReturnType<typeof render> | undefined;

	beforeEach(() => {
		jest.clearAllMocks();
		__control.reset();
		runtimeAccess.setStoreRuntime(null);
		view = undefined;
		mockReadCatalogRows.mockResolvedValue(fixtureRows);
		mockProjectCatalogRows.mockImplementation(async (rows) =>
			projectFixtureRows(rows as readonly (typeof fixtureRows)[number][]),
		);
	});

	test("4.4-C01 [P1] a doorway round trip restores the query, the active filter, and the captured scroll offset exactly, after the suppressed re-read commits", async () => {
		// Recorded deferral (tq-c01-focus-on-back-unpinned, LOW advisory): where
		// the screen-reader focus lands on Back is 4.4-B01's native
		// assistive-technology obligation — outside this render suite (RNTL
		// proves structure/handlers only), tracked in the B01 device budget.
		const scrollSpy = jest
			.spyOn(FlatList.prototype, "scrollToOffset")
			.mockImplementation(() => undefined);
		try {
			view = render(<Catalog />);
			await act(async () => __control.focus("root"));
			await waitFor(() => expect(screen.getByText("Ardbeg Wee Beastie")).toBeTruthy());
			expect(mockReadCatalogRows).toHaveBeenCalledTimes(1);
			// Set all three continuity subjects: query, filter, captured offset.
			const field = screen.getByPlaceholderText(fieldPlaceholder);
			const user = userEvent.setup();
			await user.clear(field);
			await user.type(field, "ardbeg");
			await user.press(chip("Loved"));
			expect(listIds()).toEqual(["fixt-a"]);
			fireScroll(137);
			// T1: drill in through the ID-only doorway; the Catalog stays mounted.
			await user.press(
				screen.getByRole("button", { name: "Ardbeg Wee Beastie, Loved, Scotch, Islay, 30 July" }),
			);
			expect(__control.calls).toEqual([{ method: "push", args: ["/entry/fixt-a"] }]);
			// T2: Back/return focus → the re-read fires under stale suppression.
			let resolveReturn!: (rows: typeof fixtureRows) => void;
			mockReadCatalogRows.mockImplementationOnce(
				() => new Promise((resolve) => (resolveReturn = resolve)),
			);
			await act(async () => __control.focus(null));
			await act(async () => __control.focus("root"));
			await waitFor(() => expect(mockReadCatalogRows).toHaveBeenCalledTimes(2));
			// Restoration waits for the fresh read to commit — never before.
			expect(scrollSpy).not.toHaveBeenCalledWith({ offset: 137, animated: false });
			// Controls are already back while the read is in flight (page-local).
			expect((screen.getByPlaceholderText(fieldPlaceholder).props.value as string) ?? "").toBe(
				"ardbeg",
			);
			expect(selectedChipNames()).toEqual(["Filter: Loved"]);
			await act(async () => resolveReturn(fixtureRows));
			await waitFor(() => expect(listIds()).toEqual(["fixt-a"]));
			// RED: no onScroll capture, no offset ref, and no restore-on-return
			// exists in the 4.3-era page — the offset is lost on the round trip.
			expect(scrollSpy).toHaveBeenCalledWith({ offset: 137, animated: false });
			expect(
				scrollSpy.mock.calls.filter(
					(call) => (call[0] as { offset?: number } | undefined)?.offset === 137,
				),
			).toHaveLength(1);
			// The restore replaced nothing: controls still verbatim, one re-read only.
			expect((screen.getByPlaceholderText(fieldPlaceholder).props.value as string) ?? "").toBe(
				"ardbeg",
			);
			expect(selectedChipNames()).toEqual(["Filter: Loved"]);
			expect(mockReadCatalogRows).toHaveBeenCalledTimes(2);
		} finally {
			scrollSpy.mockRestore();
		}
	});

	test("4.4-C02+U03 [P1] a same-runtime unmount→remount (no resetModules) starts from the calm default — no module singleton, no storage/route-param/serializer persistence channel, fresh read", async () => {
		const scrollSpy = jest
			.spyOn(FlatList.prototype, "scrollToOffset")
			.mockImplementation(() => undefined);
		try {
			view = render(<Catalog />);
			await act(async () => __control.focus("root"));
			await waitFor(() => expect(screen.getByText("Ardbeg Wee Beastie")).toBeTruthy());
			const field = screen.getByPlaceholderText(fieldPlaceholder);
			const user = userEvent.setup();
			await user.clear(field);
			await user.type(field, "ardbeg");
			await user.press(chip("Loved"));
			fireScroll(204);
			expect(listIds()).toEqual(["fixt-a"]);
			const first = view;
			first!.unmount();
			// Same runtime, module registry intact: any module-scoped singleton or
			// storage/route/serializer persistence would restore the controls here.
			view = render(<Catalog />);
			await act(async () => __control.focus("root"));
			await waitFor(() => expect(screen.getByText("Ardbeg Wee Beastie")).toBeTruthy());
			expect(screen.getByPlaceholderText(fieldPlaceholder).props.value).toBe("");
			expect(selectedChipNames()).toEqual([FILTER_ALL_NAME]);
			expect(listIds()).toEqual(["fixt-a", "fixt-b", "fixt-c"]);
			assertNoNonZeroOffsetRestore(scrollSpy);
			// No navigation-channel persistence: nothing was recorded at all.
			expect(__control.calls).toEqual([]);
			// The fresh mount performed its own fresh read (the U03 fold's runtime
			// census — one read per mount; the no-storage invariant's structural
			// halves — no write seam, no params — are pinned by the empty calls
			// array and the read-only seam).
			expect(mockReadCatalogRows).toHaveBeenCalledTimes(2);
		} finally {
			scrollSpy.mockRestore();
		}
	});

	test("4.4-C03 [P1] a zero-match query renders the frozen no-results container and [Clear search & filters] performs the one-tap full recovery (controls AND top AND keyboard) without a re-read or announcement", async () => {
		const dismissSpy = jest.spyOn(Keyboard, "dismiss").mockImplementation(() => undefined);
		const announceSpy = jest
			.spyOn(AccessibilityInfo, "announceForAccessibility")
			.mockImplementation(() => undefined);
		const scrollSpy = jest
			.spyOn(FlatList.prototype, "scrollToOffset")
			.mockImplementation(() => undefined);
		try {
			// Vacuity guard (C06 mirror): the spy would capture an announcement if
			// one fired anywhere in this test.
			AccessibilityInfo.announceForAccessibility("probe");
			expect(announceSpy).toHaveBeenCalledTimes(1);
			announceSpy.mockClear();
			view = render(<Catalog />);
			await act(async () => __control.focus("root"));
			await waitFor(() => expect(screen.getByText("Ardbeg Wee Beastie")).toBeTruthy());
			expect(mockReadCatalogRows).toHaveBeenCalledTimes(1);
			// The recovery CTA belongs to the no-results state only.
			expect(screen.queryByRole("button", { name: NO_RESULTS_ACTION })).toBeNull();
			// Scroll-top oracle setup: capture a non-zero offset while populated so
			// the recovery's scroll-to-top half is falsifiable — a page mutated to
			// skip the ref zero/scroll cannot pass the assertions below.
			fireScroll(200);
			// Active filter + zero-match query: the AND-intersection empties the list.
			const user = userEvent.setup();
			await user.press(chip("Loved"));
			await user.clear(screen.getByPlaceholderText(fieldPlaceholder));
			await user.type(screen.getByPlaceholderText(fieldPlaceholder), "zzzz");
			expect(listIds()).toEqual([]);
			// RED: 4.3 deliberately renders calm zero rows — no frozen copy, no CTA.
			expect(screen.getByText(NO_RESULTS_BODY)).toBeTruthy();
			// Byte-exact frozen cells under the proposed key names; the recovery
			// action owns its own key and never shares catalogSearchClearLabel.
			expect(stateStrings.catalogNoResultsBody).toBe(NO_RESULTS_BODY);
			expect(stateStrings.catalogNoResultsClearAction).toBe(NO_RESULTS_ACTION);
			expect(stateStrings.catalogNoResultsClearAction).not.toBe(strings.catalogSearchClearLabel);
			// One tap = full recovery: query AND filter AND keyboard AND top.
			await user.press(screen.getByRole("button", { name: NO_RESULTS_ACTION }));
			expect(screen.getByPlaceholderText(fieldPlaceholder).props.value).toBe("");
			expect(selectedChipNames()).toEqual([FILTER_ALL_NAME]);
			expect(dismissSpy).toHaveBeenCalled();
			assertNoNonZeroOffsetRestore(scrollSpy);
			// The one-tap recovery scrolled back to top (exact contract form).
			expect(scrollSpy).toHaveBeenCalledWith({ offset: 0, animated: false });
			expect(listIds()).toEqual(["fixt-a", "fixt-b", "fixt-c"]);
			// Recovery rides the already-read batch — no re-query, no announcement.
			expect(mockReadCatalogRows).toHaveBeenCalledTimes(1);
			expect(announceSpy).not.toHaveBeenCalled();
			// Ref-zero oracle (U02 shape): the recovery zeroed the captured offset,
			// so a subsequent return-focus restore carries offset 0 only — a page
			// that skipped `scrollOffsetRef.current = 0` would restore 200 here.
			let resolveRefZeroRead!: (rows: typeof fixtureRows) => void;
			mockReadCatalogRows.mockImplementationOnce(
				() => new Promise((resolve) => (resolveRefZeroRead = resolve)),
			);
			await act(async () => __control.focus(null));
			await act(async () => __control.focus("root"));
			await waitFor(() => expect(mockReadCatalogRows).toHaveBeenCalledTimes(2));
			await act(async () => resolveRefZeroRead(fixtureRows));
			await waitFor(() => expect(listIds()).toEqual(["fixt-a", "fixt-b", "fixt-c"]));
			assertNoNonZeroOffsetRestore(scrollSpy);
		} finally {
			dismissSpy.mockRestore();
			announceSpy.mockRestore();
			scrollSpy.mockRestore();
		}
	});

	test("4.4-C03b [P1] the ＋ log action stays present in every non-populated state (no-results, empty-catalog, read-error precursors) as untouched group chrome", async () => {
		// The ＋ lives in the group-owned bottom bar; the page must only fill the
		// list region and never alter chrome (story contract), so the arm renders
		// the real GroupLayout with the Catalog screen registered (4.1-C05 shape).
		const renderGroup = async () => {
			__control.reset();
			__control.setScreen("catalog", () => <Catalog />);
			__control.setSegments(["(tabs)", "catalog"]);
			const group = render(<GroupLayout />);
			await act(async () => __control.focus("catalog"));
			return group;
		};
		// Populated baseline: ＋ present.
		let group = await renderGroup();
		await waitFor(() => expect(screen.getByText("Ardbeg Wee Beastie")).toBeTruthy());
		expect(screen.getByTestId("global-bottom-bar")).toBeTruthy();
		expect(screen.getByRole("button", { name: "Log a pour" })).toBeTruthy();
		// No-results precursor: zero-match query leaves the ＋ untouched.
		const user = userEvent.setup();
		await user.clear(screen.getByPlaceholderText(fieldPlaceholder));
		await user.type(screen.getByPlaceholderText(fieldPlaceholder), "zzzz");
		expect(screen.getByTestId("global-log-button")).toBeTruthy();
		group.unmount();
		// Empty-catalog precursor: zero-row store leaves the ＋ untouched.
		mockReadCatalogRows.mockResolvedValueOnce([]);
		group = await renderGroup();
		await waitFor(() => expect(mockReadCatalogRows).toHaveBeenCalledTimes(2));
		expect(screen.getByTestId("global-log-button")).toBeTruthy();
		group.unmount();
		// Read-error precursor: rejected read leaves the ＋ untouched.
		mockReadCatalogRows.mockRejectedValueOnce(new Error("fixt read rejected"));
		group = await renderGroup();
		await waitFor(() => expect(mockReadCatalogRows).toHaveBeenCalledTimes(3));
		expect(screen.getByTestId("global-log-button")).toBeTruthy();
		group.unmount();
	});

	test("4.4-C04 [P1] a zero-row store renders the frozen empty-catalog container (heading → body → cta-button → quiet link) which dominates an active query/filter, deep-links /settings only, and keeps controls retained", async () => {
		mockReadCatalogRows.mockResolvedValueOnce([]);
		view = render(<Catalog />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(mockReadCatalogRows).toHaveBeenCalledTimes(1));
		// RED: no empty-state container, no cta-button, and no deep link exist —
		// 4.1 renders the zero-row list calmly (RNTL absence query, behavioral RED).
		expect(screen.getByText(EMPTY_HEADING)).toBeTruthy();
		// Byte-exact frozen cells; heading first in reading order.
		expect(screen.getByText(EMPTY_BODY)).toBeTruthy();
		const textNodes = view!.UNSAFE_getAllByType(Text as never) as Array<{
			props: { children?: unknown };
		}>;
		const indexOfText = (needle: string) =>
			textNodes.findIndex((node) => node.props.children === needle);
		expect(indexOfText(EMPTY_HEADING)).toBeGreaterThanOrEqual(0);
		expect(indexOfText(EMPTY_BODY)).toBeGreaterThan(indexOfText(EMPTY_HEADING));
		// Reading order pinned end-to-end: heading → body → [Log a pour] CTA →
		// quiet restore link (the CtaButton renders its label as one Text node).
		expect(indexOfText(EMPTY_CTA)).toBeGreaterThan(indexOfText(EMPTY_BODY));
		expect(indexOfText(EMPTY_RESTORE_LINK)).toBeGreaterThan(indexOfText(EMPTY_CTA));
		// The empty-state heading is a real header for screen-reader structure.
		expect(screen.getByRole("header", { name: EMPTY_HEADING })).toBeTruthy();
		expect(stateStrings.catalogEmptyHeading).toBe(EMPTY_HEADING);
		expect(stateStrings.catalogEmptyBody).toBe(EMPTY_BODY);
		expect(stateStrings.catalogEmptyLogCta).toBe(EMPTY_CTA);
		expect(stateStrings.catalogEmptyRestoreLink).toBe(EMPTY_RESTORE_LINK);
		// The empty-state CTA is a DISTINCT control with byte-identical visible
		// copy to the bottom-bar ＋ (its own key; variant anatomy is the cta-button
		// render test's — created alongside DEV Task 3, not here).
		expect(stateStrings.catalogEmptyLogCta).toBe(strings.logActionLabel);
		const user = userEvent.setup();
		await user.press(screen.getByRole("button", { name: EMPTY_CTA }));
		expect(__control.calls).toEqual([{ method: "push", args: ["/log/new"] }]);
		// The quiet link is navigation only: exactly /settings, no params, no
		// restore UI invention.
		await user.press(screen.getByRole("button", { name: EMPTY_RESTORE_LINK }));
		expect(__control.calls).toEqual([
			{ method: "push", args: ["/log/new"] },
			{ method: "push", args: ["/settings"] },
		]);
		// T6 dominance: an empty store with an active query AND filter still renders
		// the empty-catalog container — never a dishonest "No matches" — and the
		// pinned control unit keeps its values (no invented clearing).
		const field = screen.getByPlaceholderText(fieldPlaceholder);
		await user.clear(field);
		await user.type(field, "ardbeg");
		await user.press(chip("Liked"));
		expect(screen.getByText(EMPTY_HEADING)).toBeTruthy();
		expect(screen.queryByText(/No matches/)).toBeNull();
		expect(screen.queryByRole("button", { name: NO_RESULTS_ACTION })).toBeNull();
		expect(field.props.value).toBe("ardbeg");
		expect(selectedChipNames()).toEqual(["Filter: Liked"]);
	});

	test("4.4-C05 [P1] a rejected read renders the shared QuietError read-error state with retained controls, a single-re-read [Try again], calm failure persistence, and the code never rendered", async () => {
		const announceSpy = jest
			.spyOn(AccessibilityInfo, "announceForAccessibility")
			.mockImplementation(() => undefined);
		try {
			// Vacuity guard (C06 mirror): the spy would capture an announcement if
			// one fired anywhere in this test.
			AccessibilityInfo.announceForAccessibility("probe");
			expect(announceSpy).toHaveBeenCalledTimes(1);
			announceSpy.mockClear();
			view = render(<Catalog />);
			await act(async () => __control.focus("root"));
			await waitFor(() => expect(screen.getByText("Ardbeg Wee Beastie")).toBeTruthy());
			const field = screen.getByPlaceholderText(fieldPlaceholder);
			const user = userEvent.setup();
			await user.clear(field);
			await user.type(field, "ardbeg");
			await user.press(chip("Loved"));
			// T7: the focus re-read rejects — the page must surface the read-error
			// state instead of the 4.1/4.2 interim silent catch.
			mockReadCatalogRows.mockRejectedValueOnce(new Error("fixt store read failed"));
			await act(async () => __control.focus(null));
			await act(async () => __control.focus("root"));
			await waitFor(() => expect(mockReadCatalogRows).toHaveBeenCalledTimes(2));
			// RED: the interim silent .catch swallows the rejection into empty rows —
			// no read-error state exists.
			expect(screen.getByText(strings.errorStoreRead)).toBeTruthy();
			// T7 stale-rows drop oracle: the rejected read drops the previously
			// displayed rows — none render beside the error (reverting the
			// setRawRows([])/setRows([]) drop fails here).
			expect(screen.queryByText("Ardbeg Wee Beastie")).toBeNull();
			expect(listIds()).toEqual([]);
			// Shared QuietError consumed: message + one action, NO code prop.
			const quiet = view!.UNSAFE_getByType(QuietError as never) as {
				props: {
					variant?: string;
					message?: string;
					action?: { label?: string };
					code?: unknown;
				};
			};
			expect(quiet.props.message).toBe(strings.errorStoreRead);
			expect(quiet.props.action?.label).toBe(strings.errorStoreReadAction);
			expect("code" in quiet.props ? quiet.props.code : undefined).toBeUndefined();
			const retry = screen.getByRole("button", { name: strings.errorStoreReadAction });
			// NFR-9: the internal code is never rendered.
			expect(screen.queryByText(/ERR_STORE_READ_FAILED/)).toBeNull();
			// Controls retained behind the error, not hidden-stale.
			expect(field.props.value).toBe("ardbeg");
			expect(selectedChipNames()).toEqual(["Filter: Loved"]);
			// No fabricated announcement, no loading chatter, no blank page.
			expect(announceSpy).not.toHaveBeenCalled();
			expect(screen.queryByRole("progressbar")).toBeNull();
			// [Try again] performs exactly one user-initiated re-read; no auto-retry
			// loop while the retry is in flight.
			let resolveRetry!: (rows: typeof fixtureRows) => void;
			mockReadCatalogRows.mockImplementationOnce(
				() => new Promise((resolve) => (resolveRetry = resolve)),
			);
			await user.press(retry);
			await waitFor(() => expect(mockReadCatalogRows).toHaveBeenCalledTimes(3));
			await act(async () => resolveRetry(fixtureRows));
			// Success resumes normal precedence with the controls intact.
			await waitFor(() => expect(screen.getByText("Ardbeg Wee Beastie")).toBeTruthy());
			// Post-success re-observation (replaces the pre-resolve duplicate): the
			// count stays exactly the one user-initiated retry read — no auto-retry
			// fired while or after the held read resolved.
			expect(mockReadCatalogRows).toHaveBeenCalledTimes(3);
			expect(listIds()).toEqual(["fixt-a"]);
			expect(screen.queryByText(strings.errorStoreRead)).toBeNull();
			expect(field.props.value).toBe("ardbeg");
			expect(selectedChipNames()).toEqual(["Filter: Loved"]);
			// Failure persists calmly: one more rejection, one more read, no loop.
			mockReadCatalogRows.mockRejectedValueOnce(new Error("fixt store read failed again"));
			await act(async () => __control.focus(null));
			await act(async () => __control.focus("root"));
			await waitFor(() => expect(mockReadCatalogRows).toHaveBeenCalledTimes(4));
			expect(screen.getByText(strings.errorStoreRead)).toBeTruthy();
			expect(mockReadCatalogRows).toHaveBeenCalledTimes(4);
		} finally {
			announceSpy.mockRestore();
		}
	});

	test("4.4-C06 [P1] the negative census holds across populated, no-results, empty-catalog, and read-error precursors: no loading, no pull-to-refresh, no skeleton, no toast, no raw code, no fabricated announcement", async () => {
		const announceSpy = jest
			.spyOn(AccessibilityInfo, "announceForAccessibility")
			.mockImplementation(() => undefined);
		try {
			// Vacuity guard: the spy would capture an announcement if one fired.
			AccessibilityInfo.announceForAccessibility("probe");
			expect(announceSpy).toHaveBeenCalledTimes(1);
			announceSpy.mockClear();
			const assertCensus = () => {
				expect(view!.UNSAFE_queryAllByType(ActivityIndicator as never)).toHaveLength(0);
				expect(view!.UNSAFE_queryAllByType(RefreshControl as never)).toHaveLength(0);
				const list = view!.UNSAFE_getByType(FlatList as never).props as {
					refreshControl?: unknown;
				};
				expect(list.refreshControl).toBeUndefined();
				expect(screen.queryByRole("progressbar")).toBeNull();
				expect(screen.queryByTestId(/skeleton/i)).toBeNull();
				expect(screen.queryByTestId(/toast/i)).toBeNull();
				expect(screen.queryByText(/ERR_STORE_READ_FAILED/)).toBeNull();
				expect(announceSpy).not.toHaveBeenCalled();
			};
			// Populated.
			view = render(<Catalog />);
			await act(async () => __control.focus("root"));
			await waitFor(() => expect(screen.getByText("Ardbeg Wee Beastie")).toBeTruthy());
			assertCensus();
			// No-results precursor: zero-match query, instant honest empty list.
			const user = userEvent.setup();
			await user.clear(screen.getByPlaceholderText(fieldPlaceholder));
			await user.type(screen.getByPlaceholderText(fieldPlaceholder), "zzzz");
			expect(listIds()).toEqual([]);
			assertCensus();
			view!.unmount();
			// Empty-catalog precursor: zero-row store.
			__control.reset();
			mockReadCatalogRows.mockResolvedValueOnce([]);
			view = render(<Catalog />);
			await act(async () => __control.focus("root"));
			await waitFor(() => expect(mockReadCatalogRows).toHaveBeenCalledTimes(2));
			assertCensus();
			view!.unmount();
			// Read-error precursor: rejected read (interim catch keeps it calm today;
			// the census becomes load-bearing as the state containers land).
			__control.reset();
			mockReadCatalogRows.mockRejectedValueOnce(new Error("fixt read rejected"));
			view = render(<Catalog />);
			await act(async () => __control.focus("root"));
			await waitFor(() => expect(mockReadCatalogRows).toHaveBeenCalledTimes(3));
			assertCensus();
		} finally {
			announceSpy.mockRestore();
		}
	});

	test("4.4-C06b [P1] a fresh mount renders the bare mounted list until the first read commits — the uninitialized rows never paint a false empty-catalog (or any invented loading) state", async () => {
		// Pre-read (wave-1 ca-preread-empty-state-flash oracle): before the first
		// commit, rows is the uninitialized [] — the state arms must stay dark.
		// Reverting the first-read-landed gate fails here (the false "Nothing
		// here yet" flash returns); a gate that never opens fails below.
		view = render(<Catalog />);
		expect(screen.queryByText(EMPTY_HEADING)).toBeNull();
		expect(screen.queryByRole("button", { name: EMPTY_CTA })).toBeNull();
		expect(screen.queryByRole("button", { name: EMPTY_RESTORE_LINK })).toBeNull();
		expect(screen.queryByText(NO_RESULTS_BODY)).toBeNull();
		expect(screen.queryByText(strings.errorStoreRead)).toBeNull();
		expect(view!.UNSAFE_queryAllByType(ActivityIndicator as never)).toHaveLength(0);
		expect(listIds()).toEqual([]);
		// First read commits (success): the populated list renders — the arms
		// were gated, never dropped.
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(screen.getByText("Ardbeg Wee Beastie")).toBeTruthy());
		expect(mockReadCatalogRows).toHaveBeenCalledTimes(1);
		expect(listIds()).toEqual(["fixt-a", "fixt-b", "fixt-c"]);
	});

	test("4.4-C07a [P1] with an active query AND filter, the inherited FlatList callback stability holds across query-only, filter-only, and param-only updates with no repeated display projection", async () => {
		view = render(<Catalog />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(screen.getByText("Ardbeg Wee Beastie")).toBeTruthy());
		const field = screen.getByPlaceholderText(fieldPlaceholder);
		const user = userEvent.setup();
		await user.clear(field);
		await user.type(field, "a");
		await user.press(chip("Loved"));
		expect(listIds()).toEqual(["fixt-a"]);
		const list = () => view!.UNSAFE_getByType(FlatList as never).props as Record<string, unknown>;
		const before = list();
		const projectionCalls = mockProjectCatalogRows.mock.calls.length;
		// Query-only update: real data change, identical callback identities.
		await user.clear(field);
		await user.type(field, "ard");
		expect(list().data).not.toBe(before.data);
		// Filter-only update on top of the active query (AND-intersection to empty).
		await user.press(chip("Fine"));
		expect(listIds()).toEqual([]);
		for (const key of [
			"renderItem",
			"keyExtractor",
			"onMomentumScrollBegin",
			"onMomentumScrollEnd",
		]) {
			expect(list()[key]).toBe(before[key]);
		}
		expect(mockProjectCatalogRows).toHaveBeenCalledTimes(projectionCalls);
		// Param-only instrumentation rerender: every FlatList prop referentially
		// stable, zero projection repeats (harness byte-compat).
		const stable = { ...list() };
		__control.setParams({ catalogPerformanceRun: "1", catalogPerformanceTrial: "1" });
		view!.rerender(<Catalog />);
		const rerendered = list();
		expect(Object.keys(rerendered)).toEqual(Object.keys(stable));
		for (const key of Object.keys(stable)) expect(rerendered[key]).toBe(stable[key]);
		expect(mockProjectCatalogRows).toHaveBeenCalledTimes(projectionCalls);
	});

	test("4.4-C07b [P1] the new onScroll scroll listener exists and stays referentially stable across query-only, filter-only, offset-restore, and state-only updates while display projection never repeats", async () => {
		view = render(<Catalog />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(screen.getByText("Ardbeg Wee Beastie")).toBeTruthy());
		const field = screen.getByPlaceholderText(fieldPlaceholder);
		const user = userEvent.setup();
		await user.clear(field);
		await user.type(field, "ard");
		const list = () => view!.UNSAFE_getByType(FlatList as never).props as Record<string, unknown>;
		// RED: the 4.1/4.2/4.3 page attaches no scroll listener — the FlatList
		// carries no onScroll at all (behavioral absence, not an import failure).
		expect(typeof list().onScroll).toBe("function");
		const before = list();
		const projectionCalls = mockProjectCatalogRows.mock.calls.length;
		// Query-only and filter-only updates keep the listener identity.
		await user.clear(field);
		await user.type(field, "ardbeg");
		await user.press(chip("Loved"));
		expect(list().onScroll).toBe(before.onScroll);
		// Offset-restore-shaped update: a focus round trip re-reading under stale
		// suppression (the restore behavior itself is C01's RED arm).
		await act(async () => __control.focus(null));
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(mockReadCatalogRows).toHaveBeenCalledTimes(2));
		expect(list().onScroll).toBe(before.onScroll);
		// Scaffold-oracle correction (recorded, 4.3-C04 precedent): the original
		// tail compared the projection census against the snapshot captured
		// BEFORE this round trip — but the round trip's own re-read (asserted
		// two lines up: two reads) commits exactly one new projection by design,
		// so no correct implementation could satisfy the stale snapshot. The RED
		// execution never reached this line (it failed earlier at the missing
		// onScroll listener), so no behavioral RED receipt is invalidated. The
		// census is re-snapshotted after that projection lands, keeping the
		// invariant that matters: the param-only rerender repeats zero
		// projections.
		await waitFor(() => expect(mockProjectCatalogRows).toHaveBeenCalledTimes(projectionCalls + 1));
		const projectionCallsAfterRead = mockProjectCatalogRows.mock.calls.length;
		// State-only update: param rerender keeps the listener identity.
		__control.setParams({ catalogPerformanceRun: "1", catalogPerformanceTrial: "1" });
		view!.rerender(<Catalog />);
		expect(list().onScroll).toBe(before.onScroll);
		expect(mockProjectCatalogRows).toHaveBeenCalledTimes(projectionCallsAfterRead);
	});

	test("4.4-C08 [P1] authorized trials keep the byte-compatible harness path from the default state: offset 0/empty query/null-filter precondition, continuity no-op, ID-only doorway, and sole page-level chrome", async () => {
		const scrollSpy = jest
			.spyOn(FlatList.prototype, "scrollToOffset")
			.mockImplementation(() => undefined);
		try {
			view = render(<Catalog />);
			await act(async () => __control.focus("root"));
			await waitFor(() => expect(screen.getByText("Ardbeg Wee Beastie")).toBeTruthy());
			// T9 precondition: trials always start from the calm default.
			expect(screen.getByPlaceholderText(fieldPlaceholder).props.value).toBe("");
			expect(selectedChipNames()).toEqual([FILTER_ALL_NAME]);
			// The harness wiring stays byte-compatible across the trial params.
			const stable = {
				...(view!.UNSAFE_getByType(FlatList as never).props as Record<string, unknown>),
			};
			__control.setParams({ catalogPerformanceRun: "1", catalogPerformanceTrial: "1" });
			view!.rerender(<Catalog />);
			const rerendered = view!.UNSAFE_getByType(FlatList as never).props as Record<string, unknown>;
			expect(Object.keys(rerendered)).toEqual(Object.keys(stable));
			for (const key of Object.keys(stable)) expect(rerendered[key]).toBe(stable[key]);
			// A focus round trip inside the trial is a continuity no-op: the re-read
			// fires, no offset restore ever carries a non-zero offset (the 512-row
			// receipt/marker path itself stays pinned by the untouched 4.1 suites).
			await act(async () => __control.focus(null));
			await act(async () => __control.focus("root"));
			await waitFor(() => expect(mockReadCatalogRows).toHaveBeenCalledTimes(2));
			assertNoNonZeroOffsetRestore(scrollSpy);
			// ID-only doorway unchanged; no route-owned chrome appears.
			const user = userEvent.setup();
			await user.press(
				screen.getByRole("button", { name: "Ardbeg Wee Beastie, Loved, Scotch, Islay, 30 July" }),
			);
			expect(__control.calls).toEqual([{ method: "push", args: ["/entry/fixt-a"] }]);
			expect(screen.queryByTestId("global-bottom-bar")).toBeNull();
			expect(screen.queryByTestId("global-header")).toBeNull();
		} finally {
			scrollSpy.mockRestore();
		}
	});

	test("4.4-U01 [P1] the derived-state precedence negative-control matrix: empty-catalog dominates an active query, no-results never borrows empty-catalog copy, read-error dominates both, and no state transition ever mutates the controls", async () => {
		view = render(<Catalog />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(screen.getByText("Ardbeg Wee Beastie")).toBeTruthy());
		const field = screen.getByPlaceholderText(fieldPlaceholder);
		// Populated cell: no non-populated copy anywhere.
		expect(screen.queryByText(/No matches|Nothing here yet|Couldn't load your record/)).toBeNull();
		// No-results cell (populated store, zero matches): the empty-catalog copy
		// must never borrow in — the store is NOT empty.
		const user = userEvent.setup();
		await user.clear(field);
		await user.type(field, "zzzz");
		expect(listIds()).toEqual([]);
		expect(screen.queryByText(/Nothing here yet/)).toBeNull();
		expect(field.props.value).toBe("zzzz");
		// Controls ride along unchanged through every transition.
		await user.clear(field);
		await user.type(field, "ardbeg");
		await user.press(chip("Loved"));
		expect(field.props.value).toBe("ardbeg");
		expect(selectedChipNames()).toEqual(["Filter: Loved"]);
		// Empty-catalog cell: a zero-row store with an active query AND filter
		// renders empty-catalog — never the dishonest "No matches" — and keeps the
		// pinned control unit mounted with its values.
		mockReadCatalogRows.mockResolvedValueOnce([]);
		await act(async () => __control.focus(null));
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(mockReadCatalogRows).toHaveBeenCalledTimes(2));
		expect(listIds()).toEqual([]);
		expect(screen.queryByText(/No matches/)).toBeNull();
		expect(field.props.value).toBe("ardbeg");
		expect(selectedChipNames()).toEqual(["Filter: Loved"]);
		// Re-populate the store first so the read-error cell's stale-rows drop is
		// falsifiable: a reverted drop would keep these rows beside the error.
		mockReadCatalogRows.mockResolvedValueOnce(fixtureRows);
		await act(async () => __control.focus(null));
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(mockReadCatalogRows).toHaveBeenCalledTimes(3));
		// Read-error cell: a rejected read dominates empty-catalog AND no-results
		// copy (today the interim catch swallows to empty rows; this pin becomes
		// load-bearing the moment either container exists).
		mockReadCatalogRows.mockRejectedValueOnce(new Error("fixt read rejected"));
		await act(async () => __control.focus(null));
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(mockReadCatalogRows).toHaveBeenCalledTimes(4));
		expect(screen.queryByText(/Nothing here yet|No matches/)).toBeNull();
		// T7 stale-rows drop oracle (mirrors C05): the previously displayed rows
		// are gone during the error — reverting the setRawRows([])/setRows([])
		// drop fails here.
		expect(screen.queryByText("Ardbeg Wee Beastie")).toBeNull();
		expect(listIds()).toEqual([]);
		expect(field.props.value).toBe("ardbeg");
		expect(selectedChipNames()).toEqual(["Filter: Loved"]);
		// Degenerate combinations never throw.
		await user.clear(field);
		await user.type(field, "%_(🥃");
		expect(listIds()).toEqual([]);
	});

	test("4.4-U02 [P1] continuity-ordering suppression negatives: no offset restore fires during authorized trials, tab-top-scroll, read-error, or empty-list returns (the positive ordering pins live in C01)", async () => {
		const scrollSpy = jest
			.spyOn(FlatList.prototype, "scrollToOffset")
			.mockImplementation(() => undefined);
		try {
			view = render(<Catalog />);
			await act(async () => __control.focus("root"));
			await waitFor(() => expect(screen.getByText("Ardbeg Wee Beastie")).toBeTruthy());
			// The tab-top-scroll registry still owns its channel (4.1-C05 shape) and
			// the newest explicit action wins over any captured offset.
			const registryCallback = tabTopScrollRegistry.topScrollFor("catalog");
			expect(registryCallback).not.toBeNull();
			fireScroll(96);
			registryCallback?.();
			expect(scrollSpy).toHaveBeenCalledWith({ offset: 0 });
			// Trial-shaped round trip: re-read fires, no restore (continuity no-op).
			__control.setParams({ catalogPerformanceRun: "1", catalogPerformanceTrial: "1" });
			view!.rerender(<Catalog />);
			await act(async () => __control.focus(null));
			await act(async () => __control.focus("root"));
			await waitFor(() => expect(mockReadCatalogRows).toHaveBeenCalledTimes(2));
			assertNoNonZeroOffsetRestore(scrollSpy);
			// Read-error-shaped return: no offset restore.
			mockReadCatalogRows.mockRejectedValueOnce(new Error("fixt read rejected"));
			await act(async () => __control.focus(null));
			await act(async () => __control.focus("root"));
			await waitFor(() => expect(mockReadCatalogRows).toHaveBeenCalledTimes(3));
			assertNoNonZeroOffsetRestore(scrollSpy);
			// Empty-list-shaped return: no offset restore.
			mockReadCatalogRows.mockResolvedValueOnce([]);
			await act(async () => __control.focus(null));
			await act(async () => __control.focus("root"));
			await waitFor(() => expect(mockReadCatalogRows).toHaveBeenCalledTimes(4));
			assertNoNonZeroOffsetRestore(scrollSpy);
			// The registry channel still hands back the live top-scroll after the
			// whole walk (re-registered per focus — 4.1-C04's pin) and it still owns
			// offset 0 only.
			const latestCallback = tabTopScrollRegistry.topScrollFor("catalog");
			expect(latestCallback).not.toBeNull();
			latestCallback?.();
			assertNoNonZeroOffsetRestore(scrollSpy);
		} finally {
			scrollSpy.mockRestore();
		}
	});

	// Initial automation-expansion pass (TEA automate, one-time gap closure): the
	// brief's C04 assertion "[Log a pour] IS the cta-button empty-state variant"
	// and the story spec's L2 requirement "cta-button empty-state consumption"
	// were otherwise only indirectly evidenced (role/name/navigation pins); C09
	// proves the component in isolation but cannot prove WHICH variant the page
	// consumes. This additive pin keeps the DS-hub first-use registration honest
	// against a re-invented plain Pressable with identical label/role/navigation.
	test("4.4-C04b [P1] the empty-state [Log a pour] is the shared cta-button empty-state variant consumed at page level (DS first use), not a re-invented control", async () => {
		// Populated baseline: the DS component belongs to the empty-catalog state
		// only — no CtaButton anywhere else on the page.
		view = render(<Catalog />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(screen.getByText("Ardbeg Wee Beastie")).toBeTruthy());
		expect(view!.UNSAFE_queryAllByType(CtaButton as never)).toHaveLength(0);
		view!.unmount();
		__control.reset();
		// Zero-row store: exactly ONE CtaButton instance, the empty-state variant,
		// carrying the frozen caller-owned label (the byte-identity to
		// logActionLabel and the /log/new navigation it triggers stay C04's pins).
		mockReadCatalogRows.mockResolvedValueOnce([]);
		view = render(<Catalog />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(mockReadCatalogRows).toHaveBeenCalledTimes(2));
		const ctas = view!.UNSAFE_getAllByType(CtaButton as never) as Array<{
			props: { variant?: string; label?: string; onPress?: unknown };
		}>;
		expect(ctas).toHaveLength(1);
		expect(ctas[0]!.props.variant).toBe("empty-state");
		expect(ctas[0]!.props.label).toBe(strings.catalogEmptyLogCta);
		expect(typeof ctas[0]!.props.onPress).toBe("function");
	});
});

// Story 5.4 ATDD RED scaffold (test-design-story-5-4 §5.4-COMP-001/002; story
// Task 1 interleave contract). The consume-once claim-intent envelope is the
// DEV-phase seam: the landing arms load it through the CAUGHT requireActual
// loader (5.3 gate-loader precedent — a named in-test RED, never a suite-load
// failure), and every landing assertion is behavioral against the EXISTING
// page-local state paths. The 4.3/4.4 pins above are preserved, never rewritten.
// Seeded-corpus oracles are HAND-AUTHORED (the supporting id set; the typed-input
// parity control), never production-helper-derived.
//
// Nav corpus: ten pours whose label geography COOPERATES with the family-word
// query — the five Fruit-family supporting rows carry only tags whose labels
// contain the word ("Tropical Fruit" ×4, "Dried Fruit" ×1) and no other
// display fact contains it. The citrus row (a Fruit-family member whose label
// lacks the word) exists ONLY in the limitation arm, pinning the recorded
// general-corpus deviation as honest.
describe("Story 5.4 claim-landing consumption & continuity (ATDD RED scaffold)", () => {
	const FILTER_ALL_NAME = "Filter: All";
	const FRUIT_LANDED_IDS = ["e1", "e2", "e3", "e4", "e5"];

	interface ClaimIntentPayload {
		queryText: string;
		verdict: null;
	}
	interface ClaimIntentModule {
		setClaimIntent: (payload: ClaimIntentPayload) => void;
		takeClaimIntent: () => ClaimIntentPayload | null;
	}

	let cachedIntent: ClaimIntentModule | null | undefined;
	function loadClaimIntent(): ClaimIntentModule | null {
		if (cachedIntent !== undefined) return cachedIntent;
		try {
			cachedIntent = jest.requireActual<ClaimIntentModule>(
				"../../src/data/catalog-claim-intent.ts",
			);
		} catch {
			cachedIntent = null;
		}
		return cachedIntent;
	}
	function requireClaimIntent(caseId: string): ClaimIntentModule {
		const mod = loadClaimIntent();
		if (
			!mod ||
			typeof mod.setClaimIntent !== "function" ||
			typeof mod.takeClaimIntent !== "function"
		) {
			throw new Error(
				`RED [${caseId}]: the consume-once claim-intent envelope (catalog-claim-intent.ts) does not exist yet — no claim landing can be composed`,
			);
		}
		return mod;
	}

	function field() {
		return screen.getByPlaceholderText(strings.catalogSearchPlaceholder);
	}

	function listIds(): string[] {
		const list = view!.UNSAFE_getByType(FlatList as never).props as {
			data: Array<{ id: string }>;
		};
		return list.data.map((row) => row.id);
	}

	function selectedChipNames(): string[] {
		return [FILTER_ALL_NAME].filter(
			(name) => screen.getByRole("button", { name }).props.accessibilityState?.selected === true,
		);
	}

	function fireScroll(y: number): void {
		// M5/F031 retained-raw: FlatList contentOffset scroll is a synthetic native-virtualized event userEvent cannot express (the FR-16 offset-capture trial machinery).
		fireEvent.scroll(view!.UNSAFE_getByType(FlatList as never), {
			nativeEvent: { contentOffset: { x: 0, y } },
		});
	}

	const navRow = (
		id: string,
		distillery: string,
		expression: string,
		verdict: "Disliked" | "Fine" | "Liked" | "Loved",
		flavor_tags: readonly string[],
	): CatalogRawRow => ({
		id,
		type: "scotch",
		distillery,
		expression,
		name_override: null,
		origin: "Islay",
		verdict,
		logged_at: "2026-07-30T12:00:00.000Z",
		activity_at: "2026-09-08T03:00:00.000Z",
		notes: null,
		flavor_tags: [...flavor_tags],
	});

	const NAV_ROWS_54: readonly CatalogRawRow[] = [
		navRow("e1", "Ardbeg", "Wee Beastie", "Loved", ["flavor-tropical"]),
		navRow("e2", "Glenmorangie", "The Original", "Loved", ["flavor-tropical"]),
		navRow("e3", "Springbank", "10", "Loved", ["flavor-tropical"]),
		navRow("e4", "Highland Park", "12", "Liked", ["flavor-tropical"]),
		navRow("e5", "Talisker", "10", "Loved", ["flavor-dried-fruit"]),
		navRow("e6", "Lagavulin", "16", "Loved", ["flavor-smoke"]),
		navRow("e7", "Ardbeg", "Uigeadail", "Liked", ["flavor-smoke"]),
		navRow("e8", "Caol Ila", "12", "Fine", ["flavor-smoke"]),
		navRow("e9", "Glenfiddich", "15", "Fine", ["flavor-vanilla"]),
		navRow("e10", "Balvenie", "DoubleWood", "Liked", ["flavor-vanilla"]),
	];

	const NAV_ROWS_54_WITH_CITRUS: readonly CatalogRawRow[] = [
		...NAV_ROWS_54,
		navRow("e11", "Glen Grant", "10", "Loved", ["flavor-citrus"]),
	];

	const projectNavRows = (rows: readonly CatalogRawRow[]) =>
		rows.map((row) => {
			const displayName = [row.distillery, row.expression].filter(Boolean).join(" ");
			return {
				id: row.id,
				displayName,
				meta: ["Scotch", row.origin].filter(Boolean).join(" · "),
				verdict: row.verdict,
				verdictIcon:
					row.verdict === "Loved"
						? "⭐"
						: row.verdict === "Liked"
							? "👍"
							: row.verdict === "Fine"
								? "😐"
								: "👎",
				accessibilityLabel: displayName,
			};
		});

	let view: ReturnType<typeof render> | undefined;

	beforeEach(() => {
		jest.clearAllMocks();
		__control.reset();
		runtimeAccess.setStoreRuntime(null);
		view = undefined;
		mockReadCatalogRows.mockResolvedValue(NAV_ROWS_54);
		mockProjectCatalogRows.mockImplementation(async (rows) =>
			projectNavRows(rows as readonly CatalogRawRow[]),
		);
	});

	test("5.4-COMP-001 C01-2 [P0] THE VISIBLE-STATE-ONLY CONTRACT: a claim landing equals the typed-input state exactly, the cell is empty after landing, and post-landing mutation has no authority — RED: the consume-once envelope does not exist yet", async () => {
		// Parity control: the typed-input path — the ONLY filter-state path that
		// exists today (4.2/4.3 machinery, unchanged).
		view = render(<Catalog />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(screen.getByText("Ardbeg Wee Beastie")).toBeTruthy());
		const user = userEvent.setup();
		await user.clear(field());
		await user.type(field(), "Fruit");
		const typedIds = listIds();
		expect((field().props.value as string) ?? "").toBe("Fruit");
		expect(typedIds).toEqual(FRUIT_LANDED_IDS);
		expect(selectedChipNames()).toEqual([FILTER_ALL_NAME]);
		view!.unmount();
		__control.reset();
		// The landing: the cell is written exactly as a palate tap writes it; the
		// catalog consumes ONCE into its EXISTING page-local state.
		const intent = requireClaimIntent("5.4-C01-2");
		intent.setClaimIntent({ queryText: "Fruit", verdict: null });
		view = render(<Catalog />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(mockReadCatalogRows).toHaveBeenCalledTimes(2));
		expect((field().props.value as string) ?? "").toBe("Fruit");
		expect(selectedChipNames()).toEqual([FILTER_ALL_NAME]);
		expect(listIds()).toEqual(typedIds);
		// Empty after landing — the take cleared atomically (consume-once).
		expect(intent.takeClaimIntent()).toBeNull();
		// NO post-landing authority: mutating the cell changes nothing on the
		// landed page (the write alone carries no filter authority).
		intent.setClaimIntent({ queryText: "Vanilla", verdict: null });
		expect((field().props.value as string) ?? "").toBe("Fruit");
		expect(listIds()).toEqual(typedIds);
		// A fresh mount starts from the calm default by construction (the probe
		// write is drained through the consumer's own clearing semantics first).
		expect(intent.takeClaimIntent()).toEqual({ queryText: "Vanilla", verdict: null });
		view!.unmount();
		__control.reset();
		view = render(<Catalog />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(mockReadCatalogRows).toHaveBeenCalledTimes(3));
		expect((field().props.value as string) ?? "").toBe("");
		expect(selectedChipNames()).toEqual([FILTER_ALL_NAME]);
	});

	test("5.4-COMP-001 C01-6 [P0] claim landing ASSIGNS the verdict filter to All — the payload's required null verdict is an assignment composing the landed state, never leave-untouched: a retained Loved chip (FR-16 session continuity) must not survive a claim landing (w1 remediation: the drain previously overwrote only the query, so the landed set was the Loved k-subset instead of the family's supporting n-set)", async () => {
		view = render(<Catalog />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(mockReadCatalogRows).toHaveBeenCalledTimes(1));
		// Retain a non-All chip exactly as FR-16 session continuity retains it
		// (the tab screen stays mounted; the chip is page-local state).
		const user = userEvent.setup();
		await user.press(screen.getByRole("button", { name: "Filter: Loved" }));
		expect(
			screen.getByRole("button", { name: "Filter: Loved" }).props.accessibilityState?.selected,
		).toBe(true);
		// The retained chip filters to the Loved k-subset across the WHOLE batch
		// (e6 is Loved too — flavor-smoke; only non-Loved rows are hidden).
		expect(listIds()).toEqual(["e1", "e2", "e3", "e5", "e6"]);
		// A claim tap lands: the drain overwrites the query AND ASSIGNS the chip
		// to All — the landed set is the family's SUPPORTING n-set (k-of-n
		// verifiable), never the k-subset intersection.
		const intent = requireClaimIntent("5.4-C01-6");
		intent.setClaimIntent({ queryText: "Fruit", verdict: null });
		await act(async () => __control.focus(null));
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(mockReadCatalogRows).toHaveBeenCalledTimes(2));
		expect(listIds()).toEqual(FRUIT_LANDED_IDS);
		expect(listIds()).toContain("e4");
		expect(selectedChipNames()).toEqual([FILTER_ALL_NAME]);
		expect((field().props.value as string) ?? "").toBe("Fruit");
		// The consume-once cell is empty after the landing (no post-landing
		// authority — the C01-2 contract half rides the same drain).
		expect(intent.takeClaimIntent()).toBeNull();
	});

	test("5.4-COMP-001 C01-3 [P0] SEEDED-CORPUS EQUALITY: the landed set equals the family's supporting set exactly (k-of-n verifiable, chip stays All); the general-corpus limitation stays an explicitly recorded deviation — RED: no consumption point exists", async () => {
		const intent = requireClaimIntent("5.4-C01-3");
		intent.setClaimIntent({ queryText: "Fruit", verdict: null });
		view = render(<Catalog />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(mockReadCatalogRows).toHaveBeenCalledTimes(1));
		// The SUPPORTING set — including the non-Loved supporting row (the n-set
		// the user must be able to verify k-of-n against; never the Loved k-subset,
		// and the chip stays All).
		expect(listIds()).toEqual(FRUIT_LANDED_IDS);
		expect(listIds()).toContain("e4");
		view!.unmount();
		__control.reset();
		// The recorded general-corpus limitation, pinned honest: e11 (citrus) is a
		// Fruit-family member whose label lacks the word — a single-substring
		// needle cannot express family membership, so the landed set MISSES it.
		// The deviation is real and stays explicitly recorded, never relabeled.
		// w1 remediation premise guard (citrus-limitation-arm-premise-unguarded):
		// this half evidences the deviation ONLY while its fixture premise holds —
		// flavor-citrus resolves to the Fruit family under the bundled lexicon and
		// its label case-folded lacks the word — so a lexicon remap FAILS this arm
		// instead of silently voiding it (the assertions below hold regardless).
		const citrusTag = flavorOptions.options.find((tag) => tag.id === "flavor-citrus");
		expect(citrusTag?.family).toBe("Fruit");
		expect((citrusTag?.label ?? "").toLowerCase()).not.toContain("fruit");
		mockReadCatalogRows.mockResolvedValue(NAV_ROWS_54_WITH_CITRUS);
		intent.setClaimIntent({ queryText: "Fruit", verdict: null });
		view = render(<Catalog />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(mockReadCatalogRows).toHaveBeenCalledTimes(2));
		expect(listIds()).toEqual(FRUIT_LANDED_IDS);
		expect(listIds()).not.toContain("e11");
	});

	test("5.4-COMP-001 C01-5 [P0] landing sequencing: consumption rides the SAME truncateCatalogQuery path, zeroes the captured scroll offset, and the focus re-read commits after consumption without overwriting the landing — RED: no consumption point exists", async () => {
		const intent = requireClaimIntent("5.4-C01-5");
		// (a) the SAME truncation path as typing: a 130-char payload lands exactly
		// 120 chars (CATALOG_QUERY_MAX_LENGTH semantics — hand-authored oracle).
		intent.setClaimIntent({ queryText: "y".repeat(130), verdict: null });
		view = render(<Catalog />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(mockReadCatalogRows).toHaveBeenCalledTimes(1));
		expect(((field().props.value as string) ?? "").length).toBe(120);
		expect(field().props.value).toBe("y".repeat(120));
		// (b) newest-explicit-action wins: the landing zeroes the captured offset
		// (the stale restore never resurfaces) and the re-read commits AFTER
		// consumption without overwriting the fresh landing.
		const scrollSpy = jest
			.spyOn(FlatList.prototype, "scrollToOffset")
			.mockImplementation(() => undefined);
		try {
			fireScroll(137);
			await act(async () => __control.focus(null));
			let resolveLanding!: (rows: readonly CatalogRawRow[]) => void;
			mockReadCatalogRows.mockImplementationOnce(
				() => new Promise<readonly CatalogRawRow[]>((resolve) => (resolveLanding = resolve)),
			);
			intent.setClaimIntent({ queryText: "Fruit", verdict: null });
			await act(async () => __control.focus("root"));
			await waitFor(() => expect(mockReadCatalogRows).toHaveBeenCalledTimes(2));
			// Consumption already landed while the re-read is in flight.
			expect((field().props.value as string) ?? "").toBe("Fruit");
			await act(async () => resolveLanding(NAV_ROWS_54));
			await waitFor(() => expect(listIds()).toEqual(FRUIT_LANDED_IDS));
			// The commit did not overwrite the fresh landing…
			expect((field().props.value as string) ?? "").toBe("Fruit");
			// …and the captured 137 never resurfaced (zeroed at landing).
			for (const call of scrollSpy.mock.calls) {
				expect((call[0] as { offset?: number } | undefined)?.offset ?? 0).toBe(0);
			}
		} finally {
			scrollSpy.mockRestore();
		}
	});

	test("5.4-COMP-002 C02-1 [P0] rows open Entry Detail normally from the landed catalog through the EXISTING ID-only doorway — RED: no landing exists", async () => {
		const intent = requireClaimIntent("5.4-C02-1");
		intent.setClaimIntent({ queryText: "Fruit", verdict: null });
		view = render(<Catalog />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(mockReadCatalogRows).toHaveBeenCalledTimes(1));
		expect(listIds()).toEqual(FRUIT_LANDED_IDS);
		const user = userEvent.setup();
		await user.press(screen.getByRole("button", { name: "Ardbeg Wee Beastie" }));
		expect(__control.calls).toEqual([{ method: "push", args: ["/entry/e1"] }]);
	});

	test("5.4-COMP-002 C02-2 [P0] FR-16 continuity over the landed state: back restores query/filter/scroll exactly per the 4.4 pins — RED: no landing exists", async () => {
		const scrollSpy = jest
			.spyOn(FlatList.prototype, "scrollToOffset")
			.mockImplementation(() => undefined);
		try {
			const intent = requireClaimIntent("5.4-C02-2");
			intent.setClaimIntent({ queryText: "Fruit", verdict: null });
			view = render(<Catalog />);
			await act(async () => __control.focus("root"));
			await waitFor(() => expect(mockReadCatalogRows).toHaveBeenCalledTimes(1));
			fireScroll(211);
			const user = userEvent.setup();
			await user.press(screen.getByRole("button", { name: "Ardbeg Wee Beastie" }));
			expect(__control.calls).toEqual([{ method: "push", args: ["/entry/e1"] }]);
			let resolveReturn!: (rows: readonly CatalogRawRow[]) => void;
			mockReadCatalogRows.mockImplementationOnce(
				() => new Promise<readonly CatalogRawRow[]>((resolve) => (resolveReturn = resolve)),
			);
			await act(async () => __control.focus(null));
			await act(async () => __control.focus("root"));
			await waitFor(() => expect(mockReadCatalogRows).toHaveBeenCalledTimes(2));
			// Controls are already back while the read is in flight (page-local).
			expect((field().props.value as string) ?? "").toBe("Fruit");
			expect(selectedChipNames()).toEqual([FILTER_ALL_NAME]);
			await act(async () => resolveReturn(NAV_ROWS_54));
			await waitFor(() => expect(listIds()).toEqual(FRUIT_LANDED_IDS));
			// Restoration fires only after the suppressed re-read commits, exactly once.
			const restores = scrollSpy.mock.calls.filter(
				(call) => (call[0] as { offset?: number } | undefined)?.offset === 211,
			);
			expect(restores).toHaveLength(1);
		} finally {
			scrollSpy.mockRestore();
		}
	});
});
