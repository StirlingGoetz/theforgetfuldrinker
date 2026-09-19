// Story 5.5 (FR-34/NFR-2) — the one-time milestone-suggestion decision module.
// Pure decision core: copy-free/store-free/RN-free and node-safe — the meta
// seam is a TYPE-only import (erased at runtime; the `first-open.ts` precedent
// shape; the L1 recording doubles satisfy the structural shape).
//
// Two meta keys, two ownership classes (founder-ruled 2026-08-05; the split is
// pinned at schema.ts and MUST stay visible there for 7.2/7.5):
//   - MILESTONE_DISMISSAL_META_KEY is RECORD-OWNED: it travels in 7.x backup
//     snapshots, so the suggestion never re-fires after a restore.
//   - BACKUP_SUPPRESSION_META_KEY is DEVICE-LOCAL: it never travels (a restored
//     snapshot must not silently re-enable automatic backups on a new device);
//     E7 owns its write — 5.5 reads ONLY (no write, no seed).
// Both values are pinned to the TD-9 sentinel "1", and ONLY the exact sentinel
// counts: a present non-sentinel value (a stray "0") is not-set and never
// fabricates a dismissal or a suppression; absent = not configured/not set.
//
// Precedence: suppression > dismissal > eligibility (Full View + read success).
// A meta READ failure resolves to the safe "unavailable" arm — it never shows
// the suggestion, never invents a dismissal, and never writes (row 7). A
// dismissal WRITE failure propagates to the caller (the suggestion stays
// visible; retry only via further user action — no auto-retry, NFR-2). The
// write rides StoreRuntime.meta — the direct PK upsert seam, NEVER the FIFO
// writeQueue (entry/draft-job machinery). Exactly-once is enforced on the
// canonical `recordMilestoneDismissed` entry point (a present marker is never
// re-written; a stray value normalizes to the pinned sentinel); the exported
// fast path `writeMilestoneDismissal` is the GATE-INFORMED page write — the
// banner is reachable only in the committed "show" arm, which already
// established the marker's absence, so it performs the direct sentinel upsert
// without its own get-first guard (5.5 remediation wave 1: the contract text
// is scoped to the split entry points; NO get-first guard is added to the
// fast path).
// No schema migration: consumer keys are runtime-created, META_SEED_ROWS
// stays [] (R-012).
import type { MetaStore } from "./meta.ts";

/** The record-owned dismissal flag (travels in 7.x backup snapshots). */
export const MILESTONE_DISMISSAL_META_KEY = "milestone_backup_suggestion_dismissed";

/** The device-local suppression key (E7 owns the write; 5.5 reads only). */
export const BACKUP_SUPPRESSION_META_KEY = "backup_auto_configured";

/** The TD-9 sentinel value, pinned exactly for both keys. */
const SENTINEL = "1";

/** The pinned marker value, exported for the page's per-epoch re-derivation. */
export const MILESTONE_MARKER_VALUE = SENTINEL;

/** The five-state palate vocabulary the banner is display-state-gated against. */
const PALATE_STATES: readonly string[] = [
	"zero",
	"near-empty",
	"emerging",
	"full",
	"read-failed",
	"derive-failed",
];

export type MilestoneArm =
	| "show"
	| "hidden-dismissed"
	| "hidden-suppressed"
	| "hidden-not-full"
	| "unavailable";

export type MilestoneGateRead =
	| { ok: true; dismissedValue: string | null; suppressedValue: string | null }
	| { ok: false };

/** true only for the exact pinned sentinel — every other value is not-set. */
function isSentinel(value: unknown): boolean {
	return value === SENTINEL;
}

/**
 * The one-time gate decision. Precedence: suppression > dismissal >
 * eligibility. A failed read (readOk=false) or an unknown/non-string palate
 * state resolves to "unavailable" — never show, never throw. Valid non-Full
 * five-state arms resolve to "hidden-not-full": the banner is display-state
 * gated INSIDE the page on the 5.2 Full arm only.
 */
export function decideMilestoneSuggestion(input: {
	readOk: boolean;
	palateState: string;
	dismissedValue: string | null;
	suppressedValue: string | null;
}): MilestoneArm {
	const { readOk, palateState, dismissedValue, suppressedValue } = input;
	if (readOk !== true) return "unavailable";
	if (typeof palateState !== "string" || !PALATE_STATES.includes(palateState)) {
		return "unavailable";
	}
	if (isSentinel(suppressedValue)) return "hidden-suppressed";
	if (isSentinel(dismissedValue)) return "hidden-dismissed";
	if (palateState !== "full") return "hidden-not-full";
	return "show";
}

/**
 * Read BOTH gate keys through the meta seam, mapping ANY rejection to
 * { ok: false } — a read failure never invents a dismissal and never shows
 * the suggestion (the body's errorStoreRead arm owns the surface; row 7).
 */
export async function readMilestoneGate(meta: MetaStore): Promise<MilestoneGateRead> {
	try {
		const [dismissedValue, suppressedValue] = await Promise.all([
			meta.get(MILESTONE_DISMISSAL_META_KEY),
			meta.get(BACKUP_SUPPRESSION_META_KEY),
		]);
		return { ok: true, dismissedValue, suppressedValue };
	} catch {
		return { ok: false };
	}
}

/**
 * THE dismissal write primitive: the pinned marker straight onto the meta
 * upsert seam (StoreRuntime.meta — NEVER the FIFO writeQueue). Synchronous at
 * the seam so the page's dismissal tap persists in the same user action. The
 * page's fast path is gate-informed: the banner is visible ONLY in the
 * decided "show" arm, so the epoch's committed gate read has already
 * established the marker's absence — a direct set is the same normalized
 * write `recordMilestoneDismissed` would produce (a stray value overwrites to
 * the pinned sentinel; a present marker can never reach this path because the
 * "hidden-dismissed" arm removes the banner).
 */
export function writeMilestoneDismissal(meta: MetaStore): Promise<void> {
	return meta.set(MILESTONE_DISMISSAL_META_KEY, SENTINEL);
}

/**
 * The canonical standalone write for callers WITHOUT a fresh gate read:
 * exactly-once via the meta seam — a present marker is never re-written
 * (first-open.ts precedent); a stray non-sentinel value is not the marker and
 * normalizes to the pinned sentinel. Rejections propagate — retry only via
 * further user action (NFR-2).
 */
export async function recordMilestoneDismissed(meta: MetaStore): Promise<void> {
	const current = await meta.get(MILESTONE_DISMISSAL_META_KEY);
	if (isSentinel(current)) return;
	await writeMilestoneDismissal(meta);
}
