// Story 7.1 (DEV Task 3) — the dedicated snapshot ENTRY read seam (the
// palate-read.ts dedicated-seam precedent): the engine's snapshot serializer
// needs FULL stored entry truth, which the byte-frozen Catalog batched SELECT
// (`catalog-read.ts`, 4.1/4.2 anchored pins + the 4.3/4.4 AC6 read-seam fences)
// neither carries nor may ever gain. This seam is a NEW SELECT over the
// `entries` columns in schema order, in the authoritative entry order
// (`activity_at` DESC, `logged_at` DESC, `id` ASC) for deterministic
// serialization. The Catalog listing path and the RQ-4.1 performance read stay
// untouched; `palate-read.ts` is untouched.
//
// Boundary validation follows the house conventions:
//   - `flavor_tags` JSON text is parsed defensively; malformed rows reject the
//     read exactly as the 4.1/4.2 Catalog boundary does (schema CHECK-gated).
//   - Slider columns carry the stored-truth int defense (the palate-read
//     ca-001 convention): explicit `null` is unset; a finite number in [0, 1]
//     is the stored value; anything else (non-number, NaN, ±Infinity,
//     out-of-range corruption) is malformed stored truth → absent (`null`),
//     never thrown and never handed to the engine.
//   - Stored `verdict`: absent/`null` is absence; a present string must be a
//     locked vocabulary verdict or the row rejects the read (the 5.2
//     additive-widening convention). Retired/unknown flavor ids ride verbatim
//     in stored order — the snapshot preserves stored truth, it never resolves
//     display labels (V01-5).
//   - Identity/date columns: nonblank `type`, nonempty `id`, finite-parseable
//     `logged_at`/`activity_at`, or the row rejects the read (partial truth is
//     never serialized).
// SELECT-only by construct; rows are returned in the authoritative order.
import { VERDICTS, type Verdict } from "@forgetfuldrinker/domain";
import { type JournalNotes, readJournal } from "../journal.ts";
import type { RowQuery } from "./draft-read.ts";
export interface BackupRawRow extends Partial<JournalNotes> {
	id: string;
	type: string;
	distillery: string | null;
	expression: string | null;
	name_override: string | null;
	origin: string | null;
	flavor_tags: readonly string[];
	slider_sweet_dry: number | null;
	slider_light_full: number | null;
	slider_smooth_punchy: number | null;
	verdict: Verdict | null;
	notes: string | null;
	price_paid: string | null;
	logged_at: string;
	activity_at: string;
}

/**
 * The dedicated snapshot SELECT — full stored truth in schema column order,
 * authoritative entry order. NEVER the byte-frozen `CATALOG_SELECT` (which
 * gains nothing, ever) and never the palate derivation seam.
 */
const BACKUP_SNAPSHOT_SELECT =
	'SELECT "id", "type", "distillery", "expression", "name_override", "origin", "flavor_tags", "slider_sweet_dry", "slider_light_full", "slider_smooth_punchy", "verdict", "notes", "price_paid", "logged_at", "activity_at", "nose_flavor_tags", "finish_flavor_tags", "finish_afterfeel", "finish_persistence" FROM "entries" ORDER BY "activity_at" DESC, "logged_at" DESC, "id" ASC';

function isNullableString(value: unknown): value is string | null {
	return value === null || typeof value === "string";
}

function parseFlavorTags(value: unknown): readonly string[] {
	if (typeof value === "string") {
		try {
			value = JSON.parse(value) as unknown;
		} catch {
			throw new TypeError("Backup row flavor_tags is invalid");
		}
	}
	if (!Array.isArray(value)) throw new TypeError("Backup row flavor_tags is invalid");
	return value.map((tag) => {
		if (typeof tag !== "string") throw new TypeError("Backup row flavor_tags is invalid");
		return tag;
	});
}

function parseSliderValue(value: unknown): number | null {
	return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1
		? value
		: null;
}

function parseVerdict(value: unknown): Verdict | null {
	if (value === null || value === undefined) return null;
	if (typeof value === "string" && (VERDICTS as readonly string[]).includes(value)) {
		return value as Verdict;
	}
	throw new TypeError("Backup row verdict is invalid");
}

function parseBackupRow(value: unknown): BackupRawRow {
	if (typeof value !== "object" || value === null || Array.isArray(value)) {
		throw new TypeError("Backup row must be an object");
	}
	const row = value as Record<string, unknown>;
	if (typeof row.id !== "string" || row.id.length === 0) {
		throw new TypeError("Backup row id is invalid");
	}
	if (typeof row.type !== "string" || row.type.trim().length === 0) {
		throw new TypeError("Backup row type is invalid");
	}
	for (const field of [
		"distillery",
		"expression",
		"name_override",
		"origin",
		"notes",
		"price_paid",
	] as const) {
		if (!isNullableString(row[field])) throw new TypeError(`Backup row ${field} is invalid`);
	}
	if (typeof row.logged_at !== "string" || !Number.isFinite(Date.parse(row.logged_at))) {
		throw new TypeError("Backup row logged_at is invalid");
	}
	if (typeof row.activity_at !== "string" || !Number.isFinite(Date.parse(row.activity_at))) {
		throw new TypeError("Backup row activity_at is invalid");
	}
	return {
		id: row.id,
		type: row.type,
		distillery: row.distillery as string | null,
		expression: row.expression as string | null,
		name_override: row.name_override as string | null,
		origin: row.origin as string | null,
		flavor_tags: parseFlavorTags(row.flavor_tags),
		slider_sweet_dry: parseSliderValue(row.slider_sweet_dry),
		slider_light_full: parseSliderValue(row.slider_light_full),
		slider_smooth_punchy: parseSliderValue(row.slider_smooth_punchy),
		verdict: parseVerdict(row.verdict),
		notes: row.notes as string | null,
		price_paid: row.price_paid as string | null,
		logged_at: row.logged_at,
		activity_at: row.activity_at,
		...readJournal(row, true),
	};
}

export interface BackupSnapshotReader {
	/** The engine's run-time entry read (the SnapshotEntryReader production seam). */
	readEntries(): Promise<readonly BackupRawRow[]>;
}

/** Binds the dedicated snapshot read seam over the app's RowQuery store seam. */
export function createBackupSnapshotReader(query: RowQuery): BackupSnapshotReader {
	return {
		async readEntries(): Promise<readonly BackupRawRow[]> {
			const rows = await query.queryRows(BACKUP_SNAPSHOT_SELECT, []);
			return rows.map(parseBackupRow);
		},
	};
}
