---
runScope: story
runKey: story-forgetfuldrinker--e2-s6
storyId: '2.6'
storyKey: !!str forgetfuldrinker--e2-s6
ticketRef: 2.6 @ _bmad-output/initiative-forgetfuldrinker/tickets/epic-foundation-a-trustworthy-app-that-opens
storyFile: ''
workflowType: testarch-automate
migratedFrom:
  path: _bmad-output/test-artifacts/automation-expansion-story-2-6.md
resolvedSources: []
---
# Automation expansion — Story 2.6 (Performance Budgets & E2E Harness), loop step 6a

**Session:** bmad-tea (Murat) via `bmad-testarch-automate` — fresh isolated session per §3A clause 2 (distinct from every prior pass on this story; never a resume).
**Worktree/branch:** `/workspace/.worktrees/agent-E2-S6` @ `agent/E2-S6`, start head `233761fb` (= origin tip after step-5 terminal slice C — verified first), final head at exit per commit list below.
**Commit identity:** noreply (loop §4) · **D-26-6 budget: ZERO CI probes fired this step** (no live GitHub lanes, no uncapped check-all aggregate — the real-root budget-gate invocation below is a LOCAL gate run over repo bytes, not a CI lane).
**C-2/R-001:** honored as recorded — NO device-dependent green authored; every adb/device surface stays fail-closed per P1–P4 discipline; the forward-consumer pins (E4/E5 gates) are out-of-scope residuals — this pass hardened only the SCAFFOLD contracts that own them.

## 0. Charter verdicts (risk-vs-value, executed over throwaway staged states)

| Family | Question posed | Verdict | Disposition |
|---|---|---|---|
| B gate core + `--selftest` | can the planted-drift pair be neutralized while a real drift slips? | **NO.** Forged selftest (output preserved, `evaluate()` bypassed) passes ALL current arms — but with the comparison core ALSO neutralized, BOTH B2 fixture halves red ("expected FAIL but gate PASSED"). The fixture matrix is an independent witness to the comparison core; the selftest guards itself only. | No fix owed (house bar met); blind-spot boundary recorded in ledger P1/P2. |
| B vacuity arm | if emptiness detection is disabled, does it pass VACUOUSLY? | **NO.** Full-disable ⇒ gate greens vacuously (self-contradictory: PASS line claims "with its baseline row present" while `baseline rows = 0`) but the arm REDs on rc expectation ("vacuity silently swallowed"). Partial disable produces no vacuous green either — rowProblem's malformed check catches undefined rows as a fallback, though it misnames them vs the contract wording. | New dedicated arms B7/B8 (D-26a-11/12) pin each branch by its own fixture so any single-branch rot reds on ITS arm; observation of record: the self-contradictory PASS line under full-disable is UNREACHABLE from non-rot inputs (that line only prints on pass=true ⇒ zero vacuities). |
| B5 instrument needle | can it be satisfied by a decoy? | **YES — proven.** With the sole code emission removed, header comments + green-message body still matched the bare token ⇒ arm stayed GREEN. | In-pass fix D-26a-10: re-anchored to the exact EMISSION idiom (`echo "COLD_START_TO_INTERACTIVE_MS=`); bites on the same staged state; real bytes = exactly one match (liveness re-proven). Knob needle probed: single code occurrence, no comment decoy ⇒ left as-is (completeness adjudged). |
| M1 docs marker | can the RETIRED-marker compound needle be satisfied by a decoy line elsewhere? | **YES — proven.** One planted cross-reference line in an unrelated section made the whole-file structure test PASS over a state with the real status line absent (marker text is quotable; token rarity alone does not defend it). §H's "whole-file grep can't scope to regions" acceptance was under-hedged. | In-pass fix D-26a-15: region-scoped companion arm M2d + committed `decoy-marker` self-proof fixture (M1 passes, M2d BITES). Pinned needles byte-untouched — pure addition. |
| M grep_forbid binding | §H says it strips only trailing space-anchored comments; prove the binding | **MEASURED:** sed `[[:space:]]#.*$` strips trailing AND indented whole-line comments (a preceding whitespace char is enough); ONLY column-0 `#...` lines survive and can false-fire. | Permanent pin D-26a-16: arm extracts the REAL helper bytes verbatim at run time, namespaces them, asserts the measured matrix code=1·trailing=0·indented=0·col0=1 against four planted shapes. Finding F-6a-M1 (LOW): §H/D-26a-3 wording imprecise in one direction — documentation precision only; no arm impact (M3's dangling sweep is an unscoped PLAIN grep, which is what actually forced D-26a-3). |
| H2 planted-scale-delta selftest | neutralize the matcher ⇒ reds via its own named control? | **YES.** fontScale mechanic disabled ⇒ exactly 1/109 tests red (H2), on its OWN NAMED line ("scale-1.3 metric 18 outside ×1.3 tolerance band … scaling not honored at the observed magnitude"); all other suites green — no cross-arm contamination; R-003 "never a tolerated green" holds mechanically (tolerance-band assert fires before the delta line by assertion order). | No fix owed; completeness adjudged with probe proof. |
| G1/G2 self-discrimination | any arm's judgment matchable by a no-op change? | **YES, two of them.** A seed-ignoring PRNG passes G1 (byte identity still holds) — AND even my first single-channel version of the sensitivity arm was masked because entry ids embed the raw seed. A count-ignoring generator passes G1/G2 at the default while voiding every E4/E5 volume request. | Pure addition D-26a-17: G4 (DUAL-channel — raw bytes + id-stripped payload; the second channel PROVEN necessary by staged `mulberry32(0)`) + G5 (exact count honoring at 800/3000 + non-vacuous census counter). Both negative controls proven (each no-op reds exactly its own arm while siblings stay green — the blind spot is documented, not hidden). |
| F closed-threshold helpers | can `≈16.67 ms` strictness or `<100 ms` be forked at one call site with every arm green? | **NO.** judgeFps `<`⇒`<=` ⇒ exactly F2c reds (15/16) · derivation `<`⇒`<=` ⇒ exactly F2e reds (15/16) · exported FPS_FRAME_BUDGET_MS +5ms constant fork ⇒ F2a+F2b+F2c all red (13/16 — the verdict's budgetMs-naming assert pins exported-constant ≡ behavior). | Completeness adjudged with probe proof; NO arms invented. |
| Baseline-fixture edge shapes / B5 robustness (thin-surface scan) | real gaps worth an arm? | **YES for corpus-level vacuity branches** (missing/empty files, unparseable JSON, malformed row beside a clean sibling — none exercised by the step-4 arms; each is a distinct detection branch with its own vacuous-green surface under rot). **NO for B5 instrument parsing beyond the emission needle** — the gate parses only the two committed docs fixtures (both machine-shaped); robustness over arbitrary counter lines would be padding outside the pinned contract. | Arms added: D-26a-11…D-26a-14 (six fixture trees, arms B7/B7b/B8/B9/B10). Surface completeness for everything else recorded explicitly rather than padded. |

## 1. Pre-expansion baseline census @ `233761fb` (freshly executed this session — reproduces the start-head record of dispatch)

| Lane | Result |
|---|---|
| M1 structure test (`test-ci-structure.sh`) | rc=0 · zero FAIL lines · extractor 7/7 + 3/3 counters present |
| Retirement wrapper (M2 matrix + M3 sweep) | rc=0 PASS · `files scanned = 93` |
| Anti-rot halves by explicit fixture invocation | full rc=0 PASS / partial-ci rc=1 BITEs (dangling ci.yml step named) / partial-docs rc=1 BITEs (missing RETIRED marker in docs/ci-cd.md named) |
| B wrapper (`test-check-cold-start-budget.sh`) | rc=0 PASS all arms · planted halves by direct gate invocation: regression VIOLATION(2400≥2000)+boundary-exact-2000 rc=1 · legal rc=0 · vacuous-empty VACUITY rc=1 · selftest rc=0 OK-lines |
| Budget gate on REAL root (local direct run) | **rc=1 — NAMED pre-first-capture state**: "VACUITY: no recorded baseline rows AND no committed machine-produced measurement records … UNPROVEN in this tree … never a vacuous green". Recorded state of Task-2/Task-3 open halves; C-2 probe #1 (close chain) owns it — NOT authored around here, not re-litigated. |
| test-utils node lane (forced; direct counters) | tests 16 / pass 16 / fail 0 |
| mobile unit (wrapper forced + direct census) | wrapper rc=0 · tests 199 / pass 199 / fail 0 |
| render `turbo run test:render --force` | Suites 18/18 · Tests 109/109 (H2 honored-not-tolerated armed+satisfied) |
| typecheck `--force --continue` | Tasks 6/6, cached 0 |
| lint CI-shape (`pnpm lint`) | rc=0 · all 7 packages "No fixes applied" · zero error-class (per-package file counts: design-tokens 10 / config-typescript 3 / ui-native 19 / domain 7 / validation 10 / test-utils 14 / mobile 108; the tolerated noNonNullAssertion warning census stands) |
| Structural gates direct battery | 12/12 executed: 11 rc=0 with named PASS counters (circular-deps · consistency · externalized-strings · import-boundaries · network-ban "51 app-code files" · no-secrets sweep clean · purity · skeleton-shape · taxonomy-version artifacts-checked=3 sha-match · token-only-styling · workspace-protocol) + cold-start-budget-on-real-root rc=1 = the named pre-first-capture vacuity above (dispatch's "7× structural PASS" class all green; content gates reported for completeness) |

## 2. Staged-probe ledger (every staged file restored byte-exact — sha256 pre/post identical, `sha256sum -c` OK at each restore; worktree `git status --porcelain` clean of staged artifacts between rounds)

| # | Family | Staged state (throwaway) | Expected | Observed | Restore proof |
|---|---|---|---|---|---|
| P1 | B | gate .mjs selftest FORGED: both `evaluate()` calls in `--selftest` bypassed with hardcoded results, PASS output lines preserved byte-identical | all arms green (blind spot) | wrapper rc=0 — blind spot confirmed: a perfect forgery passes every current arm; the fixture matrix is what witnesses real drift | pre/post sha256 of `scripts/gates/lib/check-cold-start-budget.mjs` = `a673af5d…8978219` identical · git clean |
| P2 | B | selftest forged + comparison core neutralized (`measured >= BUDGET_MS` ⇒ never fires) — planted drift pair AND real drift blind to the judge | fixture arms red regardless of selftest | wrapper rc=1: "B2-planted-regression-red … expected FAIL but gate PASSED" + "B2-boundary-strict-less-than … expected FAIL but gate PASSED" — REAL DRIFT CANNOT SLIP THROUGH a blind selftest | same blob OK · git clean |
| P3/P3b | B | emptiness detection disabled (named branches only / ALL branches: corpus-empty check, empty-corpus branch, row-absent, recProblem/baseProblem) | vacuity arm must not pass vacuously | partial disable ⇒ no vacuous green (rowProblem malformed fallback catches it, misnaming vs contract); full disable ⇒ gate greens self-contradictorily BUT arm REDs: "B1-vacuity-named-red … vacuity silently swallowed (no-false-green #2 broken)" | same blob OK · git clean |
| P5-decoy | B | e2e script emission line `echo "COLD_START_TO_INTERACTIVE_MS=${ms}" >>"$cap"` removed; comments L46/L87 + green-message body retained | current bare-token needle: decoy satisfied (weakness) ⇒ after fix: bites | pre-fix wrapper rc=0 (decoy proven); post re-anchor, same staged state: rc=1 with named red naming the EMISSION binding | `scripts/e2e/run-shell-cold-start-arms.sh` sha256 = `5c961408…b0974` identical · git clean · real bytes: strict idiom occurrence count = 1 (liveness) |
| P-M-trail / indent / col0 | M | full fixture ci.yml + planted comment in each shape (trailing space-anchored on `permissions:` / indented whole-line inside a job / column-0 at EOF), naming the deleted gate script | trail+indent stripped (no false-fire); col0 survives and bites | rc=0 / rc=0 / rc=1 — BITE names the planted line exactly; binding = "every comment whose # has a preceding space char is stripped" (§H prose refined) | staged trees under /tmp only (committed fixture bytes untouched) · git clean |
| P-M-decoy | M | partial-docs + one decoy compound-marker line in an unrelated section (real status line absent) | whole-file needle satisfied ⇒ false green demonstrated | rc=0 PASS — **false green proven**; closed by D-26a-15 region pin (+ committed `decoy-marker` fixture as permanent self-proof: M1 passes, M2d bites) | /tmp staged · git clean |
| P-M-neutral | M | wrapper copy with M2d judgment bypassed (always `st=present`) + M2e helper extraction no-op'd | exactly the arms whose expectations depend on live mechanisms red | rc=1: M2d-partial-docs-bites + M2d-decoy-marker-bites ("got present") + M2e code_hits=0/col0_hits=0 — trail/indent correctly NOT red (their expected value 0 holds under no-op; only the "expects a live bite" probes self-discriminate) | `scripts/tests/test-tripwire-retirement.sh` sha256 = `3f263bf1…7508050f` identical · git clean |
| P-H | H | render-helpers.ts fontScale mechanic disabled (renderWithTheme ignores scale entirely) | exactly one test reds, on H2's own named control, others green | Tests 1 failed / 108 passed of 109; Suites 1/17 — the failing arm is H2 with "H2 NAMED RED: scale-1.3 metric 18 outside ×1.3 tolerance band around 23.4 … scaling not honored at the observed magnitude" | `packages/test-utils/src/render-helpers.ts` sha256 = `a0a11127…e2c1910` identical · git clean |
| P-F1/P-F2/P-F3 | F | judgeFps `<`⇒`<=` / derivation `<`⇒`<=` / exported constant +5ms forks (one at a time) | each fork reds the dedicated boundary/naming arms | 15/16 fail=1 exactly F2c · 15/16 fail=1 exactly F2e · 13/16 fail=3 {F2a,F2b,F2c} — no fork stays all-green (one early syntax-mangled stage attempt produced 15 reds as a load-failure artifact and was DISCARDED before being counted — recorded for transparency) | `packages/test-utils/src/perf-scaffold.ts` sha256 = `ef9dcf0f…acfb3022` identical · git clean |
| P-G1 | G | generator PRNG seed-ignoring (`mulberry32(0)`) | strengthened G4 reds (channel 2), G1/G5 stay green | fail=1 exactly G4 channel-2 ("with ids stripped … IDENTICAL data payloads … only the cosmetic id field differs"); single-channel byte-compare proven INSUFFICIENT first (it passed — the defect my own probe exposed, fixed in-pass) | `packages/test-utils/src/catalog-fixture.ts` sha256 = `f834ee24…d334599` identical · git clean |
| P-G2 | G | generator count-ignoring (loop bound ⇒ DEFAULT_COUNT) | exactly G5 reds, G1/G4 stay green | fail=1 exactly G5 ("requested 800 entries, got 512") | same blob OK · git clean |

## 3. Arms added / changed per surface (all committed; register in `atdd-checklist-2-6-performance-budgets-e2e-harness.md` §Step 6a registrations)

**B family — `scripts/tests/test-check-cold-start-budget.sh` + fixtures (D-26a-10…D-26a-14):**
- CHANGED: B5 marker needle re-anchored bare token ⇒ emission idiom `echo "COLD_START_TO_INTERACTIVE_MS=` (+ pin comment + red-message updated). Proven both directions over the same staged decoy state.
- ADDED arms (inside the harness-present branch, each with fixture-presence guards per §I(a)): **B7/B7b-vacuity-corpus** (missing/empty files ⇒ MISSING naming; parseable-empty objects ⇒ UNPROVEN pre-first-capture naming — the exact real-root state shape) · **B8-row-malformed** (malformed row NAMED with its defect + `targets checked = 1` counter proving the clean sibling still checked — partial-corpus semantics) · **B9-unparseable-json** (broken bytes ⇒ "unusable — unparseable" named) · **B10-order-invariance/no-early-exit** (mixed multi-target twins in both key orders, violator placed FIRST in sort order so an early-exit-after-violation rot desyncs the `targets checked = 2` counter; identical VIOLATION sets required across twins).
- ADDED fixture trees (FIXT-class values throughout): `corpus-missing`, `corpus-empty-both`, `unparseable-json`, `row-malformed`, `multi-mixed`, `multi-mixed-reordered`.
- Negative control: one composite branch-rot staged over the gate reds EXACTLY {B1 (cross-arm), B7, B7b, B8, B9, B10} while B2/B3/B4-selftest/B5/B6/X4a stay green — per-arm discrimination proven in a single run.

**M family — `scripts/tests/test-tripwire-retirement.sh` (D-26a-15/D-26a-16):**
- ADDED **M2d region-scoped marker arm**: awk extraction of the §Maestro tripwire section (header ⇒ next `## ` heading; non-empty guard named) + compound-marker required INSIDE it — run over full(present) · real REPO_ROOT docs(present, live pin) · partial-docs(absent=biting by design) · decoy-marker(absent).
- ADDED **M2e helper-binding arm**: verbatim extraction of the REAL `grep_forbid` bytes from test-ci-structure.sh at run time (extraction-empty ⇒ named red), namespaced copy with probe-local failure channel over four planted comment shapes; asserts measured matrix 1·0·0·1.
- ADDED fixture tree: `decoy-marker` (= full with the in-region status line replaced by neutral prose + one decoy compound-marker line outside the region — the permanent self-proof).

**G family — `packages/test-utils/src/catalog-fixture.test.ts` (D-26a-17; node lane 16→18):**
- ADDED **G4-seed-sensitivity** dual-channel: raw-byte pair AND id-stripped payload compare between two pinned seeds, both with non-empty guards + printed sha pair. Second channel proven necessary by P-G1 (ids embed the raw seed by design — a PRNG seed-noop left byte-compare green).
- ADDED **G5-count-honored**: exact length asserts at requested 800/3000 + `censusCatalogFixture` non-vacuous counter over the 800-entry corpus (resolved from the public entry — a first draft that referenced it statically died with a ReferenceError and was fixed in-pass before commit).
- The file's new lines were house-formatter-normalized (biome) post-hoc after the CI-shape lint caught the format diff; behavior re-proven 18/18 byte-identical counters.

**H/F families: NO permanent changes** — completeness adjudged with the probe proofs above (both source files restored byte-exact and committed state unchanged).

## 4. Vacuity / flakiness sweep results

- Every new arm asserts a POSITIVE observable over a proven-NON-EMPTY target (fixture-presence guards; non-empty region extraction named when empty; corpus-length guards in G4/G5); counters printed wherever vacuity is possible (`targets checked`, `baseline rows =`, `entries generated = n · conformed = n/n`, M2d region line counts, M2e hit matrix).
- **Determinism proven by repeated execution:** render lane run twice at final head ⇒ byte-identical census (18/18 · 109/109) and identical `[H2]` metric line (`1.0→18 · 1.3→23.400000000000002`) — the frame-timing arms run over mocked RN callbacks with no real timers; test-utils node lane run twice ⇒ byte-identical counters incl. the G4 sha pair (seeded PRNG deterministic). No flake-inducing timing assumptions found in any new or extended suite.
- Self-inflicted false-green incident of record (caught + fixed IN-PASS before commit, zero escape): first draft of M2e reset the wrapper's global `FAILURES` array inside its probe function — which would have silently swallowed every prior arm's reds before `summarize`. The staged neutralization run exposed it (green wrapper with contradicted counters); fixed to a namespaced probe-local channel; the corrected behavior is itself pinned by P-M-neutral. Second process note: my own harness typos this session (wrong turbo filter name; in-package test invocation at root; one syntax-mangled stage) were each caught immediately by observed output and re-executed correctly — none touched committed record state.

## 5. Findings register (step 6a)

- **F-6a-M1 (LOW, documentation precision only):** design §H's wording ("grep_forbid strips only trailing space-anchored comments; a full-line comment would false-fire") and checklist D-26a-3 rationale overstate one direction — indented whole-line comments are ALSO stripped by `[[:space:]]#.*$`; the residual false-fire surface is exactly column-0 `#` lines. No arm impact (D-26a-3's mobile-e2e.yml rewrite was forced by M3's unscoped PLAIN-grep sweep, which stands on its own); the measured binding is now permanently pinned by D-26a-16.
- **No implementation-code findings.** Zero application-code movement across the whole pass (the expected shape — confirmed: every staged probe touched only scaffold/test bytes and was restored byte-exact; no probe exposed an implementation defect requiring a bounce to DEV).

## 6. Deviations register from house pattern for THIS step

*(Empty — no deviations registered. All in-pass fixes are recorded as re-anchors/additions with their own deviation numbers D-26a-10…D-26a-17 in the checklist per the any-step remediation rule; process incidents of §4 are operator-error notes, not house-pattern deviations.)*

## 7. Terminal battery census @ final head (freshly executed at exit; deltas vs start-head record)

| Lane | Start head `233761fb` | Final head (this pass) |
|---|---|---|
| M1 structure test | rc=0 · zero FAIL | **rc=0 · zero FAIL** (unchanged — no pinned needle touched) |
| Retirement wrapper | rc=0 · scanned 93 | **rc=0 · scanned 93 + M2d counters (full present / real-root present / partial-docs absent / decoy-marker absent) + M2e matrix 1·0·0·1** (arms added, same verdict shape) |
| Anti-rot halves (fixture invocations via structure test) | full PASS · partial-ci BITEs · partial-docs BITEs | **unchanged trio + decoy-marker = rc=0 under M1 (the documented whole-file-defeated state — the bite belongs to M2d in the retirement wrapper, proven biting)** |
| B wrapper | rc=0 all arms | **rc=0 — now with re-anchored B5 + new B7/B7b/B8/B9/B10 green** (their negative controls proven §2) |
| Budget gate on real root (local) | rc=1 NAMED pre-first-capture VACUITY | **identical named line, rc=1 — unchanged recorded state; C-2 probe #1 remains close-chain territory** |
| test-utils node lane (forced + direct census) | 16/16/0 | **18/18/0 (+G4/G5)** |
| mobile unit (wrapper forced + direct) | rc=0 · 199/199/0 | **rc=0 · 199/199/0** (unchanged — zero implementation movement, as expected) |
| render `--force` | Suites 18/18 · Tests 109/109 | **identical (incl. byte-identical H2 metric line across two runs — determinism)** |
| typecheck `--continue --force` | Tasks 6/6 | **Tasks 6/6** (one in-pass fix: G5's cast to the pinned two-parameter contract) |
| lint CI-shape | rc=0 · 7 pkgs "No fixes applied" | **rc=0 · 7 pkgs "No fixes applied"** (in-pass house-formatter normalization of my appended lines; tolerated warning census unchanged) |
| Structural gates direct battery | 11× PASS + budget real-root named vacuity | **identical** |

## 8. Commits on `agent/E2-S6` this pass (noreply identity, pushed after each batch)

- `eec23f3` — B family: B5 emission re-anchor + B7–B10 arms + six fixture trees (checklist D-26a-10…14 registered in same commit)
- `2e368d6` — M family: M2d region pin + decoy-marker self-proof fixture + M2e helper-binding arm (D-26a-15/16 + F-6a-M1 recorded)
- `9a9beae` — G family: G4 dual-channel + G5 arms, node lane 16→18 (D-26a-17)
- final record commit (this artifact + story loop-record row `6a` + change-log v0.7)

**DOX pass:** no-op expected and observed — all changes are insertions inside existing `_bmad-output/test-artifacts/` trees and scaffold files whose owning contracts already cover this class of work; root rail and Child DOX Index untouched (house pattern).
**Tree state at exit:** clean (`git status --porcelain` empty after the record commit); every staged probe file verified byte-exact restored via sha256 before each subsequent round.
