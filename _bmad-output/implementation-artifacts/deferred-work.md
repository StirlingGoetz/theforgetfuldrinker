- source_spec: `_bmad-output/implementation-artifacts/spec-sync-bmad-toolchain-persistence.md`
  summary: Reconcile implementation-loop kickoff preflight ordering with story worktree creation.
  evidence: Edge-case review found that `_bmad-output/planning-artifacts/implementation-loop.md:62` can require child-worktree access before step 1 creates that worktree; this predates and is independent of the BMAD persistence update.
- source_spec: `_bmad-output/implementation-artifacts/spec-2-6-resolve-cold-start-release-evidence.md`
  summary: Bind future ARM qualification to the exact production APK and retain its raw device capture before activating a real EAS publish command.
  evidence: The current release workflow intentionally contains no publishing implementation and produces only JavaScript/export proof; a static evidence row cannot yet prove an APK digest or raw ActivityTaskManager capture belongs to the eventual store artifact. E2-A1 must add artifact hashing/capture retention and validate that binding before the deferred publish boundary is activated.
- source_spec: `_bmad-output/implementation-artifacts/spec-project-015-avd-isolation.md`
  summary: Complete the store-native E2E prerequisites by providing the host `sqlite3` utility and the `STORE_NATIVE_{SEED,READ,MIGRATE,FAULT}_CMD` instrumentation hooks.
  evidence: The approved pre-change run targeted `emulator-5554` without an ADB or cross-project failure, but N1 stopped because `sqlite3` was unavailable and N2/N3 stopped because the seed hooks were unset. These pre-existing prerequisites are outside the AVD-isolation change and remain required before the native arms may be reported fully green.
- source_spec: `_bmad-output/implementation-artifacts/spec-project-015-avd-isolation.md`
  summary: Replace the future store-native instrumentation command strings with a constrained device-driver interface that cannot bypass project AVD targeting.
  evidence: The pre-existing hooks are arbitrary shell command strings. This change verifies project ownership immediately before and after each hook, but an eventual hook could still invoke an absolute ADB binary or supply a conflicting target internally; the interface must be constrained when the deferred hooks are implemented.
- source_spec: `_bmad-output/implementation-artifacts/spec-fix-capture-picker-and-chrome-defects.md`
  summary: Present the restore success row's `{date}` as a readable timestamp instead of the snapshot's raw ISO `exportedAt`.
  evidence: The restore gate and success row compose `settingsRestoreSuccessBackupDate` ("Backup from {date}") with `exportedAt` VERBATIM — a pinned decision in `restore-decisions.ts` (the `{m}/{n}/{date}` gate contract) — so the device shows "Backup from 2026-10-22T01:55:03.051Z". Changing it means re-freezing a story-owned composition rule and adding a date-composition helper (the `composeLoggedDatePart` precedent), so it is a founder-level copy/contract decision, not a drive-by fix.
