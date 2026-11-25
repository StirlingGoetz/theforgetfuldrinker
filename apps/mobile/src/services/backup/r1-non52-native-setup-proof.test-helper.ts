// Exact NON52 host witness only. Wrappers retain the original arguments,
// receiver, synchronous result/error and returned Promise; no product I/O is added.

import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect } from "@jest/globals";
import * as atomicity from "./atomicity.ts";
import type { SnapshotWriterCore } from "./queue.ts";
import { R1_F, R1_PROOF, R1_TIMES } from "./r1-atdd-fixtures.ts";
import type { makeR1MatrixSaf } from "./r1-matrix-native.test-helper.ts";
import type { createR1Sqlite } from "./r1-sqlite.test-helper.ts";
import * as fileLock from "./replacement-types.ts";

const FULL_NAME =
	"R1 run9 settlement under replacement-mount picker R1-R9-U02-U03/setup/early-proof-fail/actual-final-token-release";
const SUCCESS_KEYS = [
	"backup_folder_reference",
	"backup_auto_configured",
	"backup_last_timestamp",
	"backup_last_confirmed",
];
type Event = {
	seq: number;
	op: string;
	stage: string;
	call?: number;
	job: number | null;
	owners: number;
	[key: string]: unknown;
};
type Page = { id: number; epoch?: { current: unknown }; alive?: { current: unknown } };
type Options = {
	store: ReturnType<typeof createR1Sqlite>;
	saf: ReturnType<typeof makeR1MatrixSaf>;
	picker: { mock: { calls: unknown[][] } };
	owners: Set<object>;
	core: SnapshotWriterCore;
	platform: string;
	fullName: string;
	announcements(): readonly (readonly unknown[])[];
	directory?: string | undefined;
};
type Evidence = {
	fullName: string;
	platform: string;
	events: Event[];
	faultHits: number;
	final: {
		raw: Record<string, string>;
		documents: unknown;
		announcements: unknown;
		owners: number;
	};
};

export type R1Non52Recorder = ReturnType<typeof createR1Non52NativeSetupProof>;

export function createR1Non52NativeSetupProof(options: Options) {
	const events: Event[] = [];
	const restores: Array<() => void> = [];
	const identities = new WeakMap<object, number>();
	const pages = new WeakMap<object, Page>();
	let identity = 0;
	let call = 0;
	let job = 0;
	let activeJob: number | null = null;
	let activeCaller: number | null = null;
	let inflight = 0;
	let restored = false;
	const callers: Array<{ id: number; ports: unknown; request: unknown }> = [];
	function id(object: object) {
		let value = identities.get(object);
		if (!value) {
			value = ++identity;
			identities.set(object, value);
		}
		return value;
	}
	function copy(value: unknown): unknown {
		if (value instanceof Error) return { name: value.name, message: value.message };
		if (value instanceof Uint8Array) return { bytes: [...value] };
		if (typeof value === "function") return { functionId: id(value) };
		if (value && typeof value === "object") {
			if ("uri" in value && "name" in value) return { uri: value.uri, name: value.name };
			return JSON.parse(JSON.stringify(value));
		}
		return value === undefined ? { undefined: true } : value;
	}
	function emit(
		op: string,
		stage: string,
		details: Record<string, unknown> = {},
		context = activeJob,
	) {
		const event = {
			seq: events.length,
			op,
			stage,
			job: context,
			owners: options.owners.size,
			...details,
		};
		events.push(event);
		return event;
	}
	// Observe a Promise without replacing it or returning the observation chain.
	function result(
		value: unknown,
		returned: (value: unknown) => void,
		thrown: (error: unknown) => void,
	) {
		if (value instanceof Promise) {
			inflight++;
			void value.then(
				(answer) => {
					inflight--;
					returned(answer);
				},
				(error) => {
					inflight--;
					thrown(error);
				},
			);
		} else returned(value);
	}
	function wrap(
		target: object,
		key: string,
		op: string,
		details?: (receiver: unknown, args: unknown[]) => Record<string, unknown>,
	) {
		const original = Reflect.get(target, key) as (...args: unknown[]) => unknown;
		if (typeof original !== "function") throw new Error(`NON52 missing capture seam ${op}`);
		const descriptor = Object.getOwnPropertyDescriptor(target, key);
		const wrapped = function (this: unknown, ...args: unknown[]) {
			const invocation = ++call;
			const context = activeJob;
			const fields = { call: invocation, args: args.map(copy), ...details?.(this, args) };
			emit(op, "call", fields, context);
			try {
				const answer = Reflect.apply(original, this, args);
				result(
					answer,
					(value) => emit(op, "return", { ...fields, value: copy(value) }, context),
					(error) => emit(op, "throw", { ...fields, error: copy(error) }, context),
				);
				return answer;
			} catch (error) {
				emit(op, "throw", { ...fields, error: copy(error) }, context);
				throw error;
			}
		};
		Reflect.set(target, key, wrapped);
		restores.push(() => {
			if (descriptor) Object.defineProperty(target, key, descriptor);
			else Reflect.deleteProperty(target, key);
		});
	}
	function rawMeta() {
		// Independent assertion reads of this test's private SQLite connection.
		return Object.fromEntries(
			(
				options.store.db.prepare("SELECT key, value FROM meta ORDER BY key").all() as Array<{
					key: string;
					value: string;
				}>
			).map((row) => [row.key, row.value]),
		);
	}
	function checkpoint(stage: string) {
		emit("checkpoint", stage, {
			raw: rawMeta(),
			documents: options.saf.snapshot(),
			announcements: copy(options.announcements()),
			fifo: options.store.counts(),
		});
	}

	const picker = options.picker as unknown as {
		mockImplementation: (implementation: (...args: unknown[]) => unknown) => unknown;
		getMockImplementation: () => ((...args: unknown[]) => unknown) | undefined;
	};
	const originalMockImplementation = picker.mockImplementation;
	const installPicker = (implementation: (...args: unknown[]) => unknown) => {
		return originalMockImplementation.call(picker, function (this: unknown, ...args: unknown[]) {
			const invocation = ++call;
			const context = activeJob;
			emit("picker", "call", { call: invocation, args: args.map(copy) }, context);
			try {
				const answer = Reflect.apply(implementation, this, args);
				result(
					answer,
					(value) => emit("picker", "return", { call: invocation, value: copy(value) }, context),
					(error) => emit("picker", "throw", { call: invocation, error: copy(error) }, context),
				);
				return answer;
			} catch (error) {
				emit("picker", "throw", { call: invocation, error: copy(error) }, context);
				throw error;
			}
		});
	};
	const oldPicker = picker.getMockImplementation();
	picker.mockImplementation = installPicker;
	if (oldPicker) installPicker(oldPicker);
	restores.push(() => {
		picker.mockImplementation = originalMockImplementation;
		if (oldPicker) originalMockImplementation.call(picker, oldPicker);
	});

	const enqueue = options.core.enqueue;
	options.core.enqueue = function (ports, request) {
		const caller = { id: ++call, ports, request };
		callers.push(caller);
		activeCaller = caller.id;
		const descriptor = ports.selectedFolderContinuation;
		emit("enqueue", "call", {
			call: caller.id,
			singleton: id(options.core),
			ports: id(ports),
			request: id(request),
			stack: new Error().stack,
			reference: copy(ports.filePort.snapshotDocuments?.reference),
			descriptor: copy(descriptor),
			folderReference: copy(request.folderReference),
			proveFolder: ports.proveFolder,
			referenceIds: {
				document: id(ports.filePort.snapshotDocuments!.reference),
				descriptor: id(descriptor!.reference),
				request: id(request.folderReference as object),
			},
			frozen: {
				reference: Object.isFrozen(ports.filePort.snapshotDocuments?.reference),
				descriptor: Object.isFrozen(descriptor),
				grant: Object.isFrozen(descriptor?.reference),
			},
		});
		try {
			const answer = enqueue.call(this, ports, request);
			result(
				answer,
				(value) => emit("enqueue", "return", { call: caller.id, value: copy(value) }),
				(error) => emit("enqueue", "throw", { call: caller.id, error: copy(error) }),
			);
			return answer;
		} catch (error) {
			emit("enqueue", "throw", { call: caller.id, error: copy(error) });
			throw error;
		} finally {
			activeCaller = null;
		}
	};
	restores.push(() => {
		options.core.enqueue = enqueue;
	});
	const run = atomicity.runSnapshotWrite;
	Reflect.set(atomicity, "runSnapshotWrite", ((...args: Parameters<typeof run>) => {
		const current = ++job;
		const [ports, request] = args;
		const matches = callers.filter(
			(caller) => caller.ports === ports && caller.request === request,
		);
		emit(
			"run",
			"call",
			{
				call: current,
				caller: activeCaller,
				matchingCallers: matches.map((caller) => caller.id),
				ports: id(ports),
				request: id(request),
				previousActiveJob: activeJob,
			},
			current,
		);
		activeJob = current;
		try {
			const answer = run(...args);
			result(
				answer,
				(value) => {
					emit("run", "return", { call: current, value: copy(value) }, current);
					activeJob = null;
				},
				(error) => {
					emit("run", "throw", { call: current, error: copy(error) }, current);
					activeJob = null;
				},
			);
			return answer;
		} catch (error) {
			emit("run", "throw", { call: current, error: copy(error) }, current);
			activeJob = null;
			throw error;
		}
	}) as typeof run);
	restores.push(() => {
		Reflect.set(atomicity, "runSnapshotWrite", run);
	});
	wrap(fileLock, "withBackupFileLock", "file-slot");
	const detach = options.core.observeSettlement!(() => emit("settlement", "notify"));
	restores.push(detach);
	for (const method of ["get", "set"])
		wrap(options.store.meta, method, `meta.${method}`, () => ({
			fifoDepth: options.store.counts().depth,
			stack: new Error().stack,
		}));
	wrap(options.store.writeQueue, "enqueue", "fifo");
	const file = options.saf.NativeFile.prototype;
	const directory = options.saf.NativeDirectory.prototype;
	const location = (receiver: unknown) => {
		const handle = receiver as { uri: string; name?: string };
		return { uri: handle.uri, name: handle.name };
	};
	for (const method of ["text", "bytes", "write", "delete"])
		wrap(file, method, `provider.${method}`, location);
	for (const method of ["list", "createFile"])
		wrap(directory, method, `provider.${method}`, location);

	const recorder = {
		events,
		mount(trace: object) {
			const page = { id: id(trace) };
			pages.set(trace, page);
			emit("page", "mount", { page: page.id });
		},
		ref(trace: object, initial: unknown, ref: { current: unknown }) {
			const page = pages.get(trace)!;
			if (initial === 0 && !page.epoch) page.epoch = ref;
			if (initial === true && !page.alive) page.alive = ref;
		},
		unmounted(trace: object) {
			const page = pages.get(trace)!;
			emit("page", "unmount", {
				page: page.id,
				alive: page.alive?.current,
				epoch: page.epoch?.current,
			});
		},
		visiblePair(folder: string, timestamp: string) {
			emit("ui", "visible-pair", { folder, timestamp });
		},
		resolvedSetter(trace: object, value: unknown) {
			const page = pages.get(trace)!;
			emit("setter-resolved", "return", {
				page: page.id,
				alive: page.alive?.current,
				epoch: page.epoch?.current,
				value: copy(value),
			});
		},
		setter(trace: object, value: unknown) {
			const page = pages.get(trace)!;
			emit("setter", "call", {
				page: page.id,
				alive: page.alive?.current,
				epoch: page.epoch?.current,
				value: copy(value),
			});
		},
		token(stage: string, trace: object, token: object) {
			const page = pages.get(trace)!;
			emit("token", stage, {
				page: page.id,
				token: id(token),
				alive: page.alive?.current,
				epoch: page.epoch?.current,
			});
		},
		negativeControl(name: string, check: string, error: unknown) {
			emit("negative-control", "rejected", {
				name,
				check,
				error: copy(error),
				message: String((error as Error).message),
			});
		},
		mark(stage: string) {
			emit("mark", stage);
		},
		checkpoint,
		capture(): Evidence {
			return {
				fullName: options.fullName,
				platform: options.platform,
				events: [...events],
				faultHits: options.saf.faultHits(),
				final: {
					raw: rawMeta(),
					documents: options.saf.snapshot(),
					announcements: copy(options.announcements()),
					owners: options.owners.size,
				},
			};
		},
		cleaned() {
			emit("cleanup", "drained", { inflight });
			expect(options.owners.size).toBe(0);
			expect(inflight).toBe(0);
		},
		resourcesClosed(speechTimers: number, timers: number) {
			emit("cleanup", "resources-closed", {
				sqliteOpen: options.store.db.isOpen,
				speechTimers,
				timers,
				restored,
				inflight,
			});
			expect(options.store.db.isOpen).toBe(false);
			expect(speechTimers).toBe(0);
			expect(timers).toBe(0);
			expect(restored).toBe(true);
			if (options.directory)
				writeFileSync(
					resolve(options.directory, "non52-cleanup.json"),
					`${JSON.stringify(
						events.filter((event) => event.op === "cleanup"),
						null,
						2,
					)}\n`,
				);
		},
		restore() {
			if (restored) return;
			restored = true;
			try {
				if (options.directory)
					writeFileSync(
						resolve(options.directory, "non52-raw.json"),
						`${JSON.stringify(recorder.capture(), null, 2)}\n`,
					);
			} finally {
				for (const restore of restores.reverse()) restore();
			}
		},
	};
	return recorder;
}

function prove(evidence: Evidence, checking: (id: string) => void = () => undefined) {
	checking("N01");
	const { events } = evidence;
	const select = (op: string, stage: string, job?: number) =>
		events.filter(
			(event) =>
				event.op === op && event.stage === stage && (job === undefined || event.job === job),
		);
	function one(op: string, stage: string, job?: number) {
		const matches = select(op, stage, job);
		if (matches.length !== 1 && op === "run" && stage === "return")
			checking(job === 1 ? "N03" : "N05");
		expect(matches).toHaveLength(1);
		return matches[0]!;
	}
	function before(...ordered: Event[]) {
		for (let i = 1; i < ordered.length; i++)
			expect(ordered[i - 1]!.seq).toBeLessThan(ordered[i]!.seq);
	}
	expect(evidence.fullName).toBe(FULL_NAME);
	expect(evidence.platform).toBe("android");
	const enqueues = select("enqueue", "call");
	const runs = select("run", "call");
	const pickers = select("picker", "return");
	expect(enqueues).toHaveLength(2);
	expect(runs).toHaveLength(2);
	expect(pickers).toHaveLength(2);
	expect(select("settlement", "notify")).toHaveLength(2);
	const grants = pickers.map(
		(event) => (event.value as { granted: boolean; directoryUri: string }).directoryUri,
	);
	expect(grants[0]).not.toBe(grants[1]);
	for (let i = 0; i < 2; i++) {
		checking("N01");
		const enqueue = enqueues[i]!;
		const run = runs[i]!;
		const reference = enqueue.reference as { platform: string; uri: string; displayName: string };
		expect(pickers[i]!.value).toEqual({ granted: true, directoryUri: reference.uri });
		expect(reference.platform).toBe("android-saf");
		expect(reference.uri).toBe(grants[i]);
		expect(enqueue.folderReference).toEqual(reference);
		expect(enqueue.descriptor).toEqual({ kind: "selected-folder", reference });
		expect(enqueue.frozen).toEqual({ reference: true, descriptor: true, grant: true });
		expect(enqueue.proveFolder).toBe(true);
		expect(new Set(Object.values(enqueue.referenceIds as Record<string, number>)).size).toBe(3);
		expect(enqueue.stack).toMatch(/settings\.tsx/);
		expect(run).toMatchObject({
			caller: enqueue.call,
			matchingCallers: [enqueue.call],
			ports: enqueue.ports,
			request: enqueue.request,
			previousActiveJob: null,
		});
		before(pickers[i]!, enqueue, run);
		checking("N04");
		const slot = one("file-slot", "call", i + 1);
		const close = one("file-slot", "return", i + 1);
		before(run, slot, close, one("run", "return", i + 1));
		for (const event of events.filter(
			(event) => event.job === i + 1 && event.op.startsWith("provider."),
		))
			before(slot, event, close);
	}
	expect(enqueues[0]!.singleton).toBe(enqueues[1]!.singleton);
	expect(enqueues[0]!.ports).not.toBe(enqueues[1]!.ports);
	checking("N02");
	const acquired = select("token", "acquire");
	const released = select("token", "release");
	expect(acquired).toHaveLength(2);
	expect(released).toHaveLength(2);
	expect(acquired[0]!.token).not.toBe(acquired[1]!.token);
	expect(released.map((event) => [event.token, event.page, event.owners])).toEqual(
		acquired.map((event, i) => [event.token, event.page, 1 - i]),
	);
	expect(acquired.map((event) => event.owners)).toEqual([1, 2]);
	const unmounted = one("page", "unmount");
	expect(unmounted).toMatchObject({ page: acquired[0]!.page, alive: false });
	const pickerCalls = select("picker", "call");
	expect(pickerCalls).toHaveLength(2);
	const proofRelease = one("mark", "release-first-proof");
	expect(proofRelease.owners).toBe(2);
	before(acquired[1]!, pickerCalls[1]!, proofRelease);
	before(acquired[0]!, pickers[0]!, enqueues[0]!, unmounted, acquired[1]!, proofRelease);
	checking("N03");
	const firstRun = one("run", "return", 1);
	const secondRun = one("run", "return", 2);
	expect(firstRun.value).toEqual({ status: "committed", timestamp: R1_TIMES.A });
	expect(firstRun.owners).toBe(2);
	expect(secondRun.value).toEqual({
		status: "failed",
		failedStep: "proof",
		cause: "backup folder proof write-failed",
	});
	const firstReturn = select("enqueue", "return").find(
		(event) => event.call === enqueues[0]!.call,
	)!;
	const secondReturn = select("enqueue", "return").find(
		(event) => event.call === enqueues[1]!.call,
	)!;
	expect(firstReturn.value).toEqual(firstRun.value);
	expect(secondReturn.value).toEqual(secondRun.value);
	checking("N05");
	const armed = one("mark", "fault-armed");
	const refused = events.filter(
		(event) =>
			event.op === "provider.createFile" &&
			event.stage === "call" &&
			event.job === 2 &&
			(event.args as unknown[])[0] === R1_PROOF,
	);
	expect(refused).toHaveLength(1);
	expect(select("provider.createFile", "call", 2)).toHaveLength(1);
	const refusedCall = refused[0]!;
	expect(refusedCall.uri).toBe(grants[1]);
	const thrown = one("provider.createFile", "throw", 2);
	expect(thrown.call).toBe(refusedCall.call);
	expect(thrown.error).toMatchObject({ message: expect.stringContaining("reject-before") });
	expect(select("provider.createFile", "return", 2)).toHaveLength(0);
	checking("N04");
	before(
		proofRelease,
		firstRun,
		firstReturn,
		released[0]!,
		armed,
		pickers[1]!,
		enqueues[1]!,
		refusedCall,
		thrown,
		secondRun,
		secondReturn,
		released[1]!,
	);
	checking("N05");
	expect(evidence.faultHits).toBe(1);
	for (const op of ["provider.write", "provider.delete", "meta.set"])
		expect(select(op, "call", 2)).toHaveLength(0);
	// No refused-grant mutation can hide behind a missing job tag.
	for (const event of events.filter(
		(event) => event.stage === "call" && ["provider.write", "provider.delete"].includes(event.op),
	))
		expect(String(event.uri).startsWith(`${grants[1]}/`)).toBe(false);
	checking("N03");
	const firstProof = events.filter(
		(event) =>
			event.job === 1 &&
			event.op === "provider.createFile" &&
			event.stage === "return" &&
			(event.args as unknown[])[0] === R1_PROOF,
	);
	expect(firstProof).toHaveLength(1);
	const proofUri = (firstProof[0]!.value as { uri: string }).uri;
	const proofEvents = events.filter(
		(event) => event.job === 1 && event.uri === proofUri && event.stage === "return",
	);
	const proofWrite = proofEvents.find((event) => event.op === "provider.write")!;
	const proofRead = proofEvents.find((event) => event.op === "provider.text")!;
	const proofBytes = proofEvents.find((event) => event.op === "provider.bytes")!;
	const proofDelete = proofEvents.find((event) => event.op === "provider.delete")!;
	expect(proofWrite).toBeDefined();
	expect(proofRead).toBeDefined();
	expect(proofBytes).toBeDefined();
	expect(proofDelete).toBeDefined();
	before(firstProof[0]!, proofWrite, proofRead, proofBytes, proofDelete, firstRun);
	const proofReadCall = events.find(
		(event) => event.op === "provider.text" && event.stage === "call" && event.uri === proofUri,
	)!;
	before(proofReadCall, unmounted, acquired[1]!, proofRelease, proofRead);
	expect(proofRead.value).toBe((proofWrite.args as unknown[])[0]);
	expect((proofBytes.value as { bytes: number[] }).bytes).toEqual([
		...Buffer.from(proofRead.value as string, "utf8"),
	]);
	const finalWrite = events.find(
		(event) =>
			event.op === "provider.write" &&
			event.stage === "call" &&
			event.job === 1 &&
			event.name === R1_F,
	)!;
	expect(finalWrite).toBeDefined();
	const payload = (finalWrite.args as string[])[0]!;
	expect(JSON.parse(payload)).toEqual({
		format: "forgetfuldrinker-backup",
		version: 1,
		exportedAt: R1_TIMES.A,
		entryCount: 0,
		entries: [],
		meta: {},
	});
	const finalRead = events.find(
		(event) =>
			event.op === "provider.text" &&
			event.stage === "return" &&
			event.job === 1 &&
			event.uri === finalWrite.uri &&
			event.value === payload,
	)!;
	expect(finalRead).toBeDefined();
	before(finalWrite, finalRead, firstRun);
	const finalBytes = events.find(
		(event) =>
			event.op === "provider.bytes" &&
			event.stage === "return" &&
			event.job === 1 &&
			event.uri === finalWrite.uri &&
			event.seq > finalRead.seq,
	)!;
	expect(finalBytes).toBeDefined();
	expect((finalBytes.value as { bytes: number[] }).bytes).toEqual([
		...Buffer.from(payload, "utf8"),
	]);
	before(finalRead, finalBytes, firstRun);
	for (const key of SUCCESS_KEYS) {
		const writes = select("meta.set", "call", 1).filter(
			(event) => (event.args as unknown[])[0] === key,
		);
		expect(writes).toHaveLength(1);
		const write = writes[0]!;
		expect(write.fifoDepth).toBe(1);
		const ack = select("meta.set", "return", 1).find((event) => event.call === write.call)!;
		expect(ack).toBeDefined();
		before(write, ack, firstRun);
		const reads = select("meta.get", "return", 1).filter(
			(event) =>
				(event.args as unknown[])[0] === key &&
				event.value === (write.args as unknown[])[1] &&
				event.seq > ack.seq,
		);
		expect(reads.length).toBeGreaterThan(0);
		before(ack, reads[0]!, firstRun);
		expect(reads[0]!.fifoDepth).toBe(1);
	}
	const checkpoint = one("checkpoint", "first-settled");
	const raw = checkpoint.raw as Record<string, string>;
	const reference = enqueues[0]!.folderReference;
	expect(JSON.parse(raw.backup_folder_reference!)).toEqual(reference);
	expect(raw.backup_auto_configured).toBe("1");
	expect(raw.backup_last_timestamp).toBe(R1_TIMES.A);
	expect(JSON.parse(raw.backup_last_confirmed!)).toMatchObject({
		folder: reference,
		timestamp: R1_TIMES.A,
	});
	checking("N06");
	for (const key of SUCCESS_KEYS) expect(evidence.final.raw[key]).toBe(raw[key]);
	const documents = evidence.final.documents as Array<{ name: string; uri: string; bytes: string }>;
	expect(
		documents.filter(
			(document) =>
				document.name === R1_F &&
				document.uri.startsWith(`${grants[0]}/`) &&
				document.bytes === payload,
		),
	).toHaveLength(1);
	expect(documents.filter((document) => document.uri.startsWith(`${grants[1]}/`))).toHaveLength(0);
	expect(evidence.final.owners).toBe(0);
	expect(evidence.final.announcements).toEqual([]);
	expect(select("setter", "call").filter((event) => event.alive === false)).toHaveLength(0);
	expect(
		select("setter", "call").filter(
			(event) => event.page === unmounted.page && event.seq > unmounted.seq,
		),
	).toHaveLength(0);
	for (const setter of select("setter", "call").filter((event) => event.seq > pickers[0]!.seq))
		expect(setter.epoch).toBe(1);
	const drained = select("setter", "call").filter(
		(event) =>
			event.page === acquired[1]!.page &&
			event.seq > released[1]!.seq &&
			(event.value as { kind: string }).kind === "backup",
	);
	expect(drained).toHaveLength(1);
	const resolved = one("setter-resolved", "return");
	expect(resolved).toMatchObject({
		page: acquired[1]!.page,
		alive: true,
		epoch: 1,
		value: {
			arm: "state-b",
			displayName: "Run9SettledFolder",
			timestamp: R1_TIMES.A,
			failed: true,
		},
	});
	before(released[1]!, resolved, one("ui", "visible-pair"));
	expect(one("ui", "visible-pair")).toMatchObject({
		folder: "Run9SettledFolder",
		timestamp: "Last backup: today, 01:00",
	});
}

export function assertR1Non52NativeSetupProof(recorder: R1Non52Recorder | null) {
	expect(recorder).not.toBeNull();
	const evidence = recorder!.capture();
	prove(evidence);
	const controls: Array<{ name: string; change: (copy: Evidence) => void }> = [
		{
			name: "same-count-wrong-grant",
			change: (copy) => {
				const calls = copy.events.filter(
					(event) => event.op === "enqueue" && event.stage === "call",
				);
				calls[1]!.folderReference = calls[0]!.folderReference;
			},
		},
		{
			name: "second-proof-before-enqueue",
			change: (copy) => {
				const enqueue = copy.events.find(
					(event) =>
						event.op === "enqueue" &&
						event.stage === "call" &&
						(event.folderReference as { uri: string }).uri.includes("Refused"),
				)!;
				copy.events.find(
					(event) =>
						event.op === "provider.createFile" && event.stage === "call" && event.job === 2,
				)!.seq = enqueue.seq - 1;
			},
		},
		{
			name: "missing-first-commit",
			change: (copy) => {
				copy.events = copy.events.filter(
					(event) => !(event.op === "run" && event.stage === "return" && event.job === 1),
				);
			},
		},
		{
			name: "second-write",
			change: (copy) => {
				const proofThrow = copy.events.find(
					(event) =>
						event.op === "provider.createFile" && event.stage === "throw" && event.job === 2,
				)!;
				copy.events.push({
					seq: proofThrow.seq + 0.5,
					op: "provider.write",
					stage: "call",
					job: 2,
					owners: 1,
					uri: "content://r1.synthetic.documents/tree/Run9RefusedFolder/document/plant",
				});
			},
		},
		{
			name: "missing-final-token-release",
			change: (copy) => {
				const releases = copy.events.filter(
					(event) => event.op === "token" && event.stage === "release",
				);
				copy.events = copy.events.filter((event) => event !== releases[1]);
			},
		},
		{
			name: "wrong-token-release",
			change: (copy) => {
				const releases = copy.events.filter(
					(event) => event.op === "token" && event.stage === "release",
				);
				releases[1]!.token = releases[0]!.token;
			},
		},
		{
			name: "obsolete-setter",
			change: (copy) => {
				copy.events.push({
					seq: copy.events.length,
					op: "setter",
					stage: "call",
					job: null,
					owners: 0,
					alive: false,
					epoch: 1,
				});
			},
		},
		{
			name: "obsolete-announcement",
			change: (copy) => {
				copy.final.announcements = ["obsolete"];
			},
		},
	];
	const expectedChecks: Record<string, string> = {
		"same-count-wrong-grant": "N01",
		"second-proof-before-enqueue": "N04",
		"missing-first-commit": "N03",
		"second-write": "N05",
		"missing-final-token-release": "N02",
		"wrong-token-release": "N02",
		"obsolete-setter": "N06",
		"obsolete-announcement": "N06",
	};
	for (const control of controls) {
		const copy = JSON.parse(JSON.stringify(evidence)) as Evidence;
		control.change(copy);
		let check = "";
		let failure: unknown;
		try {
			prove(copy, (id) => {
				check = id;
			});
		} catch (error) {
			failure = error;
		}
		expect(failure).toBeInstanceOf(Error);
		expect(failure).toHaveProperty("matcherResult");
		expect(check).toBe(expectedChecks[control.name]);
		recorder!.negativeControl(control.name, check, failure);
	}
}
