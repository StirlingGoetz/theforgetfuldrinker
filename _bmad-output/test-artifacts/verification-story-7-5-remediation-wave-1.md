# Story 7.5 remediation wave 1 — verification receipt

storyKey: '7-5-restore-validate-before-touch-confirm-before-replace'
producedBy: 'dev-story remediation wave 1 (fresh leaf, bmad-dev-story)'
producedOn: '2026-09-23'
frozenReviewHead: 'ceea3e6f15455c91ad1efedde0a4c6907666ebbd'
branch: 'agent/7-5-restore-validate-before-touch-confirm-before-replace-20260921'

All ELEVEN packet obligations (1 HIGH + 10 MEDIUM, all blocking) plus the
sanctioned trivial set were fixed in ONE wave at the frozen HEAD, then
re-validated. Frozen contracts preserved: no schema change, no new ERR code,
`ERR_*` never rendered, the CPIN bytes untouched (the 13 cells byte-frozen),
the zero-nag registry unchanged (3 entries), zero telemetry,
`packages/domain` + `packages/ui-native` untouched, `backup-read.ts`/
`CATALOG_SELECT`/`palate-read.ts` untouched, RQ-4.1 untouched, `.github/`
workflows untouched, sprint-status and the story Status untouched.

## Findings → fixes

| ID | Severity | Fix |
| --- | --- | --- |
| f1 | HIGH | Single-operation lock double-release: the shared `inFlightRef` boolean is replaced by an OWNERSHIP lock (`writeLockOwnersRef` Set + `acquireWriteLock`/`releaseWriteLock`/`isWriteInFlight`) — each flow (setup, change, restore pick, restore confirm) acquires its own token at start and its settle path releases ONLY that token, so a later-started flow's release can never free a still-running flow's lock. (Wave 2 scoping correction: the ORIGINAL "ALL consumers observe the composed lock" sentence overclaimed start-gate composition — the consulted start-gates are `beginExport`, `beginSetup`, `beginChange`, `beginRestore`, and the exporter's `pageLocked` consult, while `beginRestoreConfirm` DELIBERATELY starts over concurrent holders (it acquires its own token without consulting `isWriteInFlight()` — the sanctioned W45-15 interleave), so it consumes the lock's ownership discipline without being a start-gate composition.) Proven by the new render arm W45-15 (the exact interleave: hold pick → tap Change folder → settle pick to gate → tap [Restore] → settle the change → the export tap stays a silent no-op while the confirm window is open; plus a State A leg pinning the setup no-op during a held confirm). |
| verdict-null | MEDIUM | `restore-decisions.ts`: the entry verdict validates as a LOCKED-VOCABULARY STRING, never nullable (`RestoreEntryRow.verdict: string`; the Zod refine drops the `null` accept) — the stored column is NOT NULL (schema.ts L64, untouched), so a null-verdict file is now the generic INVALID arm with ZERO writes instead of gate-authorizing a file whose replace INSERT fails wholesale. V45-8's rt-3 corpus re-pinned to a locked verdict; V45-3 gained the explicit null-verdict malformed shape; new end-to-end I01 arm I45-9 over the REAL validator + REAL store proves the class lands invalid with zero writes and `confirmRestore` fails closed (gate-authorization never reached). |
| failed-picker funnel (sec-1 + ei-1) | MEDIUM | `restore-flow.ts`: `pickBackupFileViaOS` maps EVERY pick-seam rejection (the deferred `expo-document-picker` import AND the `getDocumentAsync` call) to `{canceled: true}` (the 7.1 platform.ts bare-catch pattern), and `pickAndValidate` wraps the pick CALL itself so a rejecting injected seam lands the same canceled family — the catch-all stays the R3 read/validate family. Proven by the R2 seam-face arm (a rejecting pickFile double → `{outcome:"canceled"}`, zero file reads/consults/writes/events) and the render W45-5 rejected face (the REAL flow adapter over a rejecting double via `jest.requireActual`: zero surface, zero announcement, zero writes). |
| unbounded read/parse (sec-2) | MEDIUM | `restore-decisions.ts` owns the documented resource caps: `RESTORE_MAX_FILE_TEXT_LENGTH` (32 MiB) enforced BEFORE `JSON.parse` (over-cap ⇒ the invalid decision, never a throw past the catch) and consumed again by the flow's read seam (defense in depth); the envelope schema caps `entries` at `RESTORE_MAX_ENTRIES` (100 000), timestamps at 64 chars, ids at 128, type at 256, identity fields at 256 (capture hard-caps distillery/expression at 80), origin at 128, `flavor_tags` at 64×128, notes at 100 000, price at 256, meta values at 64. Proven by V45-9 (the over-cap text, the parseable 81-char exportedAt that never reaches the gate, the 100 001-entry cardinality fixture, per-field samples — all invalid with zero writes) and the flow-lane oversized-file arm (the invalid decision before any store consult). |
| restore-tap queue-behind (sec-3) | MEDIUM | `settings.tsx`: `beginRestore` now QUEUES BEHIND a restore run itself (`pendingRestoreRef` wired at the restore settles — the restore-queued-behind-restore direction; restore-behind-folder-write already queued). The W45 arm that pinned the silent no-op is UPDATED (W45-2 middle segment): the pick seam is invoked exactly once more after the settle with the spinner-on-tapped throughout, and W45-4's repeat-press leg is re-pinned to the queue-behind semantics with the recorded reason. The queued-tap-then-unmount arm (W45-16) pins that NO picker opens post-unmount. |
| quiescence straggler window | MEDIUM | `writer-runtime.ts`: the drain is now the SETTLE-AND-RECHECK LOOP — after every sentinel settle it re-sentinels until one of its own enqueues lands with NO intervening caller (observed through the core's ADDITIVE observational `enqueueCount()` on `SnapshotWriterCore`; coalesced callers included), bounded at 4 attempts with the same silent-counted failure semantics (exhaustion is REPORTED, never thrown); never a fresh factory and the T-Q proofs stay byte-green (the counter changes no T-Q state). A re-sentinel may coalesce into the straggler's queued slot or queue behind it — both settle only after it. Proven by C45-13 (the interleave arm: a request enqueued while the sentinel runs is awaited; zero writer work after the drain resolves). The writer-runtime header and the transition table's `quiescenceSeamBinding` text were corrected to the loop semantics. |
| queue-behind post-unmount start | MEDIUM | `settings.tsx`: `pageAliveRef` is set FALSE by the unmount cleanup BEFORE the epoch bumps; the unified settle drain (`drainQueuedEntryPoints` — change first, then restore, each begin* re-queuing behind whatever is still in flight) consults it and SKIPS the deferred start when the page is gone (the pending queue is cleared instead). Proven by W45-16 in BOTH queue directions (restore-queued-behind-setup and change-queued-behind-restore: zero picker/flow invocations after the post-unmount settle). |
| W45-12 late-settle leg | MEDIUM | W45-12 strengthened: the unmount-mid-run arm now holds the confirm at a CONTROLLABLE gate, releases it AFTER the unmount, and asserts zero announcements, zero meta writes, no crash, and the underlying A/B unchanged on re-mount (a fresh mount re-derives State B over the same meta). A cancel-on-unmount implementation fails the arm (any cancel-path surface/write would violate the zero-announcement/zero-write assertions or the re-mounted State B truth). |
| W45-2 queue-behind deferral | MEDIUM | W45-2's change-queue-behind segment now asserts the change-flow/picker double's invocation count stays 0 during the held-restore window and the change flow's picker seam starts only AFTER the settle (ordering across the doubles' event streams), keeping the spinner/never-disabled assertions. Coheres with W45-15's interleave arm (one arm set). |
| R14 header-back overlay exit | MEDIUM | New render arm W45-17 reaches State C and State D, fires the DrillInHeader exit control, and asserts the exact no-param `router.back()` (`{method:"back", args:[]}` — the no-params census), zero app-side records of the exit, zero writes, and the underlying A/B state intact on return. Recorded: the readiness map's AC1 planned evidence gains the leg (JSON updated); the automation-expansion record gains a remediation-note appendix; the transition table's R14 row proving content is UNCHANGED (the legs join its automation). |

## Sanctioned trivial set (same wave)

| ID | Fix |
| --- | --- |
| f2 | `startRestore` constructs the flow BEFORE arming any state (the `beginExport` clean pattern) — a no-runtime restore tap is the clean silent no-op, never a stuck spinner or a wedged re-entry guard (`restoreBusy`/`restoreInFlightRef` never armed). |
| f3 | The rejected sentinel settle (and a bounded-drain exhaustion) is counted in `restore-flow.ts`'s `silentFailures` — the drain reports `{attempts, rejectedSettles, exhausted}`; C45-4 asserts the counted rejection. |
| f4 | `pickAndValidate` composes the gate through the CONSUMED `decideRestoreGate` seam — the inline `{m}/{n}/{date}` re-composition is gone. |
| f5 + generic-reason-key-duplicated | `restore-flow.ts` imports `RESTORE_GENERIC_REASON_KEY` from `restore-decisions.ts`; the duplicated local `RESTORE_GENERIC_REASON_KEY_FALLBACK` literal is deleted. |
| version-reason-precedence | The version gate is hoisted ABOVE the fixed-key-order fence — ANY present-but-not-1 version lands the founder-ruled version reason (the absolute reading); V45-2 gained the drifted-key-order + version-2 leg. |
| tq-45-stale-planned-gate-type | `restore-flow.test.ts`'s `PlannedGateDecision` is re-based onto the real outcome union; the R2 arm's `as unknown as` cast is dropped. |
| tq-45-dead-double-mount | The five dead first `mountRuntime(makeFakeMeta())` calls (immediately overwritten doubles in W45-5/6/7/10/14) are deleted. |
| ST45-3 regex (sanctioned trivial) | The single-importer census gains the `require()` form (a require-shaped `expo-document-picker` binding fails the census too). |

## Recorded, NOT fixed this wave (advisories)

- `openvex-v6-assertions-unexecuted` — closes at the integration closeout run.
- `ei-2 census regex require-form (pre-existing advisory class)` — recorded;
  only the sanctioned ST45-3 require() form extension landed (above).

## Lane totals (wrappers; from the worktree root, post-fix)

| Lane | Command | Result |
| --- | --- | --- |
| Node | `scripts/dev/test-unit.sh --filter=mobile` | **688/688 passed, 0 failed** (87 suites; wave baseline 683/85 at `ceea3e6` → +2 suites / +5 tests: C45-13, the R2 rejecting arm, the R3 oversized-file arm, I45-9, V45-9) |
| Render | `scripts/dev/test-unit.sh --render --filter=mobile` | **37 suites / 625 tests passed** (wave baseline 622 → +3 arms: W45-15, W45-16, W45-17) |
| Lint + typecheck | `pnpm exec turbo run lint typecheck --filter=mobile` | **2 tasks successful** (biome: 0 errors; the 404 noNonNullAssertion warnings are the recorded baseline, unchanged) |

New/extended suites: `restore-flow.test.ts` (C45-13 + the two expansion arms +
the C45-4 count assertion), `restore-sqlite.test.ts` (I45-9),
`restore-decisions.test.ts` (V45-9 + the V45-2/V45-3 legs + the V45-8 re-pin),
`settings.render.test.tsx` (W45-15/16/17 + the strengthened W45-2/W45-5/W45-12
+ the W45-4 re-pin), `structure.test.ts` (the ST45-3 require-form census).

## Targeted gates (all PASS)

| Gate | Result |
| --- | --- |
| `check-externalized-strings.sh` | PASS — 88 source files, zero copy changed (the 13 frozen cells byte-untouched) |
| `check-zero-nag-prompts.sh` | PASS — registry unchanged: 3 entries (1 sanctioned, 2 declared non-prompts) |
| `check-network-ban.sh` | PASS — 106 app-code files |
| `check-purity.sh` | PASS |

## Frozen-contract preservation notes

- `schema.ts` untouched (the verdict strictness is validator-side; the NOT NULL
  column is the source of truth the validator now mirrors).
- `queue.ts` gained ONLY the additive observational `enqueueCount()` member —
  no T-Q state, no scheduling change; every committed T-Q proof stayed
  byte-green (the full node lane confirms).
- The writer-runtime drain keeps settle-based (never success-based) quiescence;
  a rejected settle still maps QUIESCENT — it is now also COUNTED (f3).
- The page's queue-behind drain order is deterministic (change first, then
  restore; each begin* re-queues behind whatever is still in flight) and the
  alive gate skips deferred starts without cancelling any in-flight run.

## Pending / no-claim (unchanged obligations)

Device OS document-picker presentation/UX, native AT traversal, native spoken
output, and representative-ARM evidence stay pending/no-claim (the
invocation-seam boundary, E7-R11). `test-e2e.sh smoke` stays outside this
wave's evidence (no app-surface navigation change).

## Wave 2 amendment (cap claims superseded)

The unbounded-read/parse row's cap list above is SUPERSEDED by the wave-2
producer-bound re-derivation (see
`verification-story-7-5-remediation-wave-2.md`): the producer-UNCAPPED
free-text fields (`name_override`, `notes`, `price_paid`) carry NO validator
cap any more (the app's own backups always restore — the wave-1 caps on those
fields were the denial-of-recovery class), every remaining cap is sized above
its ENFORCED producer bound, and the 32 MiB file-text cap is documented as the
DISTINCT transport-bound resource invariant (never a field cap) with its
honest measured sizing. The row's V45-9 proof shape is extended (not
replaced) by the wave-2 app-produced-extreme legs.
