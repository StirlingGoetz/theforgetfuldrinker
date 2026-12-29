---
ticket: story-8-102-bounded-restore-admission
type: bugfix
status: done
baseline_revision: 9b196425fb302fb9b119de6d9ce0b31df28dd7b6
---

# R2 (helper 8.102) — bounded restore admission

Original build status: done

Request-local corrective unit 8.102 (`R2`, audit finding SEC-01) under request
`app-security-remediation-20261119`. This record closes the unit's delivery. It does
not create, replace, complete or alter canonical Epic 8 stories, dependencies,
statuses or counters, and it makes no release claim.

## Delivered

- Candidate: `ffac9c972e6b7c17b6b058f66ea796f8f206a28c`, tree
  `e8aea308ecda48d487e450cef0190756a18c0575`.
- Delivery base: `9b196425fb302fb9b119de6d9ce0b31df28dd7b6` (current `main`, an
  ancestor of the candidate).
- PR: #759, merged as two-parent merge commit
  `f3cc729bcd9ce3c05f755fbd3257a6c4f99a3468` (parents `9b196425` and `ffac9c972e`);
  the merged tree equals the reviewed candidate tree exactly.
- Capability: restore input is bounded before parse and allocation. Transport
  admission is `B = 33,554,432` UTF-8 bytes inclusive with `C = 65,536` chunk
  accumulation, root depth D1/D4, and cooperative 5,000 ms processing checks. The
  selected File is opened read-only, one handle is owned, the B+1 sentinel is counted
  before copying, and exactly one close attempt precedes strict streaming decode.
- Snapshot format, serializer bytes, schema and restore compatibility are unchanged.
  The post-readiness matrix/preload amendment is authorized by written verdict
  `f2bb8bea4a259cd53a0e5045a41664779a9994dbfeccec81f8ee68af6e0bdd27` (a+c only);
  original `native-onebyte-B` remains FAILED/unqualified.

## Verification at the candidate head

- Serialized mobile render: 109/109 suites, 5,099/5,099 tests (`--runInBand`, 57m49s).
- Workspace Node: 1,063/1,063 tests across 173 suites.
- typecheck: 0 errors; lint: 0 errors (2,854 pre-existing warnings).
- Integration wrapper: PASS, 92 steps, 0 failures.
- Census: the five previously watchdog-killed max-size cases complete naturally;
  slowest 4,805.4 ms and highest incremental RSS 306.8 MiB, under the unchanged
  5,000 ms / 384 MiB / 512 MiB predicates.
- Post-merge at `f3cc729b`: Node 1,063/173 and integration 92/0 both green.

## Independent review and ruling

- Five-lens wave at `94ecb6bb`; remediation `6cf1f25c` (five tests plus one DOX
  bullet, no production change); four-lens revalidation at `6cf1f25c`; four-lens
  sync wave at `ffac9c972e`. All waves aggregated with zero obligations.
- A fresh independent release judge returned `accept` at `ffac9c972e` (ruling packet
  SHA256 `e0e531061ac743fcb0fb8faec62d92621d2ea113f52fcf8dad5169762710347f`).
- Carried non-blocking LOW advisories: conditional census-gate legs for Node-lane
  cases; observer-attested completeness without global allocator/heap proof;
  hand-pinned meta capacity; the #760 harness-budget residual (main content, not
  candidate-introduced); census source-binding on the pre-`6cf1f25c` helper delta;
  the stale "PARTIAL/BLOCKED" line in the historical resolution document; and the
  review-vehicle requalification record's 94ec-only scope though later waves reused
  the same vehicle. The parallel full-render red is pre-existing R1 run11 isolation;
  the serialized lane is the canonical render evidence.

## Preserved reds

- Original `native-onebyte-B` FAILED/unqualified; the amended-matrix 80/2 and 81/1
  failures with their exact measurements; the r2i incomplete checkpoint.
- The R1 post-merge integration timing red was retained and fixed separately by the
  reviewed #760 calibration (`9b196425`) before this merge; no gate scan scope or
  security predicate changed.

## Boundaries

Native SAF/provider durability, native assistive-technology traversal, spoken output,
representative-ARM performance, store approval, policy hosting, Console declarations,
inbox arrival and release readiness remain pending / no claim. The owner-approved
GitHub Actions pause is in force; dormant workflow definitions plus local checks are
the authoritative CI evidence and no branch-protection claim is made. Zod `4.6.5`
without Project 017 exact graph admission and the installed Expo `TS2375` residual
remain unchanged.
