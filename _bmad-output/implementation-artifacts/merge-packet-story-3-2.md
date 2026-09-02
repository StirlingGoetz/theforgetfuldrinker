# Merge-Evidence Packet — Story 3.2

## Terminal outcome

- Story: `3-2-distillery-picker-from-bundled-data`; lifecycle `done`.
- PR: [#374](https://github.com/StirlingGoetz/theforgetfuldrinker/pull/374); merged at `2026-09-02T20:29Z` using GitHub rebase semantics.
- Merge-candidate (PR head / local branch / `origin/agent/E3-S2`): `3ea7fc2f7b2f76b94472415aa950f53b40244d3f`; pre-merge base: `a39514faaf21a1612110866d36709a317323e436` (all four guard values verified byte-identical before merge).
- Merged `main`: `2461bc010ac37c226afb8678967936fe7372c13f` before lifecycle bookkeeping (rebased tip; story commits present on main).
- Remote story branch cleaned after the merge; local branch removed with the story worktree.

## Release ruling and review disposition

- Ruling: `ACCEPT` (ruling 1 of 3, explicitly conditioned), zero do-not-merge rulings.
- Final independent review: trace `CLEAN` — gate PASS, 16/16 scenarios mapped, R-3.2-01 and R-3.2-05 closed, receipts coherent; code/acceptance and remaining revalidator scans clean after one consolidated remediation wave.
- Findings disposition: 2 MEDIUM + blocking LOWs (mandatory set F-A, F-B, F-C, F-D, F-E*, F-H static) → consolidated remediation wave 1/10 on `agent/E3-S2`, picker relocated to `apps/mobile/src/log/`, census restored to the pinned 8-file seed set, all closed; final impact-targeted revalidation clean.
- Named carried advisories (recorded, non-blocking): F-H DEVICE-ONLY remainder → story-owned debug-APK accessibility pass (no device evidence faked, not re-litigated at merge); F-G cap perceivability hint; external `@xmldom/xmldom` advisory (founder-owned F-V2 class).

## Acceptance mapping

- AC1: page-local pickle-free distillery picker from bundled data — 3.2-UNIT-001/002/003 (adapter census incl. `other` zero-record boundary; seam distinct/first-seen/read-only), 3.2-COMP-001..007 (pin order + dedupe, live narrowing + clear-restores, one-tap fill+dismiss, 79/80/81 char boundary, visible reset + externalized announcement, `other`-type pins + Other no dead UI, a11y roles/labels/44pt targets), 3.2-INT-001 (hermetic composed route, fail-on-call fetch/XMLHttpRequest/WebSocket, zero network calls, no spinner) — 20/20 render suites, 245/245 node tests at candidate.
- AC2: boundary discipline — 3.2-INT-002/004 (no distillery/picker/TextField export from `packages/ui-native`, picker page-local, no deep imports, no network/Drizzle/fs/spinner primitives); externalized-strings gate PASS (43 files, 41 keyed references).
- Traceability verdict: PASS, 16/16 scenarios mapped.

## Candidate and post-merge validation

- Candidate head `3ea7fc2f…`: CI run `33677135269` — Install/Hygiene/Semgrep/Quality success, Dependencies (pnpm audit + OSV-Scanner) failure attributed identically to `@xmldom/xmldom`; Mobile Preview `33677135285` success; CodeQL `33677135229` and Dependency Review `33677135211` GHAS-gated skipped.
- Merged main `2461bc0…`: CI run `33679402777` — same job matrix; only Dependencies red, identical xmldom attribution.
- Post-merge item-5 gate run locally on merged main: lint/typecheck/build `19/19` turbo tasks (`--force`); unit `312/312`; render `20` suites / `142` tests; integration wrapper red ONLY at the CI-behavior clean-probe baseline whose Dependencies job failed `pnpm audit` with the identical `@xmldom/xmldom` (GHSA-6gmq-8vp8-gcm6) external advisory — founder-owned F-V2 class, not story-introduced, exactly the named deviation of record.
- E2E smoke: not applicable — hermetic no-device story; hermetic composed-route integration plus the render lane provide the required behavioral evidence.

## Deviations and retained boundary

- External `@xmldom/xmldom` advisory GHSA-6gmq-8vp8-gcm6 (via `plist`/`@expo/plist` chains) is the single red across candidate CI, merged-main CI, and the local integration probe; attribution identical at all three observation points and founder-owned per the standing ledger.
- The retained x86_64 cold-start result remains diagnostic/`PENDING` with no compliance claim; it does not block unrelated Story 3.2 completion.
- Publishing remains fail-closed until checksum-verified, machine-produced evidence on an approved representative ARM target is strictly below `2,000ms`.

## Lifecycle and preservation

- `sprint-status.yaml`: Story 3.2 `review → done`; Epic 3 remains `in-progress` because Stories 3.3–3.9 are not done; `last_updated` advanced; one GATE NOTE block appended in house style.
- `action_items` remained byte-for-byte unchanged; pre/post-write SHA-256 of the full section: `2739ca035d0ba66e2f33eec8a7aea2983d6f71961f44d1f5a21772d18098c13a`.
- Story spec `Status:` advanced `review → done`, mirroring the Story 3.1 spec convention on main.
- Review/test artifact pointers: `_bmad-output/test-artifacts/test-design/test-design-story-3-2.md`, `atdd-checklist-3-2-distillery-picker-from-bundled-data.md`, `automation-expansion-story-3-2.md`; loop records at `/workspace/.worktrees/loop-control/E3-S2/` (review-packet.md, merge-evidence.md, loop-state.yaml, loop-events.ndjson).
- DOX closeout leaves `AGENTS.md` unchanged because these edits record a completed lifecycle and terminal evidence; they introduce no new ownership boundary, workflow, required input/output, permission, or durable operating contract.
