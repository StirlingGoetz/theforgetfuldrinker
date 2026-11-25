# R3 acceptance and implementation handoff

Request `app-security-remediation-20261119-r3`; story `8.103`; source HEAD `02c3d1d4af215ee13216e43296263b763fe2e677`, tree `8a5d8bbb9a168360d85468ca54c9eb694ff3b9c7c`. This is a plan, not a test receipt or approval. Parent independently validates this plan/table, then commits the planning artifact before ATDD/production. No test, product change, Git commit, device action or canonical-document edit was performed by this planning leaf.

## Frozen scope and source facts

SEC-03 remains MEDIUM; SEC-04 remains LOW advisory, now addressed narrowly by the atomic fixed-meta replacement. Preserve the four classifications and all ten-column transitions in `state-transition-table.md`.

- `restore-replace.ts:103–166` currently accepts entries only; its guarded raw-driver FIFO transaction excludes meta and returns `committed | cancelled`, preserving original thrown errors.
- `restore-flow.ts:374–409` currently performs a second, postcommit exact-set meta loop; `438–461` catches replace errors and postcommit proof failures into the same binary failed outcome. A count mismatch currently still becomes success.
- `settings.tsx:907–920,1010–1042,1321–1348` routes those failures through the unchanged sentence and its announcement. New outcome handling must replace this generic confirm-failure fallback.
- `serializer.ts:32–46` already exports the fixed record key and device exclusions. Do not introduce a second independently maintained allowlist or change serializer bytes.
- `restore-replace.ts:141–147` sets `open` only after resolved BEGIN; a before-effect injected rejection opens nothing. Installed Expo `SQLiteDatabase.isInTransactionAsync(): Promise<boolean>` and Node `DatabaseSync.isTransaction` expose actual connection state. `StoreRuntime.database` is the native SQLiteDatabase (`connection.ts:196–198,409–412`), already passed unchanged by Settings; no connection-file edit is required. Restore driver types may expose this existing method optionally for retained injected-port compatibility; absent/throwing status is unknown, never false.
- `restore-sqlite.test.helpers.ts:217–220` migrates an in-memory `node:sqlite` database. Its COMMIT fault at `350–373` throws BEFORE `db.exec("COMMIT")`; this does not prove commit-then-throw. Existing full-row fingerprint at `481–486` is useful, but its synchronous cleanup at `574–577` proves no general signal-cleanup claim.

Future implementation files: `apps/mobile/src/data/restore-replace.ts`, `apps/mobile/src/services/backup/restore-flow.ts`, `apps/mobile/app/settings.tsx`, `apps/mobile/src/strings/en.ts`, the tests/support listed below, the two canonical documents and narrowly owned root DOX wording. Update restore-local source comments/types describing replaced semantics. `apps/mobile/src/data/meta.ts` behavior and all unrelated consumers remain unchanged; if its restore-specific documentation is touched, only remove the stale assertion that restore still uses direct postcommit `MetaStore.delete`.

## Test placement and execution boundaries

Add focused tests at:

- `apps/mobile/src/services/backup/restore-outcomes-sqlite.test.ts`: S01–S09 using actual migrated SQLite, production `runRestoreReplace`/`createRestoreFlow` and real FIFO.
- `apps/mobile/src/services/backup/restore-outcomes-sqlite.test.helpers.ts`: only this suite's fixtures, raw-driver fault wrapper and owned cleanup; `.test.helpers.ts` remains outside discovery. Use `MIGRATION_CHAIN` without copying/changing migrations.
- `apps/mobile/app/settings-r3-restore-outcomes.render.test.tsx`: R01–R07 over real Settings, existing announcement serializer and composed flow/driver fault boundary. A mocked final result alone cannot prove the flow's phase classification.
- `apps/mobile/src/strings/content.test.ts`: C01, exact new copy bytes and digit-token absence. Retain old restore pins in `services/backup/structure.test.ts`.

Use isolated in-memory migrated SQLite for statement rollback cases and a task-owned file-backed migrated SQLite database for fresh-connection COMMIT/reopen cases. The current in-memory helper cannot establish persistence after reopen; do not claim it does. Prefer new owned support over changing R2/shared cleanup helpers. Seed synthetic fixtures only, with distinct old/new IDs, logged/activity timestamps, null/zero sliders, verbatim custom/retired tags and different draft/flag state. Test inspection may read all meta rows; production replacement may not read device keys.

Capture a normalized before/after projection of every stored entries column, draft singleton and all meta rows, with explicit timestamp/flag presence and SQL value/null semantics. Assert exact SQL/params and one BEGIN/COMMIT on success under one FIFO transaction owner (zero COMMIT on precommit failure/cancel, no COMMIT retries); a matching count alone proves neither atomicity nor contents. Isolate replacement's timestamp oracle from existing configured backup bookkeeping: use unconfigured/no-mutation writer ports for the isolated restore tests and separately preserve configured drain/final-write behavior. Existing backup authority can refresh timestamp; do not misattribute that write to replacement or claim whole-flow timestamp immutability.

Every new fixture owns and joins its queued work, closes each owned connection and destroys only its exact scratch directory on success/failure/interruption. Cleanup failure is a named RED. New file-backed suite support must register its own bounded SIGINT/SIGTERM/enclosing-resource teardown, release fault barriers in finally, remove its listeners and report inability to settle/destroy. Exercise that suite's teardown through the approved wrappers/enclosing owner; do not modify shared I01/R2 helpers or claim the carried I01 interruption finding closed. Reset any process writer override only after its jobs settle. Fault-test rollback-failure teardown is test-owned and never evidence that product rollback succeeded.

## Mandatory real SQLite cases

Every ID is a future proving obligation with Given/When/Then acceptance. Each matrix variant must be a separately named execution, not a silently skipped branch. S01–S07/S09 and H01 are P0 (ASR-04/ASR-07 data integrity/consent/cleanup); S08 is P1 regression (ASR-02/ASR-07). R01–R05/R07/C01 are P0 truth/consent, R06 is P1 accessibility/ownership. These are priorities, not schedules; all are mandatory. Future registered ATDD/implementation leaves own proofs before candidate review; parent owns progression. No runtime/effort estimate is fabricated.

| ID / AC | Given | When | Then / required oracle |
|---|---|---|---|
| R3-S01 / AC3, AC4 | Real migrated old entries, draft, fixed flag; every device-local key plus a journal marker seeded | Restore nonempty and zero-entry snapshots, flag present and absent; also old flag absent/present/stray | Exactly one guarded transaction changes entries/draft/fixed flag together. Present exact-1 upserts; absence unconditionally deletes only the fixed key. All device rows and `backup_last_timestamp` byte-identical. Builders pure/parameterized, no direct meta writer, nested enqueue or second transaction. Resolved COMMIT + matching actual count gives verified with observed count, including zero. |
| R3-S02 / AC1, AC3, AC4 | Full normalized old-state oracle and real driver | Inject before-effect and after-effect failure at BEGIN, entries DELETE, first/last INSERT, draft DELETE, and fixed-meta upsert/DELETE (present/absent variants); also failure immediately before COMMIT invocation without invoking COMMIT | BEGIN-before-effect: actual same-connection status is false, no replacement SQL or ROLLBACK is issued, full prior state remains and result is precommit-unchanged. BEGIN-after-effect: execute real BEGIN then throw; actual status is true, one acknowledged rollback restores full prior state and yields precommit-unchanged. For active/unavailable/throwing status, attempt rollback once; failure remains unknown and preserves the original BEGIN error, including a no-active-transaction diagnostic. After acknowledged BEGIN, every pre-COMMIT statement fault requires acknowledged rollback for unchanged. Preserve original error identity over both status/rollback errors. Assert actual driver status, SQL trace and full entries/draft/meta, not a hard-coded false probe. Never label an invoked throwing COMMIT as this precommit case. |
| R3-S03 / AC1, AC4 | Confirmed flow over file-backed migrated SQLite | COMMIT wrapper throws BEFORE executing real COMMIT; actual rollback then resolves | Outcome unknown, original error retained at data seam, no postcommit discard/proof/final write. Actual queries and fresh connection show old entries/draft/meta. Outcome remains unknown despite successful rollback/test-only proof. |
| R3-S04 / AC1, AC4 | Same real file-backed database | Wrapper executes actual COMMIT successfully, THEN throws the injected original error; attempted cleanup rollback may report no active transaction | Outcome unknown, never unchanged/verified. Query before close and fresh connection after close show replacement entries, absent draft and exact fixed flag. Device rows/timestamp unchanged by replacement. Error identity is the COMMIT error, not cleanup rollback error. This must execute SQLite COMMIT, not merely mark a fake outcome. |
| R3-S05 / AC1, AC4 | Real partial transaction and distinct primary/rollback errors | A pre-COMMIT statement fails, then rollback throws before-effect; separate variant executes real rollback then throws | Outcome unknown in both; original rejection is strictly the primary object. Inspect actual same-connection state and fresh reopened durable state separately; do not infer durable commit from uncommitted reads. Test-owned cleanup settles/ closes/destructs its resource even on failure. |
| R3-S06 / AC1, AC2, AC4 | COMMIT actually resolved, replacement entries/draft/flag verified with raw SQL | Postcommit queued count throws; separate mismatch larger/smaller and malformed-count cases; paired matching zero/nonzero controls | Throw/mismatch/malformed → committed-unverified; only an actual valid observed count is optional, never an echo. Raw real DB proves replacement persisted, including after reopen. No rollback/replacement replay/final snapshot for unverified. Matching controls alone yield committed-verified with required observed count. |
| R3-S07 / AC1, AC4 | COMMIT resolved and real replacement persisted | Existing postcommit discard seam throws | Committed-unverified, no unchanged assertion, no fabricated count, no rollback/replay/final snapshot; raw DB still proves replacement. Do not introduce a reversible draft-hold API in this bounded change. |
| R3-S08 / AC5 | Existing process writer and drain fixtures | Held writer, rejected settle, coalesced straggler, four-attempt exhaustion, then verified restore and configured final write failure | Existing drain order/bounds and silent counters remain. No writer/provider I/O within FIFO transaction, no second writer. Verified result stays verified after silent backup failure; preserve existing timestamp-only final-write authority. Existing exhaustion residual remains explicit. |
| R3-S09 / AC2, AC3 | Direct replace input and recording real-driver boundary | Extra/device-local meta key, invalid fixed value, builder failure or job-start cancellation | Invalid internal input fails before BEGIN; cancellation emits no replacement SQL and remains silent. Allowlist cannot grow through imported object keys. No device-key access, no nested transaction, original rejection preserved. |
| R3-H01 / AC4, AC5 | This suite's exact owned scratch, connection, FIFO jobs, barriers and writer override | Normal exit, injected assertion failure, SIGINT and SIGTERM while one owned job is held; separate cleanup-rejection control | Enclosing owner releases barriers, joins jobs, closes connections, destroys only owned scratch, restores writer after settlement and removes listeners on every path. Cleanup fault is named RED; teardown cannot return green with a live job or resource. Exercise only through existing wrapper/enclosing owner; no shared I01/helper repair or general interruption-closure claim. |

S02 also includes an isolated migrated-SQLite diagnostic control: with actual `isTransaction === false`, direct test-owned ROLLBACK must reject because no transaction is active. That control explains the no-start branch; it is not passed through product classification and never excuses a real rollback failure. Product no-start requires zero ROLLBACK calls.

S02's before/after-meta cases must physically apply or refuse the SQL before injecting the error; a `meta.set` mock after COMMIT is the old defect and cannot satisfy these cases. If direct builder validation supplies malformed input tests, retain all R2 validator precedence/resource/copy behavior unchanged.

## Composed Settings, copy and recovery cases

| ID / AC | Given | When | Then / required oracle |
|---|---|---|---|
| R3-R01 / AC1, AC2 | Real Settings + real flow, invalid generic/version and canceled/failed picker inputs | Pick/validate settles | Existing invalid title/reason/version/reassurance and Try another file bytes unchanged; only precommit invalid announces the existing composed cells. Canceled/failed picker: zero file/store writes and zero announcement; no uncertain panel. |
| R3-R02 / AC2, AC5 | Valid real gate, matching database count (zero/nonzero) and canceled gate controls | Confirm or Cancel | Gate title/body/m/n/UTC date/actions byte-green; verified success title/count/date and existing one announcement byte-green. Cancel stays zero-write/silent. Existing Catalog route has no params. |
| R3-R03 / AC1 | Actual rejected BEGIN with affirmative no-start, or pre-COMMIT statement error with acknowledged rollback | Current outcome reaches page | Existing precommit failure panel and composed reassurance only after phase proof. Error code never renders. Pair with raw database prior-state oracle. |
| R3-R04 / AC1, AC5 | Actual resolved COMMIT with count throw/mismatch or postcommit discard throw | Completion reaches current page | Unverified title/body, both existing CTAs, exactly one polite announcement from those title/body cells. No unchanged sentence, old generic invalid title/reason, success title/count/date or invented count in visible/accessibility/announcement channels. |
| R3-R05 / AC1, AC5 | COMMIT before/after-effect throw or rollback failure; separate unexpected escape without reliable phase evidence | Completion/catch reaches current page | Distinct unknown title/body, both existing CTAs, one polite announcement from those cells. No unchanged/success claim. A known resolved-COMMIT escape maps to unverified; unclassified escape never defaults to unchanged. |
| R3-R06 / AC2, AC5 | Each new outcome held at a controllable await; existing operation token and pending taps | Unmount/supersede then release; repeat entry tap while busy | Await actual settlement: zero obsolete setters/announcements, no ghost picker, only owner's token released, existing pending-change-before-restore semantics. Restore entry remains rendered/enabled in A/B/E/gate/success/invalid/unverified/unknown, with fixed slot, target size, merged accessible element and existing spinner behavior. |
| R3-R07 / AC2, AC5 | Both new panels and existing invalid/success controls | Press Catalog, Try another file or header back | Catalog → exactly `/(tabs)/catalog`, no params; retry → one new picker then fresh confirmation, no automatic old replacement replay; back → existing one no-param back. Re-render/navigation/cancel announce nothing. About remains present; overlays replace only sections 2–3. |
| R3-C01 / AC5 | New string cells and canonical amendment | Content/render assertions run | Exact four bytes below, one occurrence each, no digit tokens/placeholders or new ERR/CTA/announcement cells. Frozen failure/version/reassurance, gate and verified-success bytes stay pinned. |

Tests inspect actual announced strings and call count through the existing serializer. Do not add a parallel live-region announcement that duplicates the existing announcer. Native spoken output/assistive-technology traversal is not established by render tests.

## Exact additive copy and canonical amendment

Add only these four `en.ts` cells and byte-pin them in `content.test.ts`:

| Cell | Exact bytes |
|---|---|
| `settingsRestoreUnverifiedTitle` | `Restore applied` |
| `settingsRestoreUnverifiedBody` | `Your backup was applied, but confirmation could not finish. View your catalog to check your record.` |
| `settingsRestoreUnknownTitle` | `Restore result unknown` |
| `settingsRestoreUnknownBody` | `We couldn't confirm whether your backup was applied. View your catalog to check your record.` |

Reuse `settingsRestoreViewCatalogLabel` and `settingsRestoreTryAnotherLabel`, with Catalog primary and Try another file secondary. Both uncertain panels have their own header/body and merged button semantics. They carry no ERR code and never consume `errorRestoreInvalidSentence`. Announce exactly the visible title/body joined with the existing punctuation composition; no separate announcement cell, count or generic unchanged reassurance.

Bounded canonical follow-up, after the planning commit:

- `design-artifacts/C-UX-Scenarios/05-cole-protects-the-record/5.1-settings-data/5.1-settings-data.md`: add a clearly scoped R3 restore-outcome amendment governing Errors/restore flow, the two uncertain state rows, object/copy rows, recovery controls, outcome announcements and overlay inventory. Scope the old State D reassurance to invalid/proved precommit unchanged. The four new cells above are the entire new copy; reuse existing CTA rows. Explicitly qualify the prior “failure copy ... record is safe” rule for uncertainty. Preserve gate/success/cancel text, section layout and all unrelated copy.
- `_bmad-output/planning-artifacts/prds/prd-forgetfuldrinker-2026-08-02/prd.md`: additive controlled FR-48/FR-49/NFR-10 restore amendment documenting the four outcomes, atomic allowlisted meta, no unchanged guarantee after uncertain/acknowledged COMMIT, both recovery CTAs and one polite announcement. Qualify the old general confirmed→success consequence by actual matching proof. Preserve FR-47 and every unrelated privacy/feedback/transport/dependency assertion; R5 remains separate.
- Do not change the originating multi-unit SPEC, integrity spine or historical approvals. This plan records their broader unfulfilled obligations explicitly rather than claiming their approvals cover new behavior/copy. Parent owns scope disposition and acceptance.

## Explicit equal-or-stronger regression repins

Retain every Story 7.5 suite/scenario; no deletions, skips, weakened fault assertions or renamed loss of IDs. Keep 7.1–7.4, 7.6 assembly, R1 and R2 regression coverage. Identify each changed assertion with the explicit R3 reason and its new proving ID; implementation may not freehand rebaseline snapshots/counters.

| Existing location / ID | Only permitted changed expectation | Required replacement proof |
|---|---|---|
| `restore-flow.test.ts` C45-5 | Meta statements join pre-COMMIT ordering | Same FIFO owner/entries timestamps/draft/order plus S01 atomic SQL |
| `restore-flow.test.ts` C45-6 BEGIN-failure subarm | Retain no-rollback assertion for the before-effect/no-start arm; adapt its driver to truthful status evidence. Add active/unavailable status variants without weakening existing rollback checks | S02 actual before-effect BEGIN remains precommit-unchanged with zero rollback; after-effect BEGIN needs acknowledged rollback; failed rollback always unknown. Original error identity survives status/rollback errors |
| `restore-flow.test.ts` C45-7/8 | Replace direct postcommit meta set/delete and silent meta failure success | S01 exact present/absent set inside transaction; S02 rollback entire state on meta failure; S05 unknown on failed rollback |
| `restore-flow.test.ts` C45-12 | Mismatch is no longer success with arbitrary DB count; failed proof is no longer generic failed | S06 actual count evidence, mismatch/throw unverified and matching verified controls |
| `restore-sqlite.test.ts` I45-5 | Remove only meta-failure-still-success expectation / fault tied to postcommit meta port | S01/S02/S05 real same-transaction upsert/DELETE faults, exact prior-state restoration or unknown; retained device-key and flag interplay |
| `restore-flow.test.helpers.ts`, `restore-sqlite.test.helpers.ts` | Necessary structural result/meta-input typing and recording SQL routing for the changed restore seam | Preserve every existing scenario and fault identity. Recording doubles must apply meta SQL and transaction rollback faithfully; real SQLite remains decisive. No shared signal-cleanup redesign |
| `structure.test.ts` ST45-4 | Restore no longer replaces flags through a direct postcommit MetaStore delete | One guarded raw-driver meta transaction; no second flag writer, device-key access or new ERR/schema/writer. All unrelated frozen seam assertions retained |
| `settings-matrices-part8.render.test.tsx` W45-8/9/11; existing matching-flow fixtures | Binary result discriminants and deliberately mismatched counts cannot stand in for verified success | Keep expected verified panel/announcement bytes; use real matching count fixtures and add R04/R05 uncertainty cases rather than deleting success cases |
| W45-1/2/12/17 and 7.6 inventory/zero-surplus tests in existing `settings-matrices*.render.test.tsx` | Add the two new panels to state census and their reused CTA inventory; update only necessary result fixtures | R06/R07 preserve every old arm/guard/action and extend uncertain arms. Gate/cancel/failure frozen bytes remain unchanged |

Retain `restore-decisions.test.ts`, `restore-flow.drain.test.ts`, `restore-sqlite.journeys.test.ts`, old string pins, queue T-Q1–T-Q7 and current draft-tail cases. No broad repair of old concurrency/draft semantics is authorized. A fresh failing assertion outside the mapped changes is reported to the parent before widening edits.

## Exact intended DOX correction and evidence

Nearest owner is committed root `AGENTS.md`; there is no child DOX on these planning paths. The planning leaf leaves it unchanged because only three planning writes are authorized; parent explicitly authorizes the later implementation leaf's narrow restore-contract replacement. No new durable domain boundary or child index change is introduced.

Root's original 7.5 paragraph currently says:

1. `a failure RESOLVES {outcome:"failed"} — the page's ONE State D panel` and `a count-read failure is the failed-restore arm`.
2. `the record-owned meta EXACT-set replacement AFTER the commit` and `direct dispatch like set, outside any transaction`.
3. `a meta failure is observed + counted silently and never unmakes the committed restore`.

Replace ONLY those stale restore terms, their directly dependent confirm-order descriptions and restore outcome/announcement inventory with concise current rules: record-owned allowlisted upsert/absent-delete shares the guarded entries/draft FIFO transaction; precommit rollback versus committed-verified/committed-unverified/unknown obey the table; only unchanged evidence may consume the reassurance; matching actual count proves verified; both uncertain panels reuse Catalog/re-pick CTAs and composed announcements. Preserve `backup_last_timestamp` exclusion, success/gate/cancel bytes, queue/drain bounds, every unrelated root/framework/launcher/R1/R2 policy byte and all indexes. Root's general raw MetaStore contract is not globally changed by restore using raw transaction SQL. Do not rewrite the legacy validator/dependency history while correcting restore outcomes.

Reason: the old direct-meta/silent-failure/binary-failed terms contradict atomic restore and make the unchanged copy false after commit. The historical R1 root-prefix freeze governed its original phase; it does not require keeping these obsolete 7.5 terms, per the parent-authoritative clarification. Future DOX evidence must bind before/after root hashes and show a localized diff proving these replacements and unrelated byte preservation. No such product/DOX correction is claimed complete here.

## Planned verification and retained limits

All future tests run through existing truncated wrappers. Commands below are planned only; this leaf executes none. Run focused new real-SQLite and render cases first, then the retained mobile lanes against the frozen candidate. Use supported wrapper/Turbo argument forwarding for any focused file selection; do not modify wrapper/config to obtain green.

```bash
scripts/dev/test-unit.sh --filter=mobile
scripts/dev/test-unit.sh --render --filter=mobile
```

Exact execution selection/environment belongs in the future source-bound receipt; positive authoritative test/suite and Turbo task counts, zero skip/cancel/zero-work and completed cleanup are required. If the tail hides a failure cause, use `VERBOSE=1` on that same wrapper. Do not run a bare test runner, automatically execute old receipt commands, rerun the known blocked integration suite, repair Expo TS2375/TS2307, change Zod/lock/VEX or run any device/build/provider qualification.

Carry `/tmp/app-security-remediation-20261119/r3/carried-findings.json` (SHA256 `5b79374bd68d44bb268d892b436c8ce2036278966db1078ad05c44267f5493c8`) unchanged in the parent's later evidence: `trace-01` MEDIUM/story-introduced/blocking, REJECTED residual acceptance, `fullS1Qualified=false`, incomplete V/W/issue/stage census null and retained five watchdog failures; `tq-r2-i01-signal-cleanup` MEDIUM/pre-existing/blocking, CARRIED/CONTESTED, exact enclosing-owner evidence distinct from ordinary-wrapper interruption proof. No reproduction, repair, waiver or R3 functional closure. R1 remains undelivered; integration/security/migration assurance, unresolved Zod GHSA-mrhx-c7xc-m3w5 and Expo TS2375/TS2307 remain as supplied.

No devices: the owner's physical phone is treated as absent, including read-only inspection. Preserve `/workspace/.git/implementation-loop-015/app-security-remediation-20261119/device-testing-constraint.md`. Neither these plans nor future wrapper tests establish actual picker/SAF UX, native assistive technology, spoken output, SQLCipher/native crash durability, representative ARM performance or release/store qualification.

Older prospective AD-4–6 obligations for combined snapshot/export projections, dismissal/shared-write dispatch, reversible draft hold and poisoned-store quarantine/reopen are outside this narrower assignment and remain unclosed. Existing direct readers/mutations and the four-sentinel exhaustion residual prevent a broader consistency/recovery claim. User-driven Catalog navigation does not itself establish healthy connection recovery. Return a newly discovered material dependency or failure to the parent; do not silently add those repairs.
