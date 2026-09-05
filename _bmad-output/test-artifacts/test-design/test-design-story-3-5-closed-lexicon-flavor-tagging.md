---
runScope: story-delta
runKey: story-3-5-closed-lexicon-flavor-tagging
status: design-complete
sourceHead: 9247e08f5a52c1f821686290705750de8a337abb
storySpec: _bmad-output/implementation-artifacts/3-5-closed-lexicon-flavor-tagging.md
storySpecSha256: 3172836fdf45a662b23ae673dc5ed27747a1d7d0a9f95e541e033232703aa13e
epicStrategy: _bmad-output/test-artifacts/test-design-epic-3.md
epicStrategySha256: 1de844df90d0a44aca7c594a3a1c14b156207cad9a28ceff8f8ada9c438a9cee
specialistTags: [accessibility]
---
# Story 3.5 Test Brief — Closed-Lexicon Flavor Tagging

This delta instantiates shared Epic 3 journey J3 and applicable J10 regressions. All cases below are PLANNED; this document makes no implementation, execution, NFR or release verdict. The story owns synchronous local selection only. Dependencies 2.5 and 3.1–3.4 are satisfied.

## Acceptance-to-test contract

IDs are stable planning references; parameterized cases may supply several concrete tests. Expected inventory comes independently from the real JSON artifact and public schema/constants, never solely from the adapter under test.

| Planned ID | AC / priority | Level and seam | Falsifiable assertion |
|---|---|---|---|
| 3.5-U01 | 1, 2, 4 / P0 | L1: new app-internal flavor adapter | Schema-valid real artifact yields canonical starter ten labels resolved to artifact IDs, seven families in canonical order, artifact order within each family, and exact active-ID union with no duplicates. Shuffle a valid artifact: starter order stays canonical rather than first-ten slicing. |
| 3.5-U02 | 4 / P0 | L1: adapter input seam | Malformed corpus fails validation. A valid clone with non-starter Peat marked retired excludes its ID from every selectable result; no mutation of the shipped artifact. Unknown input cannot bypass schema validation. If an arbitrary-ID selection helper is introduced, test rejection/filtering of unknown and retired IDs there too. |
| 3.5-C01 | 1 / P1 | L2: real LogNew route + ChipGroup | Fresh form without type shows “What do you taste?” after Origin inside log-flow-scroll; precisely ten starter chips in specified order, all enabled/unselected. No family headers or non-starters initially. A starter tap works before choosing type. |
| 3.5-C02 | 2 / P1 | L2: inline expansion | With zero selections, press “(+ more)”: seven named families and complete active inventory appear immediately in the same section, correctly grouped and ordered. Each ID has one interactive chip; no starter/family duplication. Exactly one ScrollView, no modal/navigation/loading state introduced. |
| 3.5-C03 | 2, 3 / P0 | L2: populated expansion + toggles | Select Smoke and Honey, expand, select Lavender and Rye, then deselect Honey. Smoke/Lavender/Rye remain selected; selection survives presentation change and crosses family boundaries. Re-tap removes only that ID; repeat toggles without duplicate selection entries. |
| 3.5-C04 | 3 / P0 | L2: full selection boundary | Select every shipped active tag (currently sixteen), verify all selected together, then remove one and verify every other selection. No application cap or cross-family erasure. |
| 3.5-C05 | 3 / P1 | L2: selected commitment | Actual shared chip switches amber filled style, visible checkmark, and accessibility selected state together; deselect removes each. Check real rendered props/styles, not a mocked ChipGroup. |
| 3.5-C06 | 3 / P1 | L2: accessibility and layout contracts | Expander is a named button with expanded=false while initially mounted; a retained expander reports true after expansion, or a one-way reveal removes it. New control uses 44pt iOS/48dp Android targets. Flavor labels retain shared wrapping/scaling contracts; preserve shared chip matrix for both platforms. |
| 3.5-C07 | 4 / P0 | L2: type and unrelated-field transitions | Select flavors, choose/change/deselect type and change expression/distillery/origin through existing controls. Same flavors remain selected while established type-dependent fields still reset; empty/unselected flavor state stays empty on resets. |
| 3.5-C08 | 4 / P0 | L2: real closed selection path | Census all actual options across starter/expanded views against independent active-ID set; drive real presses and inspect selectedValues on real composed ChipGroups to establish emitted identities are artifact IDs, not labels/slugs. Within flavor section: zero TextInputs/custom-add actions, no unknown/retired choices. Do not merely filter expected labels and ignore extra controls. |
| 3.5-I01 | 2, 4 / P1 | L2 composed offline boundary | With fetch/XMLHttpRequest/WebSocket fail-on-call, exercise starter→expand→cross-family toggles→type switch. No network invocation, router push/replace, loading indicator or second scroll container; restore global descriptors and spies afterwards. |
| 3.5-G01 | 1–4 / P1 | L3: existing quality gates/regression lanes | Externalized strings, shared tokens, public import boundaries and network gates stay green; preserve full ChipGroup modes, type cascade, origin preselection/announcements, distillery picker and expression autocomplete suites. No bundled corpus/schema/export-baseline changes. |

## Risks and ownership

P/I use 1–3. Owner for each mitigation is implementing developer + TEA, due before frozen review. Inherent scores describe planned exposure, not discovered defects; residual risk is unassessed until evidence exists.

| Risk | Shared risk / category | P×I | Mitigation |
|---|---|---:|---|
| R35-1 Cross-family callback or type cascade erases choices | E3-R1 / DATA | 3×3=9 | C03/C04/C07; pass full canonical selection to multi-select groups, or explicitly merge a family delta. |
| R35-2 Retired/invented values or hardcoded starter slicing escape closedness | E3-R2 / DATA | 2×3=6 | U01/U02/C08; independent inventory oracle plus negative adapter fixture and real interaction path. |
| R35-3 Presentation conceals state or creates inaccessible action | E3-R6 / BUS | 2×2=4 | C01/C02/C05/C06 and accessibility specialist review of actual controls. |
| R35-4 New field bypasses offline/quality contracts or evidence is vacuous | E3-R5/R7 / TECH | 2×3=6 | I01/G01, positive wrapper counters, exact assertions and explicit mock/device boundaries. |

Activated specialist: **accessibility**, covering AC3 plus inline reachability, grouping and preservation of page announcement serialization. `shared-api` activates only if shared ChipGroup/public validation contracts change; normal consumption alone does not activate it. `migration-data`, `security-privacy`, `external-integration`, and `infrastructure` remain inactive for the specified no-write/local-only scope; activate and revise this brief if that scope changes.

## ATDD handoff and observation seams

- Create `apps/mobile/app/log/flavor-tagging.render.test.tsx` using the existing origin-selection render harness, real LogNew and real shared ChipGroup. Reuse router `__control`, scoped RNTL queries and hermetic network patterns. Stable section IDs: `log-flow-flavors`, `log-flow-flavor-chips`; locate family controls by accessible content/actual options, without inventing required extra test IDs.
- Begin with C01/C02/C03/C08 as independent executable RED witnesses for missing starter rendering, expansion, cross-family toggles and closed/no-free-text UI. Baseline must fail on expected missing behavior, never unresolved imports, syntax errors, missing copy exports or harness setup. Preserve existing tests; no skipped placeholders or production stubs just to manufacture RED.
- Add adapter cases under `apps/mobile/src/data/` when its narrow parse/options seam exists. Production uses public `FlavorLexiconSchema`, `FLAVOR_STARTER_10`, `FLAVOR_FAMILIES`, `activeTags`; fixture tests clone the artifact rather than edit it. Do not require a public state setter or arbitrary-ID mutation surface for testing.
- Existing ChipGroup exposes typed `options`, `selectedValues`, `onSelectionChange`, role/state, and `chip-checkmark-<id>`. Observe IDs on real composite props while pressing rendered controls; count the complete real inventory and selected union. Multi-select accepts the global selection even when a row renders a subset; avoid replacing it with a family-only result.
- Implement remaining cases with their owning layer, then let the one post-implementation automation pass fill actual gaps. No duplicate unit recreation of shared styling behavior or new browser/Pact harness.

## Execution, evidence and exclusions

Run fast adapter/mobile Node cases with `scripts/dev/test-unit.sh --filter=mobile`, then composed cases with `scripts/dev/test-unit.sh --render --filter=mobile`; G01 uses existing package wrappers where affected and `scripts/dev/test-integration.sh` with truthful scope. All test execution stays inside capped wrappers. RED evidence records failing names and expected missing feature; GREEN requires positive task and authoritative suite/test counts, no skips/zero-work substitute. Preserve commit, command, counts and log path in downstream receipts. Missing root cause triggers VERBOSE=1 on the same wrapper. Current remote check-enumeration 403 is an external release block, not an excuse to omit local evidence.

Exit: 100% of these in-scope AC/risk branches mapped to evidence; all P0/P1 functional cases pass, and loop findings policy satisfied. Run functional cases in PR validation; no story-owned acceptance is deferred to nightly/weekly. Estimate: 1–2 focused ATDD passes plus 1–2 implementation/automation verification passes; no new harness setup assumed.

NFR evidence is bounded: component props/styles establish 44pt/48dp configuration, wrapping/scaling and selected-state contracts; actual OS screen-reader reachability, text-scale layout and native behavior need device evidence when claimed. Per-field numeric latency is UNKNOWN; AC2 requires synchronous/no-loading behavior, not an invented millisecond budget. Offline evidence is hermetic application behavior, not physical radio proof. Shared strategy retains representative ARM cold-start qualification as pending/release-only; this brief claims no compliance.

Excluded: taxonomy edits, free text, retired persisted-entry display/migration, sliders, naming, drafts/discard/save, catalog editing, palate derivation, DB writes, dependency/toolchain changes, and complete <60-second capture/native lifecycle journeys owned by later stories. A one-way expansion replacing starters with families is sufficient; no collapse behavior is required.

DOX pass: root AGENTS.md is nearest owner; no child AGENTS.md exists on this artifact route. It remains unchanged because this brief instantiates the existing story-delta contract without changing durable ownership, structure or workflow. Epic strategy/checkpoint and story spec remain unchanged. Documentation validation covers source hashes, AC mapping, scoped paths and whitespace; no application tests were run in this planning stage. Customization resolver lacks the documented --project-root flag; base customization was read directly and no team/user overrides exist for this skill.
