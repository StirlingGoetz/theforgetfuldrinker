import { colors } from "@forgetfuldrinker/design-tokens";
import { StatusBar } from "expo-status-bar";
import { Text, View } from "react-native";

import { strings } from "../src/strings/en";

// Placeholder screen (Story 1.2 scaffold). App navigation routes land in 2.4;
// since Story 2.1 it renders on the real dark-first token baseline (UX-DR1/DR5)
// two ways that stay in lockstep: design-tokens values via the public entry
// (style prop), and Uniwind tailwind classes over the same @theme palette
// (AD-8 styling glue validated here — Story 2.1 Task 3). Story 2.2 (NFR-6): the
// title is referenced by key from the single externalized strings module — the
// Maestro single-source extractor (scripts/tests/test-ci-structure.sh) re-pointed
// at that module's value in the same pass.
export default function PlaceholderScreen() {
	return (
		<View className="flex-1 items-center justify-center bg-bg-base">
			<Text className="text-base" style={{ color: colors.textPrimary }}>
				{strings.appTitle}
			</Text>
			<StatusBar style="light" />
		</View>
	);
}
