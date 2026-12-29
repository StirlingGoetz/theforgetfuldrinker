// Cask-complete flavors + visual flavor finder (spec 2026-10-31; customs +
// sixth lens per spec-exhaustive-flavor-coverage.md 2026-11-06) — the shared
// page-local visual flavor picker, consumed by capture (`app/log/new.tsx`) and
// edit (`app/entry/[id]/edit.tsx`). Lives in `src/log/` on the
// DistilleryPicker precedent: page-local by birth (UX-DR9 — never promoted to
// packages/ui-native; no second product surface exists), never deep-importing
// shared internals. Section anatomy (top→bottom): search field → the held
// customs' "Your flavors" group (while any are held) → the caps "FROM THE
// CASK" label + horizontally scrollable cask card row → the seven family
// groups (glyph + family-name header, then 2-col wrapped tiles). A cask
// card is a toggle button whose activation SWAPS the family grid to exactly
// that cask's signature tiles (mirroring the retired starter↔families swap);
// re-tapping the active card clears the lens and returns all seven families —
// selections are retained across every lens and search transition.
//
// Props mirror ChipGroup's `selectedValues`/`onSelectionChange` for minimal
// page wiring: the caller owns the one flavor-ID selection seam. Held unknown
// ids split by shape (flavor-custom.ts): RETIRED-CANONICAL (`flavor-`-shaped)
// ids ride verbatim — never tiles, never choices — exactly as the ChipGroup
// multi-select contract did; free-text CUSTOM ids render as selected
// "Your flavors" tiles whose tap REMOVES them from the caller's selection.
// When the searched text matches NOTHING in the whole bundled corpus, the
// zero-match line pairs with an "Add \"{query}\" as a flavor" affordance: the
// collapsed/trimmed text (cap 40, never `flavor-`-shaped, folded-dedupe
// against the held selection) APPENDS as a custom id — silent (the ONE
// composed announcement stays the cask-lens activation; the tile appearing IS
// the feedback), never resolving in the lexicon so the palate derivation
// treats it exactly like a retired id (zero contribution — founder-ruled
// 2026-11-06).
//
// Search is instant in-memory narrowing over the already-validated projection
// (NFD + mark-strip + case-fold substring over labels, 120-char cap,
// degenerate queries never throw — `flavor-search.ts` semantics). Lens/search
// state is page-local component state only: zero persistence, zero network,
// zero announcements on render or tile taps. The ONE composed SR
// announcement on cask-lens activation is the PAGE's (via `onCaskLensChange`
// + the house announcement serializer), mirroring the retired expander's
// once-per-false→true-commit discipline — this component only reports the
// transition.
//
// Accessibility: tiles and cask cards are `accessibilityRole="button"`
// Pressables whose host is the ONLY accessible element (composed glyph/label
// children are `accessible={false}` and never separately traversable — the
// merged-element house rule); selected tiles carry amber fill + ✓ +
// `accessibilityState.selected` (color never the sole signal); every control
// meets the 44pt/48dp platform floor; family headers speak the family name
// (the glyph is decorative). Design tokens only; amber stays commitment-only.
import { colors, platformConstants, spacing, typeScale } from "@forgetfuldrinker/design-tokens";
import { SectionLabel } from "@forgetfuldrinker/ui-native";
import { useEffect, useMemo, useRef, useState } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { CASK_LENS } from "../data/flavor-casks.ts";
import {
	collapseCustomFlavorText,
	customIdHeld,
	FLAVOR_CUSTOM_MAX_LENGTH,
	isRetiredFlavorIdShape,
	listCustomFlavorIds,
} from "../data/flavor-custom.ts";
import { flavorOptions } from "../data/flavor-options.ts";
import {
	FLAVOR_QUERY_MAX_LENGTH,
	filterFlavorOptions,
	truncateFlavorQuery,
} from "../data/flavor-search.ts";
import { strings } from "../strings/en.ts";

/** Platform tap-target floor resolver (44pt/48dp) — exported for the render
 * censuses; the component resolves it PER RENDER (the retired capture
 * expander's pattern) so a test-side Platform pin is observable. */
export function resolveFlavorTapTarget(platform: "ios" | "android"): number {
	return platform === "ios" ? platformConstants.tapTarget.minPt : platformConstants.tapTarget.minDp;
}

/** Cask card width inside the horizontal strip (two-plus cards peek). */
const CASK_CARD_WIDTH = 148;

export interface FlavorPickerProps {
	/** The caller-owned flavor-ID selection (held unknown/retired ids ride verbatim). */
	readonly selectedValues: readonly string[];
	readonly onSelectionChange: (values: string[]) => void;
	/** Reports lens changes; Android registers committed changes for owned FIFO delivery. */
	readonly onCaskLensChange?: (caskId: string | null) => void;
	testID?: string;
}

/** The locked family → glyph-cell map (glyphs render as decorative children).
 * Exported additively for the palate page's visual refresh (2026-11-02): the
 * SAME frozen cells feed both surfaces so the flavor families carry ONE
 * visual identity across capture, edit and the palate summary. */
export const FAMILY_GLYPHS: Record<string, string> = {
	Sweet: strings.flavorFamilyGlyphSweet,
	Fruit: strings.flavorFamilyGlyphFruit,
	"Spice & Herbal": strings.flavorFamilyGlyphSpiceHerbal,
	"Floral & Green": strings.flavorFamilyGlyphFloralGreen,
	"Smoke & Earth": strings.flavorFamilyGlyphSmokeEarth,
	"Aged & Woody": strings.flavorFamilyGlyphAgedWoody,
	Grain: strings.flavorFamilyGlyphGrain,
};

/** The frozen cask-name cells keyed by the lens ids (labels never enter the data module). */
const CASK_LABELS: Record<string, string> = {
	"ex-bourbon": strings.flavorCaskExBourbon,
	sherry: strings.flavorCaskSherry,
	"cab-sauvignon": strings.flavorCaskCabSauvignon,
	madeira: strings.flavorCaskMadeira,
	port: strings.flavorCaskPort,
	rum: strings.flavorCaskRum,
};

export function caskLabelFor(caskId: string): string {
	return CASK_LABELS[caskId] ?? caskId;
}

/** Resolved display labels for a cask's signature, in cask order. */
export function caskSignatureLabels(caskId: string): string[] {
	const cask = CASK_LENS.find((entry) => entry.id === caskId);
	if (!cask) return [];
	const labelById = new Map(flavorOptions.options.map((option) => [option.id, option.label]));
	return cask.flavorIds.flatMap((id) => {
		const label = labelById.get(id);
		return typeof label === "string" && label.length > 0 ? [label] : [];
	});
}

/** The ONE composed lens-announcement utterance: frozen template + cask name +
 * resolved flavor labels (verbatim function replacement — never a string
 * replacement that could expand `$` patterns). */
export function composeCaskLensAnnouncement(caskId: string): string {
	const labels = caskSignatureLabels(caskId).join(", ");
	return strings.flavorCaskLensAnnouncementTemplate
		.replace("{cask}", () => caskLabelFor(caskId))
		.replace("{flavors}", () => labels);
}

export function FlavorPicker({
	selectedValues,
	onSelectionChange,
	onCaskLensChange,
	testID = "flavor-picker",
}: FlavorPickerProps) {
	const tapTargetMin = resolveFlavorTapTarget(Platform.OS === "ios" ? "ios" : "android");
	const [query, setQuery] = useState("");
	const [activeCaskId, setActiveCaskId] = useState<string | null>(null);
	const committedCask = useRef<string | null>(null);
	const handoff = useRef<{
		live: boolean;
		frame: number | null;
		queue: Array<() => void>;
	} | null>(null);

	useEffect(() => {
		const owner = { live: true, frame: null as number | null, queue: [] as Array<() => void> };
		handoff.current = owner;
		return () => {
			owner.live = false;
			if (owner.frame !== null) cancelAnimationFrame(owner.frame);
			owner.queue.length = 0;
		};
	}, []);

	useEffect(() => {
		if (Platform.OS !== "android" || committedCask.current === activeCaskId) return;
		committedCask.current = activeCaskId;
		const owner = handoff.current;
		if (!owner || !onCaskLensChange) return;
		// Register only committed selected/grid transitions. Capture each one,
		// including silent clears, so later commits cannot replace its payload.
		owner.queue.push(() => onCaskLensChange(activeCaskId));
		if (owner.frame !== null) return;
		// This yields beyond the React commit; it does not acknowledge native
		// mount/event delivery or TalkBack speech completion.
		owner.frame = requestAnimationFrame(() => {
			owner.frame = null;
			for (const deliver of owner.queue.splice(0)) {
				if (!owner.live) break;
				deliver();
			}
		});
	}, [activeCaskId, onCaskLensChange]);

	const labelById = useMemo(
		() => new Map(flavorOptions.options.map((option) => [option.id, option.label])),
		[],
	);

	const activeCask =
		activeCaskId === null ? null : (CASK_LENS.find((c) => c.id === activeCaskId) ?? null);

	// Instant in-memory narrowing over the displayed corpus (families mode or
	// the active cask's signatures). Empty families hide themselves; a query
	// with zero matches renders the single frozen no-match line — never
	// invented copy, never a spinner.
	const normalizedQuery = collapseCustomFlavorText(query);
	const familyBlocks = useMemo(() => {
		if (activeCask) return [];
		return flavorOptions.families
			.map(({ family, options }) => ({
				family,
				options: filterFlavorOptions(options, normalizedQuery),
			}))
			.filter((block) => block.options.length > 0);
	}, [activeCask, normalizedQuery]);

	const lensOptions = useMemo(() => {
		if (!activeCask) return [];
		const corpus = activeCask.flavorIds.map((id) => ({
			id,
			label: labelById.get(id) ?? "",
		}));
		return filterFlavorOptions(corpus, normalizedQuery);
	}, [activeCask, normalizedQuery, labelById]);

	const queryText = typeof query === "string" ? query : "";
	const searching = queryText.trim().length > 0;
	const noMatches = searching && familyBlocks.length === 0 && lensOptions.length === 0;

	// Held customs: the free-text ids render as selected "Your flavors" tiles
	// (tap-to-remove), computed from the CALLER's selection against the
	// bundled projection — zero persistence, zero lexicon mutation.
	const customIds = useMemo(
		() =>
			listCustomFlavorIds(
				selectedValues,
				flavorOptions.options.map((option) => option.id),
			),
		[selectedValues],
	);

	// The zero-corpus-match Add affordance: ONLY when the whole bundled corpus
	// has no match (lens-independent — a lens-narrowing miss is not a corpus
	// miss: clear the lens instead), the collapsed candidate is nonblank and
	// within the 40-char cap (a longer query keeps the no-match line — never a
	// silent truncation), never `flavor-`-shaped (customs can never masquerade
	// as canonical ids), and not already held under a folded variant.
	const addCandidate = normalizedQuery;
	const corpusHasMatch =
		searching && filterFlavorOptions(flavorOptions.options, addCandidate).length > 0;
	const canAddCustom =
		searching &&
		!corpusHasMatch &&
		addCandidate.length > 0 &&
		addCandidate.length <= FLAVOR_CUSTOM_MAX_LENGTH &&
		!isRetiredFlavorIdShape(addCandidate) &&
		!customIdHeld(selectedValues, addCandidate);
	const addCustomLabel = canAddCustom
		? strings.flavorSearchAddTemplate.replace("{query}", () => addCandidate)
		: "";
	const addCustomFlavor = () => {
		if (!canAddCustom) return;
		// SILENT: the customs tile appearing IS the feedback (the ONE composed
		// announcement on the picker stays the cask-lens activation; the
		// 2026-11-01 founder ruling holds).
		onSelectionChange([...selectedValues, addCandidate]);
	};

	const onQueryChange = (next: string) => {
		// The 120 cap is enforced twice (TextInput maxLength + defensive state
		// truncation) — the catalog search field precedent.
		setQuery(truncateFlavorQuery(next));
	};

	const clearQuery = () => {
		setQuery("");
	};

	const toggleCask = (caskId: string) => {
		const next = activeCaskId === caskId ? null : caskId;
		setActiveCaskId(next);
		// Android reports from the committed transition above. Preserve the
		// existing input-time callback on iOS; both pages retain their serializer.
		if (Platform.OS !== "android") onCaskLensChange?.(next);
	};

	const toggleFlavor = (id: string) => {
		const selected = selectedValues.includes(id);
		onSelectionChange(
			selected ? selectedValues.filter((value) => value !== id) : [...selectedValues, id],
		);
	};

	const renderTile = (id: string, label: string) => {
		const selected = selectedValues.includes(id);
		return (
			<Pressable
				key={id}
				testID={`flavor-tile-${id}`}
				accessibilityRole="button"
				accessibilityLabel={label}
				accessibilityState={{ selected }}
				style={({ pressed }) => [
					styles.tile,
					{ minHeight: tapTargetMin },
					selected ? styles.tileSelected : styles.tileDefault,
					pressed && styles.tilePressed,
				]}
				onPress={() => toggleFlavor(id)}
			>
				<Text accessible={false} style={[styles.tileLabel, selected && styles.tileLabelSelected]}>
					{label}
				</Text>
				{selected ? (
					<Text
						accessible={false}
						testID={`flavor-tile-checkmark-${id}`}
						style={styles.tileCheckmark}
					>
						{strings.flavorTileCheckmark}
					</Text>
				) : null}
			</Pressable>
		);
	};

	return (
		<View testID={testID} style={styles.root}>
			<View accessible={false} style={styles.searchUnit} testID="flavor-search-unit">
				<TextInput
					testID="flavor-search-field"
					accessibilityLabel={strings.flavorSearchFieldLabel}
					placeholder={strings.flavorSearchPlaceholder}
					placeholderTextColor={colors.textMuted}
					style={[styles.searchField, { minHeight: tapTargetMin }]}
					value={queryText}
					onChangeText={onQueryChange}
					maxLength={FLAVOR_QUERY_MAX_LENGTH}
					autoCorrect={false}
				/>
				{queryText.length > 0 ? (
					<Pressable
						testID="flavor-search-clear"
						accessibilityRole="button"
						accessibilityLabel={strings.flavorSearchClearLabel}
						style={({ pressed }) => [
							styles.searchClear,
							{ minWidth: tapTargetMin, minHeight: tapTargetMin },
							pressed && styles.searchClearPressed,
						]}
						onPress={clearQuery}
					>
						<Text accessible={false} style={styles.searchClearGlyph}>
							{strings.flavorSearchClearGlyph}
						</Text>
					</Pressable>
				) : null}
			</View>

			{customIds.length > 0 ? (
				<View style={styles.familyBlock}>
					<View style={styles.familyHeader}>
						<Text accessible={false} style={styles.familyGlyph}>
							{strings.flavorCustomGlyph}
						</Text>
						{/* Distinct testID: the customs group stays out of the
						page-level section-label censuses (the 4.7 form's
						8-label verification order stays byte-pinned) and out of
						the seven-family censuses by name ("Your flavors" is not
						a FLAVOR_FAMILIES member). */}
						<SectionLabel
							label={strings.flavorCustomFamilyLabel}
							testID="flavor-custom-family-label"
						/>
					</View>
					<View style={styles.tileGrid}>{customIds.map((id) => renderTile(id, id))}</View>
				</View>
			) : null}

			<SectionHeader label={strings.flavorCaskSectionLabel} />
			<ScrollView
				horizontal
				testID="flavor-cask-strip"
				showsHorizontalScrollIndicator={false}
				keyboardShouldPersistTaps="handled"
				style={styles.caskStrip}
				contentContainerStyle={styles.caskStripContent}
			>
				{CASK_LENS.map((cask) => {
					const active = activeCaskId === cask.id;
					return (
						<Pressable
							key={cask.id}
							testID={`flavor-cask-${cask.id}`}
							accessibilityRole="button"
							accessibilityLabel={caskLabelFor(cask.id)}
							accessibilityState={{ selected: active }}
							style={({ pressed }) => [
								styles.caskCard,
								{ minHeight: tapTargetMin },
								active ? styles.caskCardActive : styles.caskCardDefault,
								pressed && styles.caskCardPressed,
							]}
							onPress={() => toggleCask(cask.id)}
						>
							<Text accessible={false} style={styles.caskGlyph}>
								{strings.flavorCaskGlyph}
							</Text>
							<Text accessible={false} style={[styles.caskName, active && styles.caskNameActive]}>
								{caskLabelFor(cask.id)}
							</Text>
							<Text
								accessible={false}
								style={[styles.caskSignature, active && styles.caskSignatureActive]}
							>
								{caskSignatureLabels(cask.id).join(" · ")}
							</Text>
						</Pressable>
					);
				})}
			</ScrollView>

			{activeCask ? (
				<View style={styles.tileGrid}>
					{lensOptions.map((option) => renderTile(option.id, option.label))}
				</View>
			) : (
				familyBlocks.map((block) => (
					<View key={block.family} style={styles.familyBlock}>
						<View style={styles.familyHeader}>
							<Text accessible={false} style={styles.familyGlyph}>
								{FAMILY_GLYPHS[block.family]}
							</Text>
							{/* Distinct testID: the picker's family sub-labels stay
							out of the page-level section-label censuses (the edit
							form's 8-label verification order is byte-pinned). */}
							<SectionLabel label={block.family} testID="flavor-family-label" />
						</View>
						<View style={styles.tileGrid}>
							{block.options.map((option) => renderTile(option.id, option.label))}
						</View>
					</View>
				))
			)}

			{noMatches ? (
				<Text testID="flavor-search-no-match" style={styles.noMatch}>
					{strings.flavorSearchNoMatch}
				</Text>
			) : null}

			{canAddCustom ? (
				<Pressable
					testID="flavor-search-add-custom"
					accessibilityRole="button"
					accessibilityLabel={addCustomLabel}
					style={({ pressed }) => [
						styles.addCustom,
						{ minHeight: tapTargetMin },
						pressed && styles.addCustomPressed,
					]}
					onPress={addCustomFlavor}
				>
					<Text accessible={false} style={styles.addCustomLabel}>
						{addCustomLabel}
					</Text>
				</Pressable>
			) : null}
		</View>
	);
}

function SectionHeader({ label }: { label: string }) {
	return (
		<Text accessibilityRole="header" style={styles.sectionHeader}>
			{label}
		</Text>
	);
}

const styles = StyleSheet.create({
	root: {
		gap: spacing["space-md"],
	},
	searchUnit: {
		flexDirection: "row",
		alignItems: "center",
		gap: spacing["space-2xs"],
	},
	searchField: {
		flex: 1,
		paddingHorizontal: spacing["space-sm"],
		backgroundColor: colors.bgSurface,
		borderColor: colors.borderHairline,
		borderWidth: 1,
		borderRadius: spacing["space-xs"],
		color: colors.textPrimary,
		fontSize: typeScale["text-md"],
	},
	searchClear: {
		alignItems: "center",
		justifyContent: "center",
	},
	searchClearPressed: {
		opacity: 0.7,
	},
	searchClearGlyph: {
		color: colors.textMuted,
		fontSize: typeScale["text-md"],
	},
	sectionHeader: {
		fontSize: typeScale["text-xs"],
		fontWeight: "600",
		letterSpacing: platformConstants.typography.trackingWidePt,
		textTransform: "uppercase",
		color: colors.textMuted,
	},
	caskStrip: {
		flexGrow: 0,
	},
	caskStripContent: {
		gap: spacing["space-sm"],
		paddingVertical: spacing["space-2xs"],
	},
	caskCard: {
		width: CASK_CARD_WIDTH,
		borderRadius: spacing["space-sm"],
		borderWidth: StyleSheet.hairlineWidth,
		paddingHorizontal: spacing["space-sm"],
		paddingVertical: spacing["space-sm"],
		gap: spacing["space-2xs"],
	},
	caskCardDefault: {
		backgroundColor: colors.bgSurface,
		borderColor: colors.borderHairline,
	},
	caskCardActive: {
		backgroundColor: colors.accent,
		borderColor: colors.accent,
	},
	caskCardPressed: {
		backgroundColor: colors.accentPress,
	},
	caskGlyph: {
		fontSize: typeScale["text-lg"],
	},
	caskName: {
		color: colors.textPrimary,
		fontSize: typeScale["text-md"],
		fontWeight: "500",
	},
	caskNameActive: {
		color: colors.onAccent,
	},
	caskSignature: {
		color: colors.textMuted,
		fontSize: typeScale["text-xs"],
	},
	caskSignatureActive: {
		// Muted gray on the amber active card fails contrast — the signature
		// rides onAccent with the name when the card is the commitment state.
		color: colors.onAccent,
	},
	familyBlock: {
		gap: spacing["space-2xs"],
	},
	familyHeader: {
		flexDirection: "row",
		alignItems: "center",
		gap: spacing["space-2xs"],
	},
	familyGlyph: {
		fontSize: typeScale["text-md"],
	},
	tileGrid: {
		flexDirection: "row",
		flexWrap: "wrap",
		justifyContent: "space-between",
		gap: spacing["space-xs"],
	},
	tile: {
		width: "48%",
		borderRadius: spacing["space-sm"],
		borderWidth: StyleSheet.hairlineWidth,
		paddingHorizontal: spacing["space-sm"],
		paddingVertical: spacing["space-sm"],
		alignItems: "center",
		justifyContent: "center",
		flexDirection: "row",
		gap: spacing["space-2xs"],
	},
	tileDefault: {
		backgroundColor: colors.bgSurface,
		borderColor: colors.borderHairline,
	},
	tileSelected: {
		backgroundColor: colors.accent,
		borderColor: colors.accent,
	},
	tilePressed: {
		backgroundColor: colors.accentPress,
	},
	tileLabel: {
		color: colors.textPrimary,
		fontSize: typeScale["text-md"],
		fontWeight: "500",
		textAlign: "center",
	},
	tileLabelSelected: {
		color: colors.onAccent,
	},
	tileCheckmark: {
		fontSize: typeScale["text-md"],
		fontWeight: "600",
		color: colors.onAccent,
	},
	noMatch: {
		color: colors.textMuted,
		fontSize: typeScale["text-md"],
	},
	addCustom: {
		alignItems: "center",
		justifyContent: "center",
		borderRadius: spacing["space-sm"],
		borderWidth: StyleSheet.hairlineWidth,
		borderColor: colors.borderHairline,
		backgroundColor: colors.bgSurface,
		paddingHorizontal: spacing["space-sm"],
		paddingVertical: spacing["space-xs"],
	},
	addCustomPressed: {
		backgroundColor: colors.accentPress,
	},
	addCustomLabel: {
		color: colors.textPrimary,
		fontSize: typeScale["text-md"],
		fontWeight: "500",
		textAlign: "center",
	},
});
