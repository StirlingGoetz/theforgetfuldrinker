import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";

// ATDD Story 2.3 — AC1 wiring arm (test-design-story-2-3.md Coverage Plan: A1-pins+edge).
// L1 static (fs-only, zero external imports — runs without node_modules).
// PARTIAL red at baseline ae77ae4, honestly classified per design:
//   - root drizzle pins (drizzle-orm@0.45.2, drizzle-kit@0.31.10): GREEN guard
//     (verified present at baseline; this arm is the drift alarm, never the red).
//   - apps/mobile dependency rows (drizzle-orm runtime placement, the
//     @forgetfuldrinker/domain workspace edge of 2.2 Amendment #1, and the two new
//     app deps): RED at baseline (rows absent).

const rootPkg = JSON.parse(
	readFileSync(join(import.meta.dirname, "../../../../package.json"), "utf8"),
);
const mobilePkg = JSON.parse(readFileSync(join(import.meta.dirname, "../../package.json"), "utf8"));

// F070 (M4): the file's arms grouped under one module subject
// (suite-level failure label; interleaved harness defs ride inside the
// describe scope; assertions byte-preserved, nothing moved).
describe("wiring pins + dependency edges (A1-pins+edge)", () => {
	test("A1-pins+edge arm A (GREEN guard): root pins drizzle-orm@0.45.2 + drizzle-kit@0.31.10 exact", () => {
		const dev = rootPkg.devDependencies ?? {};
		assert.ok(Object.keys(dev).length > 0, "root devDependencies scanned (non-vacuous)");
		assert.equal(
			dev["drizzle-orm"],
			"0.45.2",
			"drizzle-orm pin drifted — the 2026-08-05 decision is exact 0.45.2, recorded never re-decided",
		);
		assert.equal(
			dev["drizzle-kit"],
			"0.31.10",
			"drizzle-kit pin drifted — matching stable 0.31.10, dev tooling only",
		);
	});

	test("A1-pins+edge arm B: apps/mobile records drizzle-orm@0.45.2 as runtime dependency", () => {
		const deps = mobilePkg.dependencies ?? {};
		assert.equal(
			deps["drizzle-orm"],
			"0.45.2",
			"apps/mobile dependencies must record drizzle-orm@0.45.2 (runtime placement against the app, exact pin retained, constitution-checked at DEV)",
		);
	});

	test("A1-pins+edge arm C: apps/mobile records the @forgetfuldrinker/domain workspace edge", () => {
		const deps = mobilePkg.dependencies ?? {};
		assert.equal(
			deps["@forgetfuldrinker/domain"],
			"workspace:*",
			"the apps/mobile -> @forgetfuldrinker/domain public-entry edge lands here (2.2 Amendment #1) — ERR_STORE_READ_FAILED vocabulary flows through it (§G)",
		);
	});

	test("A1-pins+edge arm D: apps/mobile records exact-pinned expo-sqlite + expo-secure-store", () => {
		const deps = mobilePkg.dependencies ?? {};
		for (const name of ["expo-sqlite", "expo-secure-store"]) {
			const spec = deps[name];
			assert.ok(spec, `apps/mobile dependencies must record ${name} (SDK-57-aligned exact pin)`);
			assert.match(
				spec,
				/^\d+\.\d+\.\d+(?:[-+][\w.-]+)?$/,
				`${name} must be an exact pin ("${spec}") — no ^/~ caret ranges (consistency conventions, frozen lockfile discipline)`,
			);
		}
	});
});
