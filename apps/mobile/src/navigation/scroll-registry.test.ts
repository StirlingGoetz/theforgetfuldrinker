import assert from "node:assert/strict";
import { describe, test } from "node:test";

// ATDD Story 2.4 — AC1 And S6 scroll-to-top registry (test-design-story-2-4.md §F;
// Coverage Plan S6-registry-lifecycle). Risk R-007: a stale callback outliving its
// focus (unregister missed on blur) ⇒ the bottom bar scrolls an UNFOCUSED off-screen
// page (ghost-scroll). The registry is the app-local mechanism (mechanism DEV-final,
// surface pinned):
//   registerTabTopScroll(tab: "catalog" | "palate", scroll: () => void)
//   unregisterTabTopScroll(tab)
//   topScrollFor(tab): (() => void) | null
// Contract: home screens register on FOCUS / unregister on BLUR (the 2.1
// onTabPress(tab, wasActive) channel is the only consumer — a press with
// wasActive=true resolves the REGISTERED callback of that tab and fires it;
// wasActive=false on another tab navigates, never scrolls); drill-ins register
// nothing; a stale (unregistered) callback NEVER resolves; a pure focus re-attach
// never fires a scroll (only an explicit active-tab press does); at most ONE live
// registration per tab at any time.
// Exports pinned as a MUTABLE OBJECT (`tabTopScrollRegistry`) — the L2 S4 suite
// wraps `topScrollFor` on the shared jest module instance to count resolutions.
// RED at baseline: src/navigation/ absent — ERR_MODULE_NOT_FOUND names the module.

const load = () => import("./scroll-registry.ts");

function recordingScroll(name: string): { cb: () => void; count: () => number } {
	let n = 0;
	return {
		cb: () => {
			n += 1;
			// A callback that records itself is the test's only observable.
			void name;
		},
		count: () => n,
	};
}

// F076 (M4): the file's arms grouped under one module subject
// (suite-level failure label; interleaved harness defs ride inside the
// describe scope; assertions byte-preserved, nothing moved).
describe("scroll registry per-tab callbacks (S6)", () => {
	test("S6-register: topScrollFor resolves the registered callback of that tab only", async () => {
		const reg = (await load()).tabTopScrollRegistry;
		const catalog = recordingScroll("catalog");
		const palate = recordingScroll("palate");
		reg.registerTabTopScroll("catalog", catalog.cb);
		reg.registerTabTopScroll("palate", palate.cb);
		assert.equal(
			reg.topScrollFor("catalog"),
			catalog.cb,
			"topScrollFor('catalog') resolves the catalog registration",
		);
		assert.equal(
			reg.topScrollFor("palate"),
			palate.cb,
			"topScrollFor('palate') resolves the palate registration (no cross-tab bleed)",
		);
	});

	test("S6-unregister: after blur, topScrollFor(tab) ⇒ null — a stale callback NEVER resolves (R-007 ghost-scroll)", async () => {
		const reg = (await load()).tabTopScrollRegistry;
		const catalog = recordingScroll("catalog");
		reg.registerTabTopScroll("catalog", catalog.cb);
		reg.unregisterTabTopScroll("catalog");
		assert.equal(
			reg.topScrollFor("catalog"),
			null,
			"post-unregister resolution must be null (the stale callback never fires)",
		);
		assert.equal(catalog.count(), 0, "unregistering must not fire the callback");
	});

	test("S6-focus-cycle: a pure focus re-attach (unregister + register) never fires a scroll; only an explicit active-tab press does", async () => {
		const reg = (await load()).tabTopScrollRegistry;
		const catalog = recordingScroll("catalog");
		// focus 1 → register; blur → unregister; focus again → re-register (the focus cycle).
		reg.registerTabTopScroll("catalog", catalog.cb);
		reg.unregisterTabTopScroll("catalog");
		reg.registerTabTopScroll("catalog", catalog.cb);
		assert.equal(
			catalog.count(),
			0,
			"a pure focus cycle alone must never fire a registered scroll (AD-13: scroll state survives, scroll INTENT is press-triggered)",
		);
		assert.equal(
			reg.topScrollFor("catalog"),
			catalog.cb,
			"re-attach re-resolves the (re)registered callback",
		);
		// The explicit press: the consumer (BottomBar wasActive=true) resolves + fires.
		const resolved = reg.topScrollFor("catalog");
		resolved?.();
		assert.equal(
			catalog.count(),
			1,
			"exactly one explicit active-tab press ⇒ the callback fires exactly once",
		);
	});

	test("S6-one-per-tab: re-registering the same tab supersedes the old callback (exactly one live registration per tab)", async () => {
		const reg = (await load()).tabTopScrollRegistry;
		const stale = recordingScroll("catalog-stale");
		const current = recordingScroll("catalog-current");
		reg.registerTabTopScroll("catalog", stale.cb);
		reg.registerTabTopScroll("catalog", current.cb); // a duplicate registration (e.g. a re-focus without a blur)
		assert.equal(
			reg.topScrollFor("catalog"),
			current.cb,
			"at most ONE live registration per tab: the latest wins, the stale one is superseded",
		);
		const resolved = reg.topScrollFor("catalog");
		resolved?.();
		assert.equal(stale.count(), 0, "the superseded (stale) callback never fires");
		assert.equal(current.count(), 1, "only the current registration fires");
	});
});
