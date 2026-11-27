/* biome-ignore-all lint/suspicious/noUndeclaredEnvVars: Direct uncached Node regression; not a Turbo task. */
// Focused Story 8.3 bootstrap regression. Run only through lib-filter.sh.
// Uses installed official EAS and frozen HOST proof; no install/network/scratch/child processes.
const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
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
function resolve(value) {
	const result = EasJsonSchema.validate(value, { allowUnknown: false, abortEarly: false });
	assert.ifError(result.error);
	const profile = resolveBuildProfile({
		easJson: result.value,
		platform: "android",
		profileName: "beta",
	});
	return profile;
}
function assertProfile(profile) {
	assert.equal(profile.corepack, false, "Corepack must be explicitly disabled");
	assert.equal(profile.pnpm, "11.28.2", "explicit pnpm installer pin is required");
	assert.equal(profile.node, "24.18.0");
	assert.equal(profile.distribution, "store");
	assert.equal(profile.developmentClient, false);
	assert.equal(profile.buildType, "app-bundle");
	assert.equal(profile.autoIncrement, false);
	assert.equal(config.cli.appVersionSource, "local");
	assert.equal(profile.credentialsSource, "remote");
	assert.equal(profile.environment, "production");
	return profile;
}
async function serializedJob(profile) {
	const job = await prepareJobAsync(
		{
			user: { __typename: "User", id: "synthetic", username: "synthetic" },
			buildProfile: profile,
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
	return JSON.parse(JSON.stringify(job));
}
function assertJob(serialized) {
	assert.equal(serialized.projectRootDirectory, "apps/mobile");
	assert.equal(Object.hasOwn(serialized.builderEnvironment, "corepack"), true);
	assert.equal(serialized.builderEnvironment.corepack, false);
	assert.equal(serialized.builderEnvironment.node, "24.18.0");
	assert.equal(serialized.builderEnvironment.pnpm, "11.28.2");
	assert.equal(serialized.buildType, "app-bundle");
	assert.equal(serialized.environment, "production");
	assert.equal(serialized.developmentClient, false);
	assert.equal(serialized.platform, "android");
}
describe("Story 8.3 Corepack bootstrap", () => {
	test("official schema and Android resolver retain explicit pnpm with Corepack disabled", () => {
		for (const pkg of ["eas-cli", "@expo/eas-json"])
			assert.equal(require(path.join(official, pkg, "package.json")).version, "27.10.0");
		assert.equal(config.build.beta.corepack, false);
		assert.equal(config.build.beta.pnpm, "11.28.2");
		assertProfile(resolve(config));
	});
	test("official serialized production Android job preserves explicit false, pnpm and Node", async () => {
		assertProfile(resolve(config));
		assertJob(await serializedJob(resolve(config)));
	});
	for (const [name, mutate, field, expected] of [
		[
			"enabled Corepack collision",
			(c) => {
				c.build.beta.corepack = true;
			},
			"corepack",
			true,
		],
		[
			"absent pnpm allowing image default",
			(c) => {
				delete c.build.beta.pnpm;
			},
			"pnpm",
			undefined,
		],
		[
			"incident image default pnpm",
			(c) => {
				c.build.beta.pnpm = "11.28.13";
			},
			"pnpm",
			"11.28.13",
		],
		[
			"platform pin override",
			(c) => {
				c.build.beta.android.pnpm = "11.28.13";
			},
			"pnpm",
			"11.28.13",
		],
		[
			"inherited pin",
			(c) => {
				delete c.build.beta.pnpm;
				c.build.parent = { pnpm: "11.28.13" };
				c.build.beta.extends = "parent";
			},
			"pnpm",
			"11.28.13",
		],
		[
			"different Node",
			(c) => {
				c.build.beta.node = "22.0.0";
			},
			"node",
			"22.0.0",
		],
	]) {
		test(`reject ${name} through actual resolver and serialized job`, async () => {
			const value = structuredClone(config);
			mutate(value);
			const profile = resolve(value);
			assert.equal(profile[field], expected);
			assert.throws(() => assertProfile(profile), assert.AssertionError);
			const job = await serializedJob(profile);
			assert.equal(job.builderEnvironment[field], expected);
			assert.throws(() => assertJob(job), assert.AssertionError);
		});
	}
	test("frozen HOST official bootstrap proves exact version from apps/mobile and collision negative", () => {
		assert.ok(process.env.STORY83_HOST_PROOF, "STORY83_HOST_PROOF is required");
		const bytes = fs.readFileSync(process.env.STORY83_HOST_PROOF);
		assert.equal(
			createHash("sha256").update(bytes).digest("hex"),
			"a85c8c06c6a009ddb5046f4f9ad258b77d5b2b1e6a1dd47fd889a358e9a2b7e9",
		);
		const proof = JSON.parse(bytes);
		assert.equal(
			read("package.json").packageManager,
			"pnpm@11.28.2+sha512.755ce2fe3c05bfd7bb412b42aff3c5c55cd38c529c6eca810475497ae36746c571e4b6e1814e6e7e4b97d7ee864b8a0e44673c3b297a50e0ac28771c5ce15d27",
		);
		assert.equal(read("apps/mobile/package.json").packageManager, undefined);
		assert.equal(proof.nodeVersion, "v24.18.0");
		assert.equal(
			proof.officialNodeArchiveSha256,
			"55aa7153f9d88f28d765fcdad5ae6945b5c0f98a36881703817e4c450fa76742",
		);
		assert.equal(proof.pnpmVersion, "11.28.2");
		assert.equal(proof.officialPnpmArchiveMatchesRootIntegrity, true);
		assert.equal(proof.nodeArchiveHasNoPreexistingPnpmShim, true);
		assert.deepEqual(proof.results["explicit-pnpm-only"], {
			installExit: 0,
			versionFromMobile: "11.28.2",
		});
		assert.deepEqual(proof.results["corepack-and-explicit-pnpm"], {
			installExit: 1,
			matchedError: "EEXIST on Node prefix/bin/pnpm",
		});
	});
});
