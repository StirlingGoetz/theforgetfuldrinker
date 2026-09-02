// AC3 — Story 2.2 externalized strings: every user-facing string in app code is
// referenced BY KEY from the single strings module (apps/mobile/src/strings/);
// hardcoded user-facing copy in app code is a violation (NFR-6).
//
// Scanned corpus (design §B): apps/mobile/app/** + apps/mobile/src/** and
// packages/ui-native/src/** non-test TS/TSX — excluding *.test.*,
// *.render.test.*, *.d.ts, and the strings module directory itself (its values
// are the source-of-truth copies — sanitation, not loophole).
//
// Violation channels (user-facing surfaces only — channel discipline per R-001,
// never content guessing). Each VIOLATION names file + value.
//   1. JSX TEXT NODES: non-whitespace text children outside the strings module.
//      Candidates are carved from the TOKENIZER-MASKED code copy (`>...<` spans;
//      JSX text is not a string literal, so it survives masking; comments are
//      classified away and never fire). Two narrowing refinements (step-8
//      remediation, reviews EC-1/BH-2/BH-3/EC-4/BH-6):
//      (a) SLASH-ANCHORED: the span must end at a CLOSING tag `</`. Generic
//          type-argument adjacency (`useRef<View>(null); return <View…`),
//          comparison operators (`a > b && b < c` — bare OR inside expression
//          braces), and arrow `=>` can match the raw `>...<` pattern but never
//          end at `</`, so they no longer fire. Cost (recorded): JSX text
//          immediately preceding a sibling element (terminated by `<Tag`, not
//          `</Tag`) is intentionally not read — see the evasion record below.
//      (b) RAW-SLICE REPORTING: the reported value is the RAW source slice of
//          the matched span (the mask is length-preserving, indices map 1:1),
//          so contractions and quoted sub-spans report byte-intact.
//      A `=>` immediately preceding the opening `>` is still skipped outright
//      (arrow token, never a tag close).
//   1.5. BARE EXPRESSION-BRACE LITERAL: `<Text>{"hardcoded copy"}</Text>` — a
//      string literal spanning an ENTIRE JSX expression-brace pair. Channel 1's
//      brace discipline kills those spans, so these are read from the string
//      table instead (step-8 remediation, review EC-2/BH-5): in the masked code,
//      the nearest non-space char before the literal is `{`, the nearest
//      non-space char after it is `}`, and the `{` does not immediately follow
//      `=` (attribute assignments are channel 2's domain). `{strings.x}` keyed
//      refs carry no literal at all and stay legal; empty/whitespace literals
//      ({" "} spacing braces) are not copy and never fire.
//   2. NAMED USER-FACING PROPS (maintained list, this header):
//      accessibilityLabel · accessibilityHint · placeholder. A STRING LITERAL
//      passed directly to one of these props (attr="..." or attr={"..."}) is a
//      violation. In shared UI, accessibilityLabel={localIdentifier} also traces
//      backward through local variable initializers: standalone or composed
//      alphanumeric literals in that flow violate, while punctuation-only
//      composition and caller-supplied localized identifiers remain legal.
//      Keyed references (attr={strings.x}) carry no literal and never fire.
//   3. PASS-THROUGH LEGALS: strings-module keyed references; non-user-facing
//      channels by attribute name — className, testID, route paths/hrefs, import
//      specifiers (attribute/channel names, not content guessing).
//
// Sanctuaries: the strings module directory (apps/mobile/src/strings/).
// Invariants (monorepo.md §Hygiene gates): optional [target-root]; VIOLATION:
// per offender naming file+value; non-zero exit; non-vacuous — zero scanned
// files = violation naming the emptiness; counters printed (files scanned,
// named-prop literals checked, keyed references seen).
//
// Recorded evasion surface (owned by constitution + PR review, per network-ban /
// token-only precedent; per-channel record rewritten at step-8 remediation so
// every class below is true TODAY — each named phrase is record-proof-armed in
// scripts/tests/test-externalized-strings.sh and cannot silently drift):
//   - Channel 1: spans containing { or } never fire — computed/member JSX
//     children built from non-literal expressions; copy smuggled via string
//     CONCATENATION or template interpolation ACROSS literals inside expression
//     braces (`{cond ? "a" : "b"}`, `{"Pork" + "upine"}`) is expression-first
//     and escapes. JSX text immediately preceding a SIBLING ELEMENT (span ends
//     at `<Tag`, not `</Tag`) is deliberately not read — the cost of the
//     slash-anchor that keeps generics and comparison operators silent.
//   - Channel 1.5 covers only a LITERAL-ONLY brace pair: expression-padded forms
//     (`{"a" + "b"}`, `{cond && "a"}`) escape via the channel-1 record above.
//   - Channel 2 (96-char raw-source prefix window): EXPRESSION-POSITIONED
//     literals escape — `placeholder={cond ? "a" : "b"}`, `accessibilityHint=
//     {cond && "…"}` (the literal is not the direct attr value; literal-FIRST
//     concatenation `attr={"a" + "b"}` DOES fire on the first literal).
//     COMMENT-POSITIONED literals escape — `accessibilityLabel={/* note */ "…"}`
//     (the raw-source prefix regex cannot skip comments). The 96-char window
//     boundary is exact: 76 whitespace chars between `{` and the literal FIRES,
//     77 ESCAPES. Dynamic prop expressions generally escape; the shared-UI
//     accessibilityLabel simple-identifier flow described in channel 2 is the
//     targeted exception (function-return/property flows remain recorded).
//   - Cross-channel: user-facing copy in non-JSX, non-maintained-prop literals
//     (e.g. Alert titles — v1 has none; extending the prop/channel list is a
//     constitution decision).
// Value-fidelity record (review EC-4/BH-6, fixed at step 8): the tokenizer is
// CONTRACTION-SAFE — ASCII apostrophes flanked by letters ("Couldn't", "they're")
// are never string delimiters, so any-count apostrophe JSX text FIRES, and
// raw-slice reporting keeps every U+0027 byte intact (U+2019 pairs likewise).
import fs from "node:fs";
import path from "node:path";
import { classifySource, makeReporter, walkSources } from "./scan.mjs";

const root = path.resolve(process.argv[2] ?? ".");

// Nearest non-whitespace char walks on any text buffer (masked code is
// length-preserving, so masked-code indices line up with raw-source spans).
function prevNonSpace(text, from) {
	for (let i = from - 1; i >= 0; i--) {
		if (!/\s/.test(text[i])) return { ch: text[i], index: i };
	}
	return null;
}
function nextNonSpace(text, from) {
	for (let i = from; i < text.length; i++) {
		if (!/\s/.test(text[i])) return { ch: text[i], index: i };
	}
	return null;
}

function findMatchingBrace(code, openIndex) {
	let depth = 0;
	for (let index = openIndex; index < code.length; index += 1) {
		if (code[index] === "{") depth += 1;
		if (code[index] === "}") depth -= 1;
		if (depth === 0) return index;
	}
	return -1;
}

function findInitializerEnd(code, start) {
	let parens = 0;
	let brackets = 0;
	let braces = 0;
	for (let index = start; index < code.length; index += 1) {
		switch (code[index]) {
			case "(":
				parens += 1;
				break;
			case ")":
				parens -= 1;
				break;
			case "[":
				brackets += 1;
				break;
			case "]":
				brackets -= 1;
				break;
			case "{":
				braces += 1;
				break;
			case "}":
				braces -= 1;
				break;
			case ";":
				if (parens === 0 && brackets === 0 && braces === 0) return index;
				break;
		}
	}
	return code.length;
}

function hasAlphanumericCopy(literal) {
	const staticContent =
		literal.quote === "`" ? literal.content.replace(/\$\{[^}]*\}/g, "") : literal.content;
	return /[\p{L}\p{N}]/u.test(staticContent);
}

function collectLocalBindings(code, strings) {
	const bindings = new Map();
	for (const match of code.matchAll(/\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=/g)) {
		const initializerStart = match.index + match[0].length;
		const initializerEnd = findInitializerEnd(code, initializerStart);
		const expression = code.slice(initializerStart, initializerEnd);
		const references = new Set(expression.match(/[A-Za-z_$][\w$]*/g) ?? []);
		const literals = strings.filter(
			(literal) =>
				literal.start >= initializerStart &&
				literal.end < initializerEnd &&
				hasAlphanumericCopy(literal),
		);
		const binding = {
			declarationStart: match.index,
			initializerStart,
			literals,
			references,
		};
		const named = bindings.get(match[1]) ?? [];
		named.push(binding);
		bindings.set(match[1], named);
	}
	return bindings;
}

function nearestBindingBefore(bindings, name, before) {
	const candidates = bindings.get(name) ?? [];
	for (let index = candidates.length - 1; index >= 0; index -= 1) {
		if (candidates[index].declarationStart < before) return candidates[index];
	}
	return null;
}

function localLiteralsFlowingTo(bindings, rootIdentifier, useIndex) {
	const found = new Map();
	const visited = new Set();
	const pending = [{ identifier: rootIdentifier, before: useIndex }];
	while (pending.length > 0) {
		const current = pending.pop();
		const binding = nearestBindingBefore(bindings, current.identifier, current.before);
		if (!binding) continue;
		const bindingKey = `${current.identifier}:${binding.declarationStart}`;
		if (visited.has(bindingKey)) continue;
		visited.add(bindingKey);
		for (const literal of binding.literals) found.set(literal.start, literal);
		for (const reference of binding.references) {
			pending.push({ identifier: reference, before: binding.declarationStart });
		}
	}
	return found.values();
}
const r = makeReporter("externalized-strings");

// Maintained user-facing prop list (channel 2). Changes: constitution-level, and
// the fixture matrix under scripts/tests/fixtures/strings-*/ tracks each entry.
const USER_FACING_PROPS = ["accessibilityLabel", "accessibilityHint", "placeholder"];
const NAMED_PROP_RE = new RegExp(
	`(?:^|[^A-Za-z])(${USER_FACING_PROPS.join("|")})\\s*=\\s*\\{?\\s*$`,
);

const appDir = path.join(root, "apps", "mobile", "app");
const srcDir = path.join(root, "apps", "mobile", "src");
const sharedUiDir = path.join(root, "packages", "ui-native", "src");
const stringsModuleDir = path.join(root, "apps", "mobile", "src", "strings");

function* corpusFiles() {
	for (const dir of [appDir, srcDir, sharedUiDir]) {
		if (!fs.existsSync(dir)) continue;
		for (const file of walkSources(dir)) {
			if (file.startsWith(stringsModuleDir + path.sep)) continue; // sanctuary
			const base = path.basename(file);
			if (base.endsWith(".d.ts")) continue; // ambient declarations are not app copy
			if (base.includes(".test.") || base.includes(".render.test.")) continue;
			yield file;
		}
	}
}

let filesScanned = 0;
let namedPropChecks = 0;
let keyedRefs = 0;

for (const file of corpusFiles()) {
	filesScanned += 1;
	const rel = path.relative(root, file);
	const src = fs.readFileSync(file, "utf8");
	const { code, strings } = classifySource(file);

	// Keyed-reference counter (visibility, not enforcement): strings-module lookups.
	keyedRefs += (code.match(/\bstrings\s*[.[]/g) ?? []).length;

	// Channel 1 — JSX text nodes on the masked code copy. `[^<>{}]*` admits
	// multi-line text children; any brace inside the span is a keyed expression
	// and kills the match. Slash-anchored since step 8: the span must end at a
	// closing tag `</` (generics/comparison `>...<` shapes never do — header 1a).
	// Value reporting reads the RAW source slice (mask is length-preserving) so
	// contractions/quoted sub-spans report byte-intact (header 1b).
	for (const m of code.matchAll(/>([^<>{}]*)<(?=\/)/g)) {
		if (m.index > 0 && code[m.index - 1] === "=") continue; // `=>` arrow, never a tag close
		const value = src
			.slice(m.index + 1, m.index + 1 + m[1].length)
			.replace(/\s+/g, " ")
			.trim();
		if (value.length === 0) continue; // whitespace between tags is not copy
		if (file.startsWith(sharedUiDir + path.sep) && !/[\p{L}\p{N}]/u.test(value)) continue;
		r.add(
			rel,
			`hardcoded user-facing JSX text outside the strings module: ${JSON.stringify(value)} — reference copy by key from apps/mobile/src/strings/`,
		);
	}

	// Channel 2 — string literals at named user-facing prop positions.
	const attributed = new Set();
	for (const s of strings) {
		const prefix = src.slice(Math.max(0, s.start - 96), s.start);
		const hit = NAMED_PROP_RE.exec(prefix);
		if (!hit) continue;
		attributed.add(s.start);
		namedPropChecks += 1;
		r.add(
			rel,
			`hardcoded user-facing string passed to '${hit[1]}': ${JSON.stringify(s.content)} — reference copy by key from apps/mobile/src/strings/`,
		);
	}

	// Channel 2 shared-UI extension — trace a simple accessibilityLabel identifier
	// through local initializers. This catches the original read-list pattern where
	// standalone copy was composed into a variable before reaching JSX, without
	// treating caller-owned localized props or punctuation-only joins as copy.
	if (file.startsWith(sharedUiDir + path.sep)) {
		const bindings = collectLocalBindings(code, strings);
		const reported = new Set();
		for (const match of code.matchAll(/\baccessibilityLabel\s*=\s*\{/g)) {
			const open = match.index + match[0].lastIndexOf("{");
			const close = findMatchingBrace(code, open);
			if (close === -1) continue;
			const expression = code.slice(open + 1, close).trim();
			if (!/^[A-Za-z_$][\w$]*$/.test(expression)) continue;
			for (const literal of localLiteralsFlowingTo(bindings, expression, match.index)) {
				if (reported.has(literal.start)) continue;
				reported.add(literal.start);
				namedPropChecks += 1;
				r.add(
					rel,
					`hardcoded shared-UI string flows through local composition into 'accessibilityLabel': ${JSON.stringify(literal.content)} — receive localized copy from the caller`,
				);
			}
		}
	}

	// Channel 1.5 — bare string literal spanning an entire JSX expression-brace
	// pair (<Text>{"hardcoded copy"}</Text>). Discriminators on the masked code
	// (header §1.5): { and } flank the literal; the { is not an attribute
	// assignment (`=`); channel-2 hits are not double-reported; whitespace-only
	// literals ({" "} spacing braces) are not copy.
	for (const s of strings) {
		if (attributed.has(s.start)) continue;
		if (s.content.trim().length === 0) continue;
		const open = prevNonSpace(code, s.start);
		if (!open || open.ch !== "{") continue;
		const before = prevNonSpace(code, open.index);
		if (before && before.ch === "=") continue;
		const close = nextNonSpace(code, s.end + 1);
		if (!close || close.ch !== "}") continue;
		r.add(
			rel,
			`hardcoded user-facing JSX expression-brace literal outside the strings module: ${JSON.stringify(s.content)} — reference copy by key from apps/mobile/src/strings/`,
		);
	}
}

if (filesScanned === 0) {
	r.add(
		"apps/mobile/{app,src} + packages/ui-native/src",
		"no scannable source files (gate would pass vacuously)",
	);
}

console.log(
	`scanned ${filesScanned} source files, ${namedPropChecks} named user-facing prop literals checked, ${keyedRefs} keyed references seen`,
);
r.finish("app and shared UI user-facing strings externalized");
