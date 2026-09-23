// Story 7.6 (DEV Task 3; test-design-story-7-6 §Part b N46-1) — the status-row
// SR announcement composition in the EXACT frozen format (spec 5.1 L233 =
// epics AC = FR-49 L620, the three byte-agreeing sources):
//
//   "Backed up. Last backup today, 21:14. Folder: {name}"
//
// Pure / store-free / RN-free / IO-free / copy-free: the composed-format pieces
// are CALLER-OWNED bytes (the `backup-relative-date.ts` template-owner
// precedent) — this module owns NO user-facing template bytes and the composed
// format is NEVER a seeded `en.ts` cell (NFR-9 — one surface per composed
// status row; the record's RECORDED DELTA binds the composition, never new
// copy). The page co-locates the word-only title + colon-free relative
// template and rides the frozen folder cell bytes.
//
// The relative piece rides the EXISTING pure module
// `composeBackupLastBackupLine(storedIso, nowIso, relativeTemplate)` — never a
// byte edit to that module (the shared-api specialist row; the consumed seam's
// strict ISO validator + relative vocabulary are the single truth).
//
// Pieces join with ". " (periods BETWEEN pieces — the frozen format);
// never a trailing separator, never an empty piece (the join-filter
// discipline — a blank/absent folder name DROPS the folder piece, story
// failure mode (c)). A null relative piece (absent/malformed stored/now
// timestamps — the R01-5 class) nulls the WHOLE composition: an announcement
// is never invented from nothing. Malformed OPTIONS (any field not a nonblank
// string) raise TypeError fail-closed (structurally invalid call — the 6.2
// composer precedent). Deterministic; inputs never mutated (N46-1-d).

import { composeBackupLastBackupLine } from "./backup-relative-date.ts";

/** The composed format's caller-owned pieces (never module copy bytes). */
export type BackupStatusAnnouncementOptions = {
	/** The word-only title bytes (the caller strips the ✓ glyph — never the visible cell; spec L234). */
	titleWord: string;
	/** The caller-owned COLON-FREE relative template ("Last backup {relative date}, {time}"). */
	relativeTemplate: string;
	/** The caller-owned folder template ("Folder: {name}" — its colon is the frozen format's). */
	folderTemplate: string;
};

/**
 * Fail-closed OPTIONS validation: a structurally invalid CALL raises TypeError
 * before any composition (never a silent malformed utterance).
 */
function validateAnnouncementOptions(
	options: unknown,
): asserts options is BackupStatusAnnouncementOptions {
	if (typeof options !== "object" || options === null) {
		throw new TypeError("composeBackupStatusAnnouncement: options must be an object");
	}
	const fields = options as Record<string, unknown>;
	for (const field of ["titleWord", "relativeTemplate", "folderTemplate"] as const) {
		const value = fields[field];
		if (typeof value !== "string" || value.length === 0) {
			throw new TypeError(
				`composeBackupStatusAnnouncement: options.${field} must be a nonblank string`,
			);
		}
	}
}

/**
 * Composes the frozen status-row announcement from COMMITTED truth:
 * word-only title + colon-free relative piece (through the consumed pure
 * module) + folder line, joined with ". ". Returns null when the relative
 * piece cannot compose (absent/malformed stored/now — the R01-5 class) —
 * the whole composition is then null, never an invented announcement.
 */
export function composeBackupStatusAnnouncement(
	storedIso: unknown,
	nowIso: unknown,
	folderName: unknown,
	options: BackupStatusAnnouncementOptions,
): string | null {
	validateAnnouncementOptions(options);
	const relative = composeBackupLastBackupLine(storedIso, nowIso, options.relativeTemplate);
	if (relative === null) return null;
	const pieces: string[] = [options.titleWord, relative];
	// The folder piece composes ONLY from a nonblank string folder name;
	// blank/whitespace/absent/non-string DROPS the piece (the join-filter
	// discipline: no piece ever emits empty, never a trailing separator).
	if (typeof folderName === "string" && folderName.trim().length > 0) {
		// The function-replacement fill (remediation wave 1 ca-1): the OS-provided
		// display name is inserted VERBATIM — a string replacement would expand
		// its $-sequences ($&, $`, $', $$) instead of speaking the folder
		// identity (NFR-10 literal truth).
		pieces.push(options.folderTemplate.replace("{name}", () => folderName));
	}
	return pieces.join(". ");
}
