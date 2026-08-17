// Clean control fixture — deliberately data-layer-shaped: key-ish identifiers
// appear on NON-channel lines only. The sweep's three channels must NOT fire
// here (counters stay 0/0) or the channel regexes are inflated and the sweep is
// untrustworthy as a zero-finding gate (guard against false-positive inflation).
const journalIds = ["0001_init", "0002_meta"] as const;

export const metaTableKeyField = "key";

export function isMetaKey(candidate: string): boolean {
	return typeof candidate === "string" && candidate.length > 0;
}

export function orderedWorkList(ids: string[]): string[] {
	return [...journalIds, ...ids];
}
