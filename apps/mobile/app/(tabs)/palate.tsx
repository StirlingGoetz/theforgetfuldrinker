import { colors } from "@forgetfuldrinker/design-tokens";
import { derivePalate, type PalateDerivation, type PalateEntryInput } from "@forgetfuldrinker/domain";
import { useFocusEffect } from "expo-router";
import { useCallback, useMemo, useRef, useState } from "react";
import { ScrollView, Text, View } from "react-native";

import { type CatalogRawRow, readCatalogRows } from "../../src/data/catalog-read.ts";
import { flavorOptions } from "../../src/data/flavor-options.ts";
import { createStoreQuery } from "../../src/data/runtime-access.ts";
import { tabTopScrollRegistry } from "../../src/navigation/scroll-registry.ts";

// Story 5.1 (FR-29; ARCHITECTURE §8) — the palate home route body: the derivation is
// RECOMPUTED on every open (mount + every focus return; catalog 4.1 focus re-read +
// stale-result suppression precedent) from the already-read entries. Nothing is cached
// across opens and nothing is ever persisted (no storage, no meta row, no draft) — the
// derivation result lives only as display-only local state. During an async recompute the
// PREVIOUS result stays rendered display-only: no spinner, no skeleton, no RefreshControl,
// no pull-to-refresh, no blank frame (NFR-3: all derivation is local). The 2.4 chrome is
// byte-identical: register the top-scroll callback on focus, unregister on blur; the
// BottomBar resolves the REGISTERED (focused) callback on active-tab reselection. No chrome
// of its own (S1-chrome-place). Empty/failure page arms and all framing copy are 5.2's —
// this body renders only the copy-free derived structure (`palate-derivation-result`,
// mounted exactly when a result exists; 5.2/5.3 dress it).

// Caller-side lexicon projection (the engine owns no lexicon and normalizes nothing): each
// stored tag id resolves against the validated bundled lexicon; ids that do not resolve
// exactly (retired/unknown) are handed to the engine unresolved and contribute nothing.
const FAMILY_FOR_TAG = new Map(flavorOptions.options.map((tag) => [tag.id, tag.family]));
const familyForTag = (tagId: string): string | undefined => FAMILY_FOR_TAG.get(tagId);

/**
 * Stored-truth row → plain palate input. `flavor_tags` is already validated at the read
 * boundary (4.1/4.2); slider columns pass through verbatim — absent columns stay absent
 * (never fabricated), and the engine owns every defensive check (fail-closed TypeError;
 * explicit `null` is unset, `0` is a value).
 */
function palateEntryFromRow(row: CatalogRawRow): PalateEntryInput {
	const sliders = row as CatalogRawRow & Record<string, unknown>;
	const intensity: {
		sweetDry?: number | null;
		lightFull?: number | null;
		smoothPunchy?: number | null;
	} = {};
	for (const [axis, column] of [
		["sweetDry", "slider_sweet_dry"],
		["lightFull", "slider_light_full"],
		["smoothPunchy", "slider_smooth_punchy"],
	] as const) {
		const stored = sliders[column];
		if (stored !== undefined) intensity[axis] = stored as number | null;
	}
	return { flavorTags: row.flavor_tags, intensity };
}

export default function PalateScreen() {
	const scrollRef = useRef<ScrollView>(null);
	const query = useMemo(() => createStoreQuery(), []);
	const [derivation, setDerivation] = useState<PalateDerivation | null>(null);

	useFocusEffect(
		useCallback(() => {
			tabTopScrollRegistry.registerTabTopScroll("palate", () => {
				scrollRef.current?.scrollTo({ y: 0 });
			});
			// One derivation per open: read → map → derive, with stale-result suppression
			// (a superseded commit never lands). A read or derivation failure holds the
			// previous result display-only — the failure arm is 5.2's, never this story's.
			let cancelled = false;
			void (async () => {
				try {
					const rows = await readCatalogRows(query);
					if (cancelled) return;
					setDerivation(derivePalate({ entries: rows.map(palateEntryFromRow), familyForTag }));
				} catch {
					// Held display-only; no auto-retry, no error surface (5.2 owns the arm).
				}
			})();
			return () => {
				cancelled = true;
				tabTopScrollRegistry.unregisterTabTopScroll("palate");
			};
		}, [query]),
	);

	return (
		<ScrollView
			ref={scrollRef}
			className="flex-1 bg-bg-base"
			contentContainerStyle={{ flexGrow: 1, alignItems: "center", justifyContent: "center" }}
		>
			{derivation !== null && (
				<View testID="palate-derivation-result">
					{derivation.flavor.families.map((claim) => (
						<View key={claim.family} testID={`palate-family-${claim.family}`}>
							{claim.tags.map((tag) => (
								<Text key={tag} className="text-base" style={{ color: colors.textPrimary }}>
									{tag}
								</Text>
							))}
						</View>
					))}
				</View>
			)}
		</ScrollView>
	);
}
