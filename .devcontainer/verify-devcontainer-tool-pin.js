#!/usr/bin/env node

const fs = require("node:fs");
const crypto = require("node:crypto");

const EXACT_VERSION_RE = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;
const PACKAGE_NAME_RE =
  /^(?:@[a-z0-9][a-z0-9._~-]*\/[a-z0-9][a-z0-9._~-]*|[a-z0-9][a-z0-9._~-]*)$/i;

function fail(message) {
  console.error(`ERROR: ${message}`);
  process.exit(1);
}

const [manifestFile, lockFile, workspaceFile, spec] = process.argv.slice(2);
if (!manifestFile || !lockFile || !workspaceFile || !spec) {
  fail("usage: verify-devcontainer-tool-pin.js <manifest> <lock> <workspace-policy> <package>@<exact-version>");
}

const splitAt = spec.lastIndexOf("@");
const name = spec.slice(0, splitAt);
const version = spec.slice(splitAt + 1);
if (!PACKAGE_NAME_RE.test(name) || !EXACT_VERSION_RE.test(version)) {
  fail("tool spec must contain one exact npm package/version");
}

let manifest;
try {
  manifest = JSON.parse(fs.readFileSync(manifestFile, "utf8"));
} catch (error) {
  fail(`tool manifest is unavailable or invalid JSON: ${error.message}`);
}

if (manifest?.private !== true) fail("tool manifest must be private");
if (!manifest.dependencies || !Object.hasOwn(manifest.dependencies, name)) {
  fail(`tool manifest must declare ${name} in dependencies`);
}
if (manifest.dependencies[name] !== version) {
  fail(`tool manifest must pin ${name} exactly to ${version}`);
}
if (Object.keys(manifest.dependencies).length !== 1) {
  fail("tool manifest must contain exactly one direct dependency");
}
for (const field of ["devDependencies", "peerDependencies", "optionalDependencies"]) {
  if (manifest[field] && Object.keys(manifest[field]).length !== 0) fail(`${field} must be empty`);
}

const policy = manifest.forgetfuldrinkerPolicy;
if (!policy || policy.reviewedRoot !== spec) fail("reviewed root policy mismatch");
if (!/^https:\/\//.test(policy.provenanceReference ?? "")) fail("reviewed provenance reference is missing");
if (policy.sourceCommit !== "ea2983afbbcd5ad6ee2e7db80c2a9270ff4964a9") fail("reviewed source commit mismatch");
const exception = policy.releaseAgeException;
if (!exception || exception.expiresAt !== policy.normalEligibilityAt) fail("exact release-age exception expiry mismatch");
if (exception.baselineUnchanged !== true || exception.persistentMinimumReleaseAgeExcludeAdded !== false) fail("release-age baseline contract mismatch");
if (!String(exception.scope ?? "").includes(spec)) fail("release-age exception scope mismatch");

let lock;
let workspace;
try {
  lock = fs.readFileSync(lockFile, "utf8");
  workspace = fs.readFileSync(workspaceFile, "utf8");
} catch (error) {
  fail(`lock or workspace policy is unavailable: ${error.message}`);
}
const lockSha256 = crypto.createHash("sha256").update(lock).digest("hex");
if (lockSha256 !== policy.lockSha256) fail("isolated lock SHA-256 differs from the approved digest");
if (!/^minimumReleaseAge: 10080$/m.test(workspace)) fail("isolated seven-day baseline is missing");
if (/^minimumReleaseAgeExclude:/m.test(workspace)) fail("persistent release-age exclusion is forbidden");
const allowBlock = workspace.match(/^allowBuilds:\n((?:  [^\n]+\n?)*)/m)?.[1] ?? "";
const allowedBuilds = [...allowBlock.matchAll(/^  ([^:\s]+): true$/gm)].map((match) => match[1]).sort();

const nativePolicy = policy.authorizedNativePackages;
if (!nativePolicy || typeof nativePolicy !== "object") fail("authorized native-package policy is missing");
const nativeNames = Object.keys(nativePolicy).sort();
if (nativeNames.join(",") !== "msgpackr-extract,node-pty") fail("authorized native-package set drifted");
const onlyBuilt = [...(manifest.onlyBuiltDependencies ?? [])].sort();
if (onlyBuilt.join(",") !== nativeNames.join(",")) fail("manifest native-build allowlist drifted");
if (allowedBuilds.join(",") !== nativeNames.join(",")) fail("workspace native-build allowlist drifted");

const packagesBlock = lock.split("\npackages:\n")[1]?.split("\nsnapshots:\n")[0] ?? "";
const packageKeys = [...packagesBlock.matchAll(/^  (?:'([^'\r\n]+)'|([^\s':][^:\r\n]*)):\s*$/gm)].map((match) => match[1] ?? match[2]);
const closure = [...new Set(packageKeys)].sort();
const closureSha256 = crypto.createHash("sha256").update(`${closure.join("\n")}\n`).digest("hex");
if (closure.length !== policy.reviewedClosureCount || closureSha256 !== policy.reviewedClosureSha256) {
  fail("isolated package closure differs from the reviewed tuple set");
}

function integrityFor(key) {
  const lines = packagesBlock.split("\n");
  const index = lines.findIndex((line) => line === `  ${key}:` || line === `  '${key}':`);
  if (index < 0) fail(`reviewed package is absent from lock: ${key}`);
  let end = index + 1;
  while (end < lines.length && !/^  (?:'[^']+'|[^\s':][^:]*):\s*$/.test(lines[end])) end += 1;
  const match = lines.slice(index, end).join("\n").match(/resolution: \{integrity: ([^}]+)\}/);
  if (!match) fail(`reviewed package integrity is absent: ${key}`);
  return match[1];
}

if (integrityFor(spec) !== policy.rootIntegrity) fail("reviewed root integrity drifted");
for (const nativeName of nativeNames) {
  const native = nativePolicy[nativeName];
  if (!EXACT_VERSION_RE.test(native.version)) fail(`native version is not exact: ${nativeName}`);
  if (integrityFor(`${nativeName}@${native.version}`) !== native.integrity) {
    fail(`reviewed native integrity drifted: ${nativeName}@${native.version}`);
  }
}

console.log(`PASS: ${spec}, approved lock, ${closure.length}-tuple closure, expiring exception, and exact native allowlist`);
