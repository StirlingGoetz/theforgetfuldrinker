// Read-only acquisition classification. Native folder classification waits behind
// active proof/replacement work; exact ledger recovery runs before any subsequent
// probe or snapshot mutation. A reserved duplicate/directory/proof occupant refuses.
// The replacement controller, not this preliminary guard, decides whether a
// partial F/P/T has durable exact-URI ownership and a separate complete survivor.
// Retained generic atomic-port guards keep their final-format discriminator and
// conservative probe/temp refusal for existing consumers and compatibility tests.

import { SNAPSHOT_FINAL_FILE_NAME, SNAPSHOT_TEMP_FILE_NAME } from "./atomicity.ts";
import type { FileSystemPort } from "./ports.ts";
import { withBackupFileLock } from "./replacement-types.ts";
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
	if (filePort.snapshotDocuments) {
		// Classification is read-only. Exact ledger-based recovery runs in the writer
		// before any proof/replacement, including registered partial F/T fragments.
		return await withBackupFileLock(async () => {
			try {
				const names = [...SNAPSHOT_TARGET_FILE_NAMES, "forgetfuldrinker-backup.previous.json"];
				const seen = new Set<string>();
				for (const item of await filePort.snapshotDocuments!.list()) {
					if (!names.includes(item.name)) continue;
					if (
						item.kind !== "file" ||
						seen.has(item.name) ||
						item.name === ROUND_TRIP_PROBE_FILE_NAME
					) {
						return { status: "foreign", name: item.name };
					}
					seen.add(item.name);
				}
				return { status: "clear" };
			} catch {
				return { status: "foreign", name: SNAPSHOT_FINAL_FILE_NAME };
			}
		});
	}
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
