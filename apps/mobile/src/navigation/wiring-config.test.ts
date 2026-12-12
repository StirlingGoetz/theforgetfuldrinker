import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";

// ATDD Story 2.4 — B5 app.json guards + X5 SDK-pinned plugin set + X2 jest-roots
// (test-design-story-2-4.md Coverage Plan B5-splash/scheme, X5-appjson-pins,
// X2-jest-roots; contract pins §F-runtimeVersion, TD-1).
// B5 (2026-11-13 user-authorized re-pin): the OS-owned native launch brand auto-yields;
// no JS splash-residency API may hold a launch wall over the instant-open journey.
// X5 (GREEN GUARD, re-pinned at the same request): the SDK-pinned plugin set is exactly
// { expo-router, expo-sqlite(+useSQLCipher:true), expo-secure-store,
// expo-splash-screen } plus the local Android constraints plugin for build 26.
// X2 (RED at baseline → GREEN after the recorded config edit): jest.config.js
// roots RETAIN the existing two AND GAIN <rootDir>/app (TD-1 — the NEW jest root
// is a TEST-side step-4 edit recorded in this checklist: baseline-red → edit →
// re-red where the remaining reds are the named module-absent import failures,
// never the missing root).
// L1 static (fs-only; the jest config is a small CJS file — text needles).

const PKG = join(import.meta.dirname, "../..");
const appJson = JSON.parse(readFileSync(join(PKG, "app.json"), "utf8"));
const expo = appJson.expo;
assert.ok(expo && typeof expo === "object", "app.json: expo block present (haystack guard)");
const plugins: { name: string; options: unknown }[] = (
	Array.isArray(expo.plugins) ? expo.plugins : []
).map((entry: string | [string, unknown]) =>
	typeof entry === "string"
		? { name: entry, options: null }
		: { name: entry[0], options: entry[1] ?? null },
);
console.log(
	`[config] app.json plugins: ${plugins.map((p) => p.name).join(", ")} (scanned: ${plugins.length})`,
);

// F078 (M4): the file's arms grouped under one module subject
// (suite-level failure label; interleaved harness defs ride inside the
// describe scope; assertions byte-preserved, nothing moved).
describe("app-config wiring pins (B5/X5/X2)", () => {
	test("B5-splash (2026-11-13 re-pin): native splash is configured but never becomes a JS-held launch wall", () => {
		const splash = plugins.filter((p) => p.name === "expo-splash-screen");
		assert.equal(splash.length, 1, "exactly one native splash configuration");
		const rootLayout = readFileSync(join(PKG, "app/_layout.tsx"), "utf8");
		assert.doesNotMatch(
			rootLayout,
			/preventAutoHideAsync|hideAsync/,
			"FR-1 instant-open: native branding auto-yields; no JS residency call holds it",
		);
		console.log("[B5-splash] native launch brand configured; zero JS hold calls (guard held)");
	});

	test("B5-anchors (GREEN GUARD): scheme forgetfuldrinker + runtimeVersion policy appVersion intact", () => {
		assert.equal(
			expo.scheme,
			"forgetfuldrinker",
			"expo.scheme must stay forgetfuldrinker (the deep-link + C3 anchor)",
		);
		assert.deepEqual(
			expo.runtimeVersion,
			{ policy: "appVersion" },
			"runtimeVersion { policy: appVersion } is the OTA anchor (2.3 contract — never dropped)",
		);
		console.log("[B5-anchors] scheme + runtimeVersion anchors intact (guard held)");
	});

	test("X5-appjson-pins: SDK plugins, native splash and Android dependency constraints are exact", () => {
		const names = plugins.map((p) => p.name).sort();
		assert.deepEqual(
			names,
			[
				"expo-router",
				"expo-secure-store",
				"expo-splash-screen",
				"expo-sqlite",
				"./with-android-dependency-constraints.js",
			].sort(),
			`plugin set drifted from the build 26 baseline (got: ${names.join(", ")})`,
		);
		const sqlite = plugins.find((p) => p.name === "expo-sqlite");
		assert.ok(
			sqlite && (sqlite.options as { useSQLCipher?: boolean })?.useSQLCipher === true,
			"expo-sqlite must keep its { useSQLCipher: true } option (2.3 SQLCipher-at-rest wiring)",
		);
		console.log("[X5-appjson-pins] plugin set exact + useSQLCipher + native splash held");
	});

	test("X2-jest-roots (TD-1): jest.config.js roots RETAIN src + ui-native AND GAIN <rootDir>/app; testMatch unchanged", () => {
		const cfg = readFileSync(join(PKG, "jest.config.js"), "utf8");
		assert.ok(cfg.length > 0, "jest.config.js: haystack non-empty guard");
		const rootsMatch = cfg.match(/roots:\s*\[([^\]]*)\]/);
		assert.ok(rootsMatch, "jest.config.js: a roots array must exist (needle present)");
		const rootsStr = rootsMatch[1]!;
		assert.ok(
			rootsStr.includes("<rootDir>/src"),
			"jest roots must RETAIN <rootDir>/src (existing root)",
		);
		assert.ok(
			rootsStr.includes("<rootDir>/../../packages/ui-native/src"),
			"jest roots must RETAIN <rootDir>/../../packages/ui-native/src (existing root)",
		);
		assert.ok(
			rootsStr.includes("<rootDir>/app"),
			"jest roots: <rootDir>/app ABSENT — the TD-1 new jest root (the app route render suites) is not wired yet (recorded step-4 config edit: baseline-red → edit → re-red)",
		);
		assert.ok(
			cfg.includes("**/*.render.test.{ts,tsx}"),
			"jest testMatch must stay **/*.render.test.{ts,tsx} (the render lane pattern; the node lane discovery stays TS-only — R-009)",
		);
		console.log(
			"[X2-jest-roots] roots + testMatch verified (after the recorded config edit: GREEN)",
		);
	});
});
