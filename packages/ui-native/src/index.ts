// Public entry point of @forgetfuldrinker/ui-native (Story 2.1, UX-DR2).
// The 10 project-owned DS components land story by story (AD-8); chrome ships
// first: global-header · bottom-bar · drill-in-header · action-bar · section-label.
// Deep imports are boundary violations (scripts/gates/check-import-boundaries.sh).

export type { ActionBarAction, ActionBarProps } from "./components/action-bar.tsx";
export { ActionBar } from "./components/action-bar.tsx";
export type { BottomBarProps, BottomBarTab } from "./components/bottom-bar.tsx";
export { BottomBar } from "./components/bottom-bar.tsx";
export type { DrillInHeaderExit, DrillInHeaderProps } from "./components/drill-in-header.tsx";
export { DrillInHeader } from "./components/drill-in-header.tsx";
export type { GlobalHeaderAction, GlobalHeaderProps } from "./components/global-header.tsx";
export { GlobalHeader } from "./components/global-header.tsx";
export type { SectionLabelProps } from "./components/section-label.tsx";
export { SectionLabel } from "./components/section-label.tsx";
