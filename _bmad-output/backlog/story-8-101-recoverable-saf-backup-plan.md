---
ticket: story-8-101-recoverable-saf-backup
type: bugfix
status: done
baseline_revision: 4e5bc14bd54da2650074c42b30ad1464b9f12b02
---

# R1 (helper 8.101) — recoverable Android SAF backup

Original build status: done

Request-local corrective unit 8.101 (`R1`, audit finding SEC-02 HIGH) under request
`app-security-remediation-20261119`. This record closes the unit's delivery. It does
not create, replace, complete or alter canonical Epic 8 stories, dependencies,
statuses or counters, and it makes no release claim.

## Delivered

- Candidate: `b69268a34f3630d3c3020df1a0373aba40dbca42`, tree
  `6cf860c4a0e53559566300c8da3274f3ec7b1c86`.
- Delivery base: `4e5bc14bd54da2650074c42b30ad1464b9f12b02` (current `main`, an
  ancestor of the candidate).
- PR: #752, merged as two-parent merge commit
  `7ef6f14bca5c68d32e2dac6a95be7c2dd0d0d74a` (parents `4e5bc14b` and `b69268a3`);
  the merged tree equals the reviewed candidate tree.
- Capability: a validated app-owned last-good backup generation survives replacement
  failures and interruptions; ownership and provenance are proved before any
  document or journal mutation; interrupts recover from durable bytes on a fresh
  runtime; successful replacement retains the previous complete backup under the
  acknowledged handoff ledger; Settings reports only validated committed state.
- Snapshot format is unchanged (locked v1 envelope), restore compatibility and the
  one-process-writer/coalescing semantics are preserved.

## Verification at the candidate head

- Serialized mobile render: 108/108 suites, 5017/5017 tests (`--runInBand`, 56m34s).
- Workspace Node: 966/966.
- Loop self-test: 219/219, 0 skipped.
- Integration wrapper: PASS.
- typecheck 6/6, lint 7/7 tasks.
- Retained RED: the first, non-serialized render attempt failed 5 suites / 6 tests;
  the wrapper digest retained one cause (a 15 s timeout in `3.2-COMP-004`) and the
  other five causes were not retained. The serialized lane is the authoritative
  measurement; the parallel configuration was not re-run to manufacture a cause list.

## Independent review and ruling

Two six-role review waves at the same head (before and after the delivery-base
refresh to current `main`) both aggregated with zero obligations. A fresh independent
release reviewer returned `accept` with zero unresolved obligations. Six LOW findings
were accepted as non-blocking advisories and are carried in the PR body.

## Boundaries

Native SAF/provider durability, native assistive-technology traversal, spoken output,
representative-ARM performance, store approval, policy hosting, Console declarations,
inbox arrival and release readiness remain pending / no claim. The owner-approved
GitHub Actions pause is in force; dormant workflow definitions plus local checks are
the authoritative CI evidence and no branch-protection claim is made.
