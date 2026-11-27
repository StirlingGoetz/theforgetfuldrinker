import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, mkdir, readFile, writeFile, copyFile, rm, access, readdir, symlink, link, stat, utimes } from "node:fs/promises";
import { readFileSync, watch } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { acquireInstallLock, assertUnchanged, loadClosure, publishRuntimePackage, rejectProjectConfig,
  run, toolDirectory, validateAudit, verifyCli, verifyInstalledClosure, verifyRegistry } from "./verify-dependencies.mjs";

const source = await loadClosure();
async function fixture(t, checkout = false) {
  const base = await mkdtemp(join(tmpdir(), "infinite-review-"));
  t.after(() => rm(base, { recursive: true, force: true }));
  const root = join(base, checkout ? "tools/opencode-infinite-header-timeout" : "standalone/adapter");
  await mkdir(root, { recursive: true });
  await Promise.all(["bin", "temp"].map((name) => mkdir(join(root, name))));
  await Promise.all(source.raw.map((raw, index) => writeFile(join(root, index ? "package-lock.json" : "package.json"), raw)));
  return root;
}
const absent = async (path) => assert.rejects(access(path));
test("project .npmrc is rejected including a dangling link", async (t) => {
  const root = await fixture(t);
  await writeFile(join(root, ".npmrc"), "ignore-scripts=false\n");
  await assert.rejects(rejectProjectConfig(root), /adapter-local .npmrc/);
  await rm(join(root, ".npmrc"));
  await symlink(join(root, "absent"), join(root, ".npmrc"));
  await assert.rejects(rejectProjectConfig(root), /adapter-local .npmrc/);
});
test("exclusive installation lock fails before invalidating another install's pointer", async (t) => {
  const root = await fixture(t), release = await acquireInstallLock(root);
  try {
    await writeFile(join(root, "runtime-package.txt"), "owned by first installer");
    await assert.rejects(run("install", root), /already running/);
    assert.equal(await readFile(join(root, "runtime-package.txt"), "utf8"), "owned by first installer");
  } finally { await release(); }
  await absent(join(root, ".install.lock"));
});
for (const name of ["package.json", "package-lock.json"]) {
  test("raw input snapshot rejects even whitespace drift in " + name, async (t) => {
    const root = await fixture(t), snapshot = await loadClosure(root);
    await writeFile(join(root, name), await readFile(join(root, name), "utf8") + "\n");
    await assert.rejects(assertUnchanged(root, snapshot), /changed during verification/);
  });
}
test("input drift immediately before atomic publication leaves no pointer", async (t) => {
  const root = await fixture(t), snapshot = await loadClosure(root);
  await writeFile(join(root, "model.js"), "export { model } from " + JSON.stringify(new URL("./model.js", import.meta.url).href) + ";");
  await assert.rejects(publishRuntimePackage(root, async () => {
    await writeFile(join(root, "package.json"), snapshot.raw[0] + "\n");
    await assertUnchanged(root, snapshot);
  }), /changed during verification/);
  await absent(join(root, "runtime-package.txt"));
  assert.deepEqual((await readdir(root)).filter((name) => name.startsWith(".runtime-package-")), []);
});
async function installedFixture(t) {
  const root = await fixture(t);
  const packages = {};
  for (const row of source.rows) {
    const location = join(root, row.path);
    await mkdir(location, { recursive: true });
    await writeFile(join(location, "package.json"), JSON.stringify({ name: row.name, version: row.version }));
    const { path, name, ...entry } = row;
    packages[path] = entry;
  }
  await writeFile(join(root, "node_modules/.package-lock.json"), JSON.stringify({ lockfileVersion: 3, packages }));
  return root;
}
test("installed closure matches every locked identity and refuses stale hidden lock", async (t) => {
  const root = await installedFixture(t);
  await verifyInstalledClosure(root, source);
  const hiddenPath = join(root, "node_modules/.package-lock.json");
  const hidden = JSON.parse(await readFile(hiddenPath, "utf8"));
  hidden.packages["node_modules/@opencode/ai"].version = "2.1.2";
  await writeFile(hiddenPath, JSON.stringify(hidden));
  await assert.rejects(verifyInstalledClosure(root, source), /Installed lock differs/);
});
test("missing local SDK cannot fall back to an ancestor installation", async (t) => {
  const root = await installedFixture(t);
  await rm(join(root, "node_modules/@opencode/ai"), { recursive: true });
  const ancestor = join(dirname(root), "node_modules/@opencode/ai");
  await mkdir(ancestor, { recursive: true });
  await writeFile(join(ancestor, "package.json"), JSON.stringify({ name: "@opencode/ai", version: "2.3.2" }));
  await assert.rejects(verifyInstalledClosure(root, source), /ENOENT/);
});
test("SDK symlink escaping the local install and wrong installed version are rejected", async (t) => {
  const root = await installedFixture(t), sdk = join(root, "node_modules/@opencode/ai");
  await writeFile(join(sdk, "package.json"), JSON.stringify({ name: "@opencode/ai", version: "2.1.2" }));
  await assert.rejects(verifyInstalledClosure(root, source), /identity differs/);
  await rm(sdk, { recursive: true });
  await symlink(join(toolDirectory, "node_modules/@opencode/ai"), sdk);
  await assert.rejects(verifyInstalledClosure(root, source), /escapes/);
});
test("registry failure aborts pending fetches and prevents further queue work", async () => {
  const rows = Array.from({ length: 12 }, (_, index) => ({ name: "fixture" + index }));
  let started = 0, drained = 0;
  await assert.rejects(verifyRegistry(rows, { fetchMetadata: async (name, signal) => {
    started++;
    if (name === "fixture0") throw new Error("fixture registry failed");
    await new Promise((resolve) => signal.addEventListener("abort", resolve, { once: true }));
    drained++;
    signal.throwIfAborted();
  } }), /fixture registry failed/);
  assert.equal(started, 6);
  assert.equal(drained, 5);
});
test("audit summary names bounded package/advisory identities without raw diagnostics", () => {
  assert.throws(() => validateAudit({ auditReportVersion: 2,
    vulnerabilities: { "fixture-package": { via: [{ url: "https://github.com/advisories/GHSA-aaaa-bbbb-cccc", title: "do not print this payload" }] } },
    metadata: { vulnerabilities: { total: 1 } } }, 1),
  (error) => /fixture-package.*GHSA-aaaa-bbbb-cccc/.test(error.message) && !/payload/.test(error.message));
  assert.throws(() => validateAudit({}, 2), /execution failed/);
});
test("CLI readiness requires the exact installed native version", async (t) => {
  const root = await fixture(t), command = join(root, "bin/opencode");
  for (const [output, expected] of [["opencode v2.3.2", true], ["opencode v2.1.4", false], ["unparseable", false]]) {
    await writeFile(command, "#!" + process.execPath + "\nconsole.log(" + JSON.stringify(output) + ");\n", { mode: 0o755 });
    if (expected) await verifyCli(undefined, command);
    else await assert.rejects(verifyCli(undefined, command), /requalify/);
  }
});

// Run the real helper in a private process. Substitute only the registry and npm
// boundaries; its locking, snapshot, signal handling and cleanup remain unchanged.
async function subprocessFixture(t, behavior, root) {
  root ??= await fixture(t);
  await copyFile(new URL("./verify-dependencies.mjs", import.meta.url), join(root, "verify-dependencies.mjs"));
  const preload = join(root, "preload.mjs");
  await writeFile(preload, `import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";
const root = ${JSON.stringify(root)};
if (${JSON.stringify(behavior)} === "late-interrupt") {
  const rename = fs.promises.rename;
  fs.promises.rename = async (...args) => {
    const result = await rename(...args);
    if (args[1].endsWith("/runtime-package.txt")) {
      process.kill(process.pid, "SIGTERM");
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    return result;
  };
  syncBuiltinESMExports();
}
const lock = JSON.parse(fs.readFileSync(root + "/package-lock.json", "utf8"));
const metadata = {};
for (const [path, row] of Object.entries(lock.packages)) {
  if (!path) continue;
  const name = path.slice(path.lastIndexOf("node_modules/") + 13);
  metadata[name] ??= {time:{}, versions:{}};
  metadata[name].time[row.version] = "2020-01-01T00:00:00Z";
  metadata[name].versions[row.version] = {...row, name, dist:{integrity:row.integrity,tarball:row.resolved}};
}
globalThis.fetch = async (url) => {
  if (!url.startsWith("https://registry.npmjs.org/")) throw Error("unexpected endpoint");
  const value = metadata[decodeURIComponent(url.slice("https://registry.npmjs.org/".length))];
  if (${JSON.stringify(behavior)} === "registry-drift") fs.appendFileSync(root+"/package.json"," ");
  return new Response(JSON.stringify(value), {status:200});
};
`);
  await writeFile(join(root, "model.js"), "export { model } from " + JSON.stringify(new URL("./model.js", import.meta.url).href) + ";");
  await writeFile(join(root, "bin/opencode"), "#!" + process.execPath + "\nconsole.log(\"opencode v2.3.2\");\n", { mode: 0o755 });
  const fake = join(root, "bin/npm");
  await writeFile(fake, "#!" + process.execPath + "\n" + `import fs from "node:fs";
const root=${JSON.stringify(root)}, mode=${JSON.stringify(behavior)};
fs.writeFileSync(root+"/npm.pid", String(process.pid));
if (mode==="hang") {
  process.on("SIGTERM",()=>{});
  setInterval(()=>{},1000);
} else {
  const command=process.argv[2];
  if ((mode==="late-interrupt" || mode==="complete") && command==="ci") {
    const lock=JSON.parse(fs.readFileSync(root+"/package-lock.json","utf8")), packages={};
    for (const [path, row] of Object.entries(lock.packages)) {
      if (!path) continue;
      const name=path.slice(path.lastIndexOf("node_modules/")+13);
      fs.mkdirSync(root+"/"+path,{recursive:true});
      fs.writeFileSync(root+"/"+path+"/package.json",JSON.stringify({name,version:row.version}));
      packages[path]=row;
    }
    fs.writeFileSync(root+"/node_modules/.package-lock.json",JSON.stringify({lockfileVersion:3,packages}));
  }
  fs.appendFileSync(root+"/npm.calls",command+"\\n");
  if ((mode==="audit-drift"&&command==="audit") || (mode==="ci-drift"&&command==="ci"))
    fs.appendFileSync(root+"/package-lock.json"," ");
  console.log(JSON.stringify({auditReportVersion:2,vulnerabilities:{},metadata:{vulnerabilities:{total:0}}}));
}
`, { mode: 0o755 });
  const child = spawn(process.execPath, ["--import", preload, join(root, "verify-dependencies.mjs"), "install"], {
    env: { ...process.env, PATH: join(root, "bin") + ":" + process.env.PATH, TMPDIR: join(root, "temp") },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let output = "";
  child.stdout.on("data", (chunk) => { output += chunk; });
  child.stderr.on("data", (chunk) => { output += chunk; });
  const completion = once(child, "close");
  const deadline = setTimeout(() => child.kill("SIGTERM"), 10_000);
  t.after(async () => {
    clearTimeout(deadline);
    if (child.exitCode === null && child.signalCode === null) { child.kill("SIGTERM"); await completion; }
  });
  return { root, child, completion, output: () => output };
}
async function waitForFile(path) {
  const end = Date.now() + 5000;
  while (Date.now() < end) {
    try { return await readFile(path, "utf8"); } catch (error) { if (error.code !== "ENOENT") throw error; }
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  throw new Error("Fixture did not start");
}
for (const signal of ["SIGTERM", "SIGINT"]) {
  test(signal + " reaps the exact npm child and cleans lock/cache/pointer", { timeout: 15000 }, async (t) => {
    const { root, child, completion } = await subprocessFixture(t, "hang");
    const pid = Number(await waitForFile(join(root, "npm.pid")));
    child.kill(signal);
    const [status] = await completion;
    assert.equal(status, signal === "SIGTERM" ? 143 : 130);
    assert.throws(() => process.kill(pid, 0), { code: "ESRCH" });
    await absent(join(root, ".install.lock"));
    await absent(join(root, "runtime-package.txt"));
    assert.deepEqual(await readdir(join(root, "temp")), []);
  });
}
for (const phase of ["registry-drift", "audit-drift", "ci-drift"]) {
  test("real setup rejects " + phase + " before pointer publication", { timeout: 15000 }, async (t) => {
    const { root, completion, output } = await subprocessFixture(t, phase);
    assert.equal((await completion)[0], 1);
    assert.match(output(), /changed during verification/);
    await absent(join(root, ".install.lock"));
    await absent(join(root, "runtime-package.txt"));
    assert.deepEqual(await readdir(join(root, "temp")), []);
    if (phase === "registry-drift") await absent(join(root, "npm.pid"));
    if (phase === "audit-drift") assert.equal(await readFile(join(root, "npm.calls"), "utf8"), "audit\n");
  });
}

test("SIGTERM immediately after atomic publication removes pointer before lock release", { timeout: 15000 }, async (t) => {
  const { root, completion, output } = await subprocessFixture(t, "late-interrupt");
  assert.equal((await completion)[0], 143, output());
  assert.doesNotMatch(output(), /install and local factory initialization complete/);
  await absent(join(root, "runtime-package.txt"));
  await absent(join(root, ".install.lock"));
  assert.deepEqual(await readdir(join(root, "temp")), []);
  assert.deepEqual((await readdir(root)).filter((name) => name.startsWith(".runtime-package-")), []);
});

async function checkoutFixture(t) {
  const root = await fixture(t, true);
  const checkout = dirname(dirname(root));
  const config = join(checkout, ".opencode/opencode.json");
  await mkdir(dirname(config));
  await copyFile(new URL("../../.opencode/opencode.json", import.meta.url), config);
  await utimes(config, 1, 1);
  return { root, config };
}

test("every successful install refreshes the owning config with the pointer already visible", async (t) => {
  const { root, config } = await checkoutFixture(t);
  const original = await readFile(config);
  const inode = (await stat(config)).ino;
  const expected = pathToFileURL(join(root, "model.js")).href + "\n";
  for (let install = 0; install < 2; install++) {
    const watcher = watch(config);
    try {
      // Read the pointer at the first real file event, before either awaiting install or running it again.
      const observed = once(watcher, "change", { signal: AbortSignal.timeout(8000) }).then(() =>
        readFileSync(join(root, "runtime-package.txt"), "utf8"));
      const { completion, output } = await subprocessFixture(t, "complete", root);
      const [[status], atNotification] = await Promise.all([completion, observed]);
      assert.equal(status, 0, output());
      assert.equal(atNotification, expected);
    } finally {
      watcher.close();
    }
    assert.deepEqual(await readFile(config), original);
    assert.equal((await stat(config)).ino, inode);
    assert.notEqual((await stat(config)).mtimeMs, 1000);
  }
  const modified = (await stat(config, { bigint: true })).mtimeNs;
  await run("ready", root);
  assert.equal((await stat(config, { bigint: true })).mtimeNs, modified);
});

for (const kind of ["missing", "symlink", "directory symlink", "hard link", "unrelated config"]) {
  test("install rejects " + kind + " refresh target and releases its lock", async (t) => {
    const { root, config } = await checkoutFixture(t);
    const elsewhere = join(dirname(dirname(root)), "other/opencode.json");
    await mkdir(dirname(elsewhere));
    await copyFile(config, elsewhere);
    await rm(config);
    if (kind === "symlink") await symlink(elsewhere, config);
    if (kind === "directory symlink") {
      await rm(dirname(config), { recursive: true });
      await symlink(dirname(elsewhere), dirname(config));
    }
    if (kind === "hard link") await link(elsewhere, config);
    if (kind === "unrelated config") {
      await writeFile(config, "{}");
      await utimes(config, 1, 1);
    }
    const before = (await stat(elsewhere, { bigint: true })).mtimeNs;
    const { completion, output } = await subprocessFixture(t, "complete", root);
    assert.equal((await completion)[0], 1, output());
    assert.doesNotMatch(output(), /install and local factory initialization complete/);
    await absent(join(root, "runtime-package.txt"));
    await absent(join(root, ".install.lock"));
    assert.equal((await stat(elsewhere, { bigint: true })).mtimeNs, before);
    if (kind === "unrelated config") assert.equal((await stat(config)).mtimeMs, 1000);
  });
}

test("interruption after pointer publication leaves checkout config untouched", async (t) => {
  const { root, config } = await checkoutFixture(t);
  const { completion, output } = await subprocessFixture(t, "late-interrupt", root);
  assert.equal((await completion)[0], 143, output());
  assert.equal((await stat(config)).mtimeMs, 1000);
  await absent(join(root, "runtime-package.txt"));
  await absent(join(root, ".install.lock"));
});

test("standalone install leaves unrelated parent config untouched", async (t) => {
  const root = await fixture(t);
  const sibling = join(dirname(dirname(root)), ".opencode/opencode.json");
  await mkdir(dirname(sibling));
  await writeFile(sibling, "{}");
  await utimes(sibling, 1, 1);
  const { completion, output } = await subprocessFixture(t, "complete", root);
  assert.equal((await completion)[0], 0, output());
  assert.equal((await stat(sibling)).mtimeMs, 1000);
});
