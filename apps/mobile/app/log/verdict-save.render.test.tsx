import { VERDICTS } from "@forgetfuldrinker/domain";
import { afterEach, describe, expect, jest, test } from "@jest/globals";
import { act, fireEvent, render, screen, within } from "@testing-library/react-native";
import { AccessibilityInfo, Alert, Vibration } from "react-native";

import { __control } from "../../src/__mocks__/expo-router.ts";
import { createDraftRuntime, type StoreRuntime } from "../../src/data/connection.ts";
import * as runtimeAccess from "../../src/data/runtime-access.ts";
import { createWriteQueue } from "../../src/data/writer.ts";
import { strings } from "../../src/strings/en.ts";
import LogNew from "./new.tsx";

// Story 3.9 ATDD freeze — the pinned verdict bar on the REAL composed /log/new
// route (C01–C04). Independent oracles: the locked verdict vocabulary comes
// from @forgetfuldrinker/domain, the SR-label template and the ✓ Saved morph
// wording are story-pinned, and the failure notice is the seeded frozen
// errorEntryWriteLog cell byte-exact. RED means a behavioral failure of the
// absent capability (element not found); device/E2E/native-AT/ARM evidence
// stays outside this lane (pending/no-claim).

jest.setTimeout(15000);

const copy = strings;
const srLabel = (verdict: string) => `Save entry as ${verdict}`;
const ICONS = ["👎", "😐", "👍", "⭐"] as const;
const FROZEN_WRITE_FAILURE = "Couldn't save — free up space and tap again.";
const RECOVERY_ACTION = "Try again";

interface StatementRecord {
	sql: string;
	params: unknown[];
}

interface SeedOptions {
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
			if (/FROM "draft"/i.test(sql)) {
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

afterEach(() => {
	jest.restoreAllMocks();
	__control.reset();
	runtimeAccess.setStoreRuntime(null);
});

describe("Story 3.9 verdict-as-save verdict bar (C01–C04)", () => {
	test("3.9-C01 [P0] verdict tap is the whole save: haptic tick → write → ✓ Saved morph on the tapped button → catalog — RED: the verdict bar is absent at baseline", async () => {
		const harness = seedRuntime();
		const hapticAt: number[] = [];
		const vibrate = jest.spyOn(Vibration, "vibrate").mockImplementation(() => {
			hapticAt.push(harness.statements.length);
		});
		const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
		render(<LogNew />);
		await act(async () => {});
		expect(screen.getByLabelText(copy.logTypeScotch)).toBeTruthy();
		const liked = screen.getByLabelText(srLabel("Liked"));
		fireEvent.press(liked);
		await act(async () => {});
		expect(vibrate).toHaveBeenCalled();
		const insertIndex = harness.statements.findIndex((s) => /^INSERT INTO "entries"/.test(s.sql));
		expect(insertIndex).toBeGreaterThanOrEqual(0);
		expect(hapticAt[0]).toBeLessThanOrEqual(insertIndex);
		expect(within(liked).queryByText(/✓\s*Saved/)).toBeTruthy();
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
		const harness = seedRuntime({
			draftRow: { draft_entry: '{"type":"scotch","distillery":"Ardbeg"}' },
			failEntryInsert: true,
		});
		render(<LogNew />);
		await act(async () => {});
		const liked = screen.getByLabelText(srLabel("Liked"));
		fireEvent.press(liked);
		await act(async () => {});
		expect(await screen.findByText(FROZEN_WRITE_FAILURE)).toBeTruthy();
		expect(screen.getByLabelText(copy.logTypeScotch)).toBeTruthy();
		expect(screen.getByTestId("log-flow-distillery-field")).toBeTruthy();
		expect(harness.statements.every((s) => !/^DELETE FROM "draft"/.test(s.sql))).toBe(true);
		expect(screen.getByLabelText(copy.logDiscardEntryActionLabel)).toBeTruthy();
		expect(alertSpy).not.toHaveBeenCalled();
		fireEvent.press(liked);
		await act(async () => {});
		expect(await screen.findByText(FROZEN_WRITE_FAILURE)).toBeTruthy();
		harness.setFailEntryInsert(false);
		fireEvent.press(screen.getByText(RECOVERY_ACTION));
		await act(async () => {});
		expect(harness.statements.some((s) => /^INSERT INTO "entries"/.test(s.sql))).toBe(true);
		const nav = __control.calls.filter((c) => ["push", "navigate", "replace"].includes(c.method));
		expect(nav.length).toBeGreaterThanOrEqual(1);
		expect(String(nav.at(-1)?.args[0])).toContain("catalog");
	});

	test("3.9-C04 [P0] under prefers-reduced-motion the ✓ Saved morph degrades to an instant swap — RED: absent at baseline", async () => {
		jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(true);
		seedRuntime();
		render(<LogNew />);
		await act(async () => {});
		const loved = screen.getByLabelText(srLabel("Loved"));
		fireEvent.press(loved);
		await act(async () => {});
		expect(within(loved).queryByText(/✓\s*Saved/)).toBeTruthy();
	});
});
