// AC3 — Story 2.2 externalized strings: every user-facing string in app code is
// referenced BY KEY from the single strings module (apps/mobile/src/strings/);
// hardcoded user-facing copy in app code is a violation (NFR-6).
//
// Scanned corpus (design §B): apps/mobile/app/** + apps/mobile/src/** non-test
// TS/TSX — excluding *.test.*, *.render.test.*, *.d.ts, and the strings module
// directory itself (its values are the source-of-truth copies — sanitation, not
// loophole).
//
// Violation channels (user-facing surfaces only — channel discipline per R-001,
// never content guessing). Each VIOLATION names file + value.
//   1. JSX TEXT NODES: non-whitespace text children outside the strings module,
//      read from the TOKENIZER-MASKED code copy (JSX text is not a string literal,
//      so it survives masking; comments are classified away and never fire).
//      Matches are carved from `>...<` spans; spans containing { or } are keyed
//      expressions (pass-through legals — channel 3) and never fire.
//   2. NAMED USER-FACING PROPS (maintained list, this header):
//      accessibilityLabel · accessibilityHint · placeholder. A STRING LITERAL
//      passed directly to one of these props (attr="..." or attr={"..."}) is a
//      violation; keyed references (attr={strings.x}) carry no literal and never
//      fire.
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
// token-only precedent): copy smuggled via string CONCATENATION or template
// interpolation across literals ("Pork" + "upine"); computed/member JSX children
// built from non-literal expressions; comparisons/arithmetic in JSX-bearing
// files written as bare `a > b … < c` outside braces can read as a text node to
// the tokenizer-masked channel (corpus discipline: expression-brace comparisons
// never fire); dynamic prop names (accessibilityLabel composed at runtime);
// user-facing copy in non-JSX, non-maintained-prop literals (e.g. Alert titles —
// v1 has none; extending the prop/channel list is a constitution decision).
import fs from "node:fs";
import path from "node:path";
import { classifySource, makeReporter, walkSources } from "./scan.mjs";

const root = path.resolve(process.argv[2] ?? ".");
const r = makeReporter("externalized-strings");

// Maintained user-facing prop list (channel 2). Changes: constitution-level, and
// the fixture matrix under scripts/tests/fixtures/strings-*/ tracks each entry.
const USER_FACING_PROPS = ["accessibilityLabel", "accessibilityHint", "placeholder"];
const NAMED_PROP_RE = new RegExp(
	`(?:^|[^A-Za-z])(${USER_FACING_PROPS.join("|")})\\s*=\\s*\\{?\\s*$`,
);

const appDir = path.join(root, "apps", "mobile", "app");
const srcDir = path.join(root, "apps", "mobile", "src");
const stringsModuleDir = path.join(root, "apps", "mobile", "src", "strings");

function* corpusFiles() {
	for (const dir of [appDir, srcDir]) {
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
	// and kills the match. Arrow `=>` is guarded by the preceding-char check.
	for (const m of code.matchAll(/>([^<>{}]*)</g)) {
		const prev = code.slice(0, m.index).match(/(\S)\s*$/);
		if (prev && prev[1] === "=") continue; // `=>` is an arrow, never a tag close
		const value = m[1].replace(/\s+/g, " ").trim();
		if (value.length === 0) continue; // whitespace between tags is not copy
		r.add(
			rel,
			`hardcoded user-facing JSX text outside the strings module: ${JSON.stringify(value)} — reference copy by key from apps/mobile/src/strings/`,
		);
	}

	// Channel 2 — string literals at named user-facing prop positions.
	for (const s of strings) {
		const prefix = src.slice(Math.max(0, s.start - 96), s.start);
		const hit = NAMED_PROP_RE.exec(prefix);
		if (!hit) continue;
		namedPropChecks += 1;
		r.add(
			rel,
			`hardcoded user-facing string passed to '${hit[1]}': ${JSON.stringify(s.content)} — reference copy by key from apps/mobile/src/strings/`,
		);
	}
}

if (filesScanned === 0) {
	r.add("apps/mobile/{app,src}", "no scannable source files (gate would pass vacuously)");
}

console.log(
	`scanned ${filesScanned} source files, ${namedPropChecks} named user-facing prop literals checked, ${keyedRefs} keyed references seen`,
);
r.finish("apps/mobile user-facing strings externalized");
