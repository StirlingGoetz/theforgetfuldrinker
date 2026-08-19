/** @type {import('jest').Config} */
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
	// behavior; see jest.css-stub.js).
	moduleNameMapper: {
		"\\.(css|less|scss)$": "<rootDir>/jest.css-stub.js",
	},
	setupFiles: ["<rootDir>/jest.setup.ts"],
};
