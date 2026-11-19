// Test-only loader for the installed Expo decoder and the existing SDK boundary double.
// No production source is rewritten, and no Node decoder is substituted.
import { readFileSync } from "node:fs";
import { createRequire, registerHooks, stripTypeScriptTypes } from "node:module";
import { pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const decoderURL = pathToFileURL(require.resolve("expo/src/winter/TextDecoder.ts")).href;
const boundaryURL = new URL("./restore-transport.test.helpers.ts", import.meta.url).href;
const fileDoubleURL = `data:text/javascript,${encodeURIComponent(
	`export { BoundaryFile as File } from ${JSON.stringify(boundaryURL)};
export const FileMode = { ReadOnly: "r", ReadWrite: "rw", WriteOnly: "w", Append: "wa", Truncate: "wt" };`,
)}`;

registerHooks({
	resolve(specifier, context, nextResolve) {
		if (specifier === "expo-file-system" && context.parentURL?.endsWith("/restore-flow.ts"))
			return { url: fileDoubleURL, shortCircuit: true };
		return nextResolve(specifier, context);
	},
	load(url, context, nextLoad) {
		if (url === decoderURL)
			return {
				format: "module",
				source: stripTypeScriptTypes(readFileSync(new URL(url), "utf8"), {
					mode: "transform",
					sourceUrl: url,
				}),
				shortCircuit: true,
			};
		return nextLoad(url, context);
	},
});

// Imports definitions only, using exactly the URL selected for restore-flow's deferred import.
export async function initializeFileDouble() {
	return await import(fileDoubleURL);
}
