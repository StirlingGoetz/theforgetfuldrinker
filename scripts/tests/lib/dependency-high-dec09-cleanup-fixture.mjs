// Ordinary resource fixture, never imported by production or the normal test loader.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { PassThrough } from 'node:stream';
import { generateKeyPairSync } from 'node:crypto';
import { Owner, listen } from './dependency-high-dec09-owner.mjs';
import { cli } from './dependency-high-dec09-context.mjs';

const owner = new Owner();
try {
  const directory = owner.scratch();
  fs.writeFileSync(path.join(directory, 'ordinary.txt'), 'Juniper ordinary fixture');
  const server = owner.server(http.createServer());
  const ws = cli().require('ws');
  owner.wsServer(new ws.WebSocketServer({ server }));
  await listen(server);
  owner.stream(new PassThrough());
  owner.timer(setInterval(() => {}, 1000));
  // Generated key objects remain in memory and are released when this owned process exits.
  generateKeyPairSync('rsa', { modulusLength: 2048 });
  process.stdout.write('READY\n');
  if (process.argv[2] === 'green' || process.argv[2] === 'red') {
    await owner.close();
    process.exit(process.argv[2] === 'red' ? 1 : 0);
  }
} catch (error) {
  try { await owner.close(); } catch { process.stderr.write('FIXTURE-CLEANUP-FAILED\n'); }
  process.stderr.write(`ORDINARY-FIXTURE-SETUP-FAILED:${error.code ?? error.name}\n`);
  process.exit(1);
}
