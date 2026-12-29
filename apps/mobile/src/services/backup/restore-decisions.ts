// Restore admission is pure/copy-free/store-free: UTF8 bytes and iterative
// depth admission precede one parse, root/version/key gates, then fail-fast
// scalar/row/tag/meta predicates. Rejections retain one fixed reason only.
// The parsed entry graph is retained verbatim; no aggregate Zod parse/clone.
// Existing field limits, uncapped free text/flavor cardinality, exact facts,
// confirmation and explicit version reasons are preserved under R2/S1.
// Optional write-observation ports are checked structurally and never invoked.

import { VERDICTS } from "@forgetfuldrinker/domain";
import { JOURNAL_COLUMNS, type JournalNotes, validJournal } from "../../journal.ts";

import type { FileSystemPort, MetaBookkeepingPort } from "./ports.ts";
import { admitRestoreText, createRestoreBudget, inspectRestoreShape } from "./restore-admission.ts";
import {
	JOURNAL_FORMAT_ID,
	JOURNAL_VERSION,
	RECORD_OWNED_SNAPSHOT_META_KEYS,
	SNAPSHOT_FORMAT_VERSION,
	supportedSnapshot,
} from "./serializer.ts";

export { RESTORE_BYTE_LIMIT as RESTORE_MAX_FILE_TEXT_LENGTH } from "./restore-admission.ts";

/** The version-mismatch arm's frozen-reason CELL REFERENCE (the founder-ruled
 * plain reason bytes are pinned at the strings level, CPIN-7.5a — the module
 * carries only the cell reference, never copy). */
export const RESTORE_VERSION_REASON_KEY = "settingsRestoreFailureVersionReason";

/** Every other invalid arm's frozen-reason CELL REFERENCE. */
export const RESTORE_GENERIC_REASON_KEY = "settingsRestoreFailureReason";

/**
 * The validator's resource caps (7.5 remediation wave 1, sec-2; wave 2
 * re-derivation — every cap is PRODUCER-BOUND: sized above what the app
 * itself can store, so the app's own backups always restore; a cap below a
 * producible stored value was the wave-2 denial-of-recovery class):
 * - `RESTORE_MAX_FILE_TEXT_LENGTH` — the file text cap enforced BEFORE parse
 *   (legacy export name; R2 enforces UTF8 BYTES, never code units). It
 *   is a TRANSPORT-BOUND RESOURCE invariant, never a field cap: it bounds
 *   pre-parse byte admission (R2/S1), and no field-size
 *   derivation can size it — producer-uncapped free text makes the producible
 *   file envelope unbounded. Measured sizing: the worst-case app-produced
 *   BOUNDED-field entry is ≈ 0.86 KB over the bundled lexicons (the enforced
 *   80-char identity caps, the 70-tag lexicon (v3, 2026-11-06), 20-char type
 *   ids, 36-char
 *   UUIDs, 24-char timestamps), so the product's design-volume output (the
 *   RQ-4.1 512-row catalog) is ≈ 0.42 MiB — ~76× headroom under 32 MiB. The
 *   theoretical bounded-field envelope at this validator's own 100 000-entry
 *   cardinality ceiling is ≈ 82 MiB — ABOVE the cap — and an app-produced
 *   file beyond it remains the honestly-recorded residual (the device-pending
 *   parse-memory advisories: sec2-parse-memory-expansion,
 *   restore-read-memory-unbounded-before-cap); the cap is never overstated as
 *   "above any producible file".
 * - `RESTORE_MAX_ENTRIES` — the entries-array cardinality cap (the catalog is
 *   bounded by design — the RQ-4.1 v1 volume is 512 rows; 100 000 is a
 *   generous ceiling above the design volume, never a producer bound and
 *   never a normalization).
 * - `RESTORE_MAX_TIMESTAMP_LENGTH` = 64 — the producer is the app's own ISO
 *   8601 UTC composer (24 chars typical); generous headroom above the
 *   enforced generator.
 * - `RESTORE_MAX_ID_LENGTH` = 128 — the producer is the app's generated UUID
 *   (36 chars); headroom above the enforced generator.
 * - `RESTORE_MAX_TYPE_LENGTH` = 256 — the producer stores the fixed capture
 *   vocabulary ids (the longest is `american_single_malt`, 20 chars) or the
 *   sanctioned `other` id; the capture's Other free text feeds the DISTILLERY
 *   field (capped at 80), never the type column. Headroom above the enforced
 *   vocabulary.
 * - `RESTORE_MAX_IDENTITY_LENGTH` = 256 — distillery/expression ONLY: the
 *   ENFORCED producer bound is the capture's 80-char input cap
 *   (`DISTILLERY_FREE_TEXT_MAX`/`EXPRESSION_TEXT_MAX`, slice + maxLength);
 *   the cap sits ~3× ABOVE that enforced bound (headroom in the safe
 *   direction). The third identity field, `name_override`, is producer-
 *   UNCAPPED (the edit name input has no maxLength) and carries NO cap.
 * - `RESTORE_MAX_ORIGIN_LENGTH` = 128 — the producer stores bundled
 *   origin-option ids (longest measured 13 chars); headroom above the
 *   enforced lexicon.
 * - `RESTORE_MAX_FLAVOR_TAG_LENGTH` = 128 — the per-ID length cap ONLY; the
 *   `flavor_tags` ARRAY carries NO count cap (see the non-deniable producer
 *   bound note below). The producer stores bundled flavor-lexicon ids (70
 *   tags at lexicon v3, longest id 18 chars) plus user-typed CUSTOM ids capped
 *   at 40 chars (flavor-custom.ts, 2026-11-06), so the 128-char id bound sits
 *   well above every producible id.
 * - `RESTORE_MAX_META_VALUE_LENGTH` = 64 — the producer is the serializer's
 *   record-owned exact-"1" sentinels (1 char); headroom above the enforced
 *   writer.
 * The `flavor_tags` ARRAY has NO count cap — its producer bound is
 * NON-DENIABLE (the denial-of-recovery class this file's caps must never
 * re-introduce): the capture/edit picker offers all 70 bundled lexicon ids
 * (v3) AND lets the user add arbitrarily many 40-char custom ids, so any
 * fixed array cap (the retired `RESTORE_MAX_FLAVOR_TAGS` = 64) sat BELOW a
 * producible stored value and could reject a backup the app itself wrote.
 * Resources use the whole-file 32 MiB UTF8 byte cap and the entries
 * cardinality cap above; the per-ID length cap (128, itself ~3× above the
 * 40-char custom-id producer bound) is still enforced per element.
 * The producer-UNCAPPED free-text fields (`name_override`, `notes`,
 * `price_paid`) carry NO length cap at all (wave 2): the app's own backups
 * must always restore, and the write-side preservation contract (NFR-14)
 * extends to restore. A cap exceeded is ALWAYS the generic invalid arm —
 * fail-closed, never a throw past the catch, never a normalization.
 */
export const RESTORE_MAX_ENTRIES = 100_000;
export const RESTORE_MAX_TIMESTAMP_LENGTH = 64;
export const RESTORE_MAX_ID_LENGTH = 128;
export const RESTORE_MAX_TYPE_LENGTH = 256;
export const RESTORE_MAX_IDENTITY_LENGTH = 256;
export const RESTORE_MAX_ORIGIN_LENGTH = 128;
export const RESTORE_MAX_FLAVOR_TAG_LENGTH = 128;
export const RESTORE_MAX_META_VALUE_LENGTH = 64;

/** The stored entry truth exactly as the dedicated read seam guarantees it.
 * The verdict is a LOCKED-VOCABULARY STRING — `entries.verdict` is a NOT NULL
 * column, so a null verdict is never a valid stored shape (7.5 remediation
 * wave 1: the migration-data verdict-null class rejects at validation, never
 * at the replace INSERT). */
export type RestoreEntryRow = Partial<JournalNotes> & {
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
	verdict: string;
	notes: string | null;
	price_paid: string | null;
	logged_at: string;
	activity_at: string;
};

/** The validated record: the whole stored truth verbatim + the selected
 * record-owned meta (exact-"1" sentinels only). */
export type ValidatedSnapshot = {
	exportedAt: string;
	entryCount: number;
	entries: readonly RestoreEntryRow[];
	recordMeta: Readonly<Record<string, string>>;
};

export type RestoreValidationDecision =
	| { ok: true; snapshot: ValidatedSnapshot }
	| {
			ok: false;
			reasonKey: typeof RESTORE_VERSION_REASON_KEY | typeof RESTORE_GENERIC_REASON_KEY;
	  };

/** The {m}/{n}/{date} count-delta gate composition (pure; the module never
 * reads the store — {m} is the caller's committed-count INPUT). */
export type RestoreGateComposition = {
	/** {m} — the current committed catalog count (the caller's queued READ input). */
	currentCount: number;
	/** {n} — the file's entry count. */
	fileCount: number;
	/** {date} — the snapshot's exportedAt. */
	backupDate: string;
};

/**
 * The write-observing ports the zero-write proof rides: validation is
 * store-free/IO-free, so the doubles' write counters must stay ZERO in every
 * arm (the only store consult in the whole pre-gate flow is the {m} READ the
 * CALLER dispatches after validation — the module itself never consults).
 */
export type RestoreObservation = {
	meta: MetaBookkeepingPort;
	file: FileSystemPort;
	queue: { enqueue(job: () => Promise<unknown>): Promise<unknown> };
};

const isParseableDate = (value: string): boolean =>
	value.length > 0 && !Number.isNaN(Date.parse(value));

// Direct predicates retain the original scalar semantics without Zod issue
// arrays, aggregate traversal or a second validated graph. Bounded enumeration
// stops at the first unknown key; engine enumerator costs need RSS evidence.
const ENTRY_KEYS = new Set([
	"id",
	"type",
	"distillery",
	"expression",
	"name_override",
	"origin",
	"flavor_tags",
	"slider_sweet_dry",
	"slider_light_full",
	"slider_smooth_punchy",
	"verdict",
	"notes",
	"price_paid",
	"logged_at",
	"activity_at",
]);

const JOURNAL_KEYS = new Set([...ENTRY_KEYS, ...JOURNAL_COLUMNS]);
function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function boundedString(value: unknown, limit: number): value is string {
	return typeof value === "string" && value.length <= limit;
}

function nullableString(value: unknown, limit?: number): boolean {
	return (
		value === null || (typeof value === "string" && (limit === undefined || value.length <= limit))
	);
}

function validDate(value: unknown): value is string {
	return boundedString(value, RESTORE_MAX_TIMESTAMP_LENGTH) && isParseableDate(value);
}

function validSlider(value: unknown): boolean {
	return (
		value === null ||
		(typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1)
	);
}

function validEntry(
	value: unknown,
	seen: Set<string>,
	checkBudget: () => void,
	journal: boolean,
): value is RestoreEntryRow {
	if (!isRecord(value)) return false;
	const allowed = journal ? JOURNAL_KEYS : ENTRY_KEYS;
	let keys = 0;
	for (const key in value) {
		if (!Object.hasOwn(value, key)) continue;
		keys += 1;
		if (keys > allowed.size || !allowed.has(key)) return false;
	}
	if (keys !== allowed.size || (journal && !validJournal(value, checkBudget))) return false;
	const id = value.id;
	if (!boundedString(id, RESTORE_MAX_ID_LENGTH) || id.length === 0 || seen.has(id)) return false;
	seen.add(id);
	const type = value.type;
	if (!boundedString(type, RESTORE_MAX_TYPE_LENGTH) || type.trim().length === 0) return false;
	if (!nullableString(value.distillery, RESTORE_MAX_IDENTITY_LENGTH)) return false;
	if (!nullableString(value.expression, RESTORE_MAX_IDENTITY_LENGTH)) return false;
	if (!nullableString(value.name_override)) return false;
	if (!nullableString(value.origin, RESTORE_MAX_ORIGIN_LENGTH)) return false;
	const tags = value.flavor_tags;
	if (!Array.isArray(tags)) return false;
	for (let index = 0; index < tags.length; index += 1) {
		if ((index & 0xffff) === 0) checkBudget();
		const tag: unknown = tags[index];
		if (!boundedString(tag, RESTORE_MAX_FLAVOR_TAG_LENGTH)) return false;
	}
	if (!validSlider(value.slider_sweet_dry)) return false;
	if (!validSlider(value.slider_light_full)) return false;
	if (!validSlider(value.slider_smooth_punchy)) return false;
	const verdict = value.verdict;
	if (typeof verdict !== "string" || !(VERDICTS as readonly string[]).includes(verdict))
		return false;
	if (!nullableString(value.notes)) return false;
	if (!nullableString(value.price_paid)) return false;
	if (!validDate(value.logged_at)) return false;
	if (!validDate(value.activity_at)) return false;
	return true;
}

/**
 * The locked envelope's FIXED key order (the serializer's deterministic bytes
 * — contract 2): a re-serialization of the SAME data with a drifted key order
 * is a forked shape and never validates (V45-8).
 */
const ENVELOPE_KEY_ORDER: readonly string[] = [
	"format",
	"version",
	"exportedAt",
	"entryCount",
	"entries",
	"meta",
];

function assertObservation(observation: RestoreObservation | undefined): void {
	if (observation === undefined) return;
	if (typeof observation !== "object" || observation === null) {
		throw new TypeError("Restore observation must be an object");
	}
	for (const port of [observation.meta, observation.file, observation.queue]) {
		if (typeof port !== "object" || port === null) {
			throw new TypeError("Restore observation ports must be objects");
		}
	}
	if (
		typeof observation.meta.set !== "function" ||
		typeof observation.meta.get !== "function" ||
		typeof observation.file.write !== "function" ||
		typeof observation.file.read !== "function" ||
		typeof observation.file.delete !== "function" ||
		typeof observation.file.exists !== "function" ||
		typeof observation.file.rename !== "function" ||
		typeof observation.queue.enqueue !== "function"
	) {
		throw new TypeError("Restore observation ports must carry their function members");
	}
}

function fail(
	reasonKey: typeof RESTORE_VERSION_REASON_KEY | typeof RESTORE_GENERIC_REASON_KEY,
): RestoreValidationDecision {
	return { ok: false, reasonKey };
}

/**
 * Validate the file bytes ENTIRELY before any write. Every invalid arm emits
 * the ERR_RESTORE_INVALID decision with the frozen-reason CELL REFERENCE and
 * performs ZERO writes; the valid arm emits the validated record. Deterministic:
 * the same bytes in, the same decision out, forever; the input is never mutated.
 */
export function validateSnapshotFile(
	text: string,
	observation?: RestoreObservation,
): RestoreValidationDecision {
	if (typeof text !== "string") {
		throw new TypeError("Snapshot file text must be a string");
	}
	assertObservation(observation);
	try {
		const checkBudget = createRestoreBudget();
		if (!admitRestoreText(text, checkBudget)) return fail(RESTORE_GENERIC_REASON_KEY);
		const inspected = inspectRestoreShape(text, checkBudget, {
			rootKeys: ENVELOPE_KEY_ORDER,
			rowKeys: ENTRY_KEYS,
			metaKeys: RECORD_OWNED_SNAPSHOT_META_KEYS,
			maxEntries: RESTORE_MAX_ENTRIES,
		});
		if (inspected.refusal)
			return fail(
				inspected.refusal === "version" ? RESTORE_VERSION_REASON_KEY : RESTORE_GENERIC_REASON_KEY,
			);
		const parsed: unknown = JSON.parse(inspected.text);
		checkBudget();
		if (!isRecord(parsed)) return fail(RESTORE_GENERIC_REASON_KEY);
		// Resource admission precedes the existing present-version precedence.
		if (
			Object.hasOwn(parsed, "version") &&
			parsed.version !== SNAPSHOT_FORMAT_VERSION &&
			!(parsed.version === JOURNAL_VERSION && parsed.format === JOURNAL_FORMAT_ID)
		) {
			return fail(RESTORE_VERSION_REASON_KEY);
		}
		let keyCount = 0;
		for (const key in parsed) {
			if (!Object.hasOwn(parsed, key)) continue;
			if (key !== ENVELOPE_KEY_ORDER[keyCount]) return fail(RESTORE_GENERIC_REASON_KEY);
			keyCount += 1;
		}
		if (
			keyCount !== ENVELOPE_KEY_ORDER.length ||
			!supportedSnapshot(parsed.format, parsed.version) ||
			!validDate(parsed.exportedAt)
		) {
			return fail(RESTORE_GENERIC_REASON_KEY);
		}
		const count = parsed.entryCount;
		const entries = parsed.entries;
		if (
			typeof count !== "number" ||
			!Number.isInteger(count) ||
			count < 0 ||
			count > RESTORE_MAX_ENTRIES ||
			!Array.isArray(entries) ||
			entries.length > RESTORE_MAX_ENTRIES ||
			entries.length !== count
		) {
			return fail(RESTORE_GENERIC_REASON_KEY);
		}
		const meta = parsed.meta;
		if (!isRecord(meta)) return fail(RESTORE_GENERIC_REASON_KEY);
		const recordMeta: Record<string, string> = {};
		for (const key in meta) {
			if (!Object.hasOwn(meta, key)) continue;
			if (!RECORD_OWNED_SNAPSHOT_META_KEYS.includes(key)) return fail(RESTORE_GENERIC_REASON_KEY);
			const value = meta[key];
			if (!boundedString(value, RESTORE_MAX_META_VALUE_LENGTH))
				return fail(RESTORE_GENERIC_REASON_KEY);
			if (value === "1") recordMeta[key] = value;
		}
		const seen = new Set<string>();
		for (let index = 0; index < count; index += 1) {
			checkBudget();
			const row: unknown = entries[index];
			if (!validEntry(row, seen, checkBudget, parsed.version === JOURNAL_VERSION))
				return fail(RESTORE_GENERIC_REASON_KEY);
		}
		checkBudget();
		return {
			ok: true,
			snapshot: {
				exportedAt: parsed.exportedAt,
				entryCount: count,
				entries: entries as RestoreEntryRow[],
				recordMeta,
			},
		};
	} catch {
		// No provider/input details, schema issues or paths escape the fixed reason.
		return fail(RESTORE_GENERIC_REASON_KEY);
	}
}

/**
 * The {m}/{n}/{date} count-delta gate composition: {m} is the caller's
 * committed-count INPUT (the FIFO queued READ taken AFTER validation — the
 * module never reads the store), {n} the file count, {date} the snapshot's
 * exportedAt. Structurally malformed inputs fail closed `TypeError`.
 */
export function decideRestoreGate(
	snapshot: ValidatedSnapshot,
	currentCommittedCount: number,
): RestoreGateComposition {
	if (typeof snapshot !== "object" || snapshot === null || Array.isArray(snapshot)) {
		throw new TypeError("Validated snapshot must be an object");
	}
	if (typeof snapshot.exportedAt !== "string" || snapshot.exportedAt.length === 0) {
		throw new TypeError("Validated snapshot exportedAt must be a nonblank string");
	}
	if (!Number.isInteger(snapshot.entryCount) || snapshot.entryCount < 0) {
		throw new TypeError("Validated snapshot entryCount must be a non-negative integer");
	}
	if (!Array.isArray(snapshot.entries) || snapshot.entries.length !== snapshot.entryCount) {
		throw new TypeError("Validated snapshot entries must match its entryCount");
	}
	if (
		typeof snapshot.recordMeta !== "object" ||
		snapshot.recordMeta === null ||
		Array.isArray(snapshot.recordMeta)
	) {
		throw new TypeError("Validated snapshot record meta must be an object");
	}
	if (!Number.isInteger(currentCommittedCount) || currentCommittedCount < 0) {
		throw new TypeError("Current committed count must be a non-negative integer");
	}
	return {
		currentCount: currentCommittedCount,
		fileCount: snapshot.entryCount,
		backupDate: snapshot.exportedAt,
	};
}
