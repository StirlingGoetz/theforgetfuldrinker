---
runScope: story
runKey: story-forgetfuldrinker--e7-s5
storyId: '7.5'
storyKey: !!str forgetfuldrinker--e7-s5
ticketRef: 7.5 @ _bmad-output/initiative-forgetfuldrinker/tickets/epic-protection-never-lose-the-record
storyFile: ''
workflowType: testarch-automate
migratedFrom:
  path: _bmad-output/test-artifacts/automation-expansion-story-7-5-restore.md
resolvedSources: []
---
# Automation expansion — Story 7.5 (Restore: Validate-Before-Touch, Confirm-Before-Replace), loop step 7

**Session:** fresh isolated leaf via `bmad-testarch-automate` — NON-INTERACTIVE; bounded ONE
automation-expansion pass.
**Worktree/branch:** `/workspace/.worktrees/agent-7-5-restore-validate-before-touch-confirm-before-replace-20260921`
@ `agent/7-5-restore-validate-before-touch-confirm-before-replace-20260921`, frozen implementation
head `d8d74ac209b46930e1854206fe7c5cf0add27452` (clean before this pass).
**Inputs:** `test-design/test-design-story-7-5.md` @ sha256
`428ce03f54a7494e8750c25d172335bfe23af0cc54909d63b2386e58ac86e208` (hash-verified before any edit;
58 planned executable cases: D45 ×10, V45 ×8, C45 ×12, W45 ×14, I45 ×8, ST45 ×6 + the
E7-JOURNEY-001 restore hop + E7-REG-001), the implementation record
`verification-story-7-5-implementation.md` @ HEAD, and the implemented test surfaces at HEAD
(`restore-decisions.test.ts`, `restore-flow.test.ts`, `restore-sqlite.test.ts`, the ST45 block in
`structure.test.ts`, the W45 block in `settings.render.test.tsx`).

## 1. Coverage matrix (planned ID → existing executable coverage at `d8d74ac`)

| Planned cases | Covering tests | Verdict |
|---|---|---|
| D45-1…D45-10 | `restore-decisions.test.ts` — the valid arm + {m}/{n}/{date} composition, parse failure, version ∉ {1} (the founder-ruled reasonKey), negative count, count≠actual, duplicate ids, {n}=0 valid, taxonomy preserved-as-is, malformed-input TypeErrors, determinism + input-immutability + the consumed record-owned-meta read; every arm rides write-observing counters (`assertZeroWrites`) | COVERED |
| V45-1…V45-8 | same file — supported-v1 corpus (`serializeSnapshot` shapes), v2/non-integer version rejects, the malformed-shapes matrix (incl. device-local meta + unparseable exportedAt), count-mismatch, duplicate-ids, {n}=0, taxonomy bytes, round-trip parity + the drifted-key-order negative | COVERED |
| C45-1…C45-12 | `restore-flow.test.ts` — sentinel-settle idle/busy/coalescing/rejected-settle arms, the guarded replace sequencing + rollback/begin-fault arms, exact-set meta (upsert/delete/device-local), silent meta-failure counting, final-write ordering + timestamp-only shape + per-enqueue ports, unconfigured silent end, write-failure silence family, the proof read + count-read failure | COVERED |
| W45-1…W45-14 | `settings.render.test.tsx` §7.5 — every-state fixed-position presence, never-disabled census + inert write actions + queue-behind spinner-on-tapped, three-path + no-params census, one-picker-invocation, canceled-picker silence, frozen gate copy + {n}=0 + nothing-writes-on-render, gate cancel silence, spinner-through-drain, State C proof composition + exact no-param push, State D reason composition + seeded sentence + re-entry, announcements matrix, unmount/epoch suppression, sanctioned OUT_OF_SCOPE re-pin, zero-telemetry negatives | COVERED |
| I45-1…I45-8 | `restore-sqlite.test.ts` — the real-store replace + DB-count proof, injected rollback (catalog intact/draft preserved/byte-identical), timestamps verbatim, drain-before-replace + no-phantom, FR-34 flag interplay, the draft arms, every-invalid-arm byte-identity + the real queued {m} read, final snapshot content + failed-write silence | COVERED |
| ST45-1…ST45-6 | `structure.test.ts` §7.5 — the 13-cell CPIN census (byte-exact/distinct/once/no digit tokens), the consumption + seeded-cells census, the single deferred expo-document-picker binding, consumed-never-forked census, zero-nag + workflow inactivity, the sequence-defect receipt | COVERED |
| E7-REG-001 | the freeze/regression fence rides the lanes themselves: the 638 pre-7.5 baseline passes stayed green at the implementation closeout and stayed green through this pass (683/683 with the two expansion arms; zero reds) | COVERED |
| E7-JOURNEY-001 (restore hop) | **NO composed automation existed** — the I45 arms prove the pieces piecewise; see gap 1 | GAP → closed |

Mapping verdict: **58 planned / 58 mapped / 2 genuine gaps** (one planned-family gap, one planned-
row-semantics gap; both are coverage gaps, not implementation defects — no production file was
touched).

## 2. Gap analysis — two genuine gaps found; two minimal additions

1. **E7-JOURNEY-001's restore hop had no composed automation.** The planned epic-level family names
   the composed hop "validate → gate → one-transaction replace → final-write snapshot — rides the
   landed seams" (P2, TEA). The implemented I45 arms cover the pieces but no arm composes the chain
   through the REAL seams: I45-1 rides a SCRIPTED validate decision, SCRIPTED count values
   (`readCounts`), and an UNCONFIGURED folder (no final write); I45-8 composes drain→replace→meta→
   proof→final-write but still with the scripted validate + scripted count values; the REAL
   `validateSnapshotFile` (the Zod envelope decision) never rode the flow anywhere, and the REAL
   FIFO-queued count read was bound only for the pre-gate {m} (I45-7's override), never for the
   post-commit proof. Added: a NEW composed describe in `restore-sqlite.test.ts` — the picked file
   is the REAL serializer's own bytes (with the traveling FR-34 flag), the REAL validate seam
   accepts them, the REAL FIFO-queued count read composes the gate ({m}=2 pre-restore committed
   truth vs {n}=3 file count), then drain sentinel → the ONE replace transaction (replace-never-
   merge, timestamps verbatim, draft tail cleared) → the record-owned meta exact-set (flag
   traveled, device-local reference byte-untouched, the timestamp the ENGINE's committed-write
   bookkeeping) → the REAL queued proof read (`restoredCount` asserted EQUAL to the real
   post-restore DB count — a scripted echo could not satisfy this) → the final post-restore
   snapshot in the read seam's authoritative order carrying the traveled flag. The deep per-stage
   orderings stay pinned by the planned C45/I45 arms — the composed hop asserts composed end-state
   truth, never a re-derivation.
2. **The R2 transition-table row's SEAM face had no automation.** R2's planned semantics are
   "picker canceled/failed → silent no-op (zero reads, zero writes, zero messages — BEFORE any file
   read or store consult)". The implemented automation of R2 is W45-5's PAGE face against the armed
   flow double (the planned render-lane shape, correctly filled) — but the REAL flow adapter's
   cancel-before-read ordering was asserted at NO seam: neither `restore-flow.test.ts` (its
   `pickFile` double always succeeds) nor the I45 lane ever drives a canceled pick. A real-flow
   regression that returned `invalid` (or consulted the store) on a canceled pick would leave every
   suite green. Added: a NEW small describe in `restore-flow.test.ts` driving the REAL flow's
   `pickAndValidate` with a canceled pick — outcome `canceled`, exactly one picker invocation, ZERO
   file reads, zero validate events, zero count-read events, zero FIFO enqueues, zero SQL
   statements, zero meta writes/deletes, zero draft discards, zero silent-failure record.

**Explicitly not added (recorded decisions):**

- ST45-2's seeded-cells guard — NOT a one-direction gap: the never-re-declared direction is pinned
  statically (single-occurrence over both seeded sentences + the byte-green 7.1/7.3/7.4 cells), and
  the consumed direction is pinned at the sanctioned lanes (`errorRestoreInvalidSentence` renders
  verbatim in W45-10; `catalogEmptyRestoreLink` consumption is pinned by the existing 4.4
  `catalog.render.test.tsx`; the externalized-strings gate bars a copy-pasted duplicate in
  production sources).
- A flow-level invalid-decision arm — I45-7 already executes the REAL flow's invalid consumption
  (four scripted invalid decisions → `invalid` + byte-identical store) on top of the decisions
  lane's real `validateSnapshotFile` invalid corpus; a dedicated arm would duplicate it.
- W45 mock-only fills — NOT gaps by the brief's lane column: every W45 arm's lane is "Render", and
  the DEV-binding carry (the armed flow double + the seeded `en.ts` cells) matches the planned
  shape; the composed bytes/reasons are asserted, and the real-seam observations live in the
  Node/sqlite lanes as planned.
- A `confirmRestore`-after-cancel arm — beyond the planned R2 row (the page face never drives it);
  recorded here only, no test authored.
- Device/E2E, native AT, spoken output, representative-ARM — pending/no-claim obligations by design
  (E7-R11; the invocation-seam boundary); `test-e2e.sh smoke` stays outside this pass's evidence.

## 3. Validation receipts (wrapper lanes; this session, from the worktree root)

| Lane | Command | Result |
|---|---|---|
| Node (affected) | `scripts/dev/test-unit.sh --filter=mobile` | PASS — **683/683 tests, 85 suites, 0 failed, 0 skipped** (baseline 681/83 at `d8d74ac`; +2 suites / +2 tests = the composed journey + the R2 seam-face arm); run twice — before and after the one biome format normalization of the new arms |
| Lint/typecheck | `pnpm exec turbo run lint typecheck --filter=mobile` | PASS — 2 tasks successful (the pass's only red was a format error in the new journey arm, fixed with `biome check --write` on the two touched files; the pre-existing 404 noNonNullAssertion warnings are baseline, unchanged) |

- No-false-green: positive authoritative totals above; the two additions are behavioral — the
  journey fails if any seam is forked or scripted (a scripted validate/count echo, a drifted
  envelope, a lost flag, a phantom pre-restore row, or a missing final write fails named
  assertions), and the R2 arm fails on any post-cancel read/consult/write.

## 4. Findings / DOX

- No production defect found; no HIGH/MEDIUM/LOW findings. Two minimal additions — no duplicate or
  speculative coverage; nothing weakened; the planned 58-case inventory stays byte-green.
- DOX closeout: no AGENTS.md changed — the root AGENTS.md backup-engine contract already owns the
  7.5 restore seams (the quiescence seam, the replace transaction, the meta exact-set, the
  final-write ordering) and the validate-before-touch/zero-write obligations; this pass adds no
  lane, wrapper, gate, or durable workflow, and no child AGENTS.md exists under `apps/mobile/` or
  `_bmad-output/`. Docs intentionally left unchanged for that reason.

**Generated by:** BMad TEA Agent — `bmad-testarch-automate` (automation expansion)

## Remediation-note appendix (7.5 remediation wave 1 — recorded 2026-09-23)

The wave-1 remediation ADDS legs to this pass's automation without changing any
planned row's proving content:

- **R14 legs landed** — the header-back overlay exit (State C + State D) is now
  automated at `settings.render.test.tsx` W45-17: the exact no-param
  `router.back()` census, zero writes, and the underlying A/B state re-derived
  on return. The R14 row's proving content is unchanged; the readiness map's
  AC1 planned evidence gains the leg.
- **The straggler window closed structurally** — the drain is now the
  settle-and-recheck loop (`writer-runtime.ts`): the interleave arm C45-13
  proves a request enqueued WHILE the sentinel runs is awaited before the
  drain reports quiescence (the re-sentinel coalesces into the straggler's
  queued slot or queues behind it — both timings settle only after it). The
  transition table's `quiescenceSeamBinding` text was corrected accordingly.
- **The failed-picker funnel + the resource caps** — the R2 seam face gained
  the REJECTING-pick arm and the oversized-file arm (the invalid decision
  before any parse/consult); the validator corpus gained V45-9 (the caps) and
  the null-verdict shape; the real-SQLite lane gained I45-9 (the verdict-null
  class end-to-end: invalid with ZERO writes, gate-authorization never
  reached).
- The concurrent-holder ownership arm (W45-15), the queue-behind strengthening
  (W45-2 + the queued-tap-then-unmount arm W45-16), and the W45-12
  late-settle release ride the same wave — see
  `verification-story-7-5-remediation-wave-1.md` for the per-finding map and
  the lane totals.
