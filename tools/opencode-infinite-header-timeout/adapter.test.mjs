import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import { Effect, Fiber, Stream } from "effect";
import { HttpClientResponse } from "effect/http";
import { TestClock } from "effect/testing";
import { ai, AI } from "@opencode/ai/effect";
import { model as nativeModel } from "@opencode/ai/providers/openai-compatible";
import { ChatCompletions } from "@opencode/ai/apis";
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

function request(selected, timeout = {}) {
  return ai.request({ model: selected, prompt: "fixture prompt",
    http: { timeout: { headers: 100, chunk: 1000, total: 2000, ...timeout } } });
}
function execute(input) {
  return ai.stream(input).pipe(Stream.runCollect, Effect.provide(AI.layerFetch));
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
test("only the exact selector wraps the Chat Completions transport", () => {
  const url = "http://127.0.0.1/v1";
  const native = nativeModel(modelID, settings(url));
  const selected = model(modelID, settings(url));
  assert.notEqual(selected.api.transport, ChatCompletions.transport);
  assert.equal(selected.api.name, native.api.name);
  assert.equal(selected.api.baseURL, native.api.baseURL);
  assert.deepEqual(selected.api.nativeKeys, native.api.nativeKeys);
  assert.deepEqual(selected.options, native.options);
  assert.equal(JSON.stringify(selected).includes(dummyCredential), false);
  for (const [id, provider] of [["other", "synthetic"], [modelID, "other"]]) {
    const unwrapped = model(id, settings(url, provider));
    assert.equal(unwrapped.api.transport, undefined);
    assert.equal(unwrapped.api.name, native.api.name);
    assert.equal(unwrapped.auth.type, "key");
  }
});

test("execution clones only the HTTP timeout and forwards all other arguments", async () => {
  const native = ChatCompletions.transport;
  const originalExecute = native.execute;
  const prepared = Object.freeze({ request: {}, framing: {} }), runtime = {}, options = {};
  const input = Object.freeze({ marker: {}, http: Object.freeze({ body: { stream: true }, timeout: Object.freeze({
    headers: 100, chunk: 321, total: 654,
  }) }) });
  let seen;
  try {
    native.execute = (...args) => { seen = args; return Effect.succeed("native result"); };
    const selected = model(modelID, settings("http://127.0.0.1/v1"));
    assert.equal(await Effect.runPromise(selected.api.transport.execute(prepared, input, runtime, options)), "native result");
  } finally { native.execute = originalExecute; }
  assert.deepEqual(seen[0], { ...prepared, middleware: seen[0].middleware });
  assert.equal(typeof seen[0].middleware, "function");
  assert.equal(seen[2], runtime); assert.equal(seen[3], options);
  assert.notEqual(seen[1], input); assert.notEqual(seen[1].http, input.http);
  assert.deepEqual(seen[1], { ...input, http: { ...input.http, timeout: { ...input.http.timeout, headers: false } } });
  assert.equal(input.http.timeout.headers, 100);
  assert.equal(seen[1].http.body, input.http.body);
});

test("a queued Infinite request still streams after twenty minutes without a whole-request deadline", { timeout: 5000 }, async () => {
  const selected = model(modelID, settings("http://127.0.0.1/v1"));
  const input = request(selected, { total: false });
  let attempts = 0;
  const delayed = (httpRequest) => {
    attempts++;
    return Effect.sleep("20 minutes").pipe(Effect.map(() => HttpClientResponse.fromWeb(httpRequest,
      new Response(sse, { headers: { "content-type": "text/event-stream" } }))));
  };
  const program = Effect.gen(function* () {
    const fiber = yield* ai.stream(input).pipe(Stream.runCollect, Effect.forkChild);
    yield* TestClock.adjust("20 minutes");
    return yield* Fiber.join(fiber);
  }).pipe(Effect.provide(AI.layerMiddleware(delayed)),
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
  await assert.rejects(Effect.runPromise(execute(request(model(modelID, settings(endpoint)), { total: 50 }))),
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
  const input = request(model(modelID, settings(endpoint)), { total: 650, chunk: 2000 });
  await assert.rejects(Effect.runPromise(execute(input)), /Timed out waiting for the response to complete/);
});
test("chunk deadline remains enforced after headers", { timeout: 5000 }, async (t) => {
  const endpoint = await fixture(t, (_, res) => { res.writeHead(200, { "content-type": "text/event-stream" }); res.flushHeaders(); });
  await assert.rejects(Effect.runPromise(execute(request(model(modelID, settings(endpoint)), { chunk: 50 }))),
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
  const input = request(model(modelID, settings(endpoint)), { total: false });
  const fiber = Effect.runFork(execute(input));
  await received.promise;
  await Effect.runPromise(Fiber.interrupt(fiber));
  await closed.promise;
});

for (const [source, overrides, expected] of [
  ["explicit request key", { apiKey: "request-dummy" }, "Bearer request-dummy"],
  ["explicit HTTP header", { http: { headers: { Authorization: "Custom fixture" } } }, "Custom fixture"],
]) {
  test("native " + source + " takes precedence over the model credential", { timeout: 5000 }, async (t) => {
    let valid;
    const endpoint = await fixture(t, (req, res) => {
      valid = req.headers.authorization === expected;
      res.writeHead(200, { "content-type": "text/event-stream" });
      res.end(sse);
    });
    const selected = model(modelID, settings(endpoint));
    const input = ai.request({ model: selected, prompt: "fixture prompt", ...overrides });
    await Effect.runPromise(execute(input));
    assert.equal(valid, true);
  });
}
