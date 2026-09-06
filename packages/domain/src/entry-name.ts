export type EntryNameInput = Readonly<{
	typeLabel: string;
	fallbackTemplate: string;
	nameOverride?: string | null | undefined;
	distillery?: string | null | undefined;
	expression?: string | null | undefined;
}>;

function presentFact(value: string | null | undefined): string | undefined {
	const trimmed = value?.trim();
	return trimmed ? trimmed : undefined;
}

export function deriveEntryName(input: EntryNameInput): string {
	const nameOverride = presentFact(input.nameOverride);
	if (nameOverride) return nameOverride;

	const identity = [presentFact(input.distillery), presentFact(input.expression)].filter(
		(value): value is string => value !== undefined,
	);
	return identity.length > 0
		? identity.join(" ")
		: input.fallbackTemplate.replace("{type}", () => input.typeLabel);
}
