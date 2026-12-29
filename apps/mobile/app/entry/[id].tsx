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
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, View } from "react-native";

import { createBackupSnapshotReader } from "../../src/data/backup-read.ts";
import { createEntryDeleteRuntime, type EntryDeleteRuntime } from "../../src/data/entry-delete.ts";
import {
	type EntryDetailSliderAxis,
	projectEntryDetail,
} from "../../src/data/entry-detail-projection.ts";
import { type EntryRow, readEntryRow } from "../../src/data/entry-read.ts";
import { flavorOptions } from "../../src/data/flavor-options.ts";
import { getOriginDisplayLabel } from "../../src/data/origin-options.ts";
import { createStoreQuery, getStoreRuntime } from "../../src/data/runtime-access.ts";
import { readJournal } from "../../src/journal.ts";
import { finishLabels } from "../../src/log/journal.tsx";
import { decideExitAction } from "../../src/navigation/exit-destination.ts";
import {
	createAutoSnapshotEnqueuer,
	createPersistedReferenceFilePort,
} from "../../src/services/backup/auto-snapshot.ts";
import {
	readRecordOwnedSnapshotMeta,
	serializeSnapshot,
} from "../../src/services/backup/serializer.ts";
import { strings } from "../../src/strings/en.ts";

// Story 4.5 (FR-19/FR-20; 2.2 spec §2–6) — the complete fresh read view body
// over the shipped 2.4 single-doorway infrastructure: the ID arrives from ROUTE
// PARAMS ONLY, `useFocusEffect` re-reads on mount/param-change/focus-return
// with `cancelled` stale suppression, and the DrillInHeader back chrome stays.
// Story 4.6 (FR-21/FR-22) adds the action chrome and the gated entry-missing
// arm: pinned action-bar actions (↑ Share / ✎ Edit, entry-ID-only handoffs),
// OS-native notes copy via `selectable`, and the full-page Quiet
// Error "This entry can't be found." + Back behind the monotonic
// firstReadLanded gate — never blank, never a crash, never the internal code.
// The body renders ONLY current truth, freshly projected per open: sparse by
// default (absent = absent, no empty furniture, no CTAs), read-mode DS
// consumption, one scroll container (UX-DR4), OS font scaling honored to 130%
// (FR-19/20, NFR-3/8/12). No spinner, no toast, no other actions.
//
// Story delete-logged-pour (2026-11-06 founder request; PRD FR-21's v1
// "no delete" exclusion is superseded by this request): the bar gains its
// THIRD action — Delete, LAST after Share and Edit — behind ONE OS-native
// confirm (the 4.8 discard precedent: Keep safe / Delete destructive, the
// one-dialog latch, Android onDismiss acts as Keep and re-arms). The
// committed delete is ONE guarded FIFO job on `StoreRuntime.writeQueue` via
// `entry-delete.ts` (BEGIN → DELETE the one row → COMMIT, best-effort
// ROLLBACK that never masks the original error); success exits through the
// page's `exitDetail` decision with NO announcement (the updated Catalog IS
// the confirmation), and the committed delete re-arms the 7.2 backup
// snapshot through the enqueuer's additive `onRecordMutation` entry point
// (founder decision A — restore never resurrects a deleted pour). A failed
// delete renders the page's full-page Quiet Error arm (frozen additive copy,
// ERR_ENTRY_WRITE_FAILED never rendered; Try again = one user-initiated
// retry of the held id; Back exits). No undo, no trash, no second doorway.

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
	// Story delete-logged-pour: the delete-failure arm's display state — set
	// ONLY by a failed destructive delete (the page's ONLY error surface for
	// that path; the read-missing arm above stays a separate funnel). It dies
	// with the screen: the failure arm's only exits are Try again and Back.
	// A param change keeps this screen MOUNTED for a DIFFERENT entry (the 4.6
	// contract): reset the arm when the route id changes so a failure against
	// one pour can never render for another.
	const [deleteFailed, setDeleteFailed] = useState(false);
	const paramChangeIdRef = useRef(id);
	useEffect(() => {
		if (paramChangeIdRef.current !== id) {
			paramChangeIdRef.current = id;
			setDeleteFailed(false);
		}
	}, [id]);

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

	// ─── Story delete-logged-pour: the confirmed destructive delete ───
	// The delete runtime composes on the SAME boot-scoped singletons as the
	// 3.9/4.8 write seams (AD-14: one long-lived connection, one single-writer
	// queue); the composition-root failure channel stays silent, observed,
	// counted. The 7.2 backup enqueuer rides the SAME per-mount composition
	// pattern as the edit page (founder decision A): a committed delete calls
	// its ADDITIVE `onRecordMutation` entry point — timestamp-only shape,
	// FIFO-dispatched entry read, THE process-level writer instance — so the
	// deleted pour leaves the next snapshot. The enqueuer ref is deliberately
	// NOT cleared on cleanup: a delete that commits after an early exit still
	// refreshes the backup (the enqueuer is fire-and-forget over boot-scoped
	// singletons and touches no React state), while the delete runtime — the
	// failure arm's retry surface — dies with the page.
	const deleteRuntimeRef = useRef<EntryDeleteRuntime | null>(null);
	const autoSnapshotRef = useRef<ReturnType<typeof createAutoSnapshotEnqueuer> | null>(null);
	const pageAliveRef = useRef(true);
	// The in-flight guard (the 4.8 saveBusy precedent): a confirm-Delete tap
	// while a delete transaction is still running is a SILENT NO-OP — the FIFO
	// job owns the write; the guard releases in a `finally` on every settle.
	const deleteBusyRef = useRef(false);
	useEffect(() => {
		pageAliveRef.current = true;
		const runtime = getStoreRuntime();
		if (!runtime) return;
		const autoSnapshot = createAutoSnapshotEnqueuer({
			meta: runtime.meta,
			readEntries: createBackupSnapshotReader(createStoreQuery()).readEntries,
			readRecordMeta: () => readRecordOwnedSnapshotMeta(runtime.meta),
			serialize: serializeSnapshot,
			filePort: createPersistedReferenceFilePort(runtime.meta),
			clock: () => new Date().toISOString(),
			writeQueue: runtime.writeQueue,
		});
		const deletes = createEntryDeleteRuntime({
			database: runtime.database,
			writeQueue: runtime.writeQueue,
		});
		deletes.setDeleteErrorObserver(() => undefined);
		deleteRuntimeRef.current = deletes;
		autoSnapshotRef.current = autoSnapshot;
		return () => {
			deletes.setDeleteErrorObserver(null);
			deleteRuntimeRef.current = null;
			pageAliveRef.current = false;
		};
	}, []);

	const performDelete = useCallback(async () => {
		const deletes = deleteRuntimeRef.current;
		if (deletes === null || id === undefined || deleteBusyRef.current) return;
		deleteBusyRef.current = true;
		// The pour IS deleted once the transaction commits: a throw in the
		// post-commit lines (the snapshot refresh, the exit) must never arm
		// the "still saved" failure arm below — that copy would lie.
		let committed = false;
		try {
			const outcome = await deletes.deleteEntry(id);
			if (outcome === "cancelled") return;
			committed = true;
			// Committed: the founder-decision-A snapshot refresh fires regardless
			// of page liveness (the record mutated); the exit is page-alive
			// gated — an exit that already popped this screen must never double-
			// pop the navigator behind it. NO announcement: the updated Catalog
			// IS the confirmation (the 4.8 no-toast precedent).
			autoSnapshotRef.current?.onRecordMutation();
			if (pageAliveRef.current) exitDetail();
		} catch {
			// ERR_ENTRY_WRITE_FAILED is this page's ONLY delete error (NFR-9):
			// the full-page Quiet Error arm below. The id stays HELD in the
			// runtime (the full rollback kept the row); the retry is
			// user-initiated only.
			if (!committed && pageAliveRef.current) setDeleteFailed(true);
		} finally {
			deleteBusyRef.current = false;
		}
	}, [exitDetail, id]);

	const retryDelete = useCallback(async () => {
		const deletes = deleteRuntimeRef.current;
		if (deletes === null || deleteBusyRef.current) return;
		if (deletes.heldDelete() === null) return;
		deleteBusyRef.current = true;
		let committed = false;
		try {
			const outcome = await deletes.retryDelete();
			if (outcome === "cancelled") return;
			committed = true;
			autoSnapshotRef.current?.onRecordMutation();
			if (pageAliveRef.current) exitDetail();
		} catch {
			if (!committed && pageAliveRef.current) setDeleteFailed(true);
		} finally {
			deleteBusyRef.current = false;
		}
	}, [exitDetail]);

	// The ONE OS-native confirm (the 4.8 discard precedent): frozen title,
	// verb actions (Keep safe / Delete destructive), never bare OK/Cancel;
	// exactly one dialog — a second gated tap while the confirm is open never
	// stacks. The Android OPTIONS object carries onDismiss — RN 0.86.2 fires
	// ONLY that callback on a hardware-back dismissal, so dismissal acts as
	// Keep: nothing is written, the latch re-arms, and the next Delete tap
	// re-confirms.
	const confirmOpenRef = useRef(false);
	const openDelete = useCallback(() => {
		if (confirmOpenRef.current) return;
		confirmOpenRef.current = true;
		Alert.alert(
			strings.entryDeleteConfirmTitle,
			undefined,
			[
				{
					text: strings.entryDeleteKeepAction,
					style: "cancel",
					onPress: () => {
						confirmOpenRef.current = false;
					},
				},
				{
					text: strings.entryDeleteConfirmAction,
					style: "destructive",
					onPress: () => {
						confirmOpenRef.current = false;
						void performDelete();
					},
				},
			],
			{
				onDismiss: () => {
					confirmOpenRef.current = false;
				},
			},
		);
	}, [performDelete]);

	// Fresh projection per read commit — the body can never outlive its row.
	const journal = readJournal(row?.data ?? {});
	const nose = (journal.nose_flavor_tags ?? []).map((tag) => FLAVOR_LABEL_BY_ID.get(tag) ?? tag);
	const finish = finishLabels(journal);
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

	// Story delete-logged-pour — the delete-failure arm: a failed destructive
	// delete (the guarded FIFO job rolled back fully — the pour is still
	// saved) replaces the body with the page's full-page Quiet Error, the
	// ONLY content: frozen additive copy, ERR_ENTRY_WRITE_FAILED never
	// rendered, Try again = exactly ONE user-initiated retry of the held id
	// (no auto-retry), and the drill-in Back exits without deleting.
	if (deleteFailed) {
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
					message={strings.errorEntryWriteDelete}
					action={{
						label: strings.errorEntryWriteDeleteAction,
						onPress: () => {
							void retryDelete();
						},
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
				{[
					{ id: "nose", title: strings.journalNose, labels: nose },
					{ id: "flavor", title: strings.tabPalateLabel, labels: display.flavors },
					{ id: "finish", title: strings.journalFinish, labels: finish },
				].map(({ id, title, labels }) =>
					labels.length ? (
						<View key={id} style={styles.section}>
							<SectionLabel
								label={title}
								testID={
									id === "flavor" ? "entry-detail-flavors-label" : "entry-detail-" + id + "-label"
								}
							/>
							<ChipGroup
								mode="read"
								testID={"entry-detail-" + id + "-chips"}
								accessibilityLabel={title}
								options={labels.map((label, index) => ({
									id: "entry-detail-" + id + "-" + index,
									label,
								}))}
								selectedValues={labels.map((_label, index) => "entry-detail-" + id + "-" + index)}
							/>
						</View>
					) : null,
				)}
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
			    calm equal-width actions, consumed UNMODIFIED (the DS owns the
			    56dp + safe-area geometry and the icon-with-label rule); the
			    entry-ID-only handoffs push the /share and /edit stubs. Story
			    delete-logged-pour: Delete is the THIRD action, LAST — the one
			    destructive doorway (no delete on Edit, no swipe on rows). */}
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
					{
						key: "delete",
						label: strings.entryDetailDeleteLabel,
						icon: strings.entryDetailDeleteIcon,
						onPress: openDelete,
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
