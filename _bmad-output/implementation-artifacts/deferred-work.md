- source_spec: `_bmad-output/implementation-artifacts/spec-sync-bmad-toolchain-persistence.md`
  summary: Reconcile implementation-loop kickoff preflight ordering with story worktree creation.
  evidence: Edge-case review found that `_bmad-output/planning-artifacts/implementation-loop.md:62` can require child-worktree access before step 1 creates that worktree; this predates and is independent of the BMAD persistence update.
- source_spec: `_bmad-output/implementation-artifacts/spec-2-6-resolve-cold-start-release-evidence.md`
  summary: Bind future ARM qualification to the exact production APK and retain its raw device capture before activating a real EAS publish command.
  evidence: The current release workflow intentionally contains no publishing implementation and produces only JavaScript/export proof; a static evidence row cannot yet prove an APK digest or raw ActivityTaskManager capture belongs to the eventual store artifact. E2-A1 must add artifact hashing/capture retention and validate that binding before the deferred publish boundary is activated.
