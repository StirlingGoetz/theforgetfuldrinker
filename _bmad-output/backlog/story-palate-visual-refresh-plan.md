---
ticket: story-palate-visual-refresh
type: feature
status: done
baseline_revision: 6fd4a08122a795dc3d0f9ba794fce3cbdf07fc8d
title: Palate tab visual refresh — the summary reads as a card system
created: '2026-11-02'
route: founder-direct (party-mode UX thread continuation)
context:
- spec-cask-flavor-visual-picker.md
---

## Intent

**Problem (founder, 2026-11-02):** the Palate tab's Full/Emerging bodies render as a long flat wall of same-color centered text — context, headline, seven family blocks of stacked claim/label/count lines, three axis blocks — with no visual grouping, hierarchy, or identity. It reads as raw data, not a summary.

**Approach:** a presentation-only refresh — an elevated group-card system (existing `bgSurface` + hairline token anatomy) for every family and axis block, quiet small-caps overline for the context line, a larger hero headline, a shared decorative family-glyph language (the SAME frozen glyph cells the flavor picker renders on capture/edit, exported additively as `FAMILY_GLYPHS`), label/count rows laid out left-label → right-emphasized-count, and muted-tone hierarchy for labels.

## Boundaries (all hold — verified green)

- **Zero copy change:** no new `en.ts` cells; every rendered text is the SAME frozen composed cell value (`CPIN-1`/`CPIN-3` bars untouched). `textTransform: "uppercase"` on the context line is presentation only — the text prop is byte-identical, and `getByText`/announcement compositions are unaffected.
- **Zero structure change:** `palate-derivation-result`, `palate-patterns`, `palate-tallies` (distinct container child groups), `palate-family-*`, `palate-claim-*`, `palate-axis-*`, `palate-headline-claim` testIDs; the five-state machine, recompute/stale-suppression/hold discipline, the 2.4 chrome (one plain ScrollView, scroll registration), and the failure arms are untouched.
- **Zero interaction change:** the 5.4 claim-to-catalog tap seams (merged-element Pressables, platform minimum touch targets — `minHeight` retained on the hosts per T01-1), the below-floor demoted labels' no-tap prohibition, the tallies' zero-pressable census, and the 5.5 milestone banner (styles byte-green) are unchanged.
- **Evidence honesty holds:** no percentages, scores, ranks, charts, bar-height carriers (no `style.height` anywhere; card borders use `borderWidth`/`borderTopWidth`-class keys only), radar, count-up, or interpretive word additions — the 5.3 `auditEvidenceRendering` gate stays green over the real patterns/tallies subtrees; the headline gains NO separate ornament (glyphs ride family rows only, as decorative `accessible={false}` children; the audit's chart/radar/count-up carrier regexes cannot match — no new testIDs were added inside evidence rows).
- **Token discipline:** existing tokens only (`bgSurface`, `borderHairline`, `textMuted`, `typeScale` steps including `text-3xl`, spacing scale, `trackingWidePt`); no new hues, no new scale steps.

## Code Map (all in the worktree)

- `apps/mobile/app/(tabs)/palate.tsx` — claims body restyle (context overline, card stacks, glyph rows, count rows, muted labels, sharpening italic) + new presentation styles; near-empty counts line to muted.
- `apps/mobile/src/log/flavor-picker.tsx` — `FAMILY_GLYPHS` exported additively (the palate consumes the same frozen glyph cells — one visual identity per family across capture, edit, and the palate).

## Verification

- `scripts/dev/test-unit.sh --filter=mobile` — 751/751 node tests green.
- `scripts/dev/test-unit.sh --render --filter=mobile` — 82 suites / 688 tests green (all 58 palate/evidence/milestone suites byte-green with ZERO re-pins).
- `scripts/dev/test-integration.sh` — PASS (gates + shell tests, lint/typecheck clean).
- Device/AVD presentation checks (card elevation at 130% scaling, glyph rendering, wrap behavior) remain device-pending/no-claim per house convention (the Project-015 smoke could not run — PRECONDITION-MISSING, recorded).
