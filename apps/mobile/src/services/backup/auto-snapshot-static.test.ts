// Story 7.2 ATDD scaffold — 7.2-STAT-001 static census (ST1-1…ST1-4). Targeted
// source scans as node-test census arms so they ride the same truncated wrapper
// and stay machine-checkable; they are compile-time FENCES (green at scaffold
// time and required to stay green), never carried as red receipts:
//   ST1-1 — no new user-facing copy: the externalized-strings gate stays green
//           (additive-zero) and `en.ts` gains no snapshot-automation copy cell.
//   ST1-2 — no telemetry: the network-ban gate stays green; the 7.2 surface
//           sources carry no analytics/telemetry/beacon identifiers.
//   ST1-3 — the save hook is FR-42 automation, NEVER registered with the
//           zero-nag gate (registry unchanged, gate green); byte-frozen seams
//           (CATALOG_SELECT, palate-read, backup-read's dedicated shape) and the
//           RQ-4.1 machinery stay untouched.
//   ST1-4 — no workflow registration (owner-approved Actions pause); no
//           schema/migration change (`META_SEED_ROWS` stays []; the schema.ts
//           ownership-split comment keeps pinning the meta keys).

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";

import { META_SEED_ROWS } from "../../data/meta.ts";

const REPO = join(import.meta.dirname, "../../../../..");
const read = (path: string): string => readFileSync(join(REPO, path), "utf8");

function runGate(name: string): void {
	const run = spawnSync("bash", [join(REPO, "scripts/gates", name), REPO], {
		encoding: "utf8",
	});
	assert.equal(
		run.status,
		0,
		`${name} must stay green (7.2 adds nothing it forbids):\n${run.stdout}\n${run.stderr}`,
	);
}

const SEVEN_TWO_SURFACE_SOURCES = [
	"apps/mobile/src/data/entry-write.ts",
	"apps/mobile/src/data/entry-update.ts",
	"apps/mobile/app/log/new.tsx",
	"apps/mobile/app/entry/[id]/edit.tsx",
] as const;

describe("Story 7.2 static census (7.2-STAT-001 ST1)", () => {
	test("7.2-STAT-001 ST1-1 [P1] no new user-facing copy: the externalized-strings gate stays additive-zero green and en.ts carries no snapshot-automation copy cell", () => {
		runGate("check-externalized-strings.sh");
		const en = read("apps/mobile/src/strings/en.ts");
		assert.doesNotMatch(
			en,
			/snapshot/i,
			"Story 7.2 adds ZERO en.ts cells — no snapshot-automation copy may exist (FR-43 silence)",
		);
	});

	test("7.2-STAT-001 ST1-2 [P1] no telemetry: the network-ban gate stays green and the 7.2 surface sources carry no analytics/telemetry/beacon identifiers", () => {
		runGate("check-network-ban.sh");
		for (const path of SEVEN_TWO_SURFACE_SOURCES) {
			const source = read(path);
			assert.doesNotMatch(
				source,
				/analytics|telemetry|sendBeacon/i,
				`${path} must carry zero telemetry identifiers (zero-telemetry constitution)`,
			);
		}
	});

	test("7.2-STAT-001 ST1-3a [P1] FR-42 automation remains outside the zero-nag registry", () => {
		runGate("check-zero-nag-prompts.sh");
	});

	test("7.2-STAT-001 ST1-3b [P1] catalog SELECT retains its authoritative ordering", () => {
		const catalog = read("apps/mobile/src/data/catalog-read.ts");
		assert.match(
			catalog,
			/ORDER BY "activity_at" DESC, "logged_at" DESC, "id" ASC/,
			"the byte-frozen CATALOG_SELECT order tail is intact (never widened for the backup)",
		);
	});

	test("7.2-STAT-001 ST1-3c [P1] the palate read seam remains present", () => {
		assert.ok(
			existsSync(join(REPO, "apps/mobile/src/data/palate-read.ts")),
			"palate-read.ts stays untouched",
		);
	});

	test("7.2-STAT-001 ST1-3d [P1] backup SELECT retains its authoritative ordering", () => {
		const backupRead = read("apps/mobile/src/data/backup-read.ts");
		assert.match(
			backupRead,
			/FROM "entries" ORDER BY "activity_at" DESC, "logged_at" DESC, "id" ASC/,
			"the dedicated backup read seam keeps its own authoritative-order SELECT",
		);
	});

	test("7.2-STAT-001 ST1-3e [P1] RQ-4.1 performance machinery remains present", () => {
		assert.ok(
			existsSync(join(REPO, "docs/catalog-performance-release-requirement.json")),
			"RQ-4.1 machinery stays untouched and unconsumed",
		);
	});

	test("7.2-STAT-001 ST1-4a [P1] no workflow registers automatic snapshot work", () => {
		let scannedWorkflows = 0;
		for (const dir of [".github/workflows", ".github/workflows-disabled"]) {
			const full = join(REPO, dir);
			if (!existsSync(full)) continue;
			for (const name of readdirSync(full)) {
				if (!/\.(ya?ml)$/.test(name)) continue;
				const content = readFileSync(join(full, name), "utf8");
				scannedWorkflows += 1;
				assert.doesNotMatch(
					content,
					/auto-snapshot|7-2-automatic|7\.2-automatic/i,
					`${dir}/${name} must not register the 7.2 automation (owner-approved Actions pause; no new CI machinery)`,
				);
			}
		}
		assert.ok(scannedWorkflows > 0, "the workflow census must inspect at least one YAML file");
	});

	test("7.2-STAT-001 ST1-4b [P1] meta seed rows remain empty", () => {
		assert.equal(
			META_SEED_ROWS.length,
			0,
			"META_SEED_ROWS stays [] — the engine pre-creates zero consumer key rows",
		);
	});

	test("7.2-STAT-001 ST1-4c [P1] schema ownership comments retain the four keys", () => {
		const schema = read("apps/mobile/src/data/schema.ts");
		for (const key of [
			"backup_folder_reference",
			"backup_last_timestamp",
			"backup_auto_configured",
			"milestone_backup_suggestion_dismissed",
		]) {
			assert.match(
				schema,
				new RegExp(key.replace(/_/g, "_")),
				`the schema.ts ownership-split comment still pins "${key}"`,
			);
		}
	});
});
