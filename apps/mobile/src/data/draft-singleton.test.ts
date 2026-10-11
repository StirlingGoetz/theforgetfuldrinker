import assert from "node:assert/strict";
import { describe, test } from "node:test";

// ATDD Story 2.3 — AC2 A2-singleton+updatedat arm (test-design-story-2-3.md
// Coverage Plan: "write helper's emitted statement carries id=1 (upsert shape);
// updated_at matches the ISO-8601 UTC regex over helper output with injected clock").
// L1 pure core: zero external imports; RED at baseline ae77ae4 — ./draft-writer.ts absent.
//
// Pinned contract point from draft-writer.ts:
//   - buildDraftUpsertStatement(payloadJson: string, now:	Date) =>
//     { sql: string; params: readonly [1, string, string] } — the canonical
//     upsert-shaped emission for the draft singleton (spine ER column order:
//     id, draft_entry, updated_at; DRAFT_SINGLETON discipline id=1 always).

import { buildDraftUpsertStatement } from "./draft-writer.ts";

const ISO_8601_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;

// F055 (M4): the file's arms grouped under one module subject
// (suite-level failure label; interleaved harness defs ride inside the
// describe scope; assertions byte-preserved, nothing moved).
describe("draft singleton upsert statement (A2/A2-updatedat)", () => {
	test("A2-singleton: every draft write statement carries the singleton id=1 (upsert discipline)", () => {
		const statements = [
			buildDraftUpsertStatement('{"alpha":1}', new Date("2026-08-17T00:00:00.000Z")),
			buildDraftUpsertStatement('{"beta":[2]}', new Date("2026-08-17T12:34:56.789Z")),
		];
		let checked = 0;
		for (const { sql, params } of statements) {
			assert.match(
				sql,
				/insert\s+into\s+("|`)?draft("|`)?/i,
				"emission is INSERT-shaped against the draft table (upsert shape)",
			);
			assert.equal(
				params[0],
				1,
				"the id parameter is always the singleton 1 — a second row is never writable (R-011)",
			);
			checked += 1;
		}
		assert.ok(checked > 0, `statements checked: ${checked} (non-vacuous counter)`);
	});

	test("A2-singleton: param tuple is exactly [1, payloadJson, updatedAtIso] (canonical shapes only)", () => {
		const now = new Date("2026-08-17T03:44:36.000Z");
		const { params } = buildDraftUpsertStatement('{"rows":[]}', now);
		assert.equal(params.length, 3, "spine-ER three-column tuple (id, draft_entry, updated_at)");
		assert.deepEqual(
			[...params],
			[1, '{"rows":[]}', now.toISOString()],
			"canonical param tuple: singleton id verbatim, byte-equal payload, injected-clock timestamp",
		);
	});

	test("A2-updatedat: updated_at is ISO 8601 UTC from the injected clock (regex pin)", () => {
		const fixed = new Date("2026-08-17T03:44:36.000Z");
		const { params } = buildDraftUpsertStatement("{}", fixed);
		assert.match(
			params[2],
			ISO_8601_UTC,
			"updated_at matches /^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}(\\.\\d+)?Z$/ (Consistency Conventions Dates row)",
		);
		assert.equal(params[2], "2026-08-17T03:44:36.000Z", "injected clock round-trips byte-exact");
	});
});
