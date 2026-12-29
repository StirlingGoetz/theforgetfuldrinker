# PRD Index — forgetfuldrinker

> BMM discovery shim (sharded convention: `{planning_artifacts}/*prd*/index.md`).
> This file is a pointer, not a duplicate — the canonical documents live in the run folder below.

## Canonical documents (assessment/implementation source)

| Document | Path | Role |
|---|---|---|
| PRD (primary) | `prd-forgetfuldrinker-2026-08-02/prd.md` | Authoritative product requirements |
| Addendum | `prd-forgetfuldrinker-2026-08-02/addendum.md` | Part of the canonical PRD set — read together with `prd.md` |

## Working artifacts (audit trail only — NOT load-bearing for implementation)

WDS→PRD pipeline outputs in `prd-forgetfuldrinker-2026-08-02/`: `extract-*.md`, `reconcile-*.md`, `polish-*.md`, `review-*.md`, `.memlog.md`. Do not implement from these; they document how `prd.md` was produced and validated.

## Related sources of truth

- UX contract: `../ux-designs/index.md` (bridge pair; page detail resolves to `/workspace/design-artifacts/C-UX-Scenarios/`)
- Architecture: `../architecture/index.md` (spine wins conflicts)
- Implementation rules: `/workspace/_bmad-output/project-context.md`
