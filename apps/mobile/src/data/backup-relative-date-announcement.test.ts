// Story 7.6 acceptance (test-design-story-7-6 §Part (b) N46-1; the ATDD RED
// scaffold's GREEN flip is LANDED — the arms bind the shipped composition):
// the status-row SR announcement recomposed in the EXACT frozen format
// ("Backed up. Last backup today, 21:14. Folder: {name}") as a pure
// plain-Node composition beside `backup-relative-date.ts` (the 7.1-NODE-002
// R01 suite's sibling lane).
//
// The production module EXISTS (`./backup-relative-date-announcement.ts`) and
// every arm below proves the LANDED contract behaviorally — never an import
// crash, skip, or zero-work failure (the 7.2/7.4/7.5 scaffold precedent). The
// missing-export guard below stays as the regression tripwire: a missing
// export fails with a named reason, never silently. Remediation wave 1
// (tq-1/ca-1) extends the census: the malformed-options census covers the
// WHOLE field class (blank relativeTemplate, non-string folderTemplate, blank
// folderTemplate each raise TypeError; a non-string folderName silently DROPS
// the folder piece — the L82 type-guard class), and the folder-name fill is
// proven VERBATIM for $-bearing OS display names (the function-replacement
// fill; a string replacement would expand $&, $`, $', $$ instead of speaking
// the folder identity — NFR-10 literal truth).
//
// The bound contract (documented here; the module/file name landed as the
// generation spec's suggestion — the assigned co-located suite name pins it —
// final at implementation; bytes/behavior bind; a DEV rename is a recorded
// scaffold correction):
//
//   backup-relative-date-announcement.ts (pure / store-free / RN-free /
//   IO-free / copy-free — the composed-format pieces are CALLER-OWNED bytes,
//   the backup-relative-date.ts template-owner precedent):
//
//     composeBackupStatusAnnouncement(
//       storedIso: unknown,
//       nowIso: unknown,
//       folderName: unknown,
//       options: {
//         titleWord: string;        // the word-only title bytes (the caller
//                                   //   strips the ✓ glyph — never the visible
//                                   //   cell; spec 5.1 L234)
//         relativeTemplate: string; // the caller-owned COLON-FREE relative
//                                   //   template ("Last backup {relative
//                                   //   date}, {time}") matching the frozen
//                                   //   format's relative segment
//         folderTemplate: string;   // the caller-owned folder template
//                                   //   ("Folder: {name}" — the frozen cell
//                                   //   bytes; its colon is the frozen format's)
//       },
//     ): string | null
//
//   Semantics (the RECORDED DELTA's fix obligation, story spec §Status-row
//   announcement):
//   - The relative segment rides the EXISTING pure module
//     `composeBackupLastBackupLine(storedIso, nowIso, relativeTemplate)` —
//     never a byte edit to that module (the shared-api specialist row).
//   - A null relative segment (absent/malformed stored/now timestamps — the
//     R01-5 class) → the WHOLE composition is null: an announcement is never
//     invented from nothing.
//   - The folder segment composes only for a nonblank string folderName;
//     blank/absent → the segment is DROPPED (the join-filter discipline: no
//     segment ever emits empty — story spec failure mode (c)).
//   - Malformed OPTIONS (any field not a nonblank string) → TypeError
//     fail-closed (structurally invalid call — the 6.2 composer precedent).
//   - Segments join with ". " (periods BETWEEN segments — the frozen format);
//     never a trailing separator, never an empty segment; deterministic;
//     inputs never mutated.
//   - NO new `en.ts` announcement cell (NFR-9 — one surface per composed
//     status row); the composed format is byte-pinned by THESE arms plus the
//     render-lane W46-6..10 utterance arms.

import assert from "node:assert/strict";
import { describe, test } from "node:test";

const ANNOUNCEMENT_PATH = "./backup-relative-date-announcement.ts";

/** The composition surface under test (documented above; bound at DEV). */
type PlannedAnnouncement = {
	composeBackupStatusAnnouncement: (
		storedIso: unknown,
		nowIso: unknown,
		folderName: unknown,
		options: {
			titleWord: string;
			relativeTemplate: string;
			folderTemplate: string;
		},
	) => string | null;
};

/**
 * The missing-export guard: the arm fails HERE with the named missing-export
 * reason if the landed export disappears — a regression tripwire, never a
 * silent skip (the 7.2/7.4/7.5 scaffold precedent).
 */
async function plannedAnnouncement(): Promise<PlannedAnnouncement> {
	let module: PlannedAnnouncement | undefined;
	try {
		module = (await import(ANNOUNCEMENT_PATH)) as unknown as PlannedAnnouncement;
	} catch {
		module = undefined;
	}
	if (module === undefined || typeof module.composeBackupStatusAnnouncement !== "function") {
		assert.fail(
			`Story 7.6 (missing export): the landed announcement composition ` +
				`${ANNOUNCEMENT_PATH} no longer exports its planned surface — a ` +
				`regression against the shipped seam, never a silent one. The ` +
				`status-row announcement recomposition (Story 7.6 DEV Task 3) is ` +
				`bound here: the frozen-format segment composition (word-only title ` +
				`+ colon-free relative segment + folder line, joined with ". ") must ` +
				`stay observable.`,
		);
	}
	return module;
}

// The caller-owned composed-format pieces (the FROZEN format's bytes — the
// arms inject them exactly as the page will; the composed UTTERANCE bytes are
// pinned by these arms, never an en.ts cell).
const TITLE_WORD = "Backed up";
const RELATIVE_TEMPLATE = "Last backup {relative date}, {time}";
const FOLDER_TEMPLATE = "Folder: {name}";
const FOLDER_NAME = "Drive/forgetfuldrinker";
// The spec 5.1 L233 example's clock shape: a committed same-UTC-day timestamp
// composes "today" with the stored UTC clock time (the 7.1 R01-1 anchor).
const STORED = "2026-09-20T12:07:00.000Z";
const NOW = "2026-09-20T21:14:00.000Z";

function options() {
	return {
		titleWord: TITLE_WORD,
		relativeTemplate: RELATIVE_TEMPLATE,
		folderTemplate: FOLDER_TEMPLATE,
	};
}

describe("Story 7.6 announcement composition acceptance (7.6-COMP-001 N46-1, Part b)", () => {
	test("7.6-COMP-001 N46-1-a [P0] (Part b, Node pure) the frozen-format segments compose from committed truth — word-only title + colon-free relative segment + folder line, joined with '. ' (remediation wave 1 tq-3: the RED-era framing retired, the arm ID/pins unchanged)", async () => {
		const { composeBackupStatusAnnouncement } = await plannedAnnouncement();
		const composed = composeBackupStatusAnnouncement(STORED, NOW, FOLDER_NAME, options());
		// The EXACT frozen-format utterance (the byte pin — the composed format,
		// never an en.ts cell): word-only title, colon-free relative segment with
		// the committed clock time, folder line with its frozen colon.
		assert.equal(composed, "Backed up. Last backup today, 12:07. Folder: Drive/forgetfuldrinker");
		// The segment census: the ". "-split yields EXACTLY the three frozen
		// segments in order — no fourth segment, no empty segment.
		assert.deepEqual(composed?.split(". "), [
			"Backed up",
			"Last backup today, 12:07",
			"Folder: Drive/forgetfuldrinker",
		]);
		// The ✓ glyph NEVER rides the composed utterance (decorative-adjacent,
		// spec L234 — the visible cell keeps it, the announcement strips it).
		assert.ok(!composed?.includes("✓"), "the utterance carries no ✓ glyph");
		// The recorded delta's second fix — the PREFIX colon is gone: the
		// relative segment is "Last backup {relative date}, {time}", never a
		// "Last backup:" prefix. SANCTIONED ARM CORRECTION (recorded reason):
		// the scaffold census asserted "exactly one colon (the folder
		// segment's)" — but the frozen format's OWN {time} fill carries the
		// HH:MM clock colon (the byte authority spec 5.1 L233 reads "Backed up.
		// Last backup today, 21:14. Folder: Drive/forgetfuldrinker" — the clock
		// colon IS the frozen format's byte), contradicting the arm's own
		// byte-exact pin above. The corrected census pins the prefix fix
		// exactly: the relative segment never carries a "Last backup:" prefix,
		// and the utterance's total colons are EXACTLY the frozen format's own
		// two (the {time} clock fill + the folder segment).
		assert.ok(!composed?.includes("Last backup:"), "the relative segment is prefix-colon-free");
		assert.equal(
			composed?.match(/:/g)?.length,
			2,
			"exactly the frozen format's own colons (the {time} clock fill + the folder segment)",
		);
	});

	test("7.6-COMP-001 N46-1-b [P0] (Part b, Node pure) absent/malformed stored or now timestamps NEVER compose (the R01-5 class) — the composition is null, never an invented announcement", async () => {
		const { composeBackupStatusAnnouncement } = await plannedAnnouncement();
		for (const malformedStored of [
			null,
			undefined,
			"",
			"not-a-date",
			123,
			"2026-13-45T99:99:99.000Z",
		]) {
			assert.equal(
				composeBackupStatusAnnouncement(malformedStored, NOW, FOLDER_NAME, options()),
				null,
				`a malformed stored timestamp (${String(malformedStored)}) never composes`,
			);
		}
		for (const malformedNow of [null, undefined, "", "not-a-date", 123]) {
			assert.equal(
				composeBackupStatusAnnouncement(STORED, malformedNow, FOLDER_NAME, options()),
				null,
				`a malformed now (${String(malformedNow)}) never composes`,
			);
		}
	});

	test("7.6-COMP-001 N46-1-c [P0] (Part b, Node pure) no segment ever emits empty (the join-filter discipline): a blank/absent folder name drops the folder segment — the committed segments still compose, never an empty segment, never a trailing separator", async () => {
		const { composeBackupStatusAnnouncement } = await plannedAnnouncement();
		for (const absentFolder of ["", "   ", null, undefined]) {
			const composed = composeBackupStatusAnnouncement(STORED, NOW, absentFolder, options());
			assert.equal(
				composed,
				"Backed up. Last backup today, 12:07",
				`the folder segment drops for ${String(absentFolder)} — the rest composes`,
			);
			// The segment census: every emitted segment is non-empty (the
			// join-filter discipline) and there is no trailing separator.
			assert.ok(!composed?.includes(". ."), "no empty segment between separators");
			assert.ok(!composed?.endsWith(". "), "no trailing separator");
		}
	});

	test("7.6-COMP-001 N46-1-d [P0] (Part b, Node pure) deterministic + input-immutability-proven + fail-closed on structurally invalid options", async () => {
		const { composeBackupStatusAnnouncement } = await plannedAnnouncement();
		// Deterministic: same inputs in, same frozen utterance out, forever.
		const first = composeBackupStatusAnnouncement(STORED, NOW, FOLDER_NAME, options());
		const second = composeBackupStatusAnnouncement(STORED, NOW, FOLDER_NAME, options());
		assert.equal(first, second);
		// Input immutability: a frozen options object is never mutated by the call.
		const frozen = Object.freeze(options());
		composeBackupStatusAnnouncement(STORED, NOW, FOLDER_NAME, frozen);
		assert.deepEqual(frozen, options());
		assert.ok(Object.isFrozen(frozen), "the injected options stay frozen (never written)");
		// Fail-closed: structurally invalid OPTIONS raise TypeError (the
		// 6.2 composer precedent) — never a silent malformed utterance.
		assert.throws(
			() =>
				composeBackupStatusAnnouncement(STORED, NOW, FOLDER_NAME, {
					titleWord: 123 as unknown as string,
					relativeTemplate: RELATIVE_TEMPLATE,
					folderTemplate: FOLDER_TEMPLATE,
				}),
			TypeError,
			"a non-string titleWord fails closed",
		);
		assert.throws(
			() =>
				composeBackupStatusAnnouncement(STORED, NOW, FOLDER_NAME, {
					titleWord: TITLE_WORD,
					relativeTemplate: null as unknown as string,
					folderTemplate: FOLDER_TEMPLATE,
				}),
			TypeError,
			"a non-string relativeTemplate fails closed",
		);
		assert.throws(
			() =>
				composeBackupStatusAnnouncement(STORED, NOW, FOLDER_NAME, {
					titleWord: "",
					relativeTemplate: RELATIVE_TEMPLATE,
					folderTemplate: FOLDER_TEMPLATE,
				}),
			TypeError,
			"a blank titleWord (the meaning carrier) fails closed",
		);
		assert.throws(
			() =>
				composeBackupStatusAnnouncement(
					STORED,
					NOW,
					FOLDER_NAME,
					null as unknown as ReturnType<typeof options>,
				),
			TypeError,
			"a missing options object fails closed",
		);
	});
	test("7.6-COMP-001 N46-1-e [P0] (Part b, Node pure) remediation wave 1 (tq-1) the malformed-options census covers the WHOLE class fail-closed: blank relativeTemplate, non-string folderTemplate, and blank folderTemplate each raise TypeError (the validation-loop field class), and a non-string folderName (e.g. 123) silently DROPS the folder piece (the L82 type-guard class — never coerced into the utterance)", async () => {
		const { composeBackupStatusAnnouncement } = await plannedAnnouncement();
		// Blank relativeTemplate fails closed (the options loop admits only
		// nonblank strings — never a silent malformed utterance).
		assert.throws(
			() =>
				composeBackupStatusAnnouncement(STORED, NOW, FOLDER_NAME, {
					titleWord: TITLE_WORD,
					relativeTemplate: "",
					folderTemplate: FOLDER_TEMPLATE,
				}),
			TypeError,
			"a blank relativeTemplate fails closed",
		);
		// Non-string folderTemplate fails closed.
		assert.throws(
			() =>
				composeBackupStatusAnnouncement(STORED, NOW, FOLDER_NAME, {
					titleWord: TITLE_WORD,
					relativeTemplate: RELATIVE_TEMPLATE,
					folderTemplate: 123 as unknown as string,
				}),
			TypeError,
			"a non-string folderTemplate fails closed",
		);
		// Blank folderTemplate fails closed.
		assert.throws(
			() =>
				composeBackupStatusAnnouncement(STORED, NOW, FOLDER_NAME, {
					titleWord: TITLE_WORD,
					relativeTemplate: RELATIVE_TEMPLATE,
					folderTemplate: "",
				}),
			TypeError,
			"a blank folderTemplate fails closed",
		);
		// A non-string folderName (the L82 type-guard class) DROPS the folder
		// piece silently — the committed segments still compose, never a coerced
		// "Folder: 123" mangle.
		const dropped = composeBackupStatusAnnouncement(STORED, NOW, 123, options());
		assert.equal(dropped, "Backed up. Last backup today, 12:07");
		assert.ok(
			!dropped?.includes("Folder:"),
			"the non-string folder name never rides the utterance",
		);
	});

	test("7.6-COMP-001 N46-1-f [P0] (Part b, Node pure) remediation wave 1 (ca-1) the folder-name fill is VERBATIM: a $-bearing OS display name is inserted literally by the function-replacement fill — a string replacement would expand the replacement-pattern sequences ($&, $`, $', $$) instead of speaking the folder identity (NFR-10 literal truth)", async () => {
		const { composeBackupStatusAnnouncement } = await plannedAnnouncement();
		for (const dollarName of ["Backup $&", "Back$`ups", "B$'ackups", "Back$$ups", "$& $` $' $$"]) {
			const composed = composeBackupStatusAnnouncement(STORED, NOW, dollarName, options());
			assert.ok(
				composed?.endsWith(`Folder: ${dollarName}`),
				`the $-bearing name ${JSON.stringify(dollarName)} composes verbatim, never pattern-expanded`,
			);
			assert.equal(
				composed,
				`Backed up. Last backup today, 12:07. Folder: ${dollarName}`,
				"the frozen format holds with the verbatim $-bearing fill",
			);
		}
	});
});
