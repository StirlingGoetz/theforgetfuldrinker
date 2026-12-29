import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { build26Base, bmad7Base as base, root, bmad7Receipt as receiptPath, read, json, hash, historical as at, cli, dependency } from './lib/dependency-high-dec09-context.mjs';

const historical = file => at(file, base);
test('A07 AC5 historical restore evidence and exact Journal inputs for fresh resource verification', () => {
  const files = execFileSync('git', ['ls-tree', '-r', '--name-only', build26Base,
    'apps/mobile/src/services/backup', 'packages/domain/src'], { cwd: root, encoding: 'utf8' })
    .trim().split('\n').filter(p => p.endsWith('.ts') &&
      (/\/restore-(admission|decisions|flow|security|transport)/.test(p) || /\/serializer(?:\.|-)/.test(p) || /packages\/domain\/src\//.test(p)));
  assert.ok(files.length > 10, 'RESTORE-REUSE-INPUT-CENSUS-EMPTY');
  // The dependency-only evidence remains bound to the last pre-Journal
  // source. Journal requires fresh resource runs, never reuse of those results.
  const beforeJournal = '365b277aa2d70863ce08c54949c0df926c345da9';
  const journal = new Map([
    ['apps/mobile/src/services/backup/restore-admission.ts', '1e05a4ce72eb1fc204dab4938b51d6d41c3e97bca13d3524f8ba1c7a861bbca3'],
    ['apps/mobile/src/services/backup/restore-decisions.ts', '420148c9baabbe6f58011f13f6bf7c5f36c18a4c5fe3e56749be22ea6ccad710'],
    ['apps/mobile/src/services/backup/restore-flow.ts', '9a28d042dccb1b4befa6ad2beb8ff71d4e52b29ac581c3e574715ade9e32dd48'],
    ['apps/mobile/src/services/backup/restore-security-sqlite.test.ts', '1c8474382c2244c221b4425de2cd4f06ba083140fba4eca65b1289af5431fc22'],
    ['apps/mobile/src/services/backup/serializer.ts', '70e0966d0cce9866cd8b9206a662d0965bb8604c91cc7967032bf3d693b5428e'],
    ['apps/mobile/src/services/backup/snapshot-size.ts', '75008412c934cfecb965be70ea8908696e7875f02c8643fea9294d0e815b61e4'],
    ['apps/mobile/src/journal.ts', 'ba003a3a85c2c35fb1a60cfcb602aa9b554ddd4bb8db4f2c4c4f004f7c1f0b5a'],
  ]);
  for (const file of files) {
    const prior = hash(at(file, build26Base));
    assert.equal(hash(at(file, beforeJournal)), prior, `RESTORE-HISTORY-DRIFT:${file}`);
    assert.equal(hash(read(file)), journal.get(file) ?? prior, `RESTORE-INPUT-DRIFT:${file}`);
  }
  assert.equal(files.filter(file => journal.has(file)).length, 5, 'RESTORE-JOURNAL-CENSUS');
  for (const [file, digest] of journal) {
    assert.equal(hash(read(file)), digest, `JOURNAL-INPUT-DRIFT:${file}`);
  }
});

test('A09 AC7 new additive receipt binds actual full lock, policy, patches and complete historical census', () => {
  assert.equal(fs.existsSync(path.join(root, receiptPath)), true, 'NEW-CURRENT-RECEIPT-MISSING');
  const receipt = json(receiptPath);
  assert.equal(receipt.kind, 'dependency-change-receipt');
  assert.equal(receipt.baseCommit, base);
  assert.equal(receipt.baseLockSha256, hash(historical('pnpm-lock.yaml')));
  assert.equal(receipt.basePolicySha256, hash(historical('pnpm-workspace.yaml')));
  assert.equal(receipt.candidateLockSha256, hash(read('pnpm-lock.yaml')));
  assert.equal(receipt.candidatePolicySha256, hash(read('pnpm-workspace.yaml')));
  for (const file of ['patches/metro-0.84.4.patch', 'patches/decode-uri-component-0.5.1.patch',
    'patches/jest-reporters-29.7.0.patch', 'patches/jest-runtime-29.7.0.patch']) {
    assert.equal(receipt.sourceBindings[file], hash(read(file)), `CURRENT-PATCH-BINDING:${file}`);
    if (file.includes('metro-')) assert.equal(hash(read(file)), hash(historical(file)));
  }
  const files = execFileSync('git', ['ls-tree', '-r', '--name-only', base, 'security/'],
    { cwd: root, encoding: 'utf8' }).trim().split('\n').filter(p => /^security\/dependency-change-[^/]+\.json$/.test(p));
  assert.equal(files.length, 13, 'HISTORICAL-RECEIPT-CENSUS');
  for (const file of files) assert.equal(hash(read(file)), hash(historical(file)), `HISTORICAL-RECEIPT-DRIFT:${file}`);
  const bridge = read('scripts/tests/source-security-regression.test.cjs').toString();
  assert.ok(bridge.includes(path.basename(receiptPath)), 'SOURCE-SECURITY-CURRENT-BRIDGE-MISSING');
  for (const title of ['the historical dependency-change receipt binds its exact candidate graph and policy bytes',
    'the PR691 reconciliation receipt binds its exact graph and unchanged policy',
    'PR786 keeps historical security receipts and all OpenVEX statements exact',
    'current js-yaml lines preserve ordinary reads from installed callers', 'BMAD 6 and its final CSV requester are retired']) {
    assert.ok(bridge.includes(title), `PRIOR-ASSERTION-GROUP-MISSING:${title}`);
  }
});

test('A09 AC7 OpenVEX advances metadata/current binding while preserving all dispositions and provenance', () => {
  const before = JSON.parse(historical('security/project015.openvex.json'));
  const current = json('security/project015.openvex.json');
  assert.equal(current.version, 21, 'OPENVEX-CURRENT-REBIND-PENDING');
  assert.ok(Date.parse(current.timestamp) > Date.parse(before.timestamp));
  assert.equal(current['@context'], before['@context']);
  assert.equal(current['@id'], before['@id']);
  assert.equal(current.author, before.author);
  assert.deepEqual(current.statements, before.statements, 'DISPOSITION-OR-STATEMENT-TIMESTAMP-DRIFT');
  const evidence = current['x-project015-evidence'];
  const prior = before['x-project015-evidence'];
  for (const key of ['historicalProvenance', 'qualification', 'requesterPatchPath', 'requesterPatchSha256', 'advisorySourceSha256']) {
    assert.deepEqual(evidence[key], prior[key], `ORIGINAL-PROVENANCE-DRIFT:${key}`);
  }
  assert.equal(evidence.lockSha256, hash(read('pnpm-lock.yaml')));
  assert.equal(evidence.policySha256, hash(read('pnpm-workspace.yaml')));
  const receipt = json(receiptPath);
  assert.equal(current.version, receipt.openVexVersion);
  assert.equal(current.timestamp, receipt.recordedAt);
  assert.ok(JSON.stringify(evidence).includes(receiptPath), 'OPENVEX-CURRENT-RECEIPT-BRIDGE-MISSING');
});

test('A09 AC7 unchanged Metro/image proof uses the existing official 395-file oracle and actual requester suite', () => {
  for (const p of ['scripts/tests/image-size-metro-compatibility.test.cjs', 'scripts/tests/test-image-size-metro.sh']) {
    assert.equal(hash(read(p)), hash(historical(p)), `METRO-PROOF-INPUT-DRIFT:${p}`);
  }
  const receipt = json('security/dependency-change-image-size-20261208.json');
  assert.equal(receipt.metroSourceOracle.expectedUnchangedFiles, 395);
  assert.equal(receipt.metroSourceOracle.expectedFromInstalledActual, false);
  // The wrapper executes the unchanged 24 ordinary tests, including actual resolution,
  // both Assets targets and all 395 official-source rows. No receipt commands execute.
});

for (const [file, constant] of [
  ['apps/mobile/src/navigation/wiring-lockfile.test.ts', 'BASELINE_LOCK_SHA256'],
  ['apps/mobile/app/settings-matrices-part17.render.test.tsx', 'PINNED_LOCK_SHA256'],
]) test(`A10 AC8 ${file} retains full-byte equality and rebinds through the actual new receipt`, () => {
  const source = read(file).toString();
  assert.ok(source.includes(path.basename(receiptPath)), 'LIVE-FENCE-RECEIPT-BRIDGE-MISSING');
  const value = source.match(new RegExp(`const ${constant} = ["']([a-f0-9]{64})["']`))?.[1];
  assert.equal(value, hash(read('pnpm-lock.yaml')), 'FULL-LOCK-FENCE-DRIFT');
  assert.equal(value, json(receiptPath).candidateLockSha256);
  const normalized = s => s.replace(new RegExp(`const ${constant} = ["'][a-f0-9]{64}["']`), `const ${constant} = "DIGEST"`)
    .replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '').replace(/\s+/g, '');
  assert.equal(normalized(source), normalized(historical(file).toString()), 'ORIGINAL-FENCE-ASSERTIONS-CHANGED');
  if (file.includes('navigation')) assert.match(source, /lockBytes\.length > 0/);
});

test('A11 AC9 notices use current versions, supplied forge terms and unchanged native sections', () => {
  const file = 'apps/mobile/THIRD_PARTY_NOTICES.md';
  const current = read(file).toString();
  assert.ok(current.includes('node-forge@1.4.4'), 'CURRENT-FORGE-NOTICE-MISSING');
  assert.ok(current.includes('BSD-3-Clause** for node-forge'));
  const forge = dependency(cli().require, 'node-forge');
  const licenseFiles = fs.readdirSync(forge.directory).filter(p => /^(license|licence|notice|copying)([._-]|$)/i.test(p));
  assert.ok(licenseFiles.length > 0, 'SUPPLIED-FORGE-LICENSES-MISSING');
  const normalize = text => text.replace(/\r\n?/g, '\n').replace(/[\t ]+$/gm, '').trim();
  for (const file of licenseFiles) {
    assert.ok(current.includes(normalize(fs.readFileSync(path.join(forge.directory, file), 'utf8'))),
      `SUPPLIED-FORGE-TERMS-MISSING:${file}`);
  }
  const before = historical(file).toString();
  const outside = text => text.replace(/<!-- BEGIN GENERATED DEPENDENCY NOTICES -->[\s\S]*?<!-- END GENERATED DEPENDENCY NOTICES -->/, 'GENERATED');
  assert.equal(outside(current), outside(before), 'NATIVE-NOTICE-DRIFT');
  const receipt = json(receiptPath);
  assert.equal(receipt.sourceBindings[file], hash(read(file)), 'NOTICE-CANDIDATE-BINDING');
  assert.equal(hash(read('scripts/dev/generate-mobile-third-party-notices.mjs')),
    hash(historical('scripts/dev/generate-mobile-third-party-notices.mjs')), 'NOTICE-GENERATOR-DRIFT');
  // Keep the recorded generator check bound to this exact lock and notice.
  const proof = receipt.noticeVerification;
  assert.equal(proof.command, 'node scripts/dev/generate-mobile-third-party-notices.mjs --check');
  assert.equal(proof.exitCode, 0);
  assert.equal(proof.lockSha256, hash(read('pnpm-lock.yaml')));
  assert.equal(proof.noticeSha256, hash(read(file)));
  assert.equal(proof.moduleSha256, hash(read('apps/mobile/src/legal/third-party-notices.generated.ts')));
  assert.equal(proof.generatorSha256, hash(read('scripts/dev/generate-mobile-third-party-notices.mjs')));
  assert.match(proof.logSha256, /^[a-f0-9]{64}$/);
  assert.ok(proof.identities > 0 && proof.sourceFiles > 0, 'NOTICE-FRESHNESS-ZERO-WORK');
});

test('A11 AC9 owning DOX identifies the new current authority without the stale current Zod hold', () => {
  const owner = read('AGENTS.md').toString();
  const security = read('security/AGENTS.md').toString();
  assert.ok(owner.includes(receiptPath), 'ROOT-CURRENT-AUTHORITY-MISSING');
  assert.ok(security.includes(path.basename(receiptPath)), 'SECURITY-CURRENT-BRIDGE-MISSING');
  assert.equal(owner.includes('Zod remains 4.6.5 without Project 017 exact graph admission'), false, 'STALE-CURRENT-ZOD-HOLD');
  for (const p of ['security/AGENTS.md', 'scripts/gates/AGENTS.md']) assert.ok(owner.includes(p));
});
