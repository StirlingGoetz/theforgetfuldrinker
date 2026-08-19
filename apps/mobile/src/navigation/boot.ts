// Story 2.4 (AC2; spec D-24-2 + TD-3) — the boot orchestration factory.
// THE pinned factory (TD-3 verified refinement — the L1 arms exercise the
// returned KIND, not a bare Promise<void>; the THIN MOUNT in app/_layout.tsx
// renders the in-flight / failure / recovered states from this same pure
// module; destinations, branches, the failure journey and the in-flight
// bareness stay exactly as the design pins them):
//   createBoot({ initStore, meta, readDraftRow, router }) →
//     { start(): Promise<BootOutcome>; retry(): Promise<BootOutcome> }
// Contracts (pinned):
//   - init {ok} ⇒ read the first-open marker + the draft row, decide with the
//     TD-2 table, router.replace(destination) — and ONLY on a firstEver
//     decision commit the first-open marker AFTER the replace (D-24-1 commit
//     order replace < set; exactly-once across two orchestrated boots — B8).
//   - init {ok:false, code: ERR_STORE_READ_FAILED} (EXACT domain code — AD-11,
//     the code is the 2.3 seam's, never string-produced here) ⇒ NO replace,
//     NO marker write; the failed outcome surfaces the code for the 2.3
//     StoreInitFailureView user journey (the D-ii dissent closes at the mount).
//   - retry() re-runs the identical pipeline over the same deps (the failure
//     view's recovery re-invocation — the journey at unit level).
// Node-safe: NO expo/RN import (the B11 closure + the node lane police it);
// every dependency is injected.
import { isFirstOpen, markFirstOpenDone } from "./first-open.ts";
import { decideLaunchRoute, type LaunchBranch } from "./launch-decision.ts";

export type BootOutcome =
	| { kind: "replaced"; destination: string; branch: LaunchBranch }
	| { kind: "failed"; code: string };

export interface BootDeps {
	/** The 2.3 seam outcome shape ({ ok:true, runtime } | { ok:false, code }). */
	initStore: () => Promise<{ ok: true; runtime: unknown } | { ok: false; code: string }>;
	/** The 2.3 MetaStore seam (the first-open marker rides on it via first-open). */
	meta: {
		get: (key: string) => Promise<string | null>;
		set: (key: string, value: string) => Promise<void>;
	};
	/** The draft READ seam (D-24-3) — null when absent / empty. */
	readDraftRow: () => Promise<unknown>;
	/** A minimal RouterLike ({ replace(destination) } — recording-double friendly). */
	router: { replace: (destination: string) => void };
}

export function createBoot(deps: BootDeps): {
	start: () => Promise<BootOutcome>;
	retry: () => Promise<BootOutcome>;
} {
	const run = async (): Promise<BootOutcome> => {
		const init = await deps.initStore();
		if (!init.ok) {
			return { kind: "failed", code: init.code };
		}
		const firstOpen = await isFirstOpen(deps.meta);
		const draftRow = await deps.readDraftRow();
		const decision = decideLaunchRoute({ firstOpen, draftPresent: draftRow !== null });
		// D-24-1: the marker commits AFTER the routing decision replaces the
		// route — a crash between the two re-routes first-ever (accepted).
		deps.router.replace(decision.destination);
		if (decision.branch === "firstEver") {
			await markFirstOpenDone(deps.meta);
		}
		return { kind: "replaced", destination: decision.destination, branch: decision.branch };
	};
	return {
		start: () => run(),
		retry: () => run(),
	};
}
