import { afterEach, describe, expect, jest, test } from "@jest/globals";

declare const captureSaveTestImportBoundary: unique symbol;

import { VERDICTS } from "@forgetfuldrinker/domain";
import {
	act,
	cleanupAsync,
	fireEvent,
	render,
	screen,
	userEvent,
	within,
} from "@testing-library/react-native";
import { AccessibilityInfo, Alert, Animated, StyleSheet, Vibration } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { __control } from "../../src/__mocks__/expo-router.ts";
import { createDraftRuntime, type StoreRuntime } from "../../src/data/connection.ts";
import * as keyModule from "../../src/data/key.ts";
import * as runtimeAccess from "../../src/data/runtime-access.ts";
import { createWriteQueue } from "../../src/data/writer.ts";
import { strings } from "../../src/strings/en.ts";
import LogNew from "./new.tsx";

// Story 3.9 ATDD freeze — the pinned verdict bar on the REAL composed /log/new
// route (C01–C10, U04). Independent oracles: the locked verdict vocabulary comes
// from @forgetfuldrinker/domain, the SR-label template and the ✓ Saved morph
// wording are story-pinned, and the failure notice is the seeded frozen
// errorEntryWriteLog cell byte-exact. RED means a behavioral failure of the
// absent capability (element not found); device/E2E/native-AT/ARM evidence
// stays outside this lane (pending/no-claim). Remediation wave 1 arms: the
// morph's Animated.spring seam oracle (C01/C04), the spoken outcome arms
// (C07/C10), the Discard-gated save pipeline (C08), and the unset-type save
// decision (C09).

jest.setTimeout(15000);

const copy = strings;
const srLabel = (verdict: string) => `Save entry as ${verdict}`;
const ICONS = ["👎", "😐", "👍", "⭐"] as const;
const FROZEN_WRITE_FAILURE = "Couldn't save — free up space and tap again.";
const RECOVERY_ACTION = "Try again";
const SLIDER_IDS = ["sweet-dry", "light-full", "smooth-punchy"] as const;

// Remediation OB-4/OB-5 seam oracle: the morph lives at Animated.spring — the
// spy proves the reduced-motion pin at the animation boundary and either holds
// the morph open (settle deferred to the test) or completes it instantly
// (autoSettle) so post-morph navigation assertions stay deterministic.
function spySpring(autoSettle: boolean) {
	let finish: ((result: { finished: boolean }) => void) | null = null;
	const spy = jest.spyOn(Animated, "spring");
	spy.mockImplementation(((value: unknown, config: unknown) => {
		void value;
		void config;
		return {
			start: (callback?: (result: { finished: boolean }) => void) => {
				finish = callback ?? null;
				if (autoSettle) callback?.({ finished: true });
			},
		};
	}) as unknown as typeof Animated.spring);
	return {
		spy,
		settle: () => {
			finish?.({ finished: true });
			finish = null;
		},
	};
}

// The reduce-motion surface is PINNED per arm: the environment default resolves
// true and suite-shared native spies leak across arms (house precedent
// 3.2-COMP-005b), so every save arm states its own arm's value deterministically.
function pinReduceMotion(enabled: boolean) {
	return jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(enabled);
}

// Story 3.6 stationary-tap driver: measure the track, commit on release.
/**
 * M5/F046: the user-level interaction seam — one fresh config-stateless
 * userEvent.setup() per call.
 */
function user() {
	return userEvent.setup();
}

function tapIntensity(axis: number, locationX: number) {
	const track = screen.getByTestId(`log-flow-slider-${SLIDER_IDS[axis]}-track`);
	// M5/F046 retained-raw: the measured layout + responder sequence with
	// synthesized touch coordinates is a real responder contract userEvent
	// cannot represent (the F041/F044 slider-tap class).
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

const navCalls = () =>
	__control.calls.filter((c) => ["push", "navigate", "replace", "back"].includes(c.method));

interface StatementRecord {
	sql: string;
	params: unknown[];
}

// Independent positions in the capture INSERT. The final four values are
// Nose, Finish notes, afterfeel and length, in that order.
const PALATE = 6;
const VERDICT = 10;
const JOURNAL_START = -4;

function draftRows(payload: Record<string, unknown>) {
	return [{ id: 1, draft_entry: JSON.stringify(payload), updated_at: null }];
}

function deferRows() {
	let resolve!: (rows: readonly unknown[]) => void;
	let reject!: (reason: Error) => void;
	const promise = new Promise<readonly unknown[]>((done, fail) => {
		resolve = done;
		reject = fail;
	});
	return { promise, resolve, reject };
}
interface SeedOptions {
	draftRead?: Promise<readonly unknown[]>;
	historyRead?: Promise<readonly unknown[]>;
	draftRow?: { draft_entry: string; updated_at?: string | null };
	failEntryInsert?: boolean;
}

function seedRuntime(options: SeedOptions = {}): {
	statements: StatementRecord[];
	setFailEntryInsert: (value: boolean) => void;
} {
	const statements: StatementRecord[] = [];
	let failEntryInsert = options.failEntryInsert ?? false;
	const database = {
		getAllAsync: async (sql: string): Promise<readonly unknown[]> => {
			if (sql.includes("json_each") && options.historyRead) return options.historyRead;
			if (/FROM "draft"/i.test(sql)) {
				if (options.draftRead) return options.draftRead;
				return options.draftRow
					? [
							{
								id: 1,
								draft_entry: options.draftRow.draft_entry,
								updated_at: options.draftRow.updated_at ?? null,
							},
						]
					: [];
			}
			return [];
		},
		runAsync: async (sql: string, params: unknown): Promise<unknown> => {
			if (failEntryInsert && sql.startsWith('INSERT INTO "entries"')) {
				throw new Error("Story 3.9 harness: entry write failure");
			}
			statements.push({ sql, params: [...(params as unknown[])] });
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
		setFailEntryInsert: (value: boolean) => {
			failEntryInsert = value;
		},
	};
}

afterEach(async () => {
	await cleanupAsync();
	jest.useRealTimers();
	jest.restoreAllMocks();
	__control.reset();
	runtimeAccess.setStoreRuntime(null);
});

describe("Journal capture", () => {
	test("J1 [P0] Try again keeps the verdict and saves the corrected Journal exactly once", async () => {
		const harness = seedRuntime({ failEntryInsert: true });
		spySpring(false);
		pinReduceMotion(false);
		render(<LogNew />);
		await act(async () => {});
		const tap = async (key: string) => user().press(screen.getByTestId("journal-" + key));
		await tap("palate-flavor-vanilla");
		await tap("nose");
		await tap("nose-flavor-vanilla");
		await tap("finish");
		await tap("finish-flavor-vanilla");
		await tap("oily");
		await tap("short");
		await user().press(screen.getByLabelText(srLabel("Liked")));
		expect(await screen.findByText(FROZEN_WRITE_FAILURE)).toBeTruthy();
		expect(harness.statements.some((s) => s.sql === "ROLLBACK")).toBe(true);
		expect(harness.statements.some((s) => s.sql.startsWith('DELETE FROM "draft"'))).toBe(false);
		expect(navCalls()).toHaveLength(0);
		await tap("palate-flavor-oak");
		await tap("oily");
		await tap("long");
		expect(screen.getByTestId("journal-long")).toHaveAccessibilityState({ selected: true });
		expect(screen.getByTestId("journal-oily")).toHaveAccessibilityState({ selected: false });
		harness.setFailEntryInsert(false);
		await user().press(screen.getByRole("button", { name: RECOVERY_ACTION }));
		await act(async () => {});
		const writes = harness.statements.filter((s) => s.sql.startsWith('INSERT INTO "entries"'));
		expect(writes).toHaveLength(1);
		expect(writes[0]?.params[VERDICT]).toBe("Liked");
		expect(writes[0]?.params[PALATE]).toBe('["flavor-vanilla","flavor-oak"]');
		expect(writes[0]?.params.slice(JOURNAL_START)).toEqual([
			'["flavor-vanilla"]',
			'["flavor-vanilla"]',
			null,
			"long",
		]);
		expect(harness.statements.filter((s) => s.sql.startsWith('DELETE FROM "draft"'))).toHaveLength(
			1,
		);
		expect(harness.statements.filter((s) => s.sql === "COMMIT")).toHaveLength(1);
		expect(screen.queryByTestId("log-flow-write-failure")).toBeNull();
	});

	test("J2 [P0] a failed fast save followed by unmount preserves the unsent Finish draft", async () => {
		jest.useFakeTimers();
		try {
			const { statements } = seedRuntime({ failEntryInsert: true });
			pinReduceMotion(false);
			const view = render(<LogNew />);
			await act(async () => {});
			await user().press(screen.getByTestId("journal-finish"));
			await user().press(screen.getByTestId("journal-long"));
			expect(statements).toEqual([]);
			await user().press(screen.getByLabelText(srLabel("Fine")));
			await act(async () => {});
			expect(screen.getByText(FROZEN_WRITE_FAILURE)).toBeTruthy();
			expect(statements.some((s) => s.sql === "ROLLBACK")).toBe(true);
			await runtimeAccess.getStoreRuntime()?.writeQueue.enqueue(async () => {});
			expect(statements.at(-1)?.sql).toMatch(/^INSERT INTO "draft"/);
			await user().press(screen.getByRole("button", { name: RECOVERY_ACTION }));
			expect(statements.filter((s) => s.sql === "ROLLBACK")).toHaveLength(2);
			view.unmount();
			await runtimeAccess.getStoreRuntime()?.writeQueue.enqueue(async () => {});
			expect(statements.some((s) => s.sql.startsWith('DELETE FROM "draft"'))).toBe(false);
			const drafts = statements.filter((s) => s.sql.startsWith('INSERT INTO "draft"'));
			expect(drafts).toHaveLength(1);
			expect(JSON.parse(String(drafts[0]?.params[1]))).toEqual({
				journal: {
					nose_flavor_tags: null,
					finish_flavor_tags: null,
					finish_afterfeel: null,
					finish_persistence: "long",
				},
			});
		} finally {
			jest.useRealTimers();
		}
	});

	test("J1 [P0] repeated save failures leave an untouched legacy draft intact until retry", async () => {
		const harness = seedRuntime({
			draftRow: { draft_entry: '{"flavors":["flavor-smoke"],"distillery":"  Example  "}' },
			failEntryInsert: true,
		});
		spySpring(false);
		pinReduceMotion(false);
		render(<LogNew />);
		await act(async () => {});
		expect(screen.getByTestId("journal-palate-flavor-smoke")).toHaveAccessibilityState({
			selected: true,
		});
		await user().press(screen.getByLabelText(srLabel("Fine")));
		const retry = () => user().press(screen.getByRole("button", { name: RECOVERY_ACTION }));
		await retry();
		expect(harness.statements.map((s) => s.sql)).toEqual([
			"BEGIN",
			"ROLLBACK",
			"BEGIN",
			"ROLLBACK",
		]);
		harness.setFailEntryInsert(false);
		await retry();
		const writes = harness.statements.filter((s) => s.sql.startsWith('INSERT INTO "entries"'));
		expect(writes).toHaveLength(1);
		expect(writes[0]?.params[PALATE]).toBe('["flavor-smoke"]');
		expect(writes[0]?.params[VERDICT]).toBe("Fine");
		expect(writes[0]?.params.slice(JOURNAL_START)).toEqual([null, null, null, null]);
	});

	test("J2 [P0] Discard cancels a queued verdict without deleting the still-unread draft", async () => {
		const draft = deferRows();
		const { statements } = seedRuntime({ draftRead: draft.promise });
		const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
		pinReduceMotion(false);
		render(<LogNew />);
		await user().press(screen.getByTestId("journal-palate-flavor-smoke"));
		await user().press(screen.getByLabelText(srLabel("Liked")));
		expect(statements).toEqual([]);
		await user().press(screen.getByLabelText(copy.logDiscardEntryActionLabel));
		const discard = alert.mock.calls[0]?.[2]?.find((a) => a.text === copy.logDiscardDiscardAction);
		expect(discard?.onPress).toBeDefined();
		await act(async () => {
			discard?.onPress?.();
		});
		expect(navCalls()).toHaveLength(1);
		await act(async () => {
			draft.resolve(draftRows({ journal: { finish_persistence: "long" } }));
		});
		await runtimeAccess.getStoreRuntime()?.writeQueue.enqueue(async () => {});
		expect(statements).toEqual([]);
		expect(navCalls()).toHaveLength(1);
	});
	test("J2 [P0] a failed first read preserves the unread draft until an explicit retry succeeds", async () => {
		const first = deferRows();
		const options: SeedOptions = { draftRead: first.promise };
		const harness = seedRuntime(options);
		spySpring(false);
		pinReduceMotion(false);
		render(<LogNew />);
		await user().press(screen.getByLabelText(srLabel("Fine")));
		await act(async () => first.reject(new Error("draft unavailable")));
		expect(harness.statements).toEqual([]);
		expect(screen.getByTestId("log-flow-write-failure")).toBeTruthy();
		options.draftRead = Promise.resolve(draftRows({ journal: { finish_afterfeel: ["oily"] } }));
		await user().press(screen.getByRole("button", { name: RECOVERY_ACTION }));
		await act(async () => {});
		const writes = harness.statements.filter((s) => s.sql.startsWith('INSERT INTO "entries"'));
		expect(writes).toHaveLength(1);
		expect(writes[0]?.params[VERDICT]).toBe("Fine");
		expect(writes[0]?.params.slice(JOURNAL_START)).toEqual([null, null, '["oily"]', null]);
	});
	test("J2 [P0] a pending draft merges before a rapid verdict can commit or overwrite it", async () => {
		const draft = deferRows();
		const harness = seedRuntime({ draftRead: draft.promise });
		spySpring(false);
		pinReduceMotion(false);
		render(<LogNew />);
		await user().press(screen.getByTestId("journal-palate-flavor-oak"));
		await user().press(screen.getByLabelText(srLabel("Liked")));
		await user().press(screen.getByLabelText(srLabel("Loved")));
		expect(harness.statements).toEqual([]);
		await act(async () =>
			draft.resolve(
				draftRows({
					flavors: ["flavor-vanilla"],
					journal: { finish_afterfeel: ["oily"], finish_persistence: "long" },
				}),
			),
		);
		const writes = harness.statements.filter((s) => s.sql.startsWith('INSERT INTO "entries"'));
		expect(writes).toHaveLength(1);
		expect(writes[0]?.params[PALATE]).toBe('["flavor-oak"]');
		expect(writes[0]?.params[VERDICT]).toBe("Liked");
		expect(writes[0]?.params.slice(JOURNAL_START)).toEqual([null, null, '["oily"]', "long"]);
	});
	test("J4 [P1] semantic activation keeps a late ranking and Nose reuse from moving active picks", async () => {
		const history = deferRows();
		seedRuntime({ historyRead: history.promise });
		render(<LogNew />);
		await act(async () => {});
		const order = () =>
			screen.getAllByTestId(/^journal-(nose|palate)-flavor-/).map((t) => t.props.testID);
		// Accessibility activation fires onPress without a preceding touch.
		fireEvent.press(screen.getByTestId("journal-nose"));
		const first = order();
		fireEvent.press(screen.getByTestId("journal-palate-flavor-oak"));
		await act(async () => history.resolve([{ tag_id: "flavor-creamy" }]));
		expect(order()).toEqual(first);
		expect(screen.getByTestId("journal-palate-flavor-oak")).toHaveAccessibilityState({
			selected: true,
		});
	});
	test("J4 [P1] stage finders isolate their notes, including a custom name shared with an afterfeel", async () => {
		const harness = seedRuntime();
		spySpring(false);
		pinReduceMotion(false);
		render(<LogNew />);
		await act(async () => {});
		const tap = async (id: string) => user().press(screen.getByTestId(id));
		await tap("journal-nose");
		await tap("journal-browse-nose");
		await user().type(screen.getByTestId("flavor-search-field"), "Dried  Fruit");
		expect(screen.queryByTestId("flavor-search-add-custom")).toBeNull();
		await tap("flavor-tile-flavor-dried-fruit");
		await tap("journal-nose");
		expect(screen.getByTestId("journal-nose")).toHaveTextContent(/Dried Fruit/);
		await tap("journal-finish");
		await tap("journal-oily");
		await tap("journal-browse-finish");
		await user().type(screen.getByTestId("flavor-search-field"), "Oily");
		await tap("flavor-search-add-custom");
		await tap("journal-finish");
		expect(screen.getByTestId("journal-finish")).toHaveTextContent(/Afterfeel · Oily, Oily/);
		await user().press(screen.getByLabelText(srLabel("Fine")));
		await act(async () => {});
		const write = harness.statements.find((s) => s.sql.startsWith('INSERT INTO "entries"'));
		expect(write?.params.slice(JOURNAL_START)).toEqual([
			'["flavor-dried-fruit"]',
			'["Oily"]',
			'["oily"]',
			null,
		]);
	});
	test.each([
		{ choice: "oily", expected: [null, null, '["oily"]', null] },
		{ choice: "long", expected: [null, null, null, "long"] },
	])(
		"J4 [P1] a single Finish choice saves without any other notes ($choice)",
		async ({ choice, expected }) => {
			const harness = seedRuntime();
			spySpring(false);
			pinReduceMotion(false);
			render(<LogNew />);
			await act(async () => {});
			await user().press(screen.getByTestId("journal-finish"));
			await user().press(screen.getByTestId("journal-" + choice));
			await user().press(screen.getByLabelText(srLabel("Liked")));
			await act(async () => {});
			const write = harness.statements.find((s) => s.sql.startsWith('INSERT INTO "entries"'));
			expect(write?.params.slice(JOURNAL_START)).toEqual(expected);
		},
	);
	test("J4 [P1] three visible Palate picks and a verdict take four presses with no required typing", async () => {
		const harness = seedRuntime();
		spySpring(false);
		pinReduceMotion(false);
		render(<LogNew />);
		await act(async () => {});
		expect(screen.getByTestId("journal-palate")).toHaveAccessibilityState({ expanded: true });
		for (const id of ["nose", "finish", "intensity"])
			expect(screen.getByTestId("journal-" + id)).toHaveAccessibilityState({ expanded: false });
		expect(screen.queryByTestId("flavor-search-field")).toBeNull();
		const grid = screen.getAllByTestId(/^journal-palate-flavor-/);
		expect(grid).toHaveLength(8);
		for (const tile of grid) expect(tile).toHaveAccessibilityState({ selected: false });
		for (const id of ["vanilla", "oak", "smoke"])
			await user().press(screen.getByTestId("journal-palate-flavor-" + id));
		expect(screen.getAllByTestId(/^journal-palate-flavor-/).map((t) => t.props.testID)).toEqual(
			grid.map((t) => t.props.testID),
		);
		await user().press(screen.getByLabelText(srLabel("Loved")));
		await act(async () => {});
		const writes = harness.statements.filter((s) => s.sql.startsWith('INSERT INTO "entries"'));
		expect(writes).toHaveLength(1);
		expect(writes[0]?.params[PALATE]).toBe('["flavor-vanilla","flavor-oak","flavor-smoke"]');
		expect(writes[0]?.params.slice(JOURNAL_START)).toEqual([null, null, null, null]);
	});
	test("J4 [P1] reusing Vanilla is independent and a Finish can hold only afterfeel or length", async () => {
		const harness = seedRuntime();
		spySpring(false);
		pinReduceMotion(false);
		render(<LogNew />);
		await act(async () => {});
		const tap = async (key: string) => user().press(screen.getByTestId("journal-" + key));
		await tap("palate-flavor-vanilla");
		await tap("nose");
		expect(screen.getByTestId("journal-nose-flavor-vanilla")).toHaveAccessibilityState({
			selected: false,
		});
		await tap("nose-flavor-vanilla");
		await tap("nose");
		await tap("palate-flavor-vanilla");
		expect(screen.getByTestId("journal-nose")).toHaveTextContent(/Vanilla/);
		await tap("finish");
		await tap("oily");
		await tap("finish");
		expect(screen.getByTestId("journal-finish")).toHaveTextContent(/Oily/);
		await tap("finish");
		await tap("oily");
		await tap("long");
		await tap("finish");
		expect(screen.getByTestId("journal-finish")).toHaveTextContent(/Long/);
		await tap("finish");
		await tap("long");
		expect(screen.getByTestId("journal-long")).toHaveAccessibilityState({ selected: false });
		await tap("medium");
		await tap("long");
		await tap("oily");
		expect(screen.getByTestId("journal-medium")).toHaveAccessibilityState({ selected: false });
		await user().press(screen.getByLabelText(srLabel("Liked")));
		await act(async () => {});
		const write = harness.statements.find((s) => s.sql.startsWith('INSERT INTO "entries"'));
		expect(write?.params[PALATE]).toBe("[]");
		expect(write?.params.slice(JOURNAL_START)).toEqual([
			'["flavor-vanilla"]',
			null,
			'["oily"]',
			"long",
		]);
	});
});

describe("Story 3.9 verdict-as-save verdict bar (C01–C04)", () => {
	test("3.9-C01 [P0] verdict tap is the whole save: haptic tick → write → ✓ Saved morph on the tapped button → catalog, navigation gated on the morph settle — RED: the verdict bar is absent at baseline", async () => {
		const harness = seedRuntime();
		const hapticAt: number[] = [];
		const vibrate = jest.spyOn(Vibration, "vibrate").mockImplementation(() => {
			hapticAt.push(harness.statements.length);
		});
		const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
		const spring = spySpring(false);
		pinReduceMotion(false);
		render(<LogNew />);
		await act(async () => {});
		expect(screen.getByLabelText(copy.logTypeScotch)).toBeTruthy();
		const liked = screen.getByLabelText(srLabel("Liked"));
		await user().press(liked);
		await act(async () => {});
		expect(vibrate).toHaveBeenCalled();
		const insertIndex = harness.statements.findIndex((s) => /^INSERT INTO "entries"/.test(s.sql));
		expect(insertIndex).toBeGreaterThanOrEqual(0);
		expect(hapticAt[0]).toBeLessThanOrEqual(insertIndex);
		expect(within(liked).queryByText(/✓\s*Saved/)).toBeTruthy();
		// OB-5: the morph spring is constructed exactly once; OB-4: navigation is
		// DEFERRED — nothing has navigated while the morph is still settling.
		expect(spring.spy).toHaveBeenCalledTimes(1);
		expect(navCalls()).toHaveLength(0);
		act(() => spring.settle());
		await act(async () => {});
		const nav = __control.calls.filter((c) => ["push", "navigate", "replace"].includes(c.method));
		expect(nav).toHaveLength(1);
		expect(String(nav[0]?.args[0])).toContain("catalog");
		expect(alertSpy).not.toHaveBeenCalled();
		expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
	});

	test("3.9-C02 [P0] locked vocabulary, order, icons and SR labels — words never icon-only — RED: absent at baseline", async () => {
		seedRuntime();
		render(<LogNew />);
		await act(async () => {});
		const buttons = screen.getAllByLabelText(/^Save entry as /);
		expect(buttons.map((b) => b.props.accessibilityLabel)).toEqual(VERDICTS.map(srLabel));
		for (const [index, verdict] of VERDICTS.entries()) {
			const node = screen.getByLabelText(srLabel(verdict));
			expect(within(node).getByText(ICONS[index] ?? "")).toBeTruthy();
			expect(within(node).getByText(verdict)).toBeTruthy();
		}
	});

	test("3.9-C03 [P0] write failure renders the inline Quiet Error with the frozen copy, holds the form, retries via tap and Try again, keeps the discard arms and the draft — RED: absent at baseline", async () => {
		const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
		const spring = spySpring(true);
		pinReduceMotion(false);
		const harness = seedRuntime({
			draftRow: { draft_entry: '{"type":"scotch","distillery":"Ardbeg"}' },
			failEntryInsert: true,
		});
		render(<LogNew />);
		await act(async () => {});
		const liked = screen.getByLabelText(srLabel("Liked"));
		await user().press(liked);
		await act(async () => {});
		expect(await screen.findByText(FROZEN_WRITE_FAILURE)).toBeTruthy();
		expect(screen.getByLabelText(copy.logTypeScotch)).toBeTruthy();
		expect(screen.getByTestId("log-flow-distillery-field")).toBeTruthy();
		expect(harness.statements.every((s) => !/^DELETE FROM "draft"/.test(s.sql))).toBe(true);
		expect(screen.getByLabelText(copy.logDiscardEntryActionLabel)).toBeTruthy();
		expect(alertSpy).not.toHaveBeenCalled();
		await user().press(liked);
		await act(async () => {});
		expect(await screen.findByText(FROZEN_WRITE_FAILURE)).toBeTruthy();
		harness.setFailEntryInsert(false);
		await user().press(screen.getByRole("button", { name: RECOVERY_ACTION }));
		await act(async () => {});
		expect(harness.statements.some((s) => /^INSERT INTO "entries"/.test(s.sql))).toBe(true);
		expect(spring.spy).toHaveBeenCalledTimes(1);
		const nav = __control.calls.filter((c) => ["push", "navigate", "replace"].includes(c.method));
		expect(nav.length).toBeGreaterThanOrEqual(1);
		expect(String(nav.at(-1)?.args[0])).toContain("catalog");
	});

	test("3.9-C04 [P0] reduced-motion Saved swaps immediately and navigation waits for one owned frame opportunity", async () => {
		pinReduceMotion(true);
		const spring = spySpring(false);
		const harness = seedRuntime();
		const callbacks: Parameters<typeof requestAnimationFrame>[0][] = [];
		jest.spyOn(globalThis, "requestAnimationFrame").mockImplementation((callback) => {
			callbacks.push(callback);
			return callbacks.length;
		});
		jest.spyOn(globalThis, "cancelAnimationFrame").mockImplementation(() => {});
		render(<LogNew />);
		await act(async () => {});
		const loved = screen.getByLabelText(srLabel("Loved"));
		await user().press(loved);
		await act(async () => {});
		expect(within(loved).queryByText(/✓\s*Saved/)).toBeTruthy();
		expect(spring.spy).not.toHaveBeenCalled();
		expect(callbacks).toHaveLength(1);
		const nav = () =>
			__control.calls.filter((c) => ["push", "navigate", "replace"].includes(c.method));
		expect(nav()).toHaveLength(0);
		await act(async () => callbacks[0]?.(0));
		await act(async () => callbacks[0]?.(0));
		expect(nav()).toHaveLength(1);
		expect(nav()[0]?.method).toBe("replace");
		expect(String(nav()[0]?.args[0])).toContain("catalog");
		expect(
			harness.statements.filter((statement) => /^INSERT INTO "entries"/.test(statement.sql)),
		).toHaveLength(1);
	});

	test("8.6-A6 Capture explicit discard before the owned frame prevents post-discard navigation", async () => {
		pinReduceMotion(true);
		spySpring(false);
		seedRuntime();
		const callbacks: Parameters<typeof requestAnimationFrame>[0][] = [];
		jest.spyOn(globalThis, "requestAnimationFrame").mockImplementation((callback) => {
			callbacks.push(callback);
			return callbacks.length;
		});
		jest.spyOn(globalThis, "cancelAnimationFrame").mockImplementation(() => {});
		const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
		render(<LogNew />);
		await act(async () => {});
		await user().type(screen.getByTestId("log-flow-expression-input"), "Example Evening");
		await user().press(screen.getByLabelText(srLabel("Fine")));
		await act(async () => {});
		expect(callbacks).toHaveLength(1);
		expect(__control.calls.filter((call) => call.method === "replace")).toHaveLength(0);
		await user().press(screen.getByLabelText(copy.logDiscardEntryActionLabel));
		const discard = alert.mock.calls[0]?.[2]?.find(
			(action) => action.text === copy.logDiscardDiscardAction,
		)?.onPress;
		expect(discard).toBeDefined();
		await act(async () => discard?.());
		const afterDiscard = [...__control.calls];
		await act(async () => callbacks[0]?.(0));
		expect(__control.calls).toEqual(afterDiscard);
	});

	// Story 3.9 automation pass (loop step 7) — C06 regression composition: the
	// 3.1–3.8 frozen suites never drive the save/failure arms (they predate the
	// verdict bar), so the held-state and exit-arm composition is pinned here.
	test("3.9-C06 [P0] the failure arm composes with capture state: held flavors and intensity survive and the ✕ discard arm still gates", async () => {
		const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
		seedRuntime({ failEntryInsert: true });
		render(<LogNew />);
		await act(async () => {});
		const chip = () =>
			within(screen.getByTestId("log-flow-flavors")).getByRole("button", { name: "Smoke" });
		await user().press(chip());
		await user().press(screen.getByTestId("journal-intensity"));
		tapIntensity(1, 100);
		await act(async () => {});
		expect(chip()).toHaveAccessibilityState({ selected: true });
		await user().press(screen.getByLabelText(srLabel("Liked")));
		await act(async () => {});
		expect(await screen.findByText(FROZEN_WRITE_FAILURE)).toBeTruthy();
		expect(chip()).toHaveAccessibilityState({ selected: true });
		expect(screen.getByRole("adjustable", { name: "Sweet to Dry" })).toHaveAccessibilityValue({
			text: "Not answered",
		});
		expect(screen.getByRole("adjustable", { name: "Light to Full" })).toHaveAccessibilityValue({
			text: "midway between Light and Full",
		});
		expect(screen.getByRole("adjustable", { name: "Smooth to Punchy" })).toHaveAccessibilityValue({
			text: "Not answered",
		});
		expect(screen.getByTestId("log-flow-slider-light-full-marker")).toBeTruthy();
		await user().press(screen.getByLabelText(copy.logDiscardEntryActionLabel));
		await act(async () => {});
		expect(alertSpy).toHaveBeenCalledTimes(1);
		const alertArgs = alertSpy.mock.calls[0];
		expect(alertArgs?.[0]).toBe(copy.logDiscardConfirmTitle);
		const actions = (alertArgs?.[2] ?? []) as Array<{ text: string }>;
		expect(actions.map((action) => action.text)).toEqual([
			copy.logDiscardKeepAction,
			copy.logDiscardDiscardAction,
		]);
		expect(navCalls()).toHaveLength(0);
		expect(screen.getByLabelText(srLabel("Liked"))).toBeTruthy();
		expect(screen.getByTestId("log-flow-distillery-field")).toBeTruthy();
	});

	// Remediation OB-3: the saved state is mirrored for screen readers (the
	// accessible name becomes the caller's ✓ Saved copy and the committed
	// control stops claiming to be actionable) and the save gesture is
	// confirmed by ONE serialized announcement — outcome-distinct from the
	// failure arm's frozen error copy (native AT exposure stays pending/no-claim).
	test("3.9-C07 [P0] the saved state is mirrored for screen readers: saved accessible name + disabled state, one save-confirmation announcement, and no error copy on success", async () => {
		const announce = jest
			.spyOn(AccessibilityInfo, "announceForAccessibility")
			.mockImplementation(() => {});
		// Re-spying the suite-shared native singleton re-adopts earlier arms'
		// recorded calls (house precedent 3.2-COMP-005b).
		announce.mockClear();
		const spring = spySpring(true);
		pinReduceMotion(false);
		const harness = seedRuntime();
		render(<LogNew />);
		await act(async () => {});
		await user().press(screen.getByLabelText(srLabel("Liked")));
		await act(async () => {});
		// The save confirmation rides the house serializer (OB-3); the failure
		// copy is never spoken on the success path (OB-2 outcome-distinctness).
		expect(announce).toHaveBeenCalledWith(copy.logVerdictSavedMorph);
		expect(announce).not.toHaveBeenCalledWith(copy.errorEntryWriteLog);
		// The saved button exposes the caller's saved copy as its accessible
		// name and a disabled committed state (chip-group precedent).
		const saved = screen.getByLabelText(copy.logVerdictSavedMorph);
		expect(saved.props.accessibilityLabel).toBe(copy.logVerdictSavedMorph);
		expect(saved.props.accessibilityState).toEqual({ selected: false, disabled: true });
		const other = screen.getByLabelText(srLabel("Loved"));
		expect(other.props.accessibilityState).toEqual({ selected: false, disabled: false });
		// The committed control never re-saves.
		await user().press(saved);
		await act(async () => {});
		expect(harness.statements.filter((s) => /^INSERT INTO "entries"/.test(s.sql))).toHaveLength(1);
		expect(spring.spy).toHaveBeenCalledTimes(1);
		const nav = __control.calls.filter((c) => ["push", "navigate", "replace"].includes(c.method));
		expect(nav).toHaveLength(1);
		expect(String(nav[0]?.args[0])).toContain("catalog");
	});

	// Remediation OB-2: the write failure is SPOKEN, not only visible — one
	// serialized announcement carries the frozen errorEntryWriteLog copy
	// (native spoken-output rendering stays pending/no-claim).
	test("3.9-C10 [P0] the write failure is announced through the house serializer carrying the frozen errorEntryWriteLog copy", async () => {
		const announce = jest
			.spyOn(AccessibilityInfo, "announceForAccessibility")
			.mockImplementation(() => {});
		announce.mockClear();
		pinReduceMotion(false);
		seedRuntime({ failEntryInsert: true });
		render(<LogNew />);
		await act(async () => {});
		await user().press(screen.getByLabelText(srLabel("Liked")));
		await act(async () => {});
		expect(await screen.findByText(FROZEN_WRITE_FAILURE)).toBeTruthy();
		expect(announce).toHaveBeenCalledWith(copy.errorEntryWriteLog);
		expect(announce).toHaveBeenCalledTimes(1);
	});

	// Remediation OB-6: an explicit user Discard during the in-flight save
	// window is never overridden — the save pipeline cancels pre-enqueue, no
	// entry INSERT lands after the discard's DELETE, and nothing navigates
	// post-discard.
	test("3.9-C08 [P0] an explicit Discard during the save's mint window wins: no commit-against-Discard, no post-discard navigate", async () => {
		jest.useFakeTimers();
		const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
		let releaseMint: ((id: string) => void) | null = null;
		const mintGate = new Promise<string>((resolve) => {
			releaseMint = resolve;
		});
		const mintSpy = jest.spyOn(keyModule, "mintEntryUuidAsync").mockImplementation(() => mintGate);
		pinReduceMotion(false);
		const harness = seedRuntime();
		render(<LogNew />);
		await act(async () => {});
		// Make the form dirty so ✕ gates the discard confirmation.
		await user().press(
			within(screen.getByTestId("log-flow-flavors")).getByRole("button", { name: "Smoke" }),
		);
		// Verdict tap: the save enters its async mint window and holds there.
		await user().press(screen.getByLabelText(srLabel("Liked")));
		await act(async () => {});
		expect(mintSpy).toHaveBeenCalledTimes(1);
		expect(harness.statements).toEqual([]);
		// ✕ → Discard while the save is still in flight.
		await user().press(screen.getByLabelText(copy.logDiscardEntryActionLabel));
		expect(alertSpy).toHaveBeenCalledTimes(1);
		const actions = (alertSpy.mock.calls[0]?.[2] ?? []) as Array<{
			text: string;
			onPress?: () => void;
		}>;
		actions.find((action) => action.text === copy.logDiscardDiscardAction)?.onPress?.();
		await act(async () => {});
		expect(harness.statements.some((s) => /^DELETE FROM "draft"/.test(s.sql))).toBe(true);
		// Now release the mint: the save pipeline must consult the Discard and
		// cancel pre-enqueue — no INSERT ever lands after the discard DELETE.
		await act(async () => {
			releaseMint?.("6f1a2b3c-0000-4000-8000-000000000001");
		});
		await act(async () => {});
		// The in-flight save must never commit against an explicit Discard.
		expect(harness.statements.some((s) => /^INSERT INTO "entries"/.test(s.sql))).toBe(false);
		expect(navCalls().filter((c) => c.method !== "back")).toHaveLength(0);
		expect(screen.queryByText(/✓\s*Saved/)).toBeNull();
	});

	// Remediation OB-8: the unset-type save decision — a verdict-only tap with
	// no type selected persists the sanctioned nonblank "other" type id (the
	// 4.1 read-time naming precondition never inherits a blank stored value);
	// a selected type persists verbatim.
	test("3.9-C09 [P0] the unset-type save decision: verdict-only taps persist the nonblank 'other' type id; a selected type persists verbatim", async () => {
		const spring = spySpring(true);
		pinReduceMotion(false);
		const verdictOnly = seedRuntime();
		const firstRender = render(<LogNew />);
		await act(async () => {});
		await user().press(screen.getByLabelText(srLabel("Liked")));
		await act(async () => {});
		const insertA = verdictOnly.statements.find((s) => /^INSERT INTO "entries"/.test(s.sql));
		expect(insertA?.params[1]).toBe("other");
		firstRender.unmount();
		const typed = seedRuntime();
		render(<LogNew />);
		await act(async () => {});
		await user().press(screen.getByLabelText(copy.logTypeScotch));
		await user().press(screen.getByLabelText(srLabel("Liked")));
		await act(async () => {});
		const insertB = typed.statements.find((s) => /^INSERT INTO "entries"/.test(s.sql));
		expect(insertB?.params[1]).toBe("scotch");
		expect(spring.spy).toHaveBeenCalledTimes(2);
	});

	test("3.9-DEV-004 [P0] free-text identity is trimmed at the write boundary; whitespace-only becomes NULL (2026-11-04 defect fix)", async () => {
		spySpring(true);
		pinReduceMotion(false);
		const padded = seedRuntime();
		const first = render(<LogNew />);
		await act(async () => {});
		await user().press(screen.getByTestId("log-flow-distillery-field"));
		await user().press(await screen.findByLabelText(copy.logDistilleryOtherOption));
		const maker = await screen.findByTestId("log-flow-distillery-other-input");
		await user().type(maker, "  Dingle  ");
		await user().press(
			screen.getByTestId("log-flow-distillery-scrim", { includeHiddenElements: true }),
		);
		const expression = screen.getByTestId("log-flow-expression-input");
		await user().clear(expression);
		await user().type(expression, "  Cask X  ");
		await user().press(screen.getByLabelText(srLabel("Liked")));
		await act(async () => {});
		const paddedInsert = padded.statements.find((s) => /^INSERT INTO "entries"/.test(s.sql));
		expect(paddedInsert?.params[2]).toBe("Dingle");
		expect(paddedInsert?.params[3]).toBe("Cask X");
		first.unmount();
		// Whitespace-only values are absence, never a stored blank-looking fact.
		const blank = seedRuntime();
		render(<LogNew />);
		await act(async () => {});
		await user().press(screen.getByTestId("log-flow-distillery-field"));
		await user().press(await screen.findByLabelText(copy.logDistilleryOtherOption));
		const blankMaker = await screen.findByTestId("log-flow-distillery-other-input");
		await user().type(blankMaker, "   ");
		await user().press(
			screen.getByTestId("log-flow-distillery-scrim", { includeHiddenElements: true }),
		);
		const blankExpression = screen.getByTestId("log-flow-expression-input");
		await user().clear(blankExpression);
		await user().type(blankExpression, "   ");
		await user().press(screen.getByLabelText(srLabel("Liked")));
		await act(async () => {});
		const blankInsert = blank.statements.find((s) => /^INSERT INTO "entries"/.test(s.sql));
		expect(blankInsert?.params[2]).toBeNull();
		expect(blankInsert?.params[3]).toBeNull();
	});

	// Story 3.9 automation pass (loop step 7) — U04 page-level cardinality: the
	// busy/post-save guards mean double taps and post-save taps never duplicate
	// the one-transaction write.
	test("3.9-U04 [P0] a double tap and post-save taps never duplicate the save: one entry INSERT, one navigation", async () => {
		const harness = seedRuntime();
		const spring = spySpring(true);
		let releaseMint: ((id: string) => void) | null = null;
		const mintGate = new Promise<string>((resolve) => {
			releaseMint = resolve;
		});
		const mintSpy = jest.spyOn(keyModule, "mintEntryUuidAsync").mockImplementation(() => mintGate);
		pinReduceMotion(false);
		render(<LogNew />);
		await act(async () => {});
		const liked = screen.getByLabelText(srLabel("Liked"));
		await user().press(liked);
		// The first save is still awaiting its UUID when the second tap arrives.
		expect(mintSpy).toHaveBeenCalledTimes(1);
		expect(harness.statements).toEqual([]);
		expect(navCalls()).toHaveLength(0);
		await user().press(liked);
		expect(mintSpy).toHaveBeenCalledTimes(1);
		expect(harness.statements).toEqual([]);
		expect(navCalls()).toHaveLength(0);
		await act(async () => {
			releaseMint?.("6f1a2b3c-0000-4000-8000-000000000001");
		});
		await user().press(screen.getByLabelText(copy.logVerdictSavedMorph));
		await act(async () => {});
		expect(mintSpy).toHaveBeenCalledTimes(1);
		expect(harness.statements.filter((s) => /^INSERT INTO "entries"/.test(s.sql))).toHaveLength(1);
		expect(spring.spy).toHaveBeenCalledTimes(1);
		const nav = __control.calls.filter((c) => ["push", "navigate", "replace"].includes(c.method));
		expect(nav).toHaveLength(1);
		expect(String(nav[0]?.args[0])).toContain("catalog");
	});

	// 2026-10-21 device-defect regression: the saved capture form must LEAVE the
	// stack. `navigate` kept it mounted below the catalog, so its dirty draft and
	// hardware-Back handler survived — pressing Back on Entry Detail popped the
	// frozen discard confirmation over an already-saved entry.
	test("3.9-DEV-001 [P0] a completed save REPLACES the capture route instead of stacking under it", async () => {
		const harness = seedRuntime();
		const spring = spySpring(false);
		pinReduceMotion(false);
		render(<LogNew />);
		await act(async () => {});
		await user().press(screen.getByLabelText(srLabel("Liked")));
		await act(async () => {});
		act(() => spring.settle());
		await act(async () => {});
		expect(harness.statements.filter((s) => /^INSERT INTO "entries"/.test(s.sql))).toHaveLength(1);
		// Exactly one navigation, and it is the stack-replacing kind.
		const nav = __control.calls.filter((c) => ["push", "navigate", "replace"].includes(c.method));
		expect(nav).toHaveLength(1);
		expect(nav[0]?.method).toBe("replace");
		expect(String(nav[0]?.args[0])).toBe("/(tabs)/catalog");
	});

	// 2026-10-21 device-defect regression: the sheet used to paint over the
	// pinned verdict bar, so a verdict tap landed on a sheet row (the founder's
	// "pressed Liked and nothing happened"). The bar and the sheet are now
	// siblings — the sheet overlays the scrolling body ONLY.
	test("3.9-DEV-002 [P0] the distillery sheet never covers the pinned verdict bar", async () => {
		const harness = seedRuntime();
		const spring = spySpring(false);
		pinReduceMotion(false);
		render(<LogNew />);
		await act(async () => {});
		await user().press(screen.getByLabelText(copy.logTypeScotch));
		await user().press(screen.getByTestId("log-flow-distillery-field"));
		const sheet = await screen.findByTestId("log-flow-distillery-overlay");
		const bar = screen.getByTestId("log-flow-verdict-bar");
		expect(within(bar).getAllByRole("button")).toHaveLength(4);
		// Structural negative: the verdict bar is NOT inside the sheet's subtree,
		// so no sheet surface can intercept the save gesture.
		expect(within(sheet).queryByTestId("log-flow-verdict-bar")).toBeNull();
		expect(within(sheet).queryByTestId("log-flow-verdict-selector")).toBeNull();
		// …and the bar still dispatches a real save while the sheet is open.
		await user().press(screen.getByLabelText(srLabel("Liked")));
		await act(async () => {});
		expect(harness.statements.filter((s) => /^INSERT INTO "entries"/.test(s.sql))).toHaveLength(1);
		act(() => spring.settle());
		await act(async () => {});
	});

	// 2026-10-22 device-defect regression: the pinned verdict bar is page chrome
	// (outside any ActionBar), so it must carry its OWN bottom safe-area inset.
	// Without it the verdict words sat under the gesture pill on the AVD —
	// visually clipped and inside the system's swipe hot zone.
	test("3.9-DEV-003 [P1] the pinned verdict bar reserves the bottom safe-area inset", async () => {
		seedRuntime();
		spySpring(false);
		pinReduceMotion(false);
		// The house pattern (GlobalHeader/BottomBar precedent): drive a REAL
		// non-zero inset through the provider, so the assertion proves the bar
		// consumes it rather than merely carrying a number.
		const metrics = {
			insets: { top: 0, left: 0, right: 0, bottom: 48 },
			frame: { x: 0, y: 0, width: 390, height: 844 },
		};
		render(
			<SafeAreaProvider initialMetrics={metrics}>
				<LogNew />
			</SafeAreaProvider>,
		);
		await act(async () => {});
		const bar = screen.getByTestId("log-flow-verdict-bar");
		const style = StyleSheet.flatten(bar.props.style) as { paddingBottom?: number };
		// The suite's safe-area provider reports a non-zero inset, so an absent
		// inset (undefined) or a zero one both fail: the bar must space itself off
		// the system chrome rather than relying on an ancestor's padding.
		expect(style.paddingBottom).toBe(48);
	});
});
