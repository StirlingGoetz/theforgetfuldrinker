import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

// Step-8 remediation arm (F-7-7 / AA-4 — AC3/NFR-14): the hand-mirrored runtime
// chain and the drizzle-kit generated artifacts are pinned statement-exact over
// journal order. Before the fix, parity was recomputed TRUE out-of-band at
// review but NOTHING failed on a future append that updated the generated side
// and forgot the mirror — exactly the drift class the append-only mirror
// convention exists to prevent (3.1's `entries` migration inherits this
// machinery). This arm fails on any such drift: journal entry count == chain
// length; dense journal idx order maps to ascending chain ids (idx 0 → id 1);
// each step's sql is byte-exact with the generated file's statements
// (breakpoint-split, canonical rejoin).
// L1 static/pure: fs + the mirror import only.

import { MIGRATION_CHAIN } from "./migrations/chain.ts";

const MIGRATIONS_DIR = join(import.meta.dirname, "migrations");

interface JournalEntry {
	idx: number;
	tag: string;
}

/** Canonical statement extraction: drizzle-kit marks statement ends with the breakpoint line. */
function generatedStatements(sqlText: string): string[] {
	return sqlText
		.split(/^--> statement-breakpoint$/m)
		.map((statement) => statement.trim())
		.filter((statement) => statement.length > 0);
}

test("F-7-7 chain↔generated mirror parity: statements-exact over journal order + mirror id sequence", () => {
	const journalText = readFileSync(join(MIGRATIONS_DIR, "meta", "_journal.json"), "utf8");
	const journal = JSON.parse(journalText) as { entries: JournalEntry[] };
	const entries = [...journal.entries].sort((a, b) => a.idx - b.idx);
	assert.ok(
		entries.length > 0,
		"journal entries present (vacuity guard — an empty journal is RED, never a pass)",
	);
	assert.ok(MIGRATION_CHAIN.length > 0, "mirror chain non-empty (vacuity guard)");
	assert.equal(
		MIGRATION_CHAIN.length,
		entries.length,
		"every generated journal entry is mirrored exactly once (append-only convention — a forgotten mirror append is RED here)",
	);
	let statementsCompared = 0;
	for (let i = 0; i < entries.length; i += 1) {
		const entry = entries[i] as JournalEntry; // bounded by the loop condition
		assert.equal(
			entry.idx,
			i,
			"drizzle-kit journal idxs are dense ascending (the mirror's ordering anchor)",
		);
		const step = MIGRATION_CHAIN[i];
		assert.equal(
			step?.id,
			i + 1,
			"mirror id sequence: journal order position maps to the ascending chain id (idx 0 → chain id 1)",
		);
		const sqlText = readFileSync(join(MIGRATIONS_DIR, `${entry.tag}.sql`), "utf8");
		const generated = generatedStatements(sqlText);
		assert.ok(
			generated.length > 0,
			`${entry.tag}: generated artifact carries statements (non-vacuous)`,
		);
		assert.equal(
			step?.sql,
			generated.join("\n"),
			`chain step ${step?.id} (${entry.tag}): the mirrored SQL is byte-exact with the generated statements — ` +
				"a regeneration without re-mirroring drifts RED here (NFR-14 convention integrity)",
		);
		statementsCompared += generated.length;
	}
	console.log(
		`[F-7-7 chain parity] journal entries: ${entries.length}; statements compared byte-exact: ${statementsCompared}`,
	);
});
