import { afterEach, beforeEach, describe, expect, jest, test } from "@jest/globals";
import { act, render, screen, userEvent } from "@testing-library/react-native";
import { Alert, BackHandler } from "react-native";

import { __control } from "../../src/__mocks__/expo-router.ts";
import originOptionsArtifact from "../../src/assets/data/origin-options.json";
import { createDraftRuntime, type StoreRuntime } from "../../src/data/connection.ts";
import { type DraftRow, readDraftRow } from "../../src/data/draft-read.ts";
import { DRAFT_DEBOUNCE_WINDOW_MS } from "../../src/data/draft-writer.ts";
import { flavorOptions } from "../../src/data/flavor-options.ts";
import * as runtimeAccess from "../../src/data/runtime-access.ts";
import { createWriteQueue } from "../../src/data/writer.ts";
import { strings } from "../../src/strings/en.ts";
import LogNew from "./new.tsx";

// Heavy composed suites mount the full /log/new screen; the 5,000 ms default
// timed out under post-merge load on byte-identical trees (story 3.8 close).
jest.setTimeout(15000);

// Story 3.8 remediation wave 1 (review packet at frozen HEAD c1fbe5cc) — the
// relaunch journeys the frozen C-suite does not own: CR-3.8-01 (post-discard
// suppression must be session-scoped so persistence works for every draft
// session after a Discard within one boot), TQ-1 (restored-draft composition:
// restore → subsequent persist, restore → dirty exit), and the CR-3.8-02
// suggestion-select touched-marking. ONE stateful booted runtime per arm: the
// in-memory singleton row is mutated by the REAL upsert/delete emissions and
// read back through the REAL read seam, so "row non-null" is store truth, not
// a seed echo. Device-kill/relaunch, E2E, native-AT and ARM evidence stay
// outside this lane (pending/no-claim).

const copy = strings;

function requireStarterId(): string {
	const tag = flavorOptions.starters[0];
	if (!tag) throw new Error("Story 3.8 fixture: bundled lexicon must contain a starter flavor");
	return tag.id;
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
	draftRow?: string;
	deferDraftRead?: boolean;
}

/**
 * ONE booted runtime over a STATEFUL in-memory singleton row: upserts mutate
 * the row, deletes clear it, and readRow() goes through the real read seam
 * (readDraftRow over the store query) so assertions observe store truth.
 * `deferDraftRead` gates the mount read behind releaseDraftRead (the C07 race
 * pattern); after release, reads observe the live row.
 */
function seedStatefulRuntime(options: SeedOptions = {}): {
	statements: StatementRecord[];
	readRow: () => Promise<DraftRow | null>;
	releaseDraftRead: ((rows: readonly unknown[]) => void) | null;
} {
	const statements: StatementRecord[] = [];
	let row: string | null = options.draftRow ?? null;
	let released = false;
	let releaseDraftRead: ((rows: readonly unknown[]) => void) | null = null;
	let gatedRead: Promise<readonly unknown[]> | null = null;
	if (options.deferDraftRead) {
		gatedRead = new Promise((resolve) => {
			releaseDraftRead = (rows: readonly unknown[]) => {
				released = true;
				resolve(rows);
			};
		});
	}
	const database = {
		getAllAsync: async (sql: string): Promise<readonly unknown[]> => {
			if (/FROM "draft"/i.test(sql)) {
				if (gatedRead && !released) return gatedRead;
				return row === null ? [] : [{ id: 1, draft_entry: row, updated_at: null }];
			}
			// The 3.3 own-catalog census read: one own expression for the row.
			if (/FROM "entries"/i.test(sql)) return [{ expression: "Ardbeg 10" }];
			return [];
		},
		runAsync: async (sql: string, params: unknown): Promise<unknown> => {
			const record: StatementRecord = { sql, params: [...(params as unknown[])] };
			statements.push(record);
			if (/^INSERT INTO "draft"/i.test(sql)) row = String(record.params[1]);
			if (/^DELETE FROM "draft"/i.test(sql)) row = null;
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
	return {
		statements,
		readRow: () => readDraftRow(runtimeAccess.createStoreQuery()),
		releaseDraftRead,
	};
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
	__control.reset();
	__control.focus("root");
});

afterEach(() => {
	jest.restoreAllMocks();
	__control.reset();
	runtimeAccess.setStoreRuntime(null);
});

describe("Story 3.8 remediation wave 1 (relaunch journeys)", () => {
	test("3.8-R1 [P0] persistence survives a Discard within one boot: the next draft session on the SAME runtime schedules, flushes, and persists again", async () => {
		jest.useFakeTimers();
		try {
			const h = seedStatefulRuntime();
			const user = userEvent.setup();

			// Session 1: mount → dirty → navigation-away boundary flush → row non-null.
			const first = render(<LogNew />);
			await user.press(screen.getByLabelText(copy.logTypeScotch));
			first.unmount();
			await act(async () => {});
			expect(await h.readRow()).not.toBeNull();

			// Discard session: the restored draft exits through the frozen arms;
			// the row clears and this session's unmount flush stays suppressed.
			const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
			const second = render(<LogNew />);
			await act(async () => {}); // the verbatim restore lands (dirty form)
			await user.press(screen.getByTestId("drill-in-header-exit"));
			expect(alertSpy).toHaveBeenCalledTimes(1);
			const { buttons } = captureAlertButtons();
			const discard = buttons[1];
			if (!discard) throw new Error("Story 3.8: the confirmation Discard action is missing");
			discard.onPress?.();
			await act(async () => {});
			expect(await h.readRow()).toBeNull();
			second.unmount();
			await act(async () => {});
			expect(await h.readRow()).toBeNull();

			// Session 3, SAME booted runtime: dirty → trailing edge → the row is
			// non-null again (RED at c1fbe5cc: scheduleWrite stayed suppressed).
			const third = render(<LogNew />);
			await user.press(screen.getByLabelText(copy.logTypeScotch));
			jest.advanceTimersByTime(DRAFT_DEBOUNCE_WINDOW_MS);
			await act(async () => {});
			expect((await h.readRow())?.draftEntry).toEqual({ type: "scotch" });
			third.unmount();
			await act(async () => {});
			expect((await h.readRow())?.draftEntry).toEqual({ type: "scotch" });
		} finally {
			jest.useRealTimers();
		}
	});

	test("3.8-R2 [P0] a restored draft's next interaction persists restored AND new fields (and a pure restore never re-writes)", async () => {
		jest.useFakeTimers();
		try {
			const origin = firstScotchOrigin();
			const starter = requireStarterId();
			const h = seedStatefulRuntime({
				draftRow: draftPayloadJson({
					type: "scotch",
					origin: origin.id,
					flavors: [starter],
					intensity: { sweetDry: 0.5 },
					distillery: "Ardbeg",
				}),
			});
			render(<LogNew />);
			await act(async () => {}); // the verbatim restore lands
			// Prelude: the restored values are on the form, and the mount never
			// re-writes the byte-identical payload.
			expect(screen.getByTestId("log-flow-distillery-field")).toHaveTextContent("Ardbeg");
			expect(h.statements).toEqual([]);
			// One new field: the expression input.
			const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
			const expressionField = screen.getByTestId("log-flow-expression-input");
			await user.clear(expressionField);
			await user.type(expressionField, "New Expression");
			jest.advanceTimersByTime(DRAFT_DEBOUNCE_WINDOW_MS);
			await act(async () => {});
			expect((await h.readRow())?.draftEntry).toEqual({
				type: "scotch",
				origin: origin.id,
				flavors: [starter],
				intensity: { sweetDry: 0.5 },
				distillery: "Ardbeg",
				expression: "New Expression",
			});
		} finally {
			jest.useRealTimers();
		}
	});

	test("3.8-R3 [P0] a restored draft exits through the frozen confirmation (✕ and hardware back), never immediate back", async () => {
		const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
		const remove = jest.fn();
		const addSpy = jest.spyOn(BackHandler, "addEventListener").mockReturnValue({ remove });
		seedStatefulRuntime({ draftRow: draftPayloadJson({ type: "scotch", distillery: "Ardbeg" }) });
		const user = userEvent.setup();
		render(<LogNew />);
		await act(async () => {}); // the verbatim restore lands (dirty form)
		await user.press(screen.getByTestId("drill-in-header-exit"));
		expect(alertSpy).toHaveBeenCalledTimes(1);
		const { title, buttons } = captureAlertButtons();
		expect(title).toBe("Discard this entry?");
		expect(buttons.map((button) => button.text)).toEqual(["Keep", "Discard"]);
		expect(__control.calls).not.toContainEqual({ method: "back", args: [] });
		// The Android hardware back is consumed by the same restored-dirty gate.
		const subscription = addSpy.mock.calls.find(([event]) => event === "hardwareBackPress");
		const handler = subscription?.[1] as () => boolean;
		expect(handler()).toBe(true);
		expect(alertSpy).toHaveBeenCalledTimes(2);
		expect(__control.calls).not.toContainEqual({ method: "back", args: [] });
	});

	test("3.8-R4 [P0] a tapped suggestion is draft user content: it wins the restore race and composes into the persisted payload", async () => {
		jest.useFakeTimers();
		try {
			const h = seedStatefulRuntime({
				deferDraftRead: true,
				draftRow: draftPayloadJson({ expression: "Stored Expression" }),
			});
			render(<LogNew />);
			await act(async () => {}); // the suggestion census lands
			// The row's only visibility path is a keystroke (which marks the field
			// touched); the CR-3.8-02 wiring makes the SELECT carry the same
			// touched-marking so the tapped value is draft user content on its own
			// footing, not an untracked overwrite of the controlled field.
			const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
			const expressionField = screen.getByTestId("log-flow-expression-input");
			await user.clear(expressionField);
			await user.type(expressionField, "Ard");
			expect(screen.getByTestId("log-flow-expression-suggestions")).toBeTruthy();
			await user.press(screen.getByLabelText("Ardbeg 10"));
			expect(screen.getByTestId("log-flow-expression-input").props.value).toBe("Ardbeg 10");
			// The deferred read resolves with a conflicting stored expression —
			// the tapped value wins the race and the debounced payload carries it.
			if (!h.releaseDraftRead) throw new Error("Story 3.8 harness: deferred read gate missing");
			h.releaseDraftRead([
				{
					id: 1,
					draft_entry: draftPayloadJson({ expression: "Stored Expression" }),
					updated_at: null,
				},
			]);
			await act(async () => {});
			expect(screen.getByTestId("log-flow-expression-input").props.value).toBe("Ardbeg 10");
			jest.advanceTimersByTime(DRAFT_DEBOUNCE_WINDOW_MS);
			await act(async () => {});
			expect((await h.readRow())?.draftEntry).toEqual({ expression: "Ardbeg 10" });
		} finally {
			jest.useRealTimers();
		}
	});
});
