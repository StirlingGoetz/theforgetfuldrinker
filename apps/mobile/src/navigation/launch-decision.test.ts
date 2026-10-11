import assert from "node:assert/strict";
import { describe, test } from "node:test";

// ATDD Story 2.4 — AC2 B1 launch-decision table (test-design-story-2-4.md §D + TD-2;
// Coverage Plan B1-table-1st-ever/-resume/-catalog/-order).
// L1 pure-logic (node --test, colocated; node-pure module — imports NOTHING
// expo/RN, §A invariant). THE pinned contract:
//   first-ever (no marker)                    → { destination "/log/new",        branch "firstEver" }
//   marker + draft singleton (id=1, non-empty) → { destination "/log/new",        branch "draftResume" }
//   otherwise                                  → { destination "/(tabs)/catalog", branch "catalog" }
//   marker ABSENT + draft present (ORDER edge) → branch "firstEver" (table order is the contract)
// TD-2 collapse trap: first-ever and draft-resume share the /log/new destination BY
// DESIGN — the `branch` field is the discriminator (a contract addition, design §D);
// a DEV collapse into one code path fails on BRANCH identity, destination-only arms
// could not catch it.
// RED at baseline 8f218cb: src/navigation/ absent — each test fails with
// ERR_MODULE_NOT_FOUND naming ./launch-decision.ts (module-absent red, never a
// config crash; the row context survives in the test name).

const load = () => import("./launch-decision.ts");

// F075 (M4): the file's arms grouped under one module subject
// (suite-level failure label; interleaved harness defs ride inside the
// describe scope; assertions byte-preserved, nothing moved).
describe("launch decision-table arms (B1)", () => {
	test("B1-table-1st-ever: first-ever (no marker, no draft) → /log/new, branch firstEver (FR-1)", async () => {
		const { decideLaunchRoute } = await load();
		const r = decideLaunchRoute({ firstOpen: true, draftPresent: false });
		assert.equal(
			r.destination,
			"/log/new",
			"first-ever open routes directly to the log flow (FR-1)",
		);
		assert.equal(r.branch, "firstEver", "branch discriminator must be 'firstEver' (TD-2)");
	});

	test("B1-table-resume: marker + draft → /log/new resume, branch draftResume; DISTINCT from first-ever (TD-2)", async () => {
		const { decideLaunchRoute } = await load();
		const resume = decideLaunchRoute({ firstOpen: false, draftPresent: true });
		const firstEver = decideLaunchRoute({ firstOpen: true, draftPresent: false });
		assert.equal(resume.destination, "/log/new", "a persisted draft resumes the log flow (FR-18)");
		assert.equal(resume.branch, "draftResume", "branch discriminator must be 'draftResume' (TD-2)");
		assert.notDeepEqual(
			resume,
			firstEver,
			"RESUME row must not be structurally identical to FIRST-EVER (TD-2 collapse trap: shared destination, distinct branch)",
		);
	});

	test("B1-table-catalog: neither marker-absent-draft nor draft → /(tabs)/catalog, branch catalog", async () => {
		const { decideLaunchRoute } = await load();
		const r = decideLaunchRoute({ firstOpen: false, draftPresent: false });
		assert.equal(r.destination, "/(tabs)/catalog", "otherwise lands on the catalog state");
		assert.equal(r.branch, "catalog", "branch discriminator must be 'catalog' (TD-2)");
	});

	test("B1-table-order: marker ABSENT + draft present → firstEver wins (pinned table ORDER)", async () => {
		const { decideLaunchRoute } = await load();
		const r = decideLaunchRoute({ firstOpen: true, draftPresent: true });
		// First-ever evaluation comes FIRST in the table: an orphan draft on a first-ever
		// open does not flip the branch (an orphan draft without the marker is first-ever
		// — the crash-acceptance semantics of spec D-24-1 make this reachable).
		assert.equal(
			r.branch,
			"firstEver",
			"table order pinned: first-ever beats a draft with no marker",
		);
		assert.equal(
			r.destination,
			"/log/new",
			"first-ever destination stays /log/new regardless of the orphan draft",
		);
	});
});
