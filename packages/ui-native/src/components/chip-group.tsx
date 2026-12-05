import { colors, platformConstants, spacing, typeScale } from "@forgetfuldrinker/design-tokens";
import { useEffect, useRef } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

export const CHIP_GROUP_MODES = [
	"single-select",
	"adaptive-single-select",
	"multi-select",
	"read",
	"edit",
] as const;

export type ChipGroupMode = (typeof CHIP_GROUP_MODES)[number];

export type ChipGroupSelectionMode = Exclude<ChipGroupMode, "read" | "edit">;

export interface ChipGroupOption {
	id: string;
	label: string;
	expanded?: boolean;
}

interface ChipGroupCommonProps {
	options: readonly ChipGroupOption[];
	selectedValues: readonly string[];
	disabled?: boolean;
	accessibilityLabel?: string;
	testID?: string;
}

export type ChipGroupProps = ChipGroupCommonProps &
	(
		| {
				mode: "read";
				accessibilityLabel: string;
				onSelectionChange?: never;
				selectionMode?: never;
				adaptiveKey?: never;
				onResetAnnouncement?: never;
		  }
		| {
				mode: ChipGroupSelectionMode;
				onSelectionChange: (values: string[]) => void;
				selectionMode?: never;
				adaptiveKey?: never;
				onResetAnnouncement?: never;
		  }
		| {
				mode: "edit";
				onSelectionChange: (values: string[]) => void;
				selectionMode?: Exclude<ChipGroupSelectionMode, "adaptive-single-select">;
				adaptiveKey?: never;
				onResetAnnouncement?: never;
		  }
		| {
				mode: "edit";
				onSelectionChange: (values: string[]) => void;
				selectionMode: "adaptive-single-select";
				adaptiveKey: string;
				onResetAnnouncement: () => void;
		  }
	);

export function resolveChipTapTarget(platform: "ios" | "android"): number {
	return platform === "ios" ? platformConstants.tapTarget.minPt : platformConstants.tapTarget.minDp;
}

const tapTargetMin = resolveChipTapTarget(Platform.OS === "ios" ? "ios" : "android");

/**
 * Deterministic press-phase style seam. RNTL's user-event API exposes a complete press,
 * but not the transient press-in/press-out phases needed to observe this visual state.
 */
export function resolveChipStyle({
	selected,
	pressed,
	disabled,
}: {
	selected: boolean;
	pressed: boolean;
	disabled: boolean;
}) {
	return [
		styles.chip,
		selected ? styles.selectedChip : styles.defaultChip,
		pressed && styles.pressedChip,
		disabled && styles.disabledChip,
	];
}

function nextSelection(
	mode: ChipGroupSelectionMode,
	selectedValues: readonly string[],
	id: string,
): string[] {
	const selected = selectedValues.includes(id);
	if (mode === "multi-select") {
		return selected ? selectedValues.filter((value) => value !== id) : [...selectedValues, id];
	}
	return selected ? [] : [id];
}

export function ChipGroup({
	mode,
	options,
	selectedValues,
	onSelectionChange,
	disabled = false,
	accessibilityLabel,
	testID = "chip-group",
	selectionMode = "single-select",
	adaptiveKey,
	onResetAnnouncement,
}: ChipGroupProps) {
	const previousAdaptiveKey = useRef(adaptiveKey);
	const interactiveMode = mode === "edit" ? selectionMode : mode;
	if (mode === "edit" && interactiveMode === "adaptive-single-select") {
		if (adaptiveKey === undefined) {
			throw new Error("adaptive edit requires adaptiveKey");
		}
		if (onResetAnnouncement === undefined) {
			throw new Error("adaptive edit requires onResetAnnouncement");
		}
	}
	if (
		interactiveMode !== "multi-select" &&
		interactiveMode !== "read" &&
		selectedValues.length > 1
	) {
		throw new Error(`${interactiveMode} accepts at most one selected value`);
	}

	useEffect(() => {
		if (mode !== "edit" || interactiveMode !== "adaptive-single-select") return;
		if (previousAdaptiveKey.current === adaptiveKey) return;
		previousAdaptiveKey.current = adaptiveKey;
		const optionIds = new Set(options.map(({ id }) => id));
		if (selectedValues.some((value) => !optionIds.has(value))) {
			onSelectionChange?.([]);
			onResetAnnouncement?.();
		}
	}, [
		adaptiveKey,
		interactiveMode,
		mode,
		onResetAnnouncement,
		onSelectionChange,
		options,
		selectedValues,
	]);

	if (mode === "read") {
		const selected = new Set(selectedValues);
		const recordedOptions = options.filter(({ id }) => selected.has(id));
		const recordedLabels = recordedOptions.map(({ label }) => label).join(", ");
		const groupedAccessibilityLabel = accessibilityLabel.concat(
			recordedLabels ? `: ${recordedLabels}` : "",
		);
		return (
			<View
				accessible
				accessibilityLabel={groupedAccessibilityLabel}
				accessibilityRole="list"
				testID={testID}
				style={styles.group}
			>
				{recordedOptions.map((option) => (
					<View
						accessible={false}
						importantForAccessibility={
							Platform.OS === "android" ? "no-hide-descendants" : undefined
						}
						key={option.id}
						testID={`chip-read-${option.id}`}
						style={[styles.chip, styles.readChip]}
					>
						<Text style={styles.readLabel}>{option.label}</Text>
					</View>
				))}
			</View>
		);
	}

	const groupDisabled = disabled || onSelectionChange === undefined;
	return (
		<View
			accessible={groupDisabled && options.length === 0}
			accessibilityRole={groupDisabled && options.length === 0 ? "button" : undefined}
			testID={testID}
			accessibilityLabel={accessibilityLabel}
			accessibilityState={{ disabled: groupDisabled }}
			style={styles.group}
		>
			{options.map((option) => {
				const selected = selectedValues.includes(option.id);
				return (
					<Pressable
						key={option.id}
						accessibilityRole="button"
						accessibilityLabel={option.label}
						accessibilityState={{
							selected,
							disabled: groupDisabled,
							expanded: option.expanded,
						}}
						disabled={groupDisabled}
						onPress={() =>
							onSelectionChange?.(
								nextSelection(interactiveMode as ChipGroupSelectionMode, selectedValues, option.id),
							)
						}
						style={({ pressed }) =>
							resolveChipStyle({ selected, pressed, disabled: groupDisabled })
						}
					>
						<Text
							style={[
								styles.label,
								selected && styles.selectedLabel,
								groupDisabled && styles.disabledLabel,
							]}
						>
							{option.label}
						</Text>
						{selected ? (
							<Text
								testID={`chip-checkmark-${option.id}`}
								style={[styles.checkmark, groupDisabled && styles.disabledCheckmark]}
							>
								✓
							</Text>
						) : null}
					</Pressable>
				);
			})}
		</View>
	);
}

const styles = StyleSheet.create({
	group: {
		flexDirection: "row",
		flexWrap: "wrap",
		gap: spacing["space-xs"],
	},
	chip: {
		minWidth: tapTargetMin,
		minHeight: tapTargetMin,
		fontSize: typeScale["text-md"],
		paddingHorizontal: spacing["space-md"],
		paddingVertical: spacing["space-xs"],
		borderRadius: spacing["space-lg"],
		borderWidth: StyleSheet.hairlineWidth,
		alignItems: "center",
		justifyContent: "center",
		flexDirection: "row",
		gap: spacing["space-2xs"],
	},
	defaultChip: {
		backgroundColor: colors.bgBase,
		borderColor: colors.trackDim,
	},
	selectedChip: {
		backgroundColor: colors.accent,
		borderColor: colors.accent,
	},
	pressedChip: {
		backgroundColor: colors.accentPress,
	},
	disabledChip: {
		backgroundColor: colors.bgSurface,
		borderColor: colors.borderHairline,
	},
	label: {
		fontSize: typeScale["text-md"],
		fontWeight: "500",
		color: colors.textPrimary,
	},
	selectedLabel: {
		color: colors.onAccent,
	},
	disabledLabel: {
		color: colors.textDisabled,
	},
	checkmark: {
		fontSize: typeScale["text-md"],
		fontWeight: "600",
		color: colors.onAccent,
	},
	disabledCheckmark: {
		color: colors.textPrimary,
	},
	readChip: {
		backgroundColor: colors.bgRaised,
		borderColor: colors.borderHairline,
	},
	readLabel: {
		fontSize: typeScale["text-md"],
		fontWeight: "500",
		color: colors.textPrimary,
	},
});
