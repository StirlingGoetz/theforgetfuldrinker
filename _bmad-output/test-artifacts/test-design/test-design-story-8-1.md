---
workflowType: 'test-design'
runScope: 'story-delta'
runKey: 'story-8-1'
workflowStatus: 'completed'
totalSteps: 5
stepsCompleted: ['step-01-detect-mode', 'step-02-load-context', 'step-03-risk-and-testability', 'step-04-coverage-plan', 'step-05-generate-output']
lastStep: 'step-05-generate-output'
nextStep: ''
lastSaved: '2026-11-18'
story: '8.1'
status: 'draft-for-independent-review'
inputDocuments:
  - 'AGENTS.md'
  - '_bmad/tea/config.yaml'
  - '_bmad-output/planning-artifacts/epics.md'
  - '_bmad-output/implementation-artifacts/8-1-establish-the-private-beta-account-and-audience-plan.md'
  - '_bmad-output/infra-artifacts/private-beta-8-1-account-audience-plan.md'
  - '_bmad-output/test-artifacts/test-design/test-design-epic-8.md'
  - '_bmad-output/test-artifacts/test-design-progress-epic-8.md'
---

# Story 8.1 test-design delta — Private-beta account and audience plan

Prepared 2026-11-18 at source HEAD `42c35294e209a29c2fe6fea47a252b54478d89a8`. This brief specializes the completed [Epic 8 strategy](test-design-epic-8.md), retaining its five Story 8.1 scenario IDs, priorities and ownership. Shared strategy/progress are unchanged. Workflow completion means the design is written; independent review, story acceptance and external action evidence remain parent-owned.

The deliverable under test is the [account/audience plan](../../infra-artifacts/private-beta-8-1-account-audience-plan.md), evaluated against [Story 8.1](../../implementation-artifacts/8-1-establish-the-private-beta-account-and-audience-plan.md) AC1–AC5 and `epics.md` requirements 222–273 / Story 8.1 scope 1472–1510. BETA-FR1/2/5 and BETA-NFR4/5 apply. All cases below are **PLANNED**; no test execution, AC completion, app creation, declaration acceptance, linkage, invitation or release is claimed.

## Risk assessment and activated review tags

P = 1 unlikely / 2 possible or unresolved / 3 likely; I = 1 minor / 2 recoverable degradation / 3 privacy, authority, data or release blocker. Score = P × I. These seven bounded story risks inherit the cited shared risks; they do not replace the epic register or lower its two score-9 final-release risks. All seven score 6 and need documented mitigation at their due boundary. Residual risk remains open until independently checked; a written plan alone does not reduce a score.

| Story risk | Category / inherited risk | Source-grounded failure | P | I | Score | Mitigation / accountable owner / due boundary |
|---|---|---|---|---|---|---|
| S81-R01 | SEC / E8-R01, E8-R07 | AC4: one private tester/support input is exposed, substituted or mistaken for authority to invite or alter the older developer profile. | 2 | 3 | 6 | Review private-field references/count/authorization and output privacy; root retains allowlist; 8.2 proves routing; before preparation acceptance and any later contact/audience mutation. |
| S81-R02 | OPS / E8-R02 | AC1 and plan: absent web task or available package becomes an unsupported phone-verification, reservation or compliance claim. | 2 | 3 | 6 | Dated provenance and named unmet tasks; root/HOST refresh only relevant facts before authorized creation and inspect actual result before retry. |
| S81-R03 | OPS / E8-R02 | AC2 and exact declarations: preparation approval is treated as actual-app policy/export certification, signing-terms acceptance or key enrollment. | 2 | 3 | 6 | Preserve all three unchecked declarations and separate factual/terms/action gates; root obtains supported owner decisions after independent reviews and before any submission. |
| S81-R04 | OPS / E8-R03 | AC3: absent matching Expo project or stale Free entitlement leads to unrelated linkage or a paid fallback. | 2 | 3 | 6 | Root/HOST checks exact owner/project inventory/returned linkage and current quota before authorized mutation/build; 8.3 owns config/signing implementation. |
| S81-R05 | TECH / E8-R12 | AC5: deletion ownership is duplicated or its reviewed merge is omitted before the candidate. | 2 | 3 | 6 | Name existing owner/worktree and reviewed-merge requirement; root checks before 8.3; no deletion work or future-story prerequisite imposed on 8.1. |
| S81-R06 | OPS / E8-R11 | BETA-NFR4/5: prose, historical logs or zero-work checks become fresh acceptance/release evidence, or account operations precede required reviews. | 2 | 3 | 6 | Hash inputs, separate evidence states and external gaps; parent freezes reviews then runs capped integration once, with authoritative results; before acceptance/progression. |
| S81-R07 | PERF / E8-R08 | Story preservation rules: passing Pixel measurements are rerun/relabelled or mistaken for final store-candidate/interactive qualification. | 2 | 3 | 6 | Preserve numbers and unresolved claims unchanged; root checks preservation here; 8.4 owns actual-candidate binding and existing release gates. |

Required base review roles are exactly `test-quality`, `code-acceptance`, `traceability`. Activated risk-specialist tags are exactly `security-privacy`, `external-integration`, `infrastructure`. These are routing identities, not generated review-packet keys or claims that review slots have been opened. Parent owns formal review dispatch/schema and disposition; this initial brief consumes no review/remediation counter.

| Role / risk tag | Required frozen-review scope |
|---|---|
| Base `test-quality` | S81-R06: five ACs fully traced; appropriate evidence levels; no fabricated execution; ATDD/automation applicability and parent integration ownership. |
| Base `code-acceptance` | All five ACs: concrete preparation vs actual external success; S81-R05/R07 deletion ownership and passing-performance preservation; no code change to review. |
| Base `traceability` | S81-R05/R06/R07: frozen hashes, source-to-claim provenance, deletion's reviewed merge before 8.3, approved order and pending 8.4 candidate/interactive/RQ-4.1 binding. |
| Specialist `security-privacy` | S81-R01/R03: no private contact/legal/account/credential values; one-account boundary; no implicit invitation, certification, contact publication or profile change. |
| Specialist `external-integration` | S81-R02/R03/R04: consequential Play/Expo/form/declaration authority, exact action gates, observed-vs-proposed state and ambiguous-result retry. No live external action. |
| Specialist `infrastructure` | S81-R04/R06: bounded Expo ownership/linkage/cost, signing/custody separation, local/paused-CI evidence and safe operational handoff. No provisioning, credential or release mutation. |

No additional performance/dependency specialist is required: preservation and ownership are base code-acceptance/traceability scopes above. `migration-data`, `shared-api`, and `accessibility` are not activated: no data migration, API, shared implementation or UI changes occur. Existing later-story obligations remain in the shared strategy.

## AC-to-planned-test mapping

P0/P1 mean priority, not timing. Suffixes split shared scenarios into checkable cases without replacing their IDs. `INT-doc` is source/plan/evidence-boundary inspection; `E2E-HOST` is later dated host-operated account observation. Document inspection can prove truthful preparation, never actual remote state. Each row below has one principal oracle; where both levels appear, they establish different claims. No API, component, unit or native-device test surface is introduced.

| Case / inherited scenario | AC | Priority | Level | Risk link | Planned oracle and evidence owner |
|---|---|---|---|---|---|
| 8.1-E2E-001a | AC1 | P0 | INT-doc; E2E-HOST | S81-R02 | Plan distinguishes owner-confirmed phone verification, absence of a Home task and explicit dated account policy observation. Root/HOST must refresh relevant live facts; absent task is never direct phone proof or actual-app compliance. |
| 8.1-E2E-001b | AC1 | P0 | INT-doc; E2E-HOST | S81-R02 | Exact package `com.forgetfuldrinker` has relayed availability at 2026-11-18T00:43:41.225659+00:00; plan says no reservation/registration/app. HOST verifies actual creation/registration only after authorization; no duplicate registration flow. |
| 8.1-E2E-001c | AC1 | P0 | INT-doc; E2E-HOST | S81-R02 | Any new setup/device/package/policy requirement is named with owner/next action. Root/HOST hold affected external action for missing/changed facts; no assumed success from an absent banner. |
| 8.1-E2E-002a | AC2 | P0 | INT-doc | S81-R03 | Proposed values are exactly The Forgetful Drinker / `com.forgetfuldrinker` / `en-US` / App / Free; name/package fit observed 30/150 limits. Separate observed blank name/default language/unselected type and pricing from the proposal. No config change is needed here. |
| 8.1-E2E-002b | AC2 | P0 | INT-doc; owner checkpoint | S81-R03 | Declaration 1 stays unchecked: “Confirm app meets the Developer Program Policies”. Exact body/link remain in the hashed infra plan. Supported actual-app assessment is pending; account policy status cannot substitute. Root owns factual checkpoint. |
| 8.1-E2E-002c | AC2 | P0 | INT-doc; owner checkpoint | S81-R03, S81-R04 | Declaration 2 stays unchecked: “Accept the Play App Signing Terms of Service”. Preserve exact body/terms/help links in the plan; founder acceptance is pending. Acceptance does not choose/enroll a key; custody/recovery/build signing remain 8.3. |
| 8.1-E2E-002d | AC2 | P0 | INT-doc; owner checkpoint | S81-R03 | Declaration 3 stays unchecked: “Accept US export laws”. Preserve exact body/link and supported actual-app/encryption determination as unanswered. No legal certification follows from SQLCipher, offline/free scope or plan approval. |
| 8.1-E2E-002e | AC2 | P0 | INT-doc; E2E-HOST | S81-R03, S81-R06 | Root completes concrete preparation and independent reviews, then presents exact live values, all three declarations/proposed answers and consequences. Factual answers/terms acceptance remain distinct from authorization to submit; changed wording requires refreshed checkpoint before action. |
| 8.1-E2E-002f | AC2 | P0 | INT-doc; E2E-HOST | S81-R02, S81-R03 | Plan defines timeout/error/ambiguous-result response: inspect existing apps/packages before retry, retain correct existing identity, return unexpected result to root. No duplicate creation, substitute package or delete/recreate shortcut; this response is planned, not tested recovery. |
| 8.1-E2E-002g | AC2 | P0 | INT-doc; E2E-HOST later | S81-R01, S81-R03 | Free Internal testing is later intended distribution; Create app has no track selector. No app/track configured, production/open/paid product enabled, audience expanded or invite sent. EAS internal distribution is distinct; later track/access results belong to authorized delivery. |
| 8.1-E2E-003a | AC3 | P1 | INT-doc; E2E-HOST | S81-R04 | Dated 2026-11-18T00:05:32.052159+00:00 Expo relay names intended the account identified by private field `expo.latestIntakeObservation.owner`, two unrelated projects and no match; proposed the private owner field combined with proposed slug `forgetfuldrinker` stays a proposal. Root/HOST refresh inventory; preserve unrelated projects and name access/identity conflict. |
| 8.1-E2E-003b | AC3 | P1 | INT-doc; E2E-HOST later | S81-R04 | Plan explicitly records absent `expo.owner`/`extra.eas.projectId`; no returned project ID invented. Exact create-or-reuse/link decision precedes mutation; 8.3 verifies returned identity against config. No creation/linkage claimed here. |
| 8.1-E2E-003c | AC3 | P1 | INT-doc; E2E-HOST later | S81-R04 | Free $0/month, 15 Android builds, 0 used is a dated relay, not guaranteed future allowance. Owner/HOST recheck access/quota/price before build; unavailable allowance or billed alternative becomes a named cost decision; no paid fallback. |
| 8.1-INT-004a | AC4 | P0 | INT-doc; private assertion later | S81-R01 | Relayed private `testers.androidGoogleAccounts` count is exactly 1 and founder-approved; actual Google Play identity is required, non-Gmail allowed. Domain is no eligibility test. Root retains private allowlist; actual invited access/exclusion remains 8.8. |
| 8.1-INT-004b | AC4 | P0 | INT-doc | S81-R01 | Authorized Console/public-support/in-app-feedback inputs supersede older support assumptions; presence/equality/authorization do not prove mailbox delivery or app routing. Older distinct developer-profile address stays separate. 8.2 owns routing/storage/fallback verification; no address values copied. |
| 8.1-INT-004c | AC4 | P0 | INT-doc | S81-R01, S81-R06 | Output contains field references/redacted readiness facts only; no contacts, legal/private account identifiers, credentials or full private objects. No invite/send/profile change/external action occurred in this leaf. Parent/normal existing privacy hooks check tracked candidate; no private object needs opening. |
| 8.1-INT-005a | AC5 | P0 | INT-doc | S81-R05 | Name independently owned `/workspace/.worktrees/delete-logged-pour`, intake source `fa6849edff39963f6c98f25249c291a5bbac7d8e`, unmerged at intake; reviewed merge/verification required before 8.3 candidate. Root obtains evidence then; no worktree inspection/takeover/duplication or absent-feature delivery claim here. |
| 8.1-INT-006 | AC1–AC5; BETA-NFR4/5 | P0 | INT-doc | S81-R06 | Frozen hashes match inputs; exact five inherited scenarios are covered; two permitted outputs only; required reviews remain pending. Parent integration inventory 20 gates + 60 shell tests = 80 targets is not a passing count. Preserve Actions pause and exact receipt provenance. |
| 8.1-INT-007 | AC5 preservation; shared NFR boundary | P0 | INT-doc | S81-R07 | Current plan retains first display 374.977 ms, P95 9.333 / 8.988 / 9.393 ms, misses 0.164% / 0% / 0%, all three passing physical trials; interactive readiness unmeasured and final store-candidate/RQ-4.1 binding pending in 8.4. No rerun or altered receipt. |

Coverage is **5/5 ACs**, **19 planned cases: 16 P0 + 3 P1**, and **7/7 story risks**. P2/P3: none. These are design counts, not executions or passed ACs. P0 majority follows privacy/authority/release consequences; the three P1 Expo cases retain the shared scenario's priority and safe stop-before-build boundary. Parent review should mark any failed preparation oracle as a finding, with external gaps recorded separately below.

## Current checkable boundaries and named external gaps

Current document checks can verify exact proposed values, three unchanged unchecked declarations, dated relayed provenance, audience/support boundaries, dependency order and truthful unknowns. They cannot establish live account compliance or an actual created/linked/delivered result. No AC is certified complete by this brief; parent decides preparation acceptance from independently reviewed evidence. Named gaps keep independent preparation reviewable and hold only the affected external/candidate action; they do not waive an AC or turn a missing result green.

| Gap / case | Evidence still missing | Accountable owner / required next action and boundary |
|---|---|---|
| G01 / 001a–c, 002a/f/g | Fresh live account/package tasks and actual app/package/track result; observed availability only. | Root/HOST refresh after reviews at exact authorized creation checkpoint, inspect one actual result before retry; later track/access work stays separate. |
| G02 / 002b | Actual-app policy assessment and supported affirmative answer. | Founder/root resolves facts/basis before policy checkbox/submission; no account-status inference. |
| G03 / 002c | Founder signing-terms acceptance; later key/custody/recovery decisions. | Founder/root presents exact terms before acceptance; 8.3 separately owns signing identity and credentials. |
| G04 / 002d | Supported actual-app US-export/encryption determination and affirmative certification. | Founder/root resolves privately as appropriate before export checkbox; no legal conclusion supplied here. |
| G05 / 003a–c | Matching project identity/local linkage; fresh build entitlement and price. | Root/HOST exact create-or-reuse decision after fresh inventory; 8.3 verifies linkage/build inputs and cost gate. |
| G06 / 004a/b, 002g | Actual feedback route/delivery/fallback; invited install/non-invited exclusion and track state. | 8.2 proves contact route/fallback without automatic send; 8.8 proves explicitly authorized Play access; no extra tester/account invented. |
| G07 / 005a | Deletion owner's independently reviewed merge and verification. | Existing owner/root supplies before 8.3 candidate; no dependency on a future story for 8.1. |
| G08 / 007 | Final source/build/version/bundle/cert/Play mapping, interactive claim and release-gate reconciliation. | 8.3 supplies candidate identity; 8.4 reconciles retained passing evidence and existing fail-closed gates without relabeling or automatic recapture. |
| G09 / operational handoff | Latest visual HOST Computer Use cleanup confirmation is pending in plan. | HOST alone verifies task-owned cleanup/shared-helper preservation; this leaf neither cleans the browser nor claims completion. |
| G10 / 006 | Frozen independent review dispositions and fresh capped integration. | Parent owns reviews/acceptance, then `scripts/dev/test-integration.sh` once at frozen preparation candidate; no old integration receipt reused. |

Authoritative wording is the hashed infra plan's “Exact declarations and proposed answers” section. Parent confirms private `hostFormRelay` is a STRING containing exactly those three bodies/links; this leaf never parses it as an object, opens it, rewrites its text or fetches linked policies. Action-time changes go through root/HOST. Phone verification remains owner-confirmed with absent-web-task corroboration only. No private contact, policy/legal or account evidence is required in this brief.

## Testability, ATDD and automation applicability

This assignment changes only a test-design brief and its progress record. The current story explicitly requires preparation/evidence recording with no app code, dependency, schema, EAS configuration, credential, build, upload or rollout change. The infra plan likewise creates no remote resource. There is no new executable contract, branch behavior, persistence transition, concurrency path, UI state or algorithm for a RED scaffold or unit/render/device test to exercise. A test that merely matches this prose would mirror the implementation and would not establish remote truth.

Therefore **ATDD and initial product automation are not applicable to this Story 8.1 preparation surface**. No scaffold, fixture factory, browser capability probe or automation suite is created/run. This is an explicit applicability determination for parent recording, not a skipped-green execution or an inferred phase pass. If implementation later needs executable behavior, parent must re-scope it, dispatch fresh assigned work and require a state-transition table before any durability/concurrency ATDD/coding. This leaf invokes no other skill.

Use the lowest sufficient evidence level: INT-doc for source/proposal/ownership consistency; HOST observation for actual external state; founder factual/terms/action checkpoints for consequential declarations. Neither a mock nor a browser bot can certify legal facts or substitute for authorization. Later native signing/update/accessibility/data/performance behavior remains in 8.3–8.8 under the shared strategy. No actual test execution or final NFR assessment is established here.

## NFR evidence plan and preserved scope

| Requirement / story risk | Checkable target and planned evidence |
|---|---|
| BETA-FR1/5; S81-R01 | Exactly one privately approved Google tester, free Internal testing intended later, no contacts in tracked output and no unauthorized send/audience change. Plan + current private-field relay + parent privacy checks; actual access proof later. |
| BETA-FR2; S81-R03/R04 | Exact intended Expo/app identity, honest missing linkage, no paid fallback; signing terms distinct from key/custody/build action. Plan and root's exact checkpoint; actual signed candidate belongs to 8.3. |
| BETA-NFR4/5; S81-R06 | 5/5 AC design mapping, 7/7 risks with owners, 100% of applicable preparation oracles independently verified, no false pass; local capped checks and separate infrastructure/TEA ownership. Parent review dispositions and fresh integration receipt at frozen SHA required. Actions stay paused. |
| Preservation; S81-R05/R07 | Deletion's reviewed merge before 8.3; saved first-display/scroll results unchanged; final candidate/interactive evidence unknown until 8.4. Source/plan/hash comparison only. Existing strict representative-ARM startup target <2,000 ms and release gates remain unchanged. |

No backend/load SLO, application account wall, telemetry, new monitoring, CI job or numerical code-coverage target applies to this prose change. Fully interactive timing and final candidate equivalence are UNKNOWN; this brief invents no threshold or qualifying receipt. Zero application telemetry, encrypted local records, owner-controlled plain-file backups and deferred iPhone/Epic 9 scope are preserved, with no product revalidation claim.

## Entry, execution and exit

- **Entry:** exact registered branch/HEAD and frozen route; current five-AC story, infra plan and completed shared strategy/progress; applicable DOX loaded; assigned two-file surface only. No future-story prerequisite, private-source read or external environment is required for design.
- **PR/local:** cheap scoped size/structure/whitespace, reference/hash, count, privacy and factual-boundary checks on these documents; normal commit hooks remain enabled. Parent freezes required independent reviews and runs mandated `scripts/dev/test-integration.sh` once after reviews on the preparation candidate. Current inventory is **20 gates + 60 shell tests = 80 wrapper targets**; only actual authoritative results can establish a pass. The parent-supplied 152-loop/native qualification is reused for its exact unchanged scope only; no prior integration pass is reused.
- **Nightly:** dormant under owner-approved Actions pause; no schedule or remote mutation. **Weekly/release:** no automatic or calendar performance reruns; future owners execute only the authorized checks required by their candidate/action boundaries.
- **Design exit:** all five ACs and seven risks mapped; exact routing, applicability, sources and owners recorded; structural checks and normal hooks succeed. P0/P1 preparation-oracle target is 100%, with any failed/missing applicable oracle retained as a finding or named blocked result. This document's 19 planned cases are not a passing count. External results remain G01–G09 until their owner proves them; no blanket waiver or release authorization follows from design completion.
- **Acceptance exit:** parent obtains required independent dispositions, remedies blocking findings and records fresh capped integration evidence (G10); only parent decides Story 8.1 acceptance/progression. New unknowns affect their named boundary, not unrelated independent preparation. Formal NFR PASS/CONCERNS/FAIL and release readiness are not assessed by this brief.

Estimated later preparation-check effort: P0 ~2–4 person-hours; P1 ~0.5–1.5; total ~2.5–5.5 hours, roughly half to one working day once inputs are available. These are planning ranges, not elapsed claims, spend authority or review/test counts. External factual decisions, host scheduling and account processing are separately unbounded; no resource provisioning or fixtures are needed here.

## Handoff and dependency freeze

Parent receives this brief plus `../test-design-progress-story-8-1.md`, freezes the committed candidate for the three base roles and three activated specialists, and owns all generated review schemas/slots/counters. Root presents G01–G05's exact owner checkpoint **after independent preparation and reviews**; no routine owner question is raised by this leaf. G06 routes to 8.2/8.8, G07 to the existing deletion owner before 8.3, G08 to 8.3/8.4, G09 to HOST, G10 to parent. Approved sequence remains **8.1 → 8.2 → 8.3 → 8.4 → 8.5 → 8.6 → 8.7 → 8.8**.

Reuse depends on content, not branch labels: matching hashes below allow reuse of this design input interpretation; any changed relevant input requires affected-case reconsideration and parent review invalidation decision. Hashes do not prove account state, actual test results or final candidate qualification. The current files refine dated intake without changing pinned approved requirements. Private objects are deliberately neither opened nor hashed; parent retains their exact evidence binding privately. No secret/contact/legal content or hash of a sensitive value is included.

All paths below are relative to this worktree except the explicitly installed skill; hashes are SHA-256 of file bytes at the input HEAD. The pinned task is hashed from `git show e021adc2:<path>`, not a working-copy orchestration prompt.

| Dependency | SHA-256 |
|---|---|
| `AGENTS.md` | `5d6a854b0150558611f7c24894b75f87a35314aa669863a56ecaaa3771135dbf` |
| `_bmad/tea/config.yaml` | `4928d26531b8ec032e17bbf171a9f82c19b73aebd62045a95b50ba23b15380e9` |
| `_bmad-output/planning-artifacts/epics.md` | `509269b19f488f6deed35a8d0ffccf7bb1b6b4edda04a9f613ba50f8cea724bd` |
| `_bmad-output/implementation-artifacts/8-1-establish-the-private-beta-account-and-audience-plan.md` | `a70ce9bd1f4bf1cbb2b4b364b665ce47018771c5dc55d5a6bc4d477ea4d30806` |
| `_bmad-output/infra-artifacts/private-beta-8-1-account-audience-plan.md` | `337ce4b72bf6c2242b56a4f87fd13baea006f8c0ed353d21c0580eff5e37ef38` |
| `_bmad-output/test-artifacts/test-design/test-design-epic-8.md` | `9291d13788415bdc070254ddcc17ec7793b58da146beb64f3475e907f9e8a78f` |
| `_bmad-output/test-artifacts/test-design-progress-epic-8.md` | `8e2728402d752e51dd36f2f5ed565123ccdec215be8dba57e3274ce08f9b8142` |
| `e021adc2:_bmad-output/planning-artifacts/implementation-loop-task.md` | `1e9a49a41fa507f5b50d5eae8d55ec63e2c6a1c685ec0609490fda5a1ca0860b` |
| `/workspace/.agents/skills/bmad-testarch-test-design/SKILL.md` | `82c76fcafc36db03b1448d680f1b93ebe7149e8755045dbf182983b9560dc885` |
| `/workspace/.agents/skills/bmad-testarch-test-design/customize.toml` | `1005e632a0a9ac176e99c32c49cf82067df84992f0e1fe7541e594704f1d5732` |

## Method, verification and DOX

Exactly one skill: installed `bmad-testarch-test-design`, five-step Create flow and epic template adapted to explicit `story-8-1` delta/output paths. Manual customization fallback after uv's read-only-cache failure found empty installed workflow defaults and no team/user overrides; no activation facts/steps or terminal hook. Explicit nondelegation overrides automatic orchestration. Knowledge principle/selection/checklist scopes: risk-governance, probability-impact, test-levels-framework, test-priorities-matrix, nfr-criteria and config-selected playwright-cli. Shared architecture/regression context is inherited from the completed strategy; no system-level rewrite, broad rediscovery, browser exploration or Pact/web/backend installation applies.

Document validation covers permitted paths, frontmatter/run identity, all shared AC IDs, case/priority/risk counts and math, exact review routing, dependency hashes/references, privacy-shaped values and whitespace. Applicable checklist sections are risk/coverage/NFR planning, evidence levels, ownership, execution and handoff. New code/fixtures, scheduled CI, system-level paired documents and executing ATDD/automation are inapplicable with the reasons above. Source case oracles and actual external/independent results remain planned; no product test was run.

DOX pass: root `AGENTS.md` is the nearest owner; no intervening contract exists for either output. Root and its Child DOX Index intentionally remain unchanged because the existing testing/beta/authority/privacy contracts already cover these established artifact paths. No durable ownership, rule or folder boundary changes. Story/sprint, infra plan, shared strategy/progress, config, dependencies, retained performance and deletion work remain unchanged. Parent owns orchestration state, publishing/merge and retirement.

Assignment binding: request `private-google-play-beta-20261117`; root `01a1ec5b-d3a4-7440-b615-9d6a88046285`; story `01a1ec5c-514b-7ca1-ae53-c0afea5ca548`; worker-start 28 / telemetry 29. Requested/configured executor Codex, primary-high, model `gpt-6.1-sol`, effort `high`; scoped native qualification `primary-e021adc2`, SHA-256 `56148b6e8feb594b0128bea4e6527ea276c94162193660f2e016c99a5d4f195e`. Parent verified admission/qualification; no rerun or hidden-provider attestation. Observed model/effort, usage/tokens, quota, turns and wall-time telemetry: `null`.

## Privacy repair provenance

Expo account identities remain private: `expo.latestIntakeObservation.owner` refers to the intended account in `/workspace/.git/private-beta-inputs/release-inputs.json`; combine that private field with the public proposed slug only at the authorized owner checkpoint. No account-qualified project identifier is published here.

Source IDs and dependency hashes below identify sanitized counterparts of the original dated preparation. Original workflow, scope and unchanged-input statements describe those original executions; this six-document privacy correction does not rerun or recreate them. Original receipts and explicit old-to-new commit/tree/file-hash mappings remain privately bound in `/workspace/.git/implementation-loop-015/private-google-play-beta-20261117/privacy-repair-map.json`. Independent source-and-outgoing-history revalidation and the parent's frozen-candidate integration remain required. No story status, task/AC completion, factual certification, external action or release approval follows from this repair.
