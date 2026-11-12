import { model as nativeModel } from "@opencode/ai/providers/openai-compatible";
import { LanguageModel } from "@opencode/ai";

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
          return native.execute(prepared, {
            ...request,
            http: { ...request.http, headerTimeout: 600_000 },
          }, runtime, options);
        },
      },
    }),
  });
}
