// Story 2.6 AC2 Then (design §E) — the deterministic plain-Node catalog fixture generator.
// L1 BY CONSTRUCTION (D-26-4): NO RN/jest/expo anywhere in this module's closure; node builtins only
// (the generator needs no workspace deps at all — the entry contract is self-pinned below). E4/E5
// consume THIS generator verbatim for volume proofs (design §Forward-consumer pins).
//
// Pinned entry contract (THIS story defines it — recorded re-aim, ATDD checklist D-26a-2: no
// domain/validation Entry type exists at baseline; the deferred `entry` schema family belongs to
// E3/E7): { id: string, label: string, createdAtMs: number ≥ 0 }.
//
// Determinism (G1 contract): seeded PRNG only — NEVER a timestamp/uuid salt. Two invocations with
// the same seed are byte-identical; `censusCatalogFixture` prints the non-vacuous count/shape census.

/** The pinned per-entry contract (D-26a-2 re-aim — E4/E5 forward pins cite this shape). */
export interface CatalogFixtureEntry {
	id: string;
	label: string;
	createdAtMs: number;
}

const DEFAULT_COUNT = 512; // satisfies the ≥500 floor (G2) with minimal padding; count is parameterized for E4/E5 volumes

/** Deterministic 32-bit PRNG (mulberry32) — same seed, same sequence, every run. */
function mulberry32(seed: number): () => number {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) | 0;
		let t = Math.imul(a ^ (a >>> 15), 1 | a);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

const CATEGORIES = ["beverage", "flavor", "origin", "method", "vessel"]; // fictional FIXT-class vocabulary (loop §4: no real-world content asserted)

/**
 * Generate a deterministic catalog fixture. `seed` selects the sequence (pinned in G1/G3 for
 * comparability); `count` defaults to 512 (the ≥500 floor). Every entry conforms to
 * CatalogFixtureEntry; output order is stable by construction (index-sequential emission).
 */
export function generateCatalogFixture(
	seed: number,
	count: number = DEFAULT_COUNT,
): CatalogFixtureEntry[] {
	if (!Number.isInteger(count) || count < 1)
		throw new Error(
			`generateCatalogFixture: count must be a positive integer (got ${String(count)})`,
		);
	const rand = mulberry32(Math.floor(seed));
	const entries: CatalogFixtureEntry[] = [];
	// A fixed epoch anchor for the seeded createdAtMs spread — deterministic, never Date.now().
	const EPOCH_MS = 1_700_000_000_000; // 2023-11-14 (a constant of record, not a clock read)
	for (let i = 0; i < count; i++) {
		const category = CATEGORIES[Math.floor(rand() * CATEGORIES.length)] ?? "beverage";
		const n = Math.floor(rand() * 9000 + 1000);
		entries.push({
			id: `fixt-catalog-${seed}-${i}`,
			label: `${category}-${n} (fixture entry ${i} of ${count})`,
			createdAtMs: EPOCH_MS + Math.floor(rand() * 365_000_000), // ≥ 0 by construction; spread deterministic per seed
		});
	}
	return entries;
}

/** Non-vacuous count/shape census (G2 contract): prints the generated count and per-entry conformance. */
export function censusCatalogFixture(entries: readonly CatalogFixtureEntry[]): {
	count: number;
	conforming: number;
} {
	const count = entries.length;
	let conforming = 0;
	for (const e of entries) {
		if (
			typeof e.id === "string" &&
			e.id.length > 0 &&
			typeof e.label === "string" &&
			e.label.length > 0 &&
			typeof e.createdAtMs === "number" &&
			Number.isFinite(e.createdAtMs) &&
			e.createdAtMs >= 0
		) {
			conforming += 1;
		}
	}
	console.log(
		`[censusCatalogFixture] entries generated = ${count} · conformed to pinned Entry contract (id/label/createdAtMs) = ${conforming}/${count}`,
	);
	if (count === 0)
		console.log(
			"[censusCatalogFixture] WARNING: the corpus is EMPTY — a zero-entry census is named, never a silent pass",
		);
	return { count, conforming };
}
