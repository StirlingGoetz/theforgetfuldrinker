import { generateCatalogFixture } from "@forgetfuldrinker/test-utils";
import { adaptCatalogFixture } from "./catalog-read.ts";
import type { StoreRuntime } from "./connection.ts";

const INSERT =
	'INSERT INTO "entries" ("id", "type", "distillery", "expression", "name_override", "origin", "flavor_tags", "verdict", "logged_at", "activity_at") VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)';

export const CATALOG_PERFORMANCE_RUNNER_AUTHORIZATION = "story-4.1-native-runner-v1";

/** Debug-device instrumentation: seed an authorized empty store with the Story 2.6 corpus. */
export async function seedCatalogPerformanceCorpus(
	runtime: Pick<StoreRuntime, "database" | "writeQueue">,
	authorization: string,
): Promise<number> {
	if (authorization !== CATALOG_PERFORMANCE_RUNNER_AUTHORIZATION) {
		throw new Error("Catalog performance seeding requires native runner authorization");
	}
	const rows = adaptCatalogFixture(generateCatalogFixture(41, 512));
	await runtime.writeQueue.enqueue(async () => {
		let open = false;
		try {
			await runtime.database.runAsync("BEGIN", []);
			open = true;
			const census = await runtime.database.getFirstAsync<{ count: number }>(
				'SELECT count(*) AS count FROM "entries"',
				[],
			);
			if (census?.count !== 0) {
				throw new Error("Catalog performance seeding requires an empty entries table");
			}
			for (const row of rows) {
				await runtime.database.runAsync(INSERT, [
					row.id,
					row.type,
					row.distillery,
					row.expression,
					row.name_override,
					row.origin,
					"[]",
					row.verdict,
					row.logged_at,
					row.activity_at,
				]);
			}
			await runtime.database.runAsync("COMMIT", []);
			open = false;
		} catch (error) {
			if (open) await runtime.database.runAsync("ROLLBACK", []).catch(() => undefined);
			throw error;
		}
	});
	return rows.length;
}
