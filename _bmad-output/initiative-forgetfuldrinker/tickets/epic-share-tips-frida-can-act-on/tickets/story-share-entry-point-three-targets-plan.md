---
ticket: 1
type: feature
status: done
baseline_revision: 8fe6ad5b1c400d7b0d84c47220711ed5fa33acab
---

# Story 6.1: Share Entry Point & Three Targets

Original build status: done

<!-- Note: Validation is optional. Run validate-create-story for quality check before dev-story. -->

## Story

As a user,
I want to share an entry only from the entry itself, choosing among three honest purposes,
so that what I send always starts from the real record and never from memory.

**Requirements grounded (verbatim, epics.md pinned blob `8fe6ad5b1c400d7b0d84c47220711ed5fa33acab` L1177):** FR-35 (Share-Out entered only from Entry Detail; receives entry ID, re-reads from the local store; flow reads entries only, never writes; session-local payload edits never touch the store) · FR-36 (radio targets: Tell a friend — default, pre-selected every open, no target memory · Ask AI · find similar · Ask AI · buy this bottle; payload recomposes instantly and locally; buy-this-bottle disabled with inline reason "needs a logged name" when the entry is unnamed; session-local edits never carry across a target switch) · "Unnamed" defined (ARCHITECTURE §9, OQ-9 defaults): the entry carries no real naming fact (no name_override, no distillery, no expression); the derived `Untitled {Type}` fallback does not qualify as named · the share flow collects no telemetry, including no analytics on target choice (PRD §4.6 privacy posture; NFR-13) · UX-DR9 (radio-row target switch built page-local).

**Interleave contract (BMAD×TEA story sequence; verbatim, epics.md pinned blob L1179; binding):** TEA ATDD red-phase scaffolds before DEV — entry-point integrity, read-only, default-target, and disabled-reason tests exist and fail before implementation.

## Acceptance Criteria

(Verbatim from epics.md pinned blob `8fe6ad5b1c400d7b0d84c47220711ed5fa33acab` L1181–1187 — the binding text.)

**Given** an open Entry Detail
**When** Share is invoked
**Then** the share flow opens with the entry ID only, re-reads from the store, and can be entered from nowhere else (negative test); the flow performs no writes and session-local edits never touch the store
**And** the three radio targets render with Tell a friend pre-selected on every open (no target memory), target switches recompose the payload instantly and locally, buy-this-bottle is disabled with the inline reason "needs a logged name" (frozen verbatim) when the entry is unnamed — and the other two targets remain available, with find-similar composing from type/origin/tags alone (FR-36) — and edits never carry across a target switch

**Out of scope:** payload template content (6.2), preview bubble (6.3), send mechanics (6.4).

## Readiness gates (story-orchestrator assignment; verdicts recorded at creation)

1. **Acceptance coverage — PASS.** Both epics.md AC clauses (the `Then` and the `And`) plus the out-of-scope line are carried verbatim above, with the Requirements-grounded and Interleave-contract rows verbatim.
2. **Dependencies/eligibility — PASS.** Epic 5 is `done` at base (sprint-status.yaml: `epic-5: done`, 5.1–5.5 all `done`; merged per HEAD log). `epic-6: backlog` with 6.1 its first story → the backlog-epic activation (backlog → in-progress) is owned by THIS canonical create-story run. 6.2/6.3/6.4 are out of scope and MUST NOT be implemented here.
3. **Change surface — PASS.** Replace the body of the existing 4.6 placeholder stub `apps/mobile/app/entry/[id]/share.tsx` (Entry Detail already pushes `/entry/<id>/share` — ID-only doorway verified at `apps/mobile/app/entry/[id].tsx:164`, `router.push(`/entry/${encodeURIComponent(id)}/share`)`; verify, don't rebuild). Radio-row target switch is page-local (UX-DR9 — never promoted to `packages/ui-native` on first use). Read-only re-read reuses the established `readEntryRow` seam from 4.7's edit page — verified exact path `apps/mobile/src/data/entry-read.ts` (`readEntryRow(query, id) → Promise<EntryRow | null>`; exactly one statement parameter; SELECT-only). Session-local UI state only.
4. **Independent failure modes + evidence cost — PASS (ownership recorded).** (a) Missing/rejected/unreadable entry row → the 4.6 full-page `QuietError` precedent (`errorEntryNotFound`/`errorEntryNotFoundAction` → `router.back()`; `ERR_ENTRY_NOT_FOUND` never rendered). Verified 4.7 precedent: a rejected statement IS the not-found shape at this seam and funnels to the SAME arm — so (b) a store-read failure on the re-read rides that same full-page arm (no separate `errorStoreRead` arm exists on the drill-in read path). (c) Unnamed entry → buy target disabled with the frozen inline reason; the other two targets stay available. (d) Switch-with-dirty-session → at 6.1 no edit UI exists (preview-bubble edits are 6.3's); the recomposition seam structurally recomposes from the re-read snapshot only, so nothing can carry — 6.3's editor must ride the same reset (recorded boundary, Task 4). **Composed-payload failure (`ERR_SHARE_COMPOSE_FAILED`; the `errorShareCompose`/`errorShareComposeAction` pair already pre-provisioned in `apps/mobile/src/strings/en.ts`) is 6.4's arm — 6.1 owns NEITHER its detection NOR its surface and MUST NOT consume that pair.**
5. **Splitting check — PASS (no split).** Single-screen story, one mechanism family (entry point + target selection + recompose trigger). Nothing here is two independently shippable mechanisms or distinct journeys; the readiness splitting rule does not trigger.
6. **State-transition table — `concurrency=false, transitionTable=null`.** Evidence (one line): the flow reads only and never writes (zero `writeQueue`/transaction/draft/meta engagement), all state is page-local session memory (selected target + recompose output), and there is no persisted, cross-screen, or queued state — re-read staleness is the 4.7 `cancelled`-flag read-freshness pattern, not a durability/concurrency facet. No approved table is required before ATDD/coding.
7. **6.1↔6.2 boundary — PASS (seam defined, no genuine ambiguity; see Dev Notes §Boundary).** 6.1's ACs are satisfiable WITHOUT authoring any payload template text: 6.1 owns the recomposition MECHANISM (trigger + allowed-input selection + instant/locality + reset-on-switch + disabled-state/reason); 6.2 owns the TEXT. Find-similar availability rides type/origin/tags alone per FR-36 as adjudicated at readiness; FR-37's fuller template composition is 6.2's concern. Not blocked.
8. **Frozen-copy discipline — PASS (recorded).** The inline reason "needs a logged name" is a frozen verbatim cell that MUST be externalized into `apps/mobile/src/strings/en.ts` as a DISTINCT additive key (NFR-9 one code per surface — never reused/reworded from an existing cell) and byte-pinned in `apps/mobile/src/strings/content.test.ts`, per the frozen-copy precedents in the root AGENTS.md (Entry detail / Catalog contracts). The three target labels are 6.1's visible UI copy from FR-36's naming and ride the same externalize-and-pin discipline.
9. **Interleave contract — PASS (recorded).** TEA ATDD red scaffolds for the four named families (entry-point integrity, read-only, default-target, disabled-reason) must exist, be executed at least once (freeze-receipt rule — never carried committed-but-never-executed), and FAIL before DEV.
10. **Cheap structure checks — PASS.** Current sizes: `share.tsx` 34 lines (stub), `en.ts` 343, `entry-read.ts` 39, `entry-detail-projection.ts` 196, `edit.tsx` 1067. Expected growth: `share.tsx` +~150–220 (read + radio rows + seam call site; size-watch recorded, no standing file-size gate); `en.ts`/`content.test.ts` additive cells only. Scope-growth observations: none beyond the named surfaces; zero `packages/domain` edits (the composer is 6.2's), zero schema/migration changes, no workflow files (owner-approved Actions pause), no RQ-4.1 surface touches. No test wrappers were run in THIS creation task (no behavioral surface exists yet; no receipt).

## Tasks / Subtasks

- [x] Task 1 — TEA ATDD red scaffolds FIRST (AC: 1, 2; interleave contract)
  - [x] Commit red scaffolds for the four families — entry-point integrity, read-only, default-target, disabled-reason — and observe each FAILING through the truncated wrappers BEFORE implementation; execute each ≥1 time (a committed-but-never-executed scaffold is never carried as a freeze receipt). (TEA leaf; receipts in `atdd-checklist-6-1-…` Runs 1–2 + `atdd-red-evidence-6-1/` digests.)
- [x] Task 2 — Read-only re-read body over the preserved 4.6 stub chrome (AC: 1)
  - [x] Replace the stub body in `apps/mobile/app/entry/[id]/share.tsx`; KEEP the back-only `DrillInHeader` chrome titled by the SAME frozen `entryDetailShareLabel` cell the detail action bar uses (chrome preserved, not rebuilt; outside `(tabs)`).
  - [x] Entry ID from route params ONLY; one fresh read per landing (mount/param-change) through `readEntryRow(createStoreQuery(), id)` with `cancelled` stale suppression — NO focus-return re-read (4.7 precedent; FR-35's return-from-Edit recompose is 6.2's obligation — recorded boundary).
  - [x] Readability gate with the exact 4.7 shapes (nonblank `type`, verdict inside the locked vocabulary, parseable `logged_at`); missing (`null`), rejected, and unreadable rows funnel to the 4.6 full-page `QuietError` (`errorEntryNotFound`/`errorEntryNotFoundAction` → `router.back()`; `ERR_ENTRY_NOT_FOUND` never rendered); monotonic page-local `firstReadLanded` gate keeps pre-commit bare chrome only.
- [x] Task 3 — Three page-local radio target rows (AC: 2)
  - [x] UX-DR9 page-local radio rows (never promoted to `packages/ui-native` on first use), FR-36 order: Tell a friend · Ask AI · find similar · Ask AI · buy this bottle.
  - [x] Tell a friend pre-selected on EVERY open — page-local state initialized to the default at every mount; no target memory (no persistence, no route param, no module memory, no serializer).
  - [x] A target switch updates the selection and triggers the instant LOCAL recompose through the seam (Task 4) — synchronous, no store access, no network, no spinner, no async wait.
  - [x] Platform minimum touch targets (44pt/48dp, catalog-row precedent); single-select semantics with control-state exposure on the chip precedent (no announcement utterance on switch — the preview is 6.3's).
- [x] Task 4 — Unnamed/buy-disabled decision + the recomposition seam (AC: 2; Dev Notes §Boundary)
  - [x] Pure/copy-free/store-free decision module (Node-lane, house norm — `edit-form-decisions.ts`/`milestone-suggestion.ts` shape): unnamed = no `name_override` AND no `distillery` AND no `expression` (trimmed nonblank = present); the derived `Untitled {Type}` fallback NEVER qualifies (ARCHITECTURE §9 OQ-9); buy disabled with the frozen reason when unnamed; friend + find-similar available; find-similar's allowed inputs = type/origin/tags (FR-36 as adjudicated at readiness).
  - [x] The recomposition seam: a page-local composition seam fired at open (for the default target) AND on every target switch, consuming ONLY the re-read entry snapshot + the selected target; its TEXT is 6.2's locked-template composer (`packages/domain`, AD-9) — 6.1 never authors payload text, never imports a composer, never renders payload content (the preview bubble is 6.3's).
  - [x] Recompose-from-snapshot-only structure: no edit-carry state exists at this seam — the structural reset-on-switch contract that 6.3's session-local editor must ride (edits never carry across a target switch).
- [x] Task 5 — Frozen copy + tombstone (AC: 2; readiness gate 8)
  - [x] Additive `en.ts` cells (suggested key names; TEXT byte-frozen): `shareTargetFriend` "Tell a friend", `shareTargetAiFindSimilar` "Ask AI · find similar", `shareTargetAiBuy` "Ask AI · buy this bottle", `shareBuyNeedsNameReason` "needs a logged name" — distinct keys (NFR-9), pinned verbatim in `strings/content.test.ts`, no digit tokens.
  - [x] `entrySharePlaceholderBody` TOMBSTONED at 6.1 (production consumers end with the body replacement; zero consumers; retained only as a never-renders anti-regression oracle, never re-adopted — the 4.6/4.7 tombstone precedent); the 4.6-C05 pins in `apps/mobile/app/entry/[id]/share.render.test.tsx` re-pinned with explicit 6.1 reasons.
- [x] Task 6 — Read-only + zero-telemetry + entry-point negatives (AC: 1, 2)
  - [x] Negative probes: zero store writes anywhere in the flow (no write-seam engagement; leaving the flow leaves the entry byte-identical — FR-35); zero telemetry including no analytics on target choice (constitution zero-telemetry; PRD §4.6; NFR-13; no analytics/telemetry imports).
  - [x] Entry-point integrity: the share route is reachable ONLY through the detail action bar's ID-only push (verified single production push site); no other production source pushes or navigates the route; the page consumes the route param only (no props, no passed-in data, no serialization).
- [x] Task 7 — Terminal verification + lifecycle (AC: all)
  - [x] Terminal lint/typecheck/format per implementation chain; Node lane (`scripts/dev/test-unit.sh --filter=mobile`) and render lane (`scripts/dev/test-unit.sh --render --filter=mobile`) green with positive authoritative totals (exit-zero zero-work is never accepted); 4.6/4.7 freeze suites byte-green or re-pinned with explicit 6.1 reasons; integration lane green. (Full unit lane 558/558 and `turbo run lint typecheck` 13/13 also green; record: `verification-story-6-1-implementation.md`.)
  - [x] No device/browser lane in this story; native assistive-technology traversal and representative-ARM evidence stay pending/no-claim.
  - [x] Story file Status → done is stamped at MERGE close (not by the implementation step); sprint-status transitions after ready-for-dev are the orchestrator's. (Status left `ready-for-dev` here.)

## Dev Notes

### Binding design decisions (readiness, committed at HEAD)

- **Entry point (verified, don't rebuild):** Entry Detail's action bar already pushes `/entry/${encodeURIComponent(id)}/share` (`apps/mobile/app/entry/[id].tsx:164`; ID-only doorway, AD-13). 6.1 consumes the `[id]` ROUTE PARAM and re-reads; it accepts no props and no passed-in data (FR-35: "never trusts passed-in data").
- **Read seam (verified):** `apps/mobile/src/data/entry-read.ts` — `readEntryRow(query, id)`, exactly one statement parameter, `SELECT * FROM "entries" WHERE "id" = ?` (read-only seam; a rejected statement is the not-found shape). Runtime access rides `createStoreQuery()`/`getStoreRuntime()` (`apps/mobile/src/data/runtime-access.ts`, edit-page precedent). Readability shapes are 4.7's `isReadableStoredRow` class: nonblank type, verdict in the locked `VERDICTS` vocabulary, parseable `logged_at`; malformed optionals never block readability.
- **Read discipline:** one fresh read per landing (mount/param-change) with `cancelled` stale suppression — the 4.7 pattern deliberately WITHOUT focus-return re-read. Nothing in 6.1's scope exits to a nested flow; FR-35's "re-read … including after a return from Edit via the sparse-name note link" binds the flow that OWNS the Edit link (6.2), which must extend the read/recompose discipline explicitly when that link lands. Recorded boundary, not an omission.
- **Recompose timing (readiness adjudication):** the seam fires at OPEN for the default target (FR-35: "the re-read happens at open, so the composed payload always reflects the latest saved state" implies an initial compose) AND on every target switch (the AC's "target switches recompose the payload instantly and locally"). Both are synchronous page-local transitions.
- **Unnamed (locked definition):** no `name_override` AND no `distillery` AND no `expression` (trimmed non-blank = present). The derived `Untitled {Type}` fallback NEVER qualifies (ARCHITECTURE §9 OQ-9: "the buy target requires a real naming fact (`name_override`, `distillery`, or `expression` — the `Untitled {Type}` fallback doesn't qualify) and is disabled with a stated reason otherwise"). The reason text is the AC's frozen "needs a logged name".
- **Find-similar availability:** stays available for unnamed entries; its allowed inputs at this seam are type/origin/tags alone (FR-36 as adjudicated at readiness). FR-37's fuller template (verdict word, identity line, intensity) is 6.2's composition detail — 6.1 asserts availability + allowed-input class only.
- **Radio rows (UX-DR9):** built page-local in the share screen; never promoted to `packages/ui-native` on first use. Single-select semantics; the selected target's control state is the exposure (chip precedent — no announcement utterance on switch).
- **Zero telemetry:** constitution zero-telemetry/zero-nag already forbids analytics SDKs; 6.1 adds no instrumentation of any kind, including no record of target choice (PRD §4.6; NFR-13). Negative-probe only.

### 6.1↔6.2/6.3/6.4 boundary (the recomposition seam — binding)

6.1's recomposition seam is a PAGE-LOCAL composition seam whose TEXT 6.2 fills. Concretely: the share page holds a session-local recompose transition (function/state) invoked at open (default target) and on every target switch; each invocation consumes the target plus the re-read entry snapshot and yields the payload-to-be held ONLY in page-local state. In 6.1 that seam has no visible payload output (the preview bubble is 6.3's) and no template text (the locked-template composer is 6.2's `packages/domain` pure function per AD-9 — 6.1 performs ZERO `packages/domain` edits). 6.1's tests assert ONLY the recompose behavior — switch/at-open triggers recompose with the target's allowed inputs, instantly and locally (synchronous, no store access, no network) — plus the disabled-state/reason; they NEVER assert template content. Out of scope and forbidden to implement: payload template content (6.2), preview bubble (6.3), send mechanics/OS sheet/compose-failure handling (6.4). The "edits never carry across a target switch" clause is pinned at 6.1 as the structural reset contract (the seam recomposes from the snapshot only — no edit-carry state exists); 6.3's session-local editor rides this same reset when it lands. 6.1 w1 remediation (projection-aliasing-latent, record-only): the returned projection ALIASES the held snapshot's values (`pickFields` passes stored references through, never copies) — 6.2/6.3 consumers must never mutate a returned projection in place.

### Error-surface ownership (6.1 owns vs defers)

- 6.1 OWNS: missing (`null`), rejected, and unreadable re-read outcomes → the 4.6 full-page `QuietError` pattern (`errorEntryNotFound`/`errorEntryNotFoundAction` → `router.back()`; internal codes never rendered; the committed error state is the page's ONLY content; monotonic `firstReadLanded` gate keeps pre-commit bare chrome).
- 6.1 OWNS: the unnamed/buy-disabled state (frozen reason; the other two targets remain available — a disabled control, never a hidden one).
- 6.1 DEFERS: compose failure — `ERR_SHARE_COMPOSE_FAILED` and its `errorShareCompose`/`errorShareComposeAction` surface (already pre-provisioned in `en.ts`) are 6.4's arm; 6.1 must NOT consume that pair.
- No loading state, no skeleton, no pull-to-refresh, no toast anywhere (house rule).

### State-transition determination

`concurrency=false, transitionTable=null` — the flow performs no writes (no FIFO queue, no transactions, no meta/draft writes), holds no persisted or cross-screen state, and every session-local value dies with the screen; the only async step is the 4.7-class re-read whose staleness is handled by the established `cancelled`-flag pattern (read freshness, not durability/concurrency). No approved state-transition table is required before ATDD or coding.

### Verified repo facts (read before writing — do not re-derive)

- `apps/mobile/app/entry/[id]/share.tsx` (34 lines): the 4.6 placeholder stub — `DrillInHeader` (back exit, `strings.backActionLabel`, title `strings.entryDetailShareLabel`), string-keyed `entrySharePlaceholderBody` body, token-only styling, outside `(tabs)`. 6.1 replaces ONLY the body; the chrome clause is preserved.
- `apps/mobile/app/entry/[id].tsx`: the Share push site (line 164, `encodeURIComponent`, ID-only); the 4.6 action bar composes merged accessibility elements (host is the only accessible element).
- `apps/mobile/app/entry/[id]/edit.tsx` (1067 lines): the 4.7 read precedent — `readEntryRow(createStoreQuery(), id).then(row ⇒ …, () ⇒ readFailed)` with `cancelled` suppression, `isReadableStoredRow` shapes (lines 268–274), full-page `QuietError` on the not-found/unreadable arm, monotonic `firstReadLanded`.
- `apps/mobile/src/data/entry-read.ts` (39 lines): the stable read seam (contract in its header comment).
- `apps/mobile/src/data/entry-detail-projection.ts` (196 lines): the display projection with the unreadable-row `null` funnel — available if the share page needs display-ready fields; the unnamed decision itself stays a pure stored-shape decision (trimmed non-blank on the three identity facts).
- `apps/mobile/src/strings/en.ts` (343 lines): `entryDetailShareLabel` "Share" (L102), `entrySharePlaceholderBody` (L135), and the pre-provisioned `errorShareCompose`/`errorShareComposeAction` pair (L321–323, reserved for 6.4 — do not consume). New cells are additive.
- `apps/mobile/src/strings/content.test.ts` (360 lines): the byte-pin convention file (Node lane); 4.6-C05 stub pins live in `apps/mobile/app/entry/[id]/share.render.test.tsx` (116 lines) and need explicit 6.1 re-pins when the body lands.
- `apps/mobile/src/data/runtime-access.ts`: `createStoreQuery()`/`getStoreRuntime()` composition access (edit-page precedent).
- sprint-status.yaml at base: `epic-5: done`, `epic-6: backlog`, `6-1-share-entry-point-three-targets: backlog`; `last_updated` mirrored in the L2 comment and the L44 field.

### Failure modes watch list

- Trusting passed-in data: the page must re-read from the store; a props/params-carried payload or snapshot is the FR-35 violation class.
- Target memory leaking: any persistence, module-level memo, route param, or serializer for the selected target breaks "pre-selected every open".
- Recompose reaching outward: the seam must stay synchronous and local — a store read, network call, or async wait inside recompose is a scope/boundary violation.
- Template text invented at 6.1: any user-visible payload wording, preview output, or `packages/domain` composer authored here is 6.2/6.3 scope creep — fail the boundary, not the story.
- Unnamed misclassification: whitespace-only or empty-string identity facts are NOT naming facts; the `Untitled {Type}` fallback (derived display name) must never satisfy the buy gate.
- Store-write drift: any engagement of the write queue, draft runtime, or meta store from the share flow breaks the read-only invariant.
- Compose-failure arm stolen early: wiring `errorShareCompose` before 6.4 pre-empts 6.4's honest-failure design.
- Freeze-suite drift: 4.6-C05 stub pins and 4.7/4.8 freeze suites must be re-pinned only with explicit 6.1 reasons, never silently relaxed.

### Testing requirements

- Interleave is binding: the four red families (entry-point integrity, read-only, default-target, disabled-reason) are committed, executed ≥1 time, and observed FAILING through the truncated wrappers before implementation.
- Node lane: the pure decision module (unnamed predicate, disabled/reason decision, recompose input selection per target, switch-reset semantics) — plain Node, no RN imports.
- Render lane: stub-body replacement chrome (back-only, frozen title), full-page error arm funnels, `firstReadLanded` bare chrome, three radio rows with default selection on every open (remount resets to Tell a friend), switch recompose trigger probe, disabled buy row with the frozen reason, zero-button-role census over non-target body content, negative write probes.
- Entry-point integrity: the verified single production push site + route-param-only consumption; no other production source navigates the share route.
- No device/browser lane; native assistive-technology traversal, native spoken output, and representative-ARM evidence stay pending/no-claim.

### Previous story intelligence (5.5, done — Epic 6's first story)

- Merged-element house rule for tap affordances; `testID` seams for render probes; re-pins need explicit in-test reasons; scaffold corrections are recorded, never silent.
- Size-watch discipline: record actual +expected deltas in Completion Notes; no standing file-size gate exists.
- Pure decision modules co-located in `apps/mobile/src/data/` with Node-lane tests are the established pattern for page decisions (copy-free/store-free).
- Epic activation: 5.5 did NOT touch epic status (epic already in-progress); 6.1 DOES own the epic-6 backlog → in-progress transition as the first story.

### Latest tech information

- Web research: NOT performed — zero new dependencies; every consumed API is a pinned repo-internal seam verified by direct read per the Context-Resolution Hierarchy (local artifacts first). No external API/SDK surface is introduced.

### Project Structure Notes

- Modified: `apps/mobile/app/entry/[id]/share.tsx` (body replacement), `apps/mobile/src/strings/en.ts` + `apps/mobile/src/strings/content.test.ts` (additive), `apps/mobile/app/entry/[id]/share.render.test.tsx` (explicit 6.1 re-pins), test scaffolds.
- New (recommended): one pure decision module under `apps/mobile/src/data/` (suggested `share-decisions.ts`) + co-located Node-lane test.
- NOT touched: `packages/domain` (zero edits — the composer is 6.2's), `packages/ui-native` (radio rows stay page-local per UX-DR9), `apps/mobile/app/entry/[id].tsx` (the doorway push is already correct — verify, don't rebuild), `entry-read.ts` (consumed as-is), `entry-update.ts`/`entry-write.ts`/draft/meta seams (read-only invariant), schema/migrations (none), `.github/workflows/` (owner-approved Actions pause), RQ-4.1 receipts and machinery, Catalog/Palate surfaces, other worktrees.

### References

- [Source: epics.md pinned blob `git show 8fe6ad5b1c400d7b0d84c47220711ed5fa33acab:_bmad-output/initiative-forgetfuldrinker/archive-v6/epics.md` L1170–1187 — Story 6.1 (binding source; worktree copies defer to the pinned blob)]
- [Source: epics.md pinned blob L289–296 — Epic 6 goal/FR/NFR/UX-DR grounding; L300 — E4 → E6 dependency ("share launches from detail")]
- [Source: PRD `prds/prd-forgetfuldrinker-2026-08-02/prd.md` §4.6 (L479+), FR-35 (L485), FR-36 (L494), NFR-13 (L690)]
- [Source: ARCHITECTURE `architecture/architecture-forgetfuldrinker-2026-08-02/ARCHITECTURE.md` §9 Share-out (L160–166) — AD-9 purity, OQ-9 unnamed/buy rule, `ERR_SHARE_SEND_FAILED` never added]
- [Source: `_bmad-output/project-context.md` — Constitution (zero telemetry/zero-nag/EN-only externalized copy/offline-always), locked error codes, share-out (AD-9), navigation (drill-ins re-read from the store), UX-DR6/DR9]
- [Source: root `AGENTS.md` — Entry detail read-view contract (4.6/4.7 precedents, stub chrome, tombstone convention, frozen-copy discipline), Derived entry naming contract]
- [Source: `apps/mobile/app/entry/[id].tsx` L164; `apps/mobile/app/entry/[id]/share.tsx`; `apps/mobile/app/entry/[id]/edit.tsx` L425–482, L268–274; `apps/mobile/src/data/entry-read.ts`; `apps/mobile/src/strings/en.ts` L102/L135/L321–323]

## Dev Agent Record

### Agent Model Used

`synthetic/hf:zai-org/GLM-5.3-Flash` (route primary-high, executor opencode, effort null; requested = resolved).

### Debug Log References

- RED receipts (TEA, pre-implementation): `_bmad-output/test-artifacts/atdd-red-evidence-6-1/` (`node-red.md`, `render-red.md` + on-disk raw logs).
- Implementation digests: `/workspace/.git/implementation-loop-015/evidence/story-6-1-impl-{node,render,unit-full,lint-typecheck,integration}.log` + `story-6-1-impl-render-red-iteration.log` (the VERBOSE first render run whose tail exposed the C01-5 scanner finding).
- Verification record: `_bmad-output/test-artifacts/verification-story-6-1-implementation.md`.

### Completion Notes List

- Implementation is exactly Tasks 2–6' minimal surface: the new pure decision module (`share-decisions.ts`), the verified share body over the byte-identical 4.6 stub chrome, the four additive frozen cells + the `entrySharePlaceholderBody` 6.1 tombstone comment, the C02-6 DEV-phase seam-spy injection, and the RPIN-1 re-pin of `4.6-C05` (explicit reason recorded in-test; chrome clause byte-identical, stub body clauses retired to the bare-chrome + tombstone contract).
- DEV re-pin (sanctioned explicit rename): the scaffold-suggested `isEntryUnnamed` tripped the pinned C01-5 zero-instrumentation scanner (a banned token embedded in the name); the export is `entryIsUnnamed` in the module and both Node scaffolds — semantics byte-identical (checklist corrections log item 6).
- Scaffold-oracle corrections (DEV-phase; checklist corrections log item 5): U01-2/U01-3 composed their absence/whitespace arms over the RICH base fixture (masked at RED by the missing-module loader assertion); fixed with the shared `absentSnapshot61` helper + added oracle-sanity asserts — nothing weakened.
- Locked at implementation (recorded per the brief): a NEW LANDING (param-change re-read) resets the selection to Tell a friend and recomposes ("pre-selected on EVERY open" = every landing); a re-tap of the selected row keeps the selection and recomposes deterministically; a disabled target never takes the press; the unreachable post-commit `snapshot === null` state renders bare chrome (never-blank rule).
- Size-watch (readiness gate 10 baseline): `share.tsx` 34 → 264 (+230, slightly above the +150–220 estimate — the body carries the readability gate, the radio rows with merged-element semantics, the seam, and all three arms; no standing file-size gate); `en.ts` 343 → 362; `share.render.test.tsx` 748 → 776; NEW `share-decisions.ts` 173; scaffolds `share-decisions.atdd.test.ts` 464 → 490, `share-decisions-sqlite.atdd.test.ts` 297 → 293.
- Lane results (positive authoritative totals; digests in the evidence store): Node 463/463 · render 503/503 (34 suites) · full unit 558/558 · `turbo run lint typecheck` 13/13 · integration PASS (including the RG-3 sibling gates green untouched). E2E not applicable (no device/browser lane in 6.1; native AT/spoken-output/ARM evidence stays pending/no-claim).
- Environment note: the fresh worktree lacked the gitignored BMAD generated state (`.opencode/commands`, `.agents/skills`); the first integration run failed at `test-bmad-toolchain.sh` on exactly that gap. Materialized from the canonical main checkout and pin-verified by `install-bmad.sh verify` (owner script, verify-first); the recorded green integration run follows. No tracked file changed because of it.
- RED-era `3.1-INT-011` collateral RESOLVED (the guard-listed `content.test.ts` now executes cleanly standalone with the four cells landed).
- Remediation wave 1 (2026-09-20, frozen route `synthetic/hf:zai-org/GLM-5.3-Flash`; before HEAD `037e805e…`): fixed ALL FOUR blocking MEDIUMs + the sanctioned riders — (1) the disabled buy row's frozen reason now rides the host's composed accessible name (both frozen cells verbatim, punctuation-only join; named rows stay reason-free; C02-7 pins the composed name, C02-4 carries the explicit named-state reason); (2) U01-1 rewritten over the fact-stripped base + the one-real-fact/whitespace-others row, killer-proven by planting the name_override-only mutant (RED 463/464 with exactly U01-1 failing on `{"distillery":"Ardbeg"}`) then reverting (green 464/464) — checklist corrections log item 7; (3) C02-3's six arms (missing/rejected/3 unreadable + the NEW fail-closed-module-error arm) now prove exclusivity, the never-rendered `ERR_ENTRY_NOT_FOUND`, and exactly-one-back routing; (4) C02-7's named control is an isolated tree pinning disabled:false/selected:false + reason-free; riders: the page-level fail-closed `TypeError` catch funnels into the existing error arm (availability computed at COMMIT, never at render; the module contract untouched — C02-3's malformed-identity-fact arm), `SHARE_BUY_REASON_KEY` demoted to module-local (zero external consumers, grep-confirmed), C02-2b pins the gate-never-resets hold, U01-7 adds the runtime-import source census (teeth-proven), and the projection-aliasing consumer obligation is RECORD-ONLY (AGENTS.md Share flow contract + Dev Notes boundary above; `pickFields` semantics unchanged). Lane results: Node 464/464 (+1 U01-7) · render 505/505 (+1 C02-2b) · full unit 559/559 · lint/typecheck 13/13 · integration PASS; e2e not applicable (no device/browser lane). Evidence: `verification-story-6-1-remediation-w1.md` + `story-6-1-rem1-*.log`.

### File List

- `apps/mobile/src/data/share-decisions.ts` (NEW — the pure/copy-free/store-free decision module)
- `apps/mobile/app/entry/[id]/share.tsx` (stub body replaced by the verified share body; 4.6 chrome preserved)
- `apps/mobile/src/strings/en.ts` (additive Story 6.1 cells + the 6.1 tombstone comment)
- `apps/mobile/app/entry/[id]/share.render.test.tsx` (C02-6 seam-spy injection + extension; RPIN-1 re-pin; RED framing retired)
- `apps/mobile/src/data/share-decisions.atdd.test.ts` (sanctioned rename + U01-2/U01-3 oracle correction)
- `apps/mobile/src/data/share-decisions-sqlite.atdd.test.ts` (sanctioned rename)
- `_bmad-output/initiative-forgetfuldrinker/tickets/epic-share-tips-frida-can-act-on/tickets/story-share-entry-point-three-targets-plan.md` (Tasks/Dev Agent Record/File List)
- `_bmad-output/test-artifacts/atdd-checklist-6-1-share-entry-point-three-targets.md` (corrections log items 5–6)
- `_bmad-output/test-artifacts/verification-story-6-1-implementation.md` (NEW — the implementation verification record)
- `AGENTS.md` (DOX pass: the new Share flow contract section)
- Remediation wave 1 additions: `apps/mobile/app/entry/[id]/share.tsx` (composed accessible name + page-level fail-closed catch/commit-time availability), `apps/mobile/src/data/share-decisions.ts` (SHARE_BUY_REASON_KEY demoted to module-local), `apps/mobile/src/data/share-decisions.atdd.test.ts` (U01-1 fact-stripped rewrite + U01-7 census), `apps/mobile/app/entry/[id]/share.render.test.tsx` (C02-3 exclusivity/routing/fail-closed arms, C02-7 isolated named tree + composed-name pins, C02-2b gate-hold arm, C02-4 rider pin), `AGENTS.md` (Share flow contract w1 clauses), `_bmad-output/test-artifacts/atdd-checklist-6-1-share-entry-point-three-targets.md` (corrections log items 7–14), `_bmad-output/test-artifacts/verification-story-6-1-remediation-w1.md` (NEW), this story file (Dev Notes boundary + Dev Agent Record + File List).


### Merge close record (2026-09-20)

- Ruling 1 of 3: **ACCEPT** (fresh primary-medium judge leaf, `synthetic/hf:zai-org/GLM-5.3-Flash`; no installed `bmad-release-judge` skill — judge-brief-shape substitution recorded, Epic 5 precedent). Packet + CI observation: `.git/implementation-loop-015/evidence/story-6-1-finalize-packet.json`, `story-6-1-ci-observation.json` (Actions pause: `.github/workflows/` empty at candidate, 7 dormant definitions under `.github/workflows-disabled/`, expected-empty == observed-empty checks, empty-set protection proof per the 2026-09-06 rule). Six binding judge conditions honored in this close record and the archive.
- Smoke-receipt correction of record (honesty obligation): the close-gate `close-smoke` receipt labeled an environment defect — maestro v2.10.0 IS installed at `/home/node/.maestro/bin/maestro`, absent from PATH only — as `not-applicable`/`PRECONDITION-MISSING`. That mislabel was invalid evidence and is superseded by receipt `close-smoke-corrected` (PASS, maestro rc=0, 7/7 asserted strings from `.maestro/shell-smoke.yaml`, COLD_START_TO_INTERACTIVE_MS=2646) at the same candidate HEAD `980c5a8`; both receipts retained as historical evidence (never collapsed into erasure). The first corrected-PATH attempt hit one transient cold-boot stall; a per-step diagnostic proved install/clear/resolve/start healthy and the documented house knob `SHELL_COLD_OPEN_ADB_BUDGET=120` was applied. Device contract held throughout (Pixel_9_Pro_XL_015 at emulator-5554, reverse 8081->8015, ownership probes, no shared-ADB lifecycle management).
- Close gate at candidate `980c5a8`: turbo 19/19 - unit 559/559 - render 505/505 (34 suites) - integration 71/71 == 71 inventory - APK chain (prebuild + assembleDebug) - smoke PASS (corrected receipt). Development-integrity merge only — no release-qualification claim: RQ-4.1 and the fail-closed representative-ARM publish posture remain untouched and unconsumed.
- Merge: PR #664 rebase-merged; landed `6f6210b8d2b6f26a7436a088079bcbaf974db180` on `main`; candidate tree == landed tree proven (`82bd6d3a...`). Post-merge full gate on `main` at landed: turbo 19/19 (0 cached) - unit 559/559 - render 505/505 (34 suites) - integration 71/71 == inventory - smoke PASS (7/7 strings, COLD_START_TO_INTERACTIVE_MS=2688; candidate APK reuse by proven tree identity, 4.7 precedent).
- Residual advisory carried past merge (judge condition): `u01-7-teeth-matcher-unbound` (LOW, non-blocking, w2 test-quality) — planted-teeth probes should bind the same matcher artifact the production census scans; recorded here, never dropped with the review packets, never silently promoted to remediation. The projection-aliasing RECORD-ONLY obligation pointer (AGENTS.md Share flow contract) remains intact.


## Original story contract

As a user,
I want to share an entry only from the entry itself, choosing among three honest purposes,
so that what I send always starts from the real record and never from memory.

**Requirements grounded:** FR-35 (Share-Out entered only from Entry Detail; receives entry ID, re-reads from the local store; flow reads entries only, never writes; session-local payload edits never touch the store) · FR-36 (radio targets: Tell a friend — default, pre-selected every open, no target memory · Ask AI · find similar · Ask AI · buy this bottle; payload recomposes instantly and locally; buy-this-bottle disabled with inline reason "needs a logged name" when the entry is unnamed; session-local edits never carry across a target switch) · "Unnamed" defined (ARCHITECTURE §9, OQ-9 defaults): the entry carries no real naming fact (no name_override, no distillery, no expression); the derived `Untitled {Type}` fallback does not qualify as named · the share flow collects no telemetry, including no analytics on target choice (PRD §4.6 privacy posture; NFR-13) · UX-DR9 (radio-row target switch built page-local).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — entry-point integrity, read-only, default-target, and disabled-reason tests exist and fail before implementation.

**Acceptance Criteria:**

**Given** an open Entry Detail
**When** Share is invoked
**Then** the share flow opens with the entry ID only, re-reads from the store, and can be entered from nowhere else (negative test); the flow performs no writes and session-local edits never touch the store
**And** the three radio targets render with Tell a friend pre-selected on every open (no target memory), target switches recompose the payload instantly and locally, buy-this-bottle is disabled with the inline reason "needs a logged name" (frozen verbatim) when the entry is unnamed — and the other two targets remain available, with find-similar composing from type/origin/tags alone (FR-36) — and edits never carry across a target switch

**Out of scope:** payload template content (6.2), preview bubble (6.3), send mechanics (6.4).
