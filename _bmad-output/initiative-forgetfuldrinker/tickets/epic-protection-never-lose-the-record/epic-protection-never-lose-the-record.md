---
type: epic
title: Protection — Never Lose the Record
parent: initiative-forgetfuldrinker
covers:
- R41
- R42
- R43
- R44
- R45
- R46
- R47
- R48
- R49
after:
- epic-foundation-a-trustworthy-app-that-opens
risk: high
status: done
---

# Protection — Never Lose the Record

## Description

One-time backup setup with proof round-trip, silent atomic full-snapshot backup after every save, change folder, manual export, validate-before-touch restore with confirmation gate, exhaustive frozen-copy settings page.

## Outcome

A drinker can save a backup, validate it and safely restore a chosen snapshot.

## Requirements

- R1 (parent R41): One-time automatic-backup setup — choose Backup Folder once via OS picker (Android SAF / iOS file provider) with persisted read/write permission; setup validates by test-file round-trip (write → read → delete) and writes first full backup immediately; setup failure shows `ERR_BACKUP_FAILED` inline with plain reason; button stays live; canceled picker is silent no-op.
- R2 (parent R42): Automatic full-snapshot backup after every save — once configured, backup written automatically after every entry save (create or edit), silently; complete full snapshot, never a delta, written atomically (temp + rename); fire-and-forget (never blocks save path); fires only on saves that persist changes; writers serialized with at most one queued follow-up that reads current DB state at execution time.
- R3 (parent R43): Save always succeeds locally — entry save succeeds regardless of backup health; failed backup never interrupts save, never notifies, retries at next save; post-setup failures silent; staleness of "Last backup" date is the only failure signal (identical styling, no escalation).
- R4 (parent R44): Change folder — user can change Backup Folder at any time; control never disabled; backup written to new folder immediately; old folder's file left untouched.
- R5 (parent R45): Plain-file, no-password backup format — Backup Snapshot is a plain file requiring no password; page states plainly: "Stored as a plain file in a folder you choose — anyone who can open that folder can read it. We never see it."
- R6 (parent R46): Manual export — "Export a copy now" at any time, independent of automatic backup; works with no folder configured; writes current catalog to OS save sheet; fire-and-forget; success shows transient "Copy saved ✓" that auto-reverts.
- R7 (parent R47): Restore entry point — "Restore from backup" always present, fixed position, never hidden or disabled in any state (A–E, including temporary restore-outcome overlays); reachable via all three entry paths (⚙ header, milestone suggestion, empty-catalog restore link), behaving identically.
- R8 (parent R48): Validate-before-touch, confirm-before-replace restore — file selected via OS document picker validated entirely before any write (parses + Zod schema + version compatible + entry count ≥ 0); restore always replaces, never merges; valid → confirmation gate with count delta ("replace your current record ({m} entries) with {n} entries from {date}. Any unsaved log draft will be discarded.") + [Restore] [Cancel]; confirmed → replace as one SQLite transaction (failure rolls back with catalog intact) → draft discarded → success panel with proof "{n} entries restored" + "Backup from {date}" → [View my catalog]; post-restore fresh snapshot if folder configured; invalid → `ERR_RESTORE_INVALID` failure panel + "Your current record was not changed." + [Try another file]; canceled picker/gate → no change, no message; single-operation page during writes (spinner on invoked button, rest inert; polite live region announcements).
- R9 (parent R49): Exhaustive settings inventory — page contains exactly: Choose a backup folder (State A) / status row + Change folder (State B) · Export a copy now · Restore from backup · Send feedback (mailto: intent) · About/privacy statement; deliberately absent: account section, cloud-brand picker, backup-frequency control, notifications section, telemetry toggle, backup-health score, encrypted backup option, push notifications; status row one SR announcement; ✓ never carries meaning alone; 5.1 copy table frozen verbatim (NFR-10).

## Constraints

Preserve the initiative's privacy, offline operation, accessibility and data integrity requirements. Keep test evidence separate from release authorization.

## Done when

- Backup Engine & One-Time Setup meets the acceptance criteria in ticket 1.
- Automatic Snapshot After Every Save meets the acceptance criteria in ticket 2.
- Change Folder & Plain-File Format meets the acceptance criteria in ticket 3.
- Manual Export meets the acceptance criteria in ticket 4.
- Restore — Validate-Before-Touch, Confirm-Before-Replace meets the acceptance criteria in ticket 5.
- Exhaustive Settings Page meets the acceptance criteria in ticket 6.

## Boundaries

Current Android distribution is restricted to invited friends through supervised Google Play Closed testing (Alpha). Historical references to Internal testing are superseded. No release, audience expansion or iPhone work follows from this migration.

## References

- Parent — `_bmad-output/initiative-forgetfuldrinker/initiative-forgetfuldrinker.md`
- Scope and original criteria — `_bmad-output/initiative-forgetfuldrinker/archive-v6/epics.md`, Epic 7

## Notes

Retrospective: [Protection — Never Lose the Record](epic-protection-never-lose-the-record-retrospective.md)
