---
mode: story-delta
runScope: story-delta
story: 5.5
storyKey: 5-5-one-time-milestone-suggestion
runKey: story-5-5-one-time-milestone-suggestion
status: design-complete
workflowStatus: completed
sourceHead: a22d4e92c3e799954e47f7b93ec959a0fad2a39f
storySpec: _bmad-output/implementation-artifacts/5-5-one-time-milestone-suggestion.md
storySpecSha256: 01004d6d3a38c431de39ba22d52a598eb11c0677e30113db18c08f9669f87704
epicStrategy: _bmad-output/test-artifacts/test-design-epic-5.md
epicStrategySourceHead: 1383a28958c6bcdb1a0b50fe4532f6d4636c0b91
epicStrategySha256: 82de176f27d033050c76c1168ae8c4d4dacda7cc7771487375b69a13e4782b47
specialistTags: [accessibility, migration-data, security-privacy]
acceptanceTestCount: 4
acceptanceInventory: [5.5-UNIT-001, 5.5-UNIT-002, 5.5-COMP-001, 5.5-COMP-002]
---
# Story 5.5 Test Brief — One-Time Milestone Suggestion

Inputs are the Story 5.5 specification (`Status: ready-for-dev`, frozen at worktree HEAD `a22d4e92`, sha256-pinned above) and the Epic 5 strategy bound by the hashes above (its frontmatter `sourceHead 1383a289…`; byte-identical to the hash the 5.1–5.4 briefs bound — the strategy is unchanged since 5.1). This delta elaborates the strategy's `5.5-UNIT-001` (L135), `5.5-UNIT-002` (L136), `5.5-COMP-001` (L137), `5.5-COMP-002` (L138), plus Cross-Story Coverage Contracts 1–8, without weakening any of them. Every case below is **PLANNED**: this brief makes no implementation, execution, NFR, or release verdict. `test-design-epic-5.md`, its progress checkpoint (`test-design-progress-epic-5.md`), and all sibling test-design artifacts remain byte-for-byte untouched (hash verified before and after this write).

Story 5.5 owns exactly one proactive prompt: on first reaching Full View the Palate page shows the frozen headline "Your palate is taking shape — protect it" + CTA [Set up automatic backups] exactly once, dismissal persists as the record-owned `meta` flag `milestone_backup_suggestion_dismissed`="1" (travels in backup snapshots; never re-fires after restore), suppression key `backup_auto_configured`="1" (device-local; absent = not configured; E7 owns its write — 5.5 reads only) wins ENTIRELY, precedence suppression > dismissal > eligibility, the CTA pushes `/settings` exactly (push is NOT a dismissal), and a new zero-nag gate proves this is the sole proactive prompt. No schema migration (`meta` exists since 2.3; `META_SEED_ROWS` stays `[]`); the meta seam is a direct upsert, NOT the FIFO `writeQueue`. Zero `packages/domain`/`packages/ui-native` edits; `palate-read.ts`/`palate-states.ts`/`palate-evidence.ts` and the 5.2/5.3/5.4 body stay byte-green. Out of scope: the E7 backup setup flow (cross-epic note — the link targets the EXISTING Settings route from 2.4).

## Singleton / persistence-arm determination (explicit)

**Persistence arm IS required (`persistenceArmRequired: yes` — same-runtime, real migrated SQLite).** The story persists a record-owned flag in `meta`, so component-simulation-only evidence is unlawful: dismissal, re-open suppression, restore travel, suppression precedence, read-failure and write-failure arms are proven against real migrated `node:sqlite` through the mobile Node wrapper (`scripts/dev/test-unit.sh --filter=mobile`), pattern `meta.test.ts` + `draft-sqlite.atdd.test.ts` + the 5.2 production-projection/real-migrated-SQLite precedent. No `DraftRuntime` coupling (the draft singleton is the capture flow's row — untouched; 5.4's consume-once envelope is the OPPOSITE persistence class, not a precedent). No schema/migration/index change; consumer keys are runtime-created. The suite shape is pinned below (L1b). Snapshot COMPOSITION is 7.2's obligation — 5.5 proves persisted-row semantics only (restore-shaped meta state), already pinned in `schema.ts`'s ownership-split comment (Task 4 pins both key names additively).

## Frozen AC text (preserved verbatim — no AC dropped, no AC rewritten)

- **Given** a catalog reaching Full View (10+) for the first time
- **When** the Palate page renders
- **Then** the suggestion "Your palate is taking shape — protect it" + [Set up automatic backups] appears exactly once, dismissal persists as a record-owned flag in `meta` that travels in backup snapshots (founder-ruled 2026-08-05), so it never re-fires after a restore, and the suggestion is suppressed entirely when automatic backup is already configured
- **And** the deep link routes to the Settings route (which exists from 2.4; the backup control itself lands in E7 — recorded cross-epic note, not a blocked dependency)
- **And** a zero-nag gate test proves this prompt is the only proactive prompt in the product (no rating prompts, badges, or nudges anywhere)

**Out of scope:** the backup setup flow the link points at (E7).

Pinned decisions consumed (not re-derived): two keys, two ownership classes (record-owned dismissal vs device-local suppression; values pinned `"1"`, TD-9 sentinel precedent); precedence suppression > dismissal > eligibility; no schema migration; the deep link routes to the EXISTING `/settings` (the epics header's "→ deep link to 4.7" phrasing is citation-row prose, not the AC); exactly-once honesty — a meta READ failure never invents a dismissal and never shows the suggestion (the `errorStoreRead` arm owns the surface), a dismissal WRITE failure leaves the flag absent and the suggestion stays visible (retry only via further user action, no auto-retry).

## Acceptance criteria to planned tests

AC-clause coverage is 3/3 (100%): AC Then decomposes into four clauses (show exactly once on first Full View render; dismissal persists record-owned and travels; never re-fires after restore; suppressed entirely when configured). Wrapper lanes: mobile Node wrapper `scripts/dev/test-unit.sh --filter=mobile` (decision module + real migrated SQLite persistence arms — the mandatory same-runtime lane), mobile render wrapper `scripts/dev/test-unit.sh --render --filter=mobile` (Full-arm banner, absence census, suppression render, deep-link probe, focus re-read, epoch stale), static gates via `scripts/dev/test-integration.sh` (auto-glob). No device/browser lane in this story (story contract overrides the strategy's generic smoke row — recorded in Exclusions).

| AC clause | Planned tests | Wrapper lane | Proving assertion pinned |
|---|---|---|---|
| AC Then (a) — appears exactly once on first Full View render | 5.5-UNIT-001 (U01-1) + 5.5-COMP-001 (C01-1) | mobile Node wrapper + mobile render wrapper | Eligibility = not-dismissed + not-suppressed + read success + `state === "full"` (the 5.2 Full arm, decided INSIDE the page from `activeDecision`); the first successful Full View read shows the suggestion once; banner mounts only in the Full arm with frozen copy. |
| AC Then (b) — dismissal persists as a record-owned `meta` flag that travels; never re-fires after restore | 5.5-UNIT-001 (U01-3) + 5.5-UNIT-002 (U02-1…U02-4, U02-7, U02-8) | mobile Node wrapper (real migrated SQLite) | Dismiss writes `milestone_backup_suggestion_dismissed`="1" exactly once via the meta upsert seam (idempotent; present marker never re-written — `first-open.ts` precedent); real-DB read-after-write selects the stored row/value; re-open/recompute re-reads persisted truth only (never module memory); a restore-shaped snapshot WITH the flag suppresses, WITHOUT the flag re-fires once (both directions prove travel). |
| AC Then (c) — suppressed entirely when automatic backup is already configured | 5.5-UNIT-002 (U02-5) + 5.5-COMP-001 (C01-2) | mobile Node wrapper (real SQLite) + render wrapper | `backup_auto_configured`="1" present → suggestion absent in S0 AND S1, in every render arm; absent key = not configured; 5.5 never writes the key. |
| AC And — the deep link routes to the Settings route | 5.5-COMP-001 (C01-3) | mobile render wrapper | CTA tap pushes `/settings` EXACTLY once per presentation, NO params (`catalogEmptyRestoreLink` precedent); the push is NOT a dismissal — zero meta writes, returning still shows the suggestion. |
| AC And — a zero-nag gate proves this is the only proactive prompt | 5.5-COMP-002 (GATE-1…GATE-3) | static gate lane (`scripts/dev/test-integration.sh` auto-glob) | Exactly one sanctioned proactive prompt surface (the milestone suggestion); the two user-initiated discard confirms are DECLARED NON-PROMPTS; zero-match detectors over proactive-prompt API/copy classes; fail-closed on ambiguity and on a missing sanctioned surface. |

## Planned test inventory (executable cases)

**L1 — Node unit, decision module** — NEW `apps/mobile/src/data/milestone-suggestion.ts` + co-located `apps/mobile/src/data/milestone-suggestion.atdd.test.ts`, lane `scripts/dev/test-unit.sh --filter=mobile`:

- **5.5-UNIT-001 — show-once decision core** (strategy L135; E5-R02-analog):
  - **U01-1** eligibility: not-dismissed + not-suppressed + read-ok + Full-View state → suggest once; any non-Full state → never suggest (row 1/8 decision half).
  - **U01-2** precedence matrix: suppression > dismissal > eligibility — suppression present wins over both S0 and S1 (row 4); dismissed → hidden; eligible+undismissed → show.
  - **U01-3** exactly-once write semantics: dismissal writes the pinned `"1"` marker idempotently via the meta upsert; a present marker is never re-written; the write rides `StoreRuntime.meta` (direct upsert), never the FIFO `writeQueue`.
  - **U01-4** fail-closed inputs: malformed/absent meta results and non-string values never crash and never fabricate dismissal or suppression; degenerate inputs resolve to the safe arm.
  - **U01-5** purity: copy-free/store-free core with type-only `import type { MetaStore }` (`first-open.ts` precedent shape); imports nothing else; no copy, no RN.
  - Implementation-time lock: the exact read predicate for non-`"1"` values (e.g. a stray `"0"` row) is locked at implementation per story Task 2, anchored to the story's pinned reading (absent = not configured; only `"1"` suppresses) — the lock is recorded in Completion Notes, never silently chosen.

**L1b — Node real migrated SQLite persistence arms (MANDATORY same-runtime lane)** — NEW `apps/mobile/src/data/milestone-suggestion-sqlite.atdd.test.ts`, lane `scripts/dev/test-unit.sh --filter=mobile`. Suite shape (pinned): create the real migrated schema (migration chain, append-only); seed Full-View-eligible store state with ≥10 qualifying entries through the schema-shaped insert path; resolve the five-state body's Full View entry through the PRODUCTION chain (`palate-read.ts` → `palate-states.ts` — the same chain `runRecompute` drives) and assert `state === "full"`; then exercise the milestone decision module over the real `meta` store. Database evidence selects stored values/SQL shapes; the React render of the banner is the render lane's evidence (C01) — this lane proves the persisted-truth chain, never component simulation:

- **5.5-UNIT-002 — persisted one-time flag + suppression over real SQLite** (strategy L136; E5-R02-analog):
  - **U02-1** read-after-write: dismiss → the `meta` row `milestone_backup_suggestion_dismissed`="1" is selected from the real DB; an eligibility-only open writes NO meta row at all (row 3's persisted-effect none, data half).
  - **U02-2** re-open/recompute persistence: fresh decision read on a re-opened/recomputed epoch → hidden; show-once survives recompute-on-every-open AND process-fresh module instances (rows 2/9).
  - **U02-3** restore travel, WITH flag: a restore-shaped snapshot meta state carrying the dismissal flag suppresses after restore — never re-fires (row 5; founder-ruled 2026-08-05).
  - **U02-4** restore travel, WITHOUT flag: a snapshot WITHOUT the flag (pre-5.5/fresh restore) re-fires once — eligibility recomputed from persisted truth only, proving the flag travels (row 6).
  - **U02-5** suppression-wins: `backup_auto_configured`="1" seeded → suggestion absent in S0 AND S1 (row 4).
  - **U02-6** read-failure: meta read rejects → NO suggestion, NO write, never invents a dismissal (row 7).
  - **U02-7** write-failure: dismissal write rejects → flag still absent, suggestion stays visible; next open re-shows; retry only user-initiated (row 10).
  - **U02-8** idempotent double-dismiss: a second dismissal is a no-op upsert — one row, PK never duplicates.

**L2 — Jest/RNTL render** — `apps/mobile/app/(tabs)/palate.render.test.tsx` (EXTEND; 5.1/5.2/5.3/5.4 pins preserved), lane `scripts/dev/test-unit.sh --render --filter=mobile`:

- **5.5-COMP-001 — Full-arm banner, frozen copy, deep link, one-time render semantics** (strategy L137; E5-R10/R05/R08):
  - **C01-1** Full-arm banner mounts exactly once with the frozen headline + CTA labels consumed from string-table cells (no inline copy, no digit tokens); merged-element house rule at the prompt seam — the host control is the only accessible element carrying its frozen label; CTA carries the platform minimum touch target (CtaButton consumed UNMODIFIED; variant locked at implementation; exactly-one-primary-per-screen satisfied — the Full arm renders no other CTA); NO announcement utterance on render (control state is the exposure — chip-row precedent; a one-time prompt must not spam SR output).
  - **C01-2** suppression render: suppression key present → banner absent even in the Full arm.
  - **C01-3** deep-link probe: CTA tap → exactly one `router.push("/settings")`, no params; NOT a dismissal — zero meta writes; returning still shows the suggestion.
  - **C01-4** non-Full absence census: banner absent in all four non-Full arms (Zero / Near-empty / Emerging / derive-failed+read-failed) — display-state gating proven (row 8).
  - **C01-5** read-failure arm owns the surface: `errorStoreRead`/`errorStoreReadAction` unchanged; no banner beside the error; no invented state.
  - **C01-6** focus-return re-read: the persisted flag is re-read per epoch (no module memory, no untracked memo); a superseded epoch's commit is discarded — never writes/renders (rows 9/11).
  - **C01-7** dismiss tap: banner leaves via the persisted write; a re-open never re-fires (render companion of U02-2).

**Frozen-copy pins** — `apps/mobile/src/strings/content.test.ts` (EXTEND; mobile Node lane):

- **CPIN-1** the two additive cells (planned names `milestoneSuggestionHeadline`, `milestoneSuggestionCtaLabel` — exact keys locked at implementation per Task 5 and bound into the zero-nag registry) pinned byte-frozen after the palate block; em dash U+2014; placeholders only — no digit tokens.
- **CPIN-2** consumed cells (`errorStoreRead`/`errorStoreReadAction`, the nine 5.2 cells, 5.3/5.4 keys) never re-added or reworded.

**Static gate lane** — NEW `scripts/gates/check-zero-nag-prompts.sh` + `scripts/gates/lib/check-zero-nag-prompts.mjs` (house wrapper+lib shape; auto-picked by the `check-*.sh` glob):

- **5.5-COMP-002 — zero-nag gate** (strategy L138; E5-R10). Level refinement recorded: the strategy labels this family Component; the story Task 6 binds the evidence to a static repo gate (story testing-requirements L112) — an additive refinement under strategy L106, never a weakening.
  - **GATE-1** `--selftest`: closed eight-case judge/detector/registry/vacuity selftest printing positive `checked=8` — (1) detector-class positives, (2) detector negatives (letter-token semantics: the judged unit is the whole letter token, never the character), (3) registry binding (missing sanctioned surface FAILS), (4) declared NON-PROMPT honored, (5) test-file exclusion, (6) vacuity (zero-file scan fails), (7) ambiguity fail-closed, (8) counter positivity.
  - **GATE-2** `--plant` arms, each FAILING non-zero with a named `VIOLATION:` naming the planted offender and never the sanctioned surface: `--plant review` (rating/review API + copy), `--plant badge` (badge counter/prop), `--plant timer` (delayed-prompt schedule), `--plant copy` (solicitation copy in a production-shaped strings cell), `--plant drop-sanctioned` (the sanctioned milestone surface removed/renamed → fail-closed whitelist violation).
  - **GATE-3** main scan: production sources (`apps/mobile/app/**`, `apps/mobile/src/**`, `packages/ui-native/src/**` — NEVER test/mock files) scanned with Unicode-aware proactive-prompt shape detection — in-app review/rating APIs, push/notification scheduling, badge counters/props, delayed-prompt timers, solicitation copy shapes ("enjoying"/"rate"/"review"-class) in user-facing copy channels. Allowlist registry, fail-closed and bound to REAL surfaces: exactly ONE sanctioned proactive prompt (the milestone suggestion cells in `apps/mobile/app/(tabs)/palate.tsx`); the two sanctioned OS-native discard confirms (`log/new.tsx`, `entry/[id]/edit.tsx`) are DECLARED NON-PROMPTS with their user-initiated trigger justification — never flagged, never silently whitelisted; a renamed/removed registry surface is itself a violation. Required counters: files scanned > 0, registry entries = 3 (1 prompt + 2 non-prompts), allowed proactive surfaces = exactly 1, unexplained prompt-shaped hits = 0. Pre-implementation the main scan FAILS (missing sanctioned surface) — the gate's own RED.
  - **GATE-4** sibling gates stay GREEN and UNTOUCHED: `check-externalized-strings.sh`, `check-palate-copy-thresholds.sh`, `check-palate-derivation-performance.sh` (E5-REG-001; `RQ-4.1` machinery untouched).

**Regression pins (obligations, not new families):** RG-1 the 5.1–5.4 freeze suites hold byte-green through both mobile lanes, re-pinned ONLY with explicit 5.5 reasons where the banner legitimately touches them (story failure-modes L106); RG-2 the locked 5.1 domain suites pass untouched (zero `packages/domain` edits); RG-3 read-seam fences hold (`palate-read.ts` byte-identical; the shared Catalog SELECT gains nothing; `palate-states.ts`/`palate-evidence.ts` untouched); RG-4 `schema.ts` change is comment-pin-only (both key names added to the ownership-split comment; no migration; `META_SEED_ROWS` stays `[]`).

Planned executable-case count: **30** (U01 ×5, U02 ×8, C01 ×7, CPIN ×2, GATE ×4, RG ×4) across the 4 acceptance families.

## State-transition coverage (11/11 rows mapped)

| Row | Proving case(s) |
|---|---|
| 1 Full render, flag absent → shown once | C01-1 + U01-1 |
| 2 dismiss → S1, `meta.set` idempotent | U02-1 + U02-2 (+ U01-3) |
| 3 CTA tap → S0 unchanged, push not dismissal | C01-3 (+ U02-1 negative half) |
| 4 suppression present → wins over S0 and S1 | U01-2 + U02-5 + C01-2 |
| 5 restored snapshot carries flag → hidden | U02-3 |
| 6 snapshot WITHOUT flag → may show once | U02-4 |
| 7 meta read rejects → NO suggestion, NO write | U01-4 + U02-6 + C01-5 |
| 8 `state ≠ full` → unchanged, banner absent | U01-1 + C01-4 |
| 9 every open/focus → recompute re-reads persisted truth | U02-2 + C01-6 |
| 10 dismissal write rejects → stays shown, retry user-initiated | U02-7 |
| 11 stale epoch commit → discarded | U01-2/C01-6 epoch arm (5.2 epoch precedent) |

## Risks and boundaries (review-wave activation)

Epic 5 scale (1–3), score = P×I; epic scores reused — no re-scoring. Story 5.5 maps to: E5-R02-analog (state dishonesty: re-fire after recompute/restore, or hide the first show — U01/U02/C01-6), E5-R10 (invented copy or a second proactive prompt leaking in — CPIN + GATE-1…3 + C01-1), E5-R05 (recompute discipline drift interacting with the one-time gate — C01-6 + RG-1's preserved 5.1 recompute suites), E5-R08 (chrome/claim-row regression over the preserved 5.2/5.3/5.4 body — RG-1 + C01-4/C01-7), E5-R06 (no native/evidence relabeling — exclusions).

### Boundary cases (each owned by a planned case)

1. Module-level boolean/untracked memo re-fires after restart or hides the first show — U02-2/C01-6.
2. Suppression misread (absent key treated as configured; non-"1" value; 5.5 writing the key) — U01-2/U02-5 + U01 implementation-time predicate lock.
3. False dismissal: CTA push, read failure, or write failure writes the flag — C01-3 + U02-6/U02-7.
4. Epoch-stale dismissal commit lands late — C01-6.
5. Banner outside the Full arm (count-gated instead of display-state-gated) — C01-4 + U01-1.
6. Deep link drifting off `/settings`, gaining params, or double-pushing — C01-3.
7. 5.2/5.3/5.4 regression (chrome, hold rule, patterns/tallies separation, claim-row pressability) — RG-1/C01-4.
8. Gate honesty: naive "any Alert = nag" flags the two sanctioned confirms; naive "no scan" passes planted nags — GATE-1/GATE-2 registry + zero-match design.
9. Gate vacuity or whitelist drift (zero-file scan, renamed sanctioned surface) — GATE-1/GATE-3.
10. Snapshot travel silently narrowed to one direction — U02-3 + U02-4.

## Specialist obligations and exclusions

Epic strategy L170: no specialist tags for 5.1; a later story activating one must record the activation and its evidence boundary in its own ATDD plan — recorded here:

- **accessibility — ACTIVATED.** The prompt surface is a new tap affordance over the preserved body: merged-element house rule (host is the only accessible element carrying the frozen label; children `accessible={false}`), CTA ≥44pt/48dp target, NO announcement on render and no repeated SR exposure across recomputes (a one-time prompt must not spam SR output — control state is the exposure; dismissal/CTA naming per house convention). Evidence boundary: render-lane role/label/target checks (C01-1); native assistive-technology traversal and native spoken output stay pending/no-claim.
- **migration-data — ACTIVATED.** Record-owned vs device-local split (`milestone_backup_suggestion_dismissed` travels; `backup_auto_configured` never travels), restore travel proven in BOTH directions (U02-3/U02-4), no schema migration (runtime-created consumer keys, `META_SEED_ROWS` stays `[]`), meta seam = direct upsert NOT the FIFO `writeQueue`. Evidence boundary: real migrated SQLite only; snapshot composition is 7.2's.
- **security-privacy — ACTIVATED.** Storage seam: only `StoreRuntime.meta` for the dismissal write and read; NO new storage, no route param, no serializer for the flag; the stored value is an opaque `"1"` (no PII); zero network/telemetry/dependencies (E5-R09 static gates; NFR-13). Evidence boundary: U01-3/U01-5 + the storage-surface negative in U02-1 + GATE-4.
- **shared-api — NOT activated:** `packages/ui-native` consumed UNMODIFIED (CtaButton variant locked at implementation); absence proven by RG-2/RG-3's green reruns plus the zero-edit fences.
- **external-integration — NOT activated:** no service/API surface (`tea_pact_mcp: none`).
- **infrastructure — NOT activated:** no workflow definition created or restored (owner-approved Actions pause); the existing gate globs cover the new gate.

### Exclusions and evidence cost

- **Out of scope (cross-epic note):** the E7 backup setup flow the CTA points at; `apps/mobile/app/settings.tsx` receives zero edits in 5.5; suppression-key WRITE is E7's.
- **Not tested in wrappers:** native assistive-technology traversal, native spoken output, on-device prompt behavior, and representative-ARM evidence stay **pending/no-claim obligations outside the wrappers**; no device/browser lane is planned in this story (story contract L113 overrides the strategy's generic smoke row — no `test-e2e.sh smoke` execution in this phase or this story's close; it remains the epic's regression-sanity row for app-surface changes, never an acceptance claim).
- **Frozen-surface exclusions:** NO change to `packages/domain`, `packages/ui-native`, `palate-read.ts`, `palate-states.ts`, `palate-evidence.ts`, `catalog-search.ts`/`catalog-read.ts`, the shared Catalog SELECT, or any `RQ-4.1` machinery; no new dependencies; no workflow files; sprint-status.yaml and the story file's Status field stay the orchestrator's.
- **Evidence honesty:** this brief makes no PASS/CONCERNS/FAIL claim; a committed RED scaffold counts as a freeze receipt only after ≥1 execution.

## Test levels

- **L1 — Node unit (decision core):** `milestone-suggestion.atdd.test.ts`; plain-Node, copy-free, store-free core with type-only `MetaStore`. Lane `scripts/dev/test-unit.sh --filter=mobile`. No rendered, DB, OS, or native claim.
- **L1b — Integration/store (real migrated SQLite):** `milestone-suggestion-sqlite.atdd.test.ts`; the MANDATORY same-runtime persistence lane (strategy L97 level). Lane `scripts/dev/test-unit.sh --filter=mobile`.
- **L2 — Jest/RNTL component:** `palate.render.test.tsx` EXTEND + `strings/content.test.ts` EXTEND. Props/events/semantics/structure only — not real SQLite, native scrolling, or spoken output.
- **L3 — Static gates:** the new zero-nag gate (selftest + plants + main scan) plus sibling gates via `scripts/dev/test-integration.sh` and `scripts/check-all.sh`.
- **Explicit exclusions:** NO native/device/frame lane, NO Maestro, NO Playwright/Pact, NO smoke execution in this phase.

## ATDD handoff (step 5 red-phase scope)

The interleave contract is binding (story Task 1): the red families — **show-once, suppression, deep-link, zero-nag gate** — are committed and **observed FAILING through the truncated wrappers before implementation**. REDs must be behavioral — import, compile, skip, zero-work, or exit-zero-empty failures are never accepted as RED; a committed RED scaffold counts as a freeze receipt only after ≥1 execution (wrapper or probe); committed-but-never-executed is never carried as proven.

Red scaffolds (suite files + families), execution order:

1. `apps/mobile/src/data/milestone-suggestion.atdd.test.ts` (NEW) — `scripts/dev/test-unit.sh --filter=mobile` — families: eligibility (U01-1), precedence (U01-2), exactly-once write semantics (U01-3), fail-closed (U01-4), purity (U01-5). RED reason: the decision module does not exist — the missing implementation, not missing tests.
2. `apps/mobile/src/data/milestone-suggestion-sqlite.atdd.test.ts` (NEW) — same lane — families: read-after-write (U02-1), re-open persistence (U02-2), restore travel both directions (U02-3/U02-4), suppression-wins (U02-5), read-failure (U02-6), write-failure (U02-7), idempotent double-dismiss (U02-8). RED reason: the module (and its persistence seam consumption) does not exist — persistence arms fail before implementation.
3. `apps/mobile/app/(tabs)/palate.render.test.tsx` (EXTEND; 5.1–5.4 pins preserved) — `scripts/dev/test-unit.sh --render --filter=mobile` — families: Full-arm mount + accessibility composition (C01-1), suppression render (C01-2), deep-link push probe (C01-3), non-Full absence census (C01-4), read-failure arm (C01-5), focus/epoch (C01-6), dismiss tap (C01-7). RED reason: no banner exists — show/suppression/deep-link/dismiss arms fail as designed; the absence-census negatives pass against the current body while their planted probes still prove the probes work (5.4 precedent).
4. `apps/mobile/src/strings/content.test.ts` (EXTEND) — same lane — families: CPIN-1/CPIN-2. RED reason: the two frozen cells do not exist yet.
5. `scripts/gates/check-zero-nag-prompts.sh` + `scripts/gates/lib/check-zero-nag-prompts.mjs` (NEW) — gate lane — families: `--selftest` (GATE-1), `--plant` arms (GATE-2), main scan (GATE-3). RED semantics: `--selftest` and `--plant` are self-contained (selftest green; every plant arm's non-zero exit with its named `VIOLATION:` IS the expected red demonstration — run explicitly and record it, per `scripts/gates/AGENTS.md`); the main scan REDs pre-implementation through the fail-closed whitelist (missing sanctioned surface) and goes green only when the milestone surface exists.

Recommended red order: 1 → 2 → 3 → 4 → 5 (1+2 and 4 may ride the same Node-lane run). The first receipt records exact HEAD, wrapper, environment identity, positive discovered suite/test counts, and each named behavioral RED; independent oracles are the story AC text, the 11-row state-transition table, the epic strategy contracts, and the pinned meta-key decisions — never solely production helpers. Planned artifacts: `_bmad-output/test-artifacts/atdd-checklist-5-5-one-time-milestone-suggestion.md` (checklist + executed RED receipt) plus the suite files above. Post-implementation loop (story Task 7): `scripts/dev/test-unit.sh --filter=mobile`, `--render --filter=mobile`, `scripts/dev/test-integration.sh` (auto-picks the four gates), terminal lint/typecheck/format; positive authoritative counts required on every executed lane; skipped, zero-work, missing-prerequisite, and partial runs are never green.

## Checklist receipt (testarch checklist, story-delta adaptation)

| Item | Verdict | Note |
|---|---|---|
| Story markdown with clear ACs exists | pass | sha-pinned `01004d6d…` at HEAD `a22d4e92`; AC preserved verbatim above; `Status: ready-for-dev` |
| Epic strategy available and unmodified | pass | sha-pinned `82de176f…`; frontmatter `sourceHead 1383a289…` matches; byte-identical to the 5.1–5.4 bindings |
| Requirements testable and unambiguous | pass | AC clause map 3/3; the 11-row state-transition table is pre-approved in the story file; meta-key decisions and precedence are pinned (no open ambiguity remains) |
| Existing test coverage analyzed | pass | 5.1 recompute/chrome suites, 5.2 five-state matrix + copy gate, 5.3 evidence/orament suites, 5.4 affordance suites, `meta.test.ts`/`draft-sqlite.atdd.test.ts` persistence precedent, `first-open.ts` exactly-once precedent |
| Knowledge-base fragments loaded | n/a | story-delta adapter: bounded inputs = epic strategy + story spec only; the epic's frozen risk/level/priority scales are applied |
| NFR criteria planning | n/a | NFR-2 (zero-nag) is the story's core AC — planned as GATE-1…3; NFR-9 untouched (no new error codes); NFR-11 gate regression-only (GATE-4); no NFR verdict claimed |
| Genuine risks identified, categorized, P/I scored, scores computed | pass | E5-R02-analog/R05/R06/R08/R10 mapped with per-risk planned tests; epic scale reused, no re-scoring |
| High-priority risks (≥6) flagged with mitigation, owner, story-gate timeline | pass | no new score-6+ risk introduced; E5-R01 (score 9) remains 5.1-owned and untouched by 5.5 (zero domain edits — RG-2) |
| Residual risk documented | pass | native AT/spoken output/ARM and device lanes pending/no-claim; the non-"1"-value read predicate is an explicitly recorded implementation-time lock (U01 note) |
| ACs → atomic scenarios with levels, priorities, no duplicate coverage | pass | 30 planned executable cases over 4 strategy families; L1/L1b/L2/L3 split; U02 proves persisted truth, C01 proves render semantics — composable, never duplicative |
| State-transition coverage | pass | 11/11 rows mapped to named cases (table above); persistence arm REQUIRED and specified (determination section) |
| Data prerequisites and tooling documented | pass | real migrated schema + ≥10-entry Full-View seed + restore-shaped meta states; project wrapper lanes only |
| Execution order defined | pass | red order 1→2→3→4→5; post-implementation loop listed; smoke explicitly out of this story |
| Deliverables complete at the correct location | pass | this file; pinned decisions + risk activation + handoff + exclusions included |
| Output validation (unique IDs, valid P/I, correct scores, HIGH marked, realistic counts) | pass | 5.5-{U01-1…5, U02-1…8, C01-1…7, CPIN-1…2, GATE-1…4, RG-1…4}; no duplicate coverage |
| Epic strategy / run key / progress checkpoint untouched | pass | adapter rule honored; sibling hashes verified before and after this write |
| No discovery phase, status-file writes, or human checkpoints | n/a | waived by the STORY-DELTA adapter contract |
| Evidence honesty (pending/no-claim kept; no NFR verdicts) | pass | exclusions + evidence-boundary statements; this brief makes no PASS/CONCERNS/FAIL claim |

DOX pass: root `AGENTS.md` is the nearest owner for this path (no child AGENTS.md exists under `_bmad-output/`, verified in this run) and remains unchanged because this delta instantiates existing workflow/evidence contracts without changing durable purpose, ownership, structure, or operating rules; the root-DOX Palate/Catalog/gate clauses this brief references are implementation-time obligations (story Tasks 2–6), not of this planning artifact. The Epic 5 strategy and its progress checkpoint remain byte-for-byte untouched (hash verified).

**Generated by:** BMad TEA Agent — Test Architect Module
**Workflow:** `bmad-testarch-test-design` story-delta adapter
