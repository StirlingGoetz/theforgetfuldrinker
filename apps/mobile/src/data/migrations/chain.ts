// Story 2.3 (Task 5; §F) — the runtime migration chain, mirrored from the
// drizzle-kit generated artifacts in THIS folder (drizzle.config.ts →
// `pnpm exec drizzle-kit generate`, procedure recorded in drizzle.config.ts).
// Journal order is the chain order (journal idx 0 → chain id 1; strictly
// ascending). Steps are APPEND-ONLY: a schema change = a NEW generated
// migration appended here, never an edited step (forward-only, NFR-14).
// Statements within a step run inside ONE transaction (§F per-step
// transactional semantics; migrator-bookkeeping.ts is the execution machinery).
//
// Steps currently mirrored (drizzle-kit journal _journal.json):
//   0000_melodic_songbird → chain id 1: draft + meta per the spine ER.
//   0001_left_jasper_sitwell → chain id 2: entries per Story 3.1.

import type { MigrationStep } from "../migrator-bookkeeping.ts";

export const MIGRATION_CHAIN: readonly MigrationStep[] = [
	{
		id: 1,
		sql:
			"CREATE TABLE `draft` (\n" +
			"\t`id` integer PRIMARY KEY NOT NULL,\n" +
			"\t`draft_entry` text,\n" +
			"\t`updated_at` text\n" +
			");\n" +
			"CREATE TABLE `meta` (\n" +
			"\t`key` text PRIMARY KEY NOT NULL,\n" +
			"\t`value` text\n" +
			");",
	},
	{
		id: 2,
		sql:
			"CREATE TABLE `entries` (\n" +
			"\t`id` text PRIMARY KEY NOT NULL,\n" +
			"\t`type` text NOT NULL,\n" +
			"\t`distillery` text,\n" +
			"\t`expression` text,\n" +
			"\t`name_override` text,\n" +
			"\t`origin` text,\n" +
			"\t`flavor_tags` text NOT NULL,\n" +
			"\t`slider_sweet_dry` real,\n" +
			"\t`slider_light_full` real,\n" +
			"\t`slider_smooth_punchy` real,\n" +
			"\t`verdict` text NOT NULL,\n" +
			"\t`notes` text,\n" +
			"\t`price_paid` text,\n" +
			"\t`logged_at` text NOT NULL,\n" +
			"\t`activity_at` text NOT NULL,\n" +
			'\tCONSTRAINT "entries_flavor_tags_json_array_check" CHECK(json_valid("entries"."flavor_tags") and json_type("entries"."flavor_tags") = \'array\'),\n' +
			"\tCONSTRAINT \"entries_verdict_check\" CHECK(\"entries\".\"verdict\" in ('Disliked', 'Fine', 'Liked', 'Loved'))\n" +
			");",
	},
];
