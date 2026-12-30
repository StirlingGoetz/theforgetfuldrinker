---
runScope: story
runKey: story-forgetfuldrinker--e2-s3
storyId: '2.3'
storyKey: !!str forgetfuldrinker--e2-s3
ticketRef: 2.3 @ _bmad-output/initiative-forgetfuldrinker/tickets/epic-foundation-a-trustworthy-app-that-opens
storyFile: ''
workflowStatus: completed
workflowType: 'testarch-test-review'
stepsCompleted: ['step-01-load-context', 'step-02-discover-tests', 'step-03-quality-evaluation', 'step-03f-aggregate-scores', 'step-04-generate-report']
lastStep: 'step-04-generate-report'
lastSaved: '2026-08-17'
inputDocuments:
  - '_bmad-output/implementation-artifacts/2-3-encrypted-local-store-ota-safe-schema.md'
  - '_bmad-output/test-artifacts/test-design/test-design-story-2-3.md'
  - '_bmad-output/test-artifacts/atdd-checklist-2-3-encrypted-local-store-ota-safe-schema.md'
  - '_bmad-output/test-artifacts/automation-expansion-story-2-3.md'
  - '_bmad-output/planning-artifacts/implementation-loop-manual.md'
migratedFrom:
  path: _bmad-output/test-artifacts/test-review-story-2-3.md
  storyId: 2-3
  storyKey: 2-3-encrypted-local-store-ota-safe-schema
  storyFile: _bmad-output/implementation-artifacts/2-3-encrypted-local-store-ota-safe-schema.md
  citedBy:
  - scripts/tests/lib/store-key-sweep.mjs
resolvedSources:
- original: _bmad-output/implementation-artifacts/2-3-encrypted-local-store-ota-safe-schema.md
  current: _bmad-output/initiative-forgetfuldrinker/tickets/epic-foundation-a-trustworthy-app-that-opens/tickets/story-encrypted-local-store-ota-safe-schema-plan.md
  status: resolved
- original: _bmad-output/test-artifacts/test-design/test-design-story-2-3.md
  current: _bmad-output/test-artifacts/test-design/test-design-story-2-3.md
  status: resolved
- original: _bmad-output/test-artifacts/atdd-checklist-2-3-encrypted-local-store-ota-safe-schema.md
  current: _bmad-output/test-artifacts/atdd/atdd-checklist-forgetfuldrinker--e2-s3.md
  status: resolved
- original: _bmad-output/test-artifacts/automation-expansion-story-2-3.md
  current: _bmad-output/test-artifacts/automate/automation-summary-story-forgetfuldrinker--e2-s3.md
  status: resolved
- original: _bmad-output/planning-artifacts/implementation-loop-manual.md
  current: _bmad-output/planning-artifacts/implementation-loop.md
  status: resolved
---

# Test Quality Review: Story 2.3 test corpus (loop step 6b — fresh session, distinct from 6a)

**Quality Score**: 100/100 (A - Excellent) — *scope: the 19 ledger-scorable test files only; see the dual-track note*
**Review Date**: 2026-08-17
**Review Scope**: directory (story-scoped review set: `apps/mobile/src/data/*.{test.ts,render.test.tsx}` = 19 files)
**Reviewer**: Murat (bmad-tea, `bmad-testarch-test-review`, headless-sequential mode — one session, dimensions evaluated in-process against the criteria registry)
**Worktree**: `/workspace/.worktrees/agent-E2-S3` (branch `agent/E2-S3`, review started at HEAD `9abb529`)

---

Note: This review audits existing tests; it does not generate tests (one trivial repair, F-6b-3, was applied and is fully recorded below).
Coverage mapping and coverage gates are out of scope here. Use `trace` for coverage decisions.

## Executive Summary

**Overall Assessment**: Excellent test-file craftsmanship over a harness machine with two demonstrated defects.

**Recommendation**: Approve (computed) — for the 19-file test ledger.

**Dual-track note (load-bearing)**: This corpus has two review surfaces. (1) The 19 `*.test.ts(x)` files are scorable by the criteria registry; their computed ledger verdict is below. (2) The bespoke harness assets — the §H sweep machine (`store-key-sweep.mjs`), its companion (`test-store-key-sweep.sh`), the L3 native-arms script, and the planted fixtures — carry no registry predicates (registry rule 4) and are adjudicated by loop-lane dispositions under the §3 no-false-green conventions, exactly as the dispatch ticket requires. **The harness half produced the review's only FIX-REQUIRED findings (F-6b-1, F-6b-2).** The ledger's 100/A therefore must not be read as "nothing to do": zero-tolerance applies to the lanes, and STATUS for this step is **findings**.

**Context Basis**: pr_diff (artifact-supplied context set — the four documents named in `inputDocuments`; no git diff was supplied)

**Context Waivers Applied**: 0

### Key Strengths

✅ Non-vacuity engineered everywhere: corpus/iteration/operation counters printed and asserted (`assert.ok(run > 0)`-class guards), empty-corpus = RED naming the emptiness — verified live on re-runs.
✅ Determinism by construction: injected clocks/schedulers/gates only; an independent grep over the whole review set confirms **zero real timers**; the fake-clock's documented tie semantics were proven verbatim this session.
✅ Evidence-honesty discipline: L2 headers carry the verbatim `UNIT-LEVEL (mocked native bridges)` label; planted-needle self-proofs (B/C/F/G) guard the sweep's ability to fire; needle-source + uniqueness guards re-verified directly.
✅ L3 fail-closed contract intact: byte-identical `PRECONDITION-MISSING` wordings vs the ATDD record (diff-verified), per-arm counters, sub-preconditions named with the D1 structural rationale, burn-in greens only on all-green iterations (verified `--burn-in 2` ⇒ 6/6 red rc=1, bad args rc=2).

### Key Weaknesses

❌ F-6b-1 (FIX-REQUIRED): the sweep's span lexer is defeated in BOTH directions by realistic regex shapes — a keyword-position regex (`return /[)]/…`) closes a span EARLY (planted leak escapes, rc=0) and its mirror (`return /\(/…`) swallows following lines into a false "multiline span" (clean file flunks, rc=1); a >40-line single statement also evades at the cap. All three reproduced on /tmp adversarial corpora.
❌ F-6b-2 (FIX-REQUIRED): the offender-naming 6-line join cap can un-name a fired needle (needle on span line ≥7 ⇒ fire is red but the needle string never prints — the companion's NAMED-fire grep would miss it), reproduced.
❌ F-6b-3 (fixed in session): the writer-seam abandonment arm's bare hygiene catch masked a rejecting abandoned job green (mutant-verified); repaired with a settlement tracker and mutant-re-verified.

### Summary

The 19 test files are the repo's strongest corpus: red-proven at ATDD, deterministic, isolated, counter-guarded, and honestly labeled by evidence level. The step's substantive findings live one level down in the sweep machine the AC1 key-hygiene proof rests on: its regex-literal operand-boundary heuristic has a realistic, demonstrable false-NEGATIVE evasion class (the most dangerous kind for a security proof) plus a false-positive sibling and a span-cap evasion, and its evidence naming silently degrades beyond six span lines. The live corpus today carries zero exploitable shapes (multiline-span counter = 0 on the 13-file live sweep), so these are proof-soundness findings, not live leaks; per the loop's zero-tolerance they are FIX-REQUIRED with replayable counter-examples and a bounded repair sketch.

---

## Quality Criteria Assessment

| Criterion | Status | Violations | Basis | Notes |
|---|---|---|---|---|
| BDD Format (Given-When-Then) | ✅ PASS | 0 | Convention: bddNaming (18 of 18 sampled — house names state behavior) | Arm-prefixed behavior names throughout ("A2-debounce: burst of 5 changes coalesces…") |
| Test IDs | ✅ PASS (n/a) | 0 | Convention: testIds (6 of 18 sampled — emerging) | Only the 2 L2 files locate elements; both resolve via role/text/test-id (`getByTestId("quiet-error")`, `getAllByRole`) — no lookup uses neither |
| Priority Markers (P0/P1/P2/P3) | ✅ PASS (n/a) | 0 | Convention: priorityMarkers (0 of 18 sampled) | The repo uses no such convention (0 of 18 sampled); deducting nothing |
| Disabled or Focused Tests | ✅ PASS | 0 | Absolute | Corpus grep: no `.skip`/`.only`/`.todo`/`xit`/`xdescribe` anywhere |
| Hard Waits (sleep, waitForTimeout) | ✅ PASS | 0 | Absolute | Corpus grep: zero real timers in tests (L3's production `sleep 8` is device-settle orchestration, not a test assertion path) |
| Determinism (no conditionals) | ✅ PASS | 0 | Absolute + Applicability | Seeded fixed Dates only; conditional-shapes examined individually — see "Predicate readings weighed and rejected" below |
| Isolation (cleanup, no shared state) | ✅ PASS | 0 | Absolute | Every test builds a fresh rig/driver/clock; jest mock accumulation is managed (`mockClear` where order matters); reorder-safe analysis recorded |
| Fixture Patterns | ✅ PASS (n/a) | 0 | Applicability: no Playwright-style fixture framework in this stack | House pattern is per-test pure-function rigs; no fixture framework exists to bypass |
| Data Factories | ✅ PASS (n/a) | 0 | Applicability: no domain payload shapes exist in this story (draft JSON pass-through, meta key/value) | Deliberate minimal literals, each named/labeled |
| Network-First Pattern | ✅ PASS (n/a) | 0 | Applicability: zero navigation/network in the review set | Offline-always story; NFR-3 holds |
| Explicit Assertions | ✅ PASS | 0 | Absolute | Every test asserts positive observables; `assert.rejects` callbacks return true only on the pinned fault; table loops end with `run > 0` counter assertions; one cosmetic counter-scaffold assertion noted as Recommendation R2 (no registry row) |
| Test Length (≤1000 lines) | ✅ PASS | 0 | Absolute | Largest reviewed file: 236 lines |
| Test Duration (≤1.5 min) | ✅ PASS | 0 | Absolute | L1 full suite 91 tests in ≈0.66 s (measured); L2 68 tests in ≈1.7 s |
| Flakiness Patterns | ✅ PASS | 0 | Absolute + Applicability | Injected clocks/queues/gates; tie-break algorithm probed verbatim; FIFO proofs at 10/50/100-job scale |

**Total Violations**: 0 Critical, 0 High, 0 Medium, 0 Low

**Convention Baseline**: 18 test files sampled outside the review set

### Predicate readings weighed and rejected (transparency — the registry leaves "whether the predicate fires" to the reviewer)

- **M4 (Ungrouped suite, Absolute, MEDIUM)** — considered for all 12 flat `node:test` files with ≥3 tests. The row's defect is failures printing *without a subject*; `node --test` prints each failure with the file:line and the full arm-prefixed behavior name (the subject), and jest files are `describe`-grouped. The defect the row names does not instantiate here. Not fired. (A letter-only reading fires 15×MEDIUM; published here so a stricter reader can escalate.)
- **H3 (Conditional assertion, Absolute, HIGH)** — considered for the table-driven loops (`migrations-bookkeeping.test.ts` row payloads; the `if (row.expectOrdered)` guard). Control flow never suppresses *any assertion the row makes*: every row asserts its decision `kind` unconditionally, the gap shape pins `ordered: []` unconditionally in its dedicated arm, and every loop closes with an `assert.ok(count > 0)` non-vacuity counter. The H3 harm class ("passes while behavior is broken") cannot instantiate. Not fired.
- **C3 (Tautological assertion, Absolute, CRITICAL)** — considered for `wiring-config.test.ts:30` `assert.ok(plugins.length >= 0, …)`. The *test* cannot be unfailable: the arm's real assertions directly follow and were red-proven at ATDD. The C3 class is whole-test evidence-fabrication, which this arm is not. Not fired; the scaffold line is recorded as Recommendation R2 (remove or make informational — no registry row, no deduction).

---

## Quality Score Breakdown

```
Starting Score:          100
Critical Violations:     -0 × 10 = -0
High Violations:         -0 × 5 = -0
Medium Violations:       -0 × 2 = -0
Low Violations:          -0 × 1 = -0

Bonus Points:
  Excellent BDD:         +0
  Comprehensive Fixtures: +0
  Data Factories:        +0
  Network-First:         +0
  Perfect Isolation:     +5
  All Test IDs:          +0
                         --------
Total Bonus:             +5

Final Score:             100/100
Grade:                   A
```

*Bonus accounting: Perfect Isolation awarded (every test independently constructible; zero shared mutable state across the 19 files). Excellent BDD not awarded: two harness-self-proof names are implementation-shaped ("suite imported the pinned seam identifier"), so the "every name" gate fails. All Test IDs not awarded: look-ups mix role/text/id by design.*

---

## Critical Issues (Must Fix)

No critical issues detected in the 19-file test ledger. ✅

**FIX-REQUIRED findings do exist in the harness lanes — see F-6b-1 and F-6b-2 below (they are registry-unscorable assets, adjudicated under the loop conventions, and they ARE the step's zero-tolerance findings).**

---

## 6b attack-list engagement (dispatch-ticket mandate — each cell attacked with counter-evidence attempts)

### (a) Span scanner regex-literal operand-boundary heuristic + 40-line cap — ❌ DEFEATED (F-6b-1)

Three adversarial corpora were authored in `/tmp/tea-6b-attack/` (ephemeral, never repo-polluting) and run against the shipped machine. All three attacks succeeded:

**a1 — FALSE NEGATIVE (leak escapes), rc=0.** A real multiline `console.log(…, dbKey)` leak whose span the scanner closes EARLY, because a legitimate block-body arrow `return /[)]/.test(line);` sits inside the statement: after the keyword `return` the `operandBoundary` flag is false, so `/` is lexed as DIVISION, the regex's `)` counts as a code paren (−1), the running balance hits 0 one argument-line before the real close, and the key reference rides the very next line outside the span. Output: `channels 0/0/0; multiline spans 1; PASS`. The recorded known-limitation ("regex-literal paren content is lexed by heuristic … spans are capped so a lexer slip can never swallow a whole file") neither covers the keyword trigger nor the false-negative direction, and the cap cannot bound an early close.

**a2 — FALSE POSITIVE (clean file flunks), rc=1.** The mirror shape (`return /\(/ — a net-positive paren from a mis-lexed regex) keeps a span open past its real close and swallows a following key-named declaration into `[log×key multiline-span 12-23]` on a file whose channel statement is clean — arm D's false-positive-inflation discipline breaks on realistic code. Pre-hardening (span-1) semantics did not have this failure mode; it arrived with the span upgrade.

**a3 — 40-line cap evasion, rc=0.** A single channel statement spanning >40 balanced lines (`console.log(` + 45 arg lines + `dbKey,` + `);`): the cap terminates the span at line 40 and the key reference at line 42 escapes. The cap is an evasion constructor, not only a swallow guard.

Severity: high as a proof-soundness gap on the §H machine (the AC1 "key never logged/exported/backed-up" proof rests on it; R-002 mitigation); **live exposure today is zero** (the 13-file live sweep shows `multiline spans 0`, channels 0/0/0 — no exploitable shape exists in the shipped corpus; verified by re-run this session).

### (b) Offender-naming 6-line join cap vs NAMED-fire contract — ❌ CONFIRMED (F-6b-2)

Planted probe: multiline `console.log` with `dbKey` inside the span and the needle `FIXT_PLANTED_KEY_NEEDLE_naming6_probe` on span line 9. The sweep FIRES (rc=1) but the offender evidence joins only span lines 1–6 (`…(+4 more lines in span)`); `grep -c 'FIXT_PLANTED_KEY_NEEDLE'` over the output = 0. The ATDD/6a NAMED-fire contract ("planted needles FAIL named") holds only when needles live within span line 6; the companion's `grep -qF "$needle"` arms would report a did-not-name for such a shape. Fire-severity unaffected (the sweep still reds); diagnosis/contract fidelity degraded.

### (c) Writer-seam abandonment arm hygiene-catch idiom — ❌ MASKING CONFIRMED → REPAIRED IN SESSION (F-6b-3)

Mutant probe (`writer-mutant.ts`: identical FIFO effects, the first job's RETURNED promise rejects post-effect): the extracted abandonment arm stayed **green, byte-identical to the control** — its event assertions are uninformative about the abandoned job's own settlement and the bare `void abandoned.catch(() => {})` swallowed exactly the rejection `node --test` would otherwise have surfaced. Repair applied (settlement tracker replacing the blind swallow + terminal `assert.equal(abandonedSettled, "resolved")`), then verified BOTH ways: green vs the real `writer.ts` (full file 6/6; full L1 91/91) and **red vs the same mutant**. Recorded as an in-flight fix per the ATDD in-flight-repair precedent.

### (d) Timing-suite tie-break determinism — ✅ APPROVED (claim true; tie path unused by design)

The `advance()` algorithm was replicated verbatim in `/tmp/tea-6b-attack/tie-probe.mjs`: chronological fire order, lowest-id on equal `at`, and reschedule-during-fire all CONFIRMED (`["id3@50","id1@100","id2@100"]`; `["first@100","parallel@120","rescheduled@150"]`). The suite itself never holds two live timers (the single-timer invariant is asserted after every op), so the tie path is unreachable from the SUT — the clock comment is honest infrastructure documentation, and determinism does not depend on it. No finding.

### (e) L3 PRECONDITION wordings byte-identical + burn-in never-green-on-partial — ✅ APPROVED

`git diff 1a441ee..2ac3f3a` shows the three `PRECONDITION-MISSING` echo lines and the devcontainer evidence line **byte-identical** between the ATDD script and the hardened script (only additive sub-precondition/burn-in lines). Exit semantics verified this session: default run `attempted=3 failed=3 rc=1` naming P2 (P1 adb currently HOLDS — only the P2 line fires, itself a live truth-check of the per-precondition gating); `--burn-in 2` ⇒ `arms-attempted=6 arms-failed=6 rc=1`; exit 0 only when `TOTAL_FAILED=0` across all iterations; bad args rc=2.

---

## Loop-lane dispositions (the ticket's verdict contract; evidence above)

| Lane | Disposition | Evidence / rationale |
|---|---|---|
| §H sweep machine (`store-key-sweep.mjs`) | **FIX-REQUIRED** | F-6b-1 + F-6b-2 — demonstrated evasion classes; zero live exposure |
| Sweep companion (`test-store-key-sweep.sh` arms A–G) | CONCERNS | Verdict tracks the machine it arms; current rc=0 green remains true for today's corpus; NAMED-fire contract is shape-dependent per F-6b-2; guards a/b + uniqueness re-verified green directly |
| L1 pure/recording-double suites (17 files, 91 tests) | APPROVED | Re-run 91/91; zero real timers; counters asserted; F-6b-3 repaired and mutant-verified in-session |
| L2 jest-expo/RNTL suites (2 files) | APPROVED | Re-run 68/68 across 8 suites; UNIT-LEVEL headers verbatim; options intercept class-constrained per §C; tree proven free of `ERR_` literals after presence-half guard |
| L3 native-arms script | CONCERNS (named preconditions) | Posture confirmed: P2 APK absent ⇒ precondition-RED by design; wordings byte-identical; burn-in semantics proven; instrumentation-hook sub-preconditions name D1. Step-9 CONCERNS-with-named-precondition material, never waived |
| Static/wiring/doc arms | APPROVED | §D exactly-one site (1 site, verified); §G exact specifier + never-string-produced (verified); doc arms counter-printed; corpus vacuity guard intact. One cosmetic scaffold → Recommendation R2 |
| Planted fixtures + clean controls | APPROVED | All four needles fire NAMED within contract shape; clean controls + five adjacency traps hold 0/0 under the span scanner; §B fictional discipline holds (no realistic hex anywhere — grep-verified) |
| Carried findings (F1/F2/R1/R2/L3 posture) | VERIFIED | F1 byte-identical parity re-run (worktree vs pristine rc=1 both, diff clean) — including its propagation to `test-no-secret-sweep` + `test-gates-hardness` (identical pristine-vs-worktree); F2 live-probe pair left unrun per ATDD-recorded session-window posture; R1/R2 scaffold repairs coherent in-file |
| Contract coherence (pinned module/API table) | APPROVED | Every pinned export present with the pinned shape (key/pragma/draft-writer/bookkeeping/connection/meta/writer/schema/boundary); amendments D1–D5 + R1/R2 recorded; no silent drift. One hardening recommendation R1 (require-shaped needle) |

---

## Findings (loop zero-tolerance — FIX-REQUIRED becomes loop findings)

### F-6b-1 — §H sweep span lexer defeated by keyword-position regex shapes (both directions) and by the 40-line span cap

**Severity**: High (proof soundness of the AC1 key-hygiene sweep; live exposure today: zero — live corpus `multiline spans 0`, channels 0/0/0)
**Disposition**: FIX-REQUIRED → loop finding; re-entry per the any-step rule (test-infrastructure defect → step 5 → 6a → 6b → 7 re-validate; the entire remediation is harness+fixtures, no production code)
**Remediation state**: **REMEDIATED (bounce #1, 6a-reentry 2026-08-17)** — repair landed per the bounded sketch: (i) keyword-boundary closing set in the lexer (expression-admitting keyword ⇒ `/` is a regex opener); (ii) cap-hit/EOF-unclosed span is fail-closed RED naming the span (channel classification skipped on unbounded spans); (iii) durable fixtures homed as companion arms H (`adversarial-log-corpus`, fires NAMED incl. beyond-6 hit line) + I-clean (`adversarial-clean-corpus`, stays 0/0) + J (`cap-evasion-corpus`, fail-closed pin); (iv) machine header known-limitations rewritten honestly. RED-replay then GREEN evidence + all counts: see "Step-6a reentry remediation record (bounce #1)" appendix. Reviewer re-attack owed at 6b-revalidation.
**Revalidation outcome (2026-08-17, fresh 6b-revalidation session)**: bound shapes (a1/a2/a3) **CONFIRMED CLOSED** by independent RED-replay (a1 rc=1 NAMED; a2 rc=0; a3 rc=1 fail-closed naming span + file). **BUT the class was not closed**: sibling trigger **F-6b-r1** (postfix-increment/decrement division mis-lex → silent early span close) demonstrated fresh — see "Step-6b revalidation record" appendix. Net: this row's three counter-examples are fixed; the machine lane returns to FIX-REQUIRED.
**Location**: `scripts/tests/lib/store-key-sweep.mjs:189-208` (regex heuristic), `:275` (cap iteration), header known-limitations `:34-43`
**Row**: none (registry rule 1 — bash/.mjs harness asset; prose finding under the loop conventions, not the ledger)
**Evidence**: three /tmp adversarial corpora, replayable verbatim (bodies below), against the shipped machine: a1 `PASS rc=0` with a real `console.log(…, dbKey)` leak inside an early-closed span; a2 `VIOLATION rc=1` on a clean file (`swallow-regex.ts:12 [log×key multiline-span 12-23]`); a3 `PASS rc=0` with the key reference at span line 42.

<details><summary>Replay corpus a1 (false negative — early close)</summary>

```ts
const dbKey = "FIXT-adversarial-stand-in";
const lines = ["x)", "y(", "z"];
console.log(
	"audit-start",
	lines.every((line) => {
		return /[)]/.test(line);
	}),
	dbKey,
);
```
</details>

<details><summary>Replay corpus a2 (false positive — swallow)</summary>

```ts
const counts = [1, 2];
console.log(
	"rounds",
	counts.map((c) => {
		if (c > 0) {
			return c;
		}
		return /\(/.test(labelOf("(")) ? 1 : 0;
	}),
);
const dbKey = "FIXT-adversarial-clean-stand-in";
void dbKey;
```
</details>

<details><summary>Replay corpus a3 (cap evasion)</summary>

```ts
const dbKey = "FIXT-adversarial-stand-in";
console.log(
	"telemetry-dump",
	"arg-01", /* … through … */ "arg-44",
	dbKey,
);
```
</details>

**Bounded repair sketch** (for the remediation spawn; not applied here — beyond review triviality): (i) extend the lexer's operand-boundary classification so a `/` following a keyword that admits a regex operand (`return`, `typeof`, `case`, `throw`, `else`, `do`, `in`, `of`, `yield`, `await`, `void`, `delete`, `instanceof`, `new`) is lexed as a regex opener — closes both a1 and a2 at the root; (ii) make a cap-hit with an UNCLOSED paren balance a RED outcome naming the unclosed span (fail-closed) rather than silent truncation — closes a3 in the safe direction; (iii) home two durable adversarial fixtures (the a1-class leak and the a2-class clean shape) under `scripts/tests/fixtures/sweep-key-planted/` as companion arms H (fires NAMED) and I-clean (stays 0/0), extending the needle-count guard 4 → 5 and the guard-a file list accordingly; (iv) update the machine header's known-limitations text so the remaining heuristic bounds are stated completely (alias handoff, assembled material, bracket-notation channels already recorded; residual regex-pathology after (i) honestly re-stated).

### F-6b-2 — Sweep offender-naming: 6-line join cap can un-name a fired needle

**Severity**: Medium (NAMED-fire contract fidelity; the fire itself still reds)
**Disposition**: FIX-REQUIRED → loop finding (same remediation lane as F-6b-1)
**Remediation state**: **REMEDIATED (bounce #1, 6a-reentry 2026-08-17)** — evidence now treats needle-hit lines as first-class: beyond the 6-line window every span line carrying a KEY_RE token, a 64-hex literal, or a planted-marker prefix prints with its span-line number (`…(span line k) <content>`); elision covers non-hit lines only. Regression arm K (`beyond6-corpus`, needle on span line 10) binds the contract via the existing `expect_fail_named_run` helper (fires red + needle grep ≥1); arm H also exercises a beyond-6 needle naming. Evidence in the same appendix. Reviewer re-attack owed at 6b-revalidation.
**Revalidation outcome (2026-08-17, fresh 6b-revalidation session)**: **CONFIRMED CLOSED**, no counter-example found in the re-attack — fresh probes at span positions 7/8/9/10/30 with interleaved non-hit lines all name their needles (grep=1 each); key-only-beyond, needle-only-beyond (key within window), and 64-hex-beyond splits all name their hit lines; no-beyond-hit evidence tails are byte-stable (`…(+N more lines in span)`). See the revalidation appendix.
**Location**: `scripts/tests/lib/store-key-sweep.mjs:288-292` (`spanLines.slice(0, 6).join(" ⇐ ")`)
**Row**: none (harness prose finding)
**Evidence**: /tmp probe — needle on span line 9: fire rc=1, `grep -c 'FIXT_PLANTED_KEY_NEEDLE'` over output = 0.
**Repair sketch**: include in the evidence the span line(s) that actually carry the key-shaped/hex hit (compute the matching line index when `keyShape` is computed), or append the final span line when the span is truncated — then extend companion arms F/G with a beyond-line-6 needle shape to pin the contract.

### F-6b-3 — Writer-seam abandonment arm: hygiene catch masked an un-awaited rejection (FIXED IN SESSION)

**Severity**: Low (bounded blind spot; event/FIFO assertions remained sound; sibling arms pin awaited rejection identity)
**Disposition**: FIXED during review + recorded (trivial+safe class per dispatch rules); mutant-verified both directions
**Location**: `apps/mobile/src/data/writer-seam-hardening.test.ts` (abandonment arm)
**Evidence**: mutant (`writer-mutant.ts`: identical FIFO effects; first job's returned promise rejects post-effect) — arm green byte-identical to control BEFORE repair; red AFTER repair; real-writer suite green BEFORE and AFTER (file 6/6; L1 91/91; biome green; typecheck 0 errors; `pnpm lint` 7/7).
**Change**: bare `void abandoned.catch(() => {})` replaced by a settlement tracker (`abandoned.then(…resolved…, …rejected…)`) plus terminal assertion `abandonedSettled === "resolved"`; the abandonment shape (never awaiting the job) is untouched.

### Recommendations (no severity — registry rule 1; not loop findings)

- **R1** — Static-corpus §A arm's native-import needle matches ESM `from "expo-…"` shapes only; the recorded D2 deferred `require("expo-sqlite")`-style call-time channels are invisible to it by design. Recommend extending the needle to `require\(\s*"expo-(sqlite|secure-store|crypto)"\s*\)` for drift-defense. (`static-corpus.test.ts:99`)
- **R2** — `wiring-config.test.ts:30` `assert.ok(plugins.length >= 0, …)` is a tautological counter-scaffold (cannot fail; its count renders only in the failure message). Replace with a plain `console.log` counter or drop it; the arm's real assertions are unaffected.
- **R3** — `connection.ts:174` production `new Date()` inside the injected-write closure is the intended composition-root clock (§E permits the container to own the wall clock; tests inject it). No action; logged for completeness after the timer grep.

---

## Recommendations (Should Fix)

Addressed by F-6b-1/F-6b-2/R1/R2 above. No P1/P2/P3 ledger violations exist in the 19 test files.

---

## Best Practices Found

### 1. Vacuity-visible counter discipline as a first-class contract

**Location**: `migrations-bookkeeping.test.ts:64-79`, `key-lifecycle.test.ts:106-108`, `pragma-key.test.ts:56-64` (and 6a suites)
**Pattern**: every table/loop closes with `assert.ok(count > 0, … cases run)`; the machine prints per-channel counters on every sweep
**Why This Is Good**: the loop's non-vacuous-assertion requirement is enforced mechanically, not by reviewer hope — an empty corpus/table is RED naming the emptiness.

### 2. Planted-needle self-proofs with needle-source guards

**Location**: `scripts/tests/test-store-key-sweep.sh:46-81`, fixtures under `scripts/tests/fixtures/sweep-key-planted/`
**Pattern**: the harness proves it can fire (needles fail NAMED), proves it doesn't self-match (guard b), proves uniqueness (exactly-one fixture file), and proves its clean-control discipline (adjacency traps)
**Why This Is Good**: a security sweep that cannot demonstrate firing is an ornament; the inverse guards prevent the proof from rotting silently.

### 3. Adversarial boundary timing with a fully deterministic clock

**Location**: `debounce-timing.test.ts:23-62` (+ the 10 matrix tests)
**Pattern**: absolute-time injected clock, chronological advance, sub-window/edge-tie/flush/revert matrix — zero real timers
**Why This Is Good**: edge-exactness (499 vs 500) is proven without a millisecond of wall time; the flake-ban is structural.

---

## Test File Analysis

### File Metadata

- **Files**: 19 (17 `node:test` L1 + 2 jest-expo/RNTL L2), 61–236 lines each (max: `debounce-timing.test.ts`)
- **Test Framework**: Node built-in runner (TS type-stripping, `node:assert/strict`) + jest-expo 57/RNTL (`@jest/globals`, no snapshot serializers)
- **Language**: TypeScript (type-stripped)

### Test Structure

- **L1**: 91 tests across 17 files (flat, arm-prefixed names — house canon); zero `describe` blocks (see M4 predicate note)
- **L2**: 10 tests across 2 files, `describe`-grouped; harness self-proof suites included
- **Counters**: corpus scans (13/1 files), loop counts (4–120), span counts, settlement order arrays — all printed
- **Fixtures/config**: per-test pure rigs; planted sweep fixtures externalized under the allowance zone

### Assertions Analysis

- **Density**: ≥1 behavioral assertion per test, most 2–6; `assert.rejects` callbacks pinned by identity (`err === sentinel`)
- **Types**: deep-equal order arrays/FIFO proofs, exact-match pins (codes, specifiers, ISO-8601 regex, 64-hex canonical form), counter guards, byte-equal round-trips

---

## Context and Integration

### What the Context Said

The story's Test-design inputs mandated: ATDD red-before-DEV (✔ recorded), non-vacuity everywhere (✔ verified), needle/vacuity triple guards on grep proofs (✔ re-verified live), L2 UNIT-LEVEL labeling (✔ verbatim headers), L3 precondition-RED-never-skip (✔ posture confirmed), §B fictional fixtures (✔ grep-verified no realistic material), §C class-constrained accessibility (✔ intercept asserts class-suffix + SDK-default negative), §D single site (✔), §G exact specifier (✔). The 6a expansion artifact named the four attack cells this review engaged; three survives-as-designed ((d), (e) and the guard lattice), and (a)/(b) produced the step's findings. Context raised findings (the sweep cells) and waived nothing.

### Related Artifacts

- **Story File**: [2-3-encrypted-local-store-ota-safe-schema.md](../../initiative-forgetfuldrinker/tickets/epic-foundation-a-trustworthy-app-that-opens/tickets/story-encrypted-local-store-ota-safe-schema-plan.md)
- **Test Design**: [test-design-story-2-3.md](../test-design/test-design-story-2-3.md) — Risk ≥6 trio R-001/R-002/R-003 mitigations verified live (taxonomy honored; sweep + options pin live; bookkeeping + L3 posture live)
- **ATDD evidence**: [atdd-checklist-2-3-…](../atdd/atdd-checklist-forgetfuldrinker--e2-s3.md)
- **6a expansion + attack list**: [automation-expansion-story-2-3.md](../automate/automation-summary-story-forgetfuldrinker--e2-s3.md)

---

## Knowledge Base References

This review consulted: `test-quality.md` (Definition of Done), `test-levels-framework.md` (L1-preference honored: 17 L1 vs 2 L2 vs 1 L3 script), `data-factories.md` (applicability), `selective-testing.md` (de-dup: 6a suites complement ATDD suites, no overlap), `test-healing-patterns.md`, `timing-debugging.md` (injected clocks), `mobile-test-strategy.md` (L3 device-economics concordance). `selector-resilience.md` + Playwright fragments skipped per stack rules (mobile review; no Playwright surface).

See [tea-index.csv](../../../.agents/skills/bmod-tea/knowledge/tea-index.csv) for the complete base.

---

## Next Steps

### Immediate Actions (Before Merge)

1. **F-6b-1 remediation** — sweep lexer keyword-boundary closing + cap fail-closed + durable adversarial fixtures (arms H/I-clean) + limitation-text update; then re-run 6a evidence pack — Priority: P0-loop (any-step remediation rule), Owner: remediation spawn (bmad-dev per the re-entry map, harness-only), Effort: ~1–2 h
2. **F-6b-2 remediation** — name the key-carrying span line in offender evidence; extend F/G with a beyond-6 needle — Priority: P0-loop (same bounce), Owner: same, Effort: <0.5 h

### Follow-up Actions (Future PRs)

1. **R1** — §A-arm require-shaped needle extension — Priority: P3, Target: next harness-hardening pass
2. **R2** — wiring-config tautology scaffold cleanup — Priority: P3, Target: next story touching `wiring-config.test.ts`

### Re-Review Needed?

⚠️ Re-review after the F-6b-1/F-6b-2 harness remediation (the bounce re-runs 6a/6b per the any-step rule). The 19-file ledger needs no re-review on its own account.

---

## Decision

**Recommendation**: Approve with loop findings (skill-computed: Approve at 100/A on the test-file ledger; loop verdict: FINDINGS — FIX-REQUIRED on the sweep machine lanes)

**Rationale**: The 19 test files are demonstrably the repo's best corpus — re-run counts reproduced exactly (91/91, 68/68), red-phase provenance intact, determinism structural, honesty labels honored. The zero-tolerance gate is tripped one level down: the AC1 sweep machine has two demonstrated defect classes on realistic TypeScript shapes (early-close false-negative evasion; swallow false-positive; cap truncation), plus a naming-fidelity cap that can silence a fired needle. Live exposure today is zero and the repair is bounded and harness-only, but the loop's any-step rule governs: these become remediation findings, and the step closes STATUS=findings, not clean. F-6b-3 was repaired in-session and stands recorded with two-way mutant evidence.

---

## Appendix

### Violation Summary by Location

Ledger: none across the 19 files. Loop findings: F-6b-1 (`store-key-sweep.mjs:189-208,275`), F-6b-2 (`store-key-sweep.mjs:288-292`), F-6b-3 FIXED (`writer-seam-hardening.test.ts` abandonment arm), R1/R2/R3 as listed.

### Independent re-run evidence (this session)

| Surface | Command | Result |
|---|---|---|
| L1 | `cd apps/mobile && node --test` | 91/91 (duration ≈0.66 s), 0 skipped |
| L2 | `pnpm --filter mobile test:render` | 8 suites, 68/68 |
| sweep companion | `bash scripts/tests/test-store-key-sweep.sh` | rc=0 — arm A 13 files 0/0/0; arm D 1 file 0/0/0; B/C/F/G fire NAMED |
| sweeper direct | `node scripts/tests/lib/store-key-sweep.mjs --require-dir … src/data … app` | rc=0; channels 0/0/0; multiline spans 0 |
| L3 | `scripts/e2e/run-store-native-arms.sh` (+ `--burn-in 2`, bad-args) | rc=1 attempted=3 failed=3 named P2; burn-in 6/6 red rc=1; usage rc=2 |
| gates | all 11 `scripts/gates/check-*.sh` individually | 10 PASS; `check-no-secrets` rc=1 = F1 environmental, byte-identical vs pristine |
| harnesses | 35 of 37 `scripts/tests/test-*.sh` (F2 pair unrun per posture) | 33 PASS; `test-no-secret-sweep` + `test-gates-hardness` rc=1, both F1-derived, byte-identical vs pristine |
| lint/typecheck | `pnpm lint`, `pnpm typecheck` | 7/7 and 6/6 (post-repair) |
| biome | `npx biome check` on the repaired file | green |

---

## Step-6a reentry remediation record (bounce #1 — additive layer; the 6b findings/evidence above stand unaltered as evidence of record)

**Actor**: Murat (bmad-tea, `bmad-testarch-automate`, fresh session per §3 clause 2) · **Re-entry per**: §3 any-step remediation rule · **Pre-remediation HEAD**: `826834f` (tree clean) · **Repair SHA**: `55a6816` (harness + companion + 4 fixture corpora).

### RED replays reproduced pre-repair (against HEAD machine; all four match the 6b replay claims)

| Corpus | Observed pre-repair | Class bound |
|---|---|---|
| `/tmp/tea-6a-remediate/a1-corpus` (6b review body verbatim) | rc=0 · `multiline spans 1` · `dbKey` leak escapes (span closed early at the mis-lexed `[)]`) | F-6b-1 false NEGATIVE |
| `/tmp/tea-6a-remediate/a2-corpus` (verbatim) | rc=1 · `[log×key multiline-span 2-13]` on a CLEAN file (swallowed `const dbKey`) | F-6b-1 false POSITIVE |
| `/tmp/tea-6a-remediate/a3-corpus` (45-arg concrete body, `dbKey` at span line 47) | rc=0 · silent truncation at MAX_SPAN_LINES=40 | F-6b-1 cap evasion |
| `/tmp/tea-6a-remediate/6b2-corpus` (needle on span line 9) | rc=1 · `grep -c FIXT_PLANTED_KEY_NEEDLE` over output = **0** | F-6b-2 un-named fire |
| durable `adversarial-log-corpus` (arm H fixture, needle `…adv_e1a0c`) | rc=0 — fixture cannot yet fulfill its proof obligation | H red-vs-broken-machine |
| durable `adversarial-clean-corpus` (arm I fixture) | rc=1 — `[log×key multiline-span 10-25]` | I red-vs-broken-machine |
| durable `cap-evasion-corpus` (arm J fixture) | rc=0 — `dbKey` at line 47 escapes | J red-vs-broken-machine |
| durable `beyond6-corpus` (arm K fixture, needle `…deep_a11ce` on span line 10) | rc=1 · needle-grep = **0** | K red-vs-broken-machine |

### Repair (harness-only; zero production-code edits — `git diff --stat` shows only `scripts/tests/`)

1. `store-key-sweep.mjs` lexer: `REGEX_OPERAND_KEYWORDS` closing set (`return typeof case throw else do in of yield await void delete instanceof new`) + trailing-word tracking — a `/` after a listed keyword lexes as a regex opener (closes a1 FN + a2 FP at the root); division classification elsewhere unchanged.
2. Fail-closed span bound: any channel statement still paren-open at MAX_SPAN_LINES or EOF ⇒ `unclosedSpans += 1` + `failures.push("[span-unclosed fail-closed <start>-<end> — <why>]")`; channel classification skipped on unbounded spans; new counter line printed (additive, existing counter lines byte-preserved).
3. F-6b-2 evidence: beyond the 6-line window, hit lines (`KEY_RE` | `SIXTYFOUR_HEX_RE` | planted-marker prefix `FIXT_PLANTED_KEY_NEEDLE` — prefix-only, cannot self-match guarded full needles) always print as `…(span line k) <content>`; no-beyond-hit tails are byte-identical to the old `…(+N more lines in span)` form.
4. Header known-limitations rewritten: keyword-set heuristic + ASI-line-scope honesty; surviving classes still listed (alias handoff, assembled material, bracket-notation channels; residual mis-lexes now RED fail-closed, never silent).
5. Companion `test-store-key-sweep.sh`: arms **H** (adversarial needle fires NAMED), **I-clean** (adversarial clean control 0/0), **J** (cap fail-closed pin: rc=1 + `[span-unclosed` + file named), **K** (beyond-6 needle fires NAMED); guard-a list +4 fixtures; needle-count guard 4 → **6**; guards b/uniqueness re-verified green over all 6.

### GREEN evidence post-repair (vacuity-visible)

| Surface | Command | Result |
|---|---|---|
| replay a1 | `node store-key-sweep.mjs /tmp/…/a1-corpus` | rc=1 `[log×key multiline-span 3-9]` naming `dbKey,` — FN closed |
| replay a2 | same corpus | rc=0 — FP closed |
| replay a3 | same corpus | rc=1 `[span-unclosed fail-closed 2-41 — MAX_SPAN_LINES=40 cap hit, paren balance +1]` |
| replay 6b2 | same corpus | rc=1 needle **NAMED** (`…(span line 9) "FIXT_PLANTED_KEY_NEEDLE_naming6_probe"`, grep=1) |
| arm H corpus | direct sweep | rc=1 NAMED `…(span line 7) "FIXT_PLANTED_KEY_NEEDLE_adv_e1a0c"` |
| arm I-clean corpus | direct sweep | rc=0 (1 file, 0/0/0) |
| arm J corpus | direct sweep | rc=1 `[span-unclosed fail-closed 10-49 …] cap-evasion.ts` |
| arm K corpus | direct sweep | rc=1 NAMED `…(span line 10) "FIXT_PLANTED_KEY_NEEDLE_deep_a11ce"` |
| regression B/C/F/G | direct sweeps | byte-stable shapes (F/G keep the plain `…(+N more lines)` tail; live 13 files 0/0/0 spans 0 unclosed 0) |
| companion | `bash scripts/tests/test-store-key-sweep.sh` | **rc=0** — arms A–K all green (A: 13 files 0/0/0; D + I-clean 0/0; J diagnostic noted; 6 needles guarded) |
| L1 | `cd apps/mobile && node --test` | **91/91**, 0 skipped |
| L2 | `pnpm --filter mobile test:render` | **8 suites, 68/68** |
| gates | all 11 `scripts/gates/check-*.sh` individually | 10 PASS; `check-no-secrets` rc=1 = F1 environmental — **parity re-probed byte-identical pristine-vs-worktree** (single `credential.helper` finding both roots, diff IDENTICAL), incl. propagation: `test-no-secret-sweep` rc=1 same finding, `test-gates-hardness` rc=1 byte-identical pristine-vs-worktree |
| hygiene | `npx biome check` machine; `pnpm lint --force`; `pnpm typecheck` | biome clean (HEAD biome-parity proven pre-normalization); lint 7/7 uncached; typecheck 6/6 |
| production drift | `git diff --stat HEAD -- apps/mobile/src` | **zero** changed/untracked non-test app files |

F2 posture preserved (full `check-all.sh` not run/not relied upon; live-probe pair stays out-of-window per the ATDD-recorded convention). §B fictional discipline: all stand-ins `FIXT`-infix, needle suffixes 5-hex, no realistic material. No timers of any kind touched. zod-free unchanged.

### Reviewer attack surface for 6b-revalidation (owed re-attack, per re-review-needed ⚠️)

- The keyword closing set (attempt evasion with `/` after keywords NOT in the set; attempt division-after-keyword mis-lex; attempt keyword-adjacent shapes inside template `${}` and across strings/comments).
- The fail-closed bound (attempt unclosed-span shapes that must RED: cap-hit and EOF-unbalanced; attempt legitimate 40+ line channel statements — these now RED by design, an accepted false-positive-in-the-safe-direction explicitly traded against silent truncation; assess the trade).
- The hit-line evidence (attempt needles/key-tokens at every span-line position ≥7 incl. interleaved non-hit lines; attempt a span whose ONLY key-shape is within the window while a needle rides beyond, and vice versa).
- Arm/guard integrity (needle count 6 enforced; each new needle confined to exactly one fixture file; guards b/uniqueness green).

---

## Step-6b revalidation record (fresh session after bounce #1 — §3A clause 2: the remediation's claims were trusted at zero)

**Actor**: Murat (bmad-tea, `bmad-testarch-test-review`, fresh session; re-attack, not acceptance-test) · **Dispatch**: 6b-revalidation of the F-6b-1/F-6b-2 remediation · **Review HEAD**: `60c5407` (tree clean at dispatch; verified) · **Attack corpora**: `/tmp/tea-6b-reval/` (ephemeral, never repo-polluting); every replay corpus proven **tsc-VALID** (TypeScript `--noEmit` on each file), i.e. defeat shapes are real TS the corpus could hold, not lexer bait.

### Re-litigation verdict (explicit, per the dispatch contract)

| Finding | Bound shape | Fresh replay against repaired machine | Verdict |
|---|---|---|---|
| F-6b-1 a1 (keyword-regex FN) | `return /[)]/` early-close leak | rc=1 · `[log×key multiline-span 3-9]` naming `dbKey` | **CLOSED as bound** |
| F-6b-1 a2 (keyword-regex FP) | `return /\(/` swallow | rc=0, 0/0/0 | **CLOSED as bound** |
| F-6b-1 a3 (cap truncation) | >40-line statement, key at line 47 | rc=1 · `[span-unclosed fail-closed 2-41 — MAX_SPAN_LINES=40 cap hit, paren balance +1]` naming file | **CLOSED as bound** |
| F-6b-2 (beyond-6 naming) | needle on span line 9 | rc=1 · needle NAMED (`…(span line 9) "FIXT_PLANTED_KEY_NEEDLE_naming6_probe"`), grep=1 | **CLOSED — no counter-example found** |
| **class family** | **early-close topology** | **rc=0 silent escape via NEW trigger — F-6b-r1 below** | **NOT CLOSED** |

Deployed arms replayed green via the companion: H (needle named at span line 7), I-clean (0/0), J (`[span-unclosed` + `cap-evasion.ts:` pins present), K (needle named at span line 10) — full run A–K rc=0.

### F-6b-r1 — §H sweep span lexer: postfix-increment/decrement division mis-lex silently early-closes a channel span (NEW)

**Severity**: High (proof soundness of the AC1 key-hygiene sweep — same class gravity as F-6b-1; live exposure today ZERO: the live 13-file sweep shows `multiline spans 0`, channels 0/0/0, unclosed 0 — re-verified fresh this session)
**Disposition**: FIX-REQUIRED → loop finding → remediation re-entry #2 (any-step rule; harness-only — zero production code involved)
**Remediation state**: **REMEDIATED (bounce #2, 6a-reentry #2, 2026-08-17)** — repair landed per the bounded sketch with one extension: (i) postfix `++`/`--` maximal-munch merge leaves the operand boundary UNCHANGED (postfix completes its operand → a direct `/` is division — trigger root-closed); (ii) regex-opener EOL bail is RECLASSIFIED as division (a JS regex literal never spans lines, so a bail PROVES mis-classification) — the whole early-close-via-bail topology root-closed, with a printed rescue counter; (iii) division `/` opens an operand position (closes the audit sibling `x / /[)]/.source`); (iv) durable arms H2 (4-file postfix-division family fires NAMED incl. needle `…pdiv_e5c1a` at span line 7) / I2-clean (0/0 control) + needle guard 6→7 + guard-a 9→14 + header honestly reworded; the full boundary-token audit table (with tests) is in the bounce-#2 appendix below. Second 6b-revalidation owed.
**Root mechanism**: the lexer's operand-boundary token walk records `+`/`-` (members of the boundary operator string) as "a value may start here". After a POSTFIX `++`/`--` the boundary stays *true*, so a `/` immediately following is classified as a REGEX OPENER — but in valid JS a `/` after postfix `++`/`--` can only be DIVISION (a regex literal is not a valid operand there in practice). The regex skip then scans the rest of the line for a closing unescaped `/`, finds none, and **bails to EOL** (`j = line.length`), silently consuming every remaining character on the line — including an unbalanced `(` of a call the division applied to. The computed per-line delta thereby drops a `+1`; the running span balance reaches 0 one line early; the span CLOSES early; the key reference and planted needle on the following lines sit OUTSIDE the span and are re-scanned as inert lines. **Empty output is the failure**: rc=0, `unclosed channel spans fail-closed: 0` — both guard counters vacuously consistent, exactly the silent-evasion profile the fail-closed hardening was claimed to have eliminated. The repaired header's sentence "a shape that still mis-lexes can no longer evade silently: it REDs fail-closed as [span-unclosed]" is **refuted for the early-close topology**: fail-closed bounds only spans still OPEN at the cap/EOF; an early-CLOSED span looks well-formed to every guard.

**Fresh RED-replay evidence** (all corpora tsc-VALID):

| Corpus | Shape | Result |
|---|---|---|
| `r1-plusplus-fn` | `count++/maker(` — division by a wrapped call inside a multiline `console.log(`; `dbKey` + needle on following lines | **rc=0** — leak escapes silently (span early-closes at the `),` line; needle never enters any span) |
| `r1c-template` | same trigger inside template-`${}` interpolation | **rc=0** — same escape path |
| `r1m-minus` | `count--/maker(` decrement variant | **rc=0** — same escape (family confirmed) |
| `r1b-plusplus-clean` | negative control: identical shape, no key material | rc=0, channels 0/0/0 — no false-positive inflation from the shape |
| vs pre-repair machine (`/tmp/tea-6a-remediate/sweep-head.mjs`) | `r1-plusplus-fn` | rc=0 — the class **predates** bounce #1 (remediation-incomplete, NOT a regression) |

<details><summary>Replay corpus r1 (self-contained, paste to replay)</summary>

```ts
const dbKey = "FIXT-generated-stand-in";
const maker = (x: number): number => x;
let count = 0;
console.log(
	"audit-tally",
	count++/maker(
		count,
	),
	dbKey,
	"FIXT_PLANTED_KEY_NEEDLE_reval_a1b2c",
);
```
Run: `node scripts/tests/lib/store-key-sweep.mjs <corpus-root>` → PASS rc=0 (BUG — should fail naming the dbKey/needle lines).
</details>

**Attack cells that HELD** (recorded so the next reviewer doesn't re-derive): keyword-adjacent regex inside template `${}`, string, and comment bait inside a live span (r4 — correct span, no corruption); division-after-keyword mis-lex attempts — none exist in valid JS (a keyword cannot be a left operand of `/`; the keyword-detect's identifier-merge keeps `typeof x / y` and `return a / b` correct); `export default /re/`-class shapes cannot enter a call span (module-level syntax only); the needle marker prefix can never self-match a guarded full needle (all 6 needles verified NOT matched by KEY_RE); evidence-tail byte-stability for no-beyond-hit spans preserved.

**Bounded repair sketch** (for the re-entry #2 spawn; not applied — review-step triviality bound): (i) `++`/`--` must NOT set operand-boundary — when a `+`/`-` follows an identical sibling char (forming postfix/prefix update) set boundary FALSE; a `/` immediately after `++`/`--` is division in valid JS (verify `x--` family too); audit the residual boundary-token table (`+-*%^~<>=&|!?,;:{([`) for other division-with-unbalanced-call-after shapes at re-entry — the systematic audit, not just this trigger; (ii) honestly re-word the header: fail-closed bounds *open* spans; early-close mis-lexes are a recorded heuristic class until (i) lands; (iii) durable arms: H2 (plusplus-division leak fires NAMED — needle 7) + I2-clean (clean plusplus shape stays 0/0) + needle-count guard 6→7 + guard-a file list; (iv) RED-vs-broken-machine then GREEN evidence per the bounce #1 protocol.

### Fail-closed semantics + the >40-line trade (ruling — the dispatch asked for acceptable/not with rationale)

- EOF-unbalanced channel statement (intentionally truncated file `r2-eof-unclosed`): rc=1 `[span-unclosed fail-closed 2-5 — end of file, paren balance +1]` naming file/span; channel classification skipped (no `log×key` line on unbounded spans). ✓
- Cap-hit with escaping key (replay a3): rc=1 named as above. ✓
- Legitimate >40-line CLEAN channel statement (`r2b-legit-cap`, 46 arg lines, zero key material): rc=1 `[span-unclosed fail-closed 1-40 …]` — a NAMED, safe-direction false positive, by design.

**Ruling: ACCEPTABLE.** Rationale: (1) the pre-repair alternative was demonstrated-evasion-constructor silent truncation (a3 escaped rc=0 with a key at line 47) — fail-loud beats silent-green under loop §3; (2) the false positive is VISIBLE and human-triaged (names file, span, balance, reason), never silent drift; (3) observed cost on the real corpus is zero (live 13-file sweep: multiline spans 0, unclosed 0 — fresh run); (4) >40-line single channel statements are unrealistic under the repo's formatter discipline, and a genuinely needed one can be restructured; (5) raising the cap only relocates the evasion bound. Caveat recorded: this trade acceptability DOES NOT extend the machine's proof claim beyond its lexer's heuristic classes — F-6b-r1 shows an evasion that neither the window nor fail-closed sees.

### Hit-line evidence re-attack (F-6b-2's repair boundary)

| Probe | Result |
|---|---|
| Needles at span lines 7, 8, 9 with interleaved non-hit pad lines (`r3a`, 3 distinct needles) | rc=1; window shows span lines 1–6 (needle at line 5 in-window visible); beyond-hits named `…(span line 7)` / `…(span line 9)`; grep per needle = **1** each |
| Real `dbKey` at span line 29 + needle at line 30 (`r3b`, 25 interleaved pads) | rc=1 naming `…(span line 29) dbKey,` + `…(span line 30) "…reval30_000d4"`; grep=1 |
| Key-only-beyond (real `dbKey` at span line 7, no marker; `r3c`) | rc=1 naming `…(span line 7) dbKey,` (needle-window split holds both directions) |
| 64-hex literal at span line 7, no identifier hits (`r5b`) | rc=1 naming `…(span line 7) "aaaa…"` via SIXTYFOUR_HEX_RE beyond-filter |
| Needle-invisibility sanity | all 6 repo needles verified NOT matched by KEY_RE (marker-prefix evidence class is the only path — by design) |

### Arm/guard integrity (independently re-derived, not the companion's word)

- Needle inventory: exactly **6** (`log_c05de`, `exp_f1a5e`, `mlog_0b1e7`, `mexp_a2c9d`, `adv_e1a0c`, `deep_a11ce`); each confined to exactly one fixture file (6 needle-bearing files, 1:1); zero in `apps/`/`packages/`; zero in `scripts/gates|tests/lib|e2e`; zero matches of any needle in `store-key-sweep.mjs`/`test-store-key-sweep.sh` (guard b by grep -cF).
- Guard a: all 9 listed fixture files present and non-empty.
- Arm labels ↔ corpi consistent; arm J pins non-vacuous (`[span-unclosed` marker AND `cap-evasion.ts:` filename both present in fresh output).

### Baselines re-validated (fresh this session)

| Surface | Command | Result |
|---|---|---|
| sweep companion | `bash scripts/tests/test-store-key-sweep.sh` | rc=0, arms A–K green (A: 13 files 0/0/0; I-clean/D 1 file 0/0/0; J diagnostic named) |
| L1 | `cd apps/mobile && node --test` | **91/91**, 0 skipped, ≈0.65 s |
| L2 | `pnpm --filter mobile test:render` | **8 suites, 68/68** |
| gates | 11 `scripts/gates/check-*.sh` individually | 10 PASS; `check-no-secrets` rc=1 = F1 environmental — **fresh parity re-probe**: `git worktree add` detached at `60c5407` → both rc=1, single `credential.helper` finding (system git config vscode-server shell helper — environment-owned), outputs byte-identical after root-tag normalization; propagation pair `test-no-secret-sweep` / `test-gates-hardness` rc=1 with byte-identical parity after normalization |
| L3 posture | `scripts/e2e/run-store-native-arms.sh` (+`--burn-in 2`) | rc=1 naming P2 (dev-build APK absent); burn-in rc=1 — designed red, posture unchanged |
| F-6b-3 posture | staged mutant replay (`/tmp/mutant-reval/`) | control 6/6 green; mutant (first job's returned promise rejects post-effect, identical FIFO effects) red — settlement tracker holds |
| production drift | `git diff --stat HEAD~3..HEAD -- apps/mobile/src` | **EMPTY** (review window covers the whole remediation; re-checked pre-commit) |
| whole-corpus spot | counters in every fresh run | files scanned >0 (13 or 1 per corpus), span/unclosed counters present and consistent; no vacuous pass observed anywhere |

### Step verdict (revalidation)

- 19-file ledger: unchanged 100/A (no findings on the scorable corpus; not re-scored — the remediation touched none of it).
- Harness lanes: **FIX-REQUIRED** (F-6b-r1) — the sweep machine + companion-tracking lanes return to remediation; **bounces 1→2**.
- All other lanes: dispositions as in the lane table above stand (L1/L2 APPROVED; L3 CONCERNS-with-named-preconditions; fixtures/guards APPROVED with the needle-7 prospect owed by re-entry #2; F1 VERIFIED environmental, never absorbed).
- Overall step STATUS: **findings**.

---

---

## Step-6a reentry #2 remediation record (bounce #2 — additive layer; the 6b-revalidation record above stands unaltered as evidence of record)

**Actor**: Murat (bmad-tea, `bmad-testarch-automate`, fresh session per §3 clause 2) · **Re-entry per**: §3 any-step remediation rule · **Pre-remediation HEAD**: `558e697` (tree clean at dispatch) · **Repair SHA**: `5f77867` (harness + companion + 5 new fixture files) · **Bounce counter**: unchanged at 2 (the count increments only if the loop re-enters again after this remediation).

### RED replays reproduced pre-repair (against the HEAD machine at `558e697` — the defeat, verbatim)

| Corpus | Observed pre-repair | Class |
|---|---|---|
| `/tmp/tea-6b-reval/r1-plusplus-fn` | rc=0 · `unclosed spans: 0` · `dbKey` + needle `…reval_a1b2c` escape silently | F-6b-r1 FN (`++`) |
| `/tmp/tea-6b-reval/r1c-template` | rc=0 · silent escape through template-`${}` | F-6b-r1 FN (template) |
| `/tmp/tea-6b-reval/r1m-minus` | rc=0 · silent escape | F-6b-r1 FN (`--`) |
| `/tmp/tea-6b-reval/r1b-plusplus-clean` | rc=0, channels 0/0/0 (negative control — no FP inflation from the shape) | control |
| durable `postfix-division-corpus` (4 files) | rc=0 — all four leaks escape (H2 red-vs-broken-machine) | H2 red |
| durable `postfix-division-clean-corpus` | rc=1 — `[span-unclosed fail-closed 37-50 — end of file, paren balance +1]` flunks a CLEAN division corpus | I2-clean red |

Class provenance re-verified fresh: the pristine `558e697` machine is defeated on every one of these (pre-existing class per the revalidation's ruling — remediation-incomplete, not a bounce-#1 regression); the revalidation's `/tmp/tea-6a-remediate/sweep-head.mjs` snapshot agrees.

### Repair (harness-only; zero production-code edits — `git diff --stat` shows only `scripts/tests/`)

1. **Postfix `++`/`--` maximal-munch merge** (lexer): the pair lexes as ONE update token (ECMAScript grammar) and leaves the operand boundary UNCHANGED — POSTFIX (boundary false) completes its operand, so a direct `/` is division; PREFIX (boundary true) still precedes its identifier operand. Pre-repair each `+`/`-` re-set the boundary independently, so the pair's second char re-armed the regex-opener classification — the demonstrated trigger.
2. **Regex-opener EOL bail → division reclassification** (lexer): a JavaScript regex literal can never span lines, so when the regex skip reaches end-of-line with no closing unescaped slash the `/` is PROVABLY not a regex opener. The bail now counts `regexEolBails += 1` and falls through to the normal per-char operator walk (division semantics), so the line tail lexes with its parens counted. The early-close-via-bail topology — the F-6b-r1 silent construction — is closed at the root: not flagged, CORRECTED (the balance is simply right, so no fail-closed flag is possible-or-needed for the class), and every rescue is observable in a printed counter line (live corpus: 0).
3. **Division `/` opens an operand position**: the operator-boundary set gained `/` (an operand — or a regex literal — must follow a division), closing the boundary-audit sibling class `x / /[)]/.source.length` (division by a regex literal's member read; pre-repair the regex's paren content was counted as code parens — the mirror mis-lex family, pre→post escape→NAMED demonstrated below).
4. **Header honestly reworded**: new bounce-#2 remediation block; known-limitations now state what fail-closed does and does not bound (OPEN-span truncation only — an early-CLOSED span cannot be seen by that bound) and record the surviving residue classes with their reachability caveats; the refuted sentence ("residual mis-lexes now RED fail-closed, never silent") is replaced with the accurate account.
5. **Companion `test-store-key-sweep.sh`**: arms **H2** (4-file family fires NAMED: needle `…pdiv_e5c1a` named at span line 7; every family file named in output; `log×key sites: 4` non-vacuity pin) and **I2-clean** (division shapes key-free + operand-position regexes inside a channel span + adjacency traps stay 0/0 — the fix must not over-rotate); guard-a 9→14 files; needle-count guard 6→7 (discovery-driven — guards b/uniqueness cover the 7th needle automatically); header arm descriptions extended.

### Boundary-token audit (repair sketch clause (a) — "audit the full boundary-token set … for division-with-unbalanced-call-after shapes … WITH TESTS")

Question per token X: **can a `/` directly after X be DIVISION in valid JS/TS?** (division-after validity → the boundary state the lexer must hold after X) — and where is the classification bound by a test?

| Token(s) | Division-after valid? | Classification after repair | Binding (test) | Pre → Post |
|---|---|---|---|---|
| postfix `++` / `--` | **YES** (`x++/maker(`, `x--/maker(`; tsc-valid) | maximal-munch keeps boundary false → division | arm H2 (`postfix-division-leak.ts`, `postfix-division-minus.ts`); replays r1/r1m | rc=0 escape → rc=1 NAMED |
| prefix `++`/`--` pair | division-after comes after the pair's operand identifier, never after the pair itself | boundary true kept (operand's identifier sets false next) | r1b/I2-clean shapes (`++/` inside spans) | rc=0 → rc=0 |
| `/` division, then a regex literal operand | (reverse direction: regex mis-lexed as division → regex paren content counted → early/late corruption) | `/` in the boundary set → the following `/` lexes as the regex opener it is | arm H2 (`division-by-regex-length.ts`) | rc=0 escape → rc=1 NAMED |
| identifier / number / string-close / template-close / `)` / `]` | **YES** (operand ended) | boundary false (unchanged — pre-existing correct) | every needle/clean corpus (`maker(count)`, r3/r5 families) | held byte-identical |
| `*` `%` `^` `&` `\|` `!` `~` `<` `>` `=` `?` `:` `;` `,` `(` `[` `{` | **NO** — an operand must follow; a `/` there is only valid as a regex opener | boundary true → regex consumed (unchanged) | probe P4 (open-paren regexes anchored on the spread, tsc-valid — a consumption slip would trip fail-closed rc=1 via the swallowed `(`) + arm I2-clean (`,`/`(`/`?`/`+` inside a channel span) | rc=0 → rc=0 (bails 0 both) |
| `+`/`-` NOT forming `++`/`--` (binary/unary; `a + +/re/` splits at whitespace) | **NO** (operand follows) | boundary true; maximal munch never merges non-adjacent chars | arm I2-clean (`count + /[)]/…`) | rc=0 → rc=0 |
| `}` object-literal close in expression position | **YES in JS** (`{a:1} / maker(`); tsc REJECTS object arithmetic in `.ts` (object operand) — unreachable there | boundary stays true — statement-start regex after a block close keeps heuristic priority (both readings valid JS; probe P5 confirms priority correct); a mis-lex is rescued by (2) when no same-line second slash exists | probes P1 (`.js`, rc=1 NAMED, rescue counter 1) / P1b (`.js` clean, rc=0, counter 1) | P1: rc=0 escape → rc=1 |
| member property spelled as a reserved keyword (`cell.instanceof / maker(`) | **YES** (tsc-valid — reserved-word property names are legal) | keyword closing set wins over the identifier boundary → regex attempt → EOL bail → reclassification (2) | probe P2 (tsc-valid, rc=1 NAMED, rescue counter 1) | rc=0 escape → rc=1 |
| TS instantiation expression (`f<T> / x`) | tsc REJECTS (function-typed arithmetic operand) and `.tsx` cannot parse the shape at all | boundary true after `>` → regex attempt → bail rescue (2) if ever present in `.ts` | recorded-unreachable by type-system reasoning (an `as` cast that would admit it ends with `)`, which is division-correct) | n/a |
| keyword set (`return typeof case throw else do in of yield await void delete instanceof new`) directly abutting `/` | **NO** as keywords (a regex operand follows); keyword-as-member-property is the row above | regex opener (bounce-#1 set, unchanged); any identifier run clears the trailing word, so `typeof x / y` / `return a / b` / `case foo / 2` stay division | bounce-#1 arms H/I-clean + revalidation-held replays | held |

**Surviving residue (recorded in the machine header; needs BOTH conditions at once)**: an operand the walk still treats as a boundary — object-`}` close (`.js` only), a member property spelled as a reserved keyword, or a TS instantiation expression — AND a second unescaped `/` later on the SAME line such that the span BETWEEN the two slashes carries a paren imbalance (e.g. `{}/f(a/b)`). Absent the second slash, the EOL-bail reclassification (2) corrects the balance and the rescue is observable in the printed counter. No combined shape exists in the swept corpus today (live bail counter: 0).

### GREEN evidence post-repair (vacuity-visible)

| Surface | Command | Result |
|---|---|---|
| replays r1/r1c/r1m | `node scripts/tests/lib/store-key-sweep.mjs /tmp/tea-6b-reval/<d>` | rc=1 each — `[log×key multiline-span 4-11]` (r1/r1m) / `4-10` (r1c) naming `dbKey`; needles named at span line 7 (r1/r1m) — FN closed |
| replay r1b (clean) | same | rc=0 (0/0/0; bails 0) — control holds |
| held-corpus byte-parity | pre/post diff over all 12 /tmp corpora + 9 pre-existing fixture corpora + live arm-A roots (`/tmp/tea-6b2/pre|post`) | every output BYTE-identical except the one additive counter line; every rc unchanged (r2/r2b fail-closed diagnostics, r3a/r5b beyond-window naming, r5's `…(+2 more lines in span)` no-hit tail all preserved) |
| arm H2 corpus | direct sweep | rc=1 — `log×key sites: 4`; all four files named; needle `…(span line 7) "FIXT_PLANTED_KEY_NEEDLE_pdiv_e5c1a"`; unclosed 0; bails 0 (the maximal-munch root-fix engaged before any rescue) |
| arm I2-clean corpus | direct sweep | rc=0 (1 file, 0/0/0, unclosed 0, bails 0) |
| audit probes (`/tmp/tea-6b2/probes`, pre runs on the pristine `558e697` machine) | direct sweeps | P1 objclose-leak `.js`: pre rc=0 escape / post rc=1 NAMED (counter 1); P1b objclose-clean `.js`: rc=0 both (post counter 1); P2 member-keyword-leak `.ts`: pre rc=0 escape / post rc=1 NAMED (counter 1); P4 operator-regex spread `.ts`: rc=0 both, counter 0; P5 statement-start regex: rc=0 both, counter 0 |
| companion | `bash scripts/tests/test-store-key-sweep.sh` | **rc=0** — arms A–K + H2/I2-clean all green (arm A live: 13 files 0/0/0; H2: 4 files / 4 hits; I2-clean/D/I-clean 0/0; J fail-closed diagnostic named; 7 needles guarded) |
| L1 | `cd apps/mobile && node --test` | **91/91**, 0 skipped (≈0.66 s) |
| L2 | `pnpm --filter mobile test:render` | **8 suites, 68/68** |
| gates | all 11 `scripts/gates/check-*.sh` individually | 10 PASS; `check-no-secrets` rc=1 = F1 environmental — **fresh parity re-probe** (`git worktree add` detached at 558e697): both roots rc=1, single `credential.helper` finding, byte-identical after root-tag normalization; propagation pair `test-no-secret-sweep`/`test-gates-hardness` rc=1 with byte-identical outputs after normalization — never absorbed |
| harnesses | 35 of 37 `scripts/tests/test-*.sh` (F2 pair unrun per posture) | 33 PASS + the F1 pair rc=1 (parity above) |
| L3 | `scripts/e2e/run-store-native-arms.sh` (+`--burn-in 2`, bad-args) | rc=1 attempted=3 failed=3 naming P2; burn-in 6/6 red rc=1; usage rc=2 — posture unchanged |
| hygiene | `npx biome check` machine+fixtures; `pnpm lint --force`; `pnpm typecheck`; `bash -n` companion | biome clean (formatter applied once, re-clean); lint 7/7 uncached; typecheck 6/6; companion parse clean |
| new fixture files | `tsc --noEmit --strict` per file (5 files) | 5/5 tsc-valid |
| needle guards (independent re-derivation, not the companion's word) | grep matrix over trees | exactly **7** needles (`log c05de, exp f1a5e, mlog 0b1e7, mexp a2c9d, adv e1a0c, deep a11ce, pdiv e5c1a`); each confined to exactly ONE fixture file; 0 hits in `apps/`+`packages/`; 0 in `scripts/gates|tests/lib|e2e`; 0 hits in machine/companion source per needle; `…pdiv_e5c1a` KEY_RE-invisible (marker-prefix evidence class) ✓ |
| §B fictional discipline | 64-hex grep over the two new corpora | zero realistic literals; all stand-ins FIXT-infix |
| production drift | `git diff --stat -- apps/mobile/src` (non-test filter) | **EMPTY** |
| F-6b-3 posture | `/tmp/mutant-reval` staged replay | control 6/6 green; mutant red (1 pass / 5 fail) — settlement tracker holds |
| F2 posture | unchanged | live-probe harness pair (`test-ci-behavior`/`test-credential-channel`) unrun per the ATDD-recorded session-window convention; check-all composition untouched (no new `check-*`/`test-*` harness kinds) |

**Not reopened**: the >40-line fail-closed trade (accepted at the 6b-revalidation) — cap-hit wording unchanged; r2b replay remains rc=1 named exactly as recorded (byte-parity verified). One probe-hygiene note for the record: an F1-parity probe script momentarily mis-captured exit codes through a pipeline (`rc=$?` after a pipe); the honest re-capture (no pipes) confirmed rc=1 parity in both roots — recorded so the next session does not re-learn it.

### Reviewer attack surface for the SECOND 6b-revalidation (owed re-attack)

- The postfix/update family beyond the bound shapes: prefix forms (`++x / y`), maximal-munch chains (`a+++b`, `a-- -b`), updates inside for-clause headers, whitespace-split unaries (`a + +/re/`), division chains after update operands.
- The bail-rescue path (2): contrive mis-lexes reaching EOL without a closing slash via the recorded residue triggers (objclose-`}` in `.js`, member-keyword, TS-generic) — each must reclassify (behavior correct + counter ≥1); try to construct the BOTH-conditions residue (second same-line slash + inter-slash paren imbalance) and judge its acceptability/rating.
- The division-operand-position change (3): regex-after-division direct/compound (`a / /re/.test(b)`, `a /= /re/`) must stay consumed; division chains (`a / b / c`) and regex-division alternations must keep correct balances.
- The additive counter line's consumers: none pinned at remediation time — re-derive (grep the repo for output consumers) and confirm the replay/evidence byte-stability claims still hold with it present.
- Arm/guard integrity: needle count 7 enforced; `…pdiv_e5c1a` confined to `postfix-division-leak.ts` only; guards b/uniqueness green over all 7; H2's `log×key sites: 4` non-vacuity pin and per-file-name pins; arm I2-clean's over-rotation contract (operand-position regexes inside a channel span).
- Header rewording honesty: try to refute "no silent mis-lex can ride a regex bail into an early span close anymore" and the "no combined shape exists in the swept corpus" claim against the actual live tree.

---

## Step-6b revalidation record #2 (fresh session after bounce #2 — §3A clause 2: the bounce-#2 remediation's claims were trusted at ZERO; re-attack, not acceptance-test)

**Actor**: Murat (bmad-tea, `bmad-testarch-test-review`, fresh session) · **Dispatch**: second 6b-revalidation of the F-6b-r1 remediation (bounce counter unchanged at 2; this verdict closes bounce #2 or becomes bounce #3) · **Review HEAD**: `4cd243a` (tree clean at dispatch; verified) · **Replay base**: `/tmp/tea-6b-reval/` (12), `/tmp/tea-6b2/probes` (5), `/tmp/tea-6b2/pre|post` snapshots — all re-run fresh, none trusted.

### Re-litigation verdict (per the dispatch contract)

| Finding | Bound shape | Fresh replay against HEAD machine | Verdict |
|---|---|---|---|
| F-6b-r1 (`++` FN) | `count++/maker(` multiline span | r1-plusplus-fn **rc=1** · `[log×key multiline-span 4-11]` naming `dbKey`; needle named at `…(span line 7)` | **CLOSED as bound** |
| F-6b-r1 (template FN) | `` `…${count++/ fmt(` `` | r1c-template **rc=1** · span 4-10 naming `dbKey` + needle in-window | **CLOSED as bound** |
| F-6b-r1 (`--` FN) | `count--/maker(` | r1m-minus **rc=1** · span 4-11 naming `dbKey`; needle at `…(span line 7)` | **CLOSED as bound** |
| F-6b-r1 (clean control) | identical shapes key-free | r1b **rc=0**, 0/0/0, bails 0 | **CLOSED as bound** |
| audit sibling (division-by-regex member read) | `count / /[)]/.source.length` | durable arm-H2 corpus: **rc=1, `log×key sites: 4`**, all four family files named; needle `…pdiv_e5c1a` at `…(span line 7)`; unclosed 0; **bails 0** — the root-fix maximal-munch merge engaged before any rescue, exactly as designed | **CLOSED as bound** |
| over-rotation control | same shapes key-free + operand-position regexes after `,`/`(`/`?`/`+` inside a span + adjacency traps | I2-clean **rc=0** (1 file, 0/0/0, unclosed 0, bails 0) | **CLOSED as bound** |

Held-corpus byte-parity **independently re-verified by diff** over `/tmp/tea-6b2/pre|post` (not re-trusting the table): all 20 surviving pairs byte-identical after removing exactly one additive counter line per file; pre lacks it, post carries it, everywhere. rc values: identical across all pairs EXCEPT r1/r1c/r1m, which changed `rc=0 → rc=1` — by design (they are the three F-6b-r1 triggers) and correctly listed with rc=1 in the GREEN table. **Wording refutation recorded**: the table row "over all 12 /tmp corpora + 9 pre-existing fixture corpora … every output BYTE-identical … every rc unchanged" overreaches as written — the three trigger corpora changed both output and rc (recorded in the same appendix's adjacent row and rc.txt). Machine behavior correct; prose scope imprecise; no repair owed to append-only layers — corrected here additively.

### Re-attack agenda engagement (new counter-examples per the bounce-#2 handoff)

All new probes under `/tmp/tea-6b3/` (ephemeral); every `.ts` probe checked with repo-local `tsc --noEmit --strict` (validity column).

**(1) Postfix/update family BEYOND the bound shapes — ATTACKED, HOLDS:**

| Probe | Shape | tsc | Result |
|---|---|---|---|
| a1-forclause | `for (let i=0; i<3; i++/maker(\n i,\n))` inside a channel span | valid | **rc=1** span 6-22 naming `dbKey` — for-header multiline update correctly counted |
| a2-maxchain | `acc+++b/maker(` (`(acc++) + (b/…)`) | valid | **rc=1** span 7-13 naming `dbKey` |
| a3-divchain | `c++/d/maker(` chain | valid | **rc=1** naming `dbKey` |
| a4-wsunary | clean control `count + +/[)]/.source.length + maker(` | valid | **rc=0**, 0/0, bails 0 — whitespace-split unary keeps regex consumed |
| a5-prefix | `++count / maker(` + `--count / maker(` in one span | valid | **rc=1** span 7-16 naming `dbKey` |

Maximal-munch pair semantics re-derived exhaustively from the code: boundary false→postfix (completes operand, `/`=division) vs true→prefix (operand identifier re-closes). The code comment claims prefix boundary-true is "harmless regex-favoring reflex" — verified: every division-after-prefix case re-arms on the operand identifier.

**(2) Bail-rescue path + BOTH-conditions residue — CONSTRUCTED; disclosure VALIDATED, not refuted:**

| Probe | Shape | Result |
|---|---|---|
| b1 (`.js`) | `{ a: 1 } / maker(2 / 1),` inside a multiline `console.log(` then `dbKey,` | **rc=0 silent escape** — first slash regex-attempts (boundary true after `}`), FINDS the second slash in-line, swallows `maker(`; counted `)` closes the span early; `dbKey` never enters a span. Exactly the disclosed both-conditions residue — disclosure accurate |
| b2 (`.ts`, **tsc-valid**) | `cell.instanceof / maker(2 / 1),` same scaffold | **rc=0 silent escape** — member-keyword route to the same class; keyword-spelled numeric member property is legal TS |
| b2b control | `cell.instanceof / maker(\n 2,\n)` (condition 1 alone, NO second slash) | **rc=1** span 7-13 NAMED with **bail counter 1** — the EOL-bail reclassification rescues every single-condition shape, observable as designed |
| P1/P1b/P2/P4/P5 replays | recorded probes | identical to remediation verdicts (P1 rc=1 counter 1; P1b rc=0 counter 1; P2 rc=1 counter 1; P4/P5 rc=0 counter 0) |

**Rating of the verified both-conditions residue (dispatch asked for acceptability ruling):** the first-condition set requires arithmetic on a non-numeric operand position (`{}/x`, keyword-member division, `f<T>/x`) — hand-crafted pathology; formatters do not introduce it; the swept corpus holds ZERO combined shapes (grep-verified, see (6)); the class is recorded with its exact two-condition construction in the machine header and this artifact. **ACCEPTED as recorded known-limitation** — same basis as the earlier accepted classes (alias handoff, assembled material, bracket-notation channel spelling): a lexical guard documents its residue, counters make the reachable half observable.

**(3) Division-operand-position — ATTACKED, HOLDS:** c1 (`a /= /[)]/.source.length` compound + direct `a / /[(]/.source.length` in span, tsc-valid) **rc=0** 0/0 bails 0; c2 (`a / b / maker(` chain + `a / b / c`) **rc=0**; c3 TS-generic `f<number> / maker(` single-condition **rc=1** naming `dbKey` with counter 1 (tsc rejects the arithmetic per the audit row — shape unreachable in tsc-valid corpora, still rescue-covered). No over-rotation anywhere.

**(3D) Fresh derivation BEYOND the handoff list — cross-line keyword→regex continuation (header ASI-premise refuted; consequence constructible, rated):** the header says keywords are matched within one line because "a cross-line keyword-to-regex continuation is not valid JS under ASI". **Premise refuted**: only `return`/`throw` carry LineTerminator restrictions; `typeof`/`void`/`delete`/`new`/`instanceof` admit a newline before the operand. d1: `typeof`⏎`/[)]/` inside a multiline `console.log(` then `dbKey,` — **tsc-VALID**, **rc=0 silent escape** (the per-line word reset + identifier-set boundary-false makes the slash division; the regex's `)` is counted as a code paren → span early-closes; no bail rides this path, so the rescue counter cannot see it). Mirror d2 with net-opening `/[(]/` → **rc=1 fail-closed** `[span-unclosed 4-9]` named — the loud direction is caught. **Rating**: same acceptance basis as the both-conditions residue — requires a hand-crafted continuation no formatter emits (prettier/biome never break after a unary keyword operand boundary in practice), zero shapes in the swept corpus (scan below), safe-direction sibling loud. Recorded here so the honest ledger owns it: the per-line keyword-detect does not save a cross-line continuation where `typeof` ends the previous line.

**(4) Additive rescue-counter line — consumer set re-derived + byte-stability:** consumers of sweep output = CI workflow (`.github/workflows/ci.yml:100` runs the companion shell) and `docs/monorepo.md` table row 114 (prose inventory of counters). Neither parses the machine's stdout; the companion (the only machine-output parser) greps whole-line patterns that remain stable with the new 4th counter line present. Replay byte-stability claim verified by direct diff (table above). **No silent consumer exists.**

**(5) Arm/guard integrity — independently re-derived, matches:** exactly **7** needles; each confined to exactly ONE fixture file (grep matrix); `…pdiv_e5c1a` confined to `postfix-division-leak.ts` only; zero needle hits in `apps/`, `packages/`, `scripts/gates|tests/lib|e2e`, machine source, companion source; all 7 needles verified KEY_RE-invisible (marker-prefix evidence class); arm H2 direct run rc=1 with `log×key sites: 4`, per-file `name.ts:` pins present, needle at span line 7; arm I2-clean rc=0; guard-a 14 files present non-empty (companion enforces); needle-count guard enforces exactly 7 (discovery-driven). Companion green rc=0 (fresh independent run).

**(6) Header-honesty attacks:**
- "no silent mis-lex can ride a regex bail into an early span close anymore" — **HELD**: every bail now reclassifies and the whole tail lexes normally; braces carry no delta, so a rescued line's true paren content is exactly counted; all single-condition residue triggers (objclose `.js`, member-keyword `.ts`, TS-generic) demonstrably rescue with counter ≥1 (b2b, c3, P1/P2 replays). The live sweep's 3 bails are JSX closers, each benign (verified: no parens in any bailed tail).
- "no combined shape exists in the swept corpus today" — **HELD, with a method correction**: verified by explicit grep scan (combined-shape candidates: 0); the bail counter cannot see combined shapes (combined = regex-skip SUCCESS path, not a bail). Header wording updated to say exactly this.
- **"live corpus: 0"** — **REFUTED → F-6b-r2** below.

**(7) Baselines re-verified (all fresh this session):**

| Surface | Command | Result |
|---|---|---|
| sweep companion | `bash scripts/tests/test-store-key-sweep.sh` | **rc=0** — arms A–K + H2/I2-clean green (arm A live 13 files 0/0/0, bails 3 [=verified baseline]; H2 4 files/4 hits; I-clean/I2-clean/D 0/0; J cap diagnostic named) |
| L1 | `cd apps/mobile && node --test` | **91/91**, 0 skipped |
| L2 | `pnpm --filter mobile test:render` | **8 suites, 68/68** |
| gates | all 11 `scripts/gates/check-*.sh` | 10 PASS; `check-no-secrets` **rc=1** — F1 environmental re-probed FRESH this session: detached worktree at `4cd243a` (`/tmp/tea-6b3/pristine-wt`) → rc=1 both roots, single `credential.helper` finding, **byte-identical after root-tag normalization**; propagation pair `test-no-secret-sweep`/`test-gates-hardness` rc=1 both roots, byte-identical — never absorbed |
| production drift | `git diff --stat -- apps/mobile/src packages` | **EMPTY** |
| F-6b-3 mutant posture | `/tmp/mutant-reval` staged replay | control **6/6** green; mutant **1 pass / 5 fail** — settlement tracker holds |
| L3 posture | `run-store-native-arms.sh` base + `--burn-in 2` + bad-args | **rc=1** naming P2 (`PRECONDITION-MISSING: dev build artifact absent`, attempted=3 failed=3); burn-in rc=1 (6/6 red arms); bad-args rc=2 — posture unchanged |
| hygiene (post micro-repair) | `node --check` machine; companion `bash -n`; `npx biome check` | all clean |

### Finding F-6b-r2 — machine header + both artifacts assert false rescue-counter baseline ("live corpus: 0"; true verified baseline: 3)

**Severity**: Low (evidence-integrity / threshold calibration; zero machine-behavior impact, zero sweep-verdict impact — the sweep's rc and all durable arms are unaffected; the error lives ONLY in prose about a counter the sweep prints correctly)
**Disposition**: FIXED IN SESSION (micro-repair per dispatch; F-6b-3 precedent) — RESOLVED, verified
**Evidence**: `/tmp/tea-6b2/post/live.out` (the remediation's OWN durable snapshot) records `regex-opener EOL bails reclassified as division: 3` while the machine header (two places) and both step-artifacts assert "live corpus: 0". Fresh independent run at HEAD: **3**. Instrumented machine copy (`/tmp/tea-6b3/sweep-instrumented.mjs`, review-side probe — machine untouched) enumerates the sites: `apps/mobile/app/_layout.tsx:6` (`return <Stack screenOptions={{ headerShown: false }} />;` — JSX self-close after `}`), `apps/mobile/app/index.tsx:20` (`</Text>`), `:22` (`</View>`) — each residue-by-construction (boundary true before `/`) whose bailed tails carry no parens: benign, and the counter now correctly observes them. The header's own drift-signal contract ("a nonzero value on the live sweep is a drift signal worth human review") was therefore miscalibrated at 0 — a future operator could not distinguish legitimate baseline from drift.
**Repair (comment-only, two header spots)**: baseline corrected to 3 with the three named benign sites and the drift-signal redefined as "count other than 3, or a rescue site outside the named set"; same correction at the counter declaration comment. Verified post-edit: `node --check` clean; live run rc=0 with counter 3 and all non-counter lines byte-identical to the remediation snapshot; H2 rc=1 / I2-clean rc=0; companion rc=0 PASS; `npx biome check` clean. **Zero behavioral change.**
**Note for the record**: the same false clause recurs in the append-only bounce-#2 remediation record (§Repair (2): "live corpus: 0"; §Surviving residue: "live bail counter: 0") and in the story file's 6a-re2 ledger row + Change Log 0.9. Those layers are evidence-of-record — corrected additively HERE (and cross-referenced from the story's new 6b-re2 row/Change Log), not rewritten.
**Why finding-not-silent-fix**: loop findings-zero-tolerance covers evidence honesty, not only machine defeats; recording keeps the drift-signal recalibration auditable. Why in-session repair, not bounce #3: trivial+safe+recorded per dispatch discipline; no testable behavior changed; F-6b-3 precedent (in-session repair during 6b) applies.

### Step verdict (second revalidation)

- F-6b-r1: **CLOSED as bound** (fresh replays + durable arms + guards all independently re-derived).
- F-6b-r2: **RESOLVED in session** (micro-repair, verified; recorded for audit).
- New attack families (1, 3, 3D-derived from 2-adjacent keywords, 4–7): held or rated-accepted with constructions and tsc-validity evidence recorded; two residue classes now precisely documented (both-conditions pairs; cross-line keyword continuation) with live-corpus absence proven by scan.
- Baselines: all green / parity-fresh; production drift EMPTY.
- Overall step STATUS: **clean** — bounce #2 is closed; the loop may proceed to step 7.

---

## Review Metadata

**Generated By**: BMad TEA Agent (Test Architect — Murat, loop §3 step 6b, fresh session)
**Workflow**: testarch-test-review v4.0
**Review ID**: test-review-story-2-3-20260817
**Timestamp**: 2026-08-17 (UTC)
**Version**: 1.0

---

## Reviewed Files

- apps/mobile/src/data/connection-open.test.ts
- apps/mobile/src/data/debounce-timing.test.ts
- apps/mobile/src/data/debounce.test.ts
- apps/mobile/src/data/draft-singleton.test.ts
- apps/mobile/src/data/init-failure-boundary.render.test.tsx
- apps/mobile/src/data/key-lifecycle.test.ts
- apps/mobile/src/data/meta-errors.test.ts
- apps/mobile/src/data/meta.test.ts
- apps/mobile/src/data/migrations-bookkeeping.test.ts
- apps/mobile/src/data/migrations-rollback.test.ts
- apps/mobile/src/data/pragma-key.test.ts
- apps/mobile/src/data/schema.test.ts
- apps/mobile/src/data/secure-store-options.render.test.tsx
- apps/mobile/src/data/static-corpus.test.ts
- apps/mobile/src/data/wiring-config.test.ts
- apps/mobile/src/data/wiring-docs.test.ts
- apps/mobile/src/data/wiring-pins-edge.test.ts
- apps/mobile/src/data/writer-seam-hardening.test.ts
- apps/mobile/src/data/writer-seam.test.ts

## Review Context

- _bmad-output/implementation-artifacts/2-3-encrypted-local-store-ota-safe-schema.md
- _bmad-output/test-artifacts/test-design/test-design-story-2-3.md
- _bmad-output/test-artifacts/atdd-checklist-2-3-encrypted-local-store-ota-safe-schema.md
- _bmad-output/test-artifacts/automation-expansion-story-2-3.md
- apps/mobile/src/data/{key,pragma-key,draft-writer,migrator-bookkeeping,connection,meta,writer,schema,init-failure-boundary}.ts (SUT, read for contract coherence — never scored)
- apps/mobile/src/data/migrations/chain.ts (SUT mirror)

## Excluded From Review Set

- scripts/tests/lib/store-key-sweep.mjs — format not scorable by the ledger (adversarially reviewed under the loop conventions; findings F-6b-1/F-6b-2 live there)
- scripts/tests/test-store-key-sweep.sh — format not scorable by the ledger (lane verdict: CONCERNS)
- scripts/e2e/run-store-native-arms.sh — format not scorable by the ledger (lane verdict: CONCERNS, named preconditions)
- scripts/tests/fixtures/sweep-key-planted/** (5 fixture files) — format not scorable by the ledger (lane verdict: APPROVED; §B fictional discipline grep-verified)
