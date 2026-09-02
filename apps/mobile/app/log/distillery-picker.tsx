// Story 3.2 (AC1–AC2; UX-DR9; test-design-story-3-2 Contract Pin-Down B) — the
// page-local distillery bottom-sheet picker. Lives ONLY inside the log flow; it is
// never promoted to packages/ui-native (no second use exists) and never deep-
// imports shared internals. Fully offline by construction: the corpus arrives as
// props from the validated bundled adapter + own-record read seam — no network
// primitive, no runtime I/O, no spinner or loading state. Tap targets honor the
// 44pt platform floor; color is never the sole state signal (labels carry state).
import { colors, spacing } from "@forgetfuldrinker/design-tokens";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { strings } from "../../src/strings/en.ts";

/** Ratified consistency convention: distillery free text caps at 80 chars at the input boundary. */
export const DISTILLERY_FREE_TEXT_MAX = 80;

/** Platform tap-target floor (44pt/48dp). */
const MIN_TAP_TARGET = 44;

export interface DistilleryPickerProps {
	/** Validated, type-filtered bundled corpus in artifact order (empty before any type selection). */
	readonly bundledNames: readonly string[];
	/** Own-record distillery names in seam first-seen order; pinned above the corpus, deduped. */
	readonly ownNames: readonly string[];
	/** Live type-to-filter text (screen-owned; resets with the type cascade). */
	readonly filterText: string;
	readonly onFilterChange: (next: string) => void;
	readonly onSelect: (name: string) => void;
	/** The "Other" inline free-text path. */
	readonly otherActive: boolean;
	readonly otherText: string;
	readonly onOtherActivate: () => void;
	readonly onOtherChange: (next: string) => void;
}

/** Own pins above the bundled corpus; a name present in both appears exactly once (pin wins). */
export function mergeDistilleryRows(
	ownNames: readonly string[],
	bundledNames: readonly string[],
): readonly string[] {
	const pinned = new Set(ownNames);
	return [...ownNames, ...bundledNames.filter((name) => !pinned.has(name))];
}

/** Live narrowing is substring-per-keystroke, synchronous, over the merged pin+corpus rows. */
export function narrowDistilleryRows(
	rows: readonly string[],
	filterText: string,
): readonly string[] {
	const needle = filterText.trim().toLowerCase();
	if (needle === "") return rows;
	return rows.filter((name) => name.toLowerCase().includes(needle));
}

export function DistilleryPicker({
	bundledNames,
	ownNames,
	filterText,
	onFilterChange,
	onSelect,
	otherActive,
	otherText,
	onOtherActivate,
	onOtherChange,
}: DistilleryPickerProps) {
	const rows = narrowDistilleryRows(mergeDistilleryRows(ownNames, bundledNames), filterText);
	return (
		<View testID="log-flow-distillery-picker" style={styles.sheet}>
			<TextInput
				testID="log-flow-distillery-filter"
				accessibilityLabel={strings.logDistilleryLabel}
				style={styles.filterInput}
				value={filterText}
				onChangeText={onFilterChange}
				autoCorrect={false}
			/>
			{rows.map((name) => (
				<Pressable
					key={name}
					accessibilityRole="button"
					accessible
					accessibilityLabel={name}
					style={styles.row}
					onPress={() => onSelect(name)}
				>
					<Text style={styles.rowText}>{name}</Text>
				</Pressable>
			))}
			<Pressable
				accessibilityRole="button"
				accessible
				accessibilityLabel={strings.logDistilleryOtherOption}
				accessibilityState={{ selected: otherActive }}
				style={styles.row}
				onPress={onOtherActivate}
			>
				<Text style={styles.rowText}>{strings.logDistilleryOtherOption}</Text>
			</Pressable>
			{otherActive ? (
				<TextInput
					testID="log-flow-distillery-other-input"
					accessibilityLabel={strings.logDistilleryLabel}
					style={styles.filterInput}
					value={otherText}
					onChangeText={(next) => onOtherChange(next.slice(0, DISTILLERY_FREE_TEXT_MAX))}
					maxLength={DISTILLERY_FREE_TEXT_MAX}
					autoCorrect={false}
					autoFocus
				/>
			) : null}
		</View>
	);
}

const styles = StyleSheet.create({
	sheet: {
		backgroundColor: colors.bgRaised,
		borderColor: colors.borderHairline,
		borderTopWidth: 1,
		paddingVertical: spacing["space-sm"],
		paddingHorizontal: spacing["space-md"],
		gap: spacing["space-2xs"],
		position: "absolute",
		left: 0,
		right: 0,
		bottom: 0,
	},
	filterInput: {
		minHeight: MIN_TAP_TARGET,
		paddingHorizontal: spacing["space-sm"],
		backgroundColor: colors.bgSurface,
		borderColor: colors.borderHairline,
		borderWidth: 1,
		borderRadius: spacing["space-xs"],
		color: colors.textPrimary,
	},
	row: {
		minHeight: MIN_TAP_TARGET,
		justifyContent: "center",
		paddingHorizontal: spacing["space-sm"],
	},
	rowText: {
		color: colors.textPrimary,
	},
});
