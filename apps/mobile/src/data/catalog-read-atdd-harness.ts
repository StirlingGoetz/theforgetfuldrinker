// F009 (H5): the shared catalog-read ATDD harness split from
// catalog-read.atdd.test.ts so the story arms can live in focused files.
// Non-test module: never discovered by a lane glob.
export type CatalogModule = Record<string, (...args: never[]) => unknown>;

export function rawRow(overrides: Record<string, unknown> = {}) {
	return {
		id: "fixt-entry-001",
		type: "scotch",
		distillery: "Ardbeg",
		expression: "Wee Beastie",
		name_override: null,
		origin: "Islay",
		verdict: "Loved",
		logged_at: "2026-07-30T23:30:00.000Z",
		activity_at: "2026-09-08T04:00:00.000Z",
		// 4.2 re-pin: the widened row boundary (nullable notes + JSON-text
		// flavor_tags) is validated on every parsed row, so 4.1-era fixtures
		// carry the additive columns in raw SQL text shape.
		notes: null,
		flavor_tags: "[]",
		...overrides,
	};
}

export const projectionOptions = {
	typeLabels: {
		scotch: "Scotch",
		bourbon: "Bourbon",
		rye: "Rye",
		rum: "Rum",
		irish: "Irish",
		american_single_malt: "American Single Malt",
		japanese: "Japanese",
		canadian: "Canadian",
		world_whisky: "World Whisky",
		other: "Other",
	},
	fallbackTemplate: "Untitled {type}",
};
