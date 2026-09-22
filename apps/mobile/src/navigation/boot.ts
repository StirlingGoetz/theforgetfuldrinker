// Story 2.4 (AC2; spec D-24-2 + TD-3) — the boot orchestration factory, EXTENDED additively by
// Story 2.5 (spec D-25-2/D-25-4 + test-design-story-2-5.md §E/§G). THE pinned factory:
//   createBoot({ initStore, meta, readDraftRow, router[, validateTaxonomy] }) →
//     { start(): Promise<BootOutcome>; retry(): Promise<BootOutcome> }
// 2.4 contracts (pinned, unchanged):
//   - init {ok} ⇒ marker + draft read, TD-2 launch table decides, router.replace(destination) —
//     and ONLY on a firstEver decision commit the first-open marker AFTER the replace
//     (D-24-1 commit order replace < set; exactly-once across two orchestrated boots — B8).
//   - init {ok:false, code: ERR_STORE_READ_FAILED} (EXACT domain code — AD-11) ⇒ NO replace,
//     NO marker write; the failed outcome surfaces the code for the 2.3 StoreInitFailureView.
// 2.5 additive extension (§E): the dep bag gains ONE OPTIONAL seam — validateTaxonomy returning
//   the loader's typed result (the D-25-2 mount passes a closure over the statically-imported
//   bundled trio; this pure module never imports JSON). When supplied, the pipeline is:
//     initStore → on {ok} VALIDATE → record taxonomy versions ON CHANGE (§G upsert discipline
//     over the 2.3 meta seam under the device-local key) → launch decision (TD-2 table unchanged)
//     → single router.replace (+ first-ever marker commit AFTER replace). A validation failure ⇒
//     failed outcome carrying the loader's code, NO replace, NO version/marker writes.
//   RETRY SEMANTICS ARE KEYED PER FAILED STAGE, not per surfaced code: a taxonomy retry re-invokes
//     validate+record+decision over the SAME deps with store-init call count UNCHANGED (= 1) —
//     even under LIVE_SHAPE B where both failure classes surface the same code (the surfaced code
//     is a display token for NFR-9's locked set; it does not steer retries). A store-init retry
//     re-runs from init exactly as in 2.4. The seam is OPTIONAL: call sites without it behave
//     byte-for-byte identically to 2.4 — the standing suites stay green through this additive
//     change (§E regression guard; any red there is a finding, not accepted drift).
// Node-safe: NO expo/RN import (the B11 closure + node lane police it); every dependency injected;
// the loader type is imported type-only (erased at runtime — boot stays pure).

import { TAXONOMY_VERSIONS_KEY } from "../data/meta.ts";
import type { LoadTaxonomyResult } from "../data/taxonomy-loader.ts";
import { isFirstOpen, markFirstOpenDone } from "./first-open.ts";
import { decideLaunchRoute, type LaunchBranch } from "./launch-decision.ts";

export type BootOutcome =
	| { kind: "replaced"; destination: string; branch: LaunchBranch }
	| { kind: "failed"; code: string };

export interface BootDeps {
	/** The 2.3 seam outcome shape ({ ok:true, runtime } | { ok:false, code }). */
	initStore: () => Promise<{ ok: true; runtime: unknown } | { ok: false; code: string }>;
	/** The 2.3 MetaStore seam (the first-open marker rides on it via first-open).
	 * Story 7.5 carries the ADDITIVE `MetaStore.delete` member (the restore's
	 * record-owned exact-set replacement) — the structural shape mirrors the
	 * seam so the boot pipeline's MetaStore-typed calls keep typechecking. */
	meta: {
		get: (key: string) => Promise<string | null>;
		set: (key: string, value: string) => Promise<void>;
		delete: (key: string) => Promise<void>;
	};
	/** The draft READ seam (D-24-3) — null when absent / empty. */
	readDraftRow: () => Promise<unknown>;
	/** A minimal RouterLike ({ replace(destination) } — recording-double friendly). */
	router: { replace: (destination: string) => void };
	/** 2.5 additive seam (§E): the D-25-2 taxonomy-validation step — the mount's closure over the
	 * statically-imported bundled trio + loader. OPTIONAL: absent ⇒ pipeline behaves exactly as 2.4. */
	validateTaxonomy?: (artifacts?: unknown) => Promise<LoadTaxonomyResult>;
}

/** Canonical key/value equality for version maps (order-insensitive; §G upsert-on-change compare). */
function versionMapsEqual(a: Record<string, number>, b: Record<string, number>): boolean {
	const keysA = Object.keys(a).sort();
	const keysB = Object.keys(b).sort();
	if (keysA.length !== keysB.length) return false;
	for (let i = 0; i < keysA.length; i++) {
		const ka = keysA[i];
		const kb = keysB[i];
		if (ka === undefined || kb === undefined) return false; // unreachable: equal lengths — narrows for noUncheckedIndexedAccess
		if (ka !== kb) return false;
		if (a[ka] !== b[kb]) return false;
	}
	return true;
}

/** §G: record taxonomy versions under the device-local key — upsert-ON-CHANGE only
 * (second boot unchanged = zero writes; META_SEED_ROWS stays [] — consumer keys at runtime). */
async function recordVersionsOnChange(
	meta: BootDeps["meta"],
	versions: Record<string, number>,
): Promise<void> {
	const stored = await meta.get(TAXONOMY_VERSIONS_KEY);
	if (stored !== null) {
		try {
			const prior = JSON.parse(stored) as Record<string, unknown>;
			if (
				prior &&
				typeof prior === "object" &&
				versionMapsEqual(prior as Record<string, number>, versions)
			) {
				return; // unchanged — no write (M2 discipline)
			}
		} catch {
			// a corrupt stored value is treated as changed ⇒ rewritten below
		}
	}
	await meta.set(TAXONOMY_VERSIONS_KEY, JSON.stringify(versions));
}

export function createBoot(deps: BootDeps): {
	start: () => Promise<BootOutcome>;
	retry: () => Promise<BootOutcome>;
} {
	// Stage state for per-stage retry keying (§E): a taxonomy failure remembers the successful
	// init so retry() resumes at validation WITHOUT re-running store-init; a successful launch
	// clears the stage — later retries re-run from init exactly as in 2.4.
	let lastFailedStage: "store" | "taxonomy" | null = null;

	const runFromValidate = async (): Promise<BootOutcome> => {
		if (deps.validateTaxonomy) {
			const val = await deps.validateTaxonomy();
			if (!val.ok) {
				lastFailedStage = "taxonomy";
				return { kind: "failed", code: val.code }; // NO replace, NO version/marker writes
			}
			await recordVersionsOnChange(deps.meta, val.versions); // on change only — AFTER success (M1 order)
		}
		const firstOpen = await isFirstOpen(deps.meta);
		const draftRow = await deps.readDraftRow();
		const decision = decideLaunchRoute({ firstOpen, draftPresent: draftRow !== null });
		// D-24-1: the marker commits AFTER the routing decision replaces the route.
		deps.router.replace(decision.destination);
		if (decision.branch === "firstEver") {
			await markFirstOpenDone(deps.meta);
		}
		lastFailedStage = null; // success clears stage state — subsequent retries re-run from init
		return { kind: "replaced", destination: decision.destination, branch: decision.branch };
	};

	const runFromInit = async (): Promise<BootOutcome> => {
		const init = await deps.initStore();
		if (!init.ok) {
			lastFailedStage = "store";
			return { kind: "failed", code: init.code }; // NO replace, NO marker write (2.3 journey)
		}
		return runFromValidate();
	};

	return {
		start: () => runFromInit(), // a fresh boot always begins at store-init
		retry: () => (lastFailedStage === "taxonomy" ? runFromValidate() : runFromInit()),
	};
}
