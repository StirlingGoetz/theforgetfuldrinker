import { afterEach, beforeEach, describe, expect, jest, test } from "@jest/globals";

declare const r1JestInitializationBarrier: unique symbol;

import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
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
import { validateSnapshotFile } from "../src/services/backup/restore-decisions.ts";
import {
	getSnapshotWriterRuntime,
	setSnapshotWriterRuntime,
} from "../src/services/backup/writer-runtime.ts";
import { strings } from "../src/strings/en.ts";

const mockSaf = makeR1MatrixSaf([]);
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

// These paths keep the real Settings flows/writer/bookkeeping/Android adapter.
// Only the OS provider and clock are controlled; the utterance is expected independently.
async function announcementPath(operation: "setup" | "change") {
	let iso = operation === "change" ? R1_TIMES.A : R1_TIMES.B;
	jest.spyOn(Date.prototype, "toISOString").mockImplementation(() => iso);
	const announce = jest
		.spyOn(AccessibilityInfo, "announceForAccessibility")
		.mockImplementation(() => undefined);
	const view = page();
	await act(async () => {});
	expect(announce).not.toHaveBeenCalled();
	if (operation === "change") {
		await act(async () => {
			fireEvent.press(screen.getByRole("button", { name: strings.settingsBackupChooseFolderCta }));
		});
		expect(await screen.findByText(strings.settingsBackupStatusTitle)).toBeTruthy();
		expect(await store.meta.get("backup_last_timestamp")).toBe(R1_TIMES.A);
		announce.mockClear();
		iso = R1_TIMES.B;
		mockGrant = {
			granted: true,
			directoryUri: "content://r1.synthetic.documents/tree/TruthfulNewBackups",
		};
	}
	const oldDocuments = mockSaf.snapshot();
	const oldLedger = store.db
		.prepare("SELECT key, value FROM meta WHERE key LIKE 'backup_replacement_journal:%'")
		.all();
	const priorSettings = await Promise.all(
		["backup_folder_reference", "backup_auto_configured", "backup_last_timestamp"].map((key) =>
			store.meta.get(key),
		),
	);
	const press = () =>
		fireEvent.press(
			screen.getByRole("button", {
				name:
					operation === "setup"
						? strings.settingsBackupChooseFolderCta
						: strings.settingsBackupChangeFolderLabel,
			}),
		);
	return { view, announce, oldDocuments, oldLedger, priorSettings, press };
}

describe("R1 actual-adapter Settings committed announcement proofs", () => {
	for (const operation of ["setup", "change"] as const) {
		test(`R1-AX0${operation === "setup" ? 1 : 2}-actual-${operation}-announcement: one exact committed folder/time status`, async () => {
			const path = await announcementPath(operation);
			await act(async () => {
				path.press();
			});
			const name = operation === "setup" ? "backup-fixture" : "TruthfulNewBackups";
			expect(await screen.findByText(`Folder: ${name}`)).toBeTruthy();
			await waitFor(
				() =>
					expect(path.announce.mock.calls).toEqual([
						[`Backed up. Last backup today, 02:00. Folder: ${name}`],
					]),
				{ timeout: 5000 },
			);
			const raw = await store.meta.get("backup_folder_reference");
			expect(raw).not.toBeNull();
			const reference = JSON.parse(raw!);
			expect(reference.displayName).toBe(name);
			expect(await store.meta.get("backup_auto_configured")).toBe("1");
			expect(await store.meta.get("backup_last_timestamp")).toBe(R1_TIMES.B);
			const final = mockSaf
				.snapshot()
				.find((doc) => doc.name === R1_F && doc.uri.startsWith(`${reference.uri}/document/`));
			expect(final).toBeDefined();
			expect(validateSnapshotFile(final!.bytes).ok).toBe(true);
			expect(JSON.parse(final!.bytes).exportedAt).toBe(R1_TIMES.B);
			expect((await pending.at(-1)) as { status: string }).toMatchObject({ status: "committed" });
			for (const doc of path.oldDocuments) expect(mockSaf.documents.get(doc.uri)).toEqual(doc);
			for (const row of path.oldLedger)
				expect(
					store.db
						.prepare("SELECT key, value FROM meta WHERE key = ?")
						.get((row as { key: string }).key),
				).toEqual(row);
		}, 10000);
		for (const outcome of ["cancel", "failure"] as const) {
			test(`R1-AX0${outcome === "cancel" ? 3 : 4}-${outcome}-no-success/${operation}: actual adapter preserves committed truth`, async () => {
				const path = await announcementPath(operation);
				if (outcome === "cancel") mockGrant = { granted: false };
				else
					mockSaf.arm({
						op: "create",
						name: "forgetfuldrinker-backup.tmp.json",
						variant: "reject-before",
					});
				await act(async () => {
					path.press();
				});
				if (outcome === "failure")
					expect(await screen.findByText(strings.settingsBackupFailureReason)).toBeTruthy();
				expect(path.announce).not.toHaveBeenCalled();
				expect(
					await Promise.all(
						["backup_folder_reference", "backup_auto_configured", "backup_last_timestamp"].map(
							(key) => store.meta.get(key),
						),
					),
				).toEqual(path.priorSettings);
				expect(mockSaf.snapshot()).toEqual(path.oldDocuments);
				for (const row of path.oldLedger)
					expect(
						store.db
							.prepare("SELECT key, value FROM meta WHERE key = ?")
							.get((row as { key: string }).key),
					).toEqual(row);
			});
		}
		test(`R1-AX05-late-completion-no-success/${operation}: real committed engine cannot announce into an unmounted page`, async () => {
			const React = require("react") as typeof import("react");
			const useState = React.useState;
			let unmounted = false;
			let mountedUpdates = 0;
			const lateDisplayUpdates: unknown[] = [];
			const stateSpy = jest.spyOn(React, "useState").mockImplementation(((initial: unknown) => {
				const [state, setState] = useState(initial);
				const observe: typeof setState = (update) => {
					if (unmounted) lateDisplayUpdates.push(update);
					else mountedUpdates++;
					setState(update);
				};
				return [state, observe] as [typeof state, typeof observe];
			}) as typeof React.useState);
			const path = await announcementPath(operation);
			const entered = r1Deferred<void>();
			const released = r1Deferred<void>();
			const scheduled = jest.spyOn(globalThis, "setTimeout");
			mockSaf.setReadGate({ name: R1_PROOF, entered, released });
			try {
				await act(async () => {
					path.press();
					await entered.promise;
				});
				expect(mountedUpdates).toBeGreaterThan(0);
				await path.view.unmountAsync();
				unmounted = true;
				await act(async () => {
					released.resolve();
					await Promise.allSettled([...pending]);
				});
				expect((await pending.at(-1)) as { status: string }).toMatchObject({ status: "committed" });
				expect(await store.meta.get("backup_last_timestamp")).toBe(R1_TIMES.B);
				expect(path.announce).not.toHaveBeenCalled();
				expect(lateDisplayUpdates).toEqual([]);
			} finally {
				released.resolve();
				mockSaf.setReadGate(null);
				await Promise.allSettled([...pending]);
				for (const result of scheduled.mock.results)
					if (result.type === "return") clearTimeout(result.value);
				scheduled.mockRestore();
				stateSpy.mockRestore();
			}
		});
	}
});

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
