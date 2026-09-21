// Story 7.1 remediation wave 1 (sp-7-1-foreign-file-overwrite) — the
// pre-existence ownership guard for the setup path's three fixed file names.
//
// Invariant: writing user data into a user-chosen folder must never silently
// destroy pre-existing content. The platform binding implements the SANCTIONED
// replace semantics (a stale same-name app artifact must never block the next
// proof; SAF rename cannot replace an existing document) with an unconditional
// pre-delete — which is honest only for files the app OWNS. This guard runs
// BEFORE any proof/snapshot write and refuses the folder honestly when a
// target name is occupied by something the app cannot prove it owns:
//
// - `forgetfuldrinker-backup-proof.txt` and `forgetfuldrinker-backup.json.tmp`
//   carry no ownership marker BY DESIGN — any pre-existing file with one of
//   these names is FOREIGN (name-class rule). Residual recorded honestly: a
//   temp orphaned by a fatal process death also matches the name class, so the
//   next setup fails with the frozen reason until the file is removed by the
//   user (conservative — we never delete content we cannot prove is ours).
// - `forgetfuldrinker-backup.json` is app-owned when its content parses as the
//   locked snapshot envelope (`format: "forgetfuldrinker-backup"` — the
//   serializer's format discriminator; version validation stays 7.5's restore
//   concern). A parseable envelope is a sanctioned replace target; anything
//   else — unparseable bytes, a wrong format id, an unreadable file — is
//   FOREIGN (an unreadable file cannot prove ownership either).
//
// A foreign finding fails the setup with the ONE frozen reason (no deletion,
// no overwrite, the button stays live); the classification itself is pure and
// lives with the envelope owner (`isAppOwnedSnapshotText` in serializer.ts).

import { SNAPSHOT_FINAL_FILE_NAME, SNAPSHOT_TEMP_FILE_NAME } from "./atomicity.ts";
import type { FileSystemPort } from "./ports.ts";
import { ROUND_TRIP_PROBE_FILE_NAME } from "./round-trip.ts";
import { isAppOwnedSnapshotText } from "./serializer.ts";

/** The three fixed names the setup path writes, in guard order. */
export const SNAPSHOT_TARGET_FILE_NAMES: readonly string[] = [
	ROUND_TRIP_PROBE_FILE_NAME,
	SNAPSHOT_TEMP_FILE_NAME,
	SNAPSHOT_FINAL_FILE_NAME,
];

export type SnapshotOwnershipGuardResult =
	| { status: "clear" }
	| { status: "foreign"; name: string };

/**
 * The guard over the injected port: for each fixed target name, an existing
 * file must be provably app-owned or the folder is refused. Zero writes, zero
 * deletes — the guard only ever reads (an unreadable existing file is foreign,
 * never deleted).
 */
export async function verifySnapshotTargetOwnership(
	filePort: FileSystemPort,
): Promise<SnapshotOwnershipGuardResult> {
	for (const name of SNAPSHOT_TARGET_FILE_NAMES) {
		let exists = false;
		try {
			exists = await filePort.exists(name);
		} catch {
			// A failed existence probe cannot prove the name is free — refuse
			// conservatively (the honest failed arm; never a blind write).
			return { status: "foreign", name };
		}
		if (!exists) continue;
		if (name !== SNAPSHOT_FINAL_FILE_NAME) {
			// Probe/temp names carry no ownership marker: any occupant is foreign.
			return { status: "foreign", name };
		}
		let content: string;
		try {
			content = await filePort.read(name);
		} catch {
			// An unreadable same-name file cannot prove app ownership — foreign.
			return { status: "foreign", name };
		}
		if (!isAppOwnedSnapshotText(content)) {
			return { status: "foreign", name };
		}
	}
	return { status: "clear" };
}
