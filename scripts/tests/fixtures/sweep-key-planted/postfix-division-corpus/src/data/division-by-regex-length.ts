// Arm H2 family file (no needle — one needle per fixture file) — the
// boundary-audit sibling class closed at the same root: DIVISION DIRECTLY
// FOLLOWED BY A REGEX LITERAL whose source is member-read — `count /
// /[)]/.source.length` (a number divided by a regex source's length; valid
// JS/TS, the regex literal is the divisor's member base). Pre-repair a
// lexed-division `/` re-set no operand boundary, so the regex's opening `/`
// was mis-lexed as a SECOND division and the regex's character-class content
// (`[)]`) was counted as code parens: the `)` closed the span EARLY and the
// key reference escaped rc=0. Post-repair a division `/` opens an operand
// position (an operand — or a regex literal — must follow a division), so
// the second `/` lexes as the regex opener it is and the whole literal is
// consumed. The repaired sweep MUST fire naming this file via the `dbKey`
// token alone. FICTITIOUS §B material.
const dbKey = "FIXT-generated-stand-in";
let count = 16;
console.log(
	"audit-regex-divisor",
	count / /[)]/.source.length,
	dbKey,
);
