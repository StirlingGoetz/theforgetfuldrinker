export type EntryNameFallbackTemplate = `${string}{type}${string}`;

export type EntryNameInput = Readonly<{
	typeLabel: string;
	fallbackTemplate: EntryNameFallbackTemplate;
	nameOverride?: string | null | undefined;
	distillery?: string | null | undefined;
	expression?: string | null | undefined;
}>;

function presentFact(value: string | null | undefined): string | undefined {
	const trimmed = value?.trim();
	return trimmed ? trimmed : undefined;
}

/**
 * Story 6.2 (D2) additive identity-only export: the read-time identity
 * precedence WITHOUT the fallback arm — the trimmed override when present,
 * else the space-join of the trimmed present identity facts, else null. No
 * typeLabel requirement, no fallback template, no visible-language copy.
 * `deriveEntryName` consumes this single precedence owner (byte-identical
 * refactor) and the share payload composer composes the identity fill from
 * it — one identity composition serves every consumer, never a fork.
 */
export interface EntryIdentityFacts {
	nameOverride?: string | null | undefined;
	distillery?: string | null | undefined;
	expression?: string | null | undefined;
}

export function deriveEntryIdentity(facts: EntryIdentityFacts): string | null {
	const nameOverride = presentFact(facts.nameOverride);
	if (nameOverride) return nameOverride;

	const identity = [presentFact(facts.distillery), presentFact(facts.expression)].filter(
		(value): value is string => value !== undefined,
	);
	return identity.length > 0 ? identity.join(" ") : null;
}

export function deriveEntryName(input: EntryNameInput): string {
	if (input.typeLabel.trim().length === 0) {
		throw new TypeError("Entry name typeLabel must be non-empty");
	}
	if (input.fallbackTemplate.trim().length === 0 || !input.fallbackTemplate.includes("{type}")) {
		throw new TypeError('Entry name fallbackTemplate must contain "{type}"');
	}

	return deriveEntryIdentity(input) ?? input.fallbackTemplate.split("{type}").join(input.typeLabel);
}
