import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("Infinite preserves all five native reasoning variants through the local factory", async () => {
  const config = JSON.parse(await readFile(new URL("../../.opencode/opencode.json", import.meta.url), "utf8"));
  const target = config.providers.synthetic.models["infinite:small:vision"];
  const efforts = ["none", "low", "high", "xhigh", "max"];
  assert.equal(target.package, "{file:../tools/opencode-infinite-header-timeout/runtime-package.txt}");
  assert.equal(target.body.stream, true);
  assert.deepEqual(target.variants.map(({ id, settings, body }) => ({ id, settings, body })),
    efforts.map(id => ({ id, settings: { reasoningEffort: id }, body: { reasoning_effort: id } })));
});
