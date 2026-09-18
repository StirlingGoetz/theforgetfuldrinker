import { colors, spacing, typeScale } from "@forgetfuldrinker/design-tokens";
import {
	derivePalate,
	type PalateEntryInput,
	type PalateIntensityAxis,
} from "@forgetfuldrinker/domain";
import { CtaButton, QuietError } from "@forgetfuldrinker/ui-native";
import { useFocusEffect, useRouter } from "expo-router";
import { type ReactNode, useCallback, useMemo, useRef, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";

import { flavorOptions } from "../../src/data/flavor-options.ts";
import { type PalateRawRow, readPalateRows } from "../../src/data/palate-read.ts";
import { decidePalateState, type PalateStateDecision } from "../../src/data/palate-states.ts";
import { createStoreQuery } from "../../src/data/runtime-access.ts";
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
//   Near-empty (1–2)    statement + "{n} pours logged · {k} Loved" + one CTA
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
 * `verdict` column is page-level display data (the Loved count) and is NOT part
 * of the derivation input.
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

/** The page's display-only unit: the ok decision plus its Loved count. */
interface PalateHeldResult {
	decision: PalateStateDecision;
	lovedCount: number;
}

export default function PalateScreen() {
	const router = useRouter();
	const scrollRef = useRef<ScrollView>(null);
	const query = useMemo(() => createStoreQuery(), []);
	const [held, setHeld] = useState<PalateHeldResult | null>(null);
	const [failure, setFailure] = useState<"read" | "derive" | null>(null);
	// Stale-result suppression across EVERY recompute source (each focus effect
	// run and each user-initiated Try again starts a new epoch; a superseded or
	// blurred-away attempt's commit never lands — 5.1 cancelled-flag discipline).
	const epochRef = useRef(0);

	const runRecompute = useCallback(async () => {
		const epoch = ++epochRef.current;
		try {
			const rows = await readPalateRows(query);
			if (epochRef.current !== epoch) return;
			const lovedCount = rows.filter((row) => row.verdict === "Loved").length;
			let decision: PalateStateDecision;
			try {
				decision = decidePalateState({
					stage: "ok",
					entryCount: rows.length,
					derivation: derivePalate({ entries: rows.map(palateEntryFromRow), familyForTag }),
				});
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
			setHeld({ decision, lovedCount });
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
						<PalateClaimsBody
							decision={activeDecision}
							emerging={activeDecision.state === "emerging"}
						/>
					) : activeDecision.state === "near-empty" ? (
						<>
							<Text style={[styles.statement, styles.textPrimary]}>
								{strings.palateNearEmptyStatement}
							</Text>
							<Text style={[styles.meta, styles.textPrimary]}>
								{composeTemplate(strings.palateNearEmptyCountsTemplate, {
									n: String(activeDecision.entryCount),
									k: String(held?.lovedCount ?? 0),
								})}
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
 * Full/Emerging claims body. The engine leaning leads as the headline claim —
 * rendered only while the leaning family's own subsection claim is allowed
 * (the per-subsection floor applies to the headline too; a tie/null leaning
 * invents nothing). Ranked claims render in the engine's first-discovery order
 * (the decision mirrors the engine verbatim — no re-sorting); each family's
 * Observations render as raw counts labeled as counts at ANY count. The
 * intensity tallies are a structurally separate section from the family
 * patterns (distinct child groups of the derivation-result container).
 */
function PalateClaimsBody({
	decision,
	emerging,
}: {
	decision: Extract<PalateStateDecision, { state: "full" | "emerging" }>;
	emerging: boolean;
}) {
	const familySubsections = decision.subsections.filter((s) => s.subsection === "family");
	const axisSubsections = decision.subsections.filter((s) => s.subsection === "axis");
	const leaningSubsection =
		decision.leaning === null
			? undefined
			: familySubsections.find((s) => s.family === decision.leaning);
	const headlineAllowed = leaningSubsection?.claimAllowed === true;
	const contextTemplate = emerging
		? strings.palateEmergingContextTemplate
		: strings.palateFullContextTemplate;
	const headlineTemplate = emerging
		? strings.palateEmergingHeadlineTemplate
		: strings.palateFullHeadlineTemplate;

	return (
		<>
			<Text style={[styles.meta, styles.textPrimary]}>
				{composeTemplate(contextTemplate, { n: String(decision.entryCount) })}
			</Text>
			{headlineAllowed && decision.leaning !== null && (
				<Text style={[styles.headline, styles.textPrimary]}>
					{composeTemplate(headlineTemplate, { family: decision.leaning })}
				</Text>
			)}
			{/* Patterns: family claims (floor-gated) — engine first-discovery order. */}
			<View testID="palate-patterns" style={styles.section}>
				{familySubsections.map((subsection) => (
					<View key={subsection.family} testID={`palate-family-${subsection.family}`}>
						{subsection.claimAllowed ? (
							<Text style={[styles.claim, styles.textPrimary]} accessibilityRole="header">
								{subsection.family}
							</Text>
						) : (
							// Below the floor the family name demotes to a plain observations
							// label — the interpretive claim is withheld, the count is not.
							<Text style={[styles.value, styles.textPrimary]}>{subsection.family}</Text>
						)}
						<Text style={[styles.meta, styles.textPrimary]}>{strings.palateObservationsLabel}</Text>
						<Text style={[styles.value, styles.textPrimary]}>
							{String(subsection.observations)}
						</Text>
					</View>
				))}
			</View>
			{/* Tallies: intensity counts — structurally separate from the patterns. */}
			<View testID="palate-tallies" style={styles.section}>
				{axisSubsections.map((subsection) => (
					<View key={subsection.axis} testID={`palate-axis-${subsection.axis}`}>
						<Text style={[styles.meta, styles.textPrimary]}>{axisLabelFor(subsection.axis)}</Text>
						<Text style={[styles.meta, styles.textPrimary]}>{strings.palateObservationsLabel}</Text>
						<Text style={[styles.value, styles.textPrimary]}>
							{String(subsection.observations)}
						</Text>
					</View>
				))}
			</View>
			{emerging && (
				<Text style={[styles.meta, styles.textPrimary]}>{strings.palateSharpeningLine}</Text>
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
	section: {
		width: "100%",
		marginTop: spacing["space-md"],
	},
	statement: {
		fontSize: typeScale["text-lg"],
		textAlign: "center",
	},
	headline: {
		fontSize: typeScale["text-2xl"],
		fontWeight: "700",
		textAlign: "center",
		marginTop: spacing["space-sm"],
	},
	claim: {
		fontSize: typeScale["text-lg"],
		fontWeight: "600",
		marginTop: spacing["space-sm"],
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
});
