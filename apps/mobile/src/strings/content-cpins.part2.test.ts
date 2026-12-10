import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";

import { strings } from "./en.ts";

// F023/F083 (H5+M4 joint): the 24 story CPIN cell pins split from
// content.test.ts into their own file (per-subject suite subjects); every
// assertion byte-preserved, nothing renumbered inside the arms.
//
const ALL_VALUES = () => Object.values(strings).filter((v): v is string => typeof v === "string");

type StringKey = keyof typeof strings;

describe("story CPIN cell pins: byte-exact seeding + consumption (5.2-7.6)", () => {
	// @ts-expect-error — NFR-6 typed-accessor contract: unknown keys are compile
	// errors, so localization stays additive by construction (never a runtime miss).
	const unknownKeyProbe: StringKey = "err.key.that.does.not.exist";
	void unknownKeyProbe;

	// Story 7.4 CPIN-7.4a/b (ATDD RED scaffold — the static frozen-copy family,
	// ST41-1/ST41-2): the THREE additive export cells are pinned BYTE-EXACT — the
	// same shape as the CPIN-7.1a/b + CPIN-7.3a/b precedent, appended after the 7.3
	// block. Production `en.ts` is NOT touched by this scaffold task (the 7.4
	// dispatch) — the pins FAIL against absence until DEV lands the cells; the DEV
	// leaf adds exactly these three cells with the suggested keys (the TEXT is
	// frozen, never the key's spelling authority — a key rename at implementation
	// is a recorded scaffold correction). The existing CPIN-7.1a/b + 7.3a/b pins
	// stay byte-green in the same lane (never re-pinned as failing here).

	test("Story 7.4 CPIN-7.4a: the THREE additive export cells are seeded BYTE-EXACT, distinct, exactly once, with no digit tokens (FR-46/FR-49; NFR-9; the transient cell's ✓ rides the words) — RED: the cells do not exist yet", () => {
		const table = strings as unknown as Record<string, unknown>;
		const requiredCells = [
			["settingsExportSectionLabel", "EXPORT / RESTORE"],
			["settingsExportCtaLabel", "Export a copy now"],
			["settingsExportSavedLabel", "Copy saved ✓"],
		] as const;
		let pinned = 0;
		for (const [key, verbatim] of requiredCells) {
			assert.equal(
				typeof table[key],
				"string",
				`the frozen cell "${key}" must exist in the seeded table (expected byte-exact: ${JSON.stringify(verbatim)})`,
			);
			assert.equal(
				table[key],
				verbatim,
				`the frozen cell "${key}" must be byte-exact: ${JSON.stringify(verbatim)}`,
			);
			pinned += 1;
		}
		assert.equal(pinned, 3, "non-vacuity: all THREE additive export cells pinned");
		// FR-49 (the ✓ never carries meaning alone): the transient cell's composed
		// bytes pair ✓ WITH the words — never a bare ✓.
		assert.ok(
			(table.settingsExportSavedLabel as string).includes("Copy saved") &&
				(table.settingsExportSavedLabel as string).includes("✓"),
			"the transient cell pairs ✓ with the words (FR-49 satisfied by the composed cell bytes)",
		);
		// NFR-9 one code per surface: each cell's value is a DISTINCT single addition.
		const values = ALL_VALUES();
		for (const [, verbatim] of requiredCells) {
			assert.equal(
				values.filter((v) => v === verbatim).length,
				1,
				`the frozen bytes are a distinct single addition: ${JSON.stringify(verbatim)}`,
			);
		}
		// No digit tokens in user-facing copy (the frozen-copy discipline).
		for (const [key] of requiredCells) {
			assert.doesNotMatch(
				table[key] as string,
				/\p{Nd}/u,
				`the cell "${key}" carries no digit tokens`,
			);
		}
		console.log("[strings] 7.4 pins: 3/3 verbatim export cells present");
	});

	test("Story 7.4 CPIN-7.4b / Story 8.6 amendment: the two active export cells are consumed; the saved-copy cell stays a tombstone; ownership and earlier copy stay unchanged", () => {
		const enSource = readFileSync(join(import.meta.dirname, "en.ts"), "utf8");
		const settingsPage = readFileSync(join(import.meta.dirname, "../../app/settings.tsx"), "utf8");
		// Continuity (byte-green): the ownership-split header still maps the locked
		// codes (the E7-owned setup panel mapping is the recorded shape).
		assert.ok(
			enSource.includes("ERR_BACKUP_FAILED → settingsBackupFailureReason"),
			"the ownership-split header mapping stays byte-green",
		);
		// Story 8.6 amendment: keep the original bytes, retire only the unproved save claim.
		for (const key of ["settingsExportSectionLabel", "settingsExportCtaLabel"]) {
			assert.ok(settingsPage.includes(key), `settings consumes "${key}"`);
		}
		assert.ok(
			!settingsPage.includes("settingsExportSavedLabel"),
			"saved-copy tombstone has no page consumer",
		);
		// Continuity (byte-green): the FR-45 statement stays the ONE seeded
		// occurrence in the table — the export flow adds NO duplicate cell.
		const fr45Sentence =
			"Stored as a plain file in a folder you choose — anyone who can open that folder can read it. We never see it.";
		const occurrences = enSource.split(fr45Sentence).length - 1;
		assert.equal(
			occurrences,
			1,
			"the FR-45 sentence stays a single seeded occurrence (no duplicate cell)",
		);
		console.log("[strings] 7.4 consumed cells + continuity verified");
	});

	// Story 7.6 CPIN-7.6a/b (the static frozen-copy family, test-design-story-7-6
	// §Part d): the THREE additive About cells are pinned BYTE-EXACT — the same
	// shape as the CPIN-7.1a/b + 7.3a/b + 7.4a/b precedent, appended after the 7.4
	// block. The cells LANDED with the 7.6 DEV leaf (the pins bind the shipped
	// seeded bytes); the DEV leaf added exactly these three cells with the
	// suggested keys (the TEXT is frozen, never the key's spelling authority — a
	// key rename at implementation would be a recorded scaffold correction). The
	// TEXT bytes bind the CONFIRMED SOURCES: the caps `ABOUT` label rides the
	// founder-confirmed sketch bytes (Sketches L37 — the recorded copy-table gap;
	// never invented), the privacy statement + feedback link ride the page-spec
	// 5.1 copy table (L256/L257, byte-verified; the arrow is U+2192). The existing
	// CPIN-7.1a/b + 7.3a/b + 7.4a/b pins stay byte-green in the same lane (never
	// re-pinned as failing here).

	test("Story 7.6 CPIN-7.6a: the THREE additive About cells are seeded BYTE-EXACT, distinct, exactly once, with no digit tokens (FR-49; NFR-9; the section-4 label rides the founder-confirmed sketch caps bytes) — RED: the cells do not exist yet", () => {
		const table = strings as unknown as Record<string, unknown>;
		// INF01/R5: current-user exact JSON-files summary supersedes the universal location claim.
		const requiredCells = [
			["settingsAboutSectionLabel", "ABOUT"],
			[
				"settingsAboutPrivacyStatement",
				"No account, tracking or telemetry. Your local record is encrypted. Backups and exports you choose are plain JSON files; shares and feedback use your device's apps.",
			],
			["settingsAboutFeedbackLink", "Send feedback →"],
		] as const;
		let pinned = 0;
		for (const [key, verbatim] of requiredCells) {
			assert.equal(
				typeof table[key],
				"string",
				`the frozen cell "${key}" must exist in the seeded table (expected byte-exact: ${JSON.stringify(verbatim)})`,
			);
			assert.equal(
				table[key],
				verbatim,
				`the frozen cell "${key}" must be byte-exact: ${JSON.stringify(verbatim)}`,
			);
			pinned += 1;
		}
		assert.equal(pinned, 3, "non-vacuity: all THREE additive About cells pinned");
		// The feedback link's arrow is the EXACT pinned codepoint U+2192 (the
		// page-spec OBJ-5.1-11 bytes — never a hyphen-arrow stand-in).
		const feedback = table.settingsAboutFeedbackLink as string;
		assert.equal(
			feedback.codePointAt(feedback.indexOf("→")),
			0x2192,
			"the feedback link's arrow is the exact U+2192 codepoint",
		);
		// NFR-9 one code per surface: each cell's value is a DISTINCT single addition.
		const values = ALL_VALUES();
		for (const [, verbatim] of requiredCells) {
			assert.equal(
				values.filter((v) => v === verbatim).length,
				1,
				`the frozen bytes are a distinct single addition: ${JSON.stringify(verbatim)}`,
			);
		}
		// No digit tokens in user-facing copy (the frozen-copy discipline; the
		// privacy statement and feedback bytes carry none).
		for (const [key] of requiredCells) {
			assert.doesNotMatch(
				table[key] as string,
				/\p{Nd}/u,
				`the cell "${key}" carries no digit tokens`,
			);
		}
		console.log("[strings] 7.6 pins: 3/3 verbatim About cells present (U+2192 verified)");
	});

	test("Story 7.6 CPIN-7.6b: the settings page consumes the About cells; the ownership-split header and the locked ERR vocabulary gain NOTHING (no ERR code rides section 4); the mailto: recipient is release-config data, never a copy cell — RED: the page arm does not exist yet", () => {
		const enSource = readFileSync(join(import.meta.dirname, "en.ts"), "utf8");
		const settingsPage = readFileSync(join(import.meta.dirname, "../../app/settings.tsx"), "utf8");
		// The LANDED page arm: the page consumes the THREE About cells (the BYTES
		// bind via CPIN-7.6a) — the section-4 About surface is shipped.
		for (const key of [
			"settingsAboutSectionLabel",
			"settingsAboutPrivacyStatement",
			"settingsAboutFeedbackLink",
			// R5: precisely one additional in-app policy control.
			"settingsAboutPrivacyLink",
		]) {
			assert.ok(
				settingsPage.includes(key),
				`the settings page must consume "${key}" (expected the section-4 About arm, received none)`,
			);
		}
		// Continuity (byte-green): the ownership-split header mapping stays
		// byte-green — 7.6 gains NOTHING (no ERR code rides section 4).
		assert.ok(
			enSource.includes("ERR_BACKUP_FAILED → settingsBackupFailureReason"),
			"the ownership-split header mapping stays byte-green",
		);
		// The locked ERR vocabulary is UNCHANGED by 7.6: the en.ts source carries
		// EXACTLY the recorded seven-code set — no eighth/ninth member is added.
		const errTokens = [...new Set(enSource.match(/ERR_[A-Z_]+/g) ?? [])].sort();
		assert.deepEqual(errTokens, [
			"ERR_BACKUP_FAILED",
			"ERR_ENTRY_NOT_FOUND",
			"ERR_ENTRY_WRITE_FAILED",
			"ERR_PALATE_DERIVE_FAILED",
			"ERR_RESTORE_INVALID",
			"ERR_SHARE_COMPOSE_FAILED",
			"ERR_STORE_READ_FAILED",
		]);
		// The mailto: recipient is RELEASE/STORE-CONFIG data (the recorded
		// obligation): no en.ts CELL carries the mailto: bytes — the composition
		// never rides copy.
		const mailtoCells = Object.entries(strings).filter(([, value]) =>
			String(value).includes("mailto:"),
		);
		// R5: privacyContactAddress is display-only; mailto remains fixed release configuration.
		assert.equal(mailtoCells.length, 0, "no strings-table cell carries the mailto: bytes");
		console.log("[strings] 7.6 consumed cells + vocabulary continuity verified");
	});

	test("App notice delivery CPIN-NOTICE-1: the About notices link and route title are seeded byte-exact, distinct and consumed by the shipped pages", () => {
		const table = strings as unknown as Record<string, unknown>;
		const requiredCells = [
			["settingsAboutNoticesLink", "Third-party notices →"],
			["thirdPartyNoticesTitle", "Third-party notices"],
			["thirdPartyNoticesBullet", "• "],
		] as const;
		for (const [key, verbatim] of requiredCells) {
			assert.equal(table[key], verbatim, `the delivery cell "${key}" must be byte-exact`);
			assert.doesNotMatch(verbatim, /\p{Nd}/u, `the cell "${key}" carries no digit tokens`);
		}
		const noticesLink = table.settingsAboutNoticesLink as string;
		assert.equal(
			noticesLink.codePointAt(noticesLink.indexOf("→")),
			0x2192,
			"the notices link's arrow is the exact U+2192 codepoint",
		);
		assert.equal(
			ALL_VALUES().filter((value) => value === noticesLink).length,
			1,
			"the notices link bytes are a single addition",
		);
		const settingsPage = readFileSync(join(import.meta.dirname, "../../app/settings.tsx"), "utf8");
		assert.ok(settingsPage.includes("settingsAboutNoticesLink"));
		assert.ok(settingsPage.includes('router.push("/notices")'));
		const noticesPage = readFileSync(join(import.meta.dirname, "../../app/notices.tsx"), "utf8");
		assert.ok(noticesPage.includes("thirdPartyNoticesTitle"));
		assert.ok(noticesPage.includes("THIRD_PARTY_NOTICES_TEXT"));
		console.log("[strings] app notice delivery cells consumed (U+2192 verified)");
	});
});
