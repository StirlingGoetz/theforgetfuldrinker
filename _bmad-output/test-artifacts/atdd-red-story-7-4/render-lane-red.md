# Story 7.4 ATDD red — mobile render lane receipt (executed RED)

- Command: `scripts/dev/test-unit.sh --render --filter=mobile` (Jest/RNTL `test:render`, mobile package)
- Executed at HEAD `d813d20983782136f3bce979b1755c5cc7bb2fab` (frozen scaffold HEAD; zero tracked production edits), Linux 060-dev container
- Result: **RED exit 1** — `Test Suites: 1 failed, 36 passed, 37 total · Tests: 10 failed, 596 passed, 606 total`
- The ONE failing suite is `apps/mobile/app/settings.render.test.tsx` (the W41 extension); every pre-existing arm (C01/C02/W31 freeze families) stays byte-green inside it — the 7.4 SANCTIONED RE-PIN of the `OUT_OF_SCOPE_LABELS` census kept the C01-7 clause green.

## Failing tests (exactly W41-1…W41-10; W41-11 GREEN, never carried as a red receipt)

- W41-1 section-3 label + control in State A and State B · W41-2 never-disabled census · W41-3 ONE sheet invocation per tap · W41-4 double-tap · W41-5 State E no-op · W41-6 transient on sharedAction · W41-7 zero error surface · W41-8 auto-revert · W41-9 re-tap fresh run · W41-10 unmount mid-run.

## Expected-vs-received (representative)

- `Unable to find an element with role: button, name: Export a copy now` (W41-2/3/4/5/6/7/8/9/10 — expected the planned section-3 export control, received none)
- W41-1: expected the `EXPORT / RESTORE` section-3 label bytes (`Received: null`)

All ten arms failed at the control/section-label lookup against the real received page — the missing page arm is the RED reason (never an import/compile/skip failure; no new jest.mock was registered because a mock of the NOT-YET-EXISTING `manual-export.ts` cannot be registered — the 7.1 recorded precedent; the sheet-count halves of W41-3/4/5 are the recorded DEV-binding carries, named in the scaffold header and the checklist).
