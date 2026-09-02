// Story 3.2 (AC1–AC2; UX-DR9; test-design-story-3-2 Contract Pin-Down B) — the
// page-local distillery bottom-sheet picker. Lives INSIDE the log flow as a src/
// feature module: remediation wave 1 (CR-3.2-01) relocated it out of the
// expo-router-scanned `app/` surface — the installed expo-router 57.0.12
// (`getRoutesCore.js`) registers every nested production file under `app/` as a
// route (a named-export-only module became the broken `/log/distillery-picker`
// route with a missing-default-export warn) and REJECTS nested `+`-prefixed
// files outright, so `src/log/` is the sanctioned page-local home: feature-owned
// like `src/data`/`src/navigation`, never promoted to packages/ui-native (no
// second use exists) and never deep-importing shared internals. Fully offline by
// construction: the corpus arrives as props from the validated bundled adapter +
// own-record read seam — no network primitive, no runtime I/O, no spinner or
// loading state. Tap targets honor the 44pt platform floor; color is never the
// sole state signal (labels carry state). Sheet ergonomics (CR-3.2-02): rows
// scroll and the sheet keyboard-avoids on iOS. Modal semantics (A11Y-3.2-04):
// `accessibilityViewIsModal` pins the static arm; physical-assistive-tech focus
// retention is the device-verified remainder (Story-owned debug-APK a11y pass).
import { colors, spacing } from "@forgetfuldrinker/design-tokens";
import {
	KeyboardAvoidingView,
	Platform,
	Pressable,
	ScrollView,
	StyleSheet,
	Text,
	TextInput,
} from "react-native";

import { strings } from "../strings/en.ts";

/** Ratified consistency convention: distillery free text caps at 80 chars at the input boundary. */
export const DISTILLERY_FREE_TEXT_MAX = 80;

/** Platform tap-target floor (44pt/48dp). */
const MIN_TAP_TARGET = 44;

/**
 * Bounded row-list height (six 44pt rows visible) so the ScrollView genuinely
 * scrolls when the merged pin+corpus overflow (CR-3.2-02).
 */
const SHEET_ROWS_MAX_HEIGHT = MIN_TAP_TARGET * 6;

export interface DistilleryPickerProps {
	/** Validated, type-filtered bundled corpus in artifact order (empty before any type selection). */
	readonly bundledNames: readonly string[];
	/** Own-record distillery names in seam first-seen order; pinned above the corpus, deduped. */
	readonly ownNames: readonly string[];
	/** Live type-to-filter text (screen-owned; resets with the type cascade). */
	readonly filterText: string;
	readonly onFilterChange: (next: string) => void;
	readonly onSelect: (name: string) => void;
	/**
	 * The current selection driving corpus-row `accessibilityState.selected`
	 * (remediation wave 1, A11Y-3.2-01): the screen passes the chosen name, or
	 * `null` when the Other path owns the field value.
	 */
	readonly selectedName: string | null;
	/** The "Other" inline free-text path. */
	readonly otherActive: boolean;
	readonly otherText: string;
	readonly onOtherActivate: () => void;
	readonly onOtherChange: (next: string) => void;
}

/**
 * Normalization key shared by BOTH sides of the own-vs-bundled dedupe
 * (remediation wave 1, CR-3.2-04): the same trim + case-fold the live narrowing
 * applies, so an own pin "ardbeg" and a bundled "Ardbeg" merge to exactly one
 * row. Matching only — pins keep their own casing (own-write path stays
 * first-seen additive; seam semantics untouched).
 */
export function distilleryRowKey(name: string): string {
	return name.trim().toLowerCase();
}

/** Own pins above the bundled corpus; a name present in both appears exactly once (pin wins). */
export function mergeDistilleryRows(
	ownNames: readonly string[],
	bundledNames: readonly string[],
): readonly string[] {
	const pinned = new Set(ownNames.map(distilleryRowKey));
	return [...ownNames, ...bundledNames.filter((name) => !pinned.has(distilleryRowKey(name)))];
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
	selectedName,
	otherActive,
	otherText,
	onOtherActivate,
	onOtherChange,
}: DistilleryPickerProps) {
	const rows = narrowDistilleryRows(mergeDistilleryRows(ownNames, bundledNames), filterText);
	return (
		<KeyboardAvoidingView
			testID="log-flow-distillery-picker"
			accessibilityViewIsModal
			behavior={Platform.OS === "ios" ? "padding" : undefined}
			style={styles.sheet}
		>
			<TextInput
				testID="log-flow-distillery-filter"
				accessibilityLabel={strings.logDistilleryFilterLabel}
				style={styles.filterInput}
				value={filterText}
				onChangeText={onFilterChange}
				autoCorrect={false}
			/>
			<ScrollView
				testID="log-flow-distillery-rows"
				style={styles.rowsList}
				keyboardShouldPersistTaps="handled"
			>
				{rows.map((name) => (
					<Pressable
						key={name}
						accessibilityRole="button"
						accessible
						accessibilityLabel={name}
						accessibilityState={{ selected: name === selectedName }}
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
						accessibilityLabel={strings.logDistilleryOtherInputLabel}
						style={styles.filterInput}
						value={otherText}
						onChangeText={(next) => onOtherChange(next.slice(0, DISTILLERY_FREE_TEXT_MAX))}
						maxLength={DISTILLERY_FREE_TEXT_MAX}
						autoCorrect={false}
						autoFocus
					/>
				) : null}
			</ScrollView>
		</KeyboardAvoidingView>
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
	rowsList: {
		maxHeight: SHEET_ROWS_MAX_HEIGHT,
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
