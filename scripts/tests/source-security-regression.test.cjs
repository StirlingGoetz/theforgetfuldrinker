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
const image = find("image-size@1.2.1", "image-size");
const yaml3 = find("js-yaml@3.15.2", "js-yaml");
const yaml4 = find("js-yaml@4.3.2", "js-yaml");
const csvParse = find("csv-parse@7.0.2", "csv-parse");
const bmad = find("bmad-method@6.12.4", "bmad-method");
const requireFromBmad = createRequire(path.join(bmad, "package.json"));
function child(directory, type, hex, publicApi = false) {
	const code = `const p=${JSON.stringify(directory)};try {const data=Buffer.from(${JSON.stringify(hex)},'hex');const m=require(p+${JSON.stringify(publicApi ? "/dist/index.js" : "/dist/types/" + type.toLowerCase() + ".js")}); const v=${publicApi ? "(m.imageSize||m.default||m)(data)" : `m[${JSON.stringify(type)}].calculate(data)`};console.log(JSON.stringify({result:v}));}catch(e){console.log(JSON.stringify({error:e.message,name:e.name}));}`;
	const result = spawnSync(process.execPath, ["--max-old-space-size=256", "-e", code], {
		timeout: 500,
		encoding: "utf8",
		env: { PATH: process.env.PATH },
	});
	if (result.error) return { timeout: result.error.code === "ETIMEDOUT", error: result.error.code };
	assert.equal(result.status, 0, result.stderr);
	return JSON.parse(result.stdout);
}
const icns = (size) => "69636e730000001069637034" + size.toString(16).padStart(8, "0");
const jxlp = (size) => size.toString(16).padStart(8, "0") + "6a786c70";
test("pnpm installs the bound image-size patch", () => {
	const policy = fs.readFileSync(path.join(root, "pnpm-workspace.yaml"), "utf8");
	assert.match(policy, /image-size@1\.2\.1: patches\/image-size-1\.2\.1\.patch/);
	assert.match(image, /image-size@1\.2\.1_patch_hash=/);
	assert.equal(require(path.join(image, "package.json")).version, "1.2.1");
});
for (let size = 0; size < 8; size++)
	test(`ICNS rejects non-progressing entry length ${size}`, () => {
		const result = child(image, "ICNS", icns(size));
		assert.equal(result.timeout, undefined);
		assert.equal(result.error, "Invalid ICNS, invalid image entry length");
	});
test("ICNS rejects truncated header and out-of-file entry", () => {
	assert.equal(
		child(image, "ICNS", "69636e730000001069637034").error,
		"Invalid ICNS, truncated image entry",
	);
	assert.equal(child(image, "ICNS", icns(9)).error, "Invalid ICNS, invalid image entry length");
});
test("ICNS preserves valid single and multiple entries", () => {
	assert.deepEqual(child(image, "ICNS", icns(8)).result, { height: 16, width: 16, type: "icp4" });
	const multi = "69636e730000001869637034000000086963703500000008";
	const result = child(image, "ICNS", multi).result;
	assert.equal(result.images.length, 2);
	assert.equal(result.images[1].width, 32);
	assert.equal(child(image, "ICNS", icns(8), true).result.width, 16);
});
for (let size = 0; size < 8; size++)
	test(`JXLP terminates on short box length ${size}`, () => {
		const result = child(image, "JXL", jxlp(size));
		assert.equal(result.timeout, undefined);
		assert.equal(result.error, "Reached end of input");
	});
test("JXL preserves valid dimensions through handler and public API", () => {
	const box = "000000106a786c7080000000ff0a0100";
	assert.deepEqual(child(image, "JXL", box).result, { width: 8, height: 8 });
	const header = "0000000c4a584c200d0a870a00000014667479706a786c20000000006a786c20";
	const value = child(image, "JXL", header + box, true).result;
	assert.equal(value.width, 8);
	assert.equal(value.height, 8);
	assert.equal(value.type, "jxl");
});
test("HEIF existing guard rejects the malformed meta vector", () => {
	assert.equal(
		child(image, "HEIF", "000000006d6574610000000000000000").error,
		"Invalid HEIF, no size found",
	);
});
test("public JXL rejects the zero-size partial stream", () => {
	const header = "0000000c4a584c200d0a870a00000014667479706a786c20000000006a786c20";
	assert.equal(child(image, "JXL", header + jxlp(0), true).error, "Reached end of input");
});
test("normal JPEG dimensions remain intact", () => {
	const result = child(
		image,
		"JPG",
		"ffd8ffe000104a46494600010100000100010000ffc00011080001000103012200021101031100ffd9",
		true,
	).result;
	assert.equal(result.width, 1);
	assert.equal(result.height, 1);
	assert.equal(result.type, "jpg");
});
test("normal PNG parsing remains intact", () => {
	const png = Buffer.from(
		"iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR4kAAAAASUVORK5CYII=",
		"base64",
	);
	const result = child(image, "PNG", png.toString("hex"), true).result;
	assert.equal(result.width, 1);
	assert.equal(result.height, 1);
	assert.equal(result.type, "png");
});
for (const version of ["0.8.15", "0.9.12"])
	test(`xmldom ${version} rejects entity-name injection and preserves valid XML`, () => {
		const module = find("@xmldom+xmldom@" + version, "@xmldom/xmldom");
		const { DOMImplementation, DOMParser, XMLSerializer } = require(module);
		const doc = new DOMImplementation().createDocument(null, "root", null),
			serializer = new XMLSerializer();
		assert.throws(() => doc.createEntityReference("safe; <injected/> &x"));
		const strict = (node) =>
			version.startsWith("0.8.")
				? serializer.serializeToString(node, false, undefined, { requireWellFormed: true })
				: serializer.serializeToString(node, { requireWellFormed: true });
		const ref = doc.createEntityReference("valid");
		assert.equal(strict(ref), "&valid;");
		ref.nodeName = "safe; <injected/> &x";
		assert.throws(
			() => strict(ref),
			(error) => error.name === "InvalidStateError" || error.code === 11,
		);
		const parsed = new DOMParser().parseFromString(
			'<root><item value="a&amp;b"/></root>',
			"application/xml",
		);
		assert.equal(parsed.getElementsByTagName("item")[0].getAttribute("value"), "a&b");
		assert.match(serializer.serializeToString(parsed), /a&amp;b/);
	});
// Optional fixture is an integrity-verified unpatched registry archive, supplied only
// in isolated security validation. A normal repository run does not require it.
if (process.env.PROJECT016_UNPATCHED_IMAGE_SIZE) {
	const original = process.env.PROJECT016_UNPATCHED_IMAGE_SIZE;
	test("negative control proves the unpatched ICNS and JXLP hangs", () => {
		assert.equal(child(original, "ICNS", icns(0)).timeout, true);
		assert.equal(child(original, "JXL", jxlp(0)).timeout, true);
	});
}

// Version 6 re-baseline (2026-09-22): story 7.5's sanctioned dependency wave
// changed the lockfile (the SDK-57-aligned expo-document-picker@57.0.2 direct
// add — the OS document-picker restore path, exact pin from expo@57.0.12's
// bundledNativeModules resolution, registry-only, release age 11 days — plus
// the zod@3.25.76 importer addition for the restore envelope validation, which
// resolves to the version already in the graph); the image-size patch and every
// statement are unchanged.
// Version 11 binds the narrow Project017 PR691 reconciliation: Biome/Turbo/Zod
// change; all mitigation statements, patches and existing security overrides stay intact.
// Version 12 binds the four maintenance updates and React DOM compatibility pin.
// Version 14 binds the user-requested native-branding dependency addition; the
// image-size mitigation statements and every existing parser patch stay unchanged.
// Version 15 binds only three existing mobile importer references; statements unchanged.
// Version 16 binds PR786's two narrow dependency replacements; statements unchanged.
test("OpenVEX applies only to its exact patch and dependency lock", () => {
	const vex = JSON.parse(
		fs.readFileSync(path.join(root, "security/project015.openvex.json"), "utf8"),
	);
	const evidence = vex["x-project015-evidence"];
	const inheritedStatementTimestamp = "2026-09-05T05:24:45.099597+00:00";
	const digest = (file) =>
		createHash("sha256")
			.update(fs.readFileSync(path.join(root, file)))
			.digest("hex");
	assert.equal(vex.version, 16);
	assert.equal(vex.timestamp, repairReceipt().recordedAt);
	assert.ok(Date.parse(vex.timestamp) > Date.parse(inheritedStatementTimestamp));
	assert.equal(digest(evidence.patchPath), evidence.patchSha256);
	assert.equal(digest(evidence.lockPath), evidence.lockSha256);
	assert.deepEqual(vex.statements.map((s) => s.vulnerability.name).sort(), [
		"GHSA-5p2g-fcmc-qvqq",
		"GHSA-w3rx-r6r6-pgpr",
	]);
	for (const statement of vex.statements) {
		assert.equal(statement.timestamp, inheritedStatementTimestamp);
		assert.equal(statement.status, "not_affected");
		assert.equal(statement.justification, "inline_mitigations_already_exist");
		assert.deepEqual(statement.products, [{ "@id": "pkg:npm/image-size@1.2.1" }]);
	}
});

test("the lock installs both fixed js-yaml lines and enforces empty-merge budgets", () => {
	const policy = fs.readFileSync(path.join(root, "pnpm-workspace.yaml"), "utf8");
	assert.match(policy, /"js-yaml@>=3\.0\.0 <3\.15\.2": 3\.15\.2/);
	assert.match(policy, /"js-yaml@>=4\.0\.0 <4\.3\.2": 4\.3\.2/);
	const source = "arr: &arr [{}, {}, {}]\ntarget:\n  <<: *arr\n";
	for (const directory of [yaml3, yaml4]) {
		const yaml = require(directory);
		assert.throws(
			() => yaml.load(source, { maxTotalMergeKeys: 2 }),
			/merge keys exceeded maxTotalMergeKeys/,
		);
		assert.deepEqual(yaml.load("safe:\n  value: retained\n"), { safe: { value: "retained" } });
	}
	assert.deepEqual(requireFromBmad("js-yaml").load("tooling: intact\n"), { tooling: "intact" });
});

test("csv-parse fixes duplicate __proto__ columns without breaking BMAD CSV reads", () => {
	const policy = fs.readFileSync(path.join(root, "pnpm-workspace.yaml"), "utf8");
	assert.match(policy, /"csv-parse@>=6\.0\.0 <7\.0\.2": 7\.0\.2/);
	const direct = require(path.join(csvParse, "dist/cjs/sync.cjs"));
	const { parse } = requireFromBmad("csv-parse/sync");
	assert.equal(parse, direct.parse);
	const [record] = parse("__proto__,__proto__\na,b\n", {
		columns: true,
		group_columns_by_name: true,
	});
	assert.equal(Object.getPrototypeOf(record), Object.prototype);
	assert.deepEqual(Object.getOwnPropertyDescriptor(record, "__proto__").value, ["a", "b"]);
	assert.deepEqual(
		parse("name,path\nagent,skills/agent.md\n", { columns: true, skip_empty_lines: true }),
		[{ name: "agent", path: "skills/agent.md" }],
	);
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
	for (const packageId of evidence.added)
		assert.match(
			installed,
			new RegExp(`^${packageId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:_|\\(|$)`, "m"),
		);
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
	const lockBytes = fs.readFileSync(path.join(root, "pnpm-lock.yaml"));
	const policyBytes = fs.readFileSync(path.join(root, "pnpm-workspace.yaml"));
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
		if (!file.startsWith("dependency-change-") || file === path.basename(repairPath)) continue;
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
	const vex = JSON.parse(fs.readFileSync(path.join(root, "security/project015.openvex.json")));
	assert.deepEqual(vex.statements, oldVex.statements);
	assert.equal(vex.version, oldVex.version + 1);
	assert.ok(Date.parse(vex.timestamp) > Date.parse(oldVex.timestamp));
	assert.equal(vex.timestamp, receipt.recordedAt);
});

const activeConsumers = [
	["@expo+spawn-async@1.8.0", "@expo/spawn-async", "cross-spawn", "7.1.2"],
	["@react-native+debugger-shell@0.86.2", "@react-native/debugger-shell", "cross-spawn", "7.1.2"],
	["execa@5.1.1", "execa", "cross-spawn", "7.1.2"],
	["foreground-child@3.3.1", "foreground-child", "cross-spawn", "7.1.2"],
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
