// Clean control fixture — deliberately data-layer-shaped: key-ish identifiers
// appear on NON-channel lines only. The sweep's three channels must NOT fire
// here (counters stay 0/0) or the channel regexes are inflated and the sweep is
// untrustworthy as a zero-finding gate (guard against false-positive inflation).
//
// Step-6a hardening: adjacency traps added for the span-scoped upgrade. Every
// trap pairs a REAL key-named identifier (genuine KEY_RE matches — a trap with
// a weak identifier would prove nothing) with channel statements in positions
// that must NOT co-flag: completed statements, string/comment paren bait, and
// non-channel multi-line shapes.
const journalIds = ["0001_init", "0002_meta"] as const;

export const metaTableKeyField = "key";

export function isMetaKey(candidate: string): boolean {
	return typeof candidate === "string" && candidate.length > 0;
}

export function orderedWorkList(ids: string[]): string[] {
	return [...journalIds, ...ids];
}

// Trap class 1 (forward adjacency): a COMPLETED log statement immediately
// before a key-named declaration — the statement closed on its own line, so
// the span is length 1 and the key line is outside it.
console.log("store boot complete (clean-control marker)");
const dbKey = "FIXT-clean-stand-in";
void dbKey;

// Trap class 2 (reverse adjacency): a key-named declaration immediately before
// a completed log statement — nothing open, nothing to bridge.
const pragmaKey = "FIXT-clean-stand-in";
void pragmaKey;
console.log("second completed statement");

// Trap class 3 (string-paren bait): parens inside a string literal must not
// extend the span into the following key-named line.
console.log("a statement with (balanced parens) inside a string literal");
const cipherKey = "FIXT-clean-stand-in";
void cipherKey;

// Trap class 4 (comment-paren bait): an unbalanced paren inside a trailing
// comment must not extend the span into the following key-named line.
console.log("statement done"); // trailing comment with an ( unbalanced parenthesis
const storeKey = "FIXT-clean-stand-in";
void storeKey;

// Trap class 5 (non-channel multi-line shape): a key-named identifier inside a
// multi-line statement on NO channel — the span machinery must not invent a
// channel where none exists.
export function serializeMetaShape(dbKey: string): string {
	return JSON.stringify(
		{ dbKey },
		null,
		2,
	);
}
