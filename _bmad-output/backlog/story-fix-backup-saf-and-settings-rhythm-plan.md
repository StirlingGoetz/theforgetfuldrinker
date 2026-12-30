---
ticket: story-fix-backup-saf-and-settings-rhythm
type: bugfix
status: done
title: Fix the Android SAF backup port and the settings page rhythm found on device
created: '2026-10-22'
route: dispatch
review_loop_iteration: 1
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Device testing on the Project-015 AVD proved the 7.1 backup platform binding had never actually worked on Android, because no wrapper covered it. Automatic backup setup failed on every real folder with the frozen "Couldn't use that folder" reason. Three separate faults stacked: (1) `write` passed `application/json` for every artifact, so SAF stored the round-trip probe as `…proof.txt.json` while every read/delete addressed `…proof.txt`; (2) every operation addressed SAF children by composing `new File(directory, name)`, a synthetic `content://…/tree/<tree>/<name>` URI the provider rejects outright; (3) SAF has no `rename` at all (`FileSystemPath.rename` delegates to the Java path and throws for `content://`), so the atomicity seam could never commit. The settings page also lost its vertical rhythm: caps section labels sat hard against the controls they introduce, and the 2xl separator had no bottom gap.

**Approach:** Resolve SAF children by listing the granted directory; derive the MIME type from each artifact's own name so SAF preserves it; name the temp artifact `.tmp.json` so it survives verbatim; implement the rename seam as copy-then-delete in the conservative order. Give section labels and the separator their missing spacing.

## Boundaries & Constraints

**Always:** Keep the locked snapshot envelope, the ownership guard, the state machine, the queued drain, and every frozen copy cell byte-unchanged. The one window SAF cannot close (a death mid-destination-write) stays documented, and a partial snapshot is rejected by the existing discriminators rather than consumed.

**Never:** No new dependency, no schema change, no new ERR code, no invented copy. Do not "fix" State B's missing AUTOMATIC BACKUP label — that omission is the pinned FR-45 no-restatement contract.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Fresh folder, setup | no artifacts present | Proof passes, snapshot committed, State B | Frozen failure reason on any step failure |
| Stale snapshot present | same-name app artifact | Replaced through a real provider document | Foreign content refuses before any write |
| Temp artifact | `….tmp.json` | Stored verbatim (name ends in `.json`) | N/A |
| Missing document | absent name | read rejects; delete/exists are no-ops | Real not-found, never silent success |
| Rename | temp → final | Destination holds source bytes, source removed | Copy-then-delete; no provider rename attempt |

</frozen-after-approval>

## Code Map

- `apps/mobile/src/services/backup/platform.ts` — child resolution by listing, `mimeTypeForName`, copy-then-delete rename.
- `apps/mobile/src/services/backup/atomicity.ts` — `SNAPSHOT_TEMP_FILE_NAME` → `forgetfuldrinker-backup.tmp.json`.
- `apps/mobile/src/services/backup/ownership.ts` — name-class comment follows the rename.
- `apps/mobile/app/settings.tsx` — `sectionLabel` and `sectionSeparator` spacing.
- New: `apps/mobile/src/services/backup/platform.android.render.test.tsx` (7.1-DEV-A1…A6).

## Tasks & Acceptance

**Execution:**
- [x] Resolve SAF children by listing — composed paths can never address a provider document.
- [x] Derive the MIME type from the name — a blanket type makes SAF extend the stored name.
- [x] Rename the temp artifact to `.tmp.json` — it must end in `.json` to survive verbatim.
- [x] Implement rename as copy-then-delete — SAF exposes no rename for `content://`.
- [x] Add the missing Android port lane and prove it non-vacuous.
- [x] Restore the settings page's section rhythm.

**Acceptance Criteria:**
- Given a real Android folder, when backup setup runs, then State B commits a real snapshot file.
- Given any artifact name, when it is written, then SAF stores it under that exact name.
- Given the temp artifact, when the atomic rename runs, then the final name holds the new bytes and no temp remains.

## Verification

- `scripts/dev/test-unit.sh` — 734/734.
- `scripts/dev/test-unit.sh --render --filter=mobile` — 81/81 suites, 673/673 tests.
- `scripts/dev/test-integration.sh` — `INTEGRATION: PASS`.
- Device: setup reaches "✓ Backed up / Last backup / Folder: Documents" and `/sdcard/Documents/forgetfuldrinker-backup.json` exists; settings rhythm verified visually.

## Review Triage Log

- SAF probe name extended by the MIME type — **high, patched** (name-derived MIME, 7.1-DEV-A1).
- Composed SAF child paths never resolve — **high, patched** (listing-based resolution, 7.1-DEV-A2/A3).
- `File.rename` throws for `content://` — **high, patched** (copy-then-delete, 7.1-DEV-A5).
- Temp artifact classified as text/plain → SAF stored `…tmp.json` — **high, patched** (`.tmp.json` name).
- Section labels and 2xl separator lacked spacing — **medium, patched** (device-verified).
- State B "missing" AUTOMATIC BACKUP label — **rejected**: pinned FR-45 no-restatement contract; the render lane caught the attempted change and it was reverted.
