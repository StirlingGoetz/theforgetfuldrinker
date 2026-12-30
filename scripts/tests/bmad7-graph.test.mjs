import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bmad7Base, bmad7Receipt, hash, historical, json, loadYaml, read, yaml } from './lib/dependency-high-dec09-context.mjs';

const removedOverrides = { 'bmad-method@6.12.4>glob': '14.0.6', 'csv-parse@>=6.0.0 <7.0.2': '7.0.2' };
const prior = file => historical(file, bmad7Base);
const priorYaml = file => yaml().load(prior(file).toString());

// Traverse the frozen graph from every importer, including optional edges and
// aliased packages. A package with any surviving peer context must be retained.
function reachable({ importers, snapshots }) {
  const seen = new Set();
  function visit(name, version) {
    if (version.startsWith('link:')) return; // Workspace members are roots.
    const id = Object.hasOwn(snapshots, version) ? version : name + '@' + version;
    if (seen.has(id)) return;
    assert.ok(Object.hasOwn(snapshots, id), 'MISSING-SNAPSHOT:' + id);
    seen.add(id);
    const item = snapshots[id];
    for (const section of [item.dependencies, item.optionalDependencies])
      for (const [child, target] of Object.entries(section ?? {})) visit(child, target);
  }
  for (const importer of Object.values(importers))
    for (const section of [importer.dependencies, importer.devDependencies, importer.optionalDependencies])
      for (const [name, { version }] of Object.entries(section ?? {})) visit(name, version);
  return seen;
}

test('BMAD 7 removes only the v6 installer, its private dependency closure and two unused overrides', () => {
  const receipt = json(bmad7Receipt);
  const manifest = JSON.parse(prior('package.json'));
  assert.equal(manifest.devDependencies['bmad-method'], '6.12.4');
  delete manifest.devDependencies['bmad-method'];
  assert.deepEqual(json('package.json'), manifest);
  assert.equal(hash(prior('package.json')), receipt.baseManifestSha256);
  assert.equal(hash(read('package.json')), receipt.candidateManifestSha256);
  const policy = priorYaml('pnpm-workspace.yaml');
  const lock = priorYaml('pnpm-lock.yaml');
  assert.deepEqual(reachable(lock), new Set(Object.keys(lock.snapshots)));
  assert.deepEqual(receipt.allowedPolicyDelta, { removedOverrides });
  for (const [key, value] of Object.entries(removedOverrides)) {
    assert.equal(policy.overrides[key], value);
    assert.equal(lock.overrides[key], value);
    delete policy.overrides[key];
    delete lock.overrides[key];
  }
  assert.deepEqual(loadYaml('pnpm-workspace.yaml'), policy);
  const tools = lock.importers['.'].devDependencies;
  assert.equal(tools['bmad-method'].specifier, '6.12.4');
  delete tools['bmad-method'];
  const snapshots = reachable(lock);
  const packages = new Set([...snapshots].map(key => key.split('(')[0]));
  const retired = Object.keys(lock.packages).filter(key => !packages.has(key)).sort();
  assert.equal(retired.length, 64);
  assert.deepEqual(retired, receipt.retiredPackages);
  assert.equal(Object.keys(lock.snapshots).length - snapshots.size, 64);
  for (const id of retired) delete lock.packages[id];
  for (const id of Object.keys(lock.snapshots)) if (!snapshots.has(id)) delete lock.snapshots[id];
  assert.equal(packages.size, receipt.packageCount);
  assert.equal(snapshots.size, receipt.snapshotCount);
  assert.deepEqual(loadYaml('pnpm-lock.yaml'), lock, 'BMAD7-UNRELATED-GRAPH-CHANGE');
});
