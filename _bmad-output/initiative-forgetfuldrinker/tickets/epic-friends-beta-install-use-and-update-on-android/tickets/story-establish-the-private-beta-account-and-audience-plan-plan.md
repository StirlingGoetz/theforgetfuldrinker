---
ticket: 1
type: chore
status: done
---

# Story 8.1: Establish the private-beta account and audience plan

Original build status: done

## Story

As the release owner,
I want the store, Expo ownership and invited audience to be ready,
so that I can prepare the beta without accidental public distribution or account surprises.

**Requirements:** BETA-FR1, BETA-FR2, BETA-FR5; BETA-NFR4, BETA-NFR5.
**Source baseline:** `e021adc2defb59487575929d21d51b2cdc2917a2`.
**Readiness date:** 2026-11-18 (historical brief). **Preparation closeout:** 2026-11-26; AC1–AC5 are satisfied as preparation with named pending items, as recorded below. External submissions and beta delivery remain separate.

## Acceptance Criteria

1. **Given** the verified personal Play account, **when** its live setup and policy tasks are checked, **then** all remaining account/device/package requirements are either completed with evidence or named as blockers, **and** absence of a task is distinguished from explicit verification.
2. **Given** the founder's free friends-beta scope, **when** the Play app record and track are prepared, **then** app identity, language, free pricing and Internal testing are recorded, **and** no production/open release, paid product or broader audience is enabled; any action-time account/declaration checkpoint is presented with the exact proposed values before submission.
3. **Given** access to the intended Expo account, **when** ownership and project linkage are checked, **then** the intended owner/project and build entitlement are confirmed without exposing credentials, **and** unavailable access or cost decisions are named before starting a paid build.
4. **Given** the invited friends, **when** tester eligibility and support arrangements are prepared, **then** the private list uses their Google Play account identities (non-Gmail permitted), **and** contacts/secrets stay outside Git; no invitation is sent without explicit instruction.
5. **Given** separately owned approved feature work, **when** release scope is recorded, **then** logged-pour deletion's reviewed merge is a named candidate prerequisite, **and** its existing worktree is neither duplicated nor modified by this story.

## Tasks / Subtasks

- [x] Record the dated account and audience plan with evidence provenance and unresolved items (AC1–AC5).
- [x] Reconcile Play account, device, policy and package observations through the root's HOST relay (AC1).
  - [x] Separate owner confirmation, explicit Console observations, absent tasks and observed package availability without treating it as registration.
- [x] Prepare the exact app/track values and action-time checkpoint without submitting it (AC2).
  - [x] Record the relayed declaration wording and proposed unchecked answers; refreshed wording, factual certification and acceptance remain pending for later authorized Play operations.
- [x] Confirm intended Expo owner/project, successful EAS authentication and Free entitlement through the latest root/HOST relay; name source linkage as pending Story 8.3 work (AC3).
- [x] Confirm private tester/support inputs exist and are authorized, retaining only redacted evidence in Git (AC4).
- [x] Record deletion's external ownership and candidate prerequisite without taking over its delivery; reviewed merge now recorded below (AC5).
- [x] Reconcile evidence to AC1–AC5, complete the records-only DOX pass and prepare the parent handoff; retain downstream decisions explicitly.

## Dev Notes — historical 2026-11-18 readiness baseline

The following dated brief and original worker record preserve intake provenance. The 2026-11-26 closeout below supersedes their pending preparation/status/project statements; historical observations are not fresh account checks.

### Deliverable and ownership

- The release-readiness deliverable is [the account and audience plan](../../../../infra-artifacts/private-beta-8-1-account-audience-plan.md). The story orchestrator owns its delivery through separately registered infrastructure workers; this readiness assignment owns only this story and a necessary sprint-status correction. Existing Epic 8 activation and Story 8.1 readiness are resumed, not recreated. The link names the deliverable and does not assert its completion.
- Implementation is account/audience preparation and evidence recording. No app code, dependency, schema, EAS configuration, credential, build, upload or rollout change is needed for this readiness assignment. Return any newly necessary file scope to the parent before writing it.
- Live external observations/actions go through the root's HOST relay. This container leaf must not open host browsers, authenticate, create/link projects or operate external accounts directly. A prepared checkpoint is not submission authorization.

### AC mapping and current evidence

These are root-relayed intake facts, not observations independently made by this leaf. Private input: `/workspace/.git/private-beta-inputs/release-inputs.json`; latest Play and Expo facts come from `playConsoleIntake.latestCreateAppInspection` and `expo.latestIntakeObservation`. The parent-owned `orchestration-evidence.json` field `hostFormRelay` corroborates the form state and pending HOST cleanup. Cite field paths and dates, never copy identities, addresses, credentials or the complete object into Git or logs.

| AC | Available evidence | Required implementation result / remaining boundary |
|---|---|---|
| AC1 | Personal Play account verified; explicit policy observation reports no account issues. No pending device task on web Home. Device verification is owner-confirmed, not directly observed on the phone. No apps/packages are registered. At 2026-11-18T00:43:41.225659+00:00 the HOST relay entered `com.forgetfuldrinker`, used Check availability and observed exactly "Package name available". | Preserve each fact's provenance. Availability is neither reservation nor registration; recheck at the authorized creation step. Newly surfaced app-specific tasks remain pending. An absent Home banner alone never proves device verification or universal compliance. |
| AC2 | First app has not been created. The 2026-11-18 HOST form observation found app name blank, `en-US` default, App/Game and Free/Paid unselected, all three declarations unchecked; Create app never clicked. There is no Internal testing selector on this form. | Separate the live form state from the proposed values below. Internal testing is a later intended track, not configured distribution. Obtain exact reviewed action-time approval before app creation/declaration acceptance. |
| AC3 | Latest Expo intake: 2026-11-18T00:05:32.052159+00:00, signed into the account identified by private field `expo.latestIntakeObservation.owner`, Free plan, 15 included Android builds, zero used; two unrelated projects visible, no matching app project. | Intended owner is the account identified by private field `expo.latestIntakeObservation.owner`; matching project identity/linkage is pending. Name this gap; obtain an exact project/create/link decision before any mutation. Recheck quota before a later build; no paid action is authorized. |
| AC4 | One founder-approved Google account is stored privately; authorized Console/public-support/in-app-feedback destinations exist. No invitation sent. Contacts newly verified; the public developer-profile address is an older, distinct address. | Use only the private allowlist; a non-Gmail Google identity is eligible in the plan. Preserve public-profile/contact scope distinctions and do not expose or change that older address. Support input readiness does not prove in-app routing or end-to-end delivery, which belongs to 8.2. |
| AC5 | Deletion is independently owned at `/workspace/.worktrees/delete-logged-pour`, source `fa6849edff39963f6c98f25249c291a5bbac7d8e`, unmerged at intake. | Require its reviewed merge and verification before the 8.3 candidate; never duplicate, edit or take over that worktree. Its absence does not block 8.1 preparation. |

### Exact proposed Play checkpoint

| Field | Proposed value / decision |
|---|---|
| App name | The Forgetful Drinker |
| Android package | `com.forgetfuldrinker` — "Package name available" observed through HOST on 2026-11-18; not reserved/registered |
| Default language | `en-US` — English (United States) |
| Product type | App |
| Pricing | Free |
| Distribution | Internal testing only, later track preparation; founder-approved invited Google accounts. No track selector on Create app; no track configured. |
| Production / open testing / paid products | No enablement or audience expansion authorized |
| Invitations / publication / upload | Not authorized by this preparation step |

The live name field allows 30 characters and package field 150; the proposed name/package fit. HOST also observed that pricing is editable until publication and a published free app cannot become paid. Free remains the proposed choice, not a selected field or publication decision. These are dated HOST observations, not a claim of independently verified current platform rules.

The exact unchecked declarations below were relayed by HOST on 2026-11-18. The proposed preparation state is **leave all three unchecked pending review**; it is not a proposed affirmative factual certification.

1. **"Confirm app meets the Developer Program Policies"** — "The application meets Developer Program Policies." [Policy text](https://play.google.com/about/developer-content-policy.html). Required remaining fact: reviewed applicability/compliance for the actual app; account policy status alone is insufficient.
2. **"Accept the Play App Signing Terms of Service"** — "To publish Android App Bundles on Google Play you need to accept the Play App Signing Terms of Service. You will be able to choose your app signing key when creating a release." [Terms](https://play.google.com/about/play-app-signing-updated-terms/), [Learn more](https://support.google.com/googleplay/android-developer/answer/9842756?hl=en). Required remaining decision: founder's terms acceptance and the later signing-key/custody arrangement; no key has been chosen/enrolled by this story.
3. **"Accept US export laws"** — "I acknowledge that my software application may be subject to United States export laws, regardless of my location or nationality. I agree that I have complied with all such laws, including any requirements for software with encryption functions. I hereby certify that my application is authorized for export from the United States under these laws." [Linked guidance](https://support.google.com/googleplay/android-developer/answer/113770?hl=en). Required remaining fact: the founder's supported legal/export determination for the actual application, including encryption. This brief does not infer that certification from SQLCipher usage, offline operation or the account's verified status.

Complete the concrete plan and required independent review **before** the root presents the final action-time owner checkpoint. At that checkpoint show the live availability result, exact proposed field values, each declaration/answer and consequences, and request the applicable approval **before submission**. Recheck any changed wording, tasks or values; return differences to the parent instead of accepting defaults. No accepted checkbox, package reservation, signature enrollment or creation approval is implied by this brief. Keep PII-bearing checkpoint material outside Git and preserve the older public developer-profile address. HOST owns the pending Computer Use reset/cleanup; this leaf must not perform browser cleanup or claim it completed.

### Dependencies and independent work

- Epics 1–7 are completed prerequisites under approved planning and canonical sprint status. The admission audit records seven terminal records and six `done` headers; Story 2.6's stale `ready-for-dev` header is superseded by its appended close and Epic 2 retrospective/PR #279. Do not reopen or edit historical stories.
- No future story is a prerequisite for 8.1. Account observations, exact-value drafting, private-input presence checks, risk mapping and named-gap documentation can proceed independently of app creation, Expo linking, deletion delivery and release builds.
- External pending items: package reservation/registration (availability only has been observed); actual-app policy/export facts and signing/custody decisions; exact reviewed account/declaration checkpoint and submission authorization; matching Expo project identity/linkage; HOST's Computer Use reset/cleanup. Record unavailable access, changed entitlement or newly surfaced tasks as named blockers with an owner/next action rather than successful verification. These are external-action gaps, not permission to implement later stories.
- Preserve the full approved order: **8.1 → 8.2 → 8.3 → 8.4 → 8.5 → 8.6 → 8.7 → 8.8**. This story supplies support/account inputs to 8.2 and ownership/identity inputs to 8.3. Story 8.3 owns signed builds, signing custody and versioning; 8.4 owns final performance/candidate binding; 8.5–8.6 own candidate use/update/accessibility/offline evidence; 8.7 owns materials/declarations/tester guidance; 8.8 owns authorized Play delivery and update proof.
- iPhone/EAS iOS/TestFlight and Epic 9 remain deferred. No installation, invitation, audience expansion, paid build or public release follows from activating Epic 8.

### Failure modes and scope gates

| Trigger / affected AC | Required handling and owner |
|---|---|
| Availability changes, a device/account task appears, or live declaration wording differs (AC1–AC2) | Root/HOST records the dated difference and holds the affected external action; retain the owner-confirmed phone provenance and recheck the exact proposed checkpoint. Never infer app compliance from account status. |
| Expo access, entitlement or intended project cannot be confirmed (AC3) | Root names the missing evidence or decision before create/link/build; keep unrelated projects untouched and do not accept a paid fallback. |
| Tester identity or contact authorization cannot be established (AC4) | Root resolves the private input before configuring access or sending anything; preserve the one-person audience and keep contact values outside Git. |
| Deletion remains unmerged or candidate/performance identity is unresolved (AC5) | Preserve independent preparation; hold the affected 8.3 candidate or 8.4 release decision with its existing owner. Do not duplicate deletion or reinterpret retained Pixel passes. |
| Additional files or executable behavior become necessary (AC1–AC5) | Return the bounded gap to the story orchestrator before editing beyond this assignment. This readiness change has no executable behavior surface; no ATDD scaffold, state-transition table or product/device execution is applicable here. |

At the 2026-11-18 readiness baseline, all five ACs had evidence and named boundaries but preparation was not yet accepted. No external creation was performed by that readiness worker. See the closeout for accepted preparation and the subsequently confirmed Expo project; no Play creation, upload, release or invitation is claimed.

### Existing system and preservation rules

- At the pinned source, `apps/mobile/app.json` already owns app name/slug, `com.forgetfuldrinker`, version `0.0.1`, `runtimeVersion.policy: appVersion`, SQLCipher and branding. It has no Expo `owner` or EAS `projectId`; leave it unchanged here. Do not substitute either unrelated Expo project.
- `apps/mobile/eas.json` uses local version source, development/preview internal-distribution profiles and a basic production profile. **EAS internal distribution is distinct from Play Internal testing.** Store bundle/profile/signing work belongs to 8.3; Expo Go cannot run the SQLCipher app.
- Preserve offline operation, zero telemetry, no in-app accounts, encrypted local records and owner-controlled plain-file backups. No backend, network client or additional UI is introduced. Tester Google accounts are store eligibility inputs, not an app login feature.
- Retain the 2026-11-16 Pixel result: first display **374.977 ms** and **three passing scrolling trials** under the recorded percentile/deadline criteria. Do not rerun or relabel these measurements. Fully interactive readiness was unmeasured; Story 8.4 must reconcile the actual store candidate and existing fail-closed release gates. This story changes no performance or RQ-4.1 record.
- GitHub Actions remain paused; use existing local capped wrappers when implementation changes require tests. The parent owns orchestration/helper state, PR, merge and worktree retirement. This leaf does not create/claim loop state or fix guards.

### Verification and acceptance handoff

| Check | Evidence required |
|---|---|
| AC coverage | Plan maps AC1–AC5 to dated observations, proposed values, private-source pointers and each named unknown/blocker; no inferred completion. |
| Privacy / audience | Only redacted facts enter tracked artifacts; one approved private Google identity remains outside Git; no invitation/public/paid action occurred. |
| Identity / cost | App identity matches pinned configuration; intended Expo owner is recorded, project remains honestly pending, latest Free quota is dated rather than guaranteed. |
| Source / scope | Story and necessary sprint-status correction only for this leaf; infrastructure plan stays with its separately registered owner; completed epics, later stories, deletion and retained performance remain untouched. |
| Record integrity | Parse sprint YAML, preserve all other status entries/comments, verify existing Epic 8 `in-progress` and Story 8.1 `ready-for-dev` without repeating their transition, run `git diff --check`. |
| Product testing | No product behavior changes in readiness; app/device tests are not applicable and no runtime/Play test pass is claimed. Later changed behavior uses existing truncated wrappers and self-cleaning runners. |

Do not mark ACs complete merely because the story file exists. The story orchestrator decides acceptance from the completed infrastructure plan, reviewed evidence and explicit remaining decisions. BETA-NFR5's separate infrastructure/TEA work remains with the parent and its assigned leaves; this leaf uses exactly the assigned story skill and creates no review packet.

### References

- [Approved beta requirements, evidence and Story 8.1](../../../archive-v6/epics.md#story-81-establish-the-private-beta-account-and-audience-plan): pinned lines 222–273 and 1476–1496; complete Epic 8 continues through line 1646.
- [Architecture spine](../../../architecture-forgetfuldrinker-2026-08-02/architecture-forgetfuldrinker-2026-08-02.md): AD-1/AD-2/AD-3; [release machinery](../../../../../docs/ci-cd.md): paused Actions and EAS identity/runtime compatibility.
- [Retained Pixel measurements](../../../../test-artifacts/perfetto-performance-20261116.md) and [release requirement](../../../../../docs/catalog-performance-release-requirement.md).
- [Root DOX contract](../../../../../AGENTS.md): friends-beta scope, privacy, project-change workflow, testing and release boundaries.
- Parent-owned evidence outside Git: `/workspace/.git/implementation-loop-015/private-google-play-beta-20261117/admission.json` (selection/dependencies) and `dependency-status-audit.json` (historical close reconciliation); private release inputs as scoped above.

## Dev Agent Record

### Agent Model Used

Current readiness worker `01a1ec30-068b-7e80-900b-ec2ed860d9a4`; durable story owner `01a1ec27-401d-73e1-b413-ade7974d539e`; root/request owner `01a1ec26-a814-7603-9d4d-87cb5559edb0`; request `private-google-play-beta-20261117`. Parent registration: worker-start revision 9, telemetry revision 10, readiness phase, `reconcileRequired=false`. Assigned executor Codex, frozen `primary-medium` route `gpt-6.1-sol`, requested/configured effort `medium` under the explicit user override and scoped native qualification `primary-e021adc2.json` (SHA-256 `56148b6e8feb594b0128bea4e6527ea276c94162193660f2e016c99a5d4f195e`). Observed effort, tokens and quota remain `null`; the assigned route is not self-attested provider telemetry. No delegation. Skill: installed `bmad-create-story`, explicitly invoked; resolved workflow has no added activation steps or persistent facts.

### Debug Log References

Pinned task contract: `e021adc2:_bmad-output/planning-artifacts/implementation-loop-task.md`. Admission/private-source pointers above are evidence inputs, not new helper state or public artifacts.

### Completion Notes List

- Readiness resumed at `d1a0c7a2422c043610ba6a1a7ecd19348ab75a9d`: current ownership, latest intake provenance, failure handling and scope gates reconciled. Implementation tasks/ACs remain unchecked pending evidence and the parent's acceptance.
- Existing canonical first-story transition is preserved: Epic 8 is `in-progress`; Story 8.1 is `ready-for-dev`. No new transition or sprint-status edit is needed. Parent-confirmed prerequisite reuse covers completed Epics 1–7 and the Story 2.6 retrospective/PR #279 reconciliation; history is not reopened.
- Parent-authorized reuse: existing 152/152 loop tests and unchanged escalated static preflight; neither rerun nor repaired here. No product tests or external actions performed; readiness asserts no runtime or release pass.
- DOX pass: root AGENTS.md already owns the beta audience/privacy/phase and existing workflow rules. No new operating rule or ownership boundary is introduced; root and child DOX files are intentionally unchanged.

### File List

- `_bmad-output/initiative-forgetfuldrinker/tickets/epic-friends-beta-install-use-and-update-on-android/tickets/story-establish-the-private-beta-account-and-audience-plan-plan.md`
- `_bmad-output/initiative-forgetfuldrinker/archive-v6/sprint-status.yaml`

## Privacy repair provenance — historical

Expo account identities remain private: `expo.latestIntakeObservation.owner` refers to the intended account in `/workspace/.git/private-beta-inputs/release-inputs.json`; combine that private field with the public proposed slug only at the authorized owner checkpoint. No account-qualified project identifier is published here.

Source IDs and dependency hashes below identify sanitized counterparts of the original dated preparation. Original workflow, scope and unchanged-input statements describe those original executions; this six-document privacy correction does not rerun or recreate them. Original receipts and explicit old-to-new commit/tree/file-hash mappings remain privately bound in `/workspace/.git/implementation-loop-015/private-google-play-beta-20261117/privacy-repair-map.json`. Independent source-and-outgoing-history revalidation and the parent's frozen-candidate integration remain required. No story status, task/AC completion, factual certification, external action or release approval follows from this repair.

## Preparation closeout — 2026-11-26

Story 8.1 preparation is **done** under its exact AC1–AC5 pending-permitted wording. Original PR **#747** accepted candidate `5d08b59577249ba4ba24ab299fb39ffbe81984b6` and landed at `d2995e7e55e4040685e81ebb95da92e31f40f93b`; these identities remain unchanged. This records-only closeout starts from `4210a6ce7138a27b4ced02a6361a7b6d5d21696d`. Root accepted the fresh independent Bacon applicability assessment; remediation waves **2**, rulings **2** are preserved.

| AC | Completed preparation / exact downstream boundary |
|---|---|
| AC1 | Verified personal account, explicit account-policy observation, owner-confirmed device verification, absent web task and observed package availability retain distinct provenance. Package reservation/registration, refreshed setup/device/package checks and newly surfaced requirements remain named root/HOST external-action items; absence is not explicit verification. |
| AC2 | Exact proposal recorded: **The Forgetful Drinker**, `com.forgetfuldrinker`, **App**, **en-US**, **Free**, intended **Internal testing** for invited friends only. Declaration wording and proposed unchecked answers/checkpoint are prepared. Actual Play creation is not an 8.1 prerequisite. No newer Play creation was observed; action-time declarations, legal/export determination, Play signing acceptance and public-policy decisions remain later authorized external operations, not signed-build prerequisites. No production/open/paid or broader audience enablement is claimed. |
| AC3 | Latest authoritative root/HOST relay confirms the intended owner and existing `forgetfuldrinker` Expo project, UUID `f7dbbba7-2a25-4dbd-b21e-93980147d9d3`, and successful real EAS authentication. At submission planning the live Free allowance was **15 Android builds, 0 used; total 0/30**. Credentials remain HOST-only. Source linkage and a build artifact do not yet exist; linkage/build identity belongs to 8.3, with allowance/cost rechecked before build and no paid fallback implied. |
| AC4 | One approved private Google Play identity (non-Gmail permitted) and authorized support inputs are prepared outside Git. No invitations were sent. App feedback proof, inbox arrival and tester installation/access remain downstream; this closeout does not auto-complete 8.2. |
| AC5 | Independently reviewed per-pour deletion merge `040a1ebf17d32019b1ab9fb33bce30b7d17556a8` is an ancestor of the closeout base. Its reviewed merge was the named prerequisite before the 8.3 candidate, not an 8.1 prerequisite. No deletion worktree was duplicated or modified. R1–R5 are done per root relay; no other story status changes follow. |

Future 8.3 authority covers **signed Android construction only**. No Play/upload/publish/payment/device action, invitation, iOS/TestFlight work or broader release claim is authorized by this closeout. Preserve the approved story sequence, recorded Pixel results and separate final-candidate/release qualification.

### Validation evidence and limits

Evidence directory (outside tracked content): `/workspace/.git/implementation-loop-015/private-google-play-beta-20261117/release-20261125/signed-android/story8-1-recovery-01a21579/`:

- `completion-applicability.md`: accepted preparation applicability, with named downstream boundaries.
- `historical-snapshot-check.json`: fresh own-policy scanner **PASS** at historical landing `d2995e7e55e4040685e81ebb95da92e31f40f93b`, named main/HEAD snapshot with full reachable ancestry (881 commits). This does not reconstruct unknown original refs.
- `current-policy-actualrefs-check.json`: separate clean **PASS** at `4210a6ce7138a27b4ced02a6361a7b6d5d21696d`, using its own policy and actual common-Git publishable refs. This is not a historical snapshot claim or a scan of this later bookkeeping commit.
- `postmerge-targeted-red.json`: historical-policy/current-refs **4-hit RED** retained. Mixed-policy diagnostics are not historical proof; neither passing check erases that RED.
- `postmerge-recovery-coverage.json`: original landed static **19** and unit **895**; integration **80 accounted** = **10** fresh prefix + **1** fresh ref-sensitive target + **68** identical-tree candidate reuses + **1 explicit prior-owner timing exception**. The exception is not a pass. No fresh full-integration or current full-suite green is claimed. The executed **75/10** unit-subset receipt retains its original provenance and scope. E2E remains nonapplicable to the original seven-document preparation delta under the frozen independent judgment, not fresh device evidence.

This bookkeeping changes no source/runtime contract and reruns no full test, security or performance suite. Targeted record checks cover exactly three changed files, matching story/sprint `done`, all other sprint bytes including `action_items` unchanged, pending/no-claim copy and `git diff --check`; normal commit hooks remain enabled. DOX pass leaves root/child instructions and indexes unchanged: only existing records are reconciled, with no new durable rule, ownership or hierarchy.

Registered bookkeeping worker `01a21589-b625-75d0-b6a8-fcf7e2d09905` (Godel), root `01a21579-07b2-7d42-8aa1-567407e3438e`, coordinator `01a21579-bf5a-7e91-b0e6-996708aea920`; worker-start **221**, telemetry **222**. Exactly one skill: `bmad-agent-devops`, PI documentation handoff using the established plan method. Frozen `primary-medium`, requested/configured `gpt-6.1-sol/medium`, qualified native **0.167.1** unchanged. Observed reasoning, quota and usage: `null`. Coordinator owns push/PR/merge/retirement; this leaf stops after its normal scoped commit.


## Original story contract

As the release owner,
I want the store, Expo ownership and invited audience to be ready,
So that I can prepare the beta without accidental public distribution or account surprises.

**Requirements:** BETA-FR1, BETA-FR2, BETA-FR5; BETA-NFR4, BETA-NFR5.
**Dependencies:** Existing completed Epics 1–7; founder account decisions. No future story prerequisite.

**Acceptance Criteria:**

- **Given** the verified personal Play account, **when** its live setup and policy tasks are checked, **then** all remaining account/device/package requirements are either completed with evidence or named as blockers, **and** absence of a task is distinguished from explicit verification.
- **Given** the founder's free friends-beta scope, **when** the Play app record and track are prepared, **then** app identity, language, free pricing and Internal testing are recorded, **and** no production/open release, paid product or broader audience is enabled; any action-time account/declaration checkpoint is presented with the exact proposed values before submission.
- **Given** access to the intended Expo account, **when** ownership and project linkage are checked, **then** the intended owner/project and build entitlement are confirmed without exposing credentials, **and** unavailable access or cost decisions are named before starting a paid build.
- **Given** the invited friends, **when** tester eligibility and support arrangements are prepared, **then** the private list uses their Google Play account identities (non-Gmail permitted), **and** contacts/secrets stay outside Git; no invitation is sent without explicit instruction.
- **Given** separately owned approved feature work, **when** release scope is recorded, **then** logged-pour deletion's reviewed merge is a named candidate prerequisite, **and** its existing worktree is neither duplicated nor modified by this story.
