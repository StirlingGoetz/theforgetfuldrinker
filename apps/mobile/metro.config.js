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

// Uniwind (AD-8 styling glue, Story 2.1): outermost wrapper, per uniwind docs.
module.exports = withUniwindConfig(config, {
	cssEntryFile: "./global.css",
	dtsFile: "./src/uniwind-types.d.ts",
});
