# Story 5.2: Locked Thresholds & Five Data-Driven States

Status: ready-for-dev

## Story

As a user,
I want the page to say only what my data actually supports, in the framing my entry count has earned,
so that I can trust its claims the way I trust my own notes.

**Requirements grounded:** FR-30 (threshold policy locked — PATTERN FLOOR = 3: no interpretive claim without ≥3 supporting entries, independent floors per subsection, the number 3 never in user-facing copy; FULL VIEW = 10: only threshold copy may mention; Observations — raw counts labeled as counts — allowed at any entry count) · FR-31 (five states: Full 10+ — headline claim + ranked claims · Emerging 3–9 — early-signal framing with "so far", visually separated from tallies · Near-empty 1–2 — statement + counts + single "Log a pour" CTA, no headline/claims · Zero entries — near-empty minus counts · Derivation failure — `ERR_PALATE_DERIVE_FAILED` quiet error + Go to Catalog) · NFR-9 · UX-DR6 (evidence-or-silence for palate claims).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — floor-enforcement, per-subsection independence, copy-gate, and all five state tests exist and fail before implementation.

## Acceptance Criteria

**Given** the derivation engine from 5.1
**When** entry counts vary across fixtures (0, 1–2, 3–9, 10+)
**Then** the page renders exactly the matching state — Full (headline + ranked claims), Emerging ("Early signal from {n} pours:" context line + "so far" inside the headline, plus Observations and the sharpening line, patterns visually separated from tallies — not a shrunken Full view), Near-empty (statement + counts + single "Log a pour" CTA), Zero (near-empty minus counts) — with no interpretive claim below 3 supporting entries in any subsection (independent floors) and Observations shown as raw counts labeled as counts at any count
**And** a copy gate proves the number 3 never appears in user-facing copy and only threshold copy may mention 10
**And** all palate framing copy renders verbatim and is marked FROZEN (UX-DR6): context line "From your {n} pours:" (Full) / "Early signal from {n} pours:" (Emerging) · sharpening line (Emerging only) "The picture sharpens as you log — around 10 pours it gets genuinely interesting." · Observations label "So far, in counts" · near-empty statement "Your palate emerges from what you log." + "{n} pours logged · {k} Loved" + "Log a pour"

**Given** a derivation failure
**When** the engine throws
**Then** `ERR_PALATE_DERIVE_FAILED` renders as a Quiet Error with the frozen verbatim notice "Your pours are still here — the palate view couldn't be drawn." + "Go to Catalog" (NFR-9 locked form) — never a blank page, code never user-visible

**Out of scope:** evidence rendering detail (5.3), claim navigation (5.4), milestone (5.5).

## Tasks / Subtasks

- [ ] Task 1: TEA ATDD red scaffolds — floor-enforcement, per-subsection independence, copy-gate, and all five state tests exist and FAIL before implementation (AC: 1, 2 — interleave contract)
  - [ ] Node-lane red suite for the threshold/state decision module (5.2-UNIT-001/002 contract): exact boundaries 0/1/2/3/9/10/11, independent per-subsection floors (cross-subsection fixtures: one subsection at 2 supporting + another at 3+ — the below-floor one mutes only itself), Observations allowed at any count (incl. 1 and 2), failure → derivation-failure arm — run red through `scripts/dev/test-unit.sh --filter=mobile`
  - [ ] Render-lane red arms for the five-state render matrix + failure arm (5.2-COMP-001/002 contract) through `scripts/dev/test-unit.sh --render --filter=mobile`
  - [ ] Copy-gate red arm: planted violations (a literal `3` in user-facing copy; a `10` outside threshold copy) RED with a named `VIOLATION:` (gate `--selftest`/planted-violation precedent)
- [ ] Task 2: App-side threshold/state decision module (AC: 1)
  - [ ] NEW `apps/mobile/src/data/palate-states.ts` — pure, copy-free, store-free page-side decisions: PATTERN FLOOR = 3 applied INDEPENDENTLY per subsection, FULL VIEW = 10, the five-state mapping (Full 10+ / Emerging 3–9 / Near-empty 1–2 / Zero 0 / failure), failure mapping; sibling precedent `edit-form-decisions.ts` / `catalog-search.ts`; thresholds NEVER enter `packages/domain`
  - [ ] Node-lane unit tests co-located: 5.2-UNIT-001 (threshold policy, per-subsection independence, Observations-at-any-count, 5.1 engine output consumed unmodified) + 5.2-UNIT-002 (exact boundary mapping; failure → derivation-failure arm)
- [ ] Task 3: Five-state page body over the preserved 5.1 seam (AC: 1)
  - [ ] Modify `apps/mobile/app/(tabs)/palate.tsx`: render exactly the matching state from the decision module — Full (headline + ranked claims), Emerging ("Early signal from {n} pours:" context line + "so far" inside the headline + Observations + sharpening line, patterns visually separated from tallies — NOT a shrunken Full view), Near-empty (statement + counts + single "Log a pour" CTA, no headline/claims), Zero (near-empty minus counts)
  - [ ] First-commit gate (4.4 `firstReadLanded` precedent): pre-first-read-commit renders the bare 2.4 chrome — never a false Zero/Near-empty; the flag is monotonic (never resets), so return-focus re-reads hold the previous display-only result until the suppressed commit
  - [ ] "So far, in counts" Observations label renders as raw counts labeled as counts at ANY entry count; a subsection below floor is muted ONLY in its own interpretive claim — never mutes a compliant subsection, and Observations still render while the interpretive claim is withheld
  - [ ] Near-empty CTA: shared `CtaButton` `empty-state` variant consumed UNMODIFIED with a DISTINCT new string key (catalogEmptyLogCta precedent — byte-identical wording to `logActionLabel`, own key) → `/log/new`
  - [ ] Preserve byte-identically: 2.4 chrome (scroll registration, group chrome, one plain ScrollView), recompute-on-every-open, stale suppression, and the copy-free container mount-when-result-exists rule
- [ ] Task 4: Frozen copy cells (AC: 1 And)
  - [ ] `apps/mobile/src/strings/en.ts` ADDITIVE: the seven new frozen cells (Dev Notes list) — each byte-frozen per UX-DR6; `errorPalateDerive`/`errorPalateDeriveAction` already exist and are consumed, never re-added
  - [ ] `apps/mobile/src/strings/content.test.ts`: pin the new cells verbatim (L36 precedent)
- [ ] Task 5: Copy gate (AC: 1 And)
  - [ ] NEW `scripts/gates/check-palate-copy-thresholds.sh` + `scripts/gates/lib/check-palate-copy-thresholds.mjs` (house wrapper+lib gate shape; Unicode letter/number digit semantics per `check-externalized-strings.mjs` mechanics): proves the number 3 NEVER appears in user-facing copy and only the whitelisted threshold cell(s) may mention 10 — word-boundary digit semantics (a `10` inside `100` neither false-REDs nor false-passes); scan scope = production app sources + `packages/ui-native/src`, never test files
  - [ ] `--selftest` closed cases + planted-violation arm exiting non-zero with named `VIOLATION:`; non-vacuous counters; auto-picked by the integration wrapper's `check-*.sh` glob and `scripts/check-all.sh` — NO workflow registration (owner-approved Actions pause preserved)
- [ ] Task 6: Failure arms (AC: 2)
  - [ ] Engine-throw arm: `ERR_PALATE_DERIVE_FAILED` renders as a Quiet Error with the frozen `errorPalateDerive` + `errorPalateDeriveAction` (NFR-9 locked form) — never a blank page, code never user-visible; "Go to Catalog" navigates (no params)
  - [ ] Store-read failure arm (pinned decision in Dev Notes): consumes the existing `errorStoreRead`/`errorStoreReadAction` pair — its OWN arm, never the derivation pair
  - [ ] Both arms share the hold rule: a failure with a held previous result stays display-only; a Quiet Error renders only when no result is held; no auto-retry (recovery is exactly one user-initiated action)
- [ ] Task 7: Terminal loop step (loop canon)
  - [ ] Truncated wrappers green: `scripts/dev/test-unit.sh --filter=mobile` (Node lane) + `--render --filter=mobile` (render lane) + `--filter=domain` (5.1 regression only) + `scripts/dev/test-integration.sh` (auto-picks the NEW copy gate AND `check-palate-derivation-performance.sh`, which MUST stay green and untouched)
  - [ ] Biome lint/format, TS typecheck, turbo build `--force`; DOX pass over changed paths (root AGENTS.md Palate derivation contract gains the 5.2 clauses); commit in the story worktree

## Dev Notes

### Architecture compliance

- **Thresholds/states are NOT engine work (epic contracts 1/7; root AGENTS.md Palate derivation contract):** 5.2 consumes `derivePalate`'s locked structured-claims output additively and never forks it; `packages/domain` stays pure/copy-free/policy-free — PATTERN FLOOR, FULL VIEW, state mapping, and ALL framing copy live app-side. Zero domain logic edits (at most additive type-only consumption; recommend zero edits).
- **NFR-9 one-code-per-surface:** the locked error vocabulary is never extended; each failure surface renders its own frozen Quiet-Error pair with codes never user-visible. **UX-DR6:** all palate framing copy is frozen verbatim, factual/blame-free, evidence-or-silence.
- **Externalized-strings + copy gates:** every new rendered word/cell is an externalized `en.ts` cell (typed accessor contract — typos are compile errors); shared components stay copy-free (`check-externalized-strings.sh` contract). The number 3 must NEVER appear in user-facing copy; ONLY threshold copy (the sharpening line) may mention 10 — the copy gate proves both.
- **Claim honesty boundaries:** claims come from the engine's structured output only — the page never invents interpretive wording, never fabricates claims below floor, and never mutates what the engine returned. Claim ROW evidence detail (fractions, `{Tag} — {k} of {n} Loved`) is 5.3's; 5.2 renders headline + ranked claims without evidence ornaments.
- **Layering/DS:** UI → services → domain → data one-way deps; `CtaButton` and `QuietError` consumed UNMODIFIED from `packages/ui-native`; no new DS component (the claim row is 5.3's page-local build per UX-DR9 — do NOT promote anything to `packages/ui-native`).

### Readiness note (pinned judgment)

- Readiness verdict (evidence: `/workspace/.git/implementation-loop-015/evidence/story-5.2-readiness.json`): scopeApproved=true, concurrency=false, splitRequired=false. Five states + copy gates are ONE presentational surface over ONE page seam (`palate.tsx`) driven by ONE pure state-decision function and ONE frozen copy set; the copy gate is meaningless detached from the copy it gates. **NO state-transition table is required** — the story contains no durability/concurrency/persistence content (the palate view reads and never writes; recompute semantics are inherited unchanged from 5.1).

### Verified repo facts (read before writing — do not re-derive)

- `packages/domain/src/palate.ts` (211 lines) exports the locked `PalateDerivation` shape: `flavor.families[]` (per-family `{family, observations, tags}` in first-discovery order), `flavor.leaning: string | null` (UNIQUE max), `intensity[]` over exactly `sweetDry`/`lightFull`/`smoothPunchy` — consumed additively, never forked.
- `ERR_PALATE_DERIVE_FAILED` already exists (`packages/domain/src/errors.ts` L20, locked vocabulary) — never re-added.
- Frozen Quiet-Error cells already exist in `apps/mobile/src/strings/en.ts`: L269 `errorPalateDerive` ("Your pours are still here — the palate view couldn't be drawn."), L270 `errorPalateDeriveAction` ("Go to Catalog") — pinned verbatim at `content.test.ts` L36. Also present: L281-282 `errorStoreRead`/`errorStoreReadAction`, L112 `palatePlaceholderBody` (2.4 placeholder cell), L28 `logActionLabel` + L76 `catalogEmptyLogCta` (the distinct-key CTA precedent).
- `apps/mobile/app/(tabs)/palate.tsx` (106 lines) holds the 5.1 body: recompute-on-every-open (`useFocusEffect` mount + focus return), cancelled stale suppression, one read→map→derive pass over the `palate-read.ts` seam, failure holding the previous result display-only ("the failure arm is 5.2's"), and the copy-free `palate-derivation-result` container mounted exactly when a result exists. Empty/failure arms and all framing copy are 5.2's.
- Sibling decision-module precedent confirmed on disk: `apps/mobile/src/data/edit-form-decisions.ts`, `apps/mobile/src/data/catalog-search.ts`, `apps/mobile/src/data/palate-read.ts` — the NEW `palate-states.ts` joins them (pure, Node-testable, page-consumed).
- `scripts/gates/check-palate-derivation-performance.sh` exists and MUST stay green and untouched (epic contract 6: strictly < 100 ms over the 2.6 v1-volume 512 fixture; development-integrity lane only — never device/frame evidence; Story 4.1 retained receipts and `RQ-4.1` machinery untouched and unconsumed). `scripts/dev/test-integration.sh` L9 globs `scripts/gates/check-*.sh`, so a new gate is auto-picked.
- Shared `QuietError` component exists (`packages/ui-native/src/components/quiet-error.tsx`); `CtaButton` empty-state variant exists (4.4 precedent).

### Pinned design decision: store READ failure error surface

- **Decision:** a store READ failure (the `palate-read.ts` seam rejecting/failing) consumes the EXISTING `errorStoreRead`/`errorStoreReadAction` pair in its OWN arm. The derivation-failure arm (`errorPalateDerive`/`errorPalateDeriveAction`, `ERR_PALATE_DERIVE_FAILED`) renders ONLY when the derivation engine itself throws — exactly what the epic AC block defines ("Given a derivation failure / When the engine throws").
- **Reason (auditable):** (1) NFR-9 one-code-per-surface — `ERR_STORE_READ_FAILED` and `ERR_PALATE_DERIVE_FAILED` are distinct locked codes; funneling a read failure into the derivation arm would render copy that is literally false (the pours did not fail derivation — the record could not be read) and would leave `ERR_STORE_READ_FAILED` unreachable on this page. (2) House precedent — 4.4 Catalog renders the identical failure class with `errorStoreRead`/`errorStoreReadAction` and one user-initiated Try-again re-read; the palate read seam rejects malformed rows exactly as the 4.1/4.2 Catalog boundary, so the same class gets the same pair. (3) The root AGENTS.md contract's "read/derivation failure holds the previous result (the failure arm is 5.2's)" assigns the failure HANDLING to 5.2 — it does not merge the two surfaces into one error copy. (4) Implementation note: the current 5.1 body funnels read and derive failures through ONE catch (palate.tsx L74); 5.2 distinguishes the two classes at that seam and routes each to its own frozen pair, keeping the shared hold rule (previous result stays display-only; Quiet Error only when no result is held; no auto-retry).

### Frozen copy cells to ADD (each a distinct en.ts key; byte-frozen per UX-DR6)

- Context line (Full): `From your {n} pours:`
- Context line (Emerging): `Early signal from {n} pours:`
- Sharpening line (Emerging only; THE sole threshold cell allowed to mention 10 — the copy gate's whitelist names it): `The picture sharpens as you log — around 10 pours it gets genuinely interesting.`
- Observations label: `So far, in counts`
- Near-empty statement: `Your palate emerges from what you log.`
- Near-empty counts template: `{n} pours logged · {k} Loved`
- Near-empty CTA (distinct key; byte-identical wording to `logActionLabel`, never reusing that key): `Log a pour`
- Consumed, never re-added/reworded: `errorPalateDerive`, `errorPalateDeriveAction`, `errorStoreRead`, `errorStoreReadAction`.
- Key names above are the AC-pinned texts; final key naming is the dev agent's under the typed accessor contract, but the CTA must be a DISTINCT key (catalogEmptyLogCta precedent) and the copy gate's 10-whitelist must name the actual sharpening-line key chosen.
- Bounded headline gap (explicit): the AC pins "so far" inside the Emerging headline and the seven cells above, but not the headline-claim template's full text. Compose headline claims from the engine's structured leaning only, through externalized frozen template cell(s) added additively to `en.ts` and pinned verbatim in `content.test.ts` (same freeze discipline); never hard-code copy, never mention counts below the floor, never mention 3 anywhere in user-facing copy.

### Testing requirements

- **Interleave is binding:** the red families (floor-enforcement, per-subsection independence, copy-gate, all five states) are committed and observed FAILING through the truncated wrappers before implementation; a committed RED scaffold counts as a freeze receipt only after at least one execution.
- **Node lane (decision module):** `scripts/dev/test-unit.sh --filter=mobile` — 5.2-UNIT-001/002 + content pins + `palate-read` regression.
- **Render lane (state matrix):** `scripts/dev/test-unit.sh --render --filter=mobile` — 5.2-COMP-001 five-state matrix + 5.2-COMP-002 failure arm + preserved 5.1 recompute/derivation-spy re-pins.
- **Copy gate (integration lane):** `scripts/dev/test-integration.sh` auto-picks the NEW `scripts/gates/check-palate-copy-thresholds.sh` via the `check-*.sh` glob and re-runs `check-palate-derivation-performance.sh` (must stay green/untouched); the CI-behavior remote-mutation arm stays dormant under the owner-approved Actions pause.
- **Domain regression only:** `scripts/dev/test-unit.sh --filter=domain` — the locked 5.1 output-shape suite stays green (E5-R07); zero domain edits intended.
- Positive authoritative counts required — skipped/zero-work/missing-prerequisite/partial runs are never green. No browser/device matrix and no native/device lane in this story (readiness evidenceCost); no database evidence (no store/schema changes); component simulations never establish native claims. Never touch Story 4.1 retained receipts or `RQ-4.1` machinery.

### Project Structure Notes

- New: `apps/mobile/src/data/palate-states.ts` (+ co-located Node-lane test), `scripts/gates/check-palate-copy-thresholds.sh` + `scripts/gates/lib/check-palate-copy-thresholds.mjs` (+ a small `scripts/tests/` addition ONLY if the planted-violation arm is exercised via a wrapper test rather than a `--selftest` flag).
- Modified: `apps/mobile/app/(tabs)/palate.tsx` (five-state body over the preserved seam), `apps/mobile/src/strings/en.ts` (additive cells), `apps/mobile/src/strings/content.test.ts` (verbatim pins), `apps/mobile/app/(tabs)/palate.render.test.tsx` (extend; keep the 5.1 recompute/derivation-spy pins).
- NOT touched: `packages/domain` logic (no threshold/copy leakage), `packages/ui-native` (CtaButton/QuietError consumed UNMODIFIED; claim row is 5.3's page-local build), `palate-read.ts` (read seam unchanged), the shared Catalog SELECT + `RQ-4.1` machinery, Story 4.1 retained receipts, workflow files.
- No schema/migration change, no new dependencies (workspace-only; no lockfile ratchet).

### References

- [Source: epics.md#Story-5.2] L1083-1105 — verbatim story, requirements grounding, interleave contract, ACs, out-of-scope (quoted byte-for-byte above).
- [Source: epics.md] L80 (FR-30), L82 (FR-31), L138 (NFR-9), L198 (UX-DR6); Epic 5 goal L1058.
- [Source: _bmad-output/test-artifacts/test-design-epic-5.md] rows 5.2-COMP-001 (L116), 5.2-UNIT-001 (L128), 5.2-UNIT-002 (L129), 5.2-COMP-002 (L130); E5-R01 (L62), E5-R07, E5-R10.
- [Source: AGENTS.md (root)] Palate derivation contract · User-facing copy gate · Derived entry naming contract · Catalog listing contract (byte-frozen SELECT / RQ-4.1) · token-optimized protocol.
- [Source: project-context.md] Palate derivation (AD-6: PATTERN FLOOR internal-only, FULL VIEW threshold-only) · locked error vocabulary · copy freeze.
- [Source: _bmad-output/implementation-artifacts/5-1-pure-palate-derivation-engine.md] previous-story intelligence: recompute harness, read seam, hold-rule comment ("the failure arm is 5.2's").

## Dev Agent Record

### Agent Model Used

(filled by dev at implementation)

### Debug Log References

### Completion Notes List

- Ultimate context engine analysis completed - comprehensive developer guide created

### File List
