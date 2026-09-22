// Story 7.5 (FR-48; AD-5; E7-R01/R07) — the restore VALIDATE-BEFORE-TOUCH
// decision module: pure / copy-free / store-free / RN-free / IO-free (the
// Node lane is the proof lane). ONE mechanism: the file bytes are validated
// ENTIRELY before any write — parse → the SAME locked envelope 7.1 serializes
// (contract 2 — a forked shape or drifted key order never validates) → the
// version ∩ the app's explicit supported-version set (EXACTLY
// {SNAPSHOT_FORMAT_VERSION} — mismatch rejects with the founder-ruled plain
// reason CELL REFERENCE) → entry count ≥ 0 → entryCount == the actual entry
// count → all entry ids unique → taxonomy ids preserved-as-is (never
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

/** The stored entry truth exactly as the dedicated read seam guarantees it. */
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
	verdict: string | null;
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
		id: z.string().min(1),
		type: z.string().refine((value) => value.trim().length > 0, "the entry type must be nonblank"),
		distillery: z.string().nullable(),
		expression: z.string().nullable(),
		name_override: z.string().nullable(),
		origin: z.string().nullable(),
		flavor_tags: z.array(z.string()),
		slider_sweet_dry: sliderSchema,
		slider_light_full: sliderSchema,
		slider_smooth_punchy: sliderSchema,
		verdict: z
			.string()
			.nullable()
			.refine(
				(value) => value === null || (VERDICTS as readonly string[]).includes(value),
				"the verdict must be a locked vocabulary word or absent",
			),
		notes: z.string().nullable(),
		price_paid: z.string().nullable(),
		logged_at: z.string().refine(isParseableDate, "logged_at must be a parseable timestamp"),
		activity_at: z.string().refine(isParseableDate, "activity_at must be a parseable timestamp"),
	})
	.strict();

const envelopeSchema = z
	.object({
		format: z.literal(SNAPSHOT_FORMAT_ID),
		version: z.number(),
		exportedAt: z.string().refine(isParseableDate, "exportedAt must be a parseable timestamp"),
		entryCount: z.number().int().min(0),
		entries: z.array(entrySchema),
		// The record-owned meta class ONLY: every key must belong to the pinned
		// record-owned set (the serializer never emits another key) and a
		// device-local key is REJECTED fail-closed (the leak fence extends to
		// the read direction). Values are strings; the exact-"1" sentinel
		// selection happens after validation (a stray value is absence, never
		// fabricated and never invalidity).
		meta: z
			.record(z.string(), z.string())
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
	// The version gate runs BEFORE the strict shape check so a present-but-
	// unsupported version (newer, fractional, string-typed) always lands the
	// founder-ruled version reason — a MISSING version is a malformed shape
	// (the generic arm), never a version mismatch.
	if ("version" in root && root.version !== SNAPSHOT_FORMAT_VERSION) {
		return fail(RESTORE_VERSION_REASON_KEY);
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
