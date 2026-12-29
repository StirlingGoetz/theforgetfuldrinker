---
ticket: story-8-103-truthful-restore-outcomes
type: bugfix
status: done
baseline_revision: fa89493682e6459484ab54533a605d3bab04c1ea
---

# R3 (helper 8.103) — truthful restore outcomes and atomic record flags

Original build status: done

Request-local corrective unit 8.103 (`R3`, audit findings SEC-03 MEDIUM and SEC-04
LOW advisory) under request `app-security-remediation-20261119`. This record closes
the unit's delivery. It does not create, replace, complete or alter canonical Epic 8
stories, dependencies, statuses or counters, and it makes no release claim.

## Delivered

- Candidate: `8fa064987e637de2648d5dc026a0838f8209fa1c`, tree
  `d915c641406c65a7be49377eca828d05128e0210`.
- Delivery base: `fa89493682e6459484ab54533a605d3bab04c1ea` (current `main` at sync,
  an ancestor of the candidate).
- PR: #754, merged as two-parent merge commit
  `56724839bf8fbef1e514c6175a6e03561ff82345` (parents `fa894936` and `8fa06498`);
  the merged tree equals the accepted candidate tree exactly.
- Capability: restore replacement writes entries, the draft singleton and the fixed
  record-owned flag set in ONE guarded FIFO transaction on the process write queue,
  then reports four evidence-based outcomes — `precommit-unchanged`,
  `committed-verified` (required observed count), `committed-unverified`, and
  `outcome-unknown`. A throwing COMMIT is `outcome-unknown` even when rollback
  resolves; uncertain outcomes never claim the record unchanged and never enqueue a
  final snapshot or replay replacement. Only `RECORD_OWNED_SNAPSHOT_META_KEYS`
  participate (present exact-`"1"` upsert, absent delete); device-local keys and
  `backup_last_timestamp` are never touched by replacement. Validation-before-touch,
  explicit consent, the bounded drain, page locking, alive/epoch suppression and the
  always-enabled restore entry are preserved. No new `ERR_*` code, no schema or
  migration change, and serialized snapshot bytes are unchanged.
- Provenance: the plan's `precommit-unchanged` path requires no replacement mutation,
  affirmative BEGIN no-start, or failure before a COMMIT attempt with acknowledged
  rollback; the retained R1 SQL harness now reports transaction state truthfully
  (`isInTransactionAsync() => db.isTransaction`), which closed a real retained-suite
  regression found during verification without re-pinning any assertion to the wrong
  copy.

## Verification at the candidate head

- Serialized mobile render: 110/110 suites, 5,144/5,144 tests (`--runInBand`,
  1h2m21s, `0 cached`).
- Workspace Node: 1,048/1,048 tests across 168 suites (`0 cached`).
- Focused forced render lanes: retained R1 settings suite 107/107; restore outcomes
  45/45; settings group 82/22; other R1 SQL consumers 354/4 — all `0 cached`.
- typecheck: 0 errors; lint: 0 errors (2,874 pre-existing warnings, 26 infos).
- Integration wrapper: PASS, 92 steps, 0 failures.
- Real migrated SQLite proof: 115 `R3-S0` arms plus H01 SIGINT/SIGTERM cleanup;
  `R3-R08` proves committed-verified and committed-unverified survive a one-shot
  state-setter escape with persisted rows and one composed announcement.
- Post-merge at `56724839`: Node 1,048/168 and integration 92/0 both green. The
  first post-merge integration stopped only at the worktree-retirement guardrail;
  after the merged copy was retired the full suite passed.

## Independent review and ruling

- Sync wave `r3-sync-review-1` at `92678930`: zero obligations (security 2 LOW,
  test-quality clean, acceptance-trace 1 LOW).
- Gate-health wave `r3-gate-health-1` at `92678930`: 2 obligations — MEDIUM
  `gate-typecheck-red-restore-outcome-test-types` (18 test-side type errors) and
  blocking LOW `gate-lint-formatter-only` (2 formatter hunks). Both remediated.
- Remediation: `c9cdeb16` (18 test files, test-only typing/format/prose) and
  `8fa06498` (truthful R1 SQL-harness transaction reporting). One remediation wave.
- Revalidation wave `r3-reval-8fa` at `8fa06498`: zero obligations (code-acceptance
  3 LOW, test-quality 2 LOW, traceability clean).
- A fresh independent release judge returned `accept` at `8fa06498` (ruling packet
  SHA256 `d4eef99c58b28064664f9b80c4d43fff4ac43dc1ccb83502043d8c3523c66837`).
- Carried non-blocking LOW advisories: 26 residual scaffold-era "RED: the planned…"
  labels in three retained suites (pre-existing, documentation-only, no assertion or
  gate consumes them); the pre-existing `W1-ci-wiring` taxonomy flake (passed alone
  and on rerun; mechanism recorded as undetermined with the repro archived); the
  pre-existing `precommit-unchanged` reuse of the State D invalid reason
  (intentionally retained by the approved plan/copy amendment). The judge also
  recorded two literal packet typos (`mainAtSync` and one forced-lane log filename)
  in `final-8fa/packet-erratum.json`; no counter, hash or verdict was affected.

## Preserved boundaries

- Historical RED and UNKNOWN evidence remains preserved; no failure was relabeled,
  no predicate relaxed and no waiver introduced.
- `trace-01` remains blocking/rejected and `fullS1Qualified=false`; the pre-existing
  `tq-r2-i01-signal-cleanup` contention is unchanged. R3 closes neither.
- Native/provider and SAF durability, device behavior, native assistive-technology
  traversal, spoken output, representative-ARM performance, store approval, policy
  hosting and release readiness remain pending / no claim.
