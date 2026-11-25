// Exact SDK boundary double. File construction references paths, never creates.
import assert from "node:assert/strict";
import { RESTORE_BYTE_LIMIT } from "./restore-admission.ts";
import {
	R4_COPY,
	R4_EXPORT,
	R4_TEXT,
	type restoreFixture,
} from "./restore-cache-cleanup.test.helpers.ts";

type OwnedFiles = Pick<ReturnType<typeof restoreFixture>, "files" | "events">;
export const sdk = {
	owned: undefined as OwnedFiles | undefined,
	readFault: false,
	closeFault: false,
	sizeFault: false,
	openFault: false,
	deleteFault: false,
	writeFault: false,
	live: 0,
	closes: 0,
	reset(owned: OwnedFiles) {
		this.owned = owned;
		this.readFault = false;
		this.closeFault = false;
		this.sizeFault = false;
		this.openFault = false;
		this.deleteFault = false;
		this.writeFault = false;
		this.live = 0;
		this.closes = 0;
	},
	destroy() {
		this.owned = undefined;
		this.live = 0;
	},
};

export class CacheBoundaryFile {
	readonly uri: string;
	constructor(...parts: string[]) {
		this.uri = parts.length === 1 ? parts[0]! : `${parts[0]!.replace(/\/$/, "")}/${parts[1]}`;
		sdk.owned!.events.push(`construct:${this.uri}`);
	}
	get exists() {
		return sdk.owned!.files.has(this.uri);
	}
	get size() {
		return sdk.sizeFault
			? RESTORE_BYTE_LIMIT + 1
			: Buffer.byteLength(sdk.owned!.files.get(this.uri) ?? "");
	}
	open(mode?: string) {
		assert.equal(this.uri, R4_COPY, "R4-READ-EXACT-COPIED-URI");
		assert.equal(mode, "r", "R4-READONLY-OPEN");
		sdk.owned!.events.push("open:r");
		if (sdk.openFault) throw new Error("R4-OPEN");
		sdk.live++;
		const original = sdk.owned!.files.get(this.uri)!;
		const bytes = Buffer.from(original);
		let offset = 0;
		return {
			size: bytes.length,
			readBytes(n: number) {
				sdk.owned!.events.push("read-bytes");
				assert.equal(sdk.owned!.files.get(R4_COPY), original, "R4-READ-UNCHANGED-BYTES");
				if (sdk.readFault) throw new Error("R4-READ");
				const part = new Uint8Array(bytes.subarray(offset, offset + n));
				offset += part.length;
				return part;
			},
			close() {
				sdk.closes++;
				sdk.owned!.events.push("close");
				if (sdk.closeFault) throw new Error("R4-CLOSE");
				sdk.live--;
			},
		};
	}
	write(content: string) {
		assert.equal(this.uri, R4_EXPORT, "R4-WRITE-ONLY-APP-CACHE");
		sdk.owned!.events.push(`write:${this.uri}`);
		sdk.owned!.files.set(this.uri, sdk.writeFault ? "partial bytes" : content);
		if (sdk.writeFault) throw new Error("R4-CREATE-THEN-THROW");
	}
	delete() {
		sdk.owned!.events.push(`delete:${this.uri}`);
		assert.ok([R4_COPY, R4_EXPORT].includes(this.uri), "R4-NO-FOREIGN-DELETION");
		if (sdk.deleteFault) throw new Error("R4-DELETE");
		if (!sdk.owned!.files.delete(this.uri)) throw new Error("R4-MISSING-COPY");
	}
}

export function sdkModule() {
	return {
		File: CacheBoundaryFile,
		Paths: { cache: "file:///app-cache/" },
		FileMode: { ReadOnly: "r" },
	};
}
export function copiedAsset() {
	return {
		canceled: false as const,
		assets: [{ uri: R4_COPY, name: "original.json", lastModified: 0 }],
	};
}

export function resetCopy() {
	sdk.owned!.files.set(R4_COPY, R4_TEXT);
}
