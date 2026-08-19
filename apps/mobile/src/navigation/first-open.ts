// Story 2.4 (AC2; D-24-1 + TD-9) — the first-open marker: a NEW device-local
// `meta` key (the registry split in the schema.ts header is the source of the
// classification — device-local keys NEVER travel in backup snapshots, so a
// fresh install after a restore keeps the marker and is correctly NOT
// first-ever). The VALUE is pinned "1" (TD-9); the key name is DEV-final
// within the device-local class (this story finalizes: `first_open_done`).
// Written EXACTLY ONCE — when the first launch's routing decision commits
// (AFTER the routing replace; a crash between detection and the marker write
// re-routes the log flow on the next open — it genuinely is still a first-ever
// open, the accepted semantics of D-24-1). META_SEED_ROWS stays [] (2.3
// invariant: the marker is a runtime write, never a seed row).
// Node-safe: the meta seam is type-only imported (erased at runtime; the
// recording doubles of the L1 suites satisfy the structural shape).
import type { MetaStore } from "../data/meta.ts";

/** The device-local meta key recording the committed first launch (TD-9 name). */
export const FIRST_OPEN_META_KEY = "first_open_done";

/** The marker value, pinned exactly (TD-9). */
export const FIRST_OPEN_MARKER_VALUE = "1";

/** true when the marker row is absent (a first-ever open). */
export async function isFirstOpen(meta: MetaStore): Promise<boolean> {
	const value = await meta.get(FIRST_OPEN_META_KEY);
	return value === null;
}

/**
 * Commit the marker — EXACTLY ONE meta row (seam-level idempotence: a present
 * marker is never re-written; exactly-once across orchestrated boots is
 * proven at the boot factory, B8).
 */
export async function markFirstOpenDone(meta: MetaStore): Promise<void> {
	const current = await meta.get(FIRST_OPEN_META_KEY);
	if (current !== null) return;
	await meta.set(FIRST_OPEN_META_KEY, FIRST_OPEN_MARKER_VALUE);
}
