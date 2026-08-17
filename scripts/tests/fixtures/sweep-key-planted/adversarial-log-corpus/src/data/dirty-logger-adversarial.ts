// Planted proof fixture (§B/§H, step-6b remediation arm H) — the F-6b-1 a1
// evasion class: a keyword-position regex literal (`return /[)]/…`) inside a
// multiline log call. A lexer that treats that `/` as DIVISION closes the
// statement span EARLY and the key reference + needle ride the following
// lines OUTSIDE the span — a real leak passing rc=0. The repaired sweep
// (keyword-boundary closing set) MUST keep the span open, fire, and NAME the
// needle below. FICTITIOUS planted material under the scripts/tests/fixtures
// allowance zone, never a realistic key shape.
const dbKey = "FIXT-generated-stand-in";
const auditLines = ["x)", "y(", "z"];
console.log(
	"audit-start",
	auditLines.every((line) => {
		return /[)]/.test(line);
	}),
	dbKey,
	"FIXT_PLANTED_KEY_NEEDLE_adv_e1a0c",
);
