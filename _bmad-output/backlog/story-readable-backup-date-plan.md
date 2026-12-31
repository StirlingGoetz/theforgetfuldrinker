---
ticket: story-readable-backup-date
type: bugfix
status: done
title: Readable backup date and time
created: '2026-10-22'
route: oneshot
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Restore currently displays the backup timestamp as raw ISO text, such as `Backup from 2026-10-22T01:55:03.051Z`.

**Approach:** Display `Backup from 22 Oct 2026 at 01:55 UTC`, using the existing UTC day, abbreviated month, and year convention plus zero-padded 24-hour time. The user additionally requested friendly time to distinguish backups made on the same date. Apply the same readable date to the restore confirmation and success announcement. Preserve the original timestamp in backup files, validation, flow state, and metadata. Work exclusively in the dedicated worktree.

</frozen-after-approval>

## Implementation Notes

- No unresolved intent gaps or irreversible operations; small display-only change.
- Reuse `composeLoggedDatePart` from `apps/mobile/src/data/entry-detail-projection.ts` behind the pure `backup-timestamp.ts` helper; caller-owned `settingsRestoreTimestampTemplate` supplies connector/timezone wording. Preserve parseable offset compatibility with restore validation.
- Update `apps/mobile/app/settings.tsx` at its three display/announcement fills, plus existing gate/success render assertions in settings-matrices-part7/8.
- Update the root DOX backup display contract and remove the now-addressed deferred item; retain historical story evidence unchanged.
- Verify through the mobile Node/render wrappers, including distinct times on one date, a non-UTC-offset boundary case, and the exact reported timestamp.
- Final-candidate verification passed: full mobile render 675/675 (81 suites), mobile Node 734/734 (130 suites), targeted restore render 10/10 (2 suites), mobile typecheck, externalized-strings gate, Biome (82 pre-existing unused scaffold warnings; zero errors), and `git diff --check`.
- Root DOX updated and completed deferred item removed. Historical story records and unchanged engine ownership docs retain their original evidence because raw timestamp contracts are unchanged.

## Review Triage Log

- LOW — Independent Terra/high review found the new timestamp template missing from the declared thirteen-cell restore copy census. Resolved by pinning all fourteen cells in both required and consumed lists, updating the count assertion and root DOX count, and explaining the authorized additive template in the string table. No behavior defects found.

## Owner closure — 2026-12-30

The owner confirmed this story done and present in the latest builds. The implemented `composeBackupTimestamp` display path and the passing candidate verification above support closure.
