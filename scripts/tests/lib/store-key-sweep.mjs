#!/usr/bin/env node
// ATDD Story 2.3 — AC1 key-hygiene sweep machine (test-design-story-2-3.md
// contract pin-down §H; R-002). TEST INFRASTRUCTURE (not production code):
// scans a corpus of app sources for key-material leak channels and prints
// vacuity-visible counters. Three channels, per §H:
//   (1) files scanned  — must be > 0, else FAIL naming the emptiness
//       (loop §3 no-false-green #2: an empty sweep corpus is RED, never a pass);
//       when a data-layer root is declared it must contribute > 0 files
//       (the sweep's whole subject is the data layer).
//   (2) log × key      — log-call statements referencing key-named identifiers:
//       must be 0 (the key is never logged; planted-needle fixtures prove this fires).
//   (3) export/backup × key — statements on share/file/backup/snapshot channels
//       adjacent to key references: must be 0 (the key is never exported or backed up).
//     NOTE: the JavaScript `export` keyword is NOT an export-channel token
//     (every exported key-named helper would false-fire); the channel = the
//     share-out/file/backup/snapshot machinery (AC1's "export artifact/backup path").
//
// Step-6a hardening (evasion-class expansion, design *automate row): channel
// co-occurrence is evaluated per STATEMENT SPAN, not per single line — a leak
// written as a multi-line call (channel token on the opening line, key-named
// argument on a continuation line) is the same leak. Span tracking is
// string/comment/template-literal aware (parens inside strings, comments and
// template literal TEXT never extend a statement; parens inside template
// ${expressions} do), so completed statements never bleed into neighbors:
// planted multiline needles fire NAMED while adjacency clean-control traps
// (comment/string parens, reverse adjacency, non-channel multi-line shapes)
// stay 0/0. Span-1 statements are byte-identical to the pre-hardening
// semantics: a span begins where the pre-hardening scanner would have fired
// (channel token on the FULL line, comments included — mentions in comments
// remain findings exactly as before), and spans extend only on code-level
// parenthesis imbalance. Counter added: multiline channel statements
// inspected (vacuity-visible; the planted multiline corpora prove > 0).
//
// Known-limitation classes (recorded, grep-class bounds — never silent):
//   - alias handoff (`const k = dbKey; console.log(k)`) needs symbol tracking;
//   - assembled material (`"ab.." + "cd.."` building a 64-hex) needs entropy
//     scanning; the single-literal 64-hex channel below stays line-scoped;
//   - bracket-notation channel spelling (console["log"]) bypasses the token
//     regex (same class as pre-hardening);
//   - regex-literal paren content is lexed by heuristic (a `/` after an
//     operand boundary is skipped to its closing slash); a pathological
//     division-shaped line could mis-lex — spans are capped (MAX_SPAN_LINES)
//     so a lexer slip can never swallow a whole file.
// Usage: node scripts/tests/lib/store-key-sweep.mjs [--require-dir <path>] <root>...
// Exit 1 on any violation or emptiness; per-offender lines name file + channel.

import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const args = process.argv.slice(2);
const roots = [];
const requiredDirs = [];
for (let i = 0; i < args.length; i++) {
	if (args[i] === "--require-dir") requiredDirs.push(args[++i]);
	else roots.push(args[i]);
}

const KEY_RE =
	/\b(dbKey|databaseKey|keyMaterial|pragmaKey|storeKey|secureKey|cipherKey|encryptionKey|keyHex|key_?material|_?KEY_[A-Z0-9]*)\b/i;
const LOG_RE = /\b(console\.(log|debug|info|warn|error|trace)|logger\.[a-z]+)\s*\(/;
const EXPORT_CHANNEL_RE =
	/\b(Share\.share|shareAsync|writeAsStringAsync|FileSystem\.|StorageAccessFramework|MediaLibrary\.|@react-native-community\/cli-platform-android|backup|Backup|snapshot|Snapshot|toBackup|writeBackup|exportSnapshot)\b/;
const SIXTYFOUR_HEX_RE = /['"`][0-9a-f]{64}['"`]/;
const MAX_SPAN_LINES = 40;

function walk(dir) {
	const out = [];
	let entries;
	try {
		entries = readdirSync(dir);
	} catch {
		return out;
	}
	for (const name of entries) {
		const full = join(dir, name);
		if (statSync(full).isDirectory()) out.push(...walk(full));
		else out.push(full);
	}
	return out;
}

function collect(root) {
	return walk(root).filter(
		(f) =>
			/\.(ts|tsx|js|jsx)$/.test(f) &&
			!f.includes(".test.") &&
			!f.includes(".render.test.") &&
			!f.endsWith(".d.ts") &&
			!f.includes("node_modules"),
	);
}

const failures = [];
const perRootCounts = [];
for (const root of roots) {
	const files = collect(root);
	perRootCounts.push({ root, files });
}
const allFiles = perRootCounts.flatMap((c) => c.files);

if (allFiles.length === 0) {
	failures.push(
		`corpus emptiness: no scannable source files under [${roots.join(", ")}] — the sweep would pass vacuously (loop §3 no-false-green #2); RED names the emptiness`,
	);
}
for (const required of requiredDirs) {
	const contributed = perRootCounts
		.filter((c) => c.root.startsWith(required))
		.flatMap((c) => c.files).length;
	if (contributed === 0) {
		failures.push(
			`corpus emptiness: data-layer root contributed 0 scannable files (${required} or a subtree under it must exist — the sweep's subject IS the data layer; RED names the emptiness)`,
		);
	}
}

// --- Statement-span lexer --------------------------------------------------
// Per-line parenthesis deltas over CODE ONLY: strings, template literal text,
// and comments never extend a statement. Template ${expressions} are code.
// Regex literals are skipped by operand-boundary heuristic. The delta feeds
// the span tracker: a span stays open while the balance is positive.
function parenDeltas(lines) {
	const deltas = new Array(lines.length).fill(0);
	let state = "code"; // code | lineComment | blockComment | single | double | template
	let templateExprDepth = 0; // brace depth inside a template ${expression}
	let operandBoundary = true; // true where a value (or regex) may start
	for (let i = 0; i < lines.length; i++) {
		const line = lines[i];
		let j = 0;
		while (j < line.length) {
			const ch = line[j];
			const nx = j + 1 < line.length ? line[j + 1] : "";
			if (state === "lineComment") break; // rest of line is comment
			if (state === "blockComment") {
				if (ch === "*" && nx === "/") {
					state = "code";
					j += 2;
				} else j += 1;
				continue;
			}
			if (state === "single" || state === "double") {
				if (ch === "\\") j += 2;
				else if ((state === "single" && ch === "'") || (state === "double" && ch === '"')) {
					state = "code";
					j += 1;
				} else j += 1;
				continue;
			}
			if (state === "template") {
				if (ch === "\\") j += 2;
				else if (ch === "`") {
					state = "code";
					j += 1;
				} else if (ch === "$" && nx === "{") {
					templateExprDepth = 1;
					state = "code";
					j += 2;
					operandBoundary = true;
				} else j += 1;
				continue;
			}
			// state === "code"
			if (ch === "/" && nx === "/") {
				break;
			} // line comment: rest ignored
			if (ch === "/" && nx === "*") {
				state = "blockComment";
				j += 2;
				continue;
			}
			if (ch === "'") {
				state = "single";
				j += 1;
				operandBoundary = false;
				continue;
			}
			if (ch === '"') {
				state = "double";
				j += 1;
				operandBoundary = false;
				continue;
			}
			if (ch === "`") {
				state = "template";
				j += 1;
				operandBoundary = false;
				continue;
			}
			if (ch === "/" && operandBoundary) {
				// Regex-literal heuristic: skip to the closing unescaped slash (in-line only).
				let k = j + 1;
				let inClass = false;
				while (k < line.length) {
					const rc = line[k];
					if (rc === "\\") k += 2;
					else if (rc === "[") {
						inClass = true;
						k += 1;
					} else if (rc === "]") {
						inClass = false;
						k += 1;
					} else if (rc === "/" && !inClass) break;
					else k += 1;
				}
				j = k < line.length ? k + 1 : line.length; // consume closing slash or bail to EOL
				operandBoundary = false;
				continue;
			}
			if (ch === "(") {
				deltas[i] += 1;
				operandBoundary = true;
				j += 1;
				continue;
			}
			if (ch === ")") {
				deltas[i] -= 1;
				operandBoundary = false;
				j += 1;
				continue;
			}
			if (templateExprDepth > 0) {
				if (ch === "{") {
					templateExprDepth += 1;
					j += 1;
					operandBoundary = true;
					continue;
				}
				if (ch === "}") {
					templateExprDepth -= 1;
					j += 1;
					if (templateExprDepth === 0) {
						state = "template";
						operandBoundary = false;
					} else operandBoundary = false;
					continue;
				}
			}
			if (!/\s/.test(ch)) {
				// After identifiers/literals a '/' is division; after operators it opens a regex.
				operandBoundary = "=(:,[!&|?;{}+-*%^~<>".includes(ch) || ch === ",";
			}
			j += 1;
		}
	}
	return deltas;
}

let logCoSites = 0;
let channelCoSites = 0;
let hex64Sites = 0;
let multilineSpans = 0;
const offenders = [];
/** Gate convention: failures NAME the offending line content (trimmed, capped) — as
 * check-purity names the import specifier and the strings gate names the literal.
 * Planted needles are self-evidently fictional (§B), so naming them is safe and
 * proves the sweep can fire on identifiable material. */
function nameLine(line) {
	const trimmed = line.trim();
	return trimmed.length > 160 ? `${trimmed.slice(0, 157)}...` : trimmed;
}
for (const root of roots) {
	for (const file of collect(root)) {
		const lines = readFileSync(file, "utf8").split("\n");
		const deltas = parenDeltas(lines);
		for (let i = 0; i < lines.length; i++) {
			const line = lines[i];
			const logHit = LOG_RE.test(line);
			const channelHit = EXPORT_CHANNEL_RE.test(line);
			if (logHit || channelHit) {
				// Extend the span while the statement's parens stay open (code-only
				// counting); a completed statement is a span of exactly 1 line —
				// byte-identical to the pre-hardening same-line semantics.
				let end = i;
				let balance = 0;
				for (let k = i; k < lines.length && k - i < MAX_SPAN_LINES; k++) {
					balance += deltas[k];
					end = k;
					if (balance <= 0) break;
				}
				const spanText = lines.slice(i, end + 1).join("\n");
				if (end > i) multilineSpans += 1;
				const keyShape = KEY_RE.test(spanText) || SIXTYFOUR_HEX_RE.test(spanText);
				// Offender naming must carry the span CONTENT (capped): a fired span's
				// offending content — planted needles are arbitrary marker strings that
				// word-boundary key regexes deliberately do NOT match (FIXT_PLANTED_…
				// reads as one word) — is named from the span's own lines, never just
				// the channel's opening line (planted-needle NAMED-firing proof).
				const spanLines = lines.slice(i, end + 1).map((l) => nameLine(l));
				const evidence = spanLines
					.slice(0, 6)
					.join(" ⇐ ")
					.concat(spanLines.length > 6 ? ` ⇐ …(+${spanLines.length - 6} more lines in span)` : "");
				if (logHit && keyShape) {
					logCoSites += 1;
					offenders.push(
						`${relative(process.cwd(), file)}:${i + 1} [log×key${end > i ? ` multiline-span ${i + 1}-${end + 1}` : ""}] ${nameLine(line)} ⇒ ${evidence}`,
					);
				}
				if (channelHit && keyShape) {
					channelCoSites += 1;
					offenders.push(
						`${relative(process.cwd(), file)}:${i + 1} [export/backup×key${end > i ? ` multiline-span ${i + 1}-${end + 1}` : ""}] ${nameLine(line)} ⇒ ${evidence}`,
					);
				}
				// A multi-line statement is consumed as ONE site — lines inside its
				// span are not re-scanned for channel hits (no double counting).
				if (end > i) i = end;
			}
			// Key-shaped 64-hex literals carry the canonical-form leak scent wherever they sit.
			if (SIXTYFOUR_HEX_RE.test(line)) {
				hex64Sites += 1;
				offenders.push(
					`${relative(process.cwd(), file)}:${i + 1} [64-hex literal] ${nameLine(line)} (canonical key material is generated at runtime only; §B)`,
				);
			}
		}
	}
}

console.log(
	`[store-key-sweep] files scanned: ${allFiles.length}; log×key sites: ${logCoSites}; export/backup×key sites: ${channelCoSites}; 64-hex literal sites: ${hex64Sites}`,
);
console.log(`[store-key-sweep] multiline channel statements inspected: ${multilineSpans}`);
if (offenders.length > 0) {
	for (const o of offenders) failures.push(o);
}
if (failures.length > 0) {
	for (const f of failures) console.error(`VIOLATION: store-key-sweep: ${f}`);
	process.exit(1);
}
console.log(
	`PASS: store-key-sweep: ${allFiles.length} files scanned; key never logged/exported/backed-up (channels 0/0; no key-shaped literals)`,
);
