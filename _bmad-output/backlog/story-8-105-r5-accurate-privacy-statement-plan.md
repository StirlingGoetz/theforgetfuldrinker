---
ticket: story-8-105-r5-accurate-privacy-statement
type: bugfix
status: done
baseline_revision: 62b0b58755390a00a78334e6e368ac3900eef1c2
---

# R5 (helper 8.105) — accurate privacy statement, policy document and feedback route

Original build status: done

Request-local corrective unit 8.105 (`R5`) under request
`app-security-remediation-20261119`. This record closes the unit's delivery. It does not
create, replace, complete or alter canonical Epic 8 stories, dependencies, statuses or
counters, and it makes no release claim.

## Delivered

- Candidate: `419c74c2bac2e82627f9e9684da453e4b387111a`, tree
  `873c48b601138958a64c628176c287962294acb6`.
- Delivery base: `62b0b58755390a00a78334e6e368ac3900eef1c2` (current `main` at sync,
  an ancestor of the candidate; contains R3 `56724839`, R4 `ad0cd0e6` and the
  per-pour-delete merge `040a1ebf` for PR #751).
- PR: #765 (replacement for #756, which GitHub auto-closed when the R4 base branch was
  retired), merged as two-parent merge commit
  `c476f82c4a7a409fcee9033d3f26aa33669183cf` (parents `62b0b587` and `419c74c2`);
  the merged tree equals the accepted candidate tree exactly.
- Capability: the app now carries a truthful privacy statement and a hosting-ready
  policy document. The policy route renders the frozen cells; the settings About
  section states the privacy position and routes feedback through the device mail app.
  The document is static content only: no tracking script, no remotely fetched policy,
  no chosen hosting destination, no live URL and no invented effective/publication
  date.
- Copy truth: retention, removal, backup/restore, share, export, temporary-file and
  feedback claims were reconciled against shipped behavior. The owner authorized the
  minimal amendment that names the shipped per-pour delete (`privacyRetentionBody`
  retention clause and one added sentence in `privacyRemovalBody`) after PR #751 landed
  inside this candidate; every other sentence is byte-verbatim and
  `apps/mobile/src/strings/en.ts`, the POLICY fixture and `docs/privacy-policy.md` are
  byte-equal.
- Claim map: `docs/privacy-claims.md` maps each claim to behavior, qualification limit
  and the proving case, including the deliberate limits (local deletion is not forensic
  erasure; provider and recipient copies are outside the app's control).
- Feedback route: exactly one `mailto:` handoff with a fixed recipient per tap, no
  query, body, attachment, prefill or auto-send; a rejected handoff stays silent and
  the control remains live. No telemetry anywhere in the surface.
- No schema, migration, dependency, auth, `app.json`, workflow or store-query change.
  The PII pre-commit gate is strengthened, not weakened: an exact-literal validator
  across four exact paths, three omission counterfactuals and a four-positive /
  twenty-one-negative hook matrix, with scratch state cleaned on every exit.

## Verification at the candidate head

- Serialized mobile render: 116/116 suites, 5,193/5,193 tests (`--runInBand`,
  59m31s, `0 cached`).
- Workspace Node: 1,120/1,120 tests across 172 suites (`0 cached`).
- typecheck: 0 errors; lint: 0 errors.
- Focused privacy render: 26/26 tests across 4 suites.
- Integration wrapper: PASS, 92 steps, 0 failures.
- Focused suites prove the policy cell parity across the three mirrors, the exact
  feedback handoff (one call, fixed recipient, no payload), the calm silent rejection,
  the claim-map completeness, and the strengthened PII gate plants.
- Post-merge at `c476f82c`: Node 1,120/172 green; integration green after the merged
  copy was retired.

## Independent review and ruling

- Historical wave `r5-final-673a74e` at the original head was clean but bound to a base
  that predated R3 and R4.
- Coordinator ruling `do-not-merge` at `673a74e9` recorded the stale base honestly
  (packet SHA256 `584103c7…`): two-parent landing could only reach tree equality by
  dropping landed work. It is preserved in `rulingHistory` and was not overwritten.
- Sync wave `r5-sync-review-1` at `76ac85eb`: one packet obligation (the retention copy
  contradicted the shipped per-pour delete) plus three adjudicated in-surface MEDIUMs
  (stale delete-existence oracle, copy-inventory count, twenty test-side type errors).
  All were remediated; no finding was waved through on a `pre-existing` self-label.
- Revalidation wave `r5-revalidation-1` at `419c74c2`: zero obligations; one LOW
  advisory (a historical UX scenario line) dispositioned with no edit.
- Final base-binding wave `r5-sync-final-1` at `419c74c2` (base `62b0b587`): zero
  obligations after independently confirming base ancestry, zero dropped files, policy
  byte parity and all receipt hashes.
- A fresh independent release judge returned `accept` at `419c74c2`
  (packet SHA256 `59a9e40c…`, judgment `289565d1…`).
- One silent review slot produced no packet; it was probed, explicitly halted with the
  child's own terminal reply recorded as the stop evidence, and replaced on a stronger
  route with its formatting allowance unused.

## Carried and preserved

- Historical RED and UNKNOWN evidence remains preserved; two lane attempts at
  `76ac85eb` were aborted when remediation moved the head and are retained as
  non-results. The first integration attempt at the candidate failed only because a
  fresh worktree lacked the ignored `.agents` symlink; it is kept beside the passing run
  with its own hash and is not counted as evidence.
- `R2-DENSE` wide-row watchdog measured 5,377 ms against its 5,000 ms budget once under
  full-suite load, with isolated and repeated green reruns including this candidate's
  5,193-test render. Pre-existing load-sensitive margin; recorded, not waived.
- Two documentation-freshness advisories stay advisory with no edit: the historical
  design artifact that still states no per-pour deletion existed, and the PRD/UX lines
  that still word the post-PR751 reconciliation as pending. Every live surface — policy
  cells, `docs/privacy-policy.md`, `docs/privacy-claims.md`, the root contract and the
  P08 oracle — is correct and mutually consistent.

## Preserved boundaries

- Native provider/SAF durability, device and native assistive-technology traversal,
  spoken output, representative-ARM performance, store approval, policy hosting, live
  URL, Console declarations, inbox arrival and release readiness remain pending /
  no claim.
- `trace-01` remains blocking/rejected and `fullS1Qualified=false`; R5 closes neither.
