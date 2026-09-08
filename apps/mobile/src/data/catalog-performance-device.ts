import { generateCatalogFixture } from "@forgetfuldrinker/test-utils";
import { adaptCatalogFixture } from "./catalog-read.ts";
import type { StoreRuntime } from "./connection.ts";

const INSERT =
	'INSERT INTO "entries" ("id", "type", "distillery", "expression", "name_override", "origin", "flavor_tags", "verdict", "logged_at", "activity_at") VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)';

/** Debug-device instrumentation: replace entries with the deterministic Story 2.6 512-row corpus. */
export async function seedCatalogPerformanceCorpus(
	runtime: Pick<StoreRuntime, "database" | "writeQueue">,
): Promise<number> {
	const rows = adaptCatalogFixture(generateCatalogFixture(41, 512));
	await runtime.writeQueue.enqueue(async () => {
		let open = false;
		try {
			await runtime.database.runAsync("BEGIN", []);
			open = true;
			await runtime.database.runAsync('DELETE FROM "entries"', []);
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
