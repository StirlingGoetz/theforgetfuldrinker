// Story 7.1 DEV suite — test-design-story-7-1 §7.1-NODE-002 (R01): the
// relative-date composition for the State B status row. Stored ISO 8601 UTC +
// injected now → the composed display line behind the frozen
// `settingsBackupLastBackupTemplate` cell ("Last backup: {relative date},
// {time}"); the spec's "Last backup today, 21:14" anchors the wording.
// Absent/malformed stored timestamps NEVER compose a display (absent = no
// composition, never invented); the composition is deterministic and
// input-immutability-proven; EN-only per the story record.

import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { composeBackupLastBackupLine, parseBackupTimestampIso } from "./backup-relative-date.ts";

const TEMPLATE = "Last backup: {relative date}, {time}";

describe("Story 7.1 relative-date composition acceptance (7.1-NODE-002)", () => {
	test("7.1-NODE-002 R01-1 [P0] the 'today' anchor: a stored timestamp on the same UTC day composes 'today' with the stored UTC clock time", () => {
		const now = "2026-09-20T21:14:00.000Z";
		const composed = composeBackupLastBackupLine("2026-09-20T12:07:00.000Z", now, TEMPLATE);
		assert.equal(composed, "Last backup: today, 12:07");
		// The spec's example shape: the relative date and the clock time, comma-joined.
		assert.ok(composed?.startsWith("Last backup: today, "));
	});

	test("7.1-NODE-002 R01-2 [P0] yesterday composes 'yesterday' on the UTC calendar-day boundary", () => {
		const composed = composeBackupLastBackupLine(
			"2026-09-19T23:59:00.000Z",
			"2026-09-20T00:01:00.000Z",
			TEMPLATE,
		);
		assert.equal(composed, "Last backup: yesterday, 23:59");
		// Same-instant, next-day now flips today → yesterday (UTC comparison only).
		const stillYesterday = composeBackupLastBackupLine(
			"2026-09-19T12:00:00.000Z",
			"2026-09-20T12:00:00.000Z",
			TEMPLATE,
		);
		assert.equal(stillYesterday, "Last backup: yesterday, 12:00");
	});

	test("7.1-NODE-002 R01-3 [P0] within the past week composes the weekday name", () => {
		// 2026-09-20 is a Sunday (UTC); three days back is Thursday.
		const composed = composeBackupLastBackupLine(
			"2026-09-17T08:30:00.000Z",
			"2026-09-20T08:30:00.000Z",
			TEMPLATE,
		);
		assert.equal(composed, "Last backup: Thursday, 08:30");
	});

	test("7.1-NODE-002 R01-4 [P0] older than the week window composes the UTC calendar date (house short-month form)", () => {
		const composed = composeBackupLastBackupLine(
			"2026-07-30T23:30:00.000Z",
			"2026-09-20T12:00:00.000Z",
			TEMPLATE,
		);
		assert.equal(composed, "Last backup: 30 Jul 2026, 23:30");
	});

	test("7.1-NODE-002 R01-5 [P0] absent/malformed stored timestamps NEVER compose a display (absent = no composition, never invented)", () => {
		for (const absent of [null, undefined, "", "yesterday", "2026-09-20", "not-a-date"]) {
			assert.equal(
				composeBackupLastBackupLine(absent, "2026-09-20T12:00:00.000Z", TEMPLATE),
				null,
				`stored ${JSON.stringify(absent)} never composes a display`,
			);
		}
		// A malformed now is equally absent — the composition is honest or nothing.
		assert.equal(
			composeBackupLastBackupLine("2026-09-20T12:00:00.000Z", "garbage", TEMPLATE),
			null,
		);
		// A blank caller template never composes either (the module owns no copy).
		assert.equal(
			composeBackupLastBackupLine("2026-09-20T12:00:00.000Z", "2026-09-20T12:00:00.000Z", ""),
			null,
		);
		// Shape-valid but impossible calendar dates reject (no silent rollover).
		assert.equal(parseBackupTimestampIso("2026-02-30T12:00:00.000Z"), null);
	});

	test("7.1-NODE-002 R01-6 [P1] determinism + input immutability over the injected now (EN-only vocabulary)", () => {
		const stored = "2026-09-20T12:07:00.000Z";
		const now = "2026-09-20T21:14:00.000Z";
		const first = composeBackupLastBackupLine(stored, now, TEMPLATE);
		const second = composeBackupLastBackupLine(stored, now, TEMPLATE);
		assert.equal(first, second, "same stored + now in, same display out — deterministic");
		assert.equal(first, "Last backup: today, 12:07");
		// The inputs are never mutated by the composition.
		assert.equal(stored, "2026-09-20T12:07:00.000Z");
		assert.equal(now, "2026-09-20T21:14:00.000Z");
	});
});
