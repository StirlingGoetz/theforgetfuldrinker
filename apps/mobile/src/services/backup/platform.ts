// Story 7.1 (DEV Task 5) — the ONE production binding file importing
// expo-file-system@57.0.2 (7.1-STAT-001 ST1-1 single-binding census). Replaces
// the ATDD RED scaffold stub (scaffold-correction convention: replaced, never
// extended).
//
// Verified export surface (Context-Resolution Hierarchy priority 1 — the
// INSTALLED package's declaration files, node_modules/.pnpm/expo-file-system@
// 57.0.2*/…): Android persisted read/write permission rides the LEGACY SAF API
// `StorageAccessFramework.requestDirectoryPermissionsAsync(initialFileUrl?) →
// { granted: false } | { granted: true; directoryUri }` (build/legacy/
// FileSystem.d.ts L319); the modern `File`/`Directory` API is used over
// `content://` URIs — remediation wave 1 re-citation (the api-claim gloss):
// scheme preservation (`file://` OR `content://`) is documented for
// `FileInfo.uri` — "the same as the `fileUri` input parameter and preserves its
// scheme" (build/File.types.d.ts L94) — while the CONSTRUCTOR docs name only
// `file:///` strings (build/Directory.d.ts L9/L27; build/internal/
// NativeFileSystem.types.d.ts L12/L18), so constructor-level `content://`
// behavior stays device-pending (the round-trip proof over the real port is
// the runtime honesty mechanism; the persisted Android permission is exercised
// on-device, pending/no-claim). The API provides `Directory.createFile(name,
// mimeType)`, `File.write(content)` / `text()` / `delete()` / `rename(newName)`
// / `exists` (build/internal/NativeFileSystem.types.d.ts). The iOS candidate is
// the modern `Directory.pickDirectoryAsync()`; its own declaration records that
// an iOS picked directory grants read/write access for the CURRENT APP SESSION
// ONLY (build/internal/NativeFileSystem.types.d.ts L98) and this SDK version
// ships NO security-scoped-bookmark API — so the iOS reference stores the picked
// directory URI and OS-level relaunch persistence stays an explicit
// pending/no-claim obligation (engine-proven: the persisted-reference contract
// and the port seams; device-pending: SAF/bookmark lifetime, E7-R11).
//
// Recorded platform nuance (honest engine-vs-device split): POSIX rename
// replaces an existing target atomically, but SAF document rename cannot
// replace an existing document — the binding's rename deletes an existing
// final snapshot BEFORE renaming the temp into place. A process death in that
// window leaves the snapshot ABSENT (never partial), which is exactly the
// honesty contract the engine's interruption tests pin over the port
// abstraction; the on-device SAF semantics stay pending/no-claim.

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
	const folder = () => new Directory(reference.uri);

	/**
	 * Resolve a child of the granted folder by DISPLAY NAME.
	 *
	 * A SAF child cannot be addressed by composing a path: `new File(directory,
	 * name)` builds a synthetic `content://…/tree/<tree>/<name>` URI, and the
	 * documents provider rejects it (`FileSystemFile.text` → "A folder with the
	 * same name already exists in the file location"). The only portable way to
	 * reach a child is to LIST the granted directory and match its real document
	 * entry — that is what every operation below does (device-proven on the
	 * Project-015 AVD; the previous composed-path form made the 7.1 round-trip
	 * proof fail at its READ step on every real folder).
	 *
	 * A missing child resolves to null; callers own the absent semantics (write
	 * creates, delete is a no-op, read throws the real not-found).
	 */
	const childFor = (name: string): File | null => {
		for (const entry of folder().list()) {
			if (entry instanceof File && entry.name === name) {
				return entry;
			}
		}
		return null;
	};

	return {
		async write(name: string, content: string): Promise<void> {
			// A crashed earlier run must never block the next proof: replace any
			// stale same-name document first (resolved through the listing, so the
			// deletion targets a REAL provider document).
			const existing = childFor(name);
			if (existing !== null) {
				existing.delete();
			}
			// The MIME type must agree with the name (see mimeTypeForName): a
			// mismatched one makes SAF store the document under an EXTENDED name
			// that the subsequent name-addressed read/delete can never resolve.
			const file = folder().createFile(name, mimeTypeForName(name));
			file.write(content);
		},
		async read(name: string): Promise<string> {
			const file = childFor(name);
			if (file === null) {
				throw new Error(`backup folder has no document named ${name}`);
			}
			return await file.text();
		},
		async delete(name: string): Promise<void> {
			const file = childFor(name);
			if (file !== null) {
				file.delete();
			}
		},
		async exists(name: string): Promise<boolean> {
			return childFor(name) !== null;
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
			const source = childFor(fromName);
			if (source === null) {
				throw new Error(`backup folder has no document named ${fromName}`);
			}
			const payload = await source.text();
			const target = childFor(toName);
			if (target !== null) {
				// SAF cannot overwrite in place: remove the previous snapshot first.
				target.delete();
			}
			const created = folder().createFile(toName, mimeTypeForName(toName));
			created.write(payload);
			// Delete the source through a FRESH lookup: the pre-create handle may be
			// stale once the directory listing changed.
			childFor(fromName)?.delete();
		},
	};
}
