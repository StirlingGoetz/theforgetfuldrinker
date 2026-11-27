import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { accessSync, constants, createReadStream, readFileSync, realpathSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, relative, resolve } from "node:path";

const [version, selectedShim, output] = process.argv.slice(2);
assert.match(version, /^\d+\.\d+\.\d+$/);
assert.equal(process.platform, "linux");

const reviewFile = "codex-" + version + "-review.json";
const reviewBytes = readFileSync(new URL("./" + reviewFile, import.meta.url));
const admission = JSON.parse(
	readFileSync(new URL("./codex-" + version + "-admission.json", import.meta.url), "utf8"),
);
assert.equal(admission.version, version);
assert.equal(admission.artifactReview.path, reviewFile);
assert.equal(admission.artifactReview.sha256, createHash("sha256").update(reviewBytes).digest("hex"));
const review = JSON.parse(reviewBytes);
assert.equal(review.version, version);

const shim = realpathSync(selectedShim);
accessSync(shim, constants.X_OK);
const shimText = readFileSync(shim, "utf8");
const targets = [...shimText.matchAll(/^# cmd-shim-target=(\/[^\r\n]+)$/gm)];
assert.equal(targets.length, 1, "Expected one absolute pnpm shim target");
const shimTarget = targets[0][1];
const relativeTarget = relative(dirname(shim), shimTarget);
assert.match(relativeTarget, /^\.\.\/global\/v11\/[a-f0-9]{64}\/node_modules\/@openai\/codex\/bin\/codex\.js$/);
// Check the generated pnpm exec paths as well as its informational metadata.
const execLines = shimText.split("\n").map((line) => line.trim()).filter((line) => line.startsWith("exec "));
const linuxArg = ' "$basedir_abs/' + relativeTarget + '" "$@"';
const windowsArg = ' "$basedir_win/' + relativeTarget + '" "$@"';
assert.ok(execLines.some((line) => line.endsWith(linuxArg)), "No Codex launcher in the POSIX shim");
assert.ok(execLines.every((line) => line.endsWith(linuxArg) || line.endsWith(windowsArg)), "pnpm shim target mismatch");

const launcherRoot = realpathSync(resolve(dirname(shimTarget), ".."));
const launcher = join(launcherRoot, "bin/codex.js");
assert.equal(realpathSync(shimTarget), launcher);
const launcherTuple = review.packages.find(
	(tuple) => tuple.name === "@openai/codex" && tuple.version === version && tuple.alias === null,
);
const nativeTuple = review.packages.find(
	(tuple) => tuple.name === "@openai/codex" &&
		tuple.version === version + "-linux-" + process.arch &&
		tuple.os.length === 1 && tuple.os[0] === "linux" &&
		tuple.cpu.length === 1 && tuple.cpu[0] === process.arch,
);
assert.ok(launcherTuple && nativeTuple, "No reviewed Codex tuple for the build architecture");
assert.equal(nativeTuple.alias, "@openai/codex-linux-" + process.arch);

function verifyManifest(manifest, tuple, optionalDependencies) {
	assert.deepEqual([manifest.name, manifest.version], [tuple.name, tuple.version]);
	assert.deepEqual(manifest.os ?? [], tuple.os);
	assert.deepEqual(manifest.cpu ?? [], tuple.cpu);
	assert.deepEqual(manifest.dependencies ?? {}, {});
	assert.deepEqual(manifest.peerDependencies ?? {}, {});
	assert.deepEqual(manifest.scripts ?? {}, {});
	assert.deepEqual(manifest.optionalDependencies ?? {}, optionalDependencies);
}

const launcherManifest = JSON.parse(readFileSync(join(launcherRoot, "package.json"), "utf8"));
const requireFromLauncher = createRequire(launcher);
const nativeManifestPath = realpathSync(requireFromLauncher.resolve(nativeTuple.alias + "/package.json"));
const nativeManifest = JSON.parse(readFileSync(nativeManifestPath, "utf8"));
verifyManifest(launcherManifest, launcherTuple, review.closure.optionalDependencies);
verifyManifest(nativeManifest, nativeTuple, {});

const triples = { x64: "x86_64-unknown-linux-musl", arm64: "aarch64-unknown-linux-musl" };
const target = "vendor/" + triples[process.arch] + "/bin/codex";
const native = join(dirname(nativeManifestPath), target);
assert.equal(realpathSync(native), native);
assert.equal(launcherTuple.archive.launcherOrExecutable.path, "package/bin/codex.js");
assert.equal(nativeTuple.archive.launcherOrExecutable.path, "package/" + target);
accessSync(native, constants.X_OK);

async function verifySha256(path, expected) {
	assert.ok(statSync(path).isFile(), "Expected a regular Codex package file: " + path);
	const digest = createHash("sha256");
	for await (const chunk of createReadStream(path)) digest.update(chunk);
	assert.equal(digest.digest("hex"), expected, "Codex file digest mismatch: " + path);
}

await verifySha256(launcher, launcherTuple.archive.launcherOrExecutable.sha256);
await verifySha256(native, nativeTuple.archive.launcherOrExecutable.sha256);
if (output === "--paths") console.log(JSON.stringify({ executable: native, packageLauncher: launcher }));
else console.log("Reviewed Codex launcher and Linux " + process.arch + " executable: PASS");
