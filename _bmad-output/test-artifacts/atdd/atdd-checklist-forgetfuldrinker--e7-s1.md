---
runScope: story
runKey: story-forgetfuldrinker--e7-s1
storyId: '7.1'
storyKey: !!str forgetfuldrinker--e7-s1
ticketRef: 7.1 @ _bmad-output/initiative-forgetfuldrinker/tickets/epic-protection-never-lose-the-record
storyFile: ''
atddChecklistPath: _bmad-output/test-artifacts/atdd/atdd-checklist-forgetfuldrinker--e7-s1.md
workflowStatus: completed
stepsCompleted: ['step-01-preflight-and-context', 'step-04-generate-tests', 'step-05-validate-and-complete']
lastStep: 'step-05-validate-and-complete'
lastSaved: '2026-09-20'
workflowType: 'testarch-atdd'
storyId_note: 'story-delta adapter run (run key story-7-1): the brief test-design-story-7-1.md is the binding generation spec; the interactive strategy/generation steps were resolved from its ATDD handoff + the dispatch assignment, not re-derived'
generatedTestFiles:
  - 'apps/mobile/src/services/backup/round-trip.test.ts'
  - 'apps/mobile/src/services/backup/setup-decisions.test.ts'
  - 'apps/mobile/src/services/backup/atomicity.test.ts'
  - 'apps/mobile/src/services/backup/queue.test.ts'
  - 'apps/mobile/app/settings.render.test.tsx (EXTEND; existing S2-drillin chrome describe preserved byte-green)'
inputDocuments:
  - '_bmad-output/test-artifacts/test-design-story-7-1.md @ 3afa1c76f0fdbb103c89b3ebec7dc0731d2a25ace8bad4867e56115e0b7f7f21 (the binding brief; sha re-verified at receipt time)'
  - '_bmad-output/implementation-artifacts/7-1-backup-engine-one-time-setup.md @ 36c427427b777ab5fad59c02ed9cbb0dcb110947cd9a8ac6ac4a5f9ac534a94b (the story spec incl. the COMMITTED T-Q1…T-Q7 table)'
  - 'design-artifacts/C-UX-Scenarios/05-cole-protects-the-record/5.1-settings-data/5.1-settings-data.md (frozen copy bytes L250–262, re-verified against the render literals)'
migratedFrom:
  path: _bmad-output/test-artifacts/atdd-checklist-7-1-backup-engine-one-time-setup.md
  storyId: '7.1'
  storyKey: 7-1-backup-engine-one-time-setup
  storyFile: _bmad-output/implementation-artifacts/7-1-backup-engine-one-time-setup.md
  atddChecklistPath: _bmad-output/test-artifacts/atdd-checklist-7-1-backup-engine-one-time-setup.md
resolvedSources:
- original: _bmad-output/test-artifacts/test-design-story-7-1.md @ 3afa1c76f0fdbb103c89b3ebec7dc0731d2a25ace8bad4867e56115e0b7f7f21 (the binding brief; sha re-verified at receipt time)
  current: _bmad-output/test-artifacts/test-design/test-design-story-7-1.md
  status: resolved
- original: _bmad-output/implementation-artifacts/7-1-backup-engine-one-time-setup.md @ 36c427427b777ab5fad59c02ed9cbb0dcb110947cd9a8ac6ac4a5f9ac534a94b (the story spec incl. the COMMITTED T-Q1…T-Q7 table)
  current: _bmad-output/initiative-forgetfuldrinker/tickets/epic-protection-never-lose-the-record/tickets/story-backup-engine-one-time-setup-plan.md
  status: resolved
- original: design-artifacts/C-UX-Scenarios/05-cole-protects-the-record/5.1-settings-data/5.1-settings-data.md (frozen copy bytes L250–262, re-verified against the render literals)
  current: design-artifacts/C-UX-Scenarios/05-cole-protects-the-record/5.1-settings-data/5.1-settings-data.md
  status: resolved
---

# ATDD Checklist — Story 7.1: Backup Engine & One-Time Setup (RED scaffolds)

**Date:** 2026-09-20
**Author:** TEA ATDD leaf agent (Stirling's loop; story-delta adapter)
**Primary Test Level:** L2 Jest/RNTL render + L1b mobile Node (plain-Node over injected ports; real-fs temp-folder fixtures)

---

## Story Summary

**As a** user, **I want** to point the app at a folder once and have it prove the arrangement works before I rely on it, **so that** protection starts verified, not assumed.

Story 7.1 owns the ONE mechanism family — the backup engine (`apps/mobile/src/services/backup`: serializer, serialized snapshot-writer queue, round-trip proof, setup decisions), the read/bookkeeping seams, the State A→B body inside `settings.tsx` section 2, and the platform binding — with setup as a PROOF, not a promise (persisted permission → test-file round-trip → first full snapshot immediately → State B real timestamp).

## Acceptance criteria covered by THIS scaffold task

1. Setup proof chain + State A→B + failure/cancel arms (AC clause map (a)–(f) of the brief) — scaffolded below.
2. Snapshot atomicity (temp + rename; interruption test; AC clause (g)) — scaffolded below.
3. Out-of-scope boundary (AC clause (h)) — the C01-7 section-boundary negatives.

The brief's full 58-case inventory is the floor, never the ceiling: THIS task's dispatch floor is the five scaffold families below; S01-1/S01-6, TQ1/TQ2/TQ4–TQ7, V01, CPIN-7.1a/b, R01, I01, and ST1 ride the DEV leaf's pre-DEV phase with their RED reasons carried from scaffold time.

## Executed RED receipts (freeze-receipt rule satisfied — every family executed ≥1 time, observed FAILING)

| # | Family (binding) | Wrapper run (exact command) | Result | Authoritative totals |
|---|---|---|---|---|
| R1 | round-trip proof (U01-1…6) + permission-persistence (S01-3/S01-4) + failure/cancel (S01-2/S01-5) + atomicity/interruption (A01-1…5, TQ3-1) | `scripts/dev/test-unit.sh --filter=mobile` | red-as-planned, exit 1 | `Spec Tests: 496 total, 480 passed, 16 failed` (all 16 = the planned Node REDs; zero collateral) |
| R2 | State A→B surface (C01-1…4/7/8) + permission-persistence (C02-1/2/3) + failure/cancel (C01-5/C01-6) | `scripts/dev/test-unit.sh --render --filter=mobile` | red-as-planned, exit 1 | `Test Suites: 1 failed, 33 passed, 34 total`; `Tests: 11 failed, 562 passed, 573 total` (all 11 = the planned render REDs; the preserved chrome describe green) |

- Both runs executed at worktree HEAD `cb6fe2dccbdf9a135e6fadf338dbd17c802ba30b` with the scaffolds uncommitted; the commit carries identical bytes. Environment: node v24.18.0, pnpm 11.15.0, turbo 2.10.12, Linux devcontainer `forgetfuldrinker-dev`.
- Per-run digests (failing names, expected-vs-received lines, trace tail, counters): `_bmad-output/test-artifacts/atdd-red-evidence-7-1/node-red.md` + `render-red.md` (raw `*.log` outputs gitignored on disk beside them).
- RED mechanics: green-field behavioral-RED — the stub modules in `apps/mobile/src/services/backup/` (`ports.ts`, `round-trip.ts`, `setup-decisions.ts`, `atomicity.ts`, `queue.ts`, `platform.ts`) throw the deliberate fail-closed `NOT-IMPLEMENTED (Story 7.1 ATDD scaffold)` marker on every planned-seam invocation; the render REDs are behavioral against the landed placeholder body. Import/compile/skip/zero-work failures: none.

## Scaffold corrections (recorded, never silent)

1. **Render harness mock hygiene** — the first render pass used `jest.resetAllMocks()` in the file-level `beforeEach`, which wiped the preset-owned safe-area mock implementations and crashed all 12 suite tests (`TypeError: … reading 'top'` at `drill-in-header.tsx:46`) — an environment-crash RED, never acceptable. Corrected to `jest.clearAllMocks()` (the 5.5 harness precedent) BEFORE the receipt run.
2. **Guard-rail notes carried in the scaffolds** — the render mocks are registered at the SAME specifiers the DEV page will consume (valid at scaffold time because the stub modules exist — the 6.1 recorded precedent); the frozen copy is asserted as page-spec 5.1 literal bytes with the DEV-phase swap-to-cells correction pre-recorded; the render C02 arms ride the existing `StoreRuntime.meta` holder (the real migrated-SQLite arm is 7.1-I01's lane).

## Boundaries honored

- DO NOT touch list respected: zero edits to `en.ts`/`content.test.ts`, `settings.tsx`, schema/migrations, sprint-status, planning artifacts, other epics' artifacts, workflow files, RQ-4.1 machinery, `packages/domain|validation|ui-native`.
- No device lane: SAF picker presentation, persisted-permission relaunch survival, bookmark behavior, native AT, spoken output, representative-ARM stay pending/no-claim (E7-R11) — engine-over-port and host-filesystem evidence is never relabelled as device evidence.
- Zero telemetry / zero-nag: the render arms pin the zero-announcement/zero-write silence contracts; nothing is registered with the zero-nag gate.

## DOX pass

Root `AGENTS.md` is the nearest owning contract for every touched path (no child AGENTS.md exists under `apps/`/`apps/mobile/` — verified along the chain). No doc update is required: the scaffolds instantiate the root contract's existing interleave/ATDD/truncated-wrapper/tombstone rules (the 3.8 `draft-payload.ts` stub precedent is cited in each stub header), and `apps/mobile/src/services/backup/` holds only marked-transient RED stubs to be REPLACED at DEV — the engine's durable child-DOX authorship belongs to the DEV leaf's DOX pass when the production modules land. No stale or contradictory text introduced; root `AGENTS.md` untouched.

## Evidence honesty

This checklist makes NO PASS/CONCERNS/FAIL claim about the story: the RED observations above are the planned pre-DEV state, not acceptance verdicts. A committed scaffold counts as a freeze receipt only because each family executed ≥1 time through the truncated wrappers and was observed FAILING with positive authoritative totals. The story orchestrator owns acceptance and progression.
