// Behavior regressions for the exact patched dependency graph; no network needed.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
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
const yaml5 = find("js-yaml@5.4.2", "js-yaml");
const csvParse = find("csv-parse@7.0.2", "csv-parse");
const bmad = find("bmad-method@6.12.0", "bmad-method");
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
// 2026-10-02 Wave A consolidates the XML parser override onto the 0.9 line: the
// 0.8-range target moves from 0.8.15 to 0.9.12, so only the single 0.9.12 line
// remains installed (the former 0.8 branch is retired).
for (const version of ["0.9.12"])
	test(`xmldom ${version} rejects entity-name injection and preserves valid XML`, () => {
		const module = find("@xmldom+xmldom@" + version, "@xmldom/xmldom");
		const { DOMImplementation, DOMParser, XMLSerializer } = require(module);
		const doc = new DOMImplementation().createDocument(null, "root", null),
			serializer = new XMLSerializer();
		assert.throws(() => doc.createEntityReference("safe; <injected/> &x"));
		const strict = (node) => serializer.serializeToString(node, { requireWellFormed: true });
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

// Version 8 re-baseline (2026-10-02, Wave A remediation): the routine app/library
// dependency upgrade moved the Expo SDK-57 patch line, the React/RN line (aligned to the
// SDK-57 react-native 0.86.3, not the non-aligned 0.87.1), and the root tooling
// (bmad-method 6.10.0 -> 6.12.0 included); the lock sha re-bound and the
// brace-expansion/XMLError override targets advanced. Two resolution-holding overrides
// keep the transitive metro train and the image-size 1.2.1 mitigation exactly as Wave A
// resolved them. The image-size patch hash and every statement are unchanged.
// Version 9 re-baseline (2026-10-02, Wave A remediation wave 2): the React family and
// safe-area were held onto the Expo SDK-57-aligned line (react/react-dom/
// react-test-renderer 19.2.3, @types/react 19.2.18, react-native-safe-area-context 5.8.1)
// via five additional resolution-holding overrides; the lock sha re-bound. Patch hash and
// statements still unchanged.
// Version 8 re-baseline (2026-10-02, post-review remediation): the Wave B
// dependency-maintenance item's sanctioned major-version set changed the lockfile
// (overrides js-yaml 3.15.2/4.3.2 -> 5.4.2 via both retained keys, uuid 11.1.1 ->
// 14.0.2, root @types/node 24.13.6 -> 26.6.2 — the base 8a930f75 already carried
// 24.13.6, zod 3.25.76 -> 4.6.5, and jest/@jest/globals 29.7.0 -> 30.5.2 —
// jest-expo stays 57.0.5 from Wave A). packageManager stays pnpm 11.27.1 exactly
// as the base carried it (no pnpm 12 bump is taken); the lockfile is regenerated by
// corepack pnpm 11.27.1. RNTL 14 is held and the image-size patch/statements are
// unchanged.
// Version 10 re-baseline (2026-10-02, combined landing): Wave B is rebased onto Wave A's
// landing state preserving BOTH waves — the Wave A Expo SDK-57/RN 0.86.3/React-family/
// safe-area alignment and the Wave B js-yaml 5.4.2/uuid 14.0.2/@types/node 26.6.2/
// zod 4.6.5/jest 30.5.2 moves (pnpm 11.27.1 HELD). One combined lockfile sha re-binds
// here; the image-size patch hash and every statement remain unchanged.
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
	assert.equal(vex.version, 10);
	assert.equal(vex.timestamp, "2026-10-02T20:00:00Z");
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

test("the lock installs the fixed js-yaml line and the v5 merge budget stays enforced", () => {
	const policy = fs.readFileSync(path.join(root, "pnpm-workspace.yaml"), "utf8");
	assert.match(policy, /"js-yaml@>=3\.0\.0 <3\.15\.2": 5\.4\.2/);
	assert.match(policy, /"js-yaml@>=4\.0\.0 <4\.3\.2": 5\.4\.2/);
	// js-yaml 5.x's default CORE_SCHEMA no longer processes YAML `<<` merge keys,
	// so the GHSA-2883-xcg3-v3hh merge-key DoS vector is structurally absent
	// unless a caller explicitly opts in via mergeTag. Revalidate BOTH halves:
	// the default never expands `<<`, and the opt-in still enforces the budget.
	const source = "arr: &arr [{}, {}, {}]\ntarget:\n  <<: *arr\n";
	const yaml = require(yaml5);
	assert.deepEqual(yaml.load(source).target, { "<<": [{}, {}, {}] });
	const optInSchema = yaml.CORE_SCHEMA.withTags(yaml.mergeTag, yaml.realMapTag);
	assert.throws(
		() => yaml.load(source, { schema: optInSchema, maxTotalMergeKeys: 2 }),
		/merge keys exceeded maxTotalMergeKeys/,
	);
	assert.deepEqual(yaml.load("safe:\n  value: retained\n"), { safe: { value: "retained" } });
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

// Remediation F6: bind the Wave B receipt to its exact candidate graph/policy
// bytes AND its declared base-commit bytes, so the receipt is no longer an
// unbound advisory. packageManager stays pnpm 11.27.1 exactly as the base
// carried it (no pnpm 12 bump is taken); the candidate lock is the corepack
// pnpm 11.27.1 regeneration.
test("the Wave B dependency-change receipt binds its exact candidate and base graph bytes", () => {
	const evidence = JSON.parse(
		fs.readFileSync(path.join(root, "security/dependency-change-wave-b.json"), "utf8"),
	);
	assert.match(evidence.baseCommit, /^[0-9a-f]{40}$/);
	const digest = (file) =>
		createHash("sha256")
			.update(fs.readFileSync(path.join(root, file)))
			.digest("hex");
	assert.equal(digest("pnpm-lock.yaml"), evidence.candidateLockSha256);
	assert.equal(digest("pnpm-workspace.yaml"), evidence.candidatePolicySha256);
	const baseDigest = (file) => {
		const result = spawnSync("git", ["show", `${evidence.baseCommit}:${file}`], { cwd: root });
		assert.equal(result.status, 0, `base evidence bytes unavailable: ${file}`);
		return createHash("sha256").update(result.stdout).digest("hex");
	};
	assert.equal(baseDigest("pnpm-lock.yaml"), evidence.baseLockSha256);
	assert.equal(baseDigest("pnpm-workspace.yaml"), evidence.basePolicySha256);
	assert.equal(evidence.minimumReleaseAgeMinutes, 10080);
	assert.equal(evidence.minimumReleaseAgeExclusions, 0);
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
	// Per the security/AGENTS.md contract, the historical receipt is validated
	// against ITS OWN candidate graph — a later merged graph (Wave B's legitimate
	// js-yaml 5.4.2 supersession) must never be misread as invalidating it.
	const candidateLock = spawnSync("git", ["show", `${evidence.candidateCommit}:pnpm-lock.yaml`], {
		cwd: root,
	}).stdout.toString("utf8");
	assert.ok(candidateLock.length > 0, "historical candidate lock unavailable");
	const escapeId = (packageId) => packageId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
	for (const packageId of evidence.added)
		assert.match(candidateLock, new RegExp(`^  ${escapeId(packageId)}:`, "m"));
	for (const packageId of evidence.removed)
		assert.doesNotMatch(candidateLock, new RegExp(`^  ${escapeId(packageId)}:`, "m"));
});
