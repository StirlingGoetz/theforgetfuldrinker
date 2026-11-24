---
request: app-security-remediation-20261119
runKey: app-security-remediation-20261119
scope: request-local-shared-strategy
status: design-complete
updated: '2026-11-19'
sourceHead: a6d76dd491281df4eabf225442961a3d431e5e61
base: bfd0797cec20902ef75c912f0e6a5a254159b3ea
executionMode: sequential-single-worker
skill: bmad-testarch-test-design
nextAction: Coordinator registers the next fresh R1 story-delta leaf against this committed strategy.
---

# Test design: Android security and privacy corrections

## Authority, scope and checkpoint

This shared strategy covers all five approved corrective units and all **26 ACs / 37 transitions**. Only **R1 / helper 8.101** belongs to the current coordinator. R2–R5 are prospective, requiring fresh coordinators after legitimate preceding delivery. Helpers 8.101–8.105 neither complete canonical Epic 8 nor change its statuses/dependencies; canonical 8.2 still depends on 8.1 support-destination confirmation.

| Input at source HEAD | SHA256 |
|---|---|
| `../planning-artifacts/app-security-remediation-20261119/SPEC.md` | `22b4d7a49288f2f37f89692410e6e8fbe009d4d83335f6cbbcfce8faace95fab` |
| `../planning-artifacts/app-security-remediation-20261119/backup-restore-integrity.md` | `8ea525dad5859206703a92352f66411050580e97880b390b58c76dabdb89fcf2` |
| `../planning-artifacts/app-security-remediation-20261119/readiness-revalidation-1.md` | `c13a3d2f4db28fedfeaefb4bf46ecd7743f16122ff66a6fc80d820fe7b89f375` |
| Unchanged baseline `test-design-epic-7.md` | `f1ec38ce44609600b1388d826f11fa621b5eb2660f272df48af60d1233f7395b` |

Authority is `/workspace/.git/implementation-loop-015/app-security-remediation-20261119/{root-prompt.txt,native-ownership.json,test-strategy-dispatch.json}`. Helper revision 24 confirms root `01a1f1af-da1a-7e21-985a-cba2e4197bf4`, coordinator `01a1f1b1-1f68-7d52-9fa1-6e7e0f07f84e`, registered worker `01a1f1e4-e211-73b1-bf8a-63f20a9c6f0b`, strategy phase and primary-high route. Dispatch instructions hash `d66ca3d3e7326d70f507365a2282f4e4c0fc0ba124e9fba8e96ff461ab81ecbc` matches its retained envelope. Self-exposed identity/observed telemetry remain null; this is parent/helper authority, not self-attestation.

Readiness is independently approved for these SPEC/spine bytes. Original `readiness-validation.md` and frozen audit remain unchanged: application FAIL/release BLOCKED; report-quality CONCERNS. Historical RV-1/RV-2 remain 1 each; implementation remediation waves/rulings remain 0/0. This strategy establishes no fix, execution, review ruling or delivery.

Baseline reuse preserves Epic 7 scenario/risk IDs, T-Q1–T-Q7, deterministic version-1 envelope, consent, replace-not-merge, verbatim facts/taxonomy, silent autosave, OS handoffs and regression fixtures. For this request the approved spine supersedes its stale atomic-rename, never-FIFO-meta, blanket unchanged-after-error and device-lane-exclusion prose. The baseline is never overwritten. R1 isolates only checkpoint/bookkeeping FIFO operations; **R3** retains atomic entries/flag/draft replacement, combined read projections, dismissal dispatch, reversible draft hold, commit truth and UI/copy parity. Those are no new R1 prerequisite.

Bounded skill adapter: epic-level analytical design over the explicit corrective SPEC, sequential/nondelegating; request identity replaces a canonical epic number. Progress stays in this one authorized artifact. No default progress file, additional skill, research/re-audit, browser exploration, source/ATDD edit or lifecycle operation is authorized. Resolver hooks/facts are empty; English/mobile configuration and risk-governance, probability-impact, test-levels, test-priorities, NFR and CLI knowledge guide the plan. Pact is inapplicable to these local/OS seams. Workflow checklist is adapted to this scope; no generic coverage percentage, calendar estimate or new product limit is invented.

## Shared risks and independent specialists

P/I use 1–3; score=P×I, independent of audit severity. Scores ≥6 require mitigation and 9 blocks the affected acceptance gate until proved. Every row is grounded in the approved SPEC/spine; owners are future unit implementer plus independent reviewer, due before that unit's acceptance.

| Risk | Category; P×I | Grounded failure / mitigation | Owner / deadline |
|---|---|---|---|
| ASR-01 | DATA; 3×3=9 | SEC-02; E7-R03/06: destructive SAF replacement or lost ownership ledger destroys last-good. BI-B01–B21 retained-byte/receipt tests and actual adapter/pipeline faults. | R1 / acceptance |
| ASR-02 | TECH; 2×3=6 | Spine AD-3/B13/B19/B20: overlapping writers, folder rebinding or checkpoint SQL joining a rolled-back entries transaction. Deterministic barriers, single-enqueue FIFO and current-consumer tests. | R1; R3 revalidation / acceptance |
| ASR-03 | SEC/PERF; 3×3=9 | SEC-01; E7-R01/07: full materialization or unbounded validation exhausts resources; arbitrary caps deny legitimate restore. Byte/work tests plus compatible producer corpus and real-state negatives. | R2 / acceptance |
| ASR-04 | DATA; 3×3=9 | SEC-03/04; AD-4–6: false unchanged advice, mixed flags/draft, unknown COMMIT or split projections. Real SQLite faults/reopen and composed outcomes for BI-R01–R16/BI-B20-R3. | R3 / acceptance |
| ASR-05 | SEC; 2×2=4 | SEC-06/07: cache plaintext persists or cleanup deletes user originals. Exact ownership, partial-create/cleanup faults and negative original-file assertions. | R4 / acceptance |
| ASR-06 | BUS/SEC; 3×2=6 | INF-01/feedback; E7-R09: false universal privacy/contact claims or accidental disclosure. Behavior-to-copy matrix, offline policy, exact authorized mail intent and narrow scanner tests. | R5 / acceptance |
| ASR-07 | OPS; 2×3=6 | SPEC evidence discipline: mocks, stale receipts or missing cleanup become false device/release proof. Exact candidate matrix, independent evidence review and explicit pending results. | Each coordinator / candidate freeze |

All units require independent test-quality, code/acceptance, traceability and `security-privacy` reviews. Activate these additional standard specialist tags at the frozen candidate; this author spawns none:

| Unit | Additional activated tags / purpose |
|---|---|
| R1 | `migration-data` (generation/ownership integrity, no schema migration); `external-integration` (SAF identities/provider completion); `shared-api` (replacement/FIFO ports and every consumer); `accessibility` (preserved Settings state/announcement semantics). |
| R2 | `migration-data` (producer-compatible validation); `external-integration` (bounded provider read/close); `shared-api` (import contracts); `infrastructure` only if an admitted graph/security receipt changes. |
| R3 | `migration-data` (transaction/draft/reopen); `shared-api` (FIFO and combined projections); `accessibility` (truthful outcome/recovery semantics); `external-integration` (drain/provider consumer evidence). |
| R4 | `external-integration` (picker/share settlement and ownership); `shared-api` (cache lifetime/error precedence). |
| R5 | `accessibility` (offline policy, recovery/contact affordances); `external-integration` (mail invocation, no delivery inference); `shared-api` (copy/contact wiring); `infrastructure` only for a necessary narrow PII-gate change. |

Data-integrity specialization uses `migration-data`; no migration is thereby authorized. All HIGH/MEDIUM and consequence-blocking LOW findings require remediation; other LOWs retain explicit bounded dispositions. Preserve SEC-01 audit HIGH/local MEDIUM, SEC-02 HIGH, SEC-03 MEDIUM, SEC-04/06/07 LOW advisory, INF-01 MEDIUM, SEC-05 MEDIUM later iOS, INF-02 LOW advisory/original MEDIUM concern. Risk scores do not relabel these findings.

## Levels, environments and fixtures

| Level / environment | Fixture and observation contract | Evidence boundary |
|---|---|---|
| Unit / Node | Existing serializer/ownership/queue/decision corpora; deterministic clocks, UUID/digest ports and controlled promises. Separate complete A/B/C snapshots with distinct entries/timestamps/flags, empty envelope, Unicode/custom/retired taxonomy and long producer-supported free text. | Pure decisions and scheduling; no SAF or native claim. |
| Adapter integration / Jest mobile render lane | Import actual `platform.ts` / **`createFolderFilePort`** (audit alias `createDirectoryFilePort`). Extend the existing `platform.android.render.test.tsx` SAF pattern with persistent documents keyed by unique provider URI, independent display names, real empty create side effects, Directory/File class identity and MIME suffix behavior. | Production adapter ordering, identities and surviving bytes; host POSIX rename is insufficient. |
| Consumer integration / real migrated SQLite + actual service pipeline | Compose actual adapter with `runSnapshotWrite`, serializer, writer runtime, setup/auto/change/drain/post-restore consumers and narrow injected FIFO journal/bookkeeping ports. Persist provider documents and meta rows across fresh JS objects; use actual SQLite/FIFO for transaction-isolation assertions. | Actual catch/cleanup and persisted data invariants; no mocked failure-as-rollback proof. |
| Component / RNTL | Settings through production composition seams; seed State A/B/E, permission denial, retained draft and complete stored record; assert roles, visible text, announcements, controls and actual invoked payload. Keep `@jest/globals` initialized before hoisted mock factories. | UI/copy semantics and OS invocation; no native traversal/spoken-output claim. |
| Android native / owned AVD | Exact frozen APK/source/lock/runtime/provider identities; real SAF picker/list/create/read/reopen plus app journeys below. Founder dispatch inherited a read-only success at `emulator-5554`, Java/ADB/SDK present. That is availability history, never a pinned serial or candidate proof. | App-observable provider behavior only; no fsync, power-loss, cloud durability, physical ARM, signed/store or iOS claim. |

SAF double must allow missing/duplicate names, directories masquerading as files, exact URI substitution, wrong MIME suffix, denied listing/read, invalid UTF-8/trailing bytes, short/mismatched readback and delayed/hung calls. Each mutable primitive supports reject-before-effect, effect-then-throw, partial-write/close throw and process interruption. Reopen fresh adapter, writer and injected ports over only surviving documents/checkpoints; reset module memory while retaining durable state. Before each destructive operation assert a complete provider-resident A survives until complete B establishment; first setup instead protects complete T. Compare full bytes plus supported-envelope validation and exact creator receipts, not just existence/call order/digest. Every foreign original remains byte-identical.

Journal fixture uses the closed `backup_replacement_journal:<folderFingerprint>` namespace and exact bound URI, UUID, phase, role URI/name/length/digest/creator provenance. Exercise malformed/unknown/foreign rows, checkpoint/readback/compaction/handoff rejection and after-effect uncertainty. No payload/key/private content enters journal or logs. All test DBs, timers, handles and double state are destroyed/reset in finally/exit cleanup; task-owned native SAF artifacts require separate exact-identity cleanup. A rejected cleanup is named red, never skip-green.

## Coverage and acceptance ledger

Priorities describe impact, not execution timing: P0 protects data/security/consent with no safe automatic workaround; P1 protects core compatibility and truthful usable outcomes. Every approved AC remains mandatory regardless of priority. IDs below are planned family IDs for the next story deltas, not existing tests or executions.

| AC | Planned family / proving oracle | Level; priority | Risk Link |
|---|---|---|---|
| R1-AC1 | R1-SF-PRESERVE: provider-resident last-good survives every destructive boundary; first-setup T retained. | Adapter + pipeline; P0 | ASR-01 |
| R1-AC2 | R1-SF-OWN: complete validation, exact URI/creator authority, foreign/ambiguous/missing-ledger refusal, recovery before proof. | Adapter + pipeline; P0 | ASR-01 |
| R1-AC3 | R1-SF-FAULT: before/after-effect and interrupted read/create/delete/write/close/verify/cleanup/repair; fresh-runtime surviving bytes/receipts. | Adapter + pipeline; P0 | ASR-01 |
| R1-AC4 | R1-COMPAT: unchanged deterministic v1 bytes/J exclusion, FIFO-isolated journal/bookkeeping, timestamp-last, runtime reads/coalescing, silent next-save retry. | Unit + real SQLite integration; P0 | ASR-01/ASR-02 |
| R1-AC5 | R1-CONSUMERS: setup/autosave/change/current drain+post-restore/export; D1–D4 native evidence or exact pending. | Pipeline + component + device; P1 | ASR-02/ASR-07 |
| R2-AC1 | R2-BYTES: predecode byte budget, bounded handle reads, unknown/lying/growing size, read faults and close every exit. | Transport integration; P0 | ASR-03 |
| R2-AC2 | R2-WORK: bounded depth/validation/issues, all envelope/count/key/unique-ID/meta gates before consent; zero writes/private logs. | Unit + real SQLite integration; P0 | ASR-03 |
| R2-AC3 | R2-PRODUCER: exact round trips for supported custom/retired taxonomy and uncapped free text, no truncation or reinstated 64-tag cap. | Serializer/validator integration; P0 | ASR-03 |
| R2-AC4 | R2-ADMISSION: conditional exact Zod 4.6.6 admission/lock/VEX receipt via Project 017; otherwise fail-fast correction with advisory gap retained. | Local security/configuration evidence; P1 | ASR-03/ASR-07 |
| R2-AC5 | R2-HOSTILE: over-budget/multibyte/deep/huge malformed/high-issue corpus, measured resources and actual unchanged entries/draft/meta. | Instrumented transport + real SQLite; P0 | ASR-03 |
| R3-AC1 | R3-TRUTH: no-start/proved rollback versus committed/unverified/indeterminate; post-commit failures never claim unchanged. | Real SQLite + component; P0 | ASR-04 |
| R3-AC2 | R3-RECOVER: actual healthy Catalog after applied restore; unknown store quarantined/reopened, no replay, fabricated count or consent bypass. | Real SQLite + component/device; P0 | ASR-04 |
| R3-AC3 | R3-ATOMIC: exact allowlisted flag set inside entries/draft FIFO transaction; absent deletes, device/arbitrary keys rejected. | Real SQLite integration; P0 | ASR-04 |
| R3-AC4 | R3-INTERRUPT: statement/COMMIT/rollback/proof/draft-tail faults and restart full-state oracle, paired with combined projections/dismissal dispatch. | Real SQLite + production scheduler; P0 | ASR-04/ASR-02 |
| R3-AC5 | R3-COPY: controlled NFR-10/FR-48/49/UX/PRD/string reconciliation, four-sentinel drain bound and honest exhausted residual. | Component + structural/traceability; P1 | ASR-04/ASR-07 |
| R4-AC1 | R4-IMPORT: owned cache cleanup on success/reject/cancel/abandon/read failure/re-pick/page exit; original never deleted. | Production picker/flow integration; P0 | ASR-05 |
| R4-AC2 | R4-URI: installed SDK ownership/URI proof; if cache-copy disabled, actual provider-original read and access-limit evidence. | Adapter integration + device; P1 | ASR-05/ASR-07 |
| R4-AC3 | R4-EXPORT: known owned export path cleaned after create-partial-then-throw; cleanup error preserves primary result and foreign files. | Production exporter integration; P0 | ASR-05 |
| R4-AC4 | R4-LIFETIME: all import/export outcomes, cleanup failures, silent/no-new-code behavior and delayed recipient-read limitation. | Integration + component/device; P1 | ASR-05/ASR-07 |
| R5-AC1 | R5-POLICY: offline access + encrypted local state/key custody, plaintext backup/full export, editable shares, external parties/cache/retention/deletion matrix. | Component + behavior/copy traceability; P1 | ASR-06 |
| R5-AC2 | R5-SHARE: composer excludes note/price; disclose actual dates/identity/verdict/intensity and edited preview; no unmerged deletion or recipient-erasure claims. | Composer integration + copy census; P0 | ASR-06 |
| R5-AC3 | R5-PUBLIC: hosting-ready policy with CONTACT-1; public hosting/Console remain release owner pending. | Artifact consistency/structure; P1 | ASR-06/ASR-07 |
| R5-AC4 | R5-MAIL: exact CONTACT-1 encoding, one OS invocation/tap, cancel/no handler/calm fallback, unchanged actual record/draft; no send/attachment/private prefill/telemetry. | Component + real-state negative + device seam; P0 | ASR-06 |
| R5-AC5 | R5-GATE: copy inventory/UX/PRD pins and exact-address+exact-path PII allowance if required; positive/negative scanner cases keep other addresses/paths protected. | Component + local gate integration; P0 | ASR-06/ASR-07 |
| R5-AC6 | R5-OWNER: prepare synthetic owner-operated inbox check; no test email, delivery/hosting/store assertions without external evidence. | Written procedure + later owner evidence; P1 | ASR-07 |
| R5-AC7 | R5-DISPOSITION: SEC-05 later iOS numeric-option/native proof; INF-02 adult wording/original concern visible, no threshold/age-wall redesign; owner handoff. | Disposition/copy traceability; P1 | ASR-06/ASR-07 |

### All 37 transitions remain normative

Import the approved spine's ten-column table unchanged: **B01–B21 (21 rows) + R01–R16 (16 rows)**. B20 is one transition with two proving obligations; BI-B20-R1 is current, BI-B20-R3 prospective. Expand each mutable step into before/after-effect cases without changing its state, ordering, abort, retry or recovery rule.

| Source rows / proving IDs | Test-family allocation and terminal oracle | Owner |
|---|---|---|
| B01/B02/B18/B19; BI-B01/02/18/19 | R1-SF-OWN/FAULT: classify before mutation; legacy F adoption only; foreign P/T/unknown URI/ambiguous create remain protected; pending calls retain writer slot. | R1 |
| B03/B04/B05; BI-B03/04/05 | R1-SF-PRESERVE/FAULT: F=A survives obsolete-P refresh and P create/register/write/readback faults; deletion needs retained creator authority. | R1 |
| B06/B07/B08; BI-B06/07/08 | R1-SF-PRESERVE/FAULT: initial T retention, staged B readback/checkpoints, partial/foreign T refusal. | R1 |
| B09/B10/B11/B12; BI-B09/10/11/12 | R1-SF-PRESERVE/FAULT: P=A or first complete T survives final delete/create/write/close/verification faults and fresh reopen. | R1 |
| B13/B14/B15/B16/B17; BI-B13/14/15/16/17 | R1-COMPAT/SF-FAULT: FIFO isolation, conservative metadata, cleanup/repair/compaction uncertainty and idempotent reopen, primary error retained. | R1 |
| B20; BI-B20-R1 | R1-CONSUMERS: bind folder once, coalescing/current runtime reads, new-folder-only mutation, existing restore/export regressions; no flag-generation parity assertion. | R1 |
| B21; BI-B21 | R1-ROLLOVER: fresh-runtime A→B→C with completed-ledger authority retained; repeat cleanup/compaction/handoff faults and next-event recovery; foreign valid P refuses C. | R1 |
| R01; BI-R01 | R3-TRUTH: real-state unchanged/cancel oracle; consume R2 bounded input and R4 cache cleanup with their own unit provenance. | R3, consuming R2/R4 |
| R02/R03/R04; BI-R02/03/04 | R3-INTERRUPT: one consent, reversible tail hold, four-sentinel drain, queued cancellation resumes original tail with zero restore SQL. | R3 |
| R05/R06/R07; BI-R05/06/07 | R3-ATOMIC/INTERRUPT: before/after BEGIN and entries/draft/flag failure; acknowledged rollback versus quarantined unknown connection. | R3 |
| R08/R09/R10; BI-R08/09/10 | R3-TRUTH/RECOVER: latch acknowledged commit, commit-before-throw vs rollback-before-throw, proof read mismatch/reject including n=0, full stored state/UI truth. | R3 |
| R11/R12; BI-R11/12 | R3-INTERRUPT: finalize old-session hold only, no late discard/new-session deletion; rollback restores held latest draft/timer. | R3 |
| R13/R14/R15/R16; BI-R13/14/15/16; B20/BI-B20-R3 | R3-RECOVER/ATOMIC: post-restore snapshot after verified commit, actual Catalog, SQLite restart old-or-new full state, dismissal/FIFO/projection parity and no deadlock. | R3 |

## Cross-unit journeys and NFR evidence

- **J1 / R1 now, ASR-01/02:** setup A → real committed capture/edit save → coalesced B → fresh runtime → C → change folder → manual export/current restore → final corrected-protocol snapshot. Check byte/receipt lineage, timestamp-last, unchanged old folder, silent failure/next-save retry. Current split flag reads remain a recorded R3 gap. Preserve existing 7.1-UNIT-002/003/004, 7.2 consumer arms, 7.4-COMP-001 and current 7.5 drain/restore regressions; do not rewrite expectations to claim R3 fixed.
- **J2 / R2 then R4, ASR-03/05:** select hostile or incompatible input, reject before consent, compare full stored entries/draft/record flag, then cancel/re-pick/leave and prove only task-owned cache removed. R2 freezes explicit byte/chunk/depth/work/issue/memory/time budgets in its reviewed story delta before code using installed APIs and producer corpus; current 32 MiB is a policy bearing, not a proven byte cap. Numerical resource thresholds remain UNKNOWN here; no arbitrary text/flavor cap or product limit is introduced.
- **J3 / R3, ASR-04:** consent to valid n=0/nonempty restore → entries/draft/flag transaction → verification failure or success → truthful recovery/Catalog → fresh capture session → combined snapshot/export. Full-row/timestamp/meta comparison proves rollback/commit/reopen, not count alone. Revalidate R1 journal/bookkeeping isolation under R3's new transaction; R1 never waits for this journey.
- **J4 / R5, ASR-06/07:** open policy offline from every Settings state → compare policy to real backup/export/share behavior → request feedback via OS composer → cancel/no-handler → record/draft unchanged. CONTACT-1 is loaded from frozen authority, not reproduced here; owner separately supplies inbox/public-hosting/Console evidence. Keep limited shares distinct from full JSON exports and retain external-copy custody caveats.

NFR-14/FR-48 require last-good, validate-before-touch, consent, verbatim compatibility and appropriate transactional proof (ASR-01/03/04). FR-43 requires save independent of backup health (ASR-02). NFR-10/FR-49 require behavior-to-copy truth, calm outcomes and no new ERR code (ASR-04/06). BETA-FR2/3/4/5 and BETA-NFR1 receive candidate-bound safety/privacy/feedback evidence, never canonical completion. Maintainability means 100% of these 26 ACs/37 rows traceable and all mandatory tests passing, not an invented line-coverage target. No service/network/load test is applicable to this offline app/OS integration.

Keep the frozen dependency inventory's **31 distinct advisories / 35 scan counts**, original failures and reachability distinctions; OpenVEX14/local patch covers its exact image-size scope only. Project 017 owns any admitted graph change; mocks and dependency scans do not prove native exposure or signed-candidate closure. Candidate manifest/permissions/providers, backup/extraction/key lifecycle, non-debug configuration, signing/update identity and store evidence remain release-owner obligations where affected.

## Frozen Android evidence matrix

Freeze these affected rows now; bind executable cases, command, candidate SHA/tree, lock/APK hashes and environment/provider identities before the expensive pass. All current rows are **pending**, since this phase creates neither product candidate nor device runner/evidence. Revalidate only invalidated rows after a meaningful candidate change; never relabel a prior run as fresh. The inherited availability probe removes a blanket “no AVD” excuse but proves none of these journeys.

| Row | Candidate evidence to capture | Scope / present pending reason |
|---|---|---|
| D1 | SAF first setup: real folder grant, round-trip, exact F/T/P naming/MIME, app-observable readback/checkpoint, State A→B; picker cancel/foreign occupant/denial leaves correct state and originals. | R1 mandatory; no R1 implementation/APK or request SAF runner yet. |
| D2 | Configured capture/edit autosave B, silent ordinary failure and next-real-save retry; relaunch fresh runtime for C, F=C/P=B and retained ledger; interrupted replacement recovery where real provider injection is feasible. | R1 mandatory; same missing candidate/runner. Faults unavailable on provider require exact method/limit and pending per fault, preserving adapter evidence separately. |
| D3 | Change-folder success/cancel/failure, bound reference held through operation, old folder documents/ledger retained without access, reopen/recovery in new folder. | R1 mandatory; same missing candidate/runner. |
| D4 | Restore an independently validated compatible file via actual picker and current confirmation flow, inspect resulting record, then configured post-restore snapshot using corrected protocol; export same v1 bytes and import again. | R1 mandatory compatibility proof; same missing candidate/runner. No claim of future R3 commit/flag/UI parity or R4 cleanup correction. |
| D5 | Hostile/growing/multibyte provider input rejected within R2's frozen resource budget; cache ownership, cancel/re-pick/partial-export cleanup and original-file preservation. | Prospective R2/R4; units unclaimed and resource budgets not yet frozen. |
| D6 | R3 applied/unverified/unknown recovery UI on actual store; R5 offline policy, contact/no-handler/cancel affordances and native accessibility where affected. | Prospective R3/R5; no implementation. Mail intent is not inbox delivery; native traversal/spoken output stay separately pending until captured. |

Native execution must dynamically resolve **Pixel_9_Pro_XL_015** through `scripts/dev/check-local-project-adb.py --resolve` / `scripts/e2e/lib/device-serial.sh`, on `ADB_SERVER_SOCKET=tcp:host.docker.internal:5037`; verify host endpoint and Maestro loopback bridge agree. Never hard-code the inherited `emulator-5554`. Zero/ambiguous identity fails closed; any deliberate serial override still requires proof. Re-prove AVD name before every mutation and explicitly target the resolved serial. Do not restart shared ADB/emulators/container or mutate the physical Pixel. Build Android inside the devcontainer through the existing prebuild→assembleDebug chain only when later authorized implementation needs it; Windows provides emulation. Route Metro through owned reverse/Windows 8015 per root contract.

Before mutation register owned-device cleanup; establish empty `com.forgetfuldrinker` data with app-scoped server host `localhost:8081`. Runner owns the exact dedicated SAF test directory/artifacts, records their real URIs/identities before mutation, and removes only its own created files/directories on green/red/interrupted exits. App `pm clear` alone does **not** remove external SAF documents. Preserve foreign sentinels and pre-existing backups, remove task-owned provider fixtures before clearing the journal/access grant, close handles, restore empty-app baseline and drop only the run's reverse mapping. Setup must not reuse the user's real backup directory. Cleanup inability or changed ownership produces a named red and exact residual inventory, never success or a broad delete.

The existing `scripts/dev/test-e2e.sh` selectors cover smoke/shell/store/performance/identity lanes; none currently selects a request SAF journey. Do not report `smoke` as D1–D4 proof or invent an executable selector. The R1 delta must bind an existing suitable sanctioned truncated wrapper/runner, or have the properly scoped implementation establish the necessary self-cleaning runner and wrapper wiring before execution. Capture exact pending prerequisite if it cannot run; candidate device proof remains no-claim. Native faults lacking a safe supported injection mechanism remain explicitly distinguished from adapter faults.

**Browser non-applicability:** `apps/mobile/package.json` builds only Android/iOS and `app.json` configures the native app; affected production boundaries are Android `content://` SAF, encrypted SQLite, native OS picker/share/mail and RN Settings. A browser cannot exercise their provider identity/durability or native UI. Baseline E7 likewise has no web/API lane. Therefore no product browser/device-size matrix is fabricated; RNTL proves component semantics and the owned Android target proves affected native journeys. R5's static hosting-ready artifact receives structure/link/contact consistency checks; public-hosted browser/URL and Console evidence remains its separate owner checkpoint after hosting, not a reason to publish here.

Preserve `_bmad-output/test-artifacts/perfetto-performance-20261116.md` and its JSON passing Pixel evidence. None of this planning changes performance inputs; no rerun is justified here. Eventual candidate reconciliation remains required. No iOS/representative-ARM/signed/store, power-loss durability, inbox-arrival or whole-app release claim follows from this strategy or debug AVD evidence.

## Execution, gates and evidence receipts

1. **Cheap preparation:** next fresh R1 delta verifies approved hashes, read/write scope, unique case-to-AC/transition links, file/fixture size and allowed paths, exact double effects and cleanup. Execute meaningful RED through existing truncated wrappers before implementation; commit/freeze only executed RED evidence. No product test/ATDD is authored or run in this strategy task.
2. **Local change loop:** use only `scripts/dev/test-unit.sh --filter=mobile`, `scripts/dev/test-unit.sh --render --filter=mobile`, and relevant package filters when their packages actually change. Existing positive authoritative test/task counters and completed execution are required. If a capped failure hides the cause, use `VERBOSE=1` on that same wrapper with a retained local log; do not blind-loop suites. The next automation pass is initial-only; later remediation is targeted.
3. **Frozen candidate:** complete required full local security/configuration/integration gates through `scripts/dev/test-integration.sh`, plus mandated unit/render/regression lanes, then run D1–D4 on the exact candidate through sanctioned truncated device wrapper. Actions remain disabled under `.github/workflows-disabled/`; remote hosted jobs are not substituted for local proof. No nightly/weekly hosted schedule is introduced. Expensive affected device evidence is candidate-bound, not deferred merely for scheduling convenience.
4. **Independent closure:** freeze candidate, tests, review scope and activated tags; fresh independent reviewers assess test quality, code/ACs, traceability, security/privacy and specialists above. Consolidate every material finding; preserve ten completed waves/three rulings and the missing-final-judge stop. Parent owns PR/merge/delivery/retirement and required post-merge checks; this leaf performs none. If judge unavailable, permitted R1 work/reviewed PR preparation continues, but R1 stays active/not delivered and R2–R5 remain outstanding.

Acceptance requires all mandatory AC/scenario checks green, complete high-risk mitigations and explicit pending external/native boundaries. No generic 95% pass allowance waives an AC. Transition coverage target is every applicable normative row with its failure/restart variants; document row counts are not executed coverage. P0/P1 totals and runtime/effort estimates stay unmeasured until the delta enumerates executable cases; no calendar or quota estimate is fabricated.

Each future receipt records actual command/exit, candidate SHA/tree, changed-input/fixture/lock/APK hashes, executor/environment/provider identity, case IDs/ACs/transition/risk links, positive counts, primary failure plus cleanup outcome, raw log/output hashes and exact pending reasons. Report zero work, interrupted tests, missing prerequisites, ownership refusal and cleanup red honestly. Reuse only dependency-proven unaffected receipts retaining original provenance, never new-SHA freshness. Preserve original failed audit/scan/device evidence; no new audit or final NFR verdict occurs here.

## R1 handoff to the next fresh story-delta brief

- Register a fresh nondelegating test-design leaf for **8.101, R1-AC1–5 only**. Give it this committed strategy/hash, approved SPEC/spine/readiness hashes, current source/route and exact writable delta path. Parent owns phase progression; do not reuse this context or fabricate a story/review packet.
- Enumerate executable IDs beneath R1-SF-OWN/PRESERVE/FAULT, R1-ROLLOVER, R1-COMPAT and R1-CONSUMERS; map **BI-B01–B19, BI-B20-R1, BI-B21** completely. Freeze failure injection positions, exact persisted-byte/receipt oracles, ordinary rejection plus interrupt variants and the retained 7.x regression scope. Use real adapter classes/durable document state through the consumer catch path; a generic rename replacement/mock is insufficient.
- Make BI-B21 explicit: complete A/no P → complete B/P=A → destroy/recreate runtime → acknowledged prepared handoff carrying P=A creator receipt → remove obsolete P only while F=B survives → P=B → F=C → completed ledger F=C/P=B. Repeat fresh-runtime sequence after T-cleanup, completed-ledger compaction and next-operation handoff faults both before/after effect; bounded next-event recovery eventually reaches C. Separate foreign-valid-P test refuses C with F=B and foreign bytes unchanged; a missing ledger never restores deletion authority.
- Freeze narrow FIFO proof: pause an existing entries transaction, enqueue standalone journal/checkpoint/readback/compaction/handoff and setup/change/auto bookkeeping, roll back entries, then prove those writes execute after it and survive. No provider I/O/drain inside FIFO, no self-enqueue/double wrapping, no meta-global rewrite. Preserve queued entries/direct flag reads/current restore behavior; atomic entries/flag/draft, combined projections, dismissal/hold/UI changes stay R3.
- Bind D1–D4 exact candidate runner/wrapper/fixture/cleanup commands and pending reasons before native execution; seed only synthetic task-owned data. Prepare RED ATDD for a later fresh leaf, then bmad-build over explicit approved SPEC/spine/helper scope. Neither ATDD nor code starts from this strategy alone without the intervening registered delta/freeze prerequisites. Resource caps belong to later R2's design, not R1.
- Actual behavior changes later require truthful root AGENTS reconciliation (old copy/delete SAF and direct-meta descriptions); root owner then reruns affected clean-candidate preflight, `scripts/dev/test-loop.sh` and read-only native qualification. Never reuse an old-byte qualification receipt across changed required fingerprints. Do not edit framework/configuration or touch other owners to achieve it.

## Author validation and DOX disposition

Progress checkpoints: scope/input/helper binding and risk register saved first; all AC/transition families, environments and journeys saved second; device matrix, gates and R1 delta handoff completed last. Checklist adapts the single-output epic template to this request-local scope; author coherence/shape checks are distinct from subsequent independent review and executed test evidence.

Committed root `AGENTS.md` is the nearest owning contract; Git lists no child AGENTS along `_bmad-output/test-artifacts/`. Root hash `5afe7315b7c28497354a962411474df938cb3715137948b30621c8ccc2e9c43c` and all child indexes intentionally remain unchanged: this artifact applies existing workflow/ownership rules to one approved request without adding a durable domain, global preference or source behavior. The baseline strategy, planning approval/original findings, canonical statuses/dependencies, skills/configuration and other worktrees remain unchanged. Future behavioral reconciliation and requalification remain explicitly assigned above.

Author verification is bounded document/hash/path/whitespace inspection and normal commit hooks only. No product tests, ATDD, device mutation, external communication, publishing or independent acceptance is claimed. External result `/tmp/app-security-test-strategy-result.json` records actual before/after HEAD, artifact hashes, evidence, decisions, next action and telemetry. Frozen requested/resolved route is primary-high `gpt-6.1-sol/high`; observed identity/model/effort/usage metrics remain null when not exposed.

Mechanical author inspection found 26 unique AC ledger rows, all 37 approved transition IDs represented, 7/7 shared risks linked to coverage, and unchanged approved SPEC/spine/readiness/baseline/root hashes. These counts verify document shape only. No product wrapper was run because no product/test source changed in this planning task. Required product/local/native gates remain subsequent candidate obligations above.
