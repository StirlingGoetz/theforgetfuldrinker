import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";

// Story 3.3 ATDD — UX-DR9 extraction rule and expression static bans (3.3-INT-002/004;
// test-design-story-3-3 Contract Pin-Down, R-3.3-04/R-3.3-08). The expression field and
// its autocomplete row stay page-local in the log flow; nothing is promoted to
// packages/ui-native until a second use exists (Story 4.7 edit-mode is the decision
// point). Placement re-pin (CR-3.2-01): the sanctioned page-local home is
// `apps/mobile/src/log/` — OUTSIDE the expo-router-scanned `app/` surface; the
// installed expo-router 57.0.12 registers every nested production file under `app/`
// as a route. RED at the Story 3.3 baseline: the page-local module and the data seam
// below are absent — every red names that missing module, never a scanner error; the
// ui-native negative pins are the green guard.

const REPO = join(import.meta.dirname, "../../../..");
const read = (path: string): string => readFileSync(join(REPO, path), "utf8");
const LOG_FEATURE_DIR = "apps/mobile/src/log";
const APP_LOG_DIR = "apps/mobile/app/log";
const UI_NATIVE_SRC = "packages/ui-native/src";
const DATA_SEAMS = ["apps/mobile/src/data/entry-expression-read.ts"] as const;
const BANNED_PATTERNS = [
	{ pattern: /\bfetch\s*\(/, label: "fetch" },
	{ pattern: /XMLHttpRequest/, label: "XMLHttpRequest" },
	{ pattern: /WebSocket/, label: "WebSocket" },
	{ pattern: /drizzle-orm/, label: "direct Drizzle access" },
	{ pattern: /node:fs|from\s+"fs"/, label: "runtime file I/O" },
	{ pattern: /ActivityIndicator|loading-spinner/, label: "spinner primitives" },
	// Suggestion narrowing is synchronous per keystroke by contract (R-3.3-04/R-3.3-09) —
	// no deferral primitive may smuggle it beyond the render assertions (3.2 TR-3.2-02 arm).
	{ pattern: /\bsetTimeout\s*\(/, label: "setTimeout scheduling" },
	{ pattern: /\bsetInterval\s*\(/, label: "setInterval scheduling" },
	{ pattern: /\bqueueMicrotask\s*\(/, label: "microtask scheduling" },
	{ pattern: /\brequestAnimationFrame\s*\(/, label: "frame scheduling" },
] as const;

function expressionModules(): string[] {
	return readdirSync(join(REPO, LOG_FEATURE_DIR), { withFileTypes: true })
		.filter(
			(entry) =>
				entry.isFile() &&
				/expression|autocomplete/i.test(entry.name) &&
				!/\.test\./.test(entry.name) &&
				!entry.name.endsWith("new.tsx"),
		)
		.map((entry) => join(LOG_FEATURE_DIR, entry.name));
}

describe("Story 3.3 page-local extraction and static bans", () => {
	test("3.3-INT-002b [P1] nothing expression- or autocomplete-shaped is exported from packages/ui-native (green UX-DR9 pin)", () => {
		const index = read(join(UI_NATIVE_SRC, "index.ts"));
		assert.doesNotMatch(
			index,
			/Expression|Autocomplete|TextField/,
			"UX-DR9: no expression field, autocomplete row, or shared text field may be promoted to packages/ui-native",
		);
		const components = readdirSync(join(REPO, UI_NATIVE_SRC, "components"));
		assert.deepEqual(
			components.filter((name) => /expression|autocomplete/i.test(name)),
			[],
			"UX-DR9: no expression/autocomplete component file may exist under packages/ui-native",
		);
	});

	test("3.3-INT-002 [P0] the expression/autocomplete module exists page-local under apps/mobile/src/log/ (outside the scanned app/ route surface)", () => {
		const modules = expressionModules();
		assert.ok(
			modules.length > 0,
			"Story 3.3 RED: page-local expression/autocomplete module is absent under apps/mobile/src/log/ (UX-DR9: page-local, never packages/ui-native)",
		);
		// CR-3.2-01 negative arm: NO expression-shaped production module may sit under
		// the expo-router-scanned app/ surface (a named-export-only module there becomes
		// a broken registered route); the route + colocated render tests are the only
		// allowed app/log files.
		const appLeak = readdirSync(join(REPO, APP_LOG_DIR), { withFileTypes: true })
			.filter(
				(entry) =>
					entry.isFile() &&
					/expression|autocomplete/i.test(entry.name) &&
					!/\.test\./.test(entry.name),
			)
			.map((entry) => entry.name);
		assert.deepEqual(
			appLeak,
			[],
			`CR-3.2-01: expression-shaped production files must not sit under the scanned app/ route surface: ${appLeak.join(", ") || "none"}`,
		);
		for (const path of modules) {
			assert.doesNotMatch(
				read(path),
				/ui-native\/src|components\/[a-z-]+\.tsx['"]/,
				`${path} must not deep-import shared component internals`,
			);
		}
	});

	test("3.3-INT-004 [P0] the expression seam and modules carry the network, Drizzle, I/O, spinner, and scheduling bans", () => {
		const modules = [...DATA_SEAMS, ...expressionModules()];
		for (const path of modules) {
			let source: string;
			try {
				source = read(path);
			} catch {
				assert.fail(
					`Story 3.3 RED: ${path} is missing — the Story 3.3 production module is absent`,
				);
			}
			for (const { pattern, label } of BANNED_PATTERNS) {
				assert.doesNotMatch(source, pattern, `${path} must not contain ${label}`);
			}
		}
	});
});
