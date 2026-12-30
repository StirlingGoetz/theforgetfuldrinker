import { model as nativeModel } from "@opencode/ai/providers/openai-compatible";
import { Secret } from "@opencode/ai";
import { ChatCompletions } from "@opencode/ai/apis";
import { Deferred, Effect, Stream } from "effect";
import { Headers, HttpClientRequest, HttpClientResponse } from "effect/http";

const ERROR_BODY_TIMEOUT_MS = 600_000;

// Install the deadline before hooks can consume the upstream error stream.
// All readers share the returned response's normal cached body accessors.
function boundErrorBody(middleware, cancelled) {
  return (request, next) => {
    const forward = (input) => next(input).pipe(Effect.flatMap((response) => {
      if (response.status < 400) return Effect.succeed(response);
      return Effect.gen(function* () {
        const stop = Effect.raceFirst(Effect.sleep(ERROR_BODY_TIMEOUT_MS), Deferred.await(cancelled));
        const body = yield* Stream.toReadableStreamEffect(response.stream.pipe(Stream.interruptWhen(stop)));
        const bounded = HttpClientResponse.fromWeb(response.request, new Response(body, {
          status: response.status,
          headers: response.headers,
        }));
        return Object.create(bounded, {
          url: { value: response.url },
          headers: { value: response.headers },
          cookies: { get: () => response.cookies },
          remoteAddress: { value: response.remoteAddress },
        });
      });
    }));
    if (!middleware) return forward(request);
    // 2.7 rewraps response.stream after middleware. Replay the hook's cached
    // bytes so a reader that inspected the diagnostic does not consume it.
    return middleware(request, forward).pipe(Effect.flatMap((response) => {
      if (response.status < 400) return Effect.succeed(response);
      return response.arrayBuffer.pipe(
        Effect.timeout(ERROR_BODY_TIMEOUT_MS),
        Effect.catch(() => Effect.succeed(null)),
        Effect.map((body) => HttpClientResponse.fromWeb(response.request, new Response(body, {
          status: response.status,
          headers: response.headers,
        }))),
      );
    }));
  };
}

// Resolver-level provider deadlines have already been applied at this boundary.
// Preserve the native request format, cancellation and streaming behavior.
export function model(modelID, settings) {
  const base = nativeModel(modelID, settings);
  if (modelID !== "infinite:small:vision" || settings.provider !== "synthetic") return base;
  // The CLI and file-loaded SDK have separate Secret classes. Keep the
  // credential inside the creating SDK and apply it only at request preparation.
  const api = ChatCompletions.with({ baseURL: base.api.baseURL, metadataKey: base.api.metadataKey });
  const native = api.transport;
  const credential = base.auth.type === "key" ? base.auth.key : undefined;
  return {
    ...base,
    auth: credential ? { type: "none" } : base.auth,
    api: {
      ...api,
      nativeKeys: base.api.nativeKeys,
      transport: {
        ...native,
        prepare(input) {
          return native.prepare(input).pipe(Effect.map((prepared) => {
            if (!credential || Headers.has(prepared.request.headers, "authorization")) return prepared;
            return { ...prepared, request: HttpClientRequest.bearerToken(prepared.request, Secret.value(credential)) };
          }));
        },
        execute(prepared, request, runtime, options) {
          return Effect.gen(function* () {
            const cancelled = yield* Deferred.make();
            const timeout = request.http?.timeout;
            return yield* native.execute({
              ...prepared,
              middleware: boundErrorBody(prepared.middleware, cancelled),
            }, {
              ...request,
              http: {
                ...request.http,
                timeout: {
                  ...(typeof timeout === "object" ? timeout : { total: timeout }),
                  headers: false,
                },
              },
            }, runtime, options).pipe(Effect.onError(() => Deferred.succeed(cancelled, undefined)));
          });
        },
      },
    },
  };
}
