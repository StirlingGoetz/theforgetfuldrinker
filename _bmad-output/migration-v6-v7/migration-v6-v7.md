---
type: migration
title: The Forgetful Drinker migration from BMAD 6 to 7
status: done
created: 2026-12-29
---

# Migration to BMAD 7

## Scope and recovery

One product, one initiative, same Git repository. The requested full migration includes ongoing work. The active store is `_bmad-output/initiative-forgetfuldrinker/`. The pre-migration checkout is `c6c0c140e7cdab1f2a237be36f016608150e7698`. The ignored `.v6-v7-migration-backup-20261229-2228/` holds a verified copy of both BMAD folders. Personal answers stay outside Git.

The native Codex and OpenCode contracts stay in `planning-artifacts/implementation-loop*.md` because both configuration layers read these exact paths. The signed-off security bindings remain under `planning-artifacts/app-security-remediation-20261119/`. Reviewed fixtures and source receipts depend on those bytes. Historical review packets, diagnostics and verification receipts remain at their original evidence paths. Party mode, project context, infrastructure and TEA retain their own stores.

The existing Epic 8 record stays in progress. The five security helpers explicitly exclude themselves from the canonical backlog of Epic 8 and keep standalone plans. Completed sprint entries and the merge notes supersede earlier review or ready markers on 2.2 through 2.6. The three numbered supplemental builds are preserved in the parent plans and archived verbatim. The iPhone outline has no approved stories.

## Stories

Every row below matched the full original story criteria by epic and key. The entry for 8.8 holds its conditions until work starts. For the other 50 entries the joined plan preserves both the build record and the original contract.

| Ref | Original key | Status | Plan or entry |
| --- | --- | --- | --- |
| 1.1 | 1-1-repository-initialization-secret-pii-hygiene-gates | done | `_bmad-output/initiative-forgetfuldrinker/tickets/epic-build-tooling-the-foundation/tickets/story-repository-initialization-secret-pii-hygiene-gates-plan.md` |
| 1.2 | 1-2-monorepo-skeleton-hygiene-gates | done | `_bmad-output/initiative-forgetfuldrinker/tickets/epic-build-tooling-the-foundation/tickets/story-monorepo-skeleton-hygiene-gates-plan.md` |
| 1.3 | 1-3-devcontainer-toolchain-persistence-secret-management | done | `_bmad-output/initiative-forgetfuldrinker/tickets/epic-build-tooling-the-foundation/tickets/story-devcontainer-toolchain-persistence-secret-management-plan.md` |
| 1.4 | 1-4-ci-cd-release-machinery | done | `_bmad-output/initiative-forgetfuldrinker/tickets/epic-build-tooling-the-foundation/tickets/story-ci-cd-release-machinery-plan.md` |
| 1.5 | 1-5-security-posture-completion-alex-validation-gate | done | `_bmad-output/initiative-forgetfuldrinker/tickets/epic-build-tooling-the-foundation/tickets/story-security-posture-completion-alex-validation-gate-plan.md` |
| 2.1 | 2-1-design-tokens-design-system-chrome-components | done | `_bmad-output/initiative-forgetfuldrinker/tickets/epic-foundation-a-trustworthy-app-that-opens/tickets/story-design-tokens-design-system-chrome-components-plan.md` |
| 2.2 | 2-2-quiet-error-externalized-copy-infrastructure | done | `_bmad-output/initiative-forgetfuldrinker/tickets/epic-foundation-a-trustworthy-app-that-opens/tickets/story-quiet-error-externalized-copy-infrastructure-plan.md` |
| 2.3 | 2-3-encrypted-local-store-ota-safe-schema | done | `_bmad-output/initiative-forgetfuldrinker/tickets/epic-foundation-a-trustworthy-app-that-opens/tickets/story-encrypted-local-store-ota-safe-schema-plan.md` |
| 2.4 | 2-4-app-shell-navigation-launch-routing-cold-open | done | `_bmad-output/initiative-forgetfuldrinker/tickets/epic-foundation-a-trustworthy-app-that-opens/tickets/story-app-shell-navigation-launch-routing-cold-open-plan.md` |
| 2.5 | 2-5-bundled-data-artifacts | done | `_bmad-output/initiative-forgetfuldrinker/tickets/epic-foundation-a-trustworthy-app-that-opens/tickets/story-bundled-data-artifacts-plan.md` |
| 2.6 | 2-6-performance-budgets-e2e-harness | done | `_bmad-output/initiative-forgetfuldrinker/tickets/epic-foundation-a-trustworthy-app-that-opens/tickets/story-performance-budgets-e2e-harness-plan.md` |
| 3.1 | 3-1-log-flow-shell-type-cascade-entries-table | done | `_bmad-output/initiative-forgetfuldrinker/tickets/epic-capture-log-a-pour-between-sips/tickets/story-log-flow-shell-type-cascade-entries-table-plan.md` |
| 3.2 | 3-2-distillery-picker-from-bundled-data | done | `_bmad-output/initiative-forgetfuldrinker/tickets/epic-capture-log-a-pour-between-sips/tickets/story-distillery-picker-from-bundled-data-plan.md` |
| 3.3 | 3-3-expression-capture-with-own-catalog-autocomplete | done | `_bmad-output/initiative-forgetfuldrinker/tickets/epic-capture-log-a-pour-between-sips/tickets/story-expression-capture-with-own-catalog-autocomplete-plan.md` |
| 3.4 | 3-4-adaptive-origin-selection | done | `_bmad-output/initiative-forgetfuldrinker/tickets/epic-capture-log-a-pour-between-sips/tickets/story-adaptive-origin-selection-plan.md` |
| 3.5 | 3-5-closed-lexicon-flavor-tagging | done | `_bmad-output/initiative-forgetfuldrinker/tickets/epic-capture-log-a-pour-between-sips/tickets/story-closed-lexicon-flavor-tagging-plan.md` |
| 3.6 | 3-6-unset-by-default-intensity-sliders | done | `_bmad-output/initiative-forgetfuldrinker/tickets/epic-capture-log-a-pour-between-sips/tickets/story-unset-by-default-intensity-sliders-plan.md` |
| 3.7 | 3-7-derived-entry-naming | done | `_bmad-output/initiative-forgetfuldrinker/tickets/epic-capture-log-a-pour-between-sips/tickets/story-derived-entry-naming-plan.md` |
| 3.8 | 3-8-draft-continuity-discard | done | `_bmad-output/initiative-forgetfuldrinker/tickets/epic-capture-log-a-pour-between-sips/tickets/story-draft-continuity-discard-plan.md` |
| 3.9 | 3-9-verdict-as-save-write-failure-handling | done | `_bmad-output/initiative-forgetfuldrinker/tickets/epic-capture-log-a-pour-between-sips/tickets/story-verdict-as-save-write-failure-handling-plan.md` |
| 4.1 | 4-1-activity-ordered-catalog-listing | done | `_bmad-output/initiative-forgetfuldrinker/tickets/epic-recall-correction-find-it-fix-it/tickets/story-activity-ordered-catalog-listing-plan.md` |
| 4.2 | 4-2-live-local-search | done | `_bmad-output/initiative-forgetfuldrinker/tickets/epic-recall-correction-find-it-fix-it/tickets/story-live-local-search-plan.md` |
| 4.3 | 4-3-verdict-filter | done | `_bmad-output/initiative-forgetfuldrinker/tickets/epic-recall-correction-find-it-fix-it/tickets/story-verdict-filter-plan.md` |
| 4.4 | 4-4-query-state-continuity-catalog-states | done | `_bmad-output/initiative-forgetfuldrinker/tickets/epic-recall-correction-find-it-fix-it/tickets/story-query-state-continuity-catalog-states-plan.md` |
| 4.5 | 4-5-entry-detail-complete-fresh-read-view | done | `_bmad-output/initiative-forgetfuldrinker/tickets/epic-recall-correction-find-it-fix-it/tickets/story-entry-detail-complete-fresh-read-view-plan.md` |
| 4.6 | 4-6-detail-actions-entry-missing-handling | done | `_bmad-output/initiative-forgetfuldrinker/tickets/epic-recall-correction-find-it-fix-it/tickets/story-detail-actions-entry-missing-handling-plan.md` |
| 4.7 | 4-7-edit-entry-full-editability-type-re-key | done | `_bmad-output/initiative-forgetfuldrinker/tickets/epic-recall-correction-find-it-fix-it/tickets/story-edit-entry-full-editability-type-re-key-plan.md` |
| 4.8 | 4-8-edit-save-cancel-semantics-failure-interruption-safety | done | `_bmad-output/initiative-forgetfuldrinker/tickets/epic-recall-correction-find-it-fix-it/tickets/story-edit-save-cancel-semantics-failure-interruption-safety-plan.md` |
| 5.1 | 5-1-pure-palate-derivation-engine | done | `_bmad-output/initiative-forgetfuldrinker/tickets/epic-palate-proof-of-what-i-love/tickets/story-pure-palate-derivation-engine-plan.md` |
| 5.2 | 5-2-locked-thresholds-five-data-driven-states | done | `_bmad-output/initiative-forgetfuldrinker/tickets/epic-palate-proof-of-what-i-love/tickets/story-locked-thresholds-five-data-driven-states-plan.md` |
| 5.3 | 5-3-evidence-honesty-claim-rows | done | `_bmad-output/initiative-forgetfuldrinker/tickets/epic-palate-proof-of-what-i-love/tickets/story-evidence-honesty-claim-rows-plan.md` |
| 5.4 | 5-4-claim-to-catalog-navigation | done | `_bmad-output/initiative-forgetfuldrinker/tickets/epic-palate-proof-of-what-i-love/tickets/story-claim-to-catalog-navigation-plan.md` |
| 5.5 | 5-5-one-time-milestone-suggestion | done | `_bmad-output/initiative-forgetfuldrinker/tickets/epic-palate-proof-of-what-i-love/tickets/story-one-time-milestone-suggestion-plan.md` |
| 6.1 | 6-1-share-entry-point-three-targets | done | `_bmad-output/initiative-forgetfuldrinker/tickets/epic-share-tips-frida-can-act-on/tickets/story-share-entry-point-three-targets-plan.md` |
| 6.2 | 6-2-locked-payload-composition | done | `_bmad-output/initiative-forgetfuldrinker/tickets/epic-share-tips-frida-can-act-on/tickets/story-locked-payload-composition-plan.md` |
| 6.3 | 6-3-preview-is-the-promise | done | `_bmad-output/initiative-forgetfuldrinker/tickets/epic-share-tips-frida-can-act-on/tickets/story-preview-is-the-promise-plan.md` |
| 6.4 | 6-4-share-mechanics-compose-failure-handling | done | `_bmad-output/initiative-forgetfuldrinker/tickets/epic-share-tips-frida-can-act-on/tickets/story-share-mechanics-compose-failure-handling-plan.md` |
| 7.1 | 7-1-backup-engine-one-time-setup | done | `_bmad-output/initiative-forgetfuldrinker/tickets/epic-protection-never-lose-the-record/tickets/story-backup-engine-one-time-setup-plan.md` |
| 7.2 | 7-2-automatic-snapshot-after-every-save | done | `_bmad-output/initiative-forgetfuldrinker/tickets/epic-protection-never-lose-the-record/tickets/story-automatic-snapshot-after-every-save-plan.md` |
| 7.3 | 7-3-change-folder-plain-file-format | done | `_bmad-output/initiative-forgetfuldrinker/tickets/epic-protection-never-lose-the-record/tickets/story-change-folder-plain-file-format-plan.md` |
| 7.4 | 7-4-manual-export | done | `_bmad-output/initiative-forgetfuldrinker/tickets/epic-protection-never-lose-the-record/tickets/story-manual-export-plan.md` |
| 7.5 | 7-5-restore-validate-before-touch-confirm-before-replace | done | `_bmad-output/initiative-forgetfuldrinker/tickets/epic-protection-never-lose-the-record/tickets/story-restore-validate-before-touch-confirm-before-replace-plan.md` |
| 7.6 | 7-6-exhaustive-settings-page | done | `_bmad-output/initiative-forgetfuldrinker/tickets/epic-protection-never-lose-the-record/tickets/story-exhaustive-settings-page-plan.md` |
| 8.1 | 8-1-establish-the-private-beta-account-and-audience-plan | done | `_bmad-output/initiative-forgetfuldrinker/tickets/epic-friends-beta-install-use-and-update-on-android/tickets/story-establish-the-private-beta-account-and-audience-plan-plan.md` |
| 8.2 | 8-2-give-beta-users-a-working-feedback-route | done | `_bmad-output/initiative-forgetfuldrinker/tickets/epic-friends-beta-install-use-and-update-on-android/tickets/story-give-beta-users-a-working-feedback-route-plan.md` |
| 8.3 | 8-3-create-a-signed-android-store-build-with-durable-update-iden | done | `_bmad-output/initiative-forgetfuldrinker/tickets/epic-friends-beta-install-use-and-update-on-android/tickets/story-create-a-signed-android-store-build-with-durable-update-iden-plan.md` |
| 8.4 | 8-4-reconcile-the-passing-performance-evidence-with-release-auth | done | `_bmad-output/initiative-forgetfuldrinker/tickets/epic-friends-beta-install-use-and-update-on-android/tickets/story-reconcile-the-passing-performance-evidence-with-release-auth-plan.md` |
| 8.5 | 8-5-verify-records-survive-normal-beta-use-and-upgrades | done | `_bmad-output/initiative-forgetfuldrinker/tickets/epic-friends-beta-install-use-and-update-on-android/tickets/story-verify-records-survive-normal-beta-use-and-upgrades-plan.md` |
| 8.6 | 8-6-verify-accessible-offline-use-on-the-android-candidate | done | `_bmad-output/initiative-forgetfuldrinker/tickets/epic-friends-beta-install-use-and-update-on-android/tickets/story-verify-accessible-offline-use-on-the-android-candidate-plan.md` |
| 8.7 | 8-7-prepare-truthful-store-materials-and-simple-tester-guidance | in-progress | `_bmad-output/initiative-forgetfuldrinker/tickets/epic-friends-beta-install-use-and-update-on-android/tickets/story-prepare-truthful-store-materials-and-simple-tester-guidance-plan.md` |
| 8.8 | 8-8-deliver-and-verify-the-invited-google-play-beta | backlog | `_bmad-output/initiative-forgetfuldrinker/tickets/epic-friends-beta-install-use-and-update-on-android/tickets/tickets.toml` |

## Verification

- The [file inventory](files.csv) accounts for all 258 original planning, build and spec files with paths relative to the output folder. Of these, 140 moved and 118 supporting records or executor contracts kept their paths. The module-owned stores retain all 286 TEA artifacts, seven infrastructure files, party memory and project context. The backup matched the original Git contents for all 553 output files.
- Preserve the existing repository and product boundary. No second repository, workspace move or new epic was needed. The team override selects the sole initiative and its design system for every checkout. Personal settings can override local defaults. The shared output folder and TEA path stay unchanged.
- The BMAD 7 status and find commands resolved all 51 numbered entries and all 43 standalone records. The initiative has 49 completed entries, one in progress and one planned. The backlog has 40 completed, two in review and one in progress. There are no missing or ambiguous prerequisites or conflicting ordering. Epic 8 retains its seven explicit prerequisites for story 8.8.
- All 93 existing plan bodies matched after status and link migration. No acceptance conditions were omitted. The three prior builds, original scope and sprint ledger are archived byte for byte. The earlier release-review repair scope had no story index, capability list or build status. It remains a historical companion with no new delivery claim.
- Epic states match the sprint ledger. Four retrospectives are attached to their respective epics. Fourteen outstanding actions remain in the initiative notes. The first epic carries foundation work without product requirements. All 49 product and five Android beta requirements trace to story entries. The separate deferred iPhone requirement stays with unrefined Epic 9.
- Dated planning runs, companions, memory logs and the UX router are present. No pre-release capability tree required folding. Live document references were checked. Four previously broken links survive only inside historical plan text, for the retired release workflow, tool-pin verifier, age-exception helper and decode-uri-component patch. The architecture spine also identifies its previously removed technology-stack source.
- The DevOps gate fixture at `scripts/tests/test-devops-gate.sh` line 13 reads the archived sprint ledger. The release gate at `scripts/tests/test-release-gate.sh` line 468 reads the relocated Epic 7 retrospective. Both passed. The project setup guide, project context, root instructions and loop now point to the new records. Frozen executor prompts still resolve at their original paths. Historical references within retained evidence describe the earlier tree.
- The installer, configuration checks and ticket readers passed against the restored skills. This record verifies the store conversion. Container qualification and live tool admission are separate checks.

### Baselines

The inventory records 57 supported plan baselines and flags 36 unavailable or unverified revisions. Earlier identifiers remain historical evidence where supplied. No current revision was substituted.

### Operating the store

Use `bmad-agent-po` (Sofia) for planning, refinements and course corrections. Use `bmad-agent-dev` to resume an eligible entry, `bmad-code-review` to inspect a plan and `bmad-retrospective` for an epic. Preserve the status of historical plans. The ignored backup belongs to the owner and can be removed after acceptance. Git retains the original state.
