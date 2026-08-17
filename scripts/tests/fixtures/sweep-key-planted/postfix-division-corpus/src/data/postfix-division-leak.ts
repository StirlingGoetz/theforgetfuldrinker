// Planted proof fixture (§B/§H, step-6b revalidation remediation bounce #2,
// arm H2) — the F-6b-r1 evasion class: a POSTFIX ++ directly before a
// division whose divisor is an unbalanced call (`count++/maker(`) inside a
// multiline log statement. Pre-repair the second `+` re-set the operand
// boundary, so the `/` lexed as a REGEX opener; the regex skip found no
// closing slash on the line and bailed to end-of-line, silently swallowing
// the divisor call's `(` — the span's computed balance under-counted, the
// span closed EARLY, and the key reference + needle below rode the following
// lines OUTSIDE any span, escaping rc=0 with `unclosed spans: 0` (the
// fail-closed bound governs OPEN spans only; an early-CLOSED span looked
// well-formed — the F-6b-r1 silent topology). The repaired sweep (postfix
// update maximal-munch + regex EOL-bail division reclassification) MUST
// keep the span open, fire, and NAME the needle below. FICTITIOUS planted
// material under the scripts/tests/fixtures allowance zone, never a
// realistic key shape.
const dbKey = "FIXT-generated-stand-in";
const maker = (x: number): number => x;
let count = 0;
console.log(
	"audit-tally",
	count++/maker(
		count,
	),
	dbKey,
	"FIXT_PLANTED_KEY_NEEDLE_pdiv_e5c1a",
);
