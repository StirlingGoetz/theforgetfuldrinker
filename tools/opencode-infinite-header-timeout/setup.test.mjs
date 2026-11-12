import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, readFile, rm, access, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { publishRuntimePackage, verifyRuntimePackage, run } from "./verify-dependencies.mjs";

async function directory(t) {
  const root = await mkdtemp(join(tmpdir(), "infinite-pointer-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const moved = join(root, "relocated checkout with spaces");
  await mkdir(moved);
  await writeFile(join(moved, "package.json"), JSON.stringify({ type: "module" }));
  return moved;
}
test("setup invalidates the prior pointer before even reading dependency inputs", async (t) => {
  const root = await directory(t);
  const pointer = join(root, "runtime-package.txt");
  await writeFile(pointer, "file:///stale/model.js\n");
  await assert.rejects(run("install", root));
  await assert.rejects(access(pointer));
});
test("failed local factory initialization cannot leave a stale pointer", async (t) => {
  const root = await directory(t);
  const pointer = join(root, "runtime-package.txt");
  await writeFile(pointer, "file:///stale/model.js\n");
  await writeFile(join(root, "model.js"), 'export function model() { throw new Error("fixture initialization failed"); }');
  await assert.rejects(publishRuntimePackage(root), /fixture initialization failed/);
  await assert.rejects(access(pointer));
  assert.deepEqual((await readdir(root)).filter((name) => name.startsWith(".runtime-package-")), []);
});
test("successful setup publishes this relocated factory URL with escaped spaces", async (t) => {
  const root = await directory(t);
  const pointer = join(root, "runtime-package.txt");
  await writeFile(join(root, "model.js"), "export { model } from " + JSON.stringify(new URL("./model.js", import.meta.url).href) + ";\n");
  await publishRuntimePackage(root);
  assert.equal(await readFile(pointer, "utf8"), pathToFileURL(join(root, "model.js")).href + "\n");
  assert.match(await readFile(pointer, "utf8"), /%20/);
  await verifyRuntimePackage(root);
  assert.deepEqual((await readdir(root)).filter((name) => name.startsWith(".runtime-package-")), []);
});
test("native config binds only Infinite to the required setup pointer", async () => {
  const config = JSON.parse(await readFile(new URL("../../.opencode/opencode.json", import.meta.url), "utf8"));
  const target = config.providers.synthetic.models["infinite:small:vision"];
  assert.equal(target.package, "{file:../tools/opencode-infinite-header-timeout/runtime-package.txt}");
  assert.equal(target.body.stream, true);
  for (const [providerID, provider] of Object.entries(config.providers)) {
    for (const [id, entry] of Object.entries(provider.models ?? {})) {
      if (providerID === "synthetic" && id === "infinite:small:vision") continue;
      assert.ok(!String(entry.package).includes("opencode-infinite-header-timeout"));
    }
  }
  assert.ok(!(config.plugins ?? []).some((entry) => String(entry).includes("opencode-infinite-header-timeout")));
});

for (const [name, contents] of [["missing", undefined], ["empty", ""], ["foreign", "file:///different-checkout/model.js"]]) {
  test("ready rejects a " + name + " pointer with the setup command", async (t) => {
    const root = await directory(t);
    if (contents !== undefined) await writeFile(join(root, "runtime-package.txt"), contents);
    await assert.rejects(verifyRuntimePackage(root), /verify-dependencies.mjs install/);
  });
}
