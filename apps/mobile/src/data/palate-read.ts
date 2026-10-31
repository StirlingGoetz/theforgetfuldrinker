// Story 5.1 (FR-29; remediation ca-001) — the palate READ seam. The derivation
// needs per-entry stored truth for the four derivation columns (flavor_tags +
// the three nullable intensity REALs); the Catalog batched read
// (`catalog-read.ts`) is byte-frozen by the 4.1/4.2 anchored SELECT pins and
// the 4.3/4.4 AC6 read-seam fences ("the SELECT must gain nothing"), so the
// palate page rides its own dedicated read here instead of widening the shared
// Catalog boundary — same injectable RowQuery pattern (draft-read precedent),
// same composition-root store query, zero Catalog-listing behavior change.
//
// Story 5.2 (sanctioned additive widening, story Dev Notes "{k} decision"): the
// near-empty counts line needed the stored verdict, so this seam ADDITIVELY
// appends the `verdict` column AFTER the four derivation columns (the original
// column sequence is untouched; the shared Catalog SELECT and RQ-4.1 machinery
// stay untouched). 2026-10-31 founder decision: the line now reports BOTH
// "I'd order it again" words ("{n} pours logged · {liked} Liked · {loved}
// Loved") and the 5.3 family claim rows carry the same two fractions — one
// column feeds all of them, read once. Validation follows the
// 4.2 additive-widening convention: absent/`null` is absence (never invented);
// a present value must be a locked verdict vocabulary string or the row is
// malformed and rejects the read exactly as flavor_tags does (schema
// CHECK-gated in production).
//
// Boundary validation follows the house conventions:
//   - `flavor_tags` JSON text is parsed defensively; malformed rows reject the
//     read exactly as the 4.1/4.2 Catalog boundary does (schema CHECK-gated).
//   - Slider columns carry the stored-truth int defense (ca-001): explicit
//     `null` is unset; a finite number in [0, 1] is the stored value; anything
//     else (non-number, NaN, ±Infinity, out-of-range corruption) is malformed
//     stored truth → absent (`null`), never thrown and never handed to the
//     engine (which fails closed on out-of-range values).
// SELECT-only by construct; rows are returned in the authoritative entry order
// (`activity_at` DESC, `logged_at` DESC, `id` ASC) so derivation first-observation
// order stays deterministic.
import { VERDICTS, type Verdict } from "@forgetfuldrinker/domain";

import type { RowQuery } from "./draft-read.ts";

export interface PalateRawRow {
	/** Validated flavor-tag ids (JSON text parsed defensively at this boundary). */
	flavor_tags: readonly string[];
	slider_sweet_dry: number | null;
	slider_light_full: number | null;
	slider_smooth_punchy: number | null;
	/**
	 * Stored verdict (5.2 widening) validated against the locked vocabulary;
	 * `null` is absence. Consumed by the page for the Liked/Loved counts and the
	 * 5.3 family fractions.
	 */
	verdict: Verdict | null;
}

const PALATE_SELECT =
	'SELECT "flavor_tags", "slider_sweet_dry", "slider_light_full", "slider_smooth_punchy", "verdict" FROM "entries" ORDER BY "activity_at" DESC, "logged_at" DESC, "id" ASC';

function parseFlavorTags(value: unknown): readonly string[] {
	if (typeof value === "string") {
		try {
			value = JSON.parse(value) as unknown;
		} catch {
			throw new TypeError("Palate row flavor_tags is invalid");
		}
	}
	if (!Array.isArray(value)) throw new TypeError("Palate row flavor_tags is invalid");
	return value.map((tag) => {
		if (typeof tag !== "string") throw new TypeError("Palate row flavor_tags is invalid");
		return tag;
	});
}

function parseSliderValue(value: unknown): number | null {
	return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1
		? value
		: null;
}

/**
 * Stored-truth verdict validation (5.2 widening): absent/`null` is absence;
 * a present string must be a locked vocabulary verdict; anything else is a
 * malformed row and rejects the read (4.2 additive-widening convention).
 */
function parseVerdict(value: unknown): Verdict | null {
	if (value === null || value === undefined) return null;
	if (typeof value === "string" && (VERDICTS as readonly string[]).includes(value)) {
		return value as Verdict;
	}
	throw new TypeError("Palate row verdict is invalid");
}

function parsePalateRow(value: unknown): PalateRawRow {
	if (typeof value !== "object" || value === null || Array.isArray(value)) {
		throw new TypeError("Palate row must be an object");
	}
	const row = value as Record<string, unknown>;
	return {
		flavor_tags: parseFlavorTags(row.flavor_tags),
		slider_sweet_dry: parseSliderValue(row.slider_sweet_dry),
		slider_light_full: parseSliderValue(row.slider_light_full),
		slider_smooth_punchy: parseSliderValue(row.slider_smooth_punchy),
		verdict: parseVerdict(row.verdict),
	};
}

export async function readPalateRows(query: RowQuery): Promise<readonly PalateRawRow[]> {
	const rows = await query.queryRows(PALATE_SELECT, []);
	return rows.map(parsePalateRow);
}
