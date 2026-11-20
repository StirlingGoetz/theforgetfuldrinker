---
title: 'R3: truthful restore outcomes and atomic record flags'
type: 'bugfix'
created: '2026-11-20'
status: 'draft'
route: 'dispatch'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="parent-bound approved intent; independent planning validation remains pending">

## Intent

**Problem:** SEC-03 MEDIUM: Settings can claim an unchanged record after replacement committed. SEC-04 LOW advisory: record flags currently replace separately and can diverge from entries.

**Approach:** Replace entries, draft and the fixed record-owned flag set in one guarded FIFO transaction; report four evidence-based outcomes. This is the single goal of request `app-security-remediation-20261119-r3`, story `8.103`, at source `02c3d1d4af215ee13216e43296263b763fe2e677`.

## Boundaries & Constraints

Always preserve validate-before-touch, explicit consent, verbatim snapshot facts/version, one process writer, existing bounded drain, page locking, alive/epoch/cancel suppression and FR-47's always-enabled restore entry. Use only `RECORD_OWNED_SNAPSHOT_META_KEYS`: present upsert, absent DELETE. Replacement never reads/writes/deletes device-local keys or writes `backup_last_timestamp`. Preserve original errors, including rollback failure. No new ERR code.

This planning leaf writes only this spec and its two companions, executes no tests, changes no product/canonical docs and makes no commit. Parent commits the completed, independently validated plan before production work. Later bounded canonical amendments are listed in the test plan. No R2 transport/admission, provider/cache, framework/config/dependency, device, lifecycle or unrelated repair.

## I/O & Edge-Case Matrix

| Evidence | Outcome | Settings |
|---|---|---|
| Validation rejection; or failure before COMMIT attempt with affirmative no-start evidence or rollback acknowledged if begun | `precommit-unchanged` | Existing failure title/reason/reassurance + Try another file |
| COMMIT resolved, actual database count equals file count | `committed-verified`, required `restoredCount` | Existing success panel byte-green |
| COMMIT resolved, proof throws/differs | `committed-unverified`, optional observed `restoredCount` | Applied-but-unconfirmed panel; Catalog + Try another file |
| COMMIT throws, or rollback fails | `outcome-unknown` | Distinct unknown panel; Catalog + Try another file |

COMMIT throws remains unknown even if rollback resolves. Cancellation is a silent control path, not a fifth persistence outcome. Never render the unchanged sentence or a fabricated count for uncertain outcomes. Companions define postcommit failures and each transition.

</frozen-after-approval>

## Code Map

Paths below are repository-relative; anchors inspected at the source above.

- `apps/mobile/src/data/restore-replace.ts:103–166`: guarded transaction/builders; currently entries/draft only, rejects original error.
- `apps/mobile/src/services/backup/restore-flow.ts:139–142,374–484`: binary result, postcommit meta loop, count failure funnel; remove the loop, preserve transport lines 160–291 and admission.
- `apps/mobile/src/services/backup/serializer.ts:32–46`: fixed record key and excluded device keys; consume without changing serializer/envelope.
- `apps/mobile/app/settings.tsx:193–197,907–920,1010–1086,1306–1348`: panel/result handling and unchanged announcement; reuse Catalog route and retry action.
- `apps/mobile/src/strings/en.ts:447,509–524`: existing frozen bytes; exactly four additive cells specified in `acceptance-test-plan.md`.
- `apps/mobile/src/services/backup/restore-sqlite.test.helpers.ts:261–285,350–373,470–486`: migrations, real driver and full-state oracle. Existing COMMIT fault throws before executing SQL; add genuine after-effect proof separately.

## Tasks & Acceptance

**Execution, in dependency order:**

- [ ] Parent: validate `state-transition-table.md` and `acceptance-test-plan.md` independently and commit all three planning files before ATDD/production.
- [ ] `apps/mobile/src/data/restore-replace.ts`: pure allowlisted meta builders inside the same guarded job; phase evidence distinguishes BEGIN not-started/active/unknown, COMMIT attempt/resolution and rollback acknowledgement without replacing the original error. Use the existing same-connection native transaction-state API only for rejected BEGIN; no connection/runtime redesign.
- [ ] `apps/mobile/src/services/backup/restore-flow.ts`: consume phase evidence, pass validated record meta, remove postcommit meta replacement, return the four outcomes. Keep drain/discard/proof/final-write order and one writer.
- [ ] `apps/mobile/app/settings.tsx`: exhaustive outcome panels and one composed polite announcement per eligible settled outcome; unknown escaping failures never default to unchanged. Keep lock/queue/cancel behavior.
- [ ] `apps/mobile/src/strings/{en.ts,content.test.ts}` and bounded canonical documents: add/pin the four cells; reconcile only restore truth conditions.
- [ ] Add real migrated SQLite and composed render proofs; retain every 7.5 suite and document only the explicit equal-or-stronger repins in the companion plan.

**Acceptance Criteria:**

- **R3-AC1:** Given each transaction/proof fault, when restore settles, then the reported outcome follows the matrix and uncertain record state never claims unchanged.
- **R3-AC2:** Given either uncertain panel, when Catalog is pressed, then the existing no-param route opens; retry opens a fresh picker/gate without automatic replacement replay.
- **R3-AC3:** Given present/absent record flags, when confirmed restore commits, then entries/draft/flags change together while device keys/timestamp remain unchanged by replacement.
- **R3-AC4:** Given injected before/after-effect faults, when real SQLite is inspected/reopened, then full stored state proves rollback or replacement; original errors survive rollback failure.
- **R3-AC5:** Given all page arms, when rendered/announced, then gate/success/cancel bytes remain preserved, new copy matches canonical amendments, and unchanged claims occur only with proof.

The transition/test companions are normative for this bounded task. Earlier broad prospective combined-reader/dismissal/draft-hold/store-reopen obligations are not implemented or closed here; they require separate parent disposition. `trace-01` remains blocking/rejected, `fullS1Qualified=false`; `tq-r2-i01-signal-cleanup` remains pre-existing/contested and blocking. R3 tests close neither. R1 remains undelivered. Existing Expo TS2375/TS2307, unresolved Zod GHSA and blocked integration assurance remain unchanged.

## Implementation Notes

## Spec Change Log

## Review Triage Log
