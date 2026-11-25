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

/** Explicit selection can leave only these missing-history copies untouched in a new namespace.
 * This predicate is read-only and never manufactures original deletion authority. */
export async function classifySelectedOldAmbiguity(
	documents: import("./replacement-types.ts").SnapshotDocuments,
	context: import("./replacement-types.ts").ReplacementContext,
	fingerprint: string,
): Promise<boolean> {
	const { parseReplacementJournal, sameContent, isCompleteSnapshot, utf8Length } = await import(
		"./replacement-journal.ts"
	);
	const { admitOldJournal } = await import("./replacement-authority.ts");
	const { readConfirmedRecord } = await import("./confirmed-backup.ts");
	const { REPLACEMENT_JOURNAL_PREFIX, REPLACEMENT_AUTHORITY_PREFIX, REPLACEMENT_NAMES } =
		await import("./replacement-types.ts");
	const raw = await context.meta.get(REPLACEMENT_JOURNAL_PREFIX + fingerprint);
	const k = await context.meta.get(REPLACEMENT_AUTHORITY_PREFIX + fingerprint);
	if (raw === null || k !== null) return false;
	const j = parseReplacementJournal(raw, fingerprint, documents.reference);
	try {
		admitOldJournal(j);
		return false;
	} catch {
		/* Only the closed deficits below are selectable. */
	}
	const { F, P, T } = j.roles;
	const source = j.source;
	if (j.bookkeeping || j.phase === "completed" || !source || (j.phase === "established" && !F))
		return false;
	let deficit = false;
	if (P) {
		if (j.phase === "prepared" || !sameContent(P, source)) return false;
		if (P.creatorOperationId !== j.operationId) deficit = true;
	}
	if (
		T &&
		(T.creatorOperationId !== j.operationId ||
			!sameContent(T, j.candidate) ||
			["prepared", "protecting", "protected"].includes(j.phase))
	)
		return false;
	if (F) {
		if (F.creatorOperationId === j.operationId) {
			if (
				!["promoting", "repairing", "established", "needs-recovery"].includes(j.phase) ||
				(!sameContent(F, j.candidate) && !sameContent(F, source))
			)
				return false;
		} else {
			if (JSON.stringify(F) !== JSON.stringify(source)) return false;
			if (["established", "needs-recovery"].includes(j.phase)) deficit = true;
			else if (!["prepared", "protecting", "protected", "staging", "staged"].includes(j.phase))
				return false;
		}
	}
	if (
		!deficit ||
		(source.name !== REPLACEMENT_NAMES.F &&
			source.creatorOperationId !== null &&
			!Object.values(j.roles).some((r) => JSON.stringify(r) === JSON.stringify(source)))
	)
		return false;
	const c = await readConfirmedRecord(context.meta, context.crypto);
	if (
		c?.operationId === j.operationId &&
		(c.fingerprint !== fingerprint ||
			JSON.stringify(c.final) !== JSON.stringify(F) ||
			!c.candidate ||
			!sameContent(c.candidate, j.candidate))
	)
		return false;
	const inventory = await documents.list();
	const names = Object.values(REPLACEMENT_NAMES);
	const expected = Object.values(j.roles).filter(
		(r): r is NonNullable<typeof source> => r !== null,
	);
	if (!expected.some((r) => r.uri === source.uri)) {
		if (inventory.some((d) => d.name === source.name && d.uri === source.uri))
			expected.push(source);
		else if (
			source.name !== REPLACEMENT_NAMES.F ||
			!P ||
			!sameContent(P, source) ||
			!["promoting", "repairing", "established", "needs-recovery"].includes(j.phase)
		)
			return false;
	}
	const seen = new Set<string>();
	for (const d of inventory) {
		if (
			d.name === "forgetfuldrinker-backup-proof.txt" ||
			names.some((name) => d.name.startsWith(name) && d.name !== name)
		)
			return false;
		if (!names.includes(d.name as never)) continue;
		if (d.kind !== "file" || seen.has(d.name)) return false;
		seen.add(d.name);
		const receipt = expected.find((r) => r.name === d.name && r.uri === d.uri);
		if (!receipt || inventory.filter((item) => item.uri === d.uri).length !== 1) return false;
		const text = await documents.read(d);
		if (
			!isCompleteSnapshot(text) ||
			utf8Length(text) !== receipt.byteLength ||
			(await context.crypto.sha256(text)) !== receipt.sha256
		)
			return false;
	}
	if (
		!expected.every((r) =>
			inventory.some((d) => d.name === r.name && d.uri === r.uri && d.kind === "file"),
		)
	)
		return false;
	return (
		(await context.meta.get(REPLACEMENT_JOURNAL_PREFIX + fingerprint)) === raw &&
		(await context.meta.get(REPLACEMENT_AUTHORITY_PREFIX + fingerprint)) === null
	);
}
