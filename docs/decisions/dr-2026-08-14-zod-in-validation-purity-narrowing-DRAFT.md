# Decision Record (RATIFIED 2026-08-15): Zod-in-`validation` purity-gate narrowing

- **Status:** RATIFIED — founder-approved as drafted 2026-08-15 (recorded chat ruling, Epic-1 retro action #2 remediation session). Both signature-time decision points resolved per the recommended readings: the AA-4 `node:` builtins carve-out stands; the allowance is scoped to `dependencies`, NOT `devDependencies`. Gate exception list updated in the same pass (`scripts/gates/lib/check-purity.mjs` + `test-purity.sh` + `purity-declared-{clean,bad}` fixtures + `docs/monorepo.md`).
- **Drafted:** 2026-08-14 (Epic-1 retro action #2; owner: Winston; prepared by Kilo from the Epic-1 records). **Ratified:** 2026-08-15, BEFORE any zod import — deadline (Story 2.5 kickoff) met with margin.
- **Kind:** Managed correct-course — pre-planned at Story 1.2, explicitly NOT drift (story 1.2 Dev Notes; `docs/monorepo.md` "Purity-rule reconciliation" block; epic-1 retro 2026-08-14).

## Context and tension

- Story 1.2 AC5 (epics): "`domain` AND `validation` import nothing outside themselves" — enforced by `scripts/gates/check-purity.sh` (`scripts/gates/lib/check-purity.mjs`; whole package scanned, non-vacuous).
- The spine Stack table assigns **Zod to `packages/validation`** for boundary schemas (Epic 2+, first use Story 2.5). Strict AC5 purity forbids that import.
- **Founder-ratified (2026-08-11) AA-4 decision:** today's ONLY carve-out is `node:`-prefixed builtins (plain-Node testability). Zod was explicitly EXCLUDED from that carve-out and deferred to this correct-course record.

## Proposed ruling (the narrowing)

`check-purity` for `packages/domain` and `packages/validation` is amended to permit, in addition to intra-package relative imports and `node:` builtins:

> **(new)** npm packages declared in the target package's OWN `package.json` `dependencies` (exact-pinned via the root lockfile under the frozen-lockfile/zero-new-deps discipline).

Still banned (unchanged):

- Cross-package imports outside the `workspace:*`-protocol/public-entry rules (import-boundaries + circular-deps gates unchanged).
- Expo / React Native imports in `domain`/`validation` — both packages remain plain-Node testable.
- Network-capable modules (constitution network ban unchanged; `check-network-ban.sh` Biome/AST pair unchanged).

**Decision point for signature (reconcile wording before signing):** the retro one-liner
says "still ban … Node," but the founder-ratified AA-4 carve-out already permits `node:`
builtins, and harness/test code inside these packages imports `node:test`. Recommended
reading: `node:` builtins REMAIN allowed per the ratified AA-4 record; "Node" in the
retro shorthand means Node-runtime-dependent npm packages are not specially privileged —
an npm dep is allowed iff declared in `dependencies`, regardless of what it wraps.
Strike/amend this paragraph at signature if a different reading is intended.

Second decision point: the allowance is scoped to `dependencies`, NOT `devDependencies`,
so test-only tooling cannot leak into the packages' shipped surface. Amend at signature
if dev-dependency visibility is wanted for test files.

## Gate exception-list update (executes only AFTER signature)

1. `scripts/gates/lib/check-purity.mjs`: add an allow predicate — specifier exactly equals
   a key of the scanned package's own `package.json` `dependencies` record (no subpath
   forms beyond what the dep itself exposes; `node:` handling unchanged).
2. Extend `scripts/tests/test-purity.sh` fixtures: declared-dep import in `validation`
   passes; UNDECLARED npm dep, cross-package, Expo/RN, and relative-escape plants still
   fail naming the import (vacuity counters unchanged).
3. Update the `docs/monorepo.md` gates-table `check-purity` row + the "Purity-rule
   reconciliation" block to cite THIS record as superseding the zod deferral.

## Sign-off

- Founder ruling: ☑ APPROVE as drafted ☐ APPROVE amended ☐ REJECT
- Signature: Stirling (recorded chat ruling)  Date: 2026-08-15
- Amendment notes: none — both decision points resolved per the recommended readings.

---

*Gate exception-list update EXECUTED 2026-08-15 on ratification: `check-purity.mjs`
allows declared `dependencies` (exact + subpath), keeps the `node:` carve-out,
categorically bans the Expo/RN class, and names undeclared imports; fixtures
`purity-declared-clean` (zod exact + `zod/v4` subpath green) and
`purity-declared-bad` (expo-symbols / react-native / lodash plants all named) prove
both directions; `docs/monorepo.md` gates row + reconciliation block updated.
`test-purity.sh` 9/9 arms PASS.*
