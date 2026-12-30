---
epic: epic-build-tooling-the-foundation
---

# Epic 1 Retrospective — Build & Tooling: The Foundation

- **Date:** 2026-08-14
- **Facilitator:** Amelia (Developer)
- **Format:** Party-mode team retrospective (BMAD bmad-retrospective workflow)
- **Epic status at retro:** `epic-1: done` — 5/5 stories done; all PRs merged (1.5 = PR #37, merged 2026-08-14T06:17Z); DevOps gate: PASSED
- **Previous retrospective:** none (first retrospective — this document is the accountability baseline the Epic 2 retro will grade)

## Participants

| Agent | Role in Epic 1 |
|---|---|
| Stirling | Project Lead / founder (host-side execution, deviation acceptances, billing + UI decisions) |
| Amelia (Developer) | Loop driver across 1.1–1.5; facilitator |
| John (Product Manager) | Product/scope stewardship; recorded-deviation acceptor |
| Winston (Architect) | Spine steward; significant-change adjudicator |
| Murat (Master Test Architect) | TEA gatekeeper; evidence-quality steward |
| Alex (DevOps Infrastructure Specialist) | Story 1.5 16-section validation gate; DevOps gate record |
| Paige (Tech Writer) | Docs-layer disposition items (action #8) |

## Epic Summary & Metrics

| Dimension | Evidence |
|---|---|
| Delivery | 5/5 stories done (100%) |
| Loop discipline | E1 no-skip ATDD rule held on all 5 stories — red recorded before DEV; 5/5 traceability gates PASS |
| Adversarial review | 130 findings across 3 fresh-context layers per story (15 + 26 + 29 + 33 + 27) — all remediated zero-tolerance, none deferred |
| Severity trend | 2 Critical in Story 1.1 → mostly Medium/Low later in the epic |
| Validation | Alex 16-section external-checklist validation: PASSED, `open_findings: 0`, evidence-forcing parser-enforced |
| Final step | `scripts/check-all.sh` PASS at `c47aa91` — gates 9/9, tests 33/33, live CI probes re-verified, FULL TURBO |
| Recorded deviations | 3 — all founder-accepted with dates (1.2 AC6 cold-start proxy; 1.4 mobile-e2e local evidence + lockfile override scope) |
| Incidents | 1 Critical, caught pre-collaboration (real PII in a fixture → full history rewrite + force push); 0 production incidents (foundation epic) |
| External blockers | GitHub Actions-minutes exhaustion ×2 (2026-08-13/14); worktree externally deleted mid-ATDD (1.4); rebuild consumed legacy main config (1.3) |
| Self-proof | Dependabot PR #18 opened autonomously — the machinery operating unsupervised |

## Successes & Strengths

1. **Honest-evidence discipline (Project Lead's named biggest win).** Red-before-DEV on every story; live arms fail loudly naming preconditions rather than skipping green; the first honest emulator render caught 2 latent defects (debug variant carries no JS bundle; exact-match assert vs interpolated string) that would have failed every possibly-green infra run.
2. **Zero-tolerance remediation held.** 130/130 findings closed across the epic; the DevOps gate passed with zero open findings.
3. **Founder-in-the-loop protocol.** Verbatim host checklists (adb listener, rebuild acceptance, docker history audit), recorded deviation acceptances, billing/Actions decisions, UI-verification steps — emerged mid-epic and was formalized as loop manual §4.4a.
4. **Machinery that now runs unsupervised.** Live scratch-PR probes proved CI reds *name the thing* (lockfile drift, vulnerable package, network-import violation); Dependabot is live and firing.
5. **The spine held.** Sixteen external checklist sections found zero open findings against the architecture; the constitution's offline-always rule became a mechanical gate.

## Challenges & Growth Areas

1. **Actions-minutes exhaustion ×2 (Project Lead's named sharpest pain).** Zero-step jobs failing in 3 seconds with `BlobNotFound` logs; ~20 e2e dispatches consumed; billing API 403 blocks agent self-diagnosis. Permanent fix = action #7 (signature documented, dispatch-budget discipline, host-emulator-primary evidence path, CI emulator at controlled cadence).
2. **Plan-premise vs. environment reality (4 of 5 stories).** S1 GCM bridge premise wrong; S2 headless-container premise wrong; S3 token scope + legacy-config rebuild + lost session history; S4 quota + CI emulator economics; S5 PAT-scope 403s. Correction already achieved in-cycle: verified environment facts became a first-class kickoff section from Story 1.2 onward — now made universal (team agreements).
3. **Vacuity/false-green classes in every story.** Wrapper self-match (1.1), purity green on empty `src/` (1.2), skip-green temptation on host preconditions (1.3), racing log greps (1.4), evidence-parse false-fires (1.5). Each fixed; the generalized conventions get codified once in the loop manual (action #3).
4. **The F1 scar.** A "realistic" fixture pushed founder PII to the remote; full history rewrite + force push — safe only because the repo was a day old with no collaborators. Fixtures are fictional by construction, codified: RFC 6761 `.invalid` only.
5. **Record-hygiene slips.** Sprint-status transition not persisted mid-burst (1.2 AA-3); task checkboxes ahead of reality (1.2 AA-2); Story 1.5 file shipped with triplicated Completion Notes / File List sections (action #1).
6. **Parallel-session probe pollution.** PR #24 from a parallel founder-authored probe session appeared mid-gate-pass (action #4).
7. **Loss that can't be undone, only prevented.** Pre-rebuild session history unrecoverable; `015-vscode-user-data` volume now prevents recurrence.

## Key Insights & Learnings

- Checklist-cited stories get teeth: the 2026-08-03 party-review condition (every E1 spec cites spine rows) is what made the S5 validation decisive.
- "Fail loudly naming the precondition, never skip green" and "non-vacuous assertion required" must live once in the loop manual, not five story files.
- A recorded deviation is only a deviation with a dated founder-acceptance line.
- Evidence-method substitutions (host emulator over exhausted CI quota) preserved integrity; total deviations: 3, all accepted.
- Zero-new-npm-deps discipline held across the epic (all CI tooling: pinned binaries/actions).

## Previous Retrospective Follow-Through

N/A — first retrospective. The Epic 2 retrospective will grade the 8 action items below as its continuity audit.

## Next Epic Preview

**Epic 2: Foundation — A Trustworthy App That Opens** (6 stories): 2.1 design tokens & DS chrome · 2.2 Quiet Error & externalized copy · 2.3 encrypted local store (SQLCipher) · 2.4 app shell, navigation, launch routing + tripwire obligation · 2.5 bundled data artifacts (first zod in validation) · 2.6 performance budgets & E2E harness + tripwire retirement.

**Dependencies on Epic 1:** skeleton packages to fill (`ui-native` already extends `react-native.json` — Story 1.2 BH-8 pre-empted an E2 trap); tripwire contract wired into `ci.yml` (obligation 2.4 / retirement 2.6); jest-expo/RNTL first install; zod purity decision due at 2.5 (Story 1.2's formally deferred correct-course); EAS dev-build posture for SQLCipher (2.3); e2e economics decision record (2.6).

## Significant Discoveries / Epic Update Assessment

**Epic update required: NO.** Architecture passed 16-section external validation with zero open findings; the 3 deviations were evidence-method changes, never scope; tripwire placement matches epics (2.4/2.6); the zod reconciliation was pre-planned for this moment as a managed correct-course decision. Epic 2's plan stands.

## Action Items (all critical-path — gates Epic 2 kickoff per Project Lead ruling 2026-08-14)

| # | Action | Owner | Done-when |
|---|---|---|---|
| 1 | Fix Story 1.5 story-file record hygiene (triplicated sections) + add loop §3 record-shape self-check (single Completion Notes List, single File List, checkbox reality) | Amelia | Story file repaired; loop manual §3 step 10 amended |
| 2 | Zod-in-validation correct-course decision record: narrow purity gate (allow declared npm deps; still ban cross-package/Expo/RN/Node), founder-signed, BEFORE any zod import | Winston | Decision recorded + gate exception list updated; hard deadline = Story 2.5 kickoff |
| 3 | Codify no-false-green conventions in loop manual (fail loudly naming preconditions; non-vacuous assertion requirement; needle/vacuity guards) | Murat | Conventions land in implementation-loop-manual.md |
| 4 | Probe-hygiene convention for parallel repo probe sessions (ci-probe/ prefix, scratch-state cleanup, parallel probes registered) | Amelia | Convention recorded in repo docs/loop doc |
| 5 | Stage the 4 pending founder UI-verification steps (Dependabot enablement, GHAS posture, 403-scope items) as one verbatim host checklist | Alex | Checklist staged for Stirling with verbatim steps |
| 6 | Scheduled supply-chain hygiene clock: prune 2026-08-07 `minimumReleaseAgeExclude` batch after 2026-08-14T20:56Z (ratchet reds at 23:59Z by design); image-size halves REMOVE 2026-09-12; LICENSE choice at go-public | Amelia | Each entry closed at its dated gate |
| 7 | Actions-minutes governance + E2E economics decision record (zero-step failure signature documented; dispatch-budget discipline; host-emulator-primary evidence path; CI emulator at controlled cadence) | Alex (with Murat) | Record landed; serves as Story 2.6 decision input |
| 8 | Legacy clutter disposition call (superseded TravelSync `docs/architecture/technology-stack.md` + `package.json.orig`) | Paige (decision: Stirling) | Founder ruling recorded; disposition executed |

## Team Agreements

- Fixtures are fictional by construction (RFC 6761 `.invalid`) — the F1 scar, never repeated.
- Every recorded deviation carries a dated founder-acceptance line, or it isn't a deviation.
- Never skip green: preconditions are named, loudly.
- Story records: one Completion Notes List, one File List — shape self-check at closure.
- Never prune dated exclusions ahead of their timestamp.
- Verified environment facts are a first-class kickoff section, every story (Story 1.2 pattern, now universal).

## Readiness Assessment

| Area | Verdict |
|---|---|
| Testing & Quality | GREEN — final step CHECK-ALL: PASS (9/9 gates, 33/33 tests, live probes re-verified); 5/5 traceability PASS |
| Deployment | N/A (tooling foundation; no production app surface) — release machinery self-proven via live DRY-RUN + typed-RELEASE dispatches |
| Stakeholder acceptance | FOUNDER-ACCEPTED — 3 deviations signed; DevOps gate PASSED 2026-08-14 |
| Technical health | CLEAN — zero open findings; severity trend fell across the epic |
| Unresolved blockers | 8 open action items — all owner-stamped; gate Epic 2 kickoff per Project Lead ruling (none is a build item) |

**Verdict: Epic 1 complete.** Epic 2 unblocks upon closure of the 8 action items above.

## Next Steps

1. Execute the 8 action items (owners as tabled).
2. Review these action items at the next standup; the Epic 2 retrospective grades their closure.
3. Begin Epic 2 planning (`create-story` for Story 2.1) only after the gate closes; `epic-2` flips to in-progress automatically on first story creation.

---

*Method note: this retrospective is structured self-review from the Epic 1 story records, review artifacts, traceability gates, and repo/GitHub state verified in-session at 2026-08-14. All agent positions are recorded from the artifacts cited above, not invented. — Amelia*
