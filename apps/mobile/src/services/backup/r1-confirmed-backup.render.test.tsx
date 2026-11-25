import assert from "node:assert/strict";
import { afterEach, describe, test } from "@jest/globals";
import { R1_F, R1_REFERENCE, R1_T, R1_TIMES, r1Deferred } from "./r1-atdd-fixtures.ts";
import {
	createRun9Fixture,
	RUN9_C,
	RUN9_EXPECTED,
	RUN9_HASH,
	RUN9_J,
	RUN9_K,
	RUN9_RAW,
	run9Record,
	run9ResetMocks,
} from "./r1-run9.test-helper.ts";

afterEach(run9ResetMocks);

describe("R1 run9 acknowledged last confirmed backup", () => {
	for (const fault of [
		"normal",
		"reject-before",
		"effect-throw-exact",
		"mismatch",
		"unavailable",
		"cut-before",
		"cut-after",
	] as const) {
		test(`R1-R9-N09/C/${fault}`, async () => {
			const f = createRun9Fixture();
			let hits = 0;
			let puts = 0;
			let reads = 0;
			let result: Awaited<ReturnType<typeof f.write>> | null = null;
			try {
				f.observe((e) => {
					if (e.key !== RUN9_C) return;
					if (e.op === "set" && e.stage === "before") {
						hits++;
						puts++;
						assert.deepEqual(
							RUN9_RAW.map((k) => f.values.get(k)),
							[JSON.stringify(R1_REFERENCE), "1", R1_TIMES.B],
							"C comes strictly after all actual raw acknowledgements",
						);
						assert.equal(f.saf.snapshot().find((d) => d.name === R1_F)?.bytes, RUN9_EXPECTED.N);
						if (fault === "reject-before" || fault === "cut-before") {
							if (fault === "cut-before") f.cut();
							throw new Error(`run9 C ${fault}`);
						}
					}
					if (e.op === "set" && e.stage === "after") {
						if (fault === "effect-throw-exact") throw new Error("run9 C primary effect failure");
						if (fault === "cut-after") {
							f.cut();
							throw new Error("run9 C process lost");
						}
					}
					if (e.op === "get" && e.stage === "after" && puts > 0) {
						reads++;
						if (fault === "mismatch") return null;
						if (fault === "unavailable") throw new Error("run9 C read unavailable");
					}
				});
				result = await f.write().catch(() => null);
				assert.equal(hits, 1, "new real write must actually attempt C exactly once");
				assert.equal(puts, 1, "C has no immediate replay");
				const expectedStatus =
					fault === "normal" || fault === "effect-throw-exact" ? "committed" : "failed";
				if (!fault.startsWith("cut")) assert.equal(result?.status, expectedStatus);
				f.reopen();
				const confirmed = f.values.get(RUN9_C) ?? null;
				const before = RUN9_RAW.map((k) => f.values.get(k));
				await (await f.controller()).recover().catch(() => undefined);
				assert.equal(f.values.get(RUN9_C) ?? null, confirmed, "recovery never replays C");
				assert.deepEqual(
					RUN9_RAW.map((k) => f.values.get(k)),
					before,
					"recovery never replays raw success fields",
				);
			} finally {
				run9Record({
					id: `R1-R9-N09/C/${fault}`,
					hits,
					puts,
					reads,
					status: result?.status ?? null,
				});
				await f.destroy();
			}
		});
	}
	test("R1-R9-C03/confirmed-before-cleanup: native C is exact and cold-readable on cleanupPending", async () => {
		const f = createRun9Fixture();
		try {
			f.saf.arm({ op: "delete", name: R1_T, variant: "reject-before" });
			const result = await f.write();
			assert.equal(f.saf.faultHits(), 1);
			assert.deepEqual(result, {
				status: "committed",
				timestamp: R1_TIMES.B,
				cleanupPending: true,
			});
			assert.ok(
				f.values.get(RUN9_C),
				"committed cleanupPending requires a durable confirmed pair before cleanup",
			);
			const c = JSON.parse(f.values.get(RUN9_C)!);
			const j = f.journal();
			assert.deepEqual(
				Object.keys(c).sort(),
				[
					"version",
					"origin",
					"folder",
					"fingerprint",
					"operationId",
					"timestamp",
					"candidate",
					"final",
				].sort(),
			);
			assert.equal(c.version, 1);
			assert.equal(c.origin, "native");
			assert.deepEqual(c.folder, R1_REFERENCE);
			assert.equal(c.fingerprint, RUN9_HASH(R1_REFERENCE.uri));
			assert.equal(c.operationId, j.operationId);
			assert.equal(c.timestamp, R1_TIMES.B);
			assert.equal(c.candidate.sha256, RUN9_HASH(RUN9_EXPECTED.N));
			assert.equal(c.candidate.byteLength, Buffer.byteLength(RUN9_EXPECTED.N));
			assert.equal(c.final.creatorOperationId, j.operationId);
			assert.equal(c.final.uri, j.roles.F?.uri);
			const exact = f.values.get(RUN9_C);
			f.reopen();
			await (await f.controller()).recover();
			assert.equal(f.values.get(RUN9_C), exact);
			assert.equal(f.values.get("backup_last_timestamp"), R1_TIMES.B);
		} finally {
			await f.destroy();
		}
	});

	for (const bad of ["unknown-field", "bad-json", "bad-time", "null"] as const) {
		test(`R1-R9-N14/${bad}/present-invalid-not-absent`, async () => {
			const f = createRun9Fixture();
			try {
				const values = {
					"unknown-field": '{"version":1,"unexpected":true}',
					"bad-json": "{",
					"bad-time": '{"version":1,"origin":"legacy-compatible","timestamp":"tomorrow"}',
					null: "null",
				};
				f.values.set(RUN9_C, values[bad]);
				const before = f.freeze();
				assert.equal((await f.write()).status, "failed");
				assert.deepEqual(
					f.freeze(),
					before,
					"malformed C must stop new native work without repair or raw mutation",
				);
			} finally {
				await f.destroy();
			}
		});
	}
	for (const key of [RUN9_J, RUN9_K, RUN9_C])
		test(`R1-R9-C12/private-never-exported/${key}`, async () => {
			const f = createRun9Fixture();
			try {
				f.values.set(key, "private-synthetic");
				f.values.set("milestone_backup_suggestion_dismissed", "1");
				const record = await f.production.serializer.readRecordOwnedSnapshotMeta(f.meta);
				assert.deepEqual(record, { milestone_backup_suggestion_dismissed: "1" });
				const exported = JSON.parse(
					f.production.serializer.serializeSnapshot([], R1_TIMES.B, record),
				);
				assert.deepEqual(exported.meta, { milestone_backup_suggestion_dismissed: "1" });
				assert.equal(Object.hasOwn(exported.meta, key), false);
			} finally {
				await f.destroy();
			}
		});
});

import { jest } from "@jest/globals";
import { act, cleanup, render, screen } from "@testing-library/react-native";
import * as React from "react";
import * as ReactNative from "react-native";
import type { StoreRuntime } from "../../data/connection.ts";
import { createWriteQueue } from "../../data/writer.ts";
import {
	run9CurrentAuthorityFixture,
	run9LegacyConfirmed,
	run9NativeConfirmed,
} from "./r1-run9.test-helper.ts";
import { createR1Sqlite } from "./r1-sqlite.test-helper.ts";

// The real page consumes the real raw-meta seam. No status policy is implemented
// by this fixture; traps prove that mounting cannot write or touch the provider.
async function statusPage(values: Map<string, string>, sql?: ReturnType<typeof createR1Sqlite>) {
	jest.doMock("react", () => React);
	jest.doMock("react-native", () => ReactNative);
	const runtimeAccess =
		require("../../data/runtime-access.ts") as typeof import("../../data/runtime-access.ts");
	const writer = require("./writer-runtime.ts") as typeof import("./writer-runtime.ts");
	const queue = sql?.writeQueue ?? createWriteQueue();
	const initialWriter = jest.spyOn(writer, "getSnapshotWriterRuntime");
	let providerCalls = 0;
	class StatusProviderTrap {
		constructor() {
			providerCalls++;
			throw new Error("status attempted provider access");
		}
	}
	jest.doMock("expo-file-system", () => ({
		Directory: StatusProviderTrap,
		File: StatusProviderTrap,
	}));
	const reads: string[] = [];
	const mutations: string[] = [];
	let probe: ((key: string, value: string | null) => string | null | undefined) | null = null;
	const meta = {
		async get(key: string) {
			reads.push(key);
			const value = sql ? await sql.meta.get(key) : (values.get(key) ?? null);
			const projected = probe?.(key, value);
			return projected !== undefined ? projected : value;
		},
		async set(key: string) {
			mutations.push(key);
			throw new Error("status must never mutate");
		},
	};
	const spoken = jest
		.spyOn(ReactNative.AccessibilityInfo, "announceForAccessibility")
		.mockImplementation(() => undefined);
	jest.spyOn(Date.prototype, "toISOString").mockReturnValue(R1_TIMES.A);
	const runtime = { meta, writeQueue: queue } as unknown as StoreRuntime;
	runtimeAccess.setStoreRuntime(runtime);
	const Settings = (
		require("../../../app/settings.tsx") as typeof import("../../../app/settings.tsx")
	).default;
	const settle = async () => {
		await act(async () => {
			await new Promise<void>((done) => setImmediate(done));
		});
	};
	return {
		reads,
		mutations,
		observe(next: typeof probe) {
			probe = next;
		},
		async mount() {
			render(<Settings />);
			await settle();
			assert.equal(initialWriter.mock.calls.length, 0, "status mount must not construct a writer");
			assert.equal(providerCalls, 0, "status mount must remain provider-free");
		},
		async event() {
			const core = writer.getSnapshotWriterRuntime();
			await act(async () => {
				const result = await core.enqueue(
					{
						meta,
						readEntries: async () => {
							throw new Error("real failed status-event writer");
						},
						serialize: () => "",
						clock: () => R1_TIMES.A,
						filePort: {
							write: async () => {},
							read: async () => "",
							exists: async () => false,
							delete: async () => {},
							rename: async () => {},
						},
					},
					{ folderReference: null },
				);
				assert.equal(result.status, "failed");
			});
			await settle();
		},
		pair(folder = R1_REFERENCE.displayName, hour = "01") {
			assert.ok(
				screen.queryByText(`Folder: ${folder}`),
				`real page must display confirmed folder ${folder}`,
			);
			assert.ok(
				screen.queryByText(`Last backup: today, ${hour}:00`),
				"real page must retain exact confirmed time",
			);
		},
		unconfirmed() {
			assert.equal(
				screen.queryAllByText(/^Folder: /).length,
				0,
				"raw plausible pair must not fabricate success",
			);
		},
		async destroy() {
			try {
				cleanup();
				await queue.enqueue(async () => undefined);
				assert.deepEqual(mutations, []);
				assert.equal(providerCalls, 0, "status read cannot open provider handles");
				assert.equal(spoken.mock.calls.length, 0, "status read is silent");
			} finally {
				runtimeAccess.setStoreRuntime(null);
				writer.setSnapshotWriterRuntime(null);
				probe = null;
				values.clear();
				run9Record({
					statusReads: reads,
					statusMutations: mutations,
					providerCalls,
					cleanup: values.size === 0,
					resource: "unmounted-page-and-status-store",
				});
				jest.restoreAllMocks();
				jest.dontMock("react");
				jest.dontMock("react-native");
			}
		},
	};
}
function statusValues() {
	return new Map<string, string>([
		[RUN9_RAW[0]!, JSON.stringify(R1_REFERENCE)],
		[RUN9_RAW[1]!, "1"],
		[RUN9_RAW[2]!, R1_TIMES.A],
	]);
}

// Old J serialization is a status input, never used to mint future event proof.
function oldStatusJournal() {
	const bytes = RUN9_EXPECTED.G0;
	const candidate = { byteLength: Buffer.byteLength(bytes), sha256: RUN9_HASH(bytes) };
	const operationId = "30000000-0000-4000-8000-000000000001";
	return {
		version: 1 as const,
		operationId,
		folder: R1_REFERENCE,
		fingerprint: RUN9_HASH(R1_REFERENCE.uri),
		phase: "completed" as "completed" | "established",
		candidate,
		source: null,
		roles: {
			F: {
				name: R1_F,
				uri: `${R1_REFERENCE.uri}/document/status-F`,
				kind: "file" as const,
				...candidate,
				creatorOperationId: operationId,
			},
			P: null,
			T: null,
		},
		bookkeeping: true,
	};
}

describe("R1 run9 C05-C09/N10 bounded cold status compatibility", () => {
	for (const condition of [
		"no-native",
		"completed-old",
		"active-true-old",
		"active-false-old-committed",
		"active-false-old-partial-identical",
		"bad-J",
		"bad-K",
		"present-K",
		"wrong-owner",
		"wrong-candidate",
		"wrong-folder",
		"wrong-time",
		"completed-with-T",
		"repaired-old-negative",
	])
		test(`R1-R9-C06-C07-N10/status/${condition}`, async () => {
			const values = statusValues();
			const j = oldStatusJournal();
			if (condition !== "no-native") {
				if (condition.startsWith("active-")) j.phase = "established";
				if (condition.includes("false")) j.bookkeeping = false;
				if (condition === "wrong-owner") j.roles.F.creatorOperationId = RUN9_OTHER_STATUS;
				if (condition === "wrong-candidate") j.candidate.sha256 = "0".repeat(64);
				if (condition === "wrong-folder") j.folder = { ...j.folder, uri: `${j.folder.uri}/other` };
				if (condition === "wrong-time") values.set(RUN9_RAW[2]!, "tomorrow");
				if (condition === "completed-with-T")
					Object.assign(j.roles, {
						T: { ...j.roles.F, name: R1_T, uri: `${R1_REFERENCE.uri}/document/status-T` },
					});
				if (condition === "repaired-old-negative") j.roles.F.sha256 = RUN9_HASH(RUN9_EXPECTED.N);
				values.set(RUN9_J, condition === "bad-J" ? "{" : JSON.stringify(j));
				if (condition === "bad-K" || condition === "present-K")
					values.set(
						RUN9_K,
						condition === "bad-K" ? "{" : JSON.stringify(run9CurrentAuthorityFixture(j)),
					);
			}
			const page = await statusPage(values);
			try {
				await page.mount();
				if (["no-native", "completed-old", "active-true-old"].includes(condition)) page.pair();
				else page.unconfirmed();
				assert.ok(page.reads.includes(RUN9_C), "actual common status reader must inspect C");
				assert.equal(page.reads.at(-1), RUN9_C, "bounded legacy attempt reads C LAST");
				for (const key of RUN9_RAW.filter((key) => key !== RUN9_RAW[1]))
					assert.equal(
						page.reads.filter((k) => k === key).length,
						2,
						"one bounded tuple recheck, no retry loop",
					);
			} finally {
				await page.destroy();
			}
		});
	for (const change of ["reference", "timestamp", "C-valid", "C-malformed", "C-read-failed"])
		test(`R1-R9-C09/final-recheck/${change}`, async () => {
			const values = statusValues();
			const page = await statusPage(values);
			let fired = 0;
			page.observe((key) => {
				if (key === RUN9_J) {
					fired++;
					if (change === "reference")
						values.set(
							RUN9_RAW[0]!,
							JSON.stringify({ ...R1_REFERENCE, displayName: "ChangedRaw" }),
						);
					if (change === "timestamp") values.set(RUN9_RAW[2]!, R1_TIMES.B);
					if (change === "C-valid") {
						const final = JSON.parse(run9LegacyConfirmed());
						final.folder = { ...final.folder, displayName: "FinalConfirmedC" };
						final.timestamp = R1_TIMES.B;
						values.set(RUN9_C, JSON.stringify(final));
					}
					if (change === "C-malformed") values.set(RUN9_C, "{");
				}
				if (change === "C-read-failed" && key === RUN9_C && fired)
					throw new Error("final C read unavailable");
			});
			try {
				await page.mount();
				assert.equal(fired, 1, "legacy authority read must actually fire the race plant");
				if (change === "C-valid") page.pair("FinalConfirmedC", "02");
				else page.unconfirmed();
				assert.equal(page.reads.at(-1), RUN9_C);
			} finally {
				run9Record({ entered: true, reached: fired, fired, site: `status/${change}` });
				await page.destroy();
			}
		});
});
const RUN9_OTHER_STATUS = "ffffffff-ffff-4fff-8fff-ffffffffffff";

const badConfirmed: Record<string, (c: ReturnType<typeof run9NativeConfirmed>) => void> = {
	"unknown-field": (c) => Object.assign(c, { extra: true }),
	version: (c) => {
		c.version = 2;
	},
	origin: (c) => {
		c.origin = "assumed";
	},
	folder: (c) => {
		c.folder = { ...c.folder, uri: "not-a-grant" };
	},
	"folder-extra": (c) => {
		Object.assign(c.folder, { extra: true });
	},
	fingerprint: (c) => {
		c.fingerprint = "0".repeat(64);
	},
	time: (c) => {
		c.timestamp = "tomorrow";
	},
	creator: (c) => {
		c.final!.creatorOperationId = RUN9_OTHER_STATUS;
	},
	"content-digest": (c) => {
		c.final!.sha256 = "0".repeat(64);
	},
	"content-length": (c) => {
		c.final!.byteLength++;
	},
	"candidate-null": (c) => {
		Object.assign(c, { candidate: null });
	},
	"final-directory": (c) => {
		c.final!.kind = "directory";
	},
	"final-name": (c) => {
		c.final!.name = R1_T;
	},
	operation: (c) => {
		c.operationId = "not-a-uuid";
	},
	"legacy-generation": (c) => {
		c.origin = "legacy-compatible";
	},
};
describe("R1 run9 N14 malformed or unreadable C never falls back", () => {
	for (const condition of [...Object.keys(badConfirmed), "read-failed", "invalid-json", "null"])
		for (const prior of [false, true])
			test(`R1-R9-N14/status/${condition}/${prior ? "hold-prior-live" : "cold-state-A"}`, async () => {
				const values = statusValues();
				const page = await statusPage(values);
				try {
					if (prior) {
						values.set(RUN9_C, run9LegacyConfirmed());
						await page.mount();
						page.pair();
					}
					const c = run9NativeConfirmed(oldStatusJournal(), R1_TIMES.A);
					badConfirmed[condition]?.(c);
					values.set(
						RUN9_C,
						condition === "invalid-json" ? "{" : condition === "null" ? "null" : JSON.stringify(c),
					);
					values.set(
						RUN9_RAW[0]!,
						JSON.stringify({ ...R1_REFERENCE, displayName: "UnconfirmedRaw" }),
					);
					values.set(RUN9_RAW[2]!, R1_TIMES.B);
					let hits = 0;
					page.observe((key) => {
						if (key === RUN9_C) {
							hits++;
							if (condition === "read-failed") throw new Error("C read failed");
						}
					});
					if (prior) await page.event();
					else await page.mount();
					assert.equal(hits, 1, "actual atomic C read must enter malformed/read-failed case");
					if (prior) page.pair();
					else page.unconfirmed();
				} finally {
					await page.destroy();
				}
			});
	for (const [condition, damage] of Object.entries(badConfirmed))
		test(`R1-R9-N14/native-request/${condition}/zero-mutations`, async () => {
			const f = createRun9Fixture();
			try {
				const c = run9NativeConfirmed(oldStatusJournal(), R1_TIMES.A);
				damage(c);
				f.values.set(RUN9_C, JSON.stringify(c));
				const before = f.freeze();
				const at = f.events.length;
				assert.equal((await f.write()).status, "failed");
				assertRun9NoMutations(f, before, at);
			} finally {
				await f.destroy();
			}
		});
	for (const origin of ["native", "legacy-compatible"])
		test(`R1-R9-C06/${origin}/historical-pair-independent-of-current-authority`, async () => {
			const values = statusValues();
			values.set(
				RUN9_C,
				origin === "native"
					? JSON.stringify(run9NativeConfirmed(oldStatusJournal(), R1_TIMES.A))
					: run9LegacyConfirmed(),
			);
			values.set(RUN9_RAW[0]!, JSON.stringify({ ...R1_REFERENCE, displayName: "PartialRaw" }));
			values.set(RUN9_RAW[2]!, R1_TIMES.C);
			values.set(RUN9_J, "{invalid-current-authority");
			values.set(RUN9_K, "{invalid-current-authority");
			const page = await statusPage(values);
			try {
				await page.mount();
				page.pair();
				assert.deepEqual(page.reads, [RUN9_C], "valid historical C requires only one atomic read");
			} finally {
				await page.destroy();
			}
		});
});

import { assertRun9NoMutations } from "./r1-run9.test-helper.ts";

describe("R1 run9 N01 prior baseline before any new raw bookkeeping", () => {
	for (const source of ["legacy", "completed", "active-false", "malformed-J", "present-K", "mixed"])
		for (const fault of [
			"normal",
			"reject-before",
			"effect-throw-exact",
			"mismatch",
			"unavailable",
			"cut-before",
			"cut-after",
		])
			test(`R1-R9-N01/${source}/${fault}/old-folder-access-trap`, async () => {
				const f = createRun9Fixture();
				const old = {
					...R1_REFERENCE,
					uri: `${R1_REFERENCE.uri}/historical`,
					displayName: "Historical",
				};
				const oldJKey = `backup_replacement_journal:${RUN9_HASH(old.uri)}`;
				const oldKKey = `backup_replacement_authority:${RUN9_HASH(old.uri)}`;
				let hits = 0;
				let puts = 0;
				let reads = 0;
				let admitted: string | null = null;
				try {
					f.values.set(RUN9_RAW[0]!, JSON.stringify(old));
					f.values.set(RUN9_RAW[1]!, "1");
					f.values.set(RUN9_RAW[2]!, R1_TIMES.A);
					const j = oldStatusJournal();
					j.folder = old;
					j.fingerprint = RUN9_HASH(old.uri);
					j.roles.F.uri = `${old.uri}/document/old-final`;
					if (source === "active-false") {
						j.phase = "established";
						j.bookkeeping = false;
					}
					if (["completed", "active-false", "malformed-J"].includes(source))
						f.values.set(oldJKey, source === "malformed-J" ? "{" : JSON.stringify(j));
					if (source === "present-K")
						f.values.set(oldKKey, JSON.stringify(run9CurrentAuthorityFixture(j)));
					f.observe((e) => {
						if (e.channel === "provider")
							assert.ok(
								!e.uri?.startsWith(old.uri),
								"baseline is metadata-only, never opens old folder",
							);
						if (source === "mixed" && e.op === "get" && e.key === oldJKey)
							f.values.set(RUN9_RAW[2]!, R1_TIMES.C);
						if (e.key !== RUN9_C) return;
						if (
							e.op === "set" &&
							e.stage === "before" &&
							JSON.parse(e.value!).origin === "legacy-compatible"
						) {
							hits++;
							puts++;
							admitted = e.value!;
							assert.deepEqual(
								RUN9_RAW.map((key) => f.values.get(key)),
								[JSON.stringify(old), "1", R1_TIMES.A],
							);
							if (fault === "cut-before") f.cut();
							if (["cut-before", "reject-before"].includes(fault))
								throw new Error("baseline rejected before effect");
						}
						if (!admitted) return;
						if (e.op === "set" && e.stage === "after") {
							if (fault === "effect-throw-exact") throw new Error("baseline primary effect throw");
							if (fault === "cut-after") {
								f.cut();
								throw new Error("baseline process lost");
							}
						}
						if (e.op === "get" && e.stage === "after" && puts) {
							reads++;
							if (fault === "mismatch") return "baseline mismatched readback";
							if (fault === "unavailable") throw new Error("baseline unavailable readback");
						}
					});
					const result = await f.write().catch(() => null);
					const eligible = ["legacy", "completed"].includes(source);
					assert.ok(
						f.events.some((e) => e.channel === "meta" && e.key === RUN9_C && e.op === "get"),
						"new native work must actually classify absent C, not merely omit a baseline",
					);
					assert.equal(
						hits,
						eligible ? 1 : 0,
						"only coherently admitted prior pair gets one baseline",
					);
					if (eligible && !["normal", "effect-throw-exact"].includes(fault)) {
						assert.notEqual(result?.status, "committed");
						assert.equal(
							f.events.filter(
								(e) => e.channel === "provider" && ["create", "write", "delete"].includes(e.op),
							).length,
							0,
							"failed baseline stops new provider work",
						);
					} else if (eligible) {
						assert.equal(result?.status, "committed");
						assert.equal(JSON.parse(admitted!).folder.uri, old.uri);
						assert.equal(JSON.parse(f.values.get(RUN9_C)!).origin, "native");
					}
				} finally {
					run9Record({
						entered: true,
						site: "baseline-C",
						source,
						fault,
						reached: hits,
						fired: hits,
						puts,
						reads,
						admitted,
					});
					await f.destroy();
				}
			});
});

test("R1-R9-N14/native-request/C-read-failed/zero-mutations", async () => {
	const f = createRun9Fixture();
	let reached = 0;
	try {
		f.observe((e) => {
			if (e.key === RUN9_C && e.op === "get" && e.stage === "before") {
				reached++;
				throw new Error("native entry C unavailable");
			}
		});
		const before = f.freeze();
		const at = f.events.length;
		const result = await f.write();
		assert.equal(reached, 1, "actual C entry read must be reached");
		assert.equal(result.status, "failed");
		assertRun9NoMutations(f, before, at);
	} finally {
		run9Record({ entered: true, reached, fired: reached, site: "native-entry-C-read-failed" });
		await f.destroy();
	}
});

test("R1-R9/private-record-fixture-isolation/no-shared-folder-alias", () => {
	const j = oldStatusJournal();
	const original = JSON.stringify(j);
	const c = run9NativeConfirmed(j);
	badConfirmed["folder-extra"]!(c);
	assert.equal(
		JSON.stringify(j),
		original,
		"malformed fixture mutation must not poison other cases",
	);
});

describe("R1 run9 N15 direct status reads during unrelated SQLite work", () => {
	for (const outcome of ["COMMIT", "ROLLBACK"] as const)
		test(`R1-R9-N15/status-read/${outcome}/last-confirmed-not-transaction-owned`, async () => {
			const sql = createR1Sqlite();
			const values = statusValues();
			values.set(RUN9_C, run9LegacyConfirmed());
			const release = r1Deferred<void>();
			const opened = r1Deferred<void>();
			let held: Promise<unknown> = Promise.resolve();
			let page: Awaited<ReturnType<typeof statusPage>> | null = null;
			try {
				for (const [key, value] of values) await sql.meta.set(key, value);
				held = sql.writeQueue.enqueue(async () => {
					sql.db.exec("BEGIN");
					sql.seed("A");
					opened.resolve();
					try {
						await release.promise;
					} finally {
						sql.db.exec(outcome);
					}
				});
				await opened.promise;
				page = await statusPage(values, sql);
				await page.mount();
				page.pair();
				assert.deepEqual(
					page.reads,
					[RUN9_C],
					"one direct C read, no queue dependency and no transaction write",
				);
				assert.equal(
					sql.db.isTransaction,
					true,
					"page read completes while unrelated entries transaction is still held",
				);
			} finally {
				release.resolve();
				await held;
				try {
					await page?.destroy();
				} finally {
					await sql.destroy();
					run9Record({ cleanup: !sql.db.isOpen, resource: "destroyed-status-sqlite" });
					assert.equal(sql.db.isOpen, false);
				}
			}
		});
});

import {
	RUN9_TRANSFER_STEPS,
	run9CompletionCase,
	run9TransferFaults,
} from "./r1-run9.test-helper.ts";

describe("R1 run9 C04 post-confirmation completion cuts", () => {
	for (const step of RUN9_TRANSFER_STEPS)
		for (const fault of run9TransferFaults(step))
			test(`R1-R9-C04/complete/${step}/${fault}`, async () => {
				await run9CompletionCase(step, fault);
			});
});
