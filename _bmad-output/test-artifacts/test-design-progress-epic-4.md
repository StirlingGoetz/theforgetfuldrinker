---
runScope: 'epic-level'
runKey: 'epic-4'
workflowStatus: 'completed'
totalSteps: 5
stepsCompleted: ['step-01-detect-mode', 'step-02-load-context', 'step-03-risk-and-testability', 'step-04-coverage-plan', 'step-05-generate-output']
lastStep: 'step-05-generate-output'
nextStep: ''
lastSaved: '2026-09-08T03:53:15Z'
inputDocuments:
  - '_bmad/tea/config.yaml'
  - '_bmad-output/implementation-artifacts/4-1-activity-ordered-catalog-listing.md'
  - '_bmad-output/planning-artifacts/epics.md#epic-4'
  - '_bmad-output/planning-artifacts/prds/prd-forgetfuldrinker-2026-08-02/prd.md#fr-13-fr-28-nfr-1-nfr-14'
  - '_bmad-output/planning-artifacts/architecture/architecture-forgetfuldrinker-2026-08-02/ARCHITECTURE-SPINE.md#ad-11-ad-14'
  - '_bmad-output/planning-artifacts/architecture/architecture-forgetfuldrinker-2026-08-02/ARCHITECTURE.md#data-navigation-cross-cutting'
  - '_bmad-output/planning-artifacts/ux-designs/ux-wds-bridge/DESIGN.md'
  - '_bmad-output/planning-artifacts/ux-designs/ux-wds-bridge/EXPERIENCE.md'
  - 'design-artifacts/C-UX-Scenarios/02-cole-proves-the-record/2.1-home-catalog/2.1-home-catalog.md'
  - 'design-artifacts/C-UX-Scenarios/02-cole-proves-the-record/2.2-entry-detail/2.2-entry-detail.md'
  - 'design-artifacts/C-UX-Scenarios/02-cole-proves-the-record/2.3-edit-entry/2.3-edit-entry.md'
  - '/workspace/.agents/skills/bmad-testarch-test-design/resources/knowledge/risk-governance.md'
  - '/workspace/.agents/skills/bmad-testarch-test-design/resources/knowledge/probability-impact.md'
  - '/workspace/.agents/skills/bmad-testarch-test-design/resources/knowledge/test-levels-framework.md'
  - '/workspace/.agents/skills/bmad-testarch-test-design/resources/knowledge/test-priorities-matrix.md'
  - '/workspace/.agents/skills/bmad-testarch-test-design/resources/knowledge/nfr-criteria.md'
  - '/workspace/.agents/skills/bmad-testarch-test-design/resources/knowledge/playwright-utils-mandate.md'
  - '/workspace/.agents/skills/bmad-testarch-test-design/resources/knowledge/playwright-cli.md'
---

# Test Design Progress — Epic 4

- Mode: Epic-level, selected from the explicit invocation and Epic 4 story input.
- Run identity: `epic-4`.
- Prerequisites: Story 4.1 acceptance criteria and Epic 4 planning context are present; architecture context is available.
- Existing checkpoint: None; this is a fresh create run.

## Step 2 — Loaded Context

- Stack: Native mobile (`test_stack_type: mobile`), Expo/React Native, local encrypted SQLite, no backend or web surface.
- Test layers found: plain-Node unit and real `node:sqlite` integration suites, Jest/RNTL render suites, deterministic shared fixtures and performance judges, plus Maestro device flows through project wrappers.
- Existing Epic 4 coverage: only predecessor placeholder/chrome tests and Story 2.6 forward-consumer fixture/judge contracts; no implemented Epic 4 catalog/search/detail/edit acceptance suite exists.
- Known evidence gaps: native screen-reader behavior and measured ≥500-row scrolling are not established by component simulation; device prerequisites can be unavailable and must report `PRECONDITION-MISSING` rather than green.
- Browser exploration: skipped because the product is mobile-only, no target URL exists, and Playwright CLI is absent. Playwright Utils are not applicable because the project has no Playwright runner/dependency; Pact is irrelevant because no service contract or Pact artifact exists.
- Inputs are sufficient for an Epic 4 strategy; no missing requirement blocks risk analysis.

## Step 3 — Risk and NFR Planning

Risk action follows probability × impact: 1–3 document, 4–5 monitor, 6–8 mitigate, 9 block until covered and green.

| ID | Category | Risk event and consequence | P | I | Score | Action | Mitigation / planned evidence | Owner / deadline |
|---|---|---|---:|---:|---:|---|---|---|
| E4-R01 | DATA | Ordering, tie-breaks, restore timestamps, or visible-date semantics drift, so the wrong row appears first or activity time is shown as logged time. | 3 | 3 | 9 | BLOCK | Recording-query contract plus real migrated SQLite tests at all tie levels; creation/edit/restore journey assertions; `activity_at` negative-display inventory. | DEV + TEA / before 4.1 and 4.8 merge |
| E4-R02 | DATA | Edit writes untouched fields, treats a no-op as real, or changes `logged_at`, corrupting facts and silently reordering/triggering backup. | 3 | 3 | 9 | BLOCK | Value-diff matrix, selected SQL value/type/null evidence, write/queue census, no-op mutation and backup-negative controls, catalog reorder round trip. | DEV + TEA / before 4.8 merge |
| E4-R03 | BUS | Screen-reader users encounter duplicate row focus, icon-only verdicts, false adjustable controls, silent re-key loss, or unusable scaled content. | 3 | 2 | 6 | MITIGATE | Full per-story exposure/announcement matrix before first RED; RNTL semantic tests; native TalkBack/VoiceOver receipts; 130% scaling and target-size checks. | UX + DEV + TEA / matrix before 4.1 RED; native evidence remains explicit at Epic 4 close |
| E4-R04 | PERF | The populated catalog stutters or executes per-row I/O at 500+ entries, failing the product's flagship recall budget. | 3 | 2 | 6 | MITIGATE | Deterministic 512-row census, real virtualized screen measurement, strict `judgeFps` full-series result, one-query census, planted regression and invalid-evidence controls. | DEV + TEA / before 4.1 merge |
| E4-R05 | BUS | Search normalization, scope, wildcard escaping, cap, or verdict AND semantics omit legitimate memories or make Disliked less retrievable. | 3 | 2 | 6 | MITIGATE | Pure search table across all fields/case/diacritics/literal `%`/`_`/malformed/120-char edges; composed search×verdict parity render tests. | DEV + TEA / before 4.2–4.3 merge |
| E4-R06 | DATA | Detail/edit trusts passed values or fails to re-read, exposing stale/wrong records; missing/corrupt rows blank or crash. | 2 | 3 | 6 | MITIGATE | ID-only route handoff, fresh-read call census on every open/return, wrong-payload negative control, missing/corrupt Quiet Error paths. | DEV + TEA / before 4.5–4.7 merge |
| E4-R07 | DATA | Type re-key, rotation, keyboard change, or backgrounding clears valid edits, fabricates unset values, or loses dirty state. | 2 | 3 | 6 | MITIGATE | Type/origin decision table, nullable slider preservation, same-instance layout/lifecycle simulations, native interruption pass, discard-dialog behavior. | DEV + TEA / before 4.7–4.8 merge |
| E4-R08 | TECH | Focus/read races or query-state ownership let late results overwrite current state or lose search/filter/scroll on drill-in return. | 2 | 2 | 4 | MONITOR | Deferred-promise stale-result tests, focus/blur/unmount call census, exact in-app restore and cold-relaunch reset, active-tab top-scroll contract. | DEV + TEA / before 4.1 and 4.4 merge |
| E4-R09 | OPS | Native performance or assistive-technology prerequisites are unavailable and synthetic/component evidence is mislabeled as device proof. | 2 | 2 | 4 | MONITOR | Machine-readable target/corpus/frame/exclusion receipts; explicit `PRECONDITION-MISSING`; component/native evidence kept separate; no inferred green. | TEA + DevOps / each device gate and Epic 4 close |
| E4-R10 | TECH | Cross-story reuse drifts locked vocabulary/copy or duplicates catalog/detail/edit logic and shared components. | 2 | 2 | 4 | MONITOR | Public-entry/import-boundary checks, externalized-copy gate, byte-parity assertions, page-local row until second use, regression wrapper suite. | DEV / every story merge |
| E4-R11 | BUS | Non-populated catalog states add a spinner, pull-to-refresh, hidden state, or unusable recovery, contradicting offline-always honesty. | 2 | 2 | 4 | MONITOR | Five-state render matrix, exact frozen copy/actions, one-tap full recovery, retry/log availability, negative inventory for loading and refresh. | DEV + TEA / before 4.4 merge |
| E4-R12 | SEC | A network/telemetry dependency or primitive enters browse/edit code, invalidating the local-only privacy promise. | 1 | 3 | 3 | DOCUMENT | Existing dependency/network static gates plus offline device journey; no new dependency permitted by 4.1 or required by Epic 4. | DEV + Security / continuous CI |

### NFR validation plan

| NFR area | Threshold / contract | Planned evidence | Planning status |
|---|---|---|---|
| Performance | Catalog mean frame duration strictly `< 1000/60 ms` over valid recorded frames at `>=500` rows; single-field correction `<15 s`. | Actual virtualized Catalog timing on named device through the existing harness/judge; deterministic census and planted failure; timed edit device journey. | Defined |
| Performance | Search is “perceptibly instant” and Detail loads “instantly,” both locally, but no numeric latency is specified. | Functional no-submit/no-spinner/no-network checks plus recorded diagnostic timings only; no invented pass threshold. | UNKNOWN threshold; non-blocking clarification item |
| Accessibility | 44pt/48dp targets, WCAG 4.5:1 interactive contrast, 130% font scaling, one scroll container, word-form verdicts, truthful control roles and announced re-key. | Static/token checks, RNTL semantics and ordering, native TalkBack/VoiceOver and scaling receipts. | Defined; native evidence required for claim |
| Reliability | Store failure gives the contractual recovery state; missing entry never blanks/crashes; late reads cannot overwrite current state; edit content survives rotation/keyboard/background. | Fault-injected unit/render tests, real SQLite paths, same-runtime lifecycle tests, targeted device interruption pass. | Defined behaviorally |
| Scalability | Catalog contract covers 500+ rows with one batched read and no per-row store/file access. | 512-entry fixture census, query call census, virtualized render and device frame series. | Defined |
| Privacy / security / compliance | Zero telemetry, zero app network, all data on-device; locked internal codes never rendered. | Dependency/network/import gates, offline device pass, user-visible error inventory, existing secret/privacy CI checks. | Defined |
| Maintainability | Acceptance criteria must be traceable and wrapper runs must expose positive task/test counts; the project defines no generic line-coverage percentage for Epic 4. | Requirement-to-test IDs, focused Node/RNTL/SQLite/Maestro lanes through project wrappers, import/copy/token gates. | Coverage-percent threshold UNKNOWN; do not substitute a generic target |

Highest priorities are E4-R01 through E4-R07. The two score-9 risks require explicit green mitigation evidence; a missing native prerequisite remains pending rather than being waived or converted to synthetic proof.

## Step 4 — Coverage and Execution Plan

Levels follow the repository's four evidence boundaries: Unit (pure/data contract), Component (Jest/RNTL), Integration (real migrated SQLite or composed runtime), and E2E/device (native journey or measured frame evidence). API coverage is not applicable because Epic 4 has no network service.

| Test ID | Priority | Level | Atomic scenario | Requirement / risk |
|---|---|---|---|---|
| 4.1-UNIT-001 | P1 | Unit | One read-only, zero-parameter Catalog statement projects row-needed columns and orders `activity_at DESC, logged_at DESC, id ASC`. | 4.1 AC1/5; E4-R01/R04 |
| 4.1-INT-001 | P0 | Integration | Real migrated SQLite returns distinct activity, activity-tied, and fully tied/restored rows in the exact three-key order; values/types and one-query census are selected. | 4.1 AC1; E4-R01 |
| 4.1-UNIT-002 | P1 | Unit | Projection derives names at read, maps active/`other`/unknown type labels, joins optional Origin cleanly, maps all Verdicts, and formats visible/spoken UTC dates without rendering activity time. | 4.1 AC2/3; E4-R01/R10 |
| 4.1-COMP-001 | P1 | Component | A real `FlatList` preserves repository order; each full row is one target/exposure with complete word-form label and ID-only press; descendants/icons are not duplicate targets and forbidden gestures/chrome are absent. | 4.1 AC2/3/5; E4-R03/R06 |
| 4.1-COMP-002 | P1 | Component | Focus causes exactly one re-read; late blur/unmount results are ignored; active-tab reselection calls `scrollToOffset({offset: 0})` through the existing registry. | 4.1 AC4; E4-R08 |
| 4.1-E2E-001 | P1 | E2E/device | A censused deterministic 512-row Catalog produces named frame evidence judged strictly under `FPS_FRAME_BUDGET_MS`; equality, over-budget, empty, non-finite, negative, and planted regressions fail closed. | 4.1 AC5; E4-R04/R09 |
| 4.2-UNIT-001 | P1 | Unit | Live-search matching covers every required underlying field, case/diacritic normalization, literal `%`/`_`, malformed input, empty input, and 119/120/121-character boundaries. | 4.2 AC; E4-R05 |
| 4.2-COMP-001 | P1 | Component | Typing filters without submit/spinner/network; clear exists only for text, restores filter-only results, dismisses keyboard, and keeps field focus/accessible naming truthful. | 4.2 AC; E4-R05/R12 |
| 4.2-E2E-001 | P2 | E2E/device | A half-memory query retrieves the intended row from a 500+ local corpus; timing is recorded diagnostically because no numeric search threshold is specified. | 4.2 AC; E4-R05 |
| 4.3-UNIT-001 | P1 | Unit | Verdict selection is single, re-tap resets to All, and verdict predicate AND-combines with search without hidden criteria. | 4.3 AC; E4-R05 |
| 4.3-COMP-001 | P1 | Component | All plus four locked icon chips expose exact word labels and selected state; Disliked/Loved follow symmetric paths and selection is not color-only. | 4.3 AC; E4-R03/R10 |
| 4.3-E2E-001 | P1 | E2E/device | Search plus each Verdict returns the exact intersection and resetting All restores search-only results. | 4.3 AC; E4-R05 |
| 4.4-UNIT-001 | P2 | Unit | Catalog query state is session-memory only: in-app return restores text/filter/scroll, while a fresh runtime starts empty/All/top. | 4.4 AC; E4-R08 |
| 4.4-COMP-001 | P1 | Component | Drill-in/back restores exact search, filter, and list offset; full recovery clears both query controls and returns to top. | 4.4 AC; E4-R08 |
| 4.4-COMP-002 | P1 | Component | Populated, active-query, no-results, empty, and read-error states expose exact copy/actions; Retry re-reads, log remains available, and loading/pull-to-refresh/internal codes are absent. | 4.4 AC; E4-R11 |
| 4.4-E2E-001 | P1 | E2E/device | Native drill-in round trip preserves query/scroll; process relaunch resets them without disturbing stored entries. | 4.4 AC; E4-R08/R09 |
| 4.5-INT-001 | P1 | Integration | Entry Detail receives one ID and fresh-reads all persisted fields on each open/return from real migrated SQLite; stale passed facts cannot win. | 4.5 AC; E4-R06 |
| 4.5-UNIT-001 | P1 | Unit | Detail projection formats identity/date/price and conditionally emits only present flavor, intensity, notes, and details sections. | 4.5 AC; E4-R06/R10 |
| 4.5-COMP-001 | P1 | Component | Detail follows the specified reading order, keeps Verdict word+decorative icon, groups flavor text, exposes sliders as non-adjustable plain language, has one scroll container, and never truncates identity. | 4.5 AC; E4-R03 |
| 4.5-E2E-001 | P1 | E2E/device | At 130% font scaling, long/sparse entries remain readable and native AT reports truthful roles/values without clipped content. | 4.5 AC; E4-R03/R09 |
| 4.6-COMP-001 | P1 | Component | Detail exposes exactly Back/Share/Edit plus notes copy; handoffs pass only ID, read-mode chips/sliders have no handlers, and returning from Edit re-reads. | 4.6 AC; E4-R06/R10 |
| 4.6-COMP-002 | P1 | Component | Missing/corrupt entry renders only the contractual Quiet Error and Back action—never blank, crash, or raw error code. | 4.6 AC; E4-R06 |
| 4.6-E2E-001 | P2 | E2E/device | Catalog and future claim parents open the same ID-only detail doorway; Back preserves parent state and OS-native notes copy works. | 4.6 AC; E4-R06 |
| 4.7-INT-001 | P1 | Integration | Edit ID fresh-read pre-fills every stored field/type/null exactly and retains the immutable logged timestamp. | 4.7 AC; E4-R06/R07 |
| 4.7-UNIT-001 | P1 | Unit | Type re-key clears only an invalid Origin, preserves valid/empty facts, keeps unset sliders null, and accepts cleared fields. | 4.7 AC; E4-R07 |
| 4.7-COMP-001 | P1 | Component | All fields are present in specified order with labels/roles/current values; Detail/Edit strings are byte-identical, logged date is not editable, and invalid-Origin clearing is visible plus exactly announced. | 4.7 AC; E4-R03/R07/R10 |
| 4.7-E2E-001 | P1 | E2E/device | Native AT traverses the full form, hears adjustable slider positions and the re-key consequence, while 130% scaling and keyboard focus preserve access to Save. | 4.7 AC; E4-R03/R07/R09 |
| 4.8-UNIT-001 | P1 | Unit | Value-diff and touched-field projection distinguish real change from touch-without-change and emit only changed fields. | 4.8 AC; E4-R02 |
| 4.8-INT-001 | P0 | Integration | Real save updates only touched fields and `activity_at`, preserves `logged_at`, reorders Catalog, and emits the real-save hook; no-op/cancel perform zero writes, timestamp changes, or hooks; failure rolls back and retry succeeds. | 4.8 AC; E4-R01/R02 |
| 4.8-COMP-001 | P1 | Component | Save is always enabled; success re-renders Detail without toast; unchanged exit is immediate; dirty exit uses one focus-trapped verb dialog; failure keeps edits and Try again retries. | 4.8 AC; E4-R02/R03/R07 |
| 4.8-E2E-001 | P1 | E2E/device | A single-field correction completes in `<15 s`, returns to fresh Detail, and moves the entry to Catalog top without changing its displayed logged date. | 4.8 AC; E4-R01/R02 |
| 4.8-E2E-002 | P1 | E2E/device | Rotation, keyboard toggle/dismiss, and background/foreground preserve dirty values, focus visibility, and pinned Save; system back matches ✕. | 4.8 AC; E4-R07/R09 |
| E4-REG-001 | P1 | CI/static | Externalized copy, locked vocabulary, public imports, token styling, route/chrome ownership, zero-network/telemetry, and existing Epic 3 save regressions remain green. | Cross-cutting; E4-R10/R12 |
| E4-JOURNEY-001 | P0 | E2E/device | Capture → Catalog top → search/filter → ID-only Detail → Edit real save → fresh Detail → Catalog reordered while query continuity is preserved. | Epic goal; E4-R01/R02/R05/R06/R08 |
| E4-EVIDENCE-001 | P1 | Integration/CI | Device evidence schema requires target, platform, corpus, frame count, exclusions, mean, and budget; missing prerequisites report `PRECONDITION-MISSING`, never PASS. | NFR evidence; E4-R04/R09 |

### Screen-reader exposure and announcement matrix

This matrix is the Epic 4 E3-A6 prerequisite and must be frozen before Story 4.1's first RED.

| Story | Required exposure / order | State-change announcement | Prohibited semantics | Evidence boundary |
|---|---|---|---|---|
| 4.1 | Heading `Your Record`; each row is one button labeled name, Verdict word, type, optional Origin, spoken logged date; Settings and global tabs retain their names. | No bespoke row-load utterance is specified. | No focusable child text/icon, icon-only Verdict, duplicate chrome, row gesture, or activity timestamp. | RNTL label/role/focus census + native TalkBack/VoiceOver traversal. |
| 4.2 | Search field exposes its purpose/placeholder; text-present clear control is `Clear search`; result rows retain 4.1 semantics. | Live filtering must not steal field focus; no result-count utterance is specified, so none is invented. | No submit/loading focus target, inaccessible icon clear, or hidden query. | RNTL focus/control tests + native typing/clear pass. |
| 4.3 | `All` and each locked Verdict chip expose a word label (`Filter: Disliked` etc.) and selected state. | Selection/re-tap reset is conveyed by control state; no extra custom utterance is specified. | No icon-only name, multi-selection, color-only selection, or unequal Disliked/Loved path. | Shared selector + composed RNTL semantics; native selected-state check. |
| 4.4 | Restored controls and row/list context remain in logical order; empty/no-results/read-error text and recovery actions are reachable. | Recovery updates visible state without loading chatter; automatic state-heading announcement is not specified and is not fabricated. | No spinner, pull-to-refresh, raw error code, stale hidden state, or focus loss on Back. | RNTL state/focus matrix + native round-trip/relaunch pass. |
| 4.5 | Back → Verdict word → name → type/origin → logged date → grouped flavors → plain-language intensity values → notes → details → Share → Edit. | Fresh re-read changes are exposed on reopen; no toast. | Verdict icon is decorative; chips/sliders are not buttons/adjustable; no percentages; no empty sections or duplicate scroll region. | RNTL order/role census + native AT/130% scaling. |
| 4.6 | Exactly Back, Share, Edit are interactive; notes offers the OS-native copy behavior; missing state exposes message then Back. | Returning from Edit exposes refreshed Detail content. | No delete/inline-edit/related/external action; no other long-press; read objects stay non-interactive. | RNTL action inventory + native navigation/copy pass. |
| 4.7 | Cancel → Verdict → name → type → Origin → `Logged 30 July 2026, not editable` → flavors → adjustable sliders with plain-language position → notes → price → Save. | Invalid re-key says exactly `Origin options changed. Previous origin cleared.`; dirty dialog traps focus with `Discard changes` / `Keep editing`. | No unlabeled field, placeholder-as-label, adjustable unset fabrication, editable date, clipped 130% text, or silent clearing. | RNTL role/value/order/announcement seams + native AT/keyboard/scaling. |
| 4.8 | Save is always available; failure message and Try again are reachable; dirty-exit dialog semantics stay as 4.7. | Failure exposes the frozen error while retaining values; success is fresh Detail re-render (no toast or invented success utterance). | No disabled-until-dirty Save, bare OK/Cancel, lost focus/value on lifecycle change, or error-code speech. | RNTL error/dialog/state tests + native save/interruption journey. |

### NFR evidence handoff

- Performance: machine-readable Catalog timing receipt plus deterministic judge/planted-regression output; edit elapsed-time receipt. Search/detail timing is diagnostic until a numeric threshold is approved.
- Accessibility: per-story RNTL semantic receipt plus platform-native AT/130%-scale record; absent native capability stays pending/no-claim.
- Reliability/data: selected real-SQLite values/types/nulls, query/write census, failure-injection and same-runtime lifecycle output.
- Privacy/maintainability: existing network/dependency/externalized-string/import/token gates and positive wrapper counters.

### Execution cadence

- PR: all changed Story L1–L3 tests, targeted existing regressions, static gates, deterministic fixture/judge controls, and any device-capable acceptance lane required by the story. Every wrapper must expose positive task/test counts.
- Nightly: full 512-row native scroll measurement, Epic journey, query/relaunch, 130% scaling, interruption, and available native AT passes on named targets.
- Weekly / release evidence refresh: iOS/Android platform matrix where infrastructure exists, long-corpus repeat/burn-in, privacy/dependency scans, and unresolved `PRECONDITION-MISSING` audit. These runs do not relabel diagnostic hardware as representative qualification.

### Estimates

| Priority | Effort |
|---|---:|
| P0 | ~16–28 hours |
| P1 | ~70–110 hours |
| P2 | ~8–16 hours |
| P3 / exploratory evidence | ~0–4 hours |
| Total | ~94–158 hours (about 3–5 weeks for one test engineer with developer pairing; shorter with safe parallel story work) |

### Quality gates

- P0 pass rate: 100%; P1 pass rate: at least 95%, with no known failing acceptance test merged.
- 100% of Epic 4 acceptance criteria and all score-6+ risks map to planned evidence; overall scenario coverage is at least 80%. No generic code-line percentage is invented.
- E4-R01 and E4-R02 cannot remain open; every score-6 risk has implemented mitigation and an owner before its owning story closes.
- Catalog timing uses the existing strict judge at a censused 500+ corpus; invalid or missing evidence cannot pass.
- Each in-scope NFR has a named later evidence artifact. Final NFR PASS/CONCERNS/FAIL remains deferred to `nfr-assess` after implementation.

## Step 5 — Output and Validation

- Canonical output: `_bmad-output/test-artifacts/test-design-epic-4.md`.
- Execution: sequential single-worker, as required for one epic-level artifact; no agent split was needed.
- Validation: 12 unique risk IDs; 35 unique scenario IDs (P0=3, P1=29, P2=3); all Stories 4.1–4.8 appear in the screen-reader matrix; required template sections and NFR evidence mappings are present; no unresolved template placeholders; `git diff --check` is clean.
- Session hygiene: no browser session was opened and no persistent temporary artifact was created outside `_bmad-output/test-artifacts/`.
- DOX closeout: root `AGENTS.md` is the nearest and only applicable contract. It is intentionally unchanged because these artifacts instantiate existing test-design/evidence rules without changing durable purpose, ownership, structure, workflow, or behavior.
- Next workflow: explicit Story 4.1 ATDD generation/execution; this strategy is planning evidence, not a RED receipt.
