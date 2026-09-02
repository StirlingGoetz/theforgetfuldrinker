import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";

const REPO = join(import.meta.dirname, "../../..");
const read = (path: string): string => readFileSync(join(REPO, path), "utf8");
const STORY_GATES = [
	"check-import-boundaries.sh",
	"check-network-ban.sh",
	"check-token-only-styling.sh",
	"check-externalized-strings.sh",
] as const;
const REGRESSION_GUARDS = [
	"apps/mobile/src/navigation/boot.test.ts",
	"apps/mobile/src/navigation/wiring-chrome.test.ts",
	"apps/mobile/src/data/taxonomy-loader.test.ts",
	"apps/mobile/src/data/key-lifecycle.test.ts",
	"apps/mobile/src/data/draft-runtime.test.ts",
	"apps/mobile/src/data/meta.test.ts",
	"apps/mobile/src/global-css-tokens.test.ts",
	"apps/mobile/src/strings/content.test.ts",
] as const;

describe("Story 3.1 integration contracts", () => {
	test("3.1-INT-001 [P0] first-open and home + remain wired to /log/new", () => {
		assert.match(
			read("apps/mobile/src/navigation/launch-decision.ts"),
			/destination: "\/log\/new"/,
		);
		assert.match(read("apps/mobile/app/(tabs)/_layout.tsx"), /router\.push\("\/log\/new"\)/);
	});

	test("3.1-INT-002 [P1] ChipGroup is public-entry exported and app consumers avoid deep imports", () => {
		assert.match(
			read("packages/ui-native/src/index.ts"),
			/ChipGroup/,
			"Story 3.1 RED: package root must export ChipGroup",
		);
		const screen = read("apps/mobile/app/log/new.tsx");
		assert.match(screen, /from "@forgetfuldrinker\/ui-native"/);
		assert.doesNotMatch(screen, /ui-native\/src|components\/chip-group/);
	});

	test("3.1-INT-003 [P1] repository gates execute the network, import, token, and copy bans", async (t) => {
		const discovered = readdirSync(join(REPO, "scripts/gates"))
			.filter((name) => STORY_GATES.includes(name as (typeof STORY_GATES)[number]))
			.sort();
		assert.deepEqual(
			discovered,
			[...STORY_GATES].sort(),
			"all required gate executables are discovered",
		);
		for (const gate of discovered) {
			await t.test(gate, () => {
				const path = join("scripts/gates", gate);
				const run = spawnSync("bash", [join(REPO, path), REPO], { encoding: "utf8" });
				assert.equal(run.status, 0, `${path} failed:\n${run.stdout}\n${run.stderr}`);
			});
		}
		assert.equal(discovered.length, STORY_GATES.length);
		await t.test("shared UI accessibility literals are rejected by the copy gate", () => {
			const fixture = join(REPO, "scripts/tests/fixtures/strings-bad-shared-ui-a11y");
			const gate = join(REPO, "scripts/gates/check-externalized-strings.sh");
			const run = spawnSync("bash", [gate, fixture], { encoding: "utf8" });
			assert.notEqual(run.status, 0, "shared UI accessibility copy fixture must fail");
			assert.match(`${run.stdout}\n${run.stderr}`, /packages\/ui-native\/src\/bad\.tsx/);
		});
	});

	test("Given each named regression guard, its source contains an executable test declaration", () => {
		for (const guard of REGRESSION_GUARDS)
			assert.match(read(guard), /\btest\s*\(/, `${guard} has no tests`);
	});

	test("3.1-INT-011 [P1] boot/chrome/taxonomy/key/draft/meta/token/string guards execute cleanly", async (t) => {
		const cleanExecutions: string[] = [];
		for (const guard of REGRESSION_GUARDS) {
			await t.test(guard, () => {
				const run = spawnSync(
					process.execPath,
					["--test", "--test-reporter=tap", join(REPO, guard)],
					{
						cwd: REPO,
						encoding: "utf8",
						maxBuffer: 4 * 1024 * 1024,
					},
				);
				assert.equal(
					run.status,
					0,
					`${guard} did not execute cleanly:\n${run.stdout}\n${run.stderr}`,
				);
				cleanExecutions.push(guard);
			});
		}
		assert.equal(cleanExecutions.length, REGRESSION_GUARDS.length);
		assert.deepEqual(
			cleanExecutions,
			REGRESSION_GUARDS,
			"every explicit guard process completed cleanly",
		);
		await t.test(
			"wrapper uses reporter totals for equal names and ignores diagnostic markers",
			() => {
				const fixture = [
					"mobile:test: ✔ repeated test name (1ms)",
					"mobile:test: # ✔ diagnostic text",
					"mobile:test: ✔ repeated test name (2ms)",
					"mobile:test: ℹ tests 2",
					"mobile:test: ℹ pass 2",
					"mobile:test: ℹ fail 0",
					"ui-native:test: ✔ repeated test name (3ms)",
					"ui-native:test: ℹ tests 1",
					"ui-native:test: ℹ pass 1",
					"ui-native:test: ℹ fail 0",
				].join("\n");
				const run = spawnSync(
					"bash",
					[
						"-c",
						'. "$1"; kf_passthrough_counters /dev/stdin',
						"story-3-1-counter-test",
						join(REPO, "scripts/dev/lib-filter.sh"),
					],
					{ encoding: "utf8", input: fixture },
				);
				assert.equal(run.status, 0, run.stderr);
				assert.match(run.stdout, /Spec Tests: 3 total, 3 passed, 0 failed/);
			},
		);
	});
});
