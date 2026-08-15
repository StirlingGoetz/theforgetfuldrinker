// UX-DR1 color tokens — 12, dark-first. Source-verbatim:
// design-artifacts/D-Design-System/00-design-system.md (ADOPTED 2026-08-02,
// founder-approved; values pinned there are the contract — this file must match
// them exactly, enforced by src/tokens.test.ts + src/contrast.test.ts).
// The metaphor: the room (warm near-black surfaces) and the liquid (one amber
// accent, spent only on commitment moments — selected chips, set sliders, the
// save morph). Never decoration, never large fills. Color is never the sole
// signal. Dark is the baseline, not a variant — no light-mode tokens in v1.
export const colors = {
	/** Page background — warm near-black. */
	bgBase: "#14100D",
	/** Fields, sheets. */
	bgSurface: "#1E1813",
	/** Picker sheet, dialogs. */
	bgRaised: "#26201A",
	/** Pinned-chrome separators, field borders. */
	borderHairline: "#2E2620",
	/** Warm off-white (~14:1 on base, AA). */
	textPrimary: "#F2EAE0",
	/** Placeholders, hints — never sole carrier of meaning (~7:1 on base, AA). */
	textMuted: "#A89884",
	/** Disabled labels — NON-INTERACTIVE signal only, AA-exempt (~3.2:1).
	 * Monitor on real devices (OLED + night-shift, OQ-2); fallback #7D6F61 if
	 * too faint in dim light. */
	textDisabled: "#6B5F53",
	/** Amber — selected/active commitment states ONLY (~8:1 on base, AA). */
	accent: "#E8A33D",
	/** Pressed state on amber affordances. */
	accentPress: "#C9852A",
	/** Text/glyphs on amber (~8:1, AA). */
	onAccent: "#1A1208",
	/** Unset slider tracks, unselected chip borders. */
	trackDim: "#3A302A",
	/** Quiet red — error notices, never sole signal (~4.6:1 on base, AA). */
	error: "#D97B6C",
} as const;
