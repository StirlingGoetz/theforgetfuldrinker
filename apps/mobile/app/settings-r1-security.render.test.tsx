import { afterEach, beforeEach, describe, expect, jest, test } from "@jest/globals";

declare const r1JestInitializationBarrier: unique symbol;

import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { AccessibilityInfo, Platform } from "react-native";
import { createDraftRuntime, type StoreRuntime } from "../src/data/connection.ts";
import { setStoreRuntime } from "../src/data/runtime-access.ts";
import * as bookkeepingModule from "../src/services/backup/bookkeeping.ts";
import * as confirmedModule from "../src/services/backup/confirmed-backup.ts";
import type { MetaBookkeepingPort } from "../src/services/backup/ports.ts";
import { saveAcceptedEvidence } from "../src/services/backup/r1-accepted-amendment.test-helper.ts";
import {
	R1_F,
	R1_PROOF,
	R1_REFERENCE,
	R1_TIMES,
	r1Deferred,
} from "../src/services/backup/r1-atdd-fixtures.ts";
import { makeR1MatrixSaf } from "../src/services/backup/r1-matrix-native.test-helper.ts";
import { r1FiniteProviderModule as mockR1FiniteProviderModule } from "../src/services/backup/r1-saf-native.test-helper.ts";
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
jest.mock("expo", () => ({
	__r1FiniteProviderDefault: true,
	requireNativeModule: (name: string) => mockR1FiniteProviderModule(mockSaf, name),
}));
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
const pageOperations: Promise<void>[] = [];
const pageTokens = new Map<object, ReturnType<typeof r1Deferred<void>>>();
let trackedPageSets = new WeakSet<Set<object>>();
beforeEach(() => {
	// Each test owns its Settings transport. Isolated service fixtures may bind
	// their own finite provider; restore this page fixture at its next boundary.
	const transport = jest.requireMock("expo") as {
		requireNativeModule(name: string): ReturnType<typeof mockR1FiniteProviderModule>;
	};
	jest
		.spyOn(transport, "requireNativeModule")
		.mockImplementation((name) => mockR1FiniteProviderModule(mockSaf, name));
	trackedPageSets = new WeakSet();
	mockSaf.reopen();
	mockSaf.documents.clear();
	mockSaf.events.length = 0;
	mockGrant = { granted: true, directoryUri: R1_REFERENCE.uri };
	mockPicker.mockReset();
	mockPicker.mockImplementation(async () => mockGrant);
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
	try {
		cleanup();
		mockSaf.setReadGate(null);
		// A proof/picker can still be active without any queued writer promise.
		// Wait for terminal page finally paths before reusing shared fixtures.
		await Promise.allSettled(pageOperations.splice(0));
		await Promise.allSettled(pending.splice(0));
		expect(pageTokens.size).toBe(0);
	} finally {
		mockSaf.destroy();
		for (const timer of timers) clearTimeout(timer);
		timers.clear();
		setStoreRuntime(null);
		setSnapshotWriterRuntime(null);
		try {
			await store.destroy();
		} finally {
			pageTokens.clear();
			pageOperations.length = 0;
			jest.restoreAllMocks();
		}
	}
});

function page() {
	const React = require("react") as typeof import("react");
	const original = React.useRef;
	const previous = jest.isMockFunction(original) ? original.getMockImplementation() : undefined;
	const delegate = (previous ?? original) as typeof React.useRef;
	const spy = jest.spyOn(React, "useRef").mockImplementation(((initial: unknown) => {
		const ref = delegate(initial);
		if (initial instanceof Set && ref.current instanceof Set && !trackedPageSets.has(ref.current)) {
			const owners = ref.current as Set<object>;
			trackedPageSets.add(owners);
			const add = owners.add.bind(owners);
			const remove = owners.delete.bind(owners);
			// Normal forwarding methods let the per-case observer wrap the same real
			// token calls without replacing an existing Jest mock's implementation.
			owners.add = (token) => {
				const terminal = r1Deferred<void>();
				pageTokens.set(token, terminal);
				pageOperations.push(terminal.promise);
				return add(token);
			};
			owners.delete = (token) => {
				const removed = remove(token);
				pageTokens.get(token)?.resolve();
				pageTokens.delete(token);
				return removed;
			};
		}
		return ref;
	}) as typeof React.useRef);
	try {
		const Settings = (require("./settings.tsx") as typeof import("./settings.tsx")).default;
		return render(<Settings />);
	} finally {
		if (previous) spy.mockImplementation(previous as typeof React.useRef);
		else spy.mockRestore();
	}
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

describe("R1-REMOUNT committed writer state reconciles a later live mount", () => {
	for (const operation of ["setup", "change"] as const) {
		test(`R1-REMOUNT/${operation}: silent persisted convergence without a second picker, proof, snapshot or tap`, async () => {
			const observer = observePageOperation();
			const path = await announcementPath(operation);
			const entered = r1Deferred<void>();
			const released = r1Deferred<void>();
			mockSaf.setReadGate({ name: R1_PROOF, entered, released });
			let remount: ReturnType<typeof page> | null = null;
			try {
				await act(async () => {
					path.press();
					await entered.promise;
				});
				await path.view.unmountAsync();
				observer.markDead();
				// Keep the dead mount's already-created forwarding setters observable,
				// without misclassifying the replacement mount's live setters as dead.
				observer.restore();
				remount = page();
				await act(async () => {});
				if (operation === "setup") {
					expect(screen.queryByText(strings.settingsBackupStatusTitle)).toBeNull();
					expect(
						screen.getByRole("button", { name: strings.settingsBackupChooseFolderCta }),
					).toBeTruthy();
				} else {
					expect(screen.getByText("Folder: backup-fixture")).toBeTruthy();
				}
				await act(async () => {
					released.resolve();
					await Promise.allSettled([...pending]);
				});
				expect((await pending.at(-1)) as { status: string }).toMatchObject({ status: "committed" });
				const expectedName = operation === "setup" ? "backup-fixture" : "TruthfulNewBackups";
				expect(await screen.findByText(`Folder: ${expectedName}`)).toBeTruthy();
				expect(screen.getByText(strings.settingsBackupStatusTitle)).toBeTruthy();
				expect(await store.meta.get("backup_last_timestamp")).toBe(R1_TIMES.B);
				const expectedOperations = operation === "setup" ? 1 : 2;
				expect(mockPicker).toHaveBeenCalledTimes(expectedOperations);
				expect(getSnapshotWriterRuntime().enqueueCount()).toBe(expectedOperations);
				expect(
					mockSaf.events.filter(
						(event) => event.op === "create" && event.name === R1_PROOF && event.stage === "before",
					),
				).toHaveLength(expectedOperations);
				expect(observer.late).toEqual([]);
				expect(path.announce).not.toHaveBeenCalled();
			} finally {
				released.resolve();
				mockSaf.setReadGate(null);
				await act(async () => {
					await Promise.allSettled([...pending]);
				});
				remount?.unmount();
				observer.restore();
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
				const acceptedFailure = key !== "backup_auto_configured" && acknowledgement !== "exact";
				let writerSettled = false;
				const writer = getSnapshotWriterRuntime();
				if (acceptedFailure) {
					const enqueue = jest.mocked(writer.enqueue).getMockImplementation()!;
					jest.spyOn(writer, "enqueue").mockImplementation((ports, request) => {
						const result = enqueue(ports, request);
						void result.then(() => {
							writerSettled = true;
						});
						return result;
					});
				}
				const trace: Array<Record<string, unknown>> = [];
				const capture = (caller: string, datum: Record<string, unknown>) => {
					trace.push({ seq: trace.length + 1, caller, writerSettled, ...datum });
				};
				const observing = (meta: MetaBookkeepingPort, caller: string): MetaBookkeepingPort => ({
					get: async (k) => {
						capture(caller, { op: "get", stage: "enter", key: k, stack: new Error().stack });
						try {
							const value = await meta.get(k);
							capture(caller, { op: "get", stage: "return", key: k, value });
							return value;
						} catch (error) {
							capture(caller, { op: "get", stage: "throw", key: k, error: String(error) });
							throw error;
						}
					},
					set: async (k, value) => {
						capture(caller, { op: "set", stage: "enter", key: k, value });
						try {
							await meta.set(k, value);
							capture(caller, { op: "set", stage: "return", key: k });
						} catch (error) {
							capture(caller, { op: "set", stage: "throw", key: k, error: String(error) });
							throw error;
						}
					},
				});
				if (acceptedFailure) {
					const actualPut = bookkeepingModule.putBackupBookkeeping;
					jest
						.spyOn(bookkeepingModule, "putBackupBookkeeping")
						.mockImplementation((meta, k, value) =>
							actualPut(observing(meta, `writer-ack:${k}`), k, value),
						);
					const actualConfirmed = confirmedModule.readConfirmedBackup;
					let readId = 0;
					jest.spyOn(confirmedModule, "readConfirmedBackup").mockImplementation((meta, crypto) => {
						const caller = `confirmed-reader:${++readId}`;
						capture(caller, {
							op: "readConfirmedBackup",
							stage: "enter",
							stack: new Error().stack,
						});
						return actualConfirmed(observing(meta, caller), crypto);
					});
				}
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
				if (acceptedFailure) {
					const observed = trace.filter(
						(e) =>
							e.op === "get" &&
							e.stage === "enter" &&
							e.key === key &&
							(e.seq as number) >
								(trace.find((e) => e.op === "set" && e.stage === "enter" && e.key === key)!
									.seq as number),
					);
					expect(observed).toHaveLength(3);
					expect(calls.slice(put + 1).filter((c) => c === `get:${key}`)).toHaveLength(
						observed.length,
					);
					expect(observed.map((e) => e.caller)).toEqual([
						`writer-ack:${key}`,
						"confirmed-reader:2",
						"confirmed-reader:2",
					]);
					expect(observed.map((e) => e.writerSettled)).toEqual([false, true, true]);
					expect(String(observed[0]!.stack)).toMatch(/bookkeeping\.ts/);
					const writerReads = trace.filter(
						(e) => e.caller === `writer-ack:${key}` && e.op === "get",
					);
					expect(writerReads.map((e) => e.stage)).toEqual([
						"enter",
						acknowledgement === "mismatch" ? "return" : "throw",
					]);
					if (acknowledgement === "mismatch") expect(writerReads[1]!.value).toBeNull();
					else expect(String(writerReads[1]!.error)).toMatch(/secondary read failure/);
					for (const event of observed.slice(1)) {
						expect(String(event.stack)).toMatch(/confirmed-backup\.ts/);
						const returned = trace.find(
							(e) =>
								e.caller === event.caller &&
								e.key === key &&
								e.stage === "return" &&
								(e.seq as number) > (event.seq as number),
						);
						expect(returned).toBeDefined();
						expect(returned!.value).toBe(await get(key));
					}
					const reader = trace.filter((e) => e.caller === "confirmed-reader:2" && e.op === "get");
					expect(reader.filter((e) => e.stage === "enter").at(-1)!.key).toBe(
						"backup_last_confirmed",
					);
					expect(reader.at(-1)).toMatchObject({
						key: "backup_last_confirmed",
						stage: "return",
						value: null,
					});
					expect(await get("backup_last_confirmed")).toBeNull();
					saveAcceptedEvidence("settings-original", { key, acknowledgement, calls, trace, result });
				} else {
					expect(calls.slice(put + 1).filter((c) => c === `get:${key}`)).toHaveLength(1);
				}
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

// Observe forwarding setter attempts and the real page token's terminal release.
// runSetup/runChange have no await after release; its promise resumes after finally.
function observePageOperation() {
	const React = require("react") as typeof import("react");
	const useState = React.useState;
	const useRef = React.useRef;
	let dead = false;
	let mounted = 0;
	const late: unknown[] = [];
	const acquired: object[] = [];
	const released: object[] = [];
	const settled = r1Deferred<void>();
	let owners: Set<object> | null = null;
	const stateSpy = jest.spyOn(React, "useState").mockImplementation(((initial: unknown) => {
		const [state, setter] = useState(initial);
		return [
			state,
			(update: unknown) => {
				if (dead) late.push(update);
				else mounted++;
				setter(update);
			},
		];
	}) as typeof React.useState);
	const refSpy = jest.spyOn(React, "useRef").mockImplementation(((initial: unknown) => {
		const ref = useRef(initial);
		if (initial instanceof Set && owners === null) owners = ref.current as Set<object>;
		return ref;
	}) as typeof React.useRef);
	return {
		late,
		acquired,
		released,
		get mounted() {
			return mounted;
		},
		markDead() {
			dead = true;
		},
		arm() {
			expect(owners).not.toBeNull();
			const target = owners!;
			const add = target.add.bind(target);
			const remove = target.delete.bind(target);
			jest.spyOn(target, "add").mockImplementation((token) => {
				acquired.push(token);
				return add(token);
			});
			jest.spyOn(target, "delete").mockImplementation((token) => {
				const result = remove(token);
				released.push(token);
				settled.resolve();
				return result;
			});
		},
		async settlement() {
			expect(acquired).toHaveLength(1);
			await settled.promise;
			await Promise.allSettled([...pending]);
			expect(released).toEqual(acquired);
			expect(owners!.size).toBe(0);
		},
		restore() {
			refSpy.mockRestore();
			stateSpy.mockRestore();
		},
	};
}

describe("R1 run6 composed picker lifetime proofs", () => {
	for (const operation of ["setup", "change"] as const) {
		for (const outcome of ["cancel", "reject", "adapter-failure", "grant"] as const) {
			const name =
				outcome === "cancel"
					? operation === "setup"
						? "AX01-setup-cancel"
						: "AX03-change-cancel"
					: outcome === "grant"
						? "AX05-valid-grant-after-unmount-still-backs-up"
						: operation === "setup"
							? "AX02-setup-catch"
							: "AX04-change-failure";
			test(`R1-R6-${name}-after-unmount/${operation}/${outcome}: full operation settlement has zero setter attempts and utterances`, async () => {
				const observer = observePageOperation();
				const path = await announcementPath(operation);
				const providerEventCount = mockSaf.events.length;
				const pendingCount = pending.length;
				const entered = r1Deferred<void>();
				const release = r1Deferred<void>();
				const grant = mockGrant;
				observer.arm();
				mockPicker.mockImplementationOnce(async () => {
					entered.resolve();
					await release.promise;
					if (outcome === "reject") throw new Error("run6 actual OS picker rejection");
					return outcome === "cancel" ? { granted: false } : grant;
				});
				if (outcome === "adapter-failure")
					mockSaf.arm({
						op: "create",
						name: "forgetfuldrinker-backup.tmp.json",
						variant: "reject-before",
					});
				try {
					await act(async () => {
						path.press();
						await entered.promise;
					});
					expect(observer.mounted).toBeGreaterThan(0);
					await path.view.unmountAsync();
					observer.markDead();
					await act(async () => {
						release.resolve();
						await observer.settlement();
					});
					expect(path.announce).not.toHaveBeenCalled();
					expect(observer.late).toEqual([]);
					if (outcome === "grant") {
						expect(pending.length).toBeGreaterThan(0);
						expect(await pending.at(-1)).toMatchObject({ status: "committed" });
						expect(await store.meta.get("backup_last_timestamp")).toBe(R1_TIMES.B);
						expect(await store.meta.get("backup_auto_configured")).toBe("1");
						const reference = JSON.parse((await store.meta.get("backup_folder_reference"))!);
						const final = mockSaf
							.snapshot()
							.find((d) => d.name === R1_F && d.uri.startsWith(`${reference.uri}/document/`));
						expect(final).toBeDefined();
						expect(validateSnapshotFile(final!.bytes).ok).toBe(true);
						expect(JSON.parse(final!.bytes).exportedAt).toBe(R1_TIMES.B);
					} else {
						if (outcome === "cancel" || outcome === "reject") {
							expect(mockSaf.events).toHaveLength(providerEventCount);
							expect(pending).toHaveLength(pendingCount);
						}
						expect(
							await Promise.all(
								["backup_folder_reference", "backup_auto_configured", "backup_last_timestamp"].map(
									(k) => store.meta.get(k),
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
					}
				} finally {
					release.resolve();
					mockSaf.setReadGate(null);
					if (observer.acquired.length)
						await act(async () => {
							await observer.settlement();
						});
					observer.restore();
				}
			}, 10000);
		}
		for (const outcome of ["cancel", "reject"] as const) {
			test(`R1-R6-AX06-mounted-picker-error-sensitive-control/${operation}/${outcome}: forwarded mounted setters remain observable`, async () => {
				const observer = observePageOperation();
				const path = await announcementPath(operation);
				observer.arm();
				const before = observer.mounted;
				mockPicker.mockImplementationOnce(async () => {
					if (outcome === "reject") throw new Error("mounted picker rejection");
					return { granted: false };
				});
				try {
					await act(async () => {
						path.press();
						await observer.settlement();
					});
					expect(observer.mounted).toBeGreaterThan(before + 1);
					expect(observer.late).toEqual([]);
					expect(path.announce).not.toHaveBeenCalled();
					if (outcome === "reject")
						expect(screen.getByText(strings.settingsBackupFailureReason)).toBeTruthy();
					expect(
						await Promise.all(
							["backup_folder_reference", "backup_auto_configured", "backup_last_timestamp"].map(
								(k) => store.meta.get(k),
							),
						),
					).toEqual(path.priorSettings);
					expect(mockSaf.snapshot()).toEqual(path.oldDocuments);
				} finally {
					if (observer.acquired.length)
						await act(async () => {
							await observer.settlement();
						});
					observer.restore();
				}
			});
		}
	}
});
