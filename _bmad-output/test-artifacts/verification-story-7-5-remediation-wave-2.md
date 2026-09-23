# Story 7.5 remediation wave 2 — verification receipt

storyKey: '7-5-restore-validate-before-touch-confirm-before-replace'
producedBy: 'dev-story remediation wave 2 (fresh leaf, bmad-dev-story)'
producedOn: '2026-09-23'
frozenReviewHead: 'd1c7c55611b6ed9da27688772c7fbebdc3dee23e'
branch: 'agent/7-5-restore-validate-before-touch-confirm-before-replace-20260921'

All FIVE packet obligations (4 MEDIUM blocking + 1 sanctioned trivial, the
caps-class carrying its three converged siblings) were fixed in ONE wave at
the frozen HEAD, then re-validated. Frozen contracts preserved: no schema
change, no new ERR code, the CPIN bytes untouched (the 13 frozen cells),
the zero-nag registry unchanged (3 entries), zero telemetry,
`packages/domain` + `packages/ui-native` untouched, `backup-read.ts`/
`CATALOG_SELECT`/`palate-read.ts` untouched, RQ-4.1 untouched, `.github/`
workflows untouched, sprint-status and the story Status untouched.

## Findings → fixes

| ID | Severity | Fix |
| --- | --- | --- |
| caps-rejects-app-produced-backups (converged class: sec2-restore-caps-reject-app-produced-data + migration-data.restore-caps-reject-app-producible-freetext + code-acceptance/restore-caps-reject-app-produced-backups) | MEDIUM | `restore-decisions.ts`: the producer-UNCAPPED free-text fields (`name_override`, `notes`, `price_paid` — the capture/edit TextInputs carry no maxLength and store verbatim; `schema.ts` has no length CHECKs) carry NO validator cap any more — the wave-1 caps on those fields (notes 100 000, price 256, name 256) could reject a backup the app itself produced (denial-of-recovery, FR-47). Every REMAINING cap is re-derived PRODUCER-BOUND (see the derivation table below) and the adequacy comment now states the true per-field derivation. The 32 MiB file-text cap stays as the DISTINCT transport-bound resource invariant (never a field cap) with its honest measured sizing (below). Proven by V45-9's rewritten legs + V45-8's extreme corpus (below). |
| drain-exhaustion-branch-unproven | MEDIUM | `restore-flow.test.ts`: the bounded 4-attempt terminal leg is now driven end-to-end — C45-14 (the REAL flow: a contender during EACH of the four sentinel lifetimes exhausts the drain; the replace STILL commits; the exhaustion is counted silently in `restoreFailureCount` (= 1); the surviving straggler's FIFO-riding DB read never lands inside the replace window and its snapshot write lands after the replace — the recorded exhausted residual), C45-15 (the drain's OWN outcome `{attempts: 4, rejectedSettles: 0, exhausted: true}` with `attempts === DRAIN_MAX_SENTINELS` — the bound VALUE observed at runtime; the constant is now EXPORTED), and C45-16 (the rejected-settle-during-contention leg: a rejection under contention is counted and the settle-and-recheck loop CONTINUES to the uncontended resolution, `{attempts: 2, rejectedSettles: 1, exhausted: false}`). |
| quiescence-binding-stale-settle-implies-quiescent | MEDIUM | `7-5-transition-table.json` (record-only; NO product semantic change — the drain implementation is untouched): `quiescenceSeamBinding`'s concluding implication is re-scoped to the UNCONTENDED resolution with the EXHAUSTED residual stated explicitly (≤1 queued straggler run may execute after the replace; its DB read stays FIFO-serialized; the R11 final write re-establishes the fresh snapshot when configured); `symmetricConcurrency`'s straggler sentence is scoped the same way ("no writer enqueued before or during the drain can run after the replace" now holds on the uncontended resolution); R6's `orderingPrecedence` carries the loop semantics + the bound + C45-13 + the exhausted residual, and R6's `provingTest` binds C45-13/C45-14/C45-15/C45-16. The recorded exhaustive residual matches the code's actual behavior (verified by C45-14, not asserted beyond it). |
| f1-record-lock-claim-overbroad | LOW (record-text) | `verification-story-7-5-remediation-wave-1.md` L22: the "ALL consumers observe the composed lock … beginRestoreConfirm" claim is scoped to release ownership + the consulted start-gates (`beginExport`/`beginSetup`/`beginChange`/`beginRestore` + the exporter's `pageLocked` consult), with `beginRestoreConfirm`'s DELIBERATE confirm-start exception named (it acquires its own token without consulting `isWriteInFlight()` — the sanctioned W45-15 interleave). The f1 row now carries the wave-2 scoping correction inline. |
| restore-replace-verdict-type-still-nullable (sanctioned trivial) | LOW | `restore-replace.ts`: `RestoreReplaceEntry.verdict` is `string` (was `string | null`) — the replace seam's row type mirrors the VALIDATED stored shape (`RestoreEntryRow.verdict: string`; the stored column is NOT NULL). Type-only alignment; typecheck asserts the parity; the I45-9 arm stays green (the full node lane confirms). |

## The producer-bound caps derivation (wave 2)

Every cap is sized ABOVE what the app itself can store (a cap below a
producible stored value was the wave-2 denial-of-recovery class). Measured
over the bundled lexicons and the enforced producer bounds:

| Field | Cap | Producer bound (enforced) | Derivation |
| --- | --- | --- | --- |
| `name_override` | NONE (removed) | UNCAPPED — the edit name TextInput carries no maxLength, stores verbatim | the app's own backups always restore; the restore contract validates the envelope + version + counts + ids + the locked vocabulary, never free-text sizes; the write-side preservation contract (NFR-14) extends to restore |
| `notes` | NONE (removed) | UNCAPPED — the notes TextInputs carry no maxLength, store verbatim | same class |
| `price_paid` | NONE (removed) | UNCAPPED — the price TextInput carries no maxLength, stores verbatim | same class |
| `distillery`/`expression` | 256 (kept) | the capture's ENFORCED 80-char caps (`DISTILLERY_FREE_TEXT_MAX`/`EXPRESSION_TEXT_MAX` — slice + maxLength) | ~3× ABOVE the enforced bound (headroom in the safe direction) |
| `type` | 256 (kept) | the fixed capture vocabulary ids (longest `american_single_malt`, 20 chars) or the sanctioned `other` id; the Other flow's free text feeds the DISTILLERY field, never the type column | headroom above the enforced vocabulary |
| `origin` | 128 (kept) | bundled origin-option ids (longest measured 13 chars) | headroom above the enforced lexicon |
| `flavor_tags` | 64 × 128 (kept) | the bundled flavor lexicon (16 tags, longest id 18 chars); per-entry count bounded by the lexicon | headroom on both axes |
| `id` | 128 (kept) | app-generated UUIDs (36 chars) | headroom above the enforced generator |
| timestamps | 64 (kept) | app-generated ISO 8601 UTC (24 chars typical) | headroom above the enforced generator |
| meta values | 64 (kept) | the serializer's record-owned exact-"1" sentinels (1 char) | headroom above the enforced writer |
| entries cardinality | 100 000 (kept) | the catalog is bounded by design (the RQ-4.1 v1 volume is 512 rows) | a generous ceiling above the design volume — a ceiling, never a producer bound and never a normalization |
| file text | 32 MiB (kept) | NOT a field cap — a TRANSPORT-BOUND RESOURCE invariant (bounds pre-parse memory, the sec-2 pathological-bytes class) | see the sizing proof below |

### The 32 MiB read-cap sizing proof (measured, honestly stated)

Worst-case app-produced BOUNDED-field entry (every enforced bound at max):
36-char UUID + 20-char type + 80 + 80 enforced identity + 13-char origin +
all 16 lexicon tags + 8-char verdict + 2 × 24-char timestamps + JSON keys/
punctuation ≈ **861 bytes** (measured over the bundled lexicons).

- Design-volume output (the RQ-4.1 512-row catalog): 512 × 861 B ≈ **0.42 MiB**
  → 32 MiB carries ~76× headroom over anything the product realistically
  produces.
- The theoretical bounded-field envelope at the validator's OWN 100 000-entry
  cardinality ceiling: 100 000 × 861 B ≈ **82 MiB — ABOVE the cap**. The
  dispatch's "100k entries × worst-case stored bytes ≪ 32 MiB" verification
  FAILED under measurement, and producer-uncapped free text makes the
  producible envelope unbounded, so NO finite cap is provably above every
  producible file. The cap is therefore documented (in the module's caps
  block) as the resource bound it is — never overstated as "above any
  producible file" — and an app-produced file beyond it remains the
  honestly-recorded residual riding the device-pending parse-memory
  advisories (`sec2-parse-memory-expansion`,
  `restore-read-memory-unbounded-before-cap`). Keeping 32 MiB (the packet's
  primary clause) preserves the wave-1 sec-2 DoS bound; raising it would
  weaken that bound without reaching the unbounded envelope.

## Proving arms (new/extended)

- `restore-decisions.test.ts` V45-9 (rewritten): the over-cap file-text,
  over-cap exportedAt, and over-cap-cardinality legs are unchanged; the KEPT
  cap sample is now the producer-bound distillery (257 > 256); the former
  over-cap-notes leg is REPLACED by the app-produced-extreme legs — a
  150 001-char note, a 150 001-char `name_override`, and a 5 001-char
  `price_paid` each VALIDATE through the REAL validator and round-trip
  byte-identical (the zero-write proof rides `observedValidate`'s
  `assertZeroWrites` gate in every arm).
- `restore-decisions.test.ts` V45-8: the round-trip parity corpora gain the
  APP-PRODUCED-EXTREME corpus (the REAL serializer's bytes over 150k-char
  name/notes + 5k-char price must validate).
- `restore-flow.test.ts` C45-14/C45-15/C45-16 (the new wave-2 describe): the
  exhaustion choreography (deterministic — the queue machine's settle order
  puts the drain's re-sentinel continuation before the queued run's start, so
  each re-sentinel coalesces into the pending contender's slot; each round's
  contender lands during the carrier run's hold).

## Lane totals (wrappers; from the worktree root, post-fix)

| Lane | Command | Result |
| --- | --- | --- |
| Node | `scripts/dev/test-unit.sh --filter=mobile` | **691/691 passed, 0 failed** (88 suites; wave-1 baseline 688/85 at the wave-1 HEAD → +1 suite / +3 tests: C45-14, C45-15, C45-16; V45-8/V45-9 extended in place) |
| Render | `scripts/dev/test-unit.sh --render --filter=mobile` | **37 suites / 625 tests passed** (unchanged from the wave-1 baseline — no render surface touched) |
| Lint + typecheck | `pnpm exec turbo run lint typecheck --filter=mobile` | **2 tasks successful** (biome: 0 errors; the 404 noNonNullAssertion warnings are the recorded baseline, unchanged) |

## Targeted gates (all PASS)

| Gate | Result |
| --- | --- |
| `check-externalized-strings.sh` | PASS — 88 source files, zero copy changed (the 13 frozen cells byte-untouched) |
| `check-zero-nag-prompts.sh` | PASS — registry unchanged: 3 entries (1 sanctioned, 2 declared non-prompts) |
| `check-network-ban.sh` | PASS — 106 app-code files |
| `check-purity.sh` | PASS |

## Frozen-contract preservation notes

- `schema.ts` untouched (the caps live validator-side only; the removal is a
  validator loosening toward the producer truth, never a schema change).
- `writer-runtime.ts` gained ONLY the `export` on `DRAIN_MAX_SENTINELS` (the
  bound is now observable at runtime; no behavior change — the loop body is
  byte-identical).
- `restore-replace.ts` gained ONLY the type alignment (`verdict: string`) +
  its comment; the statement builders and the transaction body are untouched.
- The transition-table JSON edit is record-only; the drain implementation and
  every T-Q proof are untouched (the full node lane confirms byte-green).
- The 32 MiB cap is UNCHANGED in value; only its documented derivation was
  corrected (the honest measured sizing + the recorded residual).

## Advisories (recorded, NOT fixed — per the dispatch)

- `restore-read-memory-unbounded-before-cap` (pre-existing; the read residual
  is device-pending) — unchanged; the 32 MiB cap's honest residual above
  extends it.
- `setup-path-direct-read-tear-window` (pre-existing 7.1/7.2 dispatch class)
  — unchanged.
- `sec2-parse-memory-expansion` (the meta key-count cap noted) — unchanged.
- `v45-9-cap-sampling-gap` + `cap-before-parse-ordering-unobserved` — the
  V45-9 sampling legs were NOT extended beyond the sanctioned
  extreme-corpus legs this wave (the sampling-gap advisory stays recorded;
  the extreme legs ride the serialize→validate round-trip, which observes
  the cap-before-parse order only at the file-text boundary).
- `w45-17-state-b-underlying-exit-unproven` + the other LOWs — stay recorded.

## Pending / no-claim (unchanged obligations)

Device OS document-picker presentation/UX, native AT traversal, native spoken
output, and representative-ARM evidence stay pending/no-claim (the
invocation-seam boundary, E7-R11). `test-e2e.sh smoke` stays outside this
wave's evidence (no app-surface navigation change).
