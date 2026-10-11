// Story 7.2 ATDD scaffold — 7.2-COMP-001, capture half. W01-1 is a BINDING RED
// (the interleave contract): the capture composition root does not yet pass the
// real-save hook (the enqueue adapter) into `createEntrySaveRuntime`, so the arm
// fails BEHAVIORALLY on the factory's recorded options (expected a function,
// received undefined) — never an import/compile/skip failure. W01-3…W01-6 are
// zero-UI/regression census arms riding DEV (never carried as red receipts): the
// save outcomes stay byte-green with any backup health, backup adds zero
// rendered surfaces, remounts re-consume THE process-level singletons, and
// nothing nags or records (FR-42/FR-43; zero telemetry). The edit half lives in
// `apps/mobile/app/entry/[id]/real-save-wiring.render.test.tsx`.

import { afterEach, describe, expect, jest, test } from "@jest/globals";
import { act, render, screen, userEvent } from "@testing-library/react-native";
import { AccessibilityInfo, Alert, Animated } from "react-native";

import { __control } from "../../src/__mocks__/expo-router.ts";
import { createDraftRuntime, type StoreRuntime } from "../../src/data/connection.ts";
import * as entryWrite from "../../src/data/entry-write.ts";
import * as keyModule from "../../src/data/key.ts";
import * as runtimeAccess from "../../src/data/runtime-access.ts";
import { createWriteQueue } from "../../src/data/writer.ts";
import * as autoSnapshotModule from "../../src/services/backup/auto-snapshot.ts";
import {
	getSnapshotWriterRuntime,
	setSnapshotWriterRuntime,
} from "../../src/services/backup/writer-runtime.ts";
import { strings } from "../../src/strings/en.ts";
import LogNew from "./new.tsx";

jest.setTimeout(15000);

const copy = strings;
const srLabel = (verdict: string) => `Save entry as ${verdict}`;

const BACKUP_SURFACES = [
	copy.settingsBackupStatusTitle,
	copy.settingsBackupFailureReason,
	copy.settingsBackupChooseFolderCta,
] as const;

function spySpring(autoSettle: boolean) {
	const spy = jest.spyOn(Animated, "spring");
	spy.mockImplementation(((value: unknown, config: unknown) => {
		void value;
		void config;
		return {
			start: (callback?: (result: { finished: boolean }) => void) => {
				if (autoSettle) callback?.({ finished: true });
			},
		};
	}) as unknown as typeof Animated.spring);
	return spy;
}

function pinReduceMotion(enabled: boolean) {
	return jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(enabled);
}

function seedRuntime(options: { metaGet?: () => Promise<string | null> } = {}): {
	statements: Array<{ sql: string; params: unknown[] }>;
	/** THE store FIFO the save runtime and the snapshot adapter both ride (remediation wave 1). */
	writeQueue: ReturnType<typeof createWriteQueue>;
} {
	const statements: Array<{ sql: string; params: unknown[] }> = [];
	const database = {
		async getAllAsync(): Promise<readonly unknown[]> {
			return [];
		},
		async runAsync(sql: string, params: unknown): Promise<unknown> {
			statements.push({ sql, params: [...(params as unknown[])] });
			return {};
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

const navCalls = () =>
	__control.calls.filter((call) => ["push", "navigate", "replace", "back"].includes(call.method));

afterEach(() => {
	jest.restoreAllMocks();
	__control.reset();
	runtimeAccess.setStoreRuntime(null);
	setSnapshotWriterRuntime(null);
});

describe("Story 7.2 capture composition-root wiring + render silence (7.2-COMP-001, capture half)", () => {
	test("7.2-COMP-001 W01-1 [P0] the capture root passes the real-save hook (the enqueue adapter) into createEntrySaveRuntime, and the save promise stays byte-unchanged — never awaits backup — RED: the hook is not wired yet", async () => {
		const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
		spySpring(true);
		pinReduceMotion(false);
		jest
			.spyOn(keyModule, "mintEntryUuidAsync")
			.mockResolvedValue("00000000-0000-4000-8000-000000000001");
		const harness = seedRuntime();
		const factory = jest.spyOn(entryWrite, "createEntrySaveRuntime");
		render(<LogNew />);
		await act(async () => {});
		// Green prelude: the composition effect builds the save runtime over THE
		// store runtime (the 3.9 wiring point, unchanged).
		expect(factory).toHaveBeenCalledTimes(1);
		// Green prelude: the save path is untouched — the verdict tap still saves
		// locally (INSERT lands, morph settles, catalog navigation fires).
		const user = userEvent.setup();
		await user.press(screen.getByLabelText(srLabel("Liked")));
		await act(async () => {});
		expect(
			harness.statements.some((statement) => /^INSERT INTO "entries"/.test(statement.sql)),
		).toBe(true);
		const nav = navCalls().filter((call) => call.method !== "back");
		expect(nav.length).toBeGreaterThanOrEqual(1);
		expect(String(nav[0]?.args[0])).toContain("catalog");
		// RED: the recorded factory options carry no onRealSave — the capture root
		// does not yet hand the save event to the enqueue adapter.
		const options = factory.mock.calls[0]?.[0] as Record<string, unknown> | undefined;
		expect(options).toBeTruthy();
		expect(typeof options?.onRealSave).toBe("function");
		expect(alertSpy).not.toHaveBeenCalled();
	});

	test("7.2-COMP-001 W01-3 [P1] zero-UI census: backup activity adds ZERO rendered surfaces and ZERO announcements to the capture screen — no status row, no error arm, no spinner for backup (census arm riding DEV; never a red receipt)", async () => {
		const announce = jest
			.spyOn(AccessibilityInfo, "announceForAccessibility")
			.mockClear()
			.mockImplementation(() => {});
		spySpring(true);
		pinReduceMotion(false);
		seedRuntime();
		render(<LogNew />);
		await act(async () => {});
		const user = userEvent.setup();
		await user.press(screen.getByLabelText(srLabel("Liked")));
		await act(async () => {});
		for (const surface of BACKUP_SURFACES) {
			expect(screen.queryByText(surface)).toBeNull();
		}
		const backupAnnouncements = announce.mock.calls.filter((call) =>
			BACKUP_SURFACES.some((surface) => surface === String(call[0])),
		);
		expect(backupAnnouncements).toHaveLength(0);
	});

	test("7.2-COMP-001 W01-4 [P1] save outcomes are unchanged with an UNREADABLE backup seam (meta read failure at the event): the verdict tap still saves locally with zero backup surfaces and no dialog (regression arm riding DEV)", async () => {
		const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
		spySpring(true);
		pinReduceMotion(false);
		jest
			.spyOn(keyModule, "mintEntryUuidAsync")
			.mockResolvedValue("00000000-0000-4000-8000-000000000002");
		const harness = seedRuntime({
			metaGet: async () => {
				throw new Error("7.2 render harness: meta read failure");
			},
		});
		render(<LogNew />);
		await act(async () => {});
		const user = userEvent.setup();
		await user.press(screen.getByLabelText(srLabel("Loved")));
		await act(async () => {});
		expect(
			harness.statements.some((statement) => /^INSERT INTO "entries"/.test(statement.sql)),
		).toBe(true);
		const nav = navCalls().filter((call) => call.method !== "back");
		expect(nav.length).toBeGreaterThanOrEqual(1);
		expect(String(nav[0]?.args[0])).toContain("catalog");
		for (const surface of BACKUP_SURFACES) {
			expect(screen.queryByText(surface)).toBeNull();
		}
		expect(alertSpy).not.toHaveBeenCalled();
	});

	test("7.2-COMP-001 W01-5 [P1] remounts re-consume THE process-level singletons: two mounts of the capture root leave the snapshot-writer singleton intact — cleanup never tears it down, setSnapshotWriterRuntime(null) is the only lane reset", async () => {
		setSnapshotWriterRuntime(null);
		const before = getSnapshotWriterRuntime();
		const first = render(<LogNew />);
		await act(async () => {});
		first.unmount();
		const second = render(<LogNew />);
		await act(async () => {});
		second.unmount();
		expect(getSnapshotWriterRuntime()).toBe(before);
	});

	test("7.2-COMP-001 W01-6 [P1] zero telemetry / no nag: no prompt surface, no dialog, no proactive redirect — the save hook is FR-42 automation, never a nag (registry pin rides 7.2-STAT-001) (census arm riding DEV)", async () => {
		const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
		const announce = jest
			.spyOn(AccessibilityInfo, "announceForAccessibility")
			.mockClear()
			.mockImplementation(() => {});
		spySpring(true);
		pinReduceMotion(false);
		seedRuntime();
		render(<LogNew />);
		await act(async () => {});
		const user = userEvent.setup();
		await user.press(screen.getByLabelText(srLabel("Liked")));
		await act(async () => {});
		expect(alertSpy).not.toHaveBeenCalled();
		for (const surface of BACKUP_SURFACES) {
			expect(screen.queryByText(surface)).toBeNull();
		}
		const backupAnnouncements = announce.mock.calls.filter((call) =>
			BACKUP_SURFACES.some((surface) => surface === String(call[0])),
		);
		expect(backupAnnouncements).toHaveLength(0);
		const pushes = navCalls().filter((call) => call.method !== "back");
		for (const push of pushes) {
			expect(String(push.args[0])).not.toContain("settings");
		}
	});

	test("7.2-COMP-001 W01-7 [P1] REMEDIATION WAVE 1 (review finding g01-6-wiring-factory-scan-gap) — root-level enqueuer building rides the seeded singletons: mounting with a seeded StoreRuntime builds the enqueue adapter over THE store FIFO (writeQueue) — the same instance the save runtime rides — and the snapshot-writer singleton identity is stable across the remount (the W01-5 arm class strengthened: a seeded runtime, an enqueuer-building mount, and a singleton re-assertion)", async () => {
		setSnapshotWriterRuntime(null);
		const before = getSnapshotWriterRuntime();
		const factory = jest.spyOn(autoSnapshotModule, "createAutoSnapshotEnqueuer");
		const harness = seedRuntime();
		const first = render(<LogNew />);
		await act(async () => {});
		// The composition root BUILDS the enqueuer at mount (root-level
		// enqueuer building — not just cleanup-does-not-tear-down).
		expect(factory).toHaveBeenCalledTimes(1);
		const options = factory.mock.calls[0]?.[0] as Record<string, unknown> | undefined;
		expect(options).toBeTruthy();
		expect(options?.writeQueue).toBe(harness.writeQueue);
		expect(getSnapshotWriterRuntime()).toBe(before);
		first.unmount();
		// The remounted root builds its own enqueuer over the SAME store FIFO
		// and re-consumes THE same snapshot-writer singleton.
		const second = render(<LogNew />);
		await act(async () => {});
		expect(factory).toHaveBeenCalledTimes(2);
		const options2 = factory.mock.calls[1]?.[0] as Record<string, unknown> | undefined;
		expect(options2?.writeQueue).toBe(harness.writeQueue);
		expect(getSnapshotWriterRuntime()).toBe(before);
		second.unmount();
	});
});
