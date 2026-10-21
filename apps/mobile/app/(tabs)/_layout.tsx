import { BottomBar, GlobalHeader } from "@forgetfuldrinker/ui-native";
import { router, Tabs, useSegments } from "expo-router";
import { useCallback, useEffect, useRef } from "react";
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

	// ⚙ dedupe (the step-7 EC-6 mechanism corner, recorded decision): the spec
	// pins the mechanism verbatim — the ⚙ onPress performs the spec line's push
	// of the /settings route, the SOLE settings door (the L1 static arm counts
	// exactly ONE push site in app/** non-test — this comment deliberately AVOIDS
	// the quoted token, which its line-scan would count as a second site) — but
	// expo-router push always APPENDS a Stack entry, and the ⚙ exists only on
	// home-level pages, so a fast double-press is the sole reachable
	// duplication shape (two /settings entries; the user must press back twice).
	// Keep the pinned push single-instance: the handler is a synchronous dedupe —
	// once a push toward /settings is recorded, a further press is a NO-OP; the
	// guard clears ONLY when the current route has moved OFF the settings route
	// (the effect below, keyed on the segments leaf), so a later press from a
	// home page pushes normally again. The ref (not the render-captured `last`)
	// is what the stale closure reads, so the dedupe holds across the frame the
	// route change has not re-rendered yet — in the real app AND in the mock
	// (whose `push` updates segments synchronously but re-renders later).
	const settingsPushRef = useRef(false);
	useEffect(() => {
		if (last !== "settings") settingsPushRef.current = false;
	}, [last]);

	const onSettingsPress = useCallback(() => {
		if (settingsPushRef.current) return; // on /settings (or its push in flight) ⇒ no duplicate entry
		settingsPushRef.current = true;
		router.push("/settings");
	}, []);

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
				title={activeTab === "catalog" ? strings.catalogHeading : strings.palateHeading}
				action={{
					icon: "⚙",
					accessibilityLabel: strings.settingsActionLabel,
					onPress: onSettingsPress,
				}}
			/>
			{/* 2026-10-21 device-defect fix: the tab navigator rendered its OWN
			    header on top of this layout's GlobalHeader — a light band with the
			    raw route name ("catalog"/"palate") between the project header and
			    the page body. The project chrome is the ONLY header; the navigator
			    header is suppressed (the native tab bar was already suppressed). */}
			<Tabs screenOptions={{ headerShown: false }} tabBar={() => null}>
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
