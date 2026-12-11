// Repository prose language gate (2026-12-10 founder rule) — lib for
// scripts/gates/check-english-only-prose.sh.
//
// Judged corpus: every tracked text file (git ls-files, so ignored build
// output and story worktrees never enter the scan) plus every tracked file
// path. A file is text when it is UTF-8-decodable, NUL-free and within the
// 8 MiB bound; binaries/large files/symlinks are counted and skipped.
//
// Judged characters: Han, Hiragana, Katakana and Hangul scripts (Unicode
// Script properties, so CJK extensions and halfwidth kana are covered). The
// designed U+FF0B fullwidth plus log glyph and CJK punctuation are NOT judged
// — they are typography, not language drift. ASCII/Latin prose, em dashes,
// arrows and emoji remain legal.
//
// The allowlist is the five intentional Unicode fixtures. It is fail-closed:
// every entry must exist in the scanned corpus, and a present entry that
// carries no judged character is a stale-allowlist violation. The security
// fixture r1-atdd-fixtures.ts is hash-bound in the run11 API bindings, so the
// gate must never demand its translation.
//
// Invariants (scripts/gates/AGENTS.md): optional [target-root]; VIOLATION: per
// offender naming file+line+codepoint; non-zero exit; non-vacuous — a zero-file
// scan can never pass; counters printed and positive.

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { makeReporter } from "./scan.mjs";

const GATE_NAME = "english-only-prose";

/** The five intentional Unicode fixtures — the sole, fail-closed allowlist. */
export const ALLOWLIST = [
	"apps/mobile/src/data/meta-errors.test.ts",
	"apps/mobile/src/services/backup/r1-atdd-fixtures.ts",
	"packages/domain/src/entry-name.test.ts",
	"scripts/tests/fixtures/strings-bad-shared-ui-unicode/needles.txt",
	"scripts/tests/fixtures/strings-bad-shared-ui-unicode/packages/ui-native/src/bad.tsx",
];

const SCRIPTS = [
	{ name: "Han", re: /\p{Script=Han}/u },
	{ name: "Hiragana", re: /\p{Script=Hiragana}/u },
	{ name: "Katakana", re: /\p{Script=Katakana}/u },
	{ name: "Hangul", re: /\p{Script=Hangul}/u },
];
const JUDGED_RE = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;
const MAX_BYTES = 8 * 1024 * 1024;
const WALK_SKIP = new Set([
	"node_modules",
	"dist",
	"build",
	".turbo",
	"coverage",
	".expo",
	".git",
	".worktrees",
	".pnpm-store",
	".agents",
]);
const DECODER = new TextDecoder("utf-8", { fatal: true });

function scriptOf(ch) {
	for (const script of SCRIPTS) {
		if (script.re.test(ch)) return script.name;
	}
	return null;
}

function codepointOf(ch) {
	return `U+${ch.codePointAt(0).toString(16).toUpperCase().padStart(4, "0")}`;
}

function describe(ch) {
	return `${scriptOf(ch) ?? "non-Latin"} ${codepointOf(ch)}`;
}

function firstJudged(text) {
	for (const ch of text) {
		if (JUDGED_RE.test(ch)) return ch;
	}
	return null;
}

function judgedCount(text) {
	let count = 0;
	for (const ch of text) {
		if (JUDGED_RE.test(ch)) count += 1;
	}
	return count;
}

function toPosix(rel) {
	return rel.split(path.sep).join("/");
}

function isGitRoot(root) {
	return fs.existsSync(path.join(root, ".git"));
}

function trackedFiles(root) {
	if (isGitRoot(root)) {
		const out = execFileSync("git", ["-C", root, "ls-files", "-z"], {
			maxBuffer: 64 * 1024 * 1024,
		});
		return out
			.toString("utf8")
			.split("\0")
			.filter((entry) => entry.length > 0)
			.map(toPosix);
	}
	const found = [];
	function visit(dir) {
		for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
			const abs = path.join(dir, entry.name);
			if (entry.isDirectory()) {
				if (!WALK_SKIP.has(entry.name)) visit(abs);
			} else if (entry.isFile()) {
				found.push(toPosix(path.relative(root, abs)));
			}
		}
	}
	visit(root);
	return found;
}

function readText(abs) {
	const buffer = fs.readFileSync(abs);
	if (buffer.length > MAX_BYTES) return { kind: "large" };
	if (buffer.includes(0)) return { kind: "binary" };
	try {
		return { kind: "text", text: DECODER.decode(buffer) };
	} catch {
		return { kind: "binary" };
	}
}

/**
 * Judge one root. `allowlist` defaults to the five fixtures; `requireAllowlist`
 * makes missing/stale entries violations (main scan only). `files` is a test
 * seam for closed fixtures.
 */
export function scanRoot(root, options) {
	const {
		add,
		allowlist = ALLOWLIST,
		requireAllowlist = false,
		files = trackedFiles(root),
	} = options;
	const allow = new Set(allowlist);
	const counters = {
		filesScanned: 0,
		skippedBinary: 0,
		skippedLarge: 0,
		skippedSymlink: 0,
		allowlistedFiles: 0,
		judgedOccurrences: 0,
		allowlistedOccurrences: 0,
		allowlistSize: allow.size,
	};
	const seenAllowlist = new Set();

	for (const rel of files) {
		const offender = firstJudged(rel);
		if (offender) {
			add(rel, `file path carries ${describe(offender)} — repository paths must be English`);
		}
	}

	for (const rel of files) {
		const abs = path.join(root, ...rel.split("/"));
		let stat;
		try {
			stat = fs.lstatSync(abs);
		} catch {
			add(rel, "listed file is missing — the corpus cannot be judged");
			continue;
		}
		if (stat.isSymbolicLink()) {
			counters.skippedSymlink += 1;
			continue;
		}
		if (!stat.isFile()) continue;

		const read = readText(abs);
		if (read.kind === "binary") {
			counters.skippedBinary += 1;
			continue;
		}
		if (read.kind === "large") {
			counters.skippedLarge += 1;
			continue;
		}

		counters.filesScanned += 1;
		const allowed = allow.has(rel);
		if (allowed) {
			counters.allowlistedFiles += 1;
			seenAllowlist.add(rel);
		}

		let fileOccurrences = 0;
		const lines = read.text.split("\n");
		for (let index = 0; index < lines.length; index += 1) {
			const line = lines[index];
			const offender = firstJudged(line);
			if (!offender) continue;
			const count = judgedCount(line);
			fileOccurrences += count;
			if (allowed) {
				counters.allowlistedOccurrences += count;
				continue;
			}
			counters.judgedOccurrences += count;
			const present = [];
			for (const ch of line) {
				const script = scriptOf(ch);
				if (script && !present.some((entry) => entry.script === script)) {
					present.push({ script, ch });
				}
			}
			const named = present.map((entry) => describe(entry.ch)).join(", ");
			add(
				rel,
				`line ${index + 1} carries ${named} (${count} occurrence${count === 1 ? "" : "s"}) — repository prose must be English`,
			);
		}
		if (allowed && fileOccurrences === 0) {
			add(
				rel,
				"allowlisted Unicode fixture carries no Han/kana/hangul character — remove the stale allowlist entry",
			);
		}
	}

	if (requireAllowlist) {
		for (const entry of allow) {
			if (!seenAllowlist.has(entry)) {
				add(
					entry,
					"allowlisted Unicode fixture is missing or unscannable — the allowlist fails closed",
				);
			}
		}
	}

	if (files.length === 0 || counters.filesScanned === 0) {
		add(root, "no scannable text files (vacuous scan)");
	}
	return counters;
}

function parseArgs(argv) {
	let plant = null;
	let selftest = false;
	let root = null;
	for (let index = 0; index < argv.length; index += 1) {
		const arg = argv[index];
		if (arg === "--plant") {
			plant = argv[index + 1];
			index += 1;
		} else if (arg === "--selftest") {
			selftest = true;
		} else if (root === null) {
			root = arg;
		}
	}
	return { plant, selftest, root };
}

function writeFixture(root, rel, content) {
	const abs = path.join(root, ...rel.split("/"));
	fs.mkdirSync(path.dirname(abs), { recursive: true });
	fs.writeFileSync(abs, content);
}

function scanFixture(scratch, name, files, options = {}) {
	const root = path.join(scratch, name);
	for (const [rel, content] of Object.entries(files)) writeFixture(root, rel, content);
	const violations = [];
	const counters = scanRoot(root, {
		add: (subject, detail) => violations.push(`${subject}: ${detail}`),
		allowlist: options.allowlist ?? [],
		requireAllowlist: options.requireAllowlist ?? false,
		files: Object.keys(files),
	});
	return { violations, counters };
}

function selftest() {
	const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "english-only-prose-selftest-"));
	let checked = 0;
	let failed = 0;
	const expect = (label, ok, detail) => {
		checked += 1;
		console.log(`  selftest case: ${label} → ${ok ? "ok" : "MISMATCH"}${ok ? "" : ` (${detail})`}`);
		if (!ok) failed += 1;
	};
	try {
		const clean = scanFixture(scratch, "clean", {
			"docs/guide.md": "English prose only — the log button reads +.\n",
		});
		expect(
			"English prose passes",
			clean.violations.length === 0 && clean.counters.filesScanned === 1,
			JSON.stringify(clean.violations),
		);

		const han = scanFixture(scratch, "han", { "docs/guide.md": "A pour \u6F22 here.\n" });
		expect(
			"Han fails naming file, line and codepoint",
			han.violations.some((v) => v.includes("docs/guide.md: line 1 carries Han U+6F22")),
			JSON.stringify(han.violations),
		);

		const hiragana = scanFixture(scratch, "hiragana", { "docs/guide.md": "A pour \u3042 here.\n" });
		expect(
			"Hiragana fails",
			hiragana.violations.some((v) => v.includes("Hiragana U+3042")),
			JSON.stringify(hiragana.violations),
		);

		const katakana = scanFixture(scratch, "katakana", { "docs/guide.md": "A pour \u30A2 here.\n" });
		expect(
			"Katakana fails",
			katakana.violations.some((v) => v.includes("Katakana U+30A2")),
			JSON.stringify(katakana.violations),
		);

		const hangul = scanFixture(scratch, "hangul", { "docs/guide.md": "A pour \uD55C here.\n" });
		expect(
			"Hangul fails",
			hangul.violations.some((v) => v.includes("Hangul U+D55C")),
			JSON.stringify(hangul.violations),
		);

		const allowedPath = ALLOWLIST[0];
		const allowed = scanFixture(
			scratch,
			"allowlisted",
			{ [allowedPath]: 'const value = "\u6F22";\n' },
			{ allowlist: [allowedPath] },
		);
		expect(
			"an allowlisted fixture passes and is counted",
			allowed.violations.length === 0 && allowed.counters.allowlistedOccurrences === 1,
			JSON.stringify(allowed),
		);

		const stale = scanFixture(
			scratch,
			"stale",
			{ [allowedPath]: "English only.\n" },
			{ allowlist: [allowedPath] },
		);
		expect(
			"a stale allowlist entry fails closed",
			stale.violations.some((v) => v.includes("stale allowlist entry")),
			JSON.stringify(stale.violations),
		);

		const missing = scanFixture(
			scratch,
			"missing",
			{ "docs/guide.md": "English only.\n" },
			{ allowlist: ["apps/mobile/src/data/meta-errors.test.ts"], requireAllowlist: true },
		);
		expect(
			"a missing allowlist entry fails closed",
			missing.violations.some((v) => v.includes("allowlist fails closed")),
			JSON.stringify(missing.violations),
		);

		const root = path.join(scratch, "binary");
		writeFixture(root, "docs/guide.md", "English only.\n");
		fs.mkdirSync(path.join(root, "docs"), { recursive: true });
		fs.writeFileSync(
			path.join(root, "docs", "image.bin"),
			Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 0x6f]),
		);
		const binaryViolations = [];
		const binaryCounters = scanRoot(root, {
			add: (subject, detail) => binaryViolations.push(`${subject}: ${detail}`),
			allowlist: [],
			files: ["docs/guide.md", "docs/image.bin"],
		});
		expect(
			"a binary file is skipped, never decoded",
			binaryViolations.length === 0 && binaryCounters.skippedBinary === 1,
			JSON.stringify(binaryCounters),
		);

		const pathCase = scanFixture(scratch, "path", { "docs/\u6F22.md": "English only.\n" });
		expect(
			"a Han file path fails",
			pathCase.violations.some((v) => v.includes("file path carries Han U+6F22")),
			JSON.stringify(pathCase.violations),
		);

		const vacuous = scanFixture(scratch, "vacuous", {});
		expect(
			"an empty corpus can never pass",
			vacuous.violations.some((v) => v.includes("vacuous scan")),
			JSON.stringify(vacuous.violations),
		);

		const typography = scanFixture(scratch, "typography", {
			"docs/guide.md": "Log + then read — done…\n",
			"docs/glyph.md": "The shipped log glyph is \uFF0B (U+FF0B).\n",
			"docs/punctuation.md": "CJK punctuation \u3001\u3002 is typography.\n",
		});
		expect(
			"U+FF0B and CJK punctuation are not judged",
			typography.violations.length === 0,
			JSON.stringify(typography.violations),
		);
	} finally {
		fs.rmSync(scratch, { recursive: true, force: true });
	}

	console.log(`checked=${checked}`);
	if (checked !== 12 || failed > 0) {
		console.log(`VIOLATION: ${GATE_NAME}: selftest semantics drifted (${failed} mismatched cases)`);
		process.exit(1);
	}
	console.log(`PASS: ${GATE_NAME}: --selftest (checked=${checked})`);
}

function plantedArm(kind) {
	const scratch = fs.mkdtempSync(path.join(os.tmpdir(), `english-only-prose-plant-${kind}-`));
	try {
		const root = path.join(scratch, "root");
		const violations = [];
		let files;
		if (kind === "prose") {
			files = {
				"docs/planted.md": "Han \u6F22, hiragana \u3042, katakana \u30A2, hangul \uD55C.\n",
			};
		} else if (kind === "path") {
			files = { "docs/planted\u6F22.md": "English body only.\n" };
		} else if (kind === "allowlist") {
			files = { "docs/planted.md": "English body only.\n" };
		} else {
			console.log("VIOLATION: --plant expects prose, path or allowlist");
			process.exit(1);
		}
		for (const [rel, content] of Object.entries(files)) writeFixture(root, rel, content);
		const counters = scanRoot(root, {
			add: (subject, detail) => violations.push({ subject, detail }),
			allowlist: kind === "allowlist" ? [ALLOWLIST[0]] : [],
			requireAllowlist: kind === "allowlist",
			files: Object.keys(files),
		});
		console.log(`planted ${kind} scan counters: ${JSON.stringify(counters)}`);
		for (const violation of violations) {
			console.log(`VIOLATION: ${GATE_NAME}: ${violation.subject}: ${violation.detail}`);
		}
		if (kind === "prose") {
			const scripts = ["Han U+6F22", "Hiragana U+3042", "Katakana U+30A2", "Hangul U+D55C"];
			const named = scripts.filter((needle) =>
				violations.some((violation) => violation.detail.includes(needle)),
			);
			if (named.length !== scripts.length) {
				console.log(
					`VIOLATION: ${GATE_NAME}: planted prose arm did not name all four scripts (${named.length}/${scripts.length}) — the gate is broken`,
				);
			}
		} else if (violations.length === 0) {
			console.log(
				`VIOLATION: ${GATE_NAME}: planted ${kind} arm produced no violation — the gate is broken`,
			);
		}
		// The arm IS the red demonstration: it exits non-zero with the named VIOLATION.
		process.exit(1);
	} finally {
		fs.rmSync(scratch, { recursive: true, force: true });
	}
}

function main() {
	const { plant, selftest: selftestFlag, root: rootArg } = parseArgs(process.argv.slice(2));
	if (selftestFlag) {
		selftest();
		return;
	}
	if (plant !== null) {
		plantedArm(plant);
		return;
	}
	const root = rootArg ?? path.resolve(import.meta.dirname, "..", "..", "..");
	const reporter = makeReporter(GATE_NAME);
	const counters = scanRoot(root, {
		add: (subject, detail) => reporter.add(subject, detail),
		allowlist: ALLOWLIST,
		requireAllowlist: true,
	});
	console.log(
		`scanned ${counters.filesScanned} tracked text files (skipped ${counters.skippedBinary} binary, ${counters.skippedLarge} large, ${counters.skippedSymlink} symlinks); allowlisted=${counters.allowlistSize} allowed-occurrences=${counters.allowlistedOccurrences}; judged-occurrences=${counters.judgedOccurrences}`,
	);
	reporter.finish(
		"repository prose is English-only; the five intentional Unicode fixtures are the sole allowlist",
	);
}

main();
