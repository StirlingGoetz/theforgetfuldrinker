// Story 7.1 (DEV Task 2) — the deterministic snapshot serializer (NEW module;
// the scaffold plan's 7.1-UNIT-005 family). Pure / copy-free / store-free /
// IO-free: same entries + exportedAt + record-owned meta in, same bytes out,
// forever — the envelope is LOCKED here for 7.5's restore to consume (strategy
// contract 2; E7-R05/R07).
//
// Envelope (ARCHITECTURE §5.8; story Task 2): { format: "forgetfuldrinker-backup",
// version: 1 or 2, exportedAt, entryCount, entries[], meta } with FIXED key order.
// `meta` carries RECORD-OWNED flags ONLY (today the FR-34 milestone-dismissed
// flag): the transient draft and the device-local meta classes (the backup
// bookkeeping keys, taxonomy versions, first-open) NEVER travel — the serializer
// fail-closed REJECTS any device-local key it is handed, so even a miswired meta
// reader cannot leak device-local state into the user's folder (V01-3). Entries
// ride the dedicated read seam verbatim (stored truth in the authoritative
// order the seam guarantees — never display projections, never re-sorted here).

import { RECORD_OWNED_SNAPSHOT_META_KEYS } from "../../data/record-owned-snapshot-meta.ts";
import { JOURNAL_COLUMNS, validJournal } from "../../journal.ts";
import type { MetaBookkeepingPort, SnapshotRecordMeta } from "./ports.ts";
import { RESTORE_BYTE_LIMIT, utf8Length } from "./snapshot-size.ts";

// Compatibility export; the data layer owns the single authoritative set.
export { RECORD_OWNED_SNAPSHOT_META_KEYS } from "../../data/record-owned-snapshot-meta.ts";

/** The locked snapshot format discriminator (7.5 validates it behind Zod). */
export const SNAPSHOT_FORMAT_ID = "forgetfuldrinker-backup";

/** The locked snapshot format version (integer; bumps are 7.5+ migration territory). */
export const SNAPSHOT_FORMAT_VERSION = 1;
export const JOURNAL_FORMAT_ID = "forgetfuldrinker-backup-v2";
export const JOURNAL_VERSION = 2;
export function supportedSnapshot(format: unknown, version: unknown): boolean {
	return (
		(format === SNAPSHOT_FORMAT_ID && version === SNAPSHOT_FORMAT_VERSION) ||
		(format === JOURNAL_FORMAT_ID && version === JOURNAL_VERSION)
	);
}

/**
 * The device-local meta classes that must NEVER travel in a snapshot (the
 * schema.ts ownership split): the 7.1 backup bookkeeping keys, the 2.5 taxonomy
 * versions, and the 2.4 first-open marker.
 */
export const DEVICE_LOCAL_SNAPSHOT_EXCLUDED_META_KEYS: readonly string[] = [
	"backup_folder_reference",
	"backup_last_timestamp",
	"backup_auto_configured",
	"taxonomy_versions",
	"first_open_done",
];

/**
 * Reads the record-owned meta flags for the snapshot envelope at run time: only
 * keys in the pinned record-owned set whose stored value is EXACTLY the "1"
 * sentinel travel (exact-sentinel counting — a stray value is absence, never
 * fabricated; absent/null never travels).
 */
export async function readRecordOwnedSnapshotMeta(
	meta: MetaBookkeepingPort,
): Promise<SnapshotRecordMeta> {
	const flags: Record<string, string> = {};
	for (const key of RECORD_OWNED_SNAPSHOT_META_KEYS) {
		const value = await meta.get(key);
		if (value === "1") {
			flags[key] = value;
		}
	}
	return flags;
}

function validateInputs(
	entries: readonly unknown[],
	exportedAt: string,
	recordMeta: SnapshotRecordMeta,
): void {
	if (!Array.isArray(entries)) {
		throw new TypeError("Snapshot entries must be an array");
	}
	if (typeof exportedAt !== "string" || exportedAt.trim().length === 0) {
		throw new TypeError("Snapshot exportedAt must be a nonblank ISO 8601 UTC string");
	}
	if (typeof recordMeta !== "object" || recordMeta === null || Array.isArray(recordMeta)) {
		throw new TypeError("Snapshot record meta must be an object");
	}
	for (const key of Object.keys(recordMeta)) {
		if (
			DEVICE_LOCAL_SNAPSHOT_EXCLUDED_META_KEYS.includes(key) ||
			key.startsWith("backup_replacement_journal:")
		) {
			throw new TypeError(`Snapshot meta must never travel device-local key "${key}"`);
		}
	}
}

/**
 * Serializes the snapshot envelope deterministically: fixed key order, meta keys
 * sorted, entries embedded verbatim in the order the dedicated read seam
 * guaranteed (stored truth — never display projections).
 */
export function serializeSnapshot(
	entries: readonly unknown[],
	exportedAt: string,
	recordMeta: SnapshotRecordMeta = {},
): string {
	validateInputs(entries, exportedAt, recordMeta);
	const sortedMeta: Record<string, string> = {};
	for (const key of Object.keys(recordMeta).sort()) {
		const value = recordMeta[key];
		if (typeof value !== "string") {
			throw new TypeError(`Snapshot meta value for "${key}" must be a string`);
		}
		sortedMeta[key] = value;
	}
	// A legacy writer recognizes ownership by format alone. Never put
	// structured observations behind the old discriminator. Empty libraries
	// and legacy-only inputs keep the original envelope and exact bytes.
	const journal = entries.some(
		(row) =>
			row !== null &&
			typeof row === "object" &&
			JOURNAL_COLUMNS.some((key) => Object.hasOwn(row, key)),
	);
	if (
		journal &&
		!entries.every(
			(row) =>
				row !== null && typeof row === "object" && validJournal(row as Record<string, unknown>),
		)
	)
		throw new TypeError("Incomplete journal snapshot");
	const payload = {
		format: journal ? JOURNAL_FORMAT_ID : SNAPSHOT_FORMAT_ID,
		version: journal ? JOURNAL_VERSION : SNAPSHOT_FORMAT_VERSION,
		exportedAt,
		entryCount: entries.length,
		entries: [...entries],
		meta: sortedMeta,
	};
	const text = JSON.stringify(payload);
	// All nonempty snapshots from the migrated store are v2. A previous
	// valid backup must survive if the extra columns push it over the cap.
	// Each UTF-16 code unit costs at most three UTF-8 bytes.
	if (journal && text.length * 3 > RESTORE_BYTE_LIMIT && utf8Length(text) > RESTORE_BYTE_LIMIT)
		throw new RangeError("Journal snapshot exceeds the restore byte limit");
	return text;
}

/**
 * Remediation wave 1 (sp-7-1-foreign-file-overwrite): the ownership classifier
 * for a file already occupying the final snapshot name. App-owned = the text
 * parses as a JSON object whose `format` discriminator is EXACTLY the locked
 * snapshot format id — the marker that makes the file a sanctioned replace
 * target. Everything else (unparseable bytes, a non-object, a foreign format
 * id) is not app-owned. Preserve the legacy format-only classifier for v1.
 * Journal files require the distinct v2 discriminator and exact version.
 * Parse failures degrade to false.
 */
export function isAppOwnedSnapshotText(text: string): boolean {
	if (typeof text !== "string") return false;
	let parsed: unknown;
	try {
		parsed = JSON.parse(text) as unknown;
	} catch {
		return false;
	}
	if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return false;
	const { format, version } = parsed as Record<string, unknown>;
	return (
		format === SNAPSHOT_FORMAT_ID || (format === JOURNAL_FORMAT_ID && version === JOURNAL_VERSION)
	);
}
