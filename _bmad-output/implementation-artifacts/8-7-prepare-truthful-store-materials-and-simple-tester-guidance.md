# Story 8.7: Prepare truthful store materials and simple tester guidance

Status: ready-for-dev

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
  - [ ] Use existing tumbler/amber/memory-spark branding; describe implemented capture, recall/search, edit/delete, Palate and chosen backup/restore behavior only where supported.
  - [ ] Inventory retained synthetic-record captures with original provenance, redaction assessment and candidate-equivalence decision. Keep unavailable screenshot verification OPEN.
- [ ] Prepare factual declaration proposals and the actual Console task inventory (AC2, AC5).
  - [ ] Separate proposed values, source facts, observed Console requirements, unresolved decisions and founder submission checkpoints.
- [ ] Reconcile hosted privacy, approved contact, support fallback and their precise evidence limits (AC3).
- [ ] Prepare a short welcome/checklist matching the approved private roster and safe recovery behavior (AC4).
- [ ] Parent validates evidence, assigns remaining work, obtains required independent judgment and owns acceptance/lifecycle. Readiness alone completes no AC.

## Dev Notes

### Phase and write scope

This phase creates the story and private readiness artifacts only. It does not implement
the listing, guide, declarations, assets, product or website. Source baseline is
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
| AC1 / 8.7-INT-001 / E8-R10,R12 | Claim-by-claim comparison to the selected binary and actual UI; original synthetic captures, branding and provenance. A newer user-reported candidate receipt has not been recovered in bounded discovery. Candidate/screenshot verification is OPEN. |
| AC2 / 8.7-INT-002 / E8-R02,R07,R10 | Existing dependency inventory, privacy claim map, policy and actual candidate behavior underpin factual proposals. Exact-binary reconciliation and owner-reviewed declarations remain pending. No inferred age rating or legal clearance. |
| AC3 / 8.7-E2E-003 / E8-R02,R10 | Root recorded anonymous HTTPS privacy GET 200 on 11 December 2026. Approved CONTACT-1 matches private intake. Existing app-origin composer/cancellation evidence proves handoff only; inbox arrival remains unproven. Saved Console field values require a separate Desktop receipt. |
| AC4 / 8.7-INT-004 / E8-R01,R05,R10 | Journey walkthrough against current UI and private eligibility; retain the approved initial roster without copying identities into Git. Guide preparation and walkthrough remain pending. |
| AC5 / 8.7-INT-005 / E8-R01,R02,R10 | Latest owner intake reports the existing draft and incomplete setup. Record each live task as observed, required-now, later material or unknown; task visibility alone does not prove an Internal-track prerequisite. No submission or audience expansion. |

### Candidate and screenshot truth

Keep historical signed evidence, the older signed artifact, the 10 December debug-signed
notice inspection and the newer user-reported T3 build separate. The notice inspection
proves only its documented compiled content; it is not release signing or a newer-candidate
receipt. Story 8.6 closure does not transfer native, privacy, performance or update proof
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
Preserve the reported incomplete privacy/setup state until a new saved-value receipt exists.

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

- Readiness/spec prepared; material implementation and all acceptance evidence remain pending.
- Parent owns subsequent assignments, validation, lifecycle, publishing and worker closure.

### File List

- `_bmad-output/implementation-artifacts/8-7-prepare-truthful-store-materials-and-simple-tester-guidance.md`
- `_bmad-output/implementation-artifacts/sprint-status.yaml`
