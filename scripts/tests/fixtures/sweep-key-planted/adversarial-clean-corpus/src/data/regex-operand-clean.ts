// Adversarial CLEAN control (step-6b remediation arm I-clean) — the F-6b-1 a2
// evasion-class mirror: a keyword-position regex literal with a net-OPENING
// paren (`return /\(/…`) inside an otherwise clean multiline log statement.
// A lexer that treats that `/` as DIVISION keeps the span open past its real
// close and swallows the following key-named declaration into a FALSE
// multiline-span finding on a clean file (rc=1 — channel false-positive
// inflation, exactly the discipline arm D guards). The repaired sweep must
// close the span correctly: this corpus stays 0/0/0. FICTITIOUS §B material.
const counts = [1, 2];
console.log(
	"rounds",
	counts.map((c) => {
		if (c > 0) {
			return c;
		}
		return /\(/.test(labelOf("(")) ? 1 : 0;
	}),
);
const dbKey = "FIXT-adversarial-clean-stand-in";
void dbKey;

function labelOf(mark: string): string {
	return mark;
}
