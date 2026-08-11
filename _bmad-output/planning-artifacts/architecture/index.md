# Architecture Index — forgetfuldrinker

> BMM discovery shim (sharded convention: `{planning_artifacts}/*architecture*/index.md`).
> This file is a pointer, not a duplicate — the canonical documents live in the run folder below.

## Canonical documents (assessment/implementation source)

| Document | Path | Role |
|---|---|---|
| Architecture spine (authoritative) | `architecture-forgetfuldrinker-2026-08-02/ARCHITECTURE-SPINE.md` | Binding decisions (AD-n). **Spine wins all conflicts.** |
| Full architecture (subordinate) | `architecture-forgetfuldrinker-2026-08-02/ARCHITECTURE.md` | Fuller prose rendering of the spine. Elaboration only — where it diverges from the spine, the spine governs. |

The two-document layout is the default `bmad-architecture` output shape (spine + fuller rendering in one run folder), not a duplicate-document conflict. `.memlog.md` in the run folder is the run's memory log — not implementation source.

## Related sources of truth

- PRD: `../prds/index.md`
- UX contract: `../ux-designs/index.md`
- Epics & stories: `../epics.md`
- Implementation rules: `/workspace/_bmad-output/project-context.md`
