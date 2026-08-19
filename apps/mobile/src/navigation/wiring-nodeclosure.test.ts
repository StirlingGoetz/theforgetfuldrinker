import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";

// ATDD Story 2.4 — NFR-3/AD-1 B11 boot-closure zero-network (test-design-story-2-4.md;
// Coverage Plan B11-boot-network). The boot path (store init + launch routing) is
// LOCAL-ONLY by contract (SQLCipher open + migrations — the in-flight window is
// milliseconds, never a network wait). Structural proof at L1: the transitive
// IMPORT CLOSURE of app/_layout.tsx (workspace-resolved) contains ZERO
// network-capable modules/call-sites. The terminal `check-network-ban` gate covers
// the corpus breadth; this arm closes the boot CLOSURE specifically.
// RED at baseline 8f218cb — NAMED PRECONDITION (loop §3 no-false-green #1): the
// boot composition does not exist yet — app/_layout.tsx does not import
// src/navigation/boot — so the closure arm fails naming that absence (the closure
// today is the 2-file scaffold; scanning it would prove something the story has
// not built yet — vacuous-green by another name).
// L1 (fs-only resolver; no node_modules needed for the repo-side walk).

const APP = join(import.meta.dirname, "../../app");
const MOBILE = join(import.meta.dirname, "../..");
const PKGS = join(MOBILE, "../../packages");

const NETWORK_ROOTS = new Set([
	"fetch",
	"node-fetch",
	"whatwg-fetch",
	"xmlhttprequest",
	"websocket",
	"socket.io",
	"ws",
	"net",
	"http",
	"https",
	"dgram",
	"tcp",
	"udp",
]);

/** Extract import specifiers (static + dynamic, side-effect imports) from TS/TSX source. */
function specifiers(text: string): string[] {
	const out: string[] = [];
	const re =
		/import\s*(?:[\s{*"][\s\S]*?)?from\s*["']([^"']+)["']|import\s*["']([^"']+)["']|require\s*\(\s*["']([^"']+)["']|import\s*\(\s*["']([^"']+)["']\s*\)/g;
	for (const m of text.matchAll(re)) {
		const spec = m[1] ?? m[2] ?? m[3] ?? m[4];
		if (spec) out.push(spec);
	}
	return out;
}

/** Resolve an import to a repo file (workspace public entries + relative), or null for node_modules/css. */
function resolveToRepoFile(fromFile: string, spec: string): string | null {
	if (spec.startsWith(".")) {
		const p = resolve(dirname(fromFile), spec);
		for (const cand of [
			p,
			`${p}.ts`,
			`${p}.tsx`,
			`${p}.js`,
			`${p}.jsx`,
			`${p}.json`,
			`${p}/index.ts`,
			`${p}/index.tsx`,
		]) {
			if (existsSync(cand) && statSync(cand).isFile()) return cand;
		}
		return null; // css/assets/unresolvable — skipped by design (non-code)
	}
	if (!spec.startsWith("@forgetfuldrinker/")) return null; // node_modules side — recorded as external
	const pkgParts = spec.split("/");
	const name = pkgParts[1]!;
	const entry = join(PKGS, name, "src/index.ts");
	return existsSync(entry) ? entry : null;
}

/** Build the transitive repo-side import closure of the start file. */
function closure(start: string): { files: Set<string>; externals: Set<string> } {
	const files = new Set<string>();
	const externals = new Set<string>();
	const seen = new Set<string>();
	const stack: string[] = [start];
	while (stack.length > 0) {
		const f = stack.pop() as string;
		if (seen.has(f)) continue;
		seen.add(f);
		files.add(f);
		if (seen.size > 200)
			throw new Error(
				"closure depth cap hit (>200 modules) — unexpected fan-out in the repo-side graph",
			);
		for (const spec of specifiers(readFileSync(f, "utf8"))) {
			const repoFile = resolveToRepoFile(f, spec);
			if (repoFile && !seen.has(repoFile)) stack.push(repoFile);
			if (!repoFile && !spec.startsWith(".")) {
				const root = spec.startsWith("@")
					? spec.split("/").slice(0, 2).join("/")
					: spec.split("/")[0]!;
				externals.add(root);
			}
		}
	}
	return { files, externals };
}

const LAYOUT = join(APP, "_layout.tsx");
assert.ok(
	existsSync(LAYOUT) && readFileSync(LAYOUT, "utf8").length > 0,
	"app/_layout.tsx: haystack present (the closure's start file)",
);
const layoutText = readFileSync(LAYOUT, "utf8");

test("B11-precondition (NAMED): app/_layout.tsx imports the boot module (the closure the story must keep zero-network)", () => {
	assert.ok(
		/src\/navigation\/boot(\.ts)?["']/.test(layoutText),
		"boot composition ABSENT: app/_layout.tsx does not import src/navigation/boot — the NFR-3/AD-1 closure arm cannot run without the boot module in the graph (named precondition, loop §3 no-false-green #1: never a vacuous pass over today's 2-file scaffold)",
	);
});

test("B11-closure: the boot import closure contains ZERO network-capable modules or call-sites (AD-1/NFR-3 structural)", () => {
	// Runs only once the precondition holds (post-implementation); at baseline the
	// test above carries the red and this one documents the scan it will execute.
	assert.doesNotThrow(() => {
		const { files, externals } = closure(LAYOUT);
		console.log(
			`[B11-closure] closure: repo modules: ${files.size} · external roots: ${[...externals].join(", ") || "(none)"}`,
		);
		assert.ok(files.size > 0, "closure is EMPTY — the scan is vacuous (named emptiness)");
		// Call-site scan over the repo closure.
		const offenders: string[] = [];
		for (const f of files) {
			const text = readFileSync(f, "utf8");
			if (/fetch\s*\(|XMLHttpRequest|new WebSocket|new\s+(?:WebSocket|Socket)\b/.test(text)) {
				offenders.push(`${f.substring(MOBILE.length + 1)} (call-site)`);
			}
		}
		assert.deepEqual(
			offenders,
			[],
			`network call-sites in the boot closure: ${offenders.join(", ")} (AD-1: zero network contact) — vacuity guard: the closure counter above was printed first`,
		);
		// External (node_modules) roots — the network blocklist.
		const netRoots = [...externals].filter((r) => NETWORK_ROOTS.has(r));
		assert.deepEqual(
			netRoots,
			[],
			`network-capable external modules in the boot closure: ${netRoots.join(", ")} (the closure must stay local-only)`,
		);
	});
});
