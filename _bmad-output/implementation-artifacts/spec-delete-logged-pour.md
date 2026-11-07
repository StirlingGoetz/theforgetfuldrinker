---
title: 'Delete a logged pour'
type: 'feature'
created: '2026-11-06'
status: 'in-progress'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '027604ee1ebb599a2a70f2bac116c41acd283353'
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** A logged pour can be corrected (edit) but never removed — the PRD deliberately excluded delete ("no delete in v1; records are corrected, never deleted", §7 L721 / FR-21). The founder now requests deletion; that v1 exclusion is superseded by this request.

**Approach:** Add one confirmed, destructive **Delete** action to Entry Detail's contextual action bar (the drill-in that already owns the record's actions). A new guarded FIFO delete seam commits `DELETE FROM entries WHERE id = ?` on `StoreRuntime.writeQueue`; success exits to the Catalog (which already re-reads on focus); failure rolls back fully and shows the page's full-page Quiet Error. No undo, no second doorway.

## Boundaries & Constraints

**Always:**
- Delete lives ONLY on Entry Detail's ActionBar, LAST after Share and Edit (additive; the 4.6 "exactly two actions" censuses are re-pinned with explicit reasons).
- Exactly ONE OS-native confirm before any delete — `Alert.alert` per the 4.8 discard precedent: Keep (cancel, safe) / Delete (destructive), one-dialog latch, Android `onDismiss` acts as Keep and re-arms. New frozen cells; never reuse/reword `logDiscard*` or `entryEditDiscard*`.
- The delete is ONE FIFO job on `StoreRuntime.writeQueue`: BEGIN → DELETE the one row → COMMIT; best-effort ROLLBACK that never masks the original error; BEGIN failure has nothing to clean; failure raises `ERR_ENTRY_WRITE_FAILED` (vocabulary unchanged — seven codes, no new code).
- Delete-failure arm = the detail page's existing full-page QuietError pattern with ADDITIVE cells; `ERR_*` never rendered; Try again = one user-initiated retry of the held id; Back exits.
- After a committed delete: exit via the page's existing `exitDetail` decision (`router.back()`, or `router.replace(HOME_ROUTE)` when detail is the nav root). No announcement, no toast — the updated Catalog IS the confirmation (4.8 no-toast precedent).
- A committed delete REFRESHES the backup snapshot (founder decision 2026-11-06, option A): via an ADDITIVE entry point on the 7.2 auto-snapshot enqueuer — timestamp-only bookkeeping shape, FIFO-dispatched entry read, THE process-level writer instance (never a queue factory); failure observed + counted silently on the backup side, never surfaced (FR-43 silence family; retry is the next save's re-entry). Restore never resurrects a deleted pour.
- PRD amendment recorded here: FR-21's consequence "No delete affordance exists in v1" and §7 "A deletion tool" (L721) are superseded by this founder request (2026-11-06); planning artifacts stay byte-untouched.

**Never:**
- No undo, no trash bin, no multi-select, no swipe-to-delete in Catalog, no delete on the Edit page, no delete from list rows — single destructive doorway in the drill-in.
- Never widen byte-frozen seams (`CATALOG_SELECT`, `palate-read.ts`, `entry-read.ts`); never modify `entry-write.ts`/`entry-update.ts`, DS components (`ActionBar`, `DrillInHeader`, `QuietError`), the zero-nag registry (a user-initiated confirm behind an existing surface is the declared discard-confirm class), or the backup engine core.
- Palate needs zero changes: it re-derives from table truth on every open.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Happy path | Found entry; Delete tapped; confirm "Delete" | One FIFO job deletes exactly that row; exit via `exitDetail` (back, or home-replace at root); Catalog focus re-read shows the pour gone | N/A |
| Cancel | Delete tapped; "Keep it" (or Android back dismissal) | Zero writes; page unchanged; confirm latch re-arms | N/A |
| Write failure | DELETE transaction errors (e.g. disk full) | Full ROLLBACK — entry intact; full-page QuietError with frozen additive copy; Try again retries the held id once per tap; Back exits | `ERR_ENTRY_WRITE_FAILED` raised internally, never rendered |
| Detail is nav root | Cold deep link `forgetfuldrinker://entry/<id>`, then delete | `router.replace("/(tabs)/catalog")` — never a dead end | N/A |
| Missing/corrupt entry | Row missing/unreadable at open | Existing 4.6 full-page error arm; no Delete action there (actions render only in the found body) | N/A |

</frozen-after-approval>

## Code Map

- `apps/mobile/app/entry/[id].tsx` — the host page. ActionBar render L357–372 (consumed UNMODIFIED — page supplies actions); stable closures `openShare`/`openEdit` L181–186; `exitDetail` L132–139 (`decideExitAction`, `HOME_ROUTE = "/(tabs)/catalog"` in `apps/mobile/src/navigation/exit-destination.ts`); `firstReadLanded` gate L122/L158/L197–209; error arm `display === null` → full-page QuietError L216–236; focus re-read + `cancelled` suppression L150–175. Add: `openDelete` stable callback, confirm state, failure arm, delete invocation.
- `apps/mobile/src/data/entry-update.ts` (L104/L43/L167–179) and `entry-write.ts` (L157, L185–195) — the guarded-FIFO DISCIPLINE to mirror in a NEW sibling `apps/mobile/src/data/entry-delete.ts`. Never modify these files.
- `apps/mobile/src/data/runtime-access.ts` L29 — `createStoreQuery()`, `runtime.writeQueue` singletons the delete runtime consumes; production never constructs queues.
- `apps/mobile/src/data/entry-read.ts` L28 `readEntryRow(query, id)` — existing single-row read (byte-frozen).
- `packages/domain/src/errors.ts` L18–24 — seven locked codes; reuse `ERR_ENTRY_WRITE_FAILED`; `ERR_SHARE_SEND_FAILED`-style new codes forbidden.
- `apps/mobile/src/strings/en.ts` — flat additive `strings` object, story-grouped comments; ownership-split header L11–21 maps `ERR_*` → cells (extend the `ERR_ENTRY_WRITE_FAILED` line). Discard-confirm precedents L373–376 (`logDiscard*`), L325–326 (`entryEditDiscard*`). No "delete" copy exists yet.
- `apps/mobile/app/entry/[id]/edit.tsx` L661–689 — the OS-confirm precedent to mirror: `confirmOpenRef` latch, `Alert.alert(title, undefined, [{cancel},{destructive,onPress}], {onDismiss})`, Android `onDismiss`-fires-only rule (L649–658 comment).
- `apps/mobile/app/entry/entry-actions.render.test.tsx` — re-pin with explicit reasons: 4.6-C01 L435 (inventory "exactly two"), 4.6-C06 L697 (negative inventory incl. "no delete"), closure-stability arms C08 L753/803; constants L123–125. Also `[id].render.test.tsx` L755–756.
- `apps/mobile/app/(tabs)/catalog.tsx` L316/L239/L352 — focus re-read with stale suppression: zero catalog changes needed.
- `apps/mobile/src/services/backup/auto-snapshot.ts` + `writer-runtime.ts` -- additive enqueuer entry point per the founder decision (timestamp-only shape, `getSnapshotWriterRuntime()`, never a queue factory); `app/log/new.tsx` L430–458 / `edit.tsx` L511–527 show the composition-root wiring pattern.
- Gates: `scripts/gates/check-externalized-strings.sh` (all copy externalized), `check-zero-nag-prompts.sh` (registry carries the sanctioned delete confirm as the third declared-non-prompt — 4 recorded entries; see Spec Change Log), `check-palate-copy-thresholds.sh` (no digit tokens 3/10 in copy).

## Tasks & Acceptance

**Execution:**
- [ ] `apps/mobile/src/data/entry-delete.ts` + `entry-delete.test.ts` -- new guarded FIFO delete seam (BEGIN→DELETE id→COMMIT, best-effort ROLLBACK, `ERR_ENTRY_WRITE_FAILED`, double consult of an optional cancel probe per house discipline) + Node-lane tests (commit removes exactly one row; failure rolls back and raises; FIFO ordering; no drafts/meta writes; zero real-save emission) -- the write path.
- [ ] `apps/mobile/src/strings/en.ts` -- ADDITIVE cells: `entryDetailDeleteLabel` "Delete", `entryDetailDeleteIcon` "🗑", `entryDeleteConfirmTitle` "Delete this pour?", `entryDeleteKeepAction` "Keep it", `entryDeleteConfirmAction` "Delete", `errorEntryWriteDelete` "Couldn't delete. Your pour is still saved.", `errorEntryWriteDeleteAction` "Try again" -- extend the ownership-split header mapping for the delete surface under `ERR_ENTRY_WRITE_FAILED`; pin byte-exact + byte-unique + no-digit-tokens in the strings CPIN suite.
- [ ] `apps/mobile/app/entry/[id].tsx` -- additive third action (Delete, last) on the found-body ActionBar; OS confirm per the 4.8 pattern; invoke the delete seam on `runtime.writeQueue`; committed → `exitDetail()`; failure → full-page QuietError arm (additive cells, Try again = one user-initiated retry, Back = `exitDetail`); stable `openDelete` closure -- the UI path.
- [ ] `apps/mobile/app/entry/entry-actions.render.test.tsx` + `[id].render.test.tsx` -- re-pin 4.6-C01/C06/C08 and L755–756 with explicit reasons; new render arms: confirm Keep = zero writes + latch re-arm, confirm Delete = one FIFO delete + exit (back and root-replace arms), failure arm = QuietError + retry + Back, no action in the pre-read/error arms -- proof.
- [ ] `apps/mobile/src/services/backup/auto-snapshot.ts` -- ADDITIVE entry point (e.g. `onRecordMutation()`) enqueueing the timestamp-only shape into `getSnapshotWriterRuntime()` with ports bound per enqueue; called from the committed-delete path in `[id].tsx`; failure counted silently, never surfaced -- backup honesty (founder decision A).
- [ ] `/workspace/AGENTS.md` -- DOX pass: amend the Entry-detail read-view contract (action inventory now three; add the delete contract bullet: seam, confirm, failure arm, exit, no-announcement, PRD-supersession note) -- the binding contract.

**Acceptance Criteria:**
- Given a found entry, when Delete is confirmed, then exactly one row is deleted in one FIFO transaction and the page exits to the Catalog which no longer lists the pour.
- Given the confirm dialog, when the user chooses Keep (or dismisses via Android back), then zero writes occur and a later Delete tap re-opens the confirm.
- Given a failing DELETE transaction, when the write errors, then the store is unchanged, the full-page Quiet Error shows the frozen copy, Try again re-attempts once per tap, and Back exits without deleting.
- Given Entry Detail opened as the navigation root, when a delete commits, then the app lands on the Catalog via replace (no dead end).
- Given any delete path, when Catalog or Palate is next opened, then both reflect current table truth with zero code changes to either.

## Implementation Notes

## Spec Change Log

- 2026-11-07 (DEV): the zero-nag registry grew 3 → 4 entries. The frozen Never clause bars modifying the registry while its parenthetical declares the delete confirm "the declared discard-confirm class"; the root AGENTS.md gate contract rules the resolution — "any future proactive surface must be added to that registry explicitly or the gate fails closed". The gate is per-file fail-closed: an unregistered `Alert.alert` in `entry/[id].tsx` is an unexplained os-alert violation, and there is no mechanism to honor it without a registry entry (no gate weakening, no silent whitelist, no cross-page laundering of the call). The confirm therefore joined the registry as the THIRD `declared-non-prompt` of the SAME class (`entry/[id].tsx`, bind `Alert.alert`); the sanctioned-prompt count stays EXACTLY ONE (the true zero-nag invariant); the gate selftest expectations, its scratch-root builder, the ST41-5/ST45-5 structural pins, and the parent DOX bullets were re-pinned with explicit reasons. The frozen block itself is untouched.

## Review Triage Log

## Design Notes

- ActionBar merges the visible label as the accessible name (icon+label children `accessible={false}`); no separate SR cells (NFR-9).
- No announcement on delete: the page exits and the Catalog re-render IS the confirmation (4.8 precedent).
- Delete never emits the 7.2 `onRealSave` event (exactly-once per committed real SAVE); the snapshot refresh rides the additive enqueuer entry point instead (founder decision A).

## Verification

**Commands:**
- `scripts/dev/test-unit.sh --filter=mobile` -- expected: green, positive Node totals (incl. new `entry-delete` suite).
- `scripts/dev/test-unit.sh --render --filter=mobile` -- expected: green, positive Jest suite/test totals (incl. re-pinned 4.6 arms + new delete arms).
- `scripts/gates/check-externalized-strings.sh` -- expected: green (all new copy externalized).
- `scripts/gates/check-zero-nag-prompts.sh` -- expected: green; registry = 4 recorded entries (sanctioned prompts 1, declared non-prompts 3 — the delete confirm joined the SAME declared discard-confirm class; see Spec Change Log).
- `scripts/dev/test-integration.sh` -- expected: green (gates + scripts/tests).

**Manual checks (if no CLI):**
- Worktree/branch hygiene per standing rules: dedicated worktree under `.worktrees/`, branch off current `main`, PR targets `main`; no workflow registration (owner-approved Actions pause).
