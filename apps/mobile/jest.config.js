/** @type {import('jest').Config} */
module.exports = {
	preset: "jest-expo",
	rootDir: __dirname,
	roots: ["<rootDir>/src", "<rootDir>/../../packages/ui-native/src"],
	testMatch: ["**/*.render.test.{ts,tsx}"],
	setupFiles: ["<rootDir>/jest.setup.ts"],
};
