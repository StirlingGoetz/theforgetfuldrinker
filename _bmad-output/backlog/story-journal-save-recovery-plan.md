---
ticket: story-journal-save-recovery
type: bugfix
status: done
title: Keep Journal corrections and drafts after a failed save
created: '2026-12-29'
route: oneshot
review_loop_iteration: 0
context:
- '{project-root}/AGENTS.md'
---

<frozen-after-approval reason="human-owned intent">

## Intent

Exercise both successful and failed logging through BMAD. When a write fails, a user must be able to retry without losing the notes they see or their original verdict. A fast failed save must leave the latest draft recoverable on exit. Discard must still win, including when a previous draft has not finished loading.

</frozen-after-approval>

## Implementation Notes

- The BMAD mobile test design mapped independent stages, quick entry, edit, recovery, migration, discard and process death to the existing Expo, SQLite and Android harnesses. The app works offline, so there is no HTTP service to simulate.
- The first fault injection reproduced a missing Oak correction on retry and a missing pending draft on rapid rollback. Capture now uses current selections with the original failed verdict on Try again. An unchanged retry preserves the same choices.
- The review pass reproduced a delayed failure after unmount, a cleared length that returned after a late read, and a duplicate draft write after a second failure. Recovery now belongs to the existing draft and transaction runtimes. A recovery callback can replay only its own interrupted payload. Explicit discard and session replacement invalidate it.
- The form blocks edits during the transaction. The header remains usable for discard. Previously stored drafts are compared to the merged form, including an empty result. The successful save path adds no draft writes.
- Loss of all writable storage can still prevent both an entry and a draft from being written. The current form and Try again remain available. Tests inject write faults with synthetic data and make no claim about a specific phone or release.
- When a second capture opens while a save is pending, it waits for the commit or the queued recovery write before beginning its draft session. A failing test first reproduced the premature read. The revised test verifies zero early reads, one settled read and the restored Oak selection.

## Review Triage Log

- High, fixed. The first screen-level recovery could be lost after unmount. The save runtime now handles rollback, and the delayed-insert test closes the screen before rejection.
- High, fixed. A late read could restore a length explicitly cleared during loading. The merged form now compares with the stored payload and writes an empty object for that clear.
- Medium, fixed. Repeated failure could rewrite a delivered draft. The scheduler returns only cancelled pending work. A real SQLite change counter remains constant through another failure.
- High, fixed. Interactive selections could diverge from an in-flight retry. Capture blocks edits during the write, dismisses the keyboard and keeps the exit action available.
- Medium, fixed. A test could have passed through unmount alone. It now drains the queue with the clock frozen and checks persistence before unmount and no duplicate afterward.
- High, fixed on recheck. Reopening during a delayed failure could cancel the old recovery. The next form now waits for that save to settle. Independent inspection verified the ordering.

## Additional regression checks

The database tests also demonstrate that explicit discard and session replacement invalidate the previous recovery. A simulated outage of both storage writes keeps the form usable. Once storage accepts writes again, one manual retry commits the corrected length with no duplicate entry. The device checks use synthetic pours on the project emulator.
