// Story 7.1 device-defect coverage (2026-10-22, Project-015 AVD) — the Android
// SAF file port. This lane did not exist, which is exactly why two real defects
// reached the device:
//
//   1. `write` passed `application/json` for EVERY artifact. SAF's
//      `DocumentFile.createFile(mime, name)` appends the MIME type's own
//      extension when the name does not already end with one, so the round-trip
//      probe was stored as `…proof.txt.json` while every read/delete addressed
//      `…proof.txt`; the 7.1 proof failed at its READ step on every real folder.
//   2. `new File(directory, name)` composes a SYNTHETIC
//      `content://…/tree/<tree>/<name>` URI. The documents provider does not
//      resolve it (`FileSystemFile.text` rejects with "A folder with the same
//      name already exists in the file location"), so no SAF child was ever
//      addressable. Children must be resolved by LISTING the granted directory.
//
// Both are pinned here as behaviour over an in-memory SAF double: real child
// `File` objects, a mutable document set, and a `createFile` that behaves like
// `DocumentFile.createFile`.
import assert from "node:assert/strict";
import { afterEach, describe, jest, test } from "@jest/globals";

interface FakeDocument {
	name: string;
	content: string;
}

const ENCODED_TREE = "content://com.android.externalstorage.documents/tree/primary%3ADocuments";

/**
 * Build a SAF-shaped `Directory` double over a mutable document set. `list()`
 * returns real child objects whose `name` is the provider's display name, so
 * name matching works exactly as it does on device.
 */
function makeSafDouble(initial: FakeDocument[] = []) {
	const docs = new Map<string, FakeDocument>(initial.map((d) => [d.name, d]));
	const created: Array<{ name: string; mimeType: string | null }> = [];
	const deleted: string[] = [];
	const renamed: Array<{ from: string; to: string }> = [];

	class FakeFile {
		name: string;
		constructor(name: string) {
			this.name = name.startsWith(`${ENCODED_TREE}/document/`)
				? decodeURIComponent(name.slice(`${ENCODED_TREE}/document/`.length))
				: name;
		}
		get uri(): string {
			return `${ENCODED_TREE}/document/${encodeURIComponent(this.name)}`;
		}
		get exists(): boolean {
			return docs.has(this.name);
		}
		async text(): Promise<string> {
			const doc = docs.get(this.name);
			if (doc === undefined) {
				throw new Error("A folder with the same name already exists in the file location");
			}
			return doc.content;
		}
		async bytes(): Promise<Uint8Array> {
			return new TextEncoder().encode(await this.text());
		}
		write(content: string): void {
			docs.set(this.name, { name: this.name, content });
		}
		delete(): void {
			deleted.push(this.name);
			docs.delete(this.name);
		}
		rename(to: string): void {
			renamed.push({ from: this.name, to });
			const doc = docs.get(this.name);
			docs.delete(this.name);
			if (doc !== undefined) docs.set(to, { ...doc, name: to });
		}
	}

	// `instanceof File` is how the port recognises child documents, so the
	// double's File constructor must be the SAME identity the module under test
	// receives through its mock.
	const directory = {
		list: () => [...docs.keys()].map((name) => new FakeFile(name)),
		createFile: (name: string, mimeType: string | null) => {
			created.push({ name, mimeType });
			// Native createFile creates the empty document before returning its handle.
			docs.set(name, { name, content: "" });
			return new FakeFile(name);
		},
	};
	return { directory, FileCtor: FakeFile, created, deleted, renamed, docs };
}

function loadPort(directory: unknown, FileCtor: unknown) {
	let port: ReturnType<typeof import("./platform.ts").createFolderFilePort> | undefined;
	jest.resetModules();
	jest.isolateModules(() => {
		// Host transport only: one actual backing fixture listing, no native/provider credit.
		jest.doMock("expo", () => ({
			requireNativeModule: (name: string) => {
				assert.equal(name, "Project015BackupTree");
				return {
					listChildrenStrict: async (grant: string) => ({
						grant,
						children: (directory as { list(): Array<{ name: string; uri: string }> })
							.list()
							.map((file) => ({
								documentId: decodeURIComponent(file.uri.split("/document/")[1]!),
								name: file.name,
								uri: file.uri,
								mimeType: "application/json",
								kind: "file",
							})),
					}),
				};
			},
		}));
		jest.doMock("expo-file-system", () => ({
			Directory: jest.fn(() => directory),
			File: FileCtor,
		}));
		jest.doMock("expo-file-system/legacy", () => ({
			StorageAccessFramework: { requestDirectoryPermissionsAsync: jest.fn() },
		}));
		jest.doMock("react-native", () => ({ Platform: { OS: "android" } }));
		port = (require("./platform.ts") as typeof import("./platform.ts")).createFolderFilePort({
			platform: "android-saf",
			uri: ENCODED_TREE,
			displayName: "Documents",
		});
	});
	if (port === undefined) throw new Error("port not constructed");
	return port;
}

describe("7.1 device-defect — the Android SAF file port", () => {
	afterEach(() => {
		for (const name of ["expo", "expo-file-system", "expo-file-system/legacy", "react-native"])
			jest.dontMock(name);
		jest.resetModules();
		jest.restoreAllMocks();
	});
	test("7.1-DEV-A1 [P0] each artifact is created with a MIME type that MATCHES its extension, so SAF never extends the display name", async () => {
		const saf = makeSafDouble();
		const port = loadPort(saf.directory, saf.FileCtor);
		await port.write("forgetfuldrinker-backup.json", "{}");
		await port.write("forgetfuldrinker-backup.tmp.json", "{}");
		await port.write("forgetfuldrinker-backup-proof.txt", "probe");
		assert.deepEqual(saf.created, [
			{ name: "forgetfuldrinker-backup.json", mimeType: "application/json" },
			// The snapshot's TEMP artifact carries `.json` inside its suffix chain,
			// so its content class is still JSON. Classifying it as text/plain made
			// SAF store it as `…json.tmp.txt`, and the atomic rename then failed
			// against a name that existed — setup broke AFTER a passing proof.
			{ name: "forgetfuldrinker-backup.tmp.json", mimeType: "application/json" },
			{ name: "forgetfuldrinker-backup-proof.txt", mimeType: "text/plain" },
		]);
	});

	test("7.1-DEV-A2 [P0] a written document is READABLE and DELETABLE by its own name — the round-trip proof can complete", async () => {
		const saf = makeSafDouble();
		const port = loadPort(saf.directory, saf.FileCtor);
		await port.write("forgetfuldrinker-backup-proof.txt", "probe");
		assert.equal(await port.read("forgetfuldrinker-backup-proof.txt"), "probe");
		assert.equal(await port.exists("forgetfuldrinker-backup-proof.txt"), true);
		await port.delete("forgetfuldrinker-backup-proof.txt");
		assert.equal(await port.exists("forgetfuldrinker-backup-proof.txt"), false);
		assert.deepEqual(saf.deleted, ["forgetfuldrinker-backup-proof.txt"]);
	});

	test("7.1-DEV-A3 [P0] children resolve through the directory LISTING, never a composed path — a nested tree path would find nothing", async () => {
		// A pre-existing document (as after a previous backup) must be addressable
		// without composing any URI: the port only ever asks the folder to list.
		const saf = makeSafDouble([{ name: "forgetfuldrinker-backup.json", content: '{"held":1}' }]);
		const port = loadPort(saf.directory, saf.FileCtor);
		assert.equal(await port.exists("forgetfuldrinker-backup.json"), true);
		assert.equal(await port.read("forgetfuldrinker-backup.json"), '{"held":1}');
	});

	test("7.1-DEV-A4 [P1] a missing document reads as a real failure and deletes as a no-op (idempotent-absent)", async () => {
		const saf = makeSafDouble();
		const port = loadPort(saf.directory, saf.FileCtor);
		await assert.rejects(() => port.read("absent.json"));
		await assert.doesNotReject(() => port.delete("absent.json"));
		assert.equal(await port.exists("absent.json"), false);
		assert.deepEqual(saf.deleted, []);
	});

	test("7.1-DEV-A5 [P0] rename copies then deletes (SAF has no rename): the destination holds the source bytes and the source is gone", async () => {
		const saf = makeSafDouble([
			{ name: "forgetfuldrinker-backup.tmp.json", content: '{"new":1}' },
			{ name: "forgetfuldrinker-backup.json", content: '{"old":1}' },
		]);
		const port = loadPort(saf.directory, saf.FileCtor);
		await port.rename("forgetfuldrinker-backup.tmp.json", "forgetfuldrinker-backup.json");
		// `File.rename` delegates to expo's Java path and THROWS for content:// URIs,
		// so the port must never call it — no provider rename is attempted.
		assert.deepEqual(saf.renamed, []);
		// The destination carries the source bytes and the source is removed.
		assert.equal(await port.read("forgetfuldrinker-backup.json"), '{"new":1}');
		assert.equal(await port.exists("forgetfuldrinker-backup.tmp.json"), false);
		// The copy is created with a MIME type matching its extension, so SAF keeps
		// the exact final name.
		assert.equal(
			saf.created.some(
				(c) => c.name === "forgetfuldrinker-backup.json" && c.mimeType === "application/json",
			),
			true,
		);
	});

	test("7.1-DEV-A6 [P1] writing over an existing snapshot replaces it instead of leaving two documents", async () => {
		const saf = makeSafDouble([{ name: "forgetfuldrinker-backup.json", content: "old" }]);
		const port = loadPort(saf.directory, saf.FileCtor);
		await port.write("forgetfuldrinker-backup.json", "new");
		assert.deepEqual(saf.deleted, ["forgetfuldrinker-backup.json"]);
		assert.equal(await port.read("forgetfuldrinker-backup.json"), "new");
	});
});
