- source_spec: `_bmad-output/backlog/story-sync-bmad-toolchain-persistence-plan.md`
  summary: Reconcile implementation-loop kickoff preflight ordering with story worktree creation.
  evidence: Edge-case review found that `_bmad-output/planning-artifacts/implementation-loop.md:62` can require child-worktree access before step 1 creates that worktree; this predates and is independent of the BMAD persistence update.
- source_spec: `_bmad-output/initiative-forgetfuldrinker/archive-v6/spec-2-6-resolve-cold-start-release-evidence.md`
  summary: Bind future ARM qualification to the exact production APK and retain its raw device capture before activating a real EAS publish command.
  evidence: The current release workflow intentionally contains no publishing implementation and produces only JavaScript/export proof; a static evidence row cannot yet prove an APK digest or raw ActivityTaskManager capture belongs to the eventual store artifact. E2-A1 must add artifact hashing/capture retention and validate that binding before the deferred publish boundary is activated.
- source_spec: `_bmad-output/backlog/story-project-015-avd-isolation-plan.md`
  summary: Complete the store-native E2E prerequisites by providing the host `sqlite3` utility and the `STORE_NATIVE_{SEED,READ,MIGRATE,FAULT}_CMD` instrumentation hooks.
  evidence: The approved pre-change run targeted `emulator-5554` without an ADB or cross-project failure, but N1 stopped because `sqlite3` was unavailable and N2/N3 stopped because the seed hooks were unset. These pre-existing prerequisites are outside the AVD-isolation change and remain required before the native arms may be reported fully green.
- source_spec: `_bmad-output/backlog/story-project-015-avd-isolation-plan.md`
  summary: Replace the future store-native instrumentation command strings with a constrained device-driver interface that cannot bypass project AVD targeting.
  evidence: The pre-existing hooks are arbitrary shell command strings. This change verifies project ownership immediately before and after each hook, but an eventual hook could still invoke an absolute ADB binary or supply a conflicting target internally; the interface must be constrained when the deferred hooks are implemented.
- source_spec: `_bmad-output/backlog/story-cask-flavor-visual-picker-plan.md`
  summary: Fix two AGENTS.md flavor-contract wording errors (the `flavor-family-label` testID's stated purpose is the opposite of the picker's inline comment, and the search-clear ✕ is described as zero-match-only when it renders for any non-empty query).
  evidence: Review findings 2026-11-01 (blind-hunter #10/#12-class); verified against `apps/mobile/src/log/flavor-picker.tsx` — the distinct testID keeps picker family sub-labels OUT of page-level section-label censuses, and the ✕ renders whenever the query is non-empty. Deferred because the fix edits agent-context files (AGENTS.md), which triage routes to defer.
- source_spec: `_bmad-output/backlog/story-cask-flavor-visual-picker-plan.md`
  summary: (RESOLVED by founder ruling 2026-11-01) Edit page now shows held retired flavor ids via a read-only note — patched in this branch.
  evidence: Party-mode UX review finding #3 accepted by the founder: a stored flavor the lexicon no longer offers stayed in the selection verbatim but rendered nowhere in Edit, so the user could not review it before a save. Patch: `listRetiredFlavorIds` (pure, `edit-form-decisions.ts`) + the `entryEditRetiredFlavorsNote` cell + the quiet note line under the edit `FlavorPicker`; held-retired contract UNCHANGED (never tiles, never choices, saved verbatim). Pinned by PM-1 (node), PM-3 (render), CPIN-retired-flavors-note.
- source_spec: `_bmad-output/backlog/story-cask-flavor-visual-picker-plan.md`
  summary: (RESOLVED by founder ruling 2026-11-01) keyboardShouldPersistTaps="handled" on both page scrolls — patched in this branch.
  evidence: Party-mode UX review finding #1 accepted by the founder: with the flavor search keyboard open, a tile tap was swallowed by the RN default (`never`) — the tap only dismissed the keyboard. Patch on `new.tsx` + `edit.tsx` page ScrollViews; pinned by 3.5-C11 (capture) and PM-3 (edit).
- source_spec: `_bmad-output/backlog/story-cask-flavor-visual-picker-plan.md`
  summary: (KEPT FROZEN by founder ruling 2026-11-01) No screen-reader feedback when the flavor search narrows to zero.
  evidence: Party-mode UX review finding #2: the no-match line is not a live region, so SR users get no signal their query matched nothing. The founder ruled to KEEP the frozen decision (exactly one composed announcement — cask-lens activation — per the spec's Never clauses; the catalog-search silence precedent). Revisit only via an explicit spec renegotiation.
- source_spec: `_bmad-output/backlog/story-cask-flavor-visual-picker-plan.md`
  summary: (ADVISORIES, recorded 2026-11-01 party review; no code change) Amber double-meaning, identical cask glyphs, "FROM THE CASK" wording, cask-first capture direction, device-pending wrap/ragged-card checks.
  evidence: Founder accepted the ledger as recorded. (a) Amber means both selected-tile and active-lens-card on one screen — house rule amber-is-commitment kept (Winston/Caravaggio clash unresolved by design). (b) All five cask cards carry the same 🥃 glyph — cosmetic; cells are byte-pinned, changing them is an explicit copy change. (c) "FROM THE CASK" caps/jargon question left as owner-voice decision — no ruling given. (d) Victor's cask-first capture flow recorded as a future direction, explicitly NOT actioned (John's capture-speed objection stands). (e) Tile/label wrap at large font scaling and cask-card height raggedness remain device-pending with the AVD smoke that could not run (PRECONDITION-MISSING).
- source_spec: `_bmad-output/backlog/story-fix-capture-flow-input-and-duplicate-defects-plan.md`
  summary: Normalize picker/expression dedupe keys more broadly (internal whitespace runs + Unicode NFC/NFD) and share one key helper instead of mirrored copies.
  evidence: Review finding (low): `distilleryRowKey` is `trim().toLowerCase()` and `narrowExpressionSuggestions` re-implements it inline, so `"12  Year Old"` vs `"12 Year Old"` and NFD/NFC `Café` variants can still render as visually identical rows; the reported casing/padding class is fixed. Catalog search already owns an NFD/mark-strip precedent if a shared helper is ever warranted.
- source_spec: `_bmad-output/backlog/story-fix-capture-flow-input-and-duplicate-defects-plan.md`
  summary: Memoize `mergeDistilleryRows` and harden it against non-string inputs.
  evidence: Review finding (low): the picker re-merges the stable own/bundled arrays on every filter keystroke and calls `.trim()` without a type guard; the cost is trivial at current corpus sizes (34 bundled + own pins) and the props are typed/validated upstream, so this is optimisation/defensiveness only.
- source_spec: `_bmad-output/initiative-forgetfuldrinker/tickets/epic-friends-beta-install-use-and-update-on-android/tickets/story-create-a-signed-android-store-build-with-durable-update-iden-plan.md`
  summary: Group the existing source-security regression cases under a named suite in future maintenance (tea-m4-security-regression-ungrouped; MEDIUM, pre-existing, nonblocking).
  evidence: Story 8.3 quality packet `9bd329b5ad2eea4e832e4905b88a8a9450c969c6fecab6b189ec652f136f471a`, frozen source `04a3521064cab03cba3b943bf0bb7dd828dd0ae7`, and root consolidated-obligations.json retain severity MEDIUM, origin pre-existing and blocking false. The ungrouped organization predates Story 8.3; the file comment and OpenVEX v14-to-v15 metadata expectations did change. This advisory does not authorize restructuring `scripts/tests/source-security-regression.test.cjs` in this repair.
- source_spec: `_bmad-output/backlog/story-delete-logged-pour-plan.md`
  summary: AGENTS.md entry-detail exit contract says "ALL FIVE back sites" but enumerates four (off-by-one carried from the prior THREE-vs-FOUR text).
  evidence: Review finding (blind #10, triage row 10); fix edits AGENTS.md (agent-context file) → defer per routing; correct during the closeout DOX pass.
- source_spec: `_bmad-output/backlog/story-delete-logged-pour-plan.md`
  summary: AGENTS.md has a double blank line before "## Share flow contract" introduced by the delete-logged-pour hunk.
  evidence: Review finding (blind #11, triage row 11); fix edits AGENTS.md → defer per routing; remove in the closeout DOX pass.
- source_spec: `_bmad-output/backlog/story-delete-logged-pour-plan.md`
  summary: AGENTS.md 7.2 emission-seams bullet still says log/new.tsx + entry/[id]/edit.tsx are the auto-snapshot adapter's "ONLY consumers" while entry/[id].tsx is now a third per-mount consumer.
  evidence: Review finding (verification-gap Other, triage row 25); fix edits AGENTS.md → defer per routing; update in the closeout DOX pass.
- source_spec: `_bmad-output/initiative-forgetfuldrinker/google-play-product-requirements-compliance-20261210/google-play-product-requirements-compliance-20261210.md`
  summary: HELD — analyze the app against the new Google Play Product Requirements (memory P90 anonymous RSS/swap and bitmap; DEX over 10 MB requiring at least 25% optimization/shrinking/obfuscation coverage by 2027-02-15) and the government-seals Deceptive Behavior clarification.
  evidence: User instruction 2026-12-10: record the need and wait for exactly "Ready" before starting because other work in progress must finish first. The record owns the received notice, product context, analysis scope, constraints and deliverable; no analysis has started and no compliance claim exists.


- source_spec: `spec-build26-dependency-remediation.md`
  summary: Distinguish the preserved image-size qualification from later dependency inventories in OpenVEX.
  evidence: The pinned historical object records 1,007 entries while the build 26 receipt covers 987. Preserve the original statements and provenance when adding the historical lock reference.
- source_spec: `spec-build26-dependency-remediation.md`
  summary: Use singular wording for one entry in the restore confirmation and success messages.
  evidence: The API 24 offline restore displayed “1 entries” before and after a successful restore. The two templates in apps/mobile/src/strings/en.ts use the plural for all counts.
- source_spec: `spec-build26-dependency-remediation.md`
  summary: Identify what delayed Jest worker shutdown after the full mobile render run.
  evidence: All 5,297 tests passed, Jest forced worker termination and no test worker remained. A targeted open-handle trace on recurrence would distinguish cleanup from worker scheduling.
