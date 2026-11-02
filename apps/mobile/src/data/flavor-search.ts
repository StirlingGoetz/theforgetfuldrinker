// Cask-complete flavors + visual flavor finder (spec 2026-10-31) — the pure
// in-memory flavor matcher. Own module with catalog-search semantics (NFD +
// mark-strip + case-fold substring over DISPLAY LABELS, 120-char truncation,
// degenerate queries never throw, order-preserving prefix result): the catalog
// matcher stays byte-frozen by its own anchored pins, so the flavor picker
// search rides its OWN seam. Copy-free/store-free/RN-free (Node-lane tested):
// labels are injected by the caller; the matcher owns normalization only.
// Instant in-memory narrowing over the already-validated projection — no SQL
// predicate, no re-query, no debounce, no spinner.

export const FLAVOR_QUERY_MAX_LENGTH = 120;

/** Defensive input cap at the seam (catalog-search semantics): a non-string
 * degrades to the empty query, never a throw. */
export function truncateFlavorQuery(input: string): string {
	return typeof input === "string" ? input.slice(0, FLAVOR_QUERY_MAX_LENGTH) : "";
}

function normalizeFlavorText(value: string): string {
	return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

/**
 * Substring filter over the injected option labels: both sides NFD +
 * mark-strip + case-folded, an empty/whitespace query returns the input array
 * identity unchanged (no filtering), and the result is always an
 * order-preserving prefix of the injected sequence. Entries without a string
 * label contribute nothing (malformed rows never throw); the input is never
 * mutated.
 */
export function filterFlavorOptions<Option extends { label: unknown }>(
	options: readonly Option[],
	query: string,
): readonly Option[] {
	if (!Array.isArray(options)) return [];
	const needle = normalizeFlavorText(truncateFlavorQuery(query)).trim();
	if (needle.length === 0) return options;
	const matched: Option[] = [];
	for (const option of options) {
		if (option === null || typeof option !== "object") continue;
		const { label } = option;
		if (typeof label !== "string" || label.length === 0) continue;
		if (normalizeFlavorText(label).includes(needle)) matched.push(option);
	}
	return matched;
}
