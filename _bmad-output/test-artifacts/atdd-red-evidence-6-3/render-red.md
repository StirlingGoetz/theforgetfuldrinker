# Story 6.3 ATDD RED evidence — render lane (Run 1)

- **Receipt id:** 6-3-attd-red-render
- **Date:** 2026-09-20 · **Worktree:** /workspace/.worktrees/agent-6-3-preview-is-the-promise-20260920
- **HEAD at run:** `eec1b66b7afc20c1ed11c34e83c33928dd2b0f3a` (dispatch-verified == expected HEAD; scaffolds uncommitted at run time — byte-identical to the committed state)
- **Command:** `scripts/dev/test-unit.sh --render --filter=mobile` (truncated wrapper; Turbo Jest/RNTL via `mobile#test:render`)
- **Environment:** Node v24.18.0, pnpm 11.15.0, turbo 2.10.12, jest-expo (jest 29), @testing-library/react-native 13.3.3, linux devcontainer (060-dev).
- **Scaffold bytes at run:** `apps/mobile/app/entry/[id]/share.render.test.tsx` sha256 `9a0a42d0e3976050…` (1449 → 2229 lines; strictly additive except the single sanctioned re-pin).
- **Result: RED (behavioral) — `Test Suites: 1 failed, 33 passed, 34 total`; `Tests: 19 failed, 513 passed, 532 total`.** The 19 failures are EXACTLY the designed scaffold reds: the 18 new 6.3 arms (C01-1…4, C02-1…8, C03-1…6) plus the SINGLE sanctioned in-place re-pin of `6.2-COMP-001 C01-4`. All 26 pre-existing share arms and all 33 other suites stayed green (513 passed).

## Failing tests (all 19 are the designed reds)

Byte-identity family — `share: preview byte-identity, session-local edit, whitespace revert (6.3-COMP-001/002/003 red scaffold)`:

- **C01-1** bubble renders the held payload verbatim after the radio rows, byte-exact (incl. `\n`) vs the compose spy's recorded return, no trim/normalization/append — RED: `queryByText("EXACTLY WHAT SENDS:")` → `Received: null`; carrier census `Expected length: 1 / Received length: 0 / []`
- **C01-2** label is display furniture OUTSIDE the payload; label/control bytes excluded; spy wraps the REAL composer — RED: label `Received: null`
- **C01-3** payload-VARIABLE pin (the single held value 6.4 hands off; the carrier follows the seam across a switch) + no-sheet-seam static negatives — RED: carrier `Expected length: 1 / Received length: 0` (the static negatives PASS — no sheet seam exists at 6.3)
- **C01-4** single-pass-fill honesty: stored token-shaped bytes (`{category}`/`{identity}` inside `name_override`) render byte-verbatim — RED: carrier `Expected length: 1 / Received length: 0` (the non-vacuity half passed: the REAL composer's recorded output carries the token bytes)
- **C01-5 — SANCTIONED RE-PIN realized in place as `6.2-COMP-001 C01-4`** (test name/ID unchanged; flipped negative): `expect(renderedTexts62).toContain(payload62)` — RED: `Expected value: "Find me other Scotchs similar to one I Loved: The Last Pour (Islay Scotch) — Smoke and Vanilla, Sweet, Full, Smooth. Suggest bottles with a one-line reason each."` / `Received array: ["Tell a friend", "Ask AI · find similar", "Ask AI · buy this bottle"]` — the contract compares against the REAL composer's own recorded bytes from scaffold time (requireActual spy, never stubbed)

Session-local-edit family:

- **C02-1** ✎ Edit toggle (merged-element host, button role, composed accessible name, inaccessible children, ≥44pt target, no announcement) — RED: toggle lookup `Received: null`
- **C02-2** entering edit renders the page-local multiline `TextInput` prefilled with the current payload; the live text IS the preview; text changes never feed the seam — RED: toggle `Received: null`
- **C02-3** toggle-off with non-whitespace commits the edit as held preview + send value; byte-identity re-proves on the edited value; the seam is not re-run — RED: toggle `Received: null`
- **C02-4** whitespace-only quiet revert (empty + whitespace-only arms; mid-typing never hijacks; silence + no-invented-copy census) — RED: toggle `Received: null`
- **C02-5** discard arm (a) target switch — RED: toggle `Received: null`
- **C02-6** discard arm (b) landing/param-change commit — RED: toggle `Received: null`
- **C02-7** discard arm (c) focus-return commit (D10 dance) — RED: toggle `Received: null`
- **C02-8** discard arm (d) screen exit + fresh-mount + zero-write journey — RED: toggle `Received: null`

Fences family:

- **C03-1** page-local (UX-DR9): static half PASSED (ui-native import set unchanged, no preview/bubble/editor component file); render half RED at the toggle step
- **C03-2** the edit hold never feeds the seam — RED: toggle `Received: null`
- **C03-3** census extension (the toggle is the ONLY admitted new control) — RED: `Expected: true / Received: false` at the toggle-presence clause (all other census teeth passed)
- **C03-4** read-only invariant probes over the full edit journey — RED: the journey cannot start (toggle `Received: null`)
- **C03-5** 6.4 boundary negatives (static half PASSED: zero forbidden markers, exactly one `router.push`); behavioural half RED at the toggle step
- **C03-6** a11y editor semantics (externalized-or-derived accessible name, font scaling, no selection state) — RED: toggle `Received: null`

## RED reason

Behavioral, against the verified 6.2 body: no preview bubble, no "EXACTLY WHAT SENDS:" label, no ✎ Edit control, no edit mode, no multiline input exists. No import/compile/skip/zero-work failure masquerading as RED — the suite loads, all 26 pre-existing share arms and all 33 other suites stay green, and each new arm fails on its own behavioral expectation against REAL composed bytes (the requireActual compose spy records the real composer's output at scaffold time).

## Scaffold mechanics recorded

- The byte-identity contract REUSES the existing requireActual-wrapped `composeSharePayload` spy (`mockCompose62`, registered by the 6.2 block at module scope) — no second `jest.mock` of the same specifier; the recompose-seam spy (`mockProjectShareInputs61`) and the read seam (`mockRead61`) are the locked 6.1/6.2 doubles reused, never re-registered.
- Label/control bytes are pinned by LITERAL bytes ("EXACTLY WHAT SENDS:" incl. the trailing colon; "✎"; "Edit") — robust to DEV's final key naming; the KEY names are pinned in the CPIN block (the NOTE_BYTES_62 precedent).
- The C01-2 real-composer pin replays the page's own recorded `(snapshot, target, options)` call through `jest.requireActual("@forgetfuldrinker/domain").composeSharePayload` and requires byte-equality with the recorded return — a stub cannot reproduce it.
- The `ReactTestInstance` type is DERIVED (`ReturnType<typeof render>["root"]`) — react-test-renderer is not a direct app dependency; nothing added to package.json.
- The single sanctioned C01-4 re-pin is EDITED IN PLACE at scaffold time (explicit 6.3 reason comment inside the test; test name/ID unchanged; every other assertion in that arm byte-identical). Every other 6.1/6.2 pin stays byte-green at scaffold time; the 6.1 C02-8 / 6.2 C01-6 census arms are DEV's to re-pin with recorded reasons once the toggle lands (C03-3 carries the new census teeth).

## Load-contention observation (recorded, resolved — not a scaffold defect)

Two earlier full-lane runs at the same state reported `23 failed / 509 passed` across **4** failed suites: the share suite plus TIMEOUT-class failures in `catalog.render.test.tsx` (4.1-C01, "Exceeded timeout of 5000 ms") and `_layout.render.test.tsx` (plus one sibling suite). Resolution evidence:

- Baseline full lane at the same HEAD WITHOUT the scaffolds: green (exit 0).
- With the scaffolds present, the affected suites run ISOLATED green: `--testPathPattern="catalog.render"` → 45/45; `--testPathPattern="_layout.render|\(tabs\)/catalog"` → 59/59 across 3 suites.
- The final full-lane run (the receipt above) shows the deterministic truth: exactly 1 failed suite / 19 failed tests — zero collateral.

The transient failures were parallel-worker load contention on timeout-bounded heavy suites, not interference (the share scaffold shares no state with those suites). Recorded so the pattern is never misread as a scaffold defect.

## Raw log

`render-red.log` (this directory, gitignored `*.log`) — the final full-lane run's capped-wrapper digest stream.
