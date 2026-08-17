#!/usr/bin/env node
// ATDD Story 2.3 — AC1 key-hygiene sweep machine (test-design-story-2-3.md
// contract pin-down §H; R-002). TEST INFRASTRUCTURE (not production code):
// scans a corpus of app sources for key-material leak channels and prints
// vacuity-visible counters. Three channels, per §H:
//   (1) files scanned  — must be > 0, else FAIL naming the emptiness
//       (loop §3 no-false-green #2: an empty sweep corpus is RED, never a pass);
//       when a data-layer root is declared it must contribute > 0 files
//       (the sweep's whole subject is the data layer).
//   (2) log × key      — log-call sites referencing key-named identifiers: must be 0
//       (the key is never logged; planted-needle fixture proves this fires).
//   (3) export/backup × key — statements on share/file/backup/snapshot channels
//       adjacent to key references: must be 0 (the key is never exported or backed up).
//     NOTE: the JavaScript `export` keyword is NOT an export-channel token
//     (every exported key-named helper would false-fire); the channel = the
//     share-out/file/backup/snapshot machinery (AC1's "export artifact/backup path").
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

let logCoSites = 0;
let channelCoSites = 0;
let hex64Sites = 0;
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
		for (let i = 0; i < lines.length; i++) {
			const line = lines[i];
			// Channel 2: log call × key-named identifier on the same line.
			if (LOG_RE.test(line) && (KEY_RE.test(line) || SIXTYFOUR_HEX_RE.test(line))) {
				logCoSites += 1;
				offenders.push(`${relative(process.cwd(), file)}:${i + 1} [log×key] ${nameLine(line)}`);
			}
			// Channel 3: export/backup/snapshot channel × key reference on the same line.
			// (JS `export` keyword deliberately excluded — see header.)
			if (EXPORT_CHANNEL_RE.test(line) && (KEY_RE.test(line) || SIXTYFOUR_HEX_RE.test(line))) {
				channelCoSites += 1;
				offenders.push(
					`${relative(process.cwd(), file)}:${i + 1} [export/backup×key] ${nameLine(line)}`,
				);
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
