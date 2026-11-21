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

import {
	RUN9_TRANSFER_STEPS,
	run9TransferCase,
	run9TransferFaults,
} from "./r1-run9.test-helper.ts";

describe("R1 run9 N02-N06 actual future event transfers", () => {
	for (const family of [
		"initialize",
		"initialize-legacy",
		"initialize-orphan",
		"create-P",
		"create-T",
		"create-F",
		"handoff",
	])
		for (const step of RUN9_TRANSFER_STEPS)
			for (const fault of run9TransferFaults(step)) {
				const row = family.startsWith("initialize") ? "N02" : family === "handoff" ? "N06" : "N03";
				test(`R1-R9-${row}/${family}/${step}/${fault}`, async () => {
					await run9TransferCase(family, step, fault);
				});
			}
});

import { R1_F, R1_P, R1_T } from "./r1-atdd-fixtures.ts";
import {
	assertRun9NoMutations,
	assertRun9Survivor,
	RUN9_EXPECTED,
	run9CurrentAuthorityFixture,
	run9PendingCase,
} from "./r1-run9.test-helper.ts";

describe("R1 run9 N04/N05 actual pending event projections", () => {
	for (const kind of [
		"initialize",
		"create-P",
		"create-T",
		"create-F",
		"handoff",
		"remove",
		"remove-clear",
		"repair",
	])
		for (const projection of ["acceptedJ", "nextJ", "thirdJ", "tampered-origin"] as const)
			test(`R1-R9-${projection === "acceptedJ" ? "N04" : "N05"}/${kind}/${projection}`, async () => {
				await run9PendingCase(kind, projection);
			});
});

describe("R1 run9 N03 provider create before and after identity return", () => {
	for (const role of ["F", "P", "T"] as const)
		for (const fault of ["reject-before", "effect-then-throw", "cut-before", "cut-after"] as const)
			test(`R1-R9-N03/${role}/provider-${fault}`, async () => {
				const f = createRun9Fixture(true);
				const name = { F: R1_F, P: R1_P, T: R1_T }[role];
				let hits = 0;
				let atFault: ReturnType<typeof f.freeze> | null = null;
				try {
					f.saf.arm({ op: "create", name, variant: fault });
					f.saf.onPrimitiveFailure(() => {
						hits = f.saf.faultHits();
						atFault = f.freeze();
						f.cut();
					});
					await f.write();
					assert.equal(hits, 1, "real provider create must fail at the requested role");
					const effect = atFault as ReturnType<typeof f.freeze> | null;
					assert.ok(effect);
					const afterEffect = fault === "effect-then-throw" || fault === "cut-after";
					assert.equal(
						effect.documents.some((d) => d.name === name),
						afterEffect,
					);
					assertRun9Survivor(f, RUN9_EXPECTED.G0, "fixed G0 through failed create");
					f.reopen();
					if (afterEffect) {
						const before = f.freeze();
						const start = f.events.length;
						await assert.rejects((await f.controller()).recover());
						assertRun9NoMutations(f, before, start);
					} else {
						await (await f.controller()).recover();
						assert.equal((await f.write("C")).status, "committed");
						assertRun9Survivor(
							f,
							RUN9_EXPECTED.Q,
							"pre-effect absence allows genuine next request",
						);
					}
				} finally {
					run9Record({
						id: `R1-R9-N03/${role}/provider-${fault}`,
						entered: true,
						reached: hits,
						fired: hits,
						atFault,
					});
					await f.destroy();
				}
			});
});

const malformedK: Record<string, (k: ReturnType<typeof run9CurrentAuthorityFixture>) => void> = {
	"unknown-field": (k) => Object.assign(k, { unknown: true }),
	folder: (k) => {
		k.folder = { ...k.folder, uri: `${k.folder.uri}/other` };
	},
	fingerprint: (k) => {
		k.fingerprint = "0".repeat(64);
	},
	"revision-zero": (k) => {
		k.revision = 0;
	},
	"revision-fraction": (k) => {
		k.revision = 1.5;
	},
	"revision-unsafe": (k) => {
		k.revision = Number.MAX_SAFE_INTEGER + 1;
	},
	"revision-gap": (k) => {
		k.transition.fromRevision = k.revision - 2;
	},
	"wrong-operation": (k) => {
		k.operation.id = RUN9_OTHER;
	},
	"bad-candidate": (k) => {
		k.operation.candidate = { byteLength: -1, sha256: "bad" };
	},
	"unknown-origin": (k) => {
		Object.assign(k.receipts[0]!.origin, { kind: "checksum-only" });
	},
	"origin-owner": (k) => {
		k.receipts[0]!.origin.operationId = RUN9_OTHER;
	},
	"receipt-alias": (k) => {
		k.receipts[1]!.document.uri = k.receipts[0]!.document.uri;
	},
	"duplicate-id": (k) => {
		k.receipts[1]!.id = k.receipts[0]!.id;
	},
	"receipt-bound": (k) => {
		while (k.receipts.length < 7) k.receipts.push(structuredClone(k.receipts[0]!));
	},
	"T-carry": (k) => {
		Object.assign(k.operation.carried, { T: k.receipts[1]!.id });
	},
	"third-J-anchor": (k) => {
		k.transition.nextJ = "{}";
	},
	"checkpoint-target": (k) => {
		Object.assign(k.transition, { targetReceiptId: k.receipts[0]!.id });
	},
	"unknown-transition": (k) => {
		k.transition.kind = "permit-all";
	},
};
describe("R1 run9 N08 closed K and all-role/source refusal", () => {
	for (const [name, mutate] of Object.entries(malformedK))
		test(`R1-R9-N08/closed-K/${name}/zero-mutations`, async () => {
			const f = createRun9Fixture();
			try {
				await f.established();
				const k = run9CurrentAuthorityFixture(f.journal());
				mutate(k);
				f.values.set(RUN9_K, JSON.stringify(k));
				f.reopen();
				await run9Refusal(f);
			} finally {
				await f.destroy();
			}
		});
	for (const role of ["F", "P", "T", "source"] as const)
		for (const damage of ["creator", "uri", "content", "missing", "directory"] as const)
			test(`R1-R9-N08/all-role-gate/${role}/${damage}`, async () => {
				const f = createRun9Fixture(true);
				try {
					await f.established();
					const j = f.journal();
					const receipt = role === "source" ? j.source! : j.roles[role]!;
					assert.ok(receipt);
					if (damage === "creator") receipt.creatorOperationId = RUN9_OTHER;
					if (damage === "uri") receipt.uri += "/foreign";
					if (damage === "content") receipt.sha256 = "0".repeat(64);
					if (damage === "missing") {
						if (role === "source") j.source = null;
						else f.saf.documents.delete(receipt.uri);
					}
					if (damage === "directory") receipt.kind = "directory";
					f.values.set(RUN9_J, JSON.stringify(j));
					f.reopen();
					await run9Refusal(f);
				} finally {
					await f.destroy();
				}
			});
});

describe("R1 run9 N03 conflicting returned native identities", () => {
	for (const role of ["F", "P", "T"] as const)
		for (const fault of ["wrong-suffix", "wrong-uri", "duplicate-name"] as const)
			test(`R1-R9-N03/${role}/${fault}/unowned-occupants-retained`, async () => {
				const f = createRun9Fixture(true);
				let reached = 0;
				try {
					const name = { F: R1_F, P: R1_P, T: R1_T }[role];
					f.saf.arm({ op: "create", name, variant: fault });
					assert.equal((await f.write()).status, "failed");
					reached = f.saf.faultHits();
					assert.equal(reached, 1, "real native create must produce the conflicting identity");
					const occupants = f.saf.snapshot();
					assert.ok(
						occupants.some((d) => d.name.startsWith(name)),
						"unowned effect cannot disappear",
					);
					f.reopen();
					const before = f.freeze();
					const at = f.events.length;
					await assert.rejects((await f.controller()).recover());
					assertRun9NoMutations(f, before, at);
				} finally {
					run9Record({
						entered: true,
						site: "conflicting-create-identity",
						role,
						fault,
						reached,
						fired: reached,
					});
					await f.destroy();
				}
			});
	for (const raw of ["{", "null", "[]", "{}"])
		test(`R1-R9-N08/closed-K/raw-${raw}/zero-mutations`, async () => {
			const f = createRun9Fixture();
			try {
				await f.established();
				f.values.set(RUN9_K, raw);
				f.reopen();
				await run9Refusal(f);
			} finally {
				await f.destroy();
			}
		});
});
