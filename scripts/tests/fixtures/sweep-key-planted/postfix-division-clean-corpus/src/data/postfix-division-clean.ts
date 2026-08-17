// Adversarial CLEAN control (step-6b revalidation remediation bounce #2, arm
// I2-clean) — the F-6b-r1 class mirror WITHOUT key material on any channel:
// the same postfix ++/-- + division, template-${expression} division, and
// division-by-regex-literal shapes inside multiline log statements, plus
// adjacency traps pairing completed division-carrying statements with
// key-named declarations around them. Guards the fix against OVER-ROTATION
// in both directions: the division family must keep correct span bounds (no
// phantom early/late close), and regex literals after operand positions
// (`=`, `(`, `?`, `+`) must STILL be consumed as regexes (their class/paren
// content must never count as code parens — a regression there prints a
// fail-closed or phantom-span red on this clean file). This corpus MUST
// stay 0/0/0 with unclosed-spans 0. FICTITIOUS §B material.
const maker = (x: number): number => x;
let count = 0;

// Forward adjacency: one completed multiline log statement carrying the full
// division family, then a key-named declaration OUTSIDE its span.
console.log(
	"audit-tally",
	count++/maker(
		count,
	),
	count--/maker(
		count,
	),
	`tally ${count++/ maker(
		count,
	)} done`,
	count / /[)]/.source.length,
);
const dbKey = "FIXT-clean-stand-in";
void dbKey;

// Reverse adjacency: key-named declaration first, completed statement second.
const pragmaKey = "FIXT-clean-stand-in";
void pragmaKey;
console.log("audit-again", count++/maker(count));

// Operand-position regex literals INSIDE a channel statement must stay
// CONSUMED (never paren-counted): after `,`, `(`, `?`, and binary `+` a `/`
// opens a regex in valid JS. A lex slip that counted regex paren content as
// code parens would shift this span's balance across its real close and
// swallow the following key-named line into a FALSE multiline finding —
// this corpus red-lights that regression class the moment it lands.
console.log(
	"regex-operands",
	/[)]/.source.length,
	(/[(]/.source.length),
	count > 0 ? /[)]/.source.length : 0,
	count + /[)]/.source.length,
);
const secureKey = "FIXT-clean-stand-in";
void secureKey;

export function labelOf(mark: string): string {
	return mark;
}
