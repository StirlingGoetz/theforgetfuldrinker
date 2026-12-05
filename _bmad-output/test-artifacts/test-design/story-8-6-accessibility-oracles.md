# Story 8.6 native speech, scaling and geometry

All A1–A6 **NOT RUN**; AC2/P0/E8-R09. Use actual signed code11 native UI.
Read with the [plan](test-design-story-8-6.md) and HOST request. Component tests,
accessibility hierarchy, TTS binding and synthesis requests alone do not prove
spoken output. Local 130% font scaling and reduced motion remain enabled through
all core/recovery traversals; capture actual settings before and after each phase.

## Cases and evidence channels

| ID | Required observation / pass oracle | Result |
|---|---|---|
| A1 | HOST records TalkBack version, voice/locale, enabled+bound service and actual app-control speech. Use emulator-console WebM/Vorbis audio with caption/log text and timestamped triggers; existing VLC can decode. Listen/evaluate actual words and order, retaining audio offsets. HOME calibration is observer-only: 53,650 nonzero 8kHz monoPCM samples, app absent. Emission/nonzero PCM alone never proves spoken content. No host audio recording/UI-control session required; cold-race recovery follows HOST bounds. | NOT RUN |
| A2 | Forward AND reverse TalkBack traversal of capture, detail, edit, Catalog, Palate, settings and reachable recovery panels: expected order/labels/roles/states below; modal focus confined, dismissed focus returns usefully; no duplicate decorative nodes or inaccessible save. Retain ordered spoken transcript with trigger/time and audio offsets per screen. | NOT RUN |
| A3 | Each positive/negative announcement below: time-aligned native trigger and actual speech. Count intended announcements exactly once per committed user transition; wrong/missing/duplicate output FAIL with healthy observer. Negative cases have a recorded observation window through transition settlement and ≥5s after, with pre/post known-good speech probes. | NOT RUN |
| A4 | font_scale=1.3: all encountered controls/text readable without clipping, truncating substantive facts, overlap or keyboard obstruction; focused caret visible, scroll reaches final actions. Native screenshots at top/middle/bottom and keyboard state; verify long fixture identity/notes, custom/retired flavor facts and recovery body. Folder-label ellipsis is permitted by its contract, not a whole-page truncation waiver. | NOT RUN |
| A5 | Effective window/override density and raw native interactive hit bounds [l,t,r,b] per inventory instance. Compute width=(r-l)/density and height=(b-t)/density; BOTH ≥48dp without rounding up. Prove measured hit target, not glyph/text box, using actual host geometry/hit region evidence. Record bounds/density/formula/results for Catalog All explicitly; screenshot alone is insufficient. | NOT RUN |
| A6 | System animator/transition/window scales0 and native reduced-motion preference observed. Actual capture save swaps Saved state immediately without spring/morph motion before navigation; other observed transitions have no prohibited motion. Use timestamped frame/audio evidence, not final text alone. OS-owned transitions identified separately. | NOT RUN |

HOST-reported display setup (Android16/x86_64,1344×2992px,480dpi/density3)
is a prerequisite claim, not measured geometry. Fresh `wm size`, `wm density`,
display/window data must reconcile any override; density3 implies each target
≥144×144px. Use actual effective density if different; freeze mismatch disposition
before affected comparison. No display-performance/ARM qualification follows.

## Traversal and target inventory

Each semicolon group is an inventory class, not one passing sample. Log every
encountered instance with screen/state/label/role and measured width AND height;
missing bounds/counts are UNAVAILABLE. No averaging or representative chip pass.
Read-only text is traversal evidence; it is not an interactive-target requirement.

| Surface | Spoken order and interactive inventory |
|---|---|
| Capture | Exit → heading → Spirit Type choices → distillery opener/modal → expression input/suggestions → applicable Origin → flavor search/clear, custom add/remove, six cask lenses and active flavor tiles → Sweet/Dry, Light/Full, Smooth/Punchy adjustables → four verdict-save controls. Traverse custom-maker modal filter/Other/custom field/selection/close; return focus and keyboard dismissal. Accessible slider actions move independently; unset says Not answered, never app-supplied percentages. |
| Catalog | Header/settings/log action → query input/clear → All plus Disliked/Fine/Liked/Loved filters → ordered entry doorways. Selected state belongs to filters, no separate app announcement. No-results clear control; empty Log a pour/restore doorway; read-error Try again if safely reachable. All must have width AND height≥48dp. |
| Detail | Back → verdict word → name → type/origin → UTC logged date → grouped read flavors → plain-language nonadjustable intensity → notes → price → Share/Edit/Delete. No duplicate icon children, chip buttons, adjustable read sliders or empty sections. Include notes long-press native copy and useful return; no external share/send. Missing-entry error has Back recovery. |
| Edit | Exit/title → verdict → name → stored distillery/bottling fields → type → origin → read-only logged date → flavors/customs/retired note → adjustable intensities → notes/price → pinned Save. Include keyboard search-clear, selector controls, scroll/caret and dirty dialog Keep editing/Discard changes. No-op/real-save return preserves useful detail focus. |
| Palate | Header → context → headline/family claim buttons → patterns/tallies. No buttons on non-claim intensity/below-floor labels; claim names carry composed evidence. Claim target lands supporting Catalog set with All. |
| Settings | Back → headings → Choose folder in A or composed status/Change folder in B → Export a copy now → Restore from backup → privacy → feedback. No duplicate ✓ meaning, no extra account/cloud/telemetry controls. Include local privacy Back and text traversal; mail handoff not executed. |
| Recovery | Restore picker cancel; gate Restore/Cancel; success View my catalog/Try another file as rendered; invalid/unsupported reason/Try another file plus Back; delete confirmation keep/delete; dirty capture Keep/Discard; dirty edit Keep editing/Discard changes; missing-entry Back. Error Save Try again, backup-failure Choose/Change, R3 unverified/unknown catalog/another-file controls need native observation if safely reachable, otherwise named UNAVAILABLE. OS picker controls are separately attributed. |

## Announcement oracles

The [spoken inventory](story-8-6-spoken-inventory.md) supplies A3's atomic
positive/negative triggers, exact wording sources and recovery obligations.

Absent audio capture/actual hearing, inaccessible modal windows, missing geometry
or unsafe fault trigger are named UNAVAILABLE. A healthy observer plus wrong app
output is FAIL. Continue independent valid paths under HOST refinement within
existing user scope; preserve originals and any bounded later results separately.
