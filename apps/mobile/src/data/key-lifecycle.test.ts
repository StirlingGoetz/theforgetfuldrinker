import assert from "node:assert/strict";
import { describe, test } from "node:test";

// ATDD Story 2.3 — AC1/AC3 key-lifecycle pure core (test-design-story-2-3.md:
// §B FIXT key fixtures, §C SecureStore contract, R-010 orphan-key table 2.3-pin;
// A1-keygen, A1-orphankey, A3 fail-closed-map L1 halves).
// L1 pure core: zero external imports; RED at baseline ae77ae4 — ./key.ts absent.
//
// Pinned contract points (extend discovery, never trim DEV freedom elsewhere):
//   - canonicalKeyHexFromEntropy(entropy: Uint8Array(32)) => 64 lowercase hex chars
//     (§C canonical form: 256-bit OS-entropy material rendered as hex; GENERATED
//     in-test from byte seeds per §B — no realistic hex literal stored anywhere).
//   - planKeyLifecycle({ storedKey, databaseFile }) => LifecycleDecision with
//     exact `kind` tokens pinned below. databaseFile ∈ "present" | "absent" |
//     "corrupted"; storedKey is an opaque string or null (key material never
//     interpreted — byte-equality checks only).

import { canonicalKeyHexFromEntropy, planKeyLifecycle } from "./key.ts";

/** §B: pure-hex shapes are GENERATED in-test from byte seeds — never stored literals. */
function seedHex(startByte: number) {
	return Buffer.from(Array.from({ length: 32 }, (_, i) => (startByte + i) % 256)).toString("hex");
}

const FIXT_STORED = "FIXT_stored-key-stand-in_0001"; // self-evidently fictional (§B)

// F058 (M4): the file's arms grouped under one module subject
// (suite-level failure label; interleaved harness defs ride inside the
// describe scope; assertions byte-preserved, nothing moved).
describe("keygen + key-lifecycle decision table (A1/R-010/A3)", () => {
	test("A1-keygen: canonical form is exactly 64 lowercase hex chars derived from injected entropy", () => {
		const hex = canonicalKeyHexFromEntropy(new Uint8Array(Array.from({ length: 32 }, (_, i) => i)));
		assert.match(hex, /^[0-9a-f]{64}$/, "canonical form: 64 lowercase hex (256-bit, §C)");
		assert.equal(hex, seedHex(0), "canonical derivation is deterministic over the injected seed");
		assert.notEqual(
			hex,
			canonicalKeyHexFromEntropy(new Uint8Array(Array.from({ length: 32 }, (_, i) => i + 1))),
			"distinct entropy seeds yield distinct keys (guard against constant-return vacuity)",
		);
	});

	test("A1-keygen: wrong-width entropy is rejected loudly (never silently truncated/padded)", () => {
		assert.throws(
			() => canonicalKeyHexFromEntropy(new Uint8Array(16)),
			"128-bit input must throw — the canonical form pins 256-bit (§C)",
		);
		assert.throws(() => canonicalKeyHexFromEntropy(new Uint8Array(0)), "empty entropy must throw");
	});

	test("A1-keygen: existing key is never regenerated — returned byte-equal to the stored stand-in (§C)", () => {
		const decision = planKeyLifecycle({ storedKey: FIXT_STORED, databaseFile: "present" });
		assert.equal(decision.kind, "reuse-stored", "a stored key on an existing DB is reused as-is");
		assert.equal(
			decision.key,
			FIXT_STORED,
			"reuse is byte-equal to the stored value — regeneration of any shape is forbidden (§C)",
		);
	});

	test("A1-keygen: first launch (no stored key, no DB) plans a first-launch generation", () => {
		const decision = planKeyLifecycle({ storedKey: null, databaseFile: "absent" });
		assert.equal(
			decision.kind,
			"generate-first-launch",
			"first launch generates from OS entropy (§C generation contract)",
		);
	});

	test("A1-orphankey decision table (R-010): stored key + no DB => fresh DB stamped at creation with stored key", () => {
		const decision = planKeyLifecycle({ storedKey: FIXT_STORED, databaseFile: "absent" });
		assert.equal(
			decision.kind,
			"fresh-db-with-stored-key",
			"iOS-reinstall orphan nuance: stored key + absent DB must stamp the fresh DB with the stored key — consistent by construction",
		);
		assert.equal(decision.key, FIXT_STORED, "the stamped key is the stored one — no re-mint");
	});

	test("A1-orphankey decision table (R-010): stored key + corrupted DB => fail-closed, never silent re-key", () => {
		const decision = planKeyLifecycle({ storedKey: FIXT_STORED, databaseFile: "corrupted" });
		assert.equal(
			decision.kind,
			"fail-closed-store-unreadable",
			"corrupted DB with a stored key must fail closed (never silently re-key and orphan the data)",
		);
	});

	test("A3-failclosed-map (L1 half): missing key with a present/corrupted DB maps fail-closed into the init-failure path", () => {
		const cases: {
			storedKey: string | null;
			databaseFile: "present" | "absent" | "corrupted";
		}[] = [
			{ storedKey: null, databaseFile: "present" },
			{ storedKey: null, databaseFile: "corrupted" },
		];
		let seen = 0;
		for (const state of cases) {
			const decision = planKeyLifecycle(state);
			assert.equal(
				decision.kind,
				"fail-closed-store-unreadable",
				`missing-key state ${JSON.stringify(state)} must map to the fail-closed Quiet Error path (AC3), never an unhandled/crash shape and never a re-mint`,
			);
			assert.notEqual(
				decision.kind,
				"generate-first-launch",
				"a missing key over an existing DB is NEVER resolved by minting a new key (that orphans the catalog)",
			);
			seen += 1;
		}
		assert.ok(seen > 0, `decision-table cases run: ${seen} (non-vacuous counter)`);
		console.log(`[A3-failclosed-map L1] cases: ${seen}`);
	});
});
