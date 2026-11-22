import assert from "node:assert/strict";
import { afterEach, describe, test } from "@jest/globals";
import { R1_F, R1_REFERENCE } from "./r1-atdd-fixtures.ts";
import {
	createRun9Fixture,
	RUN9_C,
	RUN9_J,
	RUN9_K,
	RUN9_OTHER,
	run9Refusal,
	run9ResetMocks,
} from "./r1-run9.test-helper.ts";
import { R11_EXPECTED, R11_S, R11_TIME_R, r11EntriesR } from "./r1-run11-fixtures.test-helper.ts";

afterEach(run9ResetMocks);

describe("R1 run11 exact original A06 inputs and existing folder-selection action", () => {
	for (const origin of ["genuine-omitted-history", "changed-creator-identical-inputs"] as const) {
		test(`R1-R11-OLD-AB-SAME-EXACT-GRANT-Q-R/${origin}`, async () => {
			const f = createRun9Fixture(true);
			try {
				// EXACT original A06 fixture setup, before this continuation's immutable prestate.
				// This represents an old input, never evidence that either historical origin occurred.
				await f.established();
				f.values.delete(RUN9_K);
				f.values.delete(RUN9_C);
				const old = f.journal();
				old.roles.P!.creatorOperationId = RUN9_OTHER;
				f.values.set(RUN9_J, JSON.stringify(old));
				const before = f.freeze();
				const baselineJ = f.values.get(RUN9_J);
				const baselineK = f.values.get(RUN9_K);
				const expected = Object.freeze({ A: R11_EXPECTED.A, B: R11_EXPECTED.B });
				assert.ok(before.documents.some((d) => d.bytes === expected.A));
				assert.ok(before.documents.some((d) => d.bytes === expected.B));
				await run9Refusal(f);
				assert.deepEqual(f.freeze(), before);
				f.reopen();
				let picks = 0;
				const ports = f.ports("C");
				const flow = f.production.change.createChangeFolderFlow({
					...ports,
					writer: f.production.writer.getSnapshotWriterRuntime(),
					picker: {
						pickFolder: async () => {
							picks++;
							return { granted: true, reference: structuredClone(R1_REFERENCE) };
						},
					},
					buildFilePort: (grant) => {
						assert.deepEqual(grant, R1_REFERENCE);
						return f.production.platform.createFolderFilePort(grant);
					},
					readRecordMeta: ports.readRecordMeta,
				});
				assert.equal(
					(await flow.beginChange()).arm,
					"committed",
					"explicit same exact selected folder must establish actual Q",
				);
				assert.equal(picks, 1);
				assert.equal(f.values.get(RUN9_J), baselineJ);
				assert.equal(f.values.get(RUN9_K), baselineK);
				for (const original of before.documents)
					assert.deepEqual(
						f.saf.documents.get(original.uri),
						original,
						"older originals retain exact URI/name/bytes",
					);
				const s = JSON.parse(f.values.get(R11_S)!);
				assert.equal(s.version, 2);
				assert.ok(s.active);
				const finalName = `forgetfuldrinker-backup.space.${s.active}.json`;
				assert.equal(f.saf.snapshot().find((d) => d.name === finalName)?.bytes, R11_EXPECTED.Q);
				const rPorts = {
					...f.ports("C"),
					clock: () => R11_TIME_R,
					readEntries: async () => r11EntriesR(),
				};
				assert.equal(Object.hasOwn(rPorts, "selectedFolderContinuation"), false);
				assert.equal(
					(
						await f.production.writer
							.getSnapshotWriterRuntime()
							.enqueue(rPorts, { folderReference: null })
					).status,
					"committed",
				);
				f.reopen();
				assert.equal(f.saf.snapshot().find((d) => d.name === finalName)?.bytes, R11_EXPECTED.R);
				for (const original of before.documents)
					assert.deepEqual(f.saf.documents.get(original.uri), original);
				assert.equal(f.values.get(RUN9_J), baselineJ);
				assert.equal(f.values.get(RUN9_K), baselineK);
				assert.equal(
					f.saf.events.some((e) => e.op === "create" && e.name === R1_F),
					true,
					"original real B producer remains exercised",
				);
			} finally {
				await f.destroy();
			}
		});
	}
});
