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

export function deriveEntryName(input: EntryNameInput): string {
	if (input.typeLabel.trim().length === 0) {
		throw new TypeError("Entry name typeLabel must be non-empty");
	}
	if (input.fallbackTemplate.trim().length === 0 || !input.fallbackTemplate.includes("{type}")) {
		throw new TypeError('Entry name fallbackTemplate must contain "{type}"');
	}

	const nameOverride = presentFact(input.nameOverride);
	if (nameOverride) return nameOverride;

	const identity = [presentFact(input.distillery), presentFact(input.expression)].filter(
		(value): value is string => value !== undefined,
	);
	return identity.length > 0
		? identity.join(" ")
		: input.fallbackTemplate.split("{type}").join(input.typeLabel);
}
