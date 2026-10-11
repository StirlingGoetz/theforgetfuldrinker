import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { describe, test } from "node:test";
import { ERR_STORE_READ_FAILED, VERDICTS } from "@forgetfuldrinker/domain";
import {
	censusCatalogFixture,
	FPS_FRAME_BUDGET_MS,
	generateCatalogFixture,
	installFrameTimingHook,
	judgeFps,
} from "@forgetfuldrinker/test-utils";
import { strings } from "../strings/en.ts";
import { filterCatalogRows } from "./catalog-search.ts";
import { createDraftRuntime } from "./connection.ts";
import { createEntrySaveRuntime } from "./entry-write.ts";
import { MIGRATION_CHAIN } from "./migrations/chain.ts";
import { createStoreQuery, setStoreRuntime } from "./runtime-access.ts";
import { createWriteQueue } from "./writer.ts";

type CatalogModule = Record<string, (...args: never[]) => unknown>;

async function loadCatalogModule(): Promise<CatalogModule | null> {
	const modulePath = "./catalog-read.ts";
	try {
		return (await import(modulePath)) as CatalogModule;
	} catch (error) {
		if (error instanceof Error && /Cannot find module|ERR_MODULE_NOT_FOUND/.test(error.message))
			return null;
		throw error;
	}
}

function rawRow(overrides: Record<string, unknown> = {}) {
	return {
		id: "fixt-entry-001",
		type: "scotch",
		distillery: "Ardbeg",
		expression: "Wee Beastie",
		name_override: null,
		origin: "Islay",
		verdict: "Loved",
		logged_at: "2026-07-30T23:30:00.000Z",
		activity_at: "2026-09-08T04:00:00.000Z",
		// 4.2 re-pin: the widened row boundary (nullable notes + JSON-text
		// flavor_tags) is validated on every parsed row, so 4.1-era fixtures
		// carry the additive columns in raw SQL text shape.
		notes: null,
		flavor_tags: "[]",
		...overrides,
	};
}

const projectionOptions = {
	typeLabels: {
		scotch: "Scotch",
		bourbon: "Bourbon",
		rye: "Rye",
		rum: "Rum",
		irish: "Irish",
		american_single_malt: "American Single Malt",
		japanese: "Japanese",
		canadian: "Canadian",
		world_whisky: "World Whisky",
		other: "Other",
	},
	fallbackTemplate: "Untitled {type}",
};

describe("Story 4.1 Catalog data acceptance (active RED)", () => {
	test("4.1-U01 [P1] one read-only zero-parameter SELECT projects row columns in exact activity/logged/id order", async () => {
		const mod = await loadCatalogModule();
		assert.notEqual(mod, null, "4.1-U01 RED: Catalog batched read behavior is not implemented");
		const calls: Array<{ sql: string; params: readonly unknown[] }> = [];
		await mod!.readCatalogRows!({
			queryRows: async (sql: string, params: readonly unknown[]) => {
				calls.push({ sql, params });
				return [];
			},
		} as never);
		assert.equal(calls.length, 1);
		assert.deepEqual(calls[0]!.params, []);
		// 4.2 re-pin: the single batched SELECT widened additively with "notes"
		// and "flavor_tags" after "activity_at" (AC7); the anchored exact-order
		// contract, zero parameters, and the authoritative ORDER BY are unchanged.
		assert.match(
			calls[0]!.sql,
			/^\s*SELECT\s+"?id"?,\s*"?type"?,\s*"?distillery"?,\s*"?expression"?,\s*"?name_override"?,\s*"?origin"?,\s*"?verdict"?,\s*"?logged_at"?,\s*"?activity_at"?,\s*"?notes"?,\s*"?flavor_tags"?\s+FROM\s+"?entries"?\s+ORDER BY\s+"?activity_at"? DESC,\s*"?logged_at"? DESC,\s*"?id"? ASC\s*;?\s*$/i,
		);
		assert.doesNotMatch(calls[0]!.sql, /INSERT|UPDATE|DELETE/i);
	});

	test("4.1-U02 [P1] projection preserves order and derives names for active, other, and retired type values", async () => {
		const mod = await loadCatalogModule();
		assert.notEqual(mod, null, "4.1-U02 RED: Catalog display projection is not implemented");
		assert.equal(
			typeof mod!.projectCatalogRows,
			"function",
			"4.1-U02 RED: projectCatalogRows is absent",
		);
		const rows = [
			rawRow({ id: "override", name_override: "Private Cask" }),
			rawRow({ id: "distillery", expression: null }),
			rawRow({ id: "expression", distillery: null }),
			rawRow({ id: "fallback", distillery: null, expression: null }),
			rawRow({ id: "other", type: "other", distillery: null, expression: null }),
			rawRow({ id: "retired", type: "moonshine", distillery: null, expression: null }),
		];
		const projected = (await mod!.projectCatalogRows!(
			rows as never,
			projectionOptions as never,
		)) as Array<Record<string, unknown>>;
		assert.deepEqual(
			projected.map((row) => row.id),
			rows.map((row) => row.id),
		);
		assert.deepEqual(
			projected.map((row) => row.displayName),
			[
				"Private Cask",
				"Ardbeg",
				"Wee Beastie",
				"Untitled Scotch",
				"Untitled Other",
				"Untitled moonshine",
			],
		);
		const activeTypes = Object.entries(projectionOptions.typeLabels).map(([type, label]) => ({
			row: rawRow({ id: `type-${type}`, type, distillery: null, expression: null }),
			expected: `Untitled ${label}`,
		}));
		const activeProjected = (await mod!.projectCatalogRows!(
			activeTypes.map(({ row }) => row) as never,
			projectionOptions as never,
		)) as Array<Record<string, unknown>>;
		assert.deepEqual(
			activeProjected.map((row) => row.displayName),
			activeTypes.map(({ expected }) => expected),
		);
		const prototypeNames = (await mod!.projectCatalogRows!(
			[
				rawRow({ id: "constructor", type: "constructor", distillery: null, expression: null }),
				rawRow({ id: "toString", type: "toString", distillery: null, expression: null }),
			] as never,
			projectionOptions as never,
		)) as Array<Record<string, unknown>>;
		assert.deepEqual(
			prototypeNames.map((row) => row.displayName),
			["Untitled constructor", "Untitled toString"],
			"Object.prototype members are unknown wire values, never inherited labels",
		);
	});

	test("4.1-U03 [P1] projection joins present facts, locks Verdict/icon words, formats UTC dates, rejects malformed rows, and hides activity_at", async () => {
		const mod = await loadCatalogModule();
		assert.notEqual(
			mod,
			null,
			"4.1-U03 RED: complete honest Catalog row projection is not implemented",
		);
		const withOrigin = (await mod!.projectCatalogRows!(
			[rawRow()] as never,
			projectionOptions as never,
		)) as Array<Record<string, unknown>>;
		const withoutOrigin = (await mod!.projectCatalogRows!(
			[rawRow({ origin: null })] as never,
			projectionOptions as never,
		)) as Array<Record<string, unknown>>;
		assert.deepEqual(withOrigin[0], {
			id: "fixt-entry-001",
			displayName: "Ardbeg Wee Beastie",
			meta: "Scotch · Islay · 30 Jul",
			verdict: "Loved",
			verdictIcon: "⭐",
			accessibilityLabel: "Ardbeg Wee Beastie, Loved, Scotch, Islay, 30 July",
		});
		assert.equal(withoutOrigin[0]!.meta, "Scotch · 30 Jul");
		assert.equal(
			withoutOrigin[0]!.accessibilityLabel,
			"Ardbeg Wee Beastie, Loved, Scotch, 30 July",
		);
		const originProjection = (await mod!.projectCatalogRows!(
			[
				rawRow({ id: "known-origin", origin: "islay" }),
				rawRow({ id: "unknown-origin", origin: "retired-region" }),
				rawRow({ id: "blank-origin", origin: "  " }),
			] as never,
			projectionOptions as never,
		)) as Array<Record<string, unknown>>;
		assert.equal(originProjection[0]!.meta, "Scotch · Islay · 30 Jul");
		assert.equal(
			originProjection[0]!.accessibilityLabel,
			"Ardbeg Wee Beastie, Loved, Scotch, Islay, 30 July",
		);
		assert.equal(originProjection[1]!.meta, "Scotch · retired-region · 30 Jul");
		assert.equal(originProjection[2]!.meta, "Scotch · 30 Jul");
		assert.doesNotMatch(JSON.stringify(withOrigin), /activity_at|undefined|null/);
		const verdictRows = ["Disliked", "Fine", "Liked", "Loved"].map((verdict) =>
			rawRow({ id: `verdict-${verdict}`, verdict }),
		);
		const verdictProjected = (await mod!.projectCatalogRows!(
			verdictRows as never,
			projectionOptions as never,
		)) as Array<Record<string, unknown>>;
		assert.deepEqual(
			verdictProjected.map((row) => [row.verdict, row.verdictIcon]),
			[
				["Disliked", "👎"],
				["Fine", "😐"],
				["Liked", "👍"],
				["Loved", "⭐"],
			],
		);
		await assert.rejects(
			() =>
				mod!.projectCatalogRows!(
					[rawRow({ verdict: "Unknown" })] as never,
					projectionOptions as never,
				) as never,
		);
	});

	test("4.1-I01 [P0] real migrated SQLite returns distinct, activity-tied, fully tied, and restored rows in exact order", async () => {
		const mod = await loadCatalogModule();
		assert.notEqual(mod, null, "4.1-I01 RED: production Catalog SQL ordering is not implemented");
		const db = new DatabaseSync(":memory:");
		try {
			for (const step of MIGRATION_CHAIN) db.exec(step.sql);
			const insert = db.prepare(
				"INSERT INTO entries (id,type,flavor_tags,verdict,logged_at,activity_at) VALUES (?,?,?,?,?,?)",
			);
			for (const row of [
				["older", "scotch", "[]", "Fine", "2026-08-01T00:00:00.000Z", "2026-08-01T00:00:00.000Z"],
				[
					"activity-newer-logged",
					"scotch",
					"[]",
					"Liked",
					"2026-08-03T00:00:00.000Z",
					"2026-09-01T00:00:00.000Z",
				],
				[
					"activity-older-logged",
					"scotch",
					"[]",
					"Loved",
					"2026-08-02T00:00:00.000Z",
					"2026-09-01T00:00:00.000Z",
				],
				[
					"tie-b",
					"scotch",
					"[]",
					"Disliked",
					"2026-08-01T00:00:00.000Z",
					"2026-08-01T00:00:00.000Z",
				],
				["tie-a", "scotch", "[]", "Fine", "2026-08-01T00:00:00.000Z", "2026-08-01T00:00:00.000Z"],
			])
				insert.run(...row);
			const rows = (await mod!.readCatalogRows!({
				queryRows: async (sql: string, params: readonly unknown[]) =>
					db.prepare(sql).all(...(params as never[])),
			} as never)) as Array<Record<string, unknown>>;
			assert.deepEqual(
				rows.map((row) => row.id),
				["activity-newer-logged", "activity-older-logged", "older", "tie-a", "tie-b"],
			);
			assert.equal(rows[1]!.logged_at, "2026-08-02T00:00:00.000Z");
			assert.equal(typeof rows[0]!.activity_at, "string");
		} finally {
			db.close();
		}
	});

	test("4.1-I03 [P0] production writer and Catalog reader share one migrated database and preserve stored SQL facts", async () => {
		const mod = await loadCatalogModule();
		assert.notEqual(mod, null);
		const db = new DatabaseSync(":memory:");
		for (const step of MIGRATION_CHAIN) db.exec(step.sql);
		const writeQueue = createWriteQueue();
		const database = {
			async runAsync(sql: string, params: readonly unknown[]) {
				if (/^(BEGIN|COMMIT|ROLLBACK)$/i.test(sql)) db.exec(sql);
				else db.prepare(sql).run(...(params as never[]));
			},
			async getAllAsync(sql: string, params: readonly unknown[]) {
				return db.prepare(sql).all(...(params as never[]));
			},
		};
		const draft = createDraftRuntime({
			database,
			writeQueue,
			setTimer: () => 1,
			clearTimer: () => undefined,
		});
		const save = createEntrySaveRuntime({
			database,
			writeQueue,
			draft,
			uuid: () => "writer-entry",
			now: () => new Date("2026-09-08T06:00:00.000Z"),
		});
		setStoreRuntime({ database, writeQueue, draft, meta: {} } as never);
		try {
			await save.saveEntry({
				type: "scotch",
				origin: "islay",
				distillery: "Ardbeg",
				expression: null,
				flavorTags: [],
				sliders: { sweetDry: null, lightFull: null, smoothPunchy: null },
				verdict: "Liked",
			});
			const rows = (await mod!.readCatalogRows!(createStoreQuery() as never)) as Array<
				Record<string, unknown>
			>;
			assert.deepEqual(
				rows.map((row) => row.id),
				["writer-entry"],
			);
			const evidence = db
				.prepare(
					"SELECT id, type, origin, verdict, logged_at, activity_at, typeof(logged_at) AS logged_type, typeof(activity_at) AS activity_type FROM entries WHERE id = ?",
				)
				.get("writer-entry") as Record<string, unknown>;
			assert.deepEqual(
				{ ...evidence },
				{
					id: "writer-entry",
					type: "scotch",
					origin: "islay",
					verdict: "Liked",
					logged_at: "2026-09-08T06:00:00.000Z",
					activity_at: "2026-09-08T06:00:00.000Z",
					logged_type: "text",
					activity_type: "text",
				},
			);
		} finally {
			setStoreRuntime(null);
			db.close();
		}
	});

	test("4.1-I02 [P1] a populated Catalog performs one batched repository call and zero per-row DB or file reads", async () => {
		const mod = await loadCatalogModule();
		assert.notEqual(mod, null, "4.1-I02 RED: one-batch/no-per-row-I/O behavior is not implemented");
		let queryCount = 0;
		const rows = Array.from({ length: 512 }, (_, index) => rawRow({ id: `fixt-${index}` }));
		const result = (await mod!.readCatalogRows!({
			queryRows: async () => {
				queryCount += 1;
				return rows;
			},
		} as never)) as readonly unknown[];
		assert.equal(queryCount, 1);
		assert.equal(result.length, 512);
	});

	test("4.1-P01 [P1] deterministic 500+ Catalog corpus uses the public strict full-series 60 fps judge", async () => {
		const mod = await loadCatalogModule();
		assert.notEqual(
			mod,
			null,
			"4.1-P01 RED: the 500+ Catalog performance adapter is not implemented",
		);
		const fixture = generateCatalogFixture(41, 512);
		assert.deepEqual(censusCatalogFixture(fixture), { count: 512, conforming: 512 });
		assert.equal(
			typeof mod!.adaptCatalogFixture,
			"function",
			"4.1-P01 RED: adaptCatalogFixture is absent",
		);
		const adapted = (await mod!.adaptCatalogFixture!(fixture as never)) as readonly unknown[];
		assert.equal(adapted.length, 512);
		assert.equal(judgeFps([16, 16, 16]).pass, true);
		assert.equal(judgeFps([FPS_FRAME_BUDGET_MS]).pass, false);
		assert.equal(judgeFps([17]).pass, false);
		assert.equal(judgeFps([]).pass, false);
		assert.equal(judgeFps([Number.NaN]).pass, false);
		assert.equal(judgeFps([-1]).pass, false);
		assert.equal(
			typeof mod!.createCatalogPerformanceReceipt,
			"function",
			"4.1-P01 RED: createCatalogPerformanceReceipt is absent",
		);
		const frames = installFrameTimingHook();
		for (const timestamp of [0, 16, 32, 48]) frames.record(timestamp);
		const measured = mod!.createCatalogPerformanceReceipt!({
			target: "FIXT-native-target",
			platform: "android",
			corpusCount: adapted.length,
			frameDurationsMs: frames.durations(),
		} as never) as Record<string, unknown>;
		assert.equal(measured.status, "PASS");
		assert.equal(measured.frameCount, 3);
		assert.deepEqual(measured.exclusions, []);
		assert.deepEqual(measured.frameDurationsMs, [16, 16, 16]);
		const planted = mod!.createCatalogPerformanceReceipt!({
			target: "FIXT-native-target",
			platform: "android",
			corpusCount: adapted.length,
			frameDurationsMs: [FPS_FRAME_BUDGET_MS],
		} as never) as Record<string, unknown>;
		assert.equal(planted.status, "FAIL");
		const pending = mod!.createCatalogPerformanceReceipt!({
			target: "",
			platform: "android",
			corpusCount: adapted.length,
			frameDurationsMs: [],
		} as never) as Record<string, unknown>;
		assert.equal(pending.status, "PRECONDITION-MISSING");
	});

	test("4.1-P02 [P1] the authorized device harness seeder writes exactly 512 deterministic rows through one runtime queue transaction", async () => {
		const { CATALOG_PERFORMANCE_RUNNER_AUTHORIZATION, seedCatalogPerformanceCorpus } = await import(
			"./catalog-performance-device.ts"
		);
		const db = new DatabaseSync(":memory:");
		for (const step of MIGRATION_CHAIN) db.exec(step.sql);
		let queued = 0;
		const runtime = {
			database: {
				async getFirstAsync(sql: string, params: readonly unknown[]) {
					return db.prepare(sql).get(...(params as never[]));
				},
				async runAsync(sql: string, params: readonly unknown[]) {
					if (/^(BEGIN|COMMIT|ROLLBACK)$/i.test(sql)) db.exec(sql);
					else db.prepare(sql).run(...(params as never[]));
				},
			},
			writeQueue: {
				async enqueue<T>(job: () => Promise<T>) {
					queued += 1;
					return job();
				},
			},
		};
		try {
			const count = await seedCatalogPerformanceCorpus(
				runtime as never,
				CATALOG_PERFORMANCE_RUNNER_AUTHORIZATION,
			);
			assert.equal(count, 512);
			assert.equal(queued, 1);
			const census = db
				.prepare("SELECT count(*) AS count, count(DISTINCT id) AS ids FROM entries")
				.get() as { count: number; ids: number };
			assert.deepEqual({ ...census }, { count: 512, ids: 512 });
		} finally {
			db.close();
		}
	});

	test("4.1-P03 [P0] the seeder fails closed without runner authorization and refuses to replace a nonempty database", async () => {
		const { CATALOG_PERFORMANCE_RUNNER_AUTHORIZATION, seedCatalogPerformanceCorpus } = await import(
			"./catalog-performance-device.ts"
		);
		const db = new DatabaseSync(":memory:");
		for (const step of MIGRATION_CHAIN) db.exec(step.sql);
		let queued = 0;
		const runtime = {
			database: {
				async getFirstAsync(sql: string, params: readonly unknown[]) {
					return db.prepare(sql).get(...(params as never[]));
				},
				async runAsync(sql: string, params: readonly unknown[]) {
					if (/^(BEGIN|COMMIT|ROLLBACK)$/i.test(sql)) db.exec(sql);
					else db.prepare(sql).run(...(params as never[]));
				},
			},
			writeQueue: {
				async enqueue<T>(job: () => Promise<T>) {
					queued += 1;
					return job();
				},
			},
		};
		try {
			await assert.rejects(
				seedCatalogPerformanceCorpus(runtime as never, "ordinary-deep-link"),
				/runner authorization/i,
			);
			assert.equal(queued, 0);
			db.prepare(
				"INSERT INTO entries (id, type, flavor_tags, verdict, logged_at, activity_at) VALUES (?, ?, ?, ?, ?, ?)",
			).run(
				"preserve-me",
				"scotch",
				"[]",
				"Loved",
				"2026-09-08T00:00:00.000Z",
				"2026-09-08T00:00:00.000Z",
			);
			await assert.rejects(
				seedCatalogPerformanceCorpus(runtime as never, CATALOG_PERFORMANCE_RUNNER_AUTHORIZATION),
				/empty entries table/i,
			);
			assert.equal(queued, 1);
			const preserved = db.prepare("SELECT id, verdict FROM entries").all();
			assert.deepEqual(
				preserved.map((row) => ({ ...row })),
				[{ id: "preserve-me", verdict: "Loved" }],
			);
		} finally {
			db.close();
		}
	});

	test("4.1-G01 [P1] Catalog source preserves chrome/copy/token/local-only boundaries while replacing the placeholder", () => {
		const route = readFileSync(
			new URL("../../app/(tabs)/catalog.tsx", import.meta.url).pathname,
			"utf8",
		);
		const layout = readFileSync(
			new URL("../../app/(tabs)/_layout.tsx", import.meta.url).pathname,
			"utf8",
		);
		const copy = readFileSync(new URL("../strings/en.ts", import.meta.url).pathname, "utf8");
		assert.match(route, /FlatList/);
		assert.doesNotMatch(
			route,
			/ScrollView|catalogPlaceholderBody|GlobalHeader|BottomBar|fetch\(|axios|telemetry/,
		);
		assert.match(layout, /catalogHeading/);
		assert.match(copy, /catalogHeading:\s*["']Your Record["']/);
	});
});

describe("Story 4.2 Catalog search data acceptance (active RED)", () => {
	function widenedRawRow(overrides: Record<string, unknown> = {}) {
		return {
			...rawRow(),
			notes: "Cellar note — peat and brine",
			flavor_tags: '["f-peat","f-vanilla"]',
			...overrides,
		};
	}

	async function captureRead(
		mod: CatalogModule,
		rows: readonly unknown[],
	): Promise<Array<{ sql: string; params: readonly unknown[] }>> {
		const calls: Array<{ sql: string; params: readonly unknown[] }> = [];
		await mod.readCatalogRows!({
			queryRows: async (sql: string, params: readonly unknown[]) => {
				calls.push({ sql, params });
				return rows as never;
			},
		} as never);
		return calls;
	}

	test("4.2-U04 [P1] the widened row boundary validates nullable notes and JSON-text flavor_tags while the read stays one zero-parameter read-only SELECT with zero search predicates", async () => {
		const mod = await loadCatalogModule();
		assert.notEqual(mod, null, "4.2-U04 RED: the widened Catalog read boundary is not implemented");
		const calls = await captureRead(mod!, [widenedRawRow()]);
		assert.equal(calls.length, 1, "the read stays exactly one batched query");
		assert.deepEqual(calls[0]!.params, []);
		assert.match(
			calls[0]!.sql,
			/^\s*SELECT\s+"?id"?,\s*"?type"?,\s*"?distillery"?,\s*"?expression"?,\s*"?name_override"?,\s*"?origin"?,\s*"?verdict"?,\s*"?logged_at"?,\s*"?activity_at"?,\s*"?notes"?,\s*"?flavor_tags"?\s+FROM\s+"?entries"?\s+ORDER BY\s+"?activity_at"? DESC,\s*"?logged_at"? DESC,\s*"?id"? ASC\s*;?\s*$/i,
			"4.2-U04 RED: the batched SELECT has not widened additively with notes and flavor_tags",
		);
		assert.doesNotMatch(
			calls[0]!.sql,
			/LIKE|WHERE|MATCH/i,
			"the read carries zero search predicates",
		);
		const read = (await mod!.readCatalogRows!({
			queryRows: async () => [
				widenedRawRow(),
				widenedRawRow({ id: "fixt-null", notes: null, flavor_tags: "[]" }),
			],
		} as never)) as Array<Record<string, unknown>>;
		assert.equal(
			read[0]!.notes,
			"Cellar note — peat and brine",
			"notes round-trips as a nullable string",
		);
		assert.deepEqual(
			read[0]!.flavor_tags,
			["f-peat", "f-vanilla"],
			"flavor_tags JSON text is parsed defensively into a string array",
		);
		assert.equal(read[1]!.notes, null);
		assert.deepEqual(read[1]!.flavor_tags, []);
		for (const [label, malformed] of [
			["not-json", "not-json"],
			["json-object", "{}"],
			["non-strings", '["f-peat",2]'],
			["json-null", "null"],
			["null-element", '["f-peat",null]'],
		] as const) {
			await assert.rejects(
				() =>
					mod!.readCatalogRows!({
						queryRows: async () => [widenedRawRow({ flavor_tags: malformed })],
					} as never) as never,
				Error,
				`malformed flavor_tags (${label}) must reject the read exactly as 4.1's boundary does`,
			);
		}
		await assert.rejects(
			() =>
				mod!.readCatalogRows!({
					queryRows: async () => [widenedRawRow({ notes: 5 })],
				} as never) as never,
			Error,
			"a non-string notes value must reject the read",
		);
		const projected = (await mod!.projectCatalogRows!(
			[widenedRawRow()] as never,
			projectionOptions as never,
		)) as Array<Record<string, unknown>>;
		assert.deepEqual(
			Object.keys(projected[0]!).sort(),
			["accessibilityLabel", "displayName", "id", "meta", "verdict", "verdictIcon"],
			"display projection is untouched: notes and flavor_tags are never rendered in rows",
		);
		assert.deepEqual(projected[0], {
			id: "fixt-entry-001",
			displayName: "Ardbeg Wee Beastie",
			meta: "Scotch · Islay · 30 Jul",
			verdict: "Loved",
			verdictIcon: "⭐",
			accessibilityLabel: "Ardbeg Wee Beastie, Loved, Scotch, Islay, 30 July",
		});
		const fixtureInput = generateCatalogFixture(41, 4);
		const adapted = (await mod!.adaptCatalogFixture!(fixtureInput as never)) as Array<
			Record<string, unknown>
		>;
		assert.equal(
			adapted.length,
			4,
			"H3/F010: the adapter returns all four supplied rows — an empty or dropped-row adaptation is never a vacuous pass over the loop",
		);
		assert.deepEqual(
			adapted.map((row) => row.id),
			fixtureInput.map((entry) => entry.id),
			"the adapted rows preserve the supplied fixture identity in input order",
		);
		for (const row of adapted) {
			assert.equal(
				row.notes,
				null,
				"adapted fixture rows carry the widened nullable-notes default",
			);
			assert.deepEqual(
				row.flavor_tags,
				[],
				"adapted fixture rows carry the widened empty flavor_tags default",
			);
		}
	});

	test("4.2-I01 [P1] real migrated SQLite round-trips the widened selection in exactly one batched query in authoritative order", async () => {
		const mod = await loadCatalogModule();
		assert.notEqual(mod, null, "4.2-I01 RED: the widened production read is not implemented");
		const db = new DatabaseSync(":memory:");
		try {
			for (const step of MIGRATION_CHAIN) db.exec(step.sql);
			const insert = db.prepare(
				"INSERT INTO entries (id,type,flavor_tags,verdict,logged_at,activity_at,notes) VALUES (?,?,?,?,?,?,?)",
			);
			for (const row of [
				[
					"older",
					"scotch",
					'["f-vanilla"]',
					"Fine",
					"2026-08-01T00:00:00.000Z",
					"2026-08-01T00:00:00.000Z",
					"older note",
				],
				[
					"newest",
					"bourbon",
					"[]",
					"Loved",
					"2026-08-03T00:00:00.000Z",
					"2026-09-01T00:00:00.000Z",
					null,
				],
				[
					"middle",
					"rye",
					'["f-peat","f-vanilla"]',
					"Liked",
					"2026-08-02T00:00:00.000Z",
					"2026-08-15T00:00:00.000Z",
					"middle note",
				],
			])
				insert.run(...row);
			let queryCount = 0;
			const rows = (await mod!.readCatalogRows!({
				queryRows: async (sql: string, params: readonly unknown[]) => {
					queryCount += 1;
					return db.prepare(sql).all(...(params as never[])) as never;
				},
			} as never)) as Array<Record<string, unknown>>;
			assert.equal(queryCount, 1, "exactly one batched query per read, zero per-row access");
			assert.deepEqual(
				rows.map((row) => row.id),
				["newest", "middle", "older"],
				"the authoritative order is unchanged by the widened selection",
			);
			assert.deepEqual(
				rows.map((row) => [row.notes, row.flavor_tags]),
				[
					[null, []],
					["middle note", ["f-peat", "f-vanilla"]],
					["older note", ["f-vanilla"]],
				],
				"4.2-I01 RED: notes and flavor_tags do not round-trip through the widened selection yet",
			);
			const evidence = db
				.prepare("SELECT notes, flavor_tags, typeof(notes) AS notes_type FROM entries WHERE id = ?")
				.get("middle") as Record<string, unknown>;
			assert.equal(evidence.notes, "middle note");
			assert.equal(evidence.flavor_tags, '["f-peat","f-vanilla"]');
			assert.equal(evidence.notes_type, "text");
		} finally {
			db.close();
		}
	});
});

// Story 4.3 active ATDD RED + protective seams: the verdict-filter composition
// lives inside the page (L1 folds into L2 per the test brief's seam rule — no
// Node-importable production host exists under the story's no-new-files /
// verdict-free-matcher fences), so this lane pins the unchanged read seam and the
// AND-combination's production inputs. 4.3-U04 and 4.3-I01 are protective
// regression pins the brief places in the read-seam guard class (the SELECT must
// gain nothing — AC6); 4.3-G01 is an active RED (the chip string cells do not
// exist yet) whose byte values are the frozen oracle the implementation adds.
describe("Story 4.3 Catalog verdict filter data acceptance", () => {
	const filterStrings = strings as unknown as Record<string, string | undefined>;

	test("4.3-U04 [P1] the read seam is untouched: byte-identical single zero-parameter read-only SELECT with zero verdict predicates, unchanged 4.1/4.2 row boundary, a verdict-free matcher contract, and the locked vocabulary", async () => {
		const mod = await loadCatalogModule();
		assert.notEqual(mod, null, "4.3-U04 RED: the Catalog batched read is not implemented");
		const calls: Array<{ sql: string; params: readonly unknown[] }> = [];
		await mod!.readCatalogRows!({
			queryRows: async (sql: string, params: readonly unknown[]) => {
				calls.push({ sql, params });
				return [];
			},
		} as never);
		assert.equal(calls.length, 1, "the read stays exactly one batched query");
		assert.deepEqual(calls[0]!.params, []);
		// Byte-identical to the 4.1/4.2 anchored pin: the SELECT itself gains
		// nothing for the verdict filter — no widened or narrowed boundary.
		assert.match(
			calls[0]!.sql,
			/^\s*SELECT\s+"?id"?,\s*"?type"?,\s*"?distillery"?,\s*"?expression"?,\s*"?name_override"?,\s*"?origin"?,\s*"?verdict"?,\s*"?logged_at"?,\s*"?activity_at"?,\s*"?notes"?,\s*"?flavor_tags"?\s+FROM\s+"?entries"?\s+ORDER BY\s+"?activity_at"? DESC,\s*"?logged_at"? DESC,\s*"?id"? ASC\s*;?\s*$/i,
			"4.3-U04 RED: the batched SELECT must stay byte-identical (zero verdict predicates, unchanged row boundary)",
		);
		// Zero verdict predicates: no narrowing clause of any kind exists.
		assert.doesNotMatch(calls[0]!.sql, /WHERE|LIKE|MATCH|INSERT|UPDATE|DELETE/i);
		// Unknown/retired verdict values reject at the read boundary and can never
		// reach the filter — degenerate verdict inputs never crash the projection.
		await assert.rejects(
			() =>
				mod!.readCatalogRows!({
					queryRows: async () => [rawRow({ verdict: "Best" })],
				} as never) as never,
			Error,
			"a verdict outside the locked vocabulary must reject the read",
		);
		// filterCatalogRows keeps its (rows, query, options) shape: no verdict
		// parameter exists, and rows differing only in verdict match identically.
		assert.equal(filterCatalogRows.length, 3, "the matcher stays verdict-free by signature");
		const options = { typeLabels: {}, originLabelFor: () => null, flavorLabelFor: () => null };
		// The matcher consumes the parsed-array row shape (CatalogSearchRow), so
		// the parity probes re-shape the raw JSON-text fixture field to the parsed
		// empty array — scaffold type repair, no behavior change.
		const liked = { ...rawRow({ id: "parity-a", verdict: "Liked" }), flavor_tags: [] as string[] };
		const loved = { ...rawRow({ id: "parity-a", verdict: "Loved" }), flavor_tags: [] as string[] };
		assert.deepEqual(
			filterCatalogRows([liked], "ardbeg", options).map((row) => row.id),
			["parity-a"],
			"verdict-only differences never change search outcomes",
		);
		assert.deepEqual(
			filterCatalogRows([loved], "ardbeg", options).map((row) => row.id),
			["parity-a"],
		);
		assert.deepEqual(
			filterCatalogRows([loved], "Loved", options),
			[],
			"verdict words stay outside the searchable scope (verdict-free contract)",
		);
		// The locked NFR-8 vocabulary, in locked order, from the domain owner.
		assert.deepEqual([...VERDICTS], ["Disliked", "Fine", "Liked", "Loved"]);
	});

	test("4.3-I01 [P1] real migrated SQLite stores exactly the locked verdict enum and delivers it through one unchanged batched query in authoritative order", async () => {
		const mod = await loadCatalogModule();
		assert.notEqual(mod, null, "4.3-I01 RED: the production read is not implemented");
		const db = new DatabaseSync(":memory:");
		try {
			for (const step of MIGRATION_CHAIN) db.exec(step.sql);
			const insert = db.prepare(
				"INSERT INTO entries (id,type,flavor_tags,verdict,logged_at,activity_at) VALUES (?,?,?,?,?,?)",
			);
			// All four locked verdicts, seeded so the authoritative sequence
			// interleaves them (the stored values that drive the page's composed
			// intersection; the intersection itself is exercised at L2 — folded L1).
			for (const [id, verdict, at] of [
				["v-loved", "Loved", "2026-09-01T00:00:00.000Z"],
				["v-disliked", "Disliked", "2026-08-20T00:00:00.000Z"],
				["v-liked", "Liked", "2026-08-10T00:00:00.000Z"],
				["v-fine", "Fine", "2026-08-01T00:00:00.000Z"],
			] as const) {
				insert.run(id, "scotch", "[]", verdict, at, at);
			}
			// The stored dimension is enum-of-locked-vocabulary at the schema level.
			assert.throws(
				() =>
					insert.run(
						"v-bogus",
						"scotch",
						"[]",
						"Best",
						"2026-07-01T00:00:00.000Z",
						"2026-07-01T00:00:00.000Z",
					),
				"the entries_verdict_check constraint must reject non-vocabulary verdicts",
			);
			let queryCount = 0;
			const rows = (await mod!.readCatalogRows!({
				queryRows: async (sql: string, params: readonly unknown[]) => {
					queryCount += 1;
					return db.prepare(sql).all(...(params as never[])) as never;
				},
			} as never)) as Array<Record<string, unknown>>;
			assert.equal(queryCount, 1, "exactly one batched query per read, zero per-row access");
			assert.deepEqual(
				rows.map((row) => row.id),
				["v-loved", "v-disliked", "v-liked", "v-fine"],
				"the authoritative order survives the unchanged selection",
			);
			assert.deepEqual(
				rows.map((row) => row.verdict),
				["Loved", "Disliked", "Liked", "Fine"],
				"stored enum values are delivered byte-exactly as stored, no normalization",
			);
			// Explicit per-input expected outcomes (in locked VERDICTS order): each
			// locked verdict owns exactly its hand-authored stored rows, pairwise
			// disjoint, no hidden criteria.
			const delivered = rows as Array<{ id: string; verdict: string }>;
			assert.deepEqual(
				VERDICTS.map((verdict) =>
					delivered.filter((row) => row.verdict === verdict).map((row) => row.id),
				),
				[["v-disliked"], ["v-fine"], ["v-liked"], ["v-loved"]],
			);
		} finally {
			db.close();
		}
	});

	test("4.3-G01 [P1] chip copy is externalized byte-exactly in the string table (one key per control) and the search surface stays verdict-free", async () => {
		// 4.3-G01 RED: the six additive chip cells do not exist yet; the byte
		// values below are the frozen oracle the implementation must add.
		assert.equal(filterStrings.catalogFilterAllLabel, "All");
		assert.equal(filterStrings.catalogFilterAllAccessibilityLabel, "Filter: All");
		assert.equal(filterStrings.catalogFilterDislikedLabel, "Filter: Disliked");
		assert.equal(filterStrings.catalogFilterFineLabel, "Filter: Fine");
		assert.equal(filterStrings.catalogFilterLikedLabel, "Filter: Liked");
		assert.equal(filterStrings.catalogFilterLovedLabel, "Filter: Loved");
		// Protective: the matcher module gains no verdict-typed export and no
		// composition entry point (the AND-combination lives in the page).
		const search = await import("./catalog-search.ts");
		assert.deepEqual(Object.keys(search).sort(), [
			"CATALOG_QUERY_MAX_LENGTH",
			"filterCatalogRows",
			"truncateCatalogQuery",
		]);
	});
});

// Story 4.4 active ATDD scaffolds (catalog states + continuity, data lane): the
// brief's seam rule keeps the read-seam guard class in the Node lane. Both
// scaffolds are PROTECTIVE GUARDS allowed green at scaffold time (brief guard
// list) — I01 records the read-failure contract the page's C05 mocked-rejection
// arm builds on; G01 pins the frozen/consumed copy cells the four-state
// containers must consume (the six ADDITIVE cells are the DEV step's to land
// and are asserted at L2 through the loose-record byte oracles, not here).
// Recorded I01 oracle decision: the story fence keeps `catalog-read.ts`
// unchanged ("read failure already rejects the promise; the page's handling is
// 4.4's"), so the ERR_STORE_READ_FAILED identity cannot attach at
// `readCatalogRows` without a forbidden seam change; the L3 guard therefore
// pins (a) fault-injected rejection PROPAGATION (never resolved empty, never
// swallowed), (b) the domain-owned identity consumed by the read-path boundary
// (exactly the imported specifier, zero literal re-declaration), and (c) the
// one-query census + byte-identical SELECT. Never asserts presentation.
describe("Story 4.4 catalog states + continuity data acceptance", () => {
	// Typed-loose accessor (4.2/4.3 precedent) so a missing cell fails loudly.
	const stateStrings = strings as unknown as Record<string, string | undefined>;

	test("4.4-I01 [P1] real migrated SQLite fault injection: the read seam keeps rejecting (never swallows, never resolves empty) while the store-read identity stays domain-owned and the one-query census and SELECT gain nothing", async () => {
		const mod = await loadCatalogModule();
		assert.notEqual(mod, null, "4.4-I01 RED: the Catalog batched read is not implemented");
		const db = new DatabaseSync(":memory:");
		try {
			for (const step of MIGRATION_CHAIN) db.exec(step.sql);
			const insert = db.prepare(
				"INSERT INTO entries (id,type,flavor_tags,verdict,logged_at,activity_at) VALUES (?,?,?,?,?,?)",
			);
			insert.run(
				"i01-a",
				"scotch",
				"[]",
				"Loved",
				"2026-09-01T00:00:00.000Z",
				"2026-09-01T00:00:00.000Z",
			);
			insert.run(
				"i01-b",
				"bourbon",
				"[]",
				"Fine",
				"2026-08-01T00:00:00.000Z",
				"2026-08-01T00:00:00.000Z",
			);
			const calls: Array<{ sql: string; params: readonly unknown[] }> = [];
			const runRead = async () => {
				calls.length = 0;
				return (await mod!.readCatalogRows!({
					queryRows: async (sql: string, params: readonly unknown[]) => {
						calls.push({ sql, params });
						return db.prepare(sql).all(...(params as never[])) as never;
					},
				} as never)) as readonly unknown[];
			};
			// Baseline: the unchanged single batched read over the real store.
			const baseline = await runRead();
			assert.equal(calls.length, 1, "exactly one batched query per read, zero per-row access");
			assert.equal(baseline.length, 2);
			// The SELECT gains nothing: byte-identical to the 4.1/4.2/4.3 anchored pin
			// (zero new predicates/columns — AC6's read-seam fence, re-pinned for 4.4).
			assert.match(
				calls[0]!.sql,
				/^\s*SELECT\s+"?id"?,\s*"?type"?,\s*"?distillery"?,\s*"?expression"?,\s*"?name_override"?,\s*"?origin"?,\s*"?verdict"?,\s*"?logged_at"?,\s*"?activity_at"?,\s*"?notes"?,\s*"?flavor_tags"?\s+FROM\s+"?entries"?\s+ORDER BY\s+"?activity_at"? DESC,\s*"?logged_at"? DESC,\s*"?id"? ASC\s*;?\s*$/i,
				"4.4-I01 guard: the batched SELECT must stay byte-identical (zero new predicates/columns)",
			);
			// Fault injection against the REAL SQLite layer: the read failure must
			// propagate through the unchanged seam — never resolve empty, never be
			// swallowed at the data lane (the page's C05 arm owns the presentation).
			db.exec("DROP TABLE entries");
			await assert.rejects(
				() => runRead(),
				Error,
				"the store read failure must reject the read seam's promise, not resolve to empty rows",
			);
			assert.equal(calls.length, 1, "the failed read still owns exactly one batched query attempt");
			// The store-read failure identity is domain-owned and CONSUMED, never
			// re-declared: the composition-root boundary classifies with the exact
			// imported specifier and zero quoted literals (static-corpus §G shape).
			assert.equal(typeof ERR_STORE_READ_FAILED, "string");
			assert.equal(ERR_STORE_READ_FAILED, "ERR_STORE_READ_FAILED");
			const connectionSource = readFileSync(
				new URL("./connection.ts", import.meta.url).pathname,
				"utf8",
			);
			assert.match(
				connectionSource,
				/import \{\s*ERR_STORE_READ_FAILED\s*\} from "@forgetfuldrinker\/domain"/,
				"the read-path boundary consumes the domain-owned identity",
			);
			assert.doesNotMatch(
				connectionSource,
				/["']ERR_STORE_READ_FAILED["']/,
				"the identity is never re-declared as a literal at the read-path boundary",
			);
		} finally {
			db.close();
		}
	});

	test("4.4-G01 [P1] the frozen read-error pair stays byte-exact and consumed (never re-added), the existing Catalog copy cells stay byte-identical, and the page source gains no hard-coded user-facing copy", () => {
		// Consumed, never re-added: the 2.2-frozen pair the read-error state must
		// consume (byte oracle; the six 4.4 ADDITIVE cells are DEV's — L2 oracles
		// pin their proposed key names, this guard pins what already exists).
		assert.equal(stateStrings.errorStoreRead, "Couldn't load your record.");
		assert.equal(stateStrings.errorStoreReadAction, "Try again");
		// Zero mutation of the frozen/consumed Catalog cells (one key per control).
		assert.equal(stateStrings.catalogSearchPlaceholder, "Search name, origin, flavor…");
		assert.equal(stateStrings.catalogSearchFieldLabel, "Search your record");
		assert.equal(stateStrings.catalogSearchClearLabel, "Clear search");
		assert.equal(stateStrings.catalogSearchGlyph, "🔍");
		assert.equal(stateStrings.catalogSearchClearGlyph, "✕");
		assert.equal(stateStrings.catalogFilterAllLabel, "All");
		assert.equal(stateStrings.catalogFilterAllAccessibilityLabel, "Filter: All");
		assert.equal(stateStrings.catalogFilterDislikedLabel, "Filter: Disliked");
		assert.equal(stateStrings.catalogFilterFineLabel, "Filter: Fine");
		assert.equal(stateStrings.catalogFilterLikedLabel, "Filter: Liked");
		assert.equal(stateStrings.catalogFilterLovedLabel, "Filter: Loved");
		assert.equal(stateStrings.catalogHeading, "Your Record");
		// The orphaned 2.4 placeholder cell's fate is an explicit recorded DEV
		// decision (Task 4) — until then the cell stays present and unconsumed by
		// production (the 4.1-C06 render absence pin remains untouched).
		assert.equal(typeof stateStrings.catalogPlaceholderBody, "string");
		// The page gains no hard-coded user-facing copy for the new states (the
		// externalized-strings gate owns the corpus; this pins the read-error
		// quartet can only arrive through the string table).
		const route = readFileSync(
			new URL("../../app/(tabs)/catalog.tsx", import.meta.url).pathname,
			"utf8",
		);
		assert.doesNotMatch(
			route,
			/No matches|Clear search & filters|Nothing here yet|Log your first pour|Restoring from a backup|Couldn't load your record/,
			"4.4 frozen copy reaches the page only through externalized string-table cells",
		);
	});
});
