// Active R2 regressions against existing public exports, plus explicit controls.
import assert from "node:assert/strict";
import { describe, mock, test } from "node:test";
import {
	RESTORE_GENERIC_REASON_KEY,
	RESTORE_VERSION_REASON_KEY,
	validateSnapshotFile,
} from "./restore-decisions.ts";
import {
	compatibilityRows,
	deepText,
	FLAG,
	producerText,
	securityRow,
} from "./restore-security.test.helpers.ts";
import { serializeSnapshot } from "./serializer.ts";

await describe("R2 bounded pure admission", { concurrency: false }, () => {
	test("R2-T20 count mismatch stops before row traversal", (t) => {
		const original = JSON.parse;
		let rowReads = 0;
		const parse = mock.method(JSON, "parse", (text: string) => {
			const root = original(text);
			root.entries = new Proxy(root.entries, {
				get(target, key, receiver) {
					if (key === "0") rowReads += 1;
					return Reflect.get(target, key, receiver);
				},
			});
			return root;
		});
		t.after(() => parse.mock.restore());
		const text = producerText().replace('"entryCount":1', '"entryCount":2');
		const result = validateSnapshotFile(text);
		assert.equal(rowReads, 0, "R2-T20-COUNT-PREFIX: count gate must precede child traversal");
		assert.equal(result.ok, false, "R2-T20-COUNT-REFUSAL");
	});

	for (const depth of [5, 9]) {
		for (const version of [1, 2]) {
			test(`R2-T17 depth stops before parser at five depth=${depth} version=${version}`, (t) => {
				const parse = mock.method(JSON, "parse");
				t.after(() => parse.mock.restore());
				const decision = validateSnapshotFile(deepText(depth, version));
				assert.equal(
					parse.mock.callCount(),
					0,
					"R2-T17-PREPARSE: opening depth5 must stop before JSON.parse",
				);
				assert.equal(decision.ok, false, "R2-T17-DECISION");
				assert.equal(
					!decision.ok && decision.reasonKey,
					RESTORE_GENERIC_REASON_KEY,
					"R2-T17-RESOURCE-PRECEDENCE",
				);
			});
		}
	}

	test("R2-T17 depth4 producer ignores quoted brackets control", () => {
		const row = securityRow();
		const result = validateSnapshotFile(producerText([row]));
		assert.equal(result.ok, true, "R2-T17-DEPTH4-PRODUCER");
		assert.equal(
			result.ok && JSON.stringify(result.snapshot.entries) === JSON.stringify([row]),
			true,
			"R2-T17-EXACT-FACTS",
		);
	});

	for (const suffix of ["", " trailing", "e+", "\\"]) {
		test(`R2-T18 malformed JSON stays generic suffix=${JSON.stringify(suffix)}`, (t) => {
			const parse = mock.method(JSON, "parse");
			t.after(() => parse.mock.restore());
			const decision = validateSnapshotFile(`{"version":1,"broken":${suffix}`);
			assert.equal(decision.ok, false, "R2-T18-MALFORMED");
			assert.equal(!decision.ok && decision.reasonKey, RESTORE_GENERIC_REASON_KEY, "R2-T18-REASON");
			assert.equal(parse.mock.callCount(), 1, "R2-T18-ONE-PARSE");
		});
	}
	for (const prefix of ["\uFEFF", " \uFEFF"]) {
		test(`R2-T18 direct leading BOM stays generic whitespace=${prefix.length === 2}`, () => {
			const decision = validateSnapshotFile(prefix + producerText());
			assert.equal(
				!decision.ok && decision.reasonKey,
				RESTORE_GENERIC_REASON_KEY,
				"R2-T18-BOM-PRESERVED",
			);
		});
	}
	for (const bad of [
		'{"version":2,"bad":true}',
		'{"version":2,"entries":[null]}',
		'{"version":2}',
	]) {
		test(`R2-T19 admitted unsupported version wins semantic faults variant=${bad.length}`, () => {
			const result = validateSnapshotFile(bad);
			assert.equal(
				!result.ok && result.reasonKey,
				RESTORE_VERSION_REASON_KEY,
				"R2-T19-VERSION-FIRST",
			);
		});
	}
	test("R2-T19 missing version remains generic control", () => {
		const result = validateSnapshotFile('{"entries":[]}');
		assert.equal(!result.ok && result.reasonKey, RESTORE_GENERIC_REASON_KEY, "R2-T19-MISSING");
	});

	for (const fault of [0, 3, 7]) {
		test(`R2-T21 first scalar or tag fault ends validation tag=${fault}`, (t) => {
			const tags: unknown[] = Array.from({ length: 8 }, () => "synthetic");
			tags[fault] = 17;
			const text = serializeSnapshot(
				[securityRow({ flavor_tags: tags as string[] })],
				"2026-09-10T09:00:00.000Z",
			);
			const original = JSON.parse;
			let visits = 0;
			const parse = mock.method(JSON, "parse", (value: string) => {
				const parsed = original(value);
				// Observe actual array slot reads without traversing a second input graph.
				const actual = parsed.entries[0].flavor_tags;
				parsed.entries[0].flavor_tags = new Proxy(actual, {
					get(target, key, receiver) {
						if (typeof key === "string" && /^\d+$/.test(key)) visits += 1;
						return Reflect.get(target, key, receiver);
					},
				});
				return parsed;
			});
			t.after(() => parse.mock.restore());
			const result = validateSnapshotFile(text);
			assert.equal(
				visits,
				fault + 1,
				"R2-T21-PREFIX: no flavor slot after first invalid tag may be read",
			);
			assert.equal(result.ok, false, "R2-T21-INVALID");
		});
	}
	test("R2-T21 progressing valid tag census control", (t) => {
		const original = JSON.parse;
		let visits = 0;
		const parse = mock.method(JSON, "parse", (text: string) => {
			const root = original(text);
			root.entries[0].flavor_tags = new Proxy(root.entries[0].flavor_tags, {
				get(target, key, receiver) {
					if (typeof key === "string" && /^\d+$/.test(key)) visits += 1;
					return Reflect.get(target, key, receiver);
				},
			});
			return root;
		});
		t.after(() => parse.mock.restore());
		const result = validateSnapshotFile(producerText());
		assert.equal(result.ok, true, "R2-T21-VALID-CENSUS");
		assert.equal(visits > 0, true, "R2-T21-POSITIVE-VISITS");
	});

	for (const variant of [
		"wrong-format",
		"wrong-count",
		"wrong-container",
		"device-meta",
		"journal-meta",
		"extra-key",
		"duplicate-id",
	]) {
		test(`R2-T20 shape gates reject variant=${variant}`, () => {
			const root = JSON.parse(producerText());
			if (variant === "wrong-format") root.format = "synthetic-other";
			if (variant === "wrong-count") root.entryCount = 2;
			if (variant === "wrong-container") root.entries = {};
			if (variant === "device-meta") root.meta = { backup_folder_reference: "synthetic" };
			if (variant === "journal-meta")
				root.meta = { "backup_replacement_journal:synthetic": "synthetic" };
			if (variant === "extra-key") root.extra = 1;
			if (variant === "duplicate-id") {
				root.entries.push(root.entries[0]);
				root.entryCount = 2;
			}
			const result = validateSnapshotFile(JSON.stringify(root));
			assert.equal(!result.ok && result.reasonKey, RESTORE_GENERIC_REASON_KEY, "R2-T20-SHAPE");
		});
	}
	for (const count of [0, 1, 512]) {
		test(`R2-T22 producer corpus preserves facts rows=${count}`, () => {
			const rows = compatibilityRows(count);
			const result = validateSnapshotFile(producerText(rows));
			assert.equal(result.ok, true, "R2-T22-PRODUCER-ADMITTED");
			assert.equal(
				result.ok && JSON.stringify(result.snapshot.entries) === JSON.stringify(rows),
				true,
				"R2-T22-EXACT-FACTS",
			);
			assert.equal(result.ok && result.snapshot.recordMeta[FLAG], "1", "R2-T22-EXACT-FLAG");
		});
	}
	test("R2-T22 bounded stray record flag selects absence control", () => {
		const result = validateSnapshotFile(
			serializeSnapshot([], "2026-09-10T09:00:00.000Z", { [FLAG]: "not-one" }),
		);
		assert.equal(result.ok, true, "R2-T22-STRAY-ADMITTED");
		assert.equal(
			result.ok && Object.keys(result.snapshot.recordMeta).length,
			0,
			"R2-T22-STRAY-ABSENT",
		);
	});
});
