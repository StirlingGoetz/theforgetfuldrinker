// Story 2.3 (Task 5; §F) — the runtime migration chain, mirrored from the
// drizzle-kit generated artifacts in THIS folder (drizzle.config.ts →
// `pnpm exec drizzle-kit generate`, procedure recorded in drizzle.config.ts).
// Journal order is the chain order (journal idx 0 → chain id 1; strictly
// ascending). Steps are APPEND-ONLY: a schema change = a NEW generated
// migration appended here, never an edited step (forward-only, NFR-14).
// Statements within a step run inside ONE transaction (§F per-step
// transactional semantics; migrator-bookkeeping.ts is the execution machinery).
//
// Steps currently mirrored (drizzle-kit journal _journal.json, 2026-08-17):
//   0000_melodic_songbird → chain id 1: draft + meta per the spine ER.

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
];
