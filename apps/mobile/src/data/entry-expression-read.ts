// Story 3.3 (AC1; test-design-story-3-3 Contract Pin-Down A) — the own-catalog
// expression autocomplete READ seam. Follows the established
// entry-distillery-read.ts/entry-read.ts seam rules verbatim: a narrow
// screen-invisible SELECT-only read over the 3.1 `entries` table issued through
// the injectable RowQuery double (the recording query double asserts EXACTLY ONE
// statement, the `entries` projection of `expression`, and the absence of any
// write keyword — a READ seam never writes). The screen consumes THIS seam,
// never Drizzle; bundled artifacts contain no expressions, so the own catalog is
// the only autocomplete source (FR-4). The stored fact is the raw `expression`
// string the user entered (nullable text).
//   readOwnExpressions(query: RowQuery) → Promise<readonly string[]>
// Behavior-bound semantics: DISTINCT, non-null, non-blank values in first-seen
// (drizzle insertion/projection) order; an empty table resolves to an empty
// suggestion set, never an error. Story 3.3 Pin-Down A.3 hardens the 3.2
// pattern one notch: a REJECTED seam (store not booted — the pre-store render
// shape, 2.4 not-found ownership) also resolves to an EMPTY SET inside the seam
// itself — autocomplete is additive, never a gate.
import type { RowQuery } from "./draft-read.ts";

export async function readOwnExpressions(query: RowQuery): Promise<readonly string[]> {
	let rows: Array<Record<string, unknown>>;
	try {
		rows = (await query.queryRows('SELECT "expression" FROM "entries"', [])) as Array<
			Record<string, unknown>
		>;
	} catch {
		// Rejected seam (store not booted): zero suggestions, never an error path.
		return [];
	}
	const seen = new Set<string>();
	const expressions: string[] = [];
	for (const row of rows) {
		const value = row?.expression;
		if (typeof value !== "string" || value.trim() === "" || seen.has(value)) continue;
		seen.add(value);
		expressions.push(value);
	}
	return expressions;
}
