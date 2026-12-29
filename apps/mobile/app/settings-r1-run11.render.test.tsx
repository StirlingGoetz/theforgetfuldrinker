import { afterEach, describe, expect, jest, test } from "@jest/globals";

declare const r11JestInitializationBarrier: unique symbol;

import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { AccessibilityInfo, Platform } from "react-native";
import { createDraftRuntime, type StoreRuntime } from "../src/data/connection.ts";
import { setStoreRuntime } from "../src/data/runtime-access.ts";
import * as bookkeepingModule from "../src/services/backup/bookkeeping.ts";
import * as confirmedModule from "../src/services/backup/confirmed-backup.ts";
import type { MetaBookkeepingPort } from "../src/services/backup/ports.ts";
import {
	R1_F,
	R1_PROOF,
	R1_REFERENCE,
	R1_T,
	R1_TIMES,
	r1Deferred,
} from "../src/services/backup/r1-atdd-fixtures.ts";
import { makeR1MatrixSaf } from "../src/services/backup/r1-matrix-native.test-helper.ts";
import { createR1Sqlite, journalBytes } from "../src/services/backup/r1-sqlite.test-helper.ts";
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
		assert.equal(mockSaf.snapshot().find((d) => d.name === R1_F)?.bytes, journalBytes("A"));
		spoken.mockClear();
		// Fresh record inputs for the actual writer; provider/J/K/C are never repaired by fixtures.
		store.db.exec("DELETE FROM entries");
		store.seed("B");
		iso = R1_TIMES.B;
		const expected = Object.freeze({ A: journalBytes("A"), B: journalBytes("B") });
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
		assert.equal(mockSaf.snapshot().find((d) => d.name === R1_F)?.bytes, journalBytes("C"));
		for (const member of ["A", "B"] as const)
			assert.ok(
				mockSaf.snapshot().some((d) => d.bytes === expected[member]),
				`Settings Q lost original ${member}`,
			);
	});
});

// Diagnostic successor witnesses only: original TIME/setup assertions remain frozen and RED.
describe("R1 run12 source-specific Settings acknowledgement callers", () => {
	for (const key of ["backup_folder_reference", "backup_last_timestamp"] as const)
		for (const acknowledgement of ["mismatch", "unavailable"] as const)
			test(`R1-R12-SETTINGS-CALLERS/${key}/${acknowledgement}`, async () => {
				store = createR1Sqlite();
				const ownedStore = store;
				mockSaf.reopen();
				jest.replaceProperty(Platform, "OS", "android");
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
				setStoreRuntime({ ...store, draft } as unknown as StoreRuntime);
				const core = getSnapshotWriterRuntime();
				const enqueue = core.enqueue.bind(core);
				let writerSettled = false;
				jest.spyOn(core, "enqueue").mockImplementation((ports, request) => {
					const result = enqueue(ports, request);
					pending.push(result);
					void result.then(() => {
						writerSettled = true;
					});
					return result;
				});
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
						return null;
					}
					return await get(k);
				});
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
					capture(caller, { op: "readConfirmedBackup", stage: "enter", stack: new Error().stack });
					return actualConfirmed(observing(meta, caller), crypto);
				});
				try {
					const Settings = require("./settings.tsx")
						.default as typeof import("./settings.tsx").default;
					render(<Settings />);
					await act(async () => {
						fireEvent.press(
							screen.getByRole("button", { name: strings.settingsBackupChooseFolderCta }),
						);
					});
					expect(await screen.findByText(strings.settingsBackupFailureReason)).toBeTruthy();
					const result = (await pending.at(-1)) as { status: string; cause?: string };
					assert.equal(result.status, "failed");
					assert.equal(result.cause, "R1-TIME/setup primary put failure");
					assert.deepEqual(
						calls.filter((c) => c.startsWith("set:")),
						keys.slice(0, keys.indexOf(key) + 1).map((k) => `set:${k}`),
					);
					const putIndex = calls.indexOf(`set:${key}`);
					assert.equal(calls[putIndex + 1], `get:${key}`);
					const putEvent = trace.find(
						(e) => e.caller === `writer-ack:${key}` && e.op === "set" && e.stage === "enter",
					)!;
					const afterPut = trace.filter(
						(e) =>
							(e.seq as number) > (putEvent.seq as number) &&
							e.key === key &&
							e.op === "get" &&
							e.stage === "enter",
					);
					assert.equal(
						afterPut.length,
						3,
						"retain every actual observation in the additive witness",
					);
					assert.equal(afterPut[0]!.caller, `writer-ack:${key}`);
					assert.match(String(afterPut[0]!.stack), /bookkeeping\.ts/);
					const ackEnd = trace.find(
						(e) =>
							e.caller === `writer-ack:${key}` &&
							e.op === "get" &&
							e.stage === (acknowledgement === "mismatch" ? "return" : "throw"),
					)!;
					assert.ok(ackEnd, "actual same-key ACK completes with the original injected uncertainty");
					if (acknowledgement === "mismatch") assert.equal(ackEnd.value, null);
					else assert.match(String(ackEnd.error), /secondary read failure/);
					for (const event of afterPut.slice(1)) {
						assert.match(String(event.caller), /^confirmed-reader:/);
						assert.match(String(event.stack), /confirmed-backup\.ts/);
						assert.ok((event.seq as number) > (ackEnd.seq as number));
						assert.equal(event.writerSettled, true);
					}
					assert.equal(
						afterPut[1]!.caller,
						afterPut[2]!.caller,
						"two raw reads belong to one settlement reader",
					);
					const reader = trace.filter(
						(e) => e.caller === afterPut[1]!.caller && e.op === "get" && e.stage === "enter",
					);
					assert.equal(
						reader.at(-1)!.key,
						"backup_last_confirmed",
						"C-last closes the actual status-read race",
					);
					assert.equal(
						ownedStore.db
							.prepare("SELECT value FROM meta WHERE key = ?")
							.get("backup_last_confirmed"),
						undefined,
					);
				} finally {
					const directory = process.env.R1_RUN12_EVIDENCE_DIR;
					if (directory)
						writeFileSync(
							resolve(directory, `settings-callers-${key}-${acknowledgement}.json`),
							JSON.stringify({ key, acknowledgement, calls, trace }, null, 2),
						);
				}
			});
});

// Separate readiness witness: this is NOT a 53rd original52 case or an amendment.
test("R1-R12-NON52-SETUP-PROOF-CHRONOLOGY / two actual mounts and final-token release", async () => {
	store = createR1Sqlite();
	jest.replaceProperty(Platform, "OS", "android");
	jest.spyOn(Date.prototype, "toISOString").mockReturnValue(R1_TIMES.A);
	const announce = jest
		.spyOn(AccessibilityInfo, "announceForAccessibility")
		.mockImplementation(() => undefined);
	announce.mockClear();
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
	const chronology: Array<Record<string, any>> = [];
	const owners = new Set<object>();
	const terminals: Promise<void>[] = [];
	const tracked = new WeakSet<Set<object>>();
	const record = (event: Record<string, unknown>) =>
		chronology.push({ seq: chronology.length, ...event, owners: owners.size });
	const core = getSnapshotWriterRuntime(),
		enqueue = core.enqueue.bind(core);
	const priorPicker = mockPicker.getMockImplementation();
	let jobs = 0;
	jest.spyOn(core, "enqueue").mockImplementation((ports, request) => {
		const id = ++jobs;
		record({
			op: "enqueue",
			stage: "enter",
			id,
			reference: ports.filePort.snapshotDocuments?.reference,
			proveFolder: ports.proveFolder,
			descriptor: ports.selectedFolderContinuation,
			request,
			stack: new Error().stack,
		});
		const result = enqueue(ports, request);
		pending.push(result);
		void result.then(
			(value) => record({ op: "enqueue", stage: "settle", id, result: value }),
			(error) => record({ op: "enqueue", stage: "throw", id, error: String(error) }),
		);
		return result;
	});
	mockSaf.observe((event) =>
		record({ channel: "provider", ...event, documents: mockSaf.snapshot() }),
	);
	const page = () => {
		const React = require("react") as typeof import("react");
		const useRef = React.useRef;
		const spy = jest.spyOn(React, "useRef").mockImplementation(((initial: unknown) => {
			const ref = useRef(initial);
			if (initial instanceof Set && ref.current instanceof Set && !tracked.has(ref.current)) {
				const tokens = ref.current as Set<object>;
				tracked.add(tokens);
				const add = tokens.add.bind(tokens),
					remove = tokens.delete.bind(tokens);
				const receipts = new Map<object, ReturnType<typeof r1Deferred<void>>>();
				tokens.add = (token) => {
					const done = r1Deferred<void>();
					owners.add(token);
					record({ op: "token", stage: "acquire" });
					receipts.set(token, done);
					terminals.push(done.promise);
					return add(token);
				};
				tokens.delete = (token) => {
					const result = remove(token);
					owners.delete(token);
					record({ op: "token", stage: "release" });
					receipts.get(token)?.resolve();
					receipts.delete(token);
					return result;
				};
			}
			return ref;
		}) as typeof React.useRef);
		try {
			const Settings = require("./settings.tsx").default as typeof import("./settings.tsx").default;
			return render(<Settings />);
		} finally {
			spy.mockRestore();
		}
	};
	const entered = r1Deferred<void>(),
		releaseProof = r1Deferred<void>(),
		pickerGate = r1Deferred<void>();
	const settledGrant = "content://r1.synthetic.documents/tree/Run9SettledFolder";
	const refusedGrant = "content://r1.synthetic.documents/tree/Run9RefusedFolder";
	try {
		const first = page();
		await act(async () => {});
		mockSaf.setReadGate({ name: R1_PROOF, entered, released: releaseProof });
		mockPicker.mockImplementation(async () => {
			record({ op: "picker", stage: "return", grant: settledGrant });
			return { granted: true, directoryUri: settledGrant };
		});
		await act(async () => {
			fireEvent.press(screen.getByRole("button", { name: strings.settingsBackupChooseFolderCta }));
			await entered.promise;
		});
		const firstTerminal = terminals.at(-1)!;
		await first.unmountAsync();
		page();
		await act(async () => {});
		mockPicker.mockImplementation(async () => {
			await pickerGate.promise;
			record({ op: "picker", stage: "return", grant: refusedGrant });
			return { granted: true, directoryUri: refusedGrant };
		});
		await act(async () => {
			fireEvent.press(screen.getByRole("button", { name: strings.settingsBackupChooseFolderCta }));
		});
		assert.equal(owners.size, 2);
		await act(async () => {
			releaseProof.resolve();
			await Promise.allSettled([...pending]);
			await firstTerminal;
		});
		assert.equal(owners.size, 1);
		mockSaf.arm({ op: "create", name: R1_PROOF, variant: "reject-before" });
		await act(async () => {
			pickerGate.resolve();
			await Promise.allSettled([...terminals]);
			await Promise.allSettled([...pending]);
		});
		assert.equal(owners.size, 0);
		expect(await store.meta.get("backup_folder_reference")).toContain("Run9SettledFolder");
		expect(screen.queryByText("Folder: Run9SettledFolder")).toBeTruthy();
		expect(announce).not.toHaveBeenCalled();
		assert.equal(core.enqueueCount(), 2);
		assert.equal(jobs, 2);
		const enteredJobs = chronology.filter(
			(event) => event.op === "enqueue" && event.stage === "enter",
		);
		assert.deepEqual(
			enteredJobs.map((event) => event.reference.uri),
			[settledGrant, refusedGrant],
		);
		for (const event of enteredJobs) {
			assert.equal(event.proveFolder, true);
			assert.equal(event.descriptor.kind, "selected-folder");
			assert.deepEqual(event.descriptor.reference, event.reference);
			assert.match(String(event.stack), /settings\.tsx/);
		}
		const failedProof = chronology.find(
			(event) =>
				event.channel === "provider" &&
				event.op === "create" &&
				event.stage === "before" &&
				event.name === R1_PROOF &&
				event.uri.startsWith(refusedGrant),
		);
		assert.ok(failedProof);
		assert.ok(
			enteredJobs[1]!.seq < failedProof.seq,
			"actual second enqueue precedes its native proof attempt",
		);
		assert.equal(mockSaf.faultHits(), 1);
		assert.ok(
			!chronology.some(
				(event) =>
					event.channel === "provider" &&
					event.op === "write" &&
					event.uri.startsWith(refusedGrant),
			),
			"failed second proof never writes a snapshot/probe",
		);
		const settled = chronology.filter(
			(event) => event.op === "enqueue" && event.stage === "settle",
		);
		assert.deepEqual(
			settled.map((event) => event.result.status),
			["committed", "failed"],
		);
		assert.equal(settled[1]!.result.failedStep, "proof");
	} finally {
		releaseProof.resolve();
		pickerGate.resolve();
		mockSaf.setReadGate(null);
		try {
			cleanup();
			await Promise.allSettled([...terminals]);
			await Promise.allSettled([...pending]);
			assert.equal(owners.size, 0, "CLEANUP: both actual page tokens released");
			const directory = process.env.R1_RUN12_EVIDENCE_DIR;
			if (directory)
				writeFileSync(
					resolve(directory, "NON52-setup-proof-chronology.json"),
					JSON.stringify(
						{
							scope: "separate readiness finding, outside original52",
							originalCase: "R1-R9-U02-U03/setup/early-proof-fail/actual-final-token-release",
							chronology,
							announcements: announce.mock.calls,
							enqueues: core.enqueueCount(),
							finalOwners: owners.size,
						},
						null,
						2,
					),
				);
		} finally {
			mockSaf.observe(null);
			announce.mockClear();
			if (priorPicker) mockPicker.mockImplementation(priorPicker);
		}
	}
});
