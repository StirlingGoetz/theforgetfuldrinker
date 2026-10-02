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
		// Wave B (pnpm 12, 2026-10-02): pnpm 12's peer re-resolution installed a
		// SECOND react-native-safe-area-context instance (a @react-native/jest-preset
		// 0.86.3 peer variant beside the 0.86.2 one). The global `jest.mock` in
		// jest.setup.ts is keyed to the instance resolved from <rootDir>; ui-native
		// sources resolved the other variant, so the mock was bypassed and every
		// safe-area consumer threw. Collapse both to the <rootDir> instance so the
		// mock covers the whole lane.
		"^react-native-safe-area-context$": require.resolve("react-native-safe-area-context"),
		// Wave B (jest 30, 2026-10-02): test-utils' lazy RNTL require otherwise
		// resolves a second RNTL build whose jest-29 peer context registers its
		// auto-cleanup `afterEach` INSIDE a test (a jest-30 hard error). Collapse
		// the RNTL import to the <rootDir> (jest-30) instance so eager setup loads
		// it once and the lazy require is a cache hit.
		"^@testing-library/react-native$": require.resolve("@testing-library/react-native"),
	},
	setupFiles: ["<rootDir>/jest.setup.ts"],
	setupFilesAfterEnv: ["<rootDir>/jest.matchers.ts"],
};
