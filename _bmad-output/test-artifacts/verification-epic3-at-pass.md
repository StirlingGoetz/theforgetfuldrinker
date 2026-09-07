# Verification — Epic 3 Native Assistive-Technology Pass (E3-A3)

**Date:** 2026-09-07 (21:22Z close) · **Action:** Epic-3 retro item E3-A3 (native AT pass; discharges 3.2's F-H remainder where captured) · **Owner execution:** Stirling (host session, driven from the devcontainer) + Murat (inventory)
**Branch:** `epic3/e3a2-device-arms-20260907` (continues the E3-A2 delivery branch; same warm host session) · **Device:** owned `Pixel_9_Pro_XL_015` at `emulator-5554` (ownership re-proven; the foreign emulator-5556 untouched)
**Verdict: PARTIAL — rows captured and candidates recorded; no false green.** E3-A3 stays OPEN in sprint-status.

---

## AT stack state (all machine-verified this session)

- **TalkBack bound and live:** `Bound services:{Service[label=TalkBack, feedbackType[FEEDBACK_SPOKEN, FEEDBACK_HAPTIC, FEEDBACK_AUDIBLE]…]}` (`dumpsys accessibility`); enabled via the sanctioned settings channel; Touch exploration flag false (modern TalkBack interaction model; single taps activate — proven by every successful trigger).
- **Google TTS installed and connected** (`TextToSpeech: Connected to TTS engine`; en-US voice pipeline loaded). **Environment instability named:** TTS bounced through cold-init races during the session ("TTS is not ready. Attempted to speak before TTS was initialized") — the FIRST speech attempt after each TTS restart can drop audio while the AT still receives and logs the utterance text.
- **TalkBack captions channel ENABLED:** TalkBack settings → "Display speech output" switch = `checked="true"` (talkback-captions-enabled.xml) — spoken text renders on-screen; available for future rows.
- **App stability:** zero crashes across the whole driven session; zero Actions minutes consumed (E2E-economics DR: host-emulator-primary).

## Matrix — per-announcement results (the done-when: recorded per row)

| # | Contract (source string, single-sourced) | Trigger executed on-device | Machine receipt | Row status |
|---|---|---|---|---|
| M1 | 3.1/3.3 dependent-reset announcement `logTypeDependentResetAnnouncement` — "Spirit Type changed. Origin, distillery, and bottling choices were reset." | type selection on a fresh form (empty→Scotch) | **TalkBack's own SpeechController log captured the utterance with the BYTE-EXACT frozen copy** (`E talkback: SpeechControllerImpl: TTS is not ready. Attempted to speak… fragments:[{text:Spirit Type changed. Origin, distillery, and bottling choices were reset., …}]` — logcat-scotch2-receipts.log) — the real AT received the announcement; audio lost to the cold-TTS race, named | **CAPTURED** |
| M2 | 3.2 sheet-open announcement `logDistillerySheetOpenedAnnouncement` — "Distillery choices shown. Type to filter." | tap the distillery field (rum-keyed form) | **TalkBack SPOKE it — success log line with earcons**: `text:Distillery choices shown. Type to filter., earcons` (logcat-sheet-receipts.log) | **CAPTURED** |
| M3 | 3.2 sheet content: field label, live filter, own-catalog distilleries keyed by type/origin | sheet opened | screenshot `sheet-open-rum.png`: filter input + Appleton Estate / Foursquare / Worthy Park / Eldorado / Other (rum set, live) | **CAPTURED (visual)** |
| M4 | 3.2 F-H remainder: sheet is modal; OS back dismisses | `KEYCODE_BACK` with sheet open | post-back dump: **zero sheet nodes** in the tree (dismissed cleanly) | **CAPTURED (dismissal)** — focus-return to the field NOT machine-captured this session (the dump reads the main window; the sheet's dialog window is invisible to it) → named partial |
| M5 | 3.9 verdict SR labels — "Save entry as Disliked/Fine/Liked/Loved" (caller-owned accessible names) | tree inspection on the live form | `content-desc` verbatim ×4 in the real accessibility tree | **CAPTURED** |
| M6 | chip selection announces its label (a11y event → speech) | tap the `rye` origin chip | TalkBack spoke it: `text:rye, earcons` (success line; logcat-A2c-receipts.log) | **CAPTURED** |
| M7 | 3.4 origin re-key announcement — "Origin options changed. Previous origin cleared." (frozen) | select `rye` origin → switch type to Rum (clears the selected origin; rum regions rendered: Jamaica/Barbados/Guyana…) | **ABSENT from the SpeechController log on this transition** | **CANDIDATE GAP** — needs a controlled re-probe (confounders named: TTS bounce window; TalkBack repeat-suppression). The L2 render suite pins this exact announcement — the on-device re-probe adjudicates |
| M8 | selected chips expose the a11y selected state (3.1/3.2 contracts) | dump after visible selection (Scotch/Bourbon amber + ✓) | `selected="false"` in the dump while VISUALLY selected | **CANDIDATE GAP** — needs L2 cross-adjudication (the render suites assert the state exposure and pass; the uiautomator view of RN's a11y mapping may differ — never adjudicated from this dump alone) |
| M9 | 3.5 expander announcement ("All flavor choices shown. Sweet family first.") + "(+ more)" contextual accessible name | not re-triggered this session (expansion is one-way; the form was already expanded) | — | **PENDING** (channels proven; no claims) |
| M10 | 3.3 expression suggestions announcement ("Bottling suggestions shown.") | requires an own-catalog entry with an expression (the catalog entry has none) | — | **PENDING** |
| M11 | 3.6 slider plain-language speech ("Not answered" / axis positions) | sliders below the fold; not scrolled-to this session | — | **PENDING** |
| M12 | 3.9 saved-morph confirmation speech + write-failure speech | save not triggered; failure arm is not safely triggerable on-device | — | **PENDING** (failure speech stays L2-seam-pinned) |
| M13 | VoiceOver (iOS) matrix | no iOS target exists in this environment | — | **PENDING (named)** — Android-only environment |

## Findings carried

1. **F-EP3A3-01 (candidate, M7):** the frozen 3.4 clearing announcement did not surface in TalkBack's log on the exercised transition. Re-probe required with a clean TTS state before any defect ruling; never a pass from this absence, never a defect without the re-probe.
2. **F-EP3A3-02 (candidate, M8):** selected-state exposure in the on-device tree contradicts the L2-pinned behavior as read through uiautomator. Adjudicate against the RNTL suites' exact mechanism (accessibilityState vs. platform mapping) — the dump channel may simply not surface it.
3. **F-EP3A3-03 (named limitation):** uiautomator dumps read the main window only — the sheet's dialog window (and any focus inside it) is invisible to that channel; screenshots + TalkBack's own logs are the sheet-window evidence channels.
4. **F-EP3A3-04 (environment):** TalkBack+TTS on this emulator bounce through cold-init races on first speech after (re)start; any AT row must re-warm TTS before its trigger or name the race in its receipt.

## Evidence artifacts

`_bmad-output/test-artifacts/e3a3-at-pass/`: logcat-scotch2-receipts.log (M1), logcat-sheet-receipts.log (M2), logcat-A2c-receipts.log (M6), sheet-open-rum.png (M3), talkback-captions-enabled.xml (captions channel). **Scrub note:** the unfiltered device logcat streams were transient working captures; per the PII pre-commit gate they were scrubbed to the AT-relevant receipt lines before staging (the gate correctly flagged audio-HAL/GMS noise lines as PII-pattern matches — raised, honored, never bypassed). The receipt tables quote the exact evidence lines; the scrub preserved every SpeechController/TextToSpeech/our-package line.

## Device-state note

TalkBack is LEFT ENABLED on the owned emulator after this pass (the AT evidence target; captions on). **The E3-A2 device-pass arms (B01/J6) assume the default no-AT state — rerunning them requires disabling TalkBack first** (`settings put secure enabled_accessibility_services ''` / `accessibility_enabled 0`); recorded here as the restore recipe.
