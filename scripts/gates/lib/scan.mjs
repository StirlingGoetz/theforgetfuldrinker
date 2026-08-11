// Shared workspace-scanning helpers for hygiene gates (scripts/gates/).
import fs from "node:fs";
import path from "node:path";

export const DEP_SECTIONS = [
	"dependencies",
	"devDependencies",
	"peerDependencies",
	"optionalDependencies",
];

export function readJson(absPath) {
	return JSON.parse(fs.readFileSync(absPath, "utf8"));
}

// tsconfig.json is JSONC: strip // and /* */ comments plus trailing commas before parsing.
export function readJsonc(absPath) {
	const src = fs
		.readFileSync(absPath, "utf8")
		.replace(/\/\*[\s\S]*?\*\//g, "")
		.replace(/(^|[^:"'])\/\/[^\n"]*/g, "$1")
		.replace(/,(\s*[}\]])/g, "$1");
	return JSON.parse(src);
}

// All workspace manifests under target root: apps/* and packages/* (one level deep).
// Returns [{ relDir, absDir, name, manifest }]
export function workspacePackages(root) {
	const out = [];
	for (const group of ["apps", "packages"]) {
		const base = path.join(root, group);
		if (!fs.existsSync(base)) continue;
		for (const entry of fs.readdirSync(base, { withFileTypes: true })) {
			if (!entry.isDirectory()) continue;
			const absDir = path.join(base, entry.name);
			const manifestPath = path.join(absDir, "package.json");
			if (!fs.existsSync(manifestPath)) continue;
			const manifest = readJson(manifestPath);
			out.push({ relDir: path.relative(root, absDir), absDir, name: manifest.name, manifest });
		}
	}
	return out;
}

const SKIP_DIRS = new Set(["node_modules", "dist", "build", ".turbo", "coverage", ".expo", ".git"]);
const SOURCE_EXTS = new Set([".ts", ".tsx", ".mts", ".cts", ".js", ".jsx", ".mjs", ".cjs"]);

// Recursive source-file walk (does not descend into SKIP_DIRS).
export function* walkSources(dir) {
	const entries = fs.readdirSync(dir, { withFileTypes: true });
	for (const entry of entries) {
		const abs = path.join(dir, entry.name);
		if (entry.isDirectory()) {
			if (!SKIP_DIRS.has(entry.name)) yield* walkSources(abs);
		} else if (SOURCE_EXTS.has(path.extname(entry.name))) {
			yield abs;
		}
	}
}

// Extract import/export-from/require/dynamic-import specifiers from a source file.
export function collectSpecifiers(absFile) {
	const src = fs.readFileSync(absFile, "utf8");
	const specifiers = [];
	const re =
		/(?:import\s*(?:[^;'"()\n]*?\sfrom\s*)?|export\s[^;'"()\n]*?\sfrom\s*|require\(\s*|import\(\s*)["']([^"']+)["']/g;
	for (const m of src.matchAll(re)) specifiers.push(m[1]);
	return specifiers;
}

export function makeReporter(gateName) {
	const violations = [];
	return {
		violations,
		add(subject, detail) {
			violations.push(`VIOLATION: ${gateName}: ${subject}: ${detail}`);
		},
		finish(passLine) {
			if (violations.length > 0) {
				for (const v of violations) console.error(v);
				process.exit(1);
			}
			console.log(`PASS: ${gateName}: ${passLine}`);
		},
	};
}
