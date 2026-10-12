/** Raw Catalog row defaults shared by the render fixtures; no SUT-derived oracles. */
import type { CatalogRawRow } from "../data/catalog-read.ts";

export type CatalogFixtureRow = Omit<CatalogRawRow, "flavor_tags"> & { flavor_tags: string[] };

export function catalogRow(overrides: Partial<CatalogFixtureRow> = {}): CatalogFixtureRow {
	return {
		id: "fixt-a",
		type: "scotch",
		distillery: "Ardbeg",
		expression: "Wee Beastie",
		name_override: null,
		origin: "Islay",
		verdict: "Loved",
		logged_at: "2026-07-30T12:00:00.000Z",
		activity_at: "2026-09-08T03:00:00.000Z",
		notes: null,
		...overrides,
		flavor_tags: [...(overrides.flavor_tags ?? [])],
	};
}
