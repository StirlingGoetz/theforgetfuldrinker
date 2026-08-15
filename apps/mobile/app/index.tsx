import { colors, typeScale } from "@forgetfuldrinker/design-tokens";
import { StatusBar } from "expo-status-bar";
import { Text, View } from "react-native";

// Placeholder screen (Story 1.2 scaffold). App navigation routes land in 2.4;
// since Story 2.1 it renders on the real dark-first token baseline (UX-DR1/DR5)
// two ways that stay in lockstep: design-tokens values via the public entry
// (style prop), and Uniwind tailwind classes over the same @theme palette
// (AD-8 styling glue validated here — Story 2.1 Task 3).
export default function PlaceholderScreen() {
	return (
		<View className="flex-1 items-center justify-center bg-bg-base">
			{/* biome-ignore format: single-line text node required — the Maestro single-source
				extractor (scripts/tests/test-ci-structure.sh) reads JSX text nodes line-wise. */}
			<Text className="text-base" style={{ color: colors.textPrimary, fontSize: typeScale["text-md"] }}>The Forgetful Drinker — placeholder</Text>
			<StatusBar style="light" />
		</View>
	);
}
