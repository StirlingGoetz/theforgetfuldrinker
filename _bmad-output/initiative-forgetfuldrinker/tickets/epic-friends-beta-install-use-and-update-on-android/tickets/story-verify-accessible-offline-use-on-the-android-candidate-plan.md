---
ticket: 6
type: chore
status: done
---

# Story 8.6: Verify accessible, offline use on the Android candidate

Original build status: done

## Story

As a beta tester, I want to use the app offline and with Android accessibility features,
so that the beta works in the conditions where I record and recall pours.

Requirements: BETA-FR3; BETA-NFR1, BETA-NFR2, BETA-NFR3, BETA-NFR5;
existing UX-DR touch-target, type-scaling, screen-reader, reduced-motion and interruption requirements.
Dependencies: 8.3 and candidate-changing fixes from 8.5, if any.

## Acceptance Criteria

1. **Given** the release candidate with networking unavailable, **when** capture, recall/search, editing/deletion, Palate and local backup/restore paths are exercised, **then** they retain the existing offline behavior, **and** OS-provider-dependent external destinations are described accurately rather than claimed as universally offline.
2. **Given** TalkBack, 130% font scaling and reduced-motion settings, **when** core capture, detail, edit, settings and recovery paths are traversed, **then** labels/order, touch targets, visible controls and announcements meet the existing contracts, **and** native spoken/geometry evidence is not replaced by component-test claims.
3. **Given** keyboard, background/resume and relevant Android navigation changes, **when** the tester edits or saves a record, **then** controls remain reachable and entered data is preserved, **and** known native carryovers from completed stories are reconciled explicitly in the TEA traceability record.
4. **Given** a frozen candidate and test exit, **when** results are reviewed, **then** unresolved release-blocking findings prevent rollout, **and** device/test state is restored without altering the founder's data or broadening app permissions.

## Readiness and tasks

Verification-only preparation. RELEASE HOLD; invitations held. Ready-for-dev enables
TEA planning, not app execution or acceptance. Unavailable/blocked is distinct from pass.

- [x] Bind exact story/dependencies/candidate and full four-AC readiness map.
- [x] TEA drafts story-delta plan, native carryover trace, exact fixtures and cleanup plan.
- [ ] Fresh independent sufficiency assessment freezes ALL inputs BEFORE any app test.
- [ ] Separately authorized HOST executes frozen AC1-AC3 matrix through capped wrappers.
- [ ] Parent assesses evidence/findings/cleanup, independent reviews and lifecycle (AC4).

## Four-AC readiness map

| AC / Epic scenario / priority / risks | Required evidence before acceptance |
|---|---|
| AC1 / 8.6-E2E-001 / P0 / E8-R07,R09 | Strong offline: no default validated networks; Wi-Fi/mobile/cellular radios off; route and safely available negative-egress observations. Airplane icon alone is insufficient. Capture, recall/search, edit, delete, Palate, local SAF backup/restore work offline. Compare exact full synthetic records/snapshot contents, not counts alone, including committed deletion and restore truth. Separate local provider behavior from external/cloud/mail/store connectivity needs. |
| AC2 / 8.6-E2E-002 / P0 / E8-R09 | Actual TalkBack traversal AND speech: labels/roles/order/states, expected announcements and silence; hierarchy is insufficient. Verify 130% fonts and reduced motion across capture/detail/edit/settings AND recovery/error/confirmation paths. Record raw pixel bounds and effective density; compute width AND height in dp. Every interactive target must be >=48dp in BOTH dimensions, explicitly Catalog All. Prove visible/caret/save controls remain reachable without overlap/clipping. |
| AC3 / 8.6-E2E-003 / P1 / E8-R06,R09 | Keyboard show/hide, background/resume and relevant Android navigation preserve exact entered values and reachable edit/save controls. Freeze transition/expected-result pairs; preserve cancel/discard/save/return behavior. Reconcile completed-story native carryovers individually in TEA traceability: retained observations, new proof or named gaps. |
| AC4 / 8.6-E2E-004 / P0 / E8-R09,R11 | Bind observations to frozen source/artifacts/settings/target/fixtures/command/results and original receipt hashes. Failures and unavailable evidence stay distinct; unresolved blockers stop rollout. Verify green/red/interrupted cleanup, preserve founder data/permissions, destroy only assigned scratch resources. Missing/zero-work/skipped evidence is never green. |

## Dev Notes

Selected source `e01ce562c67c9b314415bd1b78f64f9edefe70e8`, tree
`381399a72b6fa11cc319f99ec5a465023ca5f60d`.
8.3 done: PR #770, `b2bc15e1304e627afbe06f8badd1176854e60160`.
8.5 done: PR #780, `a83696d255b1373319bf5a41a6046e19244d9862`; record merge #781.
Dependency proofs match pinned done records; no candidate-changing 8.5 fixes.
Only existing signed versionCode11, package `com.forgetfuldrinker`, is in scope:
AAB `222747939013d63c3150b948f9aca36bc6346c6bd14d06451131c8af64934ef8`;
APK `85964a56b52d2b7d7849bb5e14b1c1196c535c4a577b8a37a9f138d4658eba5a`.
Root's private comparison binds production base
`7e5d01a95ee97f4be33cdde1bbd1c388313ebbfe` with only app.json versionCode10->11.
Original comparison/provenance/qualification hashes are in `8-6-readiness-map.json`.
Documentation descendants are not fresh binary builds. Reuse 8.5 data/update/encryption
proof only with explicit input-equivalence; it does not prove 8.6 speech/geometry/offline.

TEA must reconcile native capture/intensity/draft/save, detail traversal/notes/return,
edit keyboard/background/navigation, Catalog search/filter/All, Palate claim navigation,
and Epic 7 backup/settings/restore recovery utterances. Include E7-A1 and relevant
E3-A3/E3-A6 antecedents. Story-done never closes native gaps wholesale; original evidence
keeps its attribution. Freeze any required existing state-transition tables before tests.

Only separately authorized disposable HOST scratch AVD is eligible; its identity and
placement stay private. HOST reports it waiting with no app installed. Rebind exact
identity before EVERY later mutation; destroy only scratch on EVERY exit, naming failed
cleanup RED. Existing emulators, physical phone and other stories are forbidden.
No ADB/app/native tests, host repair, shared-server lifecycle, product edits, rebuild,
permissions expansion, external action, dependency/schema/runtime changes occur here.
No performance/ARM/Play/release claim. Retain candidate UNKNOWN, interactive startup
UNMEASURED and RQ-4.1 OPEN boundaries from 8.4.

### Verification and DOX

Static verification only: exact four-AC equality, JSON/size/whitespace, assigned paths
and publication hygiene. No tests. Root AGENTS.md owns these existing artifact paths;
no intervening child applies. Root/Child DOX Index unchanged because no durable rule,
preference, ownership, behavior or structure changed. Primary deferred-work untouched.

### References

- `_bmad-output/initiative-forgetfuldrinker/archive-v6/epics.md`, lines 1564-1580 at selected source.
- `_bmad-output/test-artifacts/test-design/test-design-epic-8.md`, lines 120-123.
- `8-3-create-a-signed-android-store-build-with-durable-update-iden.md`, done record.
- `8-5-verify-records-survive-normal-beta-use-and-upgrades.md`, done/native evidence limits.
- `sprint-status.yaml`, Epic 8/native action items; `AGENTS.md` and publication hygiene.

## Dev Agent Record

Codex primary-high, requested/configured `gpt-6.1-sol/high`; observed effort/usage null.
Readiness used create-story; TEA used only installed bmad-testarch-test-design,
story-delta run_key=story-8-6. No delegation/product work/tests; approval pending.
Plan/bundle: `../test-artifacts/test-design/test-design-story-8-6.md`.
HOST refinement within existing user scope: safety/identity/scope/ownership/cleanup
stop the session; product findings hold acceptance, safe independent paths continue.
Bounded observer/repro rules retain originals. Next: independent sufficiency freeze.
File list: story/map, linked Story8.6 design bundle and story-specific progress.

### Authorized bounded repair

The later explicit user amendment permits two source fixes over the retained baseline:
Android distillery opener/rows use 48dp in both dimensions (iOS remains 44pt), and
export sheet settlement without a destination receipt produces no saved-copy display
or speech. The export adapter, serializer, cache cleanup, locks and actual sheet remain.
Earlier verification-only/no-test/no-rebuild scope and code11-only construction notes
are historical; the parent owns the new candidate build and native evidence.
Focused wrapper red/green checks cover rendered platform targets and real deferred
expo-sharing pending/resolved/dismissed/rejected/unmounted behavior. The saved-copy
cell stays byte-pinned as a never-render/never-announce tombstone. Affected old export
render and copy-consumption expectations follow this explicit amendment.
Root DOX owns these paths; its two affected contracts are reconciled, with no child
boundary/index change. Story acceptance, native speech and candidate checks stay open.

The 2026-11-28 build-23 bottling-suggestion/pinned-verdict-bar overlap repair is a
separate bounded fix: `expression-autocomplete.tsx`'s row was `position:"absolute",
bottom:0` and painted over the verdict bar in both keyboard states. The row is now
normal-flow chrome directly above the bar (page order body → suggestions → verdictBar),
the redundant nested KeyboardAvoidingView was removed, and the 44pt/48dp floors,
horizontal scrolling, persist-taps and sheet-versus-bar isolation are unchanged.
`expression-autocomplete.render.test.tsx` 3.3-DEV-002 is the focused regression: RED on
the old absolute style (`Received: "absolute"`), GREEN after the fix. Native candidate
geometry/tap acceptance remains pending; none is claimed here.

### Build-24 native verification outcome (2026-12-05)

Candidate: source `a5e0aa5d` (repair `2d3567f2` + versionCode 24; rebased to `d0b73775`
on `origin/main` `f6e4d1ab`, story diff byte-identical), APK `6f54cdb2…`, AAB
`f859ea70…`, certificate `710e7bd4…`, Hermes `60cce4eb…`. The container-side focused
render and adjacent render receipts (26/26, 81/81), mobile typecheck and Biome results
are source-structure proof only; they do not establish native geometry, speech or
activation. Authoritative machine packet and reading index:
`.git/private-beta-build-host/story86-native-20261128/continue-r400.RLTdvgq1/`
`build24-acceptance-evidence.json` (sha256 `7b5b27d0…`, amended superset of the originally-reviewed `db995772…`) and `.md` (`d3472701…`, superset of `e1559b29…`); the immutable C4 recording-tail answer is `c4-tail-overlay-answer.json` (`ade2d807…`) / `.md` (`bc5076d1…`).

Windows-host package `version24/native-win-20261204` (49/49 sums OK) and the supplemental
`version24/c4-windows-visible-20261204` (5/5 sums OK) were reviewed by five fresh
read-only leaves plus the BMAD equivalence decision and one fresh C4 reviewer:

- **C1 — PASS** (4 verdict targets `111.33×62.67 dp`; suggestion parents `48.00 dp` high;
  post-save XMLs match Disliked/Liked/Loved; bookkeeping findings only).
- **C2 — PASS under the bounded alternative** (Back dismissal 16.239 s; opener ring
  16.865–31.611 s / 14.746 s / 356 frames; Close 17.893–47.639 s / 29.746 s / 717
  frames). The 0.542 s ringless + one ~41.5 ms Discard-entry transient is a recorded
  non-blocking observation; the stricter reading would need a fresh Back acquisition.
- **C3 — audible labels PASS** (audible “Discard changes” / “Keep editing” / repeat;
  the discard-outcome sentence is unsupported and not credited).
- **C4 — PASS** (supplemental continuous host capture; fresh independent BMAD reviewer,
  not the prior C4/equivalence reviewer). Launcher→Capture: pointer over the focused
  predicted-app icon from 11.1 s, launcher zoom/fade 16.879 s, Capture stable 17.061 s.
  Opener→DistilleryPicker: pointer from 24.0 s, sheet fully open 27.424 s, scrim focus
  27.39–35.88 s. Accessible Close: pointer inside the focused scrim from ~31.0 s, sheet
  gone 35.939 s, opener ring restored 36.000 s and held to 67.5 s, same Capture screen
  and no selection. Single take: 3339 frames / 105.000 s, monotonic PTS, max gap 90.9 ms,
  no cut/splice. `c4-before` (17f2b70a…) is the launcher; `c4-after` (63d10bd3…) is
  Capture with the opener and no sheet/picker nodes; the after dump is byte-identical to
  the earlier C2 finals, so it is state-consistent but not independent C4 evidence, and
  no open-picker hierarchy exists. The click train is not pixel-resolvable (no per-tap
  pulse; constant blue halo); double-click input rests on the `run.json` attestation, not
  an input/accessibility event log. Undocumented late event: accessibility highlight
  disappears ~68.1–68.5 s and the Accessibility-Suite notification dialog returns at
  70.545 s and is still open on the final frame, outside the activation window.
- **C5 — PASS within the synthetic-prefix/handwriting-unmeasured limit** (docked layout,
  full suggestion band and all four verdict targets visible; verdict tap behaves as that
  verdict).

**Overlay-removal residual (not a waiver, not a removal claim).** The Windows pointer +
persistent blue halo is visible in every sampled frame of the final segment
(104.5–104.969697 s) and in the exact final frame, over the Accessibility-Suite
Allow/Don’t allow area; no overlay-free or raw frame exists. `cleanup.json`’s process
assertions are not visual proof and its `overlayVisualConfirmationPending:true` is
accurate. The scratch AVD/emulator/recorders/Computer Use were released, shared ADB and
baselines were untouched and physical commands are zero. Because the pointer/halo is a
host capture artifact, not founder data, an app permission or retained device/test
state, it is recorded as a named non-blocking AC4 cleanup-visual residual that the
release judgment must weigh explicitly.

AC disposition: **AC1 PENDING (native)** — no offline claim for code 24; the repair is
layout-only and earlier evidence keeps its original attribution. **AC2 PARTIAL (native)**
— C1/C2/C3/C4/C5 accepted within reviewed scope; full settings/recovery/announcement
coverage and the release-judgment roll-up remain. **AC3 PENDING (native)** — container
suites/typecheck only; background/resume and the full keyboard/navigation matrix remain
host work (C5 covers the floating→docked layout/save arm). **AC4 PARTIAL (host)** — C4
activation accepted; scratch resources destroyed; overlay-removal visual is not
confirmed. Release, uploads, invitations and all native/provider/AT/spoken/ARM claims
remain held; no release qualification is asserted.

### File list

- `AGENTS.md`
- `_bmad-output/implementation-artifacts/8-6-readiness-map.json`
- `_bmad-output/initiative-forgetfuldrinker/tickets/epic-friends-beta-install-use-and-update-on-android/tickets/story-verify-accessible-offline-use-on-the-android-candidate-plan.md`
- `_bmad-output/initiative-forgetfuldrinker/archive-v6/sprint-status.yaml`
- `_bmad-output/test-artifacts/story-8-6-blocked-native-verification.md`
- `_bmad-output/test-artifacts/test-design-progress-story-8-6.md`
- `_bmad-output/test-artifacts/test-design/story-8-6-accessibility-oracles.md`
- `_bmad-output/test-artifacts/test-design/story-8-6-fixture.json`
- `_bmad-output/test-artifacts/test-design/story-8-6-host-request.md`
- `_bmad-output/test-artifacts/test-design/story-8-6-native-carryovers.md`
- `_bmad-output/test-artifacts/test-design/story-8-6-offline-oracles.md`
- `_bmad-output/test-artifacts/test-design/story-8-6-spoken-inventory.md`
- `_bmad-output/test-artifacts/test-design/story-8-6-transitions.md`
- `_bmad-output/test-artifacts/test-design/test-design-story-8-6.md`
- `apps/mobile/app.json`
- `apps/mobile/app/(tabs)/catalog.tsx`
- `apps/mobile/app/entry/[id]/edit-part2.render.test.tsx`
- `apps/mobile/app/log/distillery-picker.render.test.tsx`
- `apps/mobile/app/log/expression-autocomplete.render.test.tsx`
- `apps/mobile/app/log/flavor-tagging.render.test.tsx`
- `apps/mobile/app/log/new.tsx`
- `apps/mobile/app/log/type-reset-order.render.test.tsx`
- `apps/mobile/app/log/verdict-save.render.test.tsx`
- `apps/mobile/app/settings-export-truth.render.test.tsx`
- `apps/mobile/app/settings-matrices-part15.render.test.tsx`
- `apps/mobile/app/settings-matrices-part3.render.test.tsx`
- `apps/mobile/app/settings-matrices-part4.render.test.tsx`
- `apps/mobile/app/settings.tsx`
- `apps/mobile/modules/project015-accessibility-focus/AGENTS.md`
- `apps/mobile/modules/project015-accessibility-focus/android/build.gradle`
- `apps/mobile/modules/project015-accessibility-focus/android/src/main/AndroidManifest.xml`
- `apps/mobile/modules/project015-accessibility-focus/android/src/main/java/expo/modules/project015accessibilityfocus/Project015AccessibilityFocusModule.kt`
- `apps/mobile/modules/project015-accessibility-focus/expo-module.config.json`
- `apps/mobile/modules/project015-accessibility-focus/index.ts`
- `apps/mobile/modules/project015-accessibility-focus/package.json`
- `apps/mobile/modules/project015-type-feedback/AGENTS.md`
- `apps/mobile/modules/project015-type-feedback/android/build.gradle`
- `apps/mobile/modules/project015-type-feedback/android/src/main/AndroidManifest.xml`
- `apps/mobile/modules/project015-type-feedback/android/src/main/java/expo/modules/project015typefeedback/Project015TypeFeedbackModule.kt`
- `apps/mobile/modules/project015-type-feedback/expo-module.config.json`
- `apps/mobile/modules/project015-type-feedback/index.tsx`
- `apps/mobile/modules/project015-type-feedback/package.json`
- `apps/mobile/src/log/announcement-serializer.ts`
- `apps/mobile/src/log/distillery-picker.tsx`
- `apps/mobile/src/log/expression-autocomplete.tsx`
- `apps/mobile/src/log/flavor-picker.render.test.tsx`
- `apps/mobile/src/log/flavor-picker.tsx`
- `apps/mobile/src/log/type-announcement-handoff.ts`
- `apps/mobile/src/strings/content-cpins.part2.test.ts`
- `apps/mobile/src/strings/en.ts`
- `packages/ui-native/src/components/chip-group.atdd.render.test.tsx`
- `packages/ui-native/src/components/chip-group.tsx`
- `packages/ui-native/src/components/verdict-selector.render.test.tsx`
- `packages/ui-native/src/components/verdict-selector.tsx`


## Original story contract

As a beta tester,
I want to use the app offline and with Android accessibility features,
So that the beta works in the conditions where I record and recall pours.

**Requirements:** BETA-FR3; BETA-NFR1, BETA-NFR2, BETA-NFR3, BETA-NFR5; existing UX-DR touch-target, type-scaling, screen-reader, reduced-motion and interruption requirements.
**Dependencies:** 8.3, candidate-changing fixes from 8.5 if any.

**Acceptance Criteria:**

- **Given** the release candidate with networking unavailable, **when** capture, recall/search, editing/deletion, Palate and local backup/restore paths are exercised, **then** they retain the existing offline behavior, **and** OS-provider-dependent external destinations are described accurately rather than claimed as universally offline.
- **Given** TalkBack, 130% font scaling and reduced-motion settings, **when** core capture, detail, edit, settings and recovery paths are traversed, **then** labels/order, touch targets, visible controls and announcements meet the existing contracts, **and** native spoken/geometry evidence is not replaced by component-test claims.
- **Given** keyboard, background/resume and relevant Android navigation changes, **when** the tester edits or saves a record, **then** controls remain reachable and entered data is preserved, **and** known native carryovers from completed stories are reconciled explicitly in the TEA traceability record.
- **Given** a frozen candidate and test exit, **when** results are reviewed, **then** unresolved release-blocking findings prevent rollout, **and** device/test state is restored without altering the founder's data or broadening app permissions.
