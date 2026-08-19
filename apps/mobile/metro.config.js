// pnpm monorepo Metro configuration. See https://docs.expo.dev/guides/monorepos/
const { getDefaultConfig } = require("expo/metro-config");
const path = require("node:path");
const { withUniwindConfig } = require("uniwind/metro");

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, "../..");

const config = getDefaultConfig(projectRoot);

// Watch the full workspace so linked packages rebuild.
config.watchFolders = [workspaceRoot];

// pnpm strict layout: resolve from the app's store first, then the root store.
config.resolver.nodeModulesPaths = [
	path.resolve(projectRoot, "node_modules"),
	path.resolve(workspaceRoot, "node_modules"),
];

// Story 2.4 (co-located render-suite build isolation): expo-router's entry
// builds a `require.context` over the whole app/ root (every `*.[tj]sx?` —
// node_modules/expo-router/_ctx.js), so the ATDD co-located `*.render.test.tsx`
// suites under app/ would be pulled INTO the native bundle — their jest-only
// imports (@testing-library/react-native resolving the `console` module) break
// the exporter. The repo's lane-discovery convention (R-009: production files
// are never named `*.test.*` — the tripwire era rule relies on the same
// invariant) makes this block airtight: it keeps the test lane (jest runs off
// its own config; node --test is unaffected) out of the shipped artifact, and
// any future production module that imports a test file fails the build loudly
// (blockList matches are unresolvable — never a silent exclusion).
config.resolver.blockList = [...(config.resolver.blockList ?? []), /\.test\.[tj]sx?$/];

// Uniwind (AD-8 styling glue, Story 2.1): outermost wrapper, per uniwind docs.
module.exports = withUniwindConfig(config, {
	cssEntryFile: "./global.css",
	dtsFile: "./src/uniwind-types.d.ts",
});
