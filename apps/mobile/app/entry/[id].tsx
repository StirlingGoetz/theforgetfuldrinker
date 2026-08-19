import { colors } from "@forgetfuldrinker/design-tokens";
import { DrillInHeader } from "@forgetfuldrinker/ui-native";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Text, View } from "react-native";

import { type EntryRow, readEntryRow } from "../../src/data/entry-read.ts";
import { createStoreQuery } from "../../src/data/runtime-access.ts";
import { strings } from "../../src/strings/en.ts";

// Story 2.4 (AC1; spec §B single-doorway + §E seam) — the entry detail
// drill-in: receives the entry ID from ROUTE PARAMS ONLY (no data props from
// any caller — the doorway is single and parent-agnostic) and re-reads from the
// store through the stable `readEntryRow` seam (3.1 implements behind it).
// The E2 resolution is the not-found shape (the `entries` table is 3.1's
// migration; a rejected statement over the not-yet-existing table resolves to
// the same null) — the screen renders the string-keyed placeholder detail body.
// 4.5/4.6 replace the body; the doorway and the seam stay.
export default function EntryDetailScreen() {
	// The doorway's single input is typed at the param (the [id] segment is a
	// required string: the route cannot exist without it — the runtime
	// undefined guard below stays as a safety net, never a contract).
	const { id } = useLocalSearchParams<{ id: string }>();
	const [row, setRow] = useState<EntryRow | null>(null);

	useEffect(() => {
		if (id === undefined) return; // vacuous ids never reach the store
		let cancelled = false;
		void readEntryRow(createStoreQuery(), id).then(
			(r) => {
				if (!cancelled) setRow(r);
			},
			() => {
				// A rejected statement (E2: no `entries` table) is the not-found
				// shape at this seam — the screen owns this rendering.
				if (!cancelled) setRow(null);
			},
		);
		return () => {
			cancelled = true;
		};
	}, [id]);

	return (
		<View className="flex-1 bg-bg-base">
			<DrillInHeader
				exit={{
					kind: "back",
					accessibilityLabel: strings.backActionLabel,
					onPress: () => router.back(),
				}}
			/>
			<View className="flex-1 items-center justify-center">
				{row === null ? (
					<Text className="text-base" style={{ color: colors.textPrimary }}>
						{strings.entryDetailPlaceholderBody}
					</Text>
				) : (
					// E4/4.6 owns the entry data body (the doorway + seam stay).
					<View key="entry-data-slot" />
				)}
			</View>
		</View>
	);
}
