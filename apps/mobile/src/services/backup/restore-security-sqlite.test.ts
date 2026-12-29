import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { createRestoreFlow } from "./restore-flow.ts";
import { deepText, producerText, securityRow } from "./restore-security.test.helpers.ts";
import { securityScenario } from "./restore-security-sqlite.test.helpers.ts";

const zero = {
	sql: 0,
	transaction: 0,
	meta: 0,
	draft: 0,
	fifo: 0,
	writer: 0,
	provider: 0,
	count: 0,
};

await describe("R2 real migrated SQLite admission", { concurrency: false }, () => {
	for (const [id, text] of [
		["deep5", deepText(5)],
		["deep9", deepText(9)],
		["malformed", '{"version":1,"entries":['],
		["higherror", producerText([securityRow({ flavor_tags: Array(128).fill(17) as string[] })])],
	]) {
		test(`R2-T23 settled rejection preserves full SQL values types and draft case=${id}`, async (t) => {
			const h = await securityScenario(t);
			h.setText(text as string);
			const before = h.state();
			h.reset();
			const result = await h.flow.pickAndValidate();
			await h.s.queueIdle();
			await h.s.untilCoreSettled();
			assert.equal(result.outcome, "invalid", "R2-T23-REFUSAL");
			assert.deepEqual(
				h.effects,
				zero,
				"R2-T23-ZERO-ATTEMPTED-EFFECTS: equality cannot excuse write then rollback",
			);
			assert.equal(h.state() === before, true, "R2-T23-FULL-VALUES-TYPES-DRAFT-META");
			await h.s.drainDraft();
			await h.s.queueIdle();
			assert.equal(h.state() === before, true, "R2-T23-SETTLED-DEADLINE-UNCHANGED");
		});
	}
	test("R2-T23 failed gate clears held authority control", async (t) => {
		const h = await securityScenario(t);
		h.setText(producerText());
		assert.equal((await h.flow.pickAndValidate()).outcome, "gate", "R2-T23-INITIAL-VALID");
		h.failCount();
		const before = h.state();
		h.reset();
		assert.equal((await h.flow.pickAndValidate()).outcome, "invalid", "R2-T23-COUNT-FAILURE");
		await assert.rejects(
			() => h.flow.confirmRestore(),
			{ name: "TypeError" },
			"R2-T23-COUNT-STALE-REFUSAL",
		);
		assert.equal(h.effects.count, 1, "R2-T23-NO-COUNT-RETRY");
		assert.equal(
			h.effects.sql + h.effects.transaction + h.effects.draft + h.effects.writer,
			0,
			"R2-T23-NO-COUNT-FAILURE-MUTATION",
		);
		assert.equal(h.state() === before, true, "R2-T23-COUNT-STATE");
	});
	for (const [id, invalid] of [
		["deep", deepText(5)],
		["malformed", "{"],
		["higherror", producerText([securityRow({ verdict: "invalid" })])],
	]) {
		test(`R2-T23 invalid repick clears authority variant=${id}`, async (t) => {
			const h = await securityScenario(t);
			h.setText(producerText());
			assert.equal((await h.flow.pickAndValidate()).outcome, "gate", "R2-T23-VALID-A");
			h.setText(invalid as string);
			const before = h.state();
			h.reset();
			assert.equal((await h.flow.pickAndValidate()).outcome, "invalid", "R2-T23-INVALID-B");
			await assert.rejects(
				() => h.flow.confirmRestore(),
				{ name: "TypeError" },
				"R2-T23-STALE-CONFIRM-REFUSED",
			);
			await h.s.queueIdle();
			assert.deepEqual(h.effects, zero, "R2-T23-STALE-ZERO-EFFECTS");
			assert.equal(h.state() === before, true, "R2-T23-STALE-STATE");
		});
	}
	test("R2-T22 producer corpus reaches only count gate real SQLite control", async (t) => {
		const h = await securityScenario(t);
		const before = h.state();
		h.setText(producerText());
		h.reset();
		assert.equal((await h.flow.pickAndValidate()).outcome, "gate", "R2-T22-REAL-GATE");
		assert.deepEqual(h.effects, { ...zero, count: 1, fifo: 1 }, "R2-T22-ONE-QUEUED-READ-ONLY");
		assert.equal(h.state() === before, true, "R2-T22-UNCHANGED-GATE");
	});
	for (const action of ["reject", "cancel", "untreated"]) {
		test(`R2-T24 cancel preserves record and pending draft action=${action}`, async (t) => {
			const h = await securityScenario(t);
			const originalRows = JSON.stringify(await h.readRows());
			const originalMeta = JSON.stringify(await h.s.allMetaRows());
			const pending = '{"synthetic":"original-pending-tail"}';
			h.s.draft.scheduleWrite(pending);
			h.reset();
			if (action === "reject") {
				h.setText(deepText(5));
				assert.equal((await h.flow.pickAndValidate()).outcome, "invalid", "R2-T24-REJECT");
			}
			if (action === "cancel") {
				h.setText(producerText());
				assert.equal((await h.flow.pickAndValidate()).outcome, "gate", "R2-T24-GATE");
				const canceled = createRestoreFlow({
					...h.options,
					pickFile: async () => ({ canceled: true }),
				});
				assert.equal((await canceled.pickAndValidate()).outcome, "canceled", "R2-T24-CANCEL");
			}
			assert.equal(
				h.effects.sql +
					h.effects.transaction +
					h.effects.draft +
					h.effects.writer +
					h.effects.provider,
				0,
				"R2-T24-PREEXISTING-TAIL-ONLY",
			);
			h.reset();
			await h.s.drainDraft();
			await h.s.queueIdle();
			assert.equal(h.s.draftRow() === pending, true, "R2-T24-ORIGINAL-PENDING-DELIVERED");
			assert.deepEqual(h.effects, { ...zero, sql: 1, fifo: 1 }, "R2-T24-ONE-ORDINARY-DRAFT-UPSERT");
			assert.equal(
				JSON.stringify(await h.readRows()) === originalRows,
				true,
				"R2-T24-RECORD-FACTS",
			);
			assert.equal(
				JSON.stringify(await h.s.allMetaRows()) === originalMeta,
				true,
				"R2-T24-META-FACTS",
			);
		});
	}
	test("R2-T25 explicit valid confirm restores exact facts", async (t) => {
		const h = await securityScenario(t);
		const rows = [securityRow({ id: "r2-restored-positive" })];
		h.setText(producerText(rows));
		assert.equal((await h.flow.pickAndValidate()).outcome, "gate", "R2-T25-VALID-GATE");
		h.reset();
		const result = await h.flow.confirmRestore();
		await h.s.queueIdle();
		await h.s.untilCoreSettled();
		// R3: acknowledged COMMIT and matching count use the verified result tag.
		assert.equal(result.outcome, "committed-verified", "R2-T25-EXPLICIT-CONFIRM");
		assert.equal(
			JSON.stringify(await h.readRows()) ===
				JSON.stringify(
					rows.map((row) => ({
						...row,
						nose_flavor_tags: null,
						finish_flavor_tags: null,
						finish_afterfeel: null,
						finish_persistence: null,
					})),
				),
			true,
			"R2-T25-EXACT-STORED-FACTS",
		);
		assert.equal(
			h.effects.sql > 0 && h.effects.transaction > 0 && h.effects.draft > 0 && h.effects.writer > 0,
			true,
			"R2-T25-POSITIVE-MUTATION-INSTRUMENTS",
		);
		assert.equal(h.s.draftRow(), null, "R2-T25-DRAFT-CLEARED");
		const types = h.s.db
			.prepare(
				"SELECT typeof(id) AS id, typeof(type) AS type, typeof(distillery) AS distillery, typeof(expression) AS expression, typeof(name_override) AS name_override, typeof(origin) AS origin, typeof(flavor_tags) AS flavor_tags, typeof(slider_sweet_dry) AS slider_sweet_dry, typeof(slider_light_full) AS slider_light_full, typeof(slider_smooth_punchy) AS slider_smooth_punchy, typeof(verdict) AS verdict, typeof(notes) AS notes, typeof(price_paid) AS price_paid, typeof(logged_at) AS logged_at, typeof(activity_at) AS activity_at FROM entries",
			)
			.get();
		assert.equal(
			JSON.stringify(types) ===
				JSON.stringify({
					id: "text",
					type: "text",
					distillery: "text",
					expression: "null",
					name_override: "text",
					origin: "null",
					flavor_tags: "text",
					slider_sweet_dry: "real",
					slider_light_full: "null",
					slider_smooth_punchy: "real",
					verdict: "text",
					notes: "text",
					price_paid: "text",
					logged_at: "text",
					activity_at: "text",
				}),
			true,
			"R2-T25-ALL-SQL-TYPES",
		);
	});
});
