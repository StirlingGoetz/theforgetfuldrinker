import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { validateLock, verifyRegistry, validateAudit, satisfies } from "./verify-dependencies.mjs";

const manifest = JSON.parse(await readFile(new URL("./package.json", import.meta.url)));
const lock = JSON.parse(await readFile(new URL("./package-lock.json", import.meta.url)));
const clone = (value) => structuredClone(value);
const rowPath = "node_modules/@opencode/ai";
test("the complete reviewed closure is owned and every edge resolves", () => {
  assert.equal(validateLock(manifest, lock).length, 69);
});
for (const [name, change] of [
  ["missing lock", (_, state) => delete state.packages],
  ["missing transitive", (_, state) => delete state.packages["node_modules/@opencode/schema"]],
  ["orphan package", (_, state) => { state.packages["node_modules/unowned"] = clone(state.packages[rowPath]); }],
  ["missing manifest identity", (state) => { delete state.name; }],
  ["package-name alias", (_, state) => { state.packages[rowPath].name = "other-package"; }],
  ["nonexact direct", (state) => { state.dependencies["@opencode/ai"] = "^2.7.0"; }],
  ["root importer drift", (_, state) => { state.packages[""].dependencies["@opencode/ai"] = "2.1.2"; }],
  ["manifest lifecycle", (state) => { state.scripts = { install: "false" }; }],
  ["custom registry", (_, state) => { state.packages[rowPath].resolved = "https://example.invalid/ai.tgz"; }],
  ["file dependency", (_, state) => { state.packages[rowPath].dependencies["@opencode/schema"] = "file:../schema"; }],
  ["incompatible transitive", (_, state) => { state.packages[rowPath].dependencies["@opencode/schema"] = "^3.0.0"; }],
  ["missing integrity", (_, state) => { delete state.packages[rowPath].integrity; }],
  ["linked package", (_, state) => { state.packages[rowPath].link = true; }],
]) {
  test("rejects " + name, () => {
    const a = clone(manifest), b = clone(lock);
    change(a, b);
    assert.throws(() => validateLock(a, b));
  });
}
test("range checks handle caret zero boundaries and refuse unknown syntax", () => {
  for (const [version, range, expected] of [
    ["2.9.0", "^2.7.0", true], ["2.1.2", "^2.7.0", false],
    ["3.0.0", "^2.7.0", false], ["0.3.4", "^0.3.0", true],
    ["0.4.0", "^0.3.0", false], ["0.0.2", "^0.0.1", false],
    ["4.9.9", "4", true], ["5.0.0", "4", false],
    ["2.7.0", "2.7.0", true], ["2.7.0", "*", false],
  ]) assert.equal(satisfies(version, range), expected);
});
const rows = validateLock(manifest, lock).filter((row) => row.name === "@opencode/ai");
const now = Date.UTC(2026, 10, 12);
function metadata() {
  const row = rows[0];
  return { time: { [row.version]: new Date(now - 604_800_000).toISOString() },
    versions: { [row.version]: { name: row.name, version: row.version,
      dist: { integrity: row.integrity, tarball: row.resolved },
      dependencies: row.dependencies,
    } },
  };
}
test("seven full days and exact official metadata pass", async () => {
  assert.equal(await verifyRegistry(rows, { now, fetchMetadata: async () => metadata() }), 1);
});
for (const [name, change] of [
  ["underage by one millisecond", (value) => { value.time["2.7.0"] = new Date(now - 604_800_000 + 1).toISOString(); }],
  ["missing publication", (value) => { delete value.time; }],
  ["changed integrity", (value) => { value.versions["2.7.0"].dist.integrity += "x"; }],
  ["changed tarball", (value) => { value.versions["2.7.0"].dist.tarball = "https://registry.npmjs.org/other.tgz"; }],
  ["changed graph", (value) => { value.versions["2.7.0"].dependencies = {}; }],
]) {
  test("registry rejects " + name, async () => {
    const value = metadata(); change(value);
    await assert.rejects(verifyRegistry(rows, { now, fetchMetadata: async () => value }));
  });
}
test("registry outage fails closed", async () => {
  await assert.rejects(verifyRegistry(rows, { now, fetchMetadata: async () => { throw new Error("offline"); } }));
});
const cleanAudit = { auditReportVersion: 2, vulnerabilities: {},
  metadata: { vulnerabilities: { info: 0, low: 0, moderate: 0, high: 0, critical: 0, total: 0 } } };
test("audit requires a clean complete result and successful command", () => {
  validateAudit(cleanAudit, 0);
  for (const [value, status] of [
    [cleanAudit, 1], [{}, 0], [{ ...cleanAudit, vulnerabilities: { example: {} } }, 0],
    [{ ...cleanAudit, metadata: { vulnerabilities: { total: 1 } } }, 0],
  ]) assert.throws(() => validateAudit(value, status));
});

test("pre-cutoff approval is bound to exact reviewed OpenCode SDK bytes, source and publication time", async () => {
  const review = JSON.parse(await readFile(new URL("../../.devcontainer/tools/opencode-2.7.0-review.json", import.meta.url)));
  const closure = validateLock(manifest, lock);
  const atReview = Date.parse(review.reviewedAt);
  const eligible = review.adapter.changedArtifacts.filter(({ package: name }) => name.startsWith("@opencode/"));
  assert.deepEqual(eligible.map(entry => entry.package).sort(), ["@opencode/ai", "@opencode/schema"]);
  for (const item of eligible) {
    const row = closure.find(candidate => candidate.name === item.package);
    assert.equal(row.version, item.version);
    assert.equal(row.integrity, item.integrity);
    assert.equal(row.resolved, item.url);
    const check = (input, published = item.published, now = atReview) => verifyRegistry([input], {
      now,
      fetchMetadata: async () => ({
        time: { [input.version]: published },
        versions: { [input.version]: { ...input, dist: { integrity: input.integrity, tarball: input.resolved } } },
      }),
    });
    assert.equal(await check(row), 1);
    await assert.rejects(check(row, item.published, Date.parse(item.published) - 1));
    await assert.rejects(check(row, new Date(Date.parse(item.published) + 1).toISOString()));
    for (const change of [
      { name: "different" }, { version: "2.7.1" }, { integrity: row.integrity + "x" },
      { resolved: "https://registry.npmjs.org/other.tgz" },
    ]) await assert.rejects(check({ ...row, ...change }));
  }
});
