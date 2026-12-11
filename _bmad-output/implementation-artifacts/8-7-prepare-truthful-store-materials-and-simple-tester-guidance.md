# Story 8.7: Prepare truthful store materials and simple tester guidance

Status: in-progress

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
- [ ] Prepare the adult offline tasting-journal listing and a claim-to-source/candidate matrix (AC1).
  - [x] Draft the adult-journal text, map supported source claims and plan use of the established branding. Final-binary comparison is open.
  - [x] Inventory retained historical capture sets privately, record available provenance and redaction limits, and exclude them from final listing use. Final screenshot capture and review remain open.
- [x] Draft source-backed declaration proposals and record each Console task, its observed status and its Internal-track disposition (AC2, AC5). Final verification and approvals remain open.
  - [x] Separate proposed values, source facts, observed Console requirements, unresolved decisions and founder submission checkpoints.
- [ ] Reconcile hosted privacy, approved contact, support fallback and their precise evidence limits (AC3).
- [x] Draft a short welcome/checklist for the approved private roster with safe recovery behavior (AC4). Final-build walkthrough remains open.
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

The prior readiness phase created the story and initial evidence. The owner then approved direct BMAD Build and independent review for this story only. Draft documents are in [Google Play materials](story-8-7-google-play-materials.md). Source baseline for readiness was
`c7befef16ad54975c0627faa2d4563c304b97c8f`. Parent may subsequently assign the
materials and guide as bounded documentation work under existing root ownership.
No library, schema, runtime, dependency, workflow, loop, skill or control change is needed.

HOLD uploads, invitations, releases, declaration submissions/attestations and all device
activity, including Pixel. Story 8.8 delivery, production eligibility, broader Play policy
analysis, public/open distribution and iPhone/TestFlight are excluded. Do not convert
the published informational website into app-distribution authority.

### Five-AC evidence and readiness map

| AC / strategy row / risk | Required implementation evidence and current boundary |
|---|---|
| AC1 / 8.7-INT-001 / E8-R10,R12 | Claim-by-claim comparison to the selected binary and actual UI; original synthetic captures, branding and provenance. The earlier upload-key-signed code 24 was verified as historical Story 8.6 evidence. Selection and verification of the final candidate and screenshots remain open. |
| AC2 / 8.7-INT-002 / E8-R02,R07,R10 | Existing dependency inventory, privacy claim map, policy and actual candidate behavior underpin factual proposals. Exact-binary reconciliation and owner-reviewed declarations remain pending. No inferred age rating or legal clearance. |
| AC3 / 8.7-E2E-003 / E8-R02,R10 | Anonymous HTTPS policy reachability and the saved Console policy URL and approved CONTACT-1 email are verified. Existing composer/cancellation evidence proves handoff. Inbox arrival and exact binary parity remain open. |
| AC4 / 8.7-INT-004 / E8-R01,R05,R10 | Journey walkthrough against current UI and private eligibility; retain the approved initial roster without copying identities into Git. Guide drafted. Candidate walkthrough remains open. |
| AC5 / 8.7-INT-005 / E8-R01,R02,R10 | Verified Console readback reports the existing draft and 1 of 11 setup tasks complete. Category remains unselected. Record each live task as observed, required-now, later material or unknown; task visibility alone does not prove an Internal-track prerequisite. No submission or audience expansion. |

### Candidate and screenshot truth

The T3 Story 8.6 code-24 bundle and December 10 notice inspection are distinct. The upload-key-signed code-24 artifact predates the current notices screen. The debug-signed inspection verifies the compiled notice on that artifact. Neither establishes the final candidate. Story 8.6 closure does not transfer native, privacy, performance or update proof
to changed source/binary inputs. Preserve original evidence attribution and open gates.

Recover exact source/tree, artifact digest, signing/build provenance and relevant input
equivalence privately before marking a claim candidate-verified. A source-only claim may
be drafted with its limitation; it must not be labeled exact-candidate verified.
No fresh build, remote build search, raw T3-state access or device capture is authorized here.

Only retained synthetic-record captures with exact original provenance and assessed
equivalence can be proposed as candidate screenshots. A designed storyboard/mockup is
never an actual candidate screenshot. If captures or newer candidate proof are missing,
leave that obligation OPEN; do not substitute generated UI or founder-device content.

### Privacy, contact and Console fields

The existing Play draft is `com.forgetfuldrinker`; do not create another app.
Privacy URL: `https://stirlinggoetz.github.io/theforgetfuldrinker/privacy/`.
Use CONTACT-1 from the canonical approved policy/contact fixture for public support,
listing contact and feedback; do not copy the address into a new scanner-exempt path.
Keep all tester identities, build identifiers and raw receipts in private evidence.

Root's saved observation establishes anonymous HTTPS reachability, without redirects,
outside the network sandbox; sandbox DNS failure and the inaccessible web reader were
environment limits. Reuse that observation without another fetch. App/Markdown/website
policy parity has existing source evidence; exact newer-binary parity remains separate.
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

- `_bmad-output/planning-artifacts/epics.md`, Story 8.7 and Epic 8 dependency order.
- `_bmad-output/test-artifacts/test-design/test-design-epic-8.md`, 8.7 rows 124–128.
- Story 8.2 canonical done record: contact authorization and composer/cancellation limits.
- Story 8.6 canonical done record: original candidate/native evidence and reuse limits.
- `docs/privacy-policy.md` and `docs/privacy-claims.md`: actual data flows and P01–P14 boundaries.
- `docs/third-party-license-artifact-inspection-20261210.md`: debug-signed inspection-only boundary.
- Root `AGENTS.md`: branding, private beta, privacy/feedback, public website and publication hygiene.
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

- Direct BMAD Build prepared the listing copy, declaration worksheet and tester guide. Exact candidate, original screenshots, inbox check, owner decisions, walkthrough and final acceptance remain open.
- No app build, device action, Console mutation, submission or rollout was performed during draft preparation.

### File List

- `_bmad-output/implementation-artifacts/8-7-prepare-truthful-store-materials-and-simple-tester-guidance.md`
- `_bmad-output/implementation-artifacts/sprint-status.yaml`
- `_bmad-output/implementation-artifacts/story-8-7-google-play-materials.md`
- `_bmad-output/implementation-artifacts/spec-8-7-store-and-tester-drafts.md`
- `_bmad-output/implementation-artifacts/epic-8-context.md`
