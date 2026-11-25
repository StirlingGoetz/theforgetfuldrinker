# Story 8.103 bounded design validation

Validated scope: `SPEC.md`, `state-transition-table.md`, `acceptance-test-plan.md`; request `app-security-remediation-20261119-r3`, registered worker `01a1f70a-24f4-7480-a787-a8247a19b10f`, source `02c3d1d4af215ee13216e43296263b763fe2e677`. **Ready for the parent's planning commit after the corrections below.** This is readiness/design validation, not a final review, ruling, execution receipt or acceptance. Exact postvalidation input/source hashes and machine checks are in `/tmp/app-security-remediation-20261119/r3/design-check/validation.json`; result is `result.json` there.

## Decisions and corrected contradictions

| Disposition | Original plan claim | Corrected contract and proving obligation |
|---|---|---|
| REJECT original S09/S02 no-start treatment; APPROVE S09-N plus refined S09 | Every rejected BEGIN attempts rollback; before-effect BEGIN can become unknown because unnecessary rollback rejects | The current guard acknowledges BEGIN only after `runAsync` resolves (`restore-replace.ts:141–147`). After rejection, before any replacement SQL/COMMIT, actual same-connection no-transaction evidence permits no-start/unchanged with **zero rollback**. Existing Expo `isInTransactionAsync()` supplies native evidence; real migrated Node SQLite uses `isTransaction`. Missing/throwing observation never means false. Active/unknown state requires one rollback; failure stays unknown. S02 separately executes before/after-effect BEGIN, unavailable/throwing observations, original-error identity, exact SQL and full prior-state checks; an isolated no-active ROLLBACK diagnostic explains why an unnecessary cleanup call is wrong. |
| APPROVE unchanged COMMIT/rollback rules | COMMIT rejection and failed rollback are unknown | S03/S04 physically execute pre-effect and commit-then-throw variants with same/fresh-connection state; S05 physically fails rollback before/after effect. Never use a no-active diagnostic or later inspection to erase either uncertainty or the original error. |
| CORRECT assertion wording | Require one BEGIN/COMMIT for every attempt | One transaction/COMMIT on success; zero COMMIT on precommit failure or cancellation, no retry. S01/S02/S09 prove exact SQL under the owned FIFO. |
| ADD explicit cleanup proof | Every-exit cleanup promise without a dedicated case ID | H01 names normal/error/SIGINT/SIGTERM and cleanup-rejection controls for only the new suite's owned resources. No shared-helper repair or inherited I01 closure. |
| REJECT broad strategy adoption; REUSE bounded parts | Earlier strategy's R3 family includes quarantine/reopen, reversible draft hold and combined projections | Reuse ASR risks, compatible fixtures, transaction/copy principles, regression families and evidence discipline. Current dispatch governs this narrower story. Broader obligations remain unclosed; no generic approval or waiver follows. |

The BEGIN refinement is narrow evidence plumbing within already planned restore-driver/flow/test files. `StoreRuntime.database` is the actual Expo `SQLiteDatabase` (`connection.ts:196–198,409–412`), passed directly by `settings.tsx:868–869`; installed Expo declarations expose `isInTransactionAsync(): Promise<boolean>`. No connection implementation, schema, lifecycle or framework change is needed. Optional structural exposure preserves retained injected-port compatibility; an absent probe follows the conservative rollback/unknown branch. Invoke as a method on the same database, not an unbound callback or another connection. Native status is read once inside the existing FIFO job. No production device-local row read is added. This branch is forbidden after acknowledged BEGIN/replacement SQL/COMMIT attempt and cannot reclassify any already-failed rollback.

## Approved transition and AC mapping

All IDs are planned families, not executed case totals. APPROVE the corrected table's 21 persistence rows (S01–S20 plus S09-N) and ten page rows (P01–P10), conditional on future proving tests. No original transition is dropped. The original overconservative S09/S02/C45-6 interpretation above is rejected.

| AC | Complete planned proof families | Normative transitions |
|---|---|---|
| R3-AC1 truthful outcomes | S02–S07; R01/R03–R05 | S02/S04/S08/S09-N/S09/S12–S19; P02–P05 |
| R3-AC2 recovery/consent | S06/S09; R01/R02/R06/R07 | S01/S03/S05/S07/S18/S19; P01/P03/P06–P10 |
| R3-AC3 atomic exact set | S01/S02/S09 | S07–S14/S16; P10 |
| R3-AC4 actual data/error proof | S01–S07/H01 | S08–S19; no UI/count assertion substitutes for raw full-state proof |
| R3-AC5 page/copy/guard preservation | S08/H01; R02/R04–R07/C01 | S06/S20; P01–P10 |

| Required outcome | Evidence threshold | Planned proof |
|---|---|---|
| precommit-unchanged | Rejected admission/no replacement, affirmative BEGIN no-start, or pre-COMMIT failure plus acknowledged rollback when begun | S02/S09; R01/R03; S09-N is mandatory, not unknown |
| committed-verified | Resolved COMMIT plus actual queued valid count equal to file, required observed `restoredCount`, zero allowed | S01/S06; R02 |
| committed-unverified | Resolved COMMIT but missing/throwing/mismatching/malformed proof or postcommit discard failure; optional valid observed count only | S06/S07; R04; no success/unchanged copy or final snapshot |
| outcome-unknown | Throwing COMMIT or failed rollback, including effect-then-throw; unclassified escape has no unchanged authority | S03–S05; R05; actual state reported separately |

Atomic replacement uses the serializer's existing fixed allowlist, parameterized present upsert/absent unconditional DELETE, inside the one entries/draft/FIFO BEGIN→COMMIT job. S01/S02/S09 cover present/absent/stray prior flags, zero/nonzero imports, both meta statement effects and negative authority. Only tests read all meta rows. Device-local keys, journal rows and timestamp remain unchanged by replacement; configured backup bookkeeping retains its separate existing authority. No postcommit metadata writer remains. R2 transport/admission and every existing 7.5 suite stay frozen except the explicitly mapped equal-or-stronger repins.

## NFR-10 and bounded canonical copy

| Claim/surface | Required behavior and future evidence |
|---|---|
| Existing unchanged sentence | Only invalid/proved precommit unchanged; S02 + R01/R03/R04/R05 negatives include visible, accessible and announced text |
| New unverified title/body | COMMIT resolved, confirmation incomplete; S06/S07 + R04/C01; no count echo or success claim |
| New unknown title/body | Indeterminate COMMIT/rollback; S03–S05 + R05/C01; no unchanged claim even if test-only inspection shows old state |
| Existing gate/success/Cancel | Frozen cells and UTC composition retained; R01/R02/C01 and 7.5 pins |
| Both recovery controls | Reuse Catalog/no params and fresh-picker/fresh-consent paths, no replay; R07 |
| Announcement/entry ownership | Exactly one composed polite outcome announcement; zero canceled/render/recovery/stale/unmounted utterances; always-enabled Restore and existing token/epoch/alive semantics; R01–R07 |

APPROVE exactly the four new title/body cells and exact bytes in the acceptance plan. C01 must pin them in `content.test.ts`, with no digit tokens, placeholders, extra CTA/announcement cells or ERR codes. The bounded UX copy-table/Errors/overlay/voice and PRD FR-48/FR-49/NFR-10 amendments are necessary before behavior ships; current canonical docs remain untouched here. Existing failure/version/reassurance/gate/verified-success bytes remain fixed. R5 privacy/feedback copy is outside scope.

## Strategy reuse, risks and skill checklist disposition

Use exactly the installed `bmad-testarch-test-design` analytical story-delta adapter. Its checklist and risk-governance, probability-impact, test-levels, test-priorities and NFR knowledge were consulted. Workflow defaults contain no hooks/facts; team/user overrides are absent. The optional resolver hit a read-only uv cache and was resolved manually; no install/escalation or additional skill was needed.

| Checklist area | Disposition |
|---|---|
| Prerequisites/context/requirements | PASS for bound story delta: five ACs, committed source, parent scope, canonical FR-47/48/49/NFR-10 and existing coverage inspected |
| Risk assessment/mitigation/owners | PASS by bounded reuse: ASR-04 DATA 3×3=9 → S01–S07/S09/R01–R05/R07/C01; ASR-02 TECH 2×3=6 → S08/R06; ASR-07 OPS 2×3=6 → H01/source-bound receipts. Future registered implementer/reviewer owns proofs before candidate review; no risk relabeling or mitigation-complete claim |
| NFR planning | PASS for truth/atomicity/cleanup evidence design; existing numeric transport/drain bounds untouched. New performance thresholds/estimates UNKNOWN and unnecessary here; no NFR audit verdict |
| Coverage/levels/fixtures/priorities | PASS: real migrated in-memory/file-backed SQLite proves data; composed Settings proves UI; content pins prove copy. Ten SQLite/harness families, seven render families, one copy family; variants must be individually named before RED. Integration and render complement distinct oracles |
| Execution strategy/entry/exit | PASS design only: existing truncated mobile Node/render wrappers, focused then retained/full host lanes, executed meaningful RED before production; positive authoritative counts, no skipped/zero-work or cleanup-green failures. All mandatory cases must pass; no generic percentage waiver |
| Output/consistency/accountability | PASS after corrections; exact hashes/checks external, parent planning commit and fresh ATDD handoff below. No lifecycle/status/Git action by this leaf |
| System/two-document/browser/API/Playwright/Pact/tool setup/hosted schedules/team staffing/calendar estimates | Not applicable to this explicit offline mobile story-delta; existing shared strategy supplies context. No new framework, hosted Actions, default skill output or generic human checkpoint is authorized |
| Native/full-system/acceptance assurance | WARN/open: current task proves none. Device absence, blocked integration, Expo diagnostics, unresolved Zod, R1 undelivered and broad R3 architecture obligations remain explicit |

The epic strategy is reused as an unchanged baseline, **not** a fresh independent approval or a test receipt. Its prospective D6/J3/device/full-architecture claims remain pending; narrow Catalog navigation alone does not prove healthy-store recovery. The exact carried findings remain `trace-01` blocking/REJECTED (`fullS1Qualified=false`, missing whole census, five failed watchdog observations) and `tq-r2-i01-signal-cleanup` pre-existing/blocking/CARRIED-CONTESTED. Their file/hash is preserved in validation evidence; no functional R3 result closes either.

## Parent handoff and DOX

No unresolved design ambiguity remains within the authorized four-outcome/atomic-meta scope. Implementation must report a failing or unsupported native-status binding instead of substituting a false probe, normalizing rollback messages or expanding store recovery. Current installed declarations and actual runtime composition support the planned binding; its execution remains unproven until S02.

Parent next commits the corrected three inputs plus this design check, then binds a fresh ATDD leaf to their exact committed hashes and this source. Enumerate every variant/transition, establish actual migrated SQLite/no-start and new-suite cleanup helpers, execute meaningful RED only through existing wrappers and freeze the executed receipt. Then production consumes that frozen matrix. Full host Node/render, loop checks, candidate preflight/exact native qualification and later independent reviews remain parent-owned gates; known blocked integration must not become PASS. No device, production edit, test execution, commit or ruling occurred here.

DOX pass: committed root `AGENTS.md` owns these planning paths; no intermediate/child AGENTS or new durable boundary exists. Root and every child index intentionally remain unchanged under this assignment. Later already-authorized narrow restore-wording replacement belongs to the production/root owner, as specified in the acceptance plan. Historical broad architecture/strategy, canonical docs, carried findings and unrelated source remain unchanged.
