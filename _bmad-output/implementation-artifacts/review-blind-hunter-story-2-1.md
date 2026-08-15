# Blind Hunter — adverse review of Story 2.1 implementation (loop §3 step 7)

**Date:** 2026-08-15 · **Layer:** Blind Hunter (no prior context) · **Target:** `agent/E2-S1` vs `main` (89 files)

**Verification base:** branch diff (89 files) · token values diffed byte-by-byte against `design-artifacts/D-Design-System/**` · harnesses traced green · 27-then-35 render tests · full `check-all.sh` PASS · ad-hoc evasion probes in `/tmp` scratch roots. Worktree left clean.

## Findings + zero-tolerance disposition

| # | Finding (severity) | Disposition |
|---|---|---|
| BH-1 | ActionBar omits DS-mandated 56dp chrome height (`action-bar.tsx` set no height; headers did) — **ship-blocker** | **Fixed** — root `height: platformConstants.chromeHeightDp`; render test asserts `root.height === 56` |
| BH-2 | SectionLabel omits DS-mandated `space-md` below-spacing while the story claimed it — **ship-blocker** | **Fixed** — `marginBottom: spacing["space-md"]`; render test asserts 16 |
| BH-3 | Gate silently passes named colors/`rgb()`/raw color strings (verified empirically) | **Fixed** — color-prop named-color rule + color-function rule + numeric-color rule; 3 new fixtures, 4 arms |
| BH-4 | Template-interpolation bodies mask raw values (`paddingTop: `${13}`` passed) | **Fixed** — prop-slot template scanning (identifiers stay legal token math); fixture + 1 arm |
| BH-5 | LENGTH_PROPS misses real RN props (flexBasis, borderStartWidth, logical radii/inset, shadowRadius); `elevation: 4` codified as legal | **Fixed** — all named props added; `elevation` non-zero banned (flat-palette decision recorded in gate header); fixtures + 2 arms |
| BH-6 | 44pt/48dp proof only exercises the iOS branch (jest defaultPlatform iOS) | **Fixed** — registry-isolated `Platform.select` spy proves `{ios: 44, default: 48}` wiring; constants asserted at token level |
| BH-7 | Record drift ×3: sprint-status `in-progress` vs story `review`; "23 tests" stale (post-hardening 27); final box unchecked | **Fixed** — sprint-status flipped at remediation; records updated to 35 (post-remediation) with growth notes; final box checked at terminal close after full check-all |
| BH-8 | SectionLabel singleton `testID="section-label"` collides at its own birth page (5.1 mounts two) | **Fixed** — `testID` prop (default preserved); suite asserts custom ID honored + default clears |
| BH-9 | "exports exactly the five" test overclaims (sixth export would pass) | **Fixed** — parse-and-count `export { X }` vs contract set (deepEqual on sorted arrays) |
| BH-10 | (a) tabs `accessibilityRole="button"` though RN has `tab` role; (b) vacuous `queryByTestId("drill-in-header-trailing") === null` can never fail; (c) `text-base` class + inline fontSize redundant | **Fixed** — (a) role "tab"; (b) assert removed (by-construction rule, comment documents); (c) inline fontSize dropped (class is 16 = text-md) |

**Areas explicitly cleared by the layer (verbatim from its report):** token values byte-identical to the DS hub (contrast recomputed matching story claims); FR-18 contract strings asserted; amber discipline; additive `classifySource`; harness resolution under pnpm strict layout; Uniwind wiring + sync lock; CI/doc consistency; lockfile pins + cooling-exclusion internal consistency; no secrets/PII/TODO/.only anywhere.

## Bottom line per layer

"Nothing critical; the two DS-spec deviations (BH-1, BH-2) are real ship-blockers for a zero-tolerance loop; the gate evasion classes (BH-3/4/5) are the highest-leverage hardening targets." — both classes now implemented and fixture-proven.
