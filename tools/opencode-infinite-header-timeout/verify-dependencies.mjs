#!/usr/bin/env node
// One isolated npm closure. Never inherits the app audit baseline or age exceptions.
import { readFile, mkdtemp, writeFile, rm, rename, lstat, open, realpath } from "node:fs/promises";
import { closeSync, constants, fstatSync, futimesSync, lstatSync, openSync, readFileSync, realpathSync, rmSync, unlinkSync } from "node:fs";
import { spawn } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";

export const toolDirectory = dirname(fileURLToPath(import.meta.url));
const registry = "https://registry.npmjs.org";
// Owner-approved pre-cutoff use is limited to these signed SDK archives.
// Once a tuple reaches seven days it goes through the ordinary age check.
const earlyReleases = new Map([
  ["@opencode/ai@2.7.0", {
    published: "2026-12-29T07:48:12.367Z",
    integrity: "sha512-gc1qmeMRzZacV/mjqMY0PVpSpoLOFSgWKXPhOasGEWHe8yA3gCV0QWx2Iu16cnYVMMM10/cRWKhtMtJ+2QiOmA==",
    url: "https://registry.npmjs.org/@opencode/ai/-/ai-2.7.0.tgz",
  }],
  ["@opencode/schema@2.7.0", {
    published: "2026-12-29T07:49:34.594Z",
    integrity: "sha512-GOUYZgMkuWpzKYnL0gBIysU15+BESSFr17ATZWtgJKX+LVavOpPK/f9fBoViccJlobP91tb9BQbfShv1dZROZQ==",
    url: "https://registry.npmjs.org/@opencode/schema/-/schema-2.7.0.tgz",
  }],
]);
const exact = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?$/;
const object = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const equal = (a, b) => JSON.stringify(Object.entries(a ?? {}).sort()) === JSON.stringify(Object.entries(b ?? {}).sort());
function requireCondition(condition, message) {
  if (!condition) throw new Error(message);
}

// This closure uses stable exact, caret and major-only ranges. Refuse new
// syntax until reviewed instead of guessing at npm's interpretation.
export function satisfies(version, range) {
  if (!/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(version)) return false;
  const actual = version.split(".").map(BigInt);
  if (/^(0|[1-9]\d*)$/.test(range)) return actual[0] === BigInt(range);
  const match = /^(\^)?((?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*))$/.exec(range);
  if (!match) return false;
  if (!match[1]) return version === match[2];
  const lower = match[2].split(".").map(BigInt);
  const first = lower.findIndex((part) => part !== 0n);
  const boundary = first < 0 ? 2 : first;
  for (let index = 0; index <= boundary; index++) {
    if (actual[index] !== lower[index]) return false;
  }
  for (let index = boundary + 1; index < 3; index++) {
    if (actual[index] !== lower[index]) return actual[index] > lower[index];
  }
  return true;
}

export function validateLock(manifest, lock) {
  requireCondition(object(manifest) && manifest.private === true && manifest.type === "module",
    "Adapter manifest must be private ESM");
  requireCondition(typeof manifest.name === "string" && manifest.name.length > 0 && typeof manifest.version === "string" && exact.test(manifest.version), "Adapter manifest identity is required");
  requireCondition(object(manifest.dependencies) && Object.keys(manifest.dependencies).length > 0,
    "Adapter requires exact runtime dependencies");
  for (const [name, version] of Object.entries(manifest.dependencies)) {
    requireCondition(exact.test(version), "Non-exact dependency: " + name);
  }
  requireCondition(manifest.dependencies["@opencode/ai"] === "2.7.0", "Requalify before changing @opencode/ai 2.7.0");
  for (const field of ["devDependencies", "optionalDependencies", "peerDependencies", "workspaces", "trustedDependencies", "scripts", "resolutions"]) {
    requireCondition(!Object.hasOwn(manifest, field), "Unsupported adapter manifest field: " + field);
  }
  requireCondition(object(manifest.overrides) && equal(manifest.overrides, { "gcp-metadata": "8.1.2" }),
    "Requalify before changing the reviewed gcp-metadata override");
  requireCondition(object(lock) && lock.lockfileVersion === 3 && object(lock.packages),
    "A complete npm v3 package-lock.json is required");
  const root = lock.packages[""];
  requireCondition(object(root) && root.name === manifest.name && root.version === manifest.version &&
    lock.name === manifest.name && lock.version === manifest.version &&
    equal(root.dependencies, manifest.dependencies), "Manifest and lock root differ");
  for (const field of ["devDependencies", "optionalDependencies", "peerDependencies"]) {
    requireCondition(!Object.hasOwn(root, field), "Unsupported lock root field: " + field);
  }

  const rows = new Map();
  for (const [path, entry] of Object.entries(lock.packages)) {
    if (path === "") continue;
    requireCondition(/^(?:node_modules\/(?:@[a-z0-9._-]+\/)?[a-z0-9._-]+\/)*node_modules\/(?:@[a-z0-9._-]+\/)?[a-z0-9._-]+$/.test(path),
      "Unsupported lock package path: " + path);
    const name = path.slice(path.lastIndexOf("node_modules/") + "node_modules/".length);
    requireCondition(object(entry) && (!entry.name || entry.name === name) && exact.test(entry.version) && !entry.link && !entry.inBundle && !entry.hasInstallScript,
      "Unsupported package identity or lifecycle script: " + path);
    requireCondition(typeof entry.integrity === "string" && /^sha512-[A-Za-z0-9+/]{86}==$/.test(entry.integrity),
      "Missing or invalid SHA-512: " + path);
    const url = new URL(entry.resolved);
    requireCondition(url.origin === registry && url.href === entry.resolved && !url.search && !url.hash && !url.username && !url.password,
      "Unsupported package source: " + path);
    rows.set(path, { name, ...entry, path });
  }
  requireCondition(rows.size > 0, "Empty dependency closure");
  function dependencyAt(path, name) {
    let parent = path;
    while (true) {
      const row = rows.get((parent ? parent + "/" : "") + "node_modules/" + name);
      if (row) return row;
      if (!parent) return undefined;
      const index = parent.lastIndexOf("/node_modules/");
      parent = index >= 0 ? parent.slice(0, index) : "";
    }
  }
  const reached = new Set();
  function walk(path, entry) {
    const required = { ...entry.dependencies, ...entry.peerDependencies };
    for (const [name, specifier] of Object.entries({ ...required, ...entry.optionalDependencies })) {
      requireCondition(typeof specifier === "string" && !/^(?:file:|link:|git|https?:|npm:|workspace:)/.test(specifier),
        "Unsupported dependency source: " + name);
      const child = dependencyAt(path, name);
      const optional = Object.hasOwn(entry.optionalDependencies ?? {}, name) || entry.peerDependenciesMeta?.[name]?.optional === true;
      requireCondition(child || optional, "Missing dependency: " + name + " from " + (path || "root"));
      if (!child) continue;
      requireCondition(satisfies(child.version, specifier), "Incompatible or unsupported dependency range: " + name + " " + specifier);
      if (path === "") requireCondition(child.version === specifier, "Direct dependency version differs: " + name);
      if (manifest.overrides[name]) requireCondition(child.version === manifest.overrides[name], "Override mismatch: " + name);
      if (!reached.has(child.path)) {
        reached.add(child.path);
        walk(child.path, child);
      }
    }
  }
  walk("", root);
  requireCondition(reached.size === rows.size, "Unowned package in isolated lock");
  return [...rows.values()];
}

export async function loadClosure(directory = toolDirectory) {
  const raw = await Promise.all(["package.json", "package-lock.json"].map((name) => readFile(join(directory, name), "utf8")));
  const [manifest, lock] = raw.map(JSON.parse);
  return { manifest, lock, raw, rows: validateLock(manifest, lock) };
}
export async function rejectProjectConfig(directory) {
  const config = await lstat(join(directory, ".npmrc")).catch((error) => {
    if (error.code === "ENOENT") return undefined;
    throw error;
  });
  requireCondition(!config, "Remove the adapter-local .npmrc before verification; project npm configuration is unsupported.");
}
export async function assertUnchanged(directory, snapshot, signal) {
  signal?.throwIfAborted();
  await rejectProjectConfig(directory);
  const raw = await Promise.all(["package.json", "package-lock.json"].map((name) => readFile(join(directory, name), "utf8")));
  requireCondition(raw.every((value, index) => value === snapshot.raw[index]), "Adapter manifest or lock changed during verification; rerun setup.");
  signal?.throwIfAborted();
}

export async function verifyRegistry(rows, { fetchMetadata = async (name, signal) => {
  const response = await fetch(registry + "/" + encodeURIComponent(name), {
    signal: AbortSignal.any([signal, AbortSignal.timeout(30_000)]), redirect: "error",
  });
  requireCondition(response.ok, "Official registry unavailable for " + name);
  return response.json();
}, now = Date.now(), signal } = {}) {
  const controller = new AbortController();
  const combined = signal ? AbortSignal.any([signal, controller.signal]) : controller.signal;
  combined.throwIfAborted();
  const names = [...new Set(rows.map((row) => row.name))];
  let cursor = 0, failure;
  await Promise.allSettled(Array.from({ length: Math.min(6, names.length) }, async () => {
    try {
      while (cursor < names.length && !combined.aborted) {
        const name = names[cursor++];
        const metadata = await fetchMetadata(name, combined);
        combined.throwIfAborted();
        for (const row of rows.filter((item) => item.name === name)) {
          const published = Date.parse(metadata.time?.[row.version]);
          const version = metadata.versions?.[row.version];
          const early = earlyReleases.get(name + "@" + row.version);
          const reviewed = early && metadata.time?.[row.version] === early.published &&
            row.integrity === early.integrity && row.resolved === early.url;
          requireCondition(Number.isFinite(published) && published <= now && (now - published >= 604_800_000 || reviewed),
            "Missing publication time or release younger than seven days: " + name + "@" + row.version);
          requireCondition(version?.name === name && version.version === row.version &&
            version.dist?.integrity === row.integrity && version.dist?.tarball === row.resolved,
            "Official registry identity/integrity mismatch: " + name + "@" + row.version);
          for (const field of ["dependencies", "optionalDependencies", "peerDependencies", "peerDependenciesMeta"]) {
            requireCondition(equal(version[field], row[field]), "Registry dependency graph mismatch: " + name + " " + field);
          }
          for (const lifecycle of ["preinstall", "install", "postinstall"]) {
            requireCondition(!version.scripts?.[lifecycle], "Unreviewed lifecycle script: " + name);
          }
        }
      }
    } catch (error) {
      failure ??= error;
      controller.abort(error);
    }
  }));
  if (failure) throw failure;
  combined.throwIfAborted();
  return new Set(rows.map((row) => row.name + "@" + row.version)).size;
}

export function validateAudit(result, status) {
  requireCondition(object(result) && result.auditReportVersion === 2 && object(result.vulnerabilities) &&
    object(result.metadata?.vulnerabilities), "npm audit execution failed: no valid audit report (exit " + status + ").");
  const findings = Object.entries(result.vulnerabilities);
  if (findings.length) {
    const details = findings.slice(0, 10).map(([name, finding]) => {
      const safeName = /^[a-z0-9@/._-]+$/i.test(name) ? name : "package";
      const ids = (Array.isArray(finding.via) ? finding.via : []).flatMap((via) => {
        if (!object(via)) return [];
        const ghsa = String(via.url ?? "").match(/GHSA-[a-z0-9]{4}-[a-z0-9]{4}-[a-z0-9]{4}/i)?.[0];
        return ghsa ? [ghsa] : Number.isSafeInteger(via.source) ? ["npm:" + via.source] : [];
      });
      return safeName + (ids.length ? " (" + [...new Set(ids)].slice(0, 4).join(", ") + ")" : "");
    });
    throw new Error("Isolated npm audit reported vulnerabilities: " + details.join("; ") +
      (findings.length > 10 ? "; additional findings omitted" : ""));
  }
  requireCondition(status === 0, "npm audit execution failed (exit " + status + ").");
  requireCondition(result.metadata.vulnerabilities.total === 0 &&
    Object.values(result.metadata.vulnerabilities).every((count) => count === 0), "Isolated npm audit counts are not clean");
}

const cleanEnvironment = () => Object.fromEntries(["PATH", "HOME", "TMPDIR", "SystemRoot", "TEMP", "TMP"]
  .filter((key) => process.env[key]).map((key) => [key, process.env[key]]));

// Only direct, scriptless commands are launched. Abort waits for this exact child
// to exit before releasing temporary files or the installation lock.
export function execute(command, args, { directory, signal, timeout = 180_000 } = {}) {
  signal?.throwIfAborted();
  return new Promise((resolveResult, reject) => {
    const child = spawn(command, args, { cwd: directory, env: cleanEnvironment(), stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "", bytes = 0, failure, escalation;
    const stop = (error) => {
      failure ??= error;
      if (child.exitCode !== null || child.signalCode !== null) return;
      child.kill("SIGTERM");
      escalation ??= setTimeout(() => child.kill("SIGKILL"), 1000);
    };
    const abort = () => stop(new Error("Command interrupted"));
    const deadline = setTimeout(() => stop(new Error("Command exceeded its deadline")), timeout);
    signal?.addEventListener("abort", abort, { once: true });
    if (signal?.aborted) abort();
    child.stdout.on("data", (data) => {
      bytes += data.length;
      if (bytes > 8 * 1024 * 1024) stop(new Error("Command output exceeded its bound"));
      else stdout += data.toString();
    });
    child.stderr.on("data", () => {}); // Never echo potentially sensitive npm diagnostics.
    child.once("error", () => { failure ??= new Error("Could not execute " + command); });
    child.once("close", (status, childSignal) => {
      clearTimeout(deadline); clearTimeout(escalation);
      signal?.removeEventListener("abort", abort);
      if (failure) reject(failure);
      else if (childSignal) reject(new Error("Command terminated before completion"));
      else resolveResult({ stdout, status });
    });
  });
}

export async function npm(args, directory, signal) {
  await rejectProjectConfig(directory);
  const temporary = await mkdtemp(join(tmpdir(), "infinite-npm-config-"));
  try {
    const config = join(temporary, "npmrc"), globalConfig = join(temporary, "global-npmrc");
    await Promise.all([writeFile(config, ""), writeFile(globalConfig, "")]);
    return await execute("npm", [...args, "--ignore-scripts", "--workspaces=false",
      "--registry=" + registry, "--userconfig=" + config, "--globalconfig=" + globalConfig,
      "--no-fund", "--no-update-notifier", "--cache=" + join(temporary, "cache")], { directory, signal });
  } finally {
    await rm(temporary, { recursive: true, force: true });
  }
}

export async function acquireInstallLock(directory) {
  const path = join(directory, ".install.lock");
  const handle = await open(path, "wx", 0o600).catch((error) => {
    if (error.code === "EEXIST") throw new Error("Adapter setup is already running or left an interrupted .install.lock; inspect the owning process before recovery.");
    throw error;
  });
  const identity = await handle.stat();
  return async (beforeRelease = () => {}) => {
    await handle.close();
    const current = lstatSync(path);
    requireCondition(current.ino === identity.ino && current.dev === identity.dev, "Adapter setup lock ownership changed");
    // No asynchronous gap between final interruption cleanup and releasing ownership.
    beforeRelease();
    unlinkSync(path);
  };
}

export async function verifyInstalledClosure(directory, snapshot) {
  const root = await realpath(directory);
  const hiddenPath = join(root, "node_modules/.package-lock.json");
  requireCondition(await realpath(hiddenPath) === hiddenPath, "Installed dependency lock is not local");
  const hidden = JSON.parse(await readFile(hiddenPath, "utf8"));
  requireCondition(hidden.lockfileVersion === 3 && object(hidden.packages) &&
    Object.keys(hidden.packages).length === snapshot.rows.length, "Installed dependency closure differs; rerun setup.");
  for (const row of snapshot.rows) {
    const installed = hidden.packages[row.path];
    for (const key of ["version", "resolved", "integrity", "dependencies", "optionalDependencies", "peerDependencies", "peerDependenciesMeta"]) {
      requireCondition(JSON.stringify(installed?.[key]) === JSON.stringify(row[key]), "Installed lock differs for " + row.name + "; rerun setup.");
    }
    const packageDirectory = join(root, row.path), manifestPath = join(packageDirectory, "package.json");
    requireCondition(await realpath(packageDirectory) === packageDirectory && await realpath(manifestPath) === manifestPath,
      "Installed dependency escapes the adapter directory: " + row.name);
    const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
    requireCondition(manifest.name === row.name && manifest.version === row.version, "Installed package identity differs: " + row.name);
  }
}

export async function verifyCli(signal, executable = "opencode") {
  let result;
  try { result = await execute(executable, ["--version"], { signal, timeout: 10_000 }); }
  catch { throw new Error("Could not verify installed OpenCode 2.7.0; requalify this adapter before use."); }
  requireCondition(result.status === 0 && result.stdout.trim() === "opencode v2.7.0",
    "OpenCode must be exactly 2.7.0; requalify this adapter before using a different CLI.");
}

async function initializeFactory(directory) {
  const url = pathToFileURL(join(directory, "model.js")).href;
  const factory = await import(url);
  requireCondition(typeof factory.model === "function", "Installed model factory is missing");
  const selected = factory.model("infinite:small:vision", {
    provider: "synthetic", baseURL: "http://127.0.0.1/v1", apiKey: "setup-dummy",
  });
  requireCondition(typeof selected?.api?.transport?.execute === "function", "Installed native factory did not initialize");
  return url;
}
export async function verifyRuntimePackage(directory = toolDirectory) {
  const url = pathToFileURL(join(directory, "model.js")).href;
  const pointer = await readFile(join(directory, "runtime-package.txt"), "utf8").catch(() => undefined);
  const setup = "Run node tools/opencode-infinite-header-timeout/verify-dependencies.mjs install from this checkout.";
  requireCondition(pointer?.trim() === url, "Missing or stale adapter runtime pointer. " + setup);
  try { await initializeFactory(directory); }
  catch { throw new Error("Installed adapter factory could not initialize. " + setup); }
}
export async function publishRuntimePackage(directory = toolDirectory, beforePublish = async () => {}, signal) {
  const pointer = join(directory, "runtime-package.txt");
  await rm(pointer, { force: true });
  const url = await initializeFactory(directory);
  const temporary = await mkdtemp(join(directory, ".runtime-package-"));
  try {
    const candidate = join(temporary, "pointer");
    await writeFile(candidate, url + "\n", { mode: 0o644 });
    await beforePublish();
    signal?.throwIfAborted();
    await rename(candidate, pointer);
    signal?.throwIfAborted();
  } finally {
    await rm(temporary, { recursive: true, force: true });
  }
}

// OpenCode watches the native config, but does not watch its interpolated files.
function refreshCheckoutConfig(directory) {
  const adapter = resolve(directory);
  const checkout = resolve(adapter, "../..");
  if (adapter !== join(checkout, "tools/opencode-infinite-header-timeout")) return; // Standalone helper fixture.
  const config = join(checkout, ".opencode/opencode.json");
  requireCondition(realpathSync(adapter) === adapter && realpathSync(config) === config,
    "OpenCode config refresh requires a checkout-local regular file");
  const fd = openSync(config, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const file = fstatSync(fd);
    const named = lstatSync(config);
    requireCondition(file.isFile() && file.nlink === 1 && file.ino === named.ino && file.dev === named.dev &&
      realpathSync(config) === config, "OpenCode config refresh requires a checkout-local regular file");
    const native = JSON.parse(readFileSync(fd, "utf8"));
    requireCondition(native.providers?.synthetic?.models?.["infinite:small:vision"]?.package ===
      "{file:../tools/opencode-infinite-header-timeout/runtime-package.txt}", "OpenCode config does not reference this adapter");
    futimesSync(fd, file.atimeMs / 1000, Date.now() / 1000);
  } finally {
    closeSync(fd);
  }
}

export async function run(command, directory = toolDirectory, { signal } = {}) {
  requireCondition(["shape", "age", "audit", "install", "ready"].includes(command), "Usage: node verify-dependencies.mjs <shape|age|audit|install|ready>");
  let release, installed = false;
  try {
    signal?.throwIfAborted();
    if (command === "install") {
      release = await acquireInstallLock(directory);
      await rm(join(directory, "runtime-package.txt"), { force: true });
    }
    await rejectProjectConfig(directory);
    const snapshot = await loadClosure(directory);
    const unchanged = () => assertUnchanged(directory, snapshot, signal);
    await unchanged();
    if (command === "age" || command === "install") {
      const count = await verifyRegistry(snapshot.rows, { signal });
      await unchanged();
      console.log("Adapter dependencies: " + count + " registry tuples passed integrity and release-age policy checks.");
    }
    if (command === "audit" || command === "install") {
      const result = await npm(["audit", "--json", "--package-lock-only"], directory, signal);
      let report;
      try { report = JSON.parse(result.stdout); }
      catch { throw new Error("npm audit execution failed: no JSON report (exit " + result.status + ")."); }
      validateAudit(report, result.status);
      await unchanged();
      console.log("Adapter dependencies: isolated npm audit passed with zero vulnerabilities.");
    }
    if (command === "install") {
      await unchanged();
      const result = await npm(["ci", "--no-audit"], directory, signal);
      requireCondition(result.status === 0, "Frozen scriptless npm ci failed (exit " + result.status + ").");
      await unchanged();
      await verifyInstalledClosure(directory, snapshot);
      await verifyCli(signal);
      await publishRuntimePackage(directory, unchanged, signal);
      signal?.throwIfAborted();
      installed = true;
    }
    if (command === "ready") {
      requireCondition(!await lstat(join(directory, ".install.lock")).catch((error) => {
        if (error.code === "ENOENT") return undefined; throw error;
      }), "Adapter setup is in progress; wait for it to finish.");
      try {
        await verifyInstalledClosure(directory, snapshot);
        await verifyCli(signal);
        await verifyRuntimePackage(directory);
        await unchanged();
      } catch (error) {
        throw new Error(error.message + " Run node tools/opencode-infinite-header-timeout/verify-dependencies.mjs install from this checkout before its first gate.");
      }
      console.log("Adapter runtime pointer, installed closure and OpenCode 2.7.0 factory are ready.");
    }
    if (command === "shape") console.log("Adapter dependencies: complete owned npm closure validated.");
  } finally {
    let refreshError;
    if (release) await release(() => {
      if (installed && !signal?.aborted) {
        try { refreshCheckoutConfig(directory); }
        catch (error) { refreshError = error; }
      }
      if (!installed || signal?.aborted || refreshError) rmSync(join(directory, "runtime-package.txt"), { force: true });
    });
    if (refreshError) throw refreshError;
  }
  signal?.throwIfAborted();
  if (command === "install") console.log("Adapter dependencies: frozen scriptless install and local factory initialization complete.");
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const controller = new AbortController();
  const interrupted = (signal) => { process.exitCode = signal === "SIGINT" ? 130 : 143; controller.abort(new Error("Verification interrupted")); };
  const terminate = () => interrupted("SIGTERM"), interrupt = () => interrupted("SIGINT");
  process.on("SIGTERM", terminate); process.on("SIGINT", interrupt);
  try { await run(process.argv[2], toolDirectory, { signal: controller.signal }); }
  catch (error) { console.error("Adapter dependency check failed: " + error.message); process.exitCode ||= 1; }
  finally { process.off("SIGTERM", terminate); process.off("SIGINT", interrupt); }
}
