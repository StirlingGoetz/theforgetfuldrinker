// Story 5.1 (FR-29; remediation ca-001) — the palate READ seam. The derivation
// needs per-entry stored truth for exactly four columns (flavor_tags + the three
// nullable intensity REALs); the Catalog batched read (`catalog-read.ts`) is
// byte-frozen by the 4.1/4.2 anchored SELECT pins and the 4.3/4.4 AC6 read-seam
// fences ("the SELECT must gain nothing"), so the palate page rides its own
// dedicated read here instead of widening the shared Catalog boundary — same
// injectable RowQuery pattern (draft-read precedent), same composition-root
// store query, zero Catalog-listing behavior change.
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
import type { RowQuery } from "./draft-read.ts";

export interface PalateRawRow {
	/** Validated flavor-tag ids (JSON text parsed defensively at this boundary). */
	flavor_tags: readonly string[];
	slider_sweet_dry: number | null;
	slider_light_full: number | null;
	slider_smooth_punchy: number | null;
}

const PALATE_SELECT =
	'SELECT "flavor_tags", "slider_sweet_dry", "slider_light_full", "slider_smooth_punchy" FROM "entries" ORDER BY "activity_at" DESC, "logged_at" DESC, "id" ASC';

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
	};
}

export async function readPalateRows(query: RowQuery): Promise<readonly PalateRawRow[]> {
	const rows = await query.queryRows(PALATE_SELECT, []);
	return rows.map(parsePalateRow);
}
