import assert from "node:assert/strict";
import { afterEach, describe, test } from "@jest/globals";
import { R1_TIMES } from "./r1-atdd-fixtures.ts";
import {
	createRun9Fixture,
	RUN9_J,
	RUN9_K,
	RUN9_OTHER,
	run9Record,
	run9Refusal,
	run9ResetMocks,
} from "./r1-run9.test-helper.ts";

afterEach(run9ResetMocks);
describe("R1 run9 independent active F/P creator authority", () => {
	for (const prior of [false, true])
		for (const role of ["F", "P"] as const) {
			// P is created only when a prior G0 exists; source-null P is tested separately.
			if (role === "P" && !prior) continue;
			for (const creator of [null, RUN9_OTHER])
				for (const phase of ["established", "needs-recovery"] as const) {
					const id = `R1-R9-${role === "P" ? "A03" : prior ? "A02" : "A01"}/${phase}/${creator === null ? "null" : "X"}`;
					test(id, async () => {
						const f = createRun9Fixture(prior);
						try {
							await f.established();
							const journal = f.journal();
							journal.phase = phase;
							assert.ok(
								journal.roles[role],
								"actual create-return receipt exists before substitution",
							);
							journal.roles[role]!.creatorOperationId = creator;
							f.values.set(RUN9_J, JSON.stringify(journal));
							run9Record({ id, reached: "actual-established-creator-substitution", injections: 1 });
							await run9Refusal(f);
						} finally {
							await f.destroy();
						}
					});
				}
		}
	test("R1-R9-A05/G0-N-Q: legitimate carried receipts survive cold adapters", async () => {
		const f = createRun9Fixture();
		try {
			for (const generation of ["A", "B", "C"] as const) {
				assert.equal((await f.write(generation)).status, "committed");
				assert.equal(f.values.get("backup_last_timestamp"), R1_TIMES[generation]);
				const j = f.journal();
				assert.equal(j.phase, "completed");
				assert.equal(j.roles.F?.creatorOperationId, j.operationId);
				assert.ok(f.values.get(RUN9_K), "real creates and handoffs must persist independent K");
				f.reopen();
			}
		} finally {
			await f.destroy();
		}
	});
});

// Frozen B01 IDs expand exactly; every leaf drives real production ports.
import {
	RUN9_DELETION_ID_SHA256,
	RUN9_HASH,
	run9DeletionCase,
	run9DeletionCases,
} from "./r1-run9.test-helper.ts";

describe("R1 run9 D00-D09 deletion acknowledgement cuts", () => {
	const cases = run9DeletionCases();
	test("R1-R9-B01/exact-approved-567-ID-binding", () => {
		assert.equal(cases.length, 567);
		assert.equal(new Set(cases.map((c) => c.id)).size, 567);
		assert.equal(RUN9_HASH(cases.map((c) => c.id).join("\n")), RUN9_DELETION_ID_SHA256);
	});
	for (const c of cases)
		test(c.id, async () => {
			await run9DeletionCase(c);
		});
});
