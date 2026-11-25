// The single static expo-file-system@57.0.2 binding. Android persists the legacy
// SAF directory grant; strict native enumeration/createFile and File text/bytes/write/
// delete resolve actual provider documents. Never synthesize a SAF child path.
// snapshotDocuments supplies exact name/URI handles to the recoverable protocol;
// generic write/rename remain the retained legacy port API, not native replacement.
// Readback checks decoded text against actual UTF-8 bytes, with a fresh exact URI
// lookup before each native operation. Return from write includes stream close,
// not fsync, cloud replication or power-loss durability. The installed SDK has no
// SAF atomic replace. iOS grants remain session-scoped without a bookmark API;
// its relaunch permission behavior and the changed protocol's native evidence
// remain pending. Installed declarations, not newer online SDK examples, control.

import { Directory, File } from "expo-file-system";
import { StorageAccessFramework } from "expo-file-system/legacy";
import { Platform } from "react-native";

import type {
	BackupFolderReference,
	FileSystemPort,
	FolderPickerOutcome,
	FolderPickerPort,
} from "./ports.ts";

const SNAPSHOT_MIME_TYPE = "application/json";

import { listAndroidChildrenStrict } from "./android-strict-tree.ts";
import { isExactUtf8 } from "./replacement-journal.ts";
import type { DocumentIdentity } from "./replacement-types.ts";

/**
 * SAF does NOT take the display name literally: `DocumentFile.createFile(mime,
 * name)` appends the MIME type's own extension when `name` does not already end
 * with one, and `new File(folder, name)` then resolves a DIFFERENT document than
 * the one just created. Passing `application/json` for the round-trip probe
 * therefore wrote `forgetfuldrinker-backup-proof.txt.json` while every later
 * read/delete addressed `…proof.txt` — the 7.1 proof failed at its READ step on
 * device (reproduced on the Project-015 AVD: the folder was granted, the setup
 * reported the frozen "Couldn't use that folder" reason, and the stray probe
 * survived in /sdcard/Documents).
 *
 * The MIME type is derived from the NAME's extension so the two always agree:
 * `.json` snapshots get application/json, everything else text/plain. This is
 * the recorded platform nuance the 7.1 contract left as constructor-level
 * device-pending behaviour — now proven, and pinned by the Android file-port
 * arms in platform.render.test.tsx.
 */
function mimeTypeForName(name: string): string {
	// Everything the engine writes is JSON except the round-trip probe. Both the
	// snapshot names END in `.json` (the temp artifact is `….tmp.json` for exactly
	// this reason), so SAF — which appends the MIME type's extension whenever the
	// display name does not already end with it — stores every name verbatim.
	return name.toLowerCase().endsWith(".json") ? SNAPSHOT_MIME_TYPE : "text/plain";
}

/**
 * Derives the folder display name from the granted URI: the decoded last path
 * segment, with Android's `primary:` storage-root prefix stripped. A blank
 * derivation yields null — the honest not-persisted arm downstream (never an
 * invented name).
 */
function deriveFolderDisplayName(uri: string): string | null {
	const rawSegments = uri.split("/").filter((segment) => segment.length > 0);
	const last = rawSegments[rawSegments.length - 1];
	if (last === undefined) return null;
	let decoded = last;
	try {
		decoded = decodeURIComponent(last);
	} catch {
		// Keep the raw segment — the URI bytes are still a truthful name source.
	}
	const withoutRoot = decoded.startsWith("primary:") ? decoded.slice("primary:".length) : decoded;
	const trimmed = withoutRoot.trim();
	return trimmed.length > 0 ? trimmed : null;
}

async function pickAndroidFolder(): Promise<FolderPickerOutcome> {
	const result = await StorageAccessFramework.requestDirectoryPermissionsAsync(null);
	if (!result.granted) {
		return { granted: false };
	}
	const displayName = deriveFolderDisplayName(result.directoryUri);
	if (displayName === null) {
		return { granted: true, reference: null };
	}
	return {
		granted: true,
		reference: { platform: "android-saf", uri: result.directoryUri, displayName },
	};
}

async function pickIosFolder(): Promise<FolderPickerOutcome> {
	let directory: Directory;
	try {
		directory = await Directory.pickDirectoryAsync();
	} catch {
		// Remediation wave 1 (e7-1-ios-picker-rejection-conflated-cancel) —
		// RECORDED CAVEAT, device-pending: this bare catch maps EVERY
		// `pickDirectoryAsync` rejection to `{ granted: false }`, so a genuine
		// iOS picker failure and a user cancel are indistinguishable below the
		// FolderPickerPort seam — both land on the silent no-op arm. The
		// installed expo-file-system@57.0.2 declarations document only the happy
		// path for `pickDirectoryAsync` (build/internal/NativeFileSystem.types.d.ts
		// L100-103) and provide NO cancel-vs-failure discrimination, so a
		// passthrough heuristic would be invented rather than proven; the
		// conflation is pinned-as-recorded by the wrapper lane
		// (platform.render.test.tsx) and tracked in the story record's
		// pending/no-claim list until device evidence can split the arms.
		// (Android is unaffected: its picker rejection propagates to the page's
		// honest failed arm.)
		return { granted: false };
	}
	const displayName = deriveFolderDisplayName(directory.uri);
	if (displayName === null) {
		return { granted: true, reference: null };
	}
	return {
		granted: true,
		reference: { platform: "ios-bookmark", uri: directory.uri, displayName },
	};
}

/**
 * The OS folder picker requesting a PERSISTED read/write permission (Android SAF
 * `requestDirectoryPermissionsAsync`; iOS file provider per the recorded
 * session-scoped caveat) resolved into the `FolderPickerPort` the engine consumes.
 */
export function createFolderPickerPort(): FolderPickerPort {
	return {
		pickFolder: Platform.OS === "android" ? pickAndroidFolder : pickIosFolder,
	};
}

/**
 * Binds the engine's FileSystemPort to the granted folder: every operation is
 * scoped to the persisted URI (no path escape). `write` replaces a stale same-
 * name file first (a crashed earlier run must never block the next proof);
 * `delete` is idempotent-absent so best-effort cleanups never manufacture
 * failures; `rename` carries the recorded SAF replace nuance above.
 */
export function createFolderFilePort(reference: BackupFolderReference): FileSystemPort {
	// Copy the granted reference: caller mutation cannot redirect an active pass.
	reference = Object.freeze({ ...reference });
	const folder = () => new Directory(reference.uri);

	async function listDocuments(): Promise<DocumentIdentity[]> {
		if (reference.platform === "android-saf") {
			const inventory = await listAndroidChildrenStrict(reference.uri);
			return inventory.children.map(({ name, uri, kind }) => ({ name, uri, kind }));
		}
		return folder()
			.list()
			.map((entry) => {
				if (typeof entry.name !== "string" || typeof entry.uri !== "string") {
					throw new Error("backup document metadata unavailable");
				}
				return {
					name: entry.name,
					uri: entry.uri,
					kind: entry instanceof File ? "file" : "directory",
				};
			});
	}

	/** Android handles come only from a complete, fresh native inventory. */
	const childFor = async (name: string): Promise<File | null> => {
		if (reference.platform !== "android-saf") {
			return (
				(folder()
					.list()
					.find((entry) => entry instanceof File && entry.name === name) as File | undefined) ??
				null
			);
		}
		const inventory = await listDocuments();
		const matches = inventory.filter((entry) => entry.name === name);
		if (matches.length === 0) return null;
		const child = matches[0]!;
		if (
			matches.length !== 1 ||
			child.kind !== "file" ||
			inventory.filter((entry) => entry.uri === child.uri).length !== 1
		)
			throw new Error("backup document identity changed");
		return new File(child.uri);
	};

	async function readExact(name: string, uri?: string): Promise<string> {
		const file = uri === undefined ? await childFor(name) : await exactDocument(name, uri);
		if (file === null) throw new Error(`backup folder has no document named ${name}`);
		const text = await file.text();
		if (reference.platform === "android-saf" || uri !== undefined) {
			const bytes = await (await exactDocument(name, uri ?? file.uri)).bytes();
			if (!isExactUtf8(text, bytes)) throw new Error("backup document UTF-8 readback differs");
		}
		return text;
	}

	return {
		snapshotDocuments: {
			reference,
			async list() {
				return await listDocuments();
			},
			async create(name) {
				const file = folder().createFile(name, mimeTypeForName(name));
				return { name: file.name, uri: file.uri, kind: "file" };
			},
			async read(document) {
				return await readExact(document.name, document.uri);
			},
			async write(document, text) {
				(await exactDocument(document.name, document.uri)).write(text);
			},
			async remove(document) {
				(await exactDocument(document.name, document.uri)).delete();
			},
		},
		async write(name: string, content: string): Promise<void> {
			// A crashed earlier run must never block the next proof: replace any
			// stale same-name document first (resolved through the listing, so the
			// deletion targets a REAL provider document).
			const existing = await childFor(name);
			if (existing !== null) {
				existing.delete();
			}
			// The MIME type must agree with the name (see mimeTypeForName): a
			// mismatched one makes SAF store the document under an EXTENDED name
			// that the subsequent name-addressed read/delete can never resolve.
			const file = folder().createFile(name, mimeTypeForName(name));
			if (reference.platform === "android-saf") {
				if (file.name !== name) throw new Error("backup created document name differs");
				(await exactDocument(name, file.uri)).write(content);
			} else file.write(content);
		},
		async read(name: string): Promise<string> {
			return await readExact(name);
		},
		async delete(name: string): Promise<void> {
			const file = await childFor(name);
			if (file !== null) {
				file.delete();
			}
		},
		async exists(name: string): Promise<boolean> {
			return (await childFor(name)) !== null;
		},
		async rename(fromName: string, toName: string): Promise<void> {
			// SAF has NO rename. `File.rename` delegates to the Java file path
			// (`FileSystemPath.rename` → `javaFile`), which THROWS for `content://`
			// URIs by construction — so every Android backup setup failed at the
			// atomicity seam even after a passing round-trip proof (device-proven on
			// the Project-015 AVD). The provider-level `DocumentFile` rename is not
			// exposed by expo-file-system@57.0.2 at all.
			//
			// The port therefore implements the seam as COPY-THEN-DELETE, in the
			// recorded conservative order: the source bytes are read in full BEFORE
			// the destination is created, the stale destination is removed first, and
			// the source is deleted last. A death before the destination create
			// leaves the snapshot ABSENT (never a half-renamed pair); a death during
			// the destination write is the one window SAF cannot close — the file
			// format's own discriminator (`isAppOwnedSnapshotText`) and the restore
			// validator reject a partial snapshot rather than consuming it.
			const source = await childFor(fromName);
			if (source === null) {
				throw new Error(`backup folder has no document named ${fromName}`);
			}
			const payload =
				reference.platform === "android-saf"
					? await readExact(fromName, source.uri)
					: await source.text();
			const target = await childFor(toName);
			if (target !== null) {
				// SAF cannot overwrite in place: remove the previous snapshot first.
				target.delete();
			}
			const created = folder().createFile(toName, mimeTypeForName(toName));
			if (reference.platform === "android-saf") {
				if (created.name !== toName) throw new Error("backup created document name differs");
				(await exactDocument(toName, created.uri)).write(payload);
			} else created.write(payload);
			// Delete the source through a FRESH lookup: the pre-create handle may be
			// stale once the directory listing changed.
			(await childFor(fromName))?.delete();
		},
	};

	async function exactDocument(name: string, uri: string): Promise<File> {
		if (reference.platform !== "android-saf") {
			const matches = folder()
				.list()
				.filter((entry) => entry.name === name);
			const file = matches[0];
			if (matches.length !== 1 || !(file instanceof File) || file.uri !== uri) {
				throw new Error("backup document identity changed");
			}
			return file;
		}
		const inventory = await listDocuments();
		const matches = inventory.filter((entry) => entry.name === name);
		const file = matches[0];
		if (
			matches.length !== 1 ||
			file?.kind !== "file" ||
			file.uri !== uri ||
			inventory.filter((entry) => entry.uri === uri).length !== 1
		) {
			throw new Error("backup document identity changed");
		}
		return new File(file.uri);
	}
}
