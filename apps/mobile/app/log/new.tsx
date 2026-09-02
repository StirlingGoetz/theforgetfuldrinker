import { colors, spacing } from "@forgetfuldrinker/design-tokens";
import { ChipGroup, DrillInHeader, SectionLabel } from "@forgetfuldrinker/ui-native";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, ScrollView, StyleSheet, View } from "react-native";

import { getOriginOptionsForType } from "../../src/data/origin-options.ts";
import { strings } from "../../src/strings/en.ts";

const PRIMARY_TYPES = [
	{ id: "scotch", label: strings.logTypeScotch },
	{ id: "bourbon", label: strings.logTypeBourbon },
	{ id: "rye", label: strings.logTypeRye },
	{ id: "rum", label: strings.logTypeRum },
	{ id: "irish", label: strings.logTypeIrish },
	{ id: "other", label: strings.logTypeOtherExpanded },
] as const;

const EXPANDED_TYPES = [
	{ id: "american_single_malt", label: strings.logTypeAmericanSingleMalt },
	{ id: "japanese", label: strings.logTypeJapanese },
	{ id: "canadian", label: strings.logTypeCanadian },
	{ id: "world_whisky", label: strings.logTypeWorldWhisky },
] as const;

function originId(label: string): string {
	return label
		.toLowerCase()
		.replaceAll(/[^a-z0-9]+/g, "-")
		.replaceAll(/(^-|-$)/g, "");
}

interface LogFlowDependencyState {
	distilleryFilterKey: string | null;
}

interface LogNewScreenProps {
	onDependencyStateChange?: (state: LogFlowDependencyState) => void;
}

export default function LogNewScreen({ onDependencyStateChange }: LogNewScreenProps = {}) {
	const [selectedType, setSelectedType] = useState<string | null>(null);
	const [selectedOrigin, setSelectedOrigin] = useState<string[]>([]);
	const [distilleryFilterKey, setDistilleryFilterKey] = useState<string | null>(null);
	const [typesExpanded, setTypesExpanded] = useState(false);
	const dependencyObserver = useRef(onDependencyStateChange);
	const originOptions = selectedType
		? getOriginOptionsForType(selectedType).map((label) => ({ id: originId(label), label }))
		: [];
	const primaryTypeOptions = PRIMARY_TYPES.map((option) =>
		option.id === "other" ? { ...option, expanded: typesExpanded } : option,
	);

	useEffect(() => {
		dependencyObserver.current = onDependencyStateChange;
	}, [onDependencyStateChange]);

	useEffect(() => {
		dependencyObserver.current?.({ distilleryFilterKey });
	}, [distilleryFilterKey]);

	const updateType = (nextValues: string[]) => {
		const nextType = nextValues[0] ?? null;
		const resetDependencies = selectedType !== null && selectedType !== nextType;
		setSelectedType(nextType);
		setSelectedOrigin([]);
		setDistilleryFilterKey(nextType);
		if (nextType === "other") setTypesExpanded(true);
		if (nextType === null) setTypesExpanded(false);
		if (resetDependencies) {
			AccessibilityInfo.announceForAccessibility(strings.logTypeDependentResetAnnouncement);
		}
	};

	return (
		<View testID="log-flow-scaffold" className="flex-1 bg-bg-base" style={styles.root}>
			<DrillInHeader
				exit={{
					kind: "back",
					accessibilityLabel: strings.backActionLabel,
					onPress: () => router.back(),
				}}
				title={strings.logActionLabel}
			/>
			<ScrollView
				testID="log-flow-scroll"
				style={styles.scroll}
				contentContainerStyle={styles.content}
			>
				<View style={styles.section}>
					<SectionLabel label={strings.logTypeLabel} testID="log-flow-type-label" />
					<ChipGroup
						mode="single-select"
						options={
							typesExpanded ? [...primaryTypeOptions, ...EXPANDED_TYPES] : primaryTypeOptions
						}
						selectedValues={selectedType ? [selectedType] : []}
						onSelectionChange={updateType}
						accessibilityLabel={strings.logTypeLabel}
						testID="log-flow-type-chips"
					/>
				</View>

				<View
					testID="log-flow-origin-section"
					style={[styles.section, selectedType === null && styles.disabledSection]}
				>
					<SectionLabel label={strings.logOriginLabel} testID="log-flow-origin-label" />
					<ChipGroup
						mode="adaptive-single-select"
						options={originOptions}
						selectedValues={selectedOrigin}
						onSelectionChange={setSelectedOrigin}
						disabled={selectedType === null}
						accessibilityLabel={strings.logOriginLabel}
						testID="log-flow-origin-chips"
					/>
				</View>
			</ScrollView>
		</View>
	);
}

const styles = StyleSheet.create({
	root: {
		backgroundColor: colors.bgBase,
	},
	scroll: {
		flex: 1,
	},
	content: {
		padding: spacing["space-lg"],
		gap: spacing["space-xl"],
	},
	section: {
		gap: spacing["space-sm"],
	},
	disabledSection: {
		opacity: 0.5,
	},
});
