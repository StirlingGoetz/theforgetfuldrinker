import { afterEach, beforeEach, describe, expect, jest, test } from "@jest/globals";

declare const run9JestInitializationBarrier: unique symbol;

import { createHash } from "node:crypto";
import { appendFileSync } from "node:fs";
import { resolve } from "node:path";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react-native";
import { AccessibilityInfo, Platform } from "react-native";
import { createDraftRuntime, type StoreRuntime } from "../src/data/connection.ts";
import { setStoreRuntime } from "../src/data/runtime-access.ts";
import * as speechModule from "../src/log/announcement-serializer.ts";
import {
	createAutoSnapshotEnqueuer,
	createPersistedReferenceFilePort,
} from "../src/services/backup/auto-snapshot.ts";
import * as exportModule from "../src/services/backup/manual-export.ts";
import {
	R1_F,
	R1_P,
	R1_PROOF,
	R1_REFERENCE,
	R1_TIMES,
	r1Bytes,
	r1Deferred,
} from "../src/services/backup/r1-atdd-fixtures.ts";
import { makeR1MatrixSaf } from "../src/services/backup/r1-matrix-native.test-helper.ts";
import {
	assertR1Non52NativeSetupProof,
	createR1Non52NativeSetupProof,
	type R1Non52Recorder,
} from "../src/services/backup/r1-non52-native-setup-proof.test-helper.ts";
import {
	run10MarkerUncertainty,
	run10OrdinaryReadBoundary,
	run10OrdinaryReadMarker,
	run10TempWriteMarker,
} from "../src/services/backup/r1-run9.test-helper.ts";
import { r1FiniteProviderModule as mockR1FiniteProviderModule } from "../src/services/backup/r1-saf-native.test-helper.ts";
import { createR1Sqlite } from "../src/services/backup/r1-sqlite.test-helper.ts";
import * as restoreModule from "../src/services/backup/restore-flow.ts";
import {
	readRecordOwnedSnapshotMeta,
	serializeSnapshot,
} from "../src/services/backup/serializer.ts";
import {
	getSnapshotWriterRuntime,
	setSnapshotWriterRuntime,
} from "../src/services/backup/writer-runtime.ts";
import { strings } from "../src/strings/en.ts";

const mockSaf = makeR1MatrixSaf([]);
const mockPicker = jest.fn<() => Promise<{ granted: boolean; directoryUri?: string }>>();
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
let iso: string;
const pending: Promise<unknown>[] = [];
const terminal: Promise<unknown>[] = [];
const releases: (() => void)[] = [];
const owners = new Set<object>();
const timers = new Set<ReturnType<typeof setTimeout>>();
let tracked = new WeakSet<Set<object>>();
let announce: ReturnType<typeof jest.spyOn>;
// Observers delegate the actual hooks/setters and flow implementations. They
// never acquire synthetic tokens, emit settlements or implement reconciliation.
type PageTrace = {
	locks: Set<object> | null;
	setters: Array<{ kind: string; value: unknown }>;
	events: Array<Record<string, unknown>>;
};
const pageTraces: PageTrace[] = [];
let renderingTrace: PageTrace | null = null;
let non52Recorder: R1Non52Recorder | null = null;
let non52Cleanup: R1Non52Recorder | null = null;
let runtime: StoreRuntime;
const otherStores: ReturnType<typeof createR1Sqlite>[] = [];
const C_KEY = "backup_last_confirmed";
const REF_KEY = "backup_folder_reference";
const TIME_KEY = "backup_last_timestamp";
const actualExporter = exportModule.createManualExporter;
const actualRestore = restoreModule.createRestoreFlow;
const auxiliary: Promise<unknown>[] = [];
const flowEvents: string[] = [];
type StatusReadEvent = { key: string; stage: string; owners: number };
const readProbes: StatusReadEvent[][] = [];
const actualSpeech = speechModule.createAnnouncementSerializer;
const speechTimers = new Map<ReturnType<typeof setTimeout>, () => void>();
async function flushSpeech() {
	await act(async () => {
		while (speechTimers.size > 0) {
			const [timer, callback] = speechTimers.entries().next().value!;
			speechTimers.delete(timer);
			callback();
		}
	});
}

async function turn() {
	await act(async () => {
		await new Promise<void>((done) => setImmediate(done));
	});
}
function barrier() {
	const gate = r1Deferred<void>();
	releases.push(() => gate.resolve());
	return gate;
}
function pair(name: string, timestamp = R1_TIMES.A) {
	const folder = {
		...R1_REFERENCE,
		uri: `content://r1.synthetic.documents/tree/${name}`,
		displayName: name,
	};
	return {
		version: 1,
		origin: "legacy-compatible",
		folder,
		fingerprint: createHash("sha256").update(folder.uri).digest("hex"),
		operationId: null,
		timestamp,
		candidate: null,
		final: null,
	};
}
async function seedPair(name = "ConfirmedA", timestamp = R1_TIMES.A, rawName = name) {
	const confirmed = pair(name, timestamp);
	await store.meta.set(C_KEY, JSON.stringify(confirmed));
	await store.meta.set(REF_KEY, JSON.stringify(pair(rawName, timestamp).folder));
	await store.meta.set(TIME_KEY, timestamp);
	await store.meta.set("backup_auto_configured", "1");
	return confirmed;
}
function expectPair(name: string, hour: "01" | "02" | "03" = "01") {
	expect(screen.getByText(`Folder: ${name}`)).toBeTruthy();
	expect(screen.getByText(`Last backup: today, ${hour}:00`)).toBeTruthy();
}
function backupCalls(trace: PageTrace) {
	return trace.setters.filter((entry) => entry.kind === "backup");
}
async function settledEvent() {
	let reads = 0;
	// A real failed run through the retained injected-port branch emits a
	// settlement without touching native J/K/C or using unrelated role state.
	const filePort = store.ports.filePort;
	const job = getSnapshotWriterRuntime().enqueue(
		{
			...store.ports,
			filePort: {
				write: filePort.write.bind(filePort),
				read: filePort.read.bind(filePort),
				exists: filePort.exists.bind(filePort),
				delete: filePort.delete.bind(filePort),
				rename: filePort.rename.bind(filePort),
			},
			readEntries: async () => {
				reads++;
				throw new Error("run9 genuine failed-run settlement");
			},
		},
		{ folderReference: null },
	);
	pending.push(job);
	await act(async () => {
		expect((await job).status).toBe("failed");
	});
	expect(reads).toBe(1); // A real run, never a hand-invoked observer callback.
	flowEvents.push("actual-writer-settled");
	await turn();
}
function statusReads() {
	const get = store.meta.get.bind(store.meta);
	const events: StatusReadEvent[] = [];
	let hold: {
		entered: ReturnType<typeof r1Deferred<void>>;
		release: ReturnType<typeof barrier>;
		value: string | null;
		key: string;
	} | null = null;
	readProbes.push(events);
	let inFlight = 0;
	let maximum = 0;
	let fail = false;
	jest.spyOn(store.meta, "get").mockImplementation(async (key) => {
		const caller = new Error().stack ?? "";
		const status = /reconcilePersistedState|confirmed-backup\.ts/.test(caller);
		if (!status) return await get(key);
		inFlight++;
		maximum = Math.max(maximum, inFlight);
		events.push({ key, stage: "before", owners: owners.size });
		try {
			if (fail) throw new Error("run9 status read unavailable");
			const value = await get(key);
			if (hold && (key === C_KEY || key === REF_KEY)) {
				const current = hold;
				hold = null;
				current.value = value;
				current.key = key;
				current.entered.resolve();
				await current.release.promise;
				return current.value;
			}
			return value;
		} finally {
			inFlight--;
			events.push({ key, stage: "after", owners: owners.size });
		}
	});
	return {
		events,
		maximum: () => maximum,
		inFlight: () => inFlight,
		fail(value: boolean) {
			fail = value;
		},
		hold() {
			const next = {
				entered: r1Deferred<void>(),
				release: barrier(),
				value: null as string | null,
				key: "",
			};
			hold = next;
			return next;
		},
	};
}
function nativePickGate() {
	const entered = r1Deferred<void>();
	const release = barrier();
	mockPicker.mockImplementation(async () => {
		flowEvents.push("folder-picker");
		entered.resolve();
		await release.promise;
		return { granted: false };
	});
	return { entered, release };
}
function restoreGates() {
	const jobs: Promise<unknown>[] = [];
	const pickEntered = r1Deferred<void>();
	const pickRelease = barrier();
	let valid = false;
	jest.spyOn(restoreModule, "createRestoreFlow").mockImplementation((options) => {
		const flow = actualRestore({
			...options,
			pickFile: async () => {
				flowEvents.push("restore-picker");
				pickEntered.resolve();
				await pickRelease.promise;
				return valid
					? { canceled: false, uri: "content://run9-owned-restore/input" }
					: { canceled: true };
			},
			readFile: async () => {
				flowEvents.push("restore-file-read");
				return r1Bytes("B");
			},
		});
		return {
			...flow,
			pickAndValidate: () => {
				const result = flow.pickAndValidate();
				jobs.push(result);
				auxiliary.push(result);
				return result;
			},
			confirmRestore: () => {
				flowEvents.push("restore-confirm");
				const result = flow.confirmRestore();
				jobs.push(result);
				auxiliary.push(result);
				return result;
			},
		};
	});
	return {
		pickEntered,
		pickRelease,
		jobs,
		valid() {
			valid = true;
		},
	};
}

function exportGate() {
	const entered = r1Deferred<void>();
	const release = barrier();
	const cache = new Map<string, string>();
	const jobs: Promise<unknown>[] = [];
	jest.spyOn(exportModule, "createAppCacheTemp").mockReturnValue({
		write: async (name, bytes) => {
			cache.set(name, bytes);
			flowEvents.push("export-cache-write");
			return `file:///run9-cache/${name}`;
		},
		delete: async (name) => {
			cache.delete(name);
			flowEvents.push("export-cache-delete");
		},
	});
	jest.spyOn(exportModule, "shareSnapshotFileViaOS").mockImplementation(async () => {
		flowEvents.push("export-sheet");
		entered.resolve();
		await release.promise;
		return "dismissedAction";
	});
	const factory = jest.spyOn(exportModule, "createManualExporter").mockImplementation((options) => {
		const exporter = actualExporter(options);
		return {
			...exporter,
			exportNow: () => {
				const result = exporter.exportNow();
				jobs.push(result);
				auxiliary.push(result);
				return result;
			},
		};
	});
	return { entered, release, jobs, cache, factory };
}

beforeEach(() => {
	// Each test owns its Settings transport. Isolated service fixtures may bind
	// their own finite provider; restore this page fixture at its next boundary.
	const transport = jest.requireMock("expo") as {
		requireNativeModule(name: string): ReturnType<typeof mockR1FiniteProviderModule>;
	};
	jest
		.spyOn(transport, "requireNativeModule")
		.mockImplementation((name) => mockR1FiniteProviderModule(mockSaf, name));
	jest.spyOn(speechModule, "createAnnouncementSerializer").mockImplementation((options) =>
		actualSpeech({
			...options,
			setTimer: (job) => {
				const timer = {} as ReturnType<typeof setTimeout>;
				speechTimers.set(timer, job);
				return timer;
			},
			clearTimer: (timer) => {
				speechTimers.delete(timer);
			},
		}),
	);
	pageTraces.length = 0;
	flowEvents.length = 0;
	readProbes.length = 0;
	const React = require("react") as typeof import("react");
	const useState = React.useState;
	const wrappers = new WeakMap<object, (value: unknown) => void>();
	jest.spyOn(React, "useState").mockImplementation(((initial: unknown) => {
		const [value, setter] = useState(initial);
		let wrapped = wrappers.get(setter);
		if (!wrapped && renderingTrace && /settings\.tsx/.test(new Error().stack ?? "")) {
			const trace = renderingTrace;
			const kind = initial && typeof initial === "object" && "arm" in initial ? "backup" : "other";
			wrapped = (update: unknown) => {
				const invocation = {
					kind,
					value: typeof update === "function" ? ("functional-updater" as unknown) : update,
				};
				trace.setters.push(invocation);
				non52Recorder?.setter(trace, invocation);
				if (typeof update === "function")
					setter((previous: unknown) => {
						const resolved = update(previous);
						invocation.value = resolved;
						non52Recorder?.resolvedSetter(trace, resolved);
						return resolved;
					});
				else setter(update);
			};
			wrappers.set(setter, wrapped);
		}
		return [value, wrapped ?? setter];
	}) as typeof React.useState);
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
	announce.mockClear();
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
	runtime = {
		database: store.database,
		meta: store.meta,
		writeQueue: store.writeQueue,
		draft,
	} as unknown as StoreRuntime;
	setStoreRuntime(runtime);
});
afterEach(async () => {
	try {
		cleanup();
		for (const release of releases.splice(0)) release();
		mockSaf.setReadGate(null);
		await act(async () => {
			await Promise.allSettled(auxiliary.splice(0));
			await Promise.allSettled(terminal.splice(0));
			await Promise.allSettled(pending.splice(0));
		});
		expect(owners.size).toBe(0);
		expect(speechTimers.size).toBe(0);
		non52Cleanup?.cleaned();
	} finally {
		try {
			non52Recorder?.restore();
		} finally {
			non52Recorder = null;

			const directory = process.env.R1_RUN9_EVIDENCE_DIR;
			if (directory)
				appendFileSync(
					resolve(directory, "settings-reach.jsonl"),
					`${JSON.stringify({
						id: expect.getState().currentTestName,
						pages: pageTraces.map((trace) => ({
							setters: trace.setters,
							events: trace.events,
							remainingOwners: trace.locks?.size ?? 0,
						})),
						flowEvents: [...flowEvents],
						announcements: announce.mock.calls.map((call: readonly unknown[]) => call[0]),
						cleanupSpeechTimers: speechTimers.size,
						storeMeta: store.rawOperations.map((operation) => ({ ...operation })),
						statusReadProbes: readProbes,
						provider: mockSaf.events.map((event) => ({ ...event })),
						cleanupOwners: owners.size,
					})}\n`,
				);
			mockSaf.destroy();
			for (const timer of timers) clearTimeout(timer);
			timers.clear();
			setStoreRuntime(null);
			setSnapshotWriterRuntime(null);
			try {
				await store.destroy();
				non52Cleanup?.resourcesClosed(speechTimers.size, timers.size);
				non52Cleanup = null;
				for (const other of otherStores.splice(0)) await other.destroy();
			} finally {
				owners.clear();
				terminal.length = 0;
				pending.length = 0;
				speechTimers.clear();
				jest.restoreAllMocks();
			}
		}
	}
});
function page() {
	const trace: PageTrace = { locks: null, setters: [], events: [] };
	non52Recorder?.mount(trace);
	pageTraces.push(trace);
	renderingTrace = trace;
	const React = require("react") as typeof import("react");
	const useRef = React.useRef;
	const spy = jest.spyOn(React, "useRef").mockImplementation(((initial: unknown) => {
		const ref = useRef(initial);
		non52Recorder?.ref(trace, initial, ref);
		if (initial instanceof Set && ref.current instanceof Set && !tracked.has(ref.current)) {
			const tokens = ref.current as Set<object>;
			trace.locks = tokens;
			tracked.add(tokens);
			const add = tokens.add.bind(tokens);
			const remove = tokens.delete.bind(tokens);
			const receipts = new Map<object, ReturnType<typeof r1Deferred<void>>>();
			tokens.add = (token) => {
				const done = r1Deferred<void>();
				owners.add(token);
				trace.events.push({ event: "acquire", size: tokens.size + 1 });
				non52Recorder?.token("acquire", trace, token);
				receipts.set(token, done);
				terminal.push(done.promise);
				return add(token);
			};
			tokens.delete = (token) => {
				const result = remove(token);
				owners.delete(token);
				trace.events.push({ event: "release", size: tokens.size });
				non52Recorder?.token("release", trace, token);
				receipts.get(token)?.resolve();
				receipts.delete(token);
				return result;
			};
		}
		return ref;
	}) as typeof React.useRef);
	try {
		const Settings = (require("./settings.tsx") as typeof import("./settings.tsx")).default;
		return Object.assign(render(<Settings />), { trace });
	} finally {
		spy.mockRestore();
		renderingTrace = null;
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
	await flushSpeech();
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
				const non52Evidence =
					operation === "setup" && outcome === "early-proof-fail"
						? createR1Non52NativeSetupProof({
								store,
								saf: mockSaf,
								picker: mockPicker,
								owners,
								core: getSnapshotWriterRuntime(),
								platform: Platform.OS,
								fullName: expect.getState().currentTestName!,
								announcements: () => announce.mock.calls,
								directory: process.env.R1_NON52_EVIDENCE_DIR,
							})
						: null;
				non52Recorder = non52Evidence;
				non52Cleanup = non52Evidence;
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
				non52Evidence?.unmounted(first.trace);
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
				non52Evidence?.mark("release-first-proof");
				await act(async () => {
					releaseProof.resolve();
					await Promise.allSettled([...pending]);
					await firstTerminal;
				});
				expect(owners.size).toBe(1);
				non52Evidence?.checkpoint("first-settled");
				expect(mockPicker).toHaveBeenCalledTimes(operation === "setup" ? 2 : 3);
				if (outcome === "early-proof-fail")
					mockSaf.arm({ op: "create", name: R1_PROOF, variant: "reject-before" });
				non52Evidence?.mark("fault-armed");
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
				if (non52Evidence) {
					expectPair("Run9SettledFolder");
					expect(screen.queryByText("Folder: Run9RefusedFolder")).toBeNull();
					expect(screen.getByText(strings.settingsBackupFailureReason)).toBeTruthy();
					non52Evidence.visiblePair("Run9SettledFolder", "Last backup: today, 01:00");
				}
				if (operation === "setup" && outcome === "early-proof-fail") {
					// This suite's existing beforeEach binds the actual Android SAF path.
					assertR1Non52NativeSetupProof(non52Evidence);
					expect(getSnapshotWriterRuntime().enqueueCount()).toBe(2);
				} else {
					expect(getSnapshotWriterRuntime().enqueueCount()).toBe(
						(operation === "setup" ? 1 : 2) +
							(outcome === "early-proof-fail" && operation === "change" ? 1 : 0),
					);
				}
			});
		}
});

// Headless continuation: U04-U09/N16 drive the composed page, real flows,
// migrated store, singleton run notifications and the native document adapter.
describe("R1 run9 Settings finalizer continuation", () => {
	for (const operation of ["restore-pick", "export"] as const) {
		test(`R1-R9-U04/${operation}/final-release-observes-once`, async () => {
			await seedPair();
			const view = page();
			await turn();
			const reads = statusReads();
			const restore = restoreGates();
			const exporting = operation === "export" ? exportGate() : null;
			if (exporting) {
				await act(async () => {
					press(strings.settingsExportCtaLabel);
				});
				await exporting.entered.promise;
			}
			// Export uses its existing in-flight guard, not an invented write
			// token. While its OS sheet is held, the real restore owns a token.
			await act(async () => {
				press(strings.settingsRestoreCtaLabel);
			});
			await restore.pickEntered.promise;
			expect(owners.size).toBe(1);
			const setters = backupCalls(view.trace).length;
			await seedPair("ConfirmedB", R1_TIMES.B);
			await settledEvent();
			const readsUnderOwner = reads.events.length;
			const settersUnderOwner = backupCalls(view.trace).length - setters;
			if (exporting) {
				await act(async () => {
					exporting.release.resolve();
					await Promise.allSettled(exporting.jobs);
				});
				await turn();
				expect(exporting.cache.size).toBe(0);
				expect(owners.size).toBe(1);
				expect(reads.events).toHaveLength(0); // Export finally cannot free the restore owner.
			}
			await act(async () => {
				restore.pickRelease.resolve();
				await Promise.allSettled([...auxiliary, ...terminal]);
			});
			await turn();
			view.trace.events.push({
				event: "finalizer-observed",
				operation,
				readsUnderOwner,
				settersUnderOwner,
				reads: reads.events,
			});
			expect(owners.size).toBe(0);
			expect(readsUnderOwner).toBe(0);
			expect(settersUnderOwner).toBe(0);
			expect(reads.events.some((event) => event.stage === "after")).toBe(true);
			expectPair("ConfirmedB", "02");
			expect(announce).not.toHaveBeenCalled();
			const done = reads.events.length;
			await turn();
			expect(reads.events.length).toBe(done);
		});
	}

	for (const firstRelease of ["change", "restore-confirm"] as const) {
		test(`R1-R9-U04/two-real-tokens/${firstRelease}-releases-first`, async () => {
			await seedPair();
			const view = page();
			await turn();
			const exporting = exportGate();
			await act(async () => {
				press(strings.settingsExportCtaLabel);
			});
			await exporting.entered.promise;
			const restore = restoreGates();
			restore.valid();
			const change = nativePickGate();
			await act(async () => {
				press(strings.settingsRestoreCtaLabel);
				press(strings.settingsBackupChangeFolderLabel); // Queues behind pick.
			});
			await restore.pickEntered.promise;
			await act(async () => {
				restore.pickRelease.resolve();
				await Promise.allSettled(restore.jobs);
			});
			await change.entered.promise;
			await turn();
			expect(screen.getByText(strings.settingsRestoreGateTitle)).toBeTruthy();
			expect(owners.size).toBe(1);
			const confirmEntered = r1Deferred<void>();
			const confirmRelease = barrier();
			const run = store.database.runAsync.bind(store.database);
			jest.spyOn(store.database, "runAsync").mockImplementation(async (sql, params) => {
				if (sql === "BEGIN") {
					flowEvents.push("restore-BEGIN");
					confirmEntered.resolve();
					await confirmRelease.promise;
					throw new Error("run9 stopped before BEGIN");
				}
				return await run(sql, params);
			});
			await seedPair("ConfirmedB", R1_TIMES.B);
			iso = R1_TIMES.B;
			await settledEvent(); // Dirty while the actual change picker owns one token.
			await act(async () => {
				press(strings.settingsRestoreGateConfirmLabel);
			});
			await confirmEntered.promise;
			expect(owners.size).toBe(2);
			const exporterFactory = exporting.factory;
			const providerCount = mockSaf.events.length;
			await act(async () => {
				press(strings.settingsExportCtaLabel);
			});
			expect(exporterFactory).toHaveBeenCalledTimes(1);
			expect(mockSaf.events.length).toBe(providerCount);
			const reads = statusReads();
			const setters = backupCalls(view.trace).length;
			await act(async () => {
				exporting.release.resolve();
				await Promise.allSettled(exporting.jobs);
			});
			await turn();
			expect(owners.size).toBe(2);
			expect(reads.events).toHaveLength(0);
			expect(exporting.cache.size).toBe(0);
			view.trace.events.push({ event: "export-finally-with-two-owners", owners: owners.size });
			const restoreFailure = [
				strings.settingsRestoreFailureTitle,
				strings.settingsRestoreFailureReason,
				strings.errorRestoreInvalidSentence,
			].join(". ");
			const assertFailureWindow = (calls: readonly unknown[][], count: number) =>
				expect(calls).toEqual(Array.from({ length: count }, () => [restoreFailure]));
			assertFailureWindow(announce.mock.calls, 0);
			const changeDone = terminal.at(-2)!;
			const confirmDone = terminal.at(-1)!;
			await act(async () => {
				if (firstRelease === "change") {
					change.release.resolve();
					await changeDone;
				} else {
					confirmRelease.resolve();
					await confirmDone;
				}
			});
			await turn();
			const intermediate = {
				owners: owners.size,
				reads: reads.events.length,
				setters: backupCalls(view.trace).length - setters,
			};
			await flushSpeech();
			const beforeClear = announce.mock.calls.map((call: readonly unknown[]) => [...call]);
			assertFailureWindow(beforeClear, firstRelease === "restore-confirm" ? 1 : 0);
			// A failed-restore overlay replaces the export controls. The real
			// export already settled while BOTH tokens were held above.
			// The restore failure has its own utterance; a status read must not echo it.
			announce.mockClear();
			const statusGate = reads.hold();
			await act(async () => {
				change.release.resolve();
				confirmRelease.resolve();
				await Promise.allSettled([...terminal, ...auxiliary]);
			});
			await statusGate.entered.promise;
			await flushSpeech();
			const atRestoreTerminal = announce.mock.calls.map((call: readonly unknown[]) => [...call]);
			const expectedWindow = firstRelease === "change" ? 1 : 0;
			assertFailureWindow(atRestoreTerminal, expectedWindow);
			// The actual status read is still held: its release must add no speech.
			await act(async () => {
				statusGate.release.resolve();
			});
			await turn();
			await flushSpeech();
			const afterStatus = announce.mock.calls.map((call: readonly unknown[]) => [...call]);
			assertFailureWindow(afterStatus, expectedWindow);
			expect(afterStatus).toEqual(atRestoreTerminal);
			expect(() => assertFailureWindow([[restoreFailure], [restoreFailure]], 1)).toThrow();
			expect(() =>
				assertFailureWindow([[restoreFailure], [strings.settingsBackupStatusTitle]], 1),
			).toThrow();
			view.trace.events.push({
				event: "restore-terminal-versus-status-speech",
				firstRelease,
				beforeClear,
				atRestoreTerminal,
				afterStatus,
				duplicateFailureDetected: true,
				statusSuccessEchoDetected: true,
			});
			view.trace.events.push({ event: "two-owner-finally", firstRelease, ...intermediate });
			expect(intermediate).toEqual({ owners: 1, reads: 0, setters: 0 });
			expect(owners.size).toBe(0);
			expect(reads.events.some((event) => event.stage === "after")).toBe(true);
			expect(backupCalls(view.trace).length).toBeGreaterThan(setters);
			// The failed restore overlay hides status; inspect the resolved value
			// of the actually invoked backup setter, including functional updates.
			expect(
				backupCalls(view.trace)
					.slice(setters)
					.some(
						(call) =>
							typeof call.value === "object" &&
							call.value !== null &&
							"displayName" in call.value &&
							call.value.displayName === "ConfirmedB" &&
							"timestamp" in call.value &&
							call.value.timestamp === R1_TIMES.B,
					),
			).toBe(true);
			assertFailureWindow(announce.mock.calls, expectedWindow);
			expect(screen.getByText(strings.settingsRestoreFailureTitle)).toBeTruthy();
			expect(screen.getByText(strings.settingsRestoreFailureReason)).toBeTruthy();
			expect(screen.queryByText(strings.settingsRestoreSuccessTitle)).toBeNull();
			expect(mockPicker).toHaveBeenCalledTimes(1);
			expect(store.db.isTransaction).toBe(false);
		});
	}

	for (const dead of [false, true]) {
		test(`R1-R9-U05/change-before-restore-drain/${dead ? "unmount" : "alive"}`, async () => {
			await seedPair();
			const view = page();
			await turn();
			const restore = restoreGates();
			const change = nativePickGate();
			await act(async () => {
				press(strings.settingsRestoreCtaLabel);
				press(strings.settingsBackupChangeFolderLabel);
				press(strings.settingsRestoreCtaLabel);
			});
			await restore.pickEntered.promise;
			await seedPair("ConfirmedB", R1_TIMES.B);
			await settledEvent();
			const reads = statusReads();
			const calls = view.trace.setters.length;
			if (dead) await view.unmountAsync();
			await act(async () => {
				restore.pickRelease.resolve();
				await Promise.allSettled([...auxiliary]);
			});
			await turn();
			if (dead) {
				expect(mockPicker).not.toHaveBeenCalled();
				expect(flowEvents.filter((event) => event === "restore-picker")).toHaveLength(1);
				expect(view.trace.setters.length).toBe(calls);
				expect(reads.events).toHaveLength(0);
			} else {
				await change.entered.promise;
				expect(flowEvents.filter((event) => /picker/.test(event))).toEqual([
					"restore-picker",
					"folder-picker",
				]);
				expect(reads.events).toHaveLength(0); // Drain reacquires before observing.
				await act(async () => {
					change.release.resolve();
					await Promise.allSettled([...terminal, ...auxiliary]);
				});
				await turn();
				expect(flowEvents.filter((event) => /picker/.test(event))).toEqual([
					"restore-picker",
					"folder-picker",
					"restore-picker",
				]);
				expect(owners.size).toBe(0);
				expectPair("ConfirmedB", "02");
				expect(reads.events.some((event) => event.stage === "after")).toBe(true);
			}
			expect(announce).not.toHaveBeenCalled();
		});
	}
});

describe("R1 run9 auto and own outcome continuation", () => {
	for (const outcome of ["success", "failure"] as const) {
		test(`R1-R9-U06/${outcome}/actual-auto-under-picker`, async () => {
			const view = await configured();
			const gate = nativePickGate();
			await act(async () => {
				press(strings.settingsBackupChangeFolderLabel);
			});
			await gate.entered.promise;
			const setters = backupCalls(view.trace).length;
			const before = await store.meta.get(C_KEY);
			if (outcome === "failure") mockSaf.arm({ op: "write", name: R1_F, variant: "reject-before" });
			const auto = createAutoSnapshotEnqueuer({
				meta: store.meta,
				writeQueue: store.writeQueue,
				readEntries: store.ports.readEntries,
				readRecordMeta: () => readRecordOwnedSnapshotMeta(store.meta),
				serialize: serializeSnapshot,
				filePort: createPersistedReferenceFilePort(store.meta),
				clock: () => R1_TIMES.B,
			});
			auto.onRealSave();
			await turn();
			await act(async () => {
				await Promise.allSettled([...pending]);
			});
			expect(owners.size).toBe(1);
			expect(backupCalls(view.trace).length).toBe(setters);
			expect(auto.enqueueFailureCount()).toBe(outcome === "failure" ? 1 : 0);
			const writes = mockSaf.events.filter(
				(event) => event.op === "write" && event.name === R1_F && event.stage === "before",
			);
			expect(writes.length).toBeGreaterThanOrEqual(2);
			await act(async () => {
				gate.release.resolve();
				await Promise.allSettled([...terminal]);
			});
			await turn();
			expectPair("backup-fixture", outcome === "success" ? "02" : "01");
			expect(announce).not.toHaveBeenCalled();
			const confirmed = await store.meta.get(C_KEY);
			expect(confirmed).not.toBeNull();
			if (outcome === "failure") expect(confirmed).toBe(before);
			else expect(JSON.parse(confirmed!).timestamp).toBe(R1_TIMES.B);
		});
	}
	for (const operation of ["setup", "change"] as const) {
		test(`R1-R9-U07/${operation}/own-success-single-utterance-no-echo`, async () => {
			const view = operation === "setup" ? page() : await configured();
			await turn();
			announce.mockClear();
			const label =
				operation === "setup"
					? strings.settingsBackupChooseFolderCta
					: strings.settingsBackupChangeFolderLabel;
			await act(async () => {
				press(label);
				await Promise.allSettled([...terminal, ...pending]);
			});
			await turn();
			expect(owners.size).toBe(0);
			expectPair("backup-fixture", operation === "setup" ? "01" : "02");
			await flushSpeech();
			expect(announce).toHaveBeenCalledTimes(1);
			expect(announce.mock.calls[0]?.[0]).toBe(
				`Backed up. Last backup today, ${operation === "setup" ? "01" : "02"}:00. Folder: backup-fixture`,
			);
			const calls = announce.mock.calls.length;
			await turn();
			await flushSpeech();
			expect(announce).toHaveBeenCalledTimes(calls);
			expect(backupCalls(view.trace).length).toBeGreaterThan(0);
			expect(await store.meta.get(C_KEY)).not.toBeNull();
		});
	}
	for (const same of [false, true]) {
		test(`R1-R9-U08/${same ? "same-pair" : "new-pair"}/independent-confirmation-retains-held-failure`, async () => {
			await configured();
			mockSaf.arm({ op: "create", name: R1_PROOF, variant: "reject-before" });
			await act(async () => {
				press(strings.settingsBackupChangeFolderLabel);
				await Promise.allSettled([...terminal, ...pending]);
			});
			expect(screen.getByText(strings.settingsBackupFailureReason)).toBeTruthy();
			await seedPair(same ? "backup-fixture" : "IndependentB", same ? R1_TIMES.A : R1_TIMES.B);
			await settledEvent();
			expectPair(same ? "backup-fixture" : "IndependentB", same ? "01" : "02");
			expect(screen.getByText(strings.settingsBackupFailureReason)).toBeTruthy();
			expect(announce).not.toHaveBeenCalled();
		});
	}
});

describe("R1 run9 composed observation races", () => {
	for (const race of [
		"new-epoch",
		"new-lock",
		"ABA-lock",
		"new-event",
		"coalesced-events",
		"store-swap",
		"unmount",
	] as const) {
		test(`R1-R9-U09-N16/${race}/actual-invoked-setters`, async () => {
			await seedPair();
			const view = page();
			await turn();
			expectPair("ConfirmedA");
			const reads = statusReads();
			const held = reads.hold();
			await seedPair("ConfirmedB", R1_TIMES.B);
			await settledEvent();
			await held.entered.promise;
			expect(reads.inFlight()).toBe(1);
			const before = backupCalls(view.trace).length;
			let lock: ReturnType<typeof nativePickGate> | null = null;
			let restore: ReturnType<typeof restoreGates> | null = null;
			if (race === "new-event" || race === "coalesced-events") {
				await seedPair("ConfirmedC", R1_TIMES.C);
				await settledEvent();
				if (race === "coalesced-events") {
					await settledEvent();
					await settledEvent();
				}
			} else if (race === "new-epoch") {
				lock = nativePickGate();
				await act(async () => {
					press(strings.settingsBackupChangeFolderLabel);
				});
				await lock.entered.promise;
				await seedPair("ConfirmedC", R1_TIMES.C);
				await act(async () => {
					lock!.release.resolve();
					await Promise.allSettled([...terminal]);
				});
			} else if (race === "new-lock" || race === "ABA-lock") {
				restore = restoreGates();
				await act(async () => {
					press(strings.settingsRestoreCtaLabel);
				});
				await restore.pickEntered.promise;
				await seedPair("ConfirmedC", R1_TIMES.C);
				if (race === "ABA-lock") {
					await act(async () => {
						restore!.pickRelease.resolve();
						await Promise.allSettled([...terminal, ...auxiliary]);
					});
					expect(owners.size).toBe(0); // Acquisition AND release still invalidate the old read.
				}
			} else if (race === "store-swap") {
				const other = createR1Sqlite();
				otherStores.push(other);
				await other.meta.set(REF_KEY, JSON.stringify(pair("OtherStoreC").folder));
				await other.meta.set(TIME_KEY, R1_TIMES.C);
				await other.meta.set(C_KEY, JSON.stringify(pair("OtherStoreC", R1_TIMES.C)));
				setStoreRuntime({
					...runtime,
					meta: other.meta,
					database: other.database,
					writeQueue: other.writeQueue,
				} as unknown as StoreRuntime);
			} else await view.unmountAsync();
			const callsBeforeRelease = backupCalls(view.trace).length;
			await act(async () => {
				held.release.resolve();
			});
			await turn();
			const callsAtOldReadReturn = backupCalls(view.trace).length;
			const newLockCalls = callsAtOldReadReturn - before;
			if (race === "new-lock") {
				await act(async () => {
					restore!.pickRelease.resolve();
					await Promise.allSettled([...terminal, ...auxiliary]);
				});
				await turn();
			}
			view.trace.events.push({
				event: "read-race",
				race,
				heldKey: held.key,
				before,
				callsBeforeRelease,
				callsAtOldReadReturn,
				maximum: reads.maximum(),
				reads: reads.events,
			});
			expect(reads.maximum()).toBe(1); // One in-flight read plus one dirty indication.
			if (race === "coalesced-events") {
				// Valid C is one atomic get. Three new events during the held
				// read permit ONE later read, never one queued read per event.
				expect(
					reads.events.filter(
						(event) => event.stage === "before" && (event.key === C_KEY || event.key === REF_KEY),
					),
				).toHaveLength(2);
				expect(flowEvents.filter((event) => event === "actual-writer-settled")).toHaveLength(4);
			}
			if (race === "unmount" || race === "store-swap") {
				expect(callsAtOldReadReturn).toBe(before);
			} else {
				if (race === "new-lock") expect(newLockCalls).toBe(0);
				const obsolete = backupCalls(view.trace)
					.slice(before)
					.filter(
						(call) =>
							call.value !== null &&
							typeof call.value === "object" &&
							"displayName" in call.value &&
							call.value.displayName === "ConfirmedB",
					);
				expect(obsolete).toHaveLength(0);
				expectPair("ConfirmedC", "03");
				const done = reads.events.length;
				await turn();
				expect(reads.events.length).toBe(done);
			}
			expect(announce).not.toHaveBeenCalled();
		});
	}

	test("R1-R9-N16/no-event-no-spin/actual-read-counter", async () => {
		const reads = statusReads();
		await seedPair();
		const view = page();
		await turn();
		expectPair("ConfirmedA");
		expect(backupCalls(view.trace).length).toBeGreaterThan(0);
		const count = reads.events.length;
		expect(count).toBeGreaterThan(0);
		await turn();
		await turn();
		expect(reads.events.length).toBe(count);
		expect(getSnapshotWriterRuntime().enqueueCount()).toBe(0);
		expect(mockPicker).not.toHaveBeenCalled();
		expect(mockSaf.events).toHaveLength(0);
		expect(announce).not.toHaveBeenCalled();
	});

	for (const trigger of ["new-event", "final-release"] as const) {
		test(`R1-R9-N16/failed-read-no-spin/${trigger}-allows-one-attempt`, async () => {
			await seedPair();
			const view = page();
			await turn();
			const reads = statusReads();
			reads.fail(true);
			await settledEvent();
			const failed = reads.events.length;
			expect(failed).toBeGreaterThan(0);
			const calls = backupCalls(view.trace).length;
			await turn();
			await turn();
			expect(reads.events.length).toBe(failed);
			expect(backupCalls(view.trace).length).toBe(calls);
			expectPair("ConfirmedA");
			reads.fail(false);
			await seedPair("ConfirmedB", R1_TIMES.B);
			if (trigger === "new-event") await settledEvent();
			else {
				const gate = nativePickGate();
				await act(async () => {
					press(strings.settingsBackupChangeFolderLabel);
				});
				await gate.entered.promise;
				await act(async () => {
					gate.release.resolve();
					await Promise.allSettled([...terminal]);
				});
				await turn();
			}
			expectPair("ConfirmedB", "02");
			expect(reads.events.length).toBeGreaterThan(failed);
			const done = reads.events.length;
			await turn();
			expect(reads.events.length).toBe(done);
			expect(reads.maximum()).toBe(1);
			expect(announce).not.toHaveBeenCalled();
		});
	}
});

describe("R1 run9 page confirmed-status boundary", () => {
	for (const malformed of ["unknown-field", "bad-json", "bad-time", "read-failed"] as const) {
		for (const landing of ["cold", "live"] as const) {
			test(`R1-R9-C07-N14/${malformed}/${landing}/no-legacy-laundering`, async () => {
				await seedPair();
				const view = landing === "live" ? page() : null;
				if (view) {
					await turn();
					expectPair("ConfirmedA");
				}
				await seedPair("RawB", R1_TIMES.B);
				if (malformed === "read-failed") {
					const get = store.meta.get.bind(store.meta);
					jest.spyOn(store.meta, "get").mockImplementation(async (key) => {
						if (key === C_KEY) {
							flowEvents.push("C-read-failed");
							throw new Error("run9 C read unavailable");
						}
						return await get(key);
					});
				} else
					await store.meta.set(
						C_KEY,
						malformed === "bad-json"
							? "{"
							: JSON.stringify({
									...pair("RawB", R1_TIMES.B),
									...(malformed === "bad-time" ? { timestamp: "tomorrow" } : { unexpected: true }),
								}),
					);
				const raw = store.meta.get.bind(store.meta);
				const before = await raw(REF_KEY);
				const writes = store.rawOperations.filter((operation) => operation.kind === "write").length;
				if (view) await settledEvent();
				else {
					page();
					await turn();
				}
				expect(screen.queryByText("Folder: RawB")).toBeNull();
				if (view) expectPair("ConfirmedA");
				else
					expect(
						screen.getByRole("button", { name: strings.settingsBackupChooseFolderCta }),
					).toBeTruthy();
				expect(await raw(REF_KEY)).toBe(before);
				expect(store.rawOperations.filter((operation) => operation.kind === "write")).toHaveLength(
					writes,
				);
				expect(announce).not.toHaveBeenCalled();
				expect(mockSaf.events).toHaveLength(0);
			});
		}
	}

	test("R1-R9-C06/historical-pair-wins-over-mixed-raw/page", async () => {
		await seedPair("ConfirmedA", R1_TIMES.A, "UnconfirmedB");
		await store.meta.set(TIME_KEY, R1_TIMES.B);
		const view = page();
		await turn();
		expect(backupCalls(view.trace).length).toBeGreaterThan(0);
		expectPair("ConfirmedA");
		expect(screen.queryByText("Folder: UnconfirmedB")).toBeNull();
		expect(mockPicker).not.toHaveBeenCalled();
		expect(mockSaf.events).toHaveLength(0);
		expect(announce).not.toHaveBeenCalled();
	});

	for (const old of ["completed", "active-false"] as const) {
		test(`R1-R9-C05-C06/${old}/cold-old-native-status`, async () => {
			const oldPage = await configured();
			await oldPage.unmountAsync();
			await store.meta.delete(C_KEY);
			const journal = store.rawOperations.find((operation) =>
				operation.key.startsWith("backup_replacement_journal:"),
			)?.key;
			expect(journal).toBeTruthy();
			const value = JSON.parse((await store.meta.get(journal!))!);
			if (old === "active-false") {
				value.phase = "established";
				value.bookkeeping = false;
				await store.meta.set(journal!, JSON.stringify(value));
			}
			// Simulate an old store: J exists, K/C did not exist in that version.
			const authorityKeys = [
				...new Set(
					store.rawOperations
						.map((operation) => operation.key)
						.filter((key) => key.startsWith("backup_replacement_authority:")),
				),
			];
			expect(authorityKeys.length).toBeGreaterThan(0);
			for (const key of authorityKeys) await store.meta.delete(key);
			for (const key of authorityKeys) expect(await store.meta.get(key)).toBeNull();
			expect(await store.meta.get(C_KEY)).toBeNull();
			expect(await store.meta.get(journal!)).toBe(JSON.stringify(value));
			const before = mockSaf.events.length;
			const next = page();
			await turn();
			if (old === "completed") {
				expectPair("backup-fixture");
				expect(backupCalls(next.trace).length).toBeGreaterThan(0);
			} else expect(screen.queryByText("Folder: backup-fixture")).toBeNull();
			expect(mockSaf.events.length).toBe(before);
			expect(announce).not.toHaveBeenCalled();
		});
	}

	for (const changed of ["reference", "timestamp", "final-C"] as const) {
		test(`R1-R9-C09/${changed}/bounded-last-read`, async () => {
			await seedPair();
			await store.meta.delete(C_KEY);
			const get = store.meta.get.bind(store.meta);
			let reads = 0;
			let changedAtRead = false;
			const keys: string[] = [];
			jest.spyOn(store.meta, "get").mockImplementation(async (key) => {
				keys.push(key);
				if (key === TIME_KEY && ++reads === 1) {
					const initial = await get(key);
					if (changed === "final-C")
						await store.meta.set(C_KEY, JSON.stringify(pair("ConfirmedC", R1_TIMES.C)));
					else if (changed === "reference")
						await store.meta.set(REF_KEY, JSON.stringify(pair("RawChanged").folder));
					else await store.meta.set(TIME_KEY, R1_TIMES.B);
					changedAtRead = true;
					return initial;
				}
				return await get(key);
			});
			page();
			await turn();
			expect(changedAtRead).toBe(true);
			if (changed === "final-C") expectPair("ConfirmedC", "03");
			else expect(screen.queryByText("Folder: ConfirmedA")).toBeNull();
			expect(keys.at(-1)).toBe(C_KEY);
			const completed = keys.length;
			await turn();
			expect(keys.length).toBe(completed);
			expect(mockSaf.events).toHaveLength(0);
			expect(announce).not.toHaveBeenCalled();
		});
	}
});

// Supplemental engine observations; no original control or Settings oracle is changed.
describe("R1 run10 ordinary-read metadata marker", () => {
	for (const role of ["both", R1_F, R1_P]) {
		test(`R1-R10-ORDINARY/${role}/persistent-marker-and-real-healthy-retry`, async () => {
			await run10OrdinaryReadMarker(role);
		});
	}
	for (const name of [
		"F-error-wrong-P",
		"P-error-wrong-F",
		"F-error-short-P",
		"P-error-short-F",
		"changed-P-uri",
		"foreign-complete-T",
		"wrong-suffix",
		"wrong-F-creator",
		"wrong-P-creator",
		"wrong-phase",
		"third-J",
		"lost-K",
		"listing-unavailable",
		"malformed-C",
		"absent-C",
		"contradictory-C",
		"historical-C",
		"unreadable-C",
		"native-UTF8-contradiction",
		"explicit-identity-contradiction",
	]) {
		test(`R1-R10-BOUNDARY/${name}`, async () => {
			await run10OrdinaryReadBoundary(name);
		});
	}
	for (const mode of [
		"before-1",
		"before-2",
		"before-3",
		"readback-1",
		"readback-2",
		"readback-3",
		"effect-throw-exact",
	]) {
		test(`R1-R10-UNCERTAINTY/${mode}`, async () => {
			await run10MarkerUncertainty(mode);
		});
	}
});

describe("R1 run10 G01 acknowledged-T WRITE/LIST marker", () => {
	for (const mode of [
		"legacy-complete",
		"legacy-partial",
		"native-complete",
		"native-partial",
		"first-complete",
		"first-partial",
		"wrong-creator",
		"foreign-uri",
		"wrong-phase",
		"wrong-content",
		"wrong-source",
		"third-J",
		"changed-origin",
		"pending-K",
		"lost-K",
		"malformed-K",
		"malformed-C",
		"contradictory-C",
		"unreadable-C",
		"invalid-list",
		"explicit-write-identity",
		"explicit-write-UTF8",
		"before-1",
		"before-2",
		"before-3",
		"readback-1",
		"readback-2",
		"readback-3",
		"effect-throw-exact",
	]) {
		test(`R1-R10-G01/${mode}`, async () => {
			await run10TempWriteMarker(mode);
		});
	}
});
