#!/usr/bin/env node

const fs = require("node:fs");

const EXACT_VERSION_RE = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;
const PACKAGE_NAME_RE =
  /^(?:@[a-z0-9][a-z0-9._~-]*\/[a-z0-9][a-z0-9._~-]*|[a-z0-9][a-z0-9._~-]*)$/i;

function fail(message) {
  console.error(`ERROR: ${message}`);
  process.exit(1);
}

const [manifestFile, spec] = process.argv.slice(2);
if (!manifestFile || !spec) {
  fail("usage: verify-devcontainer-tool-pin.js <manifest> <package>@<exact-version>");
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
for (const field of ["devDependencies", "peerDependencies", "optionalDependencies"]) {
  if (manifest[field] && Object.hasOwn(manifest[field], name)) {
    fail(`${name} must appear only in dependencies`);
  }
}

console.log(`PASS: isolated devcontainer tool manifest pins ${spec}`);
