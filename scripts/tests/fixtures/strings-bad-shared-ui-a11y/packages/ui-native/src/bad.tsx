type BadSharedAccessibilityCopyProps = {
	localizedLabel: string;
};

export function BadSharedAccessibilityCopy({ localizedLabel }: BadSharedAccessibilityCopyProps) {
	const standaloneAccessibilityLabel = "grouped inventory";
	const compositionPart = "recorded selections";
	const composedAccessibilityLabel = [localizedLabel, compositionPart]
		.filter(Boolean)
		.join(", ");

	return (
		<>
			<div accessibilityLabel={standaloneAccessibilityLabel} />
			<div accessibilityLabel={composedAccessibilityLabel} />
			<div accessibilityLabel={localizedLabel} />
		</>
	);
}
