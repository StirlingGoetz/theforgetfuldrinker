# Edge Case Hunter — branch/boundary walk of Story 2.6 delta (loop §3 step 7)

**Session:** bmad-dev (Amelia), loop step 7 layer 2 — fresh context-isolated session per §3A clause 2; deliberately distinct from every implementation/TEA pass on this story. Judgment from the diff + named artifacts + probes executed THIS session only.
**Worktree/head:** `/workspace/.worktrees/agent-E2-S6` @ `f350dca7…` (verified first), branch `agent/E2-S6`, tree clean; surface = full story diff `14c41a5..f350dca`.
**Constraints honored:** READ-ONLY over all code/test/config surfaces — where the house staged-probe pattern would mutate repo bytes, this layer instead (a) runs committed scripts against `/tmp` fixture trees through their documented `[root]`/explicit-path parameters, (b) extracts helper programs VERBATIM from committed bytes into `/tmp` and executes them there (the M2e "test the real bytes" principle), or (c) imports the package public entry under plain node for pure-family edge calls. Jest-lane-only surfaces that cannot be executed read-only are code-INSPECTED and labeled as such — per method, an unhandled edge is reported only with an executed demonstration; inspection-only suspicions are listed in the examined tables, never promoted to findings. **D-26-6: ZERO CI probes** (no `check-all.sh`/`test-integration.sh` aggregate). C-5 context-only.
**Method:** every branching path and boundary condition on the touched surfaces walked; report ONLY unhandled edges with an executed demonstration each — method-driven, not attitude-driven.

## Findings (unhandled paths only)

### F-7-2 — LOW · implicated step 5 (implementation — Task 5 perf-scaffold helpers) — both pure judges PASS on negative inputs, contradicting the module's own documented fail-closed intent; reachable through this story's own hook→judge chain

**Evidence (executed THIS session over the committed public entry in plain node — `/tmp` script importing `packages/test-utils/src/index.ts`; zero repo writes):**
| Probe | Observed | Contract position |
|---|---|---|
| `judgeFps([-5])` | **pass=true**, measuredMs=−5 | non-physical input yields a GREEN verdict |
| `judgeDerivationBudget(−5)` | **pass=true** | same class on the derivation judge |
| committed `installFrameTimingHook()`: `record(100); record(90)` → `durations()` = **[−10]**; then `judgeFps(those durations)` ⇒ **pass=true** | the story's own hook→judge export chain turns non-monotonic timestamps into a green verdict — no intermediate guard exists (the hook emits raw consecutive deltas, unclamped) | documented buffer contract says "per-frame deltas, in order" with no domain validation; E4/E5 inherit BOTH exports verbatim per the forward-consumer contract |

Contrast with the module's own pinned discipline: `mean()` L36 — "empty corpus is unjudgeable — **the verdict fails closed, never a silent pass**" (implemented: `judgeFps([])` ⇒ pass=false/NaN ✓ re-proven) — but that fail-closed intent stops at emptiness/non-finiteness (`Number.isFinite` gate); NEGATIVE values pass the finiteness check and satisfy `x < budget`, so invalid input in this domain (a frame duration or a wall time cannot be negative) reads green.
**Why it matters:** E4's 60 fps gate and E5's <100 ms gate WIRE against exactly these helpers verbatim (spec §Forward-consumer contract); a misbehaving mock, clock anomaly, or upstream data error that yields a negative duration/wall-time would pass the flagship NFR-11 gates silently. **No live exposure at this head** — every consuming arm feeds monotonic synthetic series (node lane 19/19 + render 109/109 re-proven below), and all closed-contract strictness surfaces are fully pinned (below).
**Fix guidance (authoritative):** in `judgeFps`, validate each frame value is finite AND ≥ 0 before judging (a single invalid frame fails the verdict closed, named — mirroring the existing NaN fail-closed); in `judgeDerivationBudget`, extend the `Number.isFinite` gate to require `wallTimeMs >= 0`; add ONE pure-addition arm pinning the negative-input red in each family's test file (F-class; both directions: exactly-at-zero stays a legitimate pass, negative is RED named). No other helper bytes move.
**Severity calibration:** LOW — no live defect at head (all consumers green over valid series); requires non-physical upstream input to activate; cheap two-line fix + one arm per judge.

## Budget gate comparison core & vacuity shapes (walked)

**Boundary points (executed, explicit roots over `/tmp` trees):** measured 1999 ⇒ rc=0 PASS · **2000 exact ⇒ rc=1 VIOLATION** ("strict less-than" named in the message) · 2001 ⇒ rc=1 — the strict-less-than contract holds at all three points; committed `boundary-exact-2000` + `regression`(2400) fixtures bite identically via direct gate invocation.
**Vacuity shape map (all branches walked):** missing/empty baseline ⇒ early VACUITY MISSING named rc=1 ✓ · unparseable BASELINE ⇒ "unusable — unparseable" named rc=1 ✓ (B9 pinned) · both corpora empty ⇒ UNPROVEN pre-first-capture named rc=1 ✓ (reproduced verbatim on the real root, canonical explicit-root form; byte-identical to the record of reference) · record present + baseline row absent ⇒ VACUITY "baseline row absent … re-record procedure commits BOTH" named rc=1 ✓ (`vacuous-empty` fixture) · **baseline rows present + records absent/empty/unparseable ⇒ rc=0 PASS with `targets checked = 0` — UNHANDLED; owned as F-7-1 in the blind-hunter layer (evidence table there), not re-reported**.
**Malformed-row semantics:** committed `row-malformed` fixture → malformed row NAMED + clean sibling still checked (`targets checked = 1`) ✓ · multi-target order-invariance (`multi-mixed`/`-reordered`) identical VIOLATION sets, counter=2 both orders ✓ — re-proven by the B wrapper run (rc=0 all arms) + direct invocations.
**Selftest:** `--selftest` rc=0 "drift detected AND legal passed" (both halves over the same comparison core; reads no repo files).

## Retirement wrapper region extraction + matrix branches (walked)

The awk program was extracted **verbatim from committed bytes** (`sed`/python on `test-tripwire-retirement.sh` L127) and executed in `/tmp`; marker detection used the pattern file extracted verbatim from the wrapper's own L129.
| Edge shape | Behavior (executed over verbatim bytes) | Verdict |
|---|---|---|
| duplicate `## Maestro tripwire` headers, status line before the dup / decoy after | region truncates at the SECOND header occurrence itself (rule-1 exit fires on it); marker counted only in the first block ⇒ deterministic; a moved-marker duplication REDs ("absent") — fail-safe direction | HANDLED correctly (new shape beyond 6b's four) |
| `###` sub-heading inside the region | `/^## [^#]/` does NOT treat `###` as terminator ⇒ subsection content stays in-region, no false "present", no spurious truncation | HANDLED correctly |
| header + marker at EOF tail (no following heading) — 6b's B1''/B2''' class | region binds to EOF; marker present/absent adjudicated exactly as the record predicted | BINDS CORRECTLY (independent re-proof of the 6b handoff ruling) |
| doc file missing / header absent entirely | L125/L126 named-precondition reds ("docs file missing" / "section header … absent") — both guards live in committed bytes | HANDLED (named, not silent) |
| region extraction EMPTY guard (L128) | unreachable defensive dead code by construction (a grep-verified-present header guarantees ≥1 extracted line) — harmless; the named red can only fire if awk and grep disagree on presence | CLEARED as designed-defensive |
| M2e comment-shape matrix over REAL helper bytes | re-proven THIS session: `code=1 · trailing=0 · indented=0 · column0=1` (expected 1·0·0·1) — the measured binding stands | HANDLED + pinned |
| fixture matrix via `[target-root]` absolute invocations | full rc=0 · partial-ci rc=1 dangling L95 named verbatim · partial-docs rc=1 missing-marker named verbatim · decoy-marker rc=0 under M1 (bite owned by wrapper M2d: "absent" ✓) · nearmiss-ci rc=0 under committed strict needle (inert plant; bites only under a loosened form — the D-26a-18 pin, re-proven by the wrapper's M2f green-silent + no FAIL lines) | ALL HANDLED as designed |

## test-utils helper input edges (executed over the committed public entry, plain node)

| Helper / edge | Executed observation | Verdict |
|---|---|---|
| `generateCatalogFixture(7, 0)` / `(…, −3)` / `(…, 1.5)` | all THREE throw the named error ("count must be a positive integer") — zero-entry corpora are unreachable through the generator; empty-census path still carries its own NAMED warning in `censusCatalogFixture` (inspected: count=0 ⇒ WARNING line, never silent) | HANDLED both layers |
| single-entry `(42, 1)` | exactly one entry, conforms to the pinned {id,label,createdAtMs≥0} contract (`fixt-catalog-42-0`, createdAtMs=1700311150014 ≥ 0) — loop bounds + epoch anchor correct at count floor | HANDLED |
| `NaN` seed | maps to the seed-0 sequence (labels byte-identical between `NaN` and `0`) — degenerate input yields a VALID deterministic conforming output; no arm or consumer uses NaN seeds; ids embed the requested-seed string per D-26a-2/G4 design, so G4's dual channel would still discriminate any PRNG rot | DISMISSED (no contract claims seed-domain validation; no false green — output remains conforming + deterministic) |
| `judgeFps([])` / warmup exceeding series length | pass=false with measuredMs=NaN (fail-closed, as documented) · `warmupFrames:9` over 2 frames ⇒ judged=[] ⇒ NaN ⇒ red | HANDLED |
| exact-boundary mean (two frames at exactly 1000/60) | **pass=false** — strictness re-proven in MY OWN invocation (matches F2c's pinned semantics; the committed arm bites identically per lane runs below) | HANDLED + pinned |
| negative frame/wall-time inputs | pass=TRUE on both judges ⇒ **F-7-2 above (the one unhandled edge found)** | UNHANDLED — finding |
| `installFrameTimingHook`: fresh buffer / reset / independence / non-monotonic | fresh `durations()` = [] ✓ · `reset()` clears ✓ · two hooks hold independent state (b1 empty post-reset, b2 unaffected) ✓ · non-monotonic `(100,90)` ⇒ `[−10]` (feeds F-7-2's chain) · single timestamp ⇒ 0 deltas (n−1 law holds at the floor — my probe's expected line initially miscounted this; corrected by re-reading the contract: "n timestamps ⇒ n−1 consecutive deltas") | HANDLED, except the non-monotonic→green chain owned by F-7-2 |
| `createRecordingStoreHarness`: FIFO / failing job / seam counters | contract usage via handle works (enqueued=2); a FAILING middle job never strands later writers (order `abc`, rejection surfaces on that job's own promise only — 2.3 writer.ts semantics mirrored) ✓ · destructured bare-call throws TypeError — OUTSIDE the documented method-on-object interface, no in-contract consumer reaches it | HANDLED / dismissed-out-of-contract (trap recorded for completeness) |

## render-helpers fontScale edges (code-INSPECTED only — jest-lane exclusive under this step's read-only constraint; NOT executable here without writing a test file, which the dispatch forbids ⇒ inspection items are listed, never promoted to findings)

- `opts.fontScale` undefined or within 1e−9 of 1 ⇒ plain render path (no interposition) — boundary at exactly 1 handled by design ✓
- `fontScale=0` / negative ⇒ faithful emulation of the native law (fontSize×factor, incl. 0/negative) — the documented contract is "scaled per the documented native law"; no OS produces these; H2's armed planted-delta selftest would red any mechanic neutralization anyway (re-proven green via lane runs below)
- `NaN` scale ⇒ silently takes the default path (`Math.abs(NaN−1) > 1e-9` is false) — caller-garbage class; no arm claims NaN handling; NOT executable read-only here (the export throws NAMED PRECONDITION-MISSING before the scale branch under plain node) ⇒ recorded as inspected-and-unpromoted
- interposition hygiene: patches `jsx|jsxs + createElement`, restores ALL in `finally` even on throw (window = one synchronous act-render); double-scale prevention reasoned from code: pre-existing caller-tree elements scaled exactly once by the bottom-up walk, creation-time children scaled once at creation inside the patch window — the two paths are mutually exclusive by element birth-time; registered-stylesheet refs / functions treated as no-font (identity, never a false scale)
- H2's honored-not-tolerated control: metric line re-proven verbatim below (`1.0→18 · 1.3→23.400000000000002` — genuinely scaled values, delta>0 armed)

## ci.yml / docs re-anchor behaviors (walked + executed)

- `ci.yml`: tripwire step removed + job name de-suffixed · budget gate named EXPLICITLY once with `"$PWD"` (hygiene loop is an explicit 8-name list — no glob double-run, verified in the committed bytes) · M1 forbid needle binds on real root (rc=0, zero FAIL; extractor trio 7/7+3/3 counters verbatim = strings single-source stays wired post-retirement per D-26-2)
- `docs/ci-cd.md`: RETIRED section header retained in place + compound marker on the FIRST content line (`Status: RETIRED … Story 2.6` — re-proven present via region extraction over real root, 18 lines) · inventory row L11 rewritten off the enumeration (X4b satisfied by the wrapper run rc=0) · §Performance budgets section + AWAITING-FIRST-RECORD baseline row + re-record procedure all present (byte-verified in diff)
- `mobile-e2e.yml`: single-line comment rewrite per D-26a-3; zero filename mentions of either deleted artifact anywhere in the workflow (M3 sweep: 0 hits over its 93-file corpus — re-proven via wrapper run); cadence pin (dispatch + weekly, never PR-gated) byte-stable
- `docs/performance-baseline.json`: checked-in `{}` = exactly 3 bytes = the named pre-first-capture state (a fabricated row would be false green — spec Task-2 rationale; gate reads it UNPROVEN-red ✓ reproduced)

## Deletion check (cross-ref)

Post-retirement dead-reference census executed repo-wide in the blind-hunter layer (C3/C4): zero live-consumer mentions of either deleted name outside intentional pins + ratified records; orphaned `fixtures/tripwire/` tree inert and name-clean. No finding.

## Lane re-proofs backing this layer's verdicts (fresh runs at `f350dca`)

test-utils node lane ×2: **tests 19 / pass 19 / fail 0** both runs rc=0 · mobile unit direct census **199/199/0** (+wrapper forced rc=0) · render `turbo --force` **Suites 18/18 · Tests 109/109** with `[H2] catalog icon fontSize 1.0→18 · 1.3→23.400000000000002` verbatim (deterministic, honored-not-tolerated armed) · typecheck **Tasks 6/6, cached 0** · lint CI-shape rc=0, 7/7 "No fixes applied", ZERO error-class markers, per-package file counts exact vs record (test-utils 15 = intended +witness delta) · structural gates direct battery **11× rc=0** + budget real-root **rc=1 NAMED UNPROVEN** (canonical explicit-root form; check-all/test-integration aggregates NOT run — D-26-6 close-chain reservation honored).

## Layer bottom line

**FINDINGS (1):** F-7-2 (LOW — both perf-scaffold judges pass negative inputs, contradicting their own documented fail-closed intent; demonstrated through the story's own hook→judge chain; no live exposure at head; E4/E5 inherit verbatim). Every other walked boundary on the touched surfaces is HANDLED and pinned or correctly binds by executed proof: comparison-core boundary trio · full vacuity map (its one unhandled branch owned as F-7-1 in the blind layer) · malformed/order semantics · region extraction over duplicate-header/EOF-tail/subheading shapes + all four committed fixture states + the M2e measured matrix · generator count-floor/validation edges · judge strictness at both pinned thresholds · hook lifecycle/independence · store-harness FIFO/failure isolation · all re-anchor behaviors. ZERO CI probes; zero repo writes (all edge probes over `/tmp` trees, verbatim byte extraction, or public-entry imports).

## Re-run (bounce #3 closure gate — loop §3 step 7 RE-RUN)

**Session:** bmad-dev (Amelia), loop step 7 layer 2 RE-RUN — fresh context-isolated session per §3A clause 2; deliberately distinct from the original step-7 pass AND the remediation session that authored D-26a-21. Judgment from the diff + named artifacts + probes executed THIS session only (committed public entry under plain node v24 / `/tmp` explicit-root trees; zero repo writes outside this artifact — every staged neutralization restored byte-exact via sha256).
**Worktree/head:** start head `d14393e0…` = origin tip (verified first), tree clean. Constraints honored: READ-ONLY over code surfaces · **D-26-6 ZERO CI probes** (no aggregates) · C-5 context-only.

### Both judges' NEW gates walked at their boundaries (executed THIS session over the committed public entry)

| Probe (executed) | Observed | Verdict |
|---|---|---|
| `judgeFps([0])` | pass=**true**, measuredMs=0 — exactly-zero is physical | HANDLED + pinned green by F2g |
| `judgeFps([-0])` | pass=true, measuredMs=0 — IEEE −0 ≡ 0 (`-0 >= 0` true); identical verdict to `[0]`, not a negative magnitude | EQUIVALENT-to-pinned (examined; no distinct edge) |
| `judgeFps([NaN])` / `([Infinity])` / `([-Infinity])` | pass=false in all three (non-finiteness fails closed — pre-existing gate, re-proven under the new composite predicate) | HANDLED + pinned |
| `judgeFps([16, 16, −5])` default path | pass=**false** although mean=9 < budget≈16.67 — a SINGLE invalid frame fails the whole verdict closed (pre-fix this exact shape read GREEN: mean-based only) | HANDLED by the new gate; rot shape pinned red by F2g's `[-5]` arm |
| warmup+window interaction, negative OUTSIDE the judged window: `judgeFps([−5,10,10], {warmupFrames:1})` and `({window:2})` over the same tail shape | pass=**true** in both — the negative sits inside a caller-DECLARED exclusion region; per the module's own contract warmup/window are "documented, explicit exclusions only", so the domain gate binds the JUDGED series (what is measured), never frames the caller explicitly excluded | HANDLED BY CONTRACT (exclusion is declared, not implicit — F2f pins that the default path excludes NOTHING) · same series on the DEFAULT path ⇒ pass=false, re-proven below |
| negative INSIDE the judged window: `judgeFps([10,10,−5], {window:2})` ⇒ judged=[10,−5] | pass=**false** — any invalid frame inside the judged series fails it regardless of position or mean | HANDLED + pinned |
| combined application order `{warmupFrames:1, window:2}` over `[−5,16,16]` | warmup slices first (drops −5), then window keeps [16,16], measured=16 < budget ⇒ pass=true — documented slice-then-cap order verified live | HANDLED (deterministic order) |
| degenerate cap `judgeFps([−5,10,10], {window:0})` | judged=slice(−0)=slice(0)=FULL series ⇒ pass=false — explicit `window:0` is a no-op cap (pre-existing semantics, not introduced by this fix); under the new domain gate it is fail-safe in every state (any negative in the full series reds) | EXAMINED + DISMISSED as an edge of the NEW gates (pre-existing cap semantics; step 7's original walk already traversed warmup/window edges and flagged none; directionally fail-safe — inspection items are never promoted to findings per method) |
| `judgeDerivationBudget(0)` / `(−0)` | pass=true both (exactly-zero physical; −0 ≡ 0 equivalent) | HANDLED + pinned green by F2h |
| `judgeDerivationBudget(NaN)` / `(Infinity)` / `(−5)` | pass=false all three — non-finiteness (pre-existing) and NEGATIVITY (new gate) both fail closed | HANDLED + pinned red by F2h |
| the finding's OWN demonstrated chain: hook `record(100); record(90)` ⇒ durations `[−10]` ⇒ `judgeFps([−10])` over committed bytes | pass=**false** (was GREEN pre-fix — non-monotonic timestamps no longer read green through this story's own hook→judge export chain) | HANDLED + pinned by F2g |

### Gate branch-ordering edges over `/tmp` explicit-root trees (all orderings of baseline×records states)

Executed the full 5×5 matrix (baseline {ok-empty `{}`, ok-nonempty, absent-file, 0-byte, unparseable} × records {absent, 0-byte, `{}`-ok-empty, unparseable, present-ok}) cell-by-cell over `/tmp` explicit roots: broken-baseline cells (missing/0-byte/unusable) exit the gate's EARLIER baseline-named branch in EVERY records state — ordering is deterministic and the named class always reflects the dominant break · ok-empty-baseline × every non-conforming records state takes UNPROVEN (both-empty), including records-non-ok — **the mirror branches deliberately do NOT fire when the baseline corpus is empty** (replayed byte-identical against committed `corpus-empty-both` via cmp; primary matrix record in the blind-hunter §Re-run of this same pass) · ok-nonempty-baseline × {absent/0-byte} ⇒ missing-form mirror VACUITY · × `{}`-ok-empty ⇒ L208 "ZERO committed measurement records" VACUITY · × unparseable ⇒ unusable-form with the parse-error string surfaced · × present-ok-conforming ⇒ the matrix's ONLY green cell. Every ordering is handled, named where red, and fail-safe: no branch order admits a vacuous or misnamed green.

### F-7-2 re-proof by THIS session's OWN staged neutralizations (N-B1 / N-B2)

Liveness pre-checked (worktree blob == committed `e4b0d02…`). One judge weakened at a time, each restored byte-exact by sha256 before the next:
- **N-B1** — staged `judgeFps` with the negativity clause dropped (`Number.isFinite(v)` only; non-finiteness retained so the probe isolates NEGATIVITY) ⇒ node lane over the family file: tests 8 / pass 7 / fail 1 = **EXACTLY {F2g}** red, assertion diff `true !== false` on the negative input (dispatch shape "expected false actual true"), F2h and all six pre-existing arms green — each pin catches its own judge.
- **N-B2** — staged `judgeDerivationBudget` with `wallTimeMs >= 0` dropped ⇒ tests 8 / pass 7 / fail 1 = **EXACTLY {F2h}** red, same diff shape, F2g green.

### Layer bottom line: NO UNHANDLED EDGES this re-run

Every boundary of the two new domain gates fails closed or behaves exactly per the documented explicit-exclusion contract (all shapes above executed over committed bytes; −0 ≡ 0 equivalence · NaN/±Inf fail-closed · single-invalid-frame-in-judged-series fails the verdict even under a sub-budget mean · negatives inside declared exclusion regions do not taint — caller-declared, never implicit). The finding's own hook→judge chain is proven RED by execution. The gate's branch ordering is deterministic across all 25 baseline×records states with fail-safe naming in every red cell and exactly one legitimate green. F-7-2 is re-proven fixed: both judges' documented fail-closed intent now covers negativity as well as emptiness/non-finiteness, pinned BOTH directions by F2g/F2h (exactly-zero stays a legitimate pass · negative REDs named), and each pin fires by name on its own judge's weakening. All other walked surfaces of the original artifact remain handled/pinned — their bytes are untouched by this remediation (the perf-scaffold diff moves only the two gate lines + doc blocks; every other surface's stability is the blind layer's census above).
