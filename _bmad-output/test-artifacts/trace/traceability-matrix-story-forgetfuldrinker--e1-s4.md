---
runScope: story
runKey: story-forgetfuldrinker--e1-s4
storyId: '1.4'
storyKey: !!str forgetfuldrinker--e1-s4
ticketRef: 1.4 @ _bmad-output/initiative-forgetfuldrinker/tickets/epic-build-tooling-the-foundation
storyFile: ''
targetType: story
targetId: '1.4'
targetLabel: 'Story 1.4: CI/CD & Release Machinery'
workflowType: testarch-trace
story: '1.4'
date: '2026-08-12'
phase: 'loop §3 steps 9-10 (trace + close)'
gateDecision: PASS — merge integration held open by an external GitHub Actions execution block (escalated to Stirling 2026-08-12; evidence + decision options in the story file); two mandatory post-merge verification items (AA-2) remain scheduled
migratedFrom:
  path: _bmad-output/test-artifacts/traceability/traceability-story-1-4.md
  storyKey: 1-4-ci-cd-release-machinery
resolvedSources: []
---

# Traceability Matrix & Quality Gate — Story 1.4

## AC → Test → Result

| AC | Requirement (short) | Test(s) | Priority | Result |
|---|---|---|---|---|
| AC1 | Workflow set committed (ci / mobile-preview / mobile-e2e+tripwire / scheduled-security / release); every action full-SHA pinned; read-only `GITHUB_TOKEN` default; OIDC + no long-lived tokens; Dependabot weekly grouped, security immediate, no auto-merge | `test-ci-structure.sh` (inventory, 40-hex pins + tag comments incl. subpath forms, permissions model, zero `secrets.*`, no `pull_request_target`/`gh pr merge`/`--auto`/dependabot shape, GHAS comment+guard, gate wiring literals, Maestro single-source via JSX-text extraction, docs sections, allowlist-expiry arms) · `test-network-ban.sh` · `test-tripwire.sh` | P0 | ✅ PASS (post-remediation rerun) |
| AC2 | Bad-lockfile PR → `ci.yml` fails naming the drift; trivial clean PR green end-to-end | `test-ci-behavior.sh` cases a/d — live replay 3 (run URLs recorded in story Debug Log): drift case → `##[error]pnpm-lock.yaml drift` named in Install job; clean case → CI success (all jobs incl. Semgrep CE) + Mobile Preview success; replay-1 clean failure was the SAST job catching the story's own comment self-plant (fixed 58d3b2a, re-proven) | P0 | ✅ PASS |
| AC3 | Vulnerable-dep PR → audit/OSV job fails naming the package; `fetch(` in app code fails the (two-layer) network ban | `test-ci-behavior.sh` cases b/c — vuln case → deps job failure, `pnpm audit` names `minimist` (critical Prototype Pollution); ban case → gates job failure `VIOLATION: network-ban: apps/mobile/src/network-probe.ts: fetch(` · local fixtures: all planted forms named (globals, prefixed+unprefixed core modules, require/dynamic/multi-line, template-interpolation body, second-file lastIndex regression); comment/string/JSX/test-scope non-violations green | P0 | ✅ PASS |
| AC4 | dependency-review + codeql committed but gated off with verbatim GHAS sentence; Semgrep CE runs and passes on clean PR | `test-ci-structure.sh` GHAS arms (verbatim comment + default-off `vars.GHAS_ENABLED == 'true'` guard) + live dormancy proof: both workflows conclude `skipped` on every probe PR across all three replays; Semgrep CE green on clean rerun — and demonstrated live in replay 1 by catching the story's own comment self-plant | P0 | ✅ PASS |
| AC5 | release.yml dry-run manual gate: typed confirmation before any publish; SBOM + provenance as artifacts; plan-tier verified; compensating control if gated; EAS channels + runtime-version documented | `test-release-gate.sh` (dispatch-only triggers, exactly-one typed `confirm` input required, env-indirect shell-literal compare, `steps.gate.outputs.ok` consumption, every step named, publish steps gated + artifact steps ungated, no unconsumed permissions, no raw `${{ inputs.* }}` in run) + plan-tier record (repo private/environments empty, verified twice incl. independent audit re-query) + `eas.json` per-profile `channel` assertion + `app.json` `runtimeVersion: appVersion` + docs records | P0 | ✅ PASS **static + plan-tier**; live dry-run exercise = mandatory post-merge close item (AA-2, dispatch impossible before default-branch existence — recorded, scheduled at step 10) |
| AC6 (out-of-scope) | Alex validation (1.5), store submission (post-E7), no GH settings writes, no package.json dep-set churn | Diff boundary audit by Acceptance Auditor: overrides/allowlist only, dated, recorded; environments still empty; zero settings mutations | P0 | ✅ PASS |

## Risk → Mitigation → Evidence

| Risk | Score | Mitigation | Evidence |
|---|---|---|---|
| R-001 scratch probes merged / state leaked (SEC) | 6 | DO-NOT-MERGE titles, close+delete in trap, registration immediately after push (BH-4/EC-11 fix), fail-loud on every early return (EC-10) | 3 replays, all cleaned (verified remote/local branch lists + PR list) |
| R-002 token leakage via gh/logs (SEC) | 6 | zero `secrets.*` CI-asserted; `persist-credentials: false` everywhere; probes touch only scratch worktrees; sweep green incl. history | `test-ci-structure.sh` + `test-no-secret-sweep.sh` PASS (post-remediation) |
| R-003 probe flakiness stalls loop (OPS) | 6 | run-id binding at trigger, 5/25/6-min caps, needle-bound archive poll (TR-2), sequential cases, named-failure-not-skip | `test-ci-behavior.sh` PASS replay 3 |
| R-004 Free-tier surprises silently ignored (OPS) | 4 | `gh api` verification at implementation + independent re-query by auditor; dated records | docs/ci-cd.md §plan-tier verification; AA AC5 evidence |
| R-005 ban-gate false positives (TECH) | 4 | state-machine tokenizer + expression-injection-free gate; explicit `.semgrep.yml` exclude for planted fixtures | local fixture suite + clean-PR rerun green |
| R-006 GHAS workflows default-on (SEC) | 3 proven | `vars.GHAS_ENABLED == 'true'` guard (unset ≠ true), structure-test verbatim assertion | live `skipped` on all probe events |
| R-007 release-gate bypass (OPS) | 4 | static gate-order scan + env-indirect literal compare + named-step rule (BH-3/EC-13 fixes) | `test-release-gate.sh` PASS |
| R-008 pin drift (OPS) | 4 | 40-hex+tag regex assertion on every `uses:` forever; peels verified at implementation | structure test; pins table dated |
| TR-1/TR-2 harness false-green/leak (from test-review) | 6 | globals instead of subshell state; needle-bound archive polling; fail-loud early returns | replay 3 PASS + clean-state proof |

## Review findings → Disposition (zero-tolerance — all 33 fixed or dispositioned)

Artifacts: `_bmad-output/implementation-artifacts/review-{blind-hunter,edge-case-hunter,acceptance-auditor}-story-1-4.md`; remediation commit `3977572`.

| Disposition | Findings |
|---|---|
| Fixed with regression arms | BH-1/EC-4 (non-global regex per file + second-file fixture), BH-2 (interpolation-body scanning + plant), BH-3/AA-4 (env-indirect CONFIRM + test forbid), BH-4/EC-11 (cleanup registered post-push), BH-9 (anchored checksum greps), BH-10/AA-5 (`attestations: write` dropped + test forbid + docs), BH-12 (biome.json formatted), EC-1/EC-2 (`GH_REPO` + `// empty` jq), EC-3/BH-8 (explicit `scripts/tests/**` exclude + comment), EC-5 (unprefixed + `tls` forms both layers + plant), EC-8/BH-7 (file-route detection + fixture), EC-9 (recursive flows + extension-agnostic placeholder exclusion), EC-10 (fail-loud early returns), EC-12 (missing-root exit-2 guard), EC-13 (named-step rule in gate scan), EC-14 (comment-stripped forbids), EC-15 (expiry semantics split + structure arm), AA-3 (`curl --retry` on 5 pinned installs), TR-1/TR-2/TR-3/TR-4 (test-review findings) |
| Dispositioned by docs (accepted-honest, recorded evasion surface) | BH-5/BH-6/EC-6/EC-7 (alias/indirection + JSX-text + interpolation-composed imports — constitution-level limitation class; root-level app sources now scanned (BH-6); surface recorded in gate header + docs/ci-cd.md + docs/monorepo.md), BH-11 nits (local vars; log buffering accepted — bounded by run size) |
| Mandatory close items (AA-2) | release.yml dry-run dispatch + first mobile-e2e dispatch post-merge — scheduled at step 10 with run-URL recording |
| Wording mapping (AA-1) | AC3 "Biome network-import ban gate" = the paired two-layer gate (Biome imports + AST globals); pairing documented in ci.yml job comment + docs; spec anticipated it (Task 3) |

## Hardening (step 6) coverage (testarch-automate + test-review)

| Guardrail | Test | Result |
|---|---|---|
| Dynamic-import banned-specifier plant | `test-network-ban.sh` | ✅ PASS |
| `*.test.*` + packages/test-utils exclusion proof | clean fixture arms | ✅ PASS |
| No-`.maestro`-dir tripwire arm | `test-tripwire.sh` | ✅ PASS |
| File-route tripwire arm (EC-8 remediation) | `test-tripwire.sh` | ✅ PASS |
| Template-interpolation + unprefixed + second-file arms | `test-network-ban.sh` | ✅ PASS |

Post-remediation proof: all gates + all non-live tests green via the full local suite (equivalent to `scripts/check-all.sh` minus the live probe) at final HEAD (contains main's tip — equals the post-merge tree).

**External execution block note (2026-08-12):** replay 3's cases b/c/d and PR #15's own run were blocked by a GitHub-side zero-step job failure (provisioning/billing window from ~18:35Z — no steps, no logs, rerun reproduces; discriminating analysis in the story Debug Log). Replay 3 case a executed fully at the final HEAD and named the drift. The AC2/AC3 evidence set stands on replays 1–2 (full job-conclusion fidelity, auditor-verified) + replay-3 case a; the *merge* integration, whose gate rule requires verified-green checks on the candidate, is escalated to Stirling per loop §3 (do-not-normalize a red-unverifiable gate). This note does not change the test/evidence verdict — it changes who decides the merge under a documented external block.
