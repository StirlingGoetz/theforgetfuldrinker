import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import { Clock, Duration, Effect, Fiber, Stream } from "effect";
import { HttpClientRequest, HttpClientResponse } from "effect/http";
import { TestClock } from "effect/testing";
import { RequestExecutor } from "@opencode/ai/route/executor";
import { model } from "./model.js";

async function rateLimitServer(t, sendBody) {
  let attempts = 0;
  const disconnected = Promise.withResolvers();
  const server = createServer((_req, res) => {
    attempts++;
    res.on("close", disconnected.resolve);
    res.writeHead(429, { "content-type": "application/json", "retry-after": "3" });
    sendBody(res);
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => {
    const closed = once(server, "close");
    server.close();
    server.closeAllConnections();
    return closed;
  });
  return {
    url: "http://127.0.0.1:" + server.address().port + "/v1",
    disconnected: disconnected.promise,
    get attempts() { return attempts; },
  };
}

// OpenCode 2.1.3 exposes a Web Response to its HTTP hooks, then rewraps it for the native executor.
function openCodeResponseHook(request, next) {
  return Effect.gen(function* () {
    const response = yield* next(request);
    const body = yield* Stream.toReadableStreamEffect(response.stream);
    return HttpClientResponse.fromWeb(request, new Response(body, {
      status: response.status,
      headers: response.headers,
    }));
  });
}

function inspectErrorText(request, next) {
  return next(request).pipe(Effect.tap((response) => response.text));
}

const responseHooks = [
  ["without HTTP hooks", undefined],
  ["with OpenCode HTTP hooks", openCodeResponseHook],
  ["with a hook that reads and caches the error text", inspectErrorText],
];

function readError(url, middleware, timeout) {
  const selected = model("infinite:small:vision", { baseURL: url, provider: "synthetic", apiKey: "fixture-dummy" });
  return Effect.gen(function* () {
    const http = yield* RequestExecutor.Service;
    return yield* selected.route.transport.execute(
      { request: HttpClientRequest.get(url), middleware }, { http: { timeout } }, { http },
    );
  }).pipe(Effect.provide(RequestExecutor.fetchLayer), Effect.result);
}

function expireDeadline(url, hook, elapsed, overall, signal) {
  const deadlineStarted = Promise.withResolvers();
  const run = Effect.gen(function* () {
    const clock = yield* Clock.Clock;
    // Wait for the error-body clock to start so network I/O never races the virtual time jump.
    const observedClock = {
      ...clock,
      sleep(duration) {
        if (Duration.toMillis(duration) === 600_000) deadlineStarted.resolve();
        return clock.sleep(duration);
      },
    };
    const fiber = yield* readError(url, hook, overall).pipe(
      Effect.provideService(Clock.Clock, observedClock), Effect.forkChild,
    );
    yield* Effect.promise(() => deadlineStarted.promise);
    yield* TestClock.adjust(elapsed);
    return yield* Fiber.join(fiber);
  }).pipe(Effect.provide(TestClock.layer()));
  return Effect.runPromise(run, { signal });
}

for (const [name, hook] of responseHooks) {
  test("stalled 429 body closes its socket and retains retry metadata " + name, { timeout: 5000 }, async (t) => {
    const server = await rateLimitServer(t, (res) => res.write('{"error":'));
    const result = await expireDeadline(server.url, hook, "10 minutes", undefined, t.signal);
    assert.equal(result._tag, "Failure");
    assert.equal(result.failure.reason._tag, "RateLimit");
    assert.equal(result.failure.reason.http.status, 429);
    assert.equal(result.failure.reason.http.headers["retry-after"], "3");
    assert.equal(result.failure.reason.retryAfterMs, 3000);
    assert.match(result.failure.message, /HTTP 429/);
    await server.disconnected;
    assert.equal(server.attempts, 1);
  });
}

for (const [name, hook] of responseHooks) {
  test("a complete error retains its split UTF-8 provider message " + name, { timeout: 5000 }, async (t) => {
    const message = "retry \u2014 later";
    const bytes = Buffer.from(JSON.stringify({ error: { message } }));
    const split = bytes.indexOf(0xe2) + 1;
    const server = await rateLimitServer(t, (res) => {
      res.write(bytes.subarray(0, split));
      setImmediate(() => res.end(bytes.subarray(split)));
    });
    const result = await Effect.runPromise(readError(server.url, hook), { signal: t.signal });
    assert.equal(result._tag, "Failure");
    assert.equal(result.failure.reason.message, message);
    assert.equal(result.failure.reason.http.status, 429);
    assert.equal(result.failure.reason.retryAfterMs, 3000);
  });
}

test("an earlier whole-request deadline interrupts a hook-wrapped error body and closes the socket",
  { timeout: 5000 }, async (t) => {
    const server = await rateLimitServer(t, (res) => res.write('{"error":'));
    const result = await expireDeadline(server.url, openCodeResponseHook, 250, 250, t.signal);
    assert.equal(result._tag, "Failure");
    assert.match(result.failure.message, /Timed out waiting for response headers/);
    await server.disconnected;
    assert.equal(server.attempts, 1);
  });

test("a hook can supply a stalled 429 without forwarding a request", { timeout: 5000 }, async (t) => {
  let controller;
  const middleware = (request) => {
    const body = new ReadableStream({ start(stream) { controller = stream; } });
    return Effect.succeed(HttpClientResponse.fromWeb(request, new Response(body, {
      status: 429, headers: { "retry-after": "3" },
    })));
  };
  try {
    const result = await expireDeadline("http://127.0.0.1:1/v1", middleware, "10 minutes", undefined, t.signal);
    assert.equal(result._tag, "Failure");
    assert.equal(result.failure.reason._tag, "RateLimit");
    assert.equal(result.failure.reason.retryAfterMs, 3000);
  } finally {
    controller?.close();
  }
});
