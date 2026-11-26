/* biome-ignore-all lint/suspicious/noUndeclaredEnvVars: Direct uncached Node regression; not a Turbo task. */
// Focused Story 8.3 bootstrap regression. Run only through lib-filter.sh.
// EAS_OFFICIAL_ROOT selects the already-installed official CLI; never downloads.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { describe, test } = require("node:test");
const root = process.env.STORY83_SOURCE_ROOT || path.resolve(__dirname, "../..");
const official = process.env.EAS_OFFICIAL_ROOT;
assert.ok(official, "EAS_OFFICIAL_ROOT must name installed eas-cli@27.10.0 node_modules");
const { EasJsonSchema } = require(path.join(official, "@expo/eas-json/build/schema.js"));
const { resolveBuildProfile } = require(
	path.join(official, "@expo/eas-json/build/build/resolver.js"),
);
const { prepareJobAsync } = require(
	path.join(official, "eas-cli/build/build/android/prepareJob.js"),
);
const read = (file) => JSON.parse(fs.readFileSync(path.join(root, file), "utf8"));
const config = read("apps/mobile/eas.json");
function effective(value) {
	const result = EasJsonSchema.validate(value, { allowUnknown: false, abortEarly: false });
	assert.ifError(result.error);
	const profile = resolveBuildProfile({
		easJson: result.value,
		platform: "android",
		profileName: "beta",
	});
	assert.equal(profile.corepack, true, "Corepack must be enabled");
	assert.equal(profile.pnpm, undefined, "separate pnpm installer must be absent");
	assert.equal(profile.node, "24.18.0");
	assert.equal(profile.distribution, "store");
	assert.equal(profile.developmentClient, false);
	assert.equal(profile.buildType, "app-bundle");
	assert.equal(profile.autoIncrement, false);
	assert.equal(result.value.cli.appVersionSource, "local");
	return profile;
}
describe("Story 8.3 Corepack bootstrap", () => {
	test("official schema and Android resolver retain Corepack without standalone pnpm", () => {
		for (const pkg of ["eas-cli", "@expo/eas-json"])
			assert.equal(require(path.join(official, pkg, "package.json")).version, "27.10.0");
		effective(config);
	});
	test("official serialized Android job omits pnpm installer and preserves Node/Corepack", async () => {
		const job = await prepareJobAsync(
			{
				user: { __typename: "User", id: "synthetic", username: "synthetic" },
				buildProfile: effective(config),
				projectDir: path.join(root, "apps/mobile"),
				vcsClient: { getRootPathAsync: async () => root },
				workflow: "managed",
				android: {},
				projectId: "f7dbbba7-2a25-4dbd-b21e-93980147d9d3",
				isVerboseLoggingEnabled: false,
				clearCache: false,
				loggerLevel: "info",
			},
			{ projectArchive: { type: "URL", url: "https://example.invalid/source.tar.gz" } },
		);
		const serialized = JSON.parse(JSON.stringify(job));
		assert.equal(serialized.projectRootDirectory, "apps/mobile");
		assert.equal(serialized.builderEnvironment.corepack, true);
		assert.equal(serialized.builderEnvironment.node, "24.18.0");
		assert.equal(Object.hasOwn(serialized.builderEnvironment, "pnpm"), false);
		assert.equal(serialized.buildType, "app-bundle");
	});
	for (const [name, mutate] of [
		[
			"historical conflicting pin",
			(c) => {
				c.build.beta.pnpm = "11.28.2";
			},
		],
		[
			"platform pin override",
			(c) => {
				c.build.beta.android.pnpm = "11.28.2";
			},
		],
		[
			"inherited pin",
			(c) => {
				c.build.parent = { pnpm: "11.28.2" };
				c.build.beta.extends = "parent";
			},
		],
		[
			"disabled Corepack",
			(c) => {
				c.build.beta.corepack = false;
			},
		],
		[
			"different Node",
			(c) => {
				c.build.beta.node = "22.0.0";
			},
		],
	])
		test(`reject ${name}`, () => {
			const value = structuredClone(config);
			mutate(value);
			assert.throws(() => effective(value), assert.AssertionError);
		});
	test("clean apps/mobile uses integrity-pinned root pnpm via fresh Corepack shim offline", () => {
		const parent = process.env.STORY83_PROOF_DIR;
		assert.ok(parent, "STORY83_PROOF_DIR is required for owned scratch");
		const scratch = fs.mkdtempSync(path.join(parent, "clean-corepack-"));
		const cleanup = () => fs.rmSync(scratch, { recursive: true, force: true });
		const interrupted = () => {
			cleanup();
			process.exit(130);
		};
		process.once("SIGINT", interrupted);
		process.once("SIGTERM", interrupted);
		try {
			const mobile = path.join(scratch, "source/apps/mobile");
			const bin = path.join(scratch, "bin");
			const cache = path.join(scratch, "corepack/v1/pnpm/11.28.2");
			fs.mkdirSync(mobile, { recursive: true });
			fs.mkdirSync(bin);
			const manifest = read("package.json");
			assert.match(manifest.packageManager, /^pnpm@11\.28\.2\+sha512\.[a-f0-9]{128}$/);
			fs.copyFileSync(path.join(root, "package.json"), path.join(scratch, "source/package.json"));
			fs.copyFileSync(path.join(root, "apps/mobile/package.json"), path.join(mobile, "package.json"));
			assert.equal(read("apps/mobile/package.json").packageManager, undefined);
			fs.cpSync(process.env.STORY83_PNPM_CACHE, cache, { recursive: true });
			assert.equal(
				JSON.parse(fs.readFileSync(path.join(cache, ".corepack"))).locator.reference,
				manifest.packageManager.slice("pnpm@".length),
			);
			fs.symlinkSync(process.execPath, path.join(bin, "node"));
			const env = {
				PATH: `${bin}:/usr/bin:/bin`,
				HOME: scratch,
				XDG_CACHE_HOME: path.join(scratch, "xdg"),
				COREPACK_HOME: path.join(scratch, "corepack"),
				COREPACK_ENABLE_NETWORK: "0",
				COREPACK_ENABLE_DOWNLOAD_PROMPT: "0",
				COREPACK_ENABLE_PROJECT_SPEC: "1",
				COREPACK_ENABLE_STRICT: "1",
			};
			const run = (file, args) => {
				const r = spawnSync(file, args, { cwd: mobile, env, encoding: "utf8", timeout: 30000 });
				assert.ifError(r.error);
				assert.equal(r.status, 0, r.stderr);
				return r.stdout.trim();
			};
			assert.equal(fs.existsSync(path.join(bin, "pnpm")), false);
			run(process.execPath, [
				process.env.STORY83_COREPACK_JS,
				"enable",
				"--install-directory",
				bin,
				"pnpm",
			]);
			assert.equal(run(path.join(bin, "node"), ["--version"]), "v24.18.0");
			assert.equal(run(path.join(bin, "pnpm"), ["--version"]), "11.28.2");
			const shim = fs.realpathSync(path.join(bin, "pnpm"));
			assert.equal(shim, path.join(path.dirname(process.env.STORY83_COREPACK_JS), "pnpm.js"));
			console.log(
				JSON.stringify({
					cwd: "clean/source/apps/mobile",
					node: "v24.18.0",
					pnpm: "11.28.2",
					packageManager: manifest.packageManager,
					network: false,
					forcedOverwrite: false,
					cache: "copy of pre-existing pinned cache; no dependency install",
					shim,
				}),
			);
		} finally {
			cleanup();
			process.removeListener("SIGINT", interrupted);
			process.removeListener("SIGTERM", interrupted);
			assert.equal(fs.existsSync(scratch), false, "COREPACK-CLEANUP-FAILED");
		}
	});
});
