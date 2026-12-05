// Story 3.3 (AC1; UX-DR9; test-design-story-3-3 Contract Pin-Down B) — the
// page-local expression field with its own-catalog autocomplete row. Lives
// INSIDE the log flow as a src/ feature module (CR-3.2-01 ruling: the
// expo-router-scanned `app/` surface registers every nested production file as
// a route, so `src/log/` is the sanctioned page-local home); never promoted to
// packages/ui-native (no second use exists — Story 4.7 edit-mode is the
// extraction decision point) and never deep-importing shared internals. Fully
// offline by construction: the suggestion census arrives as a prop from the
// screen's narrow own-catalog read seam — no network primitive, no runtime
// I/O, no spinner or loading state; narrowing is synchronous per keystroke
// (R-3.3-04/R-3.3-09 — no deferral primitive in the visible path). The row is
// entirely UNMOUNTED when the catalog is empty or nothing matches (zero dead
// UI), and sits in NORMAL FLOW directly above the pinned verdict bar inside the
// page's single keyboard viewport (2026-11-28 build-23 overlap fix: the row was
// previously `position:"absolute", bottom:0`, which painted it over the save
// controls in both keyboard states). It is never an absolute/bottom overlay.
// Return/keyboard dismiss never clear the controlled value (no
// clear-on-blur). Tap targets honor the 44pt/48dp platform floor; labels carry
// state — color is never the sole signal (NFR-12); internal IDs never appear
// in rendered text or accessibility labels (F-7-5/F-7-9).
import { colors, platformConstants, spacing } from "@forgetfuldrinker/design-tokens";
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { strings } from "../strings/en.ts";

/** Ratified consistency convention: expression free text caps at 80 chars at the input boundary. */
export const EXPRESSION_TEXT_MAX = 80;

/** Existing text-input floor; suggestion buttons use their platform minimum. */
const INPUT_MIN_HEIGHT = 44;

/**
 * Live narrowing is token-prefix-per-keystroke, synchronous, over the
 * own-catalog census: the typed needle must PREFIX-match at least one
 * whitespace-separated token of an expression (case-folded) — the classic
 * autocomplete rule pinned by 3.3-COMP-001 ("1" narrows to "12/18 Year Old"
 * but never bleeds into "Cask Strength 59.1"). An empty needle shows the full
 * census. Own values keep their stored casing in the row labels; rows are
 * trimmed and deduped by case-folded key (2026-11-04 defect fix — free-text
 * case/whitespace variants used to render as duplicate, visually identical
 * suggestions with duplicate React keys).
 */
export function narrowExpressionSuggestions(
	catalog: readonly string[],
	typed: string,
): readonly string[] {
	const needle = typed.trim().toLowerCase();
	// 2026-11-04 defect fix: own expressions are free text, so case/whitespace
	// variants ("12 Year Old" / "12 year old ") used to render as separate,
	// visually identical suggestion rows with duplicate React keys. Dedupe by the
	// same normalized key the distillery picker uses; first occurrence wins and
	// labels render trimmed.
	const seen = new Set<string>();
	const suggestions: string[] = [];
	for (const raw of catalog) {
		const name = raw.trim();
		const key = name.toLowerCase();
		if (name === "" || seen.has(key)) continue;
		seen.add(key);
		if (
			needle === "" ||
			name
				.toLowerCase()
				.split(/\s+/)
				.some((token) => token.startsWith(needle))
		) {
			suggestions.push(name);
		}
	}
	return suggestions;
}

export interface ExpressionInputProps {
	/** Screen-owned controlled value; the type cascade visibly resets it with the other capture state. */
	readonly value: string;
	readonly onValueChange: (next: string) => void;
}

/**
 * The optional expression text input (page spec `log-flow-expression-input`):
 * placeholder "Which bottling? (optional)", ≤80 chars enforced at the
 * `onChangeText` boundary (slice + `maxLength`), never an error — the 3.2
 * "Other" input convention.
 */
export function ExpressionInput({ value, onValueChange }: ExpressionInputProps) {
	return (
		<TextInput
			testID="log-flow-expression-input"
			accessibilityLabel={strings.logExpressionInputLabel}
			placeholder={strings.logExpressionPlaceholder}
			placeholderTextColor={colors.textMuted}
			style={styles.input}
			value={value}
			onChangeText={(next) => onValueChange(next.slice(0, EXPRESSION_TEXT_MAX))}
			maxLength={EXPRESSION_TEXT_MAX}
			autoCorrect={false}
		/>
	);
}

export interface ExpressionAutocompleteRowProps {
	/**
	 * The narrowed own-catalog census (screen-computed). The screen mounts the
	 * row only when this list is non-empty — the hidden-when-empty contract is
	 * an unmount, never an empty placeholder row.
	 */
	readonly suggestions: readonly string[];
	readonly onSelect: (value: string) => void;
}

/** The own-catalog autocomplete row: normal-flow chrome directly above the pinned verdict bar. */
export function ExpressionAutocompleteRow({
	suggestions,
	onSelect,
}: ExpressionAutocompleteRowProps) {
	const minimum =
		Platform.OS === "android"
			? platformConstants.tapTarget.minDp
			: platformConstants.tapTarget.minPt;
	// No nested KeyboardAvoidingView: the page's outer viewport owns avoidance,
	// and a nested iOS `padding` KAV inside it would double-apply keyboard insets
	// to this in-flow row (2026-11-28 build-23 overlap fix).
	return (
		<View style={styles.row}>
			<ScrollView
				testID="log-flow-expression-suggestions"
				horizontal
				keyboardShouldPersistTaps="handled"
			>
				{suggestions.map((name) => (
					<Pressable
						key={name}
						accessibilityRole="button"
						accessible
						accessibilityLabel={name}
						style={[styles.suggestion, { minWidth: minimum, minHeight: minimum }]}
						onPress={() => onSelect(name)}
					>
						<Text style={styles.suggestionText}>{name}</Text>
					</Pressable>
				))}
			</ScrollView>
		</View>
	);
}

const styles = StyleSheet.create({
	input: {
		minHeight: INPUT_MIN_HEIGHT,
		paddingHorizontal: spacing["space-sm"],
		backgroundColor: colors.bgSurface,
		borderColor: colors.borderHairline,
		borderWidth: 1,
		borderRadius: spacing["space-xs"],
		color: colors.textPrimary,
	},
	row: {
		backgroundColor: colors.bgRaised,
		borderColor: colors.borderHairline,
		borderTopWidth: 1,
		paddingVertical: spacing["space-2xs"],
	},
	suggestion: {
		justifyContent: "center",
		paddingHorizontal: spacing["space-sm"],
	},
	suggestionText: {
		color: colors.textPrimary,
	},
});
