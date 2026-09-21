// Story 7.1 (DEV Task 2) — the persisted-state derivation for the settings
// page's State A/B arms. Pure / copy-free / store-free: consumes the RAW stored
// meta values and returns the honest arm. The persisted folder reference is the
// ONLY source of State B (S01-4/C02 exact-shape contract): absent/stray/
// malformed reference OR absent/malformed timestamp NEVER fabricates State B —
// honest State A; a reference present without a timestamp (a setup that
// committed the snapshot but failed bookkeeping) honestly re-opens State A.
// Exact-shape validation rides the SAME predicates the setup decision module
// consumes (the 5.5 exact-sentinel-counting discipline; the timestamp shape is
// shared with the relative-date composition so the page cannot disagree with
// itself).

import { parseBackupTimestampIso } from "../../data/backup-relative-date.ts";
import { type BackupFolderReference, isWellFormedFolderReference } from "./ports.ts";

export type BackupSetupState =
	| { arm: "state-a" }
	| { arm: "state-b"; reference: BackupFolderReference; timestamp: string };

/**
 * The persisted-state decision over RAW stored meta values (strings or null —
 * exactly what `MetaStore.get` returns). Both legs must be present AND
 * well-formed for State B; anything else is honest State A. Malformed input
 * never throws — stored truth degrades to absence (the 5.5 read convention).
 */
export function decideBackupSetupState(
	storedReference: unknown,
	storedTimestamp: unknown,
): BackupSetupState {
	let reference: unknown = storedReference;
	if (typeof reference === "string") {
		try {
			reference = JSON.parse(reference) as unknown;
		} catch {
			return { arm: "state-a" };
		}
	}
	if (!isWellFormedFolderReference(reference)) {
		return { arm: "state-a" };
	}
	const timestamp = parseBackupTimestampIso(storedTimestamp);
	if (timestamp === null) {
		return { arm: "state-a" };
	}
	return { arm: "state-b", reference, timestamp: storedTimestamp as string };
}
