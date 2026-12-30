---
ticket: story-8-104-bounded-cache-cleanup
type: bugfix
status: done
baseline_revision: 3db93070b93f486eb133076dedb2b10d733557e0
---

# R4 (helper 8.104) — bounded cache cleanup for restore and export

Original build status: done

Request-local corrective unit 8.104 (`R4`, audit findings SEC-06 and SEC-07, both LOW
advisories) under request `app-security-remediation-20261119`. This record closes the
unit's delivery. It does not create, replace, complete or alter canonical Epic 8
stories, dependencies, statuses or counters, and it makes no release claim.

## Delivered

- Candidate: `df1ca19853625217a47aa46dc550f9a065534a11`, tree
  `2331a728a2bb614a8544a62d2ac0ee8a4489a6bb`.
- Delivery base: `3db93070b93f486eb133076dedb2b10d733557e0` (current `main` at sync,
  an ancestor of the candidate).
- PR: #763 (replacement for #755, which GitHub auto-closed when the R3 base branch was
  retired), merged as two-parent merge commit
  `ad0cd0e60f21dfe2ce7c6452192b579f15b9053a` (parents `3db93070` and `df1ca198`);
  the merged tree equals the accepted candidate tree exactly.
- Capability: restore now owns and deletes exactly the picker-generated app-cache copy
  for the current invocation. The picker is called with `copyToCacheDirectory: true`,
  the successful URI is guarded before read/ownership, and one cleanup attempt runs in
  the operation's `finally` after the read/admission/validation/gate work and after the
  acquired handle's single close attempt. Cleanup failure adds exactly one silent
  failure and never changes the held validated snapshot or the user-facing outcome.
  Original selected files, provider documents and foreign sentinels are never cleanup
  targets; no directory scan, wildcard purge, filename inference or provider-original
  fallback exists.
- Export now tracks a per-run *attempted* cache ownership set immediately before the
  cache write, so a create-then-throw or partial write is cleaned by the existing
  `finally`, while failures before the write and suppressed calls own nothing. Sheet
  settlement is still awaited; cleanup faults preserve the original
  `show-transient`/`stay-calm` outcome and increment the existing failure counters
  separately.
- No new `ERR_*` code, no schema/migration change, no dependency change, and no change
  to snapshot bytes, share composition or the Settings outcome panels. Calm/silent
  outcomes and the no-recipient-deletion caveat remain as recorded.

## Verification at the candidate head

- Serialized mobile render: 112/112 suites, 5,167/5,167 tests (`--runInBand`, 1h3m32s, `0 cached`).
- Workspace Node: 1,085/1,085 tests across 170 suites (`0 cached`).
- typecheck: 0 errors; lint: 0 errors.
- Integration wrapper: PASS, 92 steps, 0 failures.
- Focused R4 suites prove the exact picker option and returned URI, close-before-delete
  on success/read/close/size refusal, partial export creation cleanup, foreign-original
  protection, page exit while pending, share-settlement ordering, and cleanup-fault
  counter deltas.
- Post-merge at `ad0cd0e6`: Node 1,085/170 and integration 92/0 both green after the
  merged copy was retired.

## Independent review and ruling

- Pre-sync waves `r4-independent-run2` and `r4-independent-run4` at `2fcaa4f6`:
  aggregated with zero obligations; one remediation wave completed earlier.
- Sync wave `r4-sync-review-1` at `df1ca198`: zero obligations. Security/data
  integrity verified the merge as the true union of both parents with private-authority
  and enumeration surfaces intact; code acceptance verified no R4 assertion relaxed or
  removed and no accidental revert of earlier copy cells; traceability verified the
  chain, receipts, hashes and plan-row closure (recovered on a stronger route after two
  formatting failures, both preserved).
- A fresh independent release judge returned `accept` at `df1ca198` (ruling packet
  SHA256 `6db4e92045a8abd91b7aecf6516a578c6a674caf6ad74db9f1ee07f8173e214d`).
- Pre-sync receipts at `2fcaa4f6` bind disposable per-worktree cache evidence that no
  longer exists; they are recorded as unavailable and are neither reused nor
  relabeled. All final evidence is bound under the common
  `.git/implementation-loop-015/` store.

## Preserved boundaries

- Historical RED and UNKNOWN evidence remains preserved; no failure was relabeled, no
  predicate relaxed and no waiver introduced.
- OS eviction, hard process death, never-settling promises, recipient-retained copies
  and native cleanup behavior are not claimed; only the app-observable cache-copy
  cleanup at the production seams is proven.
- `trace-01` remains blocking/rejected and `fullS1Qualified=false`; R4 closes neither.
- Native provider/SAF durability, device behavior, native assistive-technology
  traversal, spoken output, representative-ARM performance, store approval, policy
  hosting and release readiness remain pending / no claim.
