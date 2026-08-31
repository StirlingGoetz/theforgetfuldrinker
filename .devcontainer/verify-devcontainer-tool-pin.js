#!/usr/bin/env node

const fs = require("node:fs");
const crypto = require("node:crypto");

const EXPECTED_ELIGIBILITY_AT = "2026-09-05T00:21:52.405Z";
const DURABLE_REVIEW_RE = /^https:\/\/github\.com\/StirlingGoetz\/theforgetfuldrinker\/pull\/\d+#issuecomment-\d+$/;
const MAX_CLOCK_SKEW_MS = 5 * 60 * 1000;

const EXACT_VERSION_RE = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;
const PACKAGE_NAME_RE =
  /^(?:@[a-z0-9][a-z0-9._~-]*\/[a-z0-9][a-z0-9._~-]*|[a-z0-9][a-z0-9._~-]*)$/i;

function fail(message) {
  console.error(`ERROR: ${message}`);
  process.exit(1);
}

const [manifestFile, lockFile, workspaceFile, exceptionFile, spec] = process.argv.slice(2);
if (!manifestFile || !lockFile || !workspaceFile || !exceptionFile || !spec) {
  fail("usage: verify-devcontainer-tool-pin.js <manifest> <lock> <workspace-policy> <exception-record> <package>@<exact-version>");
}

const splitAt = spec.lastIndexOf("@");
const name = spec.slice(0, splitAt);
const version = spec.slice(splitAt + 1);
if (!PACKAGE_NAME_RE.test(name) || !EXACT_VERSION_RE.test(version)) {
  fail("tool spec must contain one exact npm package/version");
}

let manifest;
let exceptionDocument;
try {
  manifest = JSON.parse(fs.readFileSync(manifestFile, "utf8"));
  exceptionDocument = JSON.parse(fs.readFileSync(exceptionFile, "utf8"));
} catch (error) {
  fail(`tool manifest or exception record is unavailable or invalid JSON: ${error.message}`);
}

const exceptionMatches = (exceptionDocument.exceptions ?? []).filter((entry) => entry.package === name && entry.version === version);
if (exceptionMatches.length !== 1) fail("authoritative exception record must contain exactly one matching entry");
const exception = exceptionMatches[0];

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
if (exception.authorizationMode !== "solo-maintainer") fail("authoritative exception authorization mode drifted");
if (exception.provenance?.status !== "verified") fail("authoritative exception provenance is not verified");
if (exception.registryIntegrity?.integrity !== policy.rootIntegrity) fail("authoritative exception root integrity drifted");
if (exception.expiresAt !== policy.normalEligibilityAt) fail("authoritative exception expiry drifted");
if (policy.normalEligibilityAt !== EXPECTED_ELIGIBILITY_AT) fail("normal eligibility timestamp drifted");
const eligibilityAt = Date.parse(policy.normalEligibilityAt);
const now = Date.now();
if (!Number.isFinite(eligibilityAt)) fail("normal eligibility timestamp is invalid");
if (now >= eligibilityAt) fail("release-age exception and native lifecycle authorization have expired");
if (!DURABLE_REVIEW_RE.test(policy.authorization?.reference ?? "")) fail("durable pre-resolution authorization is missing");
if (policy.authorization.reference !== exception.soloMaintainerAuthorization?.authorizationReference || policy.authorization.authorizedAt !== exception.soloMaintainerAuthorization?.authorizedAt) fail("embedded pre-resolution authorization differs from the authoritative exception");
const authorizedAt = Date.parse(policy.authorization?.authorizedAt);
if (!Number.isFinite(authorizedAt)) fail("pre-resolution authorization timestamp is invalid");
if (policy.lockReview?.conclusion !== "approved") fail("resolved lock is not approved");
if (!DURABLE_REVIEW_RE.test(policy.lockReview?.reference ?? "")) {
  fail("durable resolved-lock review reference is missing");
}
if (policy.lockReview.reference === policy.authorization.reference) fail("pre-resolution and lock-review references must be distinct");
if (policy.lockReview.reference !== exception.soloMaintainerAuthorization?.lockReview?.reviewReference || policy.lockReview.reviewedAt !== exception.soloMaintainerAuthorization?.lockReview?.reviewedAt || policy.lockReview.conclusion !== exception.soloMaintainerAuthorization?.lockReview?.conclusion) fail("embedded lock review differs from the authoritative exception");
const reviewedAt = Date.parse(policy.lockReview?.reviewedAt);
if (!Number.isFinite(reviewedAt)) fail("resolved-lock review timestamp is invalid");
if (authorizedAt >= reviewedAt) fail("lock review must occur after pre-resolution authorization");
if (reviewedAt > now + MAX_CLOCK_SKEW_MS) fail("resolved-lock review timestamp is in the future");
if (reviewedAt >= eligibilityAt) fail("resolved-lock review must precede normal eligibility");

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
const exceptionClosure = [...(exception.transitiveDelta?.added ?? [])].sort();
if (JSON.stringify(closure) !== JSON.stringify(exceptionClosure)) fail("isolated package closure differs from the authoritative exception");
if (exception.soloMaintainerAuthorization?.lockReview?.lockSha256 !== lockSha256) fail("authoritative lock-review digest drifted");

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
  const exceptionNativeMatches = (exception.transitiveInstallScripts ?? []).filter((entry) => entry.package === nativeName && entry.version === native.version);
  if (exceptionNativeMatches.length !== 1) fail(`authoritative native authorization is missing or ambiguous: ${nativeName}`);
  const exceptionNative = exceptionNativeMatches[0];
  if (!EXACT_VERSION_RE.test(native.version)) fail(`native version is not exact: ${nativeName}`);
  if (integrityFor(`${nativeName}@${native.version}`) !== native.integrity) {
    fail(`reviewed native integrity drifted: ${nativeName}@${native.version}`);
  }
  if (!DURABLE_REVIEW_RE.test(native.authorizationReference ?? "")) fail(`native authorization reference is invalid: ${nativeName}`);
  if (native.authorizationReference !== policy.authorization.reference) fail(`native authorization reference drifted: ${nativeName}`);
  if (native.authorizedAt !== policy.authorization.authorizedAt) fail(`native authorization timestamp drifted: ${nativeName}`);
  if (native.expiresAt !== policy.normalEligibilityAt) fail(`native authorization expiry drifted: ${nativeName}`);
  if (native.authorizationReference !== exceptionNative.authorizationReference || native.authorizedAt !== exceptionNative.authorizedAt || native.expiresAt !== exceptionNative.expiresAt) fail(`embedded native authorization differs from the authoritative exception: ${nativeName}`);
  const nativeAuthorizedAt = Date.parse(native.authorizedAt);
  const nativeExpiresAt = Date.parse(native.expiresAt);
  if (!Number.isFinite(nativeAuthorizedAt) || !Number.isFinite(nativeExpiresAt) || nativeAuthorizedAt >= nativeExpiresAt || now >= nativeExpiresAt) fail(`native authorization is invalid or expired: ${nativeName}`);
}

console.log(`PASS: ${spec}, approved lock, 225-tuple closure, and exact native allowlist`);
