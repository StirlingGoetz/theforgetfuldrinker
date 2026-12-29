import { BipolarSlider } from "@forgetfuldrinker/ui-native";
import { afterEach, beforeEach, describe, expect, jest, test } from "@jest/globals";
import {
	act,
	cleanup,
	fireEvent,
	render,
	screen,
	userEvent,
	within,
} from "@testing-library/react-native";
import { AccessibilityInfo, Alert, AppState, BackHandler } from "react-native";

import { __control } from "../../src/__mocks__/expo-router.ts";
import originOptionsArtifact from "../../src/assets/data/origin-options.json";
import { createDraftRuntime, type StoreRuntime } from "../../src/data/connection.ts";
import { DRAFT_DEBOUNCE_WINDOW_MS } from "../../src/data/draft-writer.ts";
import { flavorOptions } from "../../src/data/flavor-options.ts";
import * as runtimeAccess from "../../src/data/runtime-access.ts";
import { createWriteQueue } from "../../src/data/writer.ts";
import { strings } from "../../src/strings/en.ts";
import LogNew from "./new.tsx";

// Heavy composed suites mount the full /log/new screen; the 5,000 ms default
// timed out under post-merge load on byte-identical trees (story 3.8 close).
jest.setTimeout(15000);

// Story 3.8 ATDD freeze — draft continuity & discard (C01–C07) on the REAL
// composed /log/new route. Independent oracles come from the story-pinned
// payload contract and the frozen founder copy; a seeded StoreRuntime drives
// the real production draft seam (2.3 scheduler + single-writer queue). RED
// means a behavioral failure of the absent capability; device-kill, E2E,
// native-AT and ARM evidence stay outside this lane (pending/no-claim).

const copy = strings;
const starterIds = new Set(flavorOptions.starters.map((tag) => tag.id));

function requireStarterId(): string {
	const tag = flavorOptions.starters[0];
	if (!tag) throw new Error("Story 3.8 fixture: bundled lexicon must contain a starter flavor");
	return tag.id;
}

function requireNonStarterTag(): { id: string; label: string } {
	const tag = flavorOptions.options.find((option) => !starterIds.has(option.id));
	if (!tag) throw new Error("Story 3.8 fixture: bundled lexicon must contain a non-starter flavor");
	return tag;
}

function firstScotchOrigin(): { label: string; id: string } {
	const option = originOptionsArtifact.types.scotch.options[0];
	if (!option) throw new Error("Story 3.8 fixture: taxonomy must contain a Scotch origin");
	return { label: option.name, id: originId(option.name) };
}

function originId(label: string): string {
	return label
		.toLowerCase()
		.replaceAll(/[^a-z0-9]+/g, "-")
		.replaceAll(/(^-|-$)/g, "");
}

// Independent oracle for the pinned payload contract: fixed key order
// (type, origin, flavors, intensity, distillery, expression), omit-when-unset.
function draftPayloadJson(parts: {
	type?: string;
	origin?: string;
	flavors?: string[];
	intensity?: Record<string, number>;
	distillery?: string;
	expression?: string;
}): string {
	const payload: Record<string, unknown> = {};
	if (parts.type !== undefined) payload.type = parts.type;
	if (parts.origin !== undefined) payload.origin = parts.origin;
	if (parts.flavors !== undefined) payload.flavors = parts.flavors;
	if (parts.intensity !== undefined) payload.intensity = parts.intensity;
	if (parts.distillery !== undefined && parts.distillery !== "")
		payload.distillery = parts.distillery;
	if (parts.expression !== undefined && parts.expression !== "")
		payload.expression = parts.expression;
	return JSON.stringify(payload);
}

interface StatementRecord {
	sql: string;
	params: unknown[];
}

interface SeedOptions {
	draftRow?: { draft_entry: string; updated_at?: string | null };
	deferDraftRead?: boolean;
	rejectWrites?: boolean;
}

function seedRuntime(options: SeedOptions = {}): {
	statements: StatementRecord[];
	releaseDraftRead: ((rows: readonly unknown[]) => void) | null;
} {
	const statements: StatementRecord[] = [];
	let draftRow = options.draftRow;
	let releaseDraftRead: ((rows: readonly unknown[]) => void) | null = null;
	let gatedRead: Promise<readonly unknown[]> | null = null;
	if (options.deferDraftRead) {
		gatedRead = new Promise((resolve) => {
			releaseDraftRead = resolve;
		});
	}
	const database = {
		getAllAsync: async (sql: string): Promise<readonly unknown[]> => {
			if (/FROM "draft"/i.test(sql)) {
				if (gatedRead) return gatedRead;
				return draftRow
					? [{ id: 1, draft_entry: draftRow.draft_entry, updated_at: draftRow.updated_at ?? null }]
					: [];
			}
			return [];
		},
		runAsync: async (sql: string, params: unknown): Promise<unknown> => {
			if (options.rejectWrites) throw new Error("Story 3.8 harness: draft write rejection");
			const values = [...(params as unknown[])];
			statements.push({ sql, params: values });
			if (sql.startsWith('INSERT INTO "draft"')) draftRow = { draft_entry: String(values[1]) };
			if (sql.startsWith('DELETE FROM "draft"')) draftRow = undefined;
			return {};
		},
	};
	const writeQueue = createWriteQueue();
	const draft = createDraftRuntime({
		database,
		writeQueue,
		setTimer: (fn: () => void, ms: number) => setTimeout(fn, ms),
		clearTimer: (id: unknown) => clearTimeout(id as ReturnType<typeof setTimeout>),
	});
	runtimeAccess.setStoreRuntime({
		database,
		meta: {},
		writeQueue,
		draft,
	} as unknown as StoreRuntime);
	return { statements, releaseDraftRead };
}

function tapSliderAxis(axis: number, locationX: number): void {
	// M5/F041 retained-raw: BipolarSlider track taps are measurement-set
	// (layout) + responderGrant/responderRelease contracts with synthesized
	// touch coordinates — real responder events userEvent cannot represent.
	const ids = ["sweet-dry", "light-full", "smooth-punchy"];
	const track = screen.getByTestId(`log-flow-slider-${ids[axis]}-track`);
	fireEvent(track, "layout", { nativeEvent: { layout: { x: 30, y: 0, width: 200, height: 48 } } });
	const event = {
		nativeEvent: {
			locationX,
			locationY: 20,
			pageX: locationX + 30,
			pageY: 20,
			identifier: "1",
			target: "track",
			timestamp: 1,
			touches: [],
			changedTouches: [],
		},
	};
	fireEvent(track, "responderGrant", event);
	fireEvent(track, "responderRelease", event);
}

function sliderValues(): unknown[] {
	return screen.UNSAFE_getAllByType(BipolarSlider).map((node) => node.props.value);
}

function captureAlertButtons(): {
	title: unknown;
	buttons: { text: string; style?: string; onPress?: () => void }[];
} {
	const alertSpy = jest.spyOn(Alert, "alert");
	const call = alertSpy.mock.calls[0];
	if (!call) throw new Error("Story 3.8: the discard confirmation was not shown");
	const buttons = (call[2] ?? []) as { text: string; style?: string; onPress?: () => void }[];
	return { title: call[0], buttons };
}

beforeEach(() => {
	seedRuntime();
	__control.reset();
});

afterEach(async () => {
	cleanup();
	const store = runtimeAccess.getStoreRuntime();
	if (store) {
		await act(async () => {
			store.draft.flushWrite();
			await store.writeQueue.enqueue(async () => {});
		});
	}
	runtimeAccess.setStoreRuntime(null);
	jest.restoreAllMocks();
	__control.reset();
});

describe("Journal draft safety", () => {
	test("J1 [P0] when both writes fail the form stays editable and retries once storage returns", async () => {
		jest.useFakeTimers();
		try {
			const options = { rejectWrites: true };
			const { statements } = seedRuntime(options);
			const store = runtimeAccess.getStoreRuntime();
			if (!store) throw new Error("Missing store");
			const user = userEvent.setup();
			render(<LogNew />);
			await user.press(screen.getByTestId("journal-finish"));
			await user.press(screen.getByTestId("journal-short"));
			await user.press(screen.getByLabelText("Save entry as Liked"));
			await store.writeQueue.enqueue(async () => {});
			expect(store.draft.writeErrorCount()).toBe(1);
			expect(statements).toHaveLength(0);
			expect(screen.getByTestId("journal-short")).toHaveAccessibilityState({ selected: true });
			await user.press(screen.getByTestId("journal-long"));
			options.rejectWrites = false;
			await user.press(screen.getByRole("button", { name: copy.logEntryWriteRetryAction }));
			await store.writeQueue.enqueue(async () => {});
			const entries = statements.filter((s) => s.sql.startsWith('INSERT INTO "entries"'));
			expect(entries).toHaveLength(1);
			expect(entries[0]?.params.at(-1)).toBe("long");
			expect(statements.filter((s) => s.sql === "COMMIT")).toHaveLength(1);
			expect(screen.queryByTestId("log-flow-write-failure")).toBeNull();
		} finally {
			jest.useRealTimers();
		}
	});

	test("J2 [P0] clearing the last choice during a delayed read replaces the stored length", async () => {
		const { statements, releaseDraftRead } = seedRuntime({ deferDraftRead: true });
		const view = render(<LogNew />);
		const user = userEvent.setup();
		await user.press(screen.getByTestId("journal-finish"));
		await user.press(screen.getByTestId("journal-short"));
		await user.press(screen.getByTestId("journal-short"));
		await act(async () =>
			releaseDraftRead?.([
				{ id: 1, draft_entry: '{"journal":{"finish_persistence":"long"}}', updated_at: null },
			]),
		);
		expect(screen.getByTestId("journal-long")).toHaveAccessibilityState({ selected: false });
		view.unmount();
		await runtimeAccess.getStoreRuntime()?.writeQueue.enqueue(async () => {});
		expect(statements).toHaveLength(1);
		expect(statements[0]?.params[1]).toBe("{}");
	});

	test("J2 [P0] a delayed failed insert recovers pending choices after the form unmounts", async () => {
		jest.useFakeTimers();
		let releaseInsert: (() => void) | undefined;
		try {
			const { statements } = seedRuntime();
			const store = runtimeAccess.getStoreRuntime();
			if (!store) throw new Error("Missing store");
			const gate = new Promise<void>((resolve) => {
				releaseInsert = resolve;
			});
			const run = store.database.runAsync.bind(store.database);
			const spy = jest
				.spyOn(store.database, "runAsync")
				.mockImplementationOnce((sql, params) => run(sql, params))
				.mockImplementationOnce(async () => {
					await gate;
					throw new Error("injected failure");
				});
			const view = render(<LogNew />);
			const user = userEvent.setup();
			await user.press(screen.getByTestId("journal-palate-flavor-oak"));
			await user.press(screen.getByLabelText("Save entry as Fine"));
			const insert = spy.mock.calls[1]?.[0];
			const lockedChoice = screen.queryByTestId("journal-palate-flavor-oak");
			const exit = screen.queryByLabelText(copy.logDiscardEntryActionLabel);
			view.unmount();
			// Reopening before the failed insert settles cannot invalidate recovery
			// or read stale data ahead of the pending draft upsert.
			const reads = jest.spyOn(store.database, "getAllAsync");
			render(<LogNew />);
			await act(async () => {});
			const earlyReads = reads.mock.calls.filter(([sql]) => /FROM "draft"/i.test(sql));
			await act(async () => releaseInsert?.());
			expect(insert).toMatch(/^INSERT INTO "entries"/);
			expect(lockedChoice).toBeNull();
			expect(exit).toBeTruthy();
			expect(earlyReads).toHaveLength(0);
			await store.writeQueue.enqueue(async () => {});
			expect(statements.at(-1)?.sql).toMatch(/^INSERT INTO "draft"/);
			expect(statements.at(-1)?.params[1]).toBe('{"flavors":["flavor-oak"]}');
			expect(reads.mock.calls.filter(([sql]) => /FROM "draft"/i.test(sql))).toHaveLength(1);
			expect(screen.getByTestId("journal-palate-flavor-oak")).toHaveAccessibilityState({
				selected: true,
			});
		} finally {
			releaseInsert?.();
			jest.useRealTimers();
		}
	});
});

describe("Story 3.8 draft continuity & discard (C01–C07)", () => {
	test("3.8-C01 [P0] seeded draft restores verbatim with zero announcements", async () => {
		const announce = jest
			.spyOn(AccessibilityInfo, "announceForAccessibility")
			.mockImplementation(() => {});
		announce.mockClear();
		const origin = firstScotchOrigin();
		seedRuntime({
			draftRow: {
				draft_entry: draftPayloadJson({
					type: "scotch",
					origin: origin.id,
					flavors: [requireStarterId()],
					intensity: { sweetDry: 0.5 },
					distillery: "Ardbeg",
					expression: "Fixture Cask",
				}),
			},
		});
		render(<LogNew />);
		await act(async () => {});
		expect(screen.getByLabelText(copy.logTypeScotch)).toHaveAccessibilityState({ selected: true });
		expect(screen.getByTestId("log-flow-origin-chips")).toHaveAccessibilityState({
			disabled: false,
		});
		expect(screen.getByLabelText(origin.label)).toHaveAccessibilityState({ selected: true });
		expect(screen.getByTestId("log-flow-distillery-field")).toHaveTextContent("Ardbeg");
		expect(screen.getByTestId("log-flow-expression-input").props.value).toBe("Fixture Cask");
		await userEvent.setup().press(screen.getByTestId("journal-intensity"));
		expect(sliderValues()).toEqual([0.5, null, null]);
		expect(announce).not.toHaveBeenCalled();
		expect(screen.queryByTestId("loading-spinner")).toBeNull();
	});

	test("3.8-C01b [P0] a padded legacy distillery restores trimmed with NO mount-time rewrite and stays editable (2026-11-04 defect fix)", async () => {
		jest.useFakeTimers();
		try {
			const { statements } = seedRuntime({
				draftRow: {
					draft_entry: draftPayloadJson({ type: "scotch", distillery: "  Dingle  " }),
				},
			});
			render(<LogNew />);
			await act(async () => {});
			const field = screen.getByTestId("log-flow-distillery-field");
			expect(field).toHaveTextContent("Dingle");
			// The pure restore pre-accounts the SAME normalized payload, so nothing
			// is rewritten on mount (no silent migration of a legacy draft).
			jest.advanceTimersByTime(DRAFT_DEBOUNCE_WINDOW_MS);
			await act(async () => {});
			expect(statements).toEqual([]);
			// …and the restored custom name is immediately editable via Other.
			const user = userEvent.setup();
			await user.press(field);
			await user.press(await screen.findByLabelText(copy.logDistilleryOtherOption));
			expect(screen.getByTestId("log-flow-distillery-other-input").props.value).toBe("Dingle");
		} finally {
			jest.useRealTimers();
		}
	});

	// 2026-11-01 sanctioned re-pin: values-only restore (deriveRestoredExpansion sheds its flavorsExpanded half) — the always-open grid needs no expansion state.
	test("3.8-C01 [P0] expanded-family type and non-starter flavor restore selected in the note finder", async () => {
		const announce = jest
			.spyOn(AccessibilityInfo, "announceForAccessibility")
			.mockImplementation(() => {});
		announce.mockClear();
		const nonStarter = requireNonStarterTag();
		seedRuntime({
			draftRow: {
				draft_entry: draftPayloadJson({
					type: "american_single_malt",
					flavors: [nonStarter.id],
				}),
			},
		});
		render(<LogNew />);
		await act(async () => {});
		expect(screen.getByLabelText(copy.logTypeAmericanSingleMalt)).toHaveAccessibilityState({
			selected: true,
		});
		await userEvent.setup().press(screen.getByTestId("journal-browse-palate"));
		expect(screen.getByLabelText(nonStarter.label)).toHaveAccessibilityState({ selected: true });
		expect(announce).not.toHaveBeenCalled();
	});

	test("3.8-C02 [P0] mount-derived restore never fires preselection, cascade resets, or announcements", async () => {
		const announce = jest
			.spyOn(AccessibilityInfo, "announceForAccessibility")
			.mockImplementation(() => {});
		announce.mockClear();
		seedRuntime({
			draftRow: {
				draft_entry: draftPayloadJson({
					type: "irish",
					distillery: "Ardbeg",
					expression: "Typed Before",
				}),
			},
		});
		render(<LogNew />);
		await act(async () => {});
		expect(screen.getByLabelText(copy.logTypeIrish)).toHaveAccessibilityState({ selected: true });
		const originGroup = screen.getByTestId("log-flow-origin-chips");
		const selectedOrigins = within(originGroup)
			.queryAllByRole("button")
			.filter((button) => button.props.accessibilityState?.selected === true);
		expect(selectedOrigins).toHaveLength(0);
		expect(screen.getByTestId("log-flow-expression-input").props.value).toBe("Typed Before");
		expect(screen.getByTestId("log-flow-distillery-field")).toHaveTextContent("Ardbeg");
		expect(announce).not.toHaveBeenCalled();
	});

	test("3.8-C07 [P0] user input landing before the async mount read wins; the stale restore discards", async () => {
		const { releaseDraftRead } = seedRuntime({ deferDraftRead: true });
		render(<LogNew />);
		const user = userEvent.setup();
		const expressionField = screen.getByTestId("log-flow-expression-input");
		await user.clear(expressionField);
		await user.type(expressionField, "Typed First");
		if (!releaseDraftRead) throw new Error("Story 3.8 harness: deferred read gate missing");
		releaseDraftRead([
			{
				id: 1,
				draft_entry: draftPayloadJson({ type: "scotch", distillery: "Ardbeg" }),
				updated_at: null,
			},
		]);
		await act(async () => {});
		expect(screen.getByTestId("log-flow-expression-input").props.value).toBe("Typed First");
		expect(screen.getByLabelText(copy.logTypeScotch)).toHaveAccessibilityState({ selected: true });
	});

	test("3.8-C03 [P0] user changes schedule exactly one trailing-edge draft write within the window; identical payloads never re-schedule; the last payload wins", async () => {
		jest.useFakeTimers();
		try {
			const { statements } = seedRuntime();
			const user = userEvent.setup();
			const origin = firstScotchOrigin();
			render(<LogNew />);
			await user.press(screen.getByLabelText(copy.logTypeScotch));
			await user.press(screen.getByLabelText(origin.label));
			await user.press(screen.getByTestId("journal-intensity"));
			tapSliderAxis(0, 100);
			tapSliderAxis(0, 100);
			jest.advanceTimersByTime(DRAFT_DEBOUNCE_WINDOW_MS - 1);
			await act(async () => {});
			expect(statements).toEqual([]);
			jest.advanceTimersByTime(1);
			await act(async () => {});
			expect(statements).toHaveLength(1);
			const first = statements[0];
			if (!first) throw new Error("Story 3.8: the trailing-edge draft write never executed");
			expect(JSON.parse(String(first.params[1]))).toEqual({
				type: "scotch",
				origin: origin.id,
				intensity: { sweetDry: 0.5 },
			});
		} finally {
			jest.useRealTimers();
		}
	});

	test("3.8-C03/C06 [P0] navigation-away unmount flushes the pending draft upsert and never deletes", async () => {
		const { statements } = seedRuntime();
		const user = userEvent.setup();
		const view = render(<LogNew />);
		await user.press(screen.getByLabelText(copy.logTypeScotch));
		view.unmount();
		await act(async () => {});
		expect(statements).toHaveLength(1);
		const first = statements[0];
		if (!first) throw new Error("Story 3.8: the unmount boundary flush never executed");
		expect(/^INSERT/i.test(first.sql)).toBe(true);
		expect(first.params[0]).toBe(1);
		expect(statements.some((record) => /DELETE/i.test(record.sql))).toBe(false);
	});

	test("3.8-C03 [P0] app-background boundary flush executes the pending draft write", async () => {
		jest.useFakeTimers();
		try {
			const addListener = jest.spyOn(AppState, "addEventListener");
			const { statements } = seedRuntime();
			const user = userEvent.setup();
			render(<LogNew />);
			await user.press(screen.getByLabelText(copy.logTypeScotch));
			const changeCalls = addListener.mock.calls.filter(([event]) => event === "change");
			expect(changeCalls.length).toBeGreaterThan(0);
			const listener = changeCalls[0]?.[1] as (state: string) => void;
			listener("background");
			await act(async () => {});
			expect(statements).toHaveLength(1);
		} finally {
			jest.useRealTimers();
		}
	});

	test("3.8-C04 [P0] the header exit carries the frozen Discard-entry accessibility label", () => {
		render(<LogNew />);
		expect(screen.getByTestId("drill-in-header-exit").props.accessibilityLabel).toBe(
			"Discard entry",
		);
	});

	test("3.8-C04 [P0] an empty draft exits immediately with no confirmation", async () => {
		const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
		__control.reset();
		const user = userEvent.setup();
		render(<LogNew />);
		await user.press(screen.getByTestId("drill-in-header-exit"));
		expect(__control.calls).toContainEqual({ method: "back", args: [] });
		expect(alertSpy).not.toHaveBeenCalled();
	});

	test("3.8-C04 [P0] a dirty draft shows the frozen confirmation with Keep safe and Discard destructive", async () => {
		const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
		__control.reset();
		const user = userEvent.setup();
		render(<LogNew />);
		await user.press(screen.getByLabelText(copy.logTypeScotch));
		await user.press(screen.getByTestId("drill-in-header-exit"));
		expect(alertSpy).toHaveBeenCalledTimes(1);
		const { title, buttons } = captureAlertButtons();
		expect(title).toBe("Discard this entry?");
		expect(buttons.map((button) => button.text)).toEqual(["Keep", "Discard"]);
		expect(buttons.map((button) => button.style === "destructive")).toEqual([false, true]);
		expect(__control.calls).not.toContainEqual({ method: "back", args: [] });
	});

	test("3.8-C05 [P0] Keep dismisses the confirmation and returns to the intact form", async () => {
		const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
		__control.reset();
		const user = userEvent.setup();
		render(<LogNew />);
		await user.press(screen.getByLabelText(copy.logTypeScotch));
		await user.press(screen.getByTestId("drill-in-header-exit"));
		const { buttons } = captureAlertButtons();
		const keep = buttons[0];
		if (!keep) throw new Error("Story 3.8: the confirmation Keep action is missing");
		keep.onPress?.();
		await act(async () => {});
		expect(alertSpy).toHaveBeenCalledTimes(1);
		expect(screen.getByLabelText(copy.logTypeScotch)).toHaveAccessibilityState({ selected: true });
		expect(__control.calls).not.toContainEqual({ method: "back", args: [] });
	});

	test("3.8-C05 [P0] Discard clears the draft row through the data layer and exits", async () => {
		jest.spyOn(Alert, "alert").mockImplementation(() => {});
		__control.reset();
		const { statements } = seedRuntime();
		const user = userEvent.setup();
		render(<LogNew />);
		await user.press(screen.getByLabelText(copy.logTypeScotch));
		await user.press(screen.getByTestId("drill-in-header-exit"));
		const { buttons } = captureAlertButtons();
		const discard = buttons[1];
		if (!discard) throw new Error("Story 3.8: the confirmation Discard action is missing");
		discard.onPress?.();
		await act(async () => {});
		const deletes = statements.filter((record) => /DELETE FROM "draft"/i.test(record.sql));
		expect(deletes).toHaveLength(1);
		expect(deletes[0]?.params).toContain(1);
		expect(__control.calls).toContainEqual({ method: "back", args: [] });
	});

	test("3.8-C05 [P0] Android hardware back mirrors the exit arms: consumed when dirty, default when empty", async () => {
		const remove = jest.fn();
		const addSpy = jest.spyOn(BackHandler, "addEventListener").mockReturnValue({ remove });
		jest.spyOn(Alert, "alert").mockImplementation(() => {});
		__control.reset();
		const user = userEvent.setup();
		const dirtyView = render(<LogNew />);
		await user.press(screen.getByLabelText(copy.logTypeScotch));
		const dirtySubscription = addSpy.mock.calls.find(([event]) => event === "hardwareBackPress");
		expect(dirtySubscription).toBeTruthy();
		const dirtyHandler = dirtySubscription?.[1] as () => boolean;
		expect(dirtyHandler()).toBe(true);
		expect(captureAlertButtons().title).toBe("Discard this entry?");
		dirtyView.unmount();
		await act(async () => {
			const store = runtimeAccess.getStoreRuntime();
			if (!store) throw new Error("Story 3.8: dirty mount runtime missing");
			await store.writeQueue.enqueue(async () => {});
		});
		addSpy.mockClear();
		seedRuntime();
		const emptyView = render(<LogNew />);
		const emptySubscriptions = addSpy.mock.calls.filter(([event]) => event === "hardwareBackPress");
		expect(emptySubscriptions).toHaveLength(1);
		const emptyHandler = emptySubscriptions[0]?.[1] as () => boolean;
		expect(emptyHandler).not.toBe(dirtyHandler);
		expect(emptyHandler()).toBe(false);
		emptyView.unmount();
		expect(remove).toHaveBeenCalledTimes(2);
	});

	test("FR-10 root arm: hardware back stays the platform default when empty and rides the fixed exit when dirty", async () => {
		// The launch-surface root does not change the GATE (the confirmation), only
		// where a confirmed discard lands — pin both root cells so the "hardware
		// back keeps the platform default" claim is auditable.
		const remove = jest.fn();
		const addSpy = jest.spyOn(BackHandler, "addEventListener").mockReturnValue({ remove });
		jest.spyOn(Alert, "alert").mockImplementation(() => {});
		__control.reset();
		__control.setCanGoBack(false);
		const { statements } = seedRuntime();
		const user = userEvent.setup();
		const view = render(<LogNew />);
		const subscription = addSpy.mock.calls.find(([event]) => event === "hardwareBackPress");
		expect(subscription).toBeTruthy();
		const handler = subscription?.[1] as () => boolean;
		// Empty draft: the handler declines so the OS default applies.
		expect(handler()).toBe(false);
		expect(__control.calls).toEqual([]);
		await user.press(screen.getByLabelText(copy.logTypeScotch));
		// Dirty: consumed for the frozen confirmation, and nothing navigates yet.
		expect(handler()).toBe(true);
		const { title, buttons } = captureAlertButtons();
		expect(title).toBe("Discard this entry?");
		expect(__control.calls).toEqual([]);
		const discard = buttons.find((button) => button.text === copy.logDiscardDiscardAction);
		if (!discard) throw new Error("Story 3.8: the confirmation Discard action is missing");
		discard.onPress?.();
		await act(async () => {});
		// The discard still clears the row through the data layer, and the exit
		// replaces the root instead of dispatching the unhandled GO_BACK.
		expect(statements.filter((record) => /DELETE FROM "draft"/i.test(record.sql))).toHaveLength(1);
		expect(__control.calls).toEqual([{ method: "replace", args: ["/(tabs)/catalog"] }]);
		view.unmount();
	});

	test("3.8-C06 [P0] presentational-only transitions never schedule a draft write", async () => {
		jest.useFakeTimers();
		try {
			const { statements } = seedRuntime();
			const user = userEvent.setup();
			render(<LogNew />);
			await user.press(screen.getByTestId("log-flow-distillery-field"));
			expect(screen.getAllByTestId("log-flow-distillery-picker")).toHaveLength(1);
			jest.advanceTimersByTime(DRAFT_DEBOUNCE_WINDOW_MS);
			await act(async () => {});
			expect(statements).toEqual([]);
		} finally {
			jest.useRealTimers();
		}
	});

	test("3.8-C06 [P0] a rejected draft write stays silent and counted through the screen wiring", async () => {
		const announce = jest
			.spyOn(AccessibilityInfo, "announceForAccessibility")
			.mockImplementation(() => {});
		announce.mockClear();
		const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
		jest.useFakeTimers();
		try {
			seedRuntime({ rejectWrites: true });
			const store = runtimeAccess.getStoreRuntime();
			if (!store) throw new Error("Story 3.8 harness: seeded runtime missing");
			const user = userEvent.setup();
			render(<LogNew />);
			await user.press(screen.getByLabelText(copy.logTypeScotch));
			jest.advanceTimersByTime(DRAFT_DEBOUNCE_WINDOW_MS);
			await act(async () => {});
			expect(store.draft.writeErrorCount()).toBe(1);
			expect(alertSpy).not.toHaveBeenCalled();
			expect(announce).not.toHaveBeenCalled();
			expect(screen.queryByTestId("loading-spinner")).toBeNull();
		} finally {
			jest.useRealTimers();
		}
	});
});
