// Additional observation around the URI-keyed native double. The
// wrappers delegate each primitive exactly once; no replacement logic here.
import { makeR1Saf, type R1Document, type R1NativeEvent } from "./r1-saf-native.test-helper.ts";

export function makeR1MatrixSaf(initial: Parameters<typeof makeR1Saf>[0]) {
	const saf = makeR1Saf(initial);
	let observer: ((event: R1NativeEvent, documents: R1Document[]) => void) | null = null;
	let unavailable = false;
	let writeFailure: (() => void) | null = null;
	let primitiveFailure: (() => void) | null = null;
	const file = saf.NativeFile.prototype;
	const directory = saf.NativeDirectory.prototype;
	const notify = (
		op: R1NativeEvent["op"],
		name: string,
		uri: string,
		stage: "before" | "after",
	) => {
		if (unavailable) throw new Error("R1-native/permission-unavailable-during-recovery");
		observer?.({ op, name, uri, stage }, saf.snapshot());
	};
	const read = file.text;
	file.text = async function () {
		const name = this.name;
		notify("read", name, this.uri, "before");
		let result: string;
		try {
			result = await read.call(this);
		} catch (error) {
			primitiveFailure?.();
			throw error;
		}
		notify("read", name, this.uri, "after");
		return result;
	};
	const bytes = file.bytes;
	file.bytes = async function () {
		const name = this.name;
		notify("bytes", name, this.uri, "before");
		let result: Awaited<ReturnType<typeof bytes>>;
		try {
			result = await bytes.call(this);
		} catch (error) {
			primitiveFailure?.();
			throw error;
		}
		notify("bytes", name, this.uri, "after");
		return result;
	};
	const write = file.write;
	file.write = function (bytes: string) {
		const name = this.name;
		notify("write", name, this.uri, "before");
		try {
			write.call(this, bytes);
		} catch (error) {
			writeFailure?.();
			primitiveFailure?.();
			throw error;
		}
		notify("write", name, this.uri, "after");
	};
	const remove = file.delete;
	file.delete = function () {
		const name = this.name;
		notify("delete", name, this.uri, "before");
		try {
			remove.call(this);
		} catch (error) {
			primitiveFailure?.();
			throw error;
		}
		notify("delete", name, this.uri, "after");
	};
	const list = directory.list;
	directory.list = function () {
		notify("list", "*", this.uri, "before");
		let result: ReturnType<typeof list>;
		try {
			result = list.call(this);
		} catch (error) {
			primitiveFailure?.();
			throw error;
		}
		notify("list", "*", this.uri, "after");
		return result;
	};
	const create = directory.createFile;
	directory.createFile = function (name: string, mime: string) {
		notify("create", name, this.uri, "before");
		let result: ReturnType<typeof create>;
		try {
			result = create.call(this, name, mime);
		} catch (error) {
			primitiveFailure?.();
			throw error;
		}
		// The original single-folder double remains frozen. This extension models
		// separate grants with independent document URI namespaces.
		if (!result.uri.startsWith(`${this.uri}/document/`)) {
			const doc = saf.documents.get(result.uri);
			if (doc) {
				saf.documents.delete(result.uri);
				doc.uri = `${this.uri}/document/${result.uri.split("/").at(-1)}`;
				saf.documents.set(doc.uri, doc);
				result = new saf.NativeFile(doc.uri);
			}
		}
		notify("create", name, result.uri, "after");
		return result;
	};
	return {
		...saf,
		observe(next: typeof observer) {
			observer = next;
		},
		setUnavailable(value: boolean) {
			unavailable = value;
		},
		onWriteFailure(callback: typeof writeFailure) {
			writeFailure = callback;
		},
		onPrimitiveFailure(callback: typeof primitiveFailure) {
			primitiveFailure = callback;
		},
		destroy() {
			observer = null;
			unavailable = false;
			writeFailure = null;
			primitiveFailure = null;
			saf.destroy();
		},
	};
}
