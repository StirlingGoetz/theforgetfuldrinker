# Story 7.5 ATDD red — mobile render lane receipt (executed RED)

- Command: `scripts/dev/test-unit.sh --render --filter=mobile` (Jest/RNTL `test:render`, mobile package)
- Executed at HEAD `1eaa046b2512d1ddba126d859589c8d99dab657c` (frozen scaffold HEAD; zero tracked production edits), Linux 060-dev container
- Result: **RED exit 1** — `Test Suites: 1 failed, 36 passed, 37 total · Tests: 13 failed, 609 passed, 622 total` — STABLE across three consecutive full-lane runs (identical totals each time)
- The ONE failing suite is `apps/mobile/app/settings.render.test.tsx` (the W45 extension); every pre-existing arm (the S2 chrome, C01/C02 7.1 freeze families, W31 7.3, W41 7.4 incl. the sanctioned W41-11 re-pin) stays byte-green inside it and across all other suites.

## Failing tests (exactly W45-1…W45-12 + W45-14; W45-13 GREEN, never carried as a red receipt)

- W45-1 every-state presence (A/B + the planned E/C/D arms) · W45-2 never-disabled census + the single-operation window · W45-3 three-path identity + the no-params census · W45-4 ONE picker invocation per tap · W45-5 canceled-picker silence · W45-6 the frozen gate + the {n}=0 gate · W45-7 gate-cancel silence · W45-8 spinner-on-invoked through drain/replace · W45-9 the State C DB-count proof + the no-param catalog push · W45-10 the ONE State D panel (generic + version reason + the SEEDED sentence + [Try another file]) · W45-11 ONE announcement per outcome, none on render · W45-12 unmount mid-run · W45-14 zero-telemetry/no-second-loading-state negatives.

## Expected-vs-received (representative)

- `Unable to find an element with role: button, name: Restore from backup` (W45-2/3/4/5/7/8/9/10/11/12/14 — expected the planned section-3 restore control, received none)
- W45-1: `Unable to find an element with role: button, name: Restore from backup` (expected the control in State A, received none)
- W45-6: the same control lookup (expected the planned gate flow to be drivable, received none)

All thirteen arms failed at the control/overlay lookup against the real received page — the missing page arm is the RED reason (never an import/compile/skip failure; no new jest.mock was registered because a mock of the NOT-YET-EXISTING `restore-flow.ts` cannot be registered — the 7.1 recorded precedent). The picker/file/flow halves of W45-4/5/8/9/10/11/12/14 are the recorded DEV-binding carries, named in each arm and in the checklist (the DEV leaf registers the restore-flow mock when the module lands — the 7.4 manual-export carry pattern).

## Recorded scaffold correction (never silent)

The FIRST W45 scaffold pass wrote W45-9/10/11/12/14 as trivially-green negatives (their overlay/announcement assertions were unreachable and passed vacuously — the isolation run showed only 8 reds). Corrected so every RED arm drives the flow's FIRST step (the restore control lookup) before its planned assertions: all thirteen RED arms now fail at the SAME named lookup, and W45-13 (the sanctioned OUT_OF_SCOPE_LABELS re-pin census) stays GREEN with a non-vacuous frozen-copy literal set. Recorded per the scaffold-corrections convention.
