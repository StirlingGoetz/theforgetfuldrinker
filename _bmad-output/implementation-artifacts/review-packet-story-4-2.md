# Review packet — story 4-2-live-local-search, consolidation step 9 (wave 2 input)

- Frozen HEAD: `ae5aebd014651e5a0f860384a6bf273ce892f7ba` (verified `git rev-parse`, clean tree)
- Base: `6c61642409842bac1ce356e49cf72c1654897a41`
- Story: `4-2-live-local-search` (Epic 4); commits base..HEAD: `fcdbd31` spec → `ee16911` brief → `4441ae8` RED freeze → `ec1cf48` implementation → `989f313` wave 1 → `ae5aebd` C01b automation expansion

## Reviewer roster (from review-inputs.md)

| Reviewer | Verdict |
|---|---|
| test-quality | 4 findings (TQ-4.2-01…04) |
| code-acceptance | CR-4.2-01 |
| traceability | TRC-4.2-01; verdict PASS 7/7; C01b sanctioned deviation |
| risk-migration-data | clean (read-boundary only, schema unchanged, malformed matrix rejects, double-parse resolved) |
| risk-accessibility | A11Y-4.2-01 |
| risk-infrastructure | INF-4.2-01 |

## Deduplication

No merges. TQ-4.2-01 (AC-6 calm no-match on degenerate input, :234-256), TQ-4.2-02 (AC-1 non-scope exclusion of `activity_at`, :50-63/:155-159), TQ-4.2-03 (dedup/single-occurrence prefix invariant, :161-167), and TQ-4.2-04 (purity canary strength, :314-318) each violate a distinct invariant at a distinct site; no overlap in invariant or fix. TRC-4.2-01 and CR-4.2-01 are the same story-file staleness defect from two reviewers → consolidated into one obligation.

## Per-finding disposition

### TQ-4.2-01 — MEDIUM — VERIFIED — BLOCKING
- Evidence: `apps/mobile/src/data/catalog-search.atdd.test.ts:234-256` — the degenerate-input loop (regex-significant, control chars, emoji, whitespace, quotes, SQL-comment, 1000-char) asserts only `Array.isArray` + subset-of-input; AC-6's "degenerate input matches nothing calmly" is never asserted. A matcher returning wrong rows for `.*` would pass.
- Remediation (test-only): pin explicit expected outcomes per input — `idsOf(result)` equals `[]` for regex-significant, control-character, quote/SQL-comment, and emoji entries; whitespace-only gets its contract outcome pinned explicitly. Extend, never weaken, existing U02 assertions.
- Proving check: `scripts/dev/test-unit.sh --filter=mobile` green with positive counters; U02 degenerate assertions in the discovered count.

### TQ-4.2-02 — MEDIUM — VERIFIED — BLOCKING
- Evidence: `catalog-search.atdd.test.ts:50-63` — `searchRow()` fixture carries no `activity_at` field at all; `:155-159` pins `filter("2026-09-08")` → `[]`, but no fixture fact can contain that date, so the exclusion pin is tautological (cannot fail even if `activity_at` became a search key).
- Remediation (test-only): add `activity_at` (e.g. `"2026-09-08T14:30:00.000Z"`) to one fixture row and keep the `:155-159` exclusion pin, making it falsifiable. Do not add `activity_at` to the matcher scope; verify the added field breaks no other U01 pin.
- Proving check: unit wrapper green; fixture visibly carries the field and the exclusion pin still returns `[]`.

### TQ-4.2-03 — LOW — VERIFIED — BLOCKING (classification decided with evidence)
- Evidence: `catalog-search.atdd.test.ts:161-167` — `filter("d")` pins `[row-override, row-origin, row-notes]` as "a matching row appears exactly once". Fact analysis: `row-override` matches "d" only via `Ardbeg`; `row-origin` only via `highlands`; `row-notes` only via one `notes` fact. No row matches via two distinct facts, so a per-fact-append (duplicate-emitting) matcher would pass — the dedup half of the order-preserving-prefix invariant (AC 1) is unexercised.
- Classification rationale: story-introduced LOW weakening correctness evidence for an acceptance-derived invariant → blocking per loop contract.
- Remediation (test-only): make one row in the multi-match set match the query via two distinct scoped facts (e.g., give `row-origin` an `expression` containing "d") while keeping the exactly-once pin; re-verify every other U01 assertion still holds with the edited fixture (`private cask`, `wee beastie`, `ardbeg`, `the highlands`, `single malt`, `birthday`, `h` superset pins intact).
- Proving check: unit wrapper green; the multi-pin row demonstrably matches via two facts.

### TQ-4.2-04 — LOW — VERIFIED — ADVISORY
- Evidence: `catalog-search.atdd.test.ts:314-318` — G01's curly-quote canary scans only `catalog-search.ts`. The authoritative copy control is `scripts/gates/check-externalized-strings.sh` over production sources; the canary is redundant depth. No action required; may ride along with any G01 edit but does not prolong remediation.

### TRC-4.2-01 + CR-4.2-01 (consolidated) — LOW — VERIFIED — BLOCKING (evidence trustworthiness)
- Evidence: `_bmad-output/implementation-artifacts/4-2-live-local-search.md` — line 42 says "U01 green on 16/17" while line 159 (F1) says "15/17" (contradiction); lines 42, 45, 50, 163 still narrate completion blocked by F1–F3 although wave 1 (`989f313`) fixed them (line 182: 333/333 unit, 310/310 render); lines 148/150 record render 310/310 but commit `ae5aebd` added exactly one render test (`4.2-C01b`), making the current render suite 311 tests (verified in the `ae5aebd` diff).
- Remediation (story-file only): refresh the stale blocker narrative, resolve the 15/17-vs-16/17 contradiction (wave-1 receipt supersedes: all green), and update the render receipt to the current count. Folds into this wave's receipt updates; no separate cycle.
- Proving check: story-file read-back — no contradictory counts, blocker narrative resolved, receipt numbers match wave-2 wrapper output.

### A11Y-4.2-01 — LOW — VERIFIED — ADVISORY (4.2-B01 note)
- Evidence: `apps/mobile/app/(tabs)/catalog.tsx:113-116` — `clearSearch` calls `Keyboard.dismiss()`, blurring the field on ✕ tap. Contract-compliant per the frozen SR matrix (story AC 5). Carry into the `4.2-B01` native assistive-technology observation checklist (deliberately observe ✕ announcement/blur behavior on device); no wrapper change.

### INF-4.2-01 — LOW — VERIFIED — ADVISORY
- Evidence: `apps/mobile/app/(tabs)/catalog.tsx:188-194` — the `visibleRows` memo rebuilds `displayById` and re-normalizes facts per query change (per keystroke). Bounded at ≤512+ rows, unreachable in measured performance scenarios. Triviality judgment: the wave agent may memoize display mappings/normalization as a safe ride-along; it must not touch measured harness paths or callback identities and does not prolong remediation. Default: leave as-is.

### risk-migration-data — clean; no disposition.

## Affected surface (wave 2)

- `apps/mobile/src/data/catalog-search.atdd.test.ts` — TQ-4.2-01, TQ-4.2-02, TQ-4.2-03 (test-only edits; no production weakening)
- `_bmad-output/implementation-artifacts/4-2-live-local-search.md` — consolidated record refresh (+ wave-2 receipt updates)
- Optional, only if safely ridden along: `apps/mobile/app/(tabs)/catalog.tsx` memoization (INF-4.2-01)

## Consolidated obligation list (blocking, wave 2)

1. OB-1 (TQ-4.2-01, MEDIUM): falsifiable no-match expectations for regex-significant + malformed inputs in the degenerate loop.
2. OB-2 (TQ-4.2-02, MEDIUM): `activity_at` on one fixture row; keep the exclusion pin.
3. OB-3 (TQ-4.2-03, LOW-blocking): prove exactly-once dedup with a row matching via two facts.
4. OB-4 (TRC-4.2-01 + CR-4.2-01, LOW-blocking): story-file record refresh (blocker narrative, 15/17-vs-16/17, render receipt 311/C01b).

Advisories (no remediation obligation): TQ-4.2-04, A11Y-4.2-01 (B01 observation note), INF-4.2-01 (optional safe ride-along).

## Proving checks

- `scripts/dev/test-unit.sh --filter=mobile` → positive task totals, 0 failed (U01/U02 edits green; no-false-green vacuity rule applies).
- `scripts/dev/test-unit.sh --render --filter=mobile` → positive totals, 0 failed (expected ≥311 tests after C01b).
- `pnpm --filter mobile typecheck` and `pnpm --filter mobile lint` re-run only if any production file changes (INF ride-along); test-only edits inherit the `ae5aebd` receipts.
- Re-run externalized-strings and purity/import-boundary gates if any production file is touched; the other gates otherwise inherit `ae5aebd` status.
- Catalog performance receipts and `catalog-performance-story-4-1.json`: untouched, immutable.

## Verification summary

7 of 7 findings verified against frozen HEAD `ae5aebd`; 0 dropped. Every cited file/line exists and matches the claimed defect (fixture contents, degenerate loop assertions, dedup fact analysis, story-file contradictions, `ae5aebd` one-test render delta, `Keyboard.dismiss` handler, `displayById` rebuild site).
