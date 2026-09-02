import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";

// Story 3.2 ATDD — UX-DR9 extraction rule and picker static bans (INT-002/INT-004;
// test-design-story-3-2 Contract Pin-Down, R-3.2-04/R-3.2-07). The picker stays page-local in
// the log flow; nothing is promoted to packages/ui-native until a second use exists. RED at the
// Story 3.2 baseline: the page-local picker module and the two data seams below are absent —
// every red names the missing Story 3.2 module, never a weakened negative-assertion pin.

const REPO = join(import.meta.dirname, "../../../..");
const read = (path: string): string => readFileSync(join(REPO, path), "utf8");
const LOG_DIR = "apps/mobile/app/log";
const UI_NATIVE_SRC = "packages/ui-native/src";
const DATA_SEAMS = [
	"apps/mobile/src/data/distillery-options.ts",
	"apps/mobile/src/data/entry-distillery-read.ts",
] as const;
const BANNED_PATTERNS = [
	{ pattern: /\bfetch\s*\(/, label: "fetch" },
	{ pattern: /XMLHttpRequest/, label: "XMLHttpRequest" },
	{ pattern: /WebSocket/, label: "WebSocket" },
	{ pattern: /drizzle-orm/, label: "direct Drizzle access" },
	{ pattern: /node:fs|from\s+"fs"/, label: "runtime file I/O" },
	{ pattern: /ActivityIndicator|loading-spinner/, label: "spinner primitives" },
] as const;

function pickerModules(): string[] {
	return readdirSync(join(REPO, LOG_DIR), { withFileTypes: true })
		.filter(
			(entry) =>
				entry.isFile() &&
				/distillery/i.test(entry.name) &&
				!/\.test\./.test(entry.name) &&
				!entry.name.endsWith("new.tsx"),
		)
		.map((entry) => join(LOG_DIR, entry.name));
}

describe("Story 3.2 page-local extraction and static bans", () => {
	test("3.2-INT-002 [P1] nothing distillery- or picker-shaped is exported from packages/ui-native", () => {
		const index = read(join(UI_NATIVE_SRC, "index.ts"));
		assert.doesNotMatch(
			index,
			/Distillery|Picker|TextField/,
			"UX-DR9: no picker or shared text field may be promoted to packages/ui-native",
		);
		const components = readdirSync(join(REPO, UI_NATIVE_SRC, "components"));
		assert.deepEqual(
			components.filter((name) => /distillery|picker/i.test(name)),
			[],
			"UX-DR9: no picker component file may exist under packages/ui-native",
		);
	});

	test("3.2-INT-002 [P0] the picker module exists page-local under apps/mobile/app/log/", () => {
		const modules = pickerModules();
		assert.ok(
			modules.length > 0,
			"Story 3.2 RED: page-local distillery picker module is absent under apps/mobile/app/log/ (UX-DR9: page-local, never packages/ui-native)",
		);
		for (const path of modules) {
			assert.doesNotMatch(
				read(path),
				/ui-native\/src|components\/[a-z-]+\.tsx['"]/,
				`${path} must not deep-import shared component internals`,
			);
		}
	});

	test("3.2-INT-004 [P0] picker seams and modules carry the network, Drizzle, I/O, and spinner bans", () => {
		const modules = [...DATA_SEAMS, ...pickerModules()];
		for (const path of modules) {
			let source: string;
			try {
				source = read(path);
			} catch {
				assert.fail(
					`Story 3.2 RED: ${path} is missing — the Story 3.2 production module is absent`,
				);
			}
			for (const { pattern, label } of BANNED_PATTERNS) {
				assert.doesNotMatch(source, pattern, `${path} must not contain ${label}`);
			}
		}
		const adapter = read(DATA_SEAMS[0]);
		assert.match(
			adapter,
			/@forgetfuldrinker\/validation/,
			"the adapter consumes the DistilleriesSchema validation boundary",
		);
	});
});
