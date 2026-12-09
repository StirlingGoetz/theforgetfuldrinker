import assert from 'node:assert/strict';
import http from 'node:http';
import { once } from 'node:events';
import { gunzipSync } from 'node:zlib';
import { test } from 'node:test';
import { cli, requester, dependency, historical, yaml, loadYaml } from './lib/dependency-high-dec09-context.mjs';
import { Owner, listen } from './lib/dependency-high-dec09-owner.mjs';

for (const [label, getCaller, ctor] of [
  ['Metro 7.x', () => requester('metro', '0.84.4'), 'Server'],
  ['Expo 8.x', cli, 'WebSocketServer'],
]) test(`A04 AC4 ${label} upgrade, text, binary and ping/pong exchange`, { timeout: 15000 }, async t => {
  const owner = new Owner(t);
  const ws = getCaller().require('ws');
  const server = owner.server(http.createServer());
  const endpoint = owner.wsServer(new ws[ctor]({ noServer: true }));
  server.on('upgrade', (req, socket, head) => endpoint.handleUpgrade(req, socket, head,
    client => endpoint.emit('connection', client, req)));
  const legacy = ctor === 'Server';
  endpoint.on('connection', client => client.on('message', (bytes, isBinary) =>
    client.send(bytes, { binary: legacy ? typeof bytes !== 'string' : isBinary })));
  const port = await listen(server);
  const client = owner.websocket(new ws(`ws://127.0.0.1:${port}/ordinary`));
  await once(client, 'open');
  const text = once(client, 'message');
  client.send('Juniper ordinary exchange');
  const [textBytes, binaryFlag] = await text;
  assert.equal(textBytes.toString(), 'Juniper ordinary exchange');
  assert.equal(legacy ? typeof textBytes === 'string' : binaryFlag === false, true);
  const binary = once(client, 'message');
  client.send(Buffer.from([15, 24, 42]), { binary: true });
  const [binaryBytes, isBinary] = await binary;
  assert.deepEqual([...binaryBytes], [15, 24, 42]);
  assert.equal(legacy ? Buffer.isBuffer(binaryBytes) : isBinary === true, true);
  const pong = once(client, 'pong');
  client.ping('ordinary-ping');
  assert.equal((await pong)[0].toString(), 'ordinary-ping');
});

test('A04 AC4 actual jsdom WebSocket client completes an ordinary exchange', { timeout: 15000 }, async t => {
  const owner = new Owner(t);
  const caller = requester('jsdom', '20.0.3');
  const { JSDOM } = caller.require(caller.directory);
  const ws = caller.require('ws');
  const server = owner.server(http.createServer());
  const endpoint = owner.wsServer(new ws.WebSocketServer({ server }));
  endpoint.on('connection', client => client.on('message', bytes => client.send(bytes.toString())));
  const port = await listen(server);
  const dom = new JSDOM('', { url: `http://127.0.0.1:${port}/` });
  owner.defer('jsdom-window', () => dom.window.close());
  const client = new dom.window.WebSocket(`ws://127.0.0.1:${port}/ordinary`);
  owner.defer('jsdom-client', () => client.close());
  await new Promise((resolve, reject) => {
    client.addEventListener('open', resolve, { once: true });
    client.addEventListener('error', () => reject(new Error('JSDOM-CLIENT-OPEN-FAILED')), { once: true });
  });
  const received = new Promise((resolve, reject) => {
    client.addEventListener('message', event => resolve(event.data), { once: true });
    client.addEventListener('error', () => reject(new Error('JSDOM-EXCHANGE-FAILED')), { once: true });
  });
  client.send('Juniper browser client');
  assert.equal(await received, 'Juniper browser client');
});

test('A08 AC6 Expo compression resolves 1.8.2 and adds only the existing destroy edge', () => {
  const compression = dependency(cli().require, 'compression');
  assert.equal(compression.version, '1.8.2');
  assert.equal(dependency(compression.require, 'destroy').version, '1.2.0');
  const before = yaml().load(historical('pnpm-lock.yaml').toString());
  const actual = loadYaml('pnpm-lock.yaml');
  assert.deepEqual(actual.packages['destroy@1.2.0'], before.packages['destroy@1.2.0']);
  assert.deepEqual(actual.snapshots['destroy@1.2.0'], before.snapshots['destroy@1.2.0']);
  let previous = 0;
  for (const [key, value] of Object.entries(before.snapshots)) {
    if (value.dependencies?.destroy === '1.2.0') {
      assert.equal(actual.snapshots[key]?.dependencies?.destroy, '1.2.0');
      previous++;
    }
  }
  assert.ok(previous > 0, 'BASELINE-DESTROY-EDGE-EMPTY');
});

function get(owner, port, route, encoding) {
  return new Promise((resolve, reject) => {
    const request = owner.socket(http.get({ hostname: '127.0.0.1', port, path: route,
      agent: false, headers: encoding === undefined ? {} : { 'accept-encoding': encoding } }, response => {
      owner.stream(response);
      const chunks = [];
      response.on('data', chunk => chunks.push(chunk));
      response.once('error', reject);
      response.once('end', () => resolve({ status: response.statusCode, headers: response.headers, bytes: Buffer.concat(chunks) }));
    }));
    request.once('error', reject);
  });
}

test('A08 AC6 actual middleware preserves ordinary gzip, identity, absent, small and noncompressible responses',
  { timeout: 15000 }, async t => {
    const owner = new Owner(t);
    const compression = cli().require('compression');
    const text = Buffer.from('Juniper ordinary response. '.repeat(80));
    const small = Buffer.from('Juniper');
    const middleware = compression();
    const server = owner.server(http.createServer((req, res) => middleware(req, res, () => {
      const body = req.url === '/small' ? small : text;
      res.statusCode = 202;
      res.setHeader('content-type', req.url === '/image' ? 'image/png' : 'text/plain; charset=utf-8');
      res.setHeader('content-length', body.length);
      res.end(body);
    })));
    const port = await listen(server);
    const compressed = await get(owner, port, '/', 'gzip');
    assert.equal(compressed.status, 202);
    assert.equal(compressed.headers['content-encoding'], 'gzip');
    assert.equal(compressed.headers['content-length'], undefined);
    assert.match(compressed.headers.vary, /Accept-Encoding/i);
    assert.equal(compressed.headers['content-type'], 'text/plain; charset=utf-8');
    assert.equal(gunzipSync(compressed.bytes).equals(text), true);
    for (const encoding of ['identity', undefined]) {
      const plain = await get(owner, port, '/', encoding);
      assert.equal(plain.status, 202);
      assert.equal(plain.bytes.equals(text), true);
      assert.equal(plain.headers['content-encoding'], undefined);
      assert.equal(Number(plain.headers['content-length']), text.length);
      assert.match(plain.headers.vary, /Accept-Encoding/i);
    }
    for (const [route, body, type] of [['/small', small, 'text/plain; charset=utf-8'], ['/image', text, 'image/png']]) {
      const response = await get(owner, port, route, 'gzip');
      assert.equal(response.status, 202);
      assert.equal(response.bytes.equals(body), true);
      assert.equal(response.headers['content-encoding'], undefined);
      assert.equal(response.headers['content-type'], type);
      assert.equal(Number(response.headers['content-length']), body.length);
    }
  });
