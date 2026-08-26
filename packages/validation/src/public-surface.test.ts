import assert from "node:assert/strict";
import { test } from "node:test";

// ATDD Story 2.5 — V1 (P1; Coverage Plan V1-validation-public-surface). The validation
// public entry after this story must export EXACTLY PACKAGE_NAME + the pinned §C taxonomy
// surface — no more, no less: the deferred `entry`/`backup-snapshot` schema families belong
// to their owning stories (E3/E7) and scope creep into them is a NAMED red in EITHER
// direction (missing taxonomy exports now; preempted entry/backup exports later).

const EXPECTED_SURFACE = [
	"PACKAGE_NAME", // the placeholder's existing export — stays
	"SPIRIT_TYPE_KEYS",
	"FLAVOR_STARTER_10",
	"FLAVOR_FAMILIES",
	"SCOTCH_REGIONS",
	"STYLE_TRIO",
	"RUM_ORIGINS",
	"PRESELECT_MAP",
	"FlavorLexiconSchema",
	"OriginOptionsSchema",
	"DistilleriesSchema",
	"activeTags",
	"resolveTagLabel",
	"taxonomyVersionMap",
];

const CREEP_PATTERN = /Entry|Backup|Snapshot/i; // the deferred trio's owning-story families (E3/E7)

test("V1-validation-public-surface: entry exports == PACKAGE_NAME + pinned §C taxonomy surface EXACTLY; no entry/backup-schema creep", async () => {
	const mod = await import("./index.ts");
	const keys = Object.keys(mod).sort();
	assert.ok(
		keys.length > 0,
		"V1: the public entry exposed ZERO exports — vacuous surface (no-false-green #2)",
	);
	const missing = EXPECTED_SURFACE.filter((e) => !keys.includes(e));
	const extra = keys.filter((k) => !EXPECTED_SURFACE.includes(k));
	assert.deepEqual(
		missing,
		[],
		`V1 NAMED RED: pinned taxonomy surface exports ABSENT from the public entry (land step 5): ${JSON.stringify(missing)} — exports seen (${keys.length}): [${keys.join(", ")}]`,
	);
	assert.deepEqual(
		extra,
		[],
		`V1: UNEXPECTED extra exports beyond the pinned surface (scope creep either direction is a named red): ${JSON.stringify(extra)}`,
	);
	const creeps = keys.filter((k) => CREEP_PATTERN.test(k));
	assert.deepEqual(
		creeps,
		[],
		`V1: preempted entry/backup-snapshot family exports present — those belong to E3/E7 (the placeholder's deferred trio): ${JSON.stringify(creeps)}`,
	);
	console.log(
		`[V1] public-entry exports seen = ${keys.length}; expected surface = ${EXPECTED_SURFACE.length} (set equality both directions; no creep)`,
	);
});
