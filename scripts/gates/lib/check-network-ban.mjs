// Story 1.4 AC1/AC3 — network-import ban gate (enforces AD-1 "no network layer").
//
// App code must never touch the network (ARCHITECTURE-SPINE Constitution policy
// row: dependency review cannot see RN's ambient network globals, so a static
// gate bans fetch/XMLHttpRequest/WebSocket and network-capable imports).
// Two channels, both state-machine-tokenized (comments and string literals are
// NEVER violations — see maskedSource/collectSpecifiers in scan.mjs):
//   1. global usages:  fetch( · new XMLHttpRequest( · new WebSocket(
//   2. import specifiers from the banned list (import/export-from/require/
//      dynamic-import; multi-line forms caught by collectSpecifiers).
//
// Scope ("app code"): apps/*/{app,src}/** and packages/*/src/** EXCEPT
// packages/{test-utils,config-typescript} (dev/test tooling), excluding
// *.test.* / *.d.ts / *.config.* files. scripts/** (dev tooling, gates, CI
// probes) is never app code. The banned list below is the constitution's
// network surface — extending it is a constitution-level decision, not an
// implementation detail (record in docs/monorepo.md gates table).
import fs from "node:fs";
import path from "node:path";
import { walkSources, collectSpecifiers, maskedSource, makeReporter } from "./scan.mjs";

const targetRoot = path.resolve(process.argv[2] ?? ".");
process.chdir(targetRoot);
const rep = makeReporter("network-ban");

const BANNED_IMPORTS = new Set([
	"axios",
	"node-fetch",
	"undici",
	"cross-fetch",
	"got",
	"node:http",
	"node:https",
	"node:net",
	"node:dgram",
	"ws",
]);

// global-usage detectors on the masked code copy
const BANNED_GLOBALS = [
	{ re: /\bfetch\s*\(/g, label: "fetch(" },
	{ re: /\bnew\s+XMLHttpRequest\s*\(/g, label: "XMLHttpRequest" },
	{ re: /\bnew\s+WebSocket\s*\(/g, label: "WebSocket" },
];

const EXCLUDED_PACKAGES = new Set(["test-utils", "config-typescript"]);
const EXCLUDED_FILE = /(\.test\.|\.d\.ts$|\.config\.)/;

function* scopeDirs(root) {
	// apps/*/{app,src}
	try {
		for (const entry of fs.readdirSync(path.join(root, "apps"), { withFileTypes: true })) {
			if (!entry.isDirectory()) continue;
			for (const sub of ["app", "src"]) {
				const d = path.join(root, "apps", entry.name, sub);
				if (fs.existsSync(d)) yield d;
			}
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

let scanned = 0;
for (const dir of scopeDirs(targetRoot)) {
	for (const file of walkSources(dir)) {
		const rel = path.relative(targetRoot, file);
		if (EXCLUDED_FILE.test(rel)) continue;
		scanned++;
		for (const spec of collectSpecifiers(file)) {
			if (BANNED_IMPORTS.has(spec)) {
				rep.add(rel, `network-capable import: ${spec}`);
			}
		}
		const masked = maskedSource(file);
		for (const { re, label } of BANNED_GLOBALS) {
			if (re.test(masked)) {
				rep.add(rel, `network global usage: ${label}`);
			}
		}
	}
}

if (scanned === 0) {
	console.error(`ERROR: network-ban: no app-code files found in scope under ${targetRoot} (vacuous pass refused)`);
	process.exit(2);
}

rep.finish(`${scanned} app-code files carry no network usage`);
