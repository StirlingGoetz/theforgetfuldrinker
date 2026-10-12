// Story 7.2 ATDD scaffold — 7.2-COMP-001, edit half. W01-2 is a BINDING RED
// (the interleave contract): the edit composition root builds
// `createEditUpdateRuntime` WITHOUT the real-save hook today (the 4.8 seam has
// zero consumers until 7.2), so the arm fails BEHAVIORALLY on the factory's
// recorded options (expected a function, received undefined) — never an
// import/compile/skip failure, and the 4.8 hook contract itself is not altered.
// W01-3/W01-4 are zero-UI/regression census arms riding DEV (never carried as
// red receipts): the edit save outcomes stay byte-green with any backup health
// and backup adds zero rendered surfaces (FR-42/FR-43 silence at render). The
// capture half lives in `apps/mobile/app/log/real-save-wiring.render.test.tsx`.

import { afterEach, beforeEach, describe, expect, jest, test } from "@jest/globals";
import { act, render, screen, userEvent } from "@testing-library/react-native";
import { AccessibilityInfo, Alert, TextInput } from "react-native";

import { __control } from "../../../src/__mocks__/expo-router.ts";
import { createDraftRuntime, type StoreRuntime } from "../../../src/data/connection.ts";
import type { EntryRow } from "../../../src/data/entry-read.ts";
import * as entryUpdate from "../../../src/data/entry-update.ts";
import * as runtimeAccess from "../../../src/data/runtime-access.ts";
import { createWriteQueue } from "../../../src/data/writer.ts";
import * as autoSnapshotModule from "../../../src/services/backup/auto-snapshot.ts";
import {
	getSnapshotWriterRuntime,
	setSnapshotWriterRuntime,
} from "../../../src/services/backup/writer-runtime.ts";
import { strings } from "../../../src/strings/en.ts";

// The seam double: the read lifecycle rides its recorded call shape.
jest.mock("../../../src/data/entry-read.ts", () => ({
	readEntryRow: jest.fn(async () => null),
}));

import { readEntryRow } from "../../../src/data/entry-read.ts";
import EntryEdit72 from "./edit.tsx";

const mockRead72 = jest.mocked(readEntryRow);

jest.setTimeout(15000);

const SAVE_ORACLE = strings.entryEditSaveAction;
const FIXT_ID = "FIXT-ENTRY-7201";

const BACKUP_SURFACES = [
	strings.settingsBackupStatusTitle,
	strings.settingsBackupFailureReason,
	strings.settingsBackupChooseFolderCta,
] as const;

function row72(overrides: Record<string, unknown> = {}): EntryRow {
	return {
		id: FIXT_ID,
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

function seedStoreRuntime72(options: { metaGet?: () => Promise<string | null> } = {}): {
	statements: Array<{ sql: string; params: unknown[] }>;
	/** THE store FIFO the edit runtime and the snapshot adapter both ride (remediation wave 1). */
	writeQueue: ReturnType<typeof createWriteQueue>;
} {
	const statements: Array<{ sql: string; params: unknown[] }> = [];
	const database = {
		async getAllAsync(): Promise<readonly unknown[]> {
			return [];
		},
		async runAsync(sql: string, params: readonly unknown[]): Promise<unknown> {
			statements.push({ sql, params: [...params] });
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
	const meta = options.metaGet ? { get: options.metaGet, set: async () => undefined } : {};
	runtimeAccess.setStoreRuntime({
		database,
		meta,
		writeQueue,
		draft,
	} as unknown as StoreRuntime);
	return { statements, writeQueue };
}

async function flushRead(): Promise<void> {
	await act(async () => {
		await Promise.resolve();
		await Promise.resolve();
		await Promise.resolve();
	});
}

function notesNode(): { props: { multiline?: boolean; value?: string } } {
	const nodes = screen.UNSAFE_queryAllByType(TextInput as never) as unknown as Array<{
		props: { multiline?: boolean };
	}>;
	const notes = nodes.find((node) => node.props.multiline === true);
	if (!notes) throw new Error("7.2 render harness: the notes field is missing");
	return notes as { props: { multiline?: boolean; value?: string } };
}

beforeEach(() => {
	mockRead72.mockReset();
	mockRead72.mockImplementation(async () => null);
	__control.reset();
});

afterEach(() => {
	jest.restoreAllMocks();
	__control.reset();
	runtimeAccess.setStoreRuntime(null);
	setSnapshotWriterRuntime(null);
	mockRead72.mockReset();
	mockRead72.mockImplementation(async () => null);
});

describe("Story 7.2 edit composition-root wiring + render silence (7.2-COMP-001, edit half)", () => {
	test("7.2-COMP-001 W01-2 [P0] the edit root is the 4.8 hook's FIRST consumer: createEditUpdateRuntime receives the real-save hook (the enqueue adapter) and the hook contract itself is not altered — RED: the hook is not wired yet", async () => {
		const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
		const factory = jest.spyOn(entryUpdate, "createEditUpdateRuntime");
		const harness = seedStoreRuntime72();
		mockRead72.mockResolvedValue(row72({ name_override: "The Last Pour" }));
		__control.setParams({ id: FIXT_ID });
		render(<EntryEdit72 />);
		await flushRead();
		// Green prelude: the composition effect builds the update runtime over THE
		// store runtime (the 4.8 wiring point, unchanged).
		expect(factory).toHaveBeenCalledTimes(1);
		// Green prelude: the save path is untouched — a committed real save still
		// writes the UPDATE and exits to the re-rendered Detail.
		const notes = screen.getByLabelText(strings.entryDetailNotesLabel);
		const user = userEvent.setup();
		await user.clear(notes);
		await user.type(notes, "Committed correction");
		const save = screen.getAllByLabelText(SAVE_ORACLE)[0]!;
		await user.press(save as never);
		await act(async () => {
			await Promise.resolve();
			await Promise.resolve();
		});
		expect(harness.statements.some((statement) => /^UPDATE "entries"/.test(statement.sql))).toBe(
			true,
		);
		expect(__control.calls).toContainEqual({ method: "back", args: [] });
		// RED: the recorded factory options carry no onRealSave — the 4.8 seam's
		// first consumer does not exist yet.
		const options = factory.mock.calls[0]?.[0] as Record<string, unknown> | undefined;
		expect(options).toBeTruthy();
		expect(typeof options?.onRealSave).toBe("function");
		expect(alertSpy).not.toHaveBeenCalled();
	});

	test("7.2-COMP-001 W01-3 [P1] zero-UI census on the edit screen: backup adds ZERO rendered surfaces, ZERO announcements on save, no dialog (census arm riding DEV; never a red receipt)", async () => {
		const announce = jest
			.spyOn(AccessibilityInfo, "announceForAccessibility")
			.mockClear()
			.mockImplementation(() => {});
		const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
		seedStoreRuntime72();
		mockRead72.mockResolvedValue(row72());
		__control.setParams({ id: FIXT_ID });
		render(<EntryEdit72 />);
		await flushRead();
		const notes = screen.getByLabelText(strings.entryDetailNotesLabel);
		const user = userEvent.setup();
		await user.clear(notes);
		await user.type(notes, "Edited note");
		await user.press(screen.getAllByLabelText(SAVE_ORACLE)[0] as never);
		await act(async () => {
			await Promise.resolve();
			await Promise.resolve();
		});
		for (const surface of BACKUP_SURFACES) {
			expect(screen.queryByText(surface)).toBeNull();
		}
		expect(announce).not.toHaveBeenCalled();
		expect(alertSpy).not.toHaveBeenCalled();
	});

	test("7.2-COMP-001 W01-4 [P1] save outcomes are unchanged with an UNREADABLE backup seam (meta read failure at the event): the committed edit save still writes the UPDATE and exits to the re-rendered Detail (regression arm riding DEV)", async () => {
		const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
		const harness = seedStoreRuntime72({
			metaGet: async () => {
				throw new Error("7.2 render harness: meta read failure");
			},
		});
		mockRead72.mockResolvedValue(row72());
		__control.setParams({ id: FIXT_ID });
		render(<EntryEdit72 />);
		await flushRead();
		const notes = screen.getByLabelText(strings.entryDetailNotesLabel);
		const user = userEvent.setup();
		await user.clear(notes);
		await user.type(notes, "Edited note");
		await user.press(screen.getAllByLabelText(SAVE_ORACLE)[0] as never);
		await act(async () => {
			await Promise.resolve();
			await Promise.resolve();
		});
		expect(harness.statements.some((statement) => /^UPDATE "entries"/.test(statement.sql))).toBe(
			true,
		);
		expect(__control.calls).toContainEqual({ method: "back", args: [] });
		for (const surface of BACKUP_SURFACES) {
			expect(screen.queryByText(surface)).toBeNull();
		}
		expect(alertSpy).not.toHaveBeenCalled();
	});

	test("7.2-COMP-001 W01-8 [P1] REMEDIATION WAVE 1 (review finding g01-6-wiring-factory-scan-gap, the edit-side sibling of the W01-5 class) — root-level enqueuer building rides the seeded singletons: mounting with a seeded StoreRuntime builds the enqueue adapter over THE store FIFO (writeQueue) — the same instance the edit runtime rides — and the snapshot-writer singleton identity is stable across the remount", async () => {
		setSnapshotWriterRuntime(null);
		const before = getSnapshotWriterRuntime();
		const factory = jest.spyOn(autoSnapshotModule, "createAutoSnapshotEnqueuer");
		const harness = seedStoreRuntime72();
		const first = render(<EntryEdit72 />);
		await act(async () => {});
		expect(factory).toHaveBeenCalledTimes(1);
		const options = factory.mock.calls[0]?.[0] as Record<string, unknown> | undefined;
		expect(options).toBeTruthy();
		expect(options?.writeQueue).toBe(harness.writeQueue);
		expect(getSnapshotWriterRuntime()).toBe(before);
		first.unmount();
		const second = render(<EntryEdit72 />);
		await act(async () => {});
		expect(factory).toHaveBeenCalledTimes(2);
		const options2 = factory.mock.calls[1]?.[0] as Record<string, unknown> | undefined;
		expect(options2?.writeQueue).toBe(harness.writeQueue);
		expect(getSnapshotWriterRuntime()).toBe(before);
		second.unmount();
	});
});
