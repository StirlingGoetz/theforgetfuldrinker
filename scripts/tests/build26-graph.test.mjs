import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { bmad7Base, build26Base, dependency, hash, historical, json, loadYaml, read, receiptPath,
  requesters, root, yaml } from './lib/dependency-high-dec09-context.mjs';

const targets = {
  'decode-uri-component': ['0.5.1', 'query-string@7.1.3'],
  terser: ['5.51.3', 'metro-minify-terser@0.84.4'],
  zod: ['4.6.6', '@expo/cli@57.0.14'],
  glob: ['14.0.6', '@expo/cli@57.0.14', '@expo/config-plugins@57.0.12', '@expo/config-plugins@57.0.7',
    '@expo/config@57.0.7', '@expo/fingerprint@0.20.7', '@expo/metro-config@57.0.8', 'bmad-method@6.12.4',
    '@jest/reporters@29.7.0', 'jest-config@29.7.0', 'jest-runtime@29.7.0', 'test-exclude@8.0.0'],
  minimatch: ['11.0.10', '@expo/fingerprint@0.20.7', 'test-exclude@8.0.0', 'glob@14.0.6'],
  'test-exclude': ['8.0.0', 'babel-plugin-istanbul@6.1.1'],
};
const retired = [
  '@isaacs/cliui@9.0.0', 'balanced-match@1.0.2', 'brace-expansion@1.1.21', 'concat-map@0.0.1',
  'decode-uri-component@0.5.0', 'foreground-child@3.3.1', 'fs.realpath@1.0.0', 'glob@11.1.0',
  'glob@13.0.6', 'glob@14.0.3', 'glob@7.2.3', 'inflight@1.0.6', 'jackspeak@4.2.3',
  'minimatch@10.2.5', 'minimatch@3.1.5', 'once@1.4.0', 'package-json-from-dist@1.0.1',
  'path-is-absolute@1.0.1', 'path-scurry@2.0.2', 'signal-exit@4.1.0', 'terser@5.49.2',
  'test-exclude@6.0.0', 'wrappy@1.0.2', 'zod@3.25.76',
];
const patches = {
  'decode-uri-component@0.5.1': 'patches/decode-uri-component-0.5.1.patch',
  '@jest/reporters@29.7.0': 'patches/jest-reporters-29.7.0.patch',
  'jest-runtime@29.7.0': 'patches/jest-runtime-29.7.0.patch',
  'metro@0.84.4': 'patches/metro-0.84.4.patch',
};
const removedOverrides = {
  'glob@14.0.3>minimatch': '11.0.10',
  'minimatch@3.1.5>brace-expansion': '1.1.21',
  'decode-uri-component@<=0.4.2': '0.5.0',
};
const addedOverrides = Object.fromEntries(Object.entries(targets).flatMap(([dep, [target, ...callers]]) =>
  callers.map(id => [id + '>' + dep, target])));
const prior = file => yaml().load(historical(file, build26Base).toString());

// Compare the build 26 graph at its final pre-migration commit. All surviving
// requesters and patched files are still checked against the current installation.
const build26 = file => yaml().load(historical(file, bmad7Base).toString());

function checkJestContexts(configs, lock) {
  const expected = ['24.13.3', '24.19.1'].map(version =>
    'jest-config@29.7.0(@types/node@' + version + ')(supports-color@8.1.1)');
  const locked = Object.keys(lock.snapshots).filter(key => key.startsWith('jest-config@29.7.0('));
  assert.deepEqual(locked.sort(), expected, 'JEST-CONFIG-LOCK-CONTEXTS');
  const installed = configs.map(config => {
    const types = dependency(config.require, '@types/node');
    const context = 'jest-config@29.7.0(@types/node@' + types.version + ')(supports-color@8.1.1)';
    const directory = context.replaceAll('(', '_').replaceAll(')', '').replace('/', '+');
    assert.equal(config.directory, path.join(root, 'node_modules/.pnpm', directory, 'node_modules/jest-config'));
    return context;
  });
  assert.deepEqual(installed.sort(), expected, 'JEST-CONFIG-INSTALLED-CONTEXTS');
}

test('build 26 retains both reachable Jest configuration peer contexts', () => {
  const configs = requesters('jest-config', '29.7.0');
  const lock = loadYaml('pnpm-lock.yaml');
  checkJestContexts(configs, lock);
  assert.throws(() => checkJestContexts(configs.slice(1), lock), /JEST-CONFIG-INSTALLED-CONTEXTS/);
});

for (const [key, version] of Object.entries(addedOverrides)) {
  test('build 26 caller ' + key + ' resolves ' + version, () => {
    const [caller, name] = key.split('>');
    if (caller === 'bmad-method@6.12.4') {
      const old = build26('pnpm-lock.yaml');
      const id = 'bmad-method@' + old.importers['.'].devDependencies['bmad-method'].version;
      assert.equal(old.snapshots[id].dependencies[name], version);
      assert.ok(!Object.hasOwn(loadYaml('pnpm-lock.yaml').packages, caller));
      return;
    }
    const split = caller.lastIndexOf('@');
    for (const requester of requesters(caller.slice(0, split), caller.slice(split + 1))) {
      const child = dependency(requester.require, name);
      assert.equal(child.version, version);
      assert.ok(child.directory.startsWith(path.join(root, 'node_modules/.pnpm/')), 'RESOLUTION-OUTSIDE-CANDIDATE');
    }
  });
}

function checkPatchTargets(id, files) {
  const required = [...read(patches[id]).toString().matchAll(/^\+\+\+ b\/(.+)$/gm)].map(m => m[1]);
  assert.ok(required.length > 0, 'PATCH-TARGETS-EMPTY:' + id);
  assert.deepEqual(Object.keys(files).sort(), required.sort(), 'APPLIED-FILE-CENSUS:' + id);
}

test('build 26 rejects an omitted decoder file even with the other digest intact', () => {
  const decoder = json(receiptPath).packages.find(item => item.name === 'decode-uri-component');
  const partial = { ...decoder.appliedFiles };
  delete partial['index.js'];
  assert.throws(() => checkPatchTargets('decode-uri-component@0.5.1', partial), /APPLIED-FILE-CENSUS/);
});

test('build 26 preserves the recorded registry admission independently of live file checks', () => {
  const receipt = json(receiptPath);
  // Digest of the ten verified admission rows at b77cc329. This offline test
  // detects evidence drift and does not repeat any registry signature verification.
  assert.equal(receipt.registry, 'https://registry.npmjs.org/');
  assert.equal(receipt.recordedAt, '2026-12-11T22:45:09.519Z');
  assert.equal(hash(JSON.stringify(receipt.packages)),
    'ea0c750f0985cbbdb9fac0464881412ca59b312874cc1fb28fa001d2df7e1520', 'ADMISSION-METADATA-DRIFT');
});

test('build 26 binds policy and complete applied patches to installed bytes', () => {
  const receipt = json(receiptPath);
  const policy = prior('pnpm-workspace.yaml');
  for (const [key, value] of Object.entries(removedOverrides)) {
    assert.equal(policy.overrides[key], value);
    delete policy.overrides[key];
  }
  Object.assign(policy.overrides, addedOverrides);
  policy.patchedDependencies = patches;
  assert.deepEqual(receipt.allowedPolicyDelta, { removedOverrides, addedOverrides, patchedDependencies: patches });
  assert.deepEqual(build26('pnpm-workspace.yaml'), policy);
  delete policy.overrides['bmad-method@6.12.4>glob'];
  delete policy.overrides['csv-parse@>=6.0.0 <7.0.2'];
  assert.deepEqual(loadYaml('pnpm-workspace.yaml'), policy);
  assert.equal(policy.minimumReleaseAge, 10080);
  assert.deepEqual(policy.minimumReleaseAgeExclude, []);
  assert.match(read('pnpm-workspace.yaml').toString(), /^minimumReleaseAgeExclude: \[\]$/m);
  assert.deepEqual(policy.allowBuilds, { esbuild: true });
  const lock = loadYaml('pnpm-lock.yaml');
  assert.deepEqual(lock.overrides, policy.overrides);
  assert.deepEqual(receipt.retiredPackages, retired);
  const verified = [...Object.entries(targets).map(([n, [v]]) => n + '@' + v),
    'jest-runtime@29.7.0', '@jest/reporters@29.7.0', 'metro@0.84.4', 'image-size@2.0.3'];
  assert.deepEqual(receipt.packages.map(p => p.name + '@' + p.to).sort(), verified.sort());
  for (const item of receipt.packages) {
    const id = item.name + '@' + item.to;
    assert.equal(item.integrity, lock.packages[id].resolution.integrity);
    assert.match(item.archiveSha256, /^[0-9a-f]{64}$/);
    assert.ok(item.verifiedSignatureCount > 0);
    assert.deepEqual(item.lifecycle, []);
    assert.ok(item.ageMinutesAtAdmission >= 10080);
    assert.ok(Date.parse(receipt.recordedAt) - Date.parse(item.published) >= item.ageMinutesAtAdmission * 60000);
    if (['zod', 'glob', 'minimatch', 'metro'].includes(item.name)) {
      assert.ok(item.verifiedAttestations.includes('https://slsa.dev/provenance/v1'));
    }
    if (patches[id]) {
      assert.equal(lock.patchedDependencies[id], hash(read(patches[id])));
      checkPatchTargets(id, item.appliedFiles);
      for (const pkg of requesters(item.name, item.to)) {
        for (const [file, expected] of Object.entries(item.appliedFiles)) {
          assert.equal(hash(fs.readFileSync(path.join(pkg.directory, file))), expected, 'APPLIED-PATCH:' + id + '/' + file);
        }
      }
    }
  }
});

test('build 26 complete lock delta preserves unrelated versions, edges, importers and peer contexts', () => {
  const before = prior('pnpm-lock.yaml');
  const actual = build26('pnpm-lock.yaml');
  const receipt = json(receiptPath);
  const patchHashes = Object.fromEntries(Object.entries(patches).map(([id, file]) => [id, hash(read(file))]));
  const expected = structuredClone(before);
  expected.overrides = build26('pnpm-workspace.yaml').overrides;
  expected.patchedDependencies = patchHashes;
  for (const key of retired) {
    assert.ok(before.packages[key], 'RETIREMENT-MISSING-BASE:' + key);
    delete expected.packages[key];
  }
  // Only four package shapes change. CLI Zod and minimatch already exist.
  const promotions = {
    'decode-uri-component@0.5.0': 'decode-uri-component@0.5.1', 'terser@5.49.2': 'terser@5.51.3',
    'test-exclude@6.0.0': 'test-exclude@8.0.0', 'glob@14.0.3': 'glob@14.0.6',
  };
  for (const [old, next] of Object.entries(promotions)) {
    const value = structuredClone(before.packages[old]);
    value.resolution.integrity = receipt.packages.find(p => p.name + '@' + p.to === next).integrity;
    if (next === 'test-exclude@8.0.0') value.engines.node = '20 || >=22';
    expected.packages[next] = value;
  }
  expected.snapshots = {};
  const seen = new Set();
  function patched(id) {
    return patchHashes[id] && id !== 'metro@0.84.4' ? '(patch_hash=' + patchHashes[id] + ')' : '';
  }
  for (const [key, value] of Object.entries(before.snapshots)) {
    const old = key.split('(')[0];
    if (retired.includes(old) && !promotions[old]) continue;
    const id = promotions[old] ?? old;
    const next = id + patched(id) + (promotions[old] ? '' : key.slice(old.length));
    const snapshot = structuredClone(value);
    for (const [dep, version] of Object.entries(snapshot.dependencies ?? {})) {
      const selector = id + '>' + dep;
      if (addedOverrides[selector]) {
        const target = addedOverrides[selector];
        snapshot.dependencies[dep] = target + patched(dep + '@' + target);
        seen.add(selector);
      } else if (dep === '@jest/reporters' || dep === 'jest-runtime') {
        snapshot.dependencies[dep] = version.replace('29.7.0', '29.7.0' + patched(dep + '@29.7.0'));
      }
    }
    expected.snapshots[next] = snapshot;
  }
  assert.deepEqual([...seen].sort(), Object.keys(addedOverrides).sort());
  assert.equal(Object.keys(actual.packages).length, receipt.packageCount);
  assert.equal(Object.keys(actual.snapshots).length, receipt.snapshotCount);
  assert.deepEqual(actual, expected, 'BUILD26-UNEXPLAINED-LOCK-DELTA');
});
