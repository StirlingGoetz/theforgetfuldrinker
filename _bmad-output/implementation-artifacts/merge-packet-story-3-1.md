# Merge-Evidence Packet — Story 3.1

## Terminal outcome

- Story: `3-1-log-flow-shell-type-cascade-entries-table`; lifecycle `done`.
- PR: [#344](https://github.com/StirlingGoetz/theforgetfuldrinker/pull/344); merged at `2026-09-02T11:07:18Z` using GitHub rebase semantics.
- Accepted candidate: `fded49d0b6e122da9e67a4aefc60fcb84d85c2a7`; accepted base: `8004a6ac3190b75c705303f3782447996105789e`.
- Merged `main`: `bba12fcdc8401eb5e0214cf6c00fe26a8a31203a` before lifecycle bookkeeping.
- Remote story branch was deleted without force after the merge.

## Release ruling and review disposition

- Ruling: `ACCEPT`; one accepted ruling, zero do-not-merge rulings.
- Expected mandatory branch-protection check set: empty. This private GitHub Free repository has no branch protection or ruleset feature available; no configured check was waived.
- Active mandatory findings: none; consolidated remediation waves completed: `6/10`.
- Final independent review: test quality `CLEAN`; code/acceptance `CLEAN`; traceability `PASS`; migration/data `CLEAN`; accessibility `CLEAN`; shared API `CLEAN`; infrastructure `CLEAN`.
- Trace: 30 unique scenarios; P0 `13/13`, P1 `17/17`; AC1 `15`, AC2 `10`, AC3 `10`.
- Migration-zero SHA-256: `d2c715d209639b631d079128c5419f117d00d0c2571c3a2a95cbc04def0024cd`.

## Acceptance mapping

- AC1: five-mode `ChipGroup` and `/log/new` capture shell — 15 traced scenarios plus clean code, test-quality, accessibility, and shared-API reviews.
- AC2: synchronous Type-to-Origin cascade and complete reset — 10 traced scenarios plus clean code, test-quality, and accessibility reviews.
- AC3: append-only `entries` migration and schema contract — 10 traced scenarios plus clean migration/data review and retained migration-zero hash.

## Candidate and post-merge validation

- Candidate gate: lint/typecheck/build `19/19`; unit `304/304`; integration `12/12` gates plus `42/42` harnesses.
- Post-merge gate on `bba12fcdc8401eb5e0214cf6c00fe26a8a31203a`: lint/typecheck/build `19/19`; unit `304/304`; integration `12/12` gates plus `42/42` harnesses.
- Integration live proof: clean CI and Mobile Preview succeeded; planted lockfile drift, `minimist`, and `network-probe.ts` each failed its intended job and step. CI run IDs: clean `33623104278`, lockfile `33623292243`, vulnerability `33623410362`, network `33623566318`.
- E2E smoke: not applicable under the approved Story 3.1 oracle and final trace; native route/component composition and real-SQLite integration provide the required behavioral evidence.

## GitHub workflow evidence

- Candidate SHA: CI `33617990578` success; Mobile Preview `33617990523` success; CodeQL `33617990498` skipped by the GHAS gate; Dependency Review `33617990400` skipped by the GHAS gate.
- Merged `main` SHA: CI `33622961020` success; CodeQL `33622961035` skipped by the GHAS gate.
- No observed required or applicable workflow was pending or failed at the release ruling or merged-main verification points.

## Deviations and retained boundary

- GitHub's GraphQL status rollup and branch-protection endpoints were inaccessible to the credential. Repository ownership confirmed the private GitHub Free product tier has no protection/ruleset feature; Actions REST evidence supplied the complete observed workflow set.
- The retained `5,191ms` x86_64 cold-start result is diagnostic and `PENDING`, with no compliance claim. It does not block unrelated Story 3.1 completion.
- Publishing remains fail-closed until checksum-verified, machine-produced evidence on an approved representative ARM target is strictly below `2,000ms`.

## Lifecycle and preservation

- `sprint-status.yaml`: Story 3.1 `review → done`; Epic 3 remains `in-progress` because Stories 3.2–3.9 are not done.
- `action_items` remained byte-for-byte unchanged; pre-write SHA-256 of the full section: `2739ca035d0ba66e2f33eec8a7aea2983d6f71961f44d1f5a21772d18098c13a`.
- User-owned `_bmad-output/planning-artifacts/research/` remained untracked and byte-for-byte unchanged; content-manifest SHA-256: `a82c2c42a0b7fb65f341b855b010729cf4ad0186453c56fbb0a8bbd42307683d`.
- DOX closeout leaves `AGENTS.md` unchanged because these edits record a completed lifecycle and terminal evidence; they introduce no new ownership boundary, workflow, required input/output, permission, or durable operating contract.
