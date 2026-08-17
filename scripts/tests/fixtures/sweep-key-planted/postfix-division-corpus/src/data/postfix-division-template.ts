// Arm H2 family file (no needle — one needle per fixture file): the F-6b-r1
// topology inside a template ${expression} (parens inside template
// ${expressions} DO extend the span, per the machine header). The divisor
// call's `(` after `count++/` must be counted or the span closes early and
// the key reference escapes. The repaired sweep MUST fire naming this file
// via the `dbKey` token alone. FICTITIOUS §B material.
const dbKey = "FIXT-generated-stand-in";
const fmt = (x: number): number => x;
let count = 0;
console.log(
	`tally ${count++/ fmt(
		count,
	)} done`,
	dbKey,
);
