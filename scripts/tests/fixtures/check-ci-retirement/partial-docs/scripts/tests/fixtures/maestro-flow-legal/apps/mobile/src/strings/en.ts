// ATDD Story 2.4 (M4 legal-pair fixture; reworked per-string extractor, TD-6) — a strings
// module whose values ALL match the sibling flow's asserted values. The extractor MUST
// PASS on this pair: it is the anti-FALSE-RED proof of the new per-string logic (a clean,
// single-sourced pair must not be red-flagged). Self-contained: runs without node_modules.
export const strings = {
	catalogPlaceholderBody: "Your pours will live here.",
	logActionLabel: "Log a pour",
	settingsActionLabel: "Settings",
} as const;
