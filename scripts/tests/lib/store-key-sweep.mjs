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
// Step-6b remediation (bounce #1, findings F-6b-1/F-6b-2 — see
// _bmad-output/test-artifacts/test-review-story-2-3.md, replay corpora recorded
// there and homed durable under scripts/tests/fixtures/sweep-key-planted/
// adversarial-log|adversarial-clean|cap-evasion|beyond6 corpus/):
//   (1) The regex-literal heuristic gained a KEYWORD closing set: a `/`
//       following an expression-admitting keyword (return/typeof/case/throw/
//       else/do/in/of/yield/await/void/delete/instanceof/new) is lexed as a
//       regex opener. The pre-repair heuristic lexed it as division, which
//       was defeated BOTH directions (review §6b attack cell a): a closing-
//       paren regex (`return /[)]/…`) closed the span EARLY and a following
//       key line escaped rc=0 (false NEGATIVE); its net-opening mirror
//       (`return /\(/…`) swallowed following lines into a FALSE multiline
//       span on clean code rc=1. Companion arms H (fires NAMED) + I-clean
//       (stays 0/0) bind the repair.
//   (2) The MAX_SPAN_LINES cap is FAIL-CLOSED: a channel statement still
//       paren-open at the cap (or at EOF) is a RED naming the span (cap-hit
//       or unbalanced-file), never a silent truncation — the pre-repair cap
//       was an evasion constructor (a >40-line statement escaped rc=0).
//       Channel classification is skipped on unbounded spans (a finding
//       computed on a span the sweep cannot close would be unproven).
//   (3) Offender evidence names needle-hit lines beyond the 6-line window:
//       span lines carrying a key-shaped token, a 64-hex literal, or a
//       planted FIXT_PLANTED_KEY_NEEDLE marker are first-class evidence and
//       are printed with their span-line numbers; window elision may elide
//       only non-hit lines (F-6b-2: a fired needle beyond span line 6 could
//       previously print nothing matchable). Companion arm K binds it.
//
// Step-6b revalidation remediation (bounce #2, finding F-6b-r1 — mechanism
// and replay corpora in the 6b-revalidation record of
// _bmad-output/test-artifacts/test-review-story-2-3.md; durable bindings
// homed under scripts/tests/fixtures/sweep-key-planted/
// postfix-division-corpus/ and postfix-division-clean-corpus/):
//   (1) Postfix `++`/`--` must NOT set the operand boundary: maximal-munch
//       merges the pair (ECMAScript grammar); a postfix update COMPLETES an
//       operand, so a `/` directly after it is DIVISION, never a regex
//       opener. Pre-repair the second `+`/`-` re-set the boundary, so
//       `count++/maker(` lexed the `/` as a regex opener and the regex
//       skip's end-of-line bail silently swallowed the divisor call's `(` —
//       the span closed EARLY and a real key reference + planted needle
//       escaped rc=0 with `unclosed spans: 0` reported (the fail-closed
//       bound governs OPEN spans only; an early-CLOSED span looked
//       well-formed to every guard — companion arms H2/I2-clean bind the fix).
//   (2) Regex-opener end-of-line bails are reclassified as division: a JS
//       regex literal can never span lines, so a bail PROVES the `/` was
//       mis-classified. The line tail is then lexed normally (parens
//       counted) — closing the whole early-close-via-bail topology at the
//       root — and a printed counter keeps every rescue observable.
//   (3) A lexed-division `/` now opens an operand position (an operand — or
//       a regex literal — must follow a division), closing the boundary-
//       token audit's sibling class (`count / /[)]/.source.length`:
//       division by a regex literal's member read, whose paren content was
//       previously counted as code parens — the mirror mis-lex of the same
//       family).
//   The full boundary-token audit table (`+-*%^~<>=&|!?,;:{([/` + keyword
//   set, division-after-token validity per token) is recorded in the review
//   artifact's bounce-#2 appendix; arms H2/I2-clean are its durable tests.
//
// Known-limitation classes (recorded, grep-class bounds — never silent):
//   - alias handoff (`const k = dbKey; console.log(k)`) needs symbol tracking;
//   - assembled material (`"ab.." + "cd.."` building a 64-hex) needs entropy
//     scanning; the single-literal 64-hex channel below stays line-scoped;
//   - bracket-notation channel spelling (console["log"]) bypasses the token
//     regex (same class as pre-hardening);
//   - regex/division classification is a lexical heuristic (operand-boundary
//     token walk + maximal-munch update operators + expression-admitting
//     keyword set; keywords are matched within one line — a cross-line
//     keyword-to-regex continuation is not valid JS under ASI, so single-
//     line classification suffices). A `/` not after an operand boundary or
//     a listed keyword is DIVISION. What fail-closed does and does not bound:
//     [span-unclosed] governs OPEN-span truncation only (cap/EOF — unproven
//     evidence REDs naming the span; an early-CLOSED span cannot be seen by
//     that bound). The demonstrated early-close topology is instead closed
//     at the root above — postfix merge (1), bail reclassification (2),
//     division-operand position (3) — so no silent mis-lex can ride a regex
//     bail into an early span close anymore.
//   - surviving mis-lex residue (audited at bounce #2; needs BOTH conditions
//     at once): a division `/` directly after an operand the walk still
//     treats as a boundary — (i) an object-literal `}` close in expression
//     position (statement-start regex after a block close keeps heuristic
//     priority; both are valid JS), (ii) a member property spelled as a
//     reserved keyword (`a.in / x`), (iii) a TS instantiation expression
//     (`f<T> / x`, .ts files only — .tsx cannot parse the shape) — AND a
//     second unescaped `/` later on the SAME line such that the span
//     BETWEEN the two slashes carries a paren imbalance (e.g.
//     `{}/f(a/b)`); absent that second slash, the end-of-line bail
//     reclassification corrects the balance (each rescue observable in the
//     printed counter). Baseline verified at the second 6b-revalidation
//     (F-6b-r2, review artifact): the pre-existing "live corpus: 0" claim
//     was WRONG — the true live baseline is 3 rescues, all JSX closing-tag
//     shapes in apps/mobile/app (self-close after `}` at
//     app/_layout.tsx:6; line-start `</Text>` at app/index.tsx:20 and
//     `</View>` at :22), each proven benign (no parens in any bailed
//     tail; channels stay 0/0). DRIFT SIGNAL = a count other than 3, or a
//     rescue site outside that named set — human review before acceptance.
//     No combined (first-condition + second same-line imbalanced slash)
//     shape exists in the swept corpus today (grep-verified; the counter
//     cannot see that class — it fires on bails only).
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
// Regex literals are skipped by operand-boundary heuristic, EXTENDED (F-6b-1
// remediation) by a keyword closing set: a `/` after an identifier is division
// UNLESS the complete identifier is an expression-admitting keyword (below) —
// `return /[)]/` and `return /\(/` both lex as regexes, closing the review's
// demonstrated false-negative (early span close) and false-positive (swallow)
// evasion classes at the root. The delta feeds the span tracker: a span stays
// open while the balance is positive.
const REGEX_OPERAND_KEYWORDS = new Set([
	"return",
	"typeof",
	"case",
	"throw",
	"else",
	"do",
	"in",
	"of",
	"yield",
	"await",
	"void",
	"delete",
	"instanceof",
	"new",
]);
function parenDeltas(lines) {
	const deltas = new Array(lines.length).fill(0);
	let state = "code"; // code | lineComment | blockComment | single | double | template
	let templateExprDepth = 0; // brace depth inside a template ${expression}
	let operandBoundary = true; // true where a value (or regex) may start
	let word = ""; // trailing identifier run (keyword classification at a `/`)
	for (let i = 0; i < lines.length; i++) {
		const line = lines[i];
		word = ""; // keywords are classified within a single line (ASI rule)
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
					word = "";
				} else j += 1;
				continue;
			}
			// state === "code"
			if (ch === "/" && nx === "/") {
				break;
			} // line comment: rest ignored
			if (ch === "/" && nx === "*") {
				state = "blockComment";
				word = "";
				j += 2;
				continue;
			}
			if (ch === "'") {
				state = "single";
				j += 1;
				operandBoundary = false;
				word = "";
				continue;
			}
			if (ch === '"') {
				state = "double";
				j += 1;
				operandBoundary = false;
				word = "";
				continue;
			}
			if (ch === "`") {
				state = "template";
				j += 1;
				operandBoundary = false;
				word = "";
				continue;
			}
			if (ch === "/" && (operandBoundary || REGEX_OPERAND_KEYWORDS.has(word))) {
				// Regex-literal heuristic: skip to the closing unescaped slash (in-line only).
				// F-6b-1 remediation: the keyword closing set admits a regex after
				// `return`/`typeof`/`case`/… even though an identifier "operand"
				// would normally force division classification.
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
				if (k < line.length) {
					// Closing unescaped slash found in-line: a real regex
					// literal — consume it through the closing slash.
					j = k + 1;
					operandBoundary = false;
					word = "";
					continue;
				}
				// F-6b-r1 remediation (bounce #2): NO closing slash before the
				// end of the line. A JavaScript regex literal can never span
				// lines, so this `/` did NOT open a valid regex — the
				// operand-boundary walk mis-classified a DIVISION (the
				// demonstrated F-6b-r1 trigger family, postfix ++/--, is
				// root-fixed below; the audited surviving residue classes are
				// recorded in the header). Pre-repair the bail swallowed the
				// rest of the line silently — including any unbalanced `(` of
				// the divisor call — so a span's computed balance
				// under-counted and the span closed EARLY with every guard
				// counter vacuously consistent (the F-6b-r1 silent-escape
				// topology: rc=0 with `unclosed spans: 0`). Reclassify: treat
				// the `/` as the division operator it is and fall through to
				// the normal per-char operator walk below, so the rest of the
				// line lexes (and counts its parens) normally. The balance is
				// corrected at the root — no silent mis-lex can ride a regex
				// bail into an early span close anymore — and the counter
				// keeps every rescue observable (live corpus expectation: 0).
				regexEolBails += 1;
			}
			if (ch === "(") {
				deltas[i] += 1;
				operandBoundary = true;
				word = "";
				j += 1;
				continue;
			}
			if (ch === ")") {
				deltas[i] -= 1;
				operandBoundary = false;
				word = "";
				j += 1;
				continue;
			}
			if (templateExprDepth > 0) {
				if (ch === "{") {
					templateExprDepth += 1;
					j += 1;
					operandBoundary = true;
					word = "";
					continue;
				}
				if (ch === "}") {
					templateExprDepth -= 1;
					j += 1;
					operandBoundary = false;
					if (templateExprDepth === 0) {
						state = "template";
						word = "";
					}
					continue;
				}
			}
			// F-6b-r1 remediation (bounce #2): maximal-munch — `++`/`--` lex as
			// ONE update token (ECMAScript grammar), and the pair's
			// operand-boundary semantics differ per direction:
			//   POSTFIX (an operand just ended — operandBoundary false): the
			//     update COMPLETES a value; a `/` directly after it is
			//     DIVISION in valid JS (a regex literal cannot be an operand
			//     there) — the boundary must stay false so the divisor's
			//     parens are counted. Pre-repair each `+`/`-` re-set the
			//     boundary independently, so `count++/maker(` lexed the `/` as
			//     a regex opener and the regex skip's EOL bail swallowed the
			//     divisor's `(` — the demonstrated F-6b-r1 early-close evasion.
			//   PREFIX (operandBoundary true): the update precedes its operand
			//     — the operand must be an identifier, so a `/` directly after
			//     a prefix pair is invalid JS anyway; keeping the boundary true
			//     preserves the regex-favoring reflex harmlessly.
			// Chars separated by whitespace (`a + +/re/`, unary NOT merged)
			// do not enter this branch — distinct tokens per maximal munch.
			if ((ch === "+" || ch === "-") && nx === ch) {
				word = "";
				j += 2;
				continue; // operandBoundary unchanged: postfix false / prefix true
			}
			if (!/\s/.test(ch)) {
				if (/[A-Za-z0-9_$]/.test(ch)) {
					// Complete-identifier run: after identifiers/literals a '/' is
					// division UNLESS the completed word is a regex-admitting keyword.
					word += ch;
					operandBoundary = false;
				} else {
					// After operators it opens a regex. Division counts too
					// (F-6b-r1 audit sibling class): an operand — or a regex
					// literal — must follow a division operator, so `count /
					// /[)]/.source` lexes the second `/` as the regex opener
					// it is instead of double-counting the regex's paren
					// content as code. `++`/`--` are handled above this
					// branch (maximal munch) and never enter here as a pair.
					word = "";
					operandBoundary = "=(:,[!&|?;{}+-*%^~<>/".includes(ch) || ch === ",";
				}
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
let unclosedSpans = 0;
// F-6b-r1 remediation (bounce #2): regex-opener skips that reach end-of-line
// without a closing slash are reclassified as division (see the lexer). The
// counter keeps each rescue observable — the verified live baseline is 3
// (the JSX closing-tag sites named in the header's residue paragraph; the
// earlier "expectation: 0" prose was refuted at the second 6b-revalidation)
// — any OTHER value, or any rescue elsewhere in the swept trees, is a
// drift signal worth human review.
let regexEolBails = 0;
const offenders = [];
// Planted-marker class for evidence naming (F-6b-2): planted needles are
// deliberately INVISIBLE to KEY_RE (a full needle reads as one word), so the
// sweep carries the marker PREFIX as an evidence class — a line carrying one
// is proof material, printed even beyond the 6-line evidence window. The
// prefix alone can never self-match a full needle (needles are unique,
// suffix-bearing strings guarded by the companion).
const PLANTED_MARKER_RE = /FIXT_PLANTED_KEY_NEEDLE/;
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
				if (end > i) multilineSpans += 1;
				if (balance > 0) {
					// FAIL-CLOSED (F-6b-1 a3 remediation): the span never paren-closed —
					// it hit MAX_SPAN_LINES (or EOF) still open. Truncating here would
					// silently invent a statement boundary: pre-repair the cap did
					// exactly that and let a key reference past the cap escape rc=0.
					// The sweep cannot prove channel×key co-occurrence over a span it
					// cannot bound, so this is RED naming the span; channel
					// classification is skipped (a finding computed on an unbounded
					// span would be unproven).
					unclosedSpans += 1;
					const why =
						end - i + 1 >= MAX_SPAN_LINES
							? `MAX_SPAN_LINES=${MAX_SPAN_LINES} cap hit, paren balance +${balance}`
							: `end of file, paren balance +${balance}`;
					failures.push(
						`${relative(process.cwd(), file)}:${i + 1} [span-unclosed fail-closed ${i + 1}-${end + 1} — ${why}] ${nameLine(line)} — a channel statement the sweep cannot bound is unprovable key-hygiene evidence; RED names the span instead of truncating silently`,
					);
				} else {
					const spanText = lines.slice(i, end + 1).join("\n");
					const keyShape = KEY_RE.test(spanText) || SIXTYFOUR_HEX_RE.test(spanText);
					// Offender naming must carry the span CONTENT (capped): a fired span's
					// offending content — planted needles are arbitrary marker strings that
					// word-boundary key regexes deliberately do NOT match (FIXT_PLANTED_…
					// reads as one word) — is named from the span's own lines, never just
					// the channel's opening line (planted-needle NAMED-firing proof).
					// F-6b-2 remediation: needle-hit lines are FIRST-CLASS evidence —
					// beyond the 6-line window every span line carrying a key-shaped
					// token, a 64-hex literal, or a planted marker prints with its
					// span-line number; elision covers non-hit lines only, so a needle
					// fired on a deep span line stays NAMED (before the repair such a
					// fire printed nothing matchable and the NAMED-fire contract was
					// shape-dependent).
					const spanLines = lines.slice(i, end + 1).map((l) => nameLine(l));
					const beyond = spanLines
						.slice(6)
						.map((named, m) => ({ named, spanLine: 7 + m, raw: lines[i + 6 + m] }))
						.filter(
							({ raw }) =>
								KEY_RE.test(raw) || SIXTYFOUR_HEX_RE.test(raw) || PLANTED_MARKER_RE.test(raw),
						)
						.map(({ named, spanLine }) => `…(span line ${spanLine}) ${named}`);
					const evidence = spanLines
						.slice(0, 6)
						.join(" ⇐ ")
						.concat(
							spanLines.length > 6
								? beyond.length > 0
									? ` ⇐ …(+${spanLines.length - 6} more lines in span; hit lines:) ⇐ ${beyond.join(" ⇐ ")}`
									: ` ⇐ …(+${spanLines.length - 6} more lines in span)`
								: "",
						);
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
console.log(`[store-key-sweep] unclosed channel spans fail-closed: ${unclosedSpans}`);
console.log(`[store-key-sweep] regex-opener EOL bails reclassified as division: ${regexEolBails}`);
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
