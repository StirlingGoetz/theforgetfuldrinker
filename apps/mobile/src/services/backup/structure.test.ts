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

import { RECORD_OWNED_SNAPSHOT_META_KEYS as META_RECORD_OWNED_KEYS } from "../../data/meta.ts";
import { MILESTONE_DISMISSAL_META_KEY } from "../../data/milestone-suggestion.ts";
import { RECORD_OWNED_SNAPSHOT_META_KEYS as PURE_RECORD_OWNED_KEYS } from "../../data/record-owned-snapshot-meta.ts";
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
	return !base.includes(".test.") && !base.endsWith(".test-helper.ts");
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
		// R3: only the serializer may consume this import-free literal authority.
		// meta.ts still owns SQL-backed operations and remains forbidden below.
		const authority = fs.readFileSync(
			path.join(APP_DIR, "src", "data", "record-owned-snapshot-meta.ts"),
			"utf8",
		);
		assert.match(
			authority.replace(/\/\/[^\r\n]*/g, ""),
			/^\s*export const RECORD_OWNED_SNAPSHOT_META_KEYS:\s*readonly string\[\]\s*=\s*\[\s*"milestone_backup_suggestion_dismissed",\s*\];\s*$/,
			"the pure data authority contains only the pinned literal export, no imports or executable store/platform code",
		);
		assert.equal(
			META_RECORD_OWNED_KEYS,
			PURE_RECORD_OWNED_KEYS,
			"meta reexports the pure authority",
		);
		assert.equal(
			RECORD_OWNED_SNAPSHOT_META_KEYS,
			PURE_RECORD_OWNED_KEYS,
			"serializer reexports the same data-owned object",
		);
		const coreDir = path.join(APP_DIR, "src", "services", "backup");
		const coreFiles = fs
			.readdirSync(coreDir)
			.filter((name) => name.endsWith(".ts") && isProduction(name) && name !== "platform.ts");
		assert.ok(coreFiles.length > 0, "non-vacuity: the engine core census scanned real files");
		for (const name of coreFiles) {
			const source = fs.readFileSync(path.join(coreDir, name), "utf8");
			for (const match of source.matchAll(/from\s+"([^"]+)"/g)) {
				const specifier = match[1] ?? "";
				const pureKeyImport =
					name === "serializer.ts" && specifier === "../../data/record-owned-snapshot-meta.ts";
				assert.equal(
					specifier.includes(".test-helper"),
					false,
					"production must not import a test fixture",
				);
				assert.equal(
					specifier.startsWith("expo-") || specifier === "react-native" || specifier === "react",
					false,
					`engine core file ${name} must not import "${specifier}" (purity — port interfaces only)`,
				);
				assert.equal(
					specifier.includes("/data/") &&
						!specifier.includes("backup-relative-date") &&
						!pureKeyImport,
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

// Story 7.4 structural census (7.4-STAT-001 scaffold extension) — ST41-3/4/5:
// the single-binding / consumed-never-forked / zero-nag+workflow-inactivity
// censuses as compile-time source evidence (never behavior). ST41-1/ST41-2 (the
// THREE additive export cells + CPIN continuity) live in
// `src/strings/content.test.ts` (the CPIN-7.4a/b block). ST41-3 and the
// adapter half of ST41-4 are RED at scaffold — the census is WORKING (the
// planned binding does not exist yet); that red is never carried as an
// interleave receipt. The frozen-seam facts and the registry/inactivity facts
// stay byte-green from scaffold time.

describe("Story 7.4 structural census (7.4-STAT-001 scaffold extension)", () => {
	test("7.4-STAT-001 ST41-3 [P1] exactly ONE production file binds expo-sharing (the single-importer discipline, the ST1-1 class extended; deferred dynamic import so the Node/render lanes never load it) — RED at scaffold: the planned binding does not exist yet", () => {
		const importers: string[] = [];
		for (const file of [
			...walk(path.join(APP_DIR, "app")),
			...walk(path.join(APP_DIR, "src")),
			...walk(UI_NATIVE_SRC),
		]) {
			if (!isProduction(file)) continue;
			const source = fs.readFileSync(file, "utf8");
			if (/from\s+"expo-sharing|import\(\s*[`"]expo-sharing/.test(source)) {
				importers.push(path.relative(REPO_ROOT, file));
			}
		}
		assert.deepEqual(
			importers,
			[path.join("apps", "mobile", "src", "services", "backup", "manual-export.ts")],
			"the ONE production expo-sharing binding is the export adapter (a binding beside platform.ts instead would be a recorded scaffold correction) — expected exactly one importer",
		);
	});

	test("7.4-STAT-001 ST41-4 [P0] consumed-never-forked census: the adapter never names the writer/queue factory tokens and never enqueues into the writer runtime; SNAPSHOT_FINAL_FILE_NAME is imported, never re-declared; everything injected (no store import); the frozen read seams + RQ-4.1 machinery stay untouched — RED at scaffold: the planned adapter does not exist yet", () => {
		// Byte-green frozen-seam facts (the ST1-3 class, export-relevant slice):
		// the dedicated backup-read seam keeps its authoritative order, and the
		// RQ-4.1 release-requirement record still exists untouched.
		const backupRead = fs.readFileSync(path.join(APP_DIR, "src", "data", "backup-read.ts"), "utf8");
		assert.ok(
			backupRead.includes('ORDER BY "activity_at" DESC, "logged_at" DESC, "id" ASC'),
			"the dedicated snapshot read seam keeps its authoritative entry order",
		);
		assert.ok(
			fs.existsSync(path.join(REPO_ROOT, "docs", "catalog-performance-release-requirement.json")),
			"the RQ-4.1 machinery stays untouched",
		);
		// The planned adapter census (RED until the module lands).
		const adapterPath = path.join(APP_DIR, "src", "services", "backup", "manual-export.ts");
		assert.ok(
			fs.existsSync(adapterPath),
			"Story 7.4 RED (missing export): the planned manual-export adapter does not exist yet — the consumption census binds when Story 7.4 DEV Task 2 lands it (expected the adapter source, received absence)",
		);
		const source = fs.readFileSync(adapterPath, "utf8");
		for (const forbidden of [
			"createSnapshotWriterQueue",
			"createSnapshotWriterCore",
			"getSnapshotWriterRuntime",
			"setSnapshotWriterRuntime",
		]) {
			assert.ok(
				!source.includes(forbidden),
				`the export adapter never names the writer/queue factory token "${forbidden}" (the G01-6 class; export never enters the writer runtime)`,
			);
		}
		assert.ok(
			source.includes("SNAPSHOT_FINAL_FILE_NAME") &&
				!source.includes('= "forgetfuldrinker-backup.json"'),
			"the adapter consumes SNAPSHOT_FINAL_FILE_NAME from ./atomicity.ts — the file-name constant is never re-declared",
		);
		assert.ok(
			!/from\s+"(\.\.\/)*(\.\.\/)*(src\/)?data\/|runtime-access/.test(source),
			"the adapter takes everything injected — no store/runtime import (the composition root binds the singletons)",
		);
	});

	test("7.4-STAT-001 ST41-5 [P1] zero-nag + workflow inactivity: the zero-nag registry stays EXACTLY as locked (the export control is a user-initiated ACTION, never registered), no new 7.4 gate exists, and no active workflow files exist (the owner-approved Actions pause)", () => {
		const gate = fs.readFileSync(
			path.join(REPO_ROOT, "scripts", "gates", "lib", "check-zero-nag-prompts.mjs"),
			"utf8",
		);
		// The registry binds exactly the recorded entries (the sanctioned
		// milestone prompt + the OS discard/delete non-prompts) and never names
		// the export surface — a registry change would be a story-scope
		// violation. Story delete-logged-pour SANCTIONED RE-PIN (explicit
		// 2026-11-06 reason): the detail page's user-initiated destructive-delete
		// confirm joined the SAME declared discard-confirm class (the gate's own
		// fail-closed rule: every prompt-shaped surface is registered
		// explicitly) — four recorded entries; the export control stays
		// unregistered and the sanctioned-prompt count stays ONE.
		const entryCount = (gate.match(/kind: "(sanctioned-prompt|declared-non-prompt)"/g) ?? [])
			.length;
		assert.equal(entryCount, 4, "the zero-nag registry stays exactly the four recorded entries");
		assert.ok(
			!gate.includes("Export a copy now") && !gate.includes("settingsExport"),
			"the export control is never registered with the zero-nag gate",
		);
		// No new 7.4 gate: the existing integration lane's gates suffice.
		const gates = fs.readdirSync(path.join(REPO_ROOT, "scripts", "gates"));
		assert.equal(
			gates.filter((name) => name.startsWith("check-") && /export/.test(name)).length,
			0,
			"no new export gate was added (the epic-wide infrastructure inactivity stays true)",
		);
		// Owner-approved Actions pause: no active workflow definitions.
		const workflowsDir = path.join(REPO_ROOT, ".github", "workflows");
		assert.equal(
			fs.existsSync(workflowsDir) ? fs.readdirSync(workflowsDir).length : 0,
			0,
			"no active workflow files (the dormant definitions live under .github/workflows-disabled)",
		);
	});

	test("7.4-STAT-001 ST41-6 [P1] the security-privacy static negative (E7-R05, zero telemetry / no-transmit): the export path's production surfaces import NO analytics/telemetry SDK — the import fence that the observed-seam half (E41-3) and the render-silence half (W41-7) do not cover (7.4 automation expansion: the brief's specialist obligation names this negative as riding ST41)", () => {
		// The export path's production surfaces: the backup service modules (the
		// adapter, its decisions, and every consumed engine seam they ride) plus
		// the page's export consumption. Test files are excluded (isProduction).
		const exportPathFiles = [
			...[...walk(path.join(APP_DIR, "src", "services", "backup"))].filter((file) =>
				isProduction(file),
			),
			path.join(APP_DIR, "app", "settings.tsx"),
		];
		assert.ok(
			exportPathFiles.length > 0,
			"non-vacuity: the export-path telemetry scan scanned real production files",
		);
		// The banned shape matches the well-known analytics/telemetry SDK
		// specifiers (static `from "…"` AND deferred `import("…")` forms).
		// Import specifiers are exact strings — comments mentioning "telemetry"
		// (the recorded zero-telemetry dispositions) can never trip the fence.
		const bannedSpecifierShape =
			/analytic|telemetry|mixpanel|amplitude|posthog|sentry|appsflyer|crashlytic|flurry|countly|matomo/i;
		let specifierCount = 0;
		for (const file of exportPathFiles) {
			const source = fs.readFileSync(file, "utf8");
			for (const match of source.matchAll(/from\s+"([^"]+)"|import\(\s*"([^"]+)"\s*\)/g)) {
				const specifier = match[1] ?? match[2] ?? "";
				specifierCount += 1;
				assert.equal(
					bannedSpecifierShape.test(specifier),
					false,
					`${path.relative(REPO_ROOT, file)} must not import "${specifier}" (zero telemetry / no-transmit — nothing leaves the device except the OS-mediated file handoff; E7-R05)`,
				);
			}
		}
		assert.ok(
			specifierCount > 0,
			"non-vacuity: the export-path telemetry scan inspected real import specifiers",
		);
	});

	test("7.4-STAT-001 ST41-7 [P1] the production OS save-sheet binding's call shape (the C41-4 clause at the ONE expo-sharing call site): the single shareAsync invocation's options carry EXACTLY the mimeType key with the locked application/json value — no dialogTitle/UTI/anchor/subject/extra option keys (7.4 automation expansion; compile-time evidence, never behavior — the deferred dynamic import makes the seam unexecutable in BOTH frozen lanes BY DESIGN: jest's dynamic import() cannot load an existing module without --experimental-vm-modules, the recorded share.render.test.tsx limitation, and the deferral exists so the lanes never load expo)", () => {
		const source = fs.readFileSync(
			path.join(APP_DIR, "src", "services", "backup", "manual-export.ts"),
			"utf8",
		);
		// Exactly ONE production sheet call.
		const callCount = (source.match(/shareAsync\(/g) ?? []).length;
		assert.equal(
			callCount,
			1,
			"exactly ONE shareAsync invocation in the production binding (the single OS save-sheet handoff)",
		);
		// The options object of that ONE call: its option KEYS are exactly
		// ["mimeType"] — the expo-sharing SharingOptions surface admits
		// dialogTitle/UTI/anchor, and none of them may ride the handoff
		// (no invented copy, no extra routing fields).
		const callStart = source.indexOf("shareAsync(");
		assert.ok(callStart >= 0, "the production sheet call exists");
		const callRegion = source.slice(callStart, source.indexOf(");", callStart));
		const optionsMatch = callRegion.match(/\{([\s\S]*)\}/);
		assert.ok(optionsMatch, "the sheet call composes an options object");
		const keys = [...(optionsMatch?.[1] ?? "").matchAll(/([A-Za-z_$][\w$]*)\s*:/g)].map(
			(match) => match[1] ?? "",
		);
		assert.deepEqual(
			keys,
			["mimeType"],
			"the handoff options carry EXACTLY the mimeType — no dialogTitle/UTI/anchor/subject/extra fields",
		);
		// The mimeType VALUE is the locked technical-routing value. The options
		// literal may name the module-local constant — the fence resolves one
		// identifier hop so a wrong literal (or a wrongly re-pointed constant)
		// fails the census either way.
		const valueExpression = (optionsMatch?.[1] ?? "")
			.replace(/^[\s\S]*?mimeType\s*:\s*/, "")
			.trim()
			.replace(/,$/, "");
		let resolved = valueExpression;
		if (/^[A-Za-z_$][\w$]*$/.test(valueExpression)) {
			const declaration = source.match(
				new RegExp(`(?:const|let|var)\\s+${valueExpression}\\s*=\\s*"([^"]*)"`),
			);
			resolved = declaration?.[1] ?? "";
		}
		assert.equal(
			resolved,
			"application/json",
			"the sheet handoff's mimeType is the locked application/json value",
		);
	});
});

// Story 7.5 structural census (7.5-STAT-001 scaffold extension) — ST45-1…6:
// the frozen-copy byte pins + the consumption/never-widened censuses as
// compile-time source evidence (never behavior). Per the 7.5 dispatch, the
// CPIN-7.5a/b census rides THIS file (not strings/content.test.ts — a recorded
// placement correction against the brief's suggested content.test.ts block;
// content.test.ts stays byte-untouched, so the 3.1-INT-011 guard chain has NO
// derived casualty this story). The authorized 2026-10-22 date/time follow-up
// adds one template to the original thirteen. ST45-1/ST45-2 (the 14 additive cells + the
// consumption census) are RED at scaffold — the census is WORKING (the cells
// and the page arm do not exist yet); ST45-3/ST45-4/ST45-6 are RED where the
// binding is absent (the census working, never an interleave receipt);
// ST45-5 is GREEN (never carried as a red receipt).

describe("Story 7.5 structural census (7.5-STAT-001 scaffold extension)", () => {
	test("7.5-STAT-001 ST45-1 [P0] the exactly-FOURTEEN additive restore cells are seeded BYTE-EXACT, distinct, exactly once, with no digit tokens ({m}/{n}/{date} are placeholders) — RED: the cells do not exist yet", async () => {
		const { strings } = await import("../../strings/en.ts");
		const table = strings as unknown as Record<string, unknown>;
		const requiredCells = [
			["settingsRestoreCtaLabel", "Restore from backup"],
			["settingsRestoreGateTitle", "Replace your current record?"],
			[
				"settingsRestoreGateBody",
				"This will replace your current record ({m} entries) with {n} entries from {date}. Any unsaved log draft will be discarded.",
			],
			["settingsRestoreGateConfirmLabel", "Restore"],
			["settingsRestoreGateCancelLabel", "Cancel"],
			["settingsRestoreSuccessTitle", "✓ Record restored"],
			["settingsRestoreSuccessProof", "{n} entries restored"],
			["settingsRestoreSuccessBackupDate", "Backup from {date}"],
			["settingsRestoreTimestampTemplate", "{date} at {time} UTC"],
			["settingsRestoreViewCatalogLabel", "View my catalog"],
			["settingsRestoreFailureTitle", "Couldn't restore"],
			[
				"settingsRestoreFailureReason",
				"This file isn't a valid backup, or it's from an older app version.",
			],
			[
				"settingsRestoreFailureVersionReason",
				"This backup was made by a different version of the app.",
			],
			["settingsRestoreTryAnotherLabel", "Try another file"],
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
		assert.equal(pinned, 14, "non-vacuity: all FOURTEEN additive restore cells pinned");
		// Each byte value is a DISTINCT single addition to the whole table
		// (NFR-9: no duplicate cell, no reworded existing cell).
		const values = Object.values(strings) as unknown[];
		for (const [, verbatim] of requiredCells) {
			assert.equal(
				values.filter((value) => value === verbatim).length,
				1,
				`the frozen bytes are a distinct single addition: ${JSON.stringify(verbatim)}`,
			);
		}
		// No digit tokens in user-facing copy (the frozen-copy discipline; the
		// {m}/{n}/{date} placeholders are letter tokens, never digits).
		for (const [key] of requiredCells) {
			assert.doesNotMatch(
				table[key] as string,
				/\p{Nd}/u,
				`the cell "${key}" carries no digit tokens`,
			);
		}
		// The CONSUMED seeded cells stay byte-green (consumed, never re-declared):
		// the ERR_RESTORE_INVALID sentence and the empty-catalog restore link.
		assert.equal(table.errorRestoreInvalidSentence, "Your current record was not changed.");
		assert.equal(table.catalogEmptyRestoreLink, "Restoring from a backup? Open Settings →");
	});

	test("7.5-STAT-001 ST45-2 [P0] the settings page consumes the FOURTEEN restore cells; the ownership-split header keeps the ERR_RESTORE_INVALID mapping and the seeded cells stay single-occurrence (consumed never re-declared; the 7.1/7.3/7.4 cells byte-green) — RED: the page arm does not exist yet", async () => {
		const enSource = fs.readFileSync(path.join(APP_DIR, "src", "strings", "en.ts"), "utf8");
		const settingsPage = fs.readFileSync(path.join(APP_DIR, "app", "settings.tsx"), "utf8");
		// Continuity (byte-green): the ownership-split header still maps the
		// locked restore code to the seeded sentence cell.
		assert.ok(
			enSource.includes("ERR_RESTORE_INVALID → errorRestoreInvalidSentence"),
			"the ownership-split header mapping stays byte-green",
		);
		// RED: the page consumes the FOURTEEN restore cells (the BYTES bind via
		// ST45-1) — the section-3 RESTORE surface is the DEV leaf's page arm.
		for (const key of [
			"settingsRestoreCtaLabel",
			"settingsRestoreGateTitle",
			"settingsRestoreGateBody",
			"settingsRestoreGateConfirmLabel",
			"settingsRestoreGateCancelLabel",
			"settingsRestoreSuccessTitle",
			"settingsRestoreSuccessProof",
			"settingsRestoreSuccessBackupDate",
			"settingsRestoreTimestampTemplate",
			"settingsRestoreViewCatalogLabel",
			"settingsRestoreFailureTitle",
			"settingsRestoreFailureReason",
			"settingsRestoreFailureVersionReason",
			"settingsRestoreTryAnotherLabel",
		]) {
			assert.ok(
				settingsPage.includes(key),
				`the settings page must consume "${key}" (expected the section-3 restore arm, received none)`,
			);
		}
		// Continuity (byte-green): the seeded consumed cells stay SINGLE
		// occurrences in the table (no duplicate cell re-declared).
		for (const sentence of [
			"Your current record was not changed.",
			"Restoring from a backup? Open Settings →",
		]) {
			assert.equal(
				enSource.split(sentence).length - 1,
				1,
				`the seeded cell stays a single occurrence (no duplicate): ${JSON.stringify(sentence)}`,
			);
		}
		// Continuity (byte-green): the 7.1/7.3/7.4 E7-owned cells stay byte-green
		// (the restore adds cells, never rewords existing ones).
		const { strings } = await import("../../strings/en.ts");
		for (const [key, verbatim] of [
			["settingsBackupSectionLabel", "AUTOMATIC BACKUP"],
			["settingsBackupChangeFolderLabel", "Change folder"],
			["settingsExportSectionLabel", "EXPORT / RESTORE"],
			["settingsExportCtaLabel", "Export a copy now"],
			["settingsExportSavedLabel", "Copy saved ✓"],
		] as const) {
			assert.equal(
				(strings as unknown as Record<string, unknown>)[key],
				verbatim,
				`the earlier E7-owned cell stays byte-green: ${key}`,
			);
		}
	});

	test("7.5-STAT-001 ST45-3 [P1] exactly ONE production file binds expo-document-picker as a DEFERRED dynamic import (the single-importer discipline, the ST1-1/ST41-3 class; deferred so the Node/render lanes never load it) — RED at scaffold: the planned binding does not exist yet", () => {
		const importers: string[] = [];
		const staticImporters: string[] = [];
		for (const file of [
			...walk(path.join(APP_DIR, "app")),
			...walk(path.join(APP_DIR, "src")),
			...walk(UI_NATIVE_SRC),
		]) {
			if (!isProduction(file)) continue;
			const source = fs.readFileSync(file, "utf8");
			// 7.5 remediation wave 1 (sanctioned trivial): the census gains the
			// require() form — a require-shaped expo-document-picker binding is
			// the same second-importer violation the deferred-import discipline
			// forbids, and the census must fail closed on it too.
			if (
				/import\(\s*[`"]expo-document-picker/.test(source) ||
				/require\(\s*[`"]expo-document-picker/.test(source)
			) {
				importers.push(path.relative(REPO_ROOT, file));
			}
			if (/from\s+"expo-document-picker/.test(source)) {
				staticImporters.push(path.relative(REPO_ROOT, file));
			}
		}
		assert.deepEqual(
			importers,
			[path.join("apps", "mobile", "src", "services", "backup", "restore-flow.ts")],
			"the ONE production expo-document-picker binding is the restore flow adapter (a binding beside platform.ts/manual-export.ts instead would be a recorded scaffold correction) — expected exactly one deferred importer",
		);
		assert.deepEqual(
			staticImporters,
			[],
			"the binding must stay DEFERRED — no static expo-document-picker import anywhere in production",
		);
	});

	test("7.5-STAT-001 ST45-4 [P0] consumed-never-forked census: the restore flow consumes THE process-level writer runtime (never a fresh factory/second writer path), the T-Q machine keeps its ports-per-enqueue signature, the record-owned flags are replaced by parameterized statements INSIDE the guarded entries/draft FIFO transaction BEFORE COMMIT (the flow never calls meta.set/delete), the frozen read seams + RQ-4.1 machinery stay untouched, META_SEED_ROWS stays [], the locked ERR vocabulary gains NO member, and there is NO schema/migration change", async () => {
		// Byte-green frozen-seam facts (the ST1-3/ST41-4 class, restore slice):
		// the writer core keeps its ports-per-enqueue surface (T-Q consumed),
		// the runtime holder keeps its get/set pair, the dedicated read seam
		// keeps its authoritative order, the RQ-4.1 record exists, META_SEED_ROWS
		// stays [], and the schema ownership-split comment still pins the keys.
		const queueSource = fs.readFileSync(
			path.join(APP_DIR, "src", "services", "backup", "queue.ts"),
			"utf8",
		);
		assert.ok(
			queueSource.includes(
				"enqueue(ports: SnapshotQueuePorts, request: SnapshotWriteRequest): Promise<SnapshotWriteResult>",
			),
			"the T-Q machine keeps its ports-per-enqueue enqueue signature (consumed, never re-derived)",
		);
		const runtimeSource = fs.readFileSync(
			path.join(APP_DIR, "src", "services", "backup", "writer-runtime.ts"),
			"utf8",
		);
		assert.ok(
			runtimeSource.includes("export function getSnapshotWriterRuntime") &&
				runtimeSource.includes("export function setSnapshotWriterRuntime"),
			"THE process-level writer runtime keeps its get/set pair (the drain face)",
		);
		const backupRead = fs.readFileSync(path.join(APP_DIR, "src", "data", "backup-read.ts"), "utf8");
		assert.ok(
			backupRead.includes('ORDER BY "activity_at" DESC, "logged_at" DESC, "id" ASC'),
			"the dedicated snapshot read seam keeps its authoritative entry order",
		);
		assert.ok(
			fs.existsSync(path.join(REPO_ROOT, "docs", "catalog-performance-release-requirement.json")),
			"the RQ-4.1 machinery stays untouched",
		);
		const { META_SEED_ROWS } = await import("../../data/meta.ts");
		assert.deepEqual(META_SEED_ROWS, [], "consumed byte-green: META_SEED_ROWS stays []");
		const schemaSource = fs.readFileSync(path.join(APP_DIR, "src", "data", "schema.ts"), "utf8");
		for (const key of [
			"milestone_backup_suggestion_dismissed",
			"backup_folder_reference",
			"backup_last_timestamp",
			"backup_auto_configured",
		]) {
			assert.ok(
				schemaSource.includes(`\`${key}\``),
				`the schema.ts ownership-split comment still pins "${key}"`,
			);
		}
		// Byte-green: the locked ERR vocabulary gains NO member (the seven-code
		// vocabulary unchanged; ERR_RESTORE_INVALID already exists).
		const errorsSource = fs.readFileSync(
			path.join(REPO_ROOT, "packages", "domain", "src", "errors.ts"),
			"utf8",
		);
		const exportedCodes = [...errorsSource.matchAll(/export const (ERR_[A-Z_]+) =/g)].map(
			(match) => match[1] ?? "",
		);
		assert.deepEqual(
			exportedCodes,
			[
				"ERR_ENTRY_WRITE_FAILED",
				"ERR_ENTRY_NOT_FOUND",
				"ERR_PALATE_DERIVE_FAILED",
				"ERR_SHARE_COMPOSE_FAILED",
				"ERR_BACKUP_FAILED",
				"ERR_RESTORE_INVALID",
				"ERR_STORE_READ_FAILED",
				"ERR_TAXONOMY_LOAD_FAILED",
			],
			"the locked ERR vocabulary is unchanged — no new code (NFR-9; ERR_RESTORE_INVALID keeps EXACTLY ONE State D surface)",
		);
		// The planned flow census (RED until the module lands).
		const flowPath = path.join(APP_DIR, "src", "services", "backup", "restore-flow.ts");
		assert.ok(
			fs.existsSync(flowPath),
			"Story 7.5 RED (missing export): the planned restore flow module does not exist yet — the consumption census binds when Story 7.5 DEV lands it (expected the flow source, received absence)",
		);
		const flowSource = fs.readFileSync(flowPath, "utf8");
		for (const forbidden of ["createSnapshotWriterQueue", "createSnapshotWriterCore"]) {
			assert.ok(
				!flowSource.includes(forbidden),
				`the restore flow never names the writer factory token "${forbidden}" (the G01-6 class — the drain consumes THE runtime, never a fresh factory)`,
			);
		}
		assert.ok(
			flowSource.includes("getSnapshotWriterRuntime"),
			"the restore flow consumes THE process-level writer runtime (the bound sentinel-settle drain face)",
		);
		// R3-S01/S02: atomic raw-driver flags supersede direct postcommit meta.
		const replaceSource = fs.readFileSync(
			path.join(APP_DIR, "src", "data", "restore-replace.ts"),
			"utf8",
		);
		assert.ok(replaceSource.includes("RECORD_OWNED_SNAPSHOT_META_KEYS"));
		assert.ok(replaceSource.includes("buildRestoreRecordMetaStatements"));
		assert.ok(
			replaceSource.indexOf("for (const statement of metaStatements)") <
				replaceSource.indexOf('await exec("COMMIT"'),
		);
		assert.ok(!flowSource.includes("replaceRecordOwnedMeta"));
		assert.ok(!/await meta\.(set|delete)\(/.test(flowSource));
	});

	test("7.5-STAT-001 ST45-5 [P1] zero-nag + workflow inactivity: the zero-nag registry stays EXACTLY as locked (the restore control is a user-initiated ACTION, never registered), no new 7.5 gate exists, and no active workflow files exist (the owner-approved Actions pause) — GREEN at scaffold (never carried as a red receipt)", () => {
		const gate = fs.readFileSync(
			path.join(REPO_ROOT, "scripts", "gates", "lib", "check-zero-nag-prompts.mjs"),
			"utf8",
		);
		// The registry binds exactly the recorded entries (the sanctioned
		// milestone prompt + the OS discard/delete non-prompts) and never names
		// the restore surface — a registry change would be a story-scope
		// violation. Story delete-logged-pour SANCTIONED RE-PIN (explicit
		// 2026-11-06 reason): the detail page's user-initiated destructive-delete
		// confirm joined the SAME declared discard-confirm class (the gate's own
		// fail-closed rule: every prompt-shaped surface is registered
		// explicitly) — four recorded entries; the restore control stays
		// unregistered and the sanctioned-prompt count stays ONE.
		const entryCount = (gate.match(/kind: "(sanctioned-prompt|declared-non-prompt)"/g) ?? [])
			.length;
		assert.equal(entryCount, 4, "the zero-nag registry stays exactly the four recorded entries");
		assert.ok(
			!gate.includes("Restore from backup") && !gate.includes("settingsRestore"),
			"the restore control is never registered with the zero-nag gate",
		);
		// No new 7.5 gate: the existing integration lane's gates suffice.
		const gates = fs.readdirSync(path.join(REPO_ROOT, "scripts", "gates"));
		assert.equal(
			gates.filter((name) => name.startsWith("check-") && /restore/i.test(name)).length,
			0,
			"no new restore gate was added (the epic-wide infrastructure inactivity stays true)",
		);
		// Owner-approved Actions pause: no active workflow definitions.
		const workflowsDir = path.join(REPO_ROOT, ".github", "workflows");
		assert.equal(
			fs.existsSync(workflowsDir) ? fs.readdirSync(workflowsDir).length : 0,
			0,
			"no active workflow files (the dormant definitions live under .github/workflows-disabled)",
		);
	});

	test("7.5-STAT-001 ST45-6 [P1] the sequence-defect receipt: expo-document-picker is SDK-aligned with an EXACT pin from the local bundledNativeModules resolution (never a tilde range), the SAME-WAVE OpenVEX re-baseline lands BEFORE any tree-keyed certification (the 7.4 receipt precedent), and the network-ban gate stays green (the picker is OS-owned outward transport) — RED at scaffold: the planned dependency does not exist yet", () => {
		const mobilePackage = JSON.parse(
			fs.readFileSync(path.join(APP_DIR, "package.json"), "utf8") as string,
		) as { dependencies?: Record<string, string> };
		const pickerPin = mobilePackage.dependencies?.["expo-document-picker"];
		assert.ok(
			typeof pickerPin === "string" && pickerPin.length > 0,
			"Story 7.5 RED (missing dependency): the planned expo-document-picker dependency does not exist yet — the sequence-defect receipt binds when Story 7.5 DEV lands the SDK-aligned exact pin (expected an exact version pin, received absence)",
		);
		assert.match(
			pickerPin,
			/^\d+\.\d+\.\d+$/,
			"the expo-document-picker pin is EXACT (never a tilde/caret range — the 7-day release-age policy)",
		);
		const receiptPath = path.join(REPO_ROOT, "security", "dependency-change-story7-5.json");
		assert.ok(
			fs.existsSync(receiptPath),
			"Story 7.5 RED (missing receipt): the sequence-defect receipt security/dependency-change-story7-5.json does not exist yet — the SAME-WAVE OpenVEX re-baseline must land BEFORE any tree-keyed certification (the 7.4 receipt precedent)",
		);
		// Byte-green: the network-ban gate exists and stays the arbiter (the
		// picker is OS-owned outward transport, not a network client).
		assert.ok(
			fs.existsSync(path.join(REPO_ROOT, "scripts", "gates", "check-network-ban.sh")),
			"the network-ban gate stays green as the offline-always arbiter",
		);
	});
});
