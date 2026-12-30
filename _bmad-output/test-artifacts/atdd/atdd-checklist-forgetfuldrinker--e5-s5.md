---
runScope: story
runKey: story-forgetfuldrinker--e5-s5
storyId: '5.5'
storyKey: !!str forgetfuldrinker--e5-s5
ticketRef: 5.5 @ _bmad-output/initiative-forgetfuldrinker/tickets/epic-palate-proof-of-what-i-love
storyFile: ''
atddChecklistPath: _bmad-output/test-artifacts/atdd/atdd-checklist-forgetfuldrinker--e5-s5.md
stepsCompleted: ['step-01-preflight-and-context', 'step-04-generate-tests']
lastStep: 'step-04-generate-tests'
lastSaved: '2026-09-19'
workflowType: 'testarch-atdd'
generatedTestFiles:
  - 'apps/mobile/src/data/milestone-suggestion.atdd.test.ts'
  - 'apps/mobile/src/data/milestone-suggestion-sqlite.atdd.test.ts'
  - 'apps/mobile/app/(tabs)/palate.render.test.tsx'
  - 'apps/mobile/src/strings/content.test.ts'
  - 'scripts/gates/check-zero-nag-prompts.sh'
  - 'scripts/gates/lib/check-zero-nag-prompts.mjs'
inputDocuments:
  - '_bmad-output/implementation-artifacts/5-5-one-time-milestone-suggestion.md'
  - '_bmad-output/test-artifacts/test-design/test-design-story-5-5-one-time-milestone-suggestion.md'
  - '_bmad-output/test-artifacts/test-design-epic-5.md'
  - 'AGENTS.md'
migratedFrom:
  path: _bmad-output/test-artifacts/atdd-checklist-5-5-one-time-milestone-suggestion.md
  storyId: '5.5'
  storyKey: 5-5-one-time-milestone-suggestion
  storyFile: _bmad-output/implementation-artifacts/5-5-one-time-milestone-suggestion.md
  atddChecklistPath: _bmad-output/test-artifacts/atdd-checklist-5-5-one-time-milestone-suggestion.md
resolvedSources:
- original: _bmad-output/implementation-artifacts/5-5-one-time-milestone-suggestion.md
  current: _bmad-output/initiative-forgetfuldrinker/tickets/epic-palate-proof-of-what-i-love/tickets/story-one-time-milestone-suggestion-plan.md
  status: resolved
- original: _bmad-output/test-artifacts/test-design/test-design-story-5-5-one-time-milestone-suggestion.md
  current: _bmad-output/test-artifacts/test-design/test-design-story-5-5-one-time-milestone-suggestion.md
  status: resolved
- original: _bmad-output/test-artifacts/test-design-epic-5.md
  current: _bmad-output/test-artifacts/test-design-epic-5.md
  status: resolved
- original: AGENTS.md
  current: AGENTS.md
  status: resolved
---

# ATDD Checklist — Story 5.5: One-Time Milestone Suggestion (RED phase)

**Date:** 2026-09-19 · **Author:** TEA ATDD leaf (Project 015, request epic5-loop, phase atdd; frozen route `synthetic/hf:zai-org/GLM-5.3-Flash`) · **Primary levels:** L1 plain-Node decision core + L1b real migrated SQLite + L2 Jest/RNTL render + L3 static gate (project wrappers only)
**Story-delta adapter:** discovery, status-file writes, and human checkpoints waived (parent packet); bounded inputs = story spec (`Status: ready-for-dev`, sha `01004d6d…`) + story test brief (sha `7a313a84…`, 30 planned cases) + Epic 5 strategy (sha `82de176f…`, byte-untouched).
**Worktree:** `agent/5-5-one-time-milestone-suggestion-20260919` at `2cfc5902dae8d137dafb182c2077a3de7548753c` (verified == expected HEAD before writing; clean before scaffolds). Environment: node v24.18.0, pnpm 11.15.0, turbo 2.10.12, Linux devcontainer.

## Story Summary

Exactly one gentle nudge, exactly once, at the one moment it matters: on first reaching Full View the Palate page shows the frozen headline "Your palate is taking shape — protect it" + CTA [Set up automatic backups]; dismissal persists as the record-owned `meta` flag `milestone_backup_suggestion_dismissed`="1" (travels in backup snapshots — never re-fires after restore); the device-local suppression key `backup_auto_configured`="1" wins ENTIRELY (precedence suppression > dismissal > eligibility); the CTA pushes `/settings` EXACTLY (the push is NOT a dismissal); a new zero-nag gate proves this is the sole proactive prompt in the product. No schema migration; zero `packages/domain`/`packages/ui-native` edits; the 5.1–5.4 body stays byte-green. Out of scope: the E7 backup setup flow.

## Acceptance Criteria (verbatim, 3/3 clauses mapped)

- **Given** a catalog reaching Full View (10+) for the first time **When** the Palate page renders **Then** the suggestion "Your palate is taking shape — protect it" + [Set up automatic backups] appears exactly once, dismissal persists as a record-owned flag in `meta` that travels in backup snapshots (founder-ruled 2026-08-05), so it never re-fires after a restore, and the suggestion is suppressed entirely when automatic backup is already configured **And** the deep link routes to the Settings route **And** a zero-nag gate test proves this prompt is the only proactive prompt in the product (no rating prompts, badges, or nudges anywhere).

## State-transition table (approved prerequisite — present in the story spec)

The story's approved 11-row table (S0 unsuggested / S1 suggested-dismissed; precedence suppression > dismissal > eligibility; rows 1–11 incl. read-failure row 7, write-failure row 10, stale-epoch row 11) was read and mapped 11/11 to planned cases (brief §State-transition coverage) before any scaffold was written. Persistence arm REQUIRED (real migrated SQLite, same runtime).

## Scaffold Inventory (five families; every family executed at least once with observed FAIL)

| # | Family | Planned ids | Lane / wrapper | Scaffold home |
|---|---|---|---|---|
| R1 | Show-once decision core (eligibility, precedence, exactly-once write, fail-closed, purity) | 5.5-UNIT-001 U01-1…5 | Node `--filter=mobile` | `apps/mobile/src/data/milestone-suggestion.atdd.test.ts` (NEW) |
| R2 | Persisted one-time flag + suppression over real migrated SQLite (read-after-write, re-open, restore travel BOTH directions, suppression-wins, read-failure, write-failure, double-dismiss) | 5.5-UNIT-002 U02-1…8 | Node `--filter=mobile` | `apps/mobile/src/data/milestone-suggestion-sqlite.atdd.test.ts` (NEW) |
| R3 | Full-arm banner, frozen copy, deep link, one-time render semantics, epoch discipline | 5.5-COMP-001 C01-1…7 | Render `--render --filter=mobile` | `apps/mobile/app/(tabs)/palate.render.test.tsx` (EXTEND; 5.1–5.4 pins byte-untouched) |
| R4 | Frozen-copy pins (two additive cells; consumed failure-arm cells untouched) | CPIN-1/CPIN-2 | Node `--filter=mobile` | `apps/mobile/src/strings/content.test.ts` (EXTEND) |
| R5 | Zero-nag gate (selftest, planted arms, main scan) | 5.5-COMP-002 GATE-1…3 | Direct gate entry (`bash scripts/gates/check-zero-nag-prompts.sh …`) | `scripts/gates/check-zero-nag-prompts.sh` + `scripts/gates/lib/check-zero-nag-prompts.mjs` (NEW) |

## Locked contract surface (what DEV Tasks 2/5/6 must implement)

- **`apps/mobile/src/data/milestone-suggestion.ts`** (U01/U02 oracles): `MILESTONE_DISMISSAL_META_KEY = "milestone_backup_suggestion_dismissed"`, `BACKUP_SUPPRESSION_META_KEY = "backup_auto_configured"`, sentinel `"1"`; `decideMilestoneSuggestion({ readOk, palateState, dismissedValue, suppressedValue })` → `"show" | "hidden-dismissed" | "hidden-suppressed" | "hidden-not-full" | "unavailable"` — precedence suppression > dismissal > eligibility (Full View + read success); ONLY the exact `"1"` counts (a stray `"0"`/non-string value is not-set — never fabricates; the U01 implementation-time lock is anchored to the story's pinned reading); `readOk=false` or unknown/non-string `palateState` → `"unavailable"` (never show, never throw); valid non-Full five-state ids → `"hidden-not-full"`. `readMilestoneGate(meta)` reads BOTH keys through `MetaStore.get`, mapping any rejection to `{ ok: false }` (row 7: never invents, never shows). `recordMilestoneDismissed(meta)` writes the pinned marker exactly once via the meta upsert seam (NEVER the FIFO `writeQueue`); a present marker is never re-written (`first-open.ts` precedent); rejections propagate (retry only user-initiated, NFR-2). Purity: type-only `import type { MetaStore }`, no RN/router/copy-table imports.
- **Render seam** (C01): the page consumes the gate per epoch inside `runRecompute`; the harness rides ONLY the EXISTING `StoreRuntime.meta` holder (`runtime-access.setStoreRuntime`) — no not-yet-existing module imported or pre-registered (5.1/5.4 precedent). Banner pins: host control = button role carrying the frozen headline as accessible name (merged-element house rule, the dismiss affordance); CTA = own button with the frozen label at `platformConstants.tapTarget`; NO announcement on render.
- **Gate CLI** (GATE-1…3): `check-zero-nag-prompts.sh [REPO_ROOT]` main scan — registry = 3 entries (1 sanctioned prompt binding `milestoneSuggestion(Headline|CtaLabel)` in `(tabs)/palate.tsx`; 2 declared NON-PROMPTS binding `Alert.alert` in `log/new.tsx` + `entry/[id]/edit.tsx` with their user-initiated justification); detector classes in-app-review-rating-api / push-notification-scheduling / badge-counter / delayed-prompt-timer / os-alert; solicitation copy judged by Unicode letter-TOKEN semantics over the strings table + JSX text + user-facing prop/brace channels; required counters files>0, registry=3, sanctioned=1, unexplained=0; fail-closed on missing/unbound registry surfaces, unregistered shapes, and zero-file scans. `--selftest` prints `checked=8`; `--plant review|badge|timer|copy|drop-sanctioned` each FAIL non-zero with the named VIOLATION. Auto-glob compatible; NO workflow registration.

## Red-Phase Execution Evidence (a committed scaffold never executed is NOT a freeze receipt)

### Run 1 — R1+R2+R4 (Node lane) — 2026-09-19

- **Wrapper:** `scripts/dev/test-unit.sh --filter=mobile` (Turbo `node --test` via `mobile#test`), worktree HEAD `2cfc5902` + scaffolds uncommitted (identical bytes committed).
- **Authoritative totals (positive execution):** `Spec Tests: 452 total, 433 passed, 19 failed`; mobile reporter `tests 440 / suites 43 / pass 423 / fail 17`; second anchored reporter `tests 12 / pass 10 / fail 2`; Turbo `Tasks: 0 successful, 1 total` (fail-fast RED); skipped 0.
- **Behavioral REDs (15 named AssertionErrors — zero import/compile/skip/zero-work failures):**
  1. `U01-1`…`U01-5` — "5.5-U01-n RED: the one-time milestone-suggestion decision module is not implemented".
  2. `U02-1`…`U02-8` — "5.5-U02-n RED: the milestone-suggestion module (and its persistence seam consumption) is not implemented" (the caught-dynamic-import loader names each case; 4.2/5.4 loader precedent — never a suite-load failure).
  3. `CPIN-1` — `0 !== 1`: the frozen cell "Your palate is taking shape — protect it" is absent from the seeded table (the two frozen cells do not exist yet).
  4. `CPIN-2` — `0 !== 1`: the suggestion cell is not a distinct single addition (same missing-cell red).
- **Sanctioned collateral (recorded, 5.2-precedented):** `3.1-INT-011` (+ its parent suite marker) fails because REGRESSION_GUARDS spawns `apps/mobile/src/strings/content.test.ts` standalone and asserts a clean exit — mechanical consequence of RED scaffolds living in a guard-listed file; resolves at implementation when the cells land (5.2 story Debug-Log note: "the 3.1 collateral resolved with them"). Not a scaffold defect; nothing weakened.
- **Protective greens (recorded, never faked into REDs):** all pre-existing mobile node suites stayed green (423 passing incl. meta/schema/migrations/palate-read/palate-states/palate-evidence/5.4 claim-intent suites).
- **Per-test assertion proof (diagnostic probe, supplementary):** `node --test --test-reporter=spec` over exactly the two new suite files → 13/13 named AssertionErrors, exit 1 (non-zero IS the red).

### Run 2 — R3 (Render lane) — 2026-09-19

- **Wrapper:** `scripts/dev/test-unit.sh --render --filter=mobile` (Turbo Jest/RNTL via `mobile#test:render`), same HEAD + uncommitted scaffolds.
- **Authoritative totals (positive execution):** `Test Suites: 1 failed, 33 passed, 34 total; Tests: 4 failed, 481 passed, 485 total`; Turbo `Tasks: 0 successful, 1 total` (fail-fast RED).
- **Behavioral REDs (4, each a clean expected-vs-received assertion):**
  1. `C01-1` — banner absent: `queryAllByText(HEADLINE)` expected length 1, received 0.
  2. `C01-3` — deep-link CTA absent: same `toHaveLength(1)` → 0 red (the push probe rides the existing `__control` router double).
  3. `C01-6` — epoch gate consumption absent: meta reads expected `arrayContaining(["milestone_backup_suggestion_dismissed","backup_auto_configured"])`, received `[]` (zero meta reads through the observed `StoreRuntime.meta` seam).
  4. `C01-7` — dismiss host absent: `toHaveLength(1)` → 0 red.
- **Planned passing negatives (4, with planted probes proving the matchers are not vacuously null — 5.4 precedent):** the planted-probe arm (the same matcher finds the planted headline), `C01-2` suppression render, `C01-4` non-Full absence census (Zero/Near-empty/Emerging/derive-failed/read-failed), `C01-5` read-failure arm (the frozen `errorStoreRead` pair renders unchanged; Try again = one user-initiated re-read).
- **All 33 pre-existing render suites stayed green** (5.1–5.4 pins byte-untouched; the only file edits are the appended 5.5 describe + `AccessibilityInfo`/`Text` added to the existing react-native import).

### Run 3 — R5 (Gate lane) — 2026-09-19

- **Entrypoint:** `bash scripts/gates/check-zero-nag-prompts.sh …` (direct gate entries; the integration glob stays DEV-loop business).
- **`--selftest` (GATE-1): PASS, `checked=8`** — detector-class positives, letter-token copy negatives (+positive), code negatives, missing-sanctioned-surface fail-closed, declared NON-PROMPT honored (clean root: honored=2/sanctioned=1/non-prompts=2, zero violations), test-file exclusion (.test. + `__mocks__` never scanned), vacuity (zero-file scan fails), ambiguity fail-closed (unregistered `profile.tsx` named), counter positivity.
- **`--plant` arms (GATE-2): every arm exit 1 with its named VIOLATION (the red demonstration):** `review` → settings.tsx in-app-review-rating-api ("StoreReview"); `badge` → (tabs)/catalog.tsx badge-counter ("setBadgeCount"); `timer` → entry/[id].tsx delayed-prompt-timer ("promptAfterDelay"); `copy` → en.ts solicitation cell "plantedNag" (tokens: enjoying, rate); `drop-sanctioned` → the sanctioned-prompt registry entry no longer binds (fail-closed). No arm ever flagged the sanctioned milestone surface (drop-sanctioned's offender IS the removed surface, by design).
- **Main scan (GATE-3): exit 1 — the gate's own RED, exactly the designed one:** `scanned 64 source files, 130 copy-table cells, 2 JSX text nodes …; registry 3 entries (sanctioned prompts 0, declared non-prompts 2, honored hits 2, unexplained hits 0)` + `VIOLATION: … the registry sanctioned-prompt "apps/mobile/app/(tabs)/palate.tsx" no longer binds the frozen milestone suggestion copy usage — the whitelist drifted (fail-closed)`. Zero false positives across the real corpus (unexplained hits 0; the only os-alert hits are the two declared NON-PROMPTS, honored).

## Cheap checks (post-scaffold)

- `biome check` on the five touched linted files: 0 errors (12→10 warnings; the remaining are the pre-existing render `noNonNullAssertion` set plus the three new `resolvers[n]!` uses riding the byte-identical 5.2 auto-02 house idiom).
- GATE-4 sibling gates stay GREEN and UNTOUCHED: `check-externalized-strings.sh` PASS (65 files), `check-palate-copy-thresholds.sh` PASS (130 cells), `check-palate-derivation-performance.sh` PASS (512/512 census, slowest 1.176 ms).

## DOX pass observation

Root `AGENTS.md` is the nearest owner for every changed path (`scripts/gates/AGENTS.md` governs the new gate's shape and was read before writing; no child AGENTS.md exists under `apps/mobile/`, `apps/mobile/src/strings/`, or `_bmad-output/`). Left UNCHANGED at this phase: the pass adds test-only RED scaffolds and a new gate whose per-gate root-DOX contract clause is story Task 4/6's implementation-time obligation (the gate itself exists and is exercised here; the root clause lands with DEV). Zero production source files touched (`palate.tsx`, `en.ts`, `schema.ts`, `meta.ts`, `packages/*` all byte-identical). The Epic 5 strategy, its progress checkpoint, and the story test brief remain byte-for-byte untouched (hashes in the brief frontmatter verified before this write).

## Notes

- Coverage at the planned-test level: 3/3 AC clauses + all ten brief boundary cases; 11/11 state-transition rows mapped. Exclusions honored: no device/browser lane, no smoke execution, no native/AT/spoken/ARM claims, no workflow files, sprint-status.yaml and the story Status field untouched.
- Evidence honesty: this checklist makes no PASS claim for the story; the REDs above are the interleave contract's deliverable. The zero-nag main scan stays RED until DEV Task 5/6 lands the sanctioned surface; the gate selftest is green as its own harness contract and the plant arms' non-zero exits are the detector-teeth proof (scripts/gates/AGENTS.md convention).
- Evidence digests (digest-on-red convention) live outside the repository at `/workspace/.git/implementation-loop-015/evidence/story-5-5-atdd-{node-mobile,render-mobile,node-probe,render-probe}.log`.
