import { colors, platformConstants, spacing, typeScale } from "@forgetfuldrinker/design-tokens";
import { useEffect, useLayoutEffect, useRef } from "react";
import { Animated, Platform, Pressable, StyleSheet, Text, View } from "react-native";

// Story 3.9 (UX-DR2/AD-8) — the project-owned verdict selector: the complete
// capture/filter/display/edit mode matrix ships at first use. The component is
// COPY-FREE like every packages/ui-native component (the externalized-strings
// gate scans this tree): the locked verdict words, icons and all accessible
// wording arrive from the caller per option. Modes: capture = the pinned save
// gesture (every tap fires immediately — verdict tap IS the save, FR-8);
// filter = chip-style single-select where null is the caller's "All" default;
// display = read-only word/icon rendering, never pressable; edit = pre-selected
// at the recorded value, a single tap changes it, independent of any page Save.
// States cover default/selected/pressed; words are never icon-only; every
// interactive target meets the platform tap minimum (44pt/48dp, UX-DR3). The
// capture morph (✓ Saved on the tapped button) is caller copy too, and degrades
// to an instant swap when the caller resolves prefers-reduced-motion (UX-DR4) —
// the morph is the only animation this component knows. The saved state is
// mirrored in the accessible name (the caller's saved copy) and in a disabled
// accessibility state (chip-group precedent — a control that stopped acting
// stops claiming to be actionable), and onSavedMorphSettled gates the caller's
// post-morph step on the spring completion, or one owned frame opportunity
// after the instant Saved swap. This is not a native paint acknowledgement.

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
	/** Capture morph: the tapped value whose button shows the saved state. */
	savedValue?: string | null;
	/** The morph copy — caller-owned; absent keeps the plain word/icon rendering. */
	savedLabel?: string | null;
	/** Animate the morph (false = instant swap — the prefers-reduced-motion arm). */
	savedAnimated?: boolean;
	/**
	 * The caller's post-morph step (e.g. navigation), gated on the morph
	 * settle: fired from spring completion, or one cancellable frame opportunity
	 * after the instant-swap commit (savedAnimated=false). Fires once per save;
	 * the frame handoff does not acknowledge native paint.
	 */
	onSavedMorphSettled?: () => void;
}

const tapTargetMin = Platform.select({
	ios: platformConstants.tapTarget.minPt,
	default: platformConstants.tapTarget.minDp,
});

interface OptionRuntimeProps {
	option: VerdictSelectorOption;
	chip: boolean;
	selected: boolean;
}

/** One interactive option: button/chip target with the platform tap floor. */
function VerdictOptionButton({
	option,
	chip,
	selected,
	saved,
	savedLabel,
	savedAnimated,
	onSelect,
	onSavedMorphSettled,
}: OptionRuntimeProps & {
	saved: boolean;
	savedLabel: string | null;
	savedAnimated: boolean;
	onSelect?: ((value: string) => void) | undefined;
	onSavedMorphSettled?: (() => void) | undefined;
}) {
	const pop = useRef(new Animated.Value(1)).current;
	const wasSaved = useRef(false);
	useEffect(() => {
		if (saved && !wasSaved.current) {
			if (savedAnimated) {
				// The amber commitment moment (UX-DR5) — the only animation here.
				// The caller's post-morph step gates on the spring completion.
				pop.setValue(0.88);
				Animated.spring(pop, { toValue: 1, speed: 40, bounciness: 8, useNativeDriver: true }).start(
					() => onSavedMorphSettled?.(),
				);
			}
		}
		wasSaved.current = saved;
	}, [saved, savedAnimated, pop, onSavedMorphSettled]);
	const showSaved = saved && savedLabel !== null;
	type PendingFrame = { active: boolean; handle: number | null };
	const currentSettled = useRef(onSavedMorphSettled);
	const reducedSave = useRef<{
		label: string;
		animated: boolean;
		settled: boolean;
		pending: PendingFrame | null;
	} | null>(null);
	useLayoutEffect(() => {
		currentSettled.current = onSavedMorphSettled;
	}, [onSavedMorphSettled]);
	const committedSaved = useRef<{ active: boolean; label: string | null } | null>(null);
	useLayoutEffect(() => {
		const commit = { active: showSaved, label: savedLabel };
		committedSaved.current = commit;
		return () => {
			// Reset/replacement/teardown must invalidate at commit, before an
			// already-queued frame can arrive ahead of passive-effect cleanup.
			commit.active = false;
			const pending = reducedSave.current?.pending;
			if (pending) {
				pending.active = false;
				if (pending.handle !== null) {
					cancelAnimationFrame(pending.handle);
					pending.handle = null;
				}
			}
		};
	}, [showSaved, savedLabel]);
	useEffect(() => {
		if (!showSaved) {
			reducedSave.current = null;
			return;
		}
		let owner = reducedSave.current;
		if (owner === null || owner.label !== savedLabel) {
			// Freeze the motion route for this committed Saved generation, so a
			// preference rerender cannot start both a spring and a frame completion.
			owner = { label: savedLabel, animated: savedAnimated, settled: false, pending: null };
			reducedSave.current = owner;
		}
		if (owner.animated || owner.settled) return;
		const save = owner;
		const commit = committedSaved.current;
		const pending: PendingFrame = { active: true, handle: null };
		save.pending = pending;
		pending.handle = requestAnimationFrame(() => {
			if (
				!pending.active ||
				!commit?.active ||
				commit.label !== savedLabel ||
				committedSaved.current !== commit ||
				reducedSave.current !== save ||
				save.pending !== pending ||
				save.settled
			)
				return;
			pending.active = false;
			pending.handle = null;
			save.pending = null;
			save.settled = true; // Release ownership before calling out/reentering.
			currentSettled.current?.();
		});
		return () => {
			pending.active = false;
			if (save.pending === pending) save.pending = null;
			if (pending.handle !== null) {
				cancelAnimationFrame(pending.handle);
				pending.handle = null;
			}
		};
	}, [showSaved, savedLabel, savedAnimated]);

	return (
		<Animated.View
			style={[
				styles.frame,
				chip ? styles.chipFrame : styles.buttonFrame,
				selected && styles.selectedFrame,
				showSaved && styles.savedFrame,
				{ transform: [{ scale: pop }] },
			]}
		>
			<Pressable
				accessibilityRole="button"
				// The saved state is mirrored in the accessible name (the caller's
				// ✓ Saved copy) and in the state (disabled — a control that stopped
				// acting stops claiming to be actionable; chip-group precedent).
				accessibilityLabel={saved && savedLabel !== null ? savedLabel : option.accessibilityLabel}
				accessibilityState={{ selected, disabled: showSaved }}
				disabled={showSaved}
				onPress={showSaved ? undefined : () => onSelect?.(option.value)}
				style={({ pressed }) => [
					styles.target,
					pressed && styles.pressedTarget,
					{ minWidth: tapTargetMin, minHeight: tapTargetMin },
				]}
			>
				{showSaved ? (
					<Text style={styles.savedLabel}>{savedLabel}</Text>
				) : (
					<>
						<Text style={[styles.icon, selected && styles.selectedGlyph]}>{option.icon}</Text>
						<Text style={[styles.word, selected && styles.selectedGlyph]}>{option.word}</Text>
					</>
				)}
			</Pressable>
		</Animated.View>
	);
}

/** One read-only option (display mode): never pressable, word + icon only. */
function VerdictOptionDisplay({ option, chip, selected }: OptionRuntimeProps) {
	return (
		<View
			// One merged accessibility element (chip-group read-mode precedent):
			// the caller's label (the verdict word) is the single accessible name,
			// the icon/word children are excluded from separate traversal, and a
			// read-only display element announces no selection state.
			accessible
			accessibilityLabel={option.accessibilityLabel}
			style={[styles.frame, chip ? styles.chipFrame : styles.displayFrame]}
		>
			<Text accessible={false} style={[styles.icon, selected && styles.selectedGlyph]}>
				{option.icon}
			</Text>
			<Text accessible={false} style={[styles.word, selected && styles.selectedGlyph]}>
				{option.word}
			</Text>
		</View>
	);
}

export function VerdictSelector({
	mode,
	options,
	value = null,
	onSelect,
	accessibilityLabel,
	testID = "verdict-selector",
	savedValue = null,
	savedLabel = null,
	savedAnimated = false,
	onSavedMorphSettled,
}: VerdictSelectorProps) {
	const chip = mode === "filter";
	const interactive = mode !== "display";
	const savedActive = mode === "capture";
	return (
		<View
			testID={testID}
			accessibilityLabel={accessibilityLabel}
			style={[styles.row, chip ? styles.rowChips : styles.rowButtons]}
		>
			{options.map((option) =>
				interactive ? (
					<VerdictOptionButton
						key={option.value}
						option={option}
						chip={chip}
						selected={value === option.value}
						saved={savedActive && savedValue === option.value}
						savedLabel={savedActive ? savedLabel : null}
						savedAnimated={savedAnimated}
						onSelect={onSelect}
						onSavedMorphSettled={onSavedMorphSettled}
					/>
				) : (
					<VerdictOptionDisplay
						key={option.value}
						option={option}
						chip={chip}
						selected={value === option.value}
					/>
				),
			)}
		</View>
	);
}

const styles = StyleSheet.create({
	row: {
		flexDirection: "row",
		alignItems: "center",
	},
	rowButtons: {
		justifyContent: "space-evenly",
	},
	rowChips: {
		flexWrap: "wrap",
		gap: spacing["space-sm"],
	},
	frame: {
		borderRadius: spacing["space-xs"],
		overflow: "hidden",
	},
	buttonFrame: {
		flex: 1,
		backgroundColor: colors.bgBase,
		borderWidth: StyleSheet.hairlineWidth,
		borderColor: colors.borderHairline,
	},
	chipFrame: {
		backgroundColor: colors.bgBase,
		borderWidth: StyleSheet.hairlineWidth,
		borderColor: colors.trackDim,
	},
	displayFrame: {
		backgroundColor: colors.bgBase,
	},
	selectedFrame: {
		borderColor: colors.accent,
		backgroundColor: colors.bgSurface,
	},
	savedFrame: {
		borderColor: colors.accent,
		backgroundColor: colors.accent,
	},
	target: {
		alignItems: "center",
		justifyContent: "center",
		paddingVertical: spacing["space-2xs"],
		paddingHorizontal: spacing["space-sm"],
	},
	pressedTarget: {
		backgroundColor: colors.bgRaised,
	},
	icon: {
		fontSize: typeScale["text-lg"],
		color: colors.textPrimary,
	},
	word: {
		fontSize: typeScale["text-sm"],
		color: colors.textPrimary,
	},
	selectedGlyph: {
		color: colors.accent,
	},
	savedLabel: {
		fontSize: typeScale["text-md"],
		color: colors.onAccent,
	},
});
