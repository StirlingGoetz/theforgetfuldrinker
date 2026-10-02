/** @type {import('jest').Config} */
/* Story 2.4 step-8 (BH-1/AA-7): the jest-expo preset's OWN moduleNameMapper must
   stay active in the render lane. Jest resolves the project config OVER the preset
   for a same-named key — a self-contained `moduleNameMapper` below would silently
   DROP the preset's entries (its `^react-native($|/.*)` path mapping + the
   `^react-native-vector-icons → @expo/vector-icons` Metro alias; verified in the
   installed jest-expo/jest-preset.js) — inert today (lane re-ran green, zero such
   imports in the lane graph) but one future icon import from breaking the lane in
   a way whose root cause is a 3-line config detail two packages away. MERGE the
   preset's mapper instead of replacing it: the app's own entries (the CSS identity
   stub below) win on any pattern collision (there is none — the stub matches a
   different pattern family). */
const jestExpoPreset = require("jest-expo/jest-preset.js");
module.exports = {
	preset: "jest-expo",
	rootDir: __dirname,
	// Story 2.4 TD-1 (recorded step-4 TEST-side config edit): <rootDir>/app GAINS
	// as a jest root (the app route render suites); the existing two roots stay.
	// X2 arm (src/navigation/wiring-config.test.ts) pins: retain both + app present
	// + testMatch unchanged (the render lane pattern; node-lane discovery stays
	// TS-only — no *.test.ts under app/ ever, R-009).
	roots: ["<rootDir>/src", "<rootDir>/app", "<rootDir>/../../packages/ui-native/src"],
	testMatch: ["**/*.render.test.{ts,tsx}"],
	// Story 2.4 ATDD in-flight fix: the app root's route sources import
	// ../global.css (Uniwind AD-8 glue, the 1.2 scaffold pattern); jest-expo
	// has no CSS transform — identity-map it (no exports, no test-observable
	// behavior; see jest.css-stub.js). The preset's mapper entries are MERGED in
	// below (the BH-1/AA-7 repair — the comment block above), app entries second
	// (winning on collision).
	moduleNameMapper: {
		...jestExpoPreset.moduleNameMapper,
		"\\.(css|less|scss)$": "<rootDir>/jest.css-stub.js",
		// Wave B remediation F3 (2026-10-02): the jest 30 line upgrades jest-expo to
		// 57.0.5, whose peer is @react-native/jest-preset ^0.86.3; react-native
		// 0.86.2 still pins its own 0.86.2 preset. pnpm therefore resolves a SECOND
		// react-native-safe-area-context snapshot (0.86.2 vs 0.86.3 peer contexts).
		// The global `jest.mock` in jest.setup.ts is keyed to the instance resolved
		// from <rootDir>; ui-native sources would resolve the other variant, bypass
		// the mock, and throw. Collapse both to the <rootDir> instance. (Both mappers
		// are retained: the split is real in the regenerated pnpm 11 lockfile, so
		// removing them is not viable; see the Wave B maintenance record.)
		"^react-native-safe-area-context$": require.resolve("react-native-safe-area-context"),
		// The same 0.86.3/0.86.2 jest-preset split resolves two RNTL 13.3.3
		// snapshots. test-utils' lazy RNTL require would otherwise load the second
		// instance and register its auto-cleanup `afterEach` INSIDE a test (a jest 30
		// hard error). Collapse the RNTL import to the <rootDir> instance so the
		// eager setup import is the single registration. (test-utils now declares
		// jest 30.5.2 directly, so the jest-29 peer context that first surfaced this
		// is gone — but the peer split itself is not.)
		"^@testing-library/react-native$": require.resolve("@testing-library/react-native"),
	},
	setupFiles: ["<rootDir>/jest.setup.ts"],
	setupFilesAfterEnv: ["<rootDir>/jest.matchers.ts"],
};
