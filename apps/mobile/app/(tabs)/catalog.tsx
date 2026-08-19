import { colors } from "@forgetfuldrinker/design-tokens";
import { useFocusEffect } from "expo-router";
import { useRef } from "react";
import { ScrollView, Text } from "react-native";

import { tabTopScrollRegistry } from "../../src/navigation/scroll-registry.ts";
import { strings } from "../../src/strings/en.ts";

// Story 2.4 (AC1 + AC1 And; spec §B/§F) — the catalog home route: placeholder
// body (E4 replaces the body; the scroll registration + group chrome stay).
// The PAGE owns scrolling (§F): on focus register this screen's top-scroll
// callback in the app-local registry, unregister on blur — the BottomBar's
// active-tab reselection resolves the REGISTERED (focused) callback only.
// This route imports NO chrome (the group layout owns BottomBar + GlobalHeader,
// S1-chrome-place); no spinner, no bottom chrome of its own.
export default function CatalogScreen() {
	const scrollRef = useRef<ScrollView>(null);

	useFocusEffect(() => {
		tabTopScrollRegistry.registerTabTopScroll("catalog", () => {
			scrollRef.current?.scrollTo({ y: 0 });
		});
		return () => {
			tabTopScrollRegistry.unregisterTabTopScroll("catalog");
		};
	});

	return (
		<ScrollView
			ref={scrollRef}
			className="flex-1 bg-bg-base"
			contentContainerStyle={{ flexGrow: 1, alignItems: "center", justifyContent: "center" }}
		>
			<Text className="text-base" style={{ color: colors.textPrimary }}>
				{strings.catalogPlaceholderBody}
			</Text>
		</ScrollView>
	);
}
