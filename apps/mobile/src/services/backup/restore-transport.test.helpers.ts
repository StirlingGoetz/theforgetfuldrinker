// SDK boundary double, not a replacement transport implementation. No eager read succeeds.

import { validateSnapshotFile } from "./restore-decisions.ts";
import type { RestoreFlowOptions } from "./restore-flow.ts";
import { BYTE_LIMIT, CHUNK_LIMIT, producerText } from "./restore-security.test.helpers.ts";

const EMPTY_BYTES = new Uint8Array();

export type Accumulation = {
	copied: number;
	identityErrors: number;
	sentinelCopies: number;
	chunks: number;
	fullChunks: number;
	partialChunks: number;
	retainedBytes: number;
	shortReadRetentions: number;
	maxAccumulator: number;
	accumulators: number;
	chunkListCleared: boolean;
};
export type Preload = {
	sameFile: boolean;
	sameMode: boolean;
	beforeReady: boolean;
	beforeBaseline: boolean;
	fixtureCalls: number;
	fixtureBytes: number;
	constructs: number;
	opens: number;
	reads: number;
	decoderCalls: number;
	parseCalls: number;
	validateCalls: number;
};

export const SIZE_THROWS = Symbol("R2-size-unavailable");
export type TransportCase = {
	bytes?: Uint8Array;
	fileSizes?: unknown[];
	handleSizes?: unknown[];
	parts?: number[];
	openFails?: boolean;
	constructFails?: boolean;
	closeFails?: boolean;
	readFault?: number;
	badReturn?: "null" | "array" | "over" | "view";
	onRead?: () => void;
	releaseBytesOnClose?: boolean;
};

export const transport = {
	config: {} as TransportCase,
	bytes: EMPTY_BYTES,
	offset: 0,
	fill: 0,
	fileSizeReads: 0,
	handleSizeReads: 0,
	constructs: 0,
	opens: 0,
	closes: 0,
	live: 0,
	reads: 0,
	returned: 0,
	maxRequest: 0,
	badRequests: 0,
	prohibited: 0,
	countReads: 0,
	validateCalls: 0,
	decoderCalls: 0,
	decoderInput: 0,
	decoderOutput: 0,
	flushes: 0,
	maxDecode: 0,
	decodeBeforeClose: 0,
	fatal: false,
	ignoreBOM: false,
	effects: 0,
	eof: false,
	finalRequest: 0,
	observeReturn: undefined as ((value: Uint8Array) => void) | undefined,
	reset(config: TransportCase = {}) {
		const { bytes, ...options } = config;
		Object.assign(this, {
			config: options,
			bytes: bytes ?? new Uint8Array(Buffer.from(producerText(), "utf8")),
			offset: 0,
			fill: 0,
			fileSizeReads: 0,
			handleSizeReads: 0,
			constructs: 0,
			opens: 0,
			closes: 0,
			live: 0,
			reads: 0,
			returned: 0,
			maxRequest: 0,
			badRequests: 0,
			prohibited: 0,
			countReads: 0,
			validateCalls: 0,
			decoderCalls: 0,
			decoderInput: 0,
			decoderOutput: 0,
			flushes: 0,
			maxDecode: 0,
			decodeBeforeClose: 0,
			fatal: false,
			ignoreBOM: false,
			effects: 0,
			eof: false,
			finalRequest: 0,
		});
	},
	destroy() {
		this.bytes = EMPTY_BYTES;
		this.config = {};
		this.live = 0;
	},
};

function size(values: unknown[] | undefined, n: number): unknown {
	const value = values?.[Math.min(n, values.length - 1)] ?? null;
	if (value === SIZE_THROWS) throw new Error("R2-SIZE-UNAVAILABLE");
	return value;
}
function prohibited(): never {
	transport.prohibited += 1;
	throw new Error("R2-PROHIBITED-FULL-READ-OR-WRITE");
}

export class BoundaryFile {
	constructor(_uri: string) {
		transport.constructs += 1;
		if (transport.config.constructFails) throw new Error("R2-CONSTRUCT-REFUSAL");
	}
	get size(): unknown {
		return size(transport.config.fileSizes, transport.fileSizeReads++);
	}
	text = prohibited;
	bytes = prohibited;
	arrayBuffer = prohibited;
	write = prohibited;
	delete = prohibited;
	create = prohibited;
	open(mode?: string) {
		transport.opens += 1;
		if (mode !== "r") {
			transport.effects += 1;
			throw new Error("R2-NONREADONLY-OPEN");
		}
		if (transport.config.openFails) throw new Error("R2-OPEN-REFUSAL");
		transport.live += 1;
		return {
			get size(): unknown {
				return size(transport.config.handleSizes, transport.handleSizeReads++);
			},
			get offset() {
				return transport.offset;
			},
			set offset(_n: number) {
				prohibited();
			},
			writeBytes: prohibited,
			readBytes(request: number): Uint8Array {
				transport.config.onRead?.();
				transport.reads += 1;
				transport.maxRequest = Math.max(transport.maxRequest, request);
				transport.finalRequest = request;
				if (request !== Math.min(CHUNK_LIMIT - transport.fill, BYTE_LIMIT + 1 - transport.returned))
					transport.badRequests += 1;
				if (request <= 0 || request > CHUNK_LIMIT) throw new Error("R2-UNBOUNDED-REQUEST");
				if (transport.config.readFault === transport.reads) throw new Error("R2-READ-REFUSAL");
				const bad = transport.config.badReturn;
				if (bad === "null") return null as unknown as Uint8Array;
				if (bad === "array") return [] as unknown as Uint8Array;
				if (bad === "view") return new DataView(new ArrayBuffer(1)) as unknown as Uint8Array;
				if (bad === "over") return new Uint8Array(request + 1);
				const parts = transport.config.parts;
				const amount = Math.min(
					request,
					parts?.[(transport.reads - 1) % parts.length] ?? request,
					transport.bytes.length - transport.offset,
				);
				const value = transport.bytes.slice(transport.offset, transport.offset + amount);
				transport.offset += amount;
				transport.returned += amount;
				transport.fill = (transport.fill + amount) % CHUNK_LIMIT;
				if (amount === 0) transport.eof = true;
				transport.observeReturn?.(value);
				return value;
			},
			close() {
				transport.closes += 1;
				if (transport.config.releaseBytesOnClose) transport.bytes = EMPTY_BYTES;
				if (transport.config.closeFails) throw new Error("R2-CLOSE-REFUSAL");
				transport.live -= 1;
			},
		};
	}
}

export function defaultTransportOptions(uri = "file:///r2-synthetic"): RestoreFlowOptions {
	const effect = async () => {
		transport.effects += 1;
	};
	return {
		pickFile: async () => ({ canceled: false, uri }),
		// R2 isolates read-only handle ownership; R4 covers copy deletion separately.
		cleanupPickedCopy: async () => undefined,
		// Deliberately NO readFile. The actual deferred File adapter must run.
		validate(text) {
			transport.validateCalls += 1;
			return validateSnapshotFile(text);
		},
		readCurrentCount: async () => {
			transport.countReads += 1;
			return 2;
		},
		readEntries: async () => {
			transport.effects += 1;
			return [];
		},
		createFilePort: () => ({
			write: effect,
			read: async () => {
				transport.effects += 1;
				return "";
			},
			delete: effect,
			exists: async () => false,
			rename: effect,
		}),
		writeQueue: {
			enqueue: async (job) => {
				transport.effects += 1;
				return await job();
			},
		},
		database: { runAsync: effect },
		meta: { get: async () => null, set: effect, delete: effect },
		draft: {
			discardDraft: () => {
				transport.effects += 1;
			},
		},
		readFolderConfigured: async () => false,
		clock: () => "2026-09-10T09:00:00.000Z",
	};
}

// Observe the actual accumulator writes and chunk-list appends, without rewriting product source.
// Provider returns are weakly identified, never retained by the observer. Only scalar totals survive.
export function observeAccumulation() {
	const Original = globalThis.Uint8Array;
	const push = Array.prototype.push;
	const providerBuffers = new WeakSet<Uint8Array>();
	const originals = new WeakMap<Uint8Array, Uint8Array>();
	let chunkList: unknown[] | undefined;
	let retainedBytes = 0;
	const counters: Accumulation = {
		copied: 0,
		identityErrors: 0,
		sentinelCopies: 0,
		chunks: 0,
		fullChunks: 0,
		partialChunks: 0,
		retainedBytes: 0,
		shortReadRetentions: 0,
		maxAccumulator: 0,
		accumulators: 0,
		chunkListCleared: false,
	};
	transport.observeReturn = (value) => {
		providerBuffers.add(value);
	};
	function copy(value: number) {
		if (value !== transport.bytes[counters.copied]) counters.identityErrors += 1;
		if (counters.copied >= BYTE_LIMIT) counters.sentinelCopies += 1;
		counters.copied += 1;
	}
	globalThis.Uint8Array = new Proxy(Original, {
		construct(target, args) {
			const array = Reflect.construct(target, args) as Uint8Array;
			if (transport.live === 0) return array;
			counters.accumulators += 1;
			counters.maxAccumulator = Math.max(counters.maxAccumulator, array.byteLength);
			const proxy = new Proxy(array, {
				set(targetArray, key, value) {
					if (typeof key === "string" && /^\d+$/.test(key)) copy(value as number);
					return Reflect.set(targetArray, key, value);
				},
				get(targetArray, key) {
					if (key === "set")
						return (source: ArrayLike<number>, offset = 0) => {
							for (let n = 0; n < source.length; n += 1) copy(source[n] as number);
							targetArray.set(source, offset);
						};
					const value = Reflect.get(targetArray, key, targetArray);
					return typeof value === "function" ? value.bind(targetArray) : value;
				},
			});
			originals.set(proxy, array);
			return proxy;
		},
	});
	Array.prototype.push = function (...items: unknown[]) {
		for (const item of items) {
			if (transport.live > 0 && item instanceof Original) {
				chunkList = this;
				counters.chunks = Math.max(counters.chunks, this.length + 1);
				if (providerBuffers.has(item)) counters.shortReadRetentions += 1;
				if (item.byteLength === CHUNK_LIMIT) counters.fullChunks += 1;
				else counters.partialChunks += 1;
				retainedBytes += item.byteLength;
				counters.retainedBytes = Math.max(counters.retainedBytes, retainedBytes);
				// Observe byte identity at the actual retention point as well as at each copy.
				const actual = originals.get(item) ?? item;
				const begin = retainedBytes - item.byteLength;
				for (let n = 0; n < actual.byteLength; n += 1)
					if (actual[n] !== transport.bytes[begin + n]) counters.identityErrors += 1;
			}
		}
		return Reflect.apply(push, this, items);
	};
	return () => {
		globalThis.Uint8Array = Original;
		Array.prototype.push = push;
		transport.observeReturn = undefined;
		counters.chunkListCleared = chunkList === undefined || chunkList.length === 0;
		chunkList = undefined;
		return counters;
	};
}
