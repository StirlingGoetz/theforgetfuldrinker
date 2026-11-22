import { afterEach, describe, expect, jest, test } from "@jest/globals";

declare const r11JestInitializationBarrier: unique symbol;

import assert from "node:assert/strict";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { AccessibilityInfo, Platform } from "react-native";
import { createDraftRuntime, type StoreRuntime } from "../src/data/connection.ts";
import { setStoreRuntime } from "../src/data/runtime-access.ts";
import {
	R1_F,
	R1_REFERENCE,
	R1_T,
	R1_TIMES,
	r1Bytes,
} from "../src/services/backup/r1-atdd-fixtures.ts";
import { makeR1MatrixSaf } from "../src/services/backup/r1-matrix-native.test-helper.ts";
import { createR1Sqlite } from "../src/services/backup/r1-sqlite.test-helper.ts";
import {
	getSnapshotWriterRuntime,
	setSnapshotWriterRuntime,
} from "../src/services/backup/writer-runtime.ts";
import { strings } from "../src/strings/en.ts";

// Independent picker oracle: platform.ts derives the decoded URI leaf.
// R1_REFERENCE.uri ends in /tree/backup-fixture; its fixture-only displayName is not a native grant result.
const PICKER_EXPECTED_LABEL = "backup-fixture";
const mockSaf = makeR1MatrixSaf([]);
const mockPicker = jest.fn(async () => ({ granted: true, directoryUri: R1_REFERENCE.uri }));
jest.mock("expo-file-system", () => ({
	Directory: mockSaf.NativeDirectory,
	File: mockSaf.NativeFile,
}));
jest.mock("expo-file-system/legacy", () => ({
	StorageAccessFramework: { requestDirectoryPermissionsAsync: mockPicker },
}));
jest.mock("expo", () => ({
	requireNativeModule: (name: string) => {
		if (name !== "Project015BackupTree") throw new Error("unexpected native module");
		return {
			listChildrenStrict: async (grant: string) => ({
				grant,
				children: new mockSaf.NativeDirectory(grant).list().map((h) => ({
					documentId: decodeURIComponent(h.uri.split("/document/")[1]!),
					name: mockSaf.documents.get(h.uri)!.name,
					uri: h.uri,
					kind: h instanceof mockSaf.NativeDirectory ? "directory" : "file",
					mimeType: mockSaf.documents.get(h.uri)!.mime,
				})),
			}),
		};
	},
}));

const pending: Promise<unknown>[] = [];
let store: ReturnType<typeof createR1Sqlite> | null = null;
const timers = new Set<ReturnType<typeof setTimeout>>();
afterEach(async () => {
	cleanup();
	mockSaf.setUnavailable(false);
	mockSaf.reopen();
	mockSaf.setReadGate(null);
	try {
		await Promise.allSettled(pending.splice(0));
	} finally {
		for (const timer of timers) clearTimeout(timer);
		timers.clear();
		mockSaf.destroy();
		setStoreRuntime(null);
		setSnapshotWriterRuntime(null);
		if (store) await store.destroy();
		store = null;
		jest.restoreAllMocks();
		mockPicker.mockClear();
		assert.equal(mockSaf.snapshot().length, 0, "CLEANUP: Settings provider not destroyed");
	}
});

describe("R1 run11 actual Settings action and confirmed status", () => {
	test("R1-R11-S-PREFIX-STATUS / own Q speaks once, interrupted B and recovery stay silent", async () => {
		store = createR1Sqlite();
		store.seed("A");
		await store.meta.set("milestone_backup_suggestion_dismissed", "1");
		jest.replaceProperty(Platform, "OS", "android");
		let iso = R1_TIMES.A;
		jest.spyOn(Date.prototype, "toISOString").mockImplementation(() => iso);
		const spoken = jest
			.spyOn(AccessibilityInfo, "announceForAccessibility")
			.mockImplementation(() => undefined);
		const draft = createDraftRuntime({
			database: store.database,
			writeQueue: store.writeQueue,
			setTimer: (fn, ms) => {
				const timer = setTimeout(fn, ms);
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
			writeQueue: store.writeQueue,
			meta: store.meta,
			draft,
		} as unknown as StoreRuntime);
		const core = getSnapshotWriterRuntime();
		const enqueue = core.enqueue.bind(core);
		const portsRef: { current: Parameters<typeof enqueue>[0] | null } = { current: null };
		jest.spyOn(core, "enqueue").mockImplementation((ports, request) => {
			portsRef.current = ports;
			const result = enqueue(ports, request);
			pending.push(result);
			return result;
		});
		const Settings = require("./settings.tsx").default as typeof import("./settings.tsx").default;
		render(<Settings />);
		fireEvent.press(screen.getByRole("button", { name: strings.settingsBackupChooseFolderCta }));
		await waitFor(() => expect(pending.length).toBe(1));
		await act(async () => {
			await pending[0];
		});
		await waitFor(() => expect(screen.getByText("Last backup: today, 01:00")).toBeTruthy());
		await waitFor(() => expect(spoken).toHaveBeenCalledTimes(1));
		assert.equal(mockSaf.snapshot().find((d) => d.name === R1_F)?.bytes, r1Bytes("A"));
		spoken.mockClear();
		// Fresh record inputs for the actual writer; provider/J/K/C are never repaired by fixtures.
		store.db.exec("DELETE FROM entries");
		store.seed("B");
		iso = R1_TIMES.B;
		const expected = Object.freeze({ A: r1Bytes("A"), B: r1Bytes("B") });
		mockSaf.arm({ op: "write", name: R1_T, variant: "close-then-throw" });
		mockSaf.onWriteFailure(() => mockSaf.setUnavailable(true));
		assert.ok(portsRef.current);
		const ordinary = { ...portsRef.current };
		delete (ordinary as Record<string, unknown>).selectedFolderContinuation;
		await act(async () => {
			const result = enqueue(ordinary, { folderReference: null });
			pending.push(result);
			assert.equal((await result).status, "failed");
		});
		assert.equal(mockSaf.faultHits(), 1);
		assert.equal(
			screen.getByText("Last backup: today, 01:00").props.children,
			"Last backup: today, 01:00",
		);
		assert.equal(spoken.mock.calls.length, 0);
		mockSaf.setUnavailable(false);
		mockSaf.reopen();
		mockSaf.onWriteFailure(null);
		store.db.exec("DELETE FROM entries");
		store.seed("C");
		iso = R1_TIMES.C;
		fireEvent.press(screen.getByRole("button", { name: strings.settingsBackupChangeFolderLabel }));
		await waitFor(() => expect(pending.length).toBe(3));
		await act(async () => {
			await pending[2];
		});
		await waitFor(() => expect(screen.getByText("Last backup: today, 03:00")).toBeTruthy());
		await waitFor(() => expect(spoken).toHaveBeenCalledTimes(1), { timeout: 6000 });
		assert.equal(
			spoken.mock.calls[0]![0],
			`Backed up. Last backup today, 03:00. Folder: ${PICKER_EXPECTED_LABEL}`,
		);
		assert.equal(
			screen.getByText(`Folder: ${PICKER_EXPECTED_LABEL}`).props.children,
			`Folder: ${PICKER_EXPECTED_LABEL}`,
		);
		assert.deepEqual(portsRef.current?.selectedFolderContinuation, {
			kind: "selected-folder",
			reference: { ...R1_REFERENCE, displayName: PICKER_EXPECTED_LABEL },
		});
		assert.equal(
			mockPicker.mock.calls.length,
			2,
			"A action then explicit exact-same-grant Q action",
		);
		assert.equal(mockSaf.snapshot().find((d) => d.name === R1_F)?.bytes, r1Bytes("C"));
		for (const member of ["A", "B"] as const)
			assert.ok(
				mockSaf.snapshot().some((d) => d.bytes === expected[member]),
				`Settings Q lost original ${member}`,
			);
	});
});
