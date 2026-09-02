import { colors, spacing } from "@forgetfuldrinker/design-tokens";
import { ChipGroup, DrillInHeader, SectionLabel } from "@forgetfuldrinker/ui-native";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { getDistilleriesForType } from "../../src/data/distillery-options.ts";
import { readOwnDistilleryNames } from "../../src/data/entry-distillery-read.ts";
import { getOriginOptionsForType } from "../../src/data/origin-options.ts";
import { createStoreQuery } from "../../src/data/runtime-access.ts";
import { DistilleryPicker } from "../../src/log/distillery-picker.tsx";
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
	// Story 3.2 picker state (supersedes the renderless seam as the picker contract;
	// the seam is retained unchanged as the Story 3.1 dependency-observer surface).
	const [ownDistilleries, setOwnDistilleries] = useState<readonly string[]>([]);
	const [pickerOpen, setPickerOpen] = useState(false);
	const [selectedDistillery, setSelectedDistillery] = useState<string | null>(null);
	const [distilleryFilterText, setDistilleryFilterText] = useState("");
	const [otherActive, setOtherActive] = useState(false);
	const [otherText, setOtherText] = useState("");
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

	// Story 3.2 own-record pins: ONE read on mount through the narrow seam over the
	// single long-lived connection (never Drizzle from a screen). A rejected seam
	// (store not booted — the pre-store render shape) resolves to zero pins, matching
	// the 2.4 not-found ownership pattern; pinning is additive, never a gate.
	useEffect(() => {
		let cancelled = false;
		void readOwnDistilleryNames(createStoreQuery()).then(
			(names) => {
				if (!cancelled) setOwnDistilleries(names);
			},
			() => {
				if (!cancelled) setOwnDistilleries([]);
			},
		);
		return () => {
			cancelled = true;
		};
	}, []);

	// Type cascade owns the picker reset (re-key AND deselect, visible and immediate):
	// selection, Other text/path, narrowing text, and the open sheet all clear in the
	// same transition as Origin, keying off the SAME type state so no stale corpus,
	// filter, or selection can survive a re-key (F-7-5/F-7-9 contract retained).
	const resetDistilleryPicker = () => {
		setPickerOpen(false);
		setSelectedDistillery(null);
		setDistilleryFilterText("");
		setOtherActive(false);
		setOtherText("");
	};

	const updateType = (nextValues: string[]) => {
		const nextType = nextValues[0] ?? null;
		const resetDependencies = selectedType !== null && selectedType !== nextType;
		setSelectedType(nextType);
		setSelectedOrigin([]);
		setDistilleryFilterKey(nextType);
		if (selectedType !== nextType) resetDistilleryPicker();
		if (nextType === "other") setTypesExpanded(true);
		if (nextType === null) setTypesExpanded(false);
		if (resetDependencies) {
			AccessibilityInfo.announceForAccessibility(strings.logTypeDependentResetAnnouncement);
		}
	};

	const distilleryFieldText = otherActive ? otherText : (selectedDistillery ?? "");
	// Remediation wave 1 (A11Y-3.2-01/CR-3.2-03): the field's SR label conveys the
	// CURRENT selection through the 3.1 chip-group read-mode <base>: <value> concat
	// convention — never hidden behind an unchanging label.
	const distilleryFieldLabel = strings.logDistilleryFieldLabel.concat(
		distilleryFieldText === "" ? "" : `: ${distilleryFieldText}`,
	);
	// Remediation wave 1 (A11Y-3.2-04 static arm): opening the sheet announces its
	// presence through the house announcement channel (same pattern as the 3.1
	// type-dependent reset); the re-rendered field stays the focus-return target
	// after one-tap dismiss (physical assistive-tech focus retention is the
	// device-verified remainder of the Story-owned debug-APK a11y pass).
	const toggleDistilleryPicker = () => {
		if (!pickerOpen) {
			AccessibilityInfo.announceForAccessibility(strings.logDistillerySheetOpenedAnnouncement);
		}
		setPickerOpen((open) => !open);
	};
	const handleDistillerySelect = (name: string) => {
		setSelectedDistillery(name);
		setOtherActive(false);
		setOtherText("");
		setPickerOpen(false);
		setDistilleryFilterText("");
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

				<View testID="log-flow-distillery-section" style={styles.section}>
					<SectionLabel label={strings.logDistilleryLabel} testID="log-flow-distillery-label" />
					<Pressable
						testID="log-flow-distillery-field"
						accessibilityRole="button"
						accessible
						accessibilityLabel={distilleryFieldLabel}
						accessibilityState={{ expanded: pickerOpen }}
						style={styles.field}
						onPress={toggleDistilleryPicker}
					>
						<Text style={distilleryFieldText === "" ? styles.fieldPlaceholder : styles.fieldValue}>
							{distilleryFieldText === "" ? strings.logDistilleryPlaceholder : distilleryFieldText}
						</Text>
					</Pressable>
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

			{pickerOpen ? (
				<DistilleryPicker
					bundledNames={selectedType ? getDistilleriesForType(selectedType) : []}
					ownNames={ownDistilleries}
					filterText={distilleryFilterText}
					onFilterChange={setDistilleryFilterText}
					onSelect={handleDistillerySelect}
					selectedName={otherActive ? null : selectedDistillery}
					otherActive={otherActive}
					otherText={otherText}
					onOtherActivate={() => setOtherActive(true)}
					onOtherChange={setOtherText}
				/>
			) : null}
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
	field: {
		minHeight: 44, // 44pt/48dp platform tap-target floor
		justifyContent: "center",
		paddingHorizontal: spacing["space-sm"],
		backgroundColor: colors.bgSurface,
		borderColor: colors.borderHairline,
		borderWidth: 1,
		borderRadius: spacing["space-xs"],
	},
	fieldValue: {
		color: colors.textPrimary,
	},
	fieldPlaceholder: {
		color: colors.textMuted,
	},
	disabledSection: {
		opacity: 0.5,
	},
});
