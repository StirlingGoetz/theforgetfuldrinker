---
ticket: 5
type: feature
status: done
baseline_revision: cfab5f69625c445f614db14721b4151cb464cd01
---

# Story 3.5: Closed-Lexicon Flavor Tagging

Original build status: done

## Story

As Drew,
I want flavor tags from a fixed lexicon that expands only when I ask,
so that my record stays consistent enough to derive a palate from later.

## Dependencies and Scope

- Auto-discovery selected the first `backlog` story in canonical `sprint-status.yaml`: `3-5-closed-lexicon-flavor-tagging`. All lower-numbered stories are `done`; Epic 3 is already `in-progress` and stays so.
- Satisfied prerequisites: Story 2.5 supplies the validated bundled lexicon and retirement helpers; Story 3.1 supplies the route and full five-mode ChipGroup; Stories 3.2–3.4 supply the current integrated capture form and its regression contracts. Epic 1/2 gates are complete for development.
- This story owns local flavor selection and inline expansion only. Sliders (3.6), naming (3.7), draft persistence/discard (3.8), saving (3.9), entry editing (Epic 4), and palate derivation (Epic 5) remain their owners' work. Do not add database writes, migrations, restored-entry handling, new taxonomy values, or dependency changes.
- Carried release-only representative ARM cold-start qualification remains pending and does not block this story's development integrity; no release-compliance claim is made. Preserve retrospective `action_items` verbatim.

## Acceptance Criteria

1. **Starter set and placement (FR-6).** Given the log flow, including a fresh form with no Spirit Type, when the flavor section renders after Origin in the existing scroll container, then `What do you taste?` labels exactly the ten active starter chips resolved from `flavor-lexicon.json`: Smoke, Vanilla, Caramel, Honey, Citrus, Apple & Pear, Tropical Fruit, Dried Fruit, Spice, Oak, in that order. All start unselected and are usable without selecting a type. No non-starter chip or family rows appear before expansion.
2. **Inline families (FR-6).** Given the starter view with zero or more selections, when `(+ more)` is pressed, then seven family groups appear inline, ordered Sweet, Fruit, Spice & Herbal, Floral & Green, Smoke & Earth, Aged & Woody, Grain. Their selectable members come from the active bundled lexicon with each tag under its declared family, all active tags reachable, and existing selections retained. No navigation, modal, second scroll container, network call, or loading state occurs. Repeated interactions cannot duplicate tags or lose selections.
3. **Unlimited toggles and accessible commitment (FR-6, UX-DR5, NFR-12).** Given either presentation, when a chip is tapped it toggles independently, re-tapping removes only that tag, and selection has no application-imposed limit. Selections across different family groups coexist. A selected chip has the shared amber filled style, visible ✓ glyph, and accessible selected state; deselection removes all three. Labels wrap and respect font scaling; controls meet 44pt iOS/48dp Android targets. Expander has an accessible button name and exposes expansion state while present.
4. **Closed values and independent state (AD-7).** Every newly selected value is an active artifact tag ID, never a label-derived slug, free text, family name, or invented ID. No text input, add-custom action, or unknown/retired selectable tag exists in the flavor section. Selection remains intact when Spirit Type changes/deselects or unrelated capture fields change; the type-dependent reset still affects only its established fields. A gate proves the real selectable inventory and selection path are restricted to the lexicon, including a planted retired-tag case at the adapter boundary.

## Tasks / Subtasks

- [x] Task 1 — Freeze the story test contract before production implementation (AC: 1–4).
  - [x] Use the shared Epic 3 strategy plus a focused Story 3.5 test delta; current `test-design-progress-epic-3.md` is constrained to Story 3.1 and does not constitute a complete epic strategy.
  - [x] Add ATDD tests proving missing starter rendering, expansion, cross-family toggles, and no-free-text/closed-ID behavior fail for the expected missing feature; preserve existing suites.
- [x] Task 2 — Add a narrow synchronous app-internal flavor adapter (AC: 1, 2, 4).
  - [x] Parse the real artifact using public `FlavorLexiconSchema`; reuse `FLAVOR_STARTER_10`, `FLAVOR_FAMILIES`, and `activeTags` from the public validation package.
  - [x] Resolve starter labels to artifact IDs; expose typed active options and grouped families. Preserve canonical family/starter order and artifact order within families. Exclude retired values; do not infer starter membership from the first ten array positions.
  - [x] Provide a pure input seam for malformed/retired fixtures without editing the real artifact; narrow the existing helper's optional property types after schema validation rather than unsafe casts.
- [x] Task 3 — Integrate the controlled flavor view (AC: 1–4).
  - [x] Keep selection and expansion state page-local; optionally use a controlled page-local component under `src/log/`. Reuse `ChipGroup mode="multi-select"`; use one canonical ID selection across groups.
  - [x] Add the labeled section after Origin inside `log-flow-scroll`, with stable IDs `log-flow-flavors` and `log-flow-flavor-chips`. Reveal families inline and preserve selections across the presentation change and type resets.
  - [x] Externalize approved label/expander copy in `src/strings/en.ts`; keep artifact-owned tag labels and family names sourced from the adapter. Apply shared tokens and platform target constants to any new expander.
- [x] Task 4 — Verify and record delivered scope (AC: 1–4).
  - [x] Run targeted Node and rendered mobile suites through capped wrappers, retaining positive executed test/suite/task totals, followed by appropriate existing integration and quality checks under the loop.
  - [x] Preserve the full shared ChipGroup matrix, type cascade, origin preselection/announcements, distillery picker, expression autocomplete, and network/string/token gates.
  - [x] Complete the DOX pass and maintain one Completion Notes List and one File List with truthful task states and evidence. Device-only accessibility claims require device evidence, never component-test substitution.

## Dev Notes

### Existing Code and Change Seams

| Path | Current behavior | Story change / preservation |
|---|---|---|
| `apps/mobile/app/log/new.tsx` | Controlled type, distillery, expression, origin state; one ScrollView; picker and autocomplete overlays; serialized accessibility announcements. | Add flavor state/view below Origin. Preserve `updateType`, its observer seam, existing resets, seed behavior, and announcements. No flavor reset belongs in `updateType`. |
| `apps/mobile/src/strings/en.ts` | Typed externalized EN table, content/voice tests, frozen existing announcements and error copy. | Add `What do you taste?` and `(+ more)` keys; no existing key/value removal. Derive any needed accessible wording from these approved strings. |
| `apps/mobile/src/data/origin-options.ts` | Parses bundled artifact once behind an app-internal adapter; screen imports adapter only. | Pattern to follow for new `flavor-options.ts`; do not modify origin behavior. |
| `packages/validation/src/index.ts` | Already exports `FlavorLexiconSchema`, `FLAVOR_STARTER_10`, `FLAVOR_FAMILIES`, `activeTags`. Public export surface is pinned by existing tests. | Reuse public exports; no new schema, duplicate taxonomy constants, or public export required. |
| `packages/validation/src/retirement-helpers.ts` | `activeTags(unknown)` excludes `retired: true`; returned structural tag properties are optional. | Consume after validation with truthful type narrowing; retired values cannot become new choices. |
| `packages/ui-native/src/components/chip-group.tsx` | Five modes implemented; multi-select callback toggles against supplied `selectedValues`; selected amber style, ✓, button role/selected state, wrapping, platform touch floors supplied. | Reuse unchanged if possible. Passing only a family's selected subset directly into global state would erase other families: provide the full selection or explicitly merge changes. Do not rebuild chips locally. |
| `apps/mobile/src/assets/data/flavor-lexicon.json` | Version 1, sixteen tags, seven families; starter ten currently happen to be first. Includes Peat, Coriander, Lavender, Lemon Grass, Barley, Rye beyond starters. | Read only. No artifact/version/baseline modification or invented family members. |

### Implementation Decisions

1. **Expanded presentation:** replace the starter row with the complete seven family rows in the same section; each active tag appears once. Starter selections remain visible within their families. A one-way reveal is sufficient: no collapse behavior/copy is specified. The initial expander may disappear after reveal; while mounted it exposes its expansion state. Avoid redundant starter and family copies of the same interactive chip.
2. **State ownership:** use a unique array of artifact IDs at the screen owner, initially empty, ready for later draft/save stories. Flavor selection is independent of Spirit Type: FR-2 and the frozen existing reset enumeration name origin/distillery/bottling, not flavors. Expansion alone is presentation state and never a record write.
3. **Taxonomy is authoritative:** UI chip faces use artifact labels, not parenthetical explanatory synonyms from the page example. The page's object inventory contains an obsolete “Starter 8” cell; FR-6, current Glossary, amended page detail, schema constants, and artifact all require ten. The cited page detail and canonical source win; do not perpetuate eight.
4. **Closedness:** selecting through the rendered surface can only emit active IDs from validated options. If a separately exported input/selection adapter accepts arbitrary values, it must reject/filter unknown and retired IDs instead of exposing a bypass. Do not introduce a public mutation seam merely for tests.
5. **No new dependencies or remote research:** this story uses installed workspace APIs and local declarations only, with no version/API migration. Inspect installed declarations before implementation as necessary; do not upgrade the pinned Expo/React Native/validation stack. A frozen/offline install was provisioned in this dedicated worktree by the orchestrator.

### Risks and Tests

- **Wrong source / hardcoded copies:** assert exact starter labels and IDs from the real artifact plus the canonical ten constants; test a shuffled valid artifact so first-ten slicing cannot pass. Assert family membership/order and full active-ID union after expansion.
- **Cross-family loss / hidden selections:** start with multiple starter selections, expand, select tags from different families, deselect one, and prove the complete remaining set. Select all sixteen shipped active tags to witness no artificial cap. Toggle the same tag repeatedly without duplicate IDs.
- **Retirement drift:** pass a valid fixture with a non-starter tag marked retired into the adapter; prove it is absent from selectable starter/family output. Keep existing taxonomy validation/retirement tests intact; no persisted-entry migration in this story.
- **False UI proof:** use real composed `LogNewScreen` and shared ChipGroup render tests, not mocked chips or only testID presence. Assert selected accessibility state, ✓ and shared style, actual inventory and label visibility, no flavor TextInput, no router call on expansion, and type-reset independence. Maintain offline fail-on-call globals.
- **Accessibility / layout:** expansion remains reachable with native text scaling and 44pt/48dp targets; groups and button labels are understandable. Any announcement uses the existing page serializer and approved externalized copy, never competing direct announcement timers.
- **Test placement:** app adapter tests under `apps/mobile/src/data/`; composed route suite `apps/mobile/app/log/flavor-tagging.render.test.tsx`; optional page-local component under `src/log/`. Production helpers must not live under `app/` because Expo Router discovers routes there.
- **Execution:** `scripts/dev/test-unit.sh --filter=mobile`; `scripts/dev/test-unit.sh --render --filter=mobile`; use `scripts/dev/test-integration.sh` for required terminal regression. All test invocations use wrappers. Zero tasks/tests is RED. Escalate missing failure detail using `VERBOSE=1` on the same wrapper, not blind full-suite repetition. Quality verification follows project/loop conventions.

### Previous Story Intelligence and Source References

- Story 3.4 record: `_bmad-output/initiative-forgetfuldrinker/tickets/epic-capture-log-a-pour-between-sips/tickets/story-adaptive-origin-selection-plan.md`. Current code additionally serializes all page announcements, suppresses redundant seed announcements, and guards prototype-like preselection keys; do not regress these later advisory fixes by copying earlier snippets from that story.
- Recent five commits at preparation base `931909ff1fc2b9ea75febc1ce14426b8ca1fa20e` concern the Codex devcontainer upgrade and verification records, not capture behavior. Story 3.4 is already merged; build on current files, not old review snapshots.
- Epic requirements: `_bmad-output/initiative-forgetfuldrinker/archive-v6/epics.md`, Epic 3 / Story 3.5 and adjacent story scope exclusions.
- PRD: `_bmad-output/initiative-forgetfuldrinker/prd-forgetfuldrinker-2026-08-02/prd-forgetfuldrinker-2026-08-02.md`, §3 Flavor Tag, FR-6, NFR-3/6/12.
- Architecture: `_bmad-output/initiative-forgetfuldrinker/architecture-forgetfuldrinker-2026-08-02/architecture-forgetfuldrinker-2026-08-02.md`, AD-7/8 and structural seed; spine wins architectural conflicts.
- UX: `design-artifacts/C-UX-Scenarios/01-drew-logs-the-pour/1.1-log-flow/1.1-log-flow.md`, Section Flavors; `design-artifacts/D-Design-System/components/interactive/chip-group.md`, mode/state/content tables.
- Project context: `_bmad-output/project-context.md`; root `AGENTS.md` controls current workflow and overrides stale historical facts such as the old seven-code error enumeration. No error-code change is required here.

## Dev Agent Record

### Agent Model Used

Codex create-story child; one skill, `bmad-create-story`.

### Debug Log References

- Implemented with one `bmad-dev-story` skill session from the recorded baseline; original ATDD four behavioral failures turned green.
- Full commands, counts, environment, baseline-vs-working-byte distinction and final live CI disposition: `_bmad-output/test-artifacts/implementation-story-3-5.md`.
- Review remediation wave 1 commands, counts, invalidations and component-only accessibility boundary: `_bmad-output/test-artifacts/remediation-story-3-5-wave-1.md`.
- Review remediation wave 2 committed-transition proof and pending final-candidate gates: `_bmad-output/test-artifacts/remediation-story-3-5-wave-2.md`.

### Completion Notes List

- Added schema-validated active options with canonical starter/family order, a pure malformed/retired fixture seam, and truthful structural narrowing of public activeTags output.
- Added ten initial starters and seven inline families after Origin; shared multi-select chips retain all IDs across expansion, independent toggles, type changes and unrelated fields. Approved copy is externalized; expander uses platform touch floors and exposes its initial expansion state.
- All story component/unit acceptance cases pass: four adapter tests and nine composed tests. Full regression: 331 Node tests and 24 render suites/184 tests; lint/typecheck/build 19/19 tasks. Existing shared controls and type/picker/origin/expression behavior preserved.
- Integration local gates and four harness arms pass after ignored BMAD materialization was provisioned in this worktree. The live scratch CI ran ATDD baseline HEAD and failed exactly its four expected feature tests; Mobile Preview passed. Scratch PR/branch cleanup is verified. This is not final implementation CI evidence; root owns exact-snapshot terminal validation.
- DOX pass updated nearest root AGENTS.md with the durable adapter and selection contract; no child index changed. Device accessibility and representative ARM qualification are unmeasured/pending, with no compliance claim.
- Review wave 1 resolved C07 event fidelity and the expander's contextual accessible name; its immediate expansion announcement was superseded by `A11Y-3.5-02-R1`.
- Review wave 2 resolves `A11Y-3.5-02-R1`: the exact handoff is emitted once from the committed false-to-true expansion transition, and C06 proves `Sweet` is rendered at invocation on both platform arms. Focused render (9/9), mobile typecheck, and scoped lint passed; its then-pending full gates are closed by the finalization receipt below. No native accessibility claim is made.
- Finalization bound all four clean independent digests and the complete local battery to candidate `678e2e43e541e7a74086c1601dc883ffbffa3f1a`: quality 19/19 tasks, unit 331/331, render 24/24 suites and 184/184 tests, and integration 56/56 inventory entries PASS. E2E smoke is N/A for this hermetic composed UI/data change. Mandatory-check enumeration remains unavailable on both GitHub APIs (HTTP 403), so release judging is blocked without a ruling; native accessibility and representative ARM qualification remain pending/no-claim.
- The supported exact-SHA Actions observer subsequently resolved the terminal CI inventory on documentation-only PR head `3ff239d9b55f4c095bf650233300f0ce29907cac`: all six enabled jobs succeeded and both inactive GHAS-gated jobs skipped. Release judge ruling 1 accepted the unchanged head with zero findings.
- PR #414 was rebase-merged as `cd274882ded0270c24200199f826ab7350947380`; the merged tree is byte-identical to the accepted PR tree. The one-time post-merge battery passed on local `main`: quality 19/19, unit 331/331, render 24 suites/184 tests, and integration 56/56 with terminal PASS. E2E remains N/A at the accepted no-device boundary. Story 3.5 is done; Epic 3 remains in-progress for Stories 3.6–3.9.

### File List

- `AGENTS.md` — durable mobile flavor capture contract.
- `apps/mobile/src/data/flavor-options.ts` — validated active lexicon adapter.
- `apps/mobile/src/data/flavor-options.test.ts` — adapter ordering, malformed and retirement coverage.
- `apps/mobile/app/log/new.tsx` — controlled flavor state and inline presentation.
- `apps/mobile/app/log/flavor-tagging.render.test.tsx` — completed composed acceptance and offline coverage.
- `apps/mobile/src/strings/en.ts` — approved flavor label and expander copy.
- `_bmad-output/initiative-forgetfuldrinker/tickets/epic-capture-log-a-pour-between-sips/tickets/story-closed-lexicon-flavor-tagging-plan.md` — implementation status and record.
- `_bmad-output/initiative-forgetfuldrinker/archive-v6/sprint-status.yaml` — selected story review status and timestamp only.
- `_bmad-output/test-artifacts/implementation-story-3-5.md` — implementation evidence receipt.
- `_bmad-output/test-artifacts/remediation-story-3-5-wave-1.md` — review remediation evidence receipt.
- `_bmad-output/test-artifacts/remediation-story-3-5-wave-2.md` — committed expansion handoff remediation receipt.
- `_bmad-output/implementation-artifacts/verification-story-3-5.md` — exact-candidate terminal validation and limitation record.
- `_bmad-output/implementation-artifacts/merge-packet-story-3-5.md` — review, acceptance, validation, and release-evidence packet.

## Change Log

- 2026-09-05: Implemented closed-lexicon flavor capture and completed scoped acceptance/regression coverage; ready for independent review with pending remote verification explicitly recorded.
- 2026-09-05: Addressed review remediation wave 1 (three MEDIUM findings) while retaining review status and unchanged action items.
- 2026-09-06: Closed `A11Y-3.5-02-R1` in remediation wave 2; retained review status and left final-candidate gates pending.
- 2026-09-06: Completed exact-candidate local finalization and recorded mandatory-check enumeration as externally blocked without a release ruling.
- 2026-09-06: Accepted at ruling 1, rebase-merged through PR #414, passed the full post-merge battery, and transitioned from review to done without changing the pending native/ARM no-claim boundary.


## Original story contract

As Drew,
I want flavor tags from a fixed lexicon that expands only when I ask,
so that my record stays consistent enough to derive a palate from later.

**Requirements grounded:** FR-6 (multi-select from locked `flavor-lexicon.json`; starter-10 chips by default with "(+ more)" revealing 7 families inline; no selection limit; selected chips show filled state + ✓ glyph; no free-text tags) · UX-DR5 (amber on selected chips — commitment moment) · NFR-12 (✓ ensures color is never the sole signal).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — lexicon-source, expansion, and no-free-text gate tests exist and fail before implementation.

**Acceptance Criteria:**

**Given** the log flow
**When** the flavor section renders
**Then** it shows the starter-10 chips from `flavor-lexicon.json`, "(+ more)" reveals the 7 families inline without navigation, selection is unlimited, and selected chips show the filled state + ✓ glyph (amber accent — never color alone)
**And** no free-text tag path exists (gate test: tag values can only come from the lexicon artifact)

**Out of scope:** sliders (3.6), palate derivation over tags (E5).
