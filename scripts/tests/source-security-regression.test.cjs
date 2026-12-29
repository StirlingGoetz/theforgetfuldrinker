// Behavior regressions for the exact patched dependency graph; no network needed.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { pathToFileURL } = require("node:url");
const { spawnSync } = require("node:child_process");
const { createHash } = require("node:crypto");
const { createRequire } = require("node:module");
const root = path.resolve(__dirname, "../..");
const store = path.join(root, "node_modules/.pnpm");
const find = (prefix, relative) => {
	const entries = fs
		.readdirSync(store)
		.filter(
			(name) => name === prefix || name.startsWith(prefix + "_") || name.startsWith(prefix + "("),
		);
	assert.equal(entries.length, 1, `expected one installed ${prefix}`);
	return path.join(store, entries[0], "node_modules", relative);
};
const yaml3 = find("js-yaml@3.15.2", "js-yaml");
const yaml4 = find("js-yaml@4.3.2", "js-yaml");
const bmad7Base = "c6c0c140e7cdab1f2a237be36f016608150e7698";
const bmad7Receipt = "security/dependency-change-bmad-20261229.json";
// Historical bodies remain only in immutable Git baseline 6d9667. Never import them.
// These benign source contracts are not malformed-input behavioral qualification.
const securityBaseline = "6d9667e9a7750777abe7a83a7f20ebc541f68995";
const installedSecurityTrees = {
	"js-yaml@3.15.2": [36, "5acc04899f0866d67f18e3fc6a4f72294ed87f7fbea1d7f873882a597009d495"],
	"js-yaml@4.3.2": [36, "be9bd7738a85ea26d49dbe72d7114f99fec3d88102202e3420f576d5ab1cdb88"],
	"@xmldom/xmldom@0.8.15": [13, "48cfb4b1a2f97455a7a767fb29122612f873f1917e510ded4dfcc47d81e3d038"],
	"@xmldom/xmldom@0.9.12": [15, "84284dab826a24acc37f94e596ea5dbe6f80f6894414ff930841f06cf066d6ff"],
};
function assertInstalledSecurityTree(directory, id) {
	const rows = [];
	function walk(base) {
		for (const entry of fs.readdirSync(base, { withFileTypes: true })) {
			const file = path.join(base, entry.name);
			const relative = path.relative(directory, file).split(path.sep).join("/");
			if (relative === "node_modules") continue; // pnpm-generated package-root shims only.
			if (entry.isDirectory()) walk(file);
			else {
				assert.ok(entry.isFile(), `SECURITY-SOURCE-ENTRY:${id}:${relative}`);
				const bytes = fs.readFileSync(file);
				rows.push({ path: relative, bytes: bytes.length, sha256: sha256(bytes) });
			}
		}
	}
	walk(directory);
	rows.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
	assert.equal(rows.length, installedSecurityTrees[id][0], `SECURITY-SOURCE-COUNT:${id}`);
	assert.equal(sha256(JSON.stringify(rows)), installedSecurityTrees[id][1], `SECURITY-SOURCE-HASH:${id}`);
	const yaml = require(yaml4);
	const baseline = yaml.load(historicalBytes(securityBaseline, "pnpm-lock.yaml").toString());
	const current = yaml.load(fs.readFileSync(path.join(root, "pnpm-lock.yaml"), "utf8"));
	assert.ok(baseline.packages[id]?.resolution.integrity, `SECURITY-BASELINE-PACKAGE:${id}`);
	assert.deepEqual(current.packages[id], baseline.packages[id], `SECURITY-PACKAGE-DRIFT:${id}`);
	assert.deepEqual(current.snapshots[id], baseline.snapshots[id], `SECURITY-SNAPSHOT-DRIFT:${id}`);
	assert.ok(current.snapshots[id], `SECURITY-SNAPSHOT-MISSING:${id}`);
}

for (const [directory, version, loader] of [
	[yaml3, "3.15.2", "lib/js-yaml/loader.js"],
	[yaml4, "4.3.2", "lib/loader.js"],
]) test(`current js-yaml ${version} retains frozen source and merge-budget structure`, () => {
	assertInstalledSecurityTree(directory, `js-yaml@${version}`);
	const source = fs.readFileSync(path.join(directory, loader), "utf8");
	assert.match(source, /this\.maxTotalMergeKeys\s*=\s*typeof options\['maxTotalMergeKeys'\][^\n]+:\s*10000/);
	assert.match(source, /this\.totalMergeKeys\s*=\s*0/);
	assert.match(source, /function chargeMergeWork\s*\(state\)\s*\{\s*state\.totalMergeKeys(?:\+\+|\s*\+=\s*1);?\s*if \(state\.maxTotalMergeKeys !== -1 && state\.totalMergeKeys > state\.maxTotalMergeKeys\) \{\s*throwError\(state, 'merge keys exceeded maxTotalMergeKeys/);
	assert.match(source, /function mergeMappings\s*\(state, destination, source, overridableKeys\)[\s\S]*?chargeMergeWork\(state\)[\s\S]*?(?:const )?sourceKeys = Object\.keys\(source\)[\s\S]*?for \([\s\S]*?chargeMergeWork\(state\)/);
});

test("BMAD 6 and its final CSV requester are retired", () => {
	const before = require(yaml4).load(historicalBytes(bmad7Base, "pnpm-lock.yaml").toString());
	const current = require(yaml4).load(fs.readFileSync(path.join(root, "pnpm-lock.yaml"), "utf8"));
	const caller = "bmad-method@" + before.importers["."].devDependencies["bmad-method"].version;
	assert.equal(before.snapshots[caller].dependencies["csv-parse"], "7.0.2");
	for (const name of ["bmad-method", "csv-parse"]) {
		assert.ok(!Object.hasOwn(current.importers["."].devDependencies, name));
		for (const section of [current.packages, current.snapshots, current.overrides])
			assert.ok(!Object.keys(section).some(key => key.startsWith(name + "@")));
		assert.equal(fs.existsSync(path.join(root, "node_modules", name)), false);
	}
});

for (const version of ["0.8.15", "0.9.12"])
	test(`current xmldom ${version} retains frozen source and entity validation structure`, () => {
		const directory = find("@xmldom+xmldom@" + version, "@xmldom/xmldom");
		assertInstalledSecurityTree(directory, `@xmldom/xmldom@${version}`);
		const policy = require(yaml4).load(fs.readFileSync(path.join(root, "pnpm-workspace.yaml"), "utf8"));
		const range = version.startsWith("0.8.") ? ">=0.8.0 <0.8.15" : ">=0.9.0 <0.9.12";
		assert.equal(policy.overrides[`@xmldom/xmldom@${range}`], version);
		const source = fs.readFileSync(path.join(directory, "lib/dom.js"), "utf8");
		assert.match(source, /createEntityReference\s*:\s*function\s*\(name\)\s*\{\s*if \(!(?:tagNamePattern|g\.Name_exact)\.test\(name\)\) \{\s*throw new DOMException\(/);
		assert.match(source, /case ENTITY_REFERENCE_NODE:\s*if \(requireWellFormed && !(?:tagNamePattern|g\.Name_exact)\.test\(n\.nodeName\)\) \{\s*throw new DOMException\([\s\S]*?(?:INVALID_STATE_ERR|DOMExceptionName\.InvalidStateError)/);
	});

test("current source-security history remains immutable without a runnable malformed lane", () => {
	assert.equal(sha256(historicalBytes(securityBaseline, "scripts/tests/source-security-regression.test.cjs")), "87f34d6316f0ab47258ab30fb170b396cdac2a0a872ac9bebced61726da76cba");
	assert.equal(fs.existsSync(path.join(__dirname, "source-security-historical-malformed.cjs")), false);
	const wrapper = fs.readFileSync(path.join(__dirname, "test-source-security.sh"), "utf8");
	assert.match(wrapper, /node --test "\$ROOT\/scripts\/tests\/source-security-regression\.test\.cjs"/);
	assert.match(wrapper, /bash "\$ROOT\/scripts\/tests\/test-image-size-metro\.sh"/);
	assert.doesNotMatch(wrapper, /node --test[^\n]*source-security-historical/);
});

test("current image-size obligations stay outside generic fixture structure checks", () => {
	const structure = fs.readFileSync(path.join(__dirname, "test-ci-structure.sh"), "utf8");
	assert.doesNotMatch(structure, /image-size|ignoreUntil|REMOVE 2026-12-12/);
	const receipt = JSON.parse(fs.readFileSync(path.join(root, "security/dependency-change-image-size-20261208.json")));
	assert.ok(Object.keys(receipt.sourceBindings).length > 0, "SOURCE-BINDINGS-EMPTY");
	for (const file of ["scripts/tests/test-supply-chain-ratchet.sh", "scripts/tests/test-ci-structure.sh", "scripts/tests/source-security-regression.test.cjs", "scripts/tests/test-source-security.sh"])
		assert.ok(receipt.sourceBindings[file], `SOURCE-BINDING-MISSING:${file}`);
	for (const [file, digest] of Object.entries(receipt.sourceBindings))
		assert.equal(sha256(historicalBytes("7d189d7c0d1328e8cb7b8c4335af84032b701e60", file)), digest, `HISTORICAL-SOURCE-BINDING-DRIFT:${file}`);
	const dec09 = JSON.parse(fs.readFileSync(path.join(root, "security/dependency-change-dependency-high-dec09.json")));
	assert.equal(dec09.baseCommit, "7d189d7c0d1328e8cb7b8c4335af84032b701e60");
	const build26 = JSON.parse(fs.readFileSync(path.join(root, "security/dependency-change-build26.json")));
	assert.equal(build26.baseCommit, "cb663161a8aa6235f7458dab3abe4cfa4d94cd9b");
	for (const [file, digest] of Object.entries(dec09.sourceBindings))
		assert.equal(sha256(historicalBytes(build26.baseCommit, file)), digest, `DEC09-SOURCE-BINDING-DRIFT:${file}`);
	const current = JSON.parse(fs.readFileSync(path.join(root, bmad7Receipt)));
	assert.equal(current.baseCommit, bmad7Base);
	for (const [file, digest] of Object.entries(build26.sourceBindings))
		assert.equal(sha256(historicalBytes(bmad7Base, file)), digest, `BUILD26-SOURCE-BINDING-DRIFT:${file}`);
	// The expected census is independent of the candidate receipt.
	const requiredBindings = [
		"AGENTS.md",
		"apps/mobile/THIRD_PARTY_NOTICES.md",
		"apps/mobile/app.json",
		"apps/mobile/app/settings-matrices-part17.render.test.tsx",
		"apps/mobile/package.json",
		"apps/mobile/src/legal/third-party-notices.generated.ts",
		"apps/mobile/src/navigation/wiring-config.test.ts",
		"apps/mobile/src/navigation/wiring-lockfile.test.ts",
		"apps/mobile/src/navigation/wiring-zod-promotion.test.ts",
		"apps/mobile/with-android-dependency-constraints.js",
		"docs/ci-cd.md",
		"osv-scanner.toml",
		"package.json",
		"packages/validation/package.json",
		"patches/decode-uri-component-0.5.1.patch",
		"patches/jest-reporters-29.7.0.patch",
		"patches/jest-runtime-29.7.0.patch",
		"patches/metro-0.84.4.patch",
		"pnpm-lock.yaml",
		"pnpm-workspace.yaml",
		"scripts/dev/generate-mobile-third-party-notices.mjs",
		"scripts/dev/sync-mobile-third-party-notices-module.mjs",
		"scripts/tests/bmad7-graph.test.mjs",
		"scripts/tests/build26-compatibility.test.mjs",
		"scripts/tests/build26-graph.test.mjs",
		"scripts/tests/dependency-high-dec09-data.test.mjs",
		"scripts/tests/dependency-high-dec09-evidence.test.mjs",
		"scripts/tests/dependency-high-dec09-graph.test.mjs",
		"scripts/tests/image-size-metro-compatibility.test.cjs",
		"scripts/tests/lib/dependency-high-dec09-context.mjs",
		"scripts/tests/lib/dependency-high-dec09-suite.mjs",
		"scripts/tests/source-security-regression.test.cjs",
		"scripts/tests/test-ci-structure.sh",
		"scripts/tests/test-dependency-high-dec09.sh",
		"scripts/tests/test-image-size-metro.sh",
		"scripts/tests/test-source-security.sh",
		"scripts/tests/test-supply-chain-ratchet.sh",
		"security/AGENTS.md",
		"security/dependency-change-build26.json",
		"security/dependency-change-dependency-high-dec09.json",
		"security/project015.openvex.json",
	];
	const checkBindings = bindings =>
		assert.deepEqual(Object.keys(bindings).sort(), requiredBindings, "CURRENT-SOURCE-BINDING-CENSUS");
	checkBindings(current.sourceBindings);
	const partial = { ...current.sourceBindings };
	delete partial["scripts/tests/test-dependency-high-dec09.sh"];
	assert.throws(() => checkBindings(partial), /CURRENT-SOURCE-BINDING-CENSUS/);
	for (const [file, digest] of Object.entries(current.sourceBindings))
		assert.equal(sha256(fs.readFileSync(path.join(root, file))), digest, `CURRENT-SOURCE-BINDING-DRIFT:${file}`);
});

// Preserve the baseline's two benign handler/public-API checks on the current parser.
test("current ICNS preserves valid single and multiple entries", () => {
	const directory = find("image-size@2.0.3", "image-size");
	const { ICNS } = require(path.join(directory, "dist/cjs/types/icns.js"));
	const { imageSize } = require(directory);
	const single = Buffer.from("69636e73000000106963703400000008", "hex");
	assert.deepEqual(ICNS.calculate(single), { height: 16, width: 16 });
	const multi = Buffer.from("69636e730000001869637034000000086963703500000008", "hex");
	const result = ICNS.calculate(multi);
	assert.equal(result.images.length, 2);
	assert.equal(result.images[1].width, 32);
	assert.equal(imageSize(single).width, 16);
});
test("current JXL preserves valid dimensions through handler and public API", () => {
	const directory = find("image-size@2.0.3", "image-size");
	const { JXL } = require(path.join(directory, "dist/cjs/types/jxl.js"));
	const { imageSize } = require(directory);
	const box = "000000106a786c7080000000ff0a0100";
	assert.deepEqual(JXL.calculate(Buffer.from(box, "hex")), { width: 8, height: 8 });
	const header = "0000000c4a584c200d0a870a00000014667479706a786c20000000006a786c20";
	const result = imageSize(Buffer.from(header + box, "hex"));
	assert.equal(result.width, 8);
	assert.equal(result.height, 8);
	assert.equal(result.type, "jxl");
});

// Current exact declared-source checks; installation and supply-chain completion are separate.
test("current OpenVEX binds the exact declared graph and preserves historical provenance", () => {
 const receipt = JSON.parse(fs.readFileSync(path.join(root, bmad7Receipt)));
 const imageReceipt = JSON.parse(fs.readFileSync(path.join(root, "security/dependency-change-image-size-20261208.json")));
 const vex = JSON.parse(fs.readFileSync(path.join(root, "security/project015.openvex.json")));
 const prior = JSON.parse(historicalBytes(imageReceipt.baseCommit, "security/project015.openvex.json"));
 const previous = JSON.parse(historicalBytes(receipt.baseCommit, "security/project015.openvex.json"));
 const evidence = vex["x-project015-evidence"];
 assert.ok(vex.version > prior.version);
 assert.equal(vex.version, receipt.openVexVersion);
 assert.equal(vex.timestamp, receipt.recordedAt);
 assert.ok(Date.parse(vex.timestamp) > Date.parse(prior.timestamp));
 assert.equal(sha256(fs.readFileSync(path.join(root, evidence.lockPath))), evidence.lockSha256);
 assert.equal(evidence.lockSha256, receipt.candidateLockSha256);
 assert.equal(sha256(fs.readFileSync(path.join(root, evidence.policyPath))), receipt.candidatePolicySha256);
 assert.equal(evidence.policySha256, receipt.candidatePolicySha256);
 assert.equal(evidence.receiptPath, bmad7Receipt);
 assert.deepEqual(vex.statements, previous.statements);
 assert.deepEqual(evidence.historicalProvenance, previous["x-project015-evidence"].historicalProvenance);
 assert.ok(vex.version > previous.version);
 assert.ok(Date.parse(vex.timestamp) > Date.parse(previous.timestamp));
 assert.equal(sha256(fs.readFileSync(path.join(root, evidence.requesterPatchPath))), evidence.requesterPatchSha256);
 assert.deepEqual(evidence.historicalProvenance.statements, prior.statements);
 assert.deepEqual(evidence.historicalProvenance.evidence, prior["x-project015-evidence"]);
 assert.deepEqual(vex.statements.map(s => s.vulnerability.name).sort(), ["GHSA-5p2g-fcmc-qvqq", "GHSA-w3rx-r6r6-pgpr"]);
 for (const statement of vex.statements) {
  assert.equal(statement.status, "fixed");
  assert.deepEqual(statement.products, [{"@id": "pkg:npm/image-size@2.0.3"}]);
  const official = imageReceipt.officialAdvisoryEvidence.advisories.find(a => a.id === statement.vulnerability.name);
  assert.ok(official.ranges.some(r => r.firstFixedVersion === "2.0.3" && r.candidateAffected === false));
 }
 assert.deepEqual(evidence.qualification, imageReceipt.qualification);
 assert.deepEqual(evidence.qualification, previous["x-project015-evidence"].qualification);
});

test("current js-yaml lines preserve ordinary reads from installed callers", () => {
 const policy = fs.readFileSync(path.join(root, "pnpm-workspace.yaml"), "utf8");
 assert.match(policy, /"js-yaml@>=3\.0\.0 <3\.15\.2": 3\.15\.2/);
 assert.match(policy, /"js-yaml@>=4\.0\.0 <4\.3\.2": 4\.3\.2/);
 for (const directory of [yaml3, yaml4])
  assert.deepEqual(require(directory).load("safe:\n  value: retained\n"), {safe: {value: "retained"}});
 for (const [prefix, parent, expected] of [
  ["@istanbuljs+load-nyc-config@1.1.0", "@istanbuljs/load-nyc-config", yaml3],
  ["@expo+xcpretty@4.4.4", "@expo/xcpretty", yaml4],
 ]) {
  const caller = createRequire(path.join(find(prefix, parent), "package.json"));
  assert.equal(caller("js-yaml"), require(expected));
  assert.deepEqual(caller("js-yaml").load("tooling: intact\n"), {tooling: "intact"});
 }
});

for (const version of ["0.8.15", "0.9.12"])
 test(`current xmldom ${version} preserves complete ordinary XML`, () => {
  const {DOMImplementation, DOMParser, XMLSerializer} = require(find("@xmldom+xmldom@" + version, "@xmldom/xmldom"));
  const doc = new DOMImplementation().createDocument(null, "root", null);
  const serializer = new XMLSerializer();
  const ref = doc.createEntityReference("valid");
  const serialized = version.startsWith("0.8.") ? serializer.serializeToString(ref, false, undefined, {requireWellFormed: true}) : serializer.serializeToString(ref, {requireWellFormed: true});
  assert.equal(serialized, "&valid;");
  const parsed = new DOMParser().parseFromString('<root><item value="a&amp;b"/></root>', "application/xml");
  assert.equal(parsed.getElementsByTagName("item")[0].getAttribute("value"), "a&b");
  assert.match(serializer.serializeToString(parsed), /a&amp;b/);
 });

test("the historical dependency-change receipt binds its exact candidate graph and policy bytes", () => {
	const evidence = JSON.parse(
		fs.readFileSync(path.join(root, "security/dependency-change-story4-1-wave6.json"), "utf8"),
	);
	assert.match(evidence.candidateCommit, /^[0-9a-f]{40}$/);
	const digest = (file) => {
		const result = spawnSync("git", ["show", `${evidence.candidateCommit}:${file}`], { cwd: root });
		assert.equal(result.status, 0, `historical evidence bytes unavailable: ${file}`);
		return createHash("sha256").update(result.stdout).digest("hex");
	};
	assert.equal(digest("pnpm-lock.yaml"), evidence.candidateLockSha256);
	assert.equal(digest("pnpm-workspace.yaml"), evidence.candidatePolicySha256);
	assert.deepEqual(evidence.advisoriesClosed, ["GHSA-2883-xcg3-v3hh", "GHSA-8cw4-87c7-c6xx"]);
	assert.equal(evidence.importersUnchanged, true);
	const installed = fs.readdirSync(store).join("\n");
	const lock = fs.readFileSync(path.join(root, "pnpm-lock.yaml"), "utf8");
	const historical = require(yaml4).load(historicalBytes(evidence.candidateCommit, "pnpm-lock.yaml").toString());
	for (const packageId of evidence.added) {
		assert.ok(historical.packages[packageId], `HISTORICAL-FIX-MISSING:${packageId}`);
		if (packageId === "csv-parse@7.0.2") {
			assert.doesNotMatch(lock, /^  csv-parse@/m);
			assert.ok(JSON.parse(fs.readFileSync(path.join(root, bmad7Receipt))).retiredPackages.includes(packageId));
			continue;
		}
		assert.match(
			installed,
			new RegExp(`^${packageId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:_|\\(|$)`, "m"),
		);
	}
	for (const packageId of evidence.removed)
		assert.doesNotMatch(
			lock,
			new RegExp(`^  ${packageId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}:`, "m"),
		);
});

test("the PR691 reconciliation receipt binds its exact graph and unchanged policy", () => {
	const evidence = JSON.parse(
		fs.readFileSync(path.join(root, "security/dependency-change-pr691-reconciled.json"), "utf8"),
	);
	assert.equal(evidence.baseCommit, "7d48f7336318d14fa2c7fb662f9cd5614a5eb2f5");
	assert.equal(evidence.originCommit, "1f42c6c194cb18058541bbb80933209a916c40a5");
	assert.match(evidence.candidateCommit, /^[0-9a-f]{40}$/);
	const historicalDigest = (file) => {
		const result = spawnSync("git", ["show", `${evidence.candidateCommit}:${file}`], { cwd: root });
		assert.equal(result.status, 0, `historical evidence bytes unavailable: ${file}`);
		return createHash("sha256").update(result.stdout).digest("hex");
	};
	assert.equal(historicalDigest("pnpm-lock.yaml"), evidence.candidateLockSha256);
	assert.equal(historicalDigest("pnpm-workspace.yaml"), evidence.candidatePolicySha256);
	assert.equal(evidence.candidatePolicySha256, evidence.basePolicySha256);
	assert.equal(evidence.minimumReleaseAgeMinutes, 10080);
	assert.equal(evidence.minimumReleaseAgeExclusions, 0);
});

test("the maintenance receipt binds its historical graph and matching React DOM policy", () => {
	const evidence = JSON.parse(
		fs.readFileSync(
			path.join(root, "security/dependency-change-maintenance-20261015.json"),
			"utf8",
		),
	);
	const digest = (file) => {
		const result = spawnSync("git", ["show", `${evidence.candidateCommit}:${file}`], { cwd: root });
		assert.equal(result.status, 0);
		return createHash("sha256").update(result.stdout).digest("hex");
	};
	assert.equal(digest("pnpm-lock.yaml"), evidence.candidateLockSha256);
	assert.equal(digest("pnpm-workspace.yaml"), evidence.candidatePolicySha256);
	const policy = fs.readFileSync(path.join(root, "pnpm-workspace.yaml"), "utf8");
	assert.match(policy, /^  react-dom: 19\.2\.3$/m);
	const mobile = JSON.parse(fs.readFileSync(path.join(root, "apps/mobile/package.json"), "utf8"));
	assert.equal(mobile.dependencies.react, "19.2.3");
	const dom = require(path.join(find("react-dom@19.2.3", "react-dom"), "package.json"));
	assert.equal(dom.version, "19.2.3");
	assert.equal(dom.peerDependencies.react, "^19.2.3");
});

// PR786 is a new lock acceptance decision; historical receipts retain their own bytes.
const repairPath = "security/dependency-change-pr786-20261208.json";
const repairReceipt = () => JSON.parse(fs.readFileSync(path.join(root, repairPath), "utf8"));
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
const historicalBytes = (commit, file) => {
	const result = spawnSync("git", ["show", `${commit}:${file}`], { cwd: root });
	assert.equal(result.status, 0, `historical bytes unavailable: ${file}`);
	return result.stdout;
};

test("PR786 receipt proves exactly two package replacements and the empty-exclusion serialization repair", () => {
	const receipt = repairReceipt();
	const yaml = require(yaml4);
	const lockBytes = historicalBytes("6d9667e9a7750777abe7a83a7f20ebc541f68995", "pnpm-lock.yaml");
	const policyBytes = historicalBytes("6d9667e9a7750777abe7a83a7f20ebc541f68995", "pnpm-workspace.yaml");
	const beforeBytes = historicalBytes(receipt.baseCommit, "pnpm-lock.yaml");
	assert.equal(sha256(beforeBytes), receipt.baseLockSha256);
	assert.equal(sha256(lockBytes), receipt.candidateLockSha256);
	assert.equal(sha256(policyBytes), receipt.candidatePolicySha256);
	assert.equal(
		sha256(historicalBytes(receipt.baseCommit, "pnpm-workspace.yaml")),
		receipt.basePolicySha256,
	);
	const expected = yaml.load(beforeBytes.toString());
	const actual = yaml.load(lockBytes.toString());
	const policy = yaml.load(policyBytes.toString());
	const oldPolicy = yaml.load(
		historicalBytes(receipt.baseCommit, "pnpm-workspace.yaml").toString(),
	);
	for (const [name, oldVersion, version] of [
		["cross-spawn", "7.0.6", "7.1.2"],
		["shell-quote", "1.10.0", "1.12.0"],
	]) {
		const oldId = `${name}@${oldVersion}`;
		const id = `${name}@${version}`;
		const admitted = receipt.packages.find((entry) => entry.name === name);
		assert.equal(admitted.version, version);
		assert.equal(admitted.registrySignatureVerified, true);
		assert.equal(admitted.attestations, null);
		assert.deepEqual(admitted.installHooks, []);
		assert.ok(Date.parse(admitted.verifiedAt) - Date.parse(admitted.published) >= 7 * 86400000);
		expected.overrides[oldId] = version;
		oldPolicy.overrides[oldId] = version;
		expected.packages[id] = expected.packages[oldId];
		delete expected.packages[oldId];
		expected.packages[id].resolution.integrity = admitted.integrity;
		expected.snapshots[id] = expected.snapshots[oldId];
		delete expected.snapshots[oldId];
		let consumers = 0;
		for (const snapshot of Object.values(expected.snapshots)) {
			for (const section of ["dependencies", "optionalDependencies"]) {
				if (snapshot[section]?.[name] === oldVersion) {
					snapshot[section][name] = version;
					consumers++;
				}
			}
		}
		assert.equal(consumers, name === "cross-spawn" ? 4 : 1);
	}
	assert.deepEqual(actual, expected);
	assert.deepEqual(receipt.allowedPolicyDelta, {
		overrides: { "cross-spawn@7.0.6": "7.1.2", "shell-quote@1.10.0": "1.12.0" },
		minimumReleaseAgeExclude: { before: null, after: [] },
	});
	assert.equal(oldPolicy.minimumReleaseAgeExclude, null);
	oldPolicy.minimumReleaseAgeExclude = [];
	assert.deepEqual(policy, oldPolicy);
	assert.equal(policy.minimumReleaseAge, 10080);
	assert.deepEqual(policy.minimumReleaseAgeExclude, []);
	assert.equal(Object.keys(actual.packages).length, receipt.packageCount);
	assert.equal(Object.keys(actual.snapshots).length, receipt.snapshotCount);
});

function historicalReceiptInventory() {
	const baseline = "14bf444c6d337305c9f6825a188db25553ffb72f";
	assert.equal(repairReceipt().baseCommit, baseline, "HISTORICAL-RECEIPT-BASELINE-CHANGED");
	const result = spawnSync("git", ["ls-tree", "--name-only", baseline, "security/"], {
		cwd: root,
		encoding: "utf8",
	});
	assert.equal(result.status, 0, "HISTORICAL-RECEIPT-INVENTORY-UNAVAILABLE");
	const files = result.stdout
		.trim()
		.split("\n")
		.filter((file) => /^security\/dependency-change-[^/]+\.json$/.test(file));
	assert.equal(files.length, 9, "HISTORICAL-RECEIPT-INVENTORY-COUNT");
	return files.map((file) => ({ file, digest: sha256(historicalBytes(baseline, file)) }));
}

function assertHistoricalReceipts(directory, inventory) {
	const expected = new Set(inventory.map(({ file }) => path.basename(file)));
	for (const file of fs.readdirSync(path.join(directory, "security"))) {
		if (!file.startsWith("dependency-change-") || file === path.basename(repairPath) || file === "dependency-change-image-size-20261208.json" || file === "dependency-change-dependency-high-dec09.json" || file === "dependency-change-build26.json" || file === path.basename(bmad7Receipt)) continue;
		assert.ok(expected.has(file), `HISTORICAL-RECEIPT-UNEXPECTED:security/${file}`);
	}
	for (const { file, digest } of inventory) {
		const current = path.join(directory, file);
		assert.ok(fs.existsSync(current), `HISTORICAL-RECEIPT-MISSING:${file}`);
		assert.equal(sha256(fs.readFileSync(current)), digest, `HISTORICAL-RECEIPT-CHANGED:${file}`);
	}
}

test("PR786 keeps historical security receipts and all OpenVEX statements exact", () => {
	const receipt = repairReceipt();
	assertHistoricalReceipts(root, historicalReceiptInventory());
	const oldVex = JSON.parse(
		historicalBytes(receipt.baseCommit, "security/project015.openvex.json"),
	);
	const vex = JSON.parse(historicalBytes("6d9667e9a7750777abe7a83a7f20ebc541f68995", "security/project015.openvex.json"));
	assert.equal(sha256(fs.readFileSync(path.join(root, repairPath))), sha256(historicalBytes("6d9667e9a7750777abe7a83a7f20ebc541f68995", repairPath)));
	assert.deepEqual(vex.statements, oldVex.statements);
	assert.equal(vex.version, oldVex.version + 1);
	assert.ok(Date.parse(vex.timestamp) > Date.parse(oldVex.timestamp));
	assert.equal(vex.timestamp, receipt.recordedAt);
});

test("PR786 historical foreground-child edge is retired with glob 11", () => {
	const base = "cb663161a8aa6235f7458dab3abe4cfa4d94cd9b";
	const before = require(yaml4).load(historicalBytes(base, "pnpm-lock.yaml").toString());
	const current = require(yaml4).load(fs.readFileSync(path.join(root, "pnpm-lock.yaml"), "utf8"));
	const id = "foreground-child@3.3.1";
	assert.equal(before.snapshots["glob@11.1.0"].dependencies["foreground-child"], "3.3.1");
	assert.equal(before.snapshots[id].dependencies["cross-spawn"], "7.1.2");
	assert.equal(Object.hasOwn(current.packages, id), false);
	assert.equal(Object.hasOwn(current.snapshots, id), false);
	assert.equal(Object.values(current.snapshots).some(s => s.dependencies?.["foreground-child"]), false);
});

const activeConsumers = [
	["@expo+spawn-async@1.8.0", "@expo/spawn-async", "cross-spawn", "7.1.2"],
	["@react-native+debugger-shell@0.86.2", "@react-native/debugger-shell", "cross-spawn", "7.1.2"],
	["execa@5.1.1", "execa", "cross-spawn", "7.1.2"],
	["react-devtools-core@6.1.5", "react-devtools-core", "shell-quote", "1.12.0"],
];
for (const [prefix, parent, dependency, version] of activeConsumers) {
	test(`PR786 active ${parent} resolves ${dependency} ${version}`, () => {
		const consumer = createRequire(path.join(find(prefix, parent), "package.json"));
		const installed = consumer(`${dependency}/package.json`);
		assert.equal(installed.version, version);
		const admitted = repairReceipt().packages.find((entry) => entry.name === dependency);
		assert.deepEqual(installed.dependencies ?? {}, admitted.dependencies);
		assert.deepEqual(
			Object.keys(installed.scripts ?? {}).filter((key) =>
				["preinstall", "install", "postinstall"].includes(key),
			),
			admitted.installHooks,
		);
		assert.equal(
			fs.realpathSync(consumer.resolve(dependency)),
			fs.realpathSync(require.resolve(find(`${dependency}@${version}`, dependency))),
		);
		console.log(`active dependency: ${parent} -> ${dependency}@${version}`);
	});
}

const ordinaryArgs = [
	"",
	"plain",
	"two words",
	"single'quote",
	'double"quote',
	"café",
	"path\\with\\spaces",
];
const activeSpawn = () =>
	createRequire(path.join(find("execa@5.1.1", "execa"), "package.json"))("cross-spawn");
test("PR786 cross-spawn preserves ordinary synchronous argument boundaries", () => {
	const result = activeSpawn().sync(
		process.execPath,
		["-e", "process.stdout.write(JSON.stringify(process.argv.slice(1)))", ...ordinaryArgs],
		{ encoding: "utf8", timeout: 5000 },
	);
	assert.ifError(result.error);
	assert.equal(result.status, 0);
	assert.equal(result.stderr, "");
	assert.deepEqual(JSON.parse(result.stdout), ordinaryArgs);
});

test("PR786 cross-spawn preserves ordinary asynchronous argument boundaries", async (t) => {
	const child = activeSpawn()(
		process.execPath,
		["-e", "process.stdout.write(JSON.stringify(process.argv.slice(1)))", ...ordinaryArgs],
		{ timeout: 5000 },
	);
	t.after(async () => {
		if (child.exitCode !== null || child.signalCode !== null) return;
		await new Promise((resolve) => {
			child.once("close", resolve);
			child.kill("SIGKILL");
		});
	});
	let stdout = "";
	let stderr = "";
	child.stdout.setEncoding("utf8").on("data", (data) => {
		stdout += data;
	});
	child.stderr.setEncoding("utf8").on("data", (data) => {
		stderr += data;
	});
	const status = await new Promise((resolve, reject) => {
		child.once("error", reject);
		child.once("close", resolve);
	});
	assert.equal(status, 0);
	assert.equal(stderr, "");
	assert.deepEqual(JSON.parse(stdout), ordinaryArgs);
});

test("PR786 shell-quote round-trips ordinary literal argument values", () => {
	const quote = createRequire(
		path.join(find("react-devtools-core@6.1.5", "react-devtools-core"), "package.json"),
	)("shell-quote");
	assert.deepEqual(quote.parse(quote.quote(ordinaryArgs)), ordinaryArgs);
	assert.deepEqual(quote.parse('tool "two words" plain'), ["tool", "two words", "plain"]);
});

// Consolidated remediation controls are additive; the original 42 names stay intact.
function ownedFixture(t, security = false) {
	const directory = fs.mkdtempSync(path.join(os.tmpdir(), "pr786-remediation-"));
	let cleaned = false;
	const cleanup = () => {
		if (cleaned) return;
		try {
			if (security && fs.existsSync(path.join(directory, "security"))) {
				for (const file of fs.readdirSync(path.join(directory, "security")))
					fs.unlinkSync(path.join(directory, "security", file));
				fs.rmdirSync(path.join(directory, "security"));
			}
			for (const file of fs.readdirSync(directory)) fs.unlinkSync(path.join(directory, file));
			fs.rmdirSync(directory);
			cleaned = true;
		} catch {
			throw new Error("PR786-FIXTURE-CLEANUP-FAILED");
		}
	};
	const handlers = new Map(
		[
			["SIGINT", 130],
			["SIGTERM", 143],
			["SIGHUP", 129],
		].map(([signal, code]) => [
			signal,
			() => {
				try {
					cleanup();
				} catch {
					process.stderr.write("PR786-FIXTURE-CLEANUP-FAILED\n");
					process.exit(1);
				}
				process.exit(code);
			},
		]),
	);
	for (const [signal, handler] of handlers) process.once(signal, handler);
	t.after(() => {
		try {
			cleanup();
		} finally {
			for (const [signal, handler] of handlers) process.removeListener(signal, handler);
		}
		assert.equal(fs.existsSync(directory), false, "PR786-FIXTURE-RESIDUAL");
	});
	if (security) fs.mkdirSync(path.join(directory, "security"));
	return directory;
}

for (const mode of ["missing", "modified"])
	test(`PR786 historical receipt ${mode} negative control uses disposable baseline census`, (t) => {
		const directory = ownedFixture(t, true);
		const inventory = historicalReceiptInventory();
		const named = "security/dependency-change-gate3d.json";
		assert.ok(
			inventory.some(({ file }) => file === named),
			"NAMED-RECEIPT-BASELINE-MISSING",
		);
		for (const { file } of inventory)
			fs.writeFileSync(
				path.join(directory, file),
				historicalBytes(repairReceipt().baseCommit, file),
			);
		assertHistoricalReceipts(directory, inventory);
		if (mode === "missing") fs.unlinkSync(path.join(directory, named));
		else fs.writeFileSync(path.join(directory, named), "fictional changed receipt");
		assert.throws(() => assertHistoricalReceipts(directory, inventory), {
			message: new RegExp(
				`HISTORICAL-RECEIPT-${mode === "missing" ? "MISSING" : "CHANGED"}:security/dependency-change-gate3d\\.json`,
			),
		});
		assertHistoricalReceipts(root, inventory);
	});

const metadataFixture = path.join(__dirname, "source-security-metadata-fixture.py");
const sanitizerPath = path.join(root, "_deck_build/sanitize_metadata.py");
const publisherUrl = pathToFileURL(path.join(root, "_deck_build/publish_deck.mjs")).href;
function syntheticDeck(file, action = "create") {
	const result = spawnSync("python3", [metadataFixture, action, file], { encoding: "utf8" });
	assert.equal(result.status, 0, "SYNTHETIC-DECK-FIXTURE-FAILED");
	assert.equal(result.stdout, "", "SYNTHETIC-DECK-FIXTURE-OUTPUT");
	assert.equal(result.stderr, "", "SYNTHETIC-DECK-FIXTURE-DIAGNOSTIC");
}
function publicationChild(directory, mode, existing = true) {
	const finalPath = path.join(directory, "final.pptx");
	if (existing) fs.writeFileSync(finalPath, "previous safe final");
	const script = String.raw`
 import fs from 'node:fs';
 import cp from 'node:child_process';
 import { syncBuiltinESMExports } from 'node:module';
 const record = (stage, detail = {}) => fs.writeSync(1, JSON.stringify({stage, ...detail}) + '\n');
 const execute = cp.execFileSync;
 const sanitizer = ${JSON.stringify(sanitizerPath)};
 record('child-loaded');
 cp.execFileSync = (command, args, options) => {
  if (args[0] !== sanitizer) return execute(command, args, options);
  const at = args.includes('--verify') ? 'verify' : 'sanitize';
  record(at + '-start');
  try {
   const result = execute(command, args, options);
   record(at + '-complete');
   return result;
  } catch (error) {
   record('fault', {at, code: error.code ?? null, status: error.status ?? null});
   throw error;
  }
 };
 syncBuiltinESMExports();
 const { publishDeck } = await import(${JSON.stringify(publisherUrl)});
 const mode = ${JSON.stringify(mode)};
 try {
  await publishDeck(${JSON.stringify(finalPath)}, async (temporary) => {
   if ((fs.statSync(temporary).mode & 0o777) !== 0o600) throw new Error('PRIVATE-STAGE-MODE');
   if (fs.realpathSync(${JSON.stringify(directory)}) !== fs.realpathSync(new URL('.', 'file://' + temporary).pathname)) throw new Error('STAGE-DIRECTORY');
   record('stage-reserved');
   execute('python3', [${JSON.stringify(metadataFixture)}, mode === 'nonzero' ? 'malformed' : 'create', temporary], {stdio:'ignore'});
   record('export-complete');
   if (mode === 'io') {
    try { fs.writeFileSync(temporary + '/invalid', 'synthetic partial export'); }
    catch (error) { record('fault', {at:'export', code:error.code ?? null, status:null}); throw error; }
   }
   if (mode === 'signal') {
    record('interrupt-requested');
    process.kill(process.pid, 'SIGTERM');
    await new Promise((resolve) => setTimeout(resolve, 10000));
   }
  }, mode === 'launch' ? {python:${JSON.stringify(path.join(directory, "absent-python"))}} : mode === 'verify' ? {python:'/bin/true'} : {});
  record('publication-complete');
 } catch (error) { record('publication-rejected', {code:error.message}); process.exitCode = 1; }
 `;
	const result = spawnSync(process.execPath, ["--input-type=module", "-e", script], {
		encoding: "utf8",
		timeout: 10000,
		env: { PATH: process.env.PATH },
	});
	assert.ifError(result.error);
	assert.equal(result.stderr, "", "DECK-PROOF-SETUP-OR-UNEXPECTED-DIAGNOSTIC");
	assert.notEqual(result.stdout, "", "DECK-PROOF-MISSING-EXECUTED-STAGES");
	// Parse only actual stdout records; a SyntaxError's echoed source is never evidence.
	const events = result.stdout
		.trimEnd()
		.split("\n")
		.map((line) => JSON.parse(line));
	const start = ["child-loaded", "stage-reserved", "export-complete"];
	const expected =
		mode === "success"
			? [
					...start,
					"sanitize-start",
					"sanitize-complete",
					"verify-start",
					"verify-complete",
					"publication-complete",
				]
			: mode === "signal"
				? [...start, "interrupt-requested"]
				: mode === "io"
					? [...start, "fault", "publication-rejected"]
					: mode === "verify"
						? [
								...start,
								"sanitize-start",
								"sanitize-complete",
								"verify-start",
								"fault",
								"publication-rejected",
							]
						: [...start, "sanitize-start", "fault", "publication-rejected"];
	assert.deepEqual(
		events.map(({ stage }) => stage),
		expected,
		`DECK-EXECUTED-STAGE-SEQUENCE:${mode}`,
	);
	if (!["success", "signal"].includes(mode)) {
		assert.deepEqual(
			events.find(({ stage }) => stage === "fault"),
			{
				stage: "fault",
				at: mode === "io" ? "export" : mode === "verify" ? "verify" : "sanitize",
				code: mode === "launch" ? "ENOENT" : mode === "io" ? "ENOTDIR" : null,
				status: ["nonzero", "verify"].includes(mode) ? 1 : null,
			},
			`DECK-INTENDED-FAULT:${mode}`,
		);
		assert.deepEqual(events.at(-1), { stage: "publication-rejected", code: "DECK-PUBLISH-FAILED" });
	}
	assert.equal(
		result.status,
		mode === "success" ? 0 : mode === "signal" ? 143 : 1,
		`DECK-PUBLISH-STATUS:${mode}`,
	);
	assert.equal(
		fs.readdirSync(directory).some((file) => file.startsWith(".deck-")),
		false,
		"DECK-STAGE-RESIDUAL",
	);
	return finalPath;
}

for (const mode of ["launch", "nonzero", "io", "signal", "verify"])
	for (const existing of [false, true])
		test(`PR786 deck ${mode} failure cleans only owned stage; existing final ${existing}`, (t) => {
			const directory = ownedFixture(t);
			fs.writeFileSync(path.join(directory, "unrelated.txt"), "unrelated sentinel");
			const finalPath = publicationChild(directory, mode, existing);
			if (existing)
				assert.equal(
					sha256(fs.readFileSync(finalPath)),
					sha256(Buffer.from("previous safe final")),
				);
			else assert.equal(fs.existsSync(finalPath), false, "UNSAFE-FINAL-PUBLISHED");
			assert.equal(
				fs.readFileSync(path.join(directory, "unrelated.txt"), "utf8"),
				"unrelated sentinel",
			);
		});

test("PR786 deck successful stage publishes verified metadata and preserves synthetic slides notes and generic fields", (t) => {
	const directory = ownedFixture(t);
	const finalPath = publicationChild(directory, "success");
	syntheticDeck(finalPath, "verify");
	const before = sha256(fs.readFileSync(finalPath));
	const verification = spawnSync("python3", [sanitizerPath, "--verify", finalPath], {
		encoding: "utf8",
	});
	assert.equal(verification.status, 0, "DECK-VERIFICATION-FAILED");
	assert.equal(sha256(fs.readFileSync(finalPath)), before, "VERIFY-MUTATED-DECK");
});

test("PR786 metadata verifier refuses unsanitized output and preserves proven generic values byte-exact", (t) => {
	const directory = ownedFixture(t);
	const file = path.join(directory, "synthetic.pptx");
	syntheticDeck(file);
	const before = sha256(fs.readFileSync(file));
	const rejection = spawnSync("python3", [sanitizerPath, "--verify", file], { encoding: "utf8" });
	assert.equal(rejection.status, 1);
	assert.equal(rejection.stdout, "");
	assert.equal(rejection.stderr, "DECK-METADATA-FAILED\n");
	assert.equal(sha256(fs.readFileSync(file)), before);
	syntheticDeck(file, "generic");
	const generic = sha256(fs.readFileSync(file));
	const result = spawnSync("python3", [sanitizerPath, file], { encoding: "utf8" });
	assert.equal(result.status, 0, "GENERIC-METADATA-SANITIZE-FAILED");
	assert.equal(sha256(fs.readFileSync(file)), generic, "GENERIC-METADATA-CHANGED");
});
