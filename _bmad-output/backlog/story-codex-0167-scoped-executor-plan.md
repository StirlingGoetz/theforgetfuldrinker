---
ticket: story-codex-0167-scoped-executor
type: chore
status: in-review
title: Maintain the implementation loop with Synthetic aliases and reasoning levels
created: '2026-11-17'
rescoped: '2026-12-30'
baseline_revision: 033cff969d457c87ca4b6872d52cf865cb212894
route: dispatch
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="Owner-rescoped 2026-12-30">

## Intent

**Problem:** The implementation loop carries concrete Synthetic hosted model IDs and capability assumptions that become stale as the provider changes its catalog.

**Approach:** At implementation time, inventory the then-current Synthetic hosted catalog, provider-owned aliases, and supported reasoning levels. Bind every active Synthetic route to a Synthetic alias, preserve the loop's workload-based reasoning tiers, and update validation and qualification to prove the effective alias route and requested reasoning level. Do not hardcode the alias's current concrete target in tracked role configuration.

## Boundaries & Constraints

**Always:**
- Use only Synthetic-owned aliases for active Synthetic model selection in tracked implementation-loop configuration. Concrete targets may appear in dated qualification evidence, never as replacement alias configuration.
- Refresh the catalog and reasoning-capability evidence when this story starts; this plan deliberately names no current concrete model or reasoning-effort set.
- Preserve role distinctions, the three-level agent hierarchy, frozen per-story route selection, independent review, bounded delegation, and existing tool permissions.
- Map each role's requested reasoning level only to a provider-supported level. Record an explicit provider-default fallback when the selected alias lacks a requested level; never invent or silently substitute a level.
- Update the native catalog/preflight, canonical documentation, static and runtime qualification, and harmless hierarchy canary together. Requalify the exact changed source before product dispatch.
- Keep the GitHub Actions pause and use the capped existing test wrappers.

**Never:**
- Do not retain concrete Synthetic model IDs in active per-role bindings or introduce another provider as a hidden fallback.
- Do not treat catalog presence as proof of runtime routing, reasoning behavior, story qualification, or quota savings.
- Do not weaken independent-review separation, route-freeze rules, evidence requirements, or application/release gates.
- Do not change application behavior, schemas, dependencies, store materials, or release status as part of this tooling story.

| Scenario | Expected behavior |
|---|---|
| Current alias and supported reasoning level | Static inspection and runtime evidence agree on the selected Synthetic alias and requested level. |
| Alias target changes upstream | Tracked configuration needs no model-ID edit; fresh qualification records the new resolved target before product work. |
| Missing alias, unsupported reasoning level, or route substitution | Preflight refuses product input or records the explicit approved provider-default fallback; no silent reroute occurs. |
| Changed launcher, preflight, native configuration, or loop contract | Exact-source static and harmless native qualification is rerun before use. |

</frozen-after-approval>

## Code Map

- `.opencode/opencode.json` — canonical native role and variant bindings; replace active concrete Synthetic targets with provider aliases while preserving permissions and hierarchy.
- `_bmad-output/planning-artifacts/implementation-loop.md` and root `AGENTS.md` — dated capability and routing contracts; remove stale concrete-model assumptions as part of implementation.
- `scripts/implementation-loop-preflight.mjs` and its focused tests — alias inventory, supported reasoning validation, and fail-closed static qualification.
- `scripts/dev/test-loop.sh` and the existing native canary/launcher tooling — capped runtime and hierarchy qualification without product work.
- Existing private qualification receipts — historical evidence only; bind fresh receipts to the changed source and current Synthetic catalog.

## Tasks & Acceptance

- [x] Capture the current Synthetic alias catalog, concrete resolutions, and supported reasoning levels at implementation time.
- [x] Convert all active Synthetic role bindings and canonical routing documentation to Synthetic aliases only.
- [x] Update static/preflight validation so concrete active bindings, unknown aliases, and unsupported reasoning levels fail closed.
- [x] Run capped loop tests, exact-source runtime preflight, and the harmless native hierarchy canary for every affected route class.
- [x] Obtain independent review and record residual provider limitations without claiming unavailable model telemetry.

**Acceptance Criteria:**
- Given the tracked native configuration, when active Synthetic routes are enumerated, then every one uses a Synthetic-owned alias and no concrete hosted model ID remains in an active role binding.
- Given each role's reasoning tier, when the current catalog is checked, then the configured level is provider-supported or an explicit documented provider-default fallback is used.
- Given an upstream alias-target change, when fresh qualification runs, then no tracked model-ID migration is needed and the new resolved target is recorded before product dispatch.
- Given missing aliases, unsupported levels, contradictory runtime evidence, or unexpected substitution, when preflight or canary runs, then product input is refused with a named failure.
- Given the completed change, when the capped verification and independent review finish, then existing hierarchy, permissions, frozen-route, evidence, and application/release boundaries remain intact.

## Implementation Notes

The owner rescoped the former Project-scoped native Codex loop story on 2026-12-30. Earlier Codex selector, transport, and canary findings are historical engineering evidence only; they do not satisfy any acceptance criterion for this Synthetic alias migration.
