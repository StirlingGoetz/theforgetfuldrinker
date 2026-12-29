---
ticket: 1
type: feature
status: done
---

# Story 5.1: Pure Palate Derivation Engine

Original build status: done

## Story

As a user,
I want my palate computed fresh from my record every time I look, reading and never writing,
so that what it shows is always derived from exactly what I've logged — nothing cached, nothing invented.

**Requirements grounded:** FR-29 (palate view computed by reading entries only; never writes; recomputed on every open — no caching; no spinner, no pull-to-refresh; < 100 ms at v1 volumes; leanings from flavor-family groupings, not raw tag counts; unset sliders never counted) · retired-taxonomy exclusion (derivation ignores tag ids absent from the currently bundled lexicon entirely — no floor support, no leanings, no observations; ARCHITECTURE §6/§8) · Pure domain packages (`derivePalate` in `packages/domain`, plain-Node testable — AD-2/AD-6) · NFR-11 (< 100 ms budget — gate wired via the 2.6 harness) · NFR-3.

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — purity, recompute, family-grouping, unset-exclusion, retired-value-exclusion, and budget tests exist and fail before the engine is written.

## Acceptance Criteria

**Given** the domain package and catalog fixtures
**When** `derivePalate` is implemented
**Then** it reads entries only and writes nothing (purity test), computes leanings from flavor-family groupings rather than raw tag counts, never counts unset sliders, and ignores retired taxonomy values (tag ids absent from the bundled lexicon) entirely — no floor support, no leanings, no observations
**And** the Palate page recomputes on every open with no caching, no spinner, and no pull-to-refresh — during async recomputation the previous result renders as display-only (ARCHITECTURE §8), so no spinner and no blank frame

**Given** v1-volume fixtures from 2.6
**When** the derivation benchmark runs in the perf harness
**Then** derivation completes within the < 100 ms budget and the CI gate fails on regression

**Out of scope:** thresholds, states, evidence rendering (5.2–5.3), navigation (5.4), milestone (5.5).

## Tasks / Subtasks

- [ ] Task 1: TEA ATDD red scaffolds — six families exist and FAIL before the engine is written (AC: 1, 2)
  - [ ] Node-lane red suite for the `derivePalate` contract: purity, family-grouping, unset-exclusion, retired-value-exclusion (co-located `packages/domain/src/palate.test.ts` RED scaffold or a pinned red describe) — run red through `scripts/dev/test-unit.sh --filter=domain`
  - [ ] Budget red arm: `judgeDerivationBudget` strict-less-than semantics (exactly 100 ms is RED; negative/NaN fail closed) + planted-regression arm proving the gate REDs over budget
  - [ ] Recompute red arm: Palate page recompute-on-every-open discipline (mobile render lane, `scripts/dev/test-unit.sh --render --filter=mobile`)
- [ ] Task 2: Implement `derivePalate` in `packages/domain` (AC: 1)
  - [ ] New `packages/domain/src/palate.ts` + co-located plain-Node test; export type + function through `packages/domain/src/index.ts` public entry only
  - [ ] Pure/store-free/RN-free/copy-free: caller-injected tag→family mapping (entry-name/catalog-search injection precedent); defensive `TypeError` on malformed inputs (entry-name.ts precedent); reads entries only, writes nothing
  - [ ] Leanings from flavor-family groupings, never raw tag counts; unset sliders (explicit `null`) never counted, `0` is a value; tag ids absent from the injected lexicon mapping ignored entirely — no floor support, no leanings, no observations
- [ ] Task 3: Palate page recompute discipline (AC: 1 And)
  - [ ] Replace the placeholder body in `apps/mobile/app/(tabs)/palate.tsx`; PRESERVE the 2.4 chrome (scroll registration, group chrome, ScrollView) byte-identically
  - [ ] Recompute on every open/focus — no caching, no spinner, no pull-to-refresh, no RefreshControl anywhere; during async recompute the previous result renders display-only (no blank frame)
- [ ] Task 4: Derivation budget gate — regression-failing, development-integrity lane (AC: 2)
  - [ ] New `scripts/gates/check-palate-derivation-performance.sh` (+ `.mjs`/stdlib lib under `scripts/gates/lib/` per gate shape) — auto-picked by `scripts/dev/test-integration.sh`'s `scripts/gates/check-*.sh` glob and `scripts/check-all.sh`
  - [ ] Benchmark over the 2.6 harness public surface (`generateCatalogFixture` at v1 volume, `judgeDerivationBudget` STRICT `< 100 ms` from `packages/test-utils`); gate fails on regression (planted-regression red arm), non-vacuous counters, `VIOLATION:` per offender
  - [ ] Development-integrity benchmark lane ONLY — no native/device/frame path, no `--require-native`-style claims; pure computation runs headless
- [ ] Task 5: Terminal loop step (loop canon)
  - [ ] Truncated wrappers green (`test-unit.sh` Node lane + `--render`, `test-integration.sh` including the new gate), Biome lint/format, TS typecheck, turbo build `--force`
  - [ ] DOX pass over changed paths; commit in the story worktree

## Dev Notes

### Architecture compliance

- **AD-2/AD-6 (pure domain):** `derivePalate(entries) → claims` is a pure function in `packages/domain` — reads only, never writes; same entries in, same claims out, forever (ARCHITECTURE §8:149-151). Plain-Node testable: domain imports nothing outside itself — `scripts/gates/check-purity.sh`'s scanned set `{domain, validation, design-tokens}` bans expo/@expo/react-native imports (verified: `scripts/gates/lib/check-purity.mjs`).
- **ARCHITECTURE §6 (bundled data / retired taxonomy):** flavor tags are a closed lexicon; entries referencing retired values are preserved as-is, never migrated (NFR-14). Derivation ignores tag ids absent from the currently bundled lexicon entirely: no floor support, no leanings, no observations — old data never fabricates new claims (§6:126).
- **ARCHITECTURE §8 (honesty contract mechanics for 5.1):** leanings compute from flavor-family groupings, not raw tag counts (§8:158); unset sliders are never counted (§8:159); budget < 100 ms at v1 volumes — the single full scan over ≤ thousands of rows is trivially within it (§8:160). PATTERN FLOOR (3) / FULL VIEW (10) enforcement and Observations rendering are 5.2's — 5.1 implements none of the threshold policy.
- **NFR-11 (epics.md:142):** palate derivation < 100 ms at v1 volumes — a requirement, not a hope. **NFR-3 (epics.md:126):** offline-always; no loading state ever waits on a network; no pull-to-refresh — all derivation local.
- **Layering:** UI → services → domain → data, one-way deps down; screens never query Drizzle directly. `packages/domain` cannot import `apps/mobile` code — the flavor lexicon/family mapping must be **injected** by the caller (house precedent: `deriveEntryName`'s caller-owned `typeLabel`/template injection; `filterCatalogRows`'s caller-injected display mappings). Domain owns no visible-language copy (Derived entry naming contract) — 5.1's engine returns structured claims; ALL framing copy is 5.2's frozen-copy job.

### Verified repo facts (read before writing — do not re-derive)

- `packages/domain/src/entry-name.ts` (33 lines) is the pure-module precedent: explicit input type, defensive `TypeError` on blank/missing template parts, caller owns wording; `index.ts` re-exports through the public entry; `entry-name.test.ts` runs in the plain-Node lane. `ERR_PALATE_DERIVE_FAILED` already exists in the locked error vocabulary (`packages/domain/src/errors.ts`; exported via `index.ts`) — 5.1 must NOT re-add it, and its Quiet-Error UI is 5.2's failure arm, not this story.
- `packages/test-utils` public entry (verified exports): `generateCatalogFixture` / `censusCatalogFixture` (deterministic plain-Node fixture generator, `count` parameterized, default 512 = the ≥500 floor used by the 4.1 catalog perf work — "v1 volumes" precedent), `judgeDerivationBudget(wallTimeMs)` (pinned `DERIVATION_BUDGET_MS = 100`, STRICT less-than — exactly 100 ms is RED; negative/NaN fail closed; comment: "E5 inherits this verbatim"), `judgeFps`/`installFrameTimingHook` (E4's lane, NOT this story), `createRecordingStoreHarness` (injected-seam recording-double pattern). The 2.6 forward-consumer contract (story file §Capability map, E5 row) names exactly this surface for wiring the < 100 ms gate.
- `apps/mobile/app/(tabs)/palate.tsx` (37 lines, current state): Story 2.4 placeholder — `tabTopScrollRegistry.registerTabTopScroll("palate", …)` on focus / unregister on blur, centered `ScrollView` + `strings.palatePlaceholderBody`. Its own header says: "E5 replaces the body; the scroll registration + group chrome stay." Preserve both.
- Flavor families: `apps/mobile/src/data/flavor-options.ts` validates the bundled lexicon (`apps/mobile/src/assets/data/flavor-lexicon.json` — starter-10 + 7 families, closed `family` enum) and projects `families` groupings from `FLAVOR_FAMILIES`; retired tags never become choices. The caller resolves each stored tag id against this validated projection and injects the resulting id→family mapping into `derivePalate`; ids that do not resolve (retired/unknown) are ignored entirely by the engine.
- Entries data: `flavor_tags` is JSON text in the `entries` row (validated at the read boundary per the catalog-read contract — malformed rows reject exactly as 4.1); both intensity sliders are nullable columns — explicit `null` = unanswered, `0` is a value (Intensity acceptance contract; project-context.md: "Unset sliders persist as NULL — never a neutral midpoint, never counted in derivation"). The page maps store rows → the domain-owned plain input type; derivation never touches the store or Drizzle.
- Gate shape: bash wrapper + `.mjs`/stdlib lib under `scripts/gates/`, fixture-driven, `VIOLATION:` per offender, non-zero exit, non-vacuous counters (2.6 story §loop canon). New `check-*.sh` is auto-picked by `scripts/dev/test-integration.sh`'s glob (verified L9) and `scripts/check-all.sh`. Owner-approved Actions pause: workflow definitions stay outside `.github/workflows/`; local gates are authoritative — do not create active workflows for this gate.
- Catalog performance precedent (`scripts/gates/check-catalog-performance.sh`): separates development integrity, strict native diagnostics, release qualification. 5.1's gate is the **development-integrity benchmark lane only** — derivation is a pure computation with no native/frame/component evidence path; never label the benchmark as device evidence, and never touch the 4.1 retained receipts or `RQ-4.1` machinery.

### Recompute discipline (AC1 And — the page seam)

- Recompute on every open/focus; never cache. The result is derived in an async pass over the already-read entries (the page's own read rides the established focus re-read + stale-suppression pattern — catalog 4.1 precedent); during recompute the previous result renders display-only. No spinner, no skeleton, no RefreshControl, no toast, no pull-to-refresh anywhere (NFR-3). Empty/failure page arms and all framing copy are 5.2's — this story adds only the recompute harness rendering the derived result.
- Purity means the page may hold the latest result in local state as display-only; it must never persist a derivation result anywhere (no storage, no meta row, no draft) — "nothing cached" across opens.

### Testing requirements

- Interleave is binding: the six red families (purity, recompute, family-grouping, unset-exclusion, retired-value-exclusion, budget) are committed and observed FAILING through the truncated wrappers before the engine lands; a committed RED scaffold counts as a freeze receipt only after at least one execution.
- Node lane (domain): `scripts/dev/test-unit.sh --filter=domain`. Render lane (page recompute): `scripts/dev/test-unit.sh --render --filter=mobile`. Gate: `scripts/dev/test-integration.sh`. Positive authoritative totals required — zero-work/exit-zero runs are never green.
- Budget benchmark uses machine-produced timings judged by `judgeDerivationBudget`; synthetic/component output never substitutes for the fixture-driven benchmark, and the benchmark never claims native/device performance evidence (the representative-ARM obligations are untouched and not this story's).
- Database evidence is not required here (no store changes; no schema/migration work). Component simulations never establish native scrolling/spoken-output claims.

### Project Structure Notes

- New: `packages/domain/src/palate.ts` (+ `palate.test.ts`), `scripts/gates/check-palate-derivation-performance.sh` (+ optional `scripts/gates/lib/` helper).
- Modified: `packages/domain/src/index.ts` (additive export), `apps/mobile/app/(tabs)/palate.tsx` (body only).
- No schema/migration change, no new dependencies (workspace-only; no lockfile ratchet), no `packages/ui-native` changes (the claim row is 5.3's page-local build).

### References

- [Source: epics.md#Story-5.1] L1060-1081 — verbatim user story, requirements grounding, interleave contract, ACs, out-of-scope.
- [Source: epics.md] L238 (FR-29), L142 (NFR-11), L126 (NFR-3); Epic 5 goal L1058.
- [Source: architecture/architecture-forgetfuldrinker-2026-08-02/ARCHITECTURE.md] §6 L119-127, §8 L149-161.
- [Source: architecture/.../ARCHITECTURE-SPINE.md] AD-2/AD-6/AD-14 (pure domain, derivation honesty, performance envelope).
- [Source: 2-6-performance-budgets-e2e-harness.md] harness forward-consumer contract (§Capability map E5 row, D-26-4/D-26-5), gate shape.
- [Source: AGENTS.md (root)] Derived entry naming contract · Intensity acceptance contract · Mobile flavor capture contract · Catalog listing/performance contracts · token-optimized protocol.
- [Source: project-context.md] Palate derivation (AD-6) · locked vocabulary · layered deps.

## Dev Agent Record

### Agent Model Used

(filled by dev at implementation)

### Debug Log References

### Completion Notes List

- Ultimate context engine analysis completed - comprehensive developer guide created

### File List


## Original story contract

As a user,
I want my palate computed fresh from my record every time I look, reading and never writing,
so that what it shows is always derived from exactly what I've logged — nothing cached, nothing invented.

**Requirements grounded:** FR-29 (palate view computed by reading entries only; never writes; recomputed on every open — no caching; no spinner, no pull-to-refresh; < 100 ms at v1 volumes; leanings from flavor-family groupings, not raw tag counts; unset sliders never counted) · retired-taxonomy exclusion (derivation ignores tag ids absent from the currently bundled lexicon entirely — no floor support, no leanings, no observations; ARCHITECTURE §6/§8) · Pure domain packages (`derivePalate` in `packages/domain`, plain-Node testable — AD-2/AD-6) · NFR-11 (< 100 ms budget — gate wired via the 2.6 harness) · NFR-3.

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — purity, recompute, family-grouping, unset-exclusion, retired-value-exclusion, and budget tests exist and fail before the engine is written.

**Acceptance Criteria:**

**Given** the domain package and catalog fixtures
**When** `derivePalate` is implemented
**Then** it reads entries only and writes nothing (purity test), computes leanings from flavor-family groupings rather than raw tag counts, never counts unset sliders, and ignores retired taxonomy values (tag ids absent from the bundled lexicon) entirely — no floor support, no leanings, no observations
**And** the Palate page recomputes on every open with no caching, no spinner, and no pull-to-refresh — during async recomputation the previous result renders as display-only (ARCHITECTURE §8), so no spinner and no blank frame

**Given** v1-volume fixtures from 2.6
**When** the derivation benchmark runs in the perf harness
**Then** derivation completes within the < 100 ms budget and the CI gate fails on regression

**Out of scope:** thresholds, states, evidence rendering (5.2–5.3), navigation (5.4), milestone (5.5).
