// Public entry point of @forgetfuldrinker/validation. Story 2.5 lands ONLY the
// three taxonomy schema families (AD-7) + the AD-6 retirement/version helpers —
// this package's first real content under the ratified purity narrowing (zod is
// a declared dependency; decision record docs/decisions/dr-2026-08-14-…). The
// deferred `entry`/`backup-snapshot` schema families belong to their owning
// stories (E3/E7) and are NOT exported here — the public surface is pinned
// EXACTLY below (V1 arm: no more, no less; creep either direction is a named red).
export const PACKAGE_NAME = "validation";

export {
	SPIRIT_TYPE_KEYS,
	FLAVOR_STARTER_10,
	FLAVOR_FAMILIES,
	SCOTCH_REGIONS,
	STYLE_TRIO,
	RUM_ORIGINS,
	PRESELECT_MAP,
	FlavorLexiconSchema,
	OriginOptionsSchema,
	DistilleriesSchema,
} from "./taxonomy.ts";

export { activeTags, resolveTagLabel, taxonomyVersionMap } from "./retirement-helpers.ts";
