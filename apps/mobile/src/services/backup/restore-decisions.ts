// Story 7.5 (FR-48; AD-5; E7-R01/R07) — the restore VALIDATE-BEFORE-TOUCH
// decision module: pure / copy-free / store-free / RN-free / IO-free (the
// Node lane is the proof lane). ONE mechanism: the file bytes are validated
// ENTIRELY before any write — parse → the SAME locked envelope 7.1 serializes
// (contract 2 — a forked shape or drifted key order never validates) → the
// version ∩ the app's explicit supported-version set (EXACTLY
// {SNAPSHOT_FORMAT_VERSION} — ANY present-but-not-exactly-1 value rejects with
// the founder-ruled plain reason CELL REFERENCE, checked BEFORE the
// fixed-key-order fence so the version reason is ABSOLUTE; a MISSING version
// is the generic malformed arm) → entry count ≥ 0 → entryCount == the actual
// entry count → all entry ids unique → taxonomy ids preserved-as-is (never
// normalized, never migrated — NFR-14) → the record-owned meta read through
// the CONSUMED `readRecordOwnedSnapshotMeta` semantics (exact-"1" sentinels
// only; a device-local key present in the file's meta is REJECTED fail-closed
// — the serializer's leak fence extends to the read direction). EVERY invalid
// arm emits the `ERR_RESTORE_INVALID` decision with a frozen-reason CELL
// REFERENCE and ZERO writes (the module performs no I/O and consults no
// store); the valid arm emits the validated record plus the {m}/{n}/{date}
// count-delta gate composition ({m} is the CALLER'S committed-count INPUT —
// the only store consult in the whole pre-gate flow, a FIFO queued READ taken
// AFTER validation, never inside it; {n} = the file count; {date} =
// exportedAt). An empty backup ({n} = 0) is VALID and restorable — the count
// delta makes its consequence explicit at the gate.
//
// REMEDIATION WAVE 1 (migration-data verdict-null): the entry verdict is
// validated as a LOCKED-VOCABULARY STRING, never nullable — `entries.verdict`
// is a NOT NULL column (schema.ts), so a gate-authorized file carrying a null
// verdict would fail the replace INSERT wholesale (a partial-write hazard the
// validator must own). Null is NOT a valid stored verdict: it lands the
// generic invalid arm with ZERO writes, gate-authorization never reached.
//
// REMEDIATION WAVE 1 (security-privacy sec-2, unbounded read/parse): the
// validator is RESOURCE-BOUNDED. The file text is size-capped BEFORE parse
// (`RESTORE_MAX_FILE_TEXT_LENGTH` — an over-cap file is the invalid decision
// without ever reaching JSON.parse), and the envelope schema bounds the parsed
// shape to the product's stored reality: the entries array is cardinality-
// capped, every producer-bounded string field is length-capped, and a cap
// exceeded is the generic invalid arm — fail-closed, never a throw past the
// catch.
//
// REMEDIATION WAVE 2 (the caps-rejects-app-produced-backups converged class —
// sec2-restore-caps-reject-app-produced-data + migration-data.restore-caps-
// reject-app-producible-freetext + code-acceptance/restore-caps-reject-app-
// produced-backups): every remaining length cap is PRODUCER-BOUND — sized
// above what the app itself can store — because a cap below a producible
// stored value would let the validator reject a backup the app itself
// produced (denial-of-recovery, FR-47). The producer-UNCAPPED free-text
// fields (name_override, notes, price_paid — the capture/edit TextInputs
// carry no maxLength and store verbatim; the schema has no length CHECKs)
// carry NO validator cap at all: the restore contract validates the ENVELOPE
// + version + counts + ids + the locked vocabulary, never free-text sizes,
// and the write-side preservation contract (NFR-14) extends to restore. The
// file-text cap stays as a DISTINCT transport-bound resource invariant (see
// the caps block below — never a field cap).
//
// The optional `observation` parameter is the zero-write proof channel (the
// D45 write-observing port doubles): the module accepts it, validates its
// shape fail-closed, and NEVER invokes it — validation performs zero writes
// in every arm (E7-R01's catastrophic class starts at zero). Structurally
// malformed decision inputs raise `TypeError` (the house purity conventions):
// a partial state is never invented and the caller never crashes mid-write.

import { VERDICTS } from "@forgetfuldrinker/domain";
import { z } from "zod";

import type { FileSystemPort, MetaBookkeepingPort } from "./ports.ts";
import {
	RECORD_OWNED_SNAPSHOT_META_KEYS,
	SNAPSHOT_FORMAT_ID,
	SNAPSHOT_FORMAT_VERSION,
} from "./serializer.ts";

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
 *   (the read seam's guard and this validator's first check agree on it). It
 *   is a TRANSPORT-BOUND RESOURCE invariant, never a field cap: it bounds
 *   pre-parse memory (the sec-2 pathological-bytes class), and no field-size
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
 * Resources stay bounded by the whole-file 32 MiB text cap and the entries
 * cardinality cap above; the per-ID length cap (128, itself ~3× above the
 * 40-char custom-id producer bound) is still enforced per element.
 * The producer-UNCAPPED free-text fields (`name_override`, `notes`,
 * `price_paid`) carry NO length cap at all (wave 2): the app's own backups
 * must always restore, and the write-side preservation contract (NFR-14)
 * extends to restore. A cap exceeded is ALWAYS the generic invalid arm —
 * fail-closed, never a throw past the catch, never a normalization.
 */
export const RESTORE_MAX_FILE_TEXT_LENGTH = 32 * 1024 * 1024;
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
export type RestoreEntryRow = {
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

const sliderSchema = z.number().finite().min(0).max(1).nullable();

const entrySchema = z
	.object({
		id: z.string().min(1).max(RESTORE_MAX_ID_LENGTH),
		type: z
			.string()
			.max(RESTORE_MAX_TYPE_LENGTH)
			.refine((value) => value.trim().length > 0, "the entry type must be nonblank"),
		distillery: z.string().max(RESTORE_MAX_IDENTITY_LENGTH).nullable(),
		expression: z.string().max(RESTORE_MAX_IDENTITY_LENGTH).nullable(),
		// Producer-UNCAPPED free text (wave 2): the edit name input carries no
		// maxLength and stores verbatim — the app's own backups always restore.
		name_override: z.string().nullable(),
		origin: z.string().max(RESTORE_MAX_ORIGIN_LENGTH).nullable(),
		flavor_tags: z.array(z.string().max(RESTORE_MAX_FLAVOR_TAG_LENGTH)),
		slider_sweet_dry: sliderSchema,
		slider_light_full: sliderSchema,
		slider_smooth_punchy: sliderSchema,
		// The verdict is a LOCKED-VOCABULARY STRING, never nullable: the stored
		// column is NOT NULL (schema.ts), so a null verdict is not a valid
		// stored shape — it lands the generic invalid arm (the migration-data
		// verdict-null remediation; the validator owns the strictness, never a
		// normalization).
		verdict: z
			.string()
			.refine(
				(value) => (VERDICTS as readonly string[]).includes(value),
				"the verdict must be a locked vocabulary word (the stored column is NOT NULL)",
			),
		// Producer-UNCAPPED free text (wave 2): the notes and price inputs
		// carry no maxLength and store verbatim — the app's own backups always
		// restore (the wave-1 field caps here were the denial-of-recovery
		// class; the restore contract validates the envelope + counts + ids +
		// the locked vocabulary, never free-text sizes).
		notes: z.string().nullable(),
		price_paid: z.string().nullable(),
		logged_at: z
			.string()
			.max(RESTORE_MAX_TIMESTAMP_LENGTH)
			.refine(isParseableDate, "logged_at must be a parseable timestamp"),
		activity_at: z
			.string()
			.max(RESTORE_MAX_TIMESTAMP_LENGTH)
			.refine(isParseableDate, "activity_at must be a parseable timestamp"),
	})
	.strict();

const envelopeSchema = z
	.object({
		format: z.literal(SNAPSHOT_FORMAT_ID),
		version: z.number(),
		exportedAt: z
			.string()
			.max(RESTORE_MAX_TIMESTAMP_LENGTH)
			.refine(isParseableDate, "exportedAt must be a parseable timestamp"),
		entryCount: z.number().int().min(0),
		// The cardinality cap (sec-2): the entries array is bounded to the
		// product's stored reality (RESTORE_MAX_ENTRIES) — an over-cap file is
		// the invalid decision, never an unbounded parse.
		entries: z.array(entrySchema).max(RESTORE_MAX_ENTRIES),
		// The record-owned meta class ONLY: every key must belong to the pinned
		// record-owned set (the serializer never emits another key) and a
		// device-local key is REJECTED fail-closed (the leak fence extends to
		// the read direction). Values are bounded strings; the exact-"1" sentinel
		// selection happens after validation (a stray value is absence, never
		// fabricated and never invalidity).
		meta: z
			.record(z.string(), z.string().max(RESTORE_MAX_META_VALUE_LENGTH))
			.refine(
				(meta) => Object.keys(meta).every((key) => RECORD_OWNED_SNAPSHOT_META_KEYS.includes(key)),
				"the snapshot meta must carry record-owned keys only (device-local keys never travel)",
			),
	})
	.strict();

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
	// The file-size cap (sec-2) — enforced BEFORE parse: an over-cap file is
	// the invalid decision without ever reaching JSON.parse (the read seam's
	// guard and this check agree on the same constant; fail-closed, never a
	// throw past the catch).
	if (text.length > RESTORE_MAX_FILE_TEXT_LENGTH) {
		return fail(RESTORE_GENERIC_REASON_KEY);
	}
	let parsed: unknown;
	try {
		parsed = JSON.parse(text) as unknown;
	} catch {
		return fail(RESTORE_GENERIC_REASON_KEY);
	}
	if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
		return fail(RESTORE_GENERIC_REASON_KEY);
	}
	const root = parsed as Record<string, unknown>;
	// The version gate (7.5 remediation wave 1, the version-precedence
	// remediation): hoisted ABOVE the fixed-key-order fence so ANY
	// present-but-not-exactly-1 version lands the founder-ruled version reason
	// — the ABSOLUTE reading (a forked serializer that also drifted the key
	// order still speaks the version reason). A MISSING version is a malformed
	// shape (the generic arm), never a version mismatch.
	if ("version" in root && root.version !== SNAPSHOT_FORMAT_VERSION) {
		return fail(RESTORE_VERSION_REASON_KEY);
	}
	// The FIXED-KEY-ORDER fence (contract 2): the validated shape is the locked
	// envelope exactly as 7.1 serializes it — a drifted key order (a forked
	// serializer's bytes) never validates.
	const rootKeys = Object.keys(root);
	if (
		rootKeys.length !== ENVELOPE_KEY_ORDER.length ||
		ENVELOPE_KEY_ORDER.some((key, index) => rootKeys[index] !== key)
	) {
		return fail(RESTORE_GENERIC_REASON_KEY);
	}
	const parsedEnvelope = envelopeSchema.safeParse(root);
	if (!parsedEnvelope.success) {
		return fail(RESTORE_GENERIC_REASON_KEY);
	}
	const envelope = parsedEnvelope.data;
	if (envelope.entryCount !== envelope.entries.length) {
		return fail(RESTORE_GENERIC_REASON_KEY);
	}
	const seen = new Set<string>();
	for (const entry of envelope.entries) {
		if (seen.has(entry.id)) {
			return fail(RESTORE_GENERIC_REASON_KEY);
		}
		seen.add(entry.id);
	}
	// The record-owned meta selection: exact-"1" sentinels only — a stray value
	// is absence, never fabricated (the consumed readRecordOwnedSnapshotMeta
	// semantics, read direction).
	const recordMeta: Record<string, string> = {};
	for (const key of RECORD_OWNED_SNAPSHOT_META_KEYS) {
		const value = envelope.meta[key];
		if (value === "1") {
			recordMeta[key] = value;
		}
	}
	return {
		ok: true,
		snapshot: {
			exportedAt: envelope.exportedAt,
			entryCount: envelope.entryCount,
			entries: envelope.entries,
			recordMeta,
		},
	};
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
