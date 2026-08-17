// Arm H2 family file (no needle — the needle-uniqueness guard confines each
// needle to exactly one fixture file): the POSTFIX -- variant of the F-6b-r1
// division-bail topology (`count--/maker(`). The repaired sweep MUST fire
// here too, naming this file and its span via the `dbKey` token alone.
// FICTITIOUS §B material.
const dbKey = "FIXT-generated-stand-in";
const maker = (x: number): number => x;
let count = 8;
console.log(
	"audit-decrement",
	count--/maker(
		count,
	),
	dbKey,
);
