---
runScope: story
runKey: story-backlog--story-8-102-bounded-restore-admission
storyId: story-8-102-bounded-restore-admission.md
storyKey: !!str backlog--story-8-102-bounded-restore-admission
ticketRef: story-8-102-bounded-restore-admission.md @ _bmad-output/backlog
storyFile: _bmad-output/backlog/story-8-102-bounded-restore-admission.md
atddChecklistPath: _bmad-output/test-artifacts/atdd/atdd-checklist-backlog--story-8-102-bounded-restore-admission.md
workflowStatus: completed
stepsCompleted: [step-01-preflight-and-context, step-02-generation-mode, step-03-test-strategy, step-04-generate-tests, step-04c-aggregate]
lastStep: step-05-validate-and-complete
lastSaved: '2026-11-19'
workflowType: testarch-atdd
generatedTestFiles:
  - apps/mobile/src/services/backup/restore-security.test.ts
  - apps/mobile/src/services/backup/restore-security-resource.test.ts
  - apps/mobile/src/services/backup/restore-security-sqlite.test.ts
  - apps/mobile/src/services/backup/restore-transport.render.test.tsx
inputDocuments:
  - _bmad-output/test-artifacts/test-design/test-design-story-8.102.md
  - _bmad-output/planning-artifacts/app-security-remediation-20261119/r2-sec01-plan/SPEC.md
  - _bmad-output/planning-artifacts/app-security-remediation-20261119/r2-sec01-plan/acceptance-test-plan.md
  - _bmad-output/planning-artifacts/app-security-remediation-20261119/r2-sec01-architecture/ARCHITECTURE-SPINE.md
  - _bmad-output/planning-artifacts/app-security-remediation-20261119/r2-sec01-architecture/transport-validation-state-table.md
migratedFrom:
  path: _bmad-output/test-artifacts/atdd-checklist-8.102.md
  storyId: '8.102'
  storyKey: '8.102'
  storyFile: _bmad-output/test-artifacts/test-design/test-design-story-8.102.md
  atddChecklistPath: _bmad-output/test-artifacts/atdd-checklist-8.102.md
resolvedSources:
- original: _bmad-output/test-artifacts/test-design/test-design-story-8.102.md
  current: _bmad-output/test-artifacts/test-design/test-design-story-8.102.md
  status: resolved
- original: _bmad-output/planning-artifacts/app-security-remediation-20261119/r2-sec01-plan/SPEC.md
  current: _bmad-output/planning-artifacts/app-security-remediation-20261119/r2-sec01-plan/SPEC.md
  status: resolved
- original: _bmad-output/planning-artifacts/app-security-remediation-20261119/r2-sec01-plan/acceptance-test-plan.md
  current: _bmad-output/planning-artifacts/app-security-remediation-20261119/r2-sec01-plan/acceptance-test-plan.md
  status: resolved
- original: _bmad-output/planning-artifacts/app-security-remediation-20261119/r2-sec01-architecture/ARCHITECTURE-SPINE.md
  current: _bmad-output/planning-artifacts/app-security-remediation-20261119/r2-sec01-architecture/ARCHITECTURE-SPINE.md
  status: resolved
- original: _bmad-output/planning-artifacts/app-security-remediation-20261119/r2-sec01-architecture/transport-validation-state-table.md
  current: _bmad-output/planning-artifacts/app-security-remediation-20261119/r2-sec01-architecture/transport-validation-state-table.md
  status: resolved
---

# Story 8.102 R2 / SEC-01 ATDD authorship checklist

Historical authorship boundary: **not executed by author; final actual execution recorded in private checkpoint**. This document records the frozen scaffold's authorship, not a live execution result. Root-owned source-bound private execution/context checkpoints hold subsequent results; this checklist and tests require no postexecution edit. Authorship/compilation is not an executed RED or freeze receipt. No pass receipt represents actual RED.

Author `01a1f4da-06b4-7f22-a714-27670ea60904`, registered approval9/revision40; root/coordinator and source are supplied by dispatch. Verified before edits: branch `codex/app-security-remediation-20261119-r2`, HEAD `74ebb3e6cc28369a80b5be1fdf6978067092735f`, tree `ee0d4d3c0d0a7c2cb44f20b1778a2bdc997c8f22`. Primary checkout read-only; R1 immutable/undelivered; R3–R5 excluded. Route codex/primary-high/gpt-6.1-sol/high; observed effort/internals/usage/quota null.

## Criterion registry (supplied IDs, source order)

No AC is renumbered. All five IDs have `idSource: supplied`; the text below is copied from the approved acceptance companion. ASR-03 applies to all groups; ASR-07 additionally applies to observations, cleanup and provenance. P0 for functional/resource/state cases; P1 for conditional dependency evidence.

| Existing AC | Required invariant and proving cases | Requirements / risk |
|---|---|---|
| R2-AC1 | Reject above-budget bytes before decode/full allocation. Cover exact B, B+1, multibyte text with fewer code units than bytes, unavailable/zero/inaccurate size, growth, short reads, open/read/close failure. Count actual bytes and prove close on every opened-handle exit. | FR-48, BETA-FR3/BETA-NFR1; SEC-01 resource exhaustion |
| R2-AC2 | Reject excessive nesting and malformed/high-error shapes without unbounded issue arrays or recursive traversal. Preserve admitted-input version precedence, strict envelope/key order, counts, unique IDs, vocabulary, timestamps, sliders and allowlisted exact-"1" meta semantics. No confirmation or store writes on rejection. | FR-48/NFR-14; E7-R01/R07 |
| R2-AC3 | Locked serializer round trips: empty backup, 512 rows, long uncapped free text, all 70 bundled tags plus 500+ custom/retired IDs, Unicode/escapes and boundary-valid values. Preserve values/order, NULL versus zero and stored dates. No independent flavor-count cap; over-transport producer files reject without truncation. | NFR-14; denial of legitimate recovery |
| R2-AC4 | Only conditional exact Zod 4.6.5→4.6.6 admission through Project 017 with registry/graph/policy, receipt, lock and VEX evidence. Otherwise retain the advisory unresolved and implement bounded fail-fast validation. No suppression or unrelated upgrades. | SEC-01 audit HIGH / local MEDIUM; dependency gap |
| R2-AC5 | Oversize, deep, malformed and high-error cases prove real migrated SQLite entries/draft/meta unchanged, pending draft continuity, no replacement authorization and measured memory/time/work bounds. Valid controls demonstrate the protection actually permits restoration. | FR-48/NFR-14; mock-only false assurance |

## Authored executable surface and remaining coverage

U = `restore-security.test.ts`; S = `restore-security-sqlite.test.ts`; T = `restore-transport.render.test.tsx`; R = `restore-security-resource.test.ts`. Test-support files share the `.test.` exclusion convention. All existing tests/assertions/names remain unchanged. No proposed/unimplemented export, import-failure guard, TODO, skip or placeholder oracle is introduced.

| Transition | Authored seam / oracle | Additional design obligation at authorship |
|---|---|---|
| T01 | T cancel/rejected/default-picker missing URI, zero constructor/read/count/effects | Later explicit repick sequence |
| T02 | T advertised B+1/huge, no eager/read/open/decode | Allocation-size instrumentation |
| T03 | T absent/zero/null/NaN/negative/unsafe/string/throwing sizes; valid gate | Native/provider behavior |
| T04 | T actual default deferred File class, explicit `r`, file/content URI, one owner | Native qualification |
| T05 | T constructor/open failures; zero phantom close | Existing source controls retained |
| T06 | T opened handle oversize, unknown metadata in T03 | All independent handle-size permutations |
| T07 | T one-byte/irregular/full reads and exact request formula; isolated native-onebyte-B/irregular-B | Raw retained/copy/chunk high-water cannot be observed through current public seam |
| T08 | Isolated T native-Bminus1/native-B/native-Bplus1: decision, actual returned bytes, EOF/sentinel/decode | Copied/raw sentinel-retention instrumentation; byte-refusal close-throw variant |
| T09 | T empty-source EOF, short-read positives and exactB child | All EOF positions |
| T10 | T first/middle read throw, null/array/DataView/over-return; close1/no decode/count | Sentinel-read failure case |
| T11 | T changing/under/overreported File/handle sizes, no reopen | Independent growth/shrink permutations |
| T12 | T close-before-decode positive; decoder has closed/EOF observation | Exact full event-order trace |
| T13 | T close throws after EOF/read failure, attempts1/no admission; owned double destroyed | Refusal after byte sentinel and native release proof |
| T14 | T actual installed Expo decoder, streaming fatal/ignoreBOM/flush, non-BMP/embedded U+FEFF; independent decoder positive | Join and raw-storage counters |
| T15 | T bad continuation/overlong/surrogate/out-of-range/truncated sequences/BOM prefix; isolated early/middle/late faults | Exact emitted decoder-stage prefix instrumentation |
| T16 | R B-1/B/B+1 and multibyte B/B+1 in fresh measured Node process | Saturating recount inspected-prefix count |
| T17 | U depth5/9 with version1/2 must parse0; true depth4 producer preserves quoted brackets; T native depth5/9 | Exact opening5 scan-prefix count |
| T18 | U malformed JSON/leading and whitespace+BOM; T native split-BOM; isolated malformed-nearEOF | Complete malformed number/root/escape corpus |
| T19 | U admitted unsupported-version bad-key/bad-row and missing version controls | Row-visits0 instrumentation |
| T20 | U count mismatch requires row-reads0; format/count/container/meta/journal/extra-key/duplicate-ID refusals; isolated wide keys | >100000 count-before-traversal, bounded first-surplus key-yield proof |
| T21 | U early/middle/late tag slots, exact first-invalid indexed read prefix; progressing-valid positive | Scalar/row/date/verdict matrix; aggregate/scalar-only issue/V/W observations |
| T22 | U real serializer empty/1/512 rows, 70+501+empty flavors, uncapped text, unknown types, NULL/zero/date/Unicode; S real count1/FIFO1 gate | Full producer boundary-field corpus |
| T23 | S actual validator, migrated SQLite and composed flow; deep/malformed/higherror zero attempted effects/full values/types/draft/meta; validA-invalidB-stale confirm; failed count | Oversize through isolated real-SQLite child; gate-composition throw |
| T24 | S original pending draft tail after reject/canceled gate, plus untreated control; only ordinary UPSERT/FIFO permitted | Cross-control exact updated_at clock binding; same-flow page abandonment has no explicit cancel API |
| T25 | S real explicit confirmation and exact returned stored values plus all SQL typeof columns; positive SQL/transaction/draft/writer observations | Full 512-row confirmation matrix, independent data review |
| T26 | T slow progressing clock double, no next read beyond budget; child watchdog hard failure | Opaque native latency unqualified |

The table distinguishes authored arms from incomplete branches; it is not full T01–26 acceptance. Existing current public seams cannot expose the complete S1 own-code census, scalar-only transient issues, retained reason/graph lifetime, accumulator copy/raw/chunk or join/recount/depth prefixes. No product instrumentation/export is invented, no counter is estimated, and no hardcoded-null assertion is presented as a behavioral RED. `internalSchedule: null` in resource diagnostics explicitly records this gap. These missing observations block acceptance even if every authored test later passes.

## Frozen resource and producer authority

S1 in the approved table is the ONLY resource/work/issue authority: B=33,554,432 inclusive, C=65,536, D4/root1, V≤64+32E+F+K and W≤16(B+E+F+1), ≤32 transient issues in ONE scalar-only call, one retained fixed reason. E/F offered-slot metadata and exact first-failure prefixes remain required. No free-text or flavor-count cap, tag normalization, truncation, new ERR/copy or log of text/URI/provider errors is authorized.

Isolated Node and existing-Jest children use the selected S1 Linux/x64 Node24.18.0/V8/binary hash, with fresh readiness/start/result protocol. Host/binary mismatch is a named environment blocker, never product RED. Input materialization begins after R0/H0/start. H1 is kernel lifetime maxRSS; delta=max(0,H1-R0), never H1-H0. Both incremental TOTAL-RSS predicates (384MiB and 512MiB), elapsed≤5000ms, valid-producer admission, child exit and cleanup are asserted. Parent watchdog, Linux RSS monitor and owned-child kill/reap prevent an uncontained hostile trial. Missing result/OOM/signal/watchdog/ceiling/cleanup is a named failure, never safe refusal. Partial observations are not S1 qualification; no native/Hermes/heap-peak claim follows. Resource receipts also require exact cgroup/flags/harness/API/candidate/fixture hashes before qualification; these bindings remain an explicit continuation gap.

The default adapter is exercised WITHOUT `readFile`; File.text/bytes/arrayBuffer/writable operations throw and count prohibited access. The double does not implement a successful eager read. The decoder delegates to the installed Expo implementation. U/S injected text compatibility remains a separate proof. Fixtures are synthetic, deterministic, generated through actual `serializeSnapshot`; exact-sized files are generated only inside isolated children. Child facts currently check count/scalars; the U/S exact-fact controls carry the fuller oracle, so isolated boundary value/type/order equivalence still needs completion.

## Real database and cleanup oracle

The additive helper reuses `buildScenario`/actual migrations/FIFO/DraftRuntime but overrides BOTH scripted validation and count with the actual validator and queued SQLite count. It seeds every entry column, persisted singleton draft and sorted record/device/journal metadata. Full rejection snapshots include each column value and `typeof`, deterministic entry order, draft payload/types and all metadata. Lowest `db.prepare(...).run` and `db.exec` observations catch writes/transactions even if rolled back; separate meta/draft/FIFO/writer/provider/count counters must stay zero on settled rejection. SELECT-only oracle operations are permitted. Pending-tail tests reset observations before ordinary delivery and demand exactly one original draft UPSERT and FIFO enqueue, rather than impossible total-zero SQL. Valid confirmation positively exercises mutation instrumentation.

Teardown is registered before scenario acquisition; after/finally restore mocked methods, release held commit gates, settle owned queue/core/draft work, restore the prior writer object, close/destroy the owned in-memory DB and exact helper scratch directory. Signal listeners trigger owned cleanup; isolated parent signal/watchdog handling kills and reaps only its child. SDK tests restore clocks/decoder/mocks and destroy owned doubles, including deliberate close failures. Cleanup failure remains named RED. Interruption and teardown behavior is authored, not execution-qualified.

## Negative plant handoff (not applied or executed by author)

After an authorized implementation exists, independently plant and restore exactly one source mutation, entering the SAME existing wrapper/lane. Existing executable assertions are the kill arms; a loader/runtime failure is never a kill. Preserve source bytes/hashes before each plant and restore in finally/signal cleanup. No plant implementation is authorized in this authoring phase.

| Plant | Exact executable arm / intended failed marker |
|---|---|
| P01 eager whole-file read | T02/T03/T04/T08 default-adapter `R2-NATIVE-NO-EAGER` / `R2-RES01-NO-EAGER`, prohibitedFullRead1 vs0 |
| P02 remove actual-byte/sentinel gate or off-by-one | R direct-multibyte-Bplus1 `R2-T16-BYTE-DECISION` / `R2-T16-PREPARSE`; T native-B/native-Bplus1 `R2-T08-EXACT-B-EOF` / `R2-T08-SENTINEL` |
| P03 remove depth guard/count quoted brackets | U depth5/9 `R2-T17-PREPARSE`; depth4 quoted-bracket positive `R2-T17-DEPTH4-PRODUCER` |
| P04 aggregate safeParse/continue after bad tag | U tag0/tag3 `R2-T21-PREFIX`; exact issue/V/W/aggregate-call arm still requires observation support |
| P05 missing finally/close ignored/writable open/per-short-buffer retention | T04/T07/T10/T13 close/mode/no-gate assertions; retention arm still requires observed raw/chunk counters |
| P06 caps/normalization/producer-envelope change | U T22 `R2-T22-PRODUCER-ADMITTED` / `R2-T22-EXACT-FACTS`; S T25 `R2-T25-EXACT-STORED-FACTS` / `R2-T25-ALL-SQL-TYPES` |
| M01 prevalidation write+rollback/meta/draft/writer/provider mutation | S T23 `R2-T23-ZERO-ATTEMPTED-EFFECTS`; T24 pending-tail and T25 positive-instrument controls |

## Conditional dependency evidence and continuation

R2-AC4 retains Zod4.6.5 and explicitly **unresolved GHSA-mrhx-c7xc-m3w5** at authorship. No registry/graph/age/lock/OpenVEX admission, upgrade or clean-audit claim is authored. Only Project017-supported exact admission may change that branch.

Next authorized sequence: root final10 closes descendants, commits ONLY the frozen scaffold, executes existing wrappers against those bytes and records meaningful named RED OR precise blocker with actual source/counters/raw logs in PRIVATE evidence. Then ONE initial bounded automation pass with a fresh skill precedes implementation. Complete uncovered branches/observations and independently verify plants, security/privacy, migration/data, test quality, code/acceptance, trace, external/shared API and conditional infrastructure before any ruling. Initial automation, implementation, reviews, qualification and release-skill ruling were NOT performed by this author. Checkpoint: `R2-SEC01-PREIMPLEMENTATION-APPROVAL-CAP`; no approval11, push, PR, release or delivery claim.

## Static authorship checks and DOX

Original source assertions/files are untouched; new Node/Jest tests import existing production exports. Installed declaration signatures were read before authoring; Jest globals remain first with a stripped declaration fence. Author formatting and type analysis are separate from test execution. The actual compiler result is RED: normal worktree typecheck cannot resolve its uninstalled bases/dependencies; targeted analysis using absolute existing bases/installed declarations also exits1 at installed Expo `src/legacy/FileSystem.ts:559`, TS2375 `DownloadPauseState.resumeData` / exactOptionalPropertyTypes. Own new files having no reported diagnostics does NOT make any whole or scoped typecheck pass. No suppression/dependency repair is applied. Exact command/source/log bindings are in the private author checkpoint, including final postformat bytes.

Root AGENTS.md is the only applicable owning DOX for these paths. It is intentionally unchanged: this request-specific test scaffold establishes no implemented production/resource/workflow contract, and the assignment forbids AGENTS edits. No child/index change is needed. A later authorized implementation owner must reconcile historical root Story7.5 resource/version wording with approved S1 after actual implementation.

## Actual installed-skill adaptation

One skill only: `/workspace/.agents/skills/bmad-testarch-atdd/SKILL.md`. Actual workflow resolver exit0, empty hooks/facts; English/mobile config and Create analytical steps/template/checklist applied headlessly/sequentially. User authorization overrides generic skip/one-primary-leaf restrictions: active executable regressions and separately named valid controls are required. No Playwright/Pact/API/browser generation is relevant to these local mobile seams. No delegated worker, generic renderer/workflow.md, framework setup, lifecycle write, effort estimate or human presentation/handoff is added. Original R1/Epic7 freeze suites remain unchanged; generated.opencode/commands integration RED remains unwaived and was not rerun.

## Approved a+c harness reconciliation

[The bounded resolution](../../planning-artifacts/app-security-remediation-20261119/r2-sec01-resolution.md) and its complete125→138 name mapping amend only size/partition selection and exact SDK-double definitions preload before ready/R0/start. Retain51 Node/5 automation and all48 non-resource render cases; amended native resource34 gives82 render, including2 explicit Unicode rollover controls. Original one-byte-B is explicitly FAILED/unqualified, never skipped/waived/PASS; original S1/all-partition timing remains unproven. Retain all P01–06/M01 contracts and every other safety, resource, work, state and fact assertion. New preload/copy/rollover/retention/sentinel oracle plants require exact restoration and focused GREEN; whole V/W/issue observations and independent reviews remain pending, not inferred from passed timing. Parent owns full-host validation after the leaf freeze; no typecheck/native/release assurance follows.
