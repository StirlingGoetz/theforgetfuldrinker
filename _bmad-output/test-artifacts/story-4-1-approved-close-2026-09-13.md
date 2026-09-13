# Story 4.1 — approved qualification deferral and close evidence

Status: ACCEPTED for merge after all required non-performance checks passed. Story/sprint done stamps take effect on main with PR #640; RQ-4.1 remains OPEN.
Base: `cae687b2fe8ce00a900c9b4b813b2cbf12bee31c` (current main, PR #641).
Reviewed implementation candidate: `f87072b` (after `a2aad192726aab3a4d010c019c96dfa7e8fbc90b`).
Implementation PR: #640; supersedes original unmerged #606 only after successful merge.

## Authority and scope

The founder authorized deferring performance qualification to a tracked pre-release requirement and merging Story 4.1 on 2026-09-13. RQ-4.1 remains OPEN in `docs/catalog-performance-release-requirement.json`; its Markdown companion owns the release deadline and closure evidence. Performance is DEFERRED, never PASS. The original ten-wave failure and failed diagnostics remain historical evidence.

This is the approved course correction, not an eleventh original-loop remediation wave. Merge-commit semantics preserve the historical evidence source commits as ancestors; rewriting/squashing them would invalidate the retained provenance. No administrative bypass, protection change, credential expansion, Actions activation, or release is authorized.

## Acceptance and traceability

| Requirement | Evidence / disposition |
| --- | --- |
| AC1 ordering and one batch read | Mobile Node/real migrated SQLite acceptance suites pass; three-key SQL order retained |
| AC2 row projection | Node and render suites pass; naming, vocabulary, sparse values, and original date retained |
| AC3 accessible ID-only doorway | Render acceptance passes; no native spoken-output qualification claim |
| AC4 focus/chrome/scroll composition | Node/render acceptance passes; native shell smoke passes below |
| AC5 virtualization/batching/light rows | Structural and component acceptance passes; no per-row I/O or nested scrolling introduced |
| AC5 speed qualification | DEFERRED to OPEN release blocker RQ-4.1; unchanged strict target and honest retained FAIL |
| Other release obligations | Independent ARM cold-start, native accessibility, security, privacy and publish controls remain unchanged |

## Independent review and remediation

Frozen review of `4fdc302..9b8e8ab` plus the focused native-observer fixes in `bd3b672..b416962` ran blind, edge-case, and acceptance layers. One blocking MEDIUM: future native diagnostics could overwrite the newly pinned historical receipt.

Remediation `a2aad19` writes only `catalog-performance-story-4-1-current.json` and passes that path explicitly to strict native validation. Stubbed collector runs cover PASS, FAIL, and PRECONDITION-MISSING: three outcomes, six immutable-history checks, three default-integrity checks, explicit strict routing, zero device calls. Impact-targeted independent re-review closed the finding with no new blockers; unchanged review scopes were reused. One optional DOX wording clarification was also applied.

Native close validation then exposed a pre-existing stale-screen startup probe: failed `uiautomator dump` calls could reuse `/sdcard/window_dump.xml`, falsely report paint at eight seconds, and stop the initial app boot before its first-open marker committed. Temporary state-only logs confirmed the failed flow's next boot still saw `firstOpen:true` and no draft; all temporary product edits were removed. `f87072b` requires a successful fresh per-attempt capture/read, exact landing attributes, targeted remote cleanup, and a true 120-second budget including ownership/ADB work. C3 shares the fresh capture helper. Eight deterministic capture/deadline arms, existing device-isolation and tripwire tests passed; independent impact review found no blockers. The live corrected probe waited 62 seconds for actual paint instead of accepting old XML at eight seconds. Product source bytes are unchanged by this repair.

## Validation receipts

- Node wrapper: 405 tests passed, zero failed, positive task execution.
- Render wrapper: 305 tests in 31 suites passed; one successful task, no cached/zero-work claim.
- Quality wrapper: lint/typecheck/build, 19/19 tasks passed uncached.
- Full integration wrapper passed after restoring verified ignored BMAD command/skill materialization in the dedicated worktree. It passed again on `a2aad19` and on final implementation `f87072b`, including the new collector/capture tests and 30 source-security regressions. Final Semgrep rerun also passed. Subsequent close edits are records only; source/test bytes and their reviewed contracts are unchanged.
- Local dependency audit (moderate threshold), OSV 2.5.0 against the explicit current lockfile/config, and Semgrep 1.172.0 local rules passed. Explicit lockfile and `--no-git-ignore` source scanning avoid the parent-ignored linked-worktree boundary producing zero-work scans.
- Native marker regressions: eight bounded/exact-match/producer-failure controls pass. Catalog gate regressions preserve strict native rejection, fail-closed release, malformed evidence rejection, and authorized historical pin checks.
- Device setup uses owned `Pixel_9_Pro_XL_015` / `emulator-5554`, the existing canonical debug APK (SHA-256 `611cc16a873abdc98cd6640516ba84f8391f8fd0c1d0ca0502aba59a82de4e5c`) and this worktree's Metro source. No new native assembly or optimized release build is claimed.
- Android smoke on `f87072b`: wrapper PASS; one arm attempted, zero failed; all seven flow assertions held, Maestro rc=0. Exact retained machine output: `story-4-1-close-smoke-2026-09-13.txt`, SHA-256 `d5c6c5237558eae21447c494fcf55c7453309fca6a68f3124694e64d83a3fa5d`. Platform cold-start diagnostic is 8,337 ms on this x86_64 debug AVD, not a sub-two-second or representative-ARM qualification. The existing independent cold-start release rule remains fail-closed. Three preceding stale-startup failures remain failures; all temporary product diagnostics were removed before this passing run.

## GitHub and DOX controls

Authenticated main metadata explicitly reports `protected:false`, `protection.enabled:false`, and required-status `checks:[]`, `contexts:[]`, `enforcement_level:off`. Rulesets returns the precise Free-private unsupported-feature response (HTTP 403), not a generic denial interpreted as empty. At `a2aad19`, tracked `.github/workflows/` has zero workflow files and exact-SHA Actions REST reports zero runs, consistent with the founder's Actions pause. Local checks are authoritative during that pause; no hosted-check PASS is invented.

Root DOX records the narrow owner decision and separate retained/current/native/release contracts. Planning clauses, story, sprint action, and CI runbook agree. Existing child indexes and `.devcontainer/`/security ownership remain unchanged because this amendment changes neither scope. No schema, native dependency, UI/copy, or product architecture change is introduced by the deferral. Story/sprint `done` stamps agree in the merge-close commit; RQ-4.1 remains open, Epic 4 remains in progress, and Story 4.2 remains the next backlog story.

## Close ruling

2026-09-13: ACCEPT under the explicit founder scheduling amendment. No blocking review findings remain. The complete final source validation is green, native functional smoke is green, and performance is explicitly deferred with publish blocked. The final record-only candidate SHA is recorded on PR #640 before a head-locked merge. Main must remain at the observed base until merge; post-merge tree/lifecycle and full validation are verified separately. This ruling authorizes development integration only, not release.
