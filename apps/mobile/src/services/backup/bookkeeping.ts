import type { MetaBookkeepingPort } from "./ports.ts";

/**
 * Device-local meta keys the pipeline owns (key names pinned in the schema.ts
 * ownership-split comment; `META_SEED_ROWS` stays `[]`).
 */
export const BACKUP_META_KEY_FOLDER_REFERENCE = "backup_folder_reference";
export const BACKUP_META_KEY_LAST_TIMESTAMP = "backup_last_timestamp";
export const BACKUP_META_KEY_AUTO_CONFIGURED = "backup_auto_configured";

/** One put and one same-key readback; the caller supplies the existing FIFO port. */
export async function putBackupBookkeeping(
	meta: MetaBookkeepingPort,
	key: string,
	value: string,
): Promise<void> {
	let rejected = false;
	let primary: unknown;
	try {
		await meta.set(key, value);
	} catch (error) {
		rejected = true;
		primary = error;
	}
	try {
		if ((await meta.get(key)) === value) return;
		throw new Error("backup bookkeeping unconfirmed");
	} catch (error) {
		// An acknowledged effect-then-throw continues; uncertainty retains the put's failure.
		throw rejected ? primary : error;
	}
}
