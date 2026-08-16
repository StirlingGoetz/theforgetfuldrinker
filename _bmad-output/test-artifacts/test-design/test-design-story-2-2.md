---
workflowStatus: 'complete'
totalSteps: 5
stepsCompleted: ['step-01-detect-mode', 'step-02-load-context', 'step-03-risk-and-testability', 'step-04-coverage-plan', 'step-05-generate-output']
lastStep: 'step-05-generate-output'
lastSaved: '2026-08-16'
---

# Test Design: Story 2.2 — Quiet Error & Externalized-Copy Infrastructure

**Date:** 2026-08-16
**Author:** Stirling (TEA story-scoped, executed by Kilo per manual loop §3 step 3)
**Status:** Approved (story-scoped; interleave contract — ATDD red-phase scaffolds BEFORE DEV)

---

## Executive Summary

**Scope:** Story-scoped test design for Story 2.2. Systems under test: (a) `packages/domain/src/errors.ts` — the seven locked error codes + the pure OS-cancellation classifier seam, exported via the package public entry; (b) `packages/ui-native/src/components/quiet-error.tsx` — the Quiet Error component (`full-page` | `inline` variants, copy-free per 2.1 convention); (c) `apps/mobile/src/strings/` — the externalized strings scaffold (EN copy table + typed accessor + voice-rule/content tests + maintained brand-deny-list fixture); (d) the NEW hardcoded-string gate `scripts/gates/check-externalized-strings.sh` (+ `lib/*.mjs`, planted fixtures, shell harness); (e) the migration of the placeholder title out of `apps/mobile/app/index.tsx` and the SAME-PASS update of the Maestro single-source extractor (`scripts/tests/test-ci-structure.sh` re-points at the strings module — see Contract Pin-Downs §E); (f) wiring: `scripts/check-all.sh` auto-pickup, explicit addition to the `.github/workflows/ci.yml` hygiene gate loop (2.1 lesson: CI names gates explicitly), doc rows. Harnesses: `node --test` (domain errors suite; strings voice/content suites — plain Node, type-stripped), jest-expo + RNTL rooted at `apps/mobile` (`*.render.test.tsx`, roots already include `packages/ui-native/src`), bash fixture harness (`expect.sh` conventions) for the gate. Frozen NFR-9 copy verified byte-consistent between the story file Dev Notes table and `prd.md` on 2026-08-16 (em dashes U+2014; apostrophes ASCII U+0027; see §D).

**Risk Summary:**

- Total risks identified: 7
- High-priority (≥6): 3 (gate channel discipline/false-positives, false-green vacuity, Maestro extractor same-pass break)
- Critical categories: SEC (false-green discipline), TECH (scan-channel correctness, extractor wiring)

**Coverage Summary:**

- P0: 10 scenario groups (~18 tests/arms)
- P1: 8 scenario groups (~12 tests/arms)
- P2: 3 scenario groups (~4 tests/arms)
- **Total effort:** ~4–7 hours folded into ATDD/DEV (gate/test infrastructure reused from 2.1; no new runtime deps)

---

## Not in Scope

| Item | Reasoning | Mitigation |
|---|---|---|
| **Page-specific user copy (E3+ surfaces)** | Story out-of-scope line: each epic externalizes its own copy through this scaffold | Scaffold contract proven here (keyed lookup + gate + voice rules); page copy lands with its epic |
| **Settings copy table (5.1/E7), share payload templates (E6), E7 backup/restore panel copy** | Frozen table marks those cells E7/E6-owned; inventing them is forbidden ("do NOT invent") | Suite seeds ONLY verbatim-given cells + existing app strings; absence of E7-owned panel copy is review-visible (no invented keys) |
| **Localization machinery (ICU/CLDR, pluralization, locale negotiation/switching)** | NFR-6: EN-only v1, additive later *by construction* | Module shape asserts zero deps, keyed lookup, types; no locale code paths exist to test |
| **Real-device/OS picker cancellation E2E (Maestro)** | Story 2.6 owns the E2E harness; AC2's contract is the pure classifier seam | Simulated Expo shape fixtures (§C) cover the contract headlessly; 2.6 inherits |
| **Where cancellation is consumed (2.3 store wiring raising `ERR_STORE_READ_FAILED` through Quiet Error)** | Forward consumer is Story 2.3 AC2 | Composition-suppression proof arm (render suite) demonstrates the seam end-to-end without app code |
| **New packages** | AD-2 `check-skeleton-shape` exact package set | Locations fixed in story (domain file, apps/mobile folder); no skeleton-gate delta |

---

## Risk Assessment

| Risk ID | Category | Description | Probability | Impact | Score | Mitigation |
|---|---|---|---|---|---|---|
| R-001 | TECH | Hardcoded-string gate false-positives on non-user-facing strings (`className` tailwind values, `testID`, route/href strings, import specifiers, `"expo-router/entry"`-style technical constants) → gate noisy (unusable) or over-broad exclusions → toothless | 2 | 3 | 6 | Channel discipline, not content guessing (§B): JSX-text channel on the tokenizer's masked-code copy; named-prop channel (`accessibilityLabel`, `accessibilityHint`, `placeholder` — maintained list in gate header) on `classifySource`'s string table; comments classified never fire; pass-through legals enumerated (keyed refs, className/testID/route channels); `strings-clean` fixture exercises every legal form |
| R-002 | SEC | False-green via vacuity: gate scans the wrong root (misses `app/`), empty corpus passes, counter-free PASS | 2 | 3 | 6 | Loop §3 canon P0-designed in: zero scanned files = VIOLATION naming the emptiness (`strings-empty` fixture arm proves the named failure); gate prints counters (files scanned, channels checked, keyed refs seen); harness arms assert named needles (`expect_fail_named`), not bare exit codes |
| R-003 | TECH | Placeholder-title migration breaks the Maestro single-source extractor: `test-ci-structure.sh` reads JSX text nodes line-wise (`>[^<>]{6,}</Text>`); post-migration `index.tsx` carries `{strings…}`, no raw text node → harness FAILS on the real tree | 3 | 2 | 6 | Not a risk but a planned collision: extractor + flow single-source update lands in the SAME DEV pass as the migration (§E); updated extractor asserts flow ↔ strings-module value parity; planted-drift arm proves it still fires |
| R-004 | TECH | RNTL/jest harness regression or wrong-root discovery for the new render suite | 1 | 2 | 2 | Harness proven in 2.1 (roots include `packages/ui-native/src`; `testMatch: **/*.render.test.{ts,tsx}`); ATDD red self-proof: failure mode must be missing export, never config crash |
| R-005 | TECH | Voice-rule false-positives: "Oops" inside an unrelated word; "OK" inside fuller copy; brand substring inside a longer token | 2 | 2 | 4 | Whole-word, case-insensitive matching; bare-OK/Cancel = trimmed exact-equality only; negative-discipline arms (e.g. "Scoops", "Okay" PASS); deny-list curation rule recorded in fixture header (distinctive marks only — never generic words this app's copy legitimately uses) |
| R-006 | OPS | Frozen NFR-9 copy byte drift (em dash U+2014 vs `--`, ASCII vs typographic apostrophe) between prd.md table, story table, and seeded values | 1 | 3 | 3 | Byte-exactness verified story↔prd on 2026-08-16 (six surfaces, §D); verbatim assertions compare exact UTF-8 strings incl. U+2014 and U+0027 |
| R-007 | OPS | CI wiring miss: gate green locally via `check-all.sh` glob pickup but absent from the ci.yml hygiene loop's explicit gate list (2.1 lesson) | 2 | 2 | 4 | P1 wiring arm asserts `check-externalized-strings` appears in the ci.yml hygiene step; step-6/10 terminal `check-all.sh` covers local pickup |

---

## NFR Planning

| NFR Category | Requirement / Threshold | Risk Link | Planned Validation | Evidence Needed |
|---|---|---|---|---|
| Error vocabulary (NFR-9) | Exactly seven codes, exact spellings; `ERR_SHARE_SEND_FAILED` absent forever; codes never user-visible; extension = founder-level decision | R-002 | `errors.test.ts`: exact-set assertion w/ counter=7; absent-code assertion; content test (no `ERR_*` in strings values); component API-shape arm (no `code` prop) | node-test output with printed counters; ATDD red log (module absent) |
| Frozen copy (NFR-9/PRD §6) | Six verbatim cells seeded byte-exact; E7-owned cells not invented | R-006 | P1 verbatim assertions (§D) against the strings module | node-test output |
| Externalization (NFR-6) | Every user-facing string referenced by key from the single module; gate fails on planted hardcoded string; EN-only v1 | R-001, R-002 | Gate + fixture harness (planted JSX-text + a11y-prop fail named; clean green; vacuity arm) | `summarize` PASS line; VIOLATION lines in red-phase log |
| Error UX (UX-DR8) | Quiet Error only error style: full-page/inline, plain-language + recovery action; never blank/crash; never toast as sole confirmation; canceled OS pickers/sheets never errors | R-004 | RNTL suite (both variants, one pressable recovery action, persistence after fake-timer advance); classifier contract arms (suppress ×3 shapes, surface arms) | `test:render` output; ATDD red log (missing export) |
| Voice (UX-DR6 groundwork) | factual/actionable/blame-free; no "Oops", no `!`, no brand names, no bare OK/Cancel | R-005 | Four rejection classes over the real module + mutation values; deny-list fixture asserted non-empty (counter printed) | node-test output with counters |
| A11y groundwork (NFR-12) | Recovery action ≥44×44pt/48×48dp (`platformConstants.tapTarget`); SR label = label; color never sole signal | — | RNTL resolved-contract assertions (min dims on the interactive element; SR label verbatim; message text present) | `test:render` output |
| Purity/network (NFR-1/3, AD-2) | `errors.ts` imports nothing; strings module zero-dep; gate = Node stdlib only | — | Existing `check-purity` (domain scanned set), `check-network-ban`, Biome realms stay green over new sources | Terminal `check-all.sh` output |

**Unknown thresholds:** none — all thresholds explicit (7 codes, 44/48, verbatim table).

---

## Contract Pin-Downs for Loop Step 4 (design-constrained per story file)

Story file delegates these constraints to test design. All are binding on ATDD scaffolds; DEV implements to them (identifier names remain implementer's choice unless stated).

**A. Seven codes, exact spellings (set test asserts this array):** `ERR_ENTRY_WRITE_FAILED`, `ERR_ENTRY_NOT_FOUND`, `ERR_PALATE_DERIVE_FAILED`, `ERR_SHARE_COMPOSE_FAILED`, `ERR_BACKUP_FAILED`, `ERR_RESTORE_INVALID`, `ERR_STORE_READ_FAILED`. Codes are machine-namespaced strings (`/^ERR_[A-Z_]+$/`). `ERR_SHARE_SEND_FAILED`: asserted absent as value AND key, in the module and across strings values.

**B. Gate channel contract (binds `check-externalized-strings`):** corpus = `apps/mobile/app/**` + `apps/mobile/src/**` non-test TS/TSX, excluding `*.test.*`, `*.render.test.*`, `*.d.ts`, and the strings module directory itself (source of truth). Channels: (1) JSX text nodes — non-whitespace text children, read from the TOKENIZER-MASKED CODE copy (JSX text is not a string literal, so it survives masking; comments are classified away and never fire); (2) string literals passed to the maintained user-facing prop list: `accessibilityLabel`, `accessibilityHint`, `placeholder` — read from `classifySource`'s string table at named-attribute positions. Legal pass-through: strings-module keyed references; non-user-facing channels by attribute name (`className`, `testID`, route paths/hrefs, import specifiers). Invariants per monorepo.md: optional `[target-root]`; `VIOLATION:` per offender naming file+value; non-zero exit; counters printed (files scanned, channels checked, keyed refs seen); zero scanned files = violation naming the emptiness. Residual evasion classes recorded in the gate header.

**C. Cancellation classifier contract (domain-pure; exact input shapes fixed here against pinned SDK 57):** suppress iff the inbound value is (i) a document-picker cancellation result object with `canceled === true`; (ii) a share-sheet dismissal result with `action === "dismissedAction"` (RN `Share.dismissedAction` value); (iii) an error whose `name === "CanceledError"` or whose `code === "ERR_CANCELED"` (expo-modules-core cancellation class). Every other value — including `{ canceled: false, assets: […] }`, other errors, arbitrary objects, null/undefined — maps to surface. Contract arms: suppress ×(i–iii) with realistic shapes; surface arms incl. a genuine `Error`, `{ canceled: false }`, and a picker-shaped non-cancellation result.

**D. Frozen-copy verbatim map (seed exactly these, byte-exact incl. U+2014 em dashes and ASCII apostrophes; verified story↔prd 2026-08-16):** `ERR_ENTRY_WRITE_FAILED` → "Couldn't save — free up space and tap again." AND "Couldn't save. Your changes are still here." (+ action label "Try again"); `ERR_ENTRY_NOT_FOUND` → "This entry can't be found." (+ "Back"); `ERR_PALATE_DERIVE_FAILED` → "Your pours are still here — the palate view couldn't be drawn." (+ "Go to Catalog"); `ERR_SHARE_COMPOSE_FAILED` → "This entry can't be read." (+ "Back to entry"); `ERR_RESTORE_INVALID` → sentence only: "Your current record was not changed."; `ERR_STORE_READ_FAILED` → "Couldn't load your record." (+ "Try again"). `ERR_BACKUP_FAILED` panel copy: NOT seeded (E7). The module also carries the app's pre-existing strings migrated verbatim (incl. the placeholder title "The Forgetful Drinker — placeholder", em dash U+2014).

**E. Maestro extractor decision (pre-empts story watchpoint):** after migration, `app/index.tsx` must contain NO raw user-facing text node (else the new gate fires) — so "keep the line-wise shape" is not satisfiable, and the extractor is updated in the SAME DEV pass: `test-ci-structure.sh`'s single-source check re-points at the strings module's value for the placeholder title and requires it to appear in `.maestro/placeholder-smoke.yaml`. Planted-drift arm: harness must still FAIL when flow and module disagree. The `biome-ignore format` note is retired with the text node it protected.

**F. Component contract (fixed points only):** `variant: "full-page" | "inline"`; `message` required, `requireNonEmpty`-guarded (EC-11 precedent); exactly one recovery action `{ label, onPress }`, label required+`requireNonEmpty`, pressable, resolved target ≥44pt/48dp via `platformConstants.tapTarget`, SR label === label; multi-instance-safe `testID` prop (BH-8 precedent, default `"quiet-error"`); token identifiers only — error accent is the delivered `colors.error` (#D97B6C; story text's "`colorError`" maps to this identifier); color never sole signal; no auto-dismiss/timer/toast semantics; **no `code` prop exists** (API shape makes a code physically unrenderable).

---

## Coverage Plan (AC → scenario → priority)

| AC | Scenario | Priority | Test / harness |
|---|---|---|---|
| 1 | Exact-set assertion: exported codes deep-equal the seven §A spellings, size counter printed (7); adding an eighth breaks deepEqual (founder gate) | P0 | `packages/domain/src/errors.test.ts` (`node --test`) |
| 1 | `ERR_SHARE_SEND_FAILED` asserted absent: not an exported value, not a key, never present in the module source surface | P0 | same suite |
| 1 | Internal-only shape: every code matches `/^ERR_[A-Z_]+$/`; module exports nothing but the vocabulary + classifier seam (additive, no unrelated exports) | P0 | same suite |
| 1 | Codes never rendered — content half: no strings-module value equals or embeds an `ERR_*` literal | P0 | strings content test (`node --test`, colocated) |
| 2 | Codes never rendered — API half: `QuietErrorProps` carries no `code` member (`@ts-expect-error` probe consumed by `tsc`); render suite feeds arbitrary copy and asserts no `/ERR_/` text in the tree (vacuity-guarded: message itself asserted present first) | P0 | typecheck probe + `quiet-error.render.test.tsx` |
| 2 | Full-page variant renders message + exactly one recovery action; label visible; press fires `onPress`; occupies page content region | P0 | RNTL `quiet-error.render.test.tsx` |
| 2 | Inline variant renders message + recovery action in flow (same behavioral contract, variant matrix) | P0 | RNTL |
| 2 | Canceled-picker contract, classifier seam: suppress ×3 §C shapes; surface arms (genuine error, `{canceled:false}`); counters | P0 | `errors.test.ts` |
| 2 | Composition-suppression proof: tiny in-test parent renders `<QuietError/>` iff classifier surfaces — cancellation input ⇒ nothing rendered; failure input ⇒ Quiet Error rendered (AC2's contract test made observable without app code) | P0 | RNTL |
| 3 | Gate harness P0 arms (post-implementation state): real repo tree PASSES (migration complete); planted JSX-text violation FAILS naming file+value; planted a11y-prop violation FAILS named; `strings-clean` fixture PASSES (keyed refs, testID/className/href/import legal forms, comment-quoted prose never fires). Needles unique to fixtures, absent from gate/harness source (needle guard b) | P0 | `scripts/tests/test-externalized-strings.sh` + `scripts/tests/fixtures/strings-*/` |
| 3 | Voice rejections ×4 over the real module: "Oops" (case-insensitive whole-word), `!`, brand hit from the non-empty deny-list fixture (counter printed), bare OK and bare Cancel; negative-discipline PASS arms ("Scoops", "Okay", fuller copy containing …allowed per §R-005 rules) | P0 | strings voice tests (`node --test`) |
| 3 | Seeded module non-vacuity: key count counter printed > 0; every seeded value non-empty | P0 | strings content test |
| 1 | Extension-fails-loudly arm: an eighth-code fixture/mutation FAILS the exact-set assertion naming the founder-level decision gate | P1 | same suite (mutation probe) |
| 3 | Keyed-lookup contract: unknown key is a compile error (`@ts-expect-error` consumed by `tsc --noEmit` — if the key were legal the probe itself errors); known key returns exact string | P1 | strings tests + typecheck gate |
| 3 | Gate hygiene: `[target-root]` honored; idempotent double-run identical verdicts, tree untouched; `strings-empty` fixture FAILS naming the emptiness (vacuity guard) | P1 | harness arms |
| 2 | A11y: recovery action SR label === its label verbatim; resolved min dims ≥44/48 on the interactive element (not merely props set) | P1 | RNTL |
| 2 | Persistence ("never a toast"): message still rendered after fake-timer advance; no auto-dismiss on either variant | P1 | RNTL |
| 1/3 | Verbatim frozen copy §D: six cells byte-exact (U+2014/U+0027 pinned); restore sentence present exactly once; placeholder title migrated verbatim | P1 | strings content test |
| 3 | Wiring: `check-externalized-strings` named in ci.yml hygiene loop (gate-name grep with haystack-present guard); updated Maestro extractor + planted-drift arm; `docs/monorepo.md` gate-table row + `docs/ci-cd.md` inventory (close-review evidence) | P1 | harness/`test-ci-behavior`-style arm + step-10 review |
| 1 | Public-entry exactness: ui-native `index.test.ts` CONTRACT_EXPORTS extended additively 5 → 6 (QuietError; BH-9 parse-and-count, never substring presence); domain index smoke extended additively | P1 | existing node suites, extended |
| 1/2/3 | Purity/network/boundary regression: `check-purity`, `check-network-ban`, `check-import-boundaries`, `check-token-only-styling` stay green over all new sources (QuietError automatically inside token-gate scan scope) | P2 | terminal `check-all.sh` (existing gates; no edits) |
| 2 | Render harness self-proof: red-phase failure mode is missing export, not config error | P2 | ATDD red run record |
| 3 | `expo export` android+ios still compiles post-migration/post-component (headless cold-start proxy) | P2 | `test-mobile-scaffold.sh` stays green |

**Gate contract (new gate):** identical invariants to existing gates (§B) — bash wrapper + `.mjs` lib on `scripts/gates/lib/scan.mjs`, fixture harness on `lib/expect.sh`, counters printed, no non-stdlib deps.

---

## Entry Criteria

- [x] Story file approved (`2-2-quiet-error-externalized-copy-infrastructure.md`, Status: ready-for-dev; AC verbatim from epics §Story 2.2)
- [x] Story 2.1 infrastructure on main (baseline `3940ff5`): token public entry (`colors.error` #D97B6C, `platformConstants.tapTarget` 44/48), `requireNonEmpty`, scan.mjs `classifySource`, jest-expo/RNTL harness (roots incl. ui-native), gate/expect.sh conventions — verified by direct file inspection this session
- [x] Frozen-copy byte-consistency verified story↔prd (2026-08-16, §D)
- [x] Worktree `.worktrees/agent-E2-S2` active (this session executes on it)

## Exit Criteria

- [ ] All P0 tests/arms passing (100%, no waiver)
- [ ] All P1 passing; P2 passing or explicitly triaged
- [ ] ATDD red-phase evidence recorded: all four scaffold groups red BEFORE implementation (module-absent node suites; missing-export render suite; gate-missing harness red)
- [ ] R-001/R-002/R-003 mitigations complete (channel discipline merged; vacuity invariants live; extractor updated same-pass with drift arm)
- [ ] No open high-risk (≥6) items; zero-tolerance remediation done (loop §3 step 8)

## Execution Order

1. **ATDD (red), in order:** ① `packages/domain/src/errors.test.ts` red (module absent → import failure) · ② strings voice/content suites red (`apps/mobile/src/strings/` absent) · ③ `quiet-error.render.test.tsx` red (missing export — NOT config crash) · ④ `test-externalized-strings.sh` red (gate missing → harness `gate_exists` red naming the gate). Red evidence recorded in the step-4 ATDD checklist artifact.
2. **DEV order:** domain errors module → strings scaffold + placeholder migration + SAME-PASS extractor update (R-003) → QuietError component → gate + fixtures + wiring. Expected interim state: after the gate lands but before migration completes, the real-tree harness arm is red naming the placeholder title — recorded in-flight, never shipped.
3. **Terminal:** full `scripts/check-all.sh` (auto-picks new gate + harness) + Biome lint/format + typecheck across workspace + `pnpm --filter mobile test:render` + `expo export` both platforms; issues return to DEV before close.

## Resource Estimates

| Priority | Groups | Tests/arms | Hours (range) | Notes |
|---|---|---|---|---|
| P0 | 10 | ~18 | 2.5–4.0 | errors suite, render suite (matrix), gate harness core arms, voice/content suites |
| P1 | 8 | ~12 | 1.5–2.5 | hygiene/vacuity arms, verbatim pins, a11y/persistence, wiring checks |
| P2 | 3 | ~4 | <0.75 | regression observables + run records |
| **Total** | **21** | **~34** | **~4–7h** | Fixed harness costs amortized (2.1 infrastructure reused wholesale) |

### Prerequisites

**Tooling:** Node 24 + Corepack (Epic 1); no new dependencies anywhere (gate: Node stdlib; suites: existing runners); no emulator (headless proxy).

**Test data:** §A code list + §D frozen copy table (byte-pinned here); deny-list fixture is maintained data colocated with voice tests (asserted non-empty); planted-violation fixtures under `scripts/tests/fixtures/strings-*/` (Biome-excluded per 2.1 precedent — verified at ATDD).

**Environment:** devcontainer from Story 1.3; worktree per loop §3 rule.

## Quality Gate Criteria

- **P0 pass rate:** 100% (no exceptions) · **P1 pass rate:** ≥95% (waivers recorded in story file)
- **High-risk mitigations:** 100% complete before close (R-001, R-002, R-003)
- **Gate decision target:** every AC maps to ≥1 test (trace binds at loop §3 step 9); zero unresolved coverage gaps
- **Non-negotiables:** ATDD red evidence recorded; loop §3 no-false-green canon honored everywhere (fail-loudly-named preconditions; counters > 0; needle/vacuity triple guards on every grep-based proof); zero-tolerance remediation before close

## Mitigation Owners (score ≥6)

- **R-001 gate channel discipline** — Owner: Kilo (DEV) implementing to §B contract; verification: `strings-clean` legal-forms arm green + planted needles named individually; residual evasion classes recorded in gate header.
- **R-002 vacuity false-green** — Owner: Kilo (TEA ATDD + DEV); verification: `strings-empty` named-emptiness arm + counters visible in every gate PASS/VIOLATION output + red-phase counters.
- **R-003 extractor same-pass break** — Owner: Kilo (DEV); verification: migration + extractor update in one commit unit; `test-ci-structure.sh` green with the re-pointed check and a drift arm that demonstrably fails on mismatch.

## Assumptions and Dependencies

1. Expo SDK 57 pinned shapes hold: document-picker result `{ canceled: true }`, RN `Share.dismissedAction` value `"dismissedAction"`, expo-modules-core cancellation `CanceledError`/`ERR_CANCELED` — classifier treats all three as suppress; names fixed at design (story delegation), DEV may alias internal identifiers.
2. Frozen copy canonical source = story Dev Notes table ≡ prd.md NFR-9 table (byte-verified 2026-08-16); any future discrepancy is a founder-level copy decision, never silent drift.
3. `scripts/tests/fixtures/` trees remain Biome-excluded (2.1 precedent); new `strings-*` fixtures inherit — verified at ATDD authoring.
4. No secrets/credentials touched; ci.yml edit preserves read-only `GITHUB_TOKEN` + full-SHA action pinning (§4 posture).
5. Supply-chain: zero new runtime/dev deps required by this design (strings gate stdlib-only); exclusion batches untouched (retro action #6 clock owns pruning).

## Follow-on Workflows (Manual)

- `*atdd` → generate the failing P0/P1 scaffolds per Execution Order §1 (next loop step) — artifact convention: `_bmad-output/test-artifacts/atdd-checklist-2-2-quiet-error-externalized-copy-infrastructure.md`
- `*automate` → broaden coverage post-implementation (hardening step 6: extra evasion fixtures, voice-rule edge cases)
- `*trace` → AC↔test matrix + gate decision (step 9)

---

**Generated by**: BMad TEA Agent - Test Architect Module (story-scoped, manual loop §3 step 3)
**Workflow**: `bmad-testarch-test-design`
**Version**: 4.0 (BMad v6)
