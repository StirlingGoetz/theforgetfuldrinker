---
ticket: 3
type: chore
status: done
baseline_revision: 05840c82a6eb1ce31bc85f6324b212b89c49285c
---

# Story 8.3: Create a signed Android store build with durable update identity

Original build status: done

## Story

As the release owner,
I want an identifiable, signed EAS store bundle,
so that friends can install it through Google Play and receive compatible updates.

Requirements: BETA-FR2; BETA-NFR1, BETA-NFR2, BETA-NFR3, BETA-NFR4, BETA-NFR5.
Dependencies: 8.1 and 8.2 are done at the pinned base. Deletion merge `040a1ebf17d32019b1ab9fb33bce30b7d17556a8` is a verified ancestor of this base; root reports R1–R5 done. Verify all candidate prerequisites before construction. No 8.2 reopening or deletion takeover.

## Acceptance Criteria

1. **Given** a frozen, reviewed candidate, **when** the EAS Android beta/store build is configured and built, **then** it produces an optimized non-debuggable `.aab` with bundled JavaScript under `com.forgetfuldrinker`, **and** benchmark seed/observation hooks and development-only controls are absent from the ordinary store app.

2. **Given** the existing EAS profiles, **when** the beta profile is selected, **then** it is explicitly store-distributed with a recorded app version and unique increasing Android version code, **and** preview/development internal-distribution APK profiles cannot be mistaken for the Play track. Prepare a bounded lower-version baseline and higher-version candidate with compatible test-install signing for the pre-Play update test; retain the source/bundle-derived APK provenance for both. Use task-owned synthetic records and preserve the eventual Play App Signing identity; no earlier public or Play beta release is assumed.

3. **Given** signing setup, **when** credentials are selected, **then** upload-key custody, Play App Signing identity and recovery arrangements are documented using least privilege without putting secrets in Git, **and** any signature mismatch with an existing sideloaded app produces a data-preserving migration plan rather than an uninstall/clear-data shortcut.

4. **Given** the completed build, **when** the release record is generated, **then** source revision, resolved build settings, EAS build ID, bundle hash, version code and certificate identities are retained, **and** the path from that bundle to Play-generated APKs is explicit; required local security/privacy/build checks remain enforced while Actions stay paused.

5. **Given** the installed Infrastructure/DevOps module, **when** the release configuration is reviewed, **then** signing, access, artifact provenance, cost, recovery and promotion controls are assessed, **and** server/cloud/telemetry checklist items that do not apply to this offline mobile app are marked inapplicable with reasons rather than implemented.

## Initial readiness scope (historical)

The initial readiness leaf prepared the story specification and acceptance map only. Subsequent bounded repository delivery is the exact reviewed EAS store profile/source plus a machine HOST handoff. No credentials are needed for repository work. Authentication, credentials, signed construction and artifact downloads are exclusively HOST operations under their applicable authorization. No auth/build/upload/device/paid action occurs in this phase; no project duplication or dependency addition.

At initial readiness, all five full ACs remained unfinished. Source readiness was separately reviewable; no full-story acceptance, merge ruling, done transition or release claim is supported while signed AAB, signing, update and build provenance are unfinished. The coordinator owns progression and later evidence assessment.

## Tasks / Subtasks

- [x] Create exact canonical ACs and bounded readiness map; move only 8.3 backlog → ready-for-dev.
- [x] TEA supplies story-specific risk/test brief from Epic 8 strategy (AC1–AC5).
- [x] DevOps assesses source/signing/access/provenance/cost/recovery/promotion design and justified inapplicable items (AC1–AC5).
- [x] Implement and independently review exact project linkage, store profile, version plan and validated machine HOST handoff (AC1–AC5 source portions).
- [x] HOST supplies authorized signed baseline/candidate artifacts, binary inspection and actual build/signing/provenance receipts (AC1–AC4).
- [x] Parent assesses complete evidence and remaining obligations before full-story ruling; Play delivery and actual Play-update proof remain 8.8.

## Dev Notes

### Existing source and intended bounded delivery

Pinned `apps/mobile/eas.json` uses local app-version source; development is a development client/internal distribution, preview is internal, and production has channel production only. No beta/store profile exists. `apps/mobile/app.json` has version `0.0.1`, package `com.forgetfuldrinker`, slug `forgetfuldrinker`, appVersion runtime policy, SQLCipher/SecureStore and OS launch branding; owner/project ID and Android versionCode are absent. Preserve those native/privacy/launch contracts and existing internal profiles.

The exact intended linkage, supplied by the registered assignment, is existing `futurehack/forgetfuldrinker`, UUID `f7dbbba7-2a25-4dbd-b21e-93980147d9d3`, package `com.forgetfuldrinker`. Historical missing-project statements are superseded by 8.1 closeout. Do not create/init another project or touch unrelated projects. Remote association/authentication remains HOST-observed evidence.

Subsequent implementation adds an explicit `beta` store-distributed Android app-bundle profile with release/non-development settings and deterministic versioning, verified against available local EAS schema/tool evidence before editing. Preserve clearly separate development/preview internal profiles; EAS internal distribution is not Play Internal testing. A channel name alone proves neither OTA behavior nor store distribution. No new dependencies, backend, telemetry, login wall, active Actions or iOS work.

Expected later surfaces: `apps/mobile/app.json`, `apps/mobile/eas.json` and narrowly assigned handoff/control/check records. TEA/DevOps bound exact paths before implementation. This leaf changes none of them.

Latest HOST steering: retain static `apps/mobile/app.json` and `eas.json`; add no dynamic product logic or version injection. Baseline and higher candidate may be separate independently reviewed static source revisions. HOST reports official isolated `eas-cli@27.10.0` ready and non-interactive remote upload-key generation supported; these are supplied HOST facts, not native tool observations. HOST owns key generation, authentication, builds and downloads. Planned HOST invocation with that isolated CLI is `build --platform android --profile <reviewed> --non-interactive --json --wait`, with no auto-submit. This is a future authorized HOST handoff command, not executed here. No new tooling/dependencies. Same-day Free 0/15 remains historical until the action-time recheck.

### Baseline, update identity and data preservation

Freeze lower baseline B and higher candidate C with exact source revisions/input digests, app versions/runtime identities, unique explicit Android versionCodes C > B and compatible pre-Play test-install signing. HOST checks existing build/version history before allocating actual codes; no earlier public/Play release is assumed. Retain the baseline source recipe/delta and each AAB → derived APK/split tool/version/settings/output hash chain; an unrelated debug carrier is insufficient.

Separate test-install, upload-key and eventual Play App Signing identities. A compatible pre-Play pair does not prove Play certificate equality or actual Play update. Later 8.5 uses only task-owned synthetic records on an explicitly authorized isolated target, checks contents/settings/key access and restores owned state on every exit. Later 8.8 proves actual Play update; this task installs nothing.

Document least-privilege upload-key custody, recovery/access owner and private evidence references, separately from actual Play signing enrollment/certificate status. No keystore/password/token/private key/tester contact in Git or logs. Signature mismatch holds installation and requires backup-coverage inspection plus a data-preserving migration/isolation plan. Never uninstall/clear owner data, silently rotate keys or promise downgrade/deleted-record recovery.

### Required machine HOST handoff (future output)

The downstream implementation must produce versioned, validated JSON distinguishing planned values from actual observations and carrying explicit pending/null fields:

- Request/story/owner, frozen exact source SHA, relevant native/config/lock/build-input digests, prerequisite/source-review/check pointers, exact profile/environment/resolved settings and digest.
- Exact owner/project UUID/slug/package, baseline/candidate source/app/runtime versions and unique increasing codes; HOST-only allowed actions and explicit upload/device/paid exclusions.
- Fresh HOST account/project/Free entitlement observation and remaining quota/cost decision. The 8.1 relay's 15 Android builds/0 used, total 0/30 is dated, not future entitlement. Changed/exhausted/unknown allowance holds builds; no paid fallback. Inspect queued/ambiguous build state before retry to avoid duplicate construction/cost.
- Actual EAS build IDs/status/time/source/settings, signed AAB SHA-256/size/private retained path and binary package/version/optimization/non-debuggability/bundled-JS/no-benchmark evidence.
- Distinct upload, test-install and Play app-signing certificate fingerprints/status, custody/recovery private references; B/C bundle-derived APK/split tool/version/settings/input/output digests and compatible signing proof.
- Downstream Play track/release/installer/generated-split lineage initially null/pending 8.8. AAB and APK hashes are different artifacts, not a byte-equality assertion.
- Original receipt commands/environment/ABI/source/input hashes/time/counters/outcome/artifact pointers, dependency-proven reuse/invalidation, cleanup owner/result, unfinished ACs and safe next action. Missing observations never mean success; no secrets or automatically executable receipt commands.

This text defines the handoff; it is not an executed artifact or independent review packet. Parent supplies exact later machine-review schemas. HOST alone executes separately authorized external work.

### Verification, cost, recovery and promotion

TEA owns exact check design using existing wrappers and non-vacuous controls for wrong project/package/profile, non-increasing codes, missing provenance, dev/benchmark leakage and secret-bearing handoffs. Static source checks cannot prove actual binary properties, signing or native SQLCipher behavior. Use `scripts/dev/test-unit.sh` (render `--render --filter=mobile` when applicable) and parent-owned `scripts/dev/test-integration.sh` on the frozen candidate; preserve required local security/privacy/build checks, original receipt provenance and positive authoritative totals. This document-only preparation claims no test-suite pass and adds no executable scaffold. Any later durability/concurrency coding or ATDD needs its approved transition table first.

Wrong identity/profile, incomplete checks, unknown signing custody or cost holds construction. Recover task-owned source only under its assignment; never delete/transfer remote projects or broaden access. Preserve partial/failed build receipts, inspect actual HOST state before retries, and invalidate only affected evidence after changes. Candidate-changing fixes require new signed artifacts and retained old provenance.

DevOps assesses signing, access, artifact provenance, cost, recovery and promotion. Servers/clusters/cloud networks/backend telemetry/GitOps are inapplicable to this offline mobile bundle, with reasons recorded rather than infrastructure created. Promotion stays held for incomplete evidence; no Play upload/track/rollout, public/open distribution, invitation/payment or physical-phone mutation is authorized here.

Preserve existing Pixel evidence and JSON unchanged: first display 374.977 ms; scroll P95 9.333/8.988/9.393 ms; deadline misses 0.164%/0%/0%. Fully interactive readiness was unmeasured; benchmark evidence is not automatic store qualification. RQ-4.1/final-candidate reconciliation stays with 8.4. No rerun/relabel/waiver; Actions remain disabled.

### Acceptance map

| AC / Epic 8 P0 row | Source-readiness requirement | Explicit unfinished acceptance / owner |
|---|---|---|
| AC1 / 8.3-INT-001; R04/R07/R12 | Reviewed release config/linkage and absence controls | Actual optimized signed non-debuggable AAB/package/bundled JS/no benchmark hooks; HOST + binary verification |
| AC2 / 8.3-INT-002; R03/R04/R05 | Explicit store/internal distinction and frozen B/C version/signing plan | Actual increasing codes, built B/C, compatible derived APK signing and full lineage; HOST; data-survival exercise 8.5 |
| AC3 / 8.3-INT-003; R05/R07 | Least-privilege custody/recovery and mismatch hold/migration design | Actual key/certificate selection, custody/recovery evidence and accurate Play-signing status; HOST/root |
| AC4 / 8.3-INT-004; R04/R11 | Validated source-bound handoff/check plan | Actual EAS IDs/resolved settings/bundle/certificate hashes and applicable local receipts; HOST/parent; delivered Play mapping 8.8 |
| AC5 / 8.3-INT-005 | Scoped DevOps assessment and justified inapplicable items | Independent actual source and returned signing/access/provenance/cost/recovery/promotion assessment; DevOps/parent |

### References and DOX

Pinned base `05840c82a6eb1ce31bc85f6324b212b89c49285c`: `epics.md` Story 8.3 lines 1512–1532 and friendsBetaPlanning; `_bmad-output/test-artifacts/test-design/test-design-epic-8.md` 8.3 rows and candidate identity freeze; `_bmad-output/infra-artifacts/private-beta-8-1-account-audience-plan.md` preparation closeout; done Story 8.2; existing mobile app/EAS JSON. Registered assignment supplies exact linkage/HOST boundary. No private intake was opened; no new API/version recommendation is made. Implementer verifies exact schema locally before code edits.

Root `AGENTS.md` owns these records; no child DOX lies on their routes. DOX pass leaves root and child indexes unchanged because this preparation applies existing approved contracts and introduces no behavior, hierarchy, ownership or operating-rule change. Future implementation needs its own DOX pass.

## Dev Agent Record

### Agent Model Used

Registered worker `01a2170a-2431-7983-bed1-ee2a2c49e949`, rev296; request `private-google-play-beta-20261117`; root `01a216ec-57c8-7513-8d17-4d8ab3e50b4d`; coordinator `01a21708-9fa4-7e91-a551-5aa9e3903913`. Codex primary-medium, requested/configured `gpt-6.1-sol` / medium; observed model/effort, usage/turns/quota/wall-time null. Native identity uses registration, not self-reported introspection. Nondelegating, exactly one skill `/workspace/.agents/skills/bmad-create-story/SKILL.md`; resolved workflow has no prepend/append/persistent facts/completion hook and English output.

### Debug Log References

`/tmp/story83-control/readiness-map.json`; pinned committed AC extraction and scoped Git whitespace/content checks. No product tests/build/auth/device/paid actions. No independent review packet in this writable phase.

### Completion Notes List

- Bounded context/specification and map prepared; only 8.3 readiness advances. All full ACs unfinished, no acceptance/done claim.
- Coordinator next dispatches TEA/DevOps against this commit, then exact bounded source/handoff implementation and independent review; HOST artifacts remain pending.

### File List

- `_bmad-output/initiative-forgetfuldrinker/tickets/epic-friends-beta-install-use-and-update-on-android/tickets/story-create-a-signed-android-store-build-with-durable-update-iden-plan.md` (new)
- `_bmad-output/initiative-forgetfuldrinker/archive-v6/sprint-status.yaml` (8.3 readiness and timestamp only)

### Static store configuration implementation — 2026-11-26

- Registered worker `01a2171a-996e-7ac1-9767-d1b18e8f6f02`, rev310; Codex primary-medium `gpt-6.1-sol`/medium; observed telemetry null. Exactly one installed skill: `bmad-dev-story`, scoped by the registered assignment; no delegation or review.
- Added static existing-project linkage and explicit beta/store/non-development/app-bundle profile with local versioning, no auto-increment, Node 24.18.0 and pnpm 11.28.2. Existing development/preview/production profiles and dependency graph preserved.
- Plan B/C: app/runtime version 0.0.1, explicit Android codes 1/2, subject to HOST actual-history uniqueness confirmation. Separate committed B and C differ only in app.json versionCode; exact commits, trees, input hashes and results are bound in `/tmp/story83-author/host-ready.json`. No dynamic config/version injection.
- Existing five workspace runtime packages export tracked src/index.ts; the local native module uses tracked index.ts/Kotlin/Gradle/Expo registration. No dist materialization is required by these entrypoints; no hook or package script change. HOST archive/build resolution remains pending.
- Verification uses unchanged executed-RED checker `/tmp/story83-atdd/run.sh source` against committed B/C; separate GREEN is retained under `/tmp/story83-author/`. Original RED/assertions remain immutable. Additional bounded source/materialization/handoff checks use the project capped wrapper.
- All five full ACs remain unfinished. Two fresh source reviews inspect both B/C and official schema/contract evidence; full step 8, test-quality, trace, security, risk and artifact reviews remain deferred until HOST evidence, without waiver/ruling/merge/done. No external/build/device action in this author phase.
- DOX: appended only the durable static beta build contract to root; child indexes unchanged because no new owning boundary exists.

### Implementation file list

- `AGENTS.md`
- `apps/mobile/app.json`
- `apps/mobile/eas.json`
- `_bmad-output/initiative-forgetfuldrinker/tickets/epic-friends-beta-install-use-and-update-on-android/tickets/story-create-a-signed-android-store-build-with-durable-update-iden-plan.md`
- `_bmad-output/initiative-forgetfuldrinker/archive-v6/sprint-status.yaml`
- `_bmad-output/infra-artifacts/private-beta-8-3-store-build-handoff.md`
- `_bmad-output/infra-artifacts/private-beta-8-3-store-build-handoff.template.json`

### Initial AC1 source completion — 2026-11-26

- Registered worker `01a2173f-60d1-7141-b16d-eb7b4d1d7db6`, rev341; nondelegating Codex primary-medium `gpt-6.1-sol`/medium, observed telemetry null; exactly `bmad-dev-story`. Root-authorized writable task in REVIEW, correction attempt 1/1. Pre-existing MEDIUM/blocking css83-001 retains its origin; formal waves/rulings 0/0, formatting allowance unchanged.
- Only production change: require __DEV__ in shared Catalog performanceParamsActive predicate. Preserve development suppression/drain and all 20 committed assertions/fixtures. Exact focused wrapper GREEN: 20 passed, one suite, one executed Turbo task, zero cached. Biome checked both Catalog files without fixes. Receipt: `_bmad-output/test-artifacts/story-8-3-ac1-source-completion-green.json`; private log `/tmp/story83-ac1-author/focused-green.log`.
- Freeze new static B′/code1 then C′/code2 sharing the same guard/tests and records. Exact pair/trees/input digests/materialization are resolved by `/tmp/story83-ac1-author/host-ready.json`; app/runtime0.0.1/profilebeta/project/toolpins unchanged. Original planned B24af990d85e642b59364ac0039992cfdf9d73494/C0857829dac471ea0a1d8f2974bce9db74645a183 remain superseded planned source, never relabeled fixed/signed; original receipts preserved. Earlier implementation notes describe that historical pair.
- Fresh code, DevOps and changed-test quality reviews are pending before HOST readiness. Signed AC1–AC5, full step8/security/risk/artifact/release/acceptance remain pending; no task acceptance/status/done transition or external/build/device action. Historical375ms/scroll evidence unchanged.
- DOX pass: root and child indexes unchanged; existing Catalog continuity/development controls and beta static-source contract already govern the correction. No new durable workflow, API, ownership or child boundary.

### Source-completion file list

- `apps/mobile/app/(tabs)/catalog.tsx` (predicate only)
- `apps/mobile/app.json` (new static code1/code2 pair)
- `_bmad-output/test-artifacts/story-8-3-ac1-source-completion-green.json`
- `_bmad-output/infra-artifacts/private-beta-8-3-store-build-handoff.md`
- `_bmad-output/initiative-forgetfuldrinker/tickets/epic-friends-beta-install-use-and-update-on-android/tickets/story-create-a-signed-android-store-build-with-durable-update-iden-plan.md`

### Package-manager source repair — 2026-11-26

- Registered nondelegating leaf `01a218ed-d85a-7f12-ae80-8e724ed6b10a`, ledger375, owner `01a218e7-dc1d-7e03-95b8-9e4cdbbc7e45`, native root `01a218e7-12d2-7fe1-9766-4dc762b42f38`; reconciliation374 and source/runtime17/17, reuse219/219 are parent-supplied. Codex primary-medium gpt-6.1-sol/medium requested; observed telemetry null. Exactly installed `bmad-agent-devops`, bounded validation core (no installed render entrypoint), no delegation/review or full lifecycle. Formal0/0, formatRetry history and prior AC1 attempt1/1 preserved.
- HOST failure `2f990051-771c-4f36-b989-464b8681bfe3` at `8f90960902ae3446336b656c86af71ede0bb7c06` remains ERRORED/code1: Node succeeded; Corepack activation preceded conflicting pnpm installation/EEXIST. No signed output/candidate run/upload. Preserve all historical sources and failures.
- Remove only beta-profile pnpm installer pin; retain Corepack true, Node24.18.0 and exact integrity-pinned root pnpm11.28.2. New B/code3 then C/code4 differ mutually only in app.json versionCode. All other repair/tests/docs belong to B; exact hashes/trees/inventories and fresh local proof are in `/tmp/story83-pnpm-repair/author/host-ready.json`.
- Focused `scripts/tests/story83-corepack.test.cjs` uses the installed official 27.10.0 schema/resolver/Android job builder and a clean offline Corepack shim experiment from apps/mobile. Initial sandbox child-spawn EPERM is environment failure; approved rerun and expected old-config RED are retained separately. No remote worker source is available; submitted job and local package selection do not prove corrected cloud execution. Original private ATDD checker is unavailable; original receipts remain historical.
- DOX: root updated for the durable single package-manager authority; root owns source, focused regression and records. Child indexes and native-module/gate/security DOX unchanged: no owned boundary or module/gate/security change. Native module, dependencies, disabled Actions, pending approvals and every unfinished AC/release/signing/cost gate remain unchanged. HOST alone handles external work.

### Direct mobile-dependency source continuation — 2026-11-26

- Registered nondelegating worker `01a21958-ea02-7f81-9fd5-778e29deb07f`, revision445; story `01a21955-157f-74f2-98af-0d75f0fd5a78`, root `01a21953-d902-7901-bd38-6def09e96f30`. Exactly installed `bmad-build`, rendered actual entrypoint; bounded implementation core, no nested delegation/review/lifecycle change. Requested Codex primary-medium gpt-6.1-sol/medium; observed model/effort/usage/turns/wall-time null. Formal review/waves1/rulings0 retained.
- This explicit continuation supersedes earlier no-dependency-addition language only for three direct mobile declarations and frozen importer references: babel-preset-expo57.0.6 dev, expo-constants57.0.10 and expo-linking57.0.5 runtime. No package versions/snapshots/resolutions/patches, Babel/product/native source, toolchain pins, internal profiles or newArchEnabled change. OpenVEX v15 is an exact-lock evidence rebind with identical statements; no new advisory coverage or suppression.
- Preserve failed HOST code5 build b7bfaa77-afb5-4648-b76c-664604ba4369 and never-submitted code6. Prepare exact static B/code7 and C/code8 differing only in versionCode; all common changes belong to B. Source/input/tool hashes, clean archive materialization, direct-app RED/GREEN, cold installed export and explicit HOST JavaScript-task evidence reuse are bound in `.git/private-beta-build-host/direct-mobile-01a21953/author/host-ready.json`. The original offline metadata failure remains historical, superseded by HOST-supplied verified policy and successful unchanged offline installation.
- All full AC1–AC5, signed AAB/native compilation/signing/binary absence/update/performance/promotion obligations remain unfinished. Fresh independent reviews must inspect BOTH commits; no push, build submission, PR update, merge, done transition or release claim here. Existing LOW advisory is unchanged.
- DOX: root private-beta contract and security receipt ownership updated; child indexes unchanged. Gate/native-module DOX intentionally unchanged because their source/contracts are untouched. No unrelated lock sentinel repin.


### Catalog observation review continuation — 2026-11-26

- Signed code7 job `09e1685f-80b9-46e8-b02e-debe812a08fb` exposes a live ordinary Catalog receipt call and mounted View; hold that artifact and code8. Guard receipt computation, mounting and the tightly coupled readiness predicate with `__DEV__`. No dependency, security, native, seeding or normal navigation behavior changes.
- Focused regression RED: 3 failures/21 passes, 24 tests, 1 suite, 1 attempted Turbo task. Focused GREEN with original Catalog acceptance controls: 44 tests/2 suites/1 uncached successful Turbo task. Private exact-source confirmations, offline Hermes function proof, unchanged-input reuse and B9/C10 SHA/tree bindings belong to `.git/private-beta-build-host/catalog-observation-01a2199e/author/host-ready.json`; author staging is `/tmp/catalog83-author`. Local function proof is separate from replacement signed-artifact evidence.
- Prepare B/code9 first and C/code10 with versionCode-only mutual delta; preserve every earlier pair. All five full ACs remain unfinished; no promotion, done transition, external/device execution, upload or release authorization.
- File list: `apps/mobile/app/(tabs)/catalog.tsx`, `apps/mobile/app/(tabs)/catalog-release-params.render.test.tsx`, `apps/mobile/app.json`, owning root `AGENTS.md`, this continuation record and the handoff Markdown/template JSON. Other child DOX/indexes remain unchanged because their scopes/contracts are untouched.


## Merge closeout

Generated from the original independent acceptance and executed post-merge receipts. Earlier phase notes remain historical.

```json
{
  "story": "8.3",
  "pr": 770,
  "status": "done",
  "candidate": "243cfad4da5d7c6fa3e2c45b8f30cb152a23f014",
  "merge": "b2bc15e1304e627afbe06f8badd1176854e60160",
  "independentVerdict": "accept",
  "judgmentSha256": "56cbeddf6678b268f536dab84f0878fc11bcc5219ba3f2eac2078b74ac0d75d3",
  "completedRemediationWaves": 4,
  "completedRulings": 1,
  "postmerge": {
    "lintTypeBuildTasks": 19,
    "unitTests": 1241,
    "renderTests": 5217,
    "renderSuites": 117,
    "localReleaseContractTests": 72,
    "executionSha256": "926bfd07a7ff2b1693466a7f7846315f723518110abfc9d988daeef68eacb9c1",
    "integrationTests": 80,
    "integrationExecutionSha256": "35fbd64eeb7df43d7d9dd6a0c7202045d52421cf078cc182f9c44739af4bb819",
    "smoke": "Seven assertions passed on the disposable emulator before merge. The accepted and merged trees are identical."
  },
  "scope": "Story8.3 signed-store-build identity only. Play operations, verified recovery-copy completion, public release and later performance qualification remain outside this acceptance."
}
```


## Original story contract

As the release owner,
I want an identifiable, signed EAS store bundle,
So that friends can install it through Google Play and receive compatible updates.

**Requirements:** BETA-FR2; BETA-NFR1, BETA-NFR2, BETA-NFR3, BETA-NFR4, BETA-NFR5.
**Dependencies:** 8.1, 8.2; approved deletion and other candidate prerequisites independently merged and verified.

**Acceptance Criteria:**

- **Given** a frozen, reviewed candidate, **when** the EAS Android beta/store build is configured and built, **then** it produces an optimized non-debuggable `.aab` with bundled JavaScript under `com.forgetfuldrinker`, **and** benchmark seed/observation hooks and development-only controls are absent from the ordinary store app.
- **Given** the existing EAS profiles, **when** the beta profile is selected, **then** it is explicitly store-distributed with a recorded app version and unique increasing Android version code, **and** preview/development internal-distribution APK profiles cannot be mistaken for the Play track. Prepare a bounded lower-version baseline and higher-version candidate with compatible test-install signing for the pre-Play update test; retain the source/bundle-derived APK provenance for both. Use task-owned synthetic records and preserve the eventual Play App Signing identity; no earlier public or Play beta release is assumed.
- **Given** signing setup, **when** credentials are selected, **then** upload-key custody, Play App Signing identity and recovery arrangements are documented using least privilege without putting secrets in Git, **and** any signature mismatch with an existing sideloaded app produces a data-preserving migration plan rather than an uninstall/clear-data shortcut.
- **Given** the completed build, **when** the release record is generated, **then** source revision, resolved build settings, EAS build ID, bundle hash, version code and certificate identities are retained, **and** the path from that bundle to Play-generated APKs is explicit; required local security/privacy/build checks remain enforced while Actions stay paused.
- **Given** the installed Infrastructure/DevOps module, **when** the release configuration is reviewed, **then** signing, access, artifact provenance, cost, recovery and promotion controls are assessed, **and** server/cloud/telemetry checklist items that do not apply to this offline mobile app are marked inapplicable with reasons rather than implemented.
