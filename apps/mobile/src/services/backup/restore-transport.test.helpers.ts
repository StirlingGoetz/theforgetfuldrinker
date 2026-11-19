// SDK boundary double, not a replacement transport implementation. No eager read succeeds.

import { validateSnapshotFile } from "./restore-decisions.ts";
import type { RestoreFlowOptions } from "./restore-flow.ts";
import { BYTE_LIMIT, CHUNK_LIMIT, producerText } from "./restore-security.test.helpers.ts";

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
};

export const transport = {
	config: {} as TransportCase,
	bytes: new Uint8Array(),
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
	reset(config: TransportCase = {}) {
		Object.assign(this, {
			config,
			bytes: config.bytes ?? new Uint8Array(Buffer.from(producerText(), "utf8")),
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
		});
	},
	destroy() {
		this.bytes = new Uint8Array();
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
				return value;
			},
			close() {
				transport.closes += 1;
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
