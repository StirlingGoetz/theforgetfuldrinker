// Public entry point of @forgetfuldrinker/validation. Story 2.5 lands ONLY the
// three taxonomy schema families (AD-7) + the AD-6 retirement/version helpers —
// this package's first real content under the ratified purity narrowing (zod is
// a declared dependency; decision record docs/decisions/dr-2026-08-14-…). The
// deferred `entry`/`backup-snapshot` schema families belong to their owning
// stories (E3/E7) and are NOT exported here — the public surface is pinned
// EXACTLY below (V1 arm: no more, no less; creep either direction is a named red).
export const PACKAGE_NAME = "validation";

export { activeTags, resolveTagLabel, taxonomyVersionMap } from "./retirement-helpers.ts";
export {
	DistilleriesSchema,
	FLAVOR_FAMILIES,
	FLAVOR_STARTER_10,
	FlavorLexiconSchema,
	OriginOptionsSchema,
	PRESELECT_MAP,
	RUM_ORIGINS,
	SCOTCH_REGIONS,
	SPIRIT_TYPE_KEYS,
	STYLE_TRIO,
} from "./taxonomy.ts";
