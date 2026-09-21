// Story 7.2 (FR-42) — the pure backup-automation eligibility decision module
// (the 5.5 `milestone-suggestion.ts` / `palate-states.ts` house pattern: pure,
// copy-free, store-free, RN-free — Node-lane testable beside its consumer).
//
// The post-save automation fires ONLY when the one-time setup (7.1) actually
// completed: the exact-"1" `backup_auto_configured` sentinel AND a well-formed
// persisted folder reference (the S01-4 exact-shape contract). Eligibility is
// computed from the PER-EVENT meta read the adapter hands in — never module
// memory, never a cached read, never fabricated: an absent/stray sentinel is
// not-set, an absent/unparseable/malformed reference is not-configured, and
// both resolve to plain `false` (the honest silent no-enqueue arm). Only a
// structurally malformed READ RECORD fails closed with `TypeError` — the
// adapter always composes `string | null` values from the meta seam, so the
// throw is the defense against a miswired caller, not a save-path surface.
//
// Purity: imports nothing but the shared exact-shape reference predicate
// (`ports.ts` — no expo/RN/store imports; the 7.1-STAT-001 ST1-2 census owns
// the engine-core import rules this file rides).

import { isWellFormedFolderReference } from "./ports.ts";

/**
 * The persisted-truth read record the adapter composes AT THE EVENT, one
 * `meta.get` per key (both `string | null` — `null` is absent, never invented).
 */
export interface AutoSnapshotMetaRead {
	autoConfigured: string | null;
	folderReferenceText: string | null;
}

function isOptionalString(value: unknown): value is string | null {
	return value === null || typeof value === "string";
}

/** Defensive persisted-reference parse: unparseable text is absence, never a throw. */
function parsePersistedReference(text: string): unknown {
	try {
		return JSON.parse(text) as unknown;
	} catch {
		return null;
	}
}

/**
 * The eligibility decision (deterministic; never mutates its input):
 * the exact-"1" configured sentinel AND a well-formed persisted folder
 * reference. Absent/stray sentinel → false; absent/unparseable/shape-invalid
 * reference → false; a malformed READ RECORD (non-object, or a non-string
 * field) fails closed with `TypeError`.
 */
export function decideAutoSnapshotEligibility(read: AutoSnapshotMetaRead): boolean {
	if (typeof read !== "object" || read === null || Array.isArray(read)) {
		throw new TypeError("Auto-snapshot eligibility read must be an object");
	}
	const record = read as unknown as Record<string, unknown>;
	const autoConfigured = record.autoConfigured;
	const folderReferenceText = record.folderReferenceText;
	if (!isOptionalString(autoConfigured)) {
		throw new TypeError("Auto-snapshot eligibility autoConfigured must be a string or null");
	}
	if (!isOptionalString(folderReferenceText)) {
		throw new TypeError("Auto-snapshot eligibility folderReferenceText must be a string or null");
	}
	// The exact-sentinel rule (5.5 house pattern): ONLY the pinned "1" counts;
	// a stray value is not-set — never fabricated eligibility.
	if (autoConfigured !== "1") return false;
	if (folderReferenceText === null) return false;
	return isWellFormedFolderReference(parsePersistedReference(folderReferenceText));
}
