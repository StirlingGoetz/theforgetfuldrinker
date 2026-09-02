type BadUnicodeCopyProps = {
	localizedLabel: string;
};

export function BadUnicodeCopy({ localizedLabel }: BadUnicodeCopyProps) {
	const nonLatinPart = "選択済み";
	const composedLabel = [localizedLabel, nonLatinPart].filter(Boolean).join(", ");

	return (
		<>
			<div>日本語の案内</div>
			<div accessibilityLabel={composedLabel} />
		</>
	);
}
