# Story 8.6: Verify accessible, offline use on the Android candidate

Status: ready-for-dev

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

- `_bmad-output/planning-artifacts/epics.md`, lines 1564-1580 at selected source.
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
