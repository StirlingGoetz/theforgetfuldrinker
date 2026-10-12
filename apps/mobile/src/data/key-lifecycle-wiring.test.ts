import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";

// Step-8 remediation arm (F-7-1 / BH-1 / EC-5 / AA-1 — AC3): the production key
// path and the pinned L1 decision table COINCIDE. Before the fix, production
// minted + PERSISTED a fresh SecureStore key on any null read before opening
// (key.ts ensureStoreKey), contradicting the pinned rows (null+present ⇒
// fail-closed-store-unreadable, never generate-first-launch) while
// planKeyLifecycle sat with zero production callers and the composition-root
// comment claimed a mapping that did not exist.
// Landed shape pinned here (candidate-key persist-after-probe, decision-table
// driven): read stored → mint CANDIDATE in memory (null path only) → open keyed
// → page-1 probe as the file-state oracle → planKeyLifecycle maps the state →
// persist ONLY on generate-first-launch (probe-passed fresh file); a
// probe-failure persists NOTHING and throws into the fail-closed init mapping.
// L1 orchestration suite: every native half injected (recording doubles); the
// decision function is the REAL module-level table — never substituted.
//
// Amendment #1 context (story Change Log 1.3): ensureStoreKey was superseded by
// the readStoredKey / mintCandidateKey / persistStoreKey trio — the
// persist-after-probe ordering is structurally inexpressible in the atomic
// ensure-store shape. Behavioral contract rows preserved.

import { openWithKeyLifecycle } from "./connection.ts";
import { type DatabaseFileState, planKeyLifecycle, type StoredKey } from "./key.ts";

const FIXT_STORED = "FIXT_stored-key-stand-in_0010"; // self-evidently fictional (§B)
const FIXT_CANDIDATE = "FIXT_candidate-key-stand-in_0011"; // mint-side stand-in (§B)

interface Scenario {
	storedKey: StoredKey;
	probeFails: boolean;
}

function harness({ storedKey, probeFails }: Scenario) {
	const events: string[] = [];
	const counts = { reads: 0, mints: 0, opens: 0, probes: 0, persists: 0 };
	const persisted: string[] = [];
	return {
		events,
		counts,
		persisted,
		seams: {
			async readStoredKey(): Promise<StoredKey> {
				counts.reads += 1;
				events.push("readStoredKey");
				return storedKey;
			},
			async mintCandidateKey(): Promise<string> {
				counts.mints += 1;
				events.push("mintCandidateKey");
				return FIXT_CANDIDATE;
			},
			async persistStoreKey(keyHex: string): Promise<void> {
				counts.persists += 1;
				persisted.push(keyHex);
				events.push(`persistStoreKey:${keyHex}`);
			},
			async open(keyHex: string): Promise<{ key: string }> {
				counts.opens += 1;
				events.push(`open:${keyHex}`);
				return { key: keyHex };
			},
			probe(_database: { key: string }): void {
				counts.probes += 1;
				if (probeFails) {
					events.push("probe:fail");
					throw new Error("FIXT page-1 handshake failure (probe oracle)");
				}
				events.push("probe:ok");
			},
		},
	};
}

// F057 (M4): the file's arms grouped under one module subject
// (suite-level failure label; interleaved harness defs ride inside the
// describe scope; assertions byte-preserved, nothing moved).
describe("key lifecycle wiring through the decision-table orchestration (F-7-1)", () => {
	test("F-7-1 null-stored + probe-pass (fresh file): mint in memory, persist AFTER the probe — the pinned generate-first-launch row", async () => {
		const h = harness({ storedKey: null, probeFails: false });
		const outcome = await openWithKeyLifecycle(h.seams);
		assert.deepEqual(
			h.events,
			[
				"readStoredKey",
				"mintCandidateKey",
				`open:${FIXT_CANDIDATE}`,
				"probe:ok",
				`persistStoreKey:${FIXT_CANDIDATE}`,
			],
			"persist-after-probe ordering: the candidate is offered to the open, probed, and only then persisted",
		);
		assert.equal(h.counts.persists, 1, "exactly one persist (the fresh-file stamp)");
		assert.equal(
			h.persisted[0],
			FIXT_CANDIDATE,
			"the persisted key is the probed candidate byte-equal",
		);
		assert.equal(
			outcome.decision.kind,
			"generate-first-launch",
			"the REAL decision table drives the production path (probe-passed null path ⇒ absent ⇒ generate)",
		);
		assert.equal(outcome.keyHex, FIXT_CANDIDATE, "the runtime key is the persisted candidate");
	});

	test("F-7-1 null-stored + probe-fail (missing key over a present DB): NOTHING persisted — never mint-over-present (AC3 fail-closed)", async () => {
		const h = harness({ storedKey: null, probeFails: true });
		await assert.rejects(
			() => openWithKeyLifecycle(h.seams),
			/fail-closed/,
			"probe failure under an offered candidate maps fail-closed (never silently rebuilt)",
		);
		assert.equal(
			h.counts.persists,
			0,
			"ZERO persists on the missing-key-over-present-DB path — the pre-fix superfluous SecureStore write is structurally gone",
		);
		assert.equal(
			h.counts.mints,
			1,
			"the candidate is minted in memory only (discarded on fail-closed)",
		);
		assert.deepEqual(
			h.events,
			["readStoredKey", "mintCandidateKey", `open:${FIXT_CANDIDATE}`, "probe:fail"],
			"the path ends at the failed probe — persist is unreachable",
		);
	});

	test("F-7-1 stored + probe-pass: reuse-stored byte-equal — zero mint, zero persist (§C no-regeneration)", async () => {
		const h = harness({ storedKey: FIXT_STORED, probeFails: false });
		const outcome = await openWithKeyLifecycle(h.seams);
		assert.deepEqual(
			h.events,
			["readStoredKey", `open:${FIXT_STORED}`, "probe:ok"],
			"the stored key is offered byte-equal; no candidate machinery engages",
		);
		assert.equal(h.counts.mints, 0, "never re-mints over a stored key");
		assert.equal(h.counts.persists, 0, "never re-persists a stored key");
		assert.equal(outcome.decision.kind, "reuse-stored", "the pinned reuse row drives production");
		assert.equal(outcome.keyHex, FIXT_STORED, "reuse byte-equal");
	});

	test("F-7-1 stored + probe-fail (present DB unreadable under the stored key): fail-closed throw, zero persist", async () => {
		const h = harness({ storedKey: FIXT_STORED, probeFails: true });
		await assert.rejects(() => openWithKeyLifecycle(h.seams), /fail-closed/);
		assert.equal(h.counts.persists, 0);
		assert.equal(
			h.counts.mints,
			0,
			"corruption under a stored key never triggers a candidate mint",
		);
	});

	test("F-7-1 coincidence pin: every production outcome equals the independently recomputed decision-table row", async () => {
		// The probe is page-1-scoped (F-7-6 narrowed semantics): a failed handshake
		// buckets "corrupted" (page-1 unreadable under the offered key) — covering
		// both pinned unreadable rows: null+present and null+corrupted BOTH yield
		// fail-closed-store-unreadable, so the bucket is honest for the null path.
		assert.equal(
			planKeyLifecycle({ storedKey: null, databaseFile: "present" }).kind,
			planKeyLifecycle({ storedKey: null, databaseFile: "corrupted" }).kind,
			"null-stored unreadable rows coincide (fail-closed) — the probe bucket never misclassifies the null path",
		);
		const rows: { scenario: Scenario; expectedFile: DatabaseFileState; expectedKind: string }[] = [
			{
				scenario: { storedKey: null, probeFails: false },
				expectedFile: "absent",
				expectedKind: "generate-first-launch",
			},
			{
				scenario: { storedKey: FIXT_STORED, probeFails: false },
				expectedFile: "present",
				expectedKind: "reuse-stored",
			},
		];
		let seen = 0;
		for (const row of rows) {
			const outcome = await openWithKeyLifecycle(harness(row.scenario).seams);
			const tableRow = planKeyLifecycle({
				storedKey: row.scenario.storedKey,
				databaseFile: row.expectedFile,
			});
			assert.equal(
				outcome.decision.kind,
				tableRow.kind,
				`production outcome for ${JSON.stringify(row.scenario)} equals the decision-table row (${row.expectedFile})`,
			);
			assert.equal(outcome.decision.kind, row.expectedKind, "pinned kind token");
			seen += 1;
		}
		assert.ok(seen > 0, `coincidence rows run: ${seen} (non-vacuous)`);
		for (const failScenario of [
			{ storedKey: null, probeFails: true },
			{ storedKey: FIXT_STORED, probeFails: true },
		] as const) {
			await assert.rejects(() => openWithKeyLifecycle(harness(failScenario).seams), /fail-closed/);
			const tableRow = planKeyLifecycle({
				storedKey: failScenario.storedKey,
				databaseFile: "corrupted",
			});
			assert.equal(
				tableRow.kind,
				"fail-closed-store-unreadable",
				`probe-fail scenario ${JSON.stringify(failScenario)} maps to the pinned unreadable row`,
			);
			seen += 1;
		}
		console.log(`[F-7-1 key-lifecycle wiring] coincidence rows: ${seen}`);
	});

	test("F-7-1 static pin: the composition root's initStore is wired through the decision-table orchestrator (production caller exists)", () => {
		const source = readFileSync(join(import.meta.dirname, "connection.ts"), "utf8");
		assert.ok(source.length > 0, "haystack non-empty (composition root source)");
		assert.ok(
			source.includes("planKeyLifecycle"),
			"planKeyLifecycle has a PRODUCTION caller (the F-7-1 dead-table hole is closed at the root)",
		);
		const initIndex = source.indexOf("export async function initStore");
		assert.ok(initIndex >= 0, "initStore present");
		const orchestratorIndex = source.indexOf("openWithKeyLifecycle", initIndex);
		assert.ok(
			orchestratorIndex > initIndex,
			"initStore's own body invokes the decision-table orchestrator — the tested path IS the production path",
		);
	});
});
