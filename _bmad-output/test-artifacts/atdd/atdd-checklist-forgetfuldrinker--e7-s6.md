---
runScope: story
runKey: story-forgetfuldrinker--e7-s6
storyId: '7.6'
storyKey: !!str forgetfuldrinker--e7-s6
ticketRef: 7.6 @ _bmad-output/initiative-forgetfuldrinker/tickets/epic-protection-never-lose-the-record
storyFile: ''
atddChecklistPath: _bmad-output/test-artifacts/atdd/atdd-checklist-forgetfuldrinker--e7-s6.md
workflowStatus: completed
stepsCompleted: ['step-01-preflight-and-context', 'step-04-generate-tests', 'step-05-validate-and-complete']
lastStep: 'step-05-validate-and-complete'
lastSaved: '2026-09-23'
workflowType: 'testarch-atdd'
storyId_note: 'story-delta adapter run (run key story-7-6): the brief test-design/test-design-story-7-6.md is the binding generation spec; the interactive strategy/generation steps were resolved from its ATDD handoff + the dispatch assignment, not re-derived'
generatedTestFiles:
  - 'apps/mobile/src/data/backup-relative-date-announcement.test.ts (NEW; the co-located plain-Node suite beside backup-relative-date.ts — the assigned location)'
  - 'apps/mobile/src/strings/content.test.ts (EXTEND; CPIN-7.6a/b appended after the 7.4 block — every existing pin byte-green)'
  - 'apps/mobile/app/settings.render.test.tsx (EXTEND; the 7.6 describe appended + two mechanical import-line extensions — every existing describe byte-green)'
inputDocuments:
  - '_bmad-output/test-artifacts/test-design/test-design-story-7-6.md @ e0f14afbe77b4d6ed004101fa89d3ccaccb0eeb3b71897c905a1e9cf6911e7d1 (the binding generation brief; sha verified before execution and re-verified after the writes)'
  - '_bmad-output/implementation-artifacts/7-6-exhaustive-settings-page.md @ 6febae00cfa2372f5df0c4f458060ebee57c69c68227850859fbece813e772d9 (the story spec; Tasks 1–5 + Dev Notes consumed; Status ready-for-dev — byte-untouched)'
  - 'design-artifacts/C-UX-Scenarios/05-cole-protects-the-record/5.1-settings-data/5.1-settings-data.md (the frozen byte authorities L184–188/L202/L211/L233–234/L246–262/L290/L295) + Sketches/5.1-settings-data-ascii-v1.md L37/L43 (the ABOUT caps label + the feedback link — the copy-table-gap disposition)'
migratedFrom:
  path: _bmad-output/test-artifacts/atdd-checklist-7-6-exhaustive-settings-page.md
  storyId: '7.6'
  storyKey: 7-6-exhaustive-settings-page
  storyFile: _bmad-output/implementation-artifacts/7-6-exhaustive-settings-page.md
  atddChecklistPath: _bmad-output/test-artifacts/atdd-checklist-7-6-exhaustive-settings-page.md
resolvedSources:
- original: _bmad-output/test-artifacts/test-design/test-design-story-7-6.md @ e0f14afbe77b4d6ed004101fa89d3ccaccb0eeb3b71897c905a1e9cf6911e7d1 (the binding generation brief; sha verified before execution and re-verified after the writes)
  current: _bmad-output/test-artifacts/test-design/test-design-story-7-6.md
  status: resolved
- original: _bmad-output/implementation-artifacts/7-6-exhaustive-settings-page.md @ 6febae00cfa2372f5df0c4f458060ebee57c69c68227850859fbece813e772d9 (the story spec; Tasks 1–5 + Dev Notes consumed; Status ready-for-dev — byte-untouched)
  current: _bmad-output/initiative-forgetfuldrinker/tickets/epic-protection-never-lose-the-record/tickets/story-exhaustive-settings-page-plan.md
  status: resolved
- original: design-artifacts/C-UX-Scenarios/05-cole-protects-the-record/5.1-settings-data/5.1-settings-data.md (the frozen byte authorities L184–188/L202/L211/L233–234/L246–262/L290/L295) + Sketches/5.1-settings-data-ascii-v1.md L37/L43 (the ABOUT caps label + the feedback link — the copy-table-gap disposition)
  current: design-artifacts/C-UX-Scenarios/05-cole-protects-the-record/5.1-settings-data/5.1-settings-data.md
  status: resolved
---

# ATDD Checklist — Story 7.6: Exhaustive Settings Page (RED scaffolds; the story-delta adapter)

**Date:** 2026-09-23
**Author:** TEA ATDD leaf agent (Stirling's loop; story-delta adapter run)
**Primary Test Level:** L2 Jest/RNTL render (the dominant level — the assembled page) + L1b mobile Node (plain-Node pure composition beside `backup-relative-date.ts`)

---

**Task:** TEA ATDD red-phase scaffolds BEFORE DEV (the binding interleave contract, `test-design-story-7-6.md` §Interleave L46/L164 + story Task 1). **Worktree:** `/workspace/.worktrees/agent-7-6-exhaustive-settings-page-20260921` · **branch** `agent/7-6-exhaustive-settings-page-20260921` · **observed HEAD** `7fa286bcab2fce36ad5100192c2b2b04de4c8c31` (frozen; zero tracked production edits — all writes are test-side scaffolds + this checklist). **Binding inputs (sha256-verified at execution and re-verified after the writes):** brief `e0f14afb…` · story spec `6febae00…`. **Environment:** Linux 060-dev container, node v24.18.0, pnpm 11.15.0 (worktree dependencies materialized `--frozen-lockfile`; zero lockfile churn — `pnpm-lock.yaml` sha256 `0fafcb46…` byte-identical to the scaffold HEAD, sha-pinned by W46-15).

## Executed RED receipts (the standing record convention — never carried committed-but-never-executed)

| Family (the brief's binding handoff) | Planned cases | Files | Execution (wrapper) | Observed result |
|---|---|---|---|---|
| exact-inventory (the FR-49 census both directions; BINDING) | W46-1, W46-2, W46-3, W46-5 red + W46-4 green | EXTENDED `apps/mobile/app/settings.render.test.tsx` | `scripts/dev/test-unit.sh --render --filter=mobile` | **RED** — the censuses assert the POST-assembly inventory INCLUDING section 4; every red fails at the section-4 presence/link-census assertion (expected the frozen bytes / the ONE link-role control, received null / 0); W46-4 GREEN (the planted-liveness probe) |
| deliberate-absence (the EIGHT negatives; BINDING) | N46-1…N46-8 green-now | same file | same receipt | **GREEN-NOW** — the never-renders negative fences execute green over State A + State B (today's-shape absent; the E7-REG-001 fences), each matcher W46-4-proven live |
| announcement-format (the frozen-format utterance; BINDING) | N46-1-a…d red (Node pure) + W46-6…W46-10 red (render) | NEW `apps/mobile/src/data/backup-relative-date-announcement.test.ts` + the render extension | `scripts/dev/test-unit.sh --filter=mobile` + the render receipt | **RED** on both faces — the Node arms fail at the planned-module guard (the missing `composeBackupStatusAnnouncement` export); the render arms fail at the byte-level frozen-format pin (expected `/^Backed up\. Last backup .+, 12:00\. Folder: Backups$/`, received `"✓ Backed up. Last backup: Sunday, 12:00. Folder: Backups"` — the recorded delta's ✓ + colon, observed verbatim; the change-commit arm likewise at 15:30/NewBackups) |
| mailto: seam (the RN core Linking handoff; BINDING) | W46-11…W46-15 red | the render extension | the render receipt | **RED** — W46-11/12/13/14 fail at the planned link lookup (`Unable to find an element with role: link, name: Send feedback →`); W46-15 fails at the source census (`Linking` absent from the page source — expected the seam, received none) |
| frozen-copy (the About cells; BINDING) | W46-16…W46-18 red + CPIN-7.6a/b red | the render extension + EXTENDED `apps/mobile/src/strings/content.test.ts` | both receipts | **RED** — the render arms fail at the missing verbatim statement/structure; CPIN-7.6a fails with `the frozen cell "settingsAboutSectionLabel" must exist in the seeded table (expected byte-exact: "ABOUT")` (actual `'undefined'`, expected `'string'`); CPIN-7.6b fails with `the settings page must consume "settingsAboutSectionLabel" (expected the section-4 About arm, received none)` |
| literal-truth (the NFR-10 audit rides the census arms) | mapped through W46-1/2/5 + W46-15 (the claim→behavior→proving-row table is the story spec's §NFR-10 audit, consumed verbatim) | the render extension | the render receipt | **carried** — the audit's render-provable legs ride the census arms above; the audit artifact itself is the DEV/implementation record's shipping-gate obligation (recorded, never executed here) |
| preservation (E7-REG-001; green-executed fences) | R46-1…R46-4 + R46-6 green-executed | the EXISTING suites + the W46/N46 fences | both receipts | **GREEN-executed, never red receipts** — 634 render passes keep every existing describe byte-green (S2/C01/C02/W31/W41/W45 + the two sanctioned-import-line extensions only; `git diff` shows exactly two replaced import lines); 714 node passes keep the CPIN-7.1a/b + 7.3a/b + 7.4a/b pins, the 7.5 structure pins, and the R01 suite byte-green; W46-15's in-suite legs pin the zero-nag registry (exactly its three recorded entries, settings.tsx never named) and the zero-churn sha |

**The 32 planned cases:** 26 render arms (17 RED + 9 GREEN-NOW) + 4 Node-pure red arms + 2 CPIN red pins. Every planned-case ID is present in a named arm; the FIVE binding interleave families (exact-inventory, deliberate-absence, literal-truth, frozen-copy, announcement-format) all have their red side OBSERVED FAILING ≥1 time through the truncated wrappers.

**Authoritative totals (no vacuity/skip/zero-work; both lanes re-executed on the final formatted bytes):** Node lane `Spec Tests: 724 total, 714 passed, 10 failed` (mobile node task `tests 696 · pass 688 · fail 8`; the anchored `content.test.ts` task `tests 28 · pass 26 · fail 2`; stable ×2). Render lane `Test Suites: 1 failed, 36 passed, 37 total · Tests: 17 failed, 634 passed, 651 total` (stable ×3). Every failing leaf test is a 7.6-family arm or its recorded derived casualty (below); ZERO failing leaf tests outside the 7.6 families.

**Derived casualty (the recorded 7.4 class, expected):** `3.1-INT-011` fails because its guard subprocess runs `content.test.ts` and asserts a clean exit — the INTENTIONAL CPIN-7.6a/b reds make that child exit 1 until DEV lands the three About cells (7.5's checklist recorded the inverse: this class recurs exactly when `content.test.ts` carries intentional reds). Resolves at DEV Task 4; never a scaffold defect.

## RED-vs-GREEN-NOW classification (recorded truthfully, per the dispatch contract)

- **RED (23 arms):** W46-1, W46-2, W46-3, W46-5 (exact-inventory — post-assembly censuses incl. section 4) · W46-6, W46-7, W46-8, W46-9, W46-10 (announcement-format — the frozen-format pins fail against today's "✓ Backed up. Last backup: …" composition) · W46-11, W46-12, W46-13, W46-14 (mailto: seam — the missing-control lookup) · W46-15 (static census — no Linking seam wired) · W46-16, W46-17, W46-18 (About/verbatim/structure) · N46-1-a…d (Node pure — the planned-module guard) · CPIN-7.6a/b (the missing cells).
- **GREEN-NOW (9 render arms + the fences):** W46-4 (the planted matcher-liveness probe — a probe arm, never a red receipt) · N46-1…N46-8 (the EIGHT deliberate-absence never-renders negatives — today's-shape absent, the E7-REG-001 fences) · R46-1…R46-4/R46-6 (the byte-green freeze suites, byte pins, and census chains rerun green in both lanes).

## Recorded scaffold corrections (never silent)

1. **The binding brief reuses the ID `N46-1`** — Part (a-neg) N46-1 is "no account section" (render) and Part (b) N46-1 is the Node-lane pure composition. Resolution: Part (a-neg) keeps `N46-1…N46-8` (the render-lane deliberate-absence arms); Part (b)'s row carries the leg suffixes `N46-1-a…d` in the NEW Node suite (the row's four atomic assertions: compose / absent-malformed-never-composes / no-empty-segment / deterministic+fail-closed). Every test name carries "(Part b, Node pure)" so the collision is textually disambiguated.
2. **W46-2's State-B shape correction (this run):** the first scaffold pass asserted the `AUTOMATIC BACKUP` section label in State B — the LANDED 7.1/7.3 shape renders the status row + Change folder ONLY (the FR-45 no-restatement contract; verified against `settings.tsx` L1076–1092 mid-run). Corrected so the arm's RED is the section-4 absence, never a false State-B claim; all other assertions unchanged.
3. **W46-16's weight-400 pin relaxed to the house default:** the landed 400-weight styles omit `fontWeight` (the RN default IS 400 — e.g. `restorePanelBody`), so the pin asserts `(fontWeight ?? "400") === "400"`; the 500-weight quiet-affordance pin stays strict (`"500"` is the landed pattern). Prevents a false red after DEV lands the statement.
4. **W46-17's case-sensitivity probe ordering:** the probe mounts AFTER the page unmounts, so the post-DEV page's caps `ABOUT` node cannot double-count in `getAllByText` (the first pass would have failed post-assembly on a probe/page count collision).
5. **The planned conventions (documented in the scaffold headers; recorded DEV-correction latitude on names, never on bytes/behavior):** the planned pure composition module `apps/mobile/src/data/backup-relative-date-announcement.ts` (the assigned co-located suite's name pins it) with `composeBackupStatusAnnouncement(storedIso, nowIso, folderName, { titleWord, relativeTemplate, folderTemplate })` — the composed-format pieces are CALLER-OWNED bytes (the `backup-relative-date.ts` template-owner precedent), a null relative segment (the R01-5 class) nulls the WHOLE composition, a blank/absent folder name DROPS the folder segment (the join-filter discipline), malformed options raise `TypeError` fail-closed, and NO new `en.ts` announcement cell (NFR-9); the planned section-4 testID `settings-about-separator` (the page's own testID convention) carrying the `set-v-separator-2xl` shape (marginTop `space-2xl` + hairline border in `borderHairline`); the feedback control as a link-role Pressable (the 6.2 sparse-note precedent) with the visible label as accessible name, text-sm/500 typography, and the platform minimum touch target.
6. **The mailto: recipient stays UNBINDED by the scaffold** (the recorded obligation): W46-11 asserts the BOUNDED composition shape (`/^mailto:[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+$/`, no "?" extras, single token) — the recipient's own byte pin is the DEV verification artifact's (release/store-config data, never an `en.ts` cell; CPIN-7.6b pins that no cell carries `mailto:`).

## The DEV carry obligations (what turns the reds green — Tasks 2–4; never scaffold extensions)

- `apps/mobile/app/settings.tsx`: section 4 (the `set-v-separator-2xl` boundary + the ABOUT label + the privacy statement verbatim + the "Send feedback →" link-role control, present in EVERY state — the overlays replace sections 2–3 only), the `Linking.openURL` seam (one call site, the DEV-pinned recipient constant, fire-and-forget, the calm arm), and the status-row announcement recomposition (word-only title + the colon-free relative template through `composeBackupLastBackupLine` + the folder line, on the setup AND change-folder commits; the visible row byte-green).
- `apps/mobile/src/data/backup-relative-date-announcement.ts`: the planned pure composition (the documented contract above).
- `apps/mobile/src/strings/en.ts`: EXACTLY the THREE additive About cells (the CPIN-7.6a bytes).
- `apps/mobile/app/settings.render.test.tsx` (DEV's sanctioned re-pin, NOT this scaffold's): `OUT_OF_SCOPE_LABELS` → `["About"]` with the explicit 7.6 reason in the C01-7 anchor; the existing census sites (C01-7's map loop, W41-13 L1476-equivalent set-equality, W45-13 L2158-equivalent set-equality) re-pin with explicit 7.6 reasons in the same change — they stay byte-green at scaffold (this run proves them green against the unchanged set).
- The swap conventions: the render arms' About literals ride the frozen cells once they land (the 7.3/7.4/7.5 recorded swap precedent); W46-11's recipient shape assertion gains the DEV constant's byte pin.

## Scaffold mechanics (the 7.2/7.4/7.5 no-production-stub precedent; the dispatch hard rule)

- **Zero production code written:** NO `settings.tsx` edit, NO `en.ts` edit, NO `packages/domain`/`packages/ui-native` edit, NO package.json/pnpm-lock change, NO schema/migration change, NO byte-frozen-seam edit, NO workflow-file touch, NO zero-nag-registry edit, NO sprint-status/story-file touch (the Status field stays the story's). The planned-module guard shape carries the Node reds; the missing-control lookup carries the render reds (never an import crash, skip, or zero-work failure).
- The render extension preserves every existing describe byte-green: the diff is the 7.6 describe + the `OUT_OF_SCOPE_LABELS`-independent import lines (`node:crypto`/`node:fs`/`node:path` added; `Linking`/`StyleSheet` joined the react-native import; `colors`/`spacing`/`typeScale` joined the design-tokens import). No new jest.mock registrations (all seams are the existing mocks + runtime spies — the jest-hoist/@jest-globals-first rule is untouched).
- The byte-frozen seams stay byte-green from scaffold time: the CPIN-7.1a/b + 7.3a/b + 7.4a/b pins, the 7.5 structure pins, the R01 relative-date suite, the C01/C02/W31/W41/W45 census chains, the tombstone oracle, the locked seven-code ERR vocabulary (censused EXACT by CPIN-7.6b), the zero-nag registry, and `pnpm-lock.yaml` (the W46-15 sha pin).

## Checklist receipt (testarch checklist, story-delta adaptation)

| Item | Verdict | Note |
|---|---|---|
| Story markdown with clear ACs exists | pass | the hash-bound story spec `6febae00…` (Status ready-for-dev); AC1/AC2 + the interleave contract consumed verbatim via the brief |
| Binding inputs present and hash-verified | pass | brief `e0f14afb…` + story spec `6febae00…` verified before execution and re-verified after the writes; the page-spec/sketch byte authorities read at their pinned lines |
| Red scaffolds cover the binding interleave families | pass | exact-inventory (W46-1/2/3/5), deliberate-absence (N46-1…8 fences + W46-4 liveness), literal-truth (the audit's render legs ride the censuses), frozen-copy (W46-16…18 + CPIN-7.6a/b), announcement-format (N46-1-a…d + W46-6…10) — all red sides OBSERVED FAILING |
| Behavioral-RED mechanics (never import/skip/zero-work) | pass | the planned-module guard + the missing-control lookup + byte-level expected-vs-received pins; the six recorded corrections above are explicit, never silent |
| Consumed proven seams stay byte-green | pass | 634 render passes + 714 node passes = the pre-existing baselines unchanged (zero failing leaf tests outside the 7.6 families + the one recorded derived casualty) |
| Same-runtime singleton discipline | pass | the render arms reuse the established harness doubles (the fake-meta StoreRuntime holder, the armed picker/flow/exporter doubles); no new store seam; the Node arms are pure/store-free |
| No production code written | pass | zero tracked production edits; `settings.tsx`/`en.ts`/`packages/*`/`pnpm-lock.yaml`/`.github/workflows/`/`sprint-status.yaml`/the story file byte-untouched |
| Frozen-copy asserted, never edited | pass | CPIN-7.6a/b assert the THREE cells' byte-exact absence→(DEV)presence; the render arms assert the confirmed-source literal bytes; zero copy edits |
| State-transition coverage | n/a | `concurrency=false` per the story spec's readiness gate 6 — NO new state machine, NO new persistence, NO state-transition table REQUIRED (no new states/events/persisted effects/precedence/cancellation/retry/ownership; the T-Q spine and the 7.1–7.5 page machinery consumed, never re-derived) |
| Gates executed (green receipts) | partial-by-design | the full integration wrapper is the DEV lane's affected-scope rerun (the dispatch contract); the zero-nag registry + the network-ban consumption + the zero-churn fence ride W46-15's in-suite census legs (green) |
| Scope/permissions | pass | allowed writes only: the three test-side scaffolds + this checklist; NO device lane claimed (E7-R11 — the mailto: intent is render-provable at the Linking seam, never a device claim); no workflow registration |
| Evidence honesty | pass | no green/pass verdict claimed for 7.6; the reds bind before implementation; OS mail-app handoff presentation, native AT traversal, spoken output, and representative-ARM stay pending/no-claim |

## DOX pass

Nearest owner for every touched path is the root `AGENTS.md` (no child AGENTS.md exists under `apps/mobile/`, `apps/mobile/src/data/`, `apps/mobile/src/strings/`, or `_bmad-output/` — re-verified in this run). **Intentionally left unchanged:** the root contract's "Backup engine & one-time setup contract" section — the scaffolds instantiate the EXISTING interleave contract (recorded in the story spec + the brief) without changing any durable contract, boundary, seam ownership, or copy cell; the root gains the Story 7.6 bullet at the implementation step (the 7.1/7.2/7.3/7.4/7.5 scaffold precedent). The binding inputs (the brief, the story spec, the page spec, the sketch, epics.md, sprint-status.yaml) remain byte-for-byte untouched (hashes re-verified after the writes).
