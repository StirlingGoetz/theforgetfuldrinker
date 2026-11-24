import type { MetaBookkeepingPort } from "./ports.ts";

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
