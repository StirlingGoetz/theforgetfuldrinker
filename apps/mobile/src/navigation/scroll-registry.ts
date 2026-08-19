// Story 2.4 (AC1 And; design §F) — the app-local scroll-to-top registry.
// Contract (pinned; S6 arms): home screens register a top-scroll callback on
// FOCUS and unregister on BLUR (the expo-router useFocusEffect channel); the
// BottomBar active-tab reselection (wasActive=true) resolves the REGISTERED
// callback of that tab and fires it — a press with wasActive=false navigates,
// never scrolls. R-007 ghost-scroll guard: a stale (unregistered) callback
// NEVER resolves (unregister ⇒ topScrollFor null); a pure focus re-attach
// (unregister + register) never fires a scroll — scroll INTENT is
// press-triggered while scroll STATE survives (AD-13); at most ONE live
// registration per tab at any time (a re-registration supersedes the old
// callback outright). Drill-ins register nothing (they own no home tab).
// Pinned as a MUTABLE OBJECT export (the S4 L2 arm wraps topScrollFor on the
// shared jest module instance) — a plain object, no class, no other module
// state beyond the registration Map. Node-pure (no expo/RN import).
export type HomeTabId = "catalog" | "palate";

/**
 * Registry keyed by tab id. Registration is NARROW (HomeTabId — the two home
 * tabs; drill-ins register nothing) and resolution is WIDE (string — the L2
 * consumer-spy contract types the resolution channel as string, and an unknown
 * key resolving to null is the safe behavior for a mistyped lookup; the pin
 * (S6) leaves the lookup's parameter untyped, so widening complies).
 */
const registrations = new Map<string, () => void>();

export const tabTopScrollRegistry = {
	/** Register (or supersede) the top-scroll callback of a home tab (focus attach). */
	registerTabTopScroll(tab: HomeTabId, scroll: () => void): void {
		registrations.set(tab, scroll);
	},
	/** Drop the registration (blur) — the stale callback never resolves afterwards. */
	unregisterTabTopScroll(tab: HomeTabId): void {
		registrations.delete(tab);
	},
	/** Resolve the live registration of a tab (null when unregistered / blurred / unknown). */
	topScrollFor(tab: string): (() => void) | null {
		return registrations.get(tab) ?? null;
	},
};
