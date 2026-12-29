# UX Design Index — forgetfuldrinker

> BMM discovery shim (sharded convention: `{planning_artifacts}/*ux*/index.md`).
> This file is a pointer, not a duplicate — the canonical documents live in the run folder below.

## Canonical documents (the UX contract)

| Document | Path | Role |
|---|---|---|
| DESIGN.md | `ux-wds-bridge/DESIGN.md` | Visual/design layer of the UX contract |
| EXPERIENCE.md | `ux-wds-bridge/EXPERIENCE.md` | Behavioral/flow/IA layer of the UX contract |

## Bridge arrangement (binding)

The `ux-wds-bridge` pair is a **bridge shim**: it is the BMAD-side UX contract, but the authoritative page-level UX detail lives in the validated/stamped WDS specs at `/workspace/design-artifacts/C-UX-Scenarios/`:

- `00-ux-scenarios.md` + scenario docs 01–05
- 7 page specs: `1.1-log-flow`, `2.1-home-catalog`, `2.2-entry-detail`, `2.3-edit-entry`, `3.1-your-palate`, `4.1-share-out-flow`, `5.1-settings-data` (+ ASCII sketches)
- Design system hub: `/workspace/design-artifacts/D-Design-System/00-design-system.md`

**Resolution rule:** any UX gap, ambiguity, or missing detail surfaced against the bridge pair resolves against the WDS page specs. The WDS specs are never edited from the BMAD side — fixes land in `ux-wds-bridge/DESIGN.md` / `EXPERIENCE.md` only.

## Related sources of truth

- PRD: `../prds/index.md`
- Architecture: `../architecture/index.md`
- Epics & stories: `../epics.md`
- Implementation rules: `/workspace/_bmad-output/project-context.md`
