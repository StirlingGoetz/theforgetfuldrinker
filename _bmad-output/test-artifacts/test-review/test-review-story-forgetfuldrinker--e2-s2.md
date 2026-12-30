---
runScope: story
runKey: story-forgetfuldrinker--e2-s2
storyId: '2.2'
storyKey: !!str forgetfuldrinker--e2-s2
ticketRef: 2.2 @ _bmad-output/initiative-forgetfuldrinker/tickets/epic-foundation-a-trustworthy-app-that-opens
storyFile: ''
workflowType: testarch-test-review
date: '2026-08-16'
reviewer: 'Murat (TEA test-review, manual loop §3 step 6b — fresh session, distinct from 6a)'
verdict: PASS
migratedFrom:
  path: _bmad-output/test-artifacts/test-reviews/test-review-story-2-2.md
  storyId: '2.2'
resolvedSources: []
---

# Test Review — Story 2.2: Quiet Error & Externalized-Copy Infrastructure

## Scope

The story's full test surface: node suites (`packages/domain/src/errors.test.ts` 11 tests + `index.test.ts` 2 additive export-surface tests; `apps/mobile/src/strings/content.test.ts` 6, `voice.test.ts` 5, incl. the maintained `brand-denylist.fixture.jsonc`), the RNTL suite (`packages/ui-native/src/components/quiet-error.render.test.tsx`, 21 tests across 6 describes), the additive `packages/ui-native/src/index.test.ts` BH-9 extension, the two shell harnesses the story touched (`scripts/tests/test-externalized-strings.sh` — new, 13 fail-named arms + needle-leak guards + record-proof; `scripts/tests/test-ci-structure.sh` — modified: Maestro extractor re-point + planted-drift arm), and the nine fixture trees (`strings-clean`, `strings-empty`, `strings-bad-{jsx-text,a11y-prop,a11y-hint,placeholder,brace-form,multiline-jsx}`, `maestro-flow-drift`).

Context read, never scored: story file (incl. Amendment #2), 6a expansion record, ATDD checklist + contract pins 1–6 + Amendment #1, test design §A–§F, loop manual §3 no-false-green canon. Shell harnesses are reviewed narratively against the loop canon (the registry ledger parses JS/TS; house precedent since 1.1).

**Convention baseline** (12 corpus files sampled outside the review set — 7 node suites + 5 2.1 render suites): priorityMarkers 0/12 absent · testIds 5/12 emerging (`getByTestId`/`getByLabelText`) · bddNaming 12/12 established · networkFirst 0/12 absent (no navigation surfaces anywhere) · dataFactories 0/12 absent · assertionStyle consistent per harness (`node:assert/strict` node suites, `expect`+`@jest/globals` RNTL; per-file single dialect).

## Handed-over danger items (6a → 6b) — verdicts

| # | Item | Verdict |
|---|---|---|
| (a) | Isolation-paired `react-test-renderer` android 48dp arm | **SOUND** — `jest.isolateModules` gives component + renderer ONE isolated React registry (the second-React hooks break the comment describes is routed around, not papered over); spy is `mockRestore`d and the whole registry is discarded on exit — no leak into sibling tests; `findByProps` is exact-one semantics (throws on 0 or >1 hits → fail-loud); the arm triangulates mock spec (`{ios:44, default:48}`), resolved min dims ≥48, and the non-vacuity guard (`minDp !== minPt`) — a component that ignored the branch, hard-coded 44, or mis-shaped the spec all go red. RNTL's self-registered `afterAll` cleanup governs only outer-registry renders and is untouched. Detachment from RNTL-first convention is deliberate, documented, and the suite runs warning-free (56/56 reproduced). |
| (b) | Multiline-JSX needle vs whitespace-normalized VIOLATION | **SOUND** — verified live: the gate reports `VIOLATION: externalized-strings: apps/mobile/app/notice.tsx: ... "Juniper wagon beacon lullaby overture ringing tower bell"` (rc 1, counters `scanned 1 source files`). The needle is (i) a contiguous literal fragment in the planted file (haystack `grep -qF` guard passes) and (ii) a substring of the gate's normalized value (needle guard chain passes). Any normalization change either preserves the first-line fragment (still green, correct) or breaks it (arm goes RED naming the mismatch — fail-loud). A gate that stopped emitting the text fails the needle grep outright. No false-green path exists in the chain. |
| (c) | Deny-list subsumption semantics | **DEFECT FOUND — TR-2, repaired in-flight.** The substring predicate (`b.includes(a)`) over-rejected legitimate distinct marks: `\bMeta\b` never fires inside `MetaMask`, so a word-internal extension is NOT redundant next to `Meta`, yet the arm rejected it (demonstrated empirically pre-fix: `includes` true, whole-word false). The arm's own rationale ("can never fire beyond what the shorter already catches") only holds under whole-word semantics. Now uses `brandMatcher` (the voice arm's own matcher) with firing probe (`meta` ⊂ `meta platform` fires) and silent probe (`metamask` does not) — the curation rule now encodes the same semantics the enforcement does. Current fixture data green unchanged (12 ordered pairs). |
| (d) | Needle-leak loop coverage + self-match | **SOUND** — the `strings-bad-*` glob covers all 6 needles; each is asserted absent from the gate wrapper, gate lib, AND harness source — the complete set of output-bearing sources (the shared `scan.mjs` tokenizer prints nothing, so it cannot self-match gate output). Needles are runtime-read from `needles.txt` and never appear as literals in any of the three sources, so the wrapper-self-match class is structurally impossible. Vacuity of the loop itself (a fleet-wide fixture deletion would no-op it) is backstopped by the per-fixture needle-guard `FAILURES` arms, which fail named (F-5 notes the optional direct counter). |
| (e) | Spot-diff vs 52ff859 | **CLEAN** — `52ff859..HEAD` = 318 insertions / 1 deletion across 12 files; the sole deletions are story-file checkbox flips plus the `colors` import-line extension for the color arm. Zero pre-existing arm text edited, reworded, weakened, or skipped. |

## Quality findings (self-hardening, remediated in-flight — 2.1 TR precedent)

| # | Finding (severity · basis) | Disposition |
|---|---|---|
| TR-1 | `content.test.ts:118` — the keyed-lookup arm asserted `lookedUp` against `strings[knownKey]` where `lookedUp` was assigned from that same expression one line up: a self-comparison that could never fail (registry **C3, CRITICAL** — Amendment #2's strengthened every-key shape carried the vacuous equality). | **Fixed (test-side, unambiguous).** The arm now asserts each key resolves to a string, non-empty value across ALL 13 keys (counter printed, still non-vacuous); byte-exactness of every seeded cell remains owned by the frozen-pins arm (12 pins × 13 keys — the single "Try again" pin legitimately covers both action cells). No observable contract lost; the vacuous line asserted nothing. Mobile node suite re-run: 13/13 green. |
| TR-2 | `voice.test.ts` deny-list non-subsumption arm — substring predicate contradicted the whole-word matcher (danger item (c); over-rejects legitimate future marks). | **Fixed (test-side; strengthened, never weakened)** — `brandMatcher`-based predicate + 2 sensitivity probes; 12 ordered pairs unchanged; the current 4-mark list is green under both predicates, and the arm now also fails if its own predicate stops firing on a genuinely redundant phrase. |
| TR-3 | `scripts/tests/test-ci-structure.sh` — the re-pointed Maestro single-source arm wrapped everything in `if [ -f en.ts ]…`; deleting the strings module made the arm **silently skip green** (loop manual §3 canon #1 — fail loudly naming the precondition, never skip green). | **Fixed (test-side, additive)** — `req_file "apps/mobile/src/strings/en.ts" "maestro flow single-source"` precedes the arm. Bite-proved: module moved aside → rc 1, `FAIL … maestro flow single-source: missing file apps/mobile/src/strings/en.ts`; restored → rc 0 PASS; `git status` clean for `en.ts`. |

## Findings for downstream steps (reported, NOT fixed here)

- **F-1 (contract-fidelity, no registry row — hand to steps 7/9):** `errors.test.ts` `collectCodes` discovers individual-const and array carriers but not the single-object carrier that contract pin 4 names legal AND discoverable ("individual const exports OR one array/object of such strings — both legal; the set test discovers either"). Direction is fail-CLOSED: a contract-legal object carrier goes red with a misleading count, never silently green — no false-green risk against the shipped const carrier. The reconciliation (narrow the pin's wording vs extend the discovery branch) is an ATDD/DEV contract call, not a 6b edit; adversarial review and trace should confirm alignment.
- **F-2 (precision watch, no row):** `maestro_flow_sourced` anchors on ANY ≥6-char module value among the first 20 extracted (double-quoted spans). Sound on today's single-app-copy flow (only `appTitle` can match); a future multi-copy Maestro flow (2.4+) could anchor on one value while another drifts, and comment-quoted ≥6-char spans in `en.ts` would enter the extraction set (none today — verified). Recommend 2.4 re-examine per-string anchoring when flows gain copy.
- **F-3 (no row):** the color-never-sole-signal arm relies implicitly on `colors.textPrimary ≠ colors.error`; a token collision would go red with a cryptic matcher dump (fail-loud, never false-green). An explicit differs-guard (matching the android arm's `minDp !== minPt` pattern) would name the precondition — optional future hardening.
- **F-4 (no row, wording only):** `errors.test.ts`'s `JSON.stringify` export-surface sweep cannot see inside function bodies; the value/key checks carry the real contract. Comment over-promises slightly. Wording.
- **F-5 (no row):** the needle-leak guard loop carries no counter of its own; its vacuity backstop is indirect (per-fixture needle-guard arms). Acceptable; an explicit `6 needles checked` line would close it directly.
- **F-6 (nit):** `errors.test.ts:6` comment references `test-design-story-2-2.mnd` (`.md`).
- **M4 adjudication (recorded, no deduction):** the registry's ungrouped-suite row was evaluated on `errors.test.ts` (11), `content.test.ts` (6), `voice.test.ts` (5) — flat `test()` with AC-prefixed, subject-bearing names; the 12-file corpus baseline carries 0 `describe` blocks (house idiom since 1.x; failure lines print named subjects, so the row's "failures print without a subject" qualifier is absent). Judged NOT fired and recorded transparently; if the row is ever read purely mechanically it fires corpus-wide, which is a rubric-vs-corpus call for the orchestrator, never a story-scope edit.

## Criteria rollup (registry, JS/TS files)

C1/C2 **0** (grep-verified across review set) · C3 **1 → repaired in-flight (TR-1)** · C4/C5/C6 **0** · H1 **0** (fake-timer CONTROL, never ordering waits; `advanceTimersByTime` in try/finally) · H2 **0** (no wall-clock anywhere) · H3 **0** · H4 **0** (RNTL auto-cleanup, spy restore, `useRealTimers` in finally, isolate registry discarded, no module-level mutable state) · H5 **0** (largest reviewed file 354 lines) · M1 n/a (no navigation) · M2 evaluated, not fired (matrix-inline JSX props with values hoisted to module consts — 2.1 corpus norm in all 5 sibling suites) · M3 **0** (each test localizes to one named contract) · M5 n/a (`fireEvent.press` IS the RNTL interaction API — no user-event layer exists in this harness) · M6 **0** · M7 **0** · L1 **0** (label/testID/`findByProps` a11y locators throughout) · L2 n/a (baseline absent) · L3 satisfied (`getByTestId`+`getByLabelText`; emerging 5/12 convention) · L5 satisfied (behavioral names; 12/12 established) · L6 **0** (every domain literal named or commented: 7, 44/48, 60_000, >180, ≥3-char marks) · L7 **0** (per-file single dialect).

Shell harnesses: narrative review against loop canon (registry has no `.sh` ledger) — house precedent since 1.1.

## Harness hygiene (loop §3 canon audit)

- **Counters > 0 everywhere a gate/scan/set is involved:** 7/7 codes · 13/13 keys · 12/12 frozen pins · values × brands (13×4=52 branded checks + discipline arm 4 marks / 12 ordered pairs) · impostor 6 · primitives 5 · round-trip 13/13 · gate counter wording machine-pinned (`scanned [1-9][0-9]* source files`) and verified live (`scanned 2 source files … 7 keyed references` on clean; `1 source file` on planted fixtures) · harness arms named `expect_fail_named` per VALUE+FILE × 6 fixtures.
- **Fail-loudly named preconditions:** `gate_exists` short-circuit + the wiring arm's named failure (ATDD red evidence shape preserved); drift-fixture absent = named failure; **TR-3 repair** closed the one skip-shaped arm (strings-module absence now fails named); `Object.isFrozen` vacuity guard precedes frozen-shape assertions; `values.length > 0` / deny-list non-empty precede every sweep.
- **Unique needles, triple-guarded:** six needles live only in fixtures + `needles.txt`; haystack-present greps precede assertions; needle-leak guards assert absence from all output-bearing sources (danger item (d)).
- **Definitive channels:** no racing/log greps anywhere; gate output asserted directly; ci.yml wiring greps the file with haystack guards; record-proof asserts the evasion DOCUMENTATION only (detection is constitution-level — 6a's record is honest about the boundary).
- **Amendment #2 verification:** repair 1 (classifier destructure + `assert.ok` narrowing — semantics unchanged, +1 non-vacuity assert) and repair 3 (`@ts-expect-error` directive on the property line — the probe still bites only while `QuietErrorProps` lacks `code`; an added member turns it into an unused-directive compile error — fail-loud) reviewed clean. Repair 2 is where TR-1 lived. The `en.ts` `as const` drop (values widen to `string`, keys stay exact) leaves every content/voice assertion intact — verified by reading, and the unknown-key probe still bites under `tsc --noEmit` (typecheck 6/6 green).
- **Red-phase provenance:** all four scaffold groups recorded red pre-implementation with named absences (ATDD checklist §Red-phase evidence); DEV reproduced baseline red; every green arm has red lineage; 6a's expansion was empirically proven red-then-green per fixture before wiring.
- **Idempotence/read-only:** planted-fixture double-run byte-identical output + cksum tree guard; gates read-only; no sleeps, no clocks, no randomness anywhere.

## Residual risks (for the adversarial layers to probe)

- `collectCodes` object-carrier gap vs pin 4 (F-1) — confirm intended pin narrowing or add the object branch.
- `NAMED_PROP_RE`'s 96-char prefix window: a prop name landing >96 chars before its string literal (pathological formatting) slips channel 2; Biome formatting keeps this theoretical — a long-line fixture would settle it.
- Channel-1 `>([^<>{}]*)<`: conditional-render literals (`{cond && "text"}`) and the documented concatenation/template smuggles stay invisible to the gate by design (recorded evasion surface, constitution-owned) — Edge Case Hunter should test the documented surface against planted evasions of each class so the record's honesty is evidenced, not just asserted.
- The android-swap arm double-executes `react-native` module scope in an isolated registry; sound under jest-expo 57 today — a preset change making RN double-require unsafe would surface here first (deliberate; name it for layer 7).
- Deny-list growth path: subsumption and the voice matcher now share semantics — keep them in lockstep if the matcher ever changes shape (e.g., plural/normalization handling); the firing probes are the tripwire.

## Score / ledger note

Registry deduction ledger against the post-review state: CRITICAL 0 · HIGH 0 · MEDIUM 0 · LOW 0 — the one CRITICAL-class defect (TR-1/C3) and two canon/semantics defects (TR-2/TR-3) were repaired in-flight and re-proven (in-flight repairs are recorded, never silently absorbed). Computed score stands 100/100 (capped by bonuses for behavioral naming, isolation discipline, label/test-id queries); derived recommendation **Approve**.

## Verdict

**PASS** — the test surface is AC-complete with honest provenance, deterministic, non-vacuous, and all pre-existing arms intact (spot-diff clean). Danger items resolve (a) sound, (b) sound, (c) defect repaired in-flight, (d) sound, (e) clean. Three test-side defects repaired in-session (TR-1..3 — none weakened, TR-2 strengthened); seven prose/contract findings handed downstream. Terminal evidence independently reproduced in this session: domain 13/13 · mobile 13/13 · ui-native 4/4 · RNTL 56/56 across 6 suites · both harnesses PASS · typecheck 6/6 · `scripts/check-all.sh` **CHECK-ALL: PASS** (36/36 named PASS verdicts, zero FAIL).
