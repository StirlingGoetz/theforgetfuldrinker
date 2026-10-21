// FR-10 / FR-18 (launch routing) — the pure cancel-exit decision for the
// Log-a-pour flow.
//
// The flow is the navigation ROOT on a first-ever open and on a draft resume
// (the boot launch table replaces the boot surface with `/log/new`), so the
// bare `router.back()` the ✕ used to issue had no navigator entry to pop and
// surfaced "The action 'GO_BACK' was not handled by any navigator" — leaving
// the user on the capture form with no exit. The exit therefore has two arms:
//   history exists (opened from the ＋ button, the empty-catalog CTA, or the
//   palate CTA)                       → { kind: "back" }
//   the flow IS the root (no history) → { kind: "replace", destination: HOME_ROUTE }
// `HOME_ROUTE` is the home Catalog surface — the same destination the boot
// launch table uses for a non-resume open (the liveness of that parity is
// pinned in the test) and the same surface the verdict save lands on, so an
// abandoned draft lands where the record lives.
//
// Caller preconditions: the caller answers the navigation fact, and the exit
// path must never throw. expo-router's `canGoBack()` throws on DOM hosts and
// returns false before the navigator is ready, so the page normalizes with
// `=== true` before calling this module; the strict `TypeError` below is the
// developer guard for a miswired call, not a user-reachable arm.
//
// Node-pure (no expo/RN import — the launch-decision precedent), copy-free:
// the destination is a route, never user-facing wording.
export const HOME_ROUTE = "/(tabs)/catalog" as const;

export type ExitAction = { kind: "back" } | { kind: "replace"; destination: typeof HOME_ROUTE };

/**
 * Resolve the exit action from the navigator's history state.
 * Fail-closed: a non-boolean input is a structurally invalid call (TypeError),
 * never a silently guessed arm.
 */
export function decideExitAction(canGoBack: boolean): ExitAction {
	if (typeof canGoBack !== "boolean") {
		throw new TypeError("decideExitAction requires a boolean canGoBack");
	}
	return canGoBack ? { kind: "back" } : { kind: "replace", destination: HOME_ROUTE };
}
