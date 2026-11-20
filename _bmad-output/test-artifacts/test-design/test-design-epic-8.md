---
workflowStatus: 'completed'
totalSteps: 5
stepsCompleted: ['step-01-detect-mode', 'step-02-load-context', 'step-03-risk-and-testability', 'step-04-coverage-plan', 'step-05-generate-output']
lastStep: 'step-05-generate-output'
nextStep: ''
lastSaved: '2026-11-18'
workflowType: 'test-design'
runScope: 'epic-level'
runKey: 'epic-8'
epic: 8
status: 'draft'
inputDocuments:
  - 'AGENTS.md'
  - '_bmad/tea/config.yaml'
  - '_bmad-output/planning-artifacts/epics.md'
  - '_bmad-output/implementation-artifacts/8-1-establish-the-private-beta-account-and-audience-plan.md'
  - '_bmad-output/infra-artifacts/private-beta-8-1-account-audience-plan.md'
  - '_bmad-output/planning-artifacts/architecture/architecture-forgetfuldrinker-2026-08-02/ARCHITECTURE-SPINE.md'
  - '_bmad-output/planning-artifacts/prds/prd-forgetfuldrinker-2026-08-02/prd.md'
  - '_bmad-output/test-artifacts/perfetto-performance-20261116.md'
  - 'docs/catalog-performance-release-requirement.md'
---

# Test Design: Epic 8 — Friends Beta on Android

Date: 2026-11-18. Author: TEA strategy leaf. Shared epic strategy for BETA-NFR5; Create mode, `epic-8`. This is planned coverage, not executed tests, a story-delta brief, acceptance certification or release authorization.

## Executive Summary

The beta must reach exactly one privately approved tester through free Google Play Internal testing while preserving records and product privacy. The highest current uncertainties are final release identity and performance-evidence reconciliation. Both belong to later stories; they do not prevent Story 8.1's bounded preparation. No app, Expo project, upload, release or invitation has been created by this preparation.

The approved order is **8.1 → 8.2 → 8.3 → 8.4 → 8.5 → 8.6 → 8.7 → 8.8**. Deletion's separately owned reviewed merge is a prerequisite before the 8.3 candidate, not before 8.1. Preserve its worktree. iPhone, EAS iOS, TestFlight and Epic 9 remain deferred. There is no backend, app login, application telemetry, new monitoring framework, CI reactivation, paid action or public/audience expansion in this strategy.

## Sources and evidence baseline

- Source snapshot: `a073d95f485401dc5e80fafea81a8db6dba46d85`, branch `codex/8-1-private-beta-20261117`. Requirements: `epics.md` pinned at `e021adc2defb59487575929d21d51b2cdc2917a2`, lines 222–273 and 1472–1646; current Story 8.1 and infra plan supply later dated intake refinements. Historical PRD wording yields to those approved refinements: deletion and the open/custom flavor picker are not absent by definition, age ratings are not pre-certified, and OS launch branding is not an in-app gate.
- Root/HOST observations are relayed, not independently observed by this leaf. Private sources remain `/workspace/.git/private-beta-inputs/release-inputs.json` and parent-owned `/workspace/.git/implementation-loop-015/private-google-play-beta-20261117/orchestration-evidence.json` (`hostFormRelay`). This task does not open either private object; use current story/plan field pointers without copying identities, contacts, account IDs or legal/secret content.
- Play device verification is owner-confirmed, with absence of a web Home task as corroboration only. Account policy status reported no issues. Neither proves actual-app compliance. Package `com.forgetfuldrinker` returned “Package name available” at 2026-11-18T00:43:41.225659+00:00; it is neither reserved nor registered. Authorized new-app creation automatically registers the package under the supplied guide; verify the result once rather than duplicating registration.
- The unsubmitted Create app form has blank name, default `en-US`, unselected App/Game and Free/Paid, all three declarations unchecked, and no track selector. Proposed values are The Forgetful Drinker / `com.forgetfuldrinker` / `en-US` / App / Free. Internal testing is a later intended track, not configured distribution. Copy exact declaration wording and proposed answers from the infra plan at the root's action-time checkpoint; leave them unchecked until their distinct gates are satisfied.
- Expo intake at 2026-11-18T00:05:32.052159+00:00: intended owner the account identified by private field `expo.latestIntakeObservation.owner`, Free $0/month, 15 included Android builds, 0 used; two unrelated projects, none matching. No `expo.owner` or `extra.eas.projectId` in app config. Proposed matching slug is `forgetfuldrinker`; linkage remains pending. Recheck access, inventory, quota and cost at action time. EAS internal-distribution APKs are distinct from Google Play Internal testing and store AABs.
- One private Google tester account is approved. Non-Gmail is acceptable when it is the actual Google Play identity; no domain-based substitution. Contact inputs are authorized privately; presence does not prove routing, mailbox delivery or publication. Preserve the separate older developer-profile address.
- Retained Pixel evidence: first display **374.977 ms**; 512-entry scrolling P95 **9.333 / 8.988 / 9.393 ms**, deadline misses **0.164% / 0% / 0%**. All three passed their recorded criteria. Measured source `dd4b56845394c0eb5a082a72eb0d29886577640c`; instrumented ARM64 APK SHA-256 `0d18e0c2d8913398beeb81685eb682eacedcbc84461ee3428d0bdf7bf001efa1`. Preserve Markdown/JSON, trace identities and historical failed diagnostics. No reruns are required by this strategy. Fully interactive readiness, ordinary-store/instrumentation equivalence, RQ-4.1 receipt binding and final Play-generated APK reconciliation remain unresolved in 8.4.

## Not in Scope

| Exclusion | Reason / mitigation |
|---|---|
| Later-story implementation, app/config changes, executable tests/builds and external actions in this task | This leaf delivers shared risk design only; scenario owners below implement within their later assignments. |
| iPhone/Epic 9, public/open/paid distribution and audience expansion | Deferred or unauthorized; preserve Android free invite-only scope and require explicit founder instruction for expansion. |
| Backend/load infrastructure, telemetry, extra account credentials, CI reactivation and new performance collector | Offline mobile architecture and paused Actions remain binding; use existing local evidence/checks and root/HOST observations. |
| Taking over deletion or altering owner data | Independently reviewed deletion is a candidate dependency; only task-owned synthetic fixtures in authorized isolated environments. |

## Risk Assessment

Probability: 1 unlikely, 2 possible/partly unknown, 3 likely/high ambiguity. Impact: 1 minor, 2 degraded with workaround, 3 data/security/authority/release blocker. Score = P × I. Scores 6–8 require mitigation; 9 holds the affected release gate until resolved. Score 4 requires planned monitoring through evidence review, not app telemetry. These are design risks grounded in the cited input; no product failure or final NFR verdict is inferred. P0/P1 priorities below depend on impact and safe workarounds, not score alone. All mitigations are planned/open. Register totals: 12 risks; 11 score ≥6 (two 9, nine 6), one scores 4, none score 1–3. The high share reflects release authority/data-safety scope rather than a full product-feature inventory. TECH = integration/architecture; SEC = security/privacy; PERF = performance claims; DATA = record integrity; BUS = user impact; OPS = release operations.

| Risk ID | Category | Supported risk and source | P | I | Score | Mitigation / owner / due boundary |
|---|---|---|---|---|---|---|
| E8-R01 | SEC | Audience leaks or wrong Google identity grants unintended access; BETA-FR1/5, 8.8 AC2–3 require invited eligibility and exclusion. | 2 | 3 | 6 | Private one-account allowlist; root/HOST prove correct track/account and authorized non-invited rejection before 8.8 delivery. No extra account added for testing. |
| E8-R02 | OPS | Account status/absent task/available package is mistaken for verification, registration or unsupported declaration acceptance; 8.1 AC1–2 and plan's exact three declarations. | 2 | 3 | 6 | Keep dated provenance; root obtains supported factual policy/export answers and signing-terms acceptance separately from action approval; HOST verifies creation outcome before retry. Due before creation, refreshed before 8.8. |
| E8-R03 | OPS | Wrong Expo linkage or stale Free quota creates wrong artifacts or cost; 8.1 AC3, plan reports no matching project and two unrelated projects. | 2 | 3 | 6 | Root/HOST confirm exact owner/project and returned linkage; infrastructure owner rechecks entitlement before 8.3 build. No unrelated project or paid fallback. |
| E8-R04 | TECH | Unknown source → EAS → bundle → Play APK binding falsely reuses evidence; BETA-NFR3 and 8.3/8.8 identity checks. | 3 | 3 | 9 | Infrastructure owner freezes provenance tuple in 8.3; TEA reconciles dependencies in 8.4–8.6; root verifies Play identity in 8.8. Hold release for any missing link. |
| E8-R05 | DATA | Signing mismatch or reinstall loses encrypted records/key access; 8.3 AC2–3 and 8.5 AC3 explicitly require compatible in-place updates. | 2 | 3 | 6 | Separate upload and Play signing identities; compatible lower/higher-version synthetic baseline in 8.3/8.5; real Play update proof in 8.8. Never uninstall/clear owner data. |
| E8-R06 | DATA | Save/delete/draft/restore interruption corrupts or resurrects records; 8.5 AC1–2/6 and NFR-14 require validate-before-write, preservation and cleanup. | 2 | 3 | 6 | Reuse pure, real-SQLite and native SAF layers; assert before/after records, invalid/cancel/failure no replacement, committed-deletion snapshot semantics. 8.5 owns results and cleanup. |
| E8-R07 | SEC | Store binary weakens encryption, adds telemetry/login, or leaks notes/contacts through feedback/materials; BETA-NFR1, 8.2 AC1 and 8.5 AC4. | 2 | 3 | 6 | Binary/dependency/privacy checks plus non-vacuous SQLCipher reopen/encryption evidence; OS mail payload exclusions and synthetic captures. 8.2/8.3/8.5/8.7 before release. |
| E8-R08 | PERF | Saved first display or instrumented APK is relabeled as complete ordinary-store performance qualification; 8.4 AC1–5 and RQ-4.1 retain open obligations. | 3 | 3 | 9 | 8.4 preserves passing metrics, records exact equivalence/differences and resolves existing release validators/lineage without invented evidence or automatic recapture. |
| E8-R09 | BUS | Native accessibility/keyboard/offline paths fail despite component checks; 8.6 AC1–4 explicitly demand native spoken/geometry evidence. | 2 | 3 | 6 | 8.6 tests actual candidate with TalkBack, 130% text, reduced motion, offline, background/navigation; separate OS/provider prerequisites and carryovers. |
| E8-R10 | BUS | Feedback fails or materials misstate candidate, rating, offline backup or recovery; 8.2 AC2–3 and 8.7 AC1–5 require working fallback and literal truth. | 2 | 2 | 4 | 8.2 verifies OS handoff without sending; 8.7 validates approved contact/URLs, synthetic claims and founder-reviewed factual answers. No invented age rating. |
| E8-R11 | OPS | Paused CI, stale/zero-work receipts or dirty devices produce false completion or harm owner state; BETA-NFR2/4/5, 8.8 AC6 and root self-cleaning contract. | 2 | 3 | 6 | Local capped checks, exact evidence dependencies, independent parent-owned reviews, cleanup on every exit, final retirement. Parent owns frozen integration and release/merge decisions. |
| E8-R12 | TECH | Candidate omits separately owned deletion or later changes invalidate earlier evidence; 8.1 AC5 and 8.3 dependencies. | 2 | 3 | 6 | Root obtains deletion's reviewed merge/verification before 8.3 and snapshots final included features. Subsequent fixes trigger a new signed candidate and affected-only revalidation. |

## Mitigation Plans and Residual Risk

The register defines each strategy, owner and deadline; the coverage matrix supplies its proving check. For every high risk, collect the named evidence, disposition unknowns/defects, and close only with a candidate-linked passing result before its due boundary. Residual risk is currently unquantified because this is design, not execution. Even after mitigation, Play processing/cost changes and provider availability require fresh action-time observations; a planned control alone never lowers the score. No risk waiver is granted.

## NFR Planning

| Requirement / category | Measurable target or invariant | Risk Link | Planned evidence / owner |
|---|---|---|---|
| BETA-NFR1 / security and privacy | No app telemetry, auth wall, auto-send or backend; SQLCipher encrypted records reopen legitimately; backup remains owner-readable plain file and keys never exported. | E8-R07, E8-R09 | Candidate binary/dependency scans, SQLCipher probe, OS handoff and offline native results; 8.2/8.3/8.5/8.6/8.7. Store data-flow answers follow actual binary, not generic no-collection assumptions. |
| BETA-NFR2 / reliability | Expected records/IDs/values, draft and permitted preferences preserved across compatible update; invalid/canceled/failed restore leaves original record; zero unowned data mutation and verified cleanup on every exit. | E8-R05, E8-R06, E8-R11 | Synthetic baseline manifests and before/after contents, real-SQLite rollback tests, native SAF/update receipts and cleanup manifest; 8.5/8.6/8.8. |
| BETA-NFR3 / provenance | Complete consistent source/EAS/version/bundle/certificate/Play-install identity; unknown dependencies are not reusable evidence. | E8-R04, E8-R08 | Frozen record below; 8.3 produces, 8.4–8.6 consume, 8.8 completes Play links. |
| Performance / NFR-11 | Preserve 374.977 ms first display and all passing trials; session scroll thresholds P95 ≤16.667 ms and misses ≤1%. Existing startup release target is strictly <2,000 ms on an explicitly representative ARM target; first display does not establish interactive readiness. Palate <100 ms, capture <60 s, edit correction <15 s remain separate existing budgets where applicable. | E8-R08 | Retained Perfetto and exact supported reconciliation/validator receipts; 8.4. Separate first-display, interactive and representativeness claims; missing evidence is UNKNOWN. No blanket rerun, custom monitor or threshold waiver. |
| Accessibility / NFR-12 | Android targets ≥48×48 dp; 130% fonts; meaningful TalkBack order/labels and announcements; reduced motion; contrast ≥4.5:1 interactive and ≥3:1 muted hints; color not sole carrier. | E8-R09 | Existing token/component checks plus native spoken/geometry/journey receipts at frozen candidate; 8.6. iOS 44 pt is a retained design rule, not iOS qualification here. |
| BETA-NFR4/5 / maintainability and operations | Actions stay disabled; every approved AC and material risk has planned coverage, evidence and owner; actual counts and independent reviews required. | E8-R11 | Existing capped wrappers and parent-owned evidence trace/release assessment. No new code-coverage percentage, backend load SLO, login checks, Pact service, telemetry, Sentry or scheduled CI is introduced. |

Controllability is available through pure decisions, synthetic fixtures and real-SQLite seams. Native signing, SAF lifetime, Play delivery and spoken output need separate environments and cannot be replaced by mocks. Observability uses task-owned test assertions and existing receipts; ordinary store builds must not ship benchmark seed/observation hooks. Existing restore/drain implementation has specific recorded bounds; tests follow current production contracts rather than importing generic atomic-rename guarantees for Android SAF. Before any later durability/concurrency coding or ATDD, its owner must supply the approved state-transition table; this design creates no executable scaffold.

## Test Coverage Plan and Cross-Story Ownership

P0/P1/P2/P3 denote priority, not execution timing. All **39** rows are **PLANNED**, with no executed result in this task. Row IDs correspond to the approved story's ordered ACs; story-delta design may split them into atomic cases while retaining risk and AC links. P0 covers authority, privacy, data preservation and release blockers without safe workaround; P1 covers core preparation/usability with a bounded workaround. A one-person audience does not reduce security or data-safety priority. `INT` means local integration/static artifact or real-SQLite boundary, `COMP` means React Native component/render, `UNIT` means pure logic, and `E2E` means actual native/host-operated journey. Account/terms checks are owner-observed E2E evidence, not automated legal decisions. Each story owner delivers only its assigned rows.

| Scenario / AC | Priority | Test Level | Risk Link | Planned observable check / evidence owner |
|---|---|---|---|---|
| 8.1-E2E-001 / AC1 | P0 | E2E, HOST observation | E8-R02 | Dated setup/policy/package states distinguish owner-confirmed phone, absent Home task and availability from registration; root/HOST + 8.1. |
| 8.1-E2E-002 / AC2 | P0 | E2E, HOST checkpoint | E8-R01, E8-R02 | Exact name/package/language/App/Free proposal; no track selected on creation form; declarations remain pending their supported fact/terms/action gates; 8.1. |
| 8.1-E2E-003 / AC3 | P1 | E2E, HOST observation | E8-R03 | Correct Expo owner, no matching project, absent local linkage and dated Free entitlement recorded; no create/link/build or paid fallback; 8.1. |
| 8.1-INT-004 / AC4 | P0 | INT, private input schema | E8-R01, E8-R07 | Authorized one-account Google allowlist and support-use presence only, no contacts in tracked output or sends; planned later private assertions, current facts relayed; 8.1. |
| 8.1-INT-005 / AC5 | P0 | INT, dependency evidence | E8-R12 | Independently owned deletion merge/verification named before candidate; worktree untouched and not advertised absent; root/8.1. |
| 8.2-COMP-001 / AC1 | P0 | COMP + native E2E handoff | E8-R07, E8-R10 | OS mail compose addresses approved destination; payload excludes notes/price/backups; no auto-send/telemetry; 8.2, native integration proves intent only. |
| 8.2-COMP-002 / AC2 | P1 | COMP + native E2E handoff | E8-R10 | Cancel/unavailable handler preserves record and calm failure; fallback contact usable; no message sent without instruction; 8.2. |
| 8.2-INT-003 / AC3 | P0 | INT, copy/privacy checks | E8-R07, E8-R10 | Intentional public contact authorization and permitted storage are explicit; narrow existing checks prove config without weakening PII scans; 8.2. |
| 8.3-INT-001 / AC1 | P0 | INT, signed binary inspection | E8-R04, E8-R07, E8-R12 | Reviewed candidate includes prerequisite; correct package, optimized non-debuggable AAB, bundled JS, no benchmark/dev controls; infrastructure/8.3. |
| 8.3-INT-002 / AC2 | P0 | INT, build provenance | E8-R03, E8-R04, E8-R05 | Store distribution/profile; recorded app version; unique increasing version codes; lower/higher compatible test-install baseline and bundle-derived APK chain; 8.3. |
| 8.3-INT-003 / AC3 | P0 | INT + authorized native E2E | E8-R05, E8-R07 | Distinguish upload certificate and Play app-signing identity; private custody/recovery; signature mismatch holds install and requires preserving migration plan; 8.3. |
| 8.3-INT-004 / AC4 | P0 | INT, evidence manifest | E8-R04, E8-R11 | Complete source/settings/EAS/bundle/version/cert tuple and Play-generated-APK path; local security/privacy checks at candidate, Actions paused; 8.3. |
| 8.3-INT-005 / AC5 | P0 | INT, infrastructure validation | E8-R03, E8-R04, E8-R05 | Installed infrastructure module validates signing/access/provenance/cost/recovery/promotion; backend/cloud/telemetry items inapplicable with reasons; 8.3's separate worker. |
| 8.4-INT-001 / AC1 | P0 | INT, retained evidence reconciliation | E8-R08 | Preserve exact saved first-display and three scroll passes, source/APK and criteria; retain failed diagnostics distinctly; 8.4 TEA owner. |
| 8.4-INT-002 / AC2 | P0 | INT, dependency/equivalence comparison | E8-R04, E8-R08 | Compare relevant source/native/build/instrumentation inputs to store candidate; unknown/material differences block affected reuse; no automatic recapture; 8.4. |
| 8.4-INT-003 / AC3 | P0 | INT, existing release contract | E8-R08 | First display stays separate from interactive readiness; explicitly resolve separately required unmeasured claims with supported evidence; 8.4. |
| 8.4-UNIT-004 / AC4 | P0 | UNIT + INT, receipt validator | E8-R04, E8-R08 | Valid candidate receipt claims only supported scope; missing/malformed/exact-threshold/emulator/debug/stale candidate cases cannot authorize release; use existing wrappers if receipt handling changes; 8.4. |
| 8.4-INT-005 / AC5 | P0 | INT, machine/human agreement | E8-R08, E8-R11 | Reconcile RQ-4.1 and E7-A4/E2-A1/E3-A1 lineage with actual validator result; status-only edit never opens gate; 8.4. |
| 8.5-E2E-001 / AC1 | P0 | UNIT + real-store INT + native E2E | E8-R06, E8-R12 | Synthetic save/edit/approved delete/draft restart/Catalog/Palate yield expected committed truth; cancel/failure preserves state; 8.5. Lower layers own branch cases, device owns composition. |
| 8.5-E2E-002 / AC2 | P0 | real-store INT + native SAF E2E | E8-R06 | Valid backup/export/restore compares complete contents; canceled/malformed/failing restore replaces nothing; new snapshot reflects deletion, older exports unchanged; 8.5. |
| 8.5-E2E-003 / AC3 | P0 | native E2E, compatible pre-Play update | E8-R04, E8-R05 | Install higher candidate over lower baseline without uninstall; verify records, legitimate key access/preferences and APK/signature lineage; 8.5. This is not Play delivery proof. |
| 8.5-INT-004 / AC4 | P0 | native INT, SQLCipher/security probe | E8-R07 | Non-empty synthetic DB has encryption-at-rest evidence and legitimate reopen/read; migration success alone insufficient; secrets never printed; 8.5. |
| 8.5-INT-005 / AC5 | P0 | INT, evidence trace | E8-R04, E8-R06, E8-R11 | Every data-safety AC has authoritative non-zero candidate-linked result or named gap; fixes invalidate affected inputs and rebuild if required; 8.5 TEA owner. |
| 8.5-E2E-006 / AC6 | P0 | E2E, cleanup assertions | E8-R06, E8-R11 | On green/red/interruption remove synthetic state/temp files and verify restoration; founder installation/data/backups untouched; 8.5 runner owner. |
| 8.6-E2E-001 / AC1 | P0 | native E2E, offline | E8-R07, E8-R09 | With networking unavailable, capture/recall/search/edit/delete/Palate/local SAF work; separate provider/mail/store connectivity needs; 8.6. |
| 8.6-E2E-002 / AC2 | P0 | COMP + native E2E accessibility | E8-R09 | Actual TalkBack traversal/utterances, 130% fonts, reduced motion, Android target geometry and reachable core/recovery controls; component assertions alone insufficient; 8.6. |
| 8.6-E2E-003 / AC3 | P1 | native E2E, interruptions | E8-R06, E8-R09 | Keyboard/background/resume/navigation preserve values and accessible save; explicitly reconcile completed-story device carryovers rather than claiming prior native coverage; 8.6. |
| 8.6-E2E-004 / AC4 | P0 | E2E + evidence disposition | E8-R09, E8-R11 | Frozen candidate release blockers stop rollout; restore device settings/synthetic state and preserve owner data/permissions; 8.6. |
| 8.7-INT-001 / AC1 | P1 | INT, candidate/material comparison | E8-R10, E8-R12 | Each claim/screenshot matches actual features and branding; synthetic records only, no absent deletion/iOS claims or owner data; 8.7. |
| 8.7-INT-002 / AC2 | P0 | INT + owner factual checkpoint | E8-R02, E8-R07, E8-R10 | Actual binary/dependencies/data-flow inventory supports privacy/Data safety/ads/access/audience/alcohol-rating proposals; founder reviews facts/legal declarations, no assumed rating; 8.7. |
| 8.7-E2E-003 / AC3 | P0 | E2E, authorized public-link checks | E8-R02, E8-R10 | Required privacy/support URLs reachable and truthful; publishing a new informational page needs destination approval and is not app distribution; 8.7/root. |
| 8.7-INT-004 / AC4 | P1 | INT, tester journey walkthrough | E8-R01, E8-R05, E8-R10 | Instructions cover same Google account, install/update, save/recall/edit/delete, backup retention/restore, offline, limits, recovery and feedback; sharing link does not add eligibility; 8.7. |
| 8.7-INT-005 / AC5 | P1 | INT, live task/material inventory | E8-R01, E8-R02, E8-R10 | Separate mandatory Internal setup from later listing and production-testing eligibility; private contacts remain outside Git; root/HOST + 8.7. |
| 8.8-E2E-001 / AC1 | P0 | E2E, owner release checkpoint | E8-R01, E8-R02, E8-R04, E8-R11 | Present exact app/track/version/artifact/one-person audience and unresolved decisions; required evidence/reviews and applicable confirmations before upload/rollout; root/8.8. |
| 8.8-E2E-002 / AC2 | P0 | HOST E2E, authorized rollout | E8-R01, E8-R04 | Only private approved Google identity eligible; production/open inactive; processing/rejection named without delivered claim; 8.8. |
| 8.8-E2E-003 / AC3 | P0 | actual Play E2E | E8-R01, E8-R04 | Approved account opts in/installs; package/version/certificate/installer and core smoke match release; authorized non-invited identity cannot join/install private test; no unrelated account or audience expansion; 8.8. |
| 8.8-E2E-004 / AC4 | P0 | actual Play E2E update | E8-R04, E8-R05, E8-R06 | Known synthetic records survive subsequent approved higher-version Play delivery; both builds independently qualified; pre-Play proof insufficient; 8.8. |
| 8.8-INT-005 / AC5 | P0 | INT, operating handoff | E8-R01, E8-R05, E8-R10 | Owner receives opt-in/support/triage/halt/access-removal limits and higher-version recovery plan; no forced downgrade/deleted-record recovery promise; invitation only with instruction; 8.8. |
| 8.8-INT-006 / AC6 | P0 | INT + E2E cleanup verification | E8-R07, E8-R11 | Remove owned helpers/captures/temp credentials/installers/staging and scratch state on completion/interruption; retain necessary exact-path evidence; parent retires merged worktrees/branches; 8.8. |

Planned scope totals: **33 P0 + 6 P1 = 39 AC scenarios**, no P2/P3 deferral. Later atomic tests may outnumber these rows. Shared NFR trace: NFR1 → R07/R09 (8.2/8.3/8.5–8.7); NFR2 → R05/R06/R11 (8.3/8.5/8.6/8.8); NFR3 → R04/R08 (8.3–8.6/8.8); NFR4 → R11 (all stories and parent lifecycle); NFR5 → this strategy, later story deltas, evidence assessment and separate infrastructure validation. BETA-FR1–5 follow their approved story mappings; BETA-FR6 belongs exclusively to deferred Epic 9.

## Shared environments and fixtures

| Environment | Purpose and limitations | Owner / exit contract |
|---|---|---|
| Source-only devcontainer | Existing local privacy/security/config/release checks and document validation; no account or native result inferred. Unit/COMP/real-SQLite INT use existing capped unit/render/integration wrappers. SQLite harness alone is not SQLCipher native proof. | Each story; task-owned scratch under isolated paths removed on every exit; no dependency/tool installation for this strategy. |
| Project-owned Android AVD | Native composition/SAF/offline/geometry where suitable; `Pixel_9_Pro_XL_015` dynamically resolved through contract socket, serial explicit and ownership re-proved before mutations; never shared ADB lifecycle. Emulator evidence is not representative ARM release qualification or Play hardware proof. | Future authorized runner; root's device cleanup helper restores app/Metro baseline on every exit; failed restoration is named RED. No device action occurs here. |
| Explicitly authorized isolated ARM Android target | Release install/signing/SQLCipher/real native behavior and compatible baseline→candidate update. Store package identity is kept; use an isolated authorized installation/environment rather than changing the package and claiming equivalence. | Future owner selects safe target/data plan; no automatic founder phone clear/uninstall/reset. If preserving existing owner installation cannot be proved, hold mutation and allocate suitable isolation. |
| Root/HOST account session | Dated Play/Expo observations, exact declaration checkpoint, authorized later create/link/track/upload/opt-in and signed Play-install observation. No container browser/auth/credential access. | Root/HOST retain private identity and evidence; action-time approvals scoped to exact action, no invitations/messages/extra accounts by inference; session cleanup explicitly verified. |
| Actual Play-delivered target | Invited account install and later higher-version update plus an explicitly authorized non-invited exclusion observation. Installed splits/cert/version/installer evidence must match the approved bundle. | 8.8/root; currently no authorized non-invited test identity or live Play release exists. That is a named prerequisite, not permission to use an unrelated account. |

Synthetic fixture families (future task-owned data only):

- **F0:** empty install for first-use/no-login/offline checks; exact clean baseline manifest, no owner records.
- **F1:** deterministic small corpus spanning 0, 1–2, 3–9 and 10+ Palate states; stable IDs/UTC dates; all verdicts; sparse/full values; `null` vs 0 vs midpoint intensity; known, retired and custom flavors; synthetic multiline notes/price markers prove payload exclusions. Never copy private notes.
- **F2:** valid plain-file snapshot of F1 plus malformed JSON/version/count/duplicate-ID/invalid-row variants; record-owned metadata and device-local preference expectations tracked separately. A planted invalid backup lives only in a task-owned folder; original backup repositories remain untouched.
- **F3:** compatible signed lower-version baseline with known F1 records, draft and preferences; higher candidate version code and separately recorded signing/provenance. Later Play baseline→Play higher build is its own F3 journey, not a relabeled sideload result.
- **F4:** existing 512-entry performance corpus/retained trace record for evidence census. Do not recapture saved trials or ship benchmark seeding hooks in store binary; performance evidence is reused only within documented equivalence.

Every future fixture run records created IDs/files/install/settings changes and its cleanup destination before mutation. Verify both domain contents and retained settings/key access, not just counts or success banners. Fault injection and restore/update interleavings require the approved transition table first. Cleanup covers success, failure and interruption through owned resource destruction or verified restoration; retain a named failure when restoration cannot complete. Do not create extra recovery copies until existing backup coverage is checked. Preserve required final evidence while deleting task-created temporary snapshots/captures, and keep private proof outside Git.

## Candidate and release-evidence identity freeze

Story 8.3 supplies a versioned manifest; 8.4–8.6 reference its immutable identity rather than a floating branch name. It must bind:

1. Exact committed source SHA plus relevant source/native/config/lock/build input hashes, actual resolved EAS settings/profile/environment and absence of benchmark hooks. Do not include secrets or private account IDs in tracked records.
2. Verified intended Expo owner/project association and EAS build identity; app/package, app version, Android version code, runtime identity, store distribution and optimized non-debuggable bundled-JS properties. Store the actual returned project ID privately where needed; never invent one.
3. Signed `.aab` SHA-256 and exact retained path, upload-certificate fingerprint separately from the Play App Signing certificate identity, authorized custody/recovery evidence references and compatible baseline/higher-build lineage.
4. Pre-Play bundle-derived APK/split generation/tool settings and install signing identities for each update artifact. Derived test-install signing does not establish Play App Signing equality.
5. Actual Play track/release/version and delivered APK/split fingerprints/digests or supported provenance mapping, installed package/version/signature, installer source and authorized target/environment identity. Play transforms AABs into APKs; an AAB hash is not expected to equal an APK hash. Record the relationship, not a false byte-equality check.
6. Each evidence receipt's command (when run), source/input scope, environment/ABI/device/build identity, authoritative counters, outcome, timestamps, artifact paths/hashes and cleanup result. Bind actual Play smoke/update observations to the same approved release and independently qualified subsequent higher build.

Required links may be pending until their owning story; a null value is an explicit gap, never a wildcard. Story 8.4 owns a claim-by-claim bridge from retained benchmark source/APK/instrumentation to ordinary store inputs and Play output, including fully interactive and representative-target obligations. Unknown or changed relevant inputs invalidate affected claims; unrelated doc changes alone do not trigger a full performance recapture. Later candidate-changing fixes create new signed artifacts as necessary, preserve the old records and revalidate only dependency-affected evidence. Manual upload obeys the same gates as automated submission.

## Execution Strategy

- **PR/local lane:** run cheap scoped structure/size/privacy/config checks early; changed pure, component and SQLite behavior uses `scripts/dev/test-unit.sh` (render via `--render`, targeted package filter). Parent runs `scripts/dev/test-integration.sh` **once on the frozen candidate**, with positive authoritative counts. Historical integration output is unbound and is not a reusable pass. Independent reviews, evidence aggregation and disposition remain parent-owned.
- **Nightly lane:** dormant while Actions are paused. No schedule or hosted job is created. Required native/offline/accessibility work instead runs once on the story's frozen candidate through the authorized capped E2E wrapper/owned runner at its planned gate; observations remain bounded and self-cleaning.
- **Weekly/release lane:** no calendar-triggered performance reruns. Reconcile retained Pixel evidence; execute only still-required, authorized candidate/Play validation at the release boundary or after relevant input changes. Public policies/terms/tasks are rechecked through root/HOST at action time, not inferred from this dated strategy.
### Entry Criteria

- **Entry:** scoped owner/route/source valid; exact identity and environments available for the check; deletion prerequisite satisfied before 8.3 candidate; approved transition table before concurrency/durability coding or ATDD; synthetic baseline and cleanup plan known. Missing access/identity/target is a named gap, not skip-green.
### Exit Criteria and Quality Gates

- **Exit:** all P0 and P1 approved-AC obligations have non-vacuous passing evidence or remain explicitly blocked; target 100% for both priorities (stronger than the skill's generic ≥95% P1 floor). Plan maps 39/39 ACs and 12/12 risks; actual executed coverage is **not established**. No numeric code-coverage claim or new blanket percentage gate is created for a documentation strategy.
- All ≥6 risks need documented effective mitigation before release; 9-score unresolved identity/equivalence obligations hold the affected release decision. Founder policy/terms/export gates, existing privacy/security/release validators, unresolved blocking defects and cleanup failures cannot be waived by this design. No final NFR PASS/CONCERNS/FAIL is assessed here; later TEA evidence assessment owns that conclusion.

## Resource Estimates

Planning effort ranges across later Epic 8 verification, **not authorized spend or elapsed commitments**: P0 ~40–64 person-hours, P1 ~8–16, P2/P3 0 currently planned, total ~48–80. Roughly 6–10 engineering test-days (~1–2 working weeks for one verifier) including fixture/environment setup when owner inputs are ready; external processing and owner decisions are unbounded separately. Reuse existing suites/fixtures before adding coverage. Extra matrix/device scope or new required evidence needs its story owner's bounded assignment, not silent expansion.

## Host-only and action-time gates

- Root/HOST refresh account/device/package tasks, inventory and form values; absence of a task only corroborates the specific owner-confirmed fact. Creation is a durable app/package registration side effect. On ambiguous submission, inspect actual existing state before retry; never create duplicates or substitute another package.
- The infra plan is the exact declaration source: **Confirm app meets the Developer Program Policies**, **Accept the Play App Signing Terms of Service**, **Accept US export laws**. Policy compliance needs supported actual-app facts, signing terms need founder acceptance, and export certification needs the founder's supported factual/legal determination including encryption. None follows from a verified account, free/offline app or SQLCipher. Leave all unchecked until resolved; accepting signing terms is not signing-key enrollment. Present exact live wording/answers/consequences and obtain applicable action-time approval before submission.
- Matching Expo project creation/linking requires exact owner/project decision after confirming no matching project; unrelated projects remain untouched. Recheck free capacity before build; no billed fallback, subscription change, persistent service credential or shared credential bridge is authorized.
- Track setup, upload, rollout, factual store declarations, new public privacy destination and tester/contact publication each follow their applicable exact action boundary. Only one approved private Google identity is eligible; support authorization does not authorize changing the older developer profile. Invitations or messages require explicit instruction. Current preparation performs none of these actions.

## Assumptions, Dependencies and Bounded Handoff

Assumptions: dated HOST facts remain historical until refreshed; no matching Expo project or Play app is assumed created; an isolated safe target and authorized exclusion identity can be made available later. None is a present capability claim. If unavailable, hold only affected external/native validation, retain independent preparation, and have the named owner resolve the missing prerequisite. No unsupported numeric threshold is guessed: interactive/candidate equivalence evidence is UNKNOWN, while the existing numeric targets remain unchanged.

| Gap | Next accountable owner / earliest affected boundary |
|---|---|
| Package available only; phone confirmation relayed; declarations unchecked; no Play app or track configured; HOST visual cleanup confirmation pending in current plan | Root/HOST refresh evidence and complete factual/terms/action gates after independent preparation/reviews; before authorized creation or distribution. |
| No matching Expo project/local linkage; quota dated; no signing/store build | Root/HOST exact project decision and later infrastructure validation in 8.3. |
| Feedback route and external support delivery not yet proved | 8.2 proves handoff/config/fallback; no automatic mail send. |
| Separately owned deletion not yet a reviewed/verified candidate dependency | Existing deletion owner/root, before 8.3. No edit to its worktree. |
| Final source/EAS/version/bundle/cert/Play identity unresolved; representative/interactive and instrumentation equivalence unresolved | 8.3 identity, 8.4 reconciliation; existing release gates remain closed for unresolved claims. Pixel results remain passing. |
| No fresh candidate native/update/SQLCipher/offline/accessibility/Play results; non-invited account observation not authorized/available | 8.5–8.6, then 8.8 under explicit safe environment and account scope; no execution or additional tester assumed here. |
| Frozen-candidate integration and independent reviews outstanding | Parent runs capped integration once and owns independent reviews/acceptance; no old log search/reuse or acceptance claim by this leaf. |

## Interworking & Regression

| Surface | Existing coverage / remaining boundary |
|---|---|
| Release/source configuration | `scripts/tests/test-release-gate.sh`, cold-start/catalog gates and dormant workflow definitions; static machinery is not actual release qualification. Parent uses capped integration at frozen candidate. |
| Save/update/migrations | Existing `entry-update-real-save.atdd.test.ts`, `entry-update-sqlite.atdd.test.ts`, migration chain/bookkeeping/rollback suites; native signed update and SQLCipher proof still required in 8.5. |
| Backup/restore | Existing `queue.test.ts`, `atomicity.test.ts`, `ownership.test.ts`, `restore-sqlite.journeys.test.ts`, `restore-flow.drain.test.ts`, `platform.android.render.test.tsx` under `apps/mobile/src/services/backup/`; branch correctness is lower-level evidence, SAF/provider and cleanup are device evidence. |
| Accessibility/offline/feedback | Reuse current render/copy/privacy checks at affected surfaces; native utterances/geometry/OS handoff are not proven by those suites. No flakiness history was inspected and none is asserted. |

## Approval and Follow-on Workflows

Strategy status is **Draft for parent acceptance**, not founder approval or final NFR assessment. Parent owns independent review and later story-delta dispatch. ATDD/automation and later TEA evidence/readiness assessment are separate explicit assignments; none runs automatically. No new review meeting, agent, workflow, schedule or authority is created here.

## Appendix: Knowledge and References

Single skill: installed `bmad-testarch-test-design`, `test-design-template.md` and applicable epic checklist. Principle/selection scopes used from `risk-governance.md`, `probability-impact.md`, `test-levels-framework.md`, `test-priorities-matrix.md`, `nfr-criteria.md`, and config-selected `playwright-cli.md`. Generic web/Pact/backend/auth/telemetry examples are inapplicable to this scope; no browser exploration, utility installation, subagent or system-level handoff document is required. Consolidated risk/coverage tables retain template fields without duplicating rows by priority.

Related sources: [approved beta requirements](../../planning-artifacts/epics.md#friends-beta-release-requirements--2026-11-16), [current Story 8.1](../../implementation-artifacts/8-1-establish-the-private-beta-account-and-audience-plan.md), [infra plan with exact declarations](../../infra-artifacts/private-beta-8-1-account-audience-plan.md), [architecture spine](../../planning-artifacts/architecture/architecture-forgetfuldrinker-2026-08-02/ARCHITECTURE-SPINE.md), [PRD NFRs](../../planning-artifacts/prds/prd-forgetfuldrinker-2026-08-02/prd.md#non-functional-requirements), [saved Pixel results](../perfetto-performance-20261116.md), [RQ-4.1](../../../docs/catalog-performance-release-requirement.md). Public form-reference links in the supplied plan were not fetched or reinterpreted; action-time changes go through root/HOST.

## Verification and DOX

This task only writes this strategy and `../test-design-progress-epic-8.md`. Document validation checks scoped paths, YAML/frontmatter, 39 AC mappings, risk references, counts and whitespace. No app tests, unit/device/performance reruns, executable scaffolds, account actions or independent review are performed. The parent-supplied 152-test native loop qualification is reused only for its stated unchanged scope; it is not a fresh execution or product/release pass.

DOX pass: root `AGENTS.md` owns both output paths; no intervening child AGENTS exists. Root and Child DOX Index intentionally remain unchanged: this artifact applies the existing beta/testing/identity/authority contracts within the established test-design folder and adds no new repository ownership, workflow control or durable user preference.

## Privacy repair provenance

Expo account identities remain private: `expo.latestIntakeObservation.owner` refers to the intended account in `/workspace/.git/private-beta-inputs/release-inputs.json`; combine that private field with the public proposed slug only at the authorized owner checkpoint. No account-qualified project identifier is published here.

Source IDs and dependency hashes below identify sanitized counterparts of the original dated preparation. Original workflow, scope and unchanged-input statements describe those original executions; this six-document privacy correction does not rerun or recreate them. Original receipts and explicit old-to-new commit/tree/file-hash mappings remain privately bound in `/workspace/.git/implementation-loop-015/private-google-play-beta-20261117/privacy-repair-map.json`. Independent source-and-outgoing-history revalidation and the parent's frozen-candidate integration remain required. No story status, task/AC completion, factual certification, external action or release approval follows from this repair.
