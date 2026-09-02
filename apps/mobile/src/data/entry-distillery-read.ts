// Story 3.2 (AC1; test-design-story-3-2 Contract Pin-Down A.3) — the own-record
// distillery pinning READ seam. Follows the established entry-read.ts/draft-read.ts
// seam rules verbatim: a narrow screen-invisible SELECT-only read over the 3.1
// `entries` table issued through the injectable RowQuery double (the recording
// query double asserts EXACTLY ONE statement, the `entries` projection, and the
// absence of any write keyword — a READ seam never writes). The screen consumes
// THIS seam, never Drizzle. The stored identity fact is the `distillery` name
// string (nullable text) — the match key own-record pinning pins on.
//   readOwnDistilleryNames(query: RowQuery) → Promise<readonly string[]>
// Behavior-bound semantics: DISTINCT, non-null, non-blank names in first-seen
// (drizzle insertion/projection) order; an empty table resolves to an empty pin
// set, never an error — pinning is additive over the bundled corpus, never a gate.
import type { RowQuery } from "./draft-read.ts";

export async function readOwnDistilleryNames(query: RowQuery): Promise<readonly string[]> {
	const rows = (await query.queryRows('SELECT "distillery" FROM "entries"', [])) as Array<
		Record<string, unknown>
	>;
	const seen = new Set<string>();
	const names: string[] = [];
	for (const row of rows) {
		const value = row?.distillery;
		if (typeof value !== "string" || value.trim() === "" || seen.has(value)) continue;
		seen.add(value);
		names.push(value);
	}
	return names;
}
