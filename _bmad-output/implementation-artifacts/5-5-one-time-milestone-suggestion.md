# Story 5.5: One-Time Milestone Suggestion

Status: ready-for-dev

<!-- Note: Validation is optional. Run validate-create-story for quality check before dev-story. -->

## Story

As a user,
I want exactly one gentle nudge, exactly once, at the one moment it genuinely matters,
so that the product protects my record without ever nagging me.

**Requirements grounded (verbatim, epics.md L1146–1154):** FR-34 (on first reaching Full View, show once, frozen verbatim copy (UX-DR6): "Your palate is taking shape — protect it" + [Set up automatic backups] → deep link to 4.7; dismissal persisted as a record-owned flag in `meta` that travels in backup snapshots (founder-ruled 2026-08-05 — supersedes the PRD's "device-local" wording): the suggestion never re-fires after a restore; suppressed when automatic backup is already configured; sole permitted proactive prompt in the product) · NFR-2 (zero-nag — this is the sole exception; a gate proves no other prompts exist) · Database schema (milestone-dismissed flag in `meta`).

**Interleave contract (BMAD×TEA story sequence; binding):** TEA ATDD red-phase scaffolds before DEV — show-once, suppression, deep-link, and zero-nag gate tests exist and fail before implementation.

## Acceptance Criteria

(Verbatim from epics.md L1156–1164 — the binding text.)

**Given** a catalog reaching Full View (10+) for the first time
**When** the Palate page renders
**Then** the suggestion "Your palate is taking shape — protect it" + [Set up automatic backups] appears exactly once, dismissal persists as a record-owned flag in `meta` that travels in backup snapshots (founder-ruled 2026-08-05), so it never re-fires after a restore, and the suggestion is suppressed entirely when automatic backup is already configured
**And** the deep link routes to the Settings route (which exists from 2.4; the backup control itself lands in E7 — recorded cross-epic note, not a blocked dependency)
**And** a zero-nag gate test proves this prompt is the only proactive prompt in the product (no rating prompts, badges, or nudges anywhere)

**Out of scope:** the backup setup flow the link points at (E7).

## Tasks / Subtasks

- [ ] Task 1 — TEA ATDD red scaffolds FIRST (AC: 1, 2, 3; interleave contract)
  - [ ] Commit red scaffolds for the four families: show-once (Full-arm banner once; recompute/focus never re-fires), suppression (`backup_auto_configured` present → banner absent in every state), deep-link (CTA push → exactly `/settings`, no params), zero-nag gate (registry + planted arms). All FAIL through the truncated wrappers BEFORE implementation.
  - [ ] Execute each committed scaffold at least once (wrapper or probe) — a committed-but-never-executed scaffold is never carried as a freeze receipt (E3-A5 convention).
- [ ] Task 2 — Decision module `apps/mobile/src/data/milestone-suggestion.ts` (AC: 1)
  - [ ] Meta-row names + read predicate + idempotent exactly-once dismissal write; type-only `import type { MetaStore }` from `meta.ts` (node-safe, 2.4 `first-open.ts` precedent shape); pure decision core copy-free.
  - [ ] Dismissal flag: key `milestone_backup_suggestion_dismissed`, value pinned `"1"`, written via `StoreRuntime.meta.set` (2.4 precedent; NO schema migration; `META_SEED_ROWS` stays `[]`).
  - [ ] Suppression key: `backup_auto_configured`, value `"1"` when automatic backup is configured; ABSENT = not configured; E7 owns the write — 5.5 calls `meta.get` ONLY (read-only; no write, no seed).
- [ ] Task 3 — Same-runtime real migrated SQLite persistence arms (AC: 1)
  - [ ] Read-after-write, re-open/persistence, restore-shaped re-open (flag present → hidden), suppression-wins, read-failure, and write-failure arms — real migrated DB, never component-simulation-only for the flag (pattern: `meta.test.ts`, `draft-sqlite.atdd.test.ts`).
  - [ ] Restore-travel: dismissal persists in backup snapshots so the suggestion never re-fires after a restore (founder-ruled 2026-08-05); 5.5 proves persisted-row semantics — snapshot composition itself is 7.2's obligation, already pinned in `schema.ts` (recorded cross-story note).
- [ ] Task 4 — Ownership pins + DOX pass (AC: 1; founder-ruled 2026-08-05)
  - [ ] `schema.ts`: pin BOTH key names in the record-owned/device-local split comment (additive-widening convention; the split must stay visible for 7.2/7.5).
  - [ ] Root `AGENTS.md`: add the Story 5.5 Palate-contract clause (two keys, precedence, show-once, zero-nag gate, restore-travel).
- [ ] Task 5 — Palate Full-arm banner + frozen copy + deep link (AC: 1, 2)
  - [ ] `apps/mobile/app/(tabs)/palate.tsx`: the suggestion is the 5.2 five-state body's Full state (`activeDecision.state === "full"`), display-state-gated INSIDE the page — never derived outside the page; recompute-on-every-open discipline preserved byte-green (one-time gate re-read from persisted meta per epoch inside `runRecompute`; never module-level memory, never page-local untracked memo; epoch-stale commits discarded).
  - [ ] Show-once survives recompute-on-every-open AND focus returns (persisted-truth re-read per epoch; S1 stays hidden).
  - [ ] Suppression wins ENTIRELY when `backup_auto_configured` is set — precedence suppression > dismissal > eligibility; banner absent in all four non-Full arms.
  - [ ] Frozen copy cells (UX-DR6 byte-frozen, externalized via `apps/mobile/src/strings/en.ts`, distinct keys, pinned verbatim in `strings/content.test.ts`): headline "Your palate is taking shape — protect it" and CTA "Set up automatic backups"; zero-nag accessible names per house convention; no digit tokens.
  - [ ] Deep link: CTA tap pushes `/settings` EXACTLY once per presentation, no params (`router.push("/settings")`, `catalogEmptyRestoreLink` precedent at `catalog.tsx:313`); the push is NOT a dismissal — returning still shows the suggestion.
- [ ] Task 6 — Zero-nag gate `scripts/gates/check-zero-nag-prompts.sh` + `lib/check-zero-nag-prompts.mjs` (AC: 3)
  - [ ] Repo-wide structural check over production sources + `packages/ui-native/src` (never test/mock files): exactly one proactive prompt allowed — this suggestion site; locked positive registry enumerates every sanctioned prompt surface with its user-initiated trigger justification.
  - [ ] The two sanctioned OS-native discard confirms (`apps/mobile/app/log/new.tsx`, `apps/mobile/app/entry/[id]/edit.tsx`) are user-initiated exit gates — declared NON-prompts in the registry, never flagged, never silently whitelisted.
  - [ ] Zero-match detectors for proactive-prompt API classes (in-app review/rating, push/notification scheduling, badge counters, badge-number props, delayed-prompt timers); any prompt-shaped surface NOT in the registry fails closed.
  - [ ] `scripts/gates/AGENTS.md` conventions: wrapper+lib shape (`.sh` parses nothing, `exec node lib/…`), `--selftest` closed cases with positive `checked=N`, `--plant` arms FAIL non-zero with named `VIOLATION:` naming the planted offender and never the sanctioned surface, non-vacuous counters, fail-closed whitelist bound to REAL surfaces; auto-picked by the integration wrapper `check-*.sh` glob; NO `.github/workflows/` registration (owner-approved Actions pause preserved).
- [ ] Task 7 — Terminal verification + lifecycle (AC: all)
  - [ ] Every implementation chain ends with terminal lint/typecheck/format; Node lane (`scripts/dev/test-unit.sh --filter=mobile`), render lane (`scripts/dev/test-unit.sh --render --filter=mobile`), integration lane (`scripts/dev/test-integration.sh`); 5.2/5.3/5.4 freeze suites byte-green or re-pinned with explicit 5.5 reasons.
  - [ ] Story file Status → done is stamped at MERGE close (not by this story's implementation step); sprint-status is the orchestrator's.

## Dev Notes

### Binding design decisions (readiness, committed at HEAD)

- **Two meta keys, two ownership classes (founder-ruled 2026-08-05 split):** dismissal flag `milestone_backup_suggestion_dismissed` = record-owned (travels in 7.x backup snapshots; never re-fires after restore); suppression key `backup_auto_configured` = device-local (never travels — a restored snapshot must not silently re-enable automatic backups on a new device). Values pinned `"1"` (TD-9 sentinel precedent).
- **Precedence: suppression > dismissal > eligibility.** Suppression evaluated FIRST; a present suppression key wins entirely in S0 and S1.
- **No schema migration.** `meta { key TEXT PK; value TEXT }` exists since 2.3; consumer keys are runtime-created, `META_SEED_ROWS = []` (R-012). Writes ride `StoreRuntime.meta` — the meta seam is a direct upsert (`ON CONFLICT("key") DO UPDATE`), NOT the FIFO `writeQueue` (that is entry/draft-job machinery).
- **Pinned interpretation (AC governs):** the deep link routes to the EXISTING Settings route `/settings` (exists from 2.4; `apps/mobile/app/settings.tsx`). The epics header's "→ deep link to 4.7" phrasing is citation-row prose, not the AC; readiness adjudicated `/settings` (the backup control itself lands in E7 — recorded cross-epic note, NOT a blocked dependency).
- **Exactly once, honestly:** the first SUCCESSFUL Full View read that finds not-dismissed + not-configured shows the suggestion once. A meta READ failure never invents a dismissal and never shows the suggestion (the body's `errorStoreRead` arm owns the surface); a dismissal WRITE failure leaves the flag absent and the suggestion stays visible (retry only via further user action — no auto-retry, NFR-2).

### State-transition table (11 rows — persisted one-time flag; approved prerequisite for the ATDD scaffolds)

States: **S0** = unsuggested (dismissal flag absent), **S1** = suggested-dismissed (flag `"1"`). Precedence: suppression (backup configured) > dismissal > eligibility (Full View + read success).

| # | Current | Event / precondition | Next | Persisted effect | Proving test |
|---|---|---|---|---|---|
| 1 | S0, not suppressed, read ok, `state=full` (≥10) | Full View render, flag absent | S0 (shown once) | none (display only) | Render: banner mounts in Full arm only; Node: eligibility decision unit |
| 2 | S0, shown | User dismisses | S1 | `meta.set(dismissal,"1")` idempotent upsert | Node real-SQLite: read-after-write; re-open stays hidden |
| 3 | S0, shown | User taps CTA | S0 (unchanged) | none — push `/settings` is NOT a dismissal | Render: push probe; returning still shows |
| 4 | any, suppression key present (`"1"`) | Any render | unchanged | none | Node: suppression wins over both S0 and S1 |
| 5 | S1 (restored snapshot carries flag) | Full View render | S1 (hidden) | none | Node real-SQLite restore-shaped re-open: never re-fires |
| 6 | S0 via snapshot WITHOUT flag (pre-5.5/fresh restore) | Full View render | S0 (may show once) | none | Node: eligibility recomputed from persisted truth only |
| 7 | any, meta read rejects | Recompute epoch fails | unchanged (NO suggestion, NO write) | none — never invent a dismissal | Node failure arm + render: errorStoreRead arm owns surface |
| 8 | S0, read ok, `state ≠ full` (0/1–2/3–9/derive-failed) | Render | unchanged | none | Render census: banner absent in all four non-Full arms |
| 9 | S1 or S0, every subsequent open/focus | Recompute re-read | persisted truth only | none | Render: focus-return probe re-reads persisted flag (no module memory) |
| 10 | S0, shown, dismissal write rejects | User dismisses, write fails | S0 (stays shown) | none (flag still absent) | Node: write-failure arm; next open re-shows; retry only user-initiated |
| 11 | any epoch superseded | Stale commit lands late | discarded | none — cancelled epoch never writes/renders | Node epoch probe (5.2 precedent) |

Retry bounds: dismissal write retries only on user action (row 10); no auto-retry, no re-scheduling (NFR-2). Cancellation/abort: epoch stale suppression (row 11). Failure recovery: rows 7/10 — read failure defers, write failure holds visible; neither invents nor erases persisted truth.

### Verified repo facts (read before writing — do not re-derive)

- `apps/mobile/src/data/schema.ts` (75 lines): header comment lines 11–18 pin the founder-ruled ownership split — record-owned = the FR-34 milestone-dismissed flag (5.5, travels); device-local = backup folder reference, last-backup timestamp, `taxonomy_versions` (2.5), `first_open_done` (2.4). Task 4 pins the two key NAMES additively into this comment. `meta` table declared lines 39–42; migration chain steps 1–2, append-only.
- `apps/mobile/src/data/meta.ts` (52 lines): `MetaStore { set(key, value); get(key) → string | null }`; PK upsert never duplicates; `META_SEED_ROWS = []`; `TAXONOMY_VERSIONS_KEY = "taxonomy_versions"` precedent export. Header already names 5.5/FR-34 as a future consumer.
- `apps/mobile/src/navigation/first-open.ts` (37 lines): the 2.4 exactly-once precedent — `FIRST_OPEN_META_KEY = "first_open_done"`, `FIRST_OPEN_MARKER_VALUE = "1"`, `isFirstOpen` (absent = first), `markFirstOpenDone` (present marker never re-written), type-only `import type { MetaStore }`.
- `apps/mobile/app/(tabs)/palate.tsx` (563 lines): the 5.2/5.3/5.4 body — five states via `activeDecision.state`, recompute on EVERY open (mount + focus) inside `runRecompute` with `epochRef` stale suppression, hold rule, `palate-patterns`/`palate-tallies` structural separation. 5.5 adds a bounded banner arm ONLY in the Full arm; keep logic in the decision module (size watch: page +40–70 lines expected; new decision module ≤ ~80 lines on the house norm).
- `apps/mobile/src/strings/en.ts` (327 lines; palate block ~146–155): additive cells; `strings/content.test.ts` pins verbatim.
- Deep-link precedent: `router.push("/settings")` at `apps/mobile/app/(tabs)/catalog.tsx:313` (`catalogEmptyRestoreLink`); `apps/mobile/app/settings.tsx` exists (2.4).
- Zero-nag baseline: ZERO proactive-prompt API matches in production sources today (only a mock-file hit, excluded by scan scope); two sanctioned user-initiated discard-confirm `Alert.alert` sites exist (`log/new.tsx`, `entry/[id]/edit.tsx`).
- `scripts/gates/` conventions: sibling shape `check-palate-copy-thresholds.sh` (selftest+plant) is the model; integration wrapper auto-picks `check-*.sh`.

### Failure modes watch list

- Re-fire across recompute: module-level boolean or untracked memo re-fires after process restart or hides the first show — persisted truth re-read per epoch, never.
- Suppression misread: absent suppression key = not configured; only value `"1"` suppresses; 5.5 never writes the key.
- False dismissal: CTA push, read failure, or write failure must never write the dismissal flag.
- Epoch-stale write: a superseded epoch's dismissal commit must be discarded (5.2 epoch precedent).
- 5.2/5.3/5.4 regression: banner must not alter chrome, hold rule, patterns/tallies separation, or claim-row pressability; freeze suites re-pinned with explicit 5.5 reasons only where the banner legitimately touches them.
- Gate honesty: a naive "any Alert = nag" scan fails the two sanctioned confirms; a naive "no scan" passes planted nags — the locked registry + zero-match detectors design (Task 6) is the sanctioned resolution.

### Testing requirements

- Interleave is binding: the red families (show-once, suppression, deep-link, zero-nag gate) are committed and observed FAILING through the truncated wrappers before implementation; freeze-receipt rule applies (≥1 execution each).
- Node lane: decision-module units + real migrated SQLite persistence arms (flag rows 2/4/5/7/10 of the table). Render lane: Full-arm mount, four-state absence census, suppression render, deep-link push probe, focus-return re-read. Gate: `--selftest` + `--plant` arms proven explicitly when built (a planted arm's non-zero exit IS the expected red demonstration — record the named `VIOLATION:`).
- No device/browser lane in this story; native assistive-technology traversal and representative-ARM evidence stay pending/no-claim.

### Previous story intelligence (5.4, done)

- Merged-element house rule for tap affordances (host is the only accessible element; children `accessible={false}`); testID seams (`palate-claim-*` precedent) for render probes.
- Re-pins need explicit reasons in-test; scaffold corrections are recorded, never silent; committed scaffolds can carry latent typecheck errors — the integration lane exposes them.
- Size-watch discipline: record actual +expected deltas in Completion Notes; no standing file-size gate exists.
- 5.4's consume-once envelope (`catalog-claim-intent.ts`) is NOT a persistence precedent — 5.5's dismissal is PERSISTED truth in `meta`, the opposite class.

### Latest tech information

- Web research: NOT performed — zero new dependencies; every consumed API is a pinned repo-internal seam verified by direct read (`meta.ts`, `first-open.ts`, `schema.ts`, gates conventions) per the Context-Resolution Hierarchy (local artifacts first). No external API/SDK surface is introduced.

### Project Structure Notes

- New: `apps/mobile/src/data/milestone-suggestion.ts` (+ co-located Node-lane test), `scripts/gates/check-zero-nag-prompts.sh` + `scripts/gates/lib/check-zero-nag-prompts.mjs`.
- Modified: `apps/mobile/app/(tabs)/palate.tsx`, `apps/mobile/src/strings/en.ts` + `strings/content.test.ts` (additive), `apps/mobile/src/data/schema.ts` (comment pin only), root `AGENTS.md` (5.5 Palate-contract clause), test scaffolds.
- NOT touched: `packages/domain` (zero edits — store-free/copy-free; thresholds/suggestion never enter domain), `packages/ui-native` (CtaButton copy-free with `empty-state`/`page-action`; exactly-one-primary-per-screen satisfied — the Full arm currently renders no CTA), `palate-read.ts`/`palate-states.ts`/`palate-evidence.ts`, `catalog-search.ts`/`catalog-read.ts`, the shared Catalog SELECT + RQ-4.1 machinery, workflow files (Actions pause), `apps/mobile/app/settings.tsx` (E7's surface — zero edits in 5.5).
- Epic 5 is already `in-progress`; 5.1–5.4 done. Do NOT touch the epic status (no epic activation in this story).

### References

- [Source: epics.md#Story-5.5] L1146–1164 — verbatim story statement, requirements grounding (FR-34/NFR-2/Database schema), interleave contract, ACs, out-of-scope (quoted byte-for-byte above).
- [Source: epics.md] Epic 5 goal L1057; FR-34 L243; FR-2 zero-nag; Database schema `meta` flag.
- [Source: _bmad-output/implementation-artifacts/5-5-one-time-milestone-suggestion-readiness.md] — full readiness analysis: AC→verification-surface map, change surface, failure modes, the 11-row state-transition table, suppression-seam decision, evidence-cost summary, structure checks, DOX pass.
- [Source: _bmad-output/implementation-artifacts/5-4-claim-to-catalog-navigation.md] — previous-story intelligence (house rules, re-pin conventions, freeze-receipt rule, size watch).
- [Source: AGENTS.md (root)] Palate derivation contract · Catalog listing contract (`/settings` precedent) · User-facing copy gate · `scripts/gates/AGENTS.md` gate-shape rules · token-optimized protocol.
- [Source: _bmad-output/project-context.md] Constitution zero-nag · locked vocabulary & error codes · data/save/timestamp rules · testing & performance rules · copy freeze.

## Dev Agent Record

### Agent Model Used

- (create-story leaf) Route `primary-high`; requested = resolved model `synthetic/hf:zai-org/GLM-5.3-Flash`; effort: null (unavailable); executor: opencode.

### Debug Log References

### Completion Notes List

- Ultimate context engine analysis completed — comprehensive developer guide created (create-story leaf 2026-09-19).

### File List
