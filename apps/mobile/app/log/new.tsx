import { colors, platformConstants, spacing, typeScale } from "@forgetfuldrinker/design-tokens";
import { BipolarSlider, ChipGroup, DrillInHeader, SectionLabel } from "@forgetfuldrinker/ui-native";
import { router } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { getDistilleriesForType } from "../../src/data/distillery-options.ts";
import { readOwnDistilleryNames } from "../../src/data/entry-distillery-read.ts";
import { readOwnExpressions } from "../../src/data/entry-expression-read.ts";
import { flavorOptions } from "../../src/data/flavor-options.ts";
import {
	getOriginOptionsForType,
	getPreselectedOriginForType,
} from "../../src/data/origin-options.ts";
import { createStoreQuery } from "../../src/data/runtime-access.ts";
import { createAnnouncementSerializer } from "../../src/log/announcement-serializer.ts";
import { DistilleryPicker } from "../../src/log/distillery-picker.tsx";
import {
	ExpressionAutocompleteRow,
	ExpressionInput,
	narrowExpressionSuggestions,
} from "../../src/log/expression-autocomplete.tsx";
import { createIntensityState, projectIntensity } from "../../src/log/intensity-state.ts";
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
	const flavorTapTarget =
		Platform.OS === "ios" ? platformConstants.tapTarget.minPt : platformConstants.tapTarget.minDp;
	const [selectedType, setSelectedType] = useState<string | null>(null);
	const [selectedOrigin, setSelectedOrigin] = useState<string[]>([]);
	const [selectedFlavors, setSelectedFlavors] = useState<string[]>([]);
	const [intensity, setIntensity] = useState(createIntensityState);
	const intensityFields = projectIntensity(intensity);
	const [flavorsExpanded, setFlavorsExpanded] = useState(false);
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
	// Story 3.3 own-catalog expression autocomplete state: the seam census loads
	// once on mount; `expressionActive` turns true on first keystroke and false on
	// the cascade reset, so the row surfaces only against real input intent and
	// never survives a type re-key/deselect (R-3.3-01).
	const [ownExpressions, setOwnExpressions] = useState<readonly string[]>([]);
	const [expressionText, setExpressionText] = useState("");
	const [expressionActive, setExpressionActive] = useState(false);
	const dependencyObserver = useRef(onDependencyStateChange);
	// Advisory remediation ADV-3.4-02 (A11Y-3.4-01): EVERY announcement from this
	// screen routes through ONE page-local serializer (re-key copy, reset
	// enumeration, 3.3 first-appearance, 3.2 sheet-open, 3.4 seed) so a
	// synchronously-fired pair can no longer be eaten by platform articulation —
	// the first copy fires immediately and the rest flush one at a time with an
	// inter-utterance gap, preserving push order. The instance is fresh per
	// mount (no module-level sticky timing state) and unmount cleanup cancels
	// the pending timer and any queued message.
	const announcer = useMemo(() => createAnnouncementSerializer(), []);
	useEffect(() => {
		return () => announcer.cancel();
	}, [announcer]);
	const flavorsExpandedPrev = useRef(false);
	useEffect(() => {
		if (flavorsExpanded && !flavorsExpandedPrev.current) {
			announcer.announce(strings.logFlavorsExpandedAnnouncement);
		}
		flavorsExpandedPrev.current = flavorsExpanded;
	}, [flavorsExpanded, announcer]);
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

	// Story 3.3 own-catalog suggestion census: ONE read on mount through the
	// narrow expression seam over the single long-lived connection (never
	// Drizzle from a screen). The seam itself resolves a rejection (store not
	// booted) to an empty set (Pin-Down A.3); the rejection arm here is the
	// screen-boundary backstop kept symmetric with the 3.2 read.
	useEffect(() => {
		let cancelled = false;
		void readOwnExpressions(createStoreQuery()).then(
			(expressions) => {
				if (!cancelled) setOwnExpressions(expressions);
			},
			() => {
				if (!cancelled) setOwnExpressions([]);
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

	// Story 3.3: expression participates in the SAME dependent reset — the
	// entered value and any visible suggestion row clear in one transition
	// (re-key AND deselect), consistent with the distillery reset contract.
	const resetExpression = () => {
		setExpressionText("");
		setExpressionActive(false);
	};
	const handleExpressionChange = (next: string) => {
		setExpressionText(next);
		setExpressionActive(true);
	};
	const expandFlavors = () => {
		setFlavorsExpanded(true);
	};
	const expressionSuggestions = expressionActive
		? narrowExpressionSuggestions(ownExpressions, expressionText)
		: [];
	const suggestionsVisible = !pickerOpen && expressionSuggestions.length > 0;
	const suggestionsVisiblePrev = useRef(false);
	// Remediation wave 1 (A11Y-3.3-02): the suggestion row announces its FIRST
	// materialization per activation (hidden→visible transition) through the
	// house channel — parity with the A11Y-3.2-04 sheet-open arm. Narrowing
	// keystrokes while the row stays visible never re-announce.
	useEffect(() => {
		if (suggestionsVisible && !suggestionsVisiblePrev.current) {
			announcer.announce(strings.logExpressionSuggestionsAnnouncement);
		}
		suggestionsVisiblePrev.current = suggestionsVisible;
	}, [suggestionsVisible, announcer]);

	const updateType = (nextValues: string[]) => {
		const nextType = nextValues[0] ?? null;
		const resetDependencies = selectedType !== null && selectedType !== nextType;
		// Remediation wave 1 (A11Y-3.3-01): the expression input is enabled
		// BEFORE any type exists, so the null→first-type arm can destroy a typed
		// expression — a content-destroying reset must announce regardless of the
		// prior type. An empty-form first selection destroyed nothing and stays
		// silent (no spurious announcements).
		const destroyedContent = expressionText !== "";
		// Story 3.4 (FR-5/FR-24): the type re-key clears the origin selection
		// visibly in the same transition, seeds the founder-pinned pre-selected
		// country for irish/japanese/canadian as a REAL changeable selected chip,
		// and announces the frozen re-key copy exactly once per transition that
		// cleared a selected origin — additive to the reset enumeration below
		// (chip taps and no-clear transitions never fire it).
		const clearedSelectedOrigin = selectedType !== nextType && selectedOrigin.length > 0;
		const preselectedOrigin = nextType === null ? null : getPreselectedOriginForType(nextType);
		setSelectedType(nextType);
		setSelectedOrigin(preselectedOrigin === null ? [] : [originId(preselectedOrigin)]);
		setDistilleryFilterKey(nextType);
		// Announce fire ORDER preserved (re-key copy before the reset enumeration);
		// the serializer captures both into one articulated sequence (ADV-3.4-02).
		const announcesReset = resetDependencies || (selectedType !== nextType && destroyedContent);
		if (clearedSelectedOrigin) {
			announcer.announce(strings.logOriginRekeyAnnouncement);
		}
		if (selectedType !== nextType) resetDistilleryPicker();
		if (selectedType !== nextType) resetExpression();
		if (nextType === "other") setTypesExpanded(true);
		if (nextType === null) setTypesExpanded(false);
		if (announcesReset) {
			announcer.announce(strings.logTypeDependentResetAnnouncement);
		}
		// Advisory remediation ADV-3.4-03 (A11Y-3.4-02): a seeded preselection on
		// the otherwise-SILENT path (e.g. first-ever null→irish) names itself
		// through the serializer, composed at the call site from approved frozen
		// copies only — `${logOriginLabel}: <adapter label>` (no new copy). On
		// transitions that already announce (re-key with a cleared origin, any
		// reset enumeration) the seed is SUPPRESSED — the paired copy already
		// covers origin context; never triple-announce.
		if (
			preselectedOrigin !== null &&
			selectedType !== nextType &&
			!clearedSelectedOrigin &&
			!announcesReset
		) {
			announcer.announce(`${strings.logOriginLabel}: ${preselectedOrigin}`);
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
			announcer.announce(strings.logDistillerySheetOpenedAnnouncement);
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

				<View testID="log-flow-expression-section" style={styles.section}>
					<ExpressionInput value={expressionText} onValueChange={handleExpressionChange} />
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

				<View testID="log-flow-flavors" style={styles.section}>
					<SectionLabel label={strings.logFlavorsLabel} />
					<View testID="log-flow-flavor-chips" style={styles.section}>
						{flavorsExpanded ? (
							flavorOptions.families.map(({ family, options }) => (
								<View key={family} style={styles.section}>
									<SectionLabel label={family} />
									<ChipGroup
										mode="multi-select"
										options={options}
										selectedValues={selectedFlavors}
										onSelectionChange={setSelectedFlavors}
										accessibilityLabel={family}
									/>
								</View>
							))
						) : (
							<ChipGroup
								mode="multi-select"
								options={flavorOptions.starters}
								selectedValues={selectedFlavors}
								onSelectionChange={setSelectedFlavors}
								accessibilityLabel={strings.logFlavorsLabel}
							/>
						)}
					</View>
					{!flavorsExpanded ? (
						<Pressable
							accessibilityRole="button"
							accessibilityLabel={strings.logFlavorsMoreAccessibilityLabel}
							accessibilityState={{ expanded: false }}
							onPress={expandFlavors}
							style={[
								styles.flavorExpander,
								{ minHeight: flavorTapTarget, minWidth: flavorTapTarget },
							]}
						>
							<Text style={styles.flavorExpanderLabel}>{strings.logFlavorsMore}</Text>
						</Pressable>
					) : null}
				</View>
				<View testID="log-flow-intensity" style={styles.intensitySection}>
					<SectionLabel label={strings.logIntensityLabel} />
					{(
						[
							[
								"sweetDry",
								"sliderSweetDry",
								"sweet-dry",
								strings.logIntensitySweet,
								strings.logIntensityDry,
							],
							[
								"lightFull",
								"sliderLightFull",
								"light-full",
								strings.logIntensityLight,
								strings.logIntensityFull,
							],
							[
								"smoothPunchy",
								"sliderSmoothPunchy",
								"smooth-punchy",
								strings.logIntensitySmooth,
								strings.logIntensityPunchy,
							],
						] as const
					).map(([axis, field, id, left, right]) => (
						<BipolarSlider
							key={axis}
							mode="capture"
							value={intensityFields[field]}
							leftLabel={left}
							rightLabel={right}
							accessibilityLabel={strings.logIntensityAxis
								.replace("{left}", left)
								.replace("{right}", right)}
							getValueText={(value) =>
								value === null
									? strings.logIntensityUnanswered
									: value === 0
										? left
										: value === 1
											? right
											: value === 0.5
												? strings.logIntensityMidway
														.replace("{left}", left)
														.replace("{right}", right)
												: strings.logIntensityCloser.replace("{pole}", value < 0.5 ? left : right)
							}
							onValueChange={(value) =>
								setIntensity((previous) => ({ ...previous, [axis]: value }))
							}
							testID={`log-flow-slider-${id}`}
						/>
					))}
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

			{/* Story 3.3 own-catalog autocomplete row: mounted ONLY when narrowed
		suggestions exist and the distillery sheet is closed (hidden-when-empty is
		an unmount — zero dead UI). */}
			{suggestionsVisible ? (
				<ExpressionAutocompleteRow
					suggestions={expressionSuggestions}
					onSelect={setExpressionText}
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
	intensitySection: { gap: spacing["space-md"] },
	section: {
		gap: spacing["space-sm"],
	},
	flavorExpander: {
		alignSelf: "flex-start",
		justifyContent: "center",
		paddingHorizontal: spacing["space-sm"],
	},
	flavorExpanderLabel: {
		color: colors.textPrimary,
		fontSize: typeScale["text-md"],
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
