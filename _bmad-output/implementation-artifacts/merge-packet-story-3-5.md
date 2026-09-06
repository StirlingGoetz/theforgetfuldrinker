# Merge Packet — Story 3.5

Date: 2026-09-06

## Candidate and outcome

- Functional candidate: `678e2e43e541e7a74086c1601dc883ffbffa3f1a`, based on `931909ff1fc2b9ea75febc1ce14426b8ca1fa20e`.
- Independent final digests: code CLEAN; tests CLEAN; accessibility CLEAN within the component boundary; trace functional PASS. Findings: none.
- Two remediation waves closed all findings. No source or test changes were made during finalization.
- Evidence-only documentation changes after validation are explicitly excluded from the functional candidate claim.

## Acceptance and validation packet

- AC1: exact ten active starters in canonical order after Origin.
- AC2: seven canonical inline families; every active tag reachable once; selections retained.
- AC3: unlimited independent shared-chip toggles with selected visual/accessibility state and committed expansion announcement.
- AC4: only active artifact IDs are selectable; retired/unknown values excluded; flavor state is independent of type and unrelated fields.
- Exact-candidate validation: quality 19/19 tasks; unit 331/331; render 24/24 suites and 184/184 tests; integration 56/56 inventory entries PASS with terminal `INTEGRATION: PASS`.
- E2E smoke: explicitly N/A because the story is hermetic composed UI/data behavior with no device/system boundary. Native accessibility remains unmeasured and is not inferred from component tests.

## Release and merge evidence posture

- Fresh authenticated repository/base-branch metadata reports a private admin-visible repository and `main` explicitly unprotected: `protected: false`, `protection.enabled: false`, required contexts/checks empty, enforcement `off`. The specialized protection endpoint remains HTTP 403 for token scope; that denial is not interpreted as empty. The rulesets endpoint precisely reports the private-tier feature unsupported.
- The expected PR inventory is derived independently from the tracked workflows and CI contract at the exact pushed candidate: five enabled CI jobs and one Mobile Preview job must succeed; CodeQL and Dependency Review may be skipped only because their tracked `vars.GHAS_ENABLED == 'true'` conditions are inactive under the explicitly evidenced private/GHAS-unavailable capability. Scheduled Security, Mobile E2E, and Release have no PR trigger.
- If `gh pr checks` GraphQL remains denied, the supported Actions REST runs/jobs observer supplies the same exact-SHA, `pull_request`-event, 20-minute bounded terminal evidence. Missing, pending, failed, cancelled, timed-out, or unknown enabled jobs remain blocking. The legacy commit-status endpoint is also attempted and any access limitation recorded; no result is guessed or waived.
- Final pushed-SHA run/job names and conclusions are retained in ignored loop-control evidence. No repository bytes change after that terminal observation.
- Representative ARM cold-start qualification and native VoiceOver/TalkBack behavior remain pending/no-claim. Neither is misrepresented as measured.

## State preservation

- Story is `done`; Epic 3 remains `in-progress` because Stories 3.6–3.9 remain backlog.
- Retrospective `action_items` remain verbatim.
- Unrelated worktrees remain untouched. The founder explicitly authorized merge of PR #414 after the required fresh independent review and release judgment.

## Terminal outcome

- Release judge ruling 1: `ACCEPT`, zero findings, exact head `3ff239d9b55f4c095bf650233300f0ce29907cac`, exact base `931909ff1fc2b9ea75febc1ce14426b8ca1fa20e`, remediation waves 2.
- Exact-head PR evidence: all six enabled jobs succeeded (`Install`, `Quality`, `Hygiene gates`, `Dependencies`, `Semgrep`, `Preview build proof`); both tracked GHAS-gated jobs validly skipped (`CodeQL analysis`, `Dependency review`).
- PR #414 was rebase-merged using the expected-SHA server guard as `cd274882ded0270c24200199f826ab7350947380`. Local `main` fast-forwarded to that SHA, whose tree exactly matches the accepted PR tree.
- Full post-merge gate passed once: quality 19/19, unit 331/331, render 24 suites/184 tests, integration 56/56 plus terminal PASS. E2E remained N/A at the accepted no-device boundary. ARM/native evidence remains pending/no-claim; publication remains unauthorized.
