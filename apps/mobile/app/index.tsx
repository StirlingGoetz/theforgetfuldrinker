import { tokensVersion } from "@forgetfuldrinker/design-tokens";
import { StatusBar } from "expo-status-bar";
import { Text, View } from "react-native";

// Placeholder screen for the monorepo skeleton (Story 1.2). App navigation routes land in
// Epic 2+. Consuming a design-tokens value through the package's public entry point proves
// cross-package source resolution end-to-end from the first commit.
export default function PlaceholderScreen() {
	return (
		<View
			style={{
				flex: 1,
				alignItems: "center",
				justifyContent: "center",
				backgroundColor: "#0B0B0C",
			}}
		>
			<Text style={{ color: "#E8E6E3" }}>The Forgetful Drinker — placeholder</Text>
			<Text style={{ color: "#E8E6E3" }}>design tokens {tokensVersion}</Text>
			<StatusBar style="light" />
		</View>
	);
}
