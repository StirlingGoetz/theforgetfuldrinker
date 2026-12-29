---
ticket: story-synthetic-infinite-header-timeout
type: bugfix
status: done
title: Give Synthetic Infinite a model-specific response-header deadline
created: '2026-11-12'
route: oneshot
review_loop_iteration: 0
context:
- AGENTS.md
---

<frozen-after-approval reason="Owner requested an Infinite-only fix in dedicated worktrees, with explicit approval before merge">

## Intent

Fix the installed OpenCode 2.1.3 client aborting Synthetic Infinite requests after five minutes without response headers. Give only the existing `synthetic/infinite:small:vision` route a ten-minute response-header deadline, preserving its exact selector, authentication, streaming, reasoning choices and ordinary response/error handling. The ten-minute bound follows the earlier requested candidate setting; it does not promise that Synthetic always responds within that time.

Work entirely in this project's dedicated worktree. Preserve every other model's timeout behavior, all model/default/agent assignments, legacy configuration, the existing compaction plugin and active T3/OpenCode sessions. Do not modify global configuration, credentials, installed CLI binaries, application code or unrelated projects. Prepare reviewed, tested changes and a draft PR; ask the owner before merging or activating them. Do not run unrelated full-project suites.

</frozen-after-approval>

## Implementation Notes

- BMAD Build and Party review selected a narrow model-factory wrapper, isolated pinned dependencies, focused tests, native factory configuration and owning documentation. Only the exact Synthetic Infinite selector receives a 600000 ms response-header deadline; existing 900000 ms chunk and overall settings stay native.

- Exact OpenCode 2.1.3 source commit bb25a2f4a3f3f04d7c344bec0c0574ea3510b3b1 strips model timeout keys and reapplies provider deadlines after factory creation. The wrapper changes a cloned request/http object at native transport execution and delegates every other argument, protocol, authentication, stream, decoder, error and cancellation behavior.

- Native integration rejected the first loading design: explicit model packages apply after external model transforms, defeating a local plugin. There is no public configuration transform or universal late lifecycle hook. An installed-native probe proved relative package strings resolve inside the compiled binary; they are unsuitable for checkout portability.

- The final native package uses `{file:../tools/opencode-infinite-header-timeout/runtime-package.txt}`. Supported config file substitution resolves relative to the native configuration directory. Tracked setup verifies dependencies, performs frozen scriptless installation, initializes the local factory and atomically publishes its ignored checkout-local file URL. Setup invalidates stale generated state before verification. The `ready` check rejects missing, empty or foreign-checkout paths with the setup command. Every fresh or moved checkout needs setup. No local plugin or committed absolute path remains; legacy configuration and global plugins are unchanged.

- The complete npm lock pins @opencode/ai 2.1.3 and a compatible gcp-metadata 8.1.2 override, avoiding the unnecessary vulnerable glob/minimatch closure of the initial resolver candidate. All 70 installed lock entries (68 unique registry tuples) pass official identity/integrity, seven-day age and zero-finding audit checks. Ongoing gates enforce this separate closure without application audit waivers. Private npm configuration/cache and atomic temporary files clean up on success and failure.

- Party review accepted the refined generated-path design and required separate source validity and runtime readiness, exact checkout binding, fresh/moved-checkout setup documentation, setup from another working directory and an installed-native missing-file case. Static guards do not require ignored generated state. Deactivation restores only Infinite's previous native package configuration.

- Project 010 extends the existing dependency input classifier and age/audit gates; project 015 adds the exact manifest-backed lock allowance with positive/unowned/neighbor regressions and a narrow wrapper/lib dependency gate discovered by existing gate globs. No coordinator redesign, full application suites, CLI replacement, service restart or active conversation mutation.

- Portable tests exercise the pinned native SDK over loopback HTTP: delayed headers against original-deadline controls, both provider/model selector mismatches, exact model/auth/stream/high reasoning, request immutability, error decoding, chunk/overall deadlines and cancellation. Setup and dependency tests cover closure integrity, missing publication data, incompatible edges, audit errors and generated path readiness.

- Native qualification uses installed project binaries, actual tracked file tokens and private XDG/data/state/cache/TMPDIR resources. Existing HOME/global configuration is retained only for composition checks, with dummy credentials. Separate parent-owned live calls read the existing Synthetic credential only in memory. T3 catalog checks are distinct from T3 conversation execution; no conversation completion claim follows from catalog discovery.

- Keep worktrees, branches, generated runtime dependencies and draft PRs pending the owner's explicit merge/activation decision. Remove task-owned probes, private runtime directories, logs and scoped tokens after recording sanitized evidence. Main checkouts and unrelated active work remain untouched.

- Project 015 makes the five existing Infinite `settings.reasoningEffort` variant values explicit because switching from the built-in package removes their automatic generation. The existing body fields and resulting effective catalog remain identical. No other model configuration changes.

## Native Verification Results

- Installed OpenCode 2.1.3, actual tracked file token: one Infinite/High request completed after headers were withheld for 310.000 seconds; total elapsed 312.581 seconds, exit 0, exact `OK`, no retry and no header/data timeout. Captured wire model `infinite:small:vision`, `stream: true`, `reasoning_effort: high`.
- Separate live Synthetic Infinite/High request: 14.106 seconds, exit 0, response `OK`, no provider errors. This is a small inference check, not proof that every upstream request finishes within ten minutes or that an interrupted campaign has resumed.
- Private native API catalog: all 14 Synthetic models match the main checkout's effective metadata except Infinite's intended local factory URL. Global plugin composition and existing role/default assignments are preserved.
- T3 0.1.2 refreshed the candidate's catalog: exactly one `synthetic/infinite:small:vision` route, variants `none/low/high/xhigh/max`, empty custom-model list. The temporary scoped read session was revoked and its absence checked. No active conversation was created, resumed or restarted.
- Missing generated factory reference was rejected by the installed native runtime before any HTTP inference request. Task-owned fixture state was restored or destroyed afterward.
- Model transport code and pinned dependency graph are frozen. Later review corrections affect setup/checking infrastructure; retain the native header evidence while rerunning affected setup/dependency/regression checks.

- Final focused checks: 59 portable/project-variant tests, 40 native/preflight/readiness tests, shape positive/negative fixtures and isolated dependency gate passed through the capped runner. Diff checks passed.
- Final setup and readiness from `/tmp` using the absolute helper path passed: 68 official registry tuples, zero audit findings, complete local installed closure and exact CLI 2.1.3. Model SHA-256 `c82c6941eeb33a25ba1584050adf73812f0ac0fba8cbe4ca224a9345095dc8cc`; unchanged lock SHA-256 `78ce700948e2601bacded6aad14a452fa777607c2860066a39f936cf89545f74`.

## Review Triage Log

- 010-01 — medium, patched: npm still loads a tool-local project configuration; setup now rejects that exact .npmrc before invoking npm.
- 010-02 / 015-02 — medium, patched: external termination bypassed synchronous-child cleanup. Asynchronous bounded execution, signal abort, child reaping and exact temporary-directory cleanup are covered by subprocess regressions.
- 010-03 / 015-03 — medium, patched: snapshot timing allowed inputs to change after validation. Original manifest/lock bytes are captured before validation and checked across network/audit/install/publication boundaries.
- 010-04 — medium, patched: overlapping installers could republish a pointer during failed installation. An exclusive checkout-local installation lock serializes invalidation, installation and publication.
- 010-05 / 015-01 — medium, patched: factory initialization alone could accept stale or ancestor-resolved dependencies. Readiness now checks the installed hidden lock, all 70 installed package identities/realpaths and the qualified CLI version.
- 010-06 — medium, patched: the CLI/SDK pairing was only documented. Readiness now requires OpenCode 2.1.3 and names requalification for other versions.
- 010-07 / 015-04 — medium, patched: ordinary project test discovery omitted the portable tests. The owning unit/integration runner now checks readiness with an actionable setup instruction and executes the real bounded corpus.
- 010-08 — low, patched: adapter changes did not invalidate loop readiness evidence. Both projects fingerprint the tracked factory, manifest and lock; regressions prove changes invalidate the digest while generated pointer paths do not.
- 010-09 — low, patched: registry workers continued dequeuing after a decisive failure. Shared cancellation stops the queue and drains in-flight work.
- 010-10 — low, patched: generic audit failure hid remediation details. Bounded summaries identify affected packages/advisory IDs and distinguish audit execution failure.
- 015-05 — medium, patched: the five explicitly preserved reasoning settings lacked an assertion. Project 015 now pins all five variant IDs and matching settings/body values.
- Follow-up 010 — medium, patched: interruption immediately around atomic publication could leave a pointer after unsuccessful setup. Post-await cancellation checks and unsuccessful-install cleanup invalidate it before releasing the lock; an actual late-SIGTERM regression passes.
- Follow-up gate prerequisite — low, patched: root application installs do not install isolated tools. Readiness-first owning runners and setup instructions make fresh/moved-checkout preparation explicit without adding network installation to unit tests.
- Final targeted rereviews found no remaining concrete issue in the shared helper or project-specific gate/variant/fingerprint patches. No findings were deferred.

## Completion Boundary

Implementation and BMAD review are complete. The draft PR remains unmerged pending explicit owner approval. Main-checkout installation/activation and branch/worktree retirement are intentionally pending that decision. Full-project suites were excluded by the owner's scope; all relevant focused checks and native qualification are recorded above.
