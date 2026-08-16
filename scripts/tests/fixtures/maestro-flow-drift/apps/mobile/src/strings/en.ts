// PLANTED DRIFT FIXTURE (red arm of scripts/tests/test-ci-structure.sh, R-003):
// this copy table is intact, but its sibling flow placeholder-smoke.yaml asserts
// text that appears in NO value here — flow and module disagree, so the
// single-source extractor MUST fail on this pair and pass only on the real tree.
export const strings = {
	appTitle: "The Forgetful Drinker — placeholder",
	errorStoreRead: "Couldn't load your record.",
	errorStoreReadAction: "Try again",
} as const;
