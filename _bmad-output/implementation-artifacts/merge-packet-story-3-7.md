# Merge Packet — Story 3.7

Date: 2026-09-06

## Candidate and outcome

- Accepted candidate: `de356cf6801a42057f4be078a8ec36c1d9261ef7`, based on `fdd16b372e1bca3ce9844fdcb3c6ae1cf34e318b`.
- Independent final disposition: code and acceptance PASS; traceability PASS (`6/6` acceptance criteria, `5/5` risks, `16/16` active acceptance tests); shared API PASS; migration/data PASS; test quality PASS WITH ADVISORY.
- Seven remediation waves closed every mandatory finding. Retained `TQ-W7-001` is a nonblocking LOW test-diagnostic advisory: one grouped runtime-validation assertion could identify individual failing inputs more precisely. It affects no acceptance, correctness, regression protection, security, privacy, data integrity, accessibility, build/test health, or evidence trustworthiness.
- Release ruling 1 remains `do-not-merge` for corrected packet finding `PKT-37-001`. Release ruling 2 accepted the corrected exact-candidate packet; both rulings and the advisory disposition remain preserved.

## Acceptance and validation packet

- AC1–AC3: the pure helper applies exact override, identity, and caller-supplied visible-type fallback precedence across absence, whitespace, Unicode, repeated-token, metacharacter, and malformed dynamic-input boundaries.
- AC4: the real migrated-SQLite proof preserves nullable identity/origin columns as SQL NULL, stores no derived display name, and derives the exact fallback after selection.
- AC5–AC6: the public domain export remains synchronous, immutable, framework/I/O/network free, and additive without schema, migration, writer, repository, dependency, route, component, or UI changes.
- Exact-candidate validation: quality 19/19 tasks; unit 359/359; integration 56/56 resolved checks (12 gates plus 44 regression scripts), all terminal PASS.
- E2E smoke is explicitly N/A because this story changes no UI, route, interaction, device, or native behavior. Native accessibility and representative ARM qualification remain pending/no-claim.

## Release and merge evidence

- PR #502 exact-head evidence: all six enabled jobs succeeded (`Install`, `Quality`, `Hygiene gates`, `Dependencies`, `Semgrep`, and `Preview build proof`); both tracked GHAS-gated workflows appeared and validly skipped under their inactive conditions and current capability evidence.
- Supported authenticated metadata reported `main` explicitly unprotected with protection disabled, status enforcement off, and empty required contexts/checks. The precise rulesets response proved the feature unsupported for the confirmed private tier. Denied generic protection/status endpoints were recorded and never interpreted as empty evidence.
- The accepted PR head was rebase-merged as `26af5dd3924cec1a10c305e75a3693232ed83d36` at `2026-09-06T13:26:47Z`. The merged commit tree `28f4a73fba5bfe964fb4d259e978d4eeb6da3578` is byte-identical to the accepted candidate tree.
- On a clean recovery worktree at that exact merge SHA, the ignored OpenCode command materialization was restored from the git-common main workspace. `.devcontainer/install-bmad.sh verify --workspace /workspace/.worktrees/agent-3-7-postmerge-bookkeeping-20260906` passed, `git status` remained clean, and before/after tracked-file SHA-256 manifests were identical.
- Full post-merge validation then passed once: quality/lint/typecheck/build 19/19 tasks with Android and iOS exports; unit 359/359; integration 56/56 with terminal `INTEGRATION: PASS`. E2E remained N/A at the accepted no-device boundary.

## Lifecycle and cleanup

- Story 3.7 is `done`; Epic 3 remains `in-progress` because Stories 3.8–3.9 remain backlog.
- Sprint comments and retrospective `action_items` are preserved verbatim.
- Story 3.7 runtime control and worktrees may be removed only after this bookkeeping commit is durably pushed to `main`. Unrelated worktrees remain untouched.
- Merge does not authorize publication; representative ARM qualification remains fail-closed.
