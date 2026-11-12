import assert from "node:assert/strict";
import { resolve, dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const relative = "tools/opencode-infinite-header-timeout";
const args = process.argv.slice(2);
const selftest = args[0] === "--selftest";
const plant = args[0] === "--plant" && args[1] === "bad-lock";
const defaultRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const root = selftest || plant ? defaultRoot : resolve(args[0] ?? defaultRoot);
let checked = 0;
try {
  assert.ok(args.length <= (plant ? 2 : 1), "Unexpected gate arguments");
  assert.ok(!args[0]?.startsWith("--") || selftest || plant, "Unknown gate mode");
  const directory = join(root, relative);
  const helper = await import(pathToFileURL(join(directory, "verify-dependencies.mjs")).href);
  const { manifest, lock, rows } = await helper.loadClosure(directory);
  if (plant) {
    const bad = structuredClone(lock);
    Object.values(bad.packages).find(row => row.integrity).integrity = "invalid";
    helper.validateLock(manifest, bad);
    throw new Error("Planted invalid lock unexpectedly passed");
  }
  if (selftest) {
    const rejects = (change) => {
      const bad = structuredClone(lock);
      change(bad);
      assert.throws(() => helper.validateLock(manifest, bad));
      checked++;
    };
    helper.validateLock(manifest, lock); checked++;
    rejects(bad => { Object.values(bad.packages).find(row => row.integrity).integrity = "invalid"; });
    rejects(bad => { delete bad.packages["node_modules/@opencode/ai"]; });
    rejects(bad => { bad.packages["node_modules/unowned"] = { ...bad.packages["node_modules/@opencode/ai"] }; });
    const now = Date.parse("2026-11-12T00:00:00Z");
    const metadata = name => {
      const versions = {}, time = {};
      for (const row of rows.filter(row => row.name === name)) {
        versions[row.version] = { ...row, dist: { integrity: row.integrity, tarball: row.resolved } };
        time[row.version] = "2026-10-01T00:00:00Z";
      }
      return { versions, time };
    };
    await helper.verifyRegistry(rows, { now, fetchMetadata: async name => metadata(name) }); checked++;
    await assert.rejects(helper.verifyRegistry(rows, { now, fetchMetadata: async name => {
      const result = metadata(name);
      for (const version of Object.keys(result.time)) delete result.time[version];
      return result;
    }})); checked++;
    helper.validateAudit({ auditReportVersion: 2, vulnerabilities: {}, metadata: { vulnerabilities: { total: 0 } } }, 0); checked++;
    assert.throws(() => helper.validateAudit({ auditReportVersion: 2, vulnerabilities: {}, metadata: { vulnerabilities: { total: 1 } } }, 0)); checked++;
    console.log("infinite-header-dependencies selftest checked=" + checked);
  } else {
    await helper.run("age", directory);
    await helper.run("audit", directory);
    checked = rows.length;
    console.log("infinite-header-dependencies checked=" + checked);
  }
} catch (error) {
  console.error("VIOLATION: " + relative + "/package-lock.json: " + error.message);
  process.exitCode = 1;
}
