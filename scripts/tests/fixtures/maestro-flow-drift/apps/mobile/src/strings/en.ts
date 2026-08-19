// ATDD Story 2.4 (M4 planted drift fixture; RE-POINTED to the reworked per-string
// extractor, TD-6 / 2.2 handoff BH-13/EC-5) — a flow-shaped mirror of the real shell
// flow: its asserted values are MOSTLY sourced from this module, but EXACTLY ONE asserted
// value ("Zephyr drift loom calculist never shipped") appears in NO key here. The
// per-string extractor MUST BITE and name that one drifted value in full. (Under the old
// 2.2 "any module value appearing in the flow" logic this pair would have PASSED, because
// the coincidentally-matching values hid the one drift — the per-string rework is precisely
// what turns the single drifted value into the failure, R-001's false-green half.)
export const strings = {
	catalogPlaceholderBody: "Your pours will live here.",
	logActionLabel: "Log a pour",
	settingsActionLabel: "Settings",
} as const;
