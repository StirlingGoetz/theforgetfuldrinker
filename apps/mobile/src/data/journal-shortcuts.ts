import type { RowQuery } from "./draft-read.ts";
import { flavorOptions } from "./flavor-options.ts";

export const journalLabels = new Map(flavorOptions.options.map(({ id, label }) => [id, label]));
// Creamy is primarily mouthfeel. Keep it searchable in every stage, but
// do not suggest it as an aroma unless the user explicitly reuses a pick.
export const mouthfeelId = "flavor-creamy";
export const defaultShortcuts = [
	"flavor-vanilla",
	"flavor-oak",
	"flavor-caramel",
	"flavor-smoke",
	"flavor-honey",
	"flavor-spice",
	"flavor-citrus",
	"flavor-dried-fruit",
];
if (![...defaultShortcuts, mouthfeelId].every((id) => journalLabels.has(id)))
	throw new Error("Invalid Journal defaults");

// One vote per pour, with deterministic ties. Filter to active IDs before
// ranking so private free text is never promoted to the shortcut grid.
export async function readShortcuts(query: RowQuery): Promise<string[]> {
	const ids = [...journalLabels.keys()];
	const rows = await query.queryRows(
		"SELECT tag.value AS tag_id FROM entries AS pour, json_each(pour.flavor_tags) AS tag " +
			"WHERE tag.type = 'text' AND tag.value IN (" +
			ids.map(() => "?").join(",") +
			") " +
			"GROUP BY tag.value ORDER BY COUNT(DISTINCT pour.id) DESC, tag.value ASC LIMIT 8",
		ids,
	);
	const found: string[] = [];
	for (const row of rows) {
		const id = (row as { tag_id?: unknown })?.tag_id;
		if (typeof id === "string" && journalLabels.has(id)) found.push(id);
	}
	return [...new Set([...found, ...defaultShortcuts])].slice(0, 8);
}
