import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { describe, test } from "node:test";
import { workspaceImportClosure } from "./workspace-import-closure.test.helpers.ts";

function fixture(run: (root: string, put: (path: string, text: string) => void) => void): void {
	const root = mkdtempSync(join(tmpdir(), "offline-import-closure-"));
	const put = (path: string, text: string) => {
		mkdirSync(dirname(join(root, path)), { recursive: true });
		writeFileSync(join(root, path), text);
	};
	try {
		run(root, put);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
}

describe("offline workspace import closure", () => {
	test("walks nested relative imports/reexports, workspace default/types exports and cycles", () =>
		fixture((root, put) => {
			put("entry.ts", 'import "./nested/first"; import "@forgetfuldrinker/example";');
			put("nested/first.ts", 'export * from "./second.js";');
			put("nested/second.ts", 'import "../entry.ts"; export const value = 1;');
			put(
				"packages/example/package.json",
				JSON.stringify({
					name: "@forgetfuldrinker/example",
					exports: { ".": { types: "./src/types.ts", default: "./src/index.ts" } },
				}),
			);
			put("packages/example/src/index.ts", 'export * from "./network.ts";');
			put("packages/example/src/types.ts", "export type Value = string;");
			put(
				"packages/example/src/network.ts",
				'export const network = () => fetch("https://example.invalid");',
			);
			const closure = workspaceImportClosure(root, join(root, "entry.ts"));
			assert.deepEqual([...closure.keys()].map((path) => path.slice(root.length + 1)).sort(), [
				"entry.ts",
				"nested/first.ts",
				"nested/second.ts",
				"packages/example/src/index.ts",
				"packages/example/src/network.ts",
				"packages/example/src/types.ts",
			]);
			assert.match(closure.get(join(root, "packages/example/src/network.ts"))!, /fetch\(/);
		}));
	test("follows literal dynamic imports and CommonJS requires without executing them", () =>
		fixture((root, put) => {
			put("entry.ts", 'import("./dynamic.ts"); require("./required.ts");');
			put("dynamic.ts", 'throw new Error("must not execute");');
			put("required.ts", "export const value = 1;");
			assert.equal(workspaceImportClosure(root, join(root, "entry.ts")).size, 3);
		}));
	test("missing relative targets fail closed", () =>
		fixture((root, put) => {
			put("entry.ts", 'export * from "./missing.ts";');
			assert.throws(
				() => workspaceImportClosure(root, join(root, "entry.ts")),
				/Unresolved workspace import/,
			);
		}));
	test("missing workspace export targets fail closed", () =>
		fixture((root, put) => {
			put("entry.ts", 'import "@forgetfuldrinker/example";');
			put(
				"packages/example/package.json",
				JSON.stringify({
					name: "@forgetfuldrinker/example",
					exports: { ".": { default: "./missing.ts" } },
				}),
			);
			assert.throws(
				() => workspaceImportClosure(root, join(root, "entry.ts")),
				/Unresolved workspace import/,
			);
		}));
	test("unknown workspace packages fail closed", () =>
		fixture((root, put) => {
			put("entry.ts", 'import "@forgetfuldrinker/missing";');
			assert.throws(
				() => workspaceImportClosure(root, join(root, "entry.ts")),
				/Unknown workspace import/,
			);
		}));
	test("nonliteral imports fail closed rather than silently truncating the graph", () =>
		fixture((root, put) => {
			put("entry.ts", 'const target = "./hidden.ts"; import(target);');
			assert.throws(
				() => workspaceImportClosure(root, join(root, "entry.ts")),
				/Nonliteral import/,
			);
		}));
	test("comment and ordinary string import lookalikes do not create graph edges", () =>
		fixture((root, put) => {
			put(
				"entry.ts",
				'// import "./missing.ts"\nexport const text = "import(\\"./also-missing.ts\\")";',
			);
			assert.equal(workspaceImportClosure(root, join(root, "entry.ts")).size, 1);
		}));
	test("physical aliases deduplicate and terminate cycles", () =>
		fixture((root, put) => {
			put("entry.ts", 'import "./alias.ts";');
			put("nested.ts", 'import "./entry.ts"; export const value = 1;');
			symlinkSync(join(root, "nested.ts"), join(root, "alias.ts"));
			const closure = workspaceImportClosure(root, join(root, "entry.ts"));
			assert.deepEqual(
				[...closure.keys()].sort(),
				[join(root, "entry.ts"), join(root, "nested.ts")].sort(),
			);
		}));
	test("symlink targets outside the workspace fail closed", () =>
		fixture((root, put) => {
			const outside = mkdtempSync(join(tmpdir(), "offline-import-outside-"));
			try {
				writeFileSync(
					join(outside, "network.ts"),
					'export const network = () => fetch("https://example.invalid");',
				);
				put("entry.ts", 'import "./escape.ts";');
				symlinkSync(join(outside, "network.ts"), join(root, "escape.ts"));
				assert.throws(
					() => workspaceImportClosure(root, join(root, "entry.ts")),
					/Import escapes workspace/,
				);
			} finally {
				rmSync(outside, { recursive: true, force: true });
			}
		}));
	test("absolute imports fail closed rather than becoming external leaves", () =>
		fixture((root, put) => {
			put("entry.ts", 'import "/tmp/network.ts";');
			assert.throws(
				() => workspaceImportClosure(root, join(root, "entry.ts")),
				/Absolute or file import/,
			);
		}));
	test("file URL imports fail closed rather than becoming external leaves", () =>
		fixture((root, put) => {
			put("entry.ts", 'import "file:///tmp/network.ts";');
			assert.throws(
				() => workspaceImportClosure(root, join(root, "entry.ts")),
				/Absolute or file import/,
			);
		}));
	test("private import aliases fail closed", () =>
		fixture((root, put) => {
			put("entry.ts", 'import "#hidden";');
			assert.throws(
				() => workspaceImportClosure(root, join(root, "entry.ts")),
				/Unsupported private or URL import/,
			);
		}));
	test("HTTPS imports fail closed", () =>
		fixture((root, put) => {
			put("entry.ts", 'import "https://example.invalid/network.js";');
			assert.throws(
				() => workspaceImportClosure(root, join(root, "entry.ts")),
				/Unsupported private or URL import/,
			);
		}));
	test("data URL imports fail closed", () =>
		fixture((root, put) => {
			put("entry.ts", 'import "data:text/javascript,fetch()";');
			assert.throws(
				() => workspaceImportClosure(root, join(root, "entry.ts")),
				/Unsupported private or URL import/,
			);
		}));
	test("require aliases fail closed", () =>
		fixture((root, put) => {
			put("entry.ts", 'const load = require; load("./hidden.ts");');
			assert.throws(
				() => workspaceImportClosure(root, join(root, "entry.ts")),
				/Unsupported CommonJS loader reference/,
			);
		}));
	test("createRequire loader imports fail closed", () =>
		fixture((root, put) => {
			put(
				"entry.ts",
				'import { createRequire } from "node:module"; const load = createRequire(import.meta.url); load("./hidden.ts");',
			);
			assert.throws(
				() => workspaceImportClosure(root, join(root, "entry.ts")),
				/Unsupported CommonJS loader module/,
			);
		}));
	test("module.require loaders fail closed", () =>
		fixture((root, put) => {
			put("entry.ts", 'module.require("./hidden.ts");');
			assert.throws(
				() => workspaceImportClosure(root, join(root, "entry.ts")),
				/Unsupported CommonJS loader reference/,
			);
		}));
	test("computed module require loaders fail closed", () =>
		fixture((root, put) => {
			put("entry.ts", 'module["require"]("./hidden.ts");');
			assert.throws(
				() => workspaceImportClosure(root, join(root, "entry.ts")),
				/Unsupported CommonJS loader reference/,
			);
		}));
});
