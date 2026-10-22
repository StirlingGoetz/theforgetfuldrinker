import { colors, spacing, typeScale } from "@forgetfuldrinker/design-tokens";
import type { Verdict } from "@forgetfuldrinker/domain";
import {
	ActionBar,
	BipolarSlider,
	ChipGroup,
	DrillInHeader,
	QuietError,
	SectionLabel,
	VerdictSelector,
} from "@forgetfuldrinker/ui-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";

import {
	type EntryDetailSliderAxis,
	projectEntryDetail,
} from "../../src/data/entry-detail-projection.ts";
import { type EntryRow, readEntryRow } from "../../src/data/entry-read.ts";
import { flavorOptions } from "../../src/data/flavor-options.ts";
import { getOriginDisplayLabel } from "../../src/data/origin-options.ts";
import { createStoreQuery } from "../../src/data/runtime-access.ts";
import { decideExitAction } from "../../src/navigation/exit-destination.ts";
import { strings } from "../../src/strings/en.ts";

// Story 4.5 (FR-19/FR-20; 2.2 spec §2–6) — the complete fresh read view body
// over the shipped 2.4 single-doorway infrastructure: the ID arrives from ROUTE
// PARAMS ONLY, `useFocusEffect` re-reads on mount/param-change/focus-return
// with `cancelled` stale suppression, and the DrillInHeader back chrome stays.
// Story 4.6 (FR-21/FR-22) adds the action chrome and the gated entry-missing
// arm: exactly two pinned action-bar actions (↑ Share / ✎ Edit, entry-ID-only
// handoffs), OS-native notes copy via `selectable`, and the full-page Quiet
// Error "This entry can't be found." + Back behind the monotonic
// firstReadLanded gate — never blank, never a crash, never the internal code.
// The body renders ONLY current truth, freshly projected per open: sparse by
// default (absent = absent, no empty furniture, no CTAs), read-mode DS
// consumption, one scroll container (UX-DR4), OS font scaling honored to 130%
// (FR-19/20, NFR-3/8/12). No spinner, no toast, no other actions.

const TYPE_LABELS = {
	scotch: strings.logTypeScotch,
	bourbon: strings.logTypeBourbon,
	rye: strings.logTypeRye,
	rum: strings.logTypeRum,
	irish: strings.logTypeIrish,
	american_single_malt: strings.logTypeAmericanSingleMalt,
	japanese: strings.logTypeJapanese,
	canadian: strings.logTypeCanadian,
	world_whisky: strings.logTypeWorldWhisky,
	other: strings.catalogTypeOther,
} as const;

const FLAVOR_LABEL_BY_ID = new Map(flavorOptions.options.map((tag) => [tag.id, tag.label]));

// The injected projection options (catalog-projection precedent): every
// localized label and template is caller-owned; the projection stays copy-free.
const DETAIL_PROJECTION_OPTIONS = {
	typeLabels: TYPE_LABELS,
	fallbackTemplate: strings.entryNameFallback,
	loggedTemplate: strings.entryDetailLoggedTemplate,
	originLabelFor: getOriginDisplayLabel,
	flavorLabelFor: (tagId: string) => FLAVOR_LABEL_BY_ID.get(tagId) ?? null,
};

// The locked NFR-8 icon set — byte-identical to the catalog display projection
// and capture maps (page-owned precedent; the vocabulary itself comes from the
// domain owner, never re-declared).
const VERDICT_DISPLAY_ICONS: Record<Verdict, string> = {
	Disliked: "👎",
	Fine: "😐",
	Liked: "👍",
	Loved: "⭐",
};

// Axis wiring mirrors capture exactly: the projection axis id → the endpoint
// labels of its stored column, consumed from the string table.
const INTENSITY_AXES: ReadonlyArray<{
	id: EntryDetailSliderAxis;
	left: string;
	right: string;
}> = [
	{ id: "sweetDry", left: strings.logIntensitySweet, right: strings.logIntensityDry },
	{ id: "lightFull", left: strings.logIntensityLight, right: strings.logIntensityFull },
	{ id: "smoothPunchy", left: strings.logIntensitySmooth, right: strings.logIntensityPunchy },
];

/**
 * The plain-language SR position, composed exactly as capture composes it
 * (log/new.tsx): endpoints verbatim, the midway template, else the closer-to
 * template against the nearer pole. Never percentages, never a numeric value,
 * never "adjustable" — read rows are text, not controls. The unanswered
 * template stays unused on this page: unanswered sliders are absent rows.
 */
function intensityValueText(value: number, left: string, right: string): string {
	return value === 0
		? left
		: value === 1
			? right
			: value === 0.5
				? strings.logIntensityMidway.replace("{left}", left).replace("{right}", right)
				: strings.logIntensityCloser.replace("{pole}", value < 0.5 ? left : right);
}

// Identity scaling (AC3a): text-3xl bold is the default; text-2xl is the ONLY
// permitted reduction (long names — the static length rule below approximates
// the spec "only if truncation would otherwise occur"); the name always wraps
// (no numberOfLines, no ellipsis) and OS font scaling is never disabled.
const NAME_REDUCTION_LENGTH = 40;

export default function EntryDetailScreen() {
	// The doorway single input is typed at the param (the [id] segment is a
	// required string: the route cannot exist without it — the runtime
	// undefined guard below stays as a safety net, never a contract).
	const { id } = useLocalSearchParams<{ id: string }>();
	const [row, setRow] = useState<EntryRow | null>(null);
	// T10 (4.4 catalog first-read-landed precedent): a monotonic page-local gate
	// set at the FIRST read commit (success OR failure) and never reset — before
	// it lands the page is bare drill-in chrome (never the error, never found
	// furniture, never the action bar); return-focus re-reads hold the previous
	// state until the suppressed commit lands.
	const [firstReadLanded, setFirstReadLanded] = useState(false);

	// The detail screen can BE the navigation root: a cold deep link
	// (`forgetfuldrinker://entry/<id>`) or a notification-style open mounts it
	// with no history behind it, so a bare `router.back()` leaves expo-router
	// with nothing to pop and the exit does nothing. Every exit on this page —
	// the pre-commit bare chrome, the not-found arm's Quiet Error action, and
	// the found body's chrome — rides this ONE decision (the capture-flow
	// precedent): history present ⇒ back; this screen is the root ⇒ replace onto
	// the home Catalog, so no arm is ever a dead end.
	const exitDetail = useCallback(() => {
		const action = decideExitAction(router.canGoBack() === true);
		if (action.kind === "back") {
			router.back();
			return;
		}
		router.replace(action.destination);
	}, []);

	// The spec single-doorway pin is "ON MOUNT/FOCUS re-reads via the entry
	// read seam" (Task 4; AD-13 "parents re-read on return") — useFocusEffect is
	// the faithful channel for ALL THREE of its halves: a screen mounts focused
	// (the mount re-read), an id change while focused re-renders and re-runs it
	// (the param-change re-read), and a FOCUS RETURN while the stack keeps this
	// screen mounted re-runs it (the return-from-child re-read). A plain
	// useEffect([id]) pinned only the first two — the step-7 EC-5 finding: a
	// return from a child route would then hold a stale detail body. Story 4.5
	// keeps this lifecycle byte-compatible and replaces only the body slot.
	useFocusEffect(
		useCallback(() => {
			if (id === undefined) return; // vacuous ids never reach the store
			let cancelled = false;
			void readEntryRow(createStoreQuery(), id).then(
				(r) => {
					if (!cancelled) {
						setRow(r);
						setFirstReadLanded(true); // the FIRST commit (either shape) opens the gate
					}
				},
				() => {
					// A rejected statement is the not-found shape at this seam —
					// the screen owns this rendering: the full-page Quiet Error
					// (FR-22; 4.6's verified replacement for the 4.5 placeholder).
					if (!cancelled) {
						setRow(null);
						setFirstReadLanded(true);
					}
				},
			);
			return () => {
				cancelled = true;
			};
		}, [id]),
	);

	// FR-21 (T7/T8): the entry-ID-only handoffs — the destinations are the 4.6
	// placeholder stubs (4.7 owns the edit body; E6 the share flow). The
	// closures are referentially stable across re-renders (4.1 lesson; the
	// render suite pins the identity).
	const openShare = useCallback(() => {
		if (id !== undefined) router.push(`/entry/${encodeURIComponent(id)}/share`);
	}, [id]);
	const openEdit = useCallback(() => {
		if (id !== undefined) router.push(`/entry/${encodeURIComponent(id)}/edit`);
	}, [id]);

	// Fresh projection per read commit — the body can never outlive its row.
	const display = useMemo(
		() => (row === null ? null : projectEntryDetail(row, DETAIL_PROJECTION_OPTIONS)),
		[row],
	);

	// T10 — pre-first-commit: bare drill-in chrome ONLY. No error, no found
	// furniture, no action bar (the false-state paint the 4.5 placeholder arm
	// made on every open is fenced here; the gate never resets).
	if (!firstReadLanded) {
		return (
			<View className="flex-1 bg-bg-base">
				<DrillInHeader
					exit={{
						kind: "back",
						accessibilityLabel: strings.backActionLabel,
						onPress: exitDetail,
					}}
				/>
			</View>
		);
	}

	// FR-22 (T2/T3) — the entry-missing/corrupt arm: a not-found or rejected
	// read (row === null) AND an unreadable row (defensive parse → projection
	// null) funnel to the SAME full-page Quiet Error — frozen message + Back,
	// never a blank page, never a crash; the internal ERR_ENTRY_NOT_FOUND code
	// never renders (the component has no code prop).
	if (display === null) {
		return (
			<View className="flex-1 bg-bg-base">
				<DrillInHeader
					exit={{
						kind: "back",
						accessibilityLabel: strings.backActionLabel,
						onPress: exitDetail,
					}}
				/>
				<QuietError
					variant="full-page"
					message={strings.errorEntryNotFound}
					action={{
						label: strings.errorEntryNotFoundAction,
						onPress: exitDetail,
					}}
				/>
			</View>
		);
	}

	const nameFontSize =
		display.displayName.length > NAME_REDUCTION_LENGTH
			? typeScale["text-2xl"]
			: typeScale["text-3xl"];
	const typeOriginLine = [display.typeLabel, display.originLabel].filter(Boolean).join(" · ");

	return (
		<View className="flex-1 bg-bg-base">
			<DrillInHeader
				exit={{
					kind: "back",
					accessibilityLabel: strings.backActionLabel,
					onPress: exitDetail,
				}}
			/>
			<ScrollView className="flex-1" contentContainerStyle={styles.content}>
				{/* 2 · Identity block: the verdict word carries the meaning; the
				    icon is decorative (exposed to no accessible label of its own). */}
				<View style={styles.identityBlock}>
					<VerdictSelector
						mode="display"
						testID="entry-detail-verdict"
						value={display.verdict}
						options={[
							{
								value: display.verdict,
								word: display.verdict,
								icon: VERDICT_DISPLAY_ICONS[display.verdict],
								accessibilityLabel: display.verdict,
							},
						]}
					/>
					<Text testID="entry-detail-name" style={[styles.entryName, { fontSize: nameFontSize }]}>
						{display.displayName}
					</Text>
					{typeOriginLine.length > 0 ? (
						<Text testID="entry-detail-type-origin" style={styles.typeOrigin}>
							{typeOriginLine}
						</Text>
					) : null}
					<Text testID="entry-detail-date" style={styles.loggedDate}>
						{display.loggedLabel}
					</Text>
				</View>
				{/* 3 · What I tasted: one grouped non-interactive read list. */}
				{display.flavors.length > 0 ? (
					<View style={styles.section}>
						<SectionLabel
							label={strings.entryDetailTastedLabel}
							testID="entry-detail-flavors-label"
						/>
						<ChipGroup
							mode="read"
							testID="entry-detail-flavor-chips"
							accessibilityLabel={strings.entryDetailTastedLabel}
							options={display.flavors.map((label, index) => ({
								id: `entry-detail-flavor-${index}`,
								label,
							}))}
							selectedValues={display.flavors.map(
								(_label, index) => `entry-detail-flavor-${index}`,
							)}
						/>
					</View>
				) : null}
				{/* 4 · How intense: one read-mode row per PRESENT value. */}
				{display.intensity.length > 0 ? (
					<View style={styles.section}>
						<SectionLabel
							label={strings.entryDetailIntensityLabel}
							testID="entry-detail-sliders-label"
						/>
						{display.intensity.map(({ id: axisId, value }) => {
							const axis = INTENSITY_AXES.find((candidate) => candidate.id === axisId);
							if (axis === undefined) return null;
							return (
								<BipolarSlider
									key={axisId}
									mode="read"
									testID={`entry-detail-slider-${axisId}`}
									value={value}
									leftLabel={axis.left}
									rightLabel={axis.right}
									accessibilityLabel={strings.logIntensityAxis
										.replace("{left}", axis.left)
										.replace("{right}", axis.right)}
									getValueText={() => intensityValueText(value, axis.left, axis.right)}
								/>
							);
						})}
					</View>
				) : null}
				{/* 5 · My notes: body text preserving author line breaks. */}
				{display.notes !== null ? (
					<View style={styles.section}>
						<SectionLabel label={strings.entryDetailNotesLabel} testID="entry-detail-notes-label" />
						<Text testID="entry-detail-notes-body" style={styles.notesBody} selectable>
							{display.notes}
						</Text>
					</View>
				) : null}
				{/* 6 · Details: rows render only when the field has a value (v1: price). */}
				{display.pricePaid !== null ? (
					<View style={styles.section}>
						<SectionLabel
							label={strings.entryDetailDetailsLabel}
							testID="entry-detail-details-label"
						/>
						<View testID="entry-detail-price" style={styles.detailRow}>
							<Text style={styles.detailLabel}>{strings.entryDetailPricePaidLabel}</Text>
							<Text style={styles.detailValue}>{display.pricePaid}</Text>
						</View>
					</View>
				) : null}
			</ScrollView>
			{/* FR-21 (UX-DR7; 2.2 spec §7) — the pinned contextual action bar:
			    exactly two calm equal-width actions, consumed UNMODIFIED (the DS
			    owns the 56dp + safe-area geometry and the icon-with-label rule);
			    the entry-ID-only handoffs push the /share and /edit stubs. */}
			<ActionBar
				actions={[
					{
						key: "share",
						label: strings.entryDetailShareLabel,
						icon: strings.entryDetailShareIcon,
						onPress: openShare,
					},
					{
						key: "edit",
						label: strings.entryDetailEditLabel,
						icon: strings.entryDetailEditIcon,
						onPress: openEdit,
					},
				]}
			/>
		</View>
	);
}

const styles = StyleSheet.create({
	content: {
		paddingHorizontal: spacing["space-md"],
		paddingTop: spacing["space-2xl"],
		paddingBottom: spacing["space-2xl"],
		gap: spacing["space-2xl"],
	},
	identityBlock: {
		alignItems: "center",
		gap: spacing["space-2xs"],
	},
	entryName: {
		fontWeight: "700",
		color: colors.textPrimary,
		textAlign: "center",
	},
	typeOrigin: {
		fontSize: typeScale["text-md"],
		color: colors.textMuted,
		textAlign: "center",
	},
	loggedDate: {
		fontSize: typeScale["text-sm"],
		color: colors.textMuted,
		textAlign: "center",
	},
	section: {
		alignItems: "stretch",
	},
	notesBody: {
		fontSize: typeScale["text-md"],
		color: colors.textPrimary,
	},
	detailRow: {
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
		paddingVertical: spacing["space-xs"],
	},
	detailLabel: {
		fontSize: typeScale["text-sm"],
		color: colors.textMuted,
	},
	detailValue: {
		fontSize: typeScale["text-md"],
		color: colors.textPrimary,
	},
});
