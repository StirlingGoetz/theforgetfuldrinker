---
ticket: 5
type: chore
status: done
---

# Story 8.5: Verify records survive normal beta use and upgrades

Original build status: done

## Story

As a beta tester,
I want my saved pours and backups to survive everyday use and updates,
so that trying the beta does not risk my record.

Requirements: BETA-FR2, BETA-FR3; BETA-NFR1, BETA-NFR2, BETA-NFR3, BETA-NFR5.
Dependencies: 8.3; reuse 8.4 evidence only where unchanged inputs support it.

## Readiness and acceptance boundary

**Story 8.5 accepted and merged in private source PR #780. RELEASE HOLD; invitations held.** Story and sprint status are `done`. Independent acceptance and fresh post-merge checks are recorded in the [merge closeout](../../../../test-artifacts/story-8-5-merge-closeout.json). Native evidence retains its original attribution; no native operations were repeated.

- Production source: `7e5d01a95ee97f4be33cdde1bbd1c388313ebbfe`, tree `d1caac5dc8d8d86fd176872150f0f11cd7dde478`, plus only `apps/mobile/app.json` android.versionCode 10→11. Documentation and the exact sprint row do not change the native inputs.
- Story 8.3 is done at merge `b2bc15e1304e627afbe06f8badd1176854e60160` (PR #770). Its original source/build evidence supplements baseline lineage; historical QA artifacts remain separate.
- Story 8.4 is done for evidence reconciliation and validator delivery. Store-candidate performance equivalence remains UNKNOWN, fully interactive startup UNMEASURED, RQ-4.1 OPEN, and E7-A4/E2-A1/E3-A1 unresolved. No retained performance result is promoted to current release qualification.
- Native execution preceded this story-specific plan. Subsequent independent readiness assessments compared shipped behavior, design and results posthoc; they are not design-before-execution or formal acceptance. The latest assessment supports the shipped-state reference and optional corpus approach; earlier provisional objections and their superseding receipts remain retained.
- The parent owns the formal six-role review, ruling, full pre/post-merge verification and lifecycle. No additional native work is authorized by this record.

## Acceptance Criteria

1. **Given** the installed candidate and synthetic fixtures, **when** save/edit/delete, draft restart and Catalog/Palate flows are exercised, **then** committed data and current derived views match expected records, **and** cancellation/failure paths preserve their documented state; deletion is tested only after its approved implementation is present.
2. **Given** backup/export/restore on the actual Android platform, **when** valid, canceled and malformed restore cases run, **then** round-trip contents are verified, invalid inputs perform no replacement and the pre-restore record survives failures, **and** the backup reflects committed deletions without claiming old exports are retroactively changed.
3. **Given** the lower-version signed baseline prepared in 8.3 and installed with known synthetic records, **when** the candidate is installed as a compatible higher-version update, **then** record contents, encryption-key access and required device-local preferences survive, **and** the test documents signing/install provenance; an uninstall/reinstall is not update proof.
4. **Given** the candidate's local database and task-owned synthetic records, **when** the existing SQLCipher/security verification runs, **then** non-vacuous candidate-linked evidence establishes encryption at rest and legitimate reopen/read access, **and** key material never appears in Git or logs; successful migration alone is not encryption proof.
5. **Given** TEA's risk-based test plan and existing suites, **when** evidence is assembled, **then** each data-safety acceptance criterion has a non-vacuous result tied to the candidate, **and** gaps or defects are named; relevant fixes invalidate only affected evidence and cause a new signed candidate where required.
6. **Given** any exit path, **when** testing ends, **then** task-owned synthetic state and temporary files are removed and cleanup is verified, **and** the founder's real phone installation, data and existing backup repositories remain preserved.

## Tasks / Subtasks

- [x] Prepare the specification, six-AC risk mapping and shipped-state reference; retain the original ready-for-dev checkpoint as preparation history.
- [x] Reconcile authentic baseline/candidate source, package, signer, artifact and in-place install evidence (AC3–AC5).
- [x] Assemble actual save/edit/delete, draft restart, Catalog/filter and Palate observations with lower-layer fault results (AC1).
- [x] Assemble native backup/export/restore, full records/meta comparisons, canceled/malformed preservation and deletion snapshot results (AC2).
- [x] Assemble in-place update record/folder continuity and secret-free SQLCipher at-rest plus ordinary cold-read evidence (AC3–AC4).
- [x] Reconcile focused suite membership, both native cleanup receipts and the six-AC evidence map (AC5–AC6).
- [x] Completed formal six-role design/table/evidence review, resolved the consolidated findings and obtained independent acceptance of all six ACs.
- [x] Completed full candidate and post-merge checks; stamped story and sprint done at merge close.

## Dev Notes

### Candidate provenance and qualified reuse

| Artifact class | Identity and permitted claim |
|---|---|
| Original immutable baseline | versionCode 9; source `bb6aa1c03074cbf1962b09bdbb9ccebf8c1f1251`; AAB SHA-256 `9f54a41b903a73da0465397d4f2f56aea93696e3ff187e387d9467440b8e52c3`. Historical lineage only. |
| Original candidate / current update baseline | versionCode 10; original source `8ea0ad61c538528c0a41841abe2ab0abc0483d94`; AAB `49476fc3b62d499f4acfd75343a98cbbd6080da0ae623f08b387bfd0d0470ee5`; fresh bundletool APK `79a874b5732b1ade14c3c4eb96d043ea3f4a00198e3b0dc2d809bdb90eecd912`. The fresh receipt's `buildSource: null` stays null; retained original bundle receipt, ancestry, original AAB/Hermes and certificate binding supplement it. |
| Historical diagnostic QA pair | Separate QA signer; derived/substituted Hermes and prior native layout. Historical diagnostic evidence only; never the authentic baseline/candidate or a store delivery. |
| Authentic native candidate | versionCode 11; clean production source above plus exact version overlay; fresh Expo Android configuration and successful release Gradle build, 617 tasks. AAB `222747939013d63c3150b948f9aca36bc6346c6bd14d06451131c8af64934ef8`; universal APK `85964a56b52d2b7d7849bb5e14b1c1196c535c4a577b8a37a9f138d4658eba5a`; Hermes `c1bd95c548365bdbb89bb20c69e36d475291a4d54692579371c97ad6b6083d7c`. Original upload signer, no Hermes substitution. |

Both fresh APKs use package `com.forgetfuldrinker` and certificate SHA-256 `710e7bd4b9b7258fbb7dab56844e8a23ab45ecdd7339f8b1f5de50b3a2f28aca`. Bundletool SHA-256 `675786493983787ffa11550bdb7c0715679a44e1643f3ff980a529e9c822595c` binds universal derivation. No Play App Signing custody, Play-delivered update or store acceptance claim; actual Play delivery belongs to Story 8.8.

The source reconciliation covers 1,809 tracked objects with only the versionCode increment. app.json SHA-256 changes from `7d997f05b6a6679977bcdfa952d9ace90b0c81081e6522729adfa3b7d62f9b32` to `ef8e92f7ffe7f2acbaa40bf6a21a87bb32fdeefadba1d0a59625b51cfe814401`. Root-qualified input comparisons preserve attribution to the original executions; documentation completion is not a fresh build or reproducibility proof. Evidence at `881d69facd34ab9afd491adcf1f8b201d901a785` retains that historical source attribution and unchanged test/wrapper inputs. Exact evidence locations and continuity mappings stay in the private ledger; only role descriptions and hashes appear here.

### Completed observations and evidence map

The companion [risk plan](../../../../test-artifacts/test-design/test-design-story-8-5.md) records receipt hashes, risks E8-R04/R05/R06/R07/R11/R12, reuse limits and optional explorations. The [transition table](../../../../test-artifacts/story-8-5-state-transitions.md) describes shipped behavior. The following retained observations supported the independent acceptance recorded in the merge closeout; their practical limits remain binding.

| AC / inherited scenario | Retained result and practical limit |
|---|---|
| AC1 / `8.5-E2E-001` | Authentic code11: verdict edit Liked→Fine persisted; Fine filter selected only the edited record; All showed it and the newly saved Loved record. Cancel-delete retained the selected row; confirmed deletion and cold restart left only the intended survivor. Draft cold reopened then was explicitly discarded. Palate `(pours,Liked,Loved)` was `(1,1,0)` after one-entry restore, `(2,0,1)` after edit/new save, `(1,0,1)` after deletion/restart. Lower-layer save/edit/delete/draft fault/cancel/retry results supplement native composition. These exact observations do not assert every optional Catalog/search or richer-corpus case ran natively. |
| AC2 / `8.5-E2E-002` | Native picker cancel and malformed input preserved freshly exported whole records and record-owned meta after cold launch; canonical digest `73e8fbbfd21a60d57e5d13e760d992afdbaec24283330e035c28c5ab7eb98fda` matched before/after. Valid restore matched the one-entry import, digest `464fcf9992261be14efe03b14ca47761a50cc9e7cecb894325fe600d99e02269`, all 15 fields plus nonempty portable milestone flag; only export timestamp excluded. Settled automatic backup excluded the deleted row, while the older independent export remained equal. Transaction faults are lower-layer results, not native injected faults. |
| AC3 / `8.5-E2E-003` | Same-upload-signer code10→11 replacement preserved installation identity and first-install continuity, without uninstall/clear. Supplemental fresh app backups before/after compare both records, all 15 fields and record-owned meta; canonical digest `73e8fbbfd21a60d57e5d13e760d992afdbaec24283330e035c28c5ab7eb98fda` matches. Original selected folder was observed after cold start before reconfiguration. Required user-selected persisted preference is the backup folder/grant with configured status; internal timestamps/taxonomy are bookkeeping, milestone dismissal is record-owned, and no shipped persisted appearance selector exists. No preexisting dirty-draft update fixture is claimed. Ordinary cold read supports legitimate key access. |
| AC4 / `8.5-INT-004` | Exact installed candidate contains SQLCipher; populated database is 57,344 bytes with no plaintext SQLite header or known fictional marker, unkeyed SQLite returns `SQLITE_NOTADB`, and ordinary app-managed cold reopen reads the known rows. Combined negative/positive evidence; verifier accessed no keys. Library presence, migration or unreadability alone are not the oracle. |
| AC5 / `8.5-INT-005` | Six-AC/risk map, source/artifact tuple, original receipts and dependency comparisons assembled. Focused fault result: 165/165, 19 suites, zero failures/skips. Later exact wrapper-membership receipt establishes six Node files, 63/63 (zero failures), and 19 Settings render suites, 67/67; both commands returned zero. It resolves the earlier named capture/discard/queue/drain/cache/Settings inclusion gaps only. Formal design/results sufficiency was independently accepted; the closeout separately records a fresh exact nine-file execution with 165 tests/19 suites. The historical invocation remains unknown; no count alone supplies acceptance. |
| AC6 / `8.5-E2E-006` | First-run machine receipt reports owned scratch/emulator/database/backup/driver absent, two unrelated emulators retained and physical target never selected. Separate supplemental receipt reports second emulator and both owned scratch directories absent, fixtures removed, physical device never selected. Earlier cleanup does not cover the second run. Lower-layer failure/interruption cleanup evidence remains source-level; actual native resources were destroyed. No real-phone or existing backup repository mutation is claimed or authorized. |

### Historical diagnostics and evidence limits

**Retain the first interrupted outcome:** force-stop before the scheduled backup settled left the prior snapshot. The later foreground-settled then cold-restart trial passed. Local commit, queued snapshot settlement and provider establishment are distinct. Neither trial proves crash/power-loss/fsync/cloud durability; the first is not relabeled a product defect without its oracle.

Earlier preparation lacked native tooling/signer provenance, exact comparisons and cleanup/membership proof. Those provisional gaps are preserved in original records; later authentic receipts and source-qualified readiness assessments supersede only the observations they actually supply. They do not become prior formal approvals. The proposed three-row corpus and richer search/intensity cases are optional; actual synthetic fixtures and the six explicit ACs govern review.

Historical broad counts are quality 19/19, unit 1,241/1,241, integration 80 PASS and focused release gate 169/169. They are retained results, not executions in this document task or the parent's required full current-candidate checks. The 165-test receipt has named source files and result attribution; it does not record an invocation, so no wrapper command is invented for it. The supplemental membership receipt supplies its own distinct exact commands and counters, not a retroactive command for 165 tests.

### Verification and DOX

Original document completion verified the five-path scope, all six ACs byte-for-byte, exact sprint-row change, unchanged versionCode11 overlay, whitespace and publication hygiene; that document task ran no tests. Subsequent full candidate/post-merge wrapper executions are separately bound in the merge closeout. Lifecycle closeout changes only evidence/status documents and performs no product, test, schema, dependency, device, native-build, upload or invitation changes.

DOX pass: root `AGENTS.md` owns these existing artifacts; no intervening child contract. Root and Child DOX Index remain unchanged because this applies established evidence/publication/status contracts without a new durable rule, preference, ownership or structure.

### References

- `_bmad-output/initiative-forgetfuldrinker/archive-v6/epics.md` — friendsBetaPlanning, BETA requirements and Story 8.5.
- `_bmad-output/test-artifacts/test-design/test-design-epic-8.md` — inherited risks and six P0 scenario groups.
- `_bmad-output/initiative-forgetfuldrinker/tickets/epic-friends-beta-install-use-and-update-on-android/tickets/story-create-a-signed-android-store-build-with-durable-update-iden-plan.md` — original signed identity and closeout.
- `_bmad-output/initiative-forgetfuldrinker/tickets/epic-friends-beta-install-use-and-update-on-android/tickets/story-reconcile-the-passing-performance-evidence-with-release-auth-plan.md` — performance/release hold.
- `AGENTS.md` and `docs/agent-instructions/security.md#publication-hygiene` — governing contracts.

## Dev Agent Record

### Agent Model Used

Document completion dispatch: Codex, primary-high `gpt-6.1-sol`, desired/configured effort high; observed effort and usage null. Dispatch facts do not attest hidden settings. Earlier specification preparation used primary-medium; evidence retains its original attribution.

### Completion Notes List

- Reconciled stale preparation wording with retained native observations, source binding, exact comparison, cleanup and focused membership receipts; all six ACs preserved verbatim.
- Applied the installed `bmad-build` renderer successfully for bounded document implementation. No installation/cache repair, delegation or tests occurred.
- Story/sprint stamped done after private source PR #780, independent acceptance and full post-merge verification. RELEASE HOLD and invitations unchanged.

### File List

- `_bmad-output/initiative-forgetfuldrinker/tickets/epic-friends-beta-install-use-and-update-on-android/tickets/story-verify-records-survive-normal-beta-use-and-upgrades-plan.md`.
- `_bmad-output/initiative-forgetfuldrinker/archive-v6/sprint-status.yaml` (exact Story 8.5 row only).
- `_bmad-output/test-artifacts/story-8-5-state-transitions.md`.
- `_bmad-output/test-artifacts/test-design/test-design-story-8-5.md`.
- `apps/mobile/app.json` (previously staged exact android.versionCode 10→11 overlay, retained unchanged).

## Merge closeout

Private source PR #780 merged candidate `4f9da1c963d398c10ceaf3ff6e717b25fd71890e` as two-parent commit `a83696d255b1373319bf5a41a6046e19244d9862`, preserving its exact tree. The independent judge returned `accept` after one completed remediation wave, with zero unresolved obligations. Post-merge validation passed 19 quality tasks, 1241 unit tests/188 suites and 80 integration scripts, with zero skipped or cancelled tests.

The [machine closeout](../../../../test-artifacts/story-8-5-merge-closeout.json) binds the original judgment and execution hashes. Historical native results, interrupted diagnostics and the unknown historical 165-test invocation remain unchanged; the distinct fresh nine-file wrapper run passed 165 tests in 19 suites. No device, native build, upload or invitation operation was performed for this closeout.

Closeout file list: this story, its exact sprint row, the risk-plan and transition-table status notes, and `_bmad-output/test-artifacts/story-8-5-merge-closeout.json`. Root `AGENTS.md` and all Child DOX Indexes remain unchanged: this records established acceptance/lifecycle rules without changing ownership, behavior, permissions, workflow or structure. `action_items` is preserved verbatim.


## Original story contract

As a beta tester,
I want my saved pours and backups to survive everyday use and updates,
So that trying the beta does not risk my record.

**Requirements:** BETA-FR2, BETA-FR3; BETA-NFR1, BETA-NFR2, BETA-NFR3, BETA-NFR5.
**Dependencies:** 8.3; reuse 8.4's frozen candidate identity where unchanged.

**Acceptance Criteria:**

- **Given** the installed candidate and synthetic fixtures, **when** save/edit/delete, draft restart and Catalog/Palate flows are exercised, **then** committed data and current derived views match expected records, **and** cancellation/failure paths preserve their documented state; deletion is tested only after its approved implementation is present.
- **Given** backup/export/restore on the actual Android platform, **when** valid, canceled and malformed restore cases run, **then** round-trip contents are verified, invalid inputs perform no replacement and the pre-restore record survives failures, **and** the backup reflects committed deletions without claiming old exports are retroactively changed.
- **Given** the lower-version signed baseline prepared in 8.3 and installed with known synthetic records, **when** the candidate is installed as a compatible higher-version update, **then** record contents, encryption-key access and required device-local preferences survive, **and** the test documents signing/install provenance; an uninstall/reinstall is not update proof.
- **Given** the candidate's local database and task-owned synthetic records, **when** the existing SQLCipher/security verification runs, **then** non-vacuous candidate-linked evidence establishes encryption at rest and legitimate reopen/read access, **and** key material never appears in Git or logs; successful migration alone is not encryption proof.
- **Given** TEA's risk-based test plan and existing suites, **when** evidence is assembled, **then** each data-safety acceptance criterion has a non-vacuous result tied to the candidate, **and** gaps or defects are named; relevant fixes invalidate only affected evidence and cause a new signed candidate where required.
- **Given** any exit path, **when** testing ends, **then** task-owned synthetic state and temporary files are removed and cleanup is verified, **and** the founder's real phone installation, data and existing backup repositories remain preserved.
