// Planted proof fixture (§B/§H, step-6b remediation arm K) — the F-6b-2
// naming-evasion class: the sweep FIRES on this multiline log statement (real
// KEY_RE hit: `dbKey` rides span line 9), but the needle sits on span line
// 10 — BEYOND the legacy 6-line evidence window. The repaired sweep MUST
// treat needle-hit lines as first-class evidence: the offender line names the
// needle itself (span-window elision may only elide non-hit lines). Without
// that, a fired needle on a deep span line prints nothing matchable and the
// companion's NAMED-fire contract is shape-dependent. FICTITIOUS §B material.
const dbKey = "FIXT-generated-stand-in";
void dbKey;
console.log(
	"pad-01", "pad-02",
	"pad-03", "pad-04",
	"pad-05", "pad-06",
	"pad-07", "pad-08",
	"pad-09", "pad-10",
	"pad-11", "pad-12",
	"sync-sentinel",
	dbKey,
	"FIXT_PLANTED_KEY_NEEDLE_deep_a11ce",
);
