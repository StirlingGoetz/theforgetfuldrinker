// URI-keyed persistent native double ONLY. Production platform.ts performs all
// file-port resolution/copy/deletion. Production atomicity.ts owns the pipeline.
import { jest } from "@jest/globals";
import { R1_REFERENCE } from "./r1-atdd-fixtures.ts";

export type R1Document = {
	uri: string;
	name: string;
	bytes: string;
	/** Optional provider bytes, including sequences which cannot be represented by a JS string. */
	rawBytes?: number[];
	mime: string;
	kind: "file" | "directory";
};
export type R1NativeEvent = {
	op: "list" | "read" | "bytes" | "write" | "create" | "delete";
	name: string;
	uri: string;
	stage: "before" | "after";
};
export type R1FaultVariant =
	| "reject-before"
	| "effect-then-throw"
	| "cut-before"
	| "cut-after"
	| "partial-then-throw"
	| "close-then-throw"
	| "empty-then-throw"
	| "short"
	| "same-length-wrong-bytes"
	| "invalid-envelope"
	| "invalid-utf8"
	| "trailing-garbage"
	| "wrong-suffix"
	| "wrong-uri"
	| "duplicate-name";
export type R1Fault = {
	op: R1NativeEvent["op"];
	name: string;
	variant: R1FaultVariant;
	occurrence?: number;
	uri?: string;
};

export function makeR1Saf(
	initial: Array<Pick<R1Document, "name" | "bytes"> & Partial<R1Document>> = [],
) {
	const documents = new Map<string, R1Document>();
	const events: R1NativeEvent[] = [];
	const durableCuts: R1Document[][] = [];
	let sequence = 0;
	let offline = false;
	let fault: R1Fault | null = null;
	let hits = 0;
	let fired = 0;
	const createdBytes: string[] = [];
	const seed = (
		input: Pick<R1Document, "name" | "bytes"> & Partial<R1Document> & { parentUri?: string },
	) => {
		// A creation belongs to the exact directory that performed it. The default
		// parent keeps every historical root-grant URI byte-identical; a second
		// selected folder therefore mints children under its own real tree.
		const parent = input.parentUri ?? R1_REFERENCE.uri;
		const uri = input.uri ?? `${parent}/document/fixture-${++sequence}`;
		const doc: R1Document = {
			uri,
			name: input.name,
			bytes: input.bytes,
			mime: input.mime ?? "application/json",
			kind: input.kind ?? "file",
			...(input.rawBytes ? { rawBytes: [...input.rawBytes] } : {}),
		};
		documents.set(uri, doc);
		return doc;
	};
	for (const doc of initial) seed(doc);
	const snapshot = () =>
		[...documents.values()].map((doc) => ({
			...doc,
			...(doc.rawBytes ? { rawBytes: [...doc.rawBytes] } : {}),
		}));
	const failure = () => new Error(`R1-native/${fault?.op}/${fault?.name}/${fault?.variant}`);
	const event = (
		op: R1NativeEvent["op"],
		name: string,
		uri: string,
		stage: R1NativeEvent["stage"],
	) => {
		if (offline)
			throw new Error("R1-native/process-cut: discarded continuation cannot mutate provider");
		events.push({ op, name, uri, stage });
		const target = fault?.op === op && fault.name === name && (!fault.uri || fault.uri === uri);
		if (stage === "before" && target) hits++;
		return target && hits === (fault?.occurrence ?? 1) && fired === 0;
	};
	const interrupt = (matched: boolean, stage: "before" | "after") => {
		if (!matched || fault === null) return;
		if (fault.variant === `cut-${stage}`) {
			fired++;
			durableCuts.push(snapshot());
			offline = true;
			throw failure();
		}
		if (
			(stage === "before" && fault.variant === "reject-before") ||
			(stage === "after" &&
				["effect-then-throw", "close-then-throw", "empty-then-throw"].includes(fault.variant))
		) {
			fired++;
			throw failure();
		}
	};
	const lookup = (uri: string) => {
		const doc = documents.get(uri);
		if (!doc) throw new Error("R1-native/missing-real-document-uri");
		return doc;
	};
	let readGate: {
		name: string;
		op?: "read" | "bytes";
		entered: ReturnType<typeof import("./r1-atdd-fixtures.ts").r1Deferred<void>>;
		released: ReturnType<typeof import("./r1-atdd-fixtures.ts").r1Deferred<void>>;
	} | null = null;
	class NativeFile {
		uri: string;
		constructor(uri: string) {
			this.uri = uri;
		}
		get name() {
			return lookup(this.uri).name;
		}
		get exists() {
			return documents.has(this.uri);
		}
		get size() {
			const doc = lookup(this.uri);
			return doc.rawBytes?.length ?? Buffer.byteLength(doc.bytes, "utf8");
		}
		async text() {
			const doc = lookup(this.uri);
			const matched = event("read", doc.name, this.uri, "before");
			interrupt(matched, "before");
			if (readGate?.name === doc.name && (readGate.op ?? "read") === "read") {
				const held = readGate;
				held.entered.resolve();
				await held.released.promise;
			}
			let bytes = doc.rawBytes ? Buffer.from(doc.rawBytes).toString("utf8") : doc.bytes;
			if (
				matched &&
				fault &&
				[
					"short",
					"same-length-wrong-bytes",
					"invalid-envelope",
					"invalid-utf8",
					"trailing-garbage",
				].includes(fault.variant)
			) {
				const variants = {
					short: bytes.slice(0, -2),
					"same-length-wrong-bytes": `!${bytes.slice(1)}`,
					"invalid-envelope": "{}",
					"invalid-utf8": "\uFFFD",
					"trailing-garbage": `${bytes}!`,
				};
				bytes = variants[fault.variant as keyof typeof variants];
				fired++;
			}
			event("read", doc.name, this.uri, "after");
			interrupt(matched, "after");
			return bytes;
		}
		write(bytes: string) {
			const doc = lookup(this.uri);
			const matched = event("write", doc.name, this.uri, "before");
			interrupt(matched, "before");
			if (matched && fault?.variant === "partial-then-throw") {
				doc.bytes = bytes.slice(0, Math.floor(bytes.length / 3));
				delete doc.rawBytes;
				fired++;
				throw failure();
			}
			doc.bytes = bytes;
			delete doc.rawBytes;
			createdBytes.push(bytes);
			event("write", doc.name, this.uri, "after");
			interrupt(matched, "after");
		}
		async bytes() {
			const doc = lookup(this.uri);
			const matched = event("bytes", doc.name, this.uri, "before");
			interrupt(matched, "before");
			if (readGate?.name === doc.name && readGate.op === "bytes") {
				const held = readGate;
				held.entered.resolve();
				await held.released.promise;
			}
			let bytes = new Uint8Array(doc.rawBytes ?? Buffer.from(doc.bytes, "utf8"));
			if (matched && fault) {
				const variants: Partial<Record<R1FaultVariant, Uint8Array>> = {
					short: bytes.slice(0, -1),
					"same-length-wrong-bytes": Uint8Array.from(bytes, (byte, index) =>
						index === 0 ? byte ^ 1 : byte,
					),
					"invalid-envelope": new Uint8Array(Buffer.from("{}")),
					"invalid-utf8": new Uint8Array([0xc3, 0x28]),
					"trailing-garbage": new Uint8Array([...bytes, 0x21]),
				};
				const replacement = variants[fault.variant];
				if (replacement) {
					bytes = Uint8Array.from(replacement);
					fired++;
				}
			}
			event("bytes", doc.name, this.uri, "after");
			interrupt(matched, "after");
			return bytes;
		}
		delete() {
			const doc = lookup(this.uri);
			const matched = event("delete", doc.name, this.uri, "before");
			interrupt(matched, "before");
			documents.delete(this.uri);
			event("delete", doc.name, this.uri, "after");
			interrupt(matched, "after");
		}
		rename() {
			throw new Error("R1-native/SAF-has-no-POSIX-rename");
		}
	}
	class NativeDirectory {
		uri: string;
		constructor(uri: string) {
			this.uri = uri;
		}
		list() {
			const matched = event("list", "*", this.uri, "before");
			interrupt(matched, "before");
			const result = [...documents.values()]
				.filter((doc) => doc.uri.startsWith(this.uri))
				.map((doc) =>
					doc.kind === "file" ? new NativeFile(doc.uri) : new NativeDirectory(doc.uri),
				);
			event("list", "*", this.uri, "after");
			interrupt(matched, "after");
			return result;
		}
		createFile(name: string, mime: string) {
			const matched = event("create", name, this.uri, "before");
			interrupt(matched, "before");
			const suffix = mime === "application/json" ? ".json" : ".txt";
			let actualName = name.endsWith(suffix) ? name : `${name}${suffix}`;
			if (matched && fault?.variant === "wrong-suffix") {
				actualName += ".json";
				fired++;
			}
			const doc = seed({ name: actualName, bytes: "", mime, parentUri: this.uri });
			if (matched && fault?.variant === "duplicate-name") {
				seed({ name: actualName, bytes: "", mime, parentUri: this.uri });
				fired++;
			}
			event("create", name, doc.uri, "after");
			interrupt(matched, "after");
			if (matched && fault?.variant === "wrong-uri") {
				fired++;
				return new NativeFile(`${this.uri}/unreturned-document`);
			}
			return new NativeFile(doc.uri);
		}
	}
	return {
		documents,
		events,
		durableCuts,
		createdBytes,
		seed,
		snapshot,
		NativeFile,
		NativeDirectory,
		arm(next: R1Fault) {
			fault = next;
			hits = 0;
			fired = 0;
		},
		faultHits: () => fired,
		setReadGate(gate: typeof readGate) {
			readGate = gate;
		},
		reopen() {
			offline = false;
			fault = null;
			hits = 0;
			fired = 0;
			readGate = null;
		},
		destroy() {
			readGate?.released.resolve();
			readGate = null;
			documents.clear();
			events.length = 0;
			durableCuts.length = 0;
			createdBytes.length = 0;
		},
	};
}

/** Host finite-provider transport; each caller supplies its own backing fixture. */
export function r1FiniteProviderModule(saf: ReturnType<typeof makeR1Saf>, name: string) {
	if (name !== "Project015BackupTree") throw new Error("unexpected native module");
	return {
		listChildrenStrict: async (grant: string) => ({
			grant,
			children: new saf.NativeDirectory(grant).list().map((handle) => {
				const raw = saf.documents.get(handle.uri);
				// Preserve the original malformed-metadata plant at this admitted
				// host transport boundary; do not turn it into an incidental TypeError.
				if (
					typeof (handle as { name?: unknown }).name !== "string" ||
					typeof handle.uri !== "string" ||
					!raw
				)
					throw new Error("backup document metadata unavailable");
				return {
					documentId: decodeURIComponent(handle.uri.split("/document/")[1]!),
					name: raw.name,
					uri: handle.uri,
					mimeType: raw.mime,
					kind: raw.kind,
				};
			}),
		}),
	};
}

export type R1StrictTransportFactory = (saf: ReturnType<typeof makeR1Saf>) => {
	requireNativeModule(name: string): unknown;
};

export function loadR1Production(
	saf: ReturnType<typeof makeR1Saf>,
	strictTransportFactory?: R1StrictTransportFactory,
) {
	let modules!: {
		platform: typeof import("./platform.ts");
		atomicity: typeof import("./atomicity.ts");
		ownership: typeof import("./ownership.ts");
		serializer: typeof import("./serializer.ts");
		writer: typeof import("./writer-runtime.ts");
		auto: typeof import("./auto-snapshot.ts");
		change: typeof import("./change-folder-flow.ts");
		replacement: typeof import("./replacement.ts");
		context: typeof import("./replacement-context.ts");
	};
	jest.resetModules();
	jest.isolateModules(() => {
		jest.doMock("expo", () =>
			strictTransportFactory
				? strictTransportFactory(saf)
				: {
						__r1FiniteProviderDefault: true,
						requireNativeModule: (name: string) => r1FiniteProviderModule(saf, name),
					},
		);
		jest.doMock("expo-file-system", () => ({
			Directory: saf.NativeDirectory,
			File: saf.NativeFile,
		}));
		jest.doMock("expo-file-system/legacy", () => ({
			StorageAccessFramework: {
				requestDirectoryPermissionsAsync: async () => ({
					granted: true,
					directoryUri: R1_REFERENCE.uri,
				}),
			},
		}));
		jest.doMock("react-native", () => ({ Platform: { OS: "android" } }));
		modules = {
			platform: require("./platform.ts"),
			atomicity: require("./atomicity.ts"),
			ownership: require("./ownership.ts"),
			serializer: require("./serializer.ts"),
			writer: require("./writer-runtime.ts"),
			auto: require("./auto-snapshot.ts"),
			change: require("./change-folder-flow.ts"),
			replacement: require("./replacement.ts"),
			context: require("./replacement-context.ts"),
		};
	});
	return modules;
}
