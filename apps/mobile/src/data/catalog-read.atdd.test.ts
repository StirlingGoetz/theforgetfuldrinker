import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { describe, test } from "node:test";
import {
	censusCatalogFixture,
	FPS_FRAME_BUDGET_MS,
	generateCatalogFixture,
	installFrameTimingHook,
	judgeFps,
} from "@forgetfuldrinker/test-utils";
import { MIGRATION_CHAIN } from "./migrations/chain.ts";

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
		assert.match(
			calls[0]!.sql,
			/^\s*SELECT\s+"?id"?,\s*"?type"?,\s*"?distillery"?,\s*"?expression"?,\s*"?name_override"?,\s*"?origin"?,\s*"?verdict"?,\s*"?logged_at"?,\s*"?activity_at"?\s+FROM\s+"?entries"?\s+ORDER BY\s+"?activity_at"? DESC,\s*"?logged_at"? DESC,\s*"?id"? ASC\s*;?\s*$/i,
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
					"activity-first",
					"scotch",
					"[]",
					"Liked",
					"2026-07-01T00:00:00.000Z",
					"2026-09-01T00:00:00.000Z",
				],
				[
					"logged-first",
					"scotch",
					"[]",
					"Loved",
					"2026-08-02T00:00:00.000Z",
					"2026-08-02T00:00:00.000Z",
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
				["activity-first", "logged-first", "older", "tie-a", "tie-b"],
			);
			assert.equal(rows[1]!.logged_at, "2026-08-02T00:00:00.000Z");
			assert.equal(typeof rows[0]!.activity_at, "string");
		} finally {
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
