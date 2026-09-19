---
epic: 6
runKey: epic-6
scope: shared-epic-strategy
status: design-complete
updated: '2026-09-19'
sourceHead: c7ea68f36dec1e1b7de66f1098cd57dd84ac4515
baselineCommit: 8fe6ad5b1c400d7b0d84c47220711ed5fa33acab
workflowMode: create
executionMode: sequential-single-worker
pinnedInputs:
  - path: '_bmad-output/planning-artifacts/epics.md @ 8fe6ad5b1c400d7b0d84c47220711ed5fa33acab (Epic 6 section, L1170–1250)'
    sha256: fd3a510b8d25ce194729654a6c0f70906335c0e781707185ebf471084d27af47
  - path: '_bmad-output/implementation-artifacts/6-1-share-entry-point-three-targets.md'
    sha256: 77d232d5e56f48328279ec30548ed2835468b8622ed2caba4c90276827f1acca
---
# Test Design: Epic 6 — Share

**Date:** 2026-09-19
**Author:** Stirling
**Mode:** Epic-level

## Executive Summary

This is the shared risk and coverage strategy for Stories 6.1–6.4: the share entry point and three honest targets, the locked-template payload composer, the preview-is-the-promise bubble, and OS-sheet-only send mechanics with honest compose failure. Story-level ATDD plans own exact executable cases and evidence; they must reference this strategy rather than silently weakening its cross-story contracts. The epic's product risk is singular: what the user sends must start from the real record and say exactly what they'd want said — never leak private notes, prices, or the app's fingerprints, and never diverge from what was previewed.

- Risks: 10 total; 5 high (score ≥6), including one score-9 privacy blocker.
- Coverage: 22 atomic scenario families — 13 P0, 8 P1, 1 P2, 0 P3.
- Critical categories: SEC (payload privacy/forbidden content) and TECH (byte-identity chain, read-only invariant).
- Estimated test-development effort: ~34–58 hours, or roughly 2 weeks for one test engineer with developer pairing.
- Immediate prerequisite: Story 6.1's four red families (entry-point integrity, read-only, default-target, disabled-reason) are committed, executed ≥1 time, and observed FAILING through the truncated wrappers before the share body is written; a committed RED scaffold counts as a freeze receipt only after at least one execution.

Inputs: `_bmad-output/implementation-artifacts/6-1-share-entry-point-three-targets.md` (binding, sha256-pinned above); `_bmad-output/planning-artifacts/epics.md` Epic 6 section at the pinned blob `8fe6ad5b` (sha256-pinned above; worktree copies defer to the pinned blob); PRD FR-35–FR-40, NFR-8/NFR-9/NFR-13; ARCHITECTURE §9 (AD-9 purity, OQ-9 unnamed rule, `ERR_SHARE_SEND_FAILED` never added); `apps/mobile/app/entry/[id]/share.tsx` (4.6 placeholder stub), `apps/mobile/src/data/entry-read.ts` (read seam, consumed as-is), `apps/mobile/src/strings/en.ts` (pre-provisioned `errorShareCompose`/`errorShareComposeAction` pair, L321–323, reserved for 6.4); `_bmad/tea/config.yaml`; prior strategies `test-design-epic-3.md` / `test-design-epic-4.md` / `test-design-epic-5.md` (structure and conventions only); root `AGENTS.md` contracts; current source/test seams at `sourceHead`.

## Not in Scope

| Item | Reason | Risk treatment |
|---|---|---|
| Story-level elaboration of 6.1 | The binding story spec owns exact ACs and tasks; this strategy plans the epic, not the story delta. | Story 6.1's ATDD plan references this file by path + SHA-256; inventory rows here are the planned floor, not the ceiling. |
| Payload template authoring before 6.2; preview bubble before 6.3; send mechanics before 6.4 | Epics.md out-of-scope lines are binding per story; 6.1 owns the mechanism, never the text. | Cross-story contract 1 (recomposition seam) pins the boundary; a boundary breach is a strategy violation, not a story-local choice. |
| Share-target app integrations beyond the OS sheet; backup/export of share artifacts | Never in scope (epics.md 6.4 out-of-scope). | Negative inventory in 6.4-COMP-004 proves the app neither generates links nor keeps history. |
| Native device, browser, or OS-sheet-presentation lane | No Epic 6 story authorizes a device lane; the OS sheet is invoked at a provable seam, its native presentation is OS UI. | In-wrapper evidence = render-lane seam probes; native sheet behaviour, assistive-technology traversal, spoken output, and representative-ARM stay pending/no-claim. |
| Any catalog-performance or release-qualification claim | Epic 6 changes no catalog measurement surface. | `RQ-4.1` receipts and machinery stay untouched and unconsumed; catalog/palate suites rerun as regression only. |
| Workflow registration or new CI lanes | Owner-approved Actions pause persists. | Local gates remain authoritative; no active workflow is created for anything in this epic. |
| Production implementation or ATDD generation | This workflow creates the strategy only. | Run the Story 6.1 ATDD workflow next; no production lifecycle state changes here. |
| Final NFR verdict | Implementation evidence does not exist yet. | `nfr-assess` later consumes the named artifacts; this document makes no PASS/CONCERNS/FAIL claim. |

## Cross-Story Coverage Contracts

These are the shared contracts every Epic 6 story plan must reference. Later stories extend them additively; breaking one is a strategy violation, not a story-local choice.

1. **The recomposition seam is the shared contract.** Story 6.1 owns the page-local composition seam's TRIGGER (fires at open for the default target and on every target switch), its ALLOWED-INPUT selection (target + re-read entry snapshot only, synchronous, no store access, no network), and its STRUCTURAL RESET (recomposes from the snapshot only — no edit-carry state exists). 6.2 fills its TEXT (the `packages/domain` pure composer, AD-9); 6.3 consumes composer output for the preview; 6.4 consumes the preview bytes for the sheet. 6.1's tests assert recompose behaviour and never template content; 6.3's session-local editor rides the same reset so edits never carry across a target switch.
2. **The unnamed definition is locked at 6.1 and consumed everywhere.** Unnamed = no `name_override` AND no `distillery` AND no `expression` (trimmed non-blank = present); the derived `Untitled {Type}` fallback NEVER qualifies (ARCHITECTURE §9 OQ-9). 6.2's sparse-name note and identity-line omission consume the same predicate — no forked definition.
3. **The forbidden-content invariant is epic-wide.** Payloads never contain notes, price, app name, attribution, links, hashtags, or images — proven at composition (6.2-UNIT-003), preserved through preview (6.3) and send (6.4). The composer consumes the full entry snapshot, so leak classes are reachable at every hop; the gate holds at all three.
4. **Frozen-copy discipline (UX-DR6).** Every payload template, the preview label, the disabled reason, and the error copy are frozen verbatim cells: externalized into `apps/mobile/src/strings/en.ts` as distinct additive keys (NFR-9 one code per surface — never reused/reworded), byte-pinned in `strings/content.test.ts`. Template text is a founder-level decision; tests pin bytes, not paraphrases.
5. **Read-only / zero-telemetry is epic-wide.** The whole flow reads entries only, never writes (no `writeQueue`/transaction/draft/meta engagement), and collects no telemetry of any kind, including no analytics on target choice (FR-35; PRD §4.6; NFR-13; constitution zero-telemetry/zero-nag). The zero-nag registry (`check-zero-nag-prompts.sh`) gains no new prompt — the share flow must never appear in it.
6. **Error-surface ownership is partitioned per story.** 6.1 owns the 4.6 full-page `QuietError` funnel (`errorEntryNotFound`/`errorEntryNotFoundAction` → `router.back()`; a rejected statement IS the not-found shape at this seam) — missing, rejected, and unreadable re-reads all ride it. 6.4 owns compose failure: `ERR_SHARE_COMPOSE_FAILED` raised as the full-page Quiet Error on the PRE-PROVISIONED `errorShareCompose`/`errorShareComposeAction` pair — never consumed before 6.4 (6.1 must not steal the arm). `ERR_SHARE_SEND_FAILED` is never added to the vocabulary; internal codes are never rendered (NFR-9).
7. **Session-local state dies with the screen.** Selected target, composed payload, and preview edits live in page-local memory only: no persistence, no route param, no module memory, no serializer. No target memory — Tell a friend is pre-selected on every open. A relaunch starts clean by construction.
8. **The byte-identity chain.** The composed payload IS the preview IS the sheet input — one string, zero transformation at any hop (6.2 → 6.3 → 6.4). "Nothing appended at send time" is a cross-story property, proven once as a contract test and re-asserted by each consumer story.

## Risk Assessment and Mitigation Plans

Probability and impact use 1–3; score = P×I. Scores 1–3 are documented, 4–5 monitored, 6–8 mitigated, and 9 blocks the affected scope until covered and green. Owners are role owners; timelines are story gates, not calendar guesses.

### High-Priority Risks (Score ≥6)

| ID | Category | Risk event and consequence | P | I | Score | Mitigation and verification | Owner / timeline |
|---|---|---|---:|---:|---:|---|---|
| E6-R01 | SEC | The payload leaks private data: notes, price, app name/attribution/links/hashtags/images, or telemetry fires on target choice — the private record leaves the device with content the user never agreed to send. | 3 | 3 | 9 | Forbidden-content gate at composition (6.2-UNIT-003) re-asserted at preview and send; zero-telemetry/no-write negative probes (6.1-COMP-001); composer consumes snapshot fields explicitly, never wholesale. Verify with 6.2-UNIT-003, 6.1-COMP-001, E6-JOURNEY-001. | DEV + TEA / before 6.2 merge; re-asserted at 6.3/6.4 |
| E6-R02 | TECH | Byte-identity breaks: the preview differs from the bytes handed to the OS sheet, or send-time appends mutate the payload — the preview's promise is false. | 2 | 3 | 6 | Contract test comparing preview text and sheet input byte-for-byte from the same composed string; negative probe for any send-time transformation. Verify with 6.3-COMP-001 and 6.4-COMP-001. | DEV + TEA / 6.3 and 6.4 review |
| E6-R03 | TECH | Read-only breach: the share flow writes the store (write queue, draft runtime, meta), or instrumentation enters the flow. | 2 | 3 | 6 | Zero-write negative probes across the whole flow (leaving it leaves the entry byte-identical); no analytics/telemetry imports; 6.1's seam consumed read-only as-is. Verify with 6.1-COMP-001 and E6-REG-001. | DEV + TEA / before 6.1 merge |
| E6-R04 | TECH | Entry-point drift: a second production push site opens the share route, or the page trusts passed-in data instead of re-reading from the store (the FR-35 violation class). | 2 | 3 | 6 | Single-push-site verification (static source check), route-param-only consumption, re-read-through-`readEntryRow` assertion with the 4.7 `cancelled` pattern. Verify with 6.1-COMP-001. | DEV + TEA / before 6.1 merge |
| E6-R05 | TECH | Template/copy drift: frozen verbatim templates reworded, the verdict vocabulary diverges from NFR-8 in share artifacts, or copy is re-used across surfaces (NFR-9). | 2 | 3 | 6 | Byte-pins in `strings/content.test.ts`; externalized-strings gate; distinct additive keys per surface; verdict words consumed from the locked set, never re-declared. Verify with 6.2-UNIT-001/002 and E6-REG-001. | DEV + TEA / before 6.2 merge |

### Monitored and Documented Risks (Score 3–4)

| ID | Category | Risk event and consequence | P | I | Score | Mitigation | Owner |
|---|---|---|---:|---:|---:|---|---|
| E6-R06 | TECH | Session-edit leak: preview edits carry across a target switch, or any edit/target state survives the screen (persisted, module-level, route param). | 2 | 2 | 4 | Structural reset proof at the 6.1 seam (no edit-carry state exists); 6.3 editor rides the same reset; remount-resets probes (no target memory). Verify with 6.1-UNIT-003 and 6.3-COMP-002/003. | DEV + TEA |
| E6-R07 | TECH | Error-surface drift: 6.1 consumes the `errorShareCompose` pair early, an `ERR_*` code renders, or a second code-per-surface appears (NFR-9). | 2 | 2 | 4 | Ownership partition (contract 6) asserted per story; render matrix pins which arm each story owns; error-code non-rendering negatives. Verify with 6.1-COMP-002 and 6.4-COMP-003/004. | DEV + TEA |
| E6-R08 | BUS | Replacing the 4.6 stub body regresses the preserved drill-in chrome, the Entry Detail doorway, or 4.6/4.7/4.8 freeze suites. | 2 | 2 | 4 | Byte-identical chrome preservation assertions; freeze suites stay byte-green or re-pinned only with explicit 6.1 reasons; smoke after app-surface changes. Verify with 6.1-COMP-002 and E6-REG-001. | DEV + TEA |
| E6-R09 | INFRA | Evidence overreach: the render-lane sheet seam probe is mislabelled as native sheet evidence, or a device lane is invented for 6.4. | 1 | 3 | 3 | Evidence-boundary discipline: the seam probe proves invocation; native sheet presentation/behaviour stays pending/no-claim alongside native AT and ARM obligations. Verify with E6-REG-001's scope statement. | TEA |
| E6-R10 | TECH | Unnamed misclassification: whitespace-only or empty identity facts count as naming, or the `Untitled {Type}` fallback satisfies the buy gate — the disabled state lies. | 2 | 2 | 4 | Trimmed-non-blank predicate tests over the three facts; fallback-never-qualifies negative; real-stored-shape integration rows. Verify with 6.1-UNIT-001 and 6.1-I01. | DEV + TEA |

### Risk-tag map (standard tags, activated per story)

- **6.1** — `security-privacy` (read-only invariant, zero telemetry, privacy-verification negatives), `shared-api` (single production push site; `readEntryRow` consumed as-is; additive frozen cells), `accessibility` (radio control-state exposure on the chip precedent, 44pt/48dp targets, zero-button-role census). Inactive: `migration-data`, `external-integration`, `infrastructure`.
- **6.2** — `security-privacy` (forbidden-content gate), `shared-api` (AD-9 purity, public-entry export, NFR-8 vocabulary parity, frozen verbatim templates). Inactive: `migration-data`, `accessibility` (composer is copy-free — framing copy is the page's), `external-integration`, `infrastructure`.
- **6.3** — `shared-api` (byte-identity chain contract), `security-privacy` (session-local edits never persist), `accessibility` (multiline editor semantics at component level). Inactive: `migration-data`, `external-integration`, `infrastructure`.
- **6.4** — `external-integration` (the OS share sheet is the epic's one external surface — invocation seam only), `security-privacy` (nothing sent on failure; negative inventory; absent error code), `accessibility` (calm action-bar styling, QuietError semantics). Inactive: `migration-data`, `infrastructure`.
- **Epic-wide inactivity** — `migration-data`: Epic 6 performs zero schema/migration changes and never writes the store; `infrastructure`: no new gates, lanes, or wrappers are introduced.

## NFR Planning

This section plans later evidence; it does not assign an NFR verdict.

| NFR category | Requirement / threshold | Risk | Planned validation | Evidence expected |
|---|---|---|---|---|
| Privacy/security | Zero telemetry, zero analytics (including target choice); flow reads only, never writes (NFR-13, PRD §4.6, FR-35); forbidden-content payload invariant. | E6-R01/R03 | Zero-write and no-analytics negative probes; forbidden-content gate; dependency/import static gates. | Render/Node probe output + static gate output; no data ever leaves the device except the composed payload through the OS sheet. |
| Reliability | Every reachable outcome has one calm surface (NFR-9): 6.1's full-page QuietError funnel; 6.4's compose-failure Quiet Error; sheet dismissal is never an error; `ERR_SHARE_SEND_FAILED` does not exist; codes never user-visible. | E6-R07 | Per-story error-arm render matrices; error-vocabulary absence assertion; dismissal-not-error probe. | Render-lane matrices; `strings` vocabulary checks. |
| Accessibility | Component-level truthful semantics: radio control state, merged-element house rule, touch targets, calm styling; native AT traversal and spoken output stay pending/no-claim. | E6-R09 | RNTL role/label/state checks per story. | Render-lane semantic assertions; native AT remains pending/no-claim. |
| Data integrity | No schema/migration change; the store is read-only for the whole epic; session state never persists. | E6-R03/R06 | Zero-write probes; remount-reset probes; migration suites untouched. | Probe output; no migration evidence owed. |
| Performance | No new budget: composition is a synchronous pure call at entry scale; no measurable budget is introduced or consumed. | — | None planned; RQ-4.1 machinery untouched. | No performance claim is made anywhere in Epic 6. |
| Maintainability | 100% AC/high-risk traceability and positive wrapper task/test counters; no project-wide line-coverage percentage is defined. | E6-R05/R07 | Story test IDs, byte-pin reviews, capped wrappers with non-zero counters. | Story plan/evidence artifacts. Generic line coverage stays UNKNOWN. |

## Testability, Environments, and Fixtures

| Level | Environment / seam | Data and fault controls | Evidence limit |
|---|---|---|---|
| Unit (app decisions, plain-Node) | `scripts/dev/test-unit.sh --filter=mobile`; pure decision modules under `apps/mobile/src/data/` (6.1: unnamed predicate, disabled/reason, per-target allowed inputs, switch reset) | Synthetic entry snapshots spanning named/unnamed/whitespace-identity; malformed inputs fail closed; input-mutation negative controls | No rendered, DB, OS, or native claim |
| Unit (domain composer, plain-Node) | `scripts/dev/test-unit.sh --filter=domain`; pure `packages/domain` composer (6.2, AD-9: store-free/RN-free/IO-free, imports nothing) | Four-verdict × named/unnamed matrix; ≤3-tag experience lines; answered-slider-pole-only corpora; degenerate verdict-only entries; absent-part omission cases; malformed-input `TypeError` corpus | No rendered, DB, OS, or native claim |
| Component (render) | `scripts/dev/test-unit.sh --render --filter=mobile`; existing Jest/RNTL route suites (`share.render.test.tsx` precedent) | Injected reads/focus/router; deferred re-read promises for `cancelled` suppression; seeded row shapes per arm; sheet-invocation seam double (6.4) | Props/events/semantics, not real SQLite, native scrolling, OS copy, or spoken output |
| Integration (store) | Real migrated `node:sqlite` harness; `scripts/dev/test-integration.sh` | Seeded named/unnamed/whitespace-identity/unreadable rows through `readEntryRow` → decision path; migration suites untouched | Host SQLite and static behaviour, not device rendering |
| Static/structure checks | Targeted source scans + existing gates (externalized-strings, purity, zero-nag registry) | Single-push-site census over production sources; additive-only `en.ts`/`content.test.ts` diffs | Compile-time evidence, never behaviour |
| E2E smoke | `scripts/dev/test-e2e.sh smoke` after app-surface changes | Project 015 verification + C1 cold-start runner | Regression sanity only; no Epic 6 acceptance claim rests on it |
| Native device / OS sheet | NONE in Epic 6 | The OS sheet is invoked at a render-provable seam; its native presentation, target-picker behaviour, and any device lane are NOT authorized | Native sheet behaviour, AT traversal, spoken output, representative-ARM: pending/no-claim |

Playwright Utils do not apply (no web/API surface, `tea_browser_automation: cli` with no browser lane); Pact does not apply (`tea_pact_mcp: none`). The browser exploration step is unavailable and irrelevant to the mobile-only surface.

## Test Coverage Plan

P0/P1/P2/P3 are business/risk priority, not execution timing. Each row is one atomic scenario family; its boundary table may compile to multiple executable tests. Higher-level cases cover only behavior unavailable below. Story 6.1 scenarios are the current handoff obligation; 6.2–6.4 rows are planned against their epics.md contracts and are refined by each story's ATDD plan without weakening this strategy.

### P0 — Critical

| Test ID | Atomic scenario | Level | Risk | Owner |
|---|---|---|---|---|
| 6.1-UNIT-001 | Unnamed predicate: unnamed = no `name_override` AND no `distillery` AND no `expression` (trimmed non-blank = present); whitespace/empty facts are NOT naming; the derived `Untitled {Type}` fallback never qualifies; malformed inputs fail closed. | Unit | E6-R10 | DEV |
| 6.1-UNIT-002 | Buy-disabled decision: buy target disabled with the frozen reason exactly when unnamed; friend + find-similar stay available (a disabled control, never hidden); find-similar's allowed inputs = type/origin/tags alone. | Unit | E6-R10 | DEV |
| 6.1-COMP-001 | Entry-point integrity + read-only + zero telemetry: exactly one production push site (`/entry/<id>/share`, ID-only `encodeURIComponent`); route-param-only consumption (no props, no passed-in data); zero store writes anywhere in the flow (leaving it leaves the entry byte-identical); zero analytics/telemetry imports, including no record of target choice. | Component + static | E6-R03/R04 | DEV + TEA |
| 6.1-COMP-002 | Share body render matrix over the preserved stub chrome: back-only `DrillInHeader` titled by `entryDetailShareLabel`; monotonic `firstReadLanded` bare chrome; missing/rejected/unreadable re-reads funnel to the full-page `QuietError` (`errorEntryNotFound` pair, `ERR_ENTRY_NOT_FOUND` never rendered); three radio rows in FR-36 order with Tell a friend pre-selected on EVERY open (remount resets — no target memory); a switch triggers the instant local recompose (no store access, no spinner); disabled buy row shows the frozen reason; zero-button-role census over non-target body; the tombstoned placeholder body never renders. | Component | E6-R07/R08 | DEV + TEA |
| 6.2-UNIT-001 | Friend artifact template output: verdict word in line 1 for all four verdicts; identity line `{Distillery} {Expression}` omitted when unnamed (date joins the intro); `{category}` = `{origin} {type}` with origin omitted when the taxonomy has none; experience line ≤3 tags + answered slider poles only; absent parts silently omitted. | Unit | E6-R01/R05 | DEV |
| 6.2-UNIT-002 | AI templates verbatim: find-similar and buy-this-bottle prompts carry their frozen strings byte-exact, including the verbatim anti-fraud instruction ("…Only include results showing the bottle in stock at the quoted price — exclude listings where the price changes on the product page or stock isn't real. Report shop, price, and stock status."). | Unit | E6-R05 | DEV |
| 6.2-UNIT-003 | Forbidden-content gate: composed payloads never contain notes, price, app name, attribution, links, hashtags, or images — over the full four-verdict × named/unnamed matrix. | Unit | E6-R01 | DEV + TEA |
| 6.3-COMP-001 | Byte-identity contract: the bubble labelled "EXACTLY WHAT SENDS:" is byte-identical to the payload handed to the OS share sheet (contract test comparing both from the same composed string), and nothing is appended at send time. | Component | E6-R02 | DEV + TEA |
| 6.3-COMP-002 | Session-local edit: ✎ Edit makes the bubble editable multiline; edits held session-local and discarded on exit; a whitespace-only edit quietly reverts to the composed payload. | Component | E6-R06 | DEV + TEA |
| 6.4-COMP-001 | Send mechanics: Share… is never disabled; the OS sheet is invoked as the only send path via the render-provable seam; a completed send returns to Entry Detail with no toast; calm action-bar styling (icon + label, not primary-filled). | Component | E6-R02/R09 | DEV + TEA |
| 6.4-COMP-002 | Dismissal is not an error: sheet dismissal preserves the compose state with no error surface, no code rendered. | Component | E6-R07 | DEV + TEA |
| 6.4-COMP-003 | Compose failure: `ERR_SHARE_COMPOSE_FAILED` renders as the full-page Quiet Error "This entry can't be read." + "Back to entry" on the pre-provisioned pair; nothing sent, nothing lost; the committed error state is the page's ONLY content. | Component | E6-R07 | DEV + TEA |
| 6.4-COMP-004 | Negative inventory: no link generation, no web preview, no share history, no inbound receiving, no in-app copy button; `ERR_SHARE_SEND_FAILED` asserted absent from the error vocabulary. | Component | E6-R01/R07 | DEV + TEA |

**Total P0:** 13 scenario families, ~20–34 hours.

### P1 — High

| Test ID | Atomic scenario | Level | Risk | Owner |
|---|---|---|---|---|
| 6.1-UNIT-003 | Recompose seam decisions: per-target allowed-input selection consumes snapshot + target only; the seam is synchronous/local (no store read, no network); no edit-carry state exists — the structural reset 6.3's editor rides. | Unit | E6-R06 | DEV |
| 6.1-I01 | Real migrated SQLite: seeded named/unnamed/whitespace-identity rows through `readEntryRow` yield the correct buy/unnamed decision; unreadable stored shapes reject exactly as the 4.7 boundary. | Integration | E6-R10 | DEV |
| 6.2-UNIT-004 | Degradation: degenerate verdict-only entries degrade friend and find-similar payloads to type-or-generic category wording; absent parts omitted silently, never invented. | Unit | E6-R05 | DEV |
| 6.2-UNIT-005 | Composer purity: same-in/same-out forever, mutates nothing, imports nothing; malformed inputs raise `TypeError`; public-entry export only (AD-9). | Unit | E6-R05 | DEV |
| 6.2-COMP-001 | Sparse-name flow: the sparse-name note offers the Edit link; returning from Edit recomposes the payload; verdict words in share artifacts come from the locked NFR-8 set (vocabulary parity). | Component | E6-R05 | DEV + TEA |
| 6.3-COMP-003 | Page-local bubble (UX-DR9 — never promoted to `packages/ui-native` on first use); the edit reset rides the 6.1 structural reset so edits never carry across a target switch. | Component | E6-R06 | DEV |
| 6.4-UNIT-001 | Compose-failure decision/seam: the flow raises `ERR_SHARE_COMPOSE_FAILED` exactly when composition throws; the arm consumes only the `errorShareCompose`/`errorShareComposeAction` pair (NFR-9 one code per surface). | Unit | E6-R07 | DEV |
| E6-REG-001 | Freeze/regression fence after every story: 4.6/4.7/4.8 (and earlier-epic) freeze suites byte-green or re-pinned with explicit reasons; externalized-strings, purity, and zero-nag gates green (the share flow appears in no prompt registry); smoke after app-surface changes. | CI/static | E6-R03/R05/R08 | DEV + TEA |

**Total P1:** 8 scenario families, ~12–20 hours.

### P2 — Medium

| Test ID | Atomic scenario | Level | Risk | Owner |
|---|---|---|---|---|
| E6-JOURNEY-001 | Composed component-lane journey: Entry Detail → Share (ID-only entry, re-read) → target switch (instant recompose, reset) → composed payload (forbidden-content clean) → preview byte-identity → (6.4) sheet invocation / dismissal-not-error — with honesty asserted at each hop. | Component (composed) | E6-R01/R02/R06 | TEA |

**Total P2:** 1 scenario family, ~2–4 hours.
**P3:** none required; optional exploratory evidence is capped at ~0–2 hours.

## Test Levels per Story Family

| Story family | Dominant levels and wrappers | Notes |
|---|---|---|
| 6.1 entry point & targets | App-decision unit (`--filter=mobile`) + render (`--render --filter=mobile`) + static entry-point census + one real-SQLite integration row | No device lane; read seam consumed as-is; four red families land here first |
| 6.2 locked composition | Domain unit (`--filter=domain`) + render for the sparse-name/Edit-link flow | `packages/domain` stays pure and additive; template bytes pinned in `strings/content.test.ts` |
| 6.3 preview promise | Render (byte-identity contract, session-local edit) | The composed payload is the single source; no forked preview state |
| 6.4 mechanics & failure | Render (sheet seam, dismissal, failure arm, negative inventory) + unit (failure decision) | Native sheet behaviour stays pending/no-claim; no device lane |
| App-surface changes (any story) | `scripts/dev/test-e2e.sh smoke` | Regression sanity; no native lane in Epic 6 |

## Specialist Obligations

One activation: `external-integration` for Story 6.4 only — the OS share sheet is Epic 6's single external surface, and its obligation is bounded to the render-provable invocation seam; the sheet's native presentation is OS UI and stays pending/no-claim. No security-privacy specialist beyond the standing static gates (no new dependencies, no network primitives planned); no device/performance specialist (no device lane exists); no schema/migration owner (zero schema change). A story that widens an activation must record it and its evidence boundary in its own ATDD plan.

## ATDD Handoff — Story 6.1

The interleave contract is binding: TEA red-phase scaffolds for the four families — **entry-point integrity, read-only, default-target, disabled-reason** — exist, are executed at least once (freeze-receipt rule: never carried committed-but-never-executed), and are observed FAILING through the truncated wrappers before the share body is written. 6.1's tests assert ONLY recompose behaviour, disabled-state/reason, entry-point integrity, and the read-only/zero-telemetry negatives; they NEVER assert template content (6.2's), preview rendering (6.3's), or send mechanics (6.4's), and 6.1 must NOT consume the `errorShareCompose` pair. This strategy is planning evidence, not a RED receipt; the Story 6.1 ATDD plan references this file by path and SHA-256.

## Entry Criteria

- Story requirements and architecture seams are frozen against this strategy's `sourceHead`; the epics.md Epic 6 section is read from the pinned blob `8fe6ad5b`.
- `apps/mobile/app/entry/[id]/share.tsx` is still the 4.6 stub (chrome clause intact); `entry-read.ts` and the `errorShareCompose` pair are unconsumed by any earlier story.
- The relevant story has a deterministic fixture/fault seam and the project wrapper discovers a positive test count.
- No native/device prerequisite is required for any Epic 6 evidence; an accidental need for one signals strategy drift, not a fixture gap.
- The zero-nag registry is unchanged by every Epic 6 story (the share flow is never a proactive prompt).

## Execution Strategy

Philosophy: everything runs in PRs through the capped wrappers; Epic 6 has no deferred device, frame, or long-running lane. Run the targeted fast smoke, P0, then P1 evidence in existing wrappers; use `VERBOSE=1` on the same wrapper only when the capped red digest lacks the root cause — do not blind-retry a full suite.

Targeted commands are selected by each story plan from:

```bash
scripts/dev/test-unit.sh --filter=mobile
scripts/dev/test-unit.sh --filter=domain
scripts/dev/test-unit.sh --render --filter=mobile
scripts/dev/test-integration.sh
scripts/dev/test-e2e.sh smoke
```

Owner-approved Actions pause: workflow definitions stay outside `.github/workflows/`; local gates are authoritative. No active workflow is created for anything in Epic 6.

## Resource Estimates

| Priority | Scenario families | Effort |
|---|---:|---:|
| P0 | 13 | ~20–34 hours |
| P1 | 8 | ~12–20 hours |
| P2 | 1 | ~2–4 hours |
| P3 / exploratory | 0 required | ~0–2 hours |
| **Total** | **22** | **~34–58 hours; ~2 weeks** |

## Exit and Quality Gates

- P0 pass rate = 100%; P1 pass rate ≥95%, and no known failing in-scope acceptance test may merge; P2 ≥90% when executed.
- Every Epic 6 acceptance criterion and every score-6+ risk has mapped planned evidence; overall mapped scenario coverage is ≥80%. Requirement coverage, not an invented code-line target.
- E6-R01 (score 9) has complete green mitigation evidence before 6.2 merges; every other score-6 risk is mitigated with an owner before its owning story closes.
- No zero-work, skipped, mock-only, or synthetic result is promoted beyond its evidence boundary. Native gaps remain pending/no-claim; no Epic 6 artifact claims native/device/frame/OS-sheet-presentation evidence.
- All story-introduced HIGH/MEDIUM and consequence-blocking LOW findings are remediated under the standing implementation loop.

## Assumptions and Dependencies

### Assumptions

1. Story 6.1 lands first; 6.2–6.4 consume its locked seam decisions (unnamed predicate, allowed inputs, structural reset) and never fork them.
2. `readEntryRow` and the `errorShareCompose`/`errorShareComposeAction` pair are consumed, not modified; the Entry Detail push site is verified, not rebuilt.
3. No schema/migration, no new dependencies, no `packages/ui-native` change is introduced by Epic 6 (radio rows and the preview bubble stay page-local per UX-DR9).
4. The owner-approved Actions pause persists; local gates remain authoritative.

### Dependencies

1. Story 4.6/4.7 precedents — stub chrome, `readEntryRow` read discipline with `cancelled` suppression, `firstReadLanded` gate, full-page `QuietError` pattern — required by 6.1.
2. `packages/domain` purity precedent (`entry-name.ts`, `palate.ts`), locked error vocabulary, and `check-purity.sh` — required by 6.2's composer.
3. Locked NFR-8 verdict vocabulary and the externalized-strings gate — required by 6.2/6.3/6.4 copy.
4. Story sequence 6.1 → 6.2 → 6.3 → 6.4 — later scenarios may plan against prior story behavior but cannot report it green before implementation.
5. Entry Detail (`entry/[id].tsx`) owns the only production push site; if Epic 6 ever adds a second, this strategy's entry-point contract must be re-opened, not bypassed.

### Risks to the Plan

- Entry Detail or the read seam changes mid-epic: re-verify the single-push-site census and the read shapes; invalidate only dependent scenarios, preserving unrelated evidence.
- The `errorShareCompose` pair is consumed by any story before 6.4: that is a strategy violation — reject at review, re-partition the arm.
- Story source or architecture changes: re-score affected risks and invalidate only dependent scenarios/evidence.

## Interworking and Regression

| Component | Impact | Required regression scope |
|---|---|---|
| `apps/mobile/app/entry/[id]/share.tsx` | Stub body replaced at 6.1; chrome clause preserved. | 4.6-C05 stub pins re-pinned with explicit 6.1 reasons; drill-in render suites. |
| `apps/mobile/app/entry/[id].tsx` | Not modified — the push site is verified, not rebuilt. | Detail action-bar suites stay byte-green. |
| `apps/mobile/src/strings/en.ts` + `content.test.ts` | Additive cells only (target labels, reason, preview label, 6.4 error arm consumed). | Byte-pin suite; externalized-strings gate. |
| `packages/domain` | 6.2 adds the composer additively through the public entry; purity scanned set unchanged. | Entry-name/palate/errors suites; purity gate; public-entry export check. |
| Store seams (`entry-read.ts`, write queue, draft, meta) | Consumed read-only; zero writes. | Read-seam suites; zero-write negative probes; migration suites untouched. |
| Catalog / Palate surfaces | Untouched. | Their suites rerun as regression only when shared files change. |
| Zero-nag registry | Gains no new prompt. | `check-zero-nag-prompts.sh` stays green unchanged. |

## Follow-on Workflows

- Run `bmad-testarch-atdd` explicitly for Story 6.1 to generate and execute the four failing red families; do not treat this strategy as RED evidence.
- Run `bmad-testarch-automate` after each story implementation for the initial coverage expansion, then later `nfr-assess` and traceability against actual evidence.

## Appendix

### Knowledge References

- `risk-governance.md` and `probability-impact.md` — scoring and mitigation thresholds.
- `test-levels-framework.md` — smallest sufficient evidence boundary.
- `test-priorities-matrix.md` — priority independent of execution cadence.
- `nfr-criteria.md` — objective NFR planning and UNKNOWN-threshold rule.
- `library-integration-mandate.md` (with `playwright-utils-mandate.md` / `pactjs-utils-mandate.md`) — consulted; scope conditions are not met by this native app, and `tea_pact_mcp: none`.

### Canonical Product References

- `_bmad-output/planning-artifacts/epics.md` at the pinned blob `8fe6ad5b` — Epic 6 Stories 6.1–6.4 (L1170–1250).
- `_bmad-output/planning-artifacts/prds/prd-forgetfuldrinker-2026-08-02/prd.md` — FR-35–FR-40, NFR-8/NFR-9/NFR-13, §4.6 privacy posture.
- `_bmad-output/planning-artifacts/architecture/architecture-forgetfuldrinker-2026-08-02/ARCHITECTURE.md` — §9 Share-out (AD-9, OQ-9, `ERR_SHARE_SEND_FAILED` never added).
- `_bmad-output/implementation-artifacts/6-1-share-entry-point-three-targets.md` — current first-story contract and evidence boundaries.
- `test-design-epic-3.md` / `test-design-epic-4.md` / `test-design-epic-5.md` — precedent structure and conventions.
- Root `AGENTS.md` — entry detail read-view contract, frozen-copy discipline, zero-telemetry/zero-nag constitution, token-optimized protocol.

Progress checkpoint: `_bmad-output/test-artifacts/test-design-progress-epic-6.md` (this run's sibling; story-by-story planned inventory status).

DOX pass: root `AGENTS.md` is the nearest owner for both generated artifacts (no child AGENTS.md exists under `_bmad-output/`). It remains unchanged because this run instantiates existing workflow and evidence contracts without changing durable repository purpose, ownership, structure, or operating rules.

**Generated by:** BMad TEA Agent — Test Architect Module
**Workflow:** `bmad-testarch-test-design`
