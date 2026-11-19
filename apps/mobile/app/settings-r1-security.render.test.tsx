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
