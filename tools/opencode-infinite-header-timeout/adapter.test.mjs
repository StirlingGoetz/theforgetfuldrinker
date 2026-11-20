import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import { Effect, Fiber, Stream } from "effect";
import { HttpClientResponse } from "effect/http";
import { TestClock } from "effect/testing";
import { LLMClient, LLMRequest, Message, HttpOptions } from "@opencode/ai";
import { RequestExecutor } from "@opencode/ai/route/executor";
import { model as nativeModel } from "@opencode/ai/providers/openai-compatible";
import { model } from "./model.js";

const dummyCredential = "fixture-dummy";
const modelID = "infinite:small:vision";
const settings = (baseURL, provider = "synthetic") => ({
  provider, baseURL, apiKey: dummyCredential, body: { stream: true, reasoning_effort: "high" },
});
const sse = [
  { id: "fixture", object: "chat.completion.chunk", created: 0, model: modelID,
    choices: [{ index: 0, delta: { role: "assistant", reasoning_content: "fixture reasoning" }, finish_reason: null }] },
  { id: "fixture", object: "chat.completion.chunk", created: 0, model: modelID,
    choices: [{ index: 0, delta: { content: "fixture answer" }, finish_reason: null }] },
  { id: "fixture", object: "chat.completion.chunk", created: 0, model: modelID,
    choices: [{ index: 0, delta: {}, finish_reason: "stop" }], usage: { prompt_tokens: 2, completion_tokens: 4, total_tokens: 6 } },
].map((chunk) => "data: " + JSON.stringify(chunk) + "\n\n").join("") + "data: [DONE]\n\n";

function request(selected, http = {}) {
  return new LLMRequest({ model: selected, system: [], messages: [Message.user("fixture prompt")], tools: [],
    http: new HttpOptions({ headerTimeout: 100, chunkTimeout: 1000, timeout: 2000, ...http }) });
}
function execute(input) {
  return LLMClient.stream(input).pipe(Stream.runCollect,
    Effect.provide(LLMClient.layer), Effect.provide(RequestExecutor.fetchLayer));
}
async function fixture(t, handler) {
  const sockets = new Set();
  const timers = new Set();
  const server = createServer((req, res) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => handler(req, res, JSON.parse(Buffer.concat(chunks).toString() || "{}"),
      (fn, delay) => { const timer = setTimeout(() => { timers.delete(timer); fn(); }, delay); timers.add(timer); }));
  });
  server.on("connection", (socket) => { sockets.add(socket); socket.on("close", () => sockets.delete(socket)); });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(async () => {
    for (const timer of timers) clearTimeout(timer);
    const closed = new Promise((resolve) => server.close(resolve));
    for (const socket of sockets) socket.destroy();
    await closed;
  });
  return "http://127.0.0.1:" + server.address().port + "/v1";
}
test("only the exact selector wraps the native transport", () => {
  const native = nativeModel(modelID, settings("http://127.0.0.1/v1"));
  const selected = model(modelID, settings("http://127.0.0.1/v1"));
  assert.notEqual(selected.route.transport, native.route.transport);
  for (const candidate of [model("other", settings("http://127.0.0.1/v1")),
    model(modelID, settings("http://127.0.0.1/v1", "other"))]) {
    assert.equal(candidate.route.transport, native.route.transport);
  }
  for (const key of ["protocol", "endpoint", "defaults"]) {
    assert.deepEqual(selected.route[key], native.route[key]);
  }
});
test("execution clones request/http and forwards all other arguments unchanged", async () => {
  const native = nativeModel(modelID, settings("http://127.0.0.1/v1")).route.transport;
  const originalExecute = native.execute;
  const prepared = Object.freeze({ request: {}, framing: {} }), runtime = {}, options = {};
  const input = Object.freeze({ marker: {}, http: Object.freeze({
    headerTimeout: 100, chunkTimeout: 321, timeout: 654, headers: { sample: "value" }, body: { stream: true },
  }) });
  let seen;
  try {
    native.execute = (...args) => { seen = args; return Effect.succeed("native result"); };
    const selected = model(modelID, settings("http://127.0.0.1/v1"));
    assert.equal(await Effect.runPromise(selected.route.transport.execute(prepared, input, runtime, options)), "native result");
  } finally { native.execute = originalExecute; }
  assert.deepEqual(seen[0], { ...prepared, middleware: seen[0].middleware });
  assert.equal(typeof seen[0].middleware, "function");
  assert.equal(seen[2], runtime); assert.equal(seen[3], options);
  assert.notEqual(seen[1], input); assert.notEqual(seen[1].http, input.http);
  assert.deepEqual(seen[1], { ...input, http: { ...input.http, headerTimeout: false } });
  assert.equal(input.http.headerTimeout, 100);
  assert.equal(seen[1].http.headers, input.http.headers);
  assert.equal(seen[1].http.body, input.http.body);
});

test("a queued Infinite request still streams after twenty minutes without a whole-request deadline", { timeout: 5000 }, async () => {
  const selected = model(modelID, settings("http://127.0.0.1/v1"));
  const input = request(selected, { timeout: false });
  let attempts = 0;
  const executor = {
    execute(httpRequest) {
      attempts++;
      return Effect.sleep("20 minutes").pipe(Effect.map(() => HttpClientResponse.fromWeb(httpRequest,
        new Response(sse, { headers: { "content-type": "text/event-stream" } }))));
    },
  };
  const program = Effect.gen(function* () {
    const fiber = yield* LLMClient.stream(input).pipe(Stream.runCollect, Effect.forkChild);
    yield* TestClock.adjust("20 minutes");
    return yield* Fiber.join(fiber);
  }).pipe(Effect.provide(LLMClient.layer), Effect.provideService(RequestExecutor.Service, executor),
    Effect.provide(TestClock.layer()));
  const events = await Effect.runPromise(program);
  assert.equal(attempts, 1);
  assert.ok(events.some((event) => event.type === "text-delta" && event.text === "fixture answer"));
  assert.ok(events.some((event) => event.type === "finish"));
});

test("delayed headers succeed while auth, body, reasoning and SSE decoding stay native", { timeout: 7000 }, async (t) => {
  let seen;
  const endpoint = await fixture(t, (req, res, body, later) => {
    seen = { body, auth: req.headers.authorization, url: req.url };
    later(() => { res.writeHead(200, { "content-type": "text/event-stream" }); res.end(sse); }, 350);
  });
  const events = await Effect.runPromise(execute(request(model(modelID, settings(endpoint)))));
  assert.equal(seen.auth === "Bearer " + dummyCredential, true, "native bearer authentication changed");
  assert.equal(seen.url, "/v1/chat/completions");
  assert.equal(seen.body.model, modelID);
  assert.equal(seen.body.stream, true);
  assert.equal(seen.body.reasoning_effort, "high");
  assert.ok(events.some((event) => event.type === "text-delta" && event.text === "fixture answer"));
  assert.ok(events.some((event) => event.type === "reasoning-delta"));
  assert.ok(events.some((event) => event.type === "finish"));
});
for (const [label, factory] of [
  ["unmodified control", (url) => nativeModel(modelID, settings(url))],
  ["different model", (url) => model("other", settings(url))],
  ["different provider", (url) => model(modelID, settings(url, "other"))],
]) {
  test(label + " retains its short header deadline", { timeout: 5000 }, async (t) => {
    const endpoint = await fixture(t, (_, res, _body, later) =>
      later(() => { res.writeHead(200, { "content-type": "text/event-stream" }); res.end(sse); }, 350));
    await assert.rejects(Effect.runPromise(execute(request(factory(endpoint)))), /Timed out waiting for response headers/);
  });
}
test("whole-request budget still bounds header waiting", { timeout: 5000 }, async (t) => {
  const endpoint = await fixture(t, (_, res, _body, later) =>
    later(() => { res.writeHead(200, { "content-type": "text/event-stream" }); res.end(sse); }, 350));
  await assert.rejects(Effect.runPromise(execute(request(model(modelID, settings(endpoint)), { timeout: 50 }))),
    /Timed out waiting for response headers/);
});
test("time spent waiting for headers counts toward the whole streaming budget", { timeout: 5000 }, async (t) => {
  const endpoint = await fixture(t, (_, res, _body, later) => {
    later(() => {
      res.writeHead(200, { "content-type": "text/event-stream" });
      res.flushHeaders();
      later(() => res.end(sse), 400);
    }, 400);
  });
  const input = request(model(modelID, settings(endpoint)), { timeout: 650, chunkTimeout: 2000 });
  await assert.rejects(Effect.runPromise(execute(input)), /Timed out waiting for the response to complete/);
});
test("chunk deadline remains enforced after headers", { timeout: 5000 }, async (t) => {
  const endpoint = await fixture(t, (_, res) => { res.writeHead(200, { "content-type": "text/event-stream" }); res.flushHeaders(); });
  await assert.rejects(Effect.runPromise(execute(request(model(modelID, settings(endpoint)), { chunkTimeout: 50 }))),
    /Timed out waiting for response data/);
});
test("native HTTP errors remain classified with status and provider message", { timeout: 5000 }, async (t) => {
  const endpoint = await fixture(t, (_, res) => { res.writeHead(400, { "content-type": "application/json" }); res.end(JSON.stringify({ error: { message: "fixture rejected" } })); });
  await assert.rejects(Effect.runPromise(execute(request(model(modelID, settings(endpoint))))),
    (error) => { assert.match(String(error), /fixture rejected/); assert.equal(error.reason.http.status, 400); return true; });
});
test("malformed SSE remains a native decoding error", { timeout: 5000 }, async (t) => {
  const endpoint = await fixture(t, (_, res) => { res.writeHead(200, { "content-type": "text/event-stream" }); res.end("data: not-json\n\n"); });
  await assert.rejects(Effect.runPromise(execute(request(model(modelID, settings(endpoint))))), /Invalid|decode|parse|JSON/i);
});
test("cancelling an unlimited header wait closes the in-flight HTTP request", { timeout: 5000 }, async (t) => {
  const received = Promise.withResolvers();
  const closed = Promise.withResolvers();
  const endpoint = await fixture(t, (_req, res) => {
    res.once("close", closed.resolve);
    received.resolve();
  });
  const input = request(model(modelID, settings(endpoint)), { timeout: false });
  const fiber = Effect.runFork(execute(input));
  await received.promise;
  await Effect.runPromise(Fiber.interrupt(fiber));
  await closed.promise;
});
