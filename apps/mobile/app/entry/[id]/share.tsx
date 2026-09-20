import { colors, platformConstants, spacing, typeScale } from "@forgetfuldrinker/design-tokens";
import { VERDICTS } from "@forgetfuldrinker/domain";
import { DrillInHeader, QuietError } from "@forgetfuldrinker/ui-native";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { readEntryRow } from "../../../src/data/entry-read.ts";
import { createStoreQuery } from "../../../src/data/runtime-access.ts";
import {
	decideTargetAvailability,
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
// module; its TEXT is 6.2's locked-template composer (packages/domain, AD-9)
// and no payload renders at 6.1 (the preview bubble is 6.3's). Because the
// seam recomposes from the snapshot alone — no edit-carry state exists —
// nothing can carry across a target switch (the structural reset contract
// 6.3's session-local editor must ride).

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

/** The FR-36 target labels, consumed from the additive frozen cells. */
const TARGET_LABELS: Record<ShareTargetId, string> = {
	friend: strings.shareTargetFriend,
	"ai-find-similar": strings.shareTargetAiFindSimilar,
	"ai-buy": strings.shareTargetAiBuy,
};

const DEFAULT_SHARE_TARGET: ShareTargetId = SHARE_TARGET_ORDER[0];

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
	// decision module — never a store read, never a network call, never an
	// async wait inside recompose. 6.1 renders NO payload output (the preview
	// bubble is 6.3's); the output lives only in display state.
	const recompose = useCallback((source: Record<string, unknown>, target: ShareTargetId) => {
		setRecomposedInputs(projectShareInputs(source, target));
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
	useEffect(() => {
		if (id === undefined) return;
		let cancelled = false;
		void readEntryRow(createStoreQuery(), id).then(
			(row) => {
				if (cancelled) return;
				if (row !== null && isReadableStoredRow(row.data)) {
					// A new landing is a NEW open: the default target is
					// pre-selected again (no target memory) and the seam fires
					// for it at open, from THIS re-read snapshot. The commit is
					// atomic: any fail-closed module TypeError leaves the
					// previous truth dropped and the error arm committed.
					try {
						setSelectedTarget(DEFAULT_SHARE_TARGET);
						setAvailability(decideTargetAvailability(row.data));
						recompose(row.data, DEFAULT_SHARE_TARGET);
						setSnapshot(row.data);
						setReadFailed(false);
						setFirstReadLanded(true);
					} catch (error) {
						if (!(error instanceof TypeError)) throw error;
						commitReadFailure();
					}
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
	}, [id, recompose, commitReadFailure]);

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
		},
		[snapshot, availability, recompose, commitReadFailure],
	);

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

	// The recompose output is display-only state at 6.1 (the 6.3 preview owns
	// rendering it); holding the value keeps the seam's commit explicit.
	void recomposedInputs;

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
			</View>
		</View>
	);
}
