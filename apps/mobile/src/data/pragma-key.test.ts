import assert from "node:assert/strict";
import { describe, test } from "node:test";

// ATDD Story 2.3 — AC1 §D canonical PRAGMA-key builder (test-design-story-2-3.md
// contract pin-down §D: exactly ONE canonical builder export produces the
// statement; execAsync does not escape — safe by construction because the key
// material is self-generated canonical hex; the sweep half lives in
// static-corpus.test.ts).
// L1 pure core: zero external imports; RED at baseline ae77ae4 — ./pragma-key.ts absent.

import { buildPragmaKeyStatement } from "./pragma-key.ts";

/** §B: canonical hex is GENERATED in-test from byte seeds — never stored literals. */
function seedHex(startByte: number) {
	return Buffer.from(Array.from({ length: 32 }, (_, i) => (startByte + i) % 256)).toString("hex");
}

// F064 (M4): the file's arms grouped under one module subject
// (suite-level failure label; interleaved harness defs ride inside the
// describe scope; assertions byte-preserved, nothing moved).
describe("PRAGMA key statement builder (A1-pragma)", () => {
	test("A1-pragma: builder emits exactly \"PRAGMA key = '<64-hex>';\"", () => {
		const hex = seedHex(0);
		const statement = buildPragmaKeyStatement(hex);
		assert.match(
			statement,
			/^PRAGMA key = '[0-9a-f]{64}';$/,
			"canonical emission shape (§D): PRAGMA key = '<64 lowercase hex>';",
		);
		assert.equal(
			statement,
			`PRAGMA key = '${hex}';`,
			"self-generated hex flows verbatim between the quotes — no escaping hazard by construction (story §Verified facts: execAsync non-escaping)",
		);
	});

	test("A1-pragma: builder is deterministic and quote-delimited exactly once", () => {
		const statement = buildPragmaKeyStatement(seedHex(64));
		assert.equal(
			(statement.match(/'/g) ?? []).length,
			2,
			"exactly two quote delimiters — the hex value is the single interpolated channel",
		);
		assert.equal(
			statement,
			buildPragmaKeyStatement(seedHex(64)),
			"same input, same statement (no hidden state)",
		);
	});

	test("A1-pragma: non-canonical key material is rejected loudly (builder never formats raw/garbage)", () => {
		const badInputs = [
			"",
			"FIXT-not-a-key",
			seedHex(0).slice(0, 32),
			`${seedHex(0)}00`,
			seedHex(0).toUpperCase(),
		];
		let probed = 0;
		for (const bad of badInputs) {
			assert.throws(
				() => buildPragmaKeyStatement(bad),
				`input shape ${bad.length}-chars rejected — the builder formats ONLY the 64-lowercase-hex canonical form (§B/§C/§D)`,
			);
			probed += 1;
		}
		assert.ok(probed > 0, `rejection probes: ${probed} (non-vacuous counter)`);
		console.log(`[A1-pragma] rejection probes: ${probed}`);
	});
});
