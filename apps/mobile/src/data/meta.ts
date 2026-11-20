// Story 2.3 (AC2; A2-meta arm, R-012) — the meta key-value seam. The table
// ships seeded-EMPTY: consumer keys are their owning stories' to create (2.5
// taxonomy versions, 5.5/FR-34 milestone flag, 7.x backup bookkeeping — per the
// founder-ruled ownership split documented at schema.ts). Ownership is by key
// naming; this module pre-creates nothing.
//
// L1 recording-double suite: zero imports; the exec/query seams are injected
// (the real driver binds at the composition root, through the single-writer
// seam per AD-4/AD-14).

/** Meta row shape for the init seed list. */
interface MetaSeedRow {
	key: string;
	value: string;
}

/** Rows the init migration inserts into meta at creation: NONE (seeded-empty). */
export const META_SEED_ROWS: readonly MetaSeedRow[] = [];

/** The 2.5 device-local taxonomy-version key (D-25-4): value is a JSON version map, created at
 * runtime by the boot composition — never a seed row (registry split documented at schema.ts). */
export const TAXONOMY_VERSIONS_KEY = "taxonomy_versions";

/** Fixed record-owned flags shared by atomic restore and snapshot consumers.
 * The schema ownership split excludes all device-local bookkeeping keys. */
export const RECORD_OWNED_SNAPSHOT_META_KEYS: readonly string[] = [
	"milestone_backup_suggestion_dismissed",
];

export interface MetaStore {
	set(key: string, value: string): Promise<void>;
	get(key: string): Promise<string | null>;
	/**
	 * Direct-PK delete seam. Restore's atomic record-flag replacement uses raw
	 * transaction SQL instead. Direct dispatch exactly like `set` — a
	 * single-statement write outside any transaction, never transaction-wrapped,
	 * never executed inside a FIFO job (the standing meta rule). Idempotent on an
	 * absent key.
	 */
	delete(key: string): Promise<void>;
}

export interface MetaDriver {
	exec(sql: string, params: readonly unknown[]): Promise<unknown>;
	queryRows(sql: string, params: readonly unknown[]): Promise<unknown[]>;
}

export function createMetaStore({ exec, queryRows }: MetaDriver): MetaStore {
	return {
		async set(key: string, value: string): Promise<void> {
			// PK upsert discipline: one row per key, overwrite never duplicates.
			await exec(
				'INSERT INTO "meta" ("key", "value") VALUES (?, ?) ' +
					'ON CONFLICT("key") DO UPDATE SET "value" = excluded."value"',
				[key, value],
			);
		},
		async get(key: string): Promise<string | null> {
			const rows = (await queryRows('SELECT "value" FROM "meta" WHERE "key" = ?', [key])) as {
				value: string;
			}[];
			const first = rows[0];
			return first === undefined ? null : first.value;
		},
		async delete(key: string): Promise<void> {
			await exec('DELETE FROM "meta" WHERE "key" = ?', [key]);
		},
	};
}
