// Story 2.4 (D-24-3 plumbing) — the app-wide holder for the booted
// StoreRuntime. The 2.3 composition root (initStore) hands the runtime back
// to its caller only; the root layout captures it here when boot resolves
// ok, so the route-level read seams can build their query seam over the
// single long-lived connection (AD-14 — never a second connection).
// Co-located in src/data/ beside the read seams (no new package — AD-2).
// Module-local state only; the type import is erased at runtime (node-safe).
import type { StoreRuntime } from "./connection.ts";

let current: StoreRuntime | null = null;

/** Record the booted runtime (the root layout calls it on each boot success), or null to clear it. */
export function setStoreRuntime(runtime: StoreRuntime | null): void {
	current = runtime;
}

/** The booted runtime, or null before a successful init (never after). */
export function getStoreRuntime(): StoreRuntime | null {
	return current;
}

/**
 * The app's RowQuery seam shape over the single long-lived connection (the 2.3
 * meta-seam idiom — the binding array cast at the border). The closure binds
 * LAZILY: building the seam before a successful boot (or in a test that never
 * boots the store) never throws; a CALL rejects when the runtime is absent —
 * the consuming screen owns the not-found rendering for that resolution.
 */
export function createStoreQuery(): {
	queryRows: (sql: string, params: readonly unknown[]) => Promise<readonly unknown[]>;
} {
	return {
		async queryRows(sql: string, params: readonly unknown[]): Promise<readonly unknown[]> {
			const rt = current;
			if (rt === null) {
				throw new Error(
					"store runtime not booted — the read seam requires a successful initStore (the screen owns the not-found rendering)",
				);
			}
			return rt.database.getAllAsync(sql, [...params] as never);
		},
	};
}
