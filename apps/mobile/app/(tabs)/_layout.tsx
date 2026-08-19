import { BottomBar, GlobalHeader } from "@forgetfuldrinker/ui-native";
import { router, Tabs, useSegments } from "expo-router";
import { View } from "react-native";

import { tabTopScrollRegistry } from "../../src/navigation/scroll-registry.ts";
import { strings } from "../../src/strings/en.ts";

// Story 2.4 (AC1; spec §B) — the (tabs) group layout: the home-level chrome
// mounts HERE (visible on home-level pages only, never on drill-ins — the
// visibility contract holds by construction):
//   - GlobalHeader: one trailing ⚙ action — the SOLE settings door (S3; the
//     static arm pins exactly one /settings push site in app/**).
//   - Tabs with the NATIVE tab bar suppressed (tabBar: () => null — the project
//     BottomBar is the ONLY bottom chrome; pinned contract, mechanism per the
//     bundled bottom-tabs navigator's `tabBar` option).
//   - BottomBar (2.1): the tap-to-top channel — onTabPress(tab, wasActive):
//     wasActive=true resolves the REGISTERED top-scroll of that tab's focused
//     home screen (src/navigation/scroll-registry, §F); wasActive=false
//     navigates (per-tab navigation state survives — AD-13). The center ＋
//     routes the log flow (the FR-1 first-ever/resume destination).
// Home route files (catalog/palate) import NEITHER chrome (S1-chrome-place).

const TAB_ROUTES: Record<"catalog" | "palate", `/(tabs)/${"catalog" | "palate"}`> = {
	catalog: "/(tabs)/catalog",
	palate: "/(tabs)/palate",
};

export default function TabsLayout() {
	const segments = useSegments();
	const last = segments.length > 0 ? segments[segments.length - 1] : null;
	const activeTab = last === "palate" ? "palate" : "catalog";

	const onTabPress = (tab: "catalog" | "palate", wasActive: boolean) => {
		if (wasActive) {
			// Active-tab reselection: fire the focused screen's REGISTERED
			// top-scroll (null when unregistered — the stale callback never
			// fires, R-007).
			tabTopScrollRegistry.topScrollFor(tab)?.();
		} else {
			router.navigate(TAB_ROUTES[tab]);
		}
	};

	return (
		<View className="flex-1 bg-bg-base">
			<GlobalHeader
				title={strings.appHeading}
				action={{
					icon: "⚙",
					accessibilityLabel: strings.settingsActionLabel,
					onPress: () => router.push("/settings"),
				}}
			/>
			<Tabs tabBar={() => null}>
				<Tabs.Screen name="catalog" />
				<Tabs.Screen name="palate" />
			</Tabs>
			<BottomBar
				activeTab={activeTab}
				labels={{
					catalog: strings.tabCatalogLabel,
					log: strings.logActionLabel,
					palate: strings.tabPalateLabel,
				}}
				logAccessibilityLabel={strings.logActionLabel}
				onTabPress={onTabPress}
				onLogPress={() => router.push("/log/new")}
			/>
		</View>
	);
}
