import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { type CatalogFixtureEntry, generateCatalogFixture } from "./index.ts";

// ATDD Story 2.6 — D-26a-19 (step 4 RE-ENTRY bounce #2; F-6b-2 fix): INDEPENDENT two-channel witness
// over the committed generator. The step-6b mutant sweep proved G4's dual-channel JUDGMENT itself is
// unpinned: a composite neutralization (seed-noop PRNG in catalog-fixture.ts + channel-2 assert removed
// from catalog-fixture.test.ts) left this lane ALL-GREEN — no arm anywhere re-derived the two-channel
// sensitivity independently of G4's own assertion code, so a single-channeled control plus a
// seed-ignoring generator would void E4/E5 fixture diversity with zero red (R-004). This file is that
// independent witness (the D-25-6 rot-guard-for-the-rot-guard pattern): it re-implements BOTH channel
// comparisons over the committed generator at ITS OWN pinned seeds — separate module, own seed
// constants, own payload projection, own messages; nothing of G4's assertion code is shared or imported.
// Any future weakening of either channel in the control (or a PRNG that ignores its seed) reds HERE
// regardless of what G4 itself says. SEPARATE FILE BY DESIGN: this lane's discovery and any staged
// neutralization are per-file — an edit to catalog-fixture.test.ts cannot take this witness down with it,
// which is exactly the independence owed (M2e/D-25-6 "test the real bytes, not a copy" class).
// Re-pin obligation of record: the channel-2 projection below mirrors today's pinned 3-field entry
// contract {id,label,createdAtMs} (D-26a-2); any same-pass re-anchor of that contract must extend it.

const WITNESS_SEED_A = 4_242_424; // pinned seed A of record (deliberately distinct from G4's pins — the witness must not ride on the control's constants)
const WITNESS_SEED_B = 7_070_707; // pinned seed B of record

/** Independent re-implementation of channel 2: project each entry to its NON-ID fields and serialize.
 * Entry ids embed the requested seed by design (`fixt-catalog-${seed}-${i}`), so raw bytes alone would
 * mask a PRNG that ignores its seed while still printing different id strings; the non-id payload is the
 * DATA, and identical data under distinct seeds is vacuous diversity (E4/E5 volume proofs stand on it). */
function witnessDataPayload(corpus: readonly CatalogFixtureEntry[]): string {
	return JSON.stringify(corpus.map((e) => ({ label: e.label, createdAtMs: e.createdAtMs })));
}

test("G6-dual-channel-witness: distinct seeds ⇒ DISTINCT payloads in BOTH channels over the committed generator — independent of G4's assertion code (D-26a-19 rot-guard for the rot-guard)", async () => {
	const a = generateCatalogFixture(WITNESS_SEED_A);
	const b = generateCatalogFixture(WITNESS_SEED_B);
	assert.ok(
		a.length > 0 && b.length > 0,
		`G6: a generated corpus is EMPTY (seed A got ${a.length} entries, seed B got ${b.length}) — the sensitivity witness cannot run over empty output (no-false-green #2, named)`,
	);
	const rawA = JSON.stringify(a);
	const rawB = JSON.stringify(b);
	const dataA = witnessDataPayload(a);
	const dataB = witnessDataPayload(b);
	const shaRawA = createHash("sha256").update(rawA).digest("hex").slice(0, 12);
	const shaRawB = createHash("sha256").update(rawB).digest("hex").slice(0, 12);
	const shaDataA = createHash("sha256").update(dataA).digest("hex").slice(0, 12);
	const shaDataB = createHash("sha256").update(dataB).digest("hex").slice(0, 12);
	console.log(
		`[G6] seeds ${WITNESS_SEED_A} / ${WITNESS_SEED_B} · runs = 2 · entries ${a.length}/${b.length} · raw-sha pair ${shaRawA} / ${shaRawB} · data(id-stripped)-sha pair ${shaDataA} / ${shaDataB}`,
	);
	assert.notEqual(
		rawA,
		rawB,
		"G6 NAMED RED (channel 1): two DIFFERENT seeds produced byte-identical raw output — the seed parameter has no effect at all; an independent witness over the committed generator says a determinism judgment is being satisfied by a no-op change",
	);
	assert.notEqual(
		dataA,
		dataB,
		"G6 NAMED RED (channel 2): with ids stripped, two DIFFERENT seeds produce IDENTICAL data payloads — the PRNG ignores its seed and only the cosmetic id field differs; E4/E5 fixture diversity is vacuous. This witness re-derives the comparison independently of G4's own assertion code (D-26a-19)",
	);
});
