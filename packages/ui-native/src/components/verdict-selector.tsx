import { Pressable, Text, View } from "react-native";

// Story 3.9 RED SCAFFOLD — intentionally WRONG, not an implementation.
// Exists only so the ATDD freeze's four-mode matrix assertions run and fail on
// VALUES (an import failure is never acceptable RED; 3.8 draft-payload
// precedent). Story 3.9 Task 2 MUST REPLACE this file with the real
// copy-free capture/filter/display/edit component (locked gesture semantics,
// default/selected/pressed states, platform tap floors) before merge.
// The component is copy-free like every packages/ui-native component: words,
// icons and all accessible wording arrive from callers.

export const VERDICT_SELECTOR_MODES = ["capture", "filter", "display", "edit"] as const;

export type VerdictSelectorMode = (typeof VERDICT_SELECTOR_MODES)[number];

export interface VerdictSelectorOption {
	/** The recorded verdict value (locked vocabulary id from the caller). */
	value: string;
	/** The visible word — caller-owned (never icon-only). */
	word: string;
	/** The visible icon — caller-owned. */
	icon: string;
	/** The full accessible name — caller-owned (e.g. "Save entry as Liked"). */
	accessibilityLabel: string;
}

export interface VerdictSelectorProps {
	mode: VerdictSelectorMode;
	options: readonly VerdictSelectorOption[];
	/** The recorded/selected value; null means the caller's default (filter "All"). */
	value?: string | null;
	onSelect?: (value: string) => void;
	accessibilityLabel?: string;
	testID?: string;
}

// RED (deliberately wrong): every mode renders the same plain word list —
// icons are dropped, no selected/pressed accessibility states, no platform
// tap floor, display mode is not read-only, edit mode is not pre-selected,
// and only the last option fires the (wrong, deferred) selection.
export function VerdictSelector({
	options,
	onSelect,
	testID = "verdict-selector",
}: VerdictSelectorProps) {
	return (
		<View testID={testID}>
			{options.map((option, index) => (
				<Pressable
					key={option.value}
					onPress={index === options.length - 1 ? () => onSelect?.(option.value) : undefined}
				>
					<Text>{option.word}</Text>
				</Pressable>
			))}
		</View>
	);
}
