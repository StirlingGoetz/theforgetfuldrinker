// Story 2.2 AC3 — single externalized strings module (NFR-6: English-only v1, all
// user-facing strings externalized from the first commit so localization is additive
// later BY CONSTRUCTION, never a refactor). One EN copy table, typed keyed lookup —
// key typos are compile errors (keyof typeof), unknown keys never reach runtime.
// No ICU/CLDR, no plural/locale negotiation, no runtime locale switching in v1 and no
// runtime dependencies — plain-Node testable (node --test colocated content/voice suites).
//
// Frozen surfaces (PRD §6 + NFR-9/NFR-10): the error-notice copy below is FROZEN —
// changing any frozen cell is a founder-level decision. Seeded cells are the verbatim
// ones only (byte-exact: U+2014 em dashes, ASCII apostrophes); the E6/E7-owned cells
// (ERR_BACKUP_FAILED setup panel; ERR_RESTORE_INVALID panel copy around the frozen
// sentence) are deliberately NOT seeded here — those epics externalize their own copy
// through this scaffold; no invented copy.
// Seeded cell ↔ locked-code mapping (for the epics that raise them):
// ERR_ENTRY_WRITE_FAILED → errorEntryWriteLog / errorEntryWriteEdit(+Action) /
// errorEntryWriteDelete(+Action) (the 2026-11-06 delete surface — the delete
// seam reuses the locked code, the copy names the rollback truth),
// ERR_ENTRY_NOT_FOUND → errorEntryNotFound(+Action), ERR_PALATE_DERIVE_FAILED →
// errorPalateDerive(+Action), ERR_SHARE_COMPOSE_FAILED → errorShareCompose(+Action),
// ERR_RESTORE_INVALID → errorRestoreInvalidSentence, ERR_STORE_READ_FAILED →
// errorStoreRead(+Action). ERR_BACKUP_FAILED → settingsBackupFailureReason (the
// E7-owned setup panel — 7.1 externalizes its own copy through the NEW additive
// E7-owned cells below, never the shared 2.2 frozen block; the panel cells were
// deliberately not seeded).
export const strings = {
	journalNose: "Nose",
	journalSelected: "{count} selected",
	journalHeading: "Tasting notes",
	journalFinish: "Finish",
	journalShortcuts: "Quick picks",
	journalFromPalate: "From your palate",
	journalAfterfeel: "Afterfeel",
	journalLength: "Length",
	journalBrowse: "Search or browse all notes",
	journalClose: "Close note finder",
	journalOpenGlyph: "⌃",
	journalClosedGlyph: "⌄",
	journalOily: "Oily",
	journalWarming: "Warming",
	journalDrying: "Drying",
	journalShort: "Short",
	journalMedium: "Medium",
	journalLong: "Long",
	journalChoice: "{stage}, {note}",
	journalSummary: "{stage}, {summary}",
	journalIntensityCount: "{count} set",
	journalFinder: "{action} for {stage}",

	// Migrated verbatim from apps/mobile/app/index.tsx (Story 1.2 scaffold title).
	appTitle: "The Forgetful Drinker — placeholder",

	// Story 2.4 (X1 additive keys — the four values are FR-18 CONTRACT strings,
	// 2.1 RNTL-asserted; the shell passes them through BottomBar/GlobalHeader).
	tabCatalogLabel: "Catalog",
	tabPalateLabel: "Palate",
	logActionLabel: "Log a pour",
	settingsActionLabel: "Settings",

	// Story 2.4 (shell chrome — the app heading of the (tabs) group header and the
	// drill-in back exit SR label; DEV-final names, voice-ruled).
	appHeading: "The Forgetful Drinker",
	catalogHeading: "Your Record",
	// 2026-10-21 device-defect fix: the Palate tab's OWN chrome title (page spec
	// 3.1 `palate-title`: "Your Palate", matching the tab and first-person
	// possessive). The group header previously reused the app name here, which
	// contradicted the page spec.
	palateHeading: "Your Palate",
	catalogTypeOther: "Other",
	backActionLabel: "Back",

	// Story 4.2 (FR-14; 2.1 page spec) — the pinned Catalog search field: the
	// byte-exact placeholder contract, the field's DISTINCT accessible name
	// (A11Y-3.2-01 lesson: one shared key across controls never returns), the
	// conditional ✕ clear action's SR label, and the two decorative glyphs the
	// copy gate requires externalized like any rendered JSX text. ADDITIVE
	// ONLY; the 4.4 no-results copy and recovery CTA are deliberately absent
	// (founder-frozen there).
	catalogSearchPlaceholder: "Search name, origin, flavor…",
	catalogSearchFieldLabel: "Search your record",
	catalogSearchClearLabel: "Clear search",
	catalogSearchGlyph: "🔍",
	catalogSearchClearGlyph: "✕",

	// Story 4.3 (FR-15; 2.1 page spec) — the pinned verdict-filter chip row:
	// the page-local "All" chip's visible word and DISTINCT accessible name plus
	// the four icon-only verdict chips' SR labels in locked vocabulary order.
	// One key per control (A11Y-3.2-01). ADDITIVE ONLY; the 4.4 no-results copy
	// and recovery CTA are deliberately absent (founder-frozen there).
	catalogFilterAllLabel: "All",
	catalogFilterAllAccessibilityLabel: "Filter: All",
	catalogFilterDislikedLabel: "Filter: Disliked",
	catalogFilterFineLabel: "Filter: Fine",
	catalogFilterLikedLabel: "Filter: Liked",
	catalogFilterLovedLabel: "Filter: Loved",

	// Story 4.4 (FR-16/FR-17; 2.1 page spec Page States + Empty State object) —
	// the four-state matrix copy: the no-results body + its one-tap recovery
	// action, and the empty-catalog heading/body/CTA/quiet-restore-link quartet.
	// One key per control (A11Y-3.2-01): catalogEmptyLogCta is byte-identical to
	// the bottom bar's logActionLabel but is a DISTINCT control with its OWN key;
	// catalogNoResultsClearAction never shares catalogSearchClearLabel. The read
	// error consumes the frozen errorStoreRead/errorStoreReadAction pair below —
	// consumed, never re-added. ADDITIVE ONLY; VERBATIM frozen cells (em dashes,
	// arrow, ampersand) — founder-level change control.
	catalogNoResultsBody: "No matches — try a different search or clear the filter.",
	catalogNoResultsClearAction: "Clear search & filters",
	catalogEmptyHeading: "Nothing here yet",
	catalogEmptyBody: "Log your first pour — it takes less than a minute.",
	catalogEmptyLogCta: "Log a pour",
	catalogEmptyRestoreLink: "Restoring from a backup? Open Settings →",

	// Story 4.5 (FR-19/FR-20; 2.2 page spec) — the entry detail read view: four
	// frozen section labels in verification order, the price row label, and the
	// locked UTC date template behind the composed "Logged 30 Jul 2026" (the
	// detail composes its own UTC day + short month + full year behind this
	// template — never the catalog row day+month form, never local/relative).
	// entryDetailIntensityLabel is frozen WITHOUT the question mark — distinct
	// from capture logIntensityLabel ("How intense?"). One key per control
	// (A11Y-3.2-01). ADDITIVE ONLY: the slider endpoint and plain-language
	// templates above are consumed, never re-added; every frozen cell above
	// stays byte-identical (NFR-10).
	entryDetailTastedLabel: "What I tasted",
	entryDetailIntensityLabel: "How intense",
	entryDetailNotesLabel: "My notes",
	entryDetailDetailsLabel: "Details",
	entryDetailPricePaidLabel: "Price paid",
	entryDetailLoggedTemplate: "Logged {date}",

	// Story 4.6 (FR-21; PRD FR-22 copy block; 2.2 spec §7) — the detail action
	// bar: exactly two actions with founder-frozen labels plus the two
	// decorative glyphs the copy gate requires externalized like any rendered
	// JSX text (catalogSearchGlyph precedent). ADDITIVE ONLY, one key per
	// control (A11Y-3.2-01 — the visible label IS the accessible name; the
	// glyph carries none).
	entryDetailShareLabel: "Share",
	entryDetailEditLabel: "Edit",
	entryDetailShareIcon: "↑",
	entryDetailEditIcon: "✎",

	// Story delete-logged-pour (2026-11-06 founder request; spec
	// spec-delete-logged-pour.md) — the detail action bar's THIRD action
	// (Delete, LAST after Share and Edit) plus the ONE OS-native confirm.
	// ADDITIVE ONLY: the 4.6 frozen Share/Edit cells above stay byte-identical;
	// the confirm cells are NEW keys (never a reuse or reword of the 3.8
	// logDiscard* or 4.8 entryEditDiscard* cells). The action-bar label and the
	// confirm's destructive verb share the byte "Delete" under distinct keys —
	// the sanctioned same-word/distinct-surface repeat (the sharePreviewEdit
	// "Edit" precedent; NFR-9 binds one code per surface, not byte coincidence).
	entryDetailDeleteLabel: "Delete",
	entryDetailDeleteIcon: "🗑",
	entryDeleteConfirmTitle: "Delete this pour?",
	entryDeleteKeepAction: "Keep it",
	entryDeleteConfirmAction: "Delete",

	// Story 2.4 placeholder body lines (one short line each; values DEV-final under
	// the voice rules — no 'Oops', no '!', no bare OK/Cancel, no brand names, no
	// ERR_* codes; the existing content/voice suites auto-cover them). The flow
	// single-sources the asserted copy from these keys (M4).
	catalogPlaceholderBody: "Your catalog fills as you log pours.",
	palatePlaceholderBody: "Your palate takes shape from your logged pours.",
	logPlaceholderBody: "Log a pour and pick it back up any time.",
	// 4.6 TOMBSTONE (decision recorded in the story file + root AGENTS.md): the
	// production consumer ENDED with 4.6's verified placeholder-arm replacement
	// — not-found/unreadable rows now render the full-page Quiet Error
	// (errorEntryNotFound + errorEntryNotFoundAction). The cell is RETAINED as
	// the anti-regression oracle for the retired arm (the render suites assert
	// it never renders again); it has ZERO production consumers and must never
	// be re-adopted. Byte-exact value unchanged.
	entryDetailPlaceholderBody: "This entry can't be found right now.",
	// 7.1 TOMBSTONE (decision recorded in the story file + root AGENTS.md): the
	// settings stub's production consumer ENDED with 7.1's verified body
	// replacement (the State A→B backup setup body, section 2 only). The cell is
	// RETAINED as the anti-regression oracle for the retired stub body (the
	// render suites assert it never renders again); it has ZERO production
	// consumers and must never be re-adopted. Byte-exact value unchanged
	// (entryDetailPlaceholderBody's 4.6 tombstone posture).
	settingsPlaceholderBody: "Your settings live here.",

	// Story 4.6 handoff-destination stub bodies (T7/T8; DEV-final one-liners
	// under the same voice rules — settingsPlaceholderBody precedent).
	// 4.7 TOMBSTONE (decision recorded in the story file + root AGENTS.md): the
	// edit stub's production consumer ENDED with 4.7's verified body
	// replacement (the real read-gated edit form). The cell is RETAINED as the
	// anti-regression oracle for the retired stub body (the render suites assert
	// it never renders again); it has ZERO production consumers and must never
	// be re-adopted. Byte-exact value unchanged (entryDetailPlaceholderBody's
	// 4.6 tombstone posture).
	entryEditPlaceholderBody: "Editing this entry is on the way.",
	// 6.1 TOMBSTONE (decision recorded in the story file + root AGENTS.md): the
	// share stub's production consumer ENDED with 6.1's verified body
	// replacement (the read-gated three-target share body). The cell is
	// RETAINED as the anti-regression oracle for the retired stub body (the
	// render suites assert it never renders again); it has ZERO production
	// consumers and must never be re-adopted. Byte-exact value unchanged
	// (entryDetailPlaceholderBody's 4.6 tombstone posture).
	entrySharePlaceholderBody: "Sharing this entry is on the way.",

	// Story 5.2 (FR-30/FR-31; UX-DR6) — the eight frozen palate framing cells plus
	// the two bounded-headline template cells. All BYTE-FROZEN verbatim (pinned in
	// strings/content.test.ts CPIN-1): evidence-or-silence, factual, blame-free.
	// The sharpening line is the SOLE threshold copy allowed to mention 10 (the
	// dedicated copy gate check-palate-copy-thresholds.sh whitelists exactly this
	// key); the number 3 never appears in any user-facing copy. The near-empty CTA
	// is a DISTINCT key with byte-identical wording to logActionLabel
	// (catalogEmptyLogCta precedent). errorPalateDerive/errorPalateDeriveAction
	// and errorStoreRead/errorStoreReadAction below are consumed, never re-added.
	palateFullContextTemplate: "From your {n} pours:",
	palateEmergingContextTemplate: "Early signal from {n} pours:",
	palateSharpeningLine: "Patterns reflect the pours already in your record.",
	palateObservationsLabel: "So far, in counts",
	palateFullHeadlineTemplate: "Your palate leans {family}.",
	palateEmergingHeadlineTemplate: "Your palate leans {family} so far.",
	palateNearEmptyStatement: "Your palate emerges from what you log.",
	// 2026-10-31 founder decision (supersedes the earlier "{n} pours logged · {k}
	// Loved" bytes): Liked and Loved are BOTH real stored-truth verdicts and both
	// render — always, zeros included. The plural form serves every count but one;
	// the singular form is the same line at exactly one pour ("1 pour logged"),
	// so the wording never reads "1 pours". Placeholders {n}/{liked}/{loved} only.
	palateNearEmptyCountsTemplate: "{n} pours logged · {liked} Liked · {loved} Loved",
	palateNearEmptyCountsSingularTemplate: "{n} pour logged · {liked} Liked · {loved} Loved",
	palateNearEmptyLogCta: "Log a pour",

	// Story 5.3 (FR-32; UX-DR9/UX-DR6) — the two evidence-honesty claim-row
	// cells, ADDITIVE after the 5.2 palate block. BYTE-FROZEN verbatim (pinned
	// in strings/content.test.ts): the family fraction rides every claimAllowed
	// family claim row and the intensity answered-count row renders in the
	// tallies. Placeholders only — {Tag}/{liked}/{loved}/{n} on the family
	// fraction and {pole}/{k}/{n} on the intensity cell, no digit tokens 3 or 10
	// (the dedicated copy gate check-palate-copy-thresholds.sh holds); the em
	// dash is U+2014. The intensity cell's two {pole} tokens are filled
	// POSITIONALLY (first = leaning pole word, second = opposite pole word) from
	// the EXISTING logIntensity* endpoint cells — this cell text is never
	// altered, and no consumed cell is re-added or reworded.
	//
	// 2026-10-31 founder decision (supersedes the earlier "{Tag} — {k} of {n}
	// Loved" bytes): "Liked" is a real stored-truth verdict too, so the family
	// claim row carries BOTH fractions over the SAME membership-set denominator —
	// zeros included, never a fourth/fifth verdict.
	palateFamilyFractionTemplate: "{Tag} — {liked} of {n} Liked · {loved} of {n} Loved",
	palateIntensityAnsweredTemplate: "You lean {pole} over {pole} ({k} of {n} answered)",

	// Story 5.5 (FR-34/NFR-2; UX-DR6) — the one-time milestone suggestion's
	// frozen cells, ADDITIVE after the 5.3 claim-row block. BYTE-FROZEN verbatim
	// (pinned in strings/content.test.ts CPIN-1): the headline composes the
	// U+2014 em dash; no cell carries a digit token (the dedicated
	// check-palate-copy-thresholds.sh semantics). The headline + CTA pair IS the
	// zero-nag gate's single sanctioned proactive-prompt surface — the registry
	// in scripts/gates/lib/check-zero-nag-prompts.mjs binds it by name, and a
	// future proactive surface must be registered there explicitly or the gate
	// fails closed. 5.5 remediation wave 1 adds the third, SR-ONLY cell: the
	// dismiss host's accessible name composes headline + disclosure so the
	// permanent one-time consequence is disclosed to assistive technology (the
	// visible headline copy stays byte-frozen; this cell never renders).
	milestoneSuggestionHeadline: "Your palate is taking shape — protect it",
	milestoneSuggestionCtaLabel: "Set up automatic backups",
	milestoneSuggestionDismissAction: "Dismisses this suggestion permanently",

	// Story 6.1 (FR-35/FR-36; UX-DR6/DR9) — the share flow's three radio target
	// labels in FR-36 order (Tell a friend · Ask AI · find similar · Ask AI ·
	// buy this bottle) plus the unnamed/buy-disabled inline reason. BYTE-FROZEN
	// verbatim (pinned in strings/content.test.ts CPIN-1): NFR-9 one code per
	// surface (distinct additive keys, each byte-unique across the whole
	// table), no digit tokens. The recompose payload TEXT is 6.2's
	// (packages/domain composer); the compose-failure pair below stays
	// reserved for 6.4 and is never consumed by the 6.1 body.
	shareTargetFriend: "Tell a friend",
	shareTargetAiFindSimilar: "Ask AI · find similar",
	shareTargetAiBuy: "Ask AI · buy this bottle",
	shareBuyNeedsNameReason: "needs a logged name",

	// Story 6.2 (FR-37; UX-DR6) — the 18 frozen payload-template cells: the four
	// per-verdict friend intros, the four per-verdict unnamed date-join intros
	// (D5), the tag-phrase/intensity-fragment/experience shape cells shared by
	// the friend and find-similar fills (cells 9–15), the two AI templates with
	// their verbatim anti-fraud instructions (source-verbatim per FR-37), and
	// the sparse-name note (the page's Edit affordance). BYTE-FROZEN verbatim
	// (pinned in strings/content.test.ts 6.2 CPIN-1): NFR-9 one code per
	// surface, each byte-unique across the whole table, no digit tokens. The
	// composer in packages/domain is COPY-FREE — these cells ride the page's
	// injected options; the intensity endpoint words, type labels, and the 6.1
	// target cells above are CONSUMED, never re-added or re-cased. The
	// compose-failure pair below stays reserved for 6.4 and is never consumed
	// by the 6.2 body (a composer fail-closed TypeError rides the existing
	// page-level catch into the 4.6 error arm).
	shareFriendIntroLoved: "I loved this {category}:",
	shareFriendIntroLiked: "I liked this {category}:",
	shareFriendIntroFine: "This {category} was fine:",
	shareFriendIntroDisliked: "I disliked this {category}:",
	shareFriendIntroLovedUnnamed: "I loved this {category}, logged {date}.",
	shareFriendIntroLikedUnnamed: "I liked this {category}, logged {date}.",
	shareFriendIntroFineUnnamed: "This {category} was fine, logged {date}.",
	shareFriendIntroDislikedUnnamed: "I disliked this {category}, logged {date}.",
	shareFriendTagsTwo: "{tag} and {tag}",
	shareFriendTagsThree: "{tag}, {tag} and {tag}",
	shareFriendIntensityTwo: "{pole}, {pole}",
	shareFriendIntensityThree: "{pole}, {pole}, {pole}",
	shareFriendExperienceBoth: "{tags} — {intensity}.",
	shareFriendExperienceTagsOnly: "{tags}.",
	shareFriendExperienceIntensityOnly: "{intensity}.",
	shareFindSimilarTemplate:
		"Find me other {type}s similar to one I {verdict}: {identity} ({category}) — {tags}, {intensity}. Suggest bottles with a one-line reason each.",
	shareBuyTemplate:
		"Find the best current price for {identity} ({category}) from reputable online shops. Only include results showing the bottle in stock at the quoted price — exclude listings where the price changes on the product page or stock isn't real. Report shop, price, and stock status.",
	shareSparseNameNote: "No name logged yet — add one in Edit for a findable share.",

	// Story 6.3 (FR-38; UX-DR9) — the preview bubble's additive cells: the
	// FOUNDER-FROZEN verbatim label (the trailing colon is part of the frozen
	// bytes — changing it is a founder-level decision, forbidden at story
	// level) and the AC-grounded ✎/Edit control bytes riding DISTINCT keys
	// (never reused or reworded from the detail page's entryDetailEditIcon /
	// entryDetailEditLabel; byte-identical values across distinct keys are the
	// sanctioned catalogEmptyLogCta precedent — NFR-9 binds one code per
	// surface, not byte coincidence). BYTE-FROZEN verbatim (pinned in
	// strings/content.test.ts 6.3 CPIN-6.3a); no digit tokens. No other
	// user-facing copy exists in 6.3: the whitespace-only revert is silent
	// (no announcement, no error surface) and no Done/confirm cell is invented
	// (the ✎ Edit control is the mode toggle in BOTH directions).
	sharePreviewLabel: "EXACTLY WHAT SENDS:",
	sharePreviewEditIcon: "✎",
	sharePreviewEditLabel: "Edit",

	// Story 6.4 (FR-39; UX-DR6/DR9) — the send control's ONE additive cell: the
	// bottom ActionBar action's visible label, byte-frozen to the epics'/UX
	// spec's verbatim "Share…" bytes (the ellipsis is the exact U+2026
	// codepoint, verified against the pinned epics bytes at implementation).
	// The icon is NOT a new cell: the UX spec's reuse directive binds it to the
	// EXISTING entryDetailShareIcon "↑" cell — consumed, never re-added
	// (byte-identical values across distinct keys are the sanctioned
	// catalogEmptyLogCta precedent; NFR-9 binds one code per surface, not byte
	// coincidence). BYTE-FROZEN verbatim (pinned in strings/content.test.ts
	// 6.4 CPIN-6.4a); no digit tokens.
	shareSendLabel: "Share…",

	// Story 4.7 (FR-23/FR-24; 2.3 edit-entry spec) — the edit form's additive
	// cells: the four section labels 2.2 never shows (one key per control —
	// A11Y-3.2-01; values are the 2.3 contract, byte-parity by construction with
	// the section+control one-key pattern the capture page pins), the
	// not-editable logged-date SR composition (a full-month UTC {date} template
	// that composes the PRD FR-23 string exactly for 30 July 2026), and the four
	// verdict edit-mode option SR labels (DEV-final, voice-ruled; capture's
	// "Save entry as X" cells are capture-specific and stay untouched). The
	// visible logged date, "Price paid", and every shared section label are
	// CONSUMED from the entryDetail* cells — never re-added. ADDITIVE ONLY;
	// every frozen cell stays byte-identical (NFR-10).
	entryEditVerdictLabel: "Verdict",
	entryEditNameLabel: "Name",
	entryEditTypeLabel: "Type",
	entryEditOriginLabel: "Origin",
	entryEditLoggedNotEditableTemplate: "Logged {date}, not editable",
	entryEditVerdictOptionDisliked: "Edit verdict to Disliked",
	entryEditVerdictOptionFine: "Edit verdict to Fine",
	entryEditVerdictOptionLiked: "Edit verdict to Liked",
	entryEditVerdictOptionLoved: "Edit verdict to Loved",

	// Story 4.8 (FR-25/FR-26; 2.3 edit-entry spec §1/§11 + §Accessibility) —
	// the save/cancel semantics' additive cells: the pinned bar's single
	// full-width action (2.3 §11 "Save", never disabled) and the dirty-exit
	// confirm's frozen title + verb actions (verbs, never bare OK/Cancel; Keep
	// safe, Discard destructive). The 3.8 capture logDiscard* cells are never
	// reused or reworded for edit, and the failure arm CONSUMES the frozen
	// errorEntryWriteEdit/errorEntryWriteEditAction pair (never re-added).
	// ADDITIVE ONLY; every frozen cell stays byte-identical (NFR-10).
	entryEditSaveAction: "Save",
	entryEditDiscardConfirmTitle: "Discard changes?",
	entryEditDiscardConfirmAction: "Discard changes",
	entryEditKeepEditingAction: "Keep editing",

	// Story 3.1 capture scaffold and Type-dependent reset announcement.
	logTypeLabel: "What kind of spirit?",
	entryNameFallback: "Untitled {type}" as const,
	logFlavorsLabel: "What do you taste?",
	// 2026-10-31 TOMBSTONES (cask-complete flavors + visual flavor finder): the
	// starter-only view and its "(+ more)" expander ENDED with the always-open
	// visual flavor picker (capture + edit consume the page-local
	// FlavorPicker; there is no expansion transition anywhere). The three cells
	// are RETAINED as never-renders anti-regression oracles (the render suites
	// assert the expander and its announcement never appear again); they have
	// ZERO production consumers and must never be re-adopted. Byte-exact
	// values unchanged (entryDetailPlaceholderBody's 4.6 tombstone posture).
	logFlavorsMore: "(+ more)",
	logFlavorsMoreAccessibilityLabel: "Show all flavor choices",
	logFlavorsExpandedAnnouncement: "All flavor choices shown. Sweet family first.",
	logIntensityLabel: "How intense?",
	logIntensitySweet: "Sweet",
	logIntensityDry: "Dry",
	logIntensityLight: "Light",
	logIntensityFull: "Full",
	logIntensitySmooth: "Smooth",
	logIntensityPunchy: "Punchy",
	logIntensityUnanswered: "Not answered",
	logIntensityAxis: "{left} to {right}",
	logIntensityMidway: "midway between {left} and {right}",
	logIntensityCloser: "closer to {pole}",
	logOriginLabel: "Where's it from?",
	logTypeScotch: "Scotch",
	logTypeBourbon: "Bourbon",
	logTypeRye: "Rye",
	logTypeRum: "Rum",
	logTypeIrish: "Irish",
	logTypeOtherExpanded: "Other (+)",
	logTypeAmericanSingleMalt: "American Single Malt",
	logTypeJapanese: "Japanese",
	logTypeCanadian: "Canadian",
	logTypeWorldWhisky: "World Whisky",
	logTypeDependentResetAnnouncement:
		"Spirit Type changed. Origin, distillery, and bottling choices were reset.",

	// Story 3.8 (FR-10) — the frozen discard confirmation: the ✕ exit's
	// accessibility label and the OS-native dialog title + [Keep] [Discard]
	// actions. VERBATIM, founder-level change control (Keep = safe action,
	// Discard = destructive).
	logDiscardEntryActionLabel: "Discard entry",
	logDiscardConfirmTitle: "Discard this entry?",
	logDiscardKeepAction: "Keep",
	logDiscardDiscardAction: "Discard",

	// Story 3.4 (FR-24): the frozen Origin re-key SR announcement — VERBATIM,
	// founder-level change control. Fired once per type re-key/deselect transition
	// that clears a selected Origin; additive to the reset enumeration above.
	logOriginRekeyAnnouncement: "Origin options changed. Previous origin cleared.",

	// Story 3.2 distillery picker (page-local field label, empty-state placeholder,
	// and the inline free-text "Other" affordance — UX-DR9; never promoted).
	logDistilleryLabel: "Distillery or brand",
	logDistilleryPlaceholder: "Tap to choose — or skip",
	logDistilleryOtherOption: "Other",

	// Story 3.2 remediation wave 1 (A11Y-3.2-01/02, CR-3.2-03): four DISTINCT SR
	// labels for the section label, field, filter input, and Other input — the
	// field carries the chosen value via the 3.1 read-mode <label>: <value> concat
	// in the screen, so one shared key across controls must never return. The
	// sheet-open announcement (A11Y-3.2-04 static arm) flows through the house
	// announceForAccessibility channel like the 3.1 reset announcement.
	logDistilleryFieldLabel: "Choose distillery or brand",
	logDistilleryFilterLabel: "Filter distilleries",
	logDistilleryOtherInputLabel: "Other distillery or brand",
	logDistillerySheetOpenedAnnouncement: "Distillery choices shown. Type to filter.",
	// 2026-10-21 device-defect fix: the sheet's dismissal surface (scrim tap)
	// names itself for assistive technology instead of being an unnamed button.
	logDistillerySheetCloseLabel: "Close distillery choices",

	// Story 3.3 expression input (page-spec `log-flow-expression-input`): the
	// placeholder is a spec-CONTRACT string; the SR label is DISTINCT from the
	// placeholder (A11Y-3.2-01 lesson — one shared key across controls never
	// returns). The autocomplete row's SR labels are the own-catalog values
	// themselves (screen-passed), so no extra key is needed.
	logExpressionPlaceholder: "Which bottling? (optional)",
	logExpressionInputLabel: "Bottling name (optional)",

	// Story 3.3 remediation wave 1 (A11Y-3.3-02): the autocomplete row announces
	// its FIRST appearance per activation through the house announcement channel
	// — never per keystroke/narrowing (parity with the 3.2 sheet-open arm).
	logExpressionSuggestionsAnnouncement: "Bottling suggestions shown.",

	// Story 3.9 (FR-8/UX-DR2) — verdict-as-save: the four caller-owned SR labels
	// for the shared selector's capture mode (the shared component itself stays
	// copy-free), the ✓ Saved morph copy (the single amber commitment moment),
	// and the ERR_ENTRY_WRITE_FAILED recovery action label. ADDITIVE ONLY: the
	// frozen errorEntryWriteLog cell above stays byte-identical (NFR-10).
	logVerdictSaveDisliked: "Save entry as Disliked",
	logVerdictSaveFine: "Save entry as Fine",
	logVerdictSaveLiked: "Save entry as Liked",
	logVerdictSaveLoved: "Save entry as Loved",
	logVerdictSavedMorph: "✓ Saved",
	logEntryWriteRetryAction: "Try again",

	// ERR_ENTRY_WRITE_FAILED — 4.1 Log Flow (inline) / 4.4 Edit (full-page with edits kept).
	errorEntryWriteLog: "Couldn't save — free up space and tap again.",
	errorEntryWriteEdit: "Couldn't save. Your changes are still here.",
	errorEntryWriteEditAction: "Try again",

	// ERR_ENTRY_WRITE_FAILED — the delete surface (2026-11-06 founder request):
	// the full-page Quiet Error arm after a failed destructive delete. The
	// guarded transaction rolled back fully, so the copy names that truth —
	// the pour is still saved. ADDITIVE ONLY; the four cells above stay
	// byte-identical. The "Try again" value repeats the sanctioned
	// same-word/distinct-surface cells (logEntryWriteRetryAction /
	// errorEntryWriteEditAction / errorStoreReadAction / errorTaxonomyLoadAction).
	errorEntryWriteDelete: "Couldn't delete. Your pour is still saved.",
	errorEntryWriteDeleteAction: "Try again",

	// ERR_ENTRY_NOT_FOUND — 4.3 Detail / 4.4 Edit.
	errorEntryNotFound: "This entry can't be found.",
	errorEntryNotFoundAction: "Back",

	// ERR_PALATE_DERIVE_FAILED — 4.5 Palate.
	errorPalateDerive: "Your pours are still here — the palate view couldn't be drawn.",
	errorPalateDeriveAction: "Go to Catalog",

	// ERR_SHARE_COMPOSE_FAILED — 4.6 Share-Out.
	errorShareCompose: "This entry can't be read.",
	errorShareComposeAction: "Back to entry",

	// ERR_RESTORE_INVALID — 4.7 Settings / Data: the NFR-10-frozen sentence ONLY
	// (the failure panel around it is E7-owned and lands with Epic 7).
	errorRestoreInvalidSentence: "Your current record was not changed.",

	// ERR_STORE_READ_FAILED — 4.2 Home / Catalog (page-spec read-error state; FR-17).
	errorStoreRead: "Couldn't load your record.",
	errorStoreReadAction: "Try again",

	// Story 2.5 (D-25-3 shape A) — the NEW taxonomy-load failure class: a bundled reference-data
	// artifact failing validation at boot is not a record read failure, so it gets its own code +
	// copy (NFR-9 extension flagged to Stirling at step-10 close; fallback B reuses errorStoreRead
	// verbatim and this pair is removed — the bounded LIVE_SHAPE flip). ADDITIVE ONLY: every frozen
	// cell above stays byte-identical (NFR-10); voice rules ×4 + content sweep auto-cover these keys.
	errorTaxonomyLoad: "The app couldn't load its built-in reference data.",
	errorTaxonomyLoadAction: "Try again",

	// Story 7.1 (FR-41; E7-owned additive block — page-spec 5.1 copy table
	// L250–262, TEXT byte-frozen): section 2 "Automatic Backup" State A copy,
	// the State B status-row cells, and the AC-frozen ERR_BACKUP_FAILED setup
	// failure reason. DISTINCT keys (NFR-9 — never reused/reworded from an
	// existing cell); the setup panel is 7.1's ONLY user-visible backup-failure
	// surface. ADDITIVE ONLY; byte-pinned in strings/content.test.ts
	// (CPIN-7.1a/b). `settingsPlaceholderBody` is TOMBSTONED at 7.1 (the 4.6/4.7
	// convention — retained as a never-renders anti-regression oracle, never
	// re-adopted).
	settingsBackupSectionLabel: "AUTOMATIC BACKUP",
	settingsBackupHeadline: "Protect your record",
	settingsBackupBody:
		"Back up automatically after every pour you log. Stored as a plain file in a folder you choose — anyone who can open that folder can read it. We never see it.",
	settingsBackupChooseFolderCta: "Choose a backup folder",
	settingsBackupStatusTitle: "✓ Backed up",
	settingsBackupLastBackupTemplate: "Last backup: {relative date}, {time}",
	settingsBackupFolderTemplate: "Folder: {name}",
	settingsBackupFailureReason: "Couldn't use that folder. It may be read-only or unavailable.",

	// Story 7.3 (FR-44; page-spec 5.1 copy table OBJ-5.1-06, TEXT byte-frozen):
	// the ONE additive State B change-folder control label. DISTINCT key (NFR-9
	// — never reused/reworded from an existing cell); additive only; byte-pinned
	// in strings/content.test.ts (CPIN-7.3).
	settingsBackupChangeFolderLabel: "Change folder",

	// Story 7.4 (FR-46/FR-49; page-spec 5.1 copy table OBJ-5.1-07/08, TEXT
	// byte-frozen): section 3 "EXPORT / RESTORE" — the section label, the export
	// control, and the transient success confirmation (✓ rides WITH the words per
	// FR-49, never a bare ✓). DISTINCT keys (NFR-9 — never reused/reworded from an
	// existing cell); additive only; byte-pinned in strings/content.test.ts
	// (CPIN-7.4a/b). NO error cell: the OS owns the export outcome (FR-46) and no
	// ERR code exists for the export path.
	settingsExportSectionLabel: "EXPORT / RESTORE",
	settingsExportCtaLabel: "Export a copy now",
	// Story 8.6 TOMBSTONE: never render or announce without a destination-save receipt.
	settingsExportSavedLabel: "Copy saved ✓",

	// Story 7.5 (FR-47/FR-48; page-spec 5.1 copy table OBJ-5.1-09/12/13/14/15 +
	// the epics/PRD gate copy, TEXT byte-frozen): the section-3 RESTORE surface
	// — the always-present control, the confirmation gate ({m}/{n}/{date} are
	// placeholders, never digit tokens), the success overlay (the proof is the
	// post-restore DATABASE count), and the invalid overlay (the version-
	// mismatch arm carries the founder-ruled plain reason). DISTINCT keys
	// (NFR-9 — never reused/reworded from an existing cell); additive only;
	// byte-pinned in services/backup/structure.test.ts (CPIN-7.5a/b — the
	// recorded scaffold-correction placement). The SEEDED consumed cells stay
	// consumed, never re-declared: the ERR_RESTORE_INVALID sentence cell and
	// the 2.1 empty-catalog restore link cell. The user-authorized 2026-10-22
	// date/time template adds one cell to the original thirteen (fourteen total).
	settingsRestoreCtaLabel: "Restore from backup",
	settingsRestoreGateTitle: "Replace your current record?",
	settingsRestoreGateBody:
		"This will replace your current record ({m} entries) with {n} entries from {date}. Any unsaved log draft will be discarded.",
	settingsRestoreGateConfirmLabel: "Restore",
	settingsRestoreGateCancelLabel: "Cancel",
	settingsRestoreSuccessTitle: "✓ Record restored",
	settingsRestoreSuccessProof: "{n} entries restored",
	settingsRestoreSuccessBackupDate: "Backup from {date}",
	settingsRestoreTimestampTemplate: "{date} at {time} UTC",
	settingsRestoreViewCatalogLabel: "View my catalog",
	settingsRestoreFailureTitle: "Couldn't restore",
	settingsRestoreFailureReason:
		"This file isn't a valid backup, or it's from an older app version.",
	settingsRestoreFailureVersionReason: "This backup was made by a different version of the app.",
	settingsRestoreTryAnotherLabel: "Try another file",
	// R3: only acknowledged COMMIT + matching database proof claims success.
	settingsRestoreUnverifiedTitle: "Restore applied",
	settingsRestoreUnverifiedBody:
		"Your backup was applied, but confirmation could not finish. View your catalog to check your record.",
	settingsRestoreUnknownTitle: "Restore result unknown",
	settingsRestoreUnknownBody:
		"We couldn't confirm whether your backup was applied. View your catalog to check your record.",

	// Story 7.6 (FR-49; page-spec 5.1 L184–188 + the copy table OBJ-5.1-10/11,
	// TEXT byte-frozen): section 4 ABOUT — the caps section label, the privacy
	// statement verbatim, and the ONE additive feedback link cell (the arrow is
	// U+2192 byte-verified against spec L257). DISTINCT keys (NFR-9 — never
	// reused/reworded from an existing cell); additive only; byte-pinned in
	// strings/content.test.ts (CPIN-7.6a/b). The COPY-TABLE GAP is recorded,
	// not resolved: the About label has NO copy-table row — its TEXT rides the
	// founder-confirmed sketch caps bytes (Sketches L37, confirmed 2026-08-01
	// without revisions), never invented. NO announcement cell (the status-row
	// announcement is the page's COMPOSED format — one surface, never a seeded
	// cell) and NO mailto: cell (the recipient is release-config data).
	settingsAboutSectionLabel: "ABOUT",
	settingsAboutPrivacyStatement:
		"No account, tracking or telemetry. Your local record is encrypted. Backups and exports you choose are plain JSON files; shares and feedback use your device's apps.",
	settingsAboutPrivacyLink: "Privacy policy →",
	settingsAboutNoticesLink: "Third-party notices →",
	settingsAboutFeedbackLink: "Send feedback →",

	// App-distribution notice delivery: the in-app screen ships the exact
	// repository notice text. The page title is separate from the notice's own
	// document heading; the link is a user-initiated navigation control.
	thirdPartyNoticesTitle: "Third-party notices",
	thirdPartyNoticesBullet: "• ",

	// Cask-complete flavors + visual flavor finder (spec 2026-10-31) — the
	// visual flavor picker's additive cells, shared by capture and edit. One
	// key per control (A11Y-3.2-01: the search field's accessible name is
	// DISTINCT from its placeholder; the clear action's label is distinct from
	// every other clear). The five cask names are the owner-specified set, each
	// carrying the "cask" suffix for a consistent card row (2026-11-01 audit
	// consistency fix); "Rum cask" is byte-pinned to the spec I/O matrix's
	// quoted tap target.
	// Glyph cells (cask barrel, seven family glyphs, tile checkmark, search
	// clear ✕) render as decorative children (accessible={false}, never the
	// sole signal). The lens announcement template composes the cask name +
	// resolved flavor labels at the activation commit ONLY (mirrors the
	// retired expander's once-per-transition discipline). ADDITIVE ONLY; no
	// digit tokens (the palate copy gate holds); byte-pinned in
	// strings/content.test.ts (CPIN-flavor-picker).
	flavorSearchPlaceholder: "Find a flavor…",
	flavorSearchFieldLabel: "Search flavors",
	flavorSearchClearGlyph: "✕",
	flavorSearchClearLabel: "Clear flavor search",
	flavorSearchNoMatch: "No flavors match that search.",
	flavorCaskSectionLabel: "FROM THE CASK",
	flavorCaskExBourbon: "Ex-Bourbon cask",
	flavorCaskCabSauvignon: "Cabernet Sauvignon cask",
	flavorCaskMadeira: "Madeira cask",
	flavorCaskPort: "Port cask",
	flavorCaskRum: "Rum cask",
	flavorCaskLensAnnouncementTemplate: "{cask} flavors shown: {flavors}.",
	flavorCaskGlyph: "🥃",
	flavorFamilyGlyphSweet: "🍯",
	flavorFamilyGlyphFruit: "🍒",
	flavorFamilyGlyphSpiceHerbal: "🌿",
	flavorFamilyGlyphFloralGreen: "🌸",
	flavorFamilyGlyphSmokeEarth: "🔥",
	flavorFamilyGlyphAgedWoody: "🛢️",
	flavorFamilyGlyphGrain: "🌾",
	flavorTileCheckmark: "✓",
	// Exhaustive flavor coverage (2026-11-06; spec-exhaustive-flavor-coverage.md):
	// the sixth cask lens (founder-named Irish quick-access gap) and the
	// free-text customs escape hatch. The Add affordance template composes the
	// collapsed candidate verbatim via the house function-replacement fill
	// (never a string replacement — `$`-patterns in the candidate can never
	// expand). Byte-pinned in strings/content.test.ts (CPIN-flavor-picker).
	flavorCaskSherry: "Sherry cask",
	flavorCustomFamilyLabel: "Your flavors",
	flavorCustomGlyph: "✨",
	flavorSearchAddTemplate: 'Add "{query}" as a flavor',
	// 2026-11-01 party-review amendment (founder ruling, deferred-work ledger):
	// the edit page's read-only retired-flavor note — stored flavors the
	// current lexicon no longer offers stay in the selection verbatim (never
	// tiles, never choices) but must be VISIBLE for review before a save; the
	// page composes the raw stored id(s) verbatim into {tags} (the detail read
	// view's `?? tag` fallback precedent — a retired id has no label to
	// resolve). Display furniture only: no interactions, no announcements.
	entryEditRetiredFlavorsNote: "Still saved: {tags}",

	// R5: complete bundled offline policy; hosting content has identical ordered bytes.
	privacyPolicyTitle: "Privacy policy",
	privacyPolicyIntro:
		"The Forgetful Drinker is an offline tasting journal. This policy describes the mobile app. There is no account system, advertising, analytics, tracking or telemetry. You can use the journal and read this policy offline.",
	privacyLocalHeading: "Your local record",
	privacyLocalBody:
		"Your entries, unfinished draft and app settings are stored in an encrypted database on your device. A randomly generated key is kept separately in the device's secure storage. The app does not put that key into journal backups or exports. If the local database or key becomes unavailable, you need a usable journal backup to restore your record.",
	privacyFilesHeading: "Backups and full exports",
	privacyFilesBody:
		"Backups in a folder you choose and full JSON exports are plain text, not encrypted by the app. They can contain your entry names, spirit details, flavors, verdicts, intensity choices, notes, prices paid, logged and activity timestamps, export time and record-owned settings. They do not contain your unfinished draft or device encryption key. Anyone with access to a copy can read it. A folder or destination you choose may be managed or synced by another provider.",
	privacySharesHeading: "Text shares and previews",
	privacySharesBody:
		"Built-in text shares use selected entry details, not the full record. Tell a friend can include the spirit category, verdict, bottle identity, flavors and intensity descriptions; an unnamed entry can include its logged date. Ask AI to find similar can include the spirit type, category, verdict, flavors and, for a named entry, identity and intensity descriptions. Ask AI to buy uses bottle identity and category. Built-in text shares never include your notes or price paid. You can edit the preview and add your own content. Finish editing by tapping Edit again before sharing. Your finished edits are handed to your device's share sheet. If you share while editing is still open, the share sheet receives the previous text, without your unfinished changes.",
	privacyRecipientsHeading: "Other apps and providers",
	privacyRecipientsBody:
		"You choose whether and where to share or export. The app does not contact an AI service directly; its AI options prepare text for you to share. The app or service you choose, including an AI or mail provider, handles the content under its own policies and may retain it. The journal cannot control or delete those copies.",
	privacyCacheHeading: "Temporary files",
	privacyCacheBody:
		"Restoring uses an app-cache copy of the file you select. The app attempts to delete that exact copy after reading and validation, including when the backup is rejected. Export uses a temporary JSON file and attempts to remove it after the share sheet settles, including after a partial write fails. Cleanup can fail or be interrupted, and a failed system copy may leave a temporary file whose location the app did not receive. Plaintext cache files may therefore remain. These cleanup attempts do not delete your selected original, chosen destination or recipient copies.",
	privacyRetentionHeading: "Keeping and deleting your record",
	privacyRetentionBody:
		"Entries stay in your local record until you delete that pour, replace the record by restoring a backup or remove app-local data. A confirmed restore replaces all current entries and discards the unfinished draft. Restoring an older backup can bring back entries that are no longer in your current record. Backup files, exports and copies held by other people or providers remain separate; manage those copies yourself.",
	privacyRemovalBody:
		"Use your device's app-storage controls or uninstall the app to remove app-local data. Delete on an entry's detail screen removes that pour from your local record. This does not remove backup files, exports, shared messages, emails or copies held by other people or providers. Local deletion is not a guarantee of forensic erasure. The app has no account or remote deletion service.",
	privacyFeedbackHeading: "Feedback and contact",
	privacyFeedbackBody:
		"Feedback is optional. Send feedback opens your mail app with only the recipient filled in. The app does not attach your record or draft, prefill message text or send mail automatically. If you send a message, your mail service and the recipient receive its content and information your mail service supplies, such as your sender address. If no composer opens, use your own mail app to write to the address below. Include only what you choose to share.",
	privacyContactAddress: "stirling.dev@outlook.com",
};

/** Keys of the seeded copy table — typos are compile errors (typed accessor contract). */
export type StringKey = keyof typeof strings;
