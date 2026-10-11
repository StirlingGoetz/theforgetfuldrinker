import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";

// ATDD Story 2.3 — AC1 wiring arms (test-design-story-2-3.md Coverage Plan: A1-config,
// A1-backup-channels; contract pin-downs §C + §F runtimeVersion anchor).
// L1 static (fs-only, zero external imports — runs without node_modules).
// Red state at baseline ae77ae4: plugins = ["expo-router"] only — arms A/B/D RED,
// arm C (newArchEnabled + runtimeVersion) is a GREEN-at-baseline guard (honestly
// classified per the design's partial-red convention: a drift alarm, never a red).

const appJson = JSON.parse(readFileSync(join(import.meta.dirname, "../../app.json"), "utf8"));
const expo = appJson.expo;
assert.ok(expo && typeof expo === "object", "app.json: expo block present");
const plugins = Array.isArray(expo.plugins) ? expo.plugins : [];

/** A plugin entry is either "<name>" or ["<name>", { ...options }]. */
function pluginEntry(name: string) {
	for (const entry of plugins) {
		if (entry === name) return { found: true, options: null };
		if (Array.isArray(entry) && entry[0] === name) {
			return { found: true, options: entry[1] ?? null };
		}
	}
	return { found: false, options: null };
}

// F068 (M4): the file's arms grouped under one module subject
// (suite-level failure label; interleaved harness defs ride inside the
// describe scope; assertions byte-preserved, nothing moved).
describe("app config wiring pins (A1-config/A1-backup-channels)", () => {
	test("A1-config arm A: expo-sqlite plugin wired as ['expo-sqlite', { useSQLCipher: true }]", () => {
		assert.ok(plugins.length >= 0, `plugins scanned: ${plugins.length}`);
		const entry = pluginEntry("expo-sqlite");
		assert.ok(
			entry.found,
			"app.json plugins must include expo-sqlite (SQLCipher-at-rest wiring, AC1/AD-3, NFR-5)",
		);
		assert.ok(
			entry.options && typeof entry.options === "object",
			"expo-sqlite plugin must carry an options object — ['expo-sqlite', { useSQLCipher: true }]",
		);
		assert.equal(
			entry.options.useSQLCipher,
			true,
			"expo-sqlite plugin option useSQLCipher must be true (SQLCipher at rest)",
		);
	});

	test("A1-config arm B: expo-secure-store plugin wired (key lifecycle storage channel)", () => {
		const entry = pluginEntry("expo-secure-store");
		assert.ok(
			entry.found,
			"app.json plugins must include expo-secure-store (SecureStore key lifecycle, AC1/§C)",
		);
	});

	test("A1-config arm C (GREEN guard): newArchEnabled + runtimeVersion policy appVersion retained", () => {
		assert.equal(expo.newArchEnabled, true, "newArchEnabled must stay true (guard, NFR-5)");
		assert.deepEqual(
			expo.runtimeVersion,
			{ policy: "appVersion" },
			"runtimeVersion { policy: appVersion } is the OTA/native compatibility anchor (§F) — never dropped",
		);
	});

	test("A1-backup-channels arm D: plugin default Android auto-backup exclusion not overridden", () => {
		const entry = pluginEntry("expo-secure-store");
		assert.ok(
			entry.found,
			"expo-secure-store plugin absent — backup-channel override check is vacuous without it " +
				"(the plugin's default configureAndroidBackup:true auto-excludes SecureStore prefs; presence first, discipline second)",
		);
		if (entry.options && typeof entry.options === "object") {
			assert.notEqual(
				entry.options.configureAndroidBackup,
				false,
				"expo-secure-store plugin: configureAndroidBackup must NOT be overridden to false " +
					"(the plugin default true auto-excludes SecureStore prefs from Android Auto Backup — key never backed up, AD-3/§C)",
			);
		}
	});
});
