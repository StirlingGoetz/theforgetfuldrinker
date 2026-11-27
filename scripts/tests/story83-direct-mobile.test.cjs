const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { describe, test } = require("node:test");

const root = path.resolve(__dirname, "../..");
const app = path.join(root, "apps/mobile");
const manifest = JSON.parse(fs.readFileSync(path.join(app, "package.json"), "utf8"));
const pins = [
	["babel-preset-expo", "57.0.6", "devDependencies"],
	["expo-constants", "57.0.10", "dependencies"],
	["expo-linking", "57.0.5", "dependencies"],
];

describe("Story 8.3 direct mobile dependency declarations and resolution", () => {
	// Every resolution runs in a new process, outside the checkout, without inherited
	// NODE_PATH, NODE_OPTIONS, global search paths or an earlier require cache.
	for (const [name, version, section] of pins) {
		test(`DIRECT-APP ${name}: exact declaration and installed app-owned resolution`, () => {
			const child = spawnSync(
				process.execPath,
				[
					"--no-global-search-paths",
					"-e",
					`
			const fs = require('node:fs'), path = require('node:path');
			const { createRequire } = require('node:module');
			const [app, name] = process.argv.slice(1);
			const r = createRequire(path.join(app, 'package.json'));
			try {
				const entry = r.resolve(name);
				const direct = fs.realpathSync(path.join(app, 'node_modules', name));
				const pkg = JSON.parse(fs.readFileSync(path.join(direct, 'package.json')));
				console.log(JSON.stringify({ entry, direct, version: pkg.version }));
			} catch (e) { console.error(name + ': ' + e.code); process.exitCode = 1; }
		`,
					app,
					name,
				],
				{ cwd: "/tmp", env: {}, encoding: "utf8", timeout: 10000 },
			);
			assert.equal(child.status, 0, `${name} direct resolution failed: ${child.stderr}`);
			const observed = JSON.parse(child.stdout);
			assert.ok(
				observed.entry.startsWith(`${observed.direct}${path.sep}`),
				`${name} resolved through a hoist/transitive/global path instead of the app link`,
			);
			assert.equal(observed.version, version);
			assert.equal(manifest[section]?.[name], version);
			assert.equal(
				manifest[section === "dependencies" ? "devDependencies" : "dependencies"]?.[name],
				undefined,
			);
		});
	}

	test("INSTALLED-SOURCE Router requires both native peers at SDK-compatible versions", () => {
		const router = JSON.parse(
			fs.readFileSync(path.join(app, "node_modules/expo-router/package.json")),
		);
		const sdk = JSON.parse(
			fs.readFileSync(path.join(app, "node_modules/expo/bundledNativeModules.json")),
		);
		assert.equal(router.peerDependencies["expo-constants"], "^57.0.10");
		assert.equal(router.peerDependencies["expo-linking"], "^57.0.5");
		assert.notEqual(router.peerDependenciesMeta?.["expo-constants"]?.optional, true);
		assert.notEqual(router.peerDependenciesMeta?.["expo-linking"]?.optional, true);
		assert.equal(sdk["expo-constants"], "~57.0.10");
		assert.equal(sdk["expo-linking"], "~57.0.5");
	});

	test("ACTUAL-CONFIG Babel names the preset directly", () => {
		let cacheCalled = false;
		const config = require(path.join(app, "babel.config.js"))({
			cache(value) {
				assert.equal(value, true);
				cacheCalled = true;
			},
		});
		assert.equal(cacheCalled, true);
		assert.deepEqual(config.presets, ["babel-preset-expo"]);
	});
});
