// Story 2.3 (AC1; test-design contract pin-down §D) — THE single canonical
// statement builder for the at-rest key handshake. One formatting site, never
// string-spliced anywhere else in the data layer (static-corpus §D arms are the
// guards; comments across the corpus deliberately never restate the two-word
// handshake text — this module's emission below is the only occurrence).
// Only the 64-lowercase-hex canonical form is accepted — the builder never
// formats raw/garbage material, so `execAsync`'s non-escaping behavior is safe
// by construction (story §Verified environment facts).
//
// L1 pure core: zero imports; node-testable without native modules.

const CANONICAL_KEY_HEX = /^[0-9a-f]{64}$/;

/**
 * Build the canonical handshake statement: the two-word keyword, single-quoted
 * hex payload, trailing semicolon — exact emission shape pinned by pragma-key.test.ts.
 * @param keyHex 64 lowercase hex chars (256-bit material rendered — §C canonical form).
 * @throws on any non-canonical input (wrong length, uppercase, non-hex, empty).
 */
export function buildPragmaKeyStatement(keyHex: string): string {
	if (!CANONICAL_KEY_HEX.test(keyHex)) {
		throw new Error(
			"key statement builder accepts ONLY the canonical 64-lowercase-hex form " +
				`(§C/§D); rejected input of ${keyHex.length} chars`,
		);
	}
	return `PRAGMA key = '${keyHex}';`;
}
