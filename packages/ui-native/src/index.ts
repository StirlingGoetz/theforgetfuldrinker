// Public entry point of @forgetfuldrinker/ui-native (Story 2.1, UX-DR2).
// The 10 project-owned DS components land story by story (AD-8); chrome ships
// first: global-header · bottom-bar · drill-in-header · action-bar · section-label.
// Story 2.2 (UX-DR8): quiet-error — the only error style, full-page or inline.
// Story 4.4 (FR-17): cta-button — the single calm call-to-action, empty-state
// + page-action variants (DS hub §321; Catalog empty state is the first use).
// Deep imports are boundary violations (scripts/gates/check-import-boundaries.sh).

export type { ActionBarAction, ActionBarProps } from "./components/action-bar.tsx";
export { ActionBar } from "./components/action-bar.tsx";
export type { BipolarSliderMode, BipolarSliderProps } from "./components/bipolar-slider.tsx";
export { BipolarSlider } from "./components/bipolar-slider.tsx";
export type { BottomBarProps, BottomBarTab } from "./components/bottom-bar.tsx";
export { BottomBar } from "./components/bottom-bar.tsx";
export type {
	ChipGroupMode,
	ChipGroupOption,
	ChipGroupProps,
	ChipGroupSelectionMode,
} from "./components/chip-group.tsx";
export { CHIP_GROUP_MODES, ChipGroup } from "./components/chip-group.tsx";
export type { CtaButtonProps, CtaButtonVariant } from "./components/cta-button.tsx";
export { CtaButton } from "./components/cta-button.tsx";
export type { DrillInHeaderExit, DrillInHeaderProps } from "./components/drill-in-header.tsx";
export { DrillInHeader } from "./components/drill-in-header.tsx";
export type { GlobalHeaderAction, GlobalHeaderProps } from "./components/global-header.tsx";
export { GlobalHeader } from "./components/global-header.tsx";
export type { QuietErrorAction, QuietErrorProps } from "./components/quiet-error.tsx";
export { QuietError } from "./components/quiet-error.tsx";
export type { SectionLabelProps } from "./components/section-label.tsx";
export { SectionLabel } from "./components/section-label.tsx";
export type {
	VerdictSelectorMode,
	VerdictSelectorOption,
	VerdictSelectorProps,
} from "./components/verdict-selector.tsx";
export { VERDICT_SELECTOR_MODES, VerdictSelector } from "./components/verdict-selector.tsx";
