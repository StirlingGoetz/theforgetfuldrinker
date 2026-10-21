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
- source_spec: `_bmad-output/implementation-artifacts/spec-fix-log-flow-cancel-exit.md`
  summary: Reconcile the capture flow's post-save transition with the fixed cancel exit when the flow is the navigation root.
  evidence: `apps/mobile/app/log/new.tsx` save completion still calls `router.navigate("/(tabs)/catalog")` while cancel now replaces the root; from the launch root `navigate` may push Catalog on top of `/log/new`, leaving the capture screen in history. Pre-existing navigation design, not introduced by the cancel fix, and reconciling it changes the pinned morph-then-navigate sequence owned by Story 3.9.
- source_spec: `_bmad-output/implementation-artifacts/spec-fix-log-flow-cancel-exit.md`
  summary: Apply the same root-exit guard to every other drill-in whose screen can become the navigation root, starting with Entry Detail under a scheme deep link.
  evidence: `apps/mobile/app/_layout.tsx` deliberately never stomps a scheme URI, so `forgetfuldrinker://entry/<id>` makes Entry Detail the stack root and its back control (`apps/mobile/app/entry/[id].tsx`) still calls `router.back()` unconditionally — the identical unhandled-GO_BACK shape this change fixes only for the Log-a-pour flow.
- source_spec: `_bmad-output/implementation-artifacts/spec-fix-log-flow-cancel-exit.md`
  summary: Re-baseline the Story 7.6 W46-15c `pnpm-lock.yaml` sha fence, which is stale on `main`.
  evidence: `apps/mobile/app/settings-matrices-part17.render.test.tsx` pins `PINNED_LOCK_SHA256 = f65a145c…` but `main`'s lockfile hashes to `6cda9e68…` after commit d20495ec changed `pnpm-lock.yaml` without re-pinning the fence. The suite fails on untouched `main`, so the whole render wrapper cannot go green. Per Project 017 a lockfile re-baseline needs its own dependency-change receipt, so this is not a test-only edit.
