// Platform constants (UX-DR3): the ONLY sanctioned raw dp/pt values in the
// codebase — tap targets 44pt/48dp (WCAG platform minimums), 56dp chrome,
// 360/480dp breakpoints, plus typographic tracking for the single DS rule that
// is a raw pt by nature (section-label "tracking wide"). Components reference
// these identifiers; raw literals elsewhere are token-only-gate violations.
export const platformConstants = {
	tapTarget: {
		/** iOS minimum tap target (pt). */
		minPt: 44,
		/** Android minimum tap target (dp). */
		minDp: 48,
	},
	/** Pinned chrome height (global-header, drill-in-header, action-bar). */
	chromeHeightDp: 56,
	breakpoint: {
		compactDp: 360,
		expandedDp: 480,
	},
	typography: {
		/** Wide tracking for caps labels (DS: section-label "tracking wide"). */
		trackingWidePt: 1,
	},
} as const;
