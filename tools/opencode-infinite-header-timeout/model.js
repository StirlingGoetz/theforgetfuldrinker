import { model as nativeModel } from "@opencode/ai/providers/openai-compatible";
import { LanguageModel } from "@opencode/ai";
import { Deferred, Effect, Stream } from "effect";
import { HttpClientResponse } from "effect/http";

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
    // A hook can supply its own response. Use its cached text accessor even when the hook already read it.
    return middleware(request, forward).pipe(Effect.map((response) => {
      if (response.status < 400) return response;
      const text = response.text.pipe(Effect.timeout(ERROR_BODY_TIMEOUT_MS));
      return Object.create(response, { text: { value: text } });
    }));
  };
}

// Resolver-level provider deadlines have already been applied at this boundary.
// Delegate all preparation, authentication, streaming and cancellation to native.
export function model(modelID, settings) {
  const base = nativeModel(modelID, settings);
  if (modelID !== "infinite:small:vision" || settings.provider !== "synthetic") return base;
  const native = base.route.transport;
  return LanguageModel.update(base, {
    route: base.route.with({
      transport: {
        ...native,
        execute(prepared, request, runtime, options) {
          return Effect.gen(function* () {
            const cancelled = yield* Deferred.make();
            return yield* native.execute({
              ...prepared,
              middleware: boundErrorBody(prepared.middleware, cancelled),
            }, {
              ...request,
              timeout: {
                ...(typeof request.timeout === "object" ? request.timeout : { total: request.timeout }),
                headers: false,
              },
            }, runtime, options).pipe(Effect.onError(() => Deferred.succeed(cancelled, undefined)));
          });
        },
      },
    }),
  });
}
