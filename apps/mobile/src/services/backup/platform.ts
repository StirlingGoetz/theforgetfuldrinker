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
	const fileFor = (name: string) => new File(folder(), name);
	return {
		async write(name: string, content: string): Promise<void> {
			const existing = fileFor(name);
			if (existing.exists) {
				existing.delete();
			}
			const file = folder().createFile(name, SNAPSHOT_MIME_TYPE);
			file.write(content);
		},
		async read(name: string): Promise<string> {
			return await fileFor(name).text();
		},
		async delete(name: string): Promise<void> {
			const file = fileFor(name);
			if (file.exists) {
				file.delete();
			}
		},
		async exists(name: string): Promise<boolean> {
			return fileFor(name).exists;
		},
		async rename(fromName: string, toName: string): Promise<void> {
			const target = fileFor(toName);
			if (target.exists) {
				// SAF cannot rename over an existing document (recorded nuance):
				// remove the previous snapshot first — a death in this window leaves
				// the snapshot ABSENT, never partial.
				target.delete();
			}
			fileFor(fromName).rename(toName);
		},
	};
}
