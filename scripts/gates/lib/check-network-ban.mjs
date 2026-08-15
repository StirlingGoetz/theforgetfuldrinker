// Story 1.4 AC1/AC3 — network-import ban gate (enforces AD-1 "no network layer").
//
// App code must never touch the network (ARCHITECTURE-SPINE Constitution policy
// row: dependency review cannot see RN's ambient network globals, so a static
// gate bans fetch/XMLHttpRequest/WebSocket and network-capable imports).
// Three channels, all state-machine-tokenized (comments and string literals
// are NEVER violations — see maskedSource/collectSpecifiers in scan.mjs):
//   1. global usages:  fetch( · new XMLHttpRequest( · new WebSocket(
//      — non-global regex test per file (a /g regex leaks lastIndex across
//      files and silently drops findings — review finding BH-1/EC-4)
//   2. import specifiers from the banned list (import/export-from/require/
//      dynamic-import; prefixed AND unprefixed core-module forms)
//   3. the same global usages INSIDE template-literal ${...} bodies
//      (interpolationBodies in scan.mjs — template prose never matches)
//
// Scope ("app code"): every source file under apps/<app>/ recursively and
// packages/*/src/** EXCEPT packages/{test-utils,config-typescript} (dev/test
// tooling), excluding *.test.* / *.d.ts / *.config.* files. scripts/** (dev
// tooling, gates, CI probes) is never app code.
//
// KNOWN LIMITATIONS (recorded; constitution-level decisions to change):
//   * Alias/indirection evasions are out of scope: `const f = fetch; f(...)`,
//     `globalThis.fetch(...)`, `Reflect.construct(WebSocket, ...)`, bare
//     `XMLHttpRequest()` without `new` are not caught by name-shaped detectors
//     (BH-5/EC-7). Same class as the import-boundaries template-specifier
//     limitation (docs/monorepo.md) — statically unprovable composition is
//     owned by dependency policy + PR review, not by this gate.
//   * JSX text content is classified as code (text between tags is scanned);
//     a screen literally rendering "fetch(" would false-flag (EC-6). Mitigated
//     by the constitution's externalized-strings rule (real copy lives in
//     dedicated copy files, not inline JSX): a genuine display-text hit fails
//     loudly and is handled by extraction, not by silencing the gate.
//   * Import specifiers composed via template interpolation stay unscanned
//     (scan.mjs collectSpecifiers limitation, already recorded).
//   The banned list itself is the constitution's network surface — extending
//   it is a constitution-level decision (docs/monorepo.md gates table).
import fs from "node:fs";
import path from "node:path";
import {
	collectSpecifiers,
	interpolationBodies,
	makeReporter,
	maskedSource,
	walkSources,
} from "./scan.mjs";

const targetRoot = path.resolve(process.argv[2] ?? ".");
process.chdir(targetRoot);
const rep = makeReporter("network-ban");

const BANNED_IMPORTS = new Set([
	"axios",
	"node-fetch",
	"undici",
	"cross-fetch",
	"got",
	"ws",
	// prefixed AND unprefixed core-module forms (EC-5: `import "https"`,
	// `require("net")`, `import("tls")` must not slip through)
	"node:http",
	"node:https",
	"node:net",
	"node:dgram",
	"node:tls",
	"http",
	"https",
	"net",
	"dgram",
	"tls",
]);

// global-usage detectors — deliberately NOT /g regexes
const BANNED_GLOBALS = [
	{ re: /\bfetch\s*\(/, label: "fetch(" },
	{ re: /\bnew\s+XMLHttpRequest\s*\(/, label: "XMLHttpRequest" },
	{ re: /\bnew\s+WebSocket\s*\(/, label: "WebSocket" },
];

const EXCLUDED_PACKAGES = new Set(["test-utils", "config-typescript"]);
const EXCLUDED_FILE = /(\.test\.|\.d\.ts$|\.config\.)/;

function* scopeDirs(root) {
	// apps/<name>/ (recursive — covers app/, src/, and root-level sources)
	try {
		for (const entry of fs.readdirSync(path.join(root, "apps"), { withFileTypes: true })) {
			if (!entry.isDirectory()) continue;
			yield path.join(root, "apps", entry.name);
		}
	} catch {}
	// packages/*/src (minus excluded dev/test packages)
	try {
		for (const entry of fs.readdirSync(path.join(root, "packages"), { withFileTypes: true })) {
			if (!entry.isDirectory() || EXCLUDED_PACKAGES.has(entry.name)) continue;
			const d = path.join(root, "packages", entry.name, "src");
			if (fs.existsSync(d)) yield d;
		}
	} catch {}
}

function checkGlobalUsage(masked, rel) {
	for (const { re, label } of BANNED_GLOBALS) {
		if (re.test(masked)) {
			rep.add(rel, `network global usage: ${label}`);
		}
	}
}

const seen = new Set();
let scanned = 0;
for (const dir of scopeDirs(targetRoot)) {
	for (const file of walkSources(dir)) {
		if (seen.has(file)) continue;
		seen.add(file);
		const rel = path.relative(targetRoot, file);
		if (EXCLUDED_FILE.test(rel)) continue;
		scanned++;
		for (const spec of collectSpecifiers(file)) {
			if (BANNED_IMPORTS.has(spec)) {
				rep.add(rel, `network-capable import: ${spec}`);
			}
		}
		checkGlobalUsage(maskedSource(file), rel);
		for (const body of interpolationBodies(file)) {
			checkGlobalUsage(body, rel);
		}
	}
}

if (scanned === 0) {
	console.error(
		`ERROR: network-ban: no app-code files found in scope under ${targetRoot} (vacuous pass refused)`,
	);
	process.exit(2);
}

rep.finish(`${scanned} app-code files carry no network usage`);
