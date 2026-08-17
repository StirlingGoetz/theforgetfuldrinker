---
workflowStatus: 'complete'
totalSteps: 5
stepsCompleted: ['step-01-detect-mode', 'step-02-load-context', 'step-03-risk-and-testability', 'step-04-coverage-plan', 'step-05-generate-output']
lastStep: 'step-05-generate-output'
lastSaved: '2026-08-17'
---

# Test Design: Story 2.3 — Encrypted Local Store & OTA-Safe Schema

**Date:** 2026-08-17
**Author:** Stirling (TEA story-scoped, executed by Kilo per manual loop §3 step 3)
**Status:** Approved (story-scoped; interleave contract — ATDD red-phase scaffolds BEFORE DEV)

---

## Executive Summary

**Scope:** Story-scoped test design for Story 2.3. Systems under test: (a) `apps/mobile` store config surface — `app.json` plugins (`expo-sqlite` + `useSQLCipher: true`, `expo-secure-store`), the `apps/mobile → @forgetfuldrinker/domain` workspace edge (2.2 Amendment #1), drizzle-orm runtime placement against the app; (b) `apps/mobile/src/data/` — key module (first-launch generation → SecureStore-only, THIS_DEVICE_ONLY class), canonical `PRAGMA key` statement builder, one-long-lived-connection open seam, drizzle schema (`draft` singleton id=1 / `meta` key-value, spine-ER exact), debounced ≤500 ms draft write helper, single-writer serialization seam, boot-time init-failure boundary raising `ERR_STORE_READ_FAILED` through the 2.2 Quiet Error path with seeded `errorStoreRead` copy; (c) drizzle-kit OTA-safe migration machinery — forward-only chain bookkeeping, re-application-as-continuation, rollback readability, missing-key fail-closed; (d) docs clause — EAS-development-build requirement + "SQLCipher later" hedge removal (`docs/monorepo.md`, `docs/ci-cd.md`); (e) ONE native-live evidence script `scripts/e2e/run-store-native-arms.sh` (precondition-gated per loop §3; host-emulator-primary per the E2E-economics DR). Harnesses: `node --test` (L1 pure-logic suites colocated in `src/data/` — zero config edits, existing `apps/mobile` `test` script), jest-expo + RNTL (L2 `*.render.test.tsx` — roots already cover `apps/mobile/src`), bash + adb/Maestro orchestration (L3, `scripts/e2e/` — deliberately OUTSIDE the `check-all.sh` auto-pickup globs). Baseline red-state verified by direct inspection this session: `app.json` plugins = `["expo-router"]` only; `apps/mobile/src/data/` absent; `apps/mobile/package.json` carries no `expo-sqlite`/`expo-secure-store`/`@forgetfuldrinker-domain` entries; both doc hedge lines present verbatim; root `package.json` already pins `drizzle-orm@0.45.2` + `drizzle-kit@0.31.10` (the pins arm is a GREEN-at-baseline guard, classified honestly below); `ERR_STORE_READ_FAILED` + `errorStoreRead`/`errorStoreReadAction` seeded by 2.2 and verified present.

**Risk Summary:**

- Total risks identified: 12
- High-priority (≥6): 3 (vacuity-trap mocked "encryption works", key-material hygiene/leak, OTA re-application data loss)
- Critical categories: SEC (false-green discipline, key lifecycle), DATA (migration chain semantics), TECH (channel/connection discipline)

**Coverage Summary:**

- P0: 5 arm groups, 16 arms (~3–5 hours, ATDD red first)
- P1: 6 arm groups, 10 arms (~1.5–2.5 hours)
- P2: 4 arm groups, 4 arms (~<0.75 hours)
- **Total effort:** ~5–8 hours folded into ATDD/DEV (includes first store-native L3 evidence script; all pure harnesses reused from 2.1/2.2)

---

## Not in Scope

| Item | Reasoning | Mitigation |
|---|---|---|
| **`entries` table + domain schemas (E3 3.1)** | Story out-of-scope line: create-tables-when-needed; 3.1 owns the `entries` migration through this machinery | A2-schema-shape arm asserts the NEGATIVE: exactly-two-tables set at init; any `entries` CREATE = red |
| **Backup engine / snapshot serializer (E7)** | Story out-of-scope line | Sweep arm asserts the data layer contains no export/backup-shaped API near key references; meta ownership comments documented at schema (7.2/7.5 consume later) |
| **Any UI beyond the boot-failure surface** | Story out-of-scope line: "any UI" | L2 init-failure arm composes the EXISTING 2.2 QuietError full-page only; no new user-facing copy arm (strings gate stays green by construction) |
| **General E2E harness groundwork** | Story 2.6 owns it (epics.md line 673) | L3 evidence is ONE focused script `scripts/e2e/run-store-native-arms.sh` + at most one small `.maestro/store-boot-quiet-error.yaml`; no harness framework built |
| **zod validation** | Retro action #2 + story decision recorded: 2.3 ships zod-free | Purity/network stay green; zod legality resumes 2.5; design imports/asserts no zod anywhere in this story's surface |
| **Supply-chain exclusion-batch pruning (lapses TODAY 2026-08-17: jest-expo 15:52Z, expo-57 train 23:59Z)** | Founder-owned (retro action #6); NOT this story's scope | R-008: any ratchet-arm red requires byte-identical-on-baseline proof before attribution to this story; new deps get dated exclusions ONLY if genuinely fresh (<7d) — prefer none |
| **iOS export-compliance (`usesNonExemptEncryption`)** | Release-machinery surface (E7/1.4 lineage) | Flagged forward only; no arm here |

---

## Risk Assessment

| Risk ID | Category | Description | Probability | Impact | Score | Mitigation |
|---|---|---|---|---|---|---|
| R-001 | SEC/DATA | Mocked "encryption works" substitution: suites green against mocked bridges while at-rest encryption/keychain/real forward migration are never proven — foundered belief in AC1/AC3 | 2 | 3 | 6 | Arm taxonomy §A: three-level classification mandatory; every L2 mocked arm labeled UNIT-LEVEL in file header; at-rest + keychain + migration survival evidence only from L3; L3 preconditions missing ⇒ RED naming the precondition (loop §3 no-false-green #1); mocked arms never cited as L3 proof in step-9 trace |
| R-002 | SEC | Key-material leak: key logged, exported, in backup path, in error payload, or stored with the SDK-default `WHEN_UNLOCKED` (migratable) accessibility — silently breaking "key dies with the phone" (AD-3) | 2 | 3 | 6 | §B/§C/§H: THIS_DEVICE_ONLY-class pin via options-object intercept; key-hygiene sweep with counters + planted-needle fixture (fictional `FIXT`-infix stand-ins only) + empty-corpus-red; backup-channel config assertions (Android auto-backup exclusion intact); sweep proves zero key-named references at log/export/backup sites |
| R-003 | DATA | OTA re-application regresses data: chain re-run after update delivery double-applies, destructively rebuilds, or strands the DB half-migrated/unreadable (NFR-14) | 2 | 3 | 6 | §F: pure L1 bookkeeping arms (continuation-only, re-application = no-op, gap ⇒ fail loudly, never rebuild) + L3 populated-store round-trip with non-vacuous row counters + injected mid-chain fault ⇒ prior state readable (transactional per-step) |
| R-004 | DATA/TECH | Debounce contract drift: bursts not coalesced, last-write-lost, >500 ms batching breaking the 3.8 contract, flakiness via real timers | 2 | 2 | 4 | §E: trailing-edge + flush-on-boundary pinned; injected clock/scheduler (no real timers); burst-of-5 ⇒ exactly one write with LAST payload; boundary flush executes pending write immediately |
| R-005 | TECH | Init-failure path leaks the code text, crashes, or authors new copy (NFR-10/2.2 parity break) | 1 | 3 | 3 | §G: RNTL composition arm with REAL QuietError + REAL strings module; tree asserted free of `ERR_` literals (vacuity-guarded: message itself asserted present first); copy pins are the verbatim seeded keys only |
| R-006 | TECH | Connection discipline regression: per-query open/close, second open succeeds, `PRAGMA key` not first statement | 2 | 2 | 4 | L1 recording-double arms: memoized open (two calls ⇒ one underlying open); statement-order capture asserts `PRAGMA key` position 0; structural assert query helpers never call open directly |
| R-007 | OPS | Config/wiring drift: `useSQLCipher` flag dropped, hedge lines not updated, new script un-inventoried in docs, apps/mobile→domain edge missing | 2 | 2 | 4 | L1 static arms parse `app.json`/doc files/package.json (haystack-present guards, unique needles); story Task 6 doc rows made arms, not prose |
| R-008 | OPS | Supply-chain ratchet mis-attribution: dated `minimumReleaseAgeExclude` batches lapse TODAY 2026-08-17 (jest-expo 15:52Z, expo-57 train 23:59Z); a lapsed-batch ratchet red mis-read as this story's regression | 2 | 2 | 4 | Byte-identical-on-baseline proof rule (arm A1-ratchet compares the worktree baseline ratchet output to post-change; any new red without a byte-identical baseline diff is escalated, never silently absorbed); dated exclusions ONLY for genuinely fresh deps; zero-fresh preference recorded |
| R-009 | DATA | Rollback readability violated: mid-chain failure strands DB unreadable (non-transactional migrator) | 1 | 3 | 3 | §F injected-fault L1 arm: bookkeeping at last-good step; prior-state-readability asserted pre/post fault; L3 confirms against the real driver |
| R-010 | TECH | Orphan-key reinstall nuance (iOS keychain survives uninstall): init crashes or mints inconsistent state when a stored key exists with no DB | 1 | 2 | 2 | L1 decision-table arm (stored-key-present + DB-absent ⇒ fresh DB stamped at creation with stored key — consistent by construction); L3 P2 candidate |
| R-011 | BUS/DATA | Singleton-write discipline broken: `draft` holds >1 row; 3.8/3.9 contracts fracture downstream | 1 | 2 | 2 | Up-sert-shape assertion (INSERT-shaped statement always carries id=1); L3 row-count counter on the seeded store (draft count == 1) |
| R-012 | TECH | Meta consumer-key pre-creation (2.5/5.5/7.x own keys) — scope intrusion masquerading as completeness | 1 | 2 | 2 | Schema-surface arm: meta table seeded-empty at init (zero key rows); ownership comment-block assertion at schema source (record-owned vs device-local split visible per story convention) |

### Risk Category Legend

TECH technical/architecture · SEC security/data exposure · PERF performance · DATA data integrity · BUS business/UX · OPS operations/deploy

---

## NFR Planning

| NFR Category | Requirement / Threshold | Risk Link | Planned Validation | Evidence Needed |
|---|---|---|---|---|
| Security (NFR-5, AD-3) | SQLCipher at rest; key generated first launch, SecureStore ONLY, THIS_DEVICE_ONLY class; never exported/logged/backed-up; losing the phone loses the catalog | R-001, R-002 | L1 sweep (counters) + L1 static channel assertions + L2 options intercept + L3 at-rest bytes arm | Red-phase logs; sweep counters (files scanned, channel sites = 0); L3 byte-analysis output (header absent, known-plaintext absent); trace matrix step 9 |
| Reliability (NFR-14) | Migrations survive OTA delivery; forward-only continuation; rollback readability; fail-closed without key | R-003, R-009 | L1 bookkeeping/fault-injection table suites + L3 populated-store round-trip | L1 table-suite output (continuation/no-op/gap cases); L3 row counters before/after equal & > 0 |
| Copy parity (NFR-10, UX-DR6) | No new user-facing copy; only seeded `errorStoreRead` pair consumed | R-005 | L2 composition arm + existing strings gate/content suites stay green | `test:render` output; strings gate PASS line |
| Offline-always (NFR-3, AD-1) | Store + new deps carry zero network surface | — | Existing `check-network-ban` + Biome realm stay green over new sources | Terminal `check-all.sh` output |
| Performance seam (AD-14 groundwork) | One long-lived connection; debounced ≤500 ms draft writes (3.8 contract's persistence half) | R-004, R-006 | L1 recording-double arms (open count, statement order, write coalescing) | L1 suite output with call counters |
| Consistency (Dates) | `updated_at` ISO 8601 UTC | — | L1 format pin over helper output with injected clock | Regex-pinned arm output |
| Maintainability | Public-entry imports only; no new packages; exact package set intact | — | Existing `check-import-boundaries`, `check-skeleton-shape` green with new edge | Terminal `check-all.sh` output |

**Unknown thresholds:** none — all thresholds explicit (≤500 ms, id=1, seven locked codes consumed, verbatim copy keys, 256-bit/64-hex form). NFR status (PASS/CONCERNS/FAIL) is deferred to step 6a/9 evidence; this document PLANS validation only.

---

## Evidence-Shape Classification (§A — binding taxonomy)

Every arm in this story is exactly one of three levels (mocked-substitute ban per loop §3):

- **L1 — pure-logic, `node --test`.** Runs in plain Node 24 (type-stripped), colocated `apps/mobile/src/data/*.test.ts`. **Invariant: the pure seams import NOTHING expo/RN at module top level** — the composition root (open seam) is the only file touching `expo-sqlite`/`expo-secure-store`/`expo-crypto`, with the driver/store injectable. L1 arms prove: debounce, key formatting/builder, bookkeeping, decision tables, schema object shape (drizzle-orm table defs are plain-JS composable and node-safe — `schema.ts` imports ONLY `drizzle-orm/sqlite-core`), config/doc content parsing. `node:assert/strict`; counters printed; empty corpus = RED naming the emptiness.
- **L2 — mocked-native unit, jest-expo + RNTL.** `apps/mobile/src/data/*.render.test.tsx` (roots already cover `apps/mobile/src` — zero config edits). Mocked `expo-sqlite`/`expo-secure-store` bridges. **Every L2 file header carries the label: `UNIT-LEVEL (mocked native bridges) — never cited as at-rest/keychain/real-migration proof`.** L2 arms prove: option-object interception (THIS_DEVICE_ONLY class), seam shapes, init-failure Quiet Error composition (REAL QuietError + REAL strings + mocked store rejection).
- **L3 — native-live, precondition-gated.** One script `scripts/e2e/run-store-native-arms.sh` (adb bridge + Maestro where a visual assert is needed). Deliberately OUTSIDE `scripts/tests/test-*.sh`/`scripts/gates/check-*.sh` globs (not auto-picked by `check-all.sh`; needs a device). **Precondition contract (loop §3 no-false-green #1):** each arm checks its preconditions FIRST and fails `PRECONDITION-MISSING: host adb listener (127.0.0.1:5037) absent` or `PRECONDITION-MISSING: dev build artifact absent` — never skip, never green-by-absence. Evidence cadence per the E2E-economics DR (`docs/ci-cd.md`): host-emulator-primary (prebuild → `assembleDebug`, ADB socket bridge); additive step in `mobile-e2e.yml` (dispatch + weekly, never PR-gated) recorded as the CI wiring decision. Devcontainer runs are RED naming the precondition — that IS the step-4 red state for L3.

## Contract Pin-Downs for Loop Step 4 (design-constrained; binding on ATDD scaffolds; DEV implements to them)

**§B — Key-fixture discipline.** All key stand-ins are self-evidently fictional and carry the literal infix `FIXT` (e.g. `FIXT0f0f…`): breaks pure-hex realism, unambiguous to gitleaks, grep-able as the needle. Pure-hex shapes required by the builder-format arm are GENERATED in-test from the `FIXT` stand-in programmatically — never stored as realistic hex literals. Planted needle for the sweep fixture lives under `scripts/tests/fixtures/` (the planted-fixture allowance zone); it is a fixture for the sweep proving it CAN fire, never a realistic key shape. **No key material (real or realistic) anywhere in any artifact (loop §4).**

**§C — SecureStore contract.** Options-object intercept at the mocked `setItemAsync` asserts `keychainAccessible` is present and its name ends with `THIS_DEVICE_ONLY` (class-constrained, not constant-constrained — `WHEN_UNLOCKED_THIS_DEVICE_ONLY` or `AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY` are both acceptable classes; the SDK DEFAULT `WHEN_UNLOCKED` is the pinned NEGATIVE). Existing-key second launch: no regeneration — returned value is byte-equal to the stored stand-in. Canonical key form: 64 lowercase hex chars (256-bit from OS entropy via the SDK crypto module — DEV verifies SDK-57 availability at install per story contract).

**§D — `PRAGMA key` builder.** Exactly ONE canonical builder export produces the statement; emissions shaped `PRAGMA key = '<64-hex>';` with self-generated hex (no parameter-escaping hazard by construction — `execAsync` does not escape, per story §Verified facts). Sweep asserts exactly ONE `PRAGMA\s+key` site in the entire data-layer corpus (needle unique; haystack proven non-empty); any second formatting site = red.

**§E — Debounce contract.** Trailing-edge: a burst of changes within ≤500 ms coalesces into exactly ONE store write carrying the LAST payload; boundary flush (app-background/close seam) executes any pending write immediately; no-op interactions (unchanged payload) never schedule. Timer/clock injected — zero real timers in tests (flake ban). Inputs: the 3.8 write helper ships here; its persistence engine IS this helper.

**§F — Migration bookkeeping.** Bookkeeping records applied chain ids (drizzle-kit journal). Continuation = strictly-append steps above max applied; re-application of an applied id = no-op continuation, never re-executed; a gap (incoming id neither applied nor chain-head) = fail loudly into the init-failure path (`ERR_STORE_READ_FAILED`) — NEVER a destructive rebuild. Per-step execution is transactional (SQLite DDL); an injected mid-chain fault leaves bookkeeping at the last-good step and ALL prior state readable. The pure core (applied set + chain → ordered work list + gap verdict) is L1; execution order is captured against a recording double; real execution is L3-only. `runtimeVersion: appVersion` (already in `app.json`) is the OTA/native anchor the chain assumes — asserted intact by A1-config.

**§G — Failure surface.** Init-failure boundary composes the REAL 2.2 QuietError full-page + REAL strings module: ONLY `errorStoreRead` + `errorStoreReadAction` consumed; the tree contains NO `ERR_` literal (absence-of proven AFTER presence-of the message — vacuity guard); exactly one recovery action; Try again re-invokes the init seam (P1 arm). The raised code equals the domain public-entry `ERR_STORE_READ_FAILED`; the boundary's import specifier is EXACTLY `@forgetfuldrinker/domain` (public entry — 2.2 Amendment #1 edge), asserted as a needle in the boundary module source; deep-subpath/absolute specifiers = red (belt-and-braces under the existing `check-import-boundaries`).

**§H — Sweep design.** Corpus = `apps/mobile/src/data/**` + `apps/mobile/app/**` non-test sources; three channels, counters printed for each: (1) files scanned (> 0, else RED naming emptiness); (2) log-call sites in the data layer referencing key-named identifiers (must be 0); (3) export/backup-pathed statements adjacent to key references (must be 0). Planted-needle fixture (`FIXT`-infix stand-in at a forbidden site under `scripts/tests/fixtures/sweep-key-*/`) FAILS named — proves the sweep can fire; the needle string is absent from harness source (needle guard b). Backup-channel static assertions are separate arms (§Coverage): Android auto-backup exclusion intact (expo-secure-store plugin default not overridden), iOS class pinned by §C.

---

## Coverage Plan (AC → arm → priority → level → red-state at baseline)

| AC | Arm | Priority | Level / harness | Red at baseline |
|---|---|---|---|---|
| 1 | A1-config: `app.json` plugins include `["expo-sqlite", { "useSQLCipher": true }]` AND `expo-secure-store`; `newArchEnabled: true` + `runtimeVersion` policy `appVersion` retained | P0 | L1 node --test (JSON parse; haystack-guard) | YES (plugins = `["expo-router"]`) |
| 1 | A1-pins+edge: exact `drizzle-orm@0.45.2`/`drizzle-kit@0.31.10` in root package.json (GREEN guard — drift alarm, honestly classified); `apps/mobile` dependency surface records `drizzle-orm@0.45.2` + `@forgetfuldrinker/domain: workspace:*` | P0 | L1 node --test | PARTIAL (pins green; both dep rows red) |
| 1 | A1-keygen: canonical form 64-hex from injected entropy (deterministic fixture seed); existing-key ⇒ no regeneration, byte-equal return | P0 | L1 node --test | YES (module absent) |
| 1 | A1-pragma: canonical builder emits `PRAGMA key = '<64-hex>';`; sweep half: exactly one `PRAGMA\s+key` site data-layer-wide | P0 | L1 node --test + sweep | YES (module absent; zero sites ⇒ RED naming emptiness, not a pass) |
| 1 | A1-securestore: options intercept — `keychainAccessible` ends `THIS_DEVICE_ONLY`; storage channel = SecureStore module only (no AsyncStorage/file/env channel referenced in key module) | P0 | L2 jest-expo (labeled UNIT-LEVEL) | YES (module absent) |
| 1 | A1-sweep: §H three channels w/ counters + planted-needle fixture fails named + empty-corpus red | P0 | L1 node --test + bash fixture harness under `scripts/tests/` | YES (data layer absent ⇒ RED naming emptiness; planted-needle arm always demonstrable) |
| 1 | A1-backup-channels: Android auto-backup exclusion intact (plugin config not overridden to `configureAndroidBackup: false`); no backup/export surface in data layer (public entry has no export-shaped API) | P0 | L1 node --test (static source/config asserts) | YES (no plugin/config present) |
| 1 | A1-docs: `docs/monorepo.md` + `docs/ci-cd.md` — `"SQLCipher later"` hedge ABSENT in monorepo.md; requirement statement PRESENT in both (needles: `EAS development build` + `Expo Go`); haystack-present guards (files non-empty, line-count counters) | P0 | L1 node --test (doc-content assertions) | YES (hedge verbatim at baseline both lines) |
| 2 | A2-schema: drizzle schema exports `draft` (id INTEGER PK, `draft_entry` JSON, `updated_at` TEXT) + `meta` (key TEXT PK, value TEXT) spine-ER exact; NEGATIVE arm: no `entries` table anywhere in schema/migration corpus; meta ownership comment block present | P0 | L1 node --test (schema object shape + source greps) | YES (module absent) |
| 2 | A2-singleton+updatedat: write helper's emitted statement carries id=1 (upsert shape); `updated_at` matches `/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/` over helper output with injected clock | P0 | L1 node --test (recording double) | YES |
| 2 | A2-debounce: §E — burst-of-5 ⇒ one write, LAST payload; leading-change waits trailing edge; boundary flush executes pending immediately; unchanged payload never schedules; injected clock/scheduler | P0 | L1 node --test | YES |
| 2 | A2-connection: memoized open (two open() ⇒ one underlying open); statement-order capture asserts `PRAGMA key` FIRST; query helpers never call open directly (structural assert — open referenced only in composition root); write path serializes through the single-writer seam | P0 | L1 node --test (recording driver double) | YES |
| 2 | A2-initfail: forced init rejection ⇒ raised code === domain `ERR_STORE_READ_FAILED` (exact-match, never string-produced); QuietError full-page renders `errorStoreRead` + `errorStoreReadAction` verbatim; tree has NO `ERR_` literal (vacuity-guarded); exactly one recovery action; import specifier needle `@forgetfuldrinker/domain` | P0 | L2 jest-expo/RNTL (REAL QuietError + REAL strings + mocked store) | YES (boundary absent) |
| 3 | A3-bookkeeping: table suite — continuation-only when max applied < chain head; same-chain re-application ⇒ zero-statement no-op; gap ⇒ fail-loudly into init-failure decision, never rebuild; ordering strictly ascending | P0 | L1 node --test (table-driven, counters: cases run > 0) | YES |
| 3 | A3-rollback-pure: injected mid-chain fault ⇒ bookkeeping at last-good; subsequent read of prior state succeeds against recording double; resume-at-fault-point on next run | P0 | L1 node --test (fault-injecting recording double) | YES |
| 3 | A3-failclosed-map: missing-key open error maps into the QuietError init-failure path (decision function), never an unhandled rejection / crash shape | P0 | L1 node --test + shares L2 A2-initfail surface | YES |
| 1+3 | L3 scaffold red-proof: `scripts/e2e/run-store-native-arms.sh` authored with 3 arm entrypoints — N1 at-rest bytes (file header ≠ `SQLite format 3`, known-plaintext needle absent from raw bytes, wrong-key open fails), N2 boot-kill-boot persistence (draft+meta round-trip after process kill — proves key persisted + PRAGMA correct), N3 OTA-survival (populated store, counters > 0, update delivery, migrator re-run, rows intact + injected mid-chain fault ⇒ prior state readable). Run in devcontainer ⇒ RED naming `PRECONDITION-MISSING: host adb listener / dev build artifact`; green evidence produced on host emulator per DR | P0 | L3 bash + adb/Maestro (`scripts/e2e/`, glob-exempt) | YES (RED by named precondition — the honest step-4 red) |
| 1 | A1-ratchet: frozen lockfile regenerates clean post-dep-adds; byte-identical-on-baseline proof rule for any ratchet-arm red (today's dated-batch lapse is a watchpoint, never this story's red without diff proof) | P1 | existing harness `scripts/tests/` + baseline-diff record | RED-by-absence only if deps change introduces fresh (<7d) packages — prefer none |
| 1 | A1-orphankey: decision table — stored key + no DB ⇒ fresh DB stamped at creation with stored key; stored key + corrupted DB ⇒ fail-closed (never silent re-key) | P1 | L1 node --test | YES |
| 2 | A2-meta: get/set seam round-trip via recording double; meta seeded-empty at init (zero key rows — consumer keys are 2.5/5.5/7.x) | P1 | L1 node --test | YES |
| 2 | A2-writer-seam: two concurrent writers enqueue and execute serially (order capture); draft-write and meta-write never interleave mid-statement | P1 | L1 node --test (injected scheduler) | YES |
| 2 | A2-retry: Try again press re-invokes the init seam (success on second attempt renders the normal path; failure re-arms the Quiet Error) | P1 | L2 jest-expo/RNTL | YES |
| 1/2 | A1/A2-wiring: `apps/mobile/package.json` edge row + dep pins asserted; any new `scripts/tests/test-*.sh` (if ATDD adds one) auto-picked by `check-all.sh` AND named in ci.yml hygiene loop (2.1/2.2 lesson); L3 script inventoried in `docs/ci-cd.md`; strings gate stays green (zero new user-facing copy — parity by construction) | P1 | L1 static arms + terminal `check-all.sh` | PARTIAL (edge row red at baseline) |
| 2 | A2-exportproxy: `expo export` android+ios still compiles with new plugins (headless cold-start proxy; `test-mobile-scaffold.sh` stays green) | P2 | existing harness | — (post-implementation regression observable) |
| 1/2/3 | Docs rows: `docs/monorepo.md` layout rows (`src/data/` store, key module) + `docs/ci-cd.md` L3-script inventory + dev-build requirement (A1-docs needles) FINALIZED | P2 | step-10 close-review evidence | — |
| 3 | Maestro copy discipline: any `.maestro/store-*.yaml` flow asserts copy via regex form against the strings module single source (known-defects register: exact-match breaks on interpolated copy) | P2 | L3 flow review + step-10 | — |
| 3 | Orphan-key N5 native arm (reinstall semantics on device): folded into N-script as OPTIONAL weekly-cadence arm; precondition-named | P2 | L3 | RED naming precondition |

**Gate affinity:** NO new repo gate is added by this design (L3 script is glob-exempt by intent; L1 sweep is a colocated node suite, not a gate). Existing gates must simply stay green (R-007 wiring arm). If ATDD introduces a `scripts/tests/test-*.sh` sweep companion harness, the 2.1/2.2 lesson applies: named in ci.yml hygiene loop in the same pass.

---

## Entry Criteria

- [x] Story file approved (`2-3-encrypted-local-store-ota-safe-schema.md`, Status: ready-for-dev; baseline `ae77ae4`; Test-design inputs section consumed)
- [x] 2.2 deliverables verified by direct inspection (2026-08-17): `packages/domain/src/errors.ts` exports the seven locked codes incl. `ERR_STORE_READ_FAILED` + `classifyOsOutcome`; `apps/mobile/src/strings/en.ts` seeds `errorStoreRead: "Couldn't load your record."` + `errorStoreReadAction: "Try again"`; `packages/ui-native/src/components/quiet-error.tsx` render suite exists
- [x] Baseline red-state verified: `app.json` plugins `["expo-router"]`; `apps/mobile/src/data/` absent; `apps/mobile/package.json` carries no `expo-sqlite`/`expo-secure-store`/`@forgetfuldrinker/domain`; root drizzle pins present (0.45.2 / 0.31.10); both doc hedge lines verbatim present
- [x] Harness inventory: `apps/mobile/jest.config.js` roots (`src` + ui-native) + `testMatch *.render.test.*`; `apps/mobile` `test` script = `node --test`; `check-all.sh` globs gates + `scripts/tests/test-*.sh`; `scripts/e2e/run-android-smoke.sh` + `.maestro/placeholder-smoke.yaml` precedent for L3
- [x] Worktree `.worktrees/agent-E2-S3` active (this session executes on it; branch `agent/E2-S3`)

## Exit Criteria

- [ ] All P0 arms passing (100%, no waiver) — including L3 green evidence on the host emulator (or CONCERNS-recorded named preconditions at trace step 9; never skip-green)
- [ ] All P1 passing; P2 passing or explicitly triaged
- [ ] ATDD red evidence recorded per arm group BEFORE implementation (step-4 artifact); DEV starts only on red evidence
- [ ] R-001/R-002/R-003 mitigations complete (taxonomy honored; sweep + options pin live; bookkeeping + L3 migration arms live)
- [ ] No open high-risk (≥6) items; zero-tolerance remediation done (loop §3 step 8)
- [ ] `check-all.sh` terminal pass + Biome lint/format + typecheck across workspace

---

## Execution Order

1. **ATDD (red), in order:** ① L1 static wiring arms (A1-config, A1-docs, A1-pins+edge partial — module-absent/hedge-present/edge-absent reds) ② L1 pure-core suites (A1-keygen, A1-pragma, A2-debounce, A2-updatedat, A3-bookkeeping, A3-rollback-pure, A3-failclosed-map, A1-orphankey — module-absent reds) ③ L1 seam/recording-double suites (A2-connection, A2-singleton, A2-meta, A2-writer-seam, A2-schema) ④ L2 jest-expo suites (A1-securestore options intercept, A2-initfail composition — missing-module/export red, never config crash) ⑤ L1 sweep + planted-needle fixture (empty-corpus red + needle-fires proof) ⑥ L3 script scaffolds (RED naming the named precondition in devcontainer) — red log + counters recorded in the step-4 ATDD artifact (`_bmad-output/test-artifacts/atdd-checklist-2-3-*.md`).
2. **DEV order (step 5):** deps + `app.json` plugins + lockfile (A1-config green; ratchet baseline-diff recorded) → key module + builder (§C/§D) → schema + open seam + helper suite (§E/§F) → init boundary (§G) → migrator + bookkeeping (§F) → docs (A1-docs needles) → L3 host-emulator evidence run (green values recorded; devcontainer remains precondition-red by design).
3. **Terminal:** full `scripts/check-all.sh` + Biome + typecheck + `pnpm --filter mobile test` + `test:render` + `expo export` both platforms; issues return to DEV before close.

## Resource Estimates

| Priority | Groups | Arms | Hours (range) | Notes |
|---|---|---|---|---|
| P0 | 5 | 16 | 3–5 | L1 suites (majority), L2 two suites, sweep + fixtures, L3 script authoring (first store-native evidence script) |
| P1 | 6 | 10 | 1.5–2.5 | decision tables, meta/writer seams, wiring, ratchet baseline-diff discipline |
| P2 | 4 | 4 | <0.75 | regression observables, doc rows, Maestro copy discipline |
| **Total** | **15** | **30** | **~5–8h** | Pure harnesses reused from 2.1/2.2; L3 script is the one new harness asset |

### Prerequisites

**Tooling:** Node 24 + Corepack (Epic 1); existing runners only (`node --test`, jest-expo + RNTL, bash). New APP deps are DEV's acquisitions (`expo-sqlite`, `expo-secure-store`, + SDK crypto candidate) — constitution-checked at DEV; the TESTS add no dependencies.

**Test data/fixtures:** `FIXT`-infix key stand-ins (§B); seeded draft/meta payloads for L3 counters; planted-needle sweep fixture under `scripts/tests/fixtures/sweep-key-*/` (Biome-excluded per 2.1/2.2 precedent — verified at ATDD).

**Environment:** devcontainer from Story 1.3 (L1/L2 evidence); Stirling's host emulator via the ADB bridge for L3 (E2E-economics DR #2); `mobile-e2e.yml` dispatch+weekly for the CI-cadence additive step (DR #3).

---

## Quality Gate Criteria

- **P0 pass rate:** 100% (no exceptions) · **P1 pass rate:** ≥95% (waivers recorded in story file)
- **High-risk mitigations:** 100% complete before close (R-001, R-002, R-003)
- **SEC arms:** 100% — key lifecycle + sweep + at-rest evidence (L3) all live before trace PASS; a missing L3 precondition records CONCERNS at step 9 with the named precondition — never WAIVED silently
- **Gate decision target:** every AC maps to ≥1 arm (trace binds at loop §3 step 9); zero unresolved coverage gaps
- **Non-negotiables:** ATDD red evidence recorded; loop §3 no-false-green canon honored everywhere (fail-loudly-named preconditions on every L3 arm and every empty corpus; counters > 0 on every sweep/table/recorded-call suite; needle/vacuity triple guards on every grep-based proof); zod-free story; zero-tolerance remediation before close

## Mitigation Owners (score ≥6)

- **R-001 vacuity-trap substitution** — Owner: Kilo (TEA ATDD + DEV); verification: every L2 file header carries the UNIT-LEVEL label; §A taxonomy cited in the step-4 ATDD artifact; step-9 trace cites at-rest/keychain/migration evidence ONLY from L3 rows.
- **R-002 key-material leak / wrong accessibility class** — Owner: Kilo (DEV) implementing to §B/§C/§H; verification: sweep counters green with planted-needle proof; options intercept arm green; doc/class pins in evidence packet.
- **R-003 OTA re-application data loss** — Owner: Kilo (DEV) implementing to §F; verification: L1 table suite (continuation/no-op/gap) green; L3 populated-store round-trip counters before == after > 0; injected-fault readability arm green on host.

## Assumptions and Dependencies

1. Expo SDK-57 pinned shapes hold (story §Verified facts, live-verified 2026-08-17): plugin shape `["expo-sqlite", { "useSQLCipher": true }]`; `PRAGMA key = '…'` immediately after open; `execAsync` non-escaping (safe by construction — self-generated hex via §D); SecureStore `setItemAsync`/`getItemAsync` options surface incl. `keychainAccessible`; Android Auto-Backup auto-exclusion via plugin default; iOS keychain survives same-bundle-ID reinstall; SQLCipher not supported on Expo Go.
2. Drizzle 0.45.2's `sqlite-core` table defs are plain-JS composable (node-safe) — schema.ts imports ONLY `drizzle-orm/sqlite-core`; the expo driver subpath exists in 0.45.2 (lockfile peer verified). If this assumption breaks, the schema-shape arm moves to L2 and the deviation is recorded (design-visible, never silent).
3. Pure seams keep expo/RN imports OUT of module top level (§A invariant) — DEV's injection seams are the composition root's exclusive privilege; ATDD red proves import-side purity (suites run without node_modules resolution failures beyond the workspace edge).
4. The 2.2 QuietError + strings modules are consumed REAL (never relitigated); seeded `errorStoreRead` pair is the ONLY copy this story's surface uses (NFR-10 parity).
5. `scripts/tests/fixtures/` trees remain Biome-excluded (2.1/2.2 precedent); new `sweep-key-*` fixtures inherit — verified at ATDD authoring.
6. No secrets/credentials touched; any ci.yml edit preserves read-only `GITHUB_TOKEN` + full-SHA pinning (loop §4 posture); L3 additive step follows the documented dispatch+weekly cadence (no cadence change).
7. Supply-chain: zero genuinely-fresh (<7d) new deps preferred; dated exclusions added ONLY with fresh deps and recorded; dated-batch pruning (lapses today) is founder-owned and out of scope (R-008).

## Follow-on Workflows (Manual)

- `*atdd` → generate the failing P0/P1 scaffolds per Execution Order §1 (NEXT loop step 4) — artifact convention: `_bmad-output/test-artifacts/atdd-checklist-2-3-encrypted-local-store-ota-safe-schema.md`; red-scaffold arm list = the six ordered groups above.
- `*automate` → broaden coverage post-implementation (step 6a: sweep evasion classes, debounce edge timing matrix, additional L3 arm hardening/burn-in).
- `*test-review` → step 6b quality audit of delivered suites.
- `*trace` → step 9 AC↔test matrix + gate decision (L3 evidence rows mandatory for AC1-at-rest + AC3).

---

## Appendix

### Knowledge Base References (loaded this session)

- `risk-governance.md`, `probability-impact.md` (risk scoring, gate thresholds) · `test-levels-framework.md` (L1/L2/L3 assignment) · `test-priorities-matrix.md` (P0–P3 rules) · `mobile-test-strategy.md` (mobile level framework, upgrade-risk = device flow, CI shape, host-emulator economics concordance) · `nfr-criteria.md` (NFR planning boundaries)
- `docs/ci-cd.md` Actions-minutes governance & E2E economics DR (ratified 2026-08-15): dispatch-budget discipline; host-emulator-primary evidence path; CI emulator controlled cadence; known-defects register (debug variants carry no JS bundle; regex-form asserts for interpolated copy)

### Related Documents

- Story spec: `_bmad-output/implementation-artifacts/2-3-encrypted-local-store-ota-safe-schema.md` (authoritative scope; Test-design inputs consumed directly)
- Neighboring designs: `test-design-story-2-2.md` (house conventions, QuietError/strings contracts this story composes), `test-design-story-2-1.md`
- Loop contract: `_bmad-output/planning-artifacts/implementation-loop-manual.md` §3 (steps 3–4, no-false-green) · §3A (subagent return schema) · §4 (secrets)
- Spine sources: ARCHITECTURE-SPINE AD-3/AD-4/AD-5/AD-11/AD-14, NFR-5/NFR-14, ER diagram (`draft`/`meta`); ARCHITECTURE §4.1–4.2

### Environment Note (recorded, not a finding for this story)

Fresh-worktree baseline probe (`node --test` in `apps/mobile`, 2026-08-17): 12/13 existing suites pass; `src/global-css-tokens.test.ts` fails with `ERR_MODULE_NOT_FOUND: @forgetfuldrinker/design-tokens` — the worktree has NO `node_modules` installed (workspace links unresolved). Environmental precondition, byte-identical at baseline `ae77ae4` before any story change; expect-green once `pnpm install --frozen-lockfile` runs at DEV kickoff. NOT attributed to this story and unrelated to the R-008 ratchet watchpoint.

---

**Generated by**: BMad TEA Agent - Test Architect Module (story-scoped, manual loop §3 step 3)
**Workflow**: `bmad-testarch-test-design`
**Version**: 4.0 (BMad v6)
