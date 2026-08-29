// ATDD Story 2.4 (M4 anti-truncation fixture; reworked per-string extractor, TD-6) — a
// module with 26 values. The sibling flow asserts ONLY the LAST (26th) value. The
// reworked extractor walks EVERY module value (the 2.2 head -20 is deleted), so the
// 26th resolves and the pair PASSES. Under 2.2's head -20 only the first 20 values were
// ever read, so the 26th was invisible and the check false-RED'd. This fixture pins the
// removed truncation defect dead (anti-rot). Self-contained: runs without node_modules.
export const strings = {
	trunc01: "Truncation sentinel 01",
	trunc02: "Truncation sentinel 02",
	trunc03: "Truncation sentinel 03",
	trunc04: "Truncation sentinel 04",
	trunc05: "Truncation sentinel 05",
	trunc06: "Truncation sentinel 06",
	trunc07: "Truncation sentinel 07",
	trunc08: "Truncation sentinel 08",
	trunc09: "Truncation sentinel 09",
	trunc10: "Truncation sentinel 10",
	trunc11: "Truncation sentinel 11",
	trunc12: "Truncation sentinel 12",
	trunc13: "Truncation sentinel 13",
	trunc14: "Truncation sentinel 14",
	trunc15: "Truncation sentinel 15",
	trunc16: "Truncation sentinel 16",
	trunc17: "Truncation sentinel 17",
	trunc18: "Truncation sentinel 18",
	trunc19: "Truncation sentinel 19",
	trunc20: "Truncation sentinel 20",
	trunc21: "Truncation sentinel 21",
	trunc22: "Truncation sentinel 22",
	trunc23: "Truncation sentinel 23",
	trunc24: "Truncation sentinel 24",
	trunc25: "Truncation sentinel 25",
	trunc26: "Truncation sentinel 26",
} as const;
