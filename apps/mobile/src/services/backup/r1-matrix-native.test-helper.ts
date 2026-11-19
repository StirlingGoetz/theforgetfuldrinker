// Additional observation around the byte-frozen original native double. The
// wrappers delegate each primitive exactly once; no replacement logic here.
import { makeR1Saf, type R1Document, type R1NativeEvent } from "./r1-saf-native.test-helper.ts";

export function makeR1MatrixSaf(initial: Parameters<typeof makeR1Saf>[0]) {
	const saf = makeR1Saf(initial);
	let observer: ((event: R1NativeEvent, documents: R1Document[]) => void) | null = null;
	const file = saf.NativeFile.prototype;
	const directory = saf.NativeDirectory.prototype;
	const notify = (op: R1NativeEvent["op"], name: string, uri: string, stage: "before" | "after") =>
		observer?.({ op, name, uri, stage }, saf.snapshot());
	const read = file.text;
	file.text = async function () {
		const name = this.name;
		notify("read", name, this.uri, "before");
		const result = await read.call(this);
		notify("read", name, this.uri, "after");
		return result;
	};
	const write = file.write;
	file.write = function (bytes: string) {
		const name = this.name;
		notify("write", name, this.uri, "before");
		write.call(this, bytes);
		notify("write", name, this.uri, "after");
	};
	const remove = file.delete;
	file.delete = function () {
		const name = this.name;
		notify("delete", name, this.uri, "before");
		remove.call(this);
		notify("delete", name, this.uri, "after");
	};
	const list = directory.list;
	directory.list = function () {
		notify("list", "*", this.uri, "before");
		const result = list.call(this);
		notify("list", "*", this.uri, "after");
		return result;
	};
	const create = directory.createFile;
	directory.createFile = function (name: string, mime: string) {
		notify("create", name, this.uri, "before");
		let result = create.call(this, name, mime);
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
		destroy() {
			observer = null;
			saf.destroy();
		},
	};
}
