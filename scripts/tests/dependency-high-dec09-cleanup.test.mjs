import assert from 'node:assert/strict';
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { Owner } from './lib/dependency-high-dec09-owner.mjs';

for (const [mode, expected] of [['green', 0], ['red', 1], ['SIGINT', 130], ['SIGTERM', 143], ['SIGHUP', 129]]) {
  test(`A12 AC9 ordinary resource fixture cleans files, servers, streams, timers and process after ${mode}`,
    { timeout: 15000 }, async t => {
      const owner = new Owner(t);
      const directory = owner.scratch();
      const child = owner.child(spawn(process.execPath,
        [fileURLToPath(new URL('./lib/dependency-high-dec09-cleanup-fixture.mjs', import.meta.url)), mode],
        { env: { ...process.env, DEPENDENCY_HIGH_DEC09_TMP: directory }, stdio: ['ignore', 'pipe', 'pipe'] }));
      let output = '';
      let diagnostic = '';
      const closed = new Promise(resolve => child.once('close', (code, signal) => resolve({ code, signal })));
      const ready = new Promise((resolve, reject) => {
        child.once('error', error => reject(new Error(`ENVIRONMENT-SPAWN-FAILED:${error.code}`)));
        child.stdout.on('data', bytes => { output += bytes; if (output.includes('READY\n')) resolve(); });
        child.stderr.on('data', bytes => { diagnostic += bytes; });
        child.once('close', () => {
          if (!output.includes('READY\n')) reject(new Error(`ORDINARY-FIXTURE-NOT-READY:${diagnostic.trim()}`));
        });
      });
      await ready;
      if (mode.startsWith('SIG')) assert.equal(child.kill(mode), true);
      const result = await closed;
      assert.deepEqual(result, { code: expected, signal: null });
      assert.deepEqual(fs.readdirSync(directory), [], 'CHILD-OWNED-SCRATCH-REMAINS');
      assert.equal(output, 'READY\n', 'FIXTURE-OUTPUT-MUST-BE-SYMBOLIC');
      assert.equal(diagnostic, '', 'FIXTURE-CLEANUP-DIAGNOSTIC');
    });
}

test('A12 AC9 a cleanup failure is named red and does not prevent remaining owned cleanup', async t => {
  const owner = new Owner();
  t.after(() => owner.close().catch(error => {
    assert.equal(error.message, 'DEPENDENCY-HIGH-DEC09-CLEANUP-FAILED');
  }));
  const directory = owner.scratch();
  owner.defer('fictional-failure', () => { throw new Error('ORDINARY-CLEANUP-CONTROL'); });
  await assert.rejects(owner.close(), error => error instanceof AggregateError &&
    error.errors.some(e => e.message === 'CLEANUP-FAILED:fictional-failure'));
  assert.equal(fs.existsSync(directory), false, 'OTHER-CLEANUPS-NOT-ATTEMPTED');
});
