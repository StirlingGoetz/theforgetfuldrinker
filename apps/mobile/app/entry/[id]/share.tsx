import { colors, platformConstants, spacing, typeScale } from "@forgetfuldrinker/design-tokens";
import { composeSharePayload, VERDICTS } from "@forgetfuldrinker/domain";
import { DrillInHeader, QuietError } from "@forgetfuldrinker/ui-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { composeLoggedDatePart } from "../../../src/data/entry-detail-projection.ts";
import { readEntryRow } from "../../../src/data/entry-read.ts";
import { flavorOptions } from "../../../src/data/flavor-options.ts";
import { getOriginDisplayLabel } from "../../../src/data/origin-options.ts";
import { createStoreQuery } from "../../../src/data/runtime-access.ts";
import {
	decideTargetAvailability,
	entryIsUnnamed,
	projectShareInputs,
	SHARE_TARGET_ORDER,
	type ShareTargetId,
	type TargetAvailability,
} from "../../../src/data/share-decisions.ts";
import { strings } from "../../../src/strings/en.ts";

// Story 6.1 (FR-35/FR-36; ARCHITECTURE §9; UX-DR9) — the verified share body
// over the PRESERVED 4.6 stub chrome (back-only DrillInHeader titled by the
// SAME frozen entryDetailShareLabel cell the detail action bar uses; outside
// (tabs)). The route consumes the [id] ROUTE PARAM only — no props, no
// passed-in data (FR-35: never trusts passed-in data) — and re-reads from the
// store through the production `readEntryRow` seam: one fresh read per landing
// (mount/param-change) with `cancelled` stale suppression, deliberately WITHOUT
// a focus-return re-read (the 4.7 discipline; FR-35's return-from-Edit
// recompose is 6.2's recorded boundary). The flow is READ-ONLY with ZERO
// instrumentation: no write queue, no draft, no meta engagement anywhere, and
// no record of any kind — including none of the target choice (NFR-13).
//
// Error funnel (the 4.6 precedent): missing (`null`), rejected (a rejected
// statement IS the not-found shape at this seam), unreadable rows (the
// 4.7 readability shapes), AND a fail-closed decision-module TypeError on a
// stored non-string identity fact (6.1 remediation wave 1: page-level catch,
// the 5.2 conformant-catcher precedent) commit the ONE full-page Quiet Error
// (errorEntryNotFound/errorEntryNotFoundAction → router.back();
// ERR_ENTRY_NOT_FOUND never rendered); the monotonic firstReadLanded gate
// keeps pre-commit bare chrome only. The pre-provisioned compose-failure pair
// stays 6.4's — never consumed here.
//
// Three page-local radio rows in FR-36 order (UX-DR9 — never promoted to
// packages/ui-native on first use), Tell a friend pre-selected on EVERY open
// (page-local state initialized to the default at every landing — no target
// memory of any kind), single-select control-state exposure on the chip
// precedent (no announcement utterance on switch — the preview is 6.3's), and
// platform minimum touch targets. The recomposition seam is synchronous and
// page-local: it fires at open (default target) and on every switch, consuming
// ONLY the re-read snapshot + the selected target through the pure decision
// module, AND composes the locked-template payload TEXT through the
// packages/domain composer (Story 6.2: same triggers, both calls joined) —
// the composed string is held as page-local display-only state and NEVER
// rendered at 6.2 (the preview bubble is 6.3's); a composer fail-closed
// TypeError rides the EXISTING page-level catch into the 4.6 error arm (D9 —
// the pre-provisioned compose-failure pair stays 6.4's, never consumed).
// Because the seam recomposes from the snapshot alone — no edit-carry state
// exists — nothing can carry across a target switch (the structural reset
// contract 6.3's session-local editor must ride).
//
// Story 6.2 additions (D10): a sparse-name entry (the locked OQ-9 predicate
// `entryIsUnnamed` consumed DIRECTLY — no fork) renders the frozen inline
// sparse-name note whose merged-element Edit control pushes the EXISTING
// `/entry/[id]/edit` route with no params (an inline entry-state affordance,
// NOT a proactive prompt — never registered with the zero-nag gate), and a
// return-from-Edit recompose: a LANDING-CLASS re-read on EVERY focus return
// (the 4.1 recompute-on-every-open precedent) with `cancelled` stale
// suppression, first-focus no-op guarded so the landing effect owns mount,
// running the SAME read→gate→commit as the landing path, recomputing
// availability at commit and recomposing for the HELD target (the
// default-target reset stays an OPEN semantic; a param-change landing still
// resets; a superseded or failed re-read commits nothing new / the 4.6 error
// arm respectively).
//
// Story 6.3 additions (FR-38; UX-DR9): the preview bubble renders over the
// EXISTING seam commits — no new trigger, no new composition input. The
// founder-frozen "EXACTLY WHAT SENDS:" label and the ✎ Edit control are page
// chrome, NEVER payload bytes (D6); the payload TEXT renders the single
// page-local held value verbatim (no trim, no normalization, no prefix/
// suffix — the no-transformation contract), which is the same value the
// 6.4 send step will hand to the OS sheet. The ✎ Edit control is a
// merged-element page-local mode toggle (entry and exit — the same control,
// the same frozen bytes; no Done cell invented): entering edit swaps the
// bubble for a page-local multiline TextInput prefilled with the current
// held value (the 4.7 notes precedent; no DS text-field exists — UX-DR9);
// the live text IS the preview and NEVER feeds the seam. A toggle-off with
// non-whitespace text commits the edit as the held preview + send value
// WITHOUT re-running the seam; a whitespace-only value quietly reverts to
// the composed payload at edit-mode exit — silent (no announcement, no
// error surface, no copy). The session-local edit hold is DISPLAY state:
// zero persistence of any kind, and every seam commit is a discard arm
// (D3 — target switch, landing/param-change commit, focus-return commit;
// screen exit dies by construction) — the held edit resets and the next
// preview is the composer's output for the current (snapshot, target).

/**
 * The readable-row gate (the exact 4.7 shapes): nonblank type, a verdict
 * inside the locked vocabulary, and a parseable logged_at. Malformed
 * optionals never block readability; they stay stored truth for the seam.
 */
function isReadableStoredRow(data: Record<string, unknown>): boolean {
	if (typeof data.type !== "string" || data.type.trim().length === 0) return false;
	if (typeof data.verdict !== "string" || !(VERDICTS as readonly string[]).includes(data.verdict))
		return false;
	if (typeof data.logged_at !== "string") return false;
	return Number.isFinite(new Date(data.logged_at).getTime());
}

/**
 * Remediation wave 1 (6-3-w1-low-01-whitespace-only-zero-width-chars,
 * advisory fix): D4's "trim removes every character" predicate read
 * String.prototype.trim() alone, but Unicode Cf FORMAT characters — the
 * zero-width/invisible class (U+200B ZERO WIDTH SPACE, U+2060 WORD JOINER,
 * U+FEFF, the LRM/RLM/BiDi controls, …) — are NOT whitespace to trim(), so
 * an edit composed ONLY of them passed the non-whitespace branch and
 * committed as the held send value: invisible bytes shipping as the
 * "EXACTLY WHAT SENDS" preview. The whitespace-only classification strips
 * Cf before the trim test (full Unicode Cf property set); a Cf character
 * ADDED TO real content still commits that content verbatim — the commit
 * itself is never transformed (D2; the predicate classifies, it never
 * edits).
 */
const WHITESPACE_ONLY_CF_PATTERN =
	/[\u00AD\u0600-\u0605\u061C\u06DD\u070F\u0890-\u0891\u08E2\u180E\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u206F\uFEFF\uFFF9-\uFFFB\u{110BD}\u{110CD}\u{13430}-\u{1343F}\u{1BCA0}-\u{1BCA3}\u{1D173}-\u{1D17A}\u{E0001}\u{E0020}-\u{E007F}]/gu;

function isWhitespaceOnlyPreviewDraft(draft: string): boolean {
	return draft.replace(WHITESPACE_ONLY_CF_PATTERN, "").trim().length === 0;
}

/** The FR-36 target labels, consumed from the additive frozen cells. */
const TARGET_LABELS: Record<ShareTargetId, string> = {
	friend: strings.shareTargetFriend,
	"ai-find-similar": strings.shareTargetAiFindSimilar,
	"ai-buy": strings.shareTargetAiBuy,
};

const DEFAULT_SHARE_TARGET: ShareTargetId = SHARE_TARGET_ORDER[0];

/**
 * The ✎ Edit toggle's composed accessible name (and the multiline editor's):
 * built from the FROZEN CELLS ONLY and reaching JSX through an identifier —
 * the 6.1 target-row precedent the externalized-strings gate's named-prop
 * channel requires for composed accessibility copy.
 */
const PREVIEW_EDIT_ACCESSIBLE_NAME = `${strings.sharePreviewEditIcon} ${strings.sharePreviewEditLabel}`;

/**
 * The Spirit Type label projection injected into the composer (the detail
 * read-view precedent: known ids map to their consumed cells, unknown
 * nonblank types ride verbatim, `other` is the consumed `catalogTypeOther`).
 */
const SHARE_TYPE_LABELS: Record<string, string> = {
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
};

/** Parsed once, synchronously; the bundled lexicon's id → label projection. */
const FLAVOR_LABEL_BY_ID = new Map(flavorOptions.options.map((tag) => [tag.id, tag.label]));

/**
 * The composer's injected options (Story 6.2 D8): EVERY user-facing byte is
 * caller-owned — the 17 frozen payload cells + the six consumed intensity
 * endpoint words + the four resolvers. Built per snapshot because the app's
 * established origin resolver is type-aware (`getOriginDisplayLabel`);
 * malformed optional shapes degrade to absent through the resolvers (D9).
 */
function sharePayloadOptionsFor(data: Record<string, unknown>) {
	const type = typeof data.type === "string" ? data.type : "";
	return {
		shareFriendIntroLoved: strings.shareFriendIntroLoved,
		shareFriendIntroLiked: strings.shareFriendIntroLiked,
		shareFriendIntroFine: strings.shareFriendIntroFine,
		shareFriendIntroDisliked: strings.shareFriendIntroDisliked,
		shareFriendIntroLovedUnnamed: strings.shareFriendIntroLovedUnnamed,
		shareFriendIntroLikedUnnamed: strings.shareFriendIntroLikedUnnamed,
		shareFriendIntroFineUnnamed: strings.shareFriendIntroFineUnnamed,
		shareFriendIntroDislikedUnnamed: strings.shareFriendIntroDislikedUnnamed,
		shareFriendTagsTwo: strings.shareFriendTagsTwo,
		shareFriendTagsThree: strings.shareFriendTagsThree,
		shareFriendIntensityTwo: strings.shareFriendIntensityTwo,
		shareFriendIntensityThree: strings.shareFriendIntensityThree,
		shareFriendExperienceBoth: strings.shareFriendExperienceBoth,
		shareFriendExperienceTagsOnly: strings.shareFriendExperienceTagsOnly,
		shareFriendExperienceIntensityOnly: strings.shareFriendExperienceIntensityOnly,
		shareFindSimilarTemplate: strings.shareFindSimilarTemplate,
		shareBuyTemplate: strings.shareBuyTemplate,
		logIntensitySweet: strings.logIntensitySweet,
		logIntensityDry: strings.logIntensityDry,
		logIntensityLight: strings.logIntensityLight,
		logIntensityFull: strings.logIntensityFull,
		logIntensitySmooth: strings.logIntensitySmooth,
		logIntensityPunchy: strings.logIntensityPunchy,
		typeLabelFor: (stored: unknown) =>
			typeof stored === "string"
				? Object.hasOwn(SHARE_TYPE_LABELS, stored)
					? SHARE_TYPE_LABELS[stored]
					: stored
				: "",
		originLabelFor: (stored: unknown) =>
			typeof stored === "string" ? getOriginDisplayLabel(type, stored) : null,
		flavorLabelFor: (tag: unknown) =>
			typeof tag === "string" ? (FLAVOR_LABEL_BY_ID.get(tag) ?? null) : null,
		dateFor: (iso: unknown) => composeLoggedDatePart(iso),
	};
}

const tapTargetMin =
	Platform.OS === "ios" ? platformConstants.tapTarget.minPt : platformConstants.tapTarget.minDp;

const styles = StyleSheet.create({
	body: {
		flex: 1,
		paddingHorizontal: spacing["space-md"],
		paddingTop: spacing["space-md"],
		gap: spacing["space-sm"],
	},
	targetRow: {
		minWidth: tapTargetMin,
		minHeight: tapTargetMin,
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
		gap: spacing["space-sm"],
		paddingHorizontal: spacing["space-md"],
		paddingVertical: spacing["space-sm"],
		borderRadius: spacing["space-xs"],
	},
	targetRowSelected: {
		backgroundColor: colors.bgSurface,
	},
	targetLabel: {
		color: colors.textPrimary,
		fontSize: typeScale["text-md"],
	},
	targetReason: {
		color: colors.textMuted,
		fontSize: typeScale["text-sm"],
	},
	sparseNote: {
		minWidth: tapTargetMin,
		minHeight: tapTargetMin,
		flexDirection: "row",
		alignItems: "center",
		paddingHorizontal: spacing["space-md"],
		paddingVertical: spacing["space-sm"],
		borderRadius: spacing["space-xs"],
	},
	sparseNoteText: {
		color: colors.textMuted,
		fontSize: typeScale["text-sm"],
	},
	// Story 6.3 — the preview bubble (token-only styling; one scroll container
	// unchanged): the label is muted furniture, the payload text renders
	// verbatim, the multiline editor mirrors the 4.7 notes field precedent,
	// and the ✎ Edit toggle carries the platform minimum touch target.
	previewBubble: {
		gap: spacing["space-2xs"],
		paddingVertical: spacing["space-2xs"],
	},
	previewLabel: {
		color: colors.textMuted,
		fontSize: typeScale["text-sm"],
	},
	previewText: {
		color: colors.textPrimary,
		fontSize: typeScale["text-md"],
	},
	previewEditorField: {
		minHeight: tapTargetMin,
		backgroundColor: colors.bgSurface,
		borderColor: colors.borderHairline,
		borderWidth: 1,
		borderRadius: spacing["space-xs"],
		paddingHorizontal: spacing["space-sm"],
		color: colors.textPrimary,
		fontSize: typeScale["text-md"],
	},
	previewEditorMultiline: {
		textAlignVertical: "top",
		paddingVertical: spacing["space-2xs"],
	},
	previewEditToggle: {
		minWidth: tapTargetMin,
		minHeight: tapTargetMin,
		flexDirection: "row",
		alignItems: "center",
		gap: spacing["space-2xs"],
		paddingHorizontal: spacing["space-md"],
		paddingVertical: spacing["space-sm"],
		borderRadius: spacing["space-xs"],
		alignSelf: "flex-start",
	},
	previewEditIcon: {
		color: colors.textPrimary,
		fontSize: typeScale["text-md"],
	},
	previewEditLabel: {
		color: colors.textPrimary,
		fontSize: typeScale["text-md"],
	},
});

export default function EntryShareScreen() {
	// The doorway single input is typed at the param (the [id] route param is a
	// required string; the undefined guard below stays a safety net, never a
	// contract).
	const { id } = useLocalSearchParams<{ id: string }>();
	const [firstReadLanded, setFirstReadLanded] = useState(false);
	const [readFailed, setReadFailed] = useState(false);
	// The re-read snapshot lives only in page-local state (session memory);
	// the selected target resets to the default at EVERY landing and the
	// recompose output is display-only — nothing persists, nothing crosses a
	// screen boundary, and every value dies with the screen.
	const [snapshot, setSnapshot] = useState<Record<string, unknown> | null>(null);
	const [selectedTarget, setSelectedTarget] = useState<ShareTargetId>(DEFAULT_SHARE_TARGET);
	const [recomposedInputs, setRecomposedInputs] = useState<Record<string, unknown> | null>(null);
	// Story 6.2: the composed locked-template TEXT is held as page-local
	// display-only state — never rendered at 6.2 (the preview bubble is 6.3's),
	// never persisted, never carried across a screen boundary.
	const [composedPayload, setComposedPayload] = useState<string | null>(null);
	// Story 6.3 — the session-local preview edit hold (all DISPLAY state; zero
	// persistence of any kind): `previewOverride` is the committed
	// non-whitespace edit that becomes the held preview + send value (D2 —
	// byte-identity binds it exactly like the composed payload); it is cleared
	// by every seam commit (D3's discard arms) and by the whitespace-only
	// quiet revert (D4). `previewEditing` is the ✎ Edit mode toggle (the SAME
	// control enters and exits — no Done cell exists) and `previewDraft` is
	// the live multiline editor text, which NEVER feeds the seam.
	const [previewEditing, setPreviewEditing] = useState(false);
	const [previewDraft, setPreviewDraft] = useState<string | null>(null);
	const [previewOverride, setPreviewOverride] = useState<string | null>(null);
	// The HELD selected target, mirrored into a ref so the focus-return commit
	// (D10) can recompose for the target the user actually holds without
	// re-running the seam on every render.
	const selectedTargetRef = useRef<ShareTargetId>(DEFAULT_SHARE_TARGET);
	// The focus-return path needs the CURRENT route param without re-running
	// on param changes (the landing effect owns those) — the latest-id ref.
	const entryIdRef = useRef<string | undefined>(undefined);
	// D10 first-focus guard: the mock model's initial focus (and a real
	// screen's mount focus) is owned by the landing effect — the first focus
	// run is a no-op, every later focus run is a genuine return.
	const focusSeenRef = useRef(false);
	// The availability decision is COMPUTED AT COMMIT (from the snapshot alone)
	// and held as display state — never a render-time module call. 6.1
	// remediation wave 1 (share-page-uncaught-fact-typeerror): the fail-closed
	// decision module raises TypeError on a non-string stored identity fact
	// (the 4.7 readability gate admits it), so every module call site lives
	// inside a page-level catch that funnels into the SAME 4.6 error arm —
	// never a crash at render, never a partial body (the 5.2
	// conformant-catcher precedent; the module's fail-closed contract itself
	// stays untouched).
	const [availability, setAvailability] = useState<Record<
		ShareTargetId,
		TargetAvailability
	> | null>(null);

	// The recomposition seam: a synchronous page-local transition over the pure
	// decision module AND the locked-template composer (Story 6.2 — both calls
	// join the SAME triggers). Never a store read, never a network call, never
	// an async wait inside recompose. 6.2 renders NO payload output (the
	// preview bubble is 6.3's); the TEXT lives only in display state. A
	// fail-closed composer TypeError propagates to the caller's existing
	// page-level catch (the 4.6 error arm — D9); neither state commits on a
	// throw.
	const recompose = useCallback((source: Record<string, unknown>, target: ShareTargetId) => {
		const inputs = projectShareInputs(source, target);
		const payload = composeSharePayload(source, target, sharePayloadOptionsFor(source));
		setRecomposedInputs(inputs);
		setComposedPayload(payload);
		// Story 6.3 (D3) — every seam commit IS a discard arm: the held edit
		// resets and the next preview is the composer's output for the current
		// (snapshot, target). This covers the target switch (the 6.1 structural
		// reset — edits never carry), the landing/param-change commit (a NEW
		// open) and the focus-return commit (the session left the screen); the
		// screen exit dies by construction. The seam's triggers, arity and
		// (snapshot, target) inputs are UNCHANGED — the edit hold never feeds
		// it; this is the display-state side of the same commit.
		setPreviewOverride(null);
		setPreviewEditing(false);
		setPreviewDraft(null);
	}, []);

	// One fresh read per landing (mount/param-change) with `cancelled` stale
	// suppression — deliberately NOT useFocusEffect: a focus return is NOT a
	// landing (the 4.7 discipline; 6.2 owns the return-from-Edit recompose).
	// 6.1 remediation wave 1: the fail-closed decision module's TypeError on a
	// readable-shaped row carrying a non-string stored identity fact is
	// page-caught HERE (the read-commit call sites) and funnels into the SAME
	// 4.6 full-page error arm — the module's fail-closed contract stays
	// untouched, the page never crashes and never renders a partial body.
	const commitReadFailure = useCallback(() => {
		setSnapshot(null);
		setAvailability(null);
		setReadFailed(true);
		setFirstReadLanded(true);
	}, []);

	// The shared read→gate→commit: a readable row commits availability (always
	// recomputed at commit — never at render), the recompose for the resolved
	// target, the snapshot, and the monotonic first-read gate; a fail-closed
	// module/composer TypeError funnels into the SAME 4.6 error arm (6.1 w1
	// conformant-catcher precedent). `resetTarget` distinguishes the two
	// callers: a LANDING resets the selection to the default target (no target
	// memory across opens); a focus RETURN recomposes for the HELD target (D10
	// — the default-target reset stays an OPEN semantic).
	const applyReadableRow = useCallback(
		(data: Record<string, unknown>, resetTarget: boolean) => {
			try {
				const target = resetTarget ? DEFAULT_SHARE_TARGET : selectedTargetRef.current;
				if (resetTarget) {
					setSelectedTarget(DEFAULT_SHARE_TARGET);
					selectedTargetRef.current = DEFAULT_SHARE_TARGET;
				}
				setAvailability(decideTargetAvailability(data));
				recompose(data, target);
				setSnapshot(data);
				setReadFailed(false);
				setFirstReadLanded(true);
			} catch (error) {
				if (!(error instanceof TypeError)) throw error;
				commitReadFailure();
			}
		},
		[recompose, commitReadFailure],
	);
	useEffect(() => {
		entryIdRef.current = id;
		if (id === undefined) return;
		let cancelled = false;
		void readEntryRow(createStoreQuery(), id).then(
			(row) => {
				if (cancelled) return;
				if (row !== null && isReadableStoredRow(row.data)) {
					// A new landing is a NEW open: the default target is
					// pre-selected again (no target memory) and the seam fires
					// for it at open, from THIS re-read snapshot. The commit is
					// atomic: any fail-closed module/composer TypeError leaves
					// the previous truth dropped and the error arm committed.
					applyReadableRow(row.data, true);
				} else {
					// Missing/rejected/unreadable: the 4.6 full-page error arm —
					// stale truth drops (never rendered beside the error).
					commitReadFailure();
				}
			},
			() => {
				// A rejected statement is the not-found shape at this seam —
				// the screen owns the rendering: the full-page Quiet Error.
				if (cancelled) return;
				commitReadFailure();
			},
		);
		return () => {
			cancelled = true;
		};
	}, [id, applyReadableRow, commitReadFailure]);

	// Story 6.2 D10 — the return-from-Edit recompose: a LANDING-CLASS re-read
	// on EVERY focus return with `cancelled` stale suppression. The first
	// focus run is a guarded no-op (the landing effect owns mount/param
	// changes); every later run is a genuine return running the SAME
	// read→gate→commit, recomputing availability at commit and recomposing for
	// the HELD target (no default-target reset on focus). A superseded read
	// commits nothing; a failed/unreadable re-read commits the SAME 4.6 error
	// arm (stale truth drops). The callback identity is deliberately stable
	// (the current id rides the ref) so a param change never re-fires this
	// path — param-change landings stay the landing effect's.
	useFocusEffect(
		useCallback(() => {
			if (!focusSeenRef.current) {
				focusSeenRef.current = true;
				return;
			}
			const currentId = entryIdRef.current;
			if (currentId === undefined) return;
			let cancelled = false;
			void readEntryRow(createStoreQuery(), currentId).then(
				(row) => {
					if (cancelled) return;
					if (row !== null && isReadableStoredRow(row.data)) {
						applyReadableRow(row.data, false);
					} else {
						commitReadFailure();
					}
				},
				() => {
					if (cancelled) return;
					commitReadFailure();
				},
			);
			return () => {
				cancelled = true;
			};
		}, [applyReadableRow, commitReadFailure]),
	);

	// A target switch updates the selection and triggers the instant LOCAL
	// recompose from the CURRENT re-read snapshot alone. A disabled target
	// (the unnamed buy row) never takes the press; a re-tap keeps the
	// selection (radio semantics — control state is the only exposure). The
	// availability decision is the commit-time computed state (the snapshot
	// cannot change between commit and switch); a fail-closed module TypeError
	// at the switch seam funnels into the same 4.6 error arm.
	const selectTarget = useCallback(
		(target: ShareTargetId) => {
			if (snapshot === null || availability === null) return;
			if (!availability[target].available) return;
			try {
				recompose(snapshot, target);
			} catch (error) {
				if (!(error instanceof TypeError)) throw error;
				commitReadFailure();
				return;
			}
			setSelectedTarget(target);
			selectedTargetRef.current = target;
		},
		[snapshot, availability, recompose, commitReadFailure],
	);

	// Story 6.3 — the ✎ Edit mode toggle (D2/D4): the SAME control enters and
	// exits edit mode; entering prefills the multiline editor with the CURRENT
	// held value (the committed override when one exists, else the composed
	// payload); the live text is display state and never feeds the seam. At
	// edit-mode exit a NON-whitespace value commits verbatim as the held
	// preview + send value (no seam re-run); a whitespace-only value (trim
	// removes every character — Unicode Cf format characters stripped first,
	// remediation wave 1 — empty included) quietly reverts to the composed
	// payload — SILENT (no announcement, no error surface, no copy; D4). The
	// toggle is synchronous and page-local; no announcement on mode change
	// (control state is the exposure).
	const togglePreviewEdit = useCallback(() => {
		if (previewEditing) {
			const draft = previewDraft ?? "";
			if (isWhitespaceOnlyPreviewDraft(draft)) {
				// Quiet revert (D4): the held edit is discarded and the
				// composed payload is restored — never the send value.
				setPreviewOverride(null);
			} else {
				// Non-whitespace commit (D2): the edited value verbatim —
				// no trim, no normalization (the no-transformation contract).
				setPreviewOverride(draft);
			}
			setPreviewDraft(null);
			setPreviewEditing(false);
		} else {
			setPreviewDraft(previewOverride ?? composedPayload ?? "");
			setPreviewEditing(true);
		}
	}, [previewEditing, previewDraft, previewOverride, composedPayload]);

	const chrome = (
		<DrillInHeader
			exit={{
				kind: "back",
				accessibilityLabel: strings.backActionLabel,
				onPress: () => router.back(),
			}}
			title={strings.entryDetailShareLabel}
		/>
	);

	// Pre-first-commit: bare chrome ONLY (the monotonic gate fences the
	// uninitialized state — no body paint; the gate never resets).
	if (!firstReadLanded) {
		return <View className="flex-1 bg-bg-base">{chrome}</View>;
	}

	// The 4.6 full-page error arm: the committed error state is the page's
	// ONLY content (frozen message + Back; the internal ERR_ENTRY_NOT_FOUND
	// code never renders; no body furniture).
	if (readFailed) {
		return (
			<View className="flex-1 bg-bg-base">
				{chrome}
				<QuietError
					variant="full-page"
					message={strings.errorEntryNotFound}
					action={{
						label: strings.errorEntryNotFoundAction,
						onPress: () => router.back(),
					}}
				/>
			</View>
		);
	}

	// Unreachable in practice (firstReadLanded only commits with a readable
	// snapshot AND its computed availability) — the bare-chrome fallthrough
	// keeps the never-blank rule.
	if (snapshot === null || availability === null) {
		return <View className="flex-1 bg-bg-base">{chrome}</View>;
	}

	// Story 6.3 — the held preview value: the committed non-whitespace edit
	// when one exists, else the composed payload — the SINGLE page-local value
	// the bubble renders verbatim and the 6.4 send step will hand to the OS
	// sheet (D1). The label and the ✎ Edit control are page chrome, NEVER
	// payload bytes (D6). `recomposedInputs` stays held display state.
	void recomposedInputs;
	const previewValue = previewOverride ?? composedPayload ?? "";

	return (
		<View className="flex-1 bg-bg-base">
			{chrome}
			<View style={styles.body}>
				{SHARE_TARGET_ORDER.map((target) => {
					const decision = availability[target];
					const selected = target === selectedTarget;
					// The host's accessible name is composed from the FROZEN CELLS
					// ONLY: the target label alone for available rows; label +
					// reason for the disabled buy row (6.1 remediation wave 1 —
					// the disabled row's reason rides an accessible channel; the
					// join is punctuation-only, no new copy cell, no rewording).
					// Named rows stay reason-free.
					const targetAccessibleName =
						decision.reasonKey === undefined
							? TARGET_LABELS[target]
							: `${TARGET_LABELS[target]}, ${strings[decision.reasonKey]}`;
					return (
						<Pressable
							key={target}
							testID={`share-target-${target}`}
							accessible={true}
							accessibilityRole="radio"
							accessibilityLabel={targetAccessibleName}
							accessibilityState={{ selected, disabled: !decision.available }}
							disabled={!decision.available}
							onPress={() => selectTarget(target)}
							style={selected ? [styles.targetRow, styles.targetRowSelected] : styles.targetRow}
						>
							<Text accessible={false} style={styles.targetLabel}>
								{TARGET_LABELS[target]}
							</Text>
							{decision.reasonKey === undefined ? null : (
								<Text accessible={false} style={styles.targetReason}>
									{strings[decision.reasonKey]}
								</Text>
							)}
						</Pressable>
					);
				})}
				{/* Story 6.3 — the preview bubble (D5/D6), after the radio rows:
				the founder-frozen label is display furniture OUTSIDE the payload,
				and the payload TEXT renders the held preview value VERBATIM
				(including line breaks — no trim, no normalization, no prefix/
				suffix). In edit mode the bubble IS the page-local multiline
				editor: the live text is the preview and the stale payload text
				unmounts. The merged-element ✎ Edit toggle rides the
				DrillInHeader-exit house precedent: the host is the ONLY
				accessible element carrying the composed frozen-cell name, the
				icon/label children are accessible={false} and never separately
				traversable, platform minimum touch target, and NO announcement
				on mode change (control state is the exposure). An inline
				session-local affordance, NOT a proactive prompt (never
				registered with the zero-nag gate). */}
				<View style={styles.previewBubble}>
					<Text style={styles.previewLabel}>{strings.sharePreviewLabel}</Text>
					{previewEditing ? (
						<TextInput
							accessibilityLabel={PREVIEW_EDIT_ACCESSIBLE_NAME}
							multiline
							onChangeText={setPreviewDraft}
							style={[styles.previewEditorField, styles.previewEditorMultiline]}
							value={previewDraft ?? ""}
						/>
					) : (
						<Text style={styles.previewText}>{previewValue}</Text>
					)}
					<Pressable
						testID="share-preview-edit"
						accessible={true}
						accessibilityRole="button"
						accessibilityLabel={PREVIEW_EDIT_ACCESSIBLE_NAME}
						onPress={togglePreviewEdit}
						style={styles.previewEditToggle}
					>
						<Text accessible={false} style={styles.previewEditIcon}>
							{strings.sharePreviewEditIcon}
						</Text>
						<Text accessible={false} style={styles.previewEditLabel}>
							{strings.sharePreviewEditLabel}
						</Text>
					</Pressable>
				</View>
				{/* Story 6.2 D10 — the sparse-name note: rendered exactly when the
				locked OQ-9 predicate says unnamed (consumed DIRECTLY — no fork).
				An inline entry-state affordance, NOT a proactive prompt (never
				registered with the zero-nag gate; no announcement on render —
				control state is the exposure). The merged-element house rule:
				the host is the only accessible element carrying the frozen note
				bytes as its accessible name; the children are accessible={false}
				and never separately traversable. Platform minimum touch target. */}
				{entryIsUnnamed(snapshot) ? (
					<Pressable
						testID="share-sparse-name-note"
						accessible={true}
						accessibilityRole="link"
						accessibilityLabel={strings.shareSparseNameNote}
						onPress={() => router.push(`/entry/${encodeURIComponent(id ?? "")}/edit`)}
						style={styles.sparseNote}
					>
						<Text accessible={false} style={styles.sparseNoteText}>
							{strings.shareSparseNameNote}
						</Text>
					</Pressable>
				) : null}
			</View>
		</View>
	);
}
