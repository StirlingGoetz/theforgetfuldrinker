// ATDD Story 2.4 (M4 comment-shutter fixture, EC-4; sibling of the legal pair) —
// a strings module whose values match the sibling flow's REAL asserted values only.
// The sibling flow additionally carries full-line COMMENT lines that embed the
// literal assert token with values in NO key here (the bait). The extractor MUST
// PASS (anti-rot): whole-line comments are filtered before the assert scan, so the
// bait can never become an asserted value. Self-contained: runs without node_modules.
export const strings = {
	catalogPlaceholderBody: "Your pours will live here.",
	logActionLabel: "Log a pour",
	settingsActionLabel: "Settings",
} as const;
