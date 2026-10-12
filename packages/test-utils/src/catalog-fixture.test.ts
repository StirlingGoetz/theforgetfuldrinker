import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { describe, test } from "node:test";

// ATDD Story 2.6 AC2 Then (G family, design §E + Coverage Plan G1–G3): the deterministic plain-Node
// catalog fixture generator. L1 BY CONSTRUCTION (D-26-4): NO RN/jest anywhere in this lane; only
// node builtins + (at most) packages/domain in the generator's closure. E4/E5 consume THIS
// generator verbatim for volume proofs (design §Forward-consumer pins).
//
// Pinned proposed surface + entry contract (names/fields DEV-final per §C–§E; re-anchor of these
// constants = recorded deviation, house pattern):
//   generateCatalogFixture(seed: number): CatalogFixtureEntry[]  — seeded DETERMINISM (never a
//     timestamp/uuid salt); default count satisfies ≥500 (G2's floor).
//   censusCatalogFixture(entries) → printed count/shape census.
//   Pinned entry contract (THIS story defines it: no domain/validation Entry type exists at baseline —
//     the deferred `entry` schema family belongs to E3/E7; recorded in the ATDD checklist deviation):
const ENTRY_REQUIRED = { id: "string", label: "string", createdAtMs: "number" } as const;
/** The generator module's PROPOSED home (DEV-final layout; re-anchor here + record). */
const GENERATOR_HOME = "./catalog-fixture.ts";

// String-typed specifier deliberately: tsc resolves LITERAL dynamic specifiers statically and would
// red typecheck at baseline over the not-yet-authored exports; with a string const it types `any`
// while Node still resolves at runtime — the export absence then surfaces as each arm's NAMED red.
const TU_INDEX_SPEC: string = "./index.ts";

async function loadFamily(): Promise<Record<string, unknown>> {
	return (await import(TU_INDEX_SPEC)) as Record<string, unknown>;
}

/** Fail loudly naming the absent export — never a vacuous skip (no-false-green #1). */
function requireExport(mod: Record<string, unknown>, name: string): (arg?: unknown) => unknown {
	assert.equal(
		typeof mod[name],
		"function",
		`NAMED RED: public-entry export '${name}' absent — the catalog-fixture-generator family lands step 5 (design §E; D-26-4 plain-Node by construction)`,
	);
	return mod[name] as (arg?: unknown) => unknown;
}

const SEED = 20_260_828; // pinned deterministic seed (any fixed number is legal; the pin makes re-runs comparable)

// F087 (M4): the file's arms grouped under one module subject
// (suite-level failure label; interleaved harness defs ride inside the
// describe scope; assertions byte-preserved, nothing moved).
describe("catalog fixture generator contracts (G1-G5)", () => {
	test("G1-generator-determinism: two invocations of the seeded generator ⇒ byte-identical output (sha256 pair + counter 'runs = 2')", async () => {
		const mod = await loadFamily();
		const gen = requireExport(mod, "generateCatalogFixture");
		const a = JSON.stringify(gen(SEED));
		const b = JSON.stringify(gen(SEED));
		const shaA = createHash("sha256").update(a).digest("hex").slice(0, 12);
		const shaB = createHash("sha256").update(b).digest("hex").slice(0, 12);
		console.log(`[G1] runs = 2 · sha256 pair ${shaA} / ${shaB}`);
		assert.equal(
			a,
			b,
			"G1 NAMED RED: two seeded invocations are NOT byte-identical — the generator is salted (timestamp/uuid) or order-unstable; determinism is the contract E4/E5 volume proofs stand on",
		);
	});

	test("G2-generator-census-conformance: ≥500 entries printed non-vacuously + every entry conforms to the pinned Entry contract (per-entry counters)", async () => {
		const mod = await loadFamily();
		const gen = requireExport(mod, "generateCatalogFixture");
		const entries = JSON.parse(JSON.stringify(gen(SEED))) as Array<Record<string, unknown>>;
		console.log(`[G2] entries generated = ${entries.length}`);
		assert.ok(
			entries.length >= 500,
			`G2 NAMED RED: only ${entries.length} entries generated — the ≥500 floor (E4's volume-proof precondition) is unmet`,
		);
		let conformed = 0;
		const badFields: string[] = [];
		for (const [i, e] of entries.entries()) {
			const failed: string[] = [];
			for (const [field, kind] of Object.entries(ENTRY_REQUIRED)) {
				const v = e[field as keyof typeof e];
				const good =
					kind === "string"
						? typeof v === "string" && (v as string).length > 0
						: typeof v === "number" && Number.isFinite(v) && (v as number) >= 0;
				if (!good) failed.push(`${field}=${String(v)}`);
			}
			if (failed.length === 0) conformed += 1;
			else badFields.push(`entry[${i}] ${failed.join(" | ")}`);
		}
		console.log(
			`[G2] entries conformed = ${conformed}/${entries.length}${badFields.length ? ` · first non-conforming: ${badFields.slice(0, 3).join("; ")}` : ""}`,
		);
		assert.equal(
			conformed,
			entries.length,
			"G2 NAMED RED: per-entry contract conformance failed — every generated entry must satisfy the pinned Entry shape (fields above)",
		);
	});

	test("G2-purity-by-construction: no RN/jest/expo specifier anywhere in the generator's TRANSITIVE closure (§E plain-Node invariant; D-26-4)", async () => {
		const mod = await loadFamily();
		requireExport(mod, "generateCatalogFixture"); // same NAMED RED if the family is absent (its red dominates this arm)
		// The proposed home file must exist for the closure scan to run. At baseline the export-absent
		// red above throws FIRST, so this branch only becomes live post-step-5: if DEV lands the family
		// under a different module layout and does NOT re-anchor GENERATOR_HOME (recorded deviation,
		// house pattern), the arm must FAIL NAMEDLY — a scan over nothing that returns green is a
		// vacuous pass (§I canon; 2.5 checklist deviation #2 shape: divergent shapes surface as
		// VACUOUS-NAMED reds, never silent passes). EVERY banned specifier in ANY module of the
		// transitive relative-import closure = a named violation — a two-module split (generator →
		// local helper that imports RN) must not evade the invariant via single-file scanning.
		const homeUrl = new URL(GENERATOR_HOME, import.meta.url);
		if (!existsSync(homeUrl)) {
			assert.fail(
				`G2-purity NAMED RED: 'generateCatalogFixture' is exported but the pinned proposed home '${GENERATOR_HOME}' does not exist — re-anchor GENERATOR_HOME to the DEV-final layout (recorded deviation) or land the module at the pinned path; refusing a vacuous scan-over-nothing green`,
			);
		}
		const homeBytes = readFileSync(homeUrl, "utf8");
		assert.ok(
			homeBytes.length > 0,
			"G2-purity haystack: generator home file present but EMPTY — scan refused (no-false-green #2)",
		);

		// BFS over relative specifiers (./ ../ — static from/import + dynamic import()) resolved INSIDE this
		// package's src/; workspace/builtin deps are legal by D-26-4 and never followed. §I canon: every
		// scanned file is a proven-present non-empty-or-counted haystack, counters printed before the verdict.
		const SPECIFIER_RE =
			/(?:from\s+["']([^"']+)["']|import\s*\(\s*["']([^"']+)["']|require\s*\(\s*["']([^"']+)["'])/g;
		const BANNED_PREFIXES = ["expo", "@expo/", "react-native", "jest-expo", "@testing-library/"];
		const srcRoot = new URL(".", import.meta.url); // packages/test-utils/src/
		const queue: string[] = [new URL(GENERATOR_HOME, import.meta.url).href];
		const visited = new Set<string>();
		let bytesScanned = 0;
		const violations: string[] = [];
		while (queue.length > 0) {
			const fileUrl = queue.shift() as string;
			if (visited.has(fileUrl)) continue;
			visited.add(fileUrl);
			let u: URL;
			try {
				u = new URL(fileUrl, srcRoot);
			} catch {
				continue; // non-relative (external) specifier — legal territory, not followed
			}
			if (!u.href.startsWith(srcRoot.href)) continue; // closure stays inside this package's src/
			const bytes = readFileSync(u, "utf8");
			bytesScanned += bytes.length;
			for (const m of bytes.matchAll(SPECIFIER_RE)) {
				const spec = (m[1] ?? m[2] ?? m[3]) as string;
				if (BANNED_PREFIXES.some((p) => spec === p.replace(/\/$/, "") || spec.startsWith(p))) {
					violations.push(`${u.pathname.split("/src/").pop() ?? u.pathname} → ${spec}`);
				}
				if (spec.startsWith("./") || spec.startsWith("../")) queue.push(new URL(spec, u).href);
			}
		}
		console.log(
			`[G2-purity] closure files scanned = ${visited.size} · bytes scanned = ${bytesScanned} · banned specifiers found = ${violations.length}`,
		);
		assert.equal(
			violations.length,
			0,
			`G2-purity NAMED RED: RN/jest/expo import(s) in the generator's transitive closure — D-26-4 invariant broken (E4/E5 consume this under node --test): ${violations.slice(0, 3).join("; ")}`,
		);
	});

	// ── Step 6a additions (D-26a-17) — L5-pattern self-discrimination controls. G1's byte-identity judgment
	// is satisfiable by a generator that IGNORES its seed (two runs of a constant output are still identical)
	// and by one that ignores the `count` parameter (always 512). Those no-op changes would pass every step-4
	// arm while silently voiding E4/E5's volume proofs — G4/G5 pin each parameter's EFFECT, not just its determinism.

	test("G4-seed-sensitivity: distinct seeds ⇒ DISTINCT payloads in BOTH channels (a seed-ignoring generator passes G1 yet is a no-op for data diversity; self-discrimination control). Channel 1 = raw bytes. Channel 2 = the non-id payload with ids stripped — necessary because entry IDs legitimately embed the raw seed, which alone would mask a PRNG that ignores its seed while still printing different id strings (proven staged at step 6a: mulberry32-seed-noop left byte-compare green).", async () => {
		const mod = await loadFamily();
		const gen = requireExport(mod, "generateCatalogFixture");
		const seedA = SEED;
		const seedB = 9_876_543; // deliberately different pinned seed (any fixed number is legal)
		const rawA = JSON.stringify(gen(seedA));
		const rawB = JSON.stringify(gen(seedB));
		// Channel 2: strip the id field (which encodes the seed by design) and compare what remains —
		// categories/labels/timestamps are the DATA; identical data under distinct seeds is vacuous diversity.
		const stripIds = (corpus: Array<Record<string, unknown>>): string =>
			JSON.stringify(
				corpus.map((e) => {
					const c = { ...e };
					delete c.id;
					return c;
				}),
			);
		const dataA = stripIds(gen(seedA) as Array<Record<string, unknown>>);
		const dataB = stripIds(gen(seedB) as Array<Record<string, unknown>>);
		const shaA = createHash("sha256").update(rawA).digest("hex").slice(0, 12);
		const shaB = createHash("sha256").update(rawB).digest("hex").slice(0, 12);
		console.log(`[G4] seeds ${seedA} / ${seedB} · runs = 2 · raw-sha pair ${shaA} / ${shaB}`);
		assert.ok(
			rawA.length > 0 && rawB.length > 0,
			"G4: a generated corpus is EMPTY — the sensitivity probe cannot run (no-false-green #2, named)",
		);
		assert.notEqual(
			rawA,
			rawB,
			"G4 NAMED RED (channel 1): two DIFFERENT seeds produced byte-identical output — the seed parameter has no effect at all; G1's determinism judgment is being satisfied by a no-op change",
		);
		assert.notEqual(
			dataA,
			dataB,
			"G4 NAMED RED (channel 2): with ids stripped, two DIFFERENT seeds produce IDENTICAL data payloads — the PRNG ignores its seed and only the cosmetic id field differs; G1's byte-identity is being satisfied by a no-op change while E4/E5 fixture diversity is vacuous",
		);
	});

	test("G5-count-honored: requested volumes are honored EXACTLY (a count-ignoring generator passes G1/G2 at the default yet voids any E4/E5 volume request; self-discrimination control)", async () => {
		const mod = await loadFamily();
		// requireExport's generic type admits one optional arg only — cast to the pinned two-parameter contract (§E: seed selects the sequence, count is honored exactly).
		const gen = requireExport(mod, "generateCatalogFixture") as (
			seed: number,
			count?: number,
		) => unknown;
		const reqA = 800; // above the ≥500 floor (E4-class volume)
		const reqB = 3000; // far-volume request
		const a = JSON.parse(JSON.stringify(gen(SEED, reqA))) as Array<Record<string, unknown>>;
		const b = JSON.parse(JSON.stringify(gen(SEED, reqB))) as Array<Record<string, unknown>>;
		console.log(`[G5] requested ${reqA} / ${reqB} · got ${a.length} / ${b.length}`);
		assert.ok(
			a.length > 0 && b.length > 0,
			"G5: a generated corpus is EMPTY — the volume probe cannot run (no-false-green #2, named)",
		);
		assert.equal(
			a.length,
			reqA,
			`G5 NAMED RED: requested ${reqA} entries, got ${a.length} — the count parameter has no effect; a consumer requesting a specific volume would silently get a different one (E4/E5 volume proofs vacuous)`,
		);
		assert.equal(
			b.length,
			reqB,
			`G5 NAMED RED: requested ${reqB} entries, got ${b.length} — count parameter ignored at far volumes`,
		);
		const census = requireExport(mod, "censusCatalogFixture") as (
			entries: Array<Record<string, unknown>>,
		) => { count: number; conforming: number };
		census(a); // non-vacuous census counter over the 800-entry corpus (per-entry conformance printed)
	});
});
