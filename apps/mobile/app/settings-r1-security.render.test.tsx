import { afterEach, beforeEach, describe, expect, jest, test } from "@jest/globals";

declare const r1JestInitializationBarrier: unique symbol;

import { act, cleanup, fireEvent, render, screen } from "@testing-library/react-native";
import { AccessibilityInfo, Platform } from "react-native";
import { createDraftRuntime, type StoreRuntime } from "../src/data/connection.ts";
import { setStoreRuntime } from "../src/data/runtime-access.ts";
import {
	R1_F,
	R1_PROOF,
	R1_REFERENCE,
	r1Deferred,
} from "../src/services/backup/r1-atdd-fixtures.ts";
import { makeR1Saf } from "../src/services/backup/r1-saf-native.test-helper.ts";
import { createR1Sqlite } from "../src/services/backup/r1-sqlite.test-helper.ts";
import { validateSnapshotFile } from "../src/services/backup/restore-decisions.ts";
import {
	getSnapshotWriterRuntime,
	setSnapshotWriterRuntime,
} from "../src/services/backup/writer-runtime.ts";
import { strings } from "../src/strings/en.ts";

const mockSaf = makeR1Saf();
let mockGrant: { granted: false } | { granted: true; directoryUri: string } = {
	granted: true,
	directoryUri: R1_REFERENCE.uri,
};
const mockPicker = jest.fn(async () => mockGrant);
jest.mock("expo-file-system", () => ({
	Directory: mockSaf.NativeDirectory,
	File: mockSaf.NativeFile,
}));
jest.mock("expo-file-system/legacy", () => ({
	StorageAccessFramework: { requestDirectoryPermissionsAsync: mockPicker },
}));

let store: ReturnType<typeof createR1Sqlite>;
const timers = new Set<ReturnType<typeof setTimeout>>();
const pending: Promise<unknown>[] = [];
beforeEach(() => {
	mockSaf.reopen();
	mockSaf.documents.clear();
	mockSaf.events.length = 0;
	mockGrant = { granted: true, directoryUri: R1_REFERENCE.uri };
	mockPicker.mockClear();
	jest.replaceProperty(Platform, "OS", "android");
	jest.clearAllMocks();
	store = createR1Sqlite();
	const core = getSnapshotWriterRuntime();
	const enqueue = core.enqueue.bind(core);
	jest.spyOn(core, "enqueue").mockImplementation((ports, request) => {
		const promise = enqueue(ports, request);
		pending.push(promise);
		return promise;
	});
	const draft = createDraftRuntime({
		database: store.database,
		writeQueue: store.writeQueue,
		setTimer: (job, delay) => {
			const timer = setTimeout(job, delay);
			timers.add(timer);
			return timer;
		},
		clearTimer: (timer) => {
			clearTimeout(timer as ReturnType<typeof setTimeout>);
			timers.delete(timer as ReturnType<typeof setTimeout>);
		},
	});
	setStoreRuntime({
		database: store.database,
		meta: store.meta,
		writeQueue: store.writeQueue,
		draft,
	} as unknown as StoreRuntime);
});
afterEach(async () => {
	cleanup();
	mockSaf.setReadGate(null);
	await Promise.allSettled(pending.splice(0));
	mockSaf.destroy();
	for (const timer of timers) clearTimeout(timer);
	timers.clear();
	setStoreRuntime(null);
	setSnapshotWriterRuntime(null);
	await store.destroy();
	jest.restoreAllMocks();
});

function page() {
	const Settings = (require("./settings.tsx") as typeof import("./settings.tsx")).default;
	return render(<Settings />);
}

describe("R1 Settings composition / real services and actual SAF adapter", () => {
	for (const key of [
		"backup_folder_reference",
		"backup_auto_configured",
		"backup_last_timestamp",
	]) {
		for (const acknowledgement of ["exact", "mismatch", "unavailable"] as const) {
			test(`R1-TIME/setup/${key}/${acknowledgement}: actual Settings acknowledges one durable put`, async () => {
				const keys = ["backup_folder_reference", "backup_auto_configured", "backup_last_timestamp"];
				const calls: string[] = [];
				let awaitingRead = false;
				const get = store.meta.get.bind(store.meta);
				const set = store.meta.set.bind(store.meta);
				jest.spyOn(store.meta, "set").mockImplementation(async (k, value) => {
					if (keys.includes(k)) calls.push(`set:${k}`);
					await set(k, value);
					if (k === key) {
						awaitingRead = true;
						throw new Error("R1-TIME/setup primary put failure");
					}
				});
				jest.spyOn(store.meta, "get").mockImplementation(async (k) => {
					if (keys.includes(k)) calls.push(`get:${k}`);
					if (k === key && awaitingRead) {
						awaitingRead = false;
						if (acknowledgement === "unavailable") throw new Error("secondary read failure");
						if (acknowledgement === "mismatch") return null;
					}
					return await get(k);
				});
				page();
				await act(async () => {
					fireEvent.press(
						screen.getByRole("button", { name: strings.settingsBackupChooseFolderCta }),
					);
				});
				const committed = acknowledgement === "exact";
				expect(
					await screen.findByText(
						committed ? strings.settingsBackupStatusTitle : strings.settingsBackupFailureReason,
					),
				).toBeTruthy();
				const result = (await pending.at(-1)) as { status: string; cause?: string };
				expect(result.status).toBe(committed ? "committed" : "failed");
				if (!committed) expect(result.cause).toBe("R1-TIME/setup primary put failure");
				const writes = calls.filter((c) => c.startsWith("set:"));
				expect(writes).toEqual(
					(committed ? keys : keys.slice(0, keys.indexOf(key) + 1)).map((k) => `set:${k}`),
				);
				const put = calls.indexOf(`set:${key}`);
				expect(calls[put + 1]).toBe(`get:${key}`);
				expect(calls.slice(put + 1).filter((c) => c === `get:${key}`)).toHaveLength(1);
				if (committed) {
					// The actual SAF picker derives its display name from the returned grant URI.
					expect(await get("backup_folder_reference")).toBe(
						JSON.stringify({ ...R1_REFERENCE, displayName: "backup-fixture" }),
					);
					expect(await get("backup_auto_configured")).toBe("1");
					const final = mockSaf.snapshot().find((doc) => doc.name === R1_F)!;
					expect(await get("backup_last_timestamp")).toBe(JSON.parse(final.bytes).exportedAt);
				}
			});
		}
	}
	test("R1-CONSUMERS-01/setup / BI-B06,B20-R1 / R1-AC5: grant→proof→snapshot→State B", async () => {
		const announce = jest
			.spyOn(AccessibilityInfo, "announceForAccessibility")
			.mockImplementation(() => undefined);
		page();
		await act(async () => {
			fireEvent.press(screen.getByRole("button", { name: strings.settingsBackupChooseFolderCta }));
		});
		expect(await screen.findByText(strings.settingsBackupStatusTitle)).toBeTruthy();
		const final = mockSaf.snapshot().find((doc) => doc.name === R1_F);
		expect(final).toBeDefined();
		expect(validateSnapshotFile(final?.bytes ?? "").ok).toBe(true);
		expect(await store.meta.get("backup_auto_configured")).toBe("1");
		expect(announce).toHaveBeenCalledTimes(1);
		expect(
			store.db
				.prepare("SELECT COUNT(*) AS n FROM meta WHERE key LIKE 'backup_replacement_journal:%'")
				.get()?.n,
		).toBe(1);
	});
	for (const outcome of ["cancel", "malformed", "foreign"] as const) {
		test(`R1-CONSUMERS-01/${outcome} / BI-B01,B06 / R1-AC2,AC5: honest State A and owned-file safety`, async () => {
			if (outcome === "cancel") mockGrant = { granted: false };
			if (outcome === "malformed") mockGrant = { granted: true, directoryUri: "" };
			if (outcome === "foreign") mockSaf.seed({ name: R1_F, bytes: "synthetic user original" });
			const before = mockSaf.snapshot();
			const announce = jest
				.spyOn(AccessibilityInfo, "announceForAccessibility")
				.mockImplementation(() => undefined);
			page();
			await act(async () => {
				fireEvent.press(
					screen.getByRole("button", { name: strings.settingsBackupChooseFolderCta }),
				);
			});
			if (outcome !== "cancel")
				expect(await screen.findByText(strings.settingsBackupFailureReason)).toBeTruthy();
			expect(screen.queryByText(strings.settingsBackupStatusTitle)).toBeNull();
			expect(mockSaf.snapshot()).toEqual(before);
			expect(await store.meta.get("backup_last_timestamp")).toBeNull();
			expect(announce).not.toHaveBeenCalled();
		});
	}
	test("R1-CONSUMERS-01/first-setup-partial-final / BI-B06,B11,B15 / R1-AC1,AC5: failure leaves complete staged backup", async () => {
		mockSaf.arm({ op: "write", name: R1_F, variant: "partial-then-throw" });
		page();
		await act(async () => {
			fireEvent.press(screen.getByRole("button", { name: strings.settingsBackupChooseFolderCta }));
		});
		expect(await screen.findByText(strings.settingsBackupFailureReason)).toBeTruthy();
		expect(screen.queryByText(strings.settingsBackupStatusTitle)).toBeNull();
		const staged = mockSaf.createdBytes.find((bytes) => validateSnapshotFile(bytes).ok);
		expect(staged).toBeDefined();
		expect(
			mockSaf.snapshot().some((doc) => doc.bytes === staged && validateSnapshotFile(doc.bytes).ok),
		).toBe(true);
		expect(await store.meta.get("backup_last_timestamp")).toBeNull();
	});
	test("R1-CONSUMERS-03/same-runtime-cross-mount/setup / BI-B19,B20-R1 / R1-AC4,AC5: proof stays under global writer", async () => {
		const entered = r1Deferred<void>();
		const released = r1Deferred<void>();
		mockSaf.setReadGate({ name: R1_PROOF, entered, released });
		const first = page();
		try {
			await act(async () => {
				fireEvent.press(
					screen.getByRole("button", { name: strings.settingsBackupChooseFolderCta }),
				);
				await entered.promise;
			});
			fireEvent.press(screen.getByRole("button", { name: strings.settingsBackupChooseFolderCta }));
			expect(mockPicker).toHaveBeenCalledTimes(1);
			first.unmount();
			page();
			await act(async () => {
				fireEvent.press(
					screen.getByRole("button", { name: strings.settingsBackupChooseFolderCta }),
				);
			});
			expect(screen.queryByText(strings.settingsBackupFailureReason)).toBeNull();
			expect(
				mockSaf.events.filter(
					(event) => event.op === "create" && event.name === R1_PROOF && event.stage === "before",
				),
			).toHaveLength(1);
		} finally {
			await act(async () => {
				released.resolve();
			});
			mockSaf.setReadGate(null);
			await act(async () => {
				await store.writeQueue.enqueue(async () => undefined);
			});
		}
	});
});
