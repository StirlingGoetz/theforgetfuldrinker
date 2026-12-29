import { afterEach, beforeEach, describe, expect, jest, test } from "@jest/globals";

// Compile-time-stripped statement keeps @jest/globals ahead of package imports
// so jest-hoist initializes jest before any mocked module factory can run.
declare const __hoistFreezeOwnCensus: unique symbol;

import { BipolarSlider } from "@forgetfuldrinker/ui-native";
import { act, fireEvent, render, screen, userEvent, within } from "@testing-library/react-native";
import { AccessibilityInfo } from "react-native";

import { __control } from "../../src/__mocks__/expo-router.ts";
import { createDraftRuntime, type StoreRuntime } from "../../src/data/connection.ts";
import { DRAFT_DEBOUNCE_WINDOW_MS } from "../../src/data/draft-writer.ts";
import type { EditSaveDecisionInput } from "../../src/data/edit-form-decisions.ts";
import { readOwnDistilleryNames } from "../../src/data/entry-distillery-read.ts";
import { readOwnExpressions } from "../../src/data/entry-expression-read.ts";
import { createEditUpdateRuntime } from "../../src/data/entry-update.ts";
import * as runtimeAccess from "../../src/data/runtime-access.ts";
import { createWriteQueue } from "../../src/data/writer.ts";
import { strings } from "../../src/strings/en.ts";
import LogNew from "./new.tsx";

jest.mock("../../src/data/entry-distillery-read.ts", () => ({
	readOwnDistilleryNames: jest.fn(),
}));
jest.mock("../../src/data/entry-expression-read.ts", () => ({
	readOwnExpressions: jest.fn(),
}));

const mockDistilleryRead = jest.mocked(readOwnDistilleryNames);
const mockExpressionRead = jest.mocked(readOwnExpressions);

interface Deferred<T> {
	promise: Promise<T>;
	resolve: (value: T) => void;
	reject: (error: unknown) => void;
}

function deferred<T>(): Deferred<T> {
	let resolve!: (value: T) => void;
	let reject!: (error: unknown) => void;
	const promise = new Promise<T>((res, rej) => {
		resolve = res;
		reject = rej;
	});
	return { promise, resolve, reject };
}

async function settle(): Promise<void> {
	await act(async () => {
		await Promise.resolve();
		await Promise.resolve();
		await Promise.resolve();
	});
}

function expressionLabels(): string[] {
	const row = screen.queryByTestId("log-flow-expression-suggestions");
	if (row === null) return [];
	return within(row)
		.getAllByRole("button")
		.map(({ props }) => props.accessibilityLabel)
		.filter((label): label is string => typeof label === "string");
}

async function closePicker(user: ReturnType<typeof userEvent.setup>): Promise<void> {
	await user.press(
		screen.getByTestId("log-flow-distillery-scrim", { includeHiddenElements: true }),
	);
}

async function openPicker(user: ReturnType<typeof userEvent.setup>) {
	await user.press(screen.getByTestId("log-flow-distillery-field"));
	return screen.getByTestId("log-flow-distillery-picker");
}

function sliderValues(): unknown[] {
	return screen.UNSAFE_getAllByType(BipolarSlider).map((node) => node.props.value);
}

function tapSweetDryMidpoint(): void {
	const track = screen.getByTestId("log-flow-slider-sweet-dry-track");
	fireEvent(track, "layout", { nativeEvent: { layout: { x: 30, y: 0, width: 200, height: 48 } } });
	const event = {
		nativeEvent: {
			locationX: 100,
			locationY: 20,
			pageX: 130,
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

function seedDraftWriteSpy(): { statements: Array<{ sql: string; params: unknown[] }> } {
	const statements: Array<{ sql: string; params: unknown[] }> = [];
	const database = {
		getAllAsync: async (): Promise<readonly unknown[]> => [],
		runAsync: async (sql: string, params: readonly unknown[]) => {
			statements.push({ sql, params: [...params] });
			return undefined;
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
	return { statements };
}

function correctionInput(
	row: { id: string; distillery: string; expression: string },
	next: { distillery: string; expression: string },
): EditSaveDecisionInput {
	return {
		id: row.id,
		form: {
			verdict: "Loved",
			name: `${row.distillery} ${row.expression}`,
			type: "scotch",
			origin: "islay",
			distillery: next.distillery,
			expression: next.expression,
			flavorTags: [],
			sliders: { sweetDry: null, lightFull: null, smoothPunchy: null },
			notes: null,
			pricePaid: null,
		},
		touched: ["distillery", "expression"],
		stored: {
			type: "scotch",
			distillery: row.distillery,
			expression: row.expression,
			name_override: null,
			origin: "islay",
			flavor_tags: null,
			slider_sweet_dry: null,
			slider_light_full: null,
			slider_smooth_punchy: null,
			verdict: "Loved",
			notes: null,
			price_paid: null,
		},
		loadedName: `${row.distillery} ${row.expression}`,
	};
}

describe("capture own-record census focus freshness", () => {
	beforeEach(() => {
		__control.reset();
		runtimeAccess.setStoreRuntime(null);
		mockDistilleryRead.mockReset();
		mockExpressionRead.mockReset();
		mockDistilleryRead.mockResolvedValue([]);
		mockExpressionRead.mockResolvedValue([]);
	});

	afterEach(() => {
		jest.restoreAllMocks();
		runtimeAccess.setStoreRuntime(null);
		__control.reset();
	});

	test("FOCUS_REFRESH: both censuses re-read on return and replace old suggestions without disturbing the draft inputs", async () => {
		const firstDistilleries = deferred<readonly string[]>();
		const firstExpressions = deferred<readonly string[]>();
		const nextDistilleries = deferred<readonly string[]>();
		const nextExpressions = deferred<readonly string[]>();
		mockDistilleryRead
			.mockReturnValueOnce(firstDistilleries.promise)
			.mockReturnValueOnce(nextDistilleries.promise);
		mockExpressionRead
			.mockReturnValueOnce(firstExpressions.promise)
			.mockReturnValueOnce(nextExpressions.promise);
		const user = userEvent.setup();
		render(<LogNew />);
		await act(async () => __control.focus("root"));
		expect(mockDistilleryRead).toHaveBeenCalledTimes(1);
		expect(mockExpressionRead).toHaveBeenCalledTimes(1);
		await act(async () => {
			firstDistilleries.resolve(["Grendalough"]);
			firstExpressions.resolve(["Old Bottling"]);
			await settle();
		});

		await user.press(screen.getByLabelText(strings.logTypeScotch));
		let picker = await openPicker(user);
		expect(within(picker).getByText("Grendalough")).toBeTruthy();
		await closePicker(user);
		const expression = screen.getByTestId("log-flow-expression-input");
		await user.type(expression, "Bott");
		expect(expressionLabels()).toEqual(["Old Bottling"]);

		await act(async () => __control.focus(null));
		await act(async () => __control.focus("root"));
		expect(mockDistilleryRead).toHaveBeenCalledTimes(2);
		expect(mockExpressionRead).toHaveBeenCalledTimes(2);
		// Obsolete rows are invalidated at the focus boundary, not when reads settle.
		expect(expressionLabels()).toEqual([]);
		picker = await openPicker(user);
		expect(within(picker).queryByText("Grendalough")).toBeNull();
		await closePicker(user);
		expect(expression.props.value).toBe("Bott");
		await act(async () => {
			nextDistilleries.resolve(["Glendalough"]);
			nextExpressions.resolve(["New Bottling"]);
			await settle();
		});

		picker = await openPicker(user);
		expect(within(picker).queryByText("Grendalough")).toBeNull();
		expect(within(picker).getAllByText("Glendalough")).toHaveLength(1);
		await closePicker(user);
		expect(expressionLabels()).toEqual(["New Bottling"]);
		expect(expression.props.value).toBe("Bott");
		expect(screen.getByLabelText(strings.logTypeScotch)).toHaveAccessibilityState({
			selected: true,
		});
		expect(screen.queryByTestId("loading-spinner")).toBeNull();
	});

	test("STALE_RESPONSE: an older focus landing cannot restore removed distillery or expression suggestions", async () => {
		const oldDistilleries = deferred<readonly string[]>();
		const oldExpressions = deferred<readonly string[]>();
		const newDistilleries = deferred<readonly string[]>();
		const newExpressions = deferred<readonly string[]>();
		mockDistilleryRead
			.mockReturnValueOnce(oldDistilleries.promise)
			.mockReturnValueOnce(newDistilleries.promise);
		mockExpressionRead
			.mockReturnValueOnce(oldExpressions.promise)
			.mockReturnValueOnce(newExpressions.promise);
		const user = userEvent.setup();
		render(<LogNew />);
		await act(async () => __control.focus("root"));
		expect(mockDistilleryRead).toHaveBeenCalledTimes(1);
		expect(mockExpressionRead).toHaveBeenCalledTimes(1);
		await user.press(screen.getByLabelText(strings.logTypeScotch));
		await user.type(screen.getByTestId("log-flow-expression-input"), "Bott");

		await act(async () => __control.focus(null));
		await act(async () => __control.focus("root"));
		expect(mockDistilleryRead).toHaveBeenCalledTimes(2);
		expect(mockExpressionRead).toHaveBeenCalledTimes(2);
		await act(async () => {
			newDistilleries.resolve(["Glendalough"]);
			newExpressions.resolve(["New Bottling"]);
			await settle();
		});
		expect(expressionLabels()).toEqual(["New Bottling"]);
		let picker = await openPicker(user);
		expect(within(picker).getByText("Glendalough")).toBeTruthy();
		await closePicker(user);

		await act(async () => {
			oldDistilleries.resolve(["Grendalough"]);
			oldExpressions.resolve(["Old Bottling"]);
			await settle();
		});
		expect(expressionLabels()).toEqual(["New Bottling"]);
		picker = await openPicker(user);
		expect(within(picker).getAllByText("Glendalough")).toHaveLength(1);
		expect(within(picker).queryByText("Grendalough")).toBeNull();
	});

	test("ANNOUNCEMENT: a focus-created match stays silent while user-driven rematerialization still announces", async () => {
		const announce = jest
			.spyOn(AccessibilityInfo, "announceForAccessibility")
			.mockImplementation(() => {});
		announce.mockClear();
		const nextExpressions = deferred<readonly string[]>();
		mockExpressionRead.mockResolvedValueOnce([]).mockReturnValueOnce(nextExpressions.promise);
		const user = userEvent.setup();
		render(<LogNew />);
		await act(async () => __control.focus("root"));
		await settle();
		const expression = screen.getByTestId("log-flow-expression-input");
		await user.type(expression, "New");
		expect(expressionLabels()).toEqual([]);

		await act(async () => __control.focus(null));
		await act(async () => __control.focus("root"));
		await act(async () => {
			nextExpressions.resolve(["New Bottling"]);
			await settle();
		});
		expect(expressionLabels()).toEqual(["New Bottling"]);
		expect(announce).not.toHaveBeenCalled();

		await user.type(expression, "zzz");
		expect(expressionLabels()).toEqual([]);
		await user.clear(expression);
		expect(expressionLabels()).toEqual(["New Bottling"]);
		expect(announce).toHaveBeenCalledTimes(1);
		expect(announce).toHaveBeenCalledWith(strings.logExpressionSuggestionsAnnouncement);
	});

	test("REJECTION: current read failures settle empty without an error surface or suggestion announcement", async () => {
		const announce = jest
			.spyOn(AccessibilityInfo, "announceForAccessibility")
			.mockImplementation(() => {});
		const nextDistilleries = deferred<readonly string[]>();
		const nextExpressions = deferred<readonly string[]>();
		mockDistilleryRead
			.mockResolvedValueOnce(["Grendalough"])
			.mockReturnValueOnce(nextDistilleries.promise);
		mockExpressionRead
			.mockResolvedValueOnce(["Old Bottling"])
			.mockReturnValueOnce(nextExpressions.promise);
		const user = userEvent.setup();
		render(<LogNew />);
		await act(async () => __control.focus("root"));
		await settle();
		await user.press(screen.getByLabelText(strings.logTypeScotch));
		await user.type(screen.getByTestId("log-flow-expression-input"), "Bott");
		expect(expressionLabels()).toEqual(["Old Bottling"]);
		announce.mockClear();

		await act(async () => __control.focus(null));
		await act(async () => __control.focus("root"));
		await act(async () => {
			nextDistilleries.reject(new Error("distillery census failed"));
			nextExpressions.reject(new Error("expression census failed"));
			await settle();
		});
		expect(expressionLabels()).toEqual([]);
		const picker = await openPicker(user);
		expect(within(picker).queryByText("Grendalough")).toBeNull();
		expect(screen.queryByTestId("log-flow-write-failure")).toBeNull();
		expect(announce).not.toHaveBeenCalledWith(strings.logExpressionSuggestionsAnnouncement);
	});

	test("REJECTION: an obsolete failure cannot erase a newer settled census", async () => {
		const oldDistilleries = deferred<readonly string[]>();
		const oldExpressions = deferred<readonly string[]>();
		const newDistilleries = deferred<readonly string[]>();
		const newExpressions = deferred<readonly string[]>();
		mockDistilleryRead
			.mockReturnValueOnce(oldDistilleries.promise)
			.mockReturnValueOnce(newDistilleries.promise);
		mockExpressionRead
			.mockReturnValueOnce(oldExpressions.promise)
			.mockReturnValueOnce(newExpressions.promise);
		const user = userEvent.setup();
		render(<LogNew />);
		await act(async () => __control.focus("root"));
		await user.press(screen.getByLabelText(strings.logTypeScotch));
		await user.type(screen.getByTestId("log-flow-expression-input"), "Bott");
		await act(async () => __control.focus(null));
		await act(async () => __control.focus("root"));
		await act(async () => {
			newDistilleries.resolve(["Glendalough"]);
			newExpressions.resolve(["New Bottling"]);
			await settle();
		});
		await act(async () => {
			oldDistilleries.reject(new Error("obsolete distillery failure"));
			oldExpressions.reject(new Error("obsolete expression failure"));
			await settle();
		});
		expect(expressionLabels()).toEqual(["New Bottling"]);
		const picker = await openPicker(user);
		expect(within(picker).getByText("Glendalough")).toBeTruthy();
		expect(within(picker).queryByText("Grendalough")).toBeNull();
	});

	test("BLUR: late responses cannot commit or announce while capture is blurred", async () => {
		const announce = jest
			.spyOn(AccessibilityInfo, "announceForAccessibility")
			.mockImplementation(() => {});
		announce.mockClear();
		const distilleries = deferred<readonly string[]>();
		const expressions = deferred<readonly string[]>();
		mockDistilleryRead.mockReturnValueOnce(distilleries.promise);
		mockExpressionRead.mockReturnValueOnce(expressions.promise);
		const user = userEvent.setup();
		render(<LogNew />);
		await act(async () => __control.focus("root"));
		await user.press(screen.getByLabelText(strings.logTypeScotch));
		const expression = screen.getByTestId("log-flow-expression-input");
		await user.type(expression, "Bott");
		await act(async () => __control.focus(null));
		await act(async () => {
			distilleries.resolve(["Grendalough"]);
			expressions.resolve(["Old Bottling"]);
			await settle();
		});
		expect(expressionLabels()).toEqual([]);
		expect(expression.props.value).toBe("Bott");
		expect(announce).not.toHaveBeenCalled();
		fireEvent.press(screen.getByTestId("log-flow-distillery-field"));
		const picker = screen.getByTestId("log-flow-distillery-picker");
		expect(within(picker).queryByText("Grendalough")).toBeNull();
	});

	test("UNMOUNT: late responses cannot commit or announce after capture unmounts", async () => {
		const announce = jest
			.spyOn(AccessibilityInfo, "announceForAccessibility")
			.mockImplementation(() => {});
		const distilleries = deferred<readonly string[]>();
		const expressions = deferred<readonly string[]>();
		mockDistilleryRead.mockReturnValueOnce(distilleries.promise);
		mockExpressionRead.mockReturnValueOnce(expressions.promise);
		const user = userEvent.setup();
		const view = render(<LogNew />);
		await act(async () => __control.focus("root"));
		await user.type(screen.getByTestId("log-flow-expression-input"), "Bott");
		view.unmount();
		announce.mockClear();
		await act(async () => {
			distilleries.resolve(["Grendalough"]);
			expressions.resolve(["Old Bottling"]);
			await settle();
		});
		expect(announce).not.toHaveBeenCalled();
	});

	test("POPULATED_STATE: census-only refresh preserves every form value and adds no draft writes", async () => {
		jest.useFakeTimers();
		try {
			const { statements } = seedDraftWriteSpy();
			const user = userEvent.setup();
			render(<LogNew />);
			await act(async () => __control.focus("root"));
			await settle();
			await user.press(screen.getByLabelText(strings.logTypeIrish));
			let picker = await openPicker(user);
			await user.press(within(picker).getByLabelText(strings.logDistilleryOtherOption));
			await user.type(screen.getByTestId("log-flow-distillery-other-input"), "Dingle");
			await closePicker(user);
			await user.press(screen.getByTestId("journal-palate-flavor-vanilla"));
			await user.press(screen.getByTestId("journal-intensity"));
			tapSweetDryMidpoint();
			await user.type(screen.getByTestId("log-flow-expression-input"), "Cask X");
			await act(async () => {
				jest.advanceTimersByTime(DRAFT_DEBOUNCE_WINDOW_MS);
			});
			expect(statements.length).toBeGreaterThan(0);
			const writesBeforeRefresh = JSON.stringify(statements);

			await act(async () => __control.focus(null));
			await act(async () => __control.focus("root"));
			await settle();
			await act(async () => {
				jest.advanceTimersByTime(DRAFT_DEBOUNCE_WINDOW_MS);
			});
			expect(JSON.stringify(statements)).toBe(writesBeforeRefresh);
			expect(screen.getByLabelText(strings.logTypeIrish)).toHaveAccessibilityState({
				selected: true,
			});
			expect(
				within(screen.getByTestId("log-flow-origin-chips")).getByLabelText("Ireland"),
			).toHaveAccessibilityState({ selected: true });
			expect(screen.getByTestId("journal-palate-flavor-vanilla")).toHaveAccessibilityState({
				selected: true,
			});
			expect(sliderValues()).toEqual([0.5, null, null]);
			expect(screen.getByTestId("log-flow-expression-input").props.value).toBe("Cask X");
			expect(screen.getByTestId("log-flow-distillery-field")).toHaveTextContent("Dingle");
			picker = await openPicker(user);
			expect(screen.getByTestId("log-flow-distillery-other-input").props.value).toBe("Dingle");
		} finally {
			jest.useRealTimers();
		}
	});

	test("COMPOSITION: a committed identity correction is removed at the next capture focus", async () => {
		const rows = [{ id: "entry-a", distillery: "Grendalough", expression: "Old Bottling" }];
		const storedRow = rows[0];
		if (storedRow === undefined) throw new Error("composition fixture requires one row");
		const queryRows = async (sql: string): Promise<readonly unknown[]> => {
			if (sql.includes('"distillery"')) {
				return rows.map(({ distillery }) => ({ distillery }));
			}
			if (sql.includes('"expression"')) {
				return rows.map(({ expression }) => ({ expression }));
			}
			throw new Error(`unexpected census SQL: ${sql}`);
		};
		const distillerySeam = jest.requireActual<
			typeof import("../../src/data/entry-distillery-read.ts")
		>("../../src/data/entry-distillery-read.ts");
		const expressionSeam = jest.requireActual<
			typeof import("../../src/data/entry-expression-read.ts")
		>("../../src/data/entry-expression-read.ts");
		mockDistilleryRead.mockImplementation(() =>
			distillerySeam.readOwnDistilleryNames({ queryRows }),
		);
		mockExpressionRead.mockImplementation(() => expressionSeam.readOwnExpressions({ queryRows }));
		let pending: { distillery: string; expression: string } | null = null;
		const database = {
			runAsync: async (sql: string, params: readonly unknown[]) => {
				if (sql.startsWith('UPDATE "entries"')) {
					pending = { distillery: String(params[0]), expression: String(params[1]) };
				}
				if (sql === "COMMIT" && pending !== null) {
					rows[0] = { ...storedRow, ...pending };
				}
				return undefined;
			},
		};
		const writeQueue = createWriteQueue();
		const onRealSave = jest.fn();
		const editRuntime = createEditUpdateRuntime({ database, writeQueue, onRealSave });
		const user = userEvent.setup();
		render(<LogNew />);
		await act(async () => __control.focus("root"));
		await settle();
		await user.press(screen.getByLabelText(strings.logTypeScotch));
		await user.type(screen.getByTestId("log-flow-expression-input"), "Bott");
		let picker = await openPicker(user);
		expect(within(picker).getByText("Grendalough")).toBeTruthy();
		await closePicker(user);
		expect(expressionLabels()).toEqual(["Old Bottling"]);

		await act(async () => __control.focus(null));
		expect(
			await editRuntime.saveEdits(
				correctionInput(storedRow, {
					distillery: "Glendalough",
					expression: "New Bottling",
				}),
			),
		).toBe("saved");
		await writeQueue.enqueue(async () => {});
		expect(onRealSave).toHaveBeenCalledTimes(1);
		await act(async () => __control.focus("root"));
		await settle();
		picker = await openPicker(user);
		expect(within(picker).queryByText("Grendalough")).toBeNull();
		expect(within(picker).getAllByText("Glendalough")).toHaveLength(1);
		await closePicker(user);
		expect(expressionLabels()).toEqual(["New Bottling"]);
	});

	test("VARIANTS: corrected custom variants disappear while one matching bundled row remains", async () => {
		mockDistilleryRead
			.mockResolvedValueOnce([" ardbeg ", "ARDBEG", " Grendalough ", "grendalough"])
			.mockResolvedValueOnce([]);
		const user = userEvent.setup();
		render(<LogNew />);
		await act(async () => __control.focus("root"));
		await settle();
		await user.press(screen.getByLabelText(strings.logTypeScotch));
		let picker = await openPicker(user);
		expect(within(picker).queryAllByRole("button", { name: /^ardbeg$/i })).toHaveLength(1);
		expect(within(picker).queryAllByRole("button", { name: /^grendalough$/i })).toHaveLength(1);
		await closePicker(user);

		await act(async () => __control.focus(null));
		await act(async () => __control.focus("root"));
		await settle();
		picker = await openPicker(user);
		expect(within(picker).queryAllByRole("button", { name: /^grendalough$/i })).toEqual([]);
		expect(within(picker).queryAllByRole("button", { name: /^ardbeg$/i })).toHaveLength(1);
	});
});
