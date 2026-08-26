// Story 2.3 (AC2; A2-schema arm — spine ER verbatim). The store's initial
// schema: exactly TWO tables this story (create-tables-when-needed — the
// `entries` table is 3.1's migration through this machinery, never created
// here; static-corpus carries the NEGATIVE arm).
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
//     flag (5.5) — never re-fires after restore.
//   - Device-local (never travels): backup folder reference, last-backup timestamp, taxonomy versions — key `taxonomy_versions` (2.5; runtime-created by the boot composition), first_open_done (key `first_open_done`, 2.4) — restore-onto-new-phone re-derives.
// Ownership is by KEY NAMING; this story ships the table + seam ONLY and
// pre-creates zero consumer key rows (META_SEED_ROWS = [], R-012).
//
// External imports limited to drizzle-orm/sqlite-core (design assumption 2:
// sqlite-core table defs are plain-JS composable and node-safe; static-corpus
// carries the whitelist arm).

import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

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
