# Story 6.2 ATDD RED evidence — domain lane (Run 1)

- **Receipt id:** 6-2-attd-red-node
- **Date:** 2026-09-20 · **Worktree:** /workspace/.worktrees/agent-6-2-locked-payload-composition-20260919
- **HEAD at run:** 6aadae420f39448a69c9fd7557c9d82b9d8543d4 (frozen base; scaffolds uncommitted at run time)
- **Source SHA:** packages/domain/src/share-payload.test.ts written fresh this run (sha256 recorded at commit)
- **Command:** `scripts/dev/test-unit.sh --filter=@forgetfuldrinker/domain`
  - Deviation note (recorded, not silent): the brief/assignment spell the filter `--filter=domain`; turbo 2.10.12 resolves no package with that name ("No package found with name 'domain' in workspace" — zero-work exit, never acceptable as RED evidence). The wrapper's own docstring documents the passthrough form `--filter=@forgetfuldrinker/domain`; the zero-work first run was overwritten in place and is not retained. Same wrapper, same lane, corrected filter spelling only.
- **Environment:** Node v24.18.0, pnpm 11.15.0, turbo 2.10.12, linux devcontainer (060-dev).
- **Spec/brief hashes verified before work:** story 89486973…, brief 07d90801…, epic c3751bba….
- **Result: RED (behavioral, per-test caught — never a suite-load failure).**
- **Authoritative totals (turbo `Spec Tests` + node reporter): 64 total, 42 passed, 22 failed, 0 cancelled.** The 42 passes are the pre-existing domain suites (entry-name/errors/index/palate); all 22 failures are the NEW 6.2 scaffold tests.

## Failing tests (22 — every scaffold test in the file)

U01-1…U01-8 (6.2-UNIT-001 friend artifact) · U02-1…U02-4 (6.2-UNIT-002 AI templates) · U03-1…U03-4 (6.2-UNIT-003 forbidden content) · U04-1…U04-4 (6.2-UNIT-004 sparse degradation) · U05-3a/U05-3b (D9 malformed-call corpus, 6.2-UNIT-005 scaffold subset).

## RED reason (expected-vs-received, uniform)

`AssertionError [ERR_ASSERTION]: 6.2 RED: composeSharePayload is not exported from the @forgetfuldrinker/domain public entry yet — the locked-payload composer does not exist` — actual `'undefined'`, expected `'function'` (typeof probe in `loadComposer()`, share-payload.test.ts L39). Per-test dynamic import of `./index.ts` with the missing-export assertion caught inside each test: the missing IMPLEMENTATION is the RED, not missing tests, not a load failure.

## Counters / non-vacuity

- turbo: `Spec Tests: 64 total, 42 passed, 22 failed`
- node reporter: `ℹ tests 64 · pass 42 · fail 22 · cancelled 0`
- U03-1's own non-vacuity teeth (20-payload census count, planted-teeth U03-3) are authored in the scaffold and will bind once the export exists; at RED they are unreachable past `loadComposer()` by design (per-test caught missing-export).

## Recorded scaffold deviation (NOT silent) — U02-2 example bytes

The story spec's find-similar `named` and `unnamed-with-tags` example bytes pair `{type}`="Scotch(s)" with `{category}`="Islay single malt". Under the binding rule `{category}` = `{origin} {type}` with ONE type-label fill rule (D4), no fixture can produce both bytes ("Scotch" forces "Islay Scotch"; "Islay single malt" forces "single malts"). The scaffold pins RULE-conformant bytes for those two arms (all template/omission/pluralization mechanics preserved byte-exactly, both halves covered via two complementary fixtures) and keeps the self-consistent verdict-only example byte-exact. Escalated to the story orchestrator in the task result (founder-level template territory, UX-DR6).

## Raw log

`raw-node-run1.log` (this directory). The zero-work first run was overwritten in place (not retained); its full diagnostic ("No package found with name 'domain' in workspace") is quoted above.
