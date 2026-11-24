# R1 run15 oracle retirement and second-grant decision

Status: ADOPTED by the actual user on 2026-11-24 (option A plus an explicit
second-folder behavior). This record authorizes test-oracle retirement only. It
changes no production behavior, no schema, no dependency, no journal format,
no copy, no backup authority rule and no release claim.

## Authority

- Actual user choice: keep the safer preservation behavior; retire the outdated
  expectations case by case while keeping every preserved-refusal assertion;
  then run the complete clean verification, fresh review and per-story merge
  sequence.
- Actual user choice: when a second backup folder is selected while a backup is
  running, that second choice gets its own attempt (the existing test's
  expectation).
- Base source: `3a620e78bd57b977315dd0a369f688703d3af1ba` (tree
  `d7f6b1a1cde7bc8fbba94ac3ed55d7342853e5b9`). The 65 observed failures are
  carried authored oracles, not new regressions.

## Class A — repeated needs-recovery diagnostic (32 cases)

Observed: 30 cases expected three metadata writes on each of two entries
(`recoverFailure`, actual-Q) and received zero; 2 removal cases expected a
role-phase write for `forgetfuldrinker-backup.kept.<n>.json` and received an
unknown name.

Production truth: `SnapshotReplacement.recoverFailure` records at most one
`needs-recovery` checkpoint and an already-acknowledged diagnostic is never
rewritten without progress. The zero-write entry is therefore the adopted
behavior, not a defect (`AL-1`, `EL-2`, `EL-3`, and the recorded "repeated
failed entries must not consume authority revisions without progress" rule).

Positive successor (test-only):
- exactly ONE of the two entries may record the three-write needs-recovery
  transfer, with the exact K-transfer / J-phase / K-settled shape and its fixed
  event identity;
- a write-free entry must preserve exact acknowledged J and K bytes;
- the case fails if neither entry transfers or if a second transfer appears.

Retained archives: `forgetfuldrinker-backup.kept.<n>.json` is a private
retention copy, never a creation role. The oracle now requires
`phase === "promoting"` plus the exact acknowledged handoff archive name/URI in
`backup_retention_handoff:<fingerprint>`; it no longer applies the role pending-K
fence to that class. Every role mutation still requires settled K and a
creation/repair phase.

## Class B — resolved original oracles (31 cases)

Observed: each scenario now executes its full recovery/retry oracle and
returns; `originalFailure` is `null`, so the RED-preservation latch failed. The
historical 754 failure was a different boundary (the injected fault did not
execute). The fault now executes exactly once and the case's own invariant
assertions pass.

Positive successor (test-only): an exact retirement set keyed by case id, with
both directions enforced:
- a resolved arm is legal only for a listed id;
- a listed id may not still reproduce its original failure.

Mechanism evidence that continues to run:
- create-record-before-J: the K-recorded fragment is released only after its J
  receipt is acknowledged, and the exact independently fixed survivor exists;
- wrong-suffix: provider documents and every metadata row are byte-unchanged,
  the unowned wrong-name occupant is retained, and the refusal has zero effects;
- diagnostic-K-J cut-before: the fresh retry records exactly one
  needs-recovery checkpoint (staging to needs-recovery), retains the T receipt
  identity and operation, and changes no other metadata row.

## Class C — settlement (2 cases)

The two held cases failed because the fixture modelled the second folder as a
synthetic child path of the first grant (rejected as a grant) and because a
second fixture reset the module isolate after the shared production context was
loaded.

Corrections:
- the native double mints a created document under the directory that performed
  the creation, so a separately granted tree keeps its own tree id (root
  creations keep their historical URIs byte-identical);
- the second store fixture is built before the shared production context.

Result, with unchanged production code: the queued second selection runs its
own attempt and commits with its own grant, the durable confirmation names that
grant, no document is written under the unexecuted third grant, and a third
coalesced different-grant request still fails honestly instead of borrowing a
commit.

## Preserved boundaries

- No production (non-test) file changes.
- Every preserved-refusal, exact-bytes, zero-effect, single-transfer, retained
  copy and phase-authority assertion remains, and new negative directions were
  added.
- All historical RED receipts, the original 754 failures, the 1698 frozen IDs
  and 57 mappings stay intact.
- Native/provider durability, SAF, AT, spoken output, representative ARM, store
  approval, policy hosting and release qualification remain pending/no-claim.
- Remediation/ruling counters are unchanged by this record; the canonical loop
  remains the authority for progression.
