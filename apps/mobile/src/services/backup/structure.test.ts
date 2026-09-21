// Story 7.1 DEV suite — test-design-story-7-1 §7.1-STAT-001 (ST1): the
// purity/single-binding/never-widened/additive census as compile-time source
// evidence (never behavior). Static fences per the brief: exactly ONE
// production file imports expo-file-system (the single production binding);
// the engine core imports no Expo/RN/store rendering; the byte-frozen
// CATALOG_SELECT is never widened for the backup (the dedicated seam is a NEW
// SELECT); the strings diffs stay additive with the tombstoned placeholder
// retained; no workflow files exist under .github/workflows (the owner-approved
// Actions pause).

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, test } from "node:test";

import { MILESTONE_DISMISSAL_META_KEY } from "../../data/milestone-suggestion.ts";
import { RECORD_OWNED_SNAPSHOT_META_KEYS } from "./serializer.ts";

const REPO_ROOT = path.resolve(import.meta.dirname, "../../../../..");
const APP_DIR = path.join(REPO_ROOT, "apps", "mobile");
const UI_NATIVE_SRC = path.join(REPO_ROOT, "packages", "ui-native", "src");

function* walk(dir: string): Generator<string> {
	if (!fs.existsSync(dir)) return;
	for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
		const full = path.join(dir, entry.name);
		if (entry.isDirectory()) {
			yield* walk(full);
			continue;
		}
		if (!entry.name.endsWith(".ts") && !entry.name.endsWith(".tsx")) continue;
		yield full;
	}
}

function isProduction(file: string): boolean {
	const base = path.basename(file);
	if (base.endsWith(".d.ts")) return false;
	return !base.includes(".test.");
}

describe("Story 7.1 structural census (7.1-STAT-001)", () => {
	test("7.1-STAT-001 ST1-1 [P0] exactly ONE production file imports expo-file-system (the single production binding)", () => {
		const importers: string[] = [];
		for (const file of [
			...walk(path.join(APP_DIR, "app")),
			...walk(path.join(APP_DIR, "src")),
			...walk(UI_NATIVE_SRC),
		]) {
			if (!isProduction(file)) continue;
			const source = fs.readFileSync(file, "utf8");
			if (/from\s+"expo-file-system/.test(source)) importers.push(path.relative(REPO_ROOT, file));
		}
		assert.deepEqual(
			importers,
			[path.join("apps", "mobile", "src", "services", "backup", "platform.ts")],
			"the ONE production expo-file-system binding is platform.ts — zero imports anywhere else",
		);
	});

	test("7.1-STAT-001 ST1-2 [P0] the engine core imports no Expo/RN/store rendering — the Node lane is the proof lane", () => {
		const coreDir = path.join(APP_DIR, "src", "services", "backup");
		const coreFiles = fs
			.readdirSync(coreDir)
			.filter((name) => name.endsWith(".ts") && !name.includes(".test.") && name !== "platform.ts");
		assert.ok(coreFiles.length > 0, "non-vacuity: the engine core census scanned real files");
		for (const name of coreFiles) {
			const source = fs.readFileSync(path.join(coreDir, name), "utf8");
			for (const match of source.matchAll(/from\s+"([^"]+)"/g)) {
				const specifier = match[1] ?? "";
				assert.equal(
					specifier.startsWith("expo-") || specifier === "react-native" || specifier === "react",
					false,
					`engine core file ${name} must not import "${specifier}" (purity — port interfaces only)`,
				);
				assert.equal(
					specifier.includes("/data/") && !specifier.includes("backup-relative-date"),
					false,
					`engine core file ${name} must not import store/rendering data modules (${specifier})`,
				);
			}
		}
	});

	test("7.1-STAT-001 ST1-3 [P0] the byte-frozen CATALOG_SELECT is never widened for the backup; the dedicated seam is a NEW full-truth SELECT; palate-read is untouched", () => {
		const catalog = fs.readFileSync(path.join(APP_DIR, "src", "data", "catalog-read.ts"), "utf8");
		assert.ok(
			catalog.includes(
				'SELECT "id", "type", "distillery", "expression", "name_override", "origin", "verdict", "logged_at", "activity_at", "notes", "flavor_tags" FROM "entries" ORDER BY "activity_at" DESC, "logged_at" DESC, "id" ASC',
			),
			"the 4.1/4.2 CATALOG_SELECT bytes stay byte-identical",
		);
		const backup = fs.readFileSync(path.join(APP_DIR, "src", "data", "backup-read.ts"), "utf8");
		assert.ok(
			backup.includes('"slider_sweet_dry"') && backup.includes('"price_paid"'),
			"the dedicated snapshot seam carries the FULL stored-truth column set",
		);
		assert.ok(
			!catalog.includes("slider_sweet_dry"),
			"the Catalog SELECT gains nothing for the backup",
		);
		const palate = fs.readFileSync(path.join(APP_DIR, "src", "data", "palate-read.ts"), "utf8");
		assert.ok(
			palate.includes(
				'SELECT "flavor_tags", "slider_sweet_dry", "slider_light_full", "slider_smooth_punchy", "verdict" FROM "entries"',
			),
			"the palate derivation seam stays byte-identical",
		);
	});

	test("7.1-STAT-001 ST1-5 [P1] remediation wave 1 census: the iOS picker conflation caveat is a platform.ts contract line; settings.tsx consumes THE process-level writer runtime (never a per-press queue factory) and runs the pre-existence ownership guard before the proof", () => {
		const platform = fs.readFileSync(path.join(APP_DIR, "src/services/backup/platform.ts"), "utf8");
		assert.ok(
			platform.includes("RECORDED CAVEAT, device-pending"),
			"the platform.ts iOS catch carries the recorded device-pending conflation caveat (e7-1)",
		);
		const settings = fs.readFileSync(path.join(APP_DIR, "app", "settings.tsx"), "utf8");
		assert.ok(
			settings.includes("getSnapshotWriterRuntime") &&
				!settings.includes("createSnapshotWriterQueue"),
			"the page enqueues into the process-level writer runtime, never a per-press queue instance (queue-singleton-concurrency)",
		);
		assert.ok(
			settings.includes("verifySnapshotTargetOwnership"),
			"the setup path runs the pre-existence ownership guard before any proof/snapshot write (sp-7-1)",
		);
	});

	test("7.1-STAT-001 ST1-4 [P1] additive-only strings: the eight 7.1 cells exist, the tombstoned placeholder cell is retained, and the record-owned key set matches the 5.5 owner", () => {
		const en = fs.readFileSync(path.join(APP_DIR, "src", "strings", "en.ts"), "utf8");
		for (const key of [
			"settingsBackupSectionLabel",
			"settingsBackupHeadline",
			"settingsBackupBody",
			"settingsBackupChooseFolderCta",
			"settingsBackupStatusTitle",
			"settingsBackupLastBackupTemplate",
			"settingsBackupFolderTemplate",
			"settingsBackupFailureReason",
		]) {
			assert.ok(en.includes(`${key}:`), `the additive cell ${key} exists`);
		}
		assert.ok(
			en.includes("settingsPlaceholderBody:"),
			"the tombstoned placeholder cell is RETAINED (never-renders oracle, never re-adopted)",
		);
		assert.ok(
			en.includes("ERR_BACKUP_FAILED → settingsBackupFailureReason"),
			"the ownership-split header maps ERR_BACKUP_FAILED to the 7.1 cell",
		);
		assert.deepEqual(
			RECORD_OWNED_SNAPSHOT_META_KEYS,
			[MILESTONE_DISMISSAL_META_KEY],
			"the serializer's record-owned key set equals the 5.5 owner's exported key",
		);
		// Owner-approved Actions pause: no workflow definitions under .github/workflows.
		const workflowsDir = path.join(REPO_ROOT, ".github", "workflows");
		assert.equal(
			fs.existsSync(workflowsDir) ? fs.readdirSync(workflowsDir).length : 0,
			0,
			"no active workflow files (the dormant definitions live under .github/workflows-disabled)",
		);
	});
});
