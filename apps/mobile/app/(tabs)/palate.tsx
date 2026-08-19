import { useFocusEffect } from "expo-router";
import { useRef } from "react";
import { ScrollView, Text } from "react-native";
import { colors } from "@forgetfuldrinker/design-tokens";

import { tabTopScrollRegistry } from "../../src/navigation/scroll-registry.ts";
import { strings } from "../../src/strings/en.ts";

// Story 2.4 (AC1 + AC1 And; spec §B/§F) — the palate home route: placeholder
// body (E5 replaces the body; the scroll registration + group chrome stay).
// Same §F contract as the catalog route: register the top-scroll callback on
// focus, unregister on blur; the BottomBar resolves the REGISTERED (focused)
// callback on active-tab reselection. No chrome of its own (S1-chrome-place).
export default function PalateScreen() {
	const scrollRef = useRef<ScrollView>(null);

	useFocusEffect(() => {
		tabTopScrollRegistry.registerTabTopScroll("palate", () => {
			scrollRef.current?.scrollTo({ y: 0 });
		});
		return () => {
			tabTopScrollRegistry.unregisterTabTopScroll("palate");
		};
	});

	return (
		<ScrollView
			ref={scrollRef}
			className="flex-1 bg-bg-base"
			contentContainerStyle={{ flexGrow: 1, alignItems: "center", justifyContent: "center" }}
		>
			<Text className="text-base" style={{ color: colors.textPrimary }}>
				{strings.palatePlaceholderBody}
			</Text>
		</ScrollView>
	);
}
