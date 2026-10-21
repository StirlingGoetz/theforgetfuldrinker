import assert from "node:assert/strict";
import { describe, test } from "node:test";

// FR-10 / FR-18 bugfix — the cancel-exit decision arms. The Log-a-pour flow is
// the navigation ROOT on a first-ever open and on a draft resume, where the old
// unconditional `router.back()` produced expo-router's unhandled "GO_BACK"
// warning and left the user with no exit. L1 pure-logic (node --test; the module
// imports NOTHING expo/RN — the launch-decision precedent).

const load = () => import("./exit-destination.ts");

describe("log-flow cancel-exit decision (FR-10 / FR-18)", () => {
	test("history present → back (the doorway exit is unchanged)", async () => {
		const { decideExitAction } = await load();
		assert.deepEqual(decideExitAction(true), { kind: "back" });
	});

	test("no history (the flow IS the launch surface) → replace the root with the home Catalog surface", async () => {
		const { decideExitAction, HOME_ROUTE } = await load();
		assert.equal(HOME_ROUTE, "/(tabs)/catalog");
		assert.deepEqual(decideExitAction(false), {
			kind: "replace",
			destination: "/(tabs)/catalog",
		});
	});

	test("the fallback destination IS the launch table's non-resume destination (no forked route literal)", async () => {
		const { HOME_ROUTE } = await load();
		const { decideLaunchRoute } = await import("./launch-decision.ts");
		assert.equal(
			HOME_ROUTE,
			decideLaunchRoute({ firstOpen: false, draftPresent: false }).destination,
		);
	});

	test("the two arms are distinct — a collapsed implementation fails the root arm", async () => {
		const { decideExitAction } = await load();
		assert.notDeepEqual(decideExitAction(true), decideExitAction(false));
	});

	test("malformed input fails closed instead of guessing an arm", async () => {
		const { decideExitAction } = await load();
		const malformed = [undefined, null, 1, "true", {}] as unknown as boolean[];
		for (const value of malformed) {
			assert.throws(() => decideExitAction(value), TypeError);
		}
	});
});
