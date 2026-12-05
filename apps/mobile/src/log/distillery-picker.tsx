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
// loading state. Tap targets honor the 44pt/48dp platform floor; color is never the
// sole state signal (labels carry state). Sheet ergonomics (CR-3.2-02): rows
// scroll and the sheet keyboard-avoids on iOS. Modal semantics (A11Y-3.2-04):
// `accessibilityViewIsModal` pins the static arm; physical-assistive-tech focus
// retention is the device-verified remainder (Story-owned debug-APK a11y pass).
//
// DISMISSAL (2026-10-21 device-defect fix): the sheet previously had no exit at
// all except re-tapping the field, and it painted over the pinned verdict bar —
// so a verdict tap landed on a corpus row and the "Other" free-text input sat at
// the bottom of the scrolling list, reachable only after scrolling the whole
// corpus. Both are structural now: (a) a full-area scrim behind the sheet
// dismisses on tap (and the page closes the sheet on Android Back), and (b) the
// "Other" input is HOISTED out of the scrolling row list into a pinned footer
// above the rows, so it is reachable the moment the Other path activates. The
// sheet's own height stays bounded; the page renders it above the verdict bar so
// the save gesture is never occluded.
import { colors, platformConstants, spacing } from "@forgetfuldrinker/design-tokens";
import type { Ref } from "react";
import {
	KeyboardAvoidingView,
	Platform,
	Pressable,
	ScrollView,
	StyleSheet,
	Text,
	TextInput,
	View,
} from "react-native";

import { strings } from "../strings/en.ts";

/** Ratified consistency convention: distillery free text caps at 80 chars at the input boundary. */
export const DISTILLERY_FREE_TEXT_MAX = 80;

export interface DistilleryPickerProps {
	/** Capture retains the real native overlay identity through dismissal. */
	readonly overlayRef?: Ref<View>;
	/** Validated, type-filtered bundled corpus in artifact order (empty before any type selection). */
	readonly bundledNames: readonly string[];
	/** Own-record distillery names in seam first-seen order; pinned above the corpus, deduped. */
	readonly ownNames: readonly string[];
	/** Live type-to-filter text (screen-owned; resets with the type cascade). Ignored and cleared while the Other path is active (2026-11-04 defect fix: the sheet renders exactly ONE free-form field). */
	readonly filterText: string;
	readonly onFilterChange: (next: string) => void;
	readonly onSelect: (name: string) => void;
	/** Dismiss the sheet (scrim tap / page Back). Selection is NOT required. */
	readonly onDismiss: () => void;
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

/**
 * Own pins above the bundled corpus; a name present in both appears exactly once
 * (pin wins). Dedupe is the SAME trim + case-fold key on BOTH sides and within
 * each side (2026-11-04 device-defect fix): own-record pins were previously
 * deduped by exact casing only, so a stored "Ardbeg" and "ardbeg" (or a
 * whitespace variant) painted two visually identical rows. Rows render trimmed;
 * the first occurrence's casing wins and blanks never render.
 */
export function mergeDistilleryRows(
	ownNames: readonly string[],
	bundledNames: readonly string[],
): readonly string[] {
	const seen = new Set<string>();
	const rows: string[] = [];
	for (const raw of [...ownNames, ...bundledNames]) {
		const name = raw.trim();
		const key = distilleryRowKey(name);
		if (name === "" || seen.has(key)) continue;
		seen.add(key);
		rows.push(name);
	}
	return rows;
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
	overlayRef,
	bundledNames,
	ownNames,
	filterText,
	onFilterChange,
	onSelect,
	onDismiss,
	selectedName,
	otherActive,
	otherText,
	onOtherActivate,
	onOtherChange,
}: DistilleryPickerProps) {
	// The Other path owns the sheet's ONE free-form field (2026-11-04 defect fix:
	// the live filter and the custom-maker input rendered together, so the user
	// could not tell which box was the name). While Other is active the filter is
	// hidden AND its stale text stops narrowing the rows, so the full list stays
	// reachable; the page clears the text on activation.
	const minTapTarget =
		Platform.OS === "android"
			? platformConstants.tapTarget.minDp
			: platformConstants.tapTarget.minPt;
	const targetStyle = { minHeight: minTapTarget, minWidth: minTapTarget };
	const rows = narrowDistilleryRows(
		mergeDistilleryRows(ownNames, bundledNames),
		otherActive ? "" : filterText,
	);
	return (
		<View
			ref={overlayRef}
			collapsable={false}
			testID="log-flow-distillery-overlay"
			style={styles.overlay}
		>
			{/* The scrim is the sheet's dismissal surface: a full-area press target
			    behind the panel, outside the modal semantics of the sheet itself.
			    It is a REAL pointer target (never pointer-events:none) so a
			    sighted tap anywhere off the panel closes the sheet. */}
			<Pressable
				testID="log-flow-distillery-scrim"
				accessibilityRole="button"
				accessibilityLabel={strings.logDistillerySheetCloseLabel}
				style={styles.scrim}
				onPress={onDismiss}
			/>
			<KeyboardAvoidingView
				testID="log-flow-distillery-picker"
				accessibilityViewIsModal
				behavior={Platform.OS === "ios" ? "padding" : undefined}
				style={styles.sheet}
			>
				{otherActive ? null : (
					<TextInput
						testID="log-flow-distillery-filter"
						accessibilityLabel={strings.logDistilleryFilterLabel}
						style={[styles.filterInput, targetStyle]}
						value={filterText}
						onChangeText={onFilterChange}
						autoCorrect={false}
					/>
				)}
				{/* Pinned above the scrolling rows: a custom maker is the FIRST thing
				    reachable once the Other path activates — never buried under the
				    corpus (the device-reported "could not enter a custom name").
				    The custom field REPLACES the filter while active: exactly one
				    free-form input at a time (2026-11-04 defect fix). */}
				{otherActive ? (
					<TextInput
						testID="log-flow-distillery-other-input"
						accessibilityLabel={strings.logDistilleryOtherInputLabel}
						style={[styles.filterInput, targetStyle]}
						value={otherText}
						onChangeText={(next) => onOtherChange(next.slice(0, DISTILLERY_FREE_TEXT_MAX))}
						maxLength={DISTILLERY_FREE_TEXT_MAX}
						autoCorrect={false}
						autoFocus
					/>
				) : null}
				<ScrollView
					testID="log-flow-distillery-rows"
					style={{ maxHeight: minTapTarget * 6 }}
					keyboardShouldPersistTaps="handled"
				>
					{rows.map((name) => (
						<Pressable
							key={name}
							accessibilityRole="button"
							accessible
							accessibilityLabel={name}
							accessibilityState={{ selected: name === selectedName }}
							style={[styles.row, targetStyle]}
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
						style={[styles.row, targetStyle]}
						onPress={onOtherActivate}
					>
						<Text style={styles.rowText}>{strings.logDistilleryOtherOption}</Text>
					</Pressable>
				</ScrollView>
			</KeyboardAvoidingView>
		</View>
	);
}

const styles = StyleSheet.create({
	overlay: {
		position: "absolute",
		left: 0,
		right: 0,
		top: 0,
		bottom: 0,
		justifyContent: "flex-end",
	},
	scrim: {
		position: "absolute",
		left: 0,
		right: 0,
		top: 0,
		bottom: 0,
	},
	sheet: {
		backgroundColor: colors.bgRaised,
		borderColor: colors.borderHairline,
		borderTopWidth: 1,
		paddingVertical: spacing["space-sm"],
		paddingHorizontal: spacing["space-md"],
		gap: spacing["space-2xs"],
	},
	filterInput: {
		paddingHorizontal: spacing["space-sm"],
		backgroundColor: colors.bgSurface,
		borderColor: colors.borderHairline,
		borderWidth: 1,
		borderRadius: spacing["space-xs"],
		color: colors.textPrimary,
	},
	row: {
		justifyContent: "center",
		paddingHorizontal: spacing["space-sm"],
	},
	rowText: {
		color: colors.textPrimary,
	},
});
