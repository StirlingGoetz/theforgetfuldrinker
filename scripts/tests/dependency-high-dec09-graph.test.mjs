import assert from 'node:assert/strict';
import { test } from 'node:test';
import { appRequire, validationRequire, dependency, requesters, replacements, edges,
  overrides, loadYaml, yaml, historical, json, hash, build26Base } from './lib/dependency-high-dec09-context.mjs';

// Two requesters were retired in build 26. Preserve their prior graph checks
// against the last immutable candidate and exercise their replacements separately.
const prior = file => historical(file, build26Base);
const priorYaml = file => yaml().load(prior(file).toString());
for (const [parent, version, name, target] of edges) {
  if (parent === 'minimatch' || parent === 'glob') {
    test(`A01 AC1 ${parent}@${version} historical edge retired in build 26`, () => {
      const key = `${parent}@${version}`;
      assert.equal(priorYaml('pnpm-lock.yaml').snapshots[key].dependencies[name], target);
      assert.equal(Object.hasOwn(loadYaml('pnpm-lock.yaml').packages, key), false);
    });
    continue;
  }
  test(`A01 AC1 ${parent}@${version} actually resolves ${name}@${target}`, () => {
    for (const caller of requesters(parent, version)) {
      assert.equal(dependency(caller.require, name).version, target, `REQUESTER-VERSION:${parent}>${name}`);
    }
  });
}
for (const [manifest, loader] of [['apps/mobile/package.json', appRequire],
  ['packages/validation/package.json', validationRequire]]) {
  test(`A01 AC1 ${manifest} declares and resolves exact Zod 4.6.6`, () => {
    assert.equal(json(manifest).dependencies.zod, '4.6.6');
    assert.equal(dependency(loader, 'zod').version, '4.6.6');
    const expected = JSON.parse(historical(manifest));
    expected.dependencies.zod = '4.6.6';
    assert.deepEqual(json(manifest), expected, 'UNRELATED-DIRECT-MANIFEST-DRIFT');
    const importer = manifest.slice(0, -'/package.json'.length);
    assert.deepEqual(loadYaml('pnpm-lock.yaml').importers[importer].dependencies.zod,
      { specifier: '4.6.6', version: '4.6.6' });
  });
}

// Normalize ONLY admitted identities and edges, including nested peer labels.
function rename(value, key = '') {
  if (typeof value === 'string') {
    for (const [name, old, next] of replacements) {
      value = value.replaceAll(`${name}@${old}`, `${name}@${next}`);
      if (key === name && (value === old || value.startsWith(`${old}(`))) value = next + value.slice(old.length);
    }
    return value;
  }
  if (Array.isArray(value)) return value.map(v => rename(v));
  if (value && typeof value === 'object') return Object.fromEntries(
    Object.entries(value).map(([k, v]) => [rename(k), rename(v, k)]));
  return value;
}

test('Dec 09 historical A01 AC1 complete semantic lock delta contains only admitted versions, edges and propagated peers', () => {
  const actual = priorYaml('pnpm-lock.yaml');
  assert.ok(actual.packages['node-forge@1.4.4'], 'APPROVED-NODE-FORGE-MISSING');
  const before = yaml().load(historical('pnpm-lock.yaml').toString());
  const expected = rename(before);
  expected.overrides = { ...expected.overrides, ...overrides };
  for (const importer of ['apps/mobile', 'packages/validation']) {
    expected.importers[importer].dependencies.zod = { specifier: '4.6.6', version: '4.6.6' };
  }
  for (const [name, old, next] of replacements) {
    assert.equal(Object.hasOwn(actual.packages, `${name}@${old}`), false, `SUPERSEDED-PACKAGE:${name}`);
    assert.ok(actual.packages[`${name}@${next}`], `TARGET-PACKAGE:${name}`);
    assert.match(actual.packages[`${name}@${next}`].resolution.integrity, /^sha512-/);
    expected.packages[`${name}@${next}`].resolution = actual.packages[`${name}@${next}`].resolution;
    const keys = Object.keys(actual.snapshots).filter(k => k === `${name}@${next}` || k.startsWith(`${name}@${next}(`));
    assert.ok(keys.length > 0, `TARGET-SNAPSHOT:${name}`);
    assert.equal(Object.keys(actual.snapshots).some(k => k === `${name}@${old}` || k.startsWith(`${name}@${old}(`)), false);
  }
  for (const [key, value] of Object.entries(expected.snapshots)) {
    if (key === 'compression@1.8.2' || key.startsWith('compression@1.8.2(')) value.dependencies.destroy = '1.2.0';
  }
  assert.deepEqual(actual, expected, 'UNEXPLAINED-SEMANTIC-LOCK-DELTA');
  const tunnels = Object.entries(actual.snapshots).filter(([k]) => k.startsWith('@expo/ws-tunnel@2.0.0('));
  assert.ok(tunnels.length > 0);
  for (const [key, value] of tunnels) {
    assert.ok(key.includes('(ws@8.23.0)'), 'TUNNEL-PEER-LABEL');
    assert.equal(value.dependencies.ws, '8.23.0', 'TUNNEL-PEER-PROVIDER');
  }
});

test('Dec 09 historical A02 AC2 dependency controls, unrelated policy and both patches remain exact', () => {
  const policy = priorYaml('pnpm-workspace.yaml');
  assert.equal(policy.minimumReleaseAge, 10080);
  assert.deepEqual(policy.minimumReleaseAgeExclude, []);
  assert.match(prior('pnpm-workspace.yaml').toString(), /^minimumReleaseAgeExclude: \[\]$/m);
  assert.deepEqual(policy.allowBuilds, { esbuild: true });
  const expected = yaml().load(historical('pnpm-workspace.yaml').toString());
  // Compare preservation separately from the intentionally pending target pins.
  const unrelated = value => ({ ...value, overrides: Object.fromEntries(
    Object.entries(value.overrides).filter(([key]) => !Object.hasOwn(overrides, key))) });
  assert.deepEqual(unrelated(policy), unrelated(expected), 'UNRELATED-POLICY-DRIFT');
  for (const p of ['patches/metro-0.84.4.patch', 'patches/decode-uri-component-0.5.0.patch']) {
    assert.equal(hash(prior(p)), hash(historical(p)), `PATCH-DRIFT:${p}`);
  }
  const lock = priorYaml('pnpm-lock.yaml');
  assert.deepEqual(lock.patchedDependencies, yaml().load(historical('pnpm-lock.yaml').toString()).patchedDependencies);
  assert.deepEqual(json('package.json').pnpm, JSON.parse(historical('package.json')).pnpm);
  expected.overrides = { ...expected.overrides, ...overrides };
  assert.deepEqual(policy, expected, 'TARGET-POLICY-OVERRIDES-PENDING');
});

test('A02 AC2 Expo CLI joins the exact workspace Zod 4 pin', () => {
  for (const caller of requesters('@expo/cli', '57.0.14')) {
    assert.equal(dependency(caller.require, 'zod').version, '4.6.6');
  }
});

test('Dec 09 historical A02 AC2 minimatch 3/10 and brace 5 retain every baseline caller edge', () => {
  const actual = priorYaml('pnpm-lock.yaml');
  const before = yaml().load(historical('pnpm-lock.yaml').toString());
  // The same requester can still have its old identity during the RED baseline.
  // A01 independently requires its replacement and rejects superseded nodes.
  const snapshots = rename(actual.snapshots);
  let count = 0;
  for (const [key, snapshot] of Object.entries(before.snapshots)) {
    for (const [name, version] of Object.entries(snapshot.dependencies ?? {})) {
      if ((name === 'minimatch' && ['3.1.5', '10.2.5'].includes(version)) ||
          (name === 'brace-expansion' && version === '5.0.12')) {
        assert.equal(snapshots[rename(key)]?.dependencies?.[name], version, `RETAINED-EDGE:${key}>${name}`);
        count++;
      }
    }
  }
  assert.ok(count >= 3, 'RETAINED-CALLER-CENSUS-EMPTY');
});
