import { afterEach, beforeEach, describe, expect, jest, test } from "@jest/globals";

declare const run9JestInitializationBarrier: unique symbol;

import { act, cleanup, fireEvent, render, screen } from "@testing-library/react-native";
import { AccessibilityInfo, Platform } from "react-native";
import { createDraftRuntime, type StoreRuntime } from "../src/data/connection.ts";
import { setStoreRuntime } from "../src/data/runtime-access.ts";
import {
	R1_F,
	R1_PROOF,
	R1_REFERENCE,
	R1_TIMES,
	r1Deferred,
} from "../src/services/backup/r1-atdd-fixtures.ts";
import { makeR1MatrixSaf } from "../src/services/backup/r1-matrix-native.test-helper.ts";
import { createR1Sqlite } from "../src/services/backup/r1-sqlite.test-helper.ts";
import {
	getSnapshotWriterRuntime,
	setSnapshotWriterRuntime,
} from "../src/services/backup/writer-runtime.ts";
import { strings } from "../src/strings/en.ts";

const mockSaf = makeR1MatrixSaf([]);
const mockPicker = jest.fn<() => Promise<{ granted: boolean; directoryUri?: string }>>();
jest.mock("expo-file-system", () => ({
	Directory: mockSaf.NativeDirectory,
	File: mockSaf.NativeFile,
}));
jest.mock("expo-file-system/legacy", () => ({
	StorageAccessFramework: { requestDirectoryPermissionsAsync: mockPicker },
}));
let store: ReturnType<typeof createR1Sqlite>;
let iso: string;
const pending: Promise<unknown>[] = [];
const terminal: Promise<unknown>[] = [];
const releases: (() => void)[] = [];
const owners = new Set<object>();
const timers = new Set<ReturnType<typeof setTimeout>>();
let tracked = new WeakSet<Set<object>>();
let announce: ReturnType<typeof jest.spyOn>;

beforeEach(() => {
	mockSaf.reopen();
	mockSaf.documents.clear();
	mockSaf.events.length = 0;
	tracked = new WeakSet();
	mockPicker.mockReset();
	mockPicker.mockImplementation(async () => ({ granted: true, directoryUri: R1_REFERENCE.uri }));
	jest.replaceProperty(Platform, "OS", "android");
	iso = R1_TIMES.A;
	jest.spyOn(Date.prototype, "toISOString").mockImplementation(() => iso);
	announce = jest
		.spyOn(AccessibilityInfo, "announceForAccessibility")
		.mockImplementation(() => undefined);
	store = createR1Sqlite();
	const core = getSnapshotWriterRuntime();
	const enqueue = core.enqueue.bind(core);
	jest.spyOn(core, "enqueue").mockImplementation((ports, request) => {
		const result = enqueue(ports, request);
		pending.push(result);
		return result;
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
	try {
		cleanup();
		for (const release of releases.splice(0)) release();
		mockSaf.setReadGate(null);
		await act(async () => {
			await Promise.allSettled(terminal.splice(0));
			await Promise.allSettled(pending.splice(0));
		});
		expect(owners.size).toBe(0);
	} finally {
		mockSaf.destroy();
		for (const timer of timers) clearTimeout(timer);
		timers.clear();
		setStoreRuntime(null);
		setSnapshotWriterRuntime(null);
		try {
			await store.destroy();
		} finally {
			owners.clear();
			terminal.length = 0;
			pending.length = 0;
			jest.restoreAllMocks();
		}
	}
});
function page() {
	const React = require("react") as typeof import("react");
	const useRef = React.useRef;
	const spy = jest.spyOn(React, "useRef").mockImplementation(((initial: unknown) => {
		const ref = useRef(initial);
		if (initial instanceof Set && ref.current instanceof Set && !tracked.has(ref.current)) {
			const tokens = ref.current as Set<object>;
			tracked.add(tokens);
			const add = tokens.add.bind(tokens);
			const remove = tokens.delete.bind(tokens);
			const receipts = new Map<object, ReturnType<typeof r1Deferred<void>>>();
			tokens.add = (token) => {
				const done = r1Deferred<void>();
				owners.add(token);
				receipts.set(token, done);
				terminal.push(done.promise);
				return add(token);
			};
			tokens.delete = (token) => {
				const result = remove(token);
				owners.delete(token);
				receipts.get(token)?.resolve();
				receipts.delete(token);
				return result;
			};
		}
		return ref;
	}) as typeof React.useRef);
	try {
		const Settings = (require("./settings.tsx") as typeof import("./settings.tsx")).default;
		return render(<Settings />);
	} finally {
		spy.mockRestore();
	}
}
const press = (name: string) => fireEvent.press(screen.getByRole("button", { name }));
async function configured() {
	const view = page();
	await act(async () => {});
	await act(async () => {
		press(strings.settingsBackupChooseFolderCta);
	});
	expect(await screen.findByText("Folder: backup-fixture")).toBeTruthy();
	await act(async () => {
		await Promise.allSettled([...terminal]);
	});
	expect(await store.meta.get("backup_last_timestamp")).toBe(R1_TIMES.A);
	announce.mockClear();
	iso = R1_TIMES.B;
	return view;
}

describe("R1 run9 composed Settings last-confirmed pair", () => {
	for (const field of ["backup_auto_configured", "backup_last_timestamp"] as const) {
		for (const acknowledgement of ["reject-before", "effect-mismatch", "unavailable"] as const) {
			test(`R1-R9-${field === "backup_auto_configured" ? "C01" : "C02"}/${acknowledgement}/live-and-cold`, async () => {
				const view = await configured();
				const set = store.meta.set.bind(store.meta);
				const get = store.meta.get.bind(store.meta);
				let hits = 0;
				let readback = false;
				jest.spyOn(store.meta, "set").mockImplementation(async (key, value) => {
					if (key !== field) return await set(key, value);
					hits++;
					readback = true;
					if (acknowledgement === "effect-mismatch") await set(key, "run9-unconfirmed-value");
					throw new Error("run9 raw acknowledgement failure");
				});
				jest.spyOn(store.meta, "get").mockImplementation(async (key) => {
					if (key === field && readback) {
						readback = false;
						if (acknowledgement === "unavailable") throw new Error("run9 raw readback unavailable");
						if (acknowledgement === "reject-before") return null;
					}
					return await get(key);
				});
				mockPicker.mockImplementation(async () => ({
					granted: true,
					directoryUri: "content://r1.synthetic.documents/tree/Run9NewFolder",
				}));
				await act(async () => {
					press(strings.settingsBackupChangeFolderLabel);
					await Promise.allSettled([...terminal]);
				});
				expect(hits).toBe(1);
				expect(await get("backup_folder_reference")).toContain("Run9NewFolder");
				expect(
					mockSaf.snapshot().some((d) => d.name === R1_F && d.bytes.includes(R1_TIMES.B)),
				).toBe(true);
				expect(screen.getByText("Folder: backup-fixture")).toBeTruthy();
				expect(screen.getByText(strings.settingsBackupFailureReason)).toBeTruthy();
				expect(announce).not.toHaveBeenCalled();
				await view.unmountAsync();
				page();
				await act(async () => {});
				// Actual partial raw keys are B/tA; cold display must retain independently confirmed A/tA.
				expect(screen.queryByText("Folder: Run9NewFolder")).toBeNull();
				expect(screen.getByText("Folder: backup-fixture")).toBeTruthy();
				expect(announce).not.toHaveBeenCalled();
			});
		}
	}
});

describe("R1 run9 settlement under replacement-mount picker", () => {
	for (const operation of ["setup", "change"] as const)
		for (const outcome of ["cancel", "reject", "early-proof-fail"] as const) {
			test(`R1-R9-U02-U03/${operation}/${outcome}/actual-final-token-release`, async () => {
				const first = operation === "change" ? await configured() : page();
				await act(async () => {});
				const entered = r1Deferred<void>();
				const releaseProof = r1Deferred<void>();
				releases.push(() => releaseProof.resolve());
				mockSaf.setReadGate({ name: R1_PROOF, entered, released: releaseProof });
				mockPicker.mockImplementation(async () => ({
					granted: true,
					directoryUri: "content://r1.synthetic.documents/tree/Run9SettledFolder",
				}));
				await act(async () => {
					press(
						operation === "setup"
							? strings.settingsBackupChooseFolderCta
							: strings.settingsBackupChangeFolderLabel,
					);
					await entered.promise;
				});
				const firstTerminal = terminal.at(-1)!;
				await first.unmountAsync();
				page();
				await act(async () => {});
				const pickerGate = r1Deferred<void>();
				releases.push(() => pickerGate.resolve());
				mockPicker.mockImplementation(async () => {
					await pickerGate.promise;
					if (outcome === "reject") throw new Error("run9 picker rejected");
					return outcome === "cancel"
						? { granted: false }
						: {
								granted: true,
								directoryUri: "content://r1.synthetic.documents/tree/Run9RefusedFolder",
							};
				});
				await act(async () => {
					press(
						operation === "setup"
							? strings.settingsBackupChooseFolderCta
							: strings.settingsBackupChangeFolderLabel,
					);
				});
				expect(owners.size).toBe(2);
				await act(async () => {
					releaseProof.resolve();
					await Promise.allSettled([...pending]);
					await firstTerminal;
				});
				expect(owners.size).toBe(1);
				expect(mockPicker).toHaveBeenCalledTimes(operation === "setup" ? 2 : 3);
				if (outcome === "early-proof-fail")
					mockSaf.arm({ op: "create", name: R1_PROOF, variant: "reject-before" });
				await act(async () => {
					pickerGate.resolve();
					await Promise.allSettled([...terminal]);
					await Promise.allSettled([...pending]);
				});
				expect(owners.size).toBe(0);
				// The first writer really committed while the replacement mount held its own token.
				expect(await store.meta.get("backup_folder_reference")).toContain("Run9SettledFolder");
				expect(screen.queryByText("Folder: Run9SettledFolder")).toBeTruthy();
				expect(announce).not.toHaveBeenCalled();
				expect(getSnapshotWriterRuntime().enqueueCount()).toBe(
					(operation === "setup" ? 1 : 2) + (outcome === "early-proof-fail" ? 1 : 0),
				);
			});
		}
});
