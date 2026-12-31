---
ticket: 7
type: chore
status: in-progress
---

# Story 8.7: Prepare truthful store materials and simple tester guidance

Original build status: in-progress

## Story

As an invited friend,
I want clear app information, privacy details and setup instructions,
so that I know what the beta does and how to test it.

Requirements: BETA-FR1, BETA-FR4, BETA-FR5; BETA-NFR1, BETA-NFR2, BETA-NFR5.
Dependencies: 8.1, 8.2, 8.3; use final verified candidate behavior from 8.5–8.6 where applicable.
The parent verified 8.1–8.6 merged; their sprint entries and canonical records are done.
Dependency completion does not qualify a newer binary or its screenshots.

## Acceptance Criteria

1. **Given** the actual candidate, **when** description and screenshots are prepared, **then** every feature claim matches that build, screenshots use synthetic records and the established branding, **and** absent features, device data or unsupported platform claims are excluded.
2. **Given** the app's dependency and data-flow inventory, **when** privacy/Data safety, ads, app access, target-audience and content-rating answers are prepared, **then** they reflect actual app and OS-owned behavior, including alcohol-related content and user-initiated exports/shares, **and** the founder reviews any required factual/legal declarations before submission. Do not invent an age rating.
3. **Given** a privacy-policy URL and support contact required by the selected track, **when** readiness is checked, **then** links are reachable, wording matches the app and the contact works, **and** a public informational privacy page is distinguished from public app distribution; any new public publishing destination is explicitly approved before publication.
4. **Given** the private tester list, **when** the welcome instructions and checklist are prepared, **then** they cover the same Google account in Play and the opt-in page, installation/updates, basic save/recall/edit/delete, backup/restore, offline use and concise feedback steps, **and** explain retaining independent backup copies before updates or replacing a record, the beta's known limits and recovery expectations, and that sharing the link does not grant eligibility or authorize broader invitations.
5. **Given** Internal testing, **when** Console tasks are assessed, **then** required items are separated from materials prepared for a later listing, **and** production-testing eligibility is not confused with authorization to expand this beta. Tester details remain outside Git.

## Tasks / Subtasks

- [x] Create the exact five-AC story context and readiness checkpoint; move only Story 8.7 to ready-for-dev, updating sprint timestamps.
- [x] Prepare the adult offline tasting-journal listing and a claim-to-source/candidate matrix (AC1). Exact copy and six images are approved for the intended scope.
  - [x] Draft the adult-journal text, map supported source claims and plan use of the established branding. Build 25 claim evidence is recorded in the worksheet. Preserve the specific remaining limits.
  - [x] Inventory retained historical capture sets privately, record available provenance and redaction limits, and exclude them from final listing use. The owner approved six build-25 captures. The selected images and provenance remain private.
- [x] Draft source-backed declaration proposals and record each Console task, its observed status and its Internal-track disposition (AC2, AC5). Build 25 privacy evidence is verified. Distribution notices, live forms and owner declarations remain open.
  - [x] Separate proposed values, source facts, observed Console requirements, unresolved decisions and founder submission checkpoints.
- [x] Reconcile hosted privacy, approved contact, support fallback and their precise evidence limits (AC3). Actual inbox receipt remains open in the historical readiness pass; the owner reports the support inbox manually tested and working on 2026-12-31 (see Completion Notes).
- [x] Draft a short welcome/checklist for the approved private roster with safe recovery behavior (AC4). The disposable offline guide walkthrough is verified. Play delivery and inbox arrival remained open in the historical readiness pass; owner-reported build 27 Play update and inbox evidence are recorded in the 2026-12-31 Completion Note.
- [ ] Parent validates evidence, assigns remaining work, obtains required independent judgment and owns acceptance/lifecycle. Readiness alone completes no AC.

### Review Findings

The owner approved all ten direct BMAD draft patches after four independent review layers. These fixes are scoped to the draft packet. Candidate acceptance remains open.

- [x] [Review][Patch] Require a readable independent backup before Play Update or restore.
- [x] [Review][Patch] Check the invited account if Play actions are missing and preserve the existing installation.
- [x] [Review][Patch] Exercise Catalog search and explain the scope of deletion.
- [x] [Review][Patch] Verify successful, cancelled and rejected restore outcomes and stop on missing post-update records.
- [x] [Review][Patch] State Console task status, applicable Internal-track evidence and the exclusive-Internal Data safety form exemption.
- [x] [Review][Patch] Trace hosted privacy and support evidence and preserve inbox and exact-binary gaps.
- [x] [Review][Patch] Source declaration proposals and distinguish app behavior and OS handoffs.
- [x] [Review][Patch] Record private capture provenance and redaction limits and exclude historical captures.
- [x] [Review][Patch] Verify automatic backup independently of export and restore on the selected build.
- [x] [Review][Patch] Cite the Catalog search fields in source.

Rejected suggestion: rewriting the frozen direct Build specification is unnecessary. The canonical story and draft worksheet now distinguish drafting from final verification.

## Dev Notes

### Phase and write scope

The prior readiness phase created the story and initial evidence. The owner then approved direct BMAD Build and independent review for this story only. Draft documents are in [Google Play materials](../../../../implementation-artifacts/story-8-7-google-play-materials.md). Source baseline for readiness was
`c7befef16ad54975c0627faa2d4563c304b97c8f`. Parent may subsequently assign the
materials and guide as bounded documentation work under existing root ownership.
No library, schema, runtime, dependency, workflow, loop, skill or control change is needed.

The initial draft pass held all device activity. The later candidate pass used an isolated disposable emulator. Hold Play uploads, invitations, releases and declaration submissions or attestations. Story 8.8 delivery, production eligibility, broader Play policy
analysis, public/open distribution and iPhone/TestFlight are excluded. Do not convert
the published informational website into app-distribution authority.

### Five-AC evidence and readiness map

| AC / strategy row / risk | Required implementation evidence and current boundary |
|---|---|
| AC1 / 8.7-INT-001 / E8-R10,R12 | Build 25 is the verified local candidate. The owner approved six original captures from the exact upload-signed build and authorized journal data for this set. The exact revised copy is approved. Full listing artwork and any release-screen prerequisites remain open. |
| AC2 / 8.7-INT-002 / E8-R02,R07,R10 | Existing dependency inventory, privacy claim map, policy and actual candidate behavior underpin factual proposals. Exact compiled policy and bounded SDK checks support the proposals. Full distribution notices and owner-reviewed declarations remain pending. No inferred age rating or legal clearance. Remaining owner-reviewed declarations are listed in the materials worksheet's 2026-12-31 update. |
| AC3 / 8.7-E2E-003 / E8-R02,R10 | Anonymous HTTPS policy reachability and the saved Console policy URL and approved CONTACT-1 email are verified. Existing composer/cancellation evidence proves handoff. All 18 policy blocks match the signed artifacts and the anonymous hosted response matches source. Owner reports the support inbox manually tested and working (2026-12-31); no machine receipt is stored. |
| AC4 / 8.7-INT-004 / E8-R01,R05,R10 | Journey walkthrough against current UI and private eligibility; retain the approved initial roster without copying identities into Git. The signed-build guide rehearsal covers save, search, edit, rejected and cancelled restore, manually saved export, successful replacement and offline privacy access. Owner reports a Play-delivered upgrade to build 27 retained production records (2026-12-31). Play opt-in core-flow smoke evidence and non-invited-account exclusion remain open. |
| AC5 / 8.7-INT-005 / E8-R01,R02,R10 | Verified Console readback reports the existing draft and 1 of 11 setup tasks complete. Category remains unselected. Record each live task as observed, required-now, later material or unknown; task visibility alone does not prove an Internal-track prerequisite. No submission or audience expansion. |

### Candidate and screenshot truth

The T3 Story 8.6 code-24 bundle and December 10 notice inspection are distinct. The upload-key-signed code-24 artifact predates the current notices screen. The debug-signed inspection verifies the compiled notice on that artifact. Neither establishes the final candidate. Story 8.6 closure does not transfer native, privacy, performance or update proof
to changed source/binary inputs. Preserve original evidence attribution and open gates.

Build 25 is the verified local upload-signed candidate. Its AAB and derived APK identities are preserved in the private evidence alongside the six screenshot hashes. Earlier code 24, the debug inspection, the separate Pixel reference and any mockups remain excluded from the listing. The owner approved the exact six images on December 11, 2026 and specifically permitted their journal data for this set. This is the recorded owner-authorized variance from AC1's synthetic-data rule for this exact set. Synthetic records remain the default for other verification and future captures. The exact copy and six approved images are prepared for the intended audience. Any additional full-listing assets and Play distribution validation remain open.

The signed bundle contains the complete canonical notice and the app opened it offline. A native inventory identified additional shipped components with incomplete attribution evidence. The worksheet preserves this distribution blocker without changing the build, screenshot binding or published materials.

### Privacy, contact and Console fields

The existing Play draft is `com.forgetfuldrinker`; do not create another app.
Privacy URL: `https://stirlinggoetz.github.io/theforgetfuldrinker/privacy/`.
Use CONTACT-1 from the canonical approved policy/contact fixture for public support,
listing contact and feedback; do not copy the address into a new scanner-exempt path.
Keep all tester identities, build identifiers and raw receipts in private evidence.

Root's saved observation establishes anonymous HTTPS reachability, without redirects,
outside the network sandbox; sandbox DNS failure and the inaccessible web reader were
environment limits. The December 11 anonymous HTTPS check returned 200 and matched the checked page byte for byte. The signed bundle and APK contain all 18 approved policy blocks including CONTACT-1.
CONTACT-1 approval/configuration is independent of actual mail delivery. Use the tester's
own mail app as the fallback if Settings → Send feedback opens no composer.

For an authorized Desktop field pass, identify the same app/package and actual section:
App content → Privacy policy, and Store settings → Store listing contact details → Email.
Section wording must be confirmed live. Save only where distinct from declaration
submission. Return privately: observation time, app/package, actual section/field, exact
saved value, save confirmation or blocker, and evidence path. No declaration attestation,
upload, release or invitations are implied; this readiness leaf performs no Console action.

Root's official Google help observation supports only these narrow distinctions: Internal
testing may begin before setup is complete; Internal-track apps are excluded from Data
safety inclusion; an unreviewed app may show a temporary name; first artifact upload fixes
the package name. It does not determine the current draft's remaining required tasks.
A private Desktop receipt confirms the public policy URL and approved email persisted after reload. Play marks the privacy task complete and keeps the category/contact task open.

Inventory privacy, app access, ads, content rating, target audience, Data safety, government,
financial, health, category, contact and listing tasks without inventing answers. Use actual
offline/no-account/no-ads/no-telemetry facts and adult alcohol-related journal content.
Distinguish app-local encrypted records from plaintext JSON backups/exports, recipient/provider
copies, user-initiated text shares and optional email. No direct AI service or medical/safety
benefit is supported. Owner review precedes required factual/legal submission; no age rating,
government/financial/health classification or policy determination is inferred here.

### Tester-guide requirements

Use the same eligible Google account in Play and the opt-in page; a Google account need
not be Gmail. Keep actual opt-in links and eligibility evidence private until authorized.
Explain opt-in, Play install/update and a short synthetic save → recall/search → edit →
delete exercise. Tell testers that deletion affects the local record, not old backups/copies.
Do not send invitations or enlarge the approved roster; forwarding a link grants no access.

Put BACKUP FIRST before update or restore: retain an independent, readable copy outside
the replacement path. An OS share-sheet handoff is not proof that an export was saved.
Restore replaces the current record and discards the unfinished draft; an older backup can
bring deleted entries back. Explain cancellation, unusable backups and limited recovery;
do not promise uninstall/reinstall recovery, forced downgrade or retrieval of deleted data.
Core journal use is offline; cloud file providers, mail, Play and chosen recipients may need
connectivity. Feedback should include concise steps, expected/actual result and app version,
using synthetic examples; no automatic attachments, private journal dumps or tester contacts.

### Verification and DOX

ATDD/automation exception proposed: this readiness delta is two non-executable records;
later bounded prose/assets also introduce no executable behavior. No new runtime transition,
durability or concurrency contract exists, so no state-transition table or RED scaffold is
applicable. Use static exact-AC/sprint-delta/whitespace/size/publication checks now. Actual
candidate comparison, retained-image inspection, link/contact proof, owner factual review
and tester walkthrough remain necessary acceptance evidence; the exception waives none.
Any proposed helper, validator or product change needs a new parent scope decision.

Root `AGENTS.md` owns these existing record paths; no intervening child applies. DOX pass
leaves it and all child indexes unchanged: no new durable boundary, ownership, behavior,
workflow or preference is introduced. Preserve qualification by changing no controls.
Tests and device/browser execution are not run in this readiness phase. Existing historical
test totals remain historical; static checks are not executable product verification.

### References

- `_bmad-output/initiative-forgetfuldrinker/archive-v6/epics.md`, Story 8.7 and Epic 8 dependency order.
- `_bmad-output/test-artifacts/test-design/test-design-epic-8.md`, 8.7 rows 124–128.
- Story 8.2 canonical done record: contact authorization and composer/cancellation limits.
- Story 8.6 canonical done record: original candidate/native evidence and reuse limits.
- `docs/privacy-policy.md` and `docs/privacy-claims.md`: actual data flows and P01–P14 boundaries.
- `docs/third-party-license-artifact-inspection-20261210.md`: debug-signed inspection-only boundary.
- Root `AGENTS.md`: branding, private beta, privacy/feedback, public website and publication hygiene.
- Private build-25 evidence: within the private signed-build evidence directory, use story87-owner-approved-assets.json, story87-guide-walkthrough.json and candidate-provenance.json for the approval, walkthrough and artifact binding. The project keeps the exact evidence outside the repository's tracked files.
- Private readiness provenance: `.git/implementation-loop-015/story87-native-20261211/readiness/`;
  root observation receipt is its sibling `root-observations.json`. Exact private inputs stay private.

## Dev Agent Record

### Agent Model Used

Registered nondelegating Codex readiness worker; exactly `bmad-create-story`, explicitly
required by the parent. Frozen primary-medium route requests `gpt-6.1-sol`, medium.
Observed model/effort, usage, turns, quota and wall time: null. Registration stays private.

### Debug Log References

Private readiness checkpoints retain source/input hashes, bounded discovery and checks.
The customization resolver encountered a read-only uv cache; its documented TOML fallback
resolved no prepend/append/persistent facts or completion hook. English output and existing
artifact destinations were resolved locally. No other skill or independent review was invoked.

### Completion Notes List

- Initial direct BMAD Build draft pass prepared the listing copy, declaration worksheet and tester guide. It performed no build, device action, Console mutation, submission or rollout.
- December 11 candidate pass recorded owner approval of the six build-25 screenshots, confirmed the hosted and compiled policy, and verified the offline guide. At that checkpoint, exact copy approval, notice reconciliation, inbox delivery, live release prerequisites and final acceptance were still open.

- December 11 readiness recheck synchronized the Story 8.7 branch with the merged ARM gates. Bundletool validated the exact signed build 25, the approved certificate and artifact identities matched, and the six approved phone images matched their recorded hashes and format. The scoped ARM pass was reproduced from saved evidence. The hosted policy again matched source. The declaration worksheet is for owner review. The offline guide is rehearsed for later authorized tester delivery.
- At the initial December 11 readiness recheck, exact copy approval was still open. Full listing artwork and any app-specific first-release requirements remained open. The existing contact and mail-app handoff were verified. Inbox receipt, applicable owner-reviewed declarations, notice-packet access for eligible testers and Play-side validation remained open. These checks remain distinct from local artifact and screenshot readiness.

- Later on December 11 the owner approved the exact revised name, short description and full description. The worksheet binds that approval to the immutable source revision and exact field-block digest. Live Internal testing still showed no releases, zero of three setup tasks, no tester list and a disabled opt-in link. All app bundles showed no rows. The privacy and contact evidence is reconciled, with actual inbox receipt still open. Story acceptance and sprint status remain in progress.
- On December 31, 2026 the owner reported that the support inbox was manually tested and works, resolving the manual inbox-delivery item as owner-reported evidence. The owner also reported upgrading the installed app to build 27 via Google Play with production pour records retained; the private Play Alpha receipt records code 27 available to selected testers. This supports Story 8.8's Play-delivered update preservation but does not close Story 8.7 AC2 or AC5. Owner-reviewed declarations remain unverified for app access, ads, content rating, target audience, data safety (Closed testing Alpha), government apps, financial features, health, app category and full listing assets. Story acceptance and sprint status remain in progress.

### File List

- `_bmad-output/initiative-forgetfuldrinker/tickets/epic-friends-beta-install-use-and-update-on-android/tickets/story-prepare-truthful-store-materials-and-simple-tester-guidance-plan.md`
- `_bmad-output/initiative-forgetfuldrinker/archive-v6/sprint-status.yaml`
- `_bmad-output/implementation-artifacts/story-8-7-google-play-materials.md`
- `_bmad-output/initiative-forgetfuldrinker/archive-v6/spec-8-7-store-and-tester-drafts.md`
- `_bmad-output/initiative-forgetfuldrinker/archive-v6/epic-8-context.md`
- `_bmad-output/backlog/story-bmad-store-candidate-reconciliation-plan.md`
- `_bmad-output/backlog/story-story87-internal-readiness-plan.md`
- `_bmad-output/backlog/story-story87-listing-approval-plan.md`


## Original story contract

As an invited friend,
I want clear app information, privacy details and setup instructions,
So that I know what the beta does and how to test it.

**Requirements:** BETA-FR1, BETA-FR4, BETA-FR5; BETA-NFR1, BETA-NFR2, BETA-NFR5.
**Dependencies:** 8.1, 8.2, 8.3; use final verified candidate behavior from 8.5–8.6 where applicable.

**Acceptance Criteria:**

- **Given** the actual candidate, **when** description and screenshots are prepared, **then** every feature claim matches that build, screenshots use synthetic records and the established branding, **and** absent features, device data or unsupported platform claims are excluded.
- **Given** the app's dependency and data-flow inventory, **when** privacy/Data safety, ads, app access, target-audience and content-rating answers are prepared, **then** they reflect actual app and OS-owned behavior, including alcohol-related content and user-initiated exports/shares, **and** the founder reviews any required factual/legal declarations before submission. Do not invent an age rating.
- **Given** a privacy-policy URL and support contact required by the selected track, **when** readiness is checked, **then** links are reachable, wording matches the app and the contact works, **and** a public informational privacy page is distinguished from public app distribution; any new public publishing destination is explicitly approved before publication.
- **Given** the private tester list, **when** the welcome instructions and checklist are prepared, **then** they cover the same Google account in Play and the opt-in page, installation/updates, basic save/recall/edit/delete, backup/restore, offline use and concise feedback steps, **and** explain retaining independent backup copies before updates or replacing a record, the beta's known limits and recovery expectations, and that sharing the link does not grant eligibility or authorize broader invitations.
- **Given** Internal testing, **when** Console tasks are assessed, **then** required items are separated from materials prepared for a later listing, **and** production-testing eligibility is not confused with authorization to expand this beta. Tester details remain outside Git.

## Prior builds

---
title: 'Story 8.7 store and tester drafts'
type: 'chore'
created: '2026-12-10'
status: 'done'
route: 'oneshot'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent">

## Intent

**Problem:** Story 8.7 has a verified privacy URL and support email in the unpublished Google Play draft. Listing copy, a factual declarations worksheet, and a short friends-beta guide still need drafting.

**Approach:** Prepare one documentation-only packet for the free, invite-only Android Internal testing track. Use the saved Play observations and the repository's privacy, journal, and UI evidence. Track exact release-build comparison, original synthetic screenshots, the guide walkthrough, support delivery, owner declarations, and final review as open wherever evidence is missing. Work from the existing story branch. Keep historical signed code 24 as earlier evidence. Only the final release-signed build selected for upload may supply listing screenshots. Preserve the current roster, founder journal, and holds on submissions, uploads, invitations, and distribution.

</frozen-after-approval>

## Implementation Notes

- Draft packet combines the three deliverables in one file and links the existing privacy and Play references. Earlier owner approval is recorded, but no exact approved text was retained in the reviewed records.
- The canonical story and sprint remain in progress while final-build and owner checks are open. Existing app and release controls are unchanged.

## Review Triage Log

- Medium, fixed. Added observed Console status and a track disposition for all eleven tasks, with unobserved enforcement explicit.
- Medium, fixed. Palate checks now cover sparse data and the source-defined full-view and supporting-entry thresholds.
- Medium, fixed. Removed the unsupported volume implication and named intensity selections.
- Medium, fixed. Marked owner approval of exact replacement copy and assets pending.
- Low, fixed. Added owner-controlled invitations and an additional-access route.
- Medium, fixed. Clarified update verification, cancellation, and recovery limits.
- Medium, fixed. Inventoried older interaction evidence by source class and excluded it by build. No final listing images or image-privacy pass claimed.
