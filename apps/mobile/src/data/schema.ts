// Story 2.3→3.1 (AC2/AC3; A2-schema transition — spine ER verbatim). The
// current schema retains Story 2.3's `draft` and `meta` tables and declares the
// Story 3.1 `entries` table appended through the existing migration machinery;
// static-corpus pins `entries` to this schema plus the runtime migration chain.
//
//   draft { integer id PK (singleton = 1 discipline lives at draft-writer.ts);
//           text draft_entry (JSON mode);
//           text updated_at (ISO 8601 UTC — Consistency Conventions Dates row) }
//   meta  { text key PK; text value }
//
// Meta ownership split (founder-ruled 2026-08-05; binding on 2.5/5.5/7.x — the
// split MUST stay visible here so 7.2's snapshot serializer and 7.5's restore
// compose on it):
//   - Record-owned (travels in backup snapshots): the FR-34 milestone-dismissed
//     flag — key `milestone_backup_suggestion_dismissed`, value pinned "1"
//     (5.5; runtime-created via the meta upsert seam) — never re-fires after
//     restore.
//   - Device-local (never travels): backup folder reference (key `backup_folder_reference`, 7.1 — device-local JSON: platform discriminator + SAF URI / security-scoped bookmark + display name), last-backup timestamp (key `backup_last_timestamp`, 7.1 — ISO 8601 UTC, refreshed ONLY on a committed snapshot write; staleness is the signal), the automatic-backup-configured flag (key `backup_auto_configured`, value "1" when configured — E7 owns the write, 5.5 reads only, absent = not configured), taxonomy versions — key `taxonomy_versions` (2.5; runtime-created by the boot composition), first_open_done (key `first_open_done`, 2.4) — restore-onto-new-phone re-derives.
// Ownership is by KEY NAMING; this story ships the table + seam ONLY and
// pre-creates zero consumer key rows (META_SEED_ROWS = [], R-012).
//
// External imports are limited to the pure domain public entry plus
// drizzle-orm and drizzle-orm/sqlite-core (design assumption 2: these table
// definitions and constraints remain plain-JS composable and node-safe;
// static-corpus carries the current whitelist arm).

import { VERDICTS, type Verdict } from "@forgetfuldrinker/domain";
import { sql } from "drizzle-orm";
import { check, integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

const VERDICT_SQL_LIST = VERDICTS.map((verdict) => `'${verdict}'`).join(", ");

/** The draft singleton — the app holds at most ONE in-flight draft, row id=1. */
export const draft = sqliteTable("draft", {
	id: integer("id").primaryKey(),
	draftEntry: text("draft_entry", { mode: "json" }),
	updatedAt: text("updated_at"),
});

/** Device-local + record-owned key-value bookkeeping (ownership split above). */
export const meta = sqliteTable("meta", {
	key: text("key").primaryKey(),
	value: text("value"),
});

/**
 * Logged entries. Story 3.9 owns local UUID generation and writes; this table
 * only establishes storage. `logged_at` is immutable after capture, while
 * `activity_at` is ordering-only and never a displayed timestamp.
 */
export const entries = sqliteTable(
	"entries",
	{
		id: text("id").primaryKey(),
		type: text("type").notNull(),
		distillery: text("distillery"),
		expression: text("expression"),
		nameOverride: text("name_override"),
		origin: text("origin"),
		flavorTags: text("flavor_tags", { mode: "json" }).$type<string[]>().notNull(),
		sliderSweetDry: real("slider_sweet_dry"),
		sliderLightFull: real("slider_light_full"),
		sliderSmoothPunchy: real("slider_smooth_punchy"),
		verdict: text("verdict", { enum: VERDICTS }).$type<Verdict>().notNull(),
		notes: text("notes"),
		pricePaid: text("price_paid"),
		loggedAt: text("logged_at").notNull(),
		activityAt: text("activity_at").notNull(),
		noseFlavorTags: text("nose_flavor_tags", { mode: "json" }).$type<string[]>(),
		finishFlavorTags: text("finish_flavor_tags", { mode: "json" }).$type<string[]>(),
		finishAfterfeel: text("finish_afterfeel", { mode: "json" }).$type<string[]>(),
		finishPersistence: text("finish_persistence", { enum: ["short", "medium", "long"] }),
	},
	(table) => [
		check(
			"entries_flavor_tags_json_array_check",
			sql`json_valid(${table.flavorTags}) and json_type(${table.flavorTags}) = 'array'`,
		),
		check("entries_verdict_check", sql`${table.verdict} in (${sql.raw(VERDICT_SQL_LIST)})`),
		check(
			"entries_nose_flavor_tags_check",
			sql`${table.noseFlavorTags} IS NULL OR (json_valid(${table.noseFlavorTags}) AND json_type(${table.noseFlavorTags}) = 'array')`,
		),
		check(
			"entries_finish_flavor_tags_check",
			sql`${table.finishFlavorTags} IS NULL OR (json_valid(${table.finishFlavorTags}) AND json_type(${table.finishFlavorTags}) = 'array')`,
		),
		check(
			"entries_finish_afterfeel_check",
			sql`${table.finishAfterfeel} IS NULL OR (json_valid(${table.finishAfterfeel}) AND json_type(${table.finishAfterfeel}) = 'array')`,
		),
		check(
			"entries_finish_persistence_check",
			sql`${table.finishPersistence} IS NULL OR (${table.finishPersistence} IN ('short','medium','long'))`,
		),
	],
);
