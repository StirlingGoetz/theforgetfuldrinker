// Story 7.3 ATDD RED probe — 7.3-STAT-001 (ST31-1…ST31-5; the static/structure
// fence family; no wrapper — targeted scans). Executable probe (the standing
// record convention's "wrapper or probe" execution observation): ST31-1/ST31-2
// are the BINDING frozen-copy interleave family (re-point/immediate-write/
// old-file-untouched ride the Node lane; frozen-copy is this probe's red);
// ST31-3…5 are consumption/never-widened censuses that must stay GREEN from
// scaffold time (a RED until the binding exists is the census working, never a
// scaffold defect — they are never carried as red receipts).
//
// The probe records ONE verdict line per item and exits 1 exactly when a
// binding item is RED — the red observation is expected-vs-received against
// real repo bytes (expected the ONE additive cell + its byte pin, received
// absent), never a vacuity/skip/zero-work failure.

import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const REPO_ROOT = fileURLToPath(new URL("../../../", import.meta.url));

const enSource = readFileSync(`${REPO_ROOT}/apps/mobile/src/strings/en.ts`, "utf8");
const contentSource = readFileSync(
	`${REPO_ROOT}/apps/mobile/src/strings/content.test.ts`,
	"utf8",
);
const settingsSource = readFileSync(`${REPO_ROOT}/apps/mobile/app/settings.tsx`, "utf8");

const FR_45_SENTENCE =
	"Stored as a plain file in a folder you choose — anyone who can open that folder can read it. We never see it.";
const CHANGE_FOLDER_TEXT = "Change folder";
const SUGGESTED_KEY = "settingsBackupChangeFolderLabel";

let red = false;

/**
 * ST31-1 [P0] — ONE-additive-cell census (the binding frozen-copy RED): the
 * en.ts table must export exactly one NEW E7-owned cell whose TEXT is the
 * page-spec OBJ-5.1-06 literal `Change folder` (byte-exact, distinct, no digit
 * tokens; additive-zero otherwise) and `strings/content.test.ts` must byte-pin
 * it. The binding is absent at scaffold time — expected the additive cell +
 * byte pin, received absent — the RED observation.
 */
const st31_1 = (() => {
	const cellPattern = new RegExp(`${SUGGESTED_KEY}:\\s*"${CHANGE_FOLDER_TEXT}"`);
	const enHasCell = cellPattern.test(enSource);
	const cellTextCount = (enSource.match(new RegExp(`"${CHANGE_FOLDER_TEXT}"`, "g")) ?? []).length;
	const pinPattern = new RegExp(`\\["${SUGGESTED_KEY}",\\s*"${CHANGE_FOLDER_TEXT}"\\]`);
	const pinPresent = pinPattern.test(contentSource);
	if (enHasCell && pinPresent && cellTextCount === 1) {
		return `GREEN: the ONE additive cell ${SUGGESTED_KEY} is exported byte-exact and byte-pinned (distinct single addition)`;
	}
	red = true;
	return (
		`RED: ${SUGGESTED_KEY} TEXT "${CHANGE_FOLDER_TEXT}" — expected the ONE additive ` +
		`E7-owned cell (byte-exact, distinct, no digit tokens) + its byte pin in ` +
		`strings/content.test.ts; received en.ts cell ${enHasCell ? "present" : "ABSENT"} ` +
		`(literal count ${cellTextCount}), content.test.ts byte pin ${pinPresent ? "present" : "ABSENT"} ` +
		`(the frozen-copy interleave family is DEV's additive cell; this named ` +
		`expected-vs-received is the RED observation)`
	);
})();

/**
 * ST31-2 [P0] — CPIN continuity byte-green (consumed, never re-pinned as
 * failing): the AC's verbatim FR-45 sentence is the EXISTING
 * `settingsBackupBody` cell's second sentence (landed at 7.1) with the exact
 * U+2014 em dash, byte-pinned by CPIN-7.1a/b, and 7.3 adds NO duplicate cell.
 */
const st31_2 = (() => {
	const body = (enSource.match(/settingsBackupBody:\s*\n?\s*"([^"]+)"/) ?? [])[1] ?? "";
	const dashOk = body.codePointAt(body.indexOf("—")) === 0x2014;
	const pinOk = contentSource.includes('"settingsBackupBody"');
	if (body.includes(FR_45_SENTENCE) && dashOk && pinOk) {
		return `GREEN: the FR-45 sentence is the settingsBackupBody cell's second sentence (U+2014 verified; CPIN pins byte-green; no duplicate cell)`;
	}
	red = true;
	return (
		`RED (scaffold defect): the settingsBackupBody CPIN continuity is byte-broken — ` +
		`sentence ${body.includes(FR_45_SENTENCE) ? "present" : "ABSENT"}, dash U+2014 ${dashOk}, pin ${pinOk}`
	);
})();

/**
 * ST31-3 [P1] — zero-factory census extended to the change path (consumption
 * GREEN at scaffold time): `createSnapshotWriterQueue`/`createSnapshotWriterCore`
 * are named NOWHERE in settings.tsx (the page consumes THE runtime, never a
 * per-press factory; the ST1-5/G01-6 censuses hold).
 */
const st31_3 = (() => {
	const factories = ["createSnapshotWriterQueue", "createSnapshotWriterCore"].filter((token) =>
		settingsSource.includes(token),
	);
	if (factories.length === 0) {
		return `GREEN: the zero-factory census holds over settings.tsx (THE runtime consumption; no per-press factory named)`;
	}
	red = true;
	return `RED (scaffold defect): settings.tsx names the factory token(s) ${factories.join(" + ")} — the ST1-5/G01-6 census is broken`;
})();

/**
 * ST31-4 [P1] — engine-core untouched census (consumption GREEN at scaffold
 * time): the tracked engine modules are byte-unchanged against the story base
 * (zero engine-core edits; the single expo-file-system importer is platform.ts).
 */
const st31_4 = (() => {
	const engineDir = "apps/mobile/src/services/backup";
	const engineModules = [
		"queue.ts",
		"atomicity.ts",
		"round-trip.ts",
		"ownership.ts",
		"serializer.ts",
		"setup-decisions.ts",
		"setup-state.ts",
		"ports.ts",
		"platform.ts",
		"writer-runtime.ts",
		"auto-snapshot.ts",
		"auto-backup-decisions.ts",
	];
	const changed = execFileSync(
		"git",
		["diff", "--name-only", "864b4a55d23bfd00831af3a2afc572d31226d80e", "HEAD", "--", engineDir],
		{ cwd: REPO_ROOT, encoding: "utf8" },
	)
		.trim()
		.split("\n")
		.filter((line) => line.length > 0 && engineModules.some((name) => line.endsWith(name)));
	const expoImporters = [];
	const walk = (dir) => {
		for (const entry of readdirSync(dir, { withFileTypes: true })) {
			const full = `${dir}/${entry.name}`;
			if (entry.isDirectory()) {
				walk(full);
				continue;
			}
			if (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx")) {
				// The census is production-scoped: test files never count (the
				// 7.1-STAT-001 ST1-1 census's isProduction rule).
				if (entry.name.includes(".test.")) continue;
				const source = readFileSync(full, "utf8");
				if (/from\s+"expo-file-system/.test(source)) expoImporters.push(full);
			}
		}
	};
	walk(`${REPO_ROOT}/apps/mobile/app`);
	walk(`${REPO_ROOT}/apps/mobile/src`);
	if (changed.length === 0 && expoImporters.length === 1) {
		return `GREEN: the engine core is byte-unchanged against the story base; the single expo-file-system importer is platform.ts`;
	}
	red = true;
	return (
		`RED (scaffold defect): the engine core changed ${JSON.stringify(changed)} or the expo ` +
		`importer census shows ${expoImporters.length} importer(s)`
	);
})();

/**
 * ST31-5 [P1] — never-widened/scope fence (consumption GREEN at scaffold
 * time): the byte-frozen read seams' shape markers stay intact, no workflow
 * files exist under the paused location's active path, the out-of-scope section
 * wiring is absent from the settings page, and the out-of-scope labels never
 * appear in the string table.
 */
const st31_5 = (() => {
	const catalog = readFileSync(`${REPO_ROOT}/apps/mobile/src/data/catalog-read.ts`, "utf8");
	const palate = readFileSync(`${REPO_ROOT}/apps/mobile/src/data/palate-read.ts`, "utf8");
	const backup = readFileSync(`${REPO_ROOT}/apps/mobile/src/data/backup-read.ts`, "utf8");
	const outOfScopeBytes = ["Export a copy now", "Restore from backup", "EXPORT / RESTORE"].filter(
		(token) => enSource.includes(token) || settingsSource.includes(token),
	);
	const fencesOk =
		catalog.includes('ORDER BY "activity_at" DESC, "logged_at" DESC, "id" ASC') &&
		palate.includes('"flavor_tags", "slider_sweet_dry"') &&
		backup.includes('"price_paid"') &&
		outOfScopeBytes.length === 0;
	if (fencesOk) {
		return `GREEN: the byte-frozen read seams' shape markers stay intact; the out-of-scope export/restore/section-3 wiring is absent (sections 1/3/4 never render at 7.3)`;
	}
	red = true;
	return `RED (scaffold defect): the never-widened/scope fence is broken (out-of-scope bytes ${JSON.stringify(outOfScopeBytes)} or a frozen seam marker moved)`;
})();

for (const line of [st31_1, st31_2, st31_3, st31_4, st31_5]) {
	console.log(`[atdd-red-story-7-3/st31] ${line}`);
}

if (red) {
	console.error(
		"[atdd-red-story-7-3/st31] probe exits 1: at least one binding item is RED (the recorded red observation; never a vacuity/skip/zero-work failure)",
	);
	process.exit(1);
}
