import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from "node:fs";
import { dirname, extname, isAbsolute, join, relative, resolve } from "node:path";
import { parse } from "@babel/parser";

const EXTENSIONS = [".ts", ".tsx", ".js", ".jsx", ".mts", ".cts", ".mjs", ".cjs", ".json"];
type Manifest = { name?: string; exports?: unknown; main?: string; types?: string };

/** Scan source, never execute it. External packages are terminal edges; workspace
 * sources (including both default and types export conditions) are traversed. */
export function workspaceImportClosure(root: string, entry: string): Map<string, string> {
	root = realpathSync(root);
	const packages = new Map<string, { directory: string; manifest: Manifest }>();
	for (const group of ["apps", "packages"]) {
		const base = join(root, group);
		if (!existsSync(base)) continue;
		for (const name of readdirSync(base)) {
			const directory = join(base, name);
			const path = join(directory, "package.json");
			if (!existsSync(path)) continue;
			const manifest = JSON.parse(readFileSync(path, "utf8")) as Manifest;
			if (manifest.name) {
				if (packages.has(manifest.name))
					throw new Error("Duplicate workspace package: " + manifest.name);
				packages.set(manifest.name, { directory, manifest });
			}
		}
	}
	function file(path: string): string {
		const candidates = [path];
		if ([".js", ".jsx", ".mjs", ".cjs"].includes(extname(path))) {
			candidates.push(path.slice(0, -extname(path).length) + ".ts");
			candidates.push(path.slice(0, -extname(path).length) + ".tsx");
		}
		if (!extname(path)) candidates.push(...EXTENSIONS.map((extension) => path + extension));
		candidates.push(...EXTENSIONS.map((extension) => join(path, "index" + extension)));
		const found = candidates.find(
			(candidate) => existsSync(candidate) && statSync(candidate).isFile(),
		);
		if (!found) throw new Error("Unresolved workspace import: " + path);
		const resolved = realpathSync(found);
		const inside = relative(root, resolved);
		if (inside.startsWith("..") || isAbsolute(inside))
			throw new Error("Import escapes workspace: " + found);
		return resolved;
	}
	function targets(value: unknown): string[] {
		if (typeof value === "string") return [value];
		if (Array.isArray(value)) return value.flatMap(targets);
		if (value && typeof value === "object") return Object.values(value).flatMap(targets);
		throw new Error("Unsupported or missing workspace export");
	}
	function imports(text: string, path: string): string[] {
		if (extname(path) === ".json") {
			JSON.parse(text);
			return [];
		}
		const tree = parse(text, { sourceType: "unambiguous", plugins: ["typescript", "jsx"] });
		const found = new Set<string>();
		function literal(value: unknown): void {
			const node = value as { type?: string; value?: unknown } | undefined;
			if (node?.type !== "StringLiteral" || typeof node.value !== "string") {
				throw new Error("Nonliteral import cannot be proven offline: " + path);
			}
			found.add(node.value);
		}
		function visit(value: unknown, parent?: Record<string, unknown>, key?: string): void {
			if (Array.isArray(value)) {
				for (const child of value) visit(child, parent, key);
				return;
			}
			if (!value || typeof value !== "object") return;
			const node = value as Record<string, unknown>;
			if (node.type === "MemberExpression") {
				const property = node.property as Record<string, unknown> | undefined;
				if (node.computed && property?.type === "StringLiteral" && property.value === "require") {
					throw new Error("Unsupported CommonJS loader reference: " + path);
				}
			}

			if (
				node.type === "Identifier" &&
				node.name === "require" &&
				!(parent?.type === "CallExpression" && key === "callee")
			) {
				throw new Error("Unsupported CommonJS loader reference: " + path);
			}

			if (
				["ImportDeclaration", "ExportNamedDeclaration", "ExportAllDeclaration"].includes(
					String(node.type),
				) &&
				node.source
			)
				literal(node.source);
			if (node.type === "ImportExpression") literal(node.source);
			if (node.type === "TSImportType") literal(node.argument);
			if (node.type === "TSExternalModuleReference") literal(node.expression);
			if (node.type === "CallExpression") {
				const callee = node.callee as Record<string, unknown> | undefined;
				if (
					callee?.type === "Import" ||
					(callee?.type === "Identifier" && callee.name === "require")
				) {
					literal((node.arguments as unknown[])[0]);
				}
			}
			for (const [key, child] of Object.entries(node)) {
				if (!["loc", "start", "end", "comments", "tokens"].includes(key)) visit(child, node, key);
			}
		}
		visit(tree);
		return [...found];
	}
	const closure = new Map<string, string>();
	const pending = [file(entry)];
	while (pending.length) {
		const path = pending.pop()!;
		if (closure.has(path)) continue;
		const text = readFileSync(path, "utf8");
		if (!text.trim()) throw new Error("Empty workspace import: " + path);
		closure.set(path, text);
		for (const specifier of imports(text, path)) {
			if (
				specifier.startsWith("#") ||
				(/^[a-z][a-z0-9+.-]*:/i.test(specifier) &&
					!specifier.startsWith("node:") &&
					!specifier.startsWith("file:"))
			) {
				throw new Error("Unsupported private or URL import: " + specifier);
			}
			if (specifier === "node:module" || specifier === "module") {
				throw new Error("Unsupported CommonJS loader module: " + specifier);
			}

			if (isAbsolute(specifier) || specifier.startsWith("file:")) {
				throw new Error("Absolute or file import cannot be proven within workspace: " + specifier);
			}
			if (specifier.startsWith(".")) {
				pending.push(file(resolve(dirname(path), specifier)));
				continue;
			}
			const name = specifier.startsWith("@")
				? specifier.split("/").slice(0, 2).join("/")
				: specifier.split("/")[0]!;
			const pkg = packages.get(name);
			if (!pkg) {
				if (specifier.startsWith("@forgetfuldrinker/"))
					throw new Error("Unknown workspace import: " + specifier);
				continue;
			}
			const subpath = specifier === name ? "." : "." + specifier.slice(name.length);
			const exports = pkg.manifest.exports;
			let value: unknown;
			if (
				exports &&
				typeof exports === "object" &&
				!Array.isArray(exports) &&
				Object.keys(exports).some((key) => key.startsWith("."))
			) {
				value = (exports as Record<string, unknown>)[subpath];
			} else if (subpath === ".") value = exports ?? pkg.manifest.main ?? pkg.manifest.types;
			if (!value) throw new Error("Unexported workspace import: " + specifier);
			for (const target of targets(value)) {
				if (!target.startsWith("./"))
					throw new Error("Unsupported workspace export target: " + target);
				pending.push(file(resolve(pkg.directory, target)));
			}
		}
	}
	return closure;
}
