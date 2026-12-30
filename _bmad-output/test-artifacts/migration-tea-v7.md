---
type: migration
status: done
created: 2026-12-29
---

# TEA migration to BMAD 7 ticket keys

The 86 records cover 39 tickets. The 39 ATDD checklists, 22 automation summaries, 13 traceability matrices and 12 test reviews each have a unique destination. No workflow output was overwritten or left without a ticket. R2 belongs to the standalone backlog under its original helper number 8.102. Epic 8 retains its own scope.

The full migration request covers these moves. The local project migration backup contains the original test artifacts. Git retains the source files at revision `c6c0c140`. The move and metadata updates use separate revisions. Original design records, freeze receipts, raw evidence and other project reports retain their independent paths.

## Identity and evidence

Each row records a source and destination relative to `_bmad-output/test-artifacts/`. Each destination records the previous identity and location in `migratedFrom`, the ticket id in `storyId`, and the exact container in `ticketRef`. The ticket lookup used `tickets.py find` with the explicit container for each reference. Unpulled entries use an empty `storyFile`. Their original story records are now plans. A run uses `story-` followed by its exact ticket key. Each trace record names its ticket and target. The original status, steps, gates and test results remain as recorded.

Each checkpoint lists its original citations and current locations under `resolvedSources`. The location is current, while line numbers, commit identities and checksums describe historical evidence. Historical worktree path prefixes are omitted from the previous identity fields. YAML aliases reuse absolute historical citations without duplicating them. The previous loop manual was renamed in `2fbbd287`. The Story 7.1 design resolves by its matching source SHA-256. The old TEA knowledge references now point into the installed module. Two malformed Story 2.5 YAML values required escaping an apostrophe and marking an adjacent explanatory note as a comment.

## Exceptions

- One of 215 citations has no portable source. The private Story 4.1 review packet remains unresolved in its automation summary. All other 214 sources have a current path.
- The original ATDD handoffs for 3.8 and 3.9 retain their in-progress status and `step-05-handoff`. Their run keys select distinct checklists. This historical step is outside the v7 automatic continuation list, so review the handoff before continuing. No gate or progress step was advanced.
- The legacy reviewer reference in `scripts/tests/lib/store-key-sweep.mjs` maps to the Story 2.3 test review below.

## Moves

The final column gives resolved citations over total citations. The metadata in each moved file contains its individual resolutions.

| Original | Destination | Ticket | Matched by | Sources |
| --- | --- | --- | --- | --- |
| atdd-checklist-1-1-repository-initialization-secret-pii-hygiene-gates.md | atdd/atdd-checklist-forgetfuldrinker--e1-s1.md | 1.1 | storyId, storyKey, storyFile, heading, v6_key | 0/0 |
| atdd-checklist-1-2-monorepo-skeleton-hygiene-gates.md | atdd/atdd-checklist-forgetfuldrinker--e1-s2.md | 1.2 | storyId, storyKey, storyFile, heading, v6_key | 0/0 |
| atdd-checklist-1-3-devcontainer-toolchain-persistence-secret-management.md | atdd/atdd-checklist-forgetfuldrinker--e1-s3.md | 1.3 | heading, v6_key | 0/0 |
| atdd-checklist-1-4-ci-cd-release-machinery.md | atdd/atdd-checklist-forgetfuldrinker--e1-s4.md | 1.4 | heading, v6_key | 0/0 |
| atdd-checklist-1-5-security-posture-completion-alex-validation-gate.md | atdd/atdd-checklist-forgetfuldrinker--e1-s5.md | 1.5 | storyId, heading, v6_key | 0/0 |
| atdd-checklist-2-1-design-tokens-design-system-chrome-components.md | atdd/atdd-checklist-forgetfuldrinker--e2-s1.md | 2.1 | storyId, storyKey, storyFile, heading, v6_key | 0/0 |
| atdd-checklist-2-2-quiet-error-externalized-copy-infrastructure.md | atdd/atdd-checklist-forgetfuldrinker--e2-s2.md | 2.2 | storyId, storyKey, storyFile, heading, v6_key | 3/3 |
| atdd-checklist-2-3-encrypted-local-store-ota-safe-schema.md | atdd/atdd-checklist-forgetfuldrinker--e2-s3.md | 2.3 | storyId, storyKey, storyFile, heading, v6_key | 3/3 |
| atdd-checklist-2-4-app-shell-navigation-launch-routing-cold-open.md | atdd/atdd-checklist-forgetfuldrinker--e2-s4.md | 2.4 | storyId, storyKey, storyFile, heading, v6_key | 4/4 |
| atdd-checklist-2-5-bundled-data-artifacts.md | atdd/atdd-checklist-forgetfuldrinker--e2-s5.md | 2.5 | storyId, storyKey, storyFile, heading, v6_key | 3/3 |
| atdd-checklist-2-6-performance-budgets-e2e-harness.md | atdd/atdd-checklist-forgetfuldrinker--e2-s6.md | 2.6 | storyId, storyKey, storyFile, heading, v6_key | 3/3 |
| atdd-checklist-3-1-log-flow-shell-type-cascade-entries-table.md | atdd/atdd-checklist-forgetfuldrinker--e3-s1.md | 3.1 | storyId, storyKey, storyFile, heading, v6_key | 9/9 |
| atdd-checklist-3-2-distillery-picker-from-bundled-data.md | atdd/atdd-checklist-forgetfuldrinker--e3-s2.md | 3.2 | storyId, storyKey, storyFile, heading, v6_key | 3/3 |
| atdd-checklist-3-3-expression-capture-with-own-catalog-autocomplete.md | atdd/atdd-checklist-forgetfuldrinker--e3-s3.md | 3.3 | storyId, storyKey, storyFile, heading, v6_key | 4/4 |
| atdd-checklist-3-4-adaptive-origin-selection.md | atdd/atdd-checklist-forgetfuldrinker--e3-s4.md | 3.4 | storyId, storyKey, storyFile, heading, v6_key | 3/3 |
| atdd-checklist-3-5-closed-lexicon-flavor-tagging.md | atdd/atdd-checklist-forgetfuldrinker--e3-s5.md | 3.5 | storyId, storyKey, storyFile, heading, v6_key | 0/0 |
| atdd-checklist-3-6-unset-by-default-intensity-sliders.md | atdd/atdd-checklist-forgetfuldrinker--e3-s6.md | 3.6 | storyId, storyKey, storyFile, heading, v6_key | 3/3 |
| atdd-checklist-3-7-derived-entry-naming.md | atdd/atdd-checklist-forgetfuldrinker--e3-s7.md | 3.7 | storyId, storyKey, storyFile, heading, v6_key | 7/7 |
| atdd-checklist-3-8-draft-continuity-discard.md | atdd/atdd-checklist-forgetfuldrinker--e3-s8.md | 3.8 | storyId, storyKey, storyFile, heading, v6_key | 4/4 |
| atdd-checklist-3-9-verdict-as-save-write-failure-handling.md | atdd/atdd-checklist-forgetfuldrinker--e3-s9.md | 3.9 | storyId, storyKey, storyFile, heading, v6_key | 5/5 |
| atdd-checklist-4-1-activity-ordered-catalog-listing.md | atdd/atdd-checklist-forgetfuldrinker--e4-s1.md | 4.1 | storyId, storyKey, storyFile, heading, v6_key | 11/11 |
| atdd-checklist-4-2-live-local-search.md | atdd/atdd-checklist-forgetfuldrinker--e4-s2.md | 4.2 | storyId, storyKey, storyFile, heading, v6_key | 6/6 |
| atdd-checklist-4-3-verdict-filter.md | atdd/atdd-checklist-forgetfuldrinker--e4-s3.md | 4.3 | storyId, storyKey, storyFile, heading, v6_key | 10/10 |
| atdd-checklist-4-4-query-state-continuity-catalog-states.md | atdd/atdd-checklist-forgetfuldrinker--e4-s4.md | 4.4 | storyId, storyKey, storyFile, heading, v6_key | 13/13 |
| atdd-checklist-4-5-entry-detail-complete-fresh-read-view.md | atdd/atdd-checklist-forgetfuldrinker--e4-s5.md | 4.5 | storyId, storyKey, storyFile, heading, v6_key | 13/13 |
| atdd-checklist-4-6-detail-actions-entry-missing-handling.md | atdd/atdd-checklist-forgetfuldrinker--e4-s6.md | 4.6 | storyId, storyKey, storyFile, heading, v6_key | 18/18 |
| atdd-checklist-4-7-edit-entry-full-editability-type-re-key.md | atdd/atdd-checklist-forgetfuldrinker--e4-s7.md | 4.7 | heading, v6_key | 0/0 |
| atdd-checklist-4-8-edit-save-cancel-semantics-failure-interruption-safety.md | atdd/atdd-checklist-forgetfuldrinker--e4-s8.md | 4.8 | storyId, storyKey, storyFile, heading, v6_key | 4/4 |
| atdd-checklist-5-1-pure-palate-derivation-engine.md | atdd/atdd-checklist-forgetfuldrinker--e5-s1.md | 5.1 | storyId, storyKey, storyFile, heading, v6_key | 4/4 |
| atdd-checklist-5-5-one-time-milestone-suggestion.md | atdd/atdd-checklist-forgetfuldrinker--e5-s5.md | 5.5 | storyId, storyKey, storyFile, heading, v6_key | 4/4 |
| atdd-checklist-6-1-share-entry-point-three-targets.md | atdd/atdd-checklist-forgetfuldrinker--e6-s1.md | 6.1 | storyId, storyKey, storyFile, heading, v6_key | 4/4 |
| atdd-checklist-6-2-locked-payload-composition.md | atdd/atdd-checklist-forgetfuldrinker--e6-s2.md | 6.2 | heading, v6_key | 0/0 |
| atdd-checklist-6-3-preview-is-the-promise.md | atdd/atdd-checklist-forgetfuldrinker--e6-s3.md | 6.3 | storyId, storyKey, storyFile, heading, v6_key | 4/4 |
| atdd-checklist-7-1-backup-engine-one-time-setup.md | atdd/atdd-checklist-forgetfuldrinker--e7-s1.md | 7.1 | storyId, storyKey, storyFile, heading, v6_key | 3/3 |
| atdd-checklist-7-3-change-folder-plain-file-format.md | atdd/atdd-checklist-forgetfuldrinker--e7-s3.md | 7.3 | heading, v6_key | 0/0 |
| atdd-checklist-7-4-manual-export.md | atdd/atdd-checklist-forgetfuldrinker--e7-s4.md | 7.4 | heading, v6_key | 0/0 |
| atdd-checklist-7-5-restore-validate-before-touch-confirm-before-replace.md | atdd/atdd-checklist-forgetfuldrinker--e7-s5.md | 7.5 | heading, v6_key | 0/0 |
| atdd-checklist-7-6-exhaustive-settings-page.md | atdd/atdd-checklist-forgetfuldrinker--e7-s6.md | 7.6 | storyId, storyKey, storyFile, heading, v6_key | 3/3 |
| atdd-checklist-8.102.md | atdd/atdd-checklist-backlog--story-8-102-bounded-restore-admission.md | story-8-102-bounded-restore-admission.md | storyId, storyKey, heading, v6_key | 5/5 |
| automation-expansion-story-2-2.md | automate/automation-summary-story-forgetfuldrinker--e2-s2.md | 2.2 | storyId, storyKey, storyFile, heading | 4/4 |
| automation-expansion-story-2-3.md | automate/automation-summary-story-forgetfuldrinker--e2-s3.md | 2.3 | storyId, storyKey, storyFile, heading | 4/4 |
| automation-expansion-story-2-4.md | automate/automation-summary-story-forgetfuldrinker--e2-s4.md | 2.4 | storyId, storyKey, storyFile, heading | 4/4 |
| automation-expansion-story-2-5.md | automate/automation-summary-story-forgetfuldrinker--e2-s5.md | 2.5 | storyId, storyKey, storyFile, heading | 4/4 |
| automation-expansion-story-2-6.md | automate/automation-summary-story-forgetfuldrinker--e2-s6.md | 2.6 | heading | 0/0 |
| automation-expansion-story-3-2.md | automate/automation-summary-story-forgetfuldrinker--e3-s2.md | 3.2 | heading | 0/0 |
| automation-expansion-story-3-3.md | automate/automation-summary-story-forgetfuldrinker--e3-s3.md | 3.3 | heading | 0/0 |
| automation-expansion-story-3-4.md | automate/automation-summary-story-forgetfuldrinker--e3-s4.md | 3.4 | heading | 0/0 |
| automation-expansion-story-4-2-live-local-search.md | automate/automation-summary-story-forgetfuldrinker--e4-s2.md | 4.2 | heading | 0/0 |
| automation-expansion-story-4-3-verdict-filter.md | automate/automation-summary-story-forgetfuldrinker--e4-s3.md | 4.3 | heading | 0/0 |
| automation-expansion-story-6-3-preview-is-the-promise.md | automate/automation-summary-story-forgetfuldrinker--e6-s3.md | 6.3 | heading | 0/0 |
| automation-expansion-story-7-4-manual-export.md | automate/automation-summary-story-forgetfuldrinker--e7-s4.md | 7.4 | heading | 0/0 |
| automation-expansion-story-7-5-restore.md | automate/automation-summary-story-forgetfuldrinker--e7-s5.md | 7.5 | heading | 0/0 |
| automation-pass-story-7-3.md | automate/automation-summary-story-forgetfuldrinker--e7-s3.md | 7.3 | heading | 0/0 |
| automation-story-3-5.md | automate/automation-summary-story-forgetfuldrinker--e3-s5.md | 3.5 | heading | 0/0 |
| automation-summary-3-6-unset-by-default-intensity-sliders.md | automate/automation-summary-story-forgetfuldrinker--e3-s6.md | 3.6 | story, heading | 4/4 |
| automation-summary-3-7-derived-entry-naming.md | automate/automation-summary-story-forgetfuldrinker--e3-s7.md | 3.7 | story, heading | 3/3 |
| automation-summary-3-8-draft-continuity-discard.md | automate/automation-summary-story-forgetfuldrinker--e3-s8.md | 3.8 | heading | 0/0 |
| automation-summary-3-9-verdict-as-save-write-failure-handling.md | automate/automation-summary-story-forgetfuldrinker--e3-s9.md | 3.9 | heading | 0/0 |
| automation-summary-4-1-activity-ordered-catalog-listing.md | automate/automation-summary-story-forgetfuldrinker--e4-s1.md | 4.1 | storyId, heading | 3/4 |
| automation-summary-8.102.md | automate/automation-summary-story-backlog--story-8-102-bounded-restore-admission.md | story-8-102-bounded-restore-admission.md | story, heading | 0/0 |
| automation-summary.md | automate/automation-summary-story-forgetfuldrinker--e3-s1.md | 3.1 | storyId, heading | 4/4 |
| test-review-story-2-3.md | test-review/test-review-story-forgetfuldrinker--e2-s3.md | 2.3 | storyId, storyKey, storyFile, heading | 5/5 |
| test-review-story-2-4.md | test-review/test-review-story-forgetfuldrinker--e2-s4.md | 2.4 | storyId, storyKey, storyFile, heading | 5/5 |
| test-reviews/test-review-story-1-1.md | test-review/test-review-story-forgetfuldrinker--e1-s1.md | 1.1 | storyKey, story, heading | 0/0 |
| test-reviews/test-review-story-1-2.md | test-review/test-review-story-forgetfuldrinker--e1-s2.md | 1.2 | storyKey, story, heading | 0/0 |
| test-reviews/test-review-story-1-3.md | test-review/test-review-story-forgetfuldrinker--e1-s3.md | 1.3 | heading | 0/0 |
| test-reviews/test-review-story-1-4.md | test-review/test-review-story-forgetfuldrinker--e1-s4.md | 1.4 | heading | 0/0 |
| test-reviews/test-review-story-1-5.md | test-review/test-review-story-forgetfuldrinker--e1-s5.md | 1.5 | storyId, heading | 0/0 |
| test-reviews/test-review-story-2-1.md | test-review/test-review-story-forgetfuldrinker--e2-s1.md | 2.1 | storyId, heading | 0/0 |
| test-reviews/test-review-story-2-2.md | test-review/test-review-story-forgetfuldrinker--e2-s2.md | 2.2 | storyId, heading | 0/0 |
| test-reviews/test-review-story-2-5.md | test-review/test-review-story-forgetfuldrinker--e2-s5.md | 2.5 | storyId, storyKey, storyFile, heading | 5/5 |
| test-reviews/test-review-story-2-6.md | test-review/test-review-story-forgetfuldrinker--e2-s6.md | 2.6 | storyId, storyKey, heading | 0/0 |
| test-reviews/test-review-story-3-1.md | test-review/test-review-story-forgetfuldrinker--e3-s1.md | 3.1 | storyId, storyKey, heading | 13/13 |
| traceability/traceability-story-1-1.md | trace/traceability-matrix-story-forgetfuldrinker--e1-s1.md | 1.1 | storyKey, story, heading | 0/0 |
| traceability/traceability-story-1-2.md | trace/traceability-matrix-story-forgetfuldrinker--e1-s2.md | 1.2 | storyKey, story, heading | 0/0 |
| traceability/traceability-story-1-3.md | trace/traceability-matrix-story-forgetfuldrinker--e1-s3.md | 1.3 | storyKey, story, heading | 0/0 |
| traceability/traceability-story-1-4.md | trace/traceability-matrix-story-forgetfuldrinker--e1-s4.md | 1.4 | storyKey, story, heading | 0/0 |
| traceability/traceability-story-1-5.md | trace/traceability-matrix-story-forgetfuldrinker--e1-s5.md | 1.5 | storyId, heading | 0/0 |
| traceability/traceability-story-2-1.md | trace/traceability-matrix-story-forgetfuldrinker--e2-s1.md | 2.1 | storyId, heading | 0/0 |
| traceability/traceability-story-2-2.md | trace/traceability-matrix-story-forgetfuldrinker--e2-s2.md | 2.2 | storyId, heading | 0/0 |
| traceability/traceability-story-2-3.md | trace/traceability-matrix-story-forgetfuldrinker--e2-s3.md | 2.3 | storyId, heading | 0/0 |
| traceability/traceability-story-2-4.md | trace/traceability-matrix-story-forgetfuldrinker--e2-s4.md | 2.4 | storyId, heading | 0/0 |
| traceability/traceability-story-2-5.md | trace/traceability-matrix-story-forgetfuldrinker--e2-s5.md | 2.5 | storyId, heading | 0/0 |
| traceability/traceability-story-2-6.md | trace/traceability-matrix-story-forgetfuldrinker--e2-s6.md | 2.6 | storyId, heading | 0/0 |
| traceability/traceability-story-3-3.md | trace/traceability-matrix-story-forgetfuldrinker--e3-s3.md | 3.3 | storyId, heading | 0/0 |
| traceability/traceability-story-3-4.md | trace/traceability-matrix-story-forgetfuldrinker--e3-s4.md | 3.4 | storyId, heading | 0/0 |
