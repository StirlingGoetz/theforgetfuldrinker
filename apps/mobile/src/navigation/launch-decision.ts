// Story 2.4 (AC2; TD-2) — the pure launch-decision table (node-testable; NO
// expo/RN import — the L1 lane invariant, design §A). THE contract (pinned;
// B1 table arms):
//   | Condition (evaluated in order)             | destination        | branch        |
//   | first-ever open (no first-open marker)     | /log/new           | firstEver     |
//   | marker set + non-empty draft singleton     | /log/new           | draftResume   |
//   | otherwise                                  | /(tabs)/catalog   | catalog       |
// TD-2 collapse trap: first-ever and draft-resume share the /log/new
// destination BY DESIGN — the `branch` field is the contract discriminator.
// The table ORDER is pinned (first-ever beats an orphan draft: D-24-1's
// crash-acceptance semantics make the marker-absent-with-draft row reachable,
// and that row is a first-ever open).
export type LaunchBranch = "firstEver" | "draftResume" | "catalog";

export interface LaunchDecisionInput {
	/** true when the device-local first-open marker is ABSENT (a first-ever open). */
	firstOpen: boolean;
	/** true when a non-empty draft singleton row exists (the D-24-3 read seam). */
	draftPresent: boolean;
}

export interface LaunchDecision {
	/** The route the shell launches to (the boot composition router.replaces it). */
	destination: string;
	/** The contract discriminator (TD-2) — a destination-only result could not tell the branches apart. */
	branch: LaunchBranch;
}

export function decideLaunchRoute(input: LaunchDecisionInput): LaunchDecision {
	if (input.firstOpen) {
		return { destination: "/log/new", branch: "firstEver" };
	}
	if (input.draftPresent) {
		return { destination: "/log/new", branch: "draftResume" };
	}
	return { destination: "/(tabs)/catalog", branch: "catalog" };
}
