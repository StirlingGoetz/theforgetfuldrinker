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

// ---------------------------------------------------------------------------
// Character tokenizer: classifies every char as code / comment / string.
// Provides (a) a masked code copy (comments + string literals -> spaces,
// length-preserving) and (b) recorded string-literal spans for value lookups.
// ---------------------------------------------------------------------------

function tokenize(src) {
	const n = src.length;
	const masked = src.split("");
	const strings = [];
	const maskRange = (a, b) => {
		for (let k = a; k < b; k++) if (masked[k] !== "\n") masked[k] = " ";
	};
	let i = 0;
	while (i < n) {
		const pair = src.slice(i, i + 2);
		if (pair === "//") {
			let j = src.indexOf("\n", i);
			if (j === -1) j = n;
			maskRange(i, j);
			i = j;
			continue;
		}
		if (pair === "/*") {
			let j = src.indexOf("*/", i + 2);
			j = j === -1 ? n : j + 2;
			maskRange(i, j);
			i = j;
			continue;
		}
		const c = src[i];
		// Contraction-safe ASCII apostrophe (Story 2.2 step-8 remediation, review
		// EC-4/BH-6): a `'` flanked IMMEDIATELY by letters on both sides is a
		// textual contraction ("Couldn't", "they're" — ordinary English inside JSX
		// text), never a string delimiter. Without this rule an apostrophe in JSX
		// prose opens a bogus string span that eats text: ODD apostrophe counts in
		// a file mask everything to EOF (a violation escapes entirely); EVEN counts
		// garble the span the externalized-strings gate later reports. Code-side
		// this is safe: in valid TS/JS a delimiting `'` is never letter-flanked on
		// both sides (an identifier touching a quote is a syntax error).
		if (
			c === "'" &&
			i > 0 &&
			i + 1 < n &&
			/\p{L}/u.test(src[i - 1]) &&
			/\p{L}/u.test(src[i + 1])
		) {
			i++;
			continue;
		}
		if (c === "'" || c === '"' || c === "`") {
			const quote = c;
			let j = i + 1;
			let content = "";
			while (j < n && src[j] !== quote) {
				if (src[j] === "\\" && j + 1 < n) {
					content += src[j + 1];
					j += 2;
				} else {
					content += src[j];
					j++;
				}
			}
			strings.push({ start: i, end: Math.min(j, n - 1), quote, content });
			maskRange(i, Math.min(j + 1, n));
			i = j + 1;
			continue;
		}
		i++;
	}
	return { code: masked.join(""), strings };
}

// Masked-code copy of a source file: comments and string literals replaced by
// spaces (length-preserving). Used by gates that ban CODE usages (e.g. the
// network-ban gate) without matching comments/string literals (Story 1.4).
export function maskedSource(absFile) {
	return tokenize(fs.readFileSync(absFile, "utf8")).code;
}

// Full tokenizer result for gates that need both channels: the masked code copy
// (comments + strings -> spaces) AND the recorded string-literal table
// ({ start, end, quote, content }) — e.g. the token-only styling gate reads
// className/style string contents without ever matching inside comments.
// Additive export (Story 2.1); maskedSource semantics unchanged.
export function classifySource(absFile) {
	return tokenize(fs.readFileSync(absFile, "utf8"));
}

// Masked-code copies of every top-level template-literal ${...} interpolation
// body in a file. Template prose stays masked; only the code INSIDE ${...}
// bodies is exposed (Story 1.4 network-ban: `` `${fetch(u)}` `` must not be
// invisible while still never flagging prose). Nested strings/templates are
// honored (their braces never disturb depth counting — they are masked).
export function* interpolationBodies(absFile) {
	const src = fs.readFileSync(absFile, "utf8");
	const { strings } = tokenize(src);
	for (const s of strings) {
		if (s.quote !== "`") continue;
		const inner = src.slice(s.start + 1, s.end);
		const masked = tokenize(inner).code;
		const n = inner.length;
		let i = 0;
		while (i < n - 1) {
			if (masked[i] === "$" && masked[i + 1] === "{") {
				const bodyStart = i + 2;
				let depth = 1;
				let j = bodyStart;
				while (j < n && depth > 0) {
					if (masked[j] === "{") depth++;
					else if (masked[j] === "}") depth--;
					if (depth === 0) break;
					j++;
				}
				yield tokenize(inner.slice(bodyStart, j)).code;
				i = j + 1;
			} else {
				i++;
			}
		}
	}
}

// Given the ORIGINAL source (strings intact), the mask position where a specifier
// slot ends, and the tokenized string table, return the specifier value.
function specifierAfter(src, strings, slotEnd) {
	let pos = slotEnd;
	while (pos < src.length && /\s/.test(src[pos])) pos++;
	const ch = src[pos];
	if (ch !== "'" && ch !== '"' && ch !== "`") return null;
	const entry = strings.find((s) => s.start === pos);
	if (!entry) return null;
	return {
		value: entry.content,
		interpolated: entry.quote === "`" && entry.content.includes("${"),
	};
}

// Extract import/export-from/require/dynamic-import specifiers from a source file.
// Handles multi-line and zero-whitespace clauses; ignores comments and string
// literals entirely (no false matches from documentation quoting imports).
//
// Known limitation (documented in docs/monorepo.md): specifiers built from
// interpolations (`` `...${x}...` ``) and code inside template interpolations are
// not scanned — dynamic composition cannot be statically attributed.
export function collectSpecifiers(absFile) {
	const src = fs.readFileSync(absFile, "utf8");
	const { code, strings } = tokenize(src);
	const specifiers = [];

	// 1) import/export ... from "x" (multi-line allowed; no assignment between
	//    keyword and `from` so variable named `from` cannot false-match).
	const fromRe = /\b(?:import|export)\b[^;=]*?\bfrom\b/g;
	for (const m of code.matchAll(fromRe)) {
		const got = specifierAfter(src, strings, m.index + m[0].length);
		if (got && !got.interpolated) specifiers.push(got.value);
	}

	// 2) side-effect import "x"  /  dynamic import("x")  /  require("x")
	const callRe = /\bimport\s*\(|\bimport\b|\brequire\s*\(/g;
	for (const m of code.matchAll(callRe)) {
		const kw = m[0].startsWith("require") ? "require" : "import";
		const isCall = m[0].includes("(");
		if (kw === "import" && !isCall) {
			// bare `import` opening a declaration: if it's an import...from statement,
			// arm 1 already collected the specifier — skip to avoid duplication.
			const tail = code.slice(m.index).match(/^import\b[^;=]*?\bfrom\b/);
			if (tail) continue;
		}
		const got = specifierAfter(src, strings, m.index + m[0].length);
		if (got && !got.interpolated) specifiers.push(got.value);
	}

	return specifiers;
}

// ---------------------------------------------------------------------------
// JSONC reader: strips comments + trailing commas WITHOUT touching string
// contents (state-machine tokenizer, not regex).
// ---------------------------------------------------------------------------

export function readJsonc(absPath) {
	const src = fs.readFileSync(absPath, "utf8");
	const n = src.length;
	const out = src.split("");
	let i = 0;
	let inString = false;
	const maskRange = (a, b) => {
		for (let k = a; k < b; k++) if (out[k] !== "\n") out[k] = " ";
	};
	while (i < n) {
		const c = src[i];
		if (inString) {
			if (c === "\\") i += 2;
			else if (c === '"') {
				inString = false;
				i++;
			} else i++;
			continue;
		}
		if (c === '"') {
			inString = true;
			i++;
			continue;
		}
		const pair = src.slice(i, i + 2);
		if (pair === "//") {
			let j = src.indexOf("\n", i);
			if (j === -1) j = n;
			maskRange(i, j);
			i = j;
			continue;
		}
		if (pair === "/*") {
			let j = src.indexOf("*/", i + 2);
			j = j === -1 ? n : j + 2;
			maskRange(i, j);
			i = j;
			continue;
		}
		if (c === ",") {
			// trailing comma before } or ] (outside strings)
			let j = i + 1;
			while (j < n && /\s/.test(src[j]) && src[j] !== '"') j++;
			if (src[j] === "}" || src[j] === "]") out[i] = " ";
			i++;
			continue;
		}
		i++;
	}
	return JSON.parse(out.join(""));
}

// ---------------------------------------------------------------------------
// Workspace enumeration + safe readers
// ---------------------------------------------------------------------------

// All workspace manifests under target root: apps/* and packages/* (one level deep).
// Returns [{ relDir, absDir, name, manifest, parseError }]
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
			let manifest = null;
			let parseError = null;
			try {
				manifest = readJson(manifestPath);
			} catch (e) {
				parseError = e.message;
			}
			out.push({
				relDir: path.relative(root, absDir),
				absDir,
				name: manifest?.name,
				manifest,
				parseError,
			});
		}
	}
	return out;
}

const SKIP_DIRS = new Set([
	"node_modules",
	"dist",
	"build",
	".turbo",
	"coverage",
	".expo",
	".git",
	// story worktrees live under <repo>/.worktrees/ (loop manual §3) — never scan them
	".worktrees",
	// Kilo agent tooling local state (own package-lock + node_modules) — not project source
	".kilo",
]);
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

// Recursive ALL-files walk (does not descend into SKIP_DIRS). For config/lockfile sweeps.
export function* walkAllFiles(dir) {
	const entries = fs.readdirSync(dir, { withFileTypes: true });
	for (const entry of entries) {
		const abs = path.join(dir, entry.name);
		if (entry.isDirectory()) {
			if (!SKIP_DIRS.has(entry.name)) yield* walkAllFiles(abs);
		} else {
			yield abs;
		}
	}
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

export { SKIP_DIRS };
