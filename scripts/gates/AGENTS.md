# scripts/gates DOX

## Purpose

Owns the local static verification gates: each `check-*.sh` wrapper delegates to its `lib/*.mjs` implementation (house wrapper+lib shape), gates are auto-picked by the integration wrapper's `check-*.sh` glob and `scripts/check-all.sh`, and NO gate is registered under `.github/workflows/` (owner-approved Actions pause; dormant definitions live in `.github/workflows-disabled/`).

## Ownership

- Gate-level contracts (scope, semantics, selftest/planted-arm shapes) are documented in the story contracts of the owning parent `AGENTS.md` sections (e.g. root: User-facing copy gate → `check-externalized-strings.sh`; Repository prose language gate → `check-english-only-prose.sh`; Palate derivation contract → `check-palate-derivation-performance.sh` + `check-palate-copy-thresholds.sh`; Catalog listing contract → `check-catalog-performance.sh`; Device test self-cleaning → `check-device-test-cleanup.sh`; Worktree & branch retirement → `check-worktree-retirement.sh`). This child owns the SHARED gate-shape rules only.

## Local Contracts

- Explicit local `--build25-arm evidence-dir [repo-root]` evaluation binds the independently reviewed Catalog or startup capture to the exact Build 25 source, actual signed AAB and derived APK bytes, representative ARM target, archived payload comparison and trace identities. Catalog also owns `--build25-arm-combined`, which requires both independent gate passes on the same signed candidate. RQ-4.1 owns the documented evidence and release holds. Keep private archives and user data outside tracked files. Existing legacy and dormant release entry points retain their contracts.
- Wrapper+lib shape: `.sh` parses nothing — `exec node lib/<gate>.mjs "$@"`; `[target-root]` optional positional, `--selftest` closed cases with a positive `checked=N` counter, planted-violation arms (`--plant …` or `--derivation …`) must FAIL non-zero with a named `VIOLATION:` that names the planted offender and never the sanctioned surface.
- Non-vacuous: a zero-cell table, zero-file scan, or zero-work run can never pass; counters are printed and positive.
- Fail-closed whitelists bind only to REAL keys/surfaces (a missing whitelisted key is itself a violation).
- Unicode letter/number semantics for copy scans: the judged unit is the whole digit/letter token, never the character (a `10` inside `100` is token `100`).
- Scan scopes exclude test files; story-scoped whitelists live in their own dedicated gate, never folded into repo-wide gates.

## Work Guidance

- New gates follow an existing sibling's shape (e.g. `check-palate-copy-thresholds.sh` for selftest+plant; `check-palate-derivation-performance.sh` for benchmark+judge); keep the lib pure and Node-runnable.
- A gate that judges LIVE repository state (rather than tracked files) must be registry-free and prove both directions on real scratch fixtures: the violation arms AND the negative controls that must stay green (`check-worktree-retirement.sh` is the precedent — its `unmerged-protected`/`squash-caveat` arms guard against over-firing on unrecovered work). Deterministic local fixtures only, never network.
- Gate changes must keep every sibling gate green and the integration glob intact; never weaken a gate to obtain a green result.

## Verification

- `scripts/dev/test-integration.sh` runs the whole `check-*.sh` glob; individual gates run directly (`bash scripts/gates/<gate>.sh [--selftest|--plant …]`).
- A planted arm's non-zero exit IS the expected red demonstration — run it explicitly and record the named `VIOLATION:` when proving a new gate.

## Child DOX Index

- (none — no subdirectories own durable rules; `lib/` is implementation detail of this scope)
