import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { once } from 'node:events';

const active = new Set();
export class Owner {
  #steps = [];
  #closing;
  constructor(t) {
    active.add(this);
    t?.after(() => this.close());
  }
  defer(label, fn) { this.#steps.push([label, fn]); }
  scratch() {
    const base = process.env.DEPENDENCY_HIGH_DEC09_TMP;
    assert.ok(base && fs.statSync(base).isDirectory(), 'OWNED-SCRATCH-ROOT-REQUIRED');
    const directory = fs.mkdtempSync(path.join(base, 'ordinary-'));
    this.defer('scratch', () => {
      fs.rmSync(directory, { recursive: true });
      assert.equal(fs.existsSync(directory), false, 'OWNED-SCRATCH-REMAINS');
    });
    return directory;
  }
  timer(timer) { this.defer('timer', () => clearTimeout(timer)); return timer; }
  stream(stream) {
    this.defer('stream', async () => {
      const closed = stream.closed ? Promise.resolve() : new Promise(resolve => stream.once('close', resolve));
      stream.destroy();
      await closed;
      assert.equal(stream.destroyed, true, 'OWNED-STREAM-NOT-DESTROYED');
    });
    return stream;
  }
  socket(socket) { this.defer('socket', () => socket.destroy()); return socket; }
  server(server) {
    const sockets = new Set();
    const onConnection = socket => { sockets.add(socket); socket.once('close', () => sockets.delete(socket)); };
    server.on('connection', onConnection);
    this.defer('server', async () => {
      for (const socket of sockets) socket.destroy();
      if (server.listening) await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
      server.removeListener('connection', onConnection);
      assert.equal(server.listening, false, 'OWNED-SERVER-STILL-LISTENING');
    });
    return server;
  }
  websocket(socket) {
    // Never leave an unhandled handshake error on an interrupted test.
    const onError = () => {};
    socket.on('error', onError);
    this.defer('websocket', async () => {
      if (socket.readyState !== 3) {
        const closed = new Promise(resolve => socket.once('close', resolve));
        socket.terminate();
        await closed;
      }
      socket.removeListener('error', onError);
    });
    return socket;
  }
  wsServer(server) {
    this.defer('ws-server', async () => {
      // ws 7's noServer close callback can precede tracked-client close events.
      // Register every completion before termination, then drain actual clients.
      const closed = [...server.clients].map(client => {
        const completion = new Promise(resolve => client.once('close', resolve));
        client.terminate();
        return completion;
      });
      await Promise.all(closed);
      await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
      assert.equal(server.clients.size, 0, 'OWNED-WS-CLIENTS-REMAIN');
    });
    return server;
  }
  child(child) {
    // Register before observing startup. A failed spawn still has an error listener.
    child.on('error', () => {});
    const closed = new Promise(resolve => child.once('close', resolve));
    this.defer('child', async () => {
      if (child.exitCode === null && child.signalCode === null && child.pid) child.kill('SIGTERM');
      await closed;
      assert.ok(child.exitCode !== null || child.signalCode !== null || !child.pid, 'OWNED-CHILD-NOT-REAPED');
    });
    return child;
  }
  close() {
    return this.#closing ??= (async () => {
      const errors = [];
      for (const [label, fn] of this.#steps.reverse()) {
        try { await fn(); } catch (error) {
          process.stderr.write(`CLEANUP-FAILED:${label}:${error.code ?? 'NO_CODE'}:${error.message}\n`);
          errors.push(new Error(`CLEANUP-FAILED:${label}`, { cause: error }));
        }
      }
      active.delete(this);
      if (errors.length) throw new AggregateError(errors, 'DEPENDENCY-HIGH-DEC09-CLEANUP-FAILED');
    })();
  }
}
for (const [signal, code] of [['SIGINT', 130], ['SIGTERM', 143], ['SIGHUP', 129]]) {
  process.once(signal, async () => {
    const results = await Promise.allSettled([...active].map(owner => owner.close()));
    if (results.some(r => r.status === 'rejected')) {
      process.stderr.write('DEPENDENCY-HIGH-DEC09-SIGNAL-CLEANUP-FAILED\n');
      process.exit(1);
    }
    process.exit(code);
  });
}
export async function listen(server) {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return server.address().port;
}
