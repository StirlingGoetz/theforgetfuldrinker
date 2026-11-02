import { colors, platformConstants, spacing, typeScale } from "@forgetfuldrinker/design-tokens";
import {
	derivePalate,
	type PalateEntryInput,
	type PalateIntensityAxis,
} from "@forgetfuldrinker/domain";
import { CtaButton, QuietError } from "@forgetfuldrinker/ui-native";
import { useFocusEffect, useRouter } from "expo-router";
import { type ReactNode, useCallback, useMemo, useRef, useState } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { setClaimIntent } from "../../src/data/catalog-claim-intent.ts";
import { flavorOptions } from "../../src/data/flavor-options.ts";
import {
	decideMilestoneSuggestion,
	MILESTONE_MARKER_VALUE,
	type MilestoneGateRead,
	readMilestoneGate,
	writeMilestoneDismissal,
} from "../../src/data/milestone-suggestion.ts";
import {
	buildFamilyEvidenceRows,
	buildIntensityEvidenceRows,
	type FamilyEvidenceRow,
	type IntensityEvidenceRow,
} from "../../src/data/palate-evidence.ts";
import { type PalateRawRow, readPalateRows } from "../../src/data/palate-read.ts";
import {
	decidePalateState,
	type PalateStateDecision,
	type PalateSubsectionDecision,
} from "../../src/data/palate-states.ts";
import { createStoreQuery, getStoreRuntime } from "../../src/data/runtime-access.ts";
import { FAMILY_GLYPHS } from "../../src/log/flavor-picker.tsx";
import { tabTopScrollRegistry } from "../../src/navigation/scroll-registry.ts";
import { strings } from "../../src/strings/en.ts";

// Story 5.1 (FR-29; ARCHITECTURE §8) + Story 5.2 (FR-30/FR-31) — the palate home
// route body. The derivation is RECOMPUTED on every open (mount + every focus
// return; catalog 4.1 focus re-read + stale-result suppression precedent) from
// the already-read entries. Nothing is cached across opens and nothing is ever
// persisted (no storage, no meta row, no draft) — the derivation result lives
// only as display-only local state. During an async recompute the PREVIOUS
// result stays rendered display-only: no spinner, no skeleton, no RefreshControl,
// no pull-to-refresh, no blank frame (NFR-3: all derivation is local). The 2.4
// chrome is byte-identical: register the top-scroll callback on focus, unregister
// on blur; the BottomBar resolves the REGISTERED (focused) callback on active-tab
// reselection. No chrome of its own (S1-chrome-place).
//
// Story 5.2 five data-driven states over the preserved seam (decision authority:
// the pure `palate-states.ts` module — thresholds never enter packages/domain):
//   Full (10+)          headline leaning claim + ranked family claims + tallies
//   Emerging (3–9)      early-signal context + "so far" headline + Observations +
//                       sharpening line; patterns structurally separated from
//                       tallies (NOT a shrunken Full view)
//   Near-empty (1–2)    statement + "{n} pours logged · {liked} Liked · {loved}
//                       Loved" (singular at one pour) + one CTA
//   Zero (0)            near-empty minus the counts line
//   Derivation failure  Quiet Error on the frozen errorPalateDerive pair, "Go to
//                       Catalog" navigates with no params; the code is never
//                       user-visible
//   Store READ failure  its OWN arm on the frozen errorStoreRead pair (pinned
//                       story decision; NFR-9 one-code-per-surface); Try again is
//                       exactly one user-initiated re-read
// Shared hold rule: a failure never evicts a held result (the held body stays
// display-only); a Quiet Error renders only when no result is held; no
// auto-retry anywhere. Per-subsection floor: a subsection below PATTERN FLOOR=3
// mutes ONLY its interpretive claim — its Observations still render as raw
// counts labeled as counts.
//
// Story 5.3 (FR-32; UX-DR9/UX-DR6) — evidence honesty over the preserved body:
// every interpretive statement shows its working. Family claim rows carry the
// inline fractions `{Tag} — {liked} of {n} Liked · {loved} of {n} Loved`
// (2026-10-31 founder decision: both "I'd order it again" verdicts report over
// ONE denominator) exactly while the subsection claim is allowed (below-floor
// subsections keep exactly the 5.2 rendering), and the intensity tallies render
// the frozen answered-count template for claimAllowed axes with a non-null pole.
// The evidence data is PAGE-LEVEL DISPLAY DATA
// riding the held display-only unit additively (the 5.2 lovedCount precedent),
// recomputed on every open from the SAME already-read rows under the same epoch
// stale suppression — never derivation input (`palateEntryFromRow` unchanged).
// The claim row is built page-local (UX-DR9) — never `packages/ui-native`. It
// carries the composed fraction text with its styles unchanged.
//
// Story 5.4 (FR-33/E4) — claim-to-catalog navigation over the preserved body:
// every claimAllowed family claim row AND the rendered headline claim is the
// claim-to-catalog tap control. The host Pressable is the only accessible
// element carrying the frozen composed claim text (merged-element house rule);
// the 5.3 heading semantics yield to button semantics on the host (sanctioned
// re-pin in the render suites). A tap writes
// `{queryText: familyLabel, verdict: null}` from the tapped row's HELD
// subsection label verbatim (never a mid-recompute re-derivation) into the
// consume-once `catalog-claim-intent` envelope and pushes `/(tabs)/catalog`
// with NO params; the intensity rows, below-floor demoted family labels, and
// every other body content stay non-tappable. The pole rides the locked engine
// output verbatim (page-zip: the derivation object the page already derives is
// consumed unchanged — no fork, no recomputation).
//
// Story 5.5 (FR-34/NFR-2) — the ONE sanctioned proactive prompt: the one-time
// milestone suggestion. The gate lives in the pure decision module
// (`milestone-suggestion.ts`); the page re-reads the persisted meta gate on
// EVERY recompute epoch (never module memory, never an untracked memo) and the
// banner is display-state gated INSIDE the page on the 5.2 Full arm only. The
// gate read rides the same epoch stale suppression as the derivation: a
// superseded epoch's commit never renders and never writes. The host Pressable
// is the dismiss control (merged-element house rule — the only accessible
// element carrying the frozen headline); the CTA pushes the EXISTING Settings
// route `/settings` with NO params and is NOT a dismissal (returning still
// shows the suggestion until it is actually dismissed). No announcement on
// render — control state is the exposure (chip-row precedent; a one-time
// prompt must not spam SR output). A meta READ failure never shows the
// suggestion (the body's errorStoreRead arm owns the surface when the read
// fails); a dismissal WRITE failure leaves the suggestion visible (retry only
// via further user action — no auto-retry).

// Caller-side lexicon projection (the engine owns no lexicon and normalizes nothing): each
// stored tag id resolves against the validated bundled lexicon; ids that do not resolve
// exactly (retired/unknown) are handed to the engine unresolved and contribute nothing.
const FAMILY_FOR_TAG = new Map(flavorOptions.options.map((tag) => [tag.id, tag.family]));
const familyForTag = (tagId: string): string | undefined => FAMILY_FOR_TAG.get(tagId);

/**
 * Stored-truth row → plain palate input. `flavor_tags` and the slider columns are
 * already validated at the palate read boundary (5.1 remediation ca-001: the
 * dedicated `palate-read` seam selects the real stored columns — the shared
 * Catalog SELECT is byte-frozen by the 4.1–4.4 contracts and never carried
 * them). The typed fields pass through verbatim — explicit `null` is unset
 * (never fabricated, never a midpoint), `0` is a value — and the engine owns
 * every remaining defensive check (fail-closed TypeError). The 5.2-widened
 * `verdict` column is page-level display data (the Liked/Loved counts and the
 * 5.3 family fractions) and is NOT part of the derivation input.
 */
function palateEntryFromRow(row: PalateRawRow): PalateEntryInput {
	return {
		flavorTags: row.flavor_tags,
		intensity: {
			sweetDry: row.slider_sweet_dry,
			lightFull: row.slider_light_full,
			smoothPunchy: row.slider_smooth_punchy,
		},
	};
}

/** Literal token composition behind externalized templates (domain {type} precedent). */
function composeTemplate(template: string, replacements: Record<string, string>): string {
	return Object.entries(replacements).reduce(
		(text, [token, value]) => text.replaceAll(`{${token}}`, value),
		template,
	);
}

/**
 * Intensity tallies are labeled with the SAME frozen endpoint-word and axis
 * cells the capture flow owns (consumed, never re-added): "Sweet to Dry" etc.
 */
const AXIS_ENDPOINT_CELLS: Record<PalateIntensityAxis, [string, string]> = {
	sweetDry: [strings.logIntensitySweet, strings.logIntensityDry],
	lightFull: [strings.logIntensityLight, strings.logIntensityFull],
	smoothPunchy: [strings.logIntensitySmooth, strings.logIntensityPunchy],
};

function axisLabelFor(axis: PalateIntensityAxis): string {
	const [left, right] = AXIS_ENDPOINT_CELLS[axis];
	return composeTemplate(strings.logIntensityAxis, { left, right });
}

/**
 * 5.3 display-only evidence rows over the held result (page-level display
 * data, NOT derivation input; the 5.2 lovedCount precedent).
 */
interface PalateEvidence {
	readonly families: readonly FamilyEvidenceRow[];
	readonly intensity: readonly IntensityEvidenceRow[];
}

const EMPTY_EVIDENCE: PalateEvidence = { families: [], intensity: [] };

// 5.5 remediation wave 1: the dismiss host's accessible name composes the two
// frozen string-table cells (headline + permanent-dismissal disclosure) at
// module scope — frozen cells only, no inline copy — so the SR name discloses
// the one-time consequence while the visible headline child stays byte-frozen.
const MILESTONE_DISMISS_SR_NAME = `${strings.milestoneSuggestionHeadline}. ${strings.milestoneSuggestionDismissAction}`;

/**
 * The page's display-only unit: the ok decision plus its display-only evidence
 * and the 5.5 milestone gate read (the persisted-truth meta read of THIS
 * epoch — display data riding the held unit, re-read on every open).
 *
 * 2026-10-31 founder decision: `likedCount` joins `lovedCount` — both
 * "I'd order it again" verdicts are stored truth and both always report (zeros
 * included). Disliked/Fine stay uncounted; a `null` verdict is absence.
 */
interface PalateHeldResult {
	decision: PalateStateDecision;
	likedCount: number;
	lovedCount: number;
	evidence: PalateEvidence;
	gate: MilestoneGateRead;
}

export default function PalateScreen() {
	const router = useRouter();
	const scrollRef = useRef<ScrollView>(null);
	const query = useMemo(() => createStoreQuery(), []);
	const [held, setHeld] = useState<PalateHeldResult | null>(null);
	const [failure, setFailure] = useState<"read" | "derive" | null>(null);
	// Story 5.5: the OPTIMISTIC dismiss-pending display state only — set
	// synchronously on the sanctioned dismissal tap (the banner leaves at once),
	// re-derived from the persisted gate on every epoch commit, and reverted on
	// a failed write (row 10: the flag stays absent, the suggestion stays
	// visible). The persisted truth itself lives in meta, never here.
	const [milestoneDismissPending, setMilestoneDismissPending] = useState(false);
	// Stale-result suppression across EVERY recompute source (each focus effect
	// run and each user-initiated Try again starts a new epoch; a superseded or
	// blurred-away attempt's commit never lands — 5.1 cancelled-flag discipline).
	const epochRef = useRef(0);

	const runRecompute = useCallback(async () => {
		const epoch = ++epochRef.current;
		// Story 5.5: the milestone gate is re-read from persisted meta on EVERY
		// epoch (rows 9 — never module memory, never an untracked memo). The read
		// starts with the epoch so the persisted consultation is observable even
		// while the palate read is still pending, and its commit rides the SAME
		// epoch stale suppression as the derivation (rows 7/11 — a superseded
		// epoch never renders and never writes; a failed read resolves to the
		// safe unavailable arm inside the module and never invents a dismissal).
		// The commit path holds TWO awaits — the palate rows, then the meta gate
		// — and EACH await is followed by its own epoch re-guard: a superseded
		// epoch's late gate resolution (the gate read can settle after the rows
		// guard under store contention) commits nothing (5.5 remediation wave 1).
		const runtime = getStoreRuntime();
		const gatePromise =
			runtime === null
				? null
				: readMilestoneGate(runtime.meta).catch((): MilestoneGateRead => ({ ok: false }));
		try {
			const rows = await readPalateRows(query);
			if (epochRef.current !== epoch) return;
			const gate: MilestoneGateRead = gatePromise === null ? { ok: false } : await gatePromise;
			if (epochRef.current !== epoch) return;
			// 2026-10-31 founder decision: Liked and Loved are counted independently
			// over the SAME already-read rows — exact locked-vocabulary equality,
			// `null`/absent verdict is absence, no fourth/fifth count, no new read.
			const likedCount = rows.filter((row) => row.verdict === "Liked").length;
			const lovedCount = rows.filter((row) => row.verdict === "Loved").length;
			let decision: PalateStateDecision;
			// Evidence data rides the held display-only unit additively (the 5.2
			// lovedCount precedent): page-level display data, NOT derivation input,
			// recomputed on every open from the SAME already-read rows under the same
			// epoch stale suppression.
			let evidence: PalateEvidence = EMPTY_EVIDENCE;
			try {
				// The derivation object is retained for the 5.3 evidence composition
				// (the pinned page-zip passthrough: intensity rows consume the locked
				// engine output verbatim — no fork, no recomputation from rows). The
				// engine throw still maps to the derivation-failure arm exactly as 5.2.
				const derivation = derivePalate({ entries: rows.map(palateEntryFromRow), familyForTag });
				decision = decidePalateState({ stage: "ok", entryCount: rows.length, derivation });
				if (decision.state === "full" || decision.state === "emerging") {
					evidence = {
						families: buildFamilyEvidenceRows({ rows, decision, familyForTag }),
						intensity: buildIntensityEvidenceRows({
							decision,
							derivation,
							endpointWords: AXIS_ENDPOINT_CELLS,
						}),
					};
				}
			} catch {
				// The engine threw: the derivation-failure arm is the decision (never a
				// fabricated state, never a blank).
				decision = decidePalateState({ stage: "derive-failed" });
			}
			if (decision.state === "derive-failed") {
				// Hold rule: the previous OK result stays display-only; the failure only
				// selects the error arm when nothing is held.
				setFailure("derive");
				return;
			}
			setHeld({ decision, likedCount, lovedCount, evidence, gate });
			// The persisted truth now governs the banner: re-derive the optimistic
			// dismiss-pending display state from THIS epoch's committed gate (a
			// successful dismissal write keeps the banner hidden; a failed one
			// re-shows — the flag is never erased, only re-read).
			setMilestoneDismissPending(gate.ok && gate.dismissedValue === MILESTONE_MARKER_VALUE);
			setFailure(null);
		} catch {
			if (epochRef.current !== epoch) return;
			// The read seam rejected: its OWN arm (pinned decision), held result intact.
			setFailure("read");
		}
	}, [query]);

	useFocusEffect(
		useCallback(() => {
			tabTopScrollRegistry.registerTabTopScroll("palate", () => {
				scrollRef.current?.scrollTo({ y: 0 });
			});
			// One read + one derivation per open, with stale-result suppression.
			void runRecompute();
			return () => {
				epochRef.current += 1;
				tabTopScrollRegistry.unregisterTabTopScroll("palate");
			};
		}, [runRecompute]),
	);

	// Decision authority: a held ok result wins over any failure (hold rule);
	// with nothing held, the failure stage maps to its own arm decision.
	const failureStage =
		failure === "read" ? "read-failed" : failure === "derive" ? "derive-failed" : null;
	const activeDecision: PalateStateDecision | null = held
		? held.decision
		: failureStage !== null
			? decidePalateState({ stage: failureStage })
			: null;

	// Story 5.4: the claim tap seam. The payload composes from the tapped row's
	// HELD subsection label verbatim (the closure captures the rendered held
	// decision — never a mid-recompute re-derivation), then the catalog is pushed
	// with NO params; the Catalog owns the single consumption point at landing.
	const openClaimInCatalog = useCallback(
		(familyLabel: string) => {
			setClaimIntent({ queryText: familyLabel, verdict: null });
			router.push("/(tabs)/catalog");
		},
		[router],
	);

	// Story 5.5: the milestone suggestion's two affordances. The CTA pushes the
	// EXISTING Settings route with NO params (catalogEmptyRestoreLink precedent)
	// and is NOT a dismissal — zero meta writes, returning still shows the
	// suggestion (row 3). The host Pressable is the dismiss control: the
	// optimistic hide is synchronous and the persisted write rides the meta
	// upsert seam in the SAME user action (the gate-informed fast path
	// `writeMilestoneDismissal` — the visible banner carries this epoch's
	// not-dismissed gate read, so the pinned marker lands synchronously; the
	// module's `recordMilestoneDismissed` stays the canonical standalone write).
	// A write failure reverts the hide while the epoch is still current (row 10:
	// the flag stays absent, the suggestion stays visible; retry only via
	// further user action, no auto-retry), and a superseded epoch never
	// resurrects a stale display state (row 11).
	const openMilestoneSettings = useCallback(() => {
		router.push("/settings");
	}, [router]);
	const dismissMilestoneSuggestion = useCallback(() => {
		const epoch = epochRef.current;
		setMilestoneDismissPending(true);
		const runtime = getStoreRuntime();
		if (runtime === null) {
			// No booted seam: the write cannot persist — the write-failure arm
			// applies immediately (the suggestion stays visible; no auto-retry).
			setMilestoneDismissPending(false);
			return;
		}
		void writeMilestoneDismissal(runtime.meta)
			.then(() => {
				// Persisted: converge the display to the new truth (a recompute that
				// landed between the tap and the write may have re-shown the banner
				// from the pre-write persisted read; the next commit re-derives the
				// same hidden state from the flag it now selects).
				setMilestoneDismissPending(true);
			})
			.catch(() => {
				// Write failure (row 10): the flag stays absent — the suggestion
				// stays visible. Only a still-current epoch reverts the optimistic
				// hide; a superseded epoch never touches the newer display state.
				if (epochRef.current === epoch) setMilestoneDismissPending(false);
			});
	}, []);

	// The one-time gate decision, computed INSIDE the page from the held unit's
	// persisted-truth gate read and the page's own display state (never derived
	// outside the page). With nothing held there is no gate and no banner.
	const milestoneArm =
		held === null
			? null
			: decideMilestoneSuggestion({
					readOk: held.gate.ok,
					palateState: held.decision.state,
					dismissedValue: held.gate.ok ? held.gate.dismissedValue : null,
					suppressedValue: held.gate.ok ? held.gate.suppressedValue : null,
				});
	const showMilestoneBanner = milestoneArm === "show" && !milestoneDismissPending;

	let body: ReactNode = null;
	if (activeDecision !== null) {
		if (activeDecision.state === "read-failed") {
			// Store READ failure arm — its OWN frozen pair (never the derivation pair);
			// Try again is exactly one user-initiated re-read, no auto-retry.
			body = (
				<QuietError
					variant="full-page"
					message={strings.errorStoreRead}
					action={{ label: strings.errorStoreReadAction, onPress: () => void runRecompute() }}
				/>
			);
		} else if (activeDecision.state === "derive-failed") {
			// Derivation-failure arm — the frozen errorPalateDerive pair; "Go to
			// Catalog" navigates with no params; the code is never user-visible.
			body = (
				<QuietError
					variant="full-page"
					message={strings.errorPalateDerive}
					action={{
						label: strings.errorPalateDeriveAction,
						onPress: () => router.push("/(tabs)/catalog"),
					}}
				/>
			);
		} else {
			// The copy-free derivation-result container mounts exactly when a result
			// exists and wraps every ok state (5.1 container rule).
			body = (
				<View testID="palate-derivation-result" style={styles.resultContainer}>
					{activeDecision.state === "full" || activeDecision.state === "emerging" ? (
						<>
							<PalateClaimsBody
								decision={activeDecision}
								emerging={activeDecision.state === "emerging"}
								evidence={held?.evidence ?? EMPTY_EVIDENCE}
								onClaimPress={openClaimInCatalog}
							/>
							{activeDecision.state === "full" && showMilestoneBanner && (
								// Story 5.5: the ONE sanctioned proactive prompt (FR-34), mounted
								// only in the 5.2 Full arm (display-state gated inside the page).
								// Merged-element house rule: the host Pressable is the only
								// accessible element carrying the frozen headline (itself the
								// dismiss control); the CTA is the page's single primary action
								// (exactly-one-primary-per-screen — the Full arm renders no other
								// CTA) consumed UNMODIFIED at the platform touch target. No
								// announcement on render — control state is the exposure.
								// 5.5 remediation wave 1: the host's sole activation PERMANENTLY
								// dismisses the one-time suggestion, so its accessible name
								// composes the frozen headline with the additive SR disclosure
								// cell — assistive technology hears the irreversible consequence
								// (the visible headline child stays byte-frozen, accessible={false}).
								<>
									<Pressable
										testID="palate-milestone-suggestion"
										accessibilityRole="button"
										accessibilityLabel={MILESTONE_DISMISS_SR_NAME}
										style={styles.milestoneBanner}
										onPress={dismissMilestoneSuggestion}
									>
										<Text accessible={false} style={[styles.milestoneHeadline, styles.textPrimary]}>
											{strings.milestoneSuggestionHeadline}
										</Text>
									</Pressable>
									<CtaButton
										variant="page-action"
										label={strings.milestoneSuggestionCtaLabel}
										onPress={openMilestoneSettings}
									/>
								</>
							)}
						</>
					) : activeDecision.state === "near-empty" ? (
						<>
							<Text style={[styles.statement, styles.textPrimary]}>
								{strings.palateNearEmptyStatement}
							</Text>
							<Text style={[styles.meta, styles.textMuted]}>
								{composeTemplate(
									// 2026-10-31 founder decision: the counts line always
									// reports BOTH Liked and Loved (zeros included), and the
									// singular wording serves exactly one pour.
									activeDecision.entryCount === 1
										? strings.palateNearEmptyCountsSingularTemplate
										: strings.palateNearEmptyCountsTemplate,
									{
										n: String(activeDecision.entryCount),
										liked: String(held?.likedCount ?? 0),
										loved: String(held?.lovedCount ?? 0),
									},
								)}
							</Text>
							<CtaButton
								variant="empty-state"
								label={strings.palateNearEmptyLogCta}
								onPress={() => router.push("/log/new")}
							/>
						</>
					) : (
						<>
							<Text style={[styles.statement, styles.textPrimary]}>
								{strings.palateNearEmptyStatement}
							</Text>
							<CtaButton
								variant="empty-state"
								label={strings.palateNearEmptyLogCta}
								onPress={() => router.push("/log/new")}
							/>
						</>
					)}
				</View>
			);
		}
	}

	return (
		<ScrollView
			ref={scrollRef}
			className="flex-1 bg-bg-base"
			contentContainerStyle={{ flexGrow: 1, alignItems: "center", justifyContent: "center" }}
		>
			{body}
		</ScrollView>
	);
}

/**
 * 5.3 evidence honesty: the family claim row carries its inline fractions
 * `{Tag} — {liked} of {n} Liked · {loved} of {n} Loved` (2026-10-31 founder
 * decision — both "I'd order it again" verdict words report, zeros included).
 * Both fractions pair a membership-set verdict count with the SAME locked
 * derivation observation denominator (never re-derived, so k <= n holds for
 * each word). The evidence row exists for every claimAllowed family
 * subsection; the bare family word is the unreachable 5.2 fallback for a claim
 * without its row.
 */
function familyClaimText(
	subsection: Extract<PalateSubsectionDecision, { subsection: "family" }>,
	row: FamilyEvidenceRow | undefined,
): string {
	if (!row) return subsection.family;
	return composeTemplate(strings.palateFamilyFractionTemplate, {
		Tag: subsection.family,
		liked: String(row.liked),
		loved: String(row.loved),
		n: String(row.observations),
	});
}

/**
 * 5.3 positional {pole} fill: the frozen cell's FIRST {pole} token is the
 * leaning pole word, the SECOND the opposite pole word (composeTemplate
 * replaces every occurrence with one value, so this cell composes
 * positionally). Pole words come from the EXISTING locked endpoint cells the
 * page already consumes; the CELL text itself is never altered.
 */
function composeIntensityEvidence(row: IntensityEvidenceRow): string {
	const positional = strings.palateIntensityAnsweredTemplate
		.replace("{pole}", () => row.leaningWord)
		.replace("{pole}", () => row.oppositeWord);
	return composeTemplate(positional, {
		k: String(row.answered),
		n: String(row.entryCount),
	});
}

/**
 * Full/Emerging claims body. The engine leaning leads as the headline claim —
 * rendered only while the leaning family's own subsection claim is allowed
 * (the per-subsection floor applies to the headline too; a tie/null leaning
 * invents nothing). Ranked claims render in the engine's first-discovery order
 * (the decision mirrors the engine verbatim — no re-sorting); each family's
 * Observations render as raw counts labeled as counts at ANY count. The
 * intensity tallies are a structurally separate section from the family
 * patterns (distinct child groups of the derivation-result container).
 *
 * 5.3 evidence honesty: every claimAllowed family claim row carries its inline
 * fraction, and every claimAllowed axis with a non-null pole renders the frozen
 * answered-count row inside the tallies — the claim surfaces carry the 5.4 tap
 * affordance while the tallies keep the no-tap prohibition (the headline itself
 * gains no separate ornament).
 */
function PalateClaimsBody({
	decision,
	emerging,
	evidence,
	onClaimPress,
}: {
	decision: Extract<PalateStateDecision, { state: "full" | "emerging" }>;
	emerging: boolean;
	evidence: PalateEvidence;
	onClaimPress: (familyLabel: string) => void;
}) {
	const familySubsections = decision.subsections.filter((s) => s.subsection === "family");
	const axisSubsections = decision.subsections.filter((s) => s.subsection === "axis");
	const leaningSubsection =
		decision.leaning === null
			? undefined
			: familySubsections.find((s) => s.family === decision.leaning);
	const headlineAllowed = leaningSubsection?.claimAllowed === true;
	const leaning = decision.leaning;
	const contextTemplate = emerging
		? strings.palateEmergingContextTemplate
		: strings.palateFullContextTemplate;
	const headlineTemplate = emerging
		? strings.palateEmergingHeadlineTemplate
		: strings.palateFullHeadlineTemplate;
	const headlineClaim =
		headlineAllowed && leaning !== null
			? composeTemplate(headlineTemplate, { family: leaning })
			: null;

	return (
		<>
			{/* 2026-11-02 founder-briefed visual refresh: the context line is now a
			    quiet small-caps overline above the hero headline — a styling change
			    ONLY (frozen cell, exact composed text, testIDs, roles and the tap
			    seams are untouched; textTransform is presentation, the text prop is
			    byte-identical). */}
			<Text style={[styles.contextLine, styles.textMuted]}>
				{composeTemplate(contextTemplate, { n: String(decision.entryCount) })}
			</Text>
			{headlineClaim !== null && (
				// 5.4: the rendered headline claim is tappable with the SAME
				// composition — its evidence set equals the leaning family's row.
				// Merged-element house rule: the host Pressable is the only accessible
				// element carrying the frozen composed claim text.
				<Pressable
					testID="palate-headline-claim"
					accessibilityRole="button"
					accessibilityLabel={headlineClaim}
					style={styles.claimTouchTarget}
					onPress={() => {
						if (leaning !== null) onClaimPress(leaning);
					}}
				>
					<Text accessible={false} style={[styles.headline, styles.textPrimary]}>
						{headlineClaim}
					</Text>
				</Pressable>
			)}
			{/* Patterns: family claims (floor-gated) — engine first-discovery order.
			    2026-11-02 visual refresh: each family subsection is an elevated
			    group card (bgSurface + hairline border — the shared token anatomy)
			    so the seven-family stack reads as distinct cards, and each card
			    carries the SAME decorative family glyph the logs use (the exported
			    FAMILY_GLYPHS map over the frozen glyph cells — one visual identity
			    for a family across capture, edit and the palate). ZERO structure
			    change: testIDs, composed texts, roles, tap seams and the
			    patterns/tallies separation are untouched; glyphs are
			    accessible={false} decorative children (never the sole signal). */}
			<View testID="palate-patterns" style={styles.stack}>
				{familySubsections.map((subsection) => {
					const evidenceRow = evidence.families.find((row) => row.family === subsection.family);
					const claimText = familyClaimText(subsection, evidenceRow);
					const familyGlyph = FAMILY_GLYPHS[subsection.family] ?? "";
					return (
						<View
							key={subsection.family}
							testID={`palate-family-${subsection.family}`}
							style={styles.groupCard}
						>
							{subsection.claimAllowed ? (
								// 5.3: the claim row carries its inline fraction (evidence-or-silence
								// is satisfied at the data layer — the row exists for every
								// claimAllowed family). 5.4: the row is the claim-to-catalog tap
								// control — same composed text, same styles; the host Pressable is
								// the only accessible element carrying it (merged-element house
								// rule) and the 5.3 heading role yields to button semantics.
								<Pressable
									testID={`palate-claim-${subsection.family}`}
									accessibilityRole="button"
									accessibilityLabel={claimText}
									style={styles.claimTouchTarget}
									onPress={() => onClaimPress(subsection.family)}
								>
									{familyGlyph !== "" && (
										<Text accessible={false} style={styles.familyGlyph}>
											{familyGlyph}
										</Text>
									)}
									<Text accessible={false} style={[styles.claim, styles.textPrimary]}>
										{claimText}
									</Text>
								</Pressable>
							) : (
								// Below the floor the family name demotes to a plain observations
								// label — the interpretive claim is withheld, the count is not,
								// and the demoted label stays NON-tappable (5.4 negative).
								<View style={styles.demotedRow}>
									{familyGlyph !== "" && (
										<Text accessible={false} style={styles.familyGlyph}>
											{familyGlyph}
										</Text>
									)}
									<Text style={[styles.value, styles.textPrimary]}>{subsection.family}</Text>
								</View>
							)}
							<View style={styles.countRow}>
								<Text style={[styles.meta, styles.textMuted]}>
									{strings.palateObservationsLabel}
								</Text>
								<Text style={[styles.countValue, styles.textPrimary]}>
									{String(subsection.observations)}
								</Text>
							</View>
						</View>
					);
				})}
			</View>
			{/* Tallies: intensity counts — structurally separate from the patterns.
			    2026-11-02 visual refresh: the axis groups share the patterns' card
			    anatomy (one visual card system for the whole summary). ZERO
			    structure change: testIDs, composed texts and the no-tap prohibition
			    are untouched — the axis rows stay plain display furniture. */}
			<View testID="palate-tallies" style={styles.stack}>
				{axisSubsections.map((subsection) => {
					// 5.3: the frozen answered-count row renders ONLY while the axis
					// subsection claim is allowed AND the engine pole is non-null (the
					// data layer already gated both) — a below-floor axis keeps exactly
					// the 5.2 counts-only rendering.
					const intensityRow = evidence.intensity.find((row) => row.axis === subsection.axis);
					return (
						<View
							key={subsection.axis}
							testID={`palate-axis-${subsection.axis}`}
							style={styles.groupCard}
						>
							<Text style={[styles.meta, styles.textMuted]}>{axisLabelFor(subsection.axis)}</Text>
							<View style={styles.countRow}>
								<Text style={[styles.meta, styles.textMuted]}>
									{strings.palateObservationsLabel}
								</Text>
								<Text style={[styles.countValue, styles.textPrimary]}>
									{String(subsection.observations)}
								</Text>
							</View>
							{intensityRow && (
								<Text style={[styles.value, styles.textPrimary]}>
									{composeIntensityEvidence(intensityRow)}
								</Text>
							)}
						</View>
					);
				})}
			</View>
			{emerging && (
				<Text style={[styles.sharpeningLine, styles.textMuted]}>
					{strings.palateSharpeningLine}
				</Text>
			)}
		</>
	);
}

const styles = StyleSheet.create({
	resultContainer: {
		width: "100%",
		alignItems: "center",
		padding: spacing["space-lg"],
	},
	// 2026-11-02 founder-briefed visual refresh: the summary reads as a card
	// system — every token is an existing design-system value (12-color
	// discipline; no new hues, no new scale steps). Structure/copy/testIDs are
	// untouched; these are presentation-only additions and restyles.
	stack: {
		width: "100%",
		marginTop: spacing["space-md"],
		gap: spacing["space-sm"],
	},
	groupCard: {
		width: "100%",
		backgroundColor: colors.bgSurface,
		borderColor: colors.borderHairline,
		borderWidth: StyleSheet.hairlineWidth,
		borderRadius: spacing["space-sm"],
		padding: spacing["space-md"],
		gap: spacing["space-2xs"],
	},
	// The context line as a quiet small-caps overline (textTransform is
	// presentation only — the composed text prop stays byte-identical).
	contextLine: {
		fontSize: typeScale["text-sm"],
		letterSpacing: platformConstants.typography.trackingWidePt,
		textTransform: "uppercase",
		textAlign: "center",
	},
	familyGlyph: {
		fontSize: typeScale["text-lg"],
	},
	demotedRow: {
		flexDirection: "row",
		alignItems: "center",
		gap: spacing["space-2xs"],
		minHeight:
			Platform.OS === "ios" ? platformConstants.tapTarget.minPt : platformConstants.tapTarget.minDp,
	},
	countRow: {
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
		gap: spacing["space-xs"],
	},
	countValue: {
		fontSize: typeScale["text-xl"],
		fontWeight: "700",
	},
	sharpeningLine: {
		fontSize: typeScale["text-sm"],
		fontStyle: "italic",
		textAlign: "center",
		marginTop: spacing["space-sm"],
	},
	statement: {
		fontSize: typeScale["text-lg"],
		textAlign: "center",
	},
	headline: {
		fontSize: typeScale["text-3xl"],
		fontWeight: "700",
		textAlign: "center",
		marginTop: spacing["space-xs"],
	},
	claim: {
		fontSize: typeScale["text-md"],
		fontWeight: "600",
		flexShrink: 1,
	},
	// Story 5.4 w1 remediation: the two claim Pressables (family claim row +
	// leaning headline) are the page's only tappable surfaces — they carry the
	// platform minimum touch target (44pt/48dp, platformConstants.tapTarget —
	// the codebase's only sanctioned raw dp/pt source; catalog-row precedent)
	// so the bare-Pressable line box never drops below the floor. The composed
	// claim text/styles ride the child Text unchanged; only the host gains the
	// floor with content centering.
	claimTouchTarget: {
		minHeight:
			Platform.OS === "ios" ? platformConstants.tapTarget.minPt : platformConstants.tapTarget.minDp,
		width: "100%",
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "flex-start",
		gap: spacing["space-2xs"],
	},
	// Story 5.5: the one-time milestone suggestion banner. The host Pressable is
	// the prompt seam's merged dismiss element at the platform tap-target floor
	// (the 5.4 claimTouchTarget discipline); the CTA rides the page-action
	// variant's own full-width in-flow placement, so the two stack as one
	// in-flow prompt below the claims body.
	milestoneBanner: {
		minHeight:
			Platform.OS === "ios" ? platformConstants.tapTarget.minPt : platformConstants.tapTarget.minDp,
		width: "100%",
		alignItems: "center",
		justifyContent: "center",
		marginTop: spacing["space-md"],
	},
	milestoneHeadline: {
		fontSize: typeScale["text-lg"],
		fontWeight: "600",
		textAlign: "center",
	},
	meta: {
		fontSize: typeScale["text-sm"],
		marginTop: spacing["space-xs"],
	},
	value: {
		fontSize: typeScale["text-md"],
	},
	textPrimary: {
		color: colors.textPrimary,
	},
	// 2026-11-02 visual refresh: the quiet-tone companion for label/overline
	// nodes (the context line, the Observations label, the axis label, the
	// sharpening line, the near-empty counts) — hierarchy through the existing
	// muted token, never a new hue.
	textMuted: {
		color: colors.textMuted,
	},
});
