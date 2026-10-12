# PR 691 TEA remediation handoff

All **94 findings remain open**: **29 high and 65 medium across 76 files**. TEA rejected the reviewed source; PR #691 has not been admitted for landing by that review. This handoff is for an agent to fix and verify one finding at a time. It records test-quality findings, not 94 confirmed product defects.

The identifiers F001 through F094 match the full retained report. The native operation summary contains only its first 50 findings; use this complete list. The structured report repeats 14 oversize findings in its performance section; those repetitions are counted once.

## Source and evidence

- Reviewed local candidate: `4cd50511e9bcc065d4d3a8c6e564e9aba6e31485`.
- Reviewed tree: `11726b92e0fdca3973e5944fba97bad147f82923`.
- Base at review: `7d48f7336318d14fa2c7fb662f9cd5614a5eb2f5`.
- Native review head: `c15bc9f96fd6dbfa231db086b0e4d9d1b573a463`, with the same reviewed tree.
- Native operation: `change-65e0d7bbd7c1154f7c102154`; terminal review state `review-rejected` and job state `needs-reconciliation`.
- Review job: `job-6f670809dc484bf4a0be37da`; terminal observation `2026-10-11T03:21:48Z`.
- Historical PR head `1f42c6c194cb18058541bbb80933209a916c40a5` is not this reconciled source. Do not apply this handoff to the historical tree without reconciling locations and dependency holds.

- [Full TEA report](</home/stirling/coding/016/runtime/consolidated/jobs/job-6f670809dc484bf4a0be37da/tea-test-review/reports/test-review.md>); SHA256 `0a6743072421b974d57105d3efccc17d9dc9e310b755cb3e332b2a69b6fe13da`.
- [Full verdict with all 94 findings](</home/stirling/coding/016/runtime/consolidated/jobs/job-6f670809dc484bf4a0be37da/tea-test-review/verdict.json>); SHA256 `c893f6aa07e7e3b4d865cccc8078d463c261280d2f37854a20f7415165776e80`.
- [Project 017 closeout evidence and baseline audit](</home/stirling/coding/017/runtime/komodo/update-extension/tasks/pr691-reconciliation-qualified-20261011.json>).
- [Project 017 governed operations](</home/stirling/coding/017/ops/komodo-updates/OPERATIONS.md:94>).

The retained baseline audit found 90 findings in 74 files byte-identical to the current main at review. The four other conditions, in settings.render.test.tsx and taxonomy-loader.test.ts, also predate the dependency reconciliation. This explains origin; it does not waive them. The static TEA review executed no tests. Separate native executable gates passed on the reviewed candidate, but they did not override the rejected quality review and cannot qualify a changed source tree.

This handoff is an untracked documentation deliverable in the isolated reconciliation workspace. It does not change the reviewed commit or immutable native source. Preserve it when creating the remediation worktree and when cleaning up the reconciliation workspace.

## Working rules

1. Read the applicable AGENTS.md chain and the current Project 017 operations contract. Work in a new dedicated `codex/` branch and worktree beneath `/home/stirling/coding/015/.worktrees`. Preserve the primary checkout's `opencode.json`, the frozen reconciliation source, the old failed job and all evidence.
2. Start from the reconciled content identified above. Before final admission, refresh the actual main identity. The Project 017 `plan-015 HEAD INTENT` contract requires the candidate to have current main as its single parent. Keep incremental repair commits during work; prepare a reviewed final candidate satisfying that ancestry contract without resetting another worktree or rewriting retained evidence.
3. Preserve BMAD 6.10.0 and its entire dependency/resource closure, pnpm 11.28.2, React/RN/safe-area/RNTL and all other deliberate holds. This is test remediation: no dependency or lockfile migration is needed. The reviewed pnpm-lock.yaml SHA256 is `896e6f99c2e60d6f77b50692880f601dea51c8f6c89fcb0d5789f179f0d666cf`. Do not change the dependency receipt, OpenVEX or baseline hash pins to make tests pass. Any separately authorized dependency change still requires Project 017 governance and a release older than seven days.
4. Pick one open ID, inspect its original anchor and related IDs, make the smallest behavior-preserving correction, and run its owning wrapper in the Project 017 governed isolated validation environment. The commands below are repository-root commands for that environment, not instructions to run against the shared live checkout or to build an ad hoc container.
5. Record the fix commit, new path/line after moves, old-to-new scenario mapping, exact command and execution counts, and a short result. Mark an item `fixed awaiting review` only when its acceptance checks are evidenced. Only a fresh independent TEA review closes the review finding. Do not mark a related item closed automatically because the same file changed.
6. Keep assertions strict, preserve negative controls and all acceptance intent. Do not use skip/only, quarantine, test-discovery exclusions, changed criteria, review suppression, dependency upgrades or blanket retries as remediation. Preserve native responder/scroll and no-op negative proofs when converting ordinary interactions.
7. Serialize validation work. Keep bounded failure logs and durable final evidence; clean only exact task-created temporary resources after verification. The prior closeout records verified D and encrypted E backup copies of source and the TEA report; inspect freshness before any recovery copy. The new handoff itself is not claimed to be in those older snapshots.

## Suggested execution order

Fix H3 false-pass assertions first: **F004, F010, F011, F024**. Next fix H1 ordering and M6 completion: **F008, F013, F014, F016, F017, F018, F020, F022, F026, F027, F029, F082**. Then address M5 interactions, M3 concern separation and M7 nesting. Finish M4 grouping and H5 splitting together by file, while recording each finding separately. The order is a proposed dependency-aware sequence, not a severity change; all 94 remain blockers under the retained review policy.

Same-file cards list their siblings. Fix behavior and async problems before moving their tests where practical. On a split, update every affected card's current location; original reviewed line numbers and hashes stay as immutable anchors. Existing describe headings listed in H5 cards are starting points, not a claim that each heading fits within the limit.

## Verification and final admission

Use only the repository's capped test wrappers. The per-card command selects the owning package or render lane; it is intentionally not an invented single-file switch. All render findings, including packages/ui-native, run through the mobile Jest configuration, whose roots include packages/ui-native/src. Node suites use their actual package name. Require positive tests and, for render work, positive Jest suite/test totals and Turbo task totals; explain test-count changes caused by a split or parameterization. Use `VERBOSE=1` with the same wrapper only if its failure digest lacks the cause.

For behavioral false-pass or ordering fixes, prove the specific incorrect result is detected using a bounded disposable negative control when appropriate; restore it before committing. For pure grouping/splitting, discovery and scenario/assertion parity are the meaningful verification, not artificial production mutations. Keep relevant lint/typecheck gates green.

After all repairs, freeze a new candidate and obtain a new immutable Project 017 plan and admission through **Updates - Admit PR691 source**, followed by **Updates - Validate PR691 source**. The `revalidate-015` exception is restricted to the original TEA admission-identity failure; it is not a retry route for this quality rejection. Preserve the failed job and obtain fresh exact-source devcontainer qualification, the full required executable/security/age checks and independent TEA approval through the governed flow. Admission alone grants no landing or deployment approval. No historical receipt transfers to the changed tree. Device E2E, native assistive technology, spoken output and representative ARM evidence remain separate, unclaimed obligations.

## Progress ledger

Change a card's status and record evidence there. Suggested states: `open`, `in progress`, `fixed awaiting review`, `closed by fresh TEA review`. All entries below start open.

| ID | Severity | Rule | Original source location | Status |
| --- | --- | --- | --- | --- |

| [F001](#f001) | High | H5 | `apps/mobile/app/(tabs)/catalog.render.test.tsx:1` | Fixed awaiting review |
| [F002](#f002) | High | H5 | `apps/mobile/app/(tabs)/palate.render.test.tsx:1` | Fixed awaiting review |
| [F003](#f003) | High | H5 | `apps/mobile/app/entry/[id].render.test.tsx:1` | Fixed awaiting review |
| [F004](#f004) | High | H3 | `apps/mobile/app/entry/[id].render.test.tsx:112` | Fixed awaiting review |
| [F005](#f005) | High | H5 | `apps/mobile/app/entry/[id]/edit.render.test.tsx:1` | Fixed awaiting review |
| [F006](#f006) | High | H5 | `apps/mobile/app/entry/[id]/share.render.test.tsx:1` | Fixed awaiting review |
| [F007](#f007) | High | H5 | `apps/mobile/app/settings.render.test.tsx:1` | Fixed awaiting review |
| [F008](#f008) | High | H1 | `apps/mobile/src/data/auto-snapshot-sqlite.atdd.test.ts:314` | Fixed awaiting review |
| [F009](#f009) | High | H5 | `apps/mobile/src/data/catalog-read.atdd.test.ts:1` | Fixed awaiting review |
| [F010](#f010) | High | H3 | `apps/mobile/src/data/catalog-read.atdd.test.ts:633` | Fixed awaiting review |
| [F011](#f011) | High | H3 | `apps/mobile/src/navigation/wiring-taxonomy-gate.test.ts:87` | Fixed awaiting review |
| [F012](#f012) | High | H5 | `apps/mobile/src/services/backup/auto-snapshot.test.ts:1` | Fixed awaiting review |
| [F013](#f013) | High | H1 | `apps/mobile/src/services/backup/auto-snapshot.test.ts:392` | Fixed awaiting review |
| [F014](#f014) | High | H1 | `apps/mobile/src/services/backup/change-folder-sqlite.test.ts:191` | Fixed awaiting review |
| [F015](#f015) | High | H5 | `apps/mobile/src/services/backup/change-folder.test.ts:1` | Fixed awaiting review |
| [F016](#f016) | High | H1 | `apps/mobile/src/services/backup/change-folder.test.ts:304` | Fixed awaiting review |
| [F017](#f017) | High | H1 | `apps/mobile/src/services/backup/export-sqlite.test.ts:309` | Fixed awaiting review |
| [F018](#f018) | High | H1 | `apps/mobile/src/services/backup/queue.test.ts:294` | Fixed awaiting review |
| [F019](#f019) | High | H5 | `apps/mobile/src/services/backup/restore-flow.test.ts:1` | Fixed awaiting review |
| [F020](#f020) | High | H1 | `apps/mobile/src/services/backup/restore-flow.test.ts:619` | Fixed awaiting review |
| [F021](#f021) | High | H5 | `apps/mobile/src/services/backup/restore-sqlite.test.ts:1` | Fixed awaiting review |
| [F022](#f022) | High | H1 | `apps/mobile/src/services/backup/restore-sqlite.test.ts:538` | Fixed awaiting review |
| [F023](#f023) | High | H5 | `apps/mobile/src/strings/content.test.ts:1` | Fixed awaiting review |
| [F024](#f024) | High | H3 | `packages/domain/src/palate.test.ts:185` | Fixed awaiting review |
| [F025](#f025) | High | H5 | `packages/domain/src/share-payload.test.ts:1` | Fixed awaiting review |
| [F026](#f026) | High | H1 | `packages/ui-native/src/components/cta-button.render.test.tsx:198` | Fixed awaiting review |
| [F027](#f027) | High | H1 | `packages/ui-native/src/components/verdict-selector.render.test.tsx:176` | Fixed awaiting review |
| [F028](#f028) | High | H5 | `packages/validation/src/taxonomy.test.ts:1` | Fixed awaiting review |
| [F029](#f029) | High | H1 | `scripts/tests/test-t3-manager.sh:86` | Fixed awaiting review |
| [F030](#f030) | Medium | M5 | `apps/mobile/app/(tabs)/_layout.render.test.tsx:105` | Fixed awaiting review |
| [F031](#f031) | Medium | M5 | `apps/mobile/app/(tabs)/catalog.render.test.tsx:229` | Fixed awaiting review |
| [F032](#f032) | Medium | M5 | `apps/mobile/app/(tabs)/palate.render.test.tsx:567` | Fixed awaiting review |
| [F033](#f033) | Medium | M5 | `apps/mobile/app/_layout.render.test.tsx:129` | Fixed awaiting review |
| [F034](#f034) | Medium | M5 | `apps/mobile/app/_layout.taxonomy-journey.render.test.tsx:143` | Fixed awaiting review |
| [F035](#f035) | Medium | M5 | `apps/mobile/app/entry/[id].render.test.tsx:925` | Fixed awaiting review |
| [F036](#f036) | Medium | M5 | `apps/mobile/app/entry/[id]/edit.render.test.tsx:651` | Fixed awaiting review |
| [F037](#f037) | Medium | M5 | `apps/mobile/app/entry/[id]/real-save-wiring.render.test.tsx:151` | Fixed awaiting review |
| [F038](#f038) | Medium | M5 | `apps/mobile/app/entry/[id]/share.render.test.tsx:484` | Fixed awaiting review |
| [F039](#f039) | Medium | M5 | `apps/mobile/app/log/distillery-picker.render.test.tsx:145` | Fixed awaiting review |
| [F040](#f040) | Medium | M5 | `apps/mobile/app/log/draft-continuity-exit.render.test.tsx:81` | Fixed awaiting review |
| [F041](#f041) | Medium | M5 | `apps/mobile/app/log/draft-continuity-relaunch.render.test.tsx:231` | Fixed awaiting review |
| [F042](#f042) | Medium | M5 | `apps/mobile/app/log/draft-continuity.render.test.tsx:265` | Fixed awaiting review |
| [F043](#f043) | Medium | M5 | `apps/mobile/app/log/expression-autocomplete.render.test.tsx:113` | Fixed awaiting review |
| [F044](#f044) | Medium | M5 | `apps/mobile/app/log/intensity-sliders.render.test.tsx:139` | Fixed awaiting review |
| [F045](#f045) | Medium | M5 | `apps/mobile/app/log/real-save-wiring.render.test.tsx:118` | Fixed awaiting review |
| [F046](#f046) | Medium | M5 | `apps/mobile/app/log/verdict-save.render.test.tsx:172` | Fixed awaiting review |
| [F047](#f047) | Medium | M5 | `apps/mobile/app/settings.render.test.tsx:468` | Fixed awaiting review |
| [F048](#f048) | Medium | M3 | `apps/mobile/app/settings.render.test.tsx:3478` | Fixed awaiting review |
| [F049](#f049) | Medium | M4 | `apps/mobile/src/assets/data/taxonomy-artifacts.test.ts:147` | Fixed awaiting review |
| [F050](#f050) | Medium | M4 | `apps/mobile/src/data/connection-open.test.ts:66` | Fixed awaiting review |
| [F051](#f051) | Medium | M4 | `apps/mobile/src/data/debounce-timing.test.ts:75` | Fixed awaiting review |
| [F052](#f052) | Medium | M4 | `apps/mobile/src/data/debounce.test.ts:41` | Fixed awaiting review |
| [F053](#f053) | Medium | M4 | `apps/mobile/src/data/draft-read.test.ts:46` | Fixed awaiting review |
| [F054](#f054) | Medium | M4 | `apps/mobile/src/data/draft-runtime.test.ts:60` | Fixed awaiting review |
| [F055](#f055) | Medium | M4 | `apps/mobile/src/data/draft-singleton.test.ts:19` | Fixed awaiting review |
| [F056](#f056) | Medium | M5 | `apps/mobile/src/data/init-failure-boundary.render.test.tsx:88` | Fixed awaiting review |
| [F057](#f057) | Medium | M4 | `apps/mobile/src/data/key-lifecycle-wiring.test.ts:78` | Fixed awaiting review |
| [F058](#f058) | Medium | M4 | `apps/mobile/src/data/key-lifecycle.test.ts:27` | Fixed awaiting review |
| [F059](#f059) | Medium | M4 | `apps/mobile/src/data/meta-errors.test.ts:44` | Fixed awaiting review |
| [F060](#f060) | Medium | M4 | `apps/mobile/src/data/meta.test.ts:40` | Fixed awaiting review |
| [F061](#f061) | Medium | M4 | `apps/mobile/src/data/migrations-bookkeeping.test.ts:21` | Fixed awaiting review |
| [F062](#f062) | Medium | M4 | `apps/mobile/src/data/migrations-rollback.test.ts:61` | Fixed awaiting review |
| [F063](#f063) | Medium | M4 | `apps/mobile/src/data/palate-evidence.test.ts:175` | Fixed awaiting review |
| [F064](#f064) | Medium | M4 | `apps/mobile/src/data/pragma-key.test.ts:18` | Fixed awaiting review |
| [F065](#f065) | Medium | M4 | `apps/mobile/src/data/schema.test.ts:18` | Fixed awaiting review |
| [F066](#f066) | Medium | M7 | `apps/mobile/src/data/share-payload-wiring.test.ts:284` | Fixed awaiting review |
| [F067](#f067) | Medium | M4 | `apps/mobile/src/data/taxonomy-loader.test.ts:96` | Fixed awaiting review |
| [F068](#f068) | Medium | M4 | `apps/mobile/src/data/wiring-config.test.ts:29` | Fixed awaiting review |
| [F069](#f069) | Medium | M4 | `apps/mobile/src/data/wiring-docs.test.ts:25` | Fixed awaiting review |
| [F070](#f070) | Medium | M4 | `apps/mobile/src/data/wiring-pins-edge.test.ts:20` | Fixed awaiting review |
| [F071](#f071) | Medium | M4 | `apps/mobile/src/data/writer-seam-hardening.test.ts:19` | Fixed awaiting review |
| [F072](#f072) | Medium | M4 | `apps/mobile/src/navigation/boot-taxonomy-extension.test.ts:144` | Fixed awaiting review |
| [F073](#f073) | Medium | M4 | `apps/mobile/src/navigation/boot.test.ts:85` | Fixed awaiting review |
| [F074](#f074) | Medium | M4 | `apps/mobile/src/navigation/first-open.test.ts:28` | Fixed awaiting review |
| [F075](#f075) | Medium | M4 | `apps/mobile/src/navigation/launch-decision.test.ts:22` | Fixed awaiting review |
| [F076](#f076) | Medium | M4 | `apps/mobile/src/navigation/scroll-registry.test.ts:37` | Fixed awaiting review |
| [F077](#f077) | Medium | M4 | `apps/mobile/src/navigation/wiring-chrome.test.ts:55` | Fixed awaiting review |
| [F078](#f078) | Medium | M4 | `apps/mobile/src/navigation/wiring-config.test.ts:37` | Fixed awaiting review |
| [F079](#f079) | Medium | M4 | `apps/mobile/src/navigation/wiring-consumers.test.ts:41` | Fixed awaiting review |
| [F080](#f080) | Medium | M4 | `apps/mobile/src/navigation/wiring-docs.test.ts:29` | Fixed awaiting review |
| [F081](#f081) | Medium | M4 | `apps/mobile/src/navigation/wiring-strings.test.ts:55` | Fixed awaiting review |
| [F082](#f082) | Medium | M6 | `apps/mobile/src/services/backup/auto-snapshot.test.ts:814` | Fixed awaiting review |
| [F083](#f083) | Medium | M4 | `apps/mobile/src/strings/content.test.ts:17` | Fixed awaiting review |
| [F084](#f084) | Medium | M4 | `apps/mobile/src/strings/voice.test.ts:41` | Fixed awaiting review |
| [F085](#f085) | Medium | M4 | `packages/design-tokens/src/tokens.test.ts:80` | Fixed awaiting review |
| [F086](#f086) | Medium | M4 | `packages/domain/src/errors.test.ts:102` | Fixed awaiting review |
| [F087](#f087) | Medium | M4 | `packages/test-utils/src/catalog-fixture.test.ts:43` | Fixed awaiting review |
| [F088](#f088) | Medium | M4 | `packages/test-utils/src/perf-scaffold.test.ts:59` | Fixed awaiting review |
| [F089](#f089) | Medium | M5 | `packages/ui-native/src/components/bottom-bar.render.test.tsx:82` | Fixed awaiting review |
| [F090](#f090) | Medium | M5 | `packages/ui-native/src/components/cta-button.render.test.tsx:74` | Fixed awaiting review |
| [F091](#f091) | Medium | M5 | `packages/ui-native/src/components/quiet-error.render.test.tsx:83` | Fixed awaiting review |
| [F092](#f092) | Medium | M5 | `packages/ui-native/src/components/verdict-selector.render.test.tsx:79` | Fixed awaiting review |
| [F093](#f093) | Medium | M4 | `packages/validation/src/retirement-helpers.test.ts:43` | Fixed awaiting review |
| [F094](#f094) | Medium | M4 | `packages/validation/src/taxonomy.test.ts:212` | Fixed awaiting review |

## Individual remediation cards

### F001

**Split the oversized test file**

**Status:** Fixed awaiting review. **Severity:** High. **Rule:** H5 (oversize-test-file).

**Reviewed location:** [apps/mobile/app/(tabs)/catalog.render.test.tsx:1](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/app/(tabs)/catalog.render.test.tsx:1>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** [F031](#f031).

**Issue:** The file contains 2202 lines, exceeding the installed 1000-line limit.

**Required correction:** Split this file at coherent existing story/behavior boundaries. Extract reusable setup/builders into a non-test helper only when needed; keep assertions in named tests. Preserve mock evaluation order and filesystem-relative paths in each resulting file.

**Scope:** 2202 reviewed lines. Existing suite boundaries to consider:

- Line 148: `describe("Story 4.1 populated Catalog acceptance (active RED)", () => {`
- Line 407: `describe("Story 4.2 Catalog live search acceptance (active RED)", () => {`
- Line 620: `describe("Story 4.3 Catalog verdict filter acceptance (active RED)", () => {`
- Line 1140: `describe("Story 4.4 query-state continuity & catalog states acceptance", () => {`
- Line 1877: `describe("Story 5.4 claim-landing consumption & continuity (ATDD RED scaffold)", () => {`

**Acceptance checks:**

- [x] Every resulting test file is at most 1000 physical lines; do not meet the limit by minifying, dropping acceptance comments/assertions, or excluding files from discovery.
- [x] Map every original test/story ID to its new file. All original scenarios and assertions still execute, with no skip/only and no zero-work success.
- [x] New render files retain *.render.test.tsx or *.render.test.ts discovery; shared helpers do not register duplicate tests. Verify per-file mock, timer and hook isolation after splitting.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --render --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: the 2271-line file split along its EXISTING story-describe boundaries — `apps/mobile/app/(tabs)/catalog.render.test.tsx` keeps the 4.1 populated/4.2 search/4.3 filter describes (25 arms); NEW `catalog-states.render.test.tsx` takes the 4.4 query-state continuity + FR-17 states describe and the 5.4 claim-landing describe (20 arms). DISCOVERY (lane glob): the render lane's testMatch `**/*.render.test.{ts,tsx}` requires the `.render.test.tsx` SUFFIX — the first sibling attempt (`catalog.render.states.test.tsx`) was not discovered by jest and was renamed `catalog-states.render.test.tsx` (verified through jest --listTests), the house sibling-naming form for every render split. The harness (jest.mock hoist discipline, fixture rows, mock consts, helpers) rides per file as the VERBATIM twin header — no mock or import pruning, nothing hoisting-sensitive moved. Scenario/discovery mapping: the same 45 arms, whole describes, test names and assertions byte-preserved. Command: `pnpm exec jest catalog.render catalog-states.render` + `bash scripts/dev/test-unit.sh --render --filter=mobile` fresh `--force`. Counts/result: green — direct `Suites: 2, Tests: 45 passed`; lane `Test Suites: 38 passed, 38 total; Tests: 655 passed, 655 total` (+1 suite, zero test delta — the split is discovery-identical). Negative control: a `TEMP-F001-control` arm planted inside the moved 4.4 describe in the states file alone failed `expect(1).toBe(2)` (`Tests: 1 failed, 20 passed, 21 total` — the original file's 45 other arms stayed green in its own suite), removed and re-proved `20 passed, 20 total`. Biome: error-level clean; tsc: `--noEmit` clean. Independent TEA result: pending.

**Admission follow-up:** The 9416b80 source still exceeded the absolute 1000-physical-line H5 rule in resulting files. The isolated final-candidate correction is recorded in `docs/pr691-tea-final-split-evidence.json`, with exact per-test destination mapping and test-statement byte parity before formatting. Every resulting test file is now below 1000 physical lines after Biome formatting. Runtime validation and independent TEA approval remain pending; prior split-only green tests did not establish this criterion.

### F002

**Split the oversized test file**

**Status:** Fixed awaiting review. **Severity:** High. **Rule:** H5 (oversize-test-file).

**Reviewed location:** [apps/mobile/app/(tabs)/palate.render.test.tsx:1](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/app/(tabs)/palate.render.test.tsx:1>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** [F032](#f032).

**Issue:** The file contains 2211 lines, exceeding the installed 1000-line limit.

**Required correction:** Split this file at coherent existing story/behavior boundaries. Extract reusable setup/builders into a non-test helper only when needed; keep assertions in named tests. Preserve mock evaluation order and filesystem-relative paths in each resulting file.

**Scope:** 2211 reviewed lines. Existing suite boundaries to consider:

- Line 143: `describe("S2-home route (tabs)/palate (unit-level)", () => {`
- Line 173: `describe("Story 5.1 palate recompute discipline (ATDD RED scaffold — the placeholder body recomputes nothing)", () => {`
- Line 328: `describe("Story 5.2 five data-driven states (ATDD RED scaffold)", () => {`
- Line 976: `describe("Story 5.3 evidence honesty & claim rows (ATDD RED scaffold)", () => {`
- Line 1319: `describe("Story 5.4 claim-to-catalog navigation (ATDD RED scaffold)", () => {`
- Line 1739: `describe("Story 5.5 one-time milestone suggestion (ATDD RED scaffold)", () => {`

**Acceptance checks:**

- [x] Every resulting test file is at most 1000 physical lines; do not meet the limit by minifying, dropping acceptance comments/assertions, or excluding files from discovery.
- [x] Map every original test/story ID to its new file. All original scenarios and assertions still execute, with no skip/only and no zero-work success.
- [x] New render files retain *.render.test.tsx or *.render.test.ts discovery; shared helpers do not register duplicate tests. Verify per-file mock, timer and hook isolation after splitting.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --render --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: the 2240-line file split along its EXISTING story-describe boundaries — `apps/mobile/app/(tabs)/palate.render.test.tsx` keeps the S2-home, 5.1 recompute, and 5.2 five-state describes (21 arms); NEW `palate-evidence.render.test.tsx` (the F001-discovered `.render.test.tsx`-suffix sibling form) takes the 5.3 evidence-honesty, 5.4 claim-to-catalog, and 5.5 milestone-suggestion describes (37 arms). The harness rides per file as the VERBATIM twin header (jest.mock hoisting discipline intact); the col-0 render-tree helpers the moved arms consume (`collectTexts`, the `TreeNode` interface + `flattenedStyleOf`/`nodeChildren`/`findTestNode`/`countRolesIn`/`groupIndexOf`/`pressabilityViolations`/`findOwnTextNode`) ride in the sibling VERBATIM, collected from the original inter-describe region. Scenario/discovery mapping: the same 58 arms, whole describes, names/assertions byte-preserved; zero test-count delta. Command: `pnpm exec jest palate.render palate-evidence.render` + `bash scripts/dev/test-unit.sh --render --filter=mobile` fresh `--force`. Counts/result: green — direct `Suites: 2, Tests: 58 passed`; lane `Test Suites: 39 passed, 39 total; Tests: 655 passed, 655 total` (+1 suite, zero test delta). Negative control: a `TEMP-F002-control` arm planted inside the moved 5.3 describe alone failed `expect(1).toBe(2)` (`Tests: 1 failed, 37 passed, 38 total`), removed and re-proved `37 passed, 37 total`. Biome: error-level clean; tsc: `--noEmit` clean. Independent TEA result: pending.

**Admission follow-up:** The 9416b80 source still exceeded the absolute 1000-physical-line H5 rule in resulting files. The isolated final-candidate correction is recorded in `docs/pr691-tea-final-split-evidence.json`, with exact per-test destination mapping and test-statement byte parity before formatting. Every resulting test file is now below 1000 physical lines after Biome formatting. Runtime validation and independent TEA approval remain pending; prior split-only green tests did not establish this criterion.

### F003

**Split the oversized test file**

**Status:** Fixed awaiting review. **Severity:** High. **Rule:** H5 (oversize-test-file).

**Reviewed location:** [apps/mobile/app/entry/\[id\].render.test.tsx:1](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/app/entry/[id].render.test.tsx:1>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** [F004](#f004), [F035](#f035).

**Issue:** The file contains 1439 lines, exceeding the installed 1000-line limit.

**Required correction:** Split this file at coherent existing story/behavior boundaries. Extract reusable setup/builders into a non-test helper only when needed; keep assertions in named tests. Preserve mock evaluation order and filesystem-relative paths in each resulting file.

**Scope:** 1439 reviewed lines. Existing suite boundaries to consider:

- Line 57: `describe("S7-doorway: entry/[id] single-doorway drill-in (unit-level)", () => {`
- Line 241: `describe("Story 4.5 entry detail complete fresh read view acceptance", () => {`
- Line 757: `describe("Story 4.6 detail actions & entry-missing handling acceptance", () => {`

**Acceptance checks:**

- [x] Every resulting test file is at most 1000 physical lines; do not meet the limit by minifying, dropping acceptance comments/assertions, or excluding files from discovery.
- [x] Map every original test/story ID to its new file. All original scenarios and assertions still execute, with no skip/only and no zero-work success.
- [x] New render files retain *.render.test.tsx or *.render.test.ts discovery; shared helpers do not register duplicate tests. Verify per-file mock, timer and hook isolation after splitting.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --render --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: the 1447-line file split along its EXISTING describe boundaries — `apps/mobile/app/entry/[id].render.test.tsx` keeps the S7 doorway + 4.5 fresh-read describes (13 arms); NEW `app/entry/entry-actions.render.test.tsx` (same route dir, the `.render.test.tsx`-suffix sibling form) takes the 4.6 detail-actions + entry-missing describe (14 arms). The harness rides per file as the VERBATIM twin header; the col-0 fixture/action consts + helpers the 4.6 arms consume (`LABEL_TASTED…LABEL_PRICE`, `LOGGED_LABEL`, `FIXT_ID_SECOND`, `NOTES_BODY`, `FULL_ROW`, `deferred`, `tableStrings`, `tableValues`, `textNodes`, the `ACTION_*` cells, `FIXT_ID_NEEDS_ENCODING`, `styleLayers`) carry into the sibling verbatim (collected with a brace-balanced scanner — no duplicate/overshoot captures, re-verified by the jest module parse). Scenario/discovery mapping: the same 27 arms, whole describes, zero test-count delta. Command: `pnpm exec jest "entry/\[id\].render" entry-actions.render` + `bash scripts/dev/test-unit.sh --render --filter=mobile` fresh `--force`. Counts/result: green — direct `Suites: 2, Tests: 27 passed`; lane `Test Suites: 40 passed, 40 total; Tests: 655 passed, 655 total` (+1 suite, zero test delta). Negative control: a `TEMP-F003-control` arm planted inside the moved 4.6 describe alone failed `expect(1).toBe(2)` (`Tests: 1 failed, 14 passed, 15 total`), removed and re-proved `14 passed, 14 total`. Biome: error-level clean; tsc: `--noEmit` clean. Independent TEA result: pending.

### F004

**Make the assertion unconditional and non-vacuous**

**Status:** Fixed awaiting review. **Severity:** High. **Rule:** H3 (conditional-assertion).

**Reviewed location:** [apps/mobile/app/entry/\[id\].render.test.tsx:112](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/app/entry/[id].render.test.tsx:112>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** [F003](#f003), [F035](#f035).

**Issue:** The no-route-id test only loops over recorded calls and checks that each second argument is defined. It performs no assertion when there are no calls and also accepts an erroneous call with a fabricated/default id.

**Required correction:** Replace the loop over mockRead.mock.calls with an unconditional zero-call assertion after the absent-route render has settled. Keep the missing-id route fixture and the normal valid-id read cases.

**Nearest preceding test declaration:** line 106: `test("no route params ⇒ no seam call with an id (the doorway is id-driven — vacuous ids never reach the store)", () => {`. This is a navigation anchor; inspect lexical scope before editing.

**Original source excerpt:**

```typescript
110: 			__control.focus("root");
111: 		});
112: 		for (const call of mockRead.mock.calls) {
113: 			expect(call[1]).not.toBeUndefined();
114: 		}
115: 	});
116: 
117: 	// EC-5 (step-7 finding, the spec's "on mount/focus re-reads" pin; AD-13
```

**Acceptance checks:**

- [x] The absent-id case asserts expect(mockRead).not.toHaveBeenCalled().
- [x] A deliberate fabricated/default-id read makes this test fail; a true zero-read result passes. Keep the normal route-read assertions intact.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --render --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`, remediation worktree `/workspace/.worktrees/pr691-tea-remediation-20261011`). New location: `apps/mobile/app/entry/[id].render.test.tsx` (absent-route test, now async; unconditional `expect(mockRead).not.toHaveBeenCalled()` after three microtask flushes replacing the per-call loop). Scenario/discovery mapping: same test, same fixture `setParams({})`, same describe; the vacuous `for (const call of mockRead.mock.calls) expect(call[1]).not.toBeUndefined()` loop replaced by the zero-call assertion; normal valid-id read cases untouched. Command: `bash scripts/dev/test-unit.sh --render --filter=mobile`. Counts/result: green — `Test Suites: 37 passed, 37 total; Tests: 653 passed, 653 total` (fresh uncached run, 25.791 s; restored-state replay cached with identical totals). Negative control: a disposable fabricated/default-id read planted before the assertion failed the run (`1 failed, 652 passed, 653 total`, failure at the `not.toHaveBeenCalled()` assertion in this test) and was removed before committing. Biome: no new findings vs the pristine file (22 pre-existing warnings unchanged). Independent TEA result: pending.

### F005

**Split the oversized test file**

**Status:** Fixed awaiting review. **Severity:** High. **Rule:** H5 (oversize-test-file).

**Reviewed location:** [apps/mobile/app/entry/\[id\]/edit.render.test.tsx:1](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/app/entry/[id]/edit.render.test.tsx:1>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** [F036](#f036).

**Issue:** The file contains 2234 lines, exceeding the installed 1000-line limit.

**Required correction:** Split this file at coherent existing story/behavior boundaries. Extract reusable setup/builders into a non-test helper only when needed; keep assertions in named tests. Preserve mock evaluation order and filesystem-relative paths in each resulting file.

**Scope:** 2234 reviewed lines. Existing suite boundaries to consider:

- Line 111: `describe("C05 stub destination: /entry/[id]/edit (unit-level)", () => {`
- Line 479: `describe("Story 4.7 edit entry: full editability & type re-key (unit-level RED scaffolds)", () => {`
- Line 1482: `describe("Story 4.8 edit save/cancel/failure/interruption semantics (unit-level RED scaffolds)", () => {`

**Acceptance checks:**

- [x] Every resulting test file is at most 1000 physical lines; do not meet the limit by minifying, dropping acceptance comments/assertions, or excluding files from discovery.
- [x] Map every original test/story ID to its new file. All original scenarios and assertions still execute, with no skip/only and no zero-work success.
- [x] New render files retain *.render.test.tsx or *.render.test.ts discovery; shared helpers do not register duplicate tests. Verify per-file mock, timer and hook isolation after splitting.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --render --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: the 2293-line file split along its EXISTING describe boundaries — `apps/mobile/app/entry/[id]/edit.render.test.tsx` keeps the C05 stub + 4.7 editability describes (25 arms); NEW `app/entry/[id]/edit-save.render.test.tsx` (same route dir, the `.render.test.tsx`-suffix sibling form) takes the 4.8 save/cancel/failure/interruption describe (25 arms). The harness rides per file as the VERBATIM twin header; the carried region is the original file's own INTER-DESCRIBE SPAN (both gap regions between the C05/4.7/4.8 describes — 294 + 154 lines) copied VERBATIM in original order: zero block surgery (the first per-def-block scanner mishandled line-spanning function signatures and was discarded in favor of the byte-verbatim gap carry). Scenario/discovery mapping: the same 50 arms, whole describes, zero test-count delta. Command: `pnpm exec jest edit.render edit-save.render` + `bash scripts/dev/test-unit.sh --render --filter=mobile` fresh `--force`. Counts/result: green — direct `Suites: 2, Tests: 50 passed`; lane `Test Suites: 41 passed, 41 total; Tests: 655 passed, 655 total` (+1 suite, zero test delta). Negative control: a `TEMP-F005-control` arm planted inside the moved 4.8 describe alone failed `expect(1).toBe(2)` (`Tests: 1 failed, 25 passed, 26 total`), removed and re-proved `25 passed, 25 total`. Biome: error-level clean; tsc: `--noEmit` clean. Independent TEA result: pending.

**Admission follow-up:** The 9416b80 source still exceeded the absolute 1000-physical-line H5 rule in resulting files. The isolated final-candidate correction is recorded in `docs/pr691-tea-final-split-evidence.json`, with exact per-test destination mapping and test-statement byte parity before formatting. Every resulting test file is now below 1000 physical lines after Biome formatting. Runtime validation and independent TEA approval remain pending; prior split-only green tests did not establish this criterion.

### F006

**Split the oversized test file**

**Status:** Fixed awaiting review. **Severity:** High. **Rule:** H5 (oversize-test-file).

**Reviewed location:** [apps/mobile/app/entry/\[id\]/share.render.test.tsx:1](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/app/entry/[id]/share.render.test.tsx:1>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** [F038](#f038).

**Issue:** The file contains 3634 lines, exceeding the installed 1000-line limit.

**Required correction:** Split this file at coherent existing story/behavior boundaries. Extract reusable setup/builders into a non-test helper only when needed; keep assertions in named tests. Preserve mock evaluation order and filesystem-relative paths in each resulting file.

**Scope:** 3634 reviewed lines. Existing suite boundaries to consider:

- Line 117: `describe("C05 destination: /entry/[id]/share (unit-level) — 6.1 RPIN-1 re-pin", () => {`
- Line 328: `describe("Story 6.1 share: entry point, read-only, zero telemetry (6.1-COMP-001)", () => {`
- Line 530: `describe("Story 6.1 share: body render matrix (6.1-COMP-002)", () => {`
- Line 1054: `describe("share: sparse-name note, edit return, vocabulary parity (6.2-COMP-001 red scaffold)", () => {`
- Line 1636: `describe("share: preview byte-identity, session-local edit, whitespace revert (6.3-COMP-001/002/003 red scaffold)", () => {`
- Line 2707: `describe("share: send mechanics — sheet-only path (6.4-COMP-001 + 6.4-COMP-004 C04-1 red scaffold)", () => {`
- Line 2848: `describe("share: dismissal is not an error (6.4-COMP-002 + 6.4-COMP-001 C01-5 red scaffold)", () => {`
- Line 3089: `describe("share: compose-failure arm + funnel re-partition (6.4-COMP-003 red scaffold)", () => {`
- Line 3256: `describe("share: send control state + completed-send outcome (6.4-COMP-001 C01-2/C01-4 DEV arms)", () => {`
- Line 3362: `describe("share: negative inventory (6.4-COMP-004 C04-2…C04-4 DEV arms)", () => {`
- Line 3456: `describe("share: resolver-closure identity + teeth (carried advisory a; 6.4 R01 DEV arms)", () => {`
- Line 3596: `describe("share: carried guard dispositions (advisory b DEV arms)", () => {`

**Acceptance checks:**

- [x] Every resulting test file is at most 1000 physical lines; do not meet the limit by minifying, dropping acceptance comments/assertions, or excluding files from discovery.
- [x] Map every original test/story ID to its new file. All original scenarios and assertions still execute, with no skip/only and no zero-work success.
- [x] New render files retain *.render.test.tsx or *.render.test.ts discovery; shared helpers do not register duplicate tests. Verify per-file mock, timer and hook isolation after splitting.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --render --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: the 3698-line file (12 describes) split via a BABEL-PARSER-exact duplicate-then-trim — `apps/mobile/app/entry/[id]/share.render.test.tsx` keeps the C05 destination + the two 6.1 entry/matrix describes (18 arms); NEW `app/entry/[id]/share-send.render.test.tsx` (the `.render.test.tsx`-suffix sibling form) takes the nine 6.2/6.3/6.4 + advisory describes (57 arms). BOTH files keep ALL module-scope code of the original VERBATIM — the harness header, every `jest.mock` registration INCLUDING the mid-file `@forgetfuldrinker/domain` factory, and every inter-describe col-0 def (`row61`, `user()`, fixtures, doubles) — with only the describes partitioned whole; this structure was reached after the string-blind hand-scanners mis-split mid-file mock factories and a describe-end census was proven wrong three ways (all RED under jest's own parser, no masked state). SANCTIONED RE-PIN: the 6.4-COMP-004 C04-2 directory-inventory census gains `share-send.render.test.tsx` — a TEST sibling whose existence IS the split (share.tsx remains the only share route; the comment in-file names the F006 re-pin; recorded here as the one assertion intentionally changed by this fix). Scenario/discovery mapping: the same 75 arms, whole describes, zero test-count delta. Command: `pnpm exec jest --testPathPattern share` + `bash scripts/dev/test-unit.sh --render --filter=mobile` fresh `--force`. Counts/result: green — direct `Suites: 2, Tests: 75 passed`; lane `Test Suites: 42 passed, 42 total; Tests: 655 passed, 655 total` (+1 suite, zero test delta). Negative control: a `TEMP-F006-control` arm planted inside the moved 6.2 describe alone failed `expect(1).toBe(2)` (`Tests: 1 failed, 57 passed, 58 total`), removed and re-proved `57 passed, 57 total`. Biome: error-level clean; tsc: `--noEmit` clean. Independent TEA result: pending.

**Admission follow-up:** The 9416b80 source still exceeded the absolute 1000-physical-line H5 rule in resulting files. The isolated final-candidate correction is recorded in `docs/pr691-tea-final-split-evidence.json`, with exact per-test destination mapping and test-statement byte parity before formatting. Every resulting test file is now below 1000 physical lines after Biome formatting. Runtime validation and independent TEA approval remain pending; prior split-only green tests did not establish this criterion.

### F007

**Split the oversized test file**

**Status:** Fixed awaiting review. **Severity:** High. **Rule:** H5 (oversize-test-file).

**Reviewed location:** [apps/mobile/app/settings.render.test.tsx:1](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/app/settings.render.test.tsx:1>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** [F047](#f047), [F048](#f048).

**Issue:** The file contains 3777 lines, exceeding the installed 1000-line limit.

**Required correction:** Split this file at coherent existing story/behavior boundaries. Extract reusable setup/builders into a non-test helper only when needed; keep assertions in named tests. Preserve mock evaluation order and filesystem-relative paths in each resulting file.

**Scope:** 3777 reviewed lines. Existing suite boundaries to consider:

- Line 48: `describe("S2-drillin chrome: settings (unit-level)", () => {`
- Line 437: `describe("settings: backup setup State A→B (7.1-COMP-001 ATDD RED scaffold)", () => {`
- Line 786: `describe("settings: persisted-reference honesty (7.1-COMP-002 ATDD RED scaffold)", () => {`
- Line 943: `describe("settings: change-folder control matrix (7.3-COMP-001 ATDD RED scaffold)", () => {`
- Line 1249: `describe("settings: export control matrix (7.4-COMP-001 ATDD RED scaffold)", () => {`
- Line 1569: `describe("settings: restore matrix (7.5-COMP-001 ATDD RED scaffold)", () => {`
- Line 2664: `describe("settings: exhaustive FR-49 assembly (7.6-COMP-001 ATDD RED scaffold)", () => {`

**Acceptance checks:**

- [x] Every resulting test file is at most 1000 physical lines; do not meet the limit by minifying, dropping acceptance comments/assertions, or excluding files from discovery.
- [x] Map every original test/story ID to its new file. All original scenarios and assertions still execute, with no skip/only and no zero-work success.
- [x] New render files retain *.render.test.tsx or *.render.test.ts discovery; shared helpers do not register duplicate tests. Verify per-file mock, timer and hook isolation after splitting.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --render --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: the 3815-line file (7 describes) split via the BABEL-PARSER-exact duplicate-then-trim (the F006-proven method) — `apps/mobile/app/settings.render.test.tsx` keeps the S2 chrome + the two 7.1 setup/honesty describes (15 arms); NEW `app/settings-matrices.render.test.tsx` (the `.render.test.tsx`-suffix sibling form) takes the 7.3 change-folder / 7.4 export / 7.5 restore / 7.6 FR-49-assembly matrix describes (65 arms). BOTH files keep ALL module-scope code of the original VERBATIM (harness header, mocks, inter-describe col-0 defs incl. shared labeled helpers) with only the describes partitioned whole; all seven span endpoints validated `describe(`/`});` before writing (zero masked split errors). Scenario/discovery mapping: the same 80 arms, whole describes, zero test-count delta. Command: `pnpm exec jest --testPathPattern settings.*render` + `bash scripts/dev/test-unit.sh --render --filter=mobile` fresh `--force`. Counts/result: green — direct `Suites: 2, Tests: 80 passed`; lane `Test Suites: 43 passed, 43 total; Tests: 655 passed, 655 total` (+1 suite, zero test delta). Negative control: a `TEMP-F007-control` arm planted inside the moved 7.3 describe alone failed `expect(1).toBe(2)` (`Tests: 1 failed, 65 passed, 66 total`), removed and re-proved `65 passed, 65 total`. Biome: error-level clean; tsc: `--noEmit` clean. Independent TEA result: pending.

**Admission follow-up:** The 9416b80 source still exceeded the absolute 1000-physical-line H5 rule in resulting files. The isolated final-candidate correction is recorded in `docs/pr691-tea-final-split-evidence.json`, with exact per-test destination mapping and test-statement byte parity before formatting. Every resulting test file is now below 1000 physical lines after Biome formatting. Runtime validation and independent TEA approval remain pending; prior split-only green tests did not establish this criterion.

### F008

**Replace timer-based ordering**

**Status:** Fixed awaiting review. **Severity:** High. **Rule:** H1 (hard-wait).

**Reviewed location:** [apps/mobile/src/data/auto-snapshot-sqlite.atdd.test.ts:314](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/src/data/auto-snapshot-sqlite.atdd.test.ts:314>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** None.

**Issue:** A bare timeout is used to assume background work reached a stage or settled. Under load the assertion can observe an earlier stage.

**Required correction:** Replace every cited bare settling timeout with an explicit deferred signal at the port/read/write/commit boundary the next assertion depends on. Hold the intended in-flight work deliberately, assert the intermediate state, release it and await the actual operation/follow-up completion before cleanup.


**Original source excerpt:**

```typescript
312: 			// wall-time settle keeps the same intent — every in-flight chain
313: 			// has settled — without racing the I/O clock.
314: 			await new Promise((resolve) => setTimeout(resolve, 250));
315: 		},
316: 		setClock: (iso: string) => {
317: 			clockIso = iso;
318: 		},
319: 		seedEligibility: async () => {
```

**Acceptance checks:**

- [x] Each cited ordering assumption is replaced by a named observable stage/completion signal; longer sleeps, repeated flush loops or blanket retries do not close this item.
- [x] Preserve the original FIFO/coalescing/rollback or concurrency scenario and its intermediate-state assertions. The signal must originate from the tested path, not an unrelated timer.
- [x] All gates release in finally, all owned promises settle before resource removal, and the owning wrapper passes with positive executed tests.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/src/data/auto-snapshot-sqlite.atdd.test.ts` — the cited wall-time `settle()` (`setTimeout(resolve, 250)` at the reviewed L314) is DELETED (zero `setTimeout` in the file) and every settle site is re-pointed at a harness boundary-latch kit over OBSERVED seams: `settled()` = hook tap (`hooksFired()`) → `untilEnqueueCount(hooksFired())` (every fired save hook reached the OBSERVED process-level writer core) → `untilCoreSettled()` (every accepted request's promise settled, coalesced callers included) → `queueIdle()` (the OBSERVED store FIFO holds no active job); hold-gated mid-window sites await finer absolute-count latches at the real-row seams — `untilReadsLogged(n)`, `untilWriteAttempts(n)`, `untilInserts(n)` — so the next assertion samples a named stage, never elapsed time. Scenario/discovery mapping: all six I01 arms in the same `Story 7.2 automatic snapshot over real migrated SQLite (7.2-I01)` describe; all R2/evenvelope assertions byte-identical. Command: `bash scripts/dev/test-unit.sh --filter=mobile`. Counts/result: green — `Spec Tests: 699 total, 699 passed, 0 failed` (fresh uncached runs; re-proven green after the typecheck follow-up); direct file run `tests 6; pass 6; fail 0`. Negative control (re-proven at ledger-restoration time with exact observed strings): a disposable `auto-snapshot.ts` plant bypassing the FIFO serialization for the run-time read (the arm's exact R2 interleave regression) failed exactly the I01-6 proving arm at `AssertionError: deepStrictEqual actual: [ 1, 2 ] expected: [ 1, 1 ]` — the run-time read log gained a mid-open-window entry, the phantom-read window the boundary exists to prevent (`tests 6; pass 5; fail 1` direct); restored byte-identical (empty diff vs HEAD) and the file re-proved `pass 6; fail 0`. Typecheck follow-up (commit `a83a7cc`, surfaced via turbo `typecheck` AC5 during the F029 integration run): the harness's `SnapshotWriteRequest` import corrected to its owner `atomicity.ts`, no behavior or boundary changed. Biome: error-level clean. Independent TEA result: pending.

### F009

**Split the oversized test file**

**Status:** Fixed awaiting review. **Severity:** High. **Rule:** H5 (oversize-test-file).

**Reviewed location:** [apps/mobile/src/data/catalog-read.atdd.test.ts:1](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/src/data/catalog-read.atdd.test.ts:1>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** [F010](#f010).

**Issue:** The file contains 1010 lines, exceeding the installed 1000-line limit.

**Required correction:** Split this file at coherent existing story/behavior boundaries. Extract reusable setup/builders into a non-test helper only when needed; keep assertions in named tests. Preserve mock evaluation order and filesystem-relative paths in each resulting file.

**Scope:** 1010 reviewed lines. Existing suite boundaries to consider:

- Line 70: `describe("Story 4.1 Catalog data acceptance (active RED)", () => {`
- Line 531: `describe("Story 4.2 Catalog search data acceptance (active RED)", () => {`
- Line 728: `describe("Story 4.3 Catalog verdict filter data acceptance", () => {`
- Line 890: `describe("Story 4.4 catalog states + continuity data acceptance", () => {`

**Acceptance checks:**

- [x] Every resulting test file is at most 1000 physical lines; do not meet the limit by minifying, dropping acceptance comments/assertions, or excluding files from discovery.
- [x] Map every original test/story ID to its new file. All original scenarios and assertions still execute, with no skip/only and no zero-work success.
- [x] New render files retain *.render.test.tsx or *.render.test.ts discovery; shared helpers do not register duplicate tests. Verify per-file mock, timer and hook isolation after splitting.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: the 1021-line file split along its EXISTING story-describe boundaries — `apps/mobile/src/data/catalog-read.atdd.test.ts` keeps the 4.1/4.2 read-acceptance describes; NEW `apps/mobile/src/data/catalog-read.atdd.filter-states.test.ts` takes the 4.3 verdict-filter + 4.4 states/continuity describes; the shared `rawRow`/`projectionOptions` fixtures extract verbatim to new non-test `catalog-read-atdd-harness.ts` (never lane-discovered). ENGINEERING DISCOVERY (the repo's own `static-corpus.test.ts` expo-resolution gate): the shared `loadCatalogModule` helper's COMPUTED dynamic-import specifier (`import(modulePath)`) is RED BY CONSTRUCTION in a non-test corpus module — first full-lane run failed with the named violation `catalog-read-atdd-harness.ts: COMPUTED dynamicImport specifier (Identifier)`. Resolution preserving the ledger: `loadCatalogModule` rides VERBATIM inside EACH test file (test-file-local, exactly as pre-split; zero ledger edits, zero new resolution sites) and the harness exports only the pure fixture data + the `CatalogModule` type. Scenario/discovery mapping: the same 17 arms (no renumbering; 4 describes → 2+2 files, suites 4). Command: direct `node --test` both files + `bash scripts/dev/test-unit.sh --filter=mobile` fresh `--force`. Counts/result: green — direct `tests 17, suites 4, pass 17, fail 0`; lane `Spec Tests: 699 total, 699 passed, 0 failed` (the static-corpus gate now green in the same run that first caught the computed-import site). Negative control: a `TEMP-F009-control` arm planted inside the moved 4.3 describe failed `assert.equal(1, 2)` alone (`tests 18, pass 17, fail 1` — only the planted arm), proving the split files arm/run independently; removed and both files re-proved `pass 17, fail 0` byte-identical via `git diff` review. Biome: error-level clean; tsc: `--noEmit` clean. Independent TEA result: pending.

### F010

**Make the assertion unconditional and non-vacuous**

**Status:** Fixed awaiting review. **Severity:** High. **Rule:** H3 (conditional-assertion).

**Reviewed location:** [apps/mobile/src/data/catalog-read.atdd.test.ts:633](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/src/data/catalog-read.atdd.test.ts:633>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** [F009](#f009).

**Issue:** Assertions for adapted fixture defaults iterate the adapter's returned array without asserting its count. An adapter returning [] skips every widened-field assertion for a four-row input.

**Required correction:** Assert that all four supplied rows are returned, preferably their ordered identity/projection as well, before checking the optional notes and flavor_tags fields.

**Nearest preceding test declaration:** line 555: `test("4.2-U04 [P1] the widened row boundary validates nullable notes and JSON-text flavor_tags while the read stays one zero-parameter read-only SELECT with zero search predicates", async () => {`. This is a navigation anchor; inspect lexical scope before editing.

**Original source excerpt:**

```typescript
631: 			generateCatalogFixture(41, 4) as never,
632: 		)) as Array<Record<string, unknown>>;
633: 		for (const row of adapted) {
634: 			assert.equal(
635: 				row.notes,
636: 				null,
637: 				"adapted fixture rows carry the widened nullable-notes default",
638: 			);
```

**Acceptance checks:**

- [x] Assert the result length is exactly four before iterating. Preserve every existing field/default assertion.
- [x] An empty result or a dropped input row fails the test, even when no loop body would otherwise run.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/src/data/catalog-read.atdd.test.ts` inside the unchanged `4.2-U04` test — the fixture input is named, then `assert.equal(adapted.length, 4, …)` and `assert.deepEqual(adapted.map(row => row.id), fixtureInput.map(entry => entry.id), …)` (ordered identity derived from the explicit input fixture) now precede the preserved per-row notes/`flavor_tags` loop. Scenario/discovery mapping: same test, same describe (`Story 4.2 Catalog search data acceptance`), all prior assertions byte-preserved; one formatter-only reflow of the adapted-call lines (biome), no other edits. Command: `bash scripts/dev/test-unit.sh --filter=mobile`. Counts/result: green — `Spec Tests: 699 total, 699 passed, 0 failed`; `suites 89; pass 699; fail 0` (fresh uncached run, 10.4 s). Negative control: a disposable row-dropping `adaptCatalogFixture` plant failed the run at the new `H3/F010` count assertion (`AssertionError: H3/F010: the adapter returns all four supplied rows…`, 4.2-U04 failing; the plant's 512-row sibling pin also tripped — broad row-drop detection) and was fully restored before committing (`apps/mobile/src/data/catalog-read.ts` byte-identical to HEAD). Biome: error-level clean; only pre-existing noNonNullAssertion warnings remain. Independent TEA result: pending.

### F011

**Make the assertion unconditional and non-vacuous**

**Status:** Fixed awaiting review. **Severity:** High. **Rule:** H3 (conditional-assertion).

**Reviewed location:** [apps/mobile/src/navigation/wiring-taxonomy-gate.test.ts:87](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/src/navigation/wiring-taxonomy-gate.test.ts:87>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** None.

**Issue:** The expected wrapper exit is selected from whether the production gate exists. Removing both gate implementations changes the expectation to failure-plus-ABSENT, allowing this CI-wiring test to pass when the required gate is missing.

**Required correction:** Correct GATE_MJS to scripts/gates/lib/check-taxonomy-version.mjs. Require the installed wrapper and its required implementation to exist unconditionally, then require a successful wrapper result and its existing non-vacuous counters. Remove the production-presence-selected success criterion. If testing the ABSENT diagnostic remains useful, use a deliberately broken isolated fixture.

**Nearest preceding test declaration:** line 40: `test("W1-ci-wiring: ci.yml Quality job names the harness EXPLICITLY + local auto-pick verified by execution with counters", () => {`. This is a navigation anchor; inspect lexical scope before editing.

**Original source excerpt:**

```typescript
85: 		out = `${err.stdout ?? ""}${err.stderr ?? ""}`;
86: 	}
87: 	if (regime === "harness-absent") {
88: 		assert.notEqual(
89: 			rc,
90: 			0,
91: 			`W1: the wrapper exited 0 while the D-25-6 harness is ABSENT — a silent pass over the named precondition (no-false-green #1 violation)`,
92: 		);
```

**Acceptance checks:**

- [x] The current live gate and wrapper pass, with positive counters. Missing implementation or missing wrapper fails this wiring test.
- [x] Preserve the executable-bit, workflow-location and auto-discovery assertions. Do not reactivate paused GitHub Actions.
- [x] The separate absent-gate fixture proves the failure diagnostic without making absence acceptable in the live repository. The integration wrapper already rejects missing gates; this finding concerns the Node wiring assertion.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/src/navigation/wiring-taxonomy-gate.test.ts` — `GATE_MJS` corrected to `scripts/gates/lib/check-taxonomy-version.mjs`; the production-presence-selected regime is DELETED. New structure: (c) unconditional existence assertions for the ATDD wrapper, the gate wrapper, and the required lib implementation; (d) live wrapper execution requiring rc=0 AND the exact `PASS [check-taxonomy-version gate (D-25-6; G1–G7)]` line; (e) direct live-gate run over the real repo root requiring rc=0, per-artifact `sha=match` counter lines for distilleries/flavorLexicon/originOptions, and the exact `PASS — 0 violations, artifacts checked = 3` summary counter; (f) the absent-diagnostic contract proven ONLY on a deliberately broken isolated mirror (temp-dir copy of the wrapper + expect.sh, gate files absent), asserting non-zero exit + the `ABSENT` marker, cleaned up in `finally`. Scenario/discovery mapping: same single W1-ci-wiring test, same file; (a) explicit-naming and (b) auto-pick/executable-bit/workflow-location halves byte-preserved. Command: `bash scripts/dev/test-unit.sh --filter=mobile`. Counts/result: green — `Spec Tests: 699 total, 699 passed, 0 failed` (fresh uncached run, 9.5 s). Negative control (the card's exact false-pass scenario): both gate wrapper and lib implementation renamed away ⇒ RED `W1: the gate wrapper scripts/gates/check-taxonomy-version.sh is REQUIRED — a deleted gate harness must fail CI wiring, never pass it` (`1 failed` — previously this test PASSED green in that state); run with `--force` because `scripts/gates/**` sits outside the mobile task's turbo inputs (recorded observation), restored immediately. Biome: error-level clean. Independent TEA result: pending.

### F012

**Split the oversized test file**

**Status:** Fixed awaiting review. **Severity:** High. **Rule:** H5 (oversize-test-file).

**Reviewed location:** [apps/mobile/src/services/backup/auto-snapshot.test.ts:1](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/src/services/backup/auto-snapshot.test.ts:1>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** [F013](#f013), [F082](#f082).

**Issue:** The file contains 1576 lines, exceeding the installed 1000-line limit.

**Required correction:** Split this file at coherent existing story/behavior boundaries. Extract reusable setup/builders into a non-test helper only when needed; keep assertions in named tests. Preserve mock evaluation order and filesystem-relative paths in each resulting file.

**Scope:** 1576 reviewed lines. Existing suite boundaries to consider:

- Line 544: `describe("Story 7.2 eligibility gate + enqueue adapter (7.2-UNIT-002 G01)", () => {`
- Line 855: `describe("Story 7.2 coalescing/serialization through the 7.2 enqueue path (7.2-UNIT-003 C01 — same-boot singleton arm)", () => {`
- Line 1229: `describe("Story 7.2 failure-silent + retry-at-next-save (7.2-UNIT-004 S01)", () => {`
- Line 1456: `describe("Story 7.2 no-op exclusion + timestamp truth (7.2-UNIT-005 N01, adapter half)", () => {`

**Acceptance checks:**

- [x] Every resulting test file is at most 1000 physical lines; do not meet the limit by minifying, dropping acceptance comments/assertions, or excluding files from discovery.
- [x] Map every original test/story ID to its new file. All original scenarios and assertions still execute, with no skip/only and no zero-work success.
- [x] New render files retain *.render.test.tsx or *.render.test.ts discovery; shared helpers do not register duplicate tests. Verify per-file mock, timer and hook isolation after splitting.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: the 1741-line file split along its EXISTING story-describe boundaries (keeping the same-boot singleton discipline) — `apps/mobile/src/services/backup/auto-snapshot.test.ts` keeps G01 (eligibility gate, 4 arms) + C01 (coalescing/serialization, 6 arms); NEW `auto-snapshot.retry.test.ts` takes S01 (failure-silent + retry-at-next-save, 5 arms) + N01 (no-op exclusion + timestamp truth, 7 arms? — the suites hold exactly 22 arms total, unchanged). The shared harness (planned-shape types, `metaDouble`/`gate`/`autoHarness` doubles, `plannedModules` loader, fixture consts) moves VERBATIM to test-support `auto-snapshot.test.helpers.ts`. NAMING DISCOVERY: the `.test.` DOT-joined suffix (a) is outside the Node lane's `*.test.ts` discovery set and (b) falls under the `.test.`-substring exclusion of the collating censuses — the first attempt (`-test-helpers` dash form) was lawfully CAUGHT by the 7.1-STAT-001 ST1-2 engine-core census (a non-test `services/backup` module may not import store data modules), renamed dot-joined, and the census re-ran green in the same fresh lane run that first caught it — the house purity gate held. Scenario/discovery mapping: the same 22 arms, same 4 describes, no renumbering; regions reference the shared harness through ordinary imports (type-only imports preserved where the originals were type-position). Command: direct `node --test` both files + `bash scripts/dev/test-unit.sh --filter=mobile` fresh `--force`. Counts/result: green — direct `tests 22, suites 4, pass 22, fail 0`; lane `Spec Tests: 699 total, 699 passed, 0 failed`. Negative control: a `TEMP-F012-control` arm planted inside the moved S01 describe failed `assert.equal(1, 2)` alone (`pass 22, fail 1` — sibling arms green in the same process), removed and re-proved `pass 22, fail 0`. Biome: error-level clean; tsc: `--noEmit` clean. Independent TEA result: pending.

### F013

**Replace timer-based ordering**

**Status:** Fixed awaiting review. **Severity:** High. **Rule:** H1 (hard-wait).

**Reviewed location:** [apps/mobile/src/services/backup/auto-snapshot.test.ts:392](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/src/services/backup/auto-snapshot.test.ts:392>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** [F012](#f012), [F082](#f082).

**Issue:** A bare timeout is used to assume background work reached a stage or settled. Under load the assertion can observe an earlier stage.

**Required correction:** Replace every cited bare settling timeout with an explicit deferred signal at the port/read/write/commit boundary the next assertion depends on. Hold the intended in-flight work deliberately, assert the intermediate state, release it and await the actual operation/follow-up completion before cleanup.


**Original source excerpt:**

```typescript
390: 		// the same intent — every in-flight chain has settled — without
391: 		// racing the I/O clock.
392: 		await new Promise((resolve) => setTimeout(resolve, 250));
393: 	};
394: 
395: 	const meta = metaDouble({}, sequence);
396: 
397: 	const editStored: EditStoredRow = {
```

**Acceptance checks:**

- [x] Each cited ordering assumption is replaced by a named observable stage/completion signal; longer sleeps, repeated flush loops or blanket retries do not close this item.
- [x] Preserve the original FIFO/coalescing/rollback or concurrency scenario and its intermediate-state assertions. The signal must originate from the tested path, not an unrelated timer.
- [x] All gates release in finally, all owned promises settle before resource removal, and the owning wrapper passes with positive executed tests.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/src/services/backup/auto-snapshot.test.ts` — the cited 250 ms `settle()` (L392) is REPLACED with an event-driven implementation keeping the call-site name: (1) `drain()` (the harness's pre-existing 2× setImmediate boundary — microtask cascades born before it, i.e. the post-commit hook/eligibility reads/enqueue hand-off, are guaranteed fully digested), (2) `untilCoreSettled()` over an OBSERVED process-level writer core (accepted-call promise latch, coalesced callers included; committed results resolve only after bookkeeping settles), (3) `queueIdle()` over an OBSERVED store FIFO (active-job level signal). Harness additions: `untilEnqueueCount(n)`/`coreEnqueueCount()` (the busy-singleton coalescing stage — the hung arm's mid-flight assert now awaits observed core call #2 instead of a sleep), and `untilEnqueueFailures(n)` — an `onEnqueueFailure` tap inside `deps()` (the failure-count boundary) appended after `settle()` in the six failure arms (S01-1/2/3/4a/6) so `enqueueFailureCount` asserts are never raced. Site diffs: 26 of the 28 former sleep sites keep `await h.settle()` unchanged (new semantics); the hung-singleton arm's mid-flight site uses drain+`untilEnqueueCount(2)`; the S01-failure arms add `untilEnqueueFailures(1)`. All assertions, gate semantics (holdReads/holdWrites/holdCommit/failWrites/failSets), and the C01-6 sequence/readsLog pins are byte-identical. Scenario/discovery mapping: all 22 tests in the file, same describes. Command: `bash scripts/dev/test-unit.sh --filter=mobile`. Counts/result: green — `Spec Tests: 699 total, 699 passed, 0 failed`; `suites 89` (fresh uncached run; the file's own suite now 330 ms, formerly carrying 28×250 ms of sleeps). Direct file run: `pass 22; fail 0`. Negative control: a disposable `auto-snapshot.ts` plant bypassing the FIFO serialization for the run-time read (the arm's exact R2 interleave regression) failed THIS file's C01-6 at both pinned assertions (`reads actual 2 expected 1 — the read never runs inside the open transaction`; `readsLog [1,2] vs [1,1] — the read log never recorded the mid-window count (2)`), proving the new settle does not mask ordering regressions; restored byte-identical before committing. Biome: error-level clean. Independent TEA result: pending.

### F014

**Replace timer-based ordering**

**Status:** Fixed awaiting review. **Severity:** High. **Rule:** H1 (hard-wait).

**Reviewed location:** [apps/mobile/src/services/backup/change-folder-sqlite.test.ts:191](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/src/services/backup/change-folder-sqlite.test.ts:191>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** None.

**Issue:** A bare timeout is used to assume background work reached a stage or settled. Under load the assertion can observe an earlier stage.

**Required correction:** Replace every cited bare settling timeout with an explicit deferred signal at the port/read/write/commit boundary the next assertion depends on. Hold the intended in-flight work deliberately, assert the intermediate state, release it and await the actual operation/follow-up completion before cleanup.


**Original source excerpt:**

```typescript
189: const settle = async (): Promise<void> => {
190: 	// The recorded wall-time settle (real-fs threadpool I/O under load).
191: 	await new Promise((resolve) => setTimeout(resolve, 250));
192: };
193: 
194: /**
195:  * The plannedChangeCall shim (the ports.ts marker convention): every arm fails
196:  * HERE with the named expected-vs-received reason until the DEV leaf replaces
```

**Acceptance checks:**

- [x] Each cited ordering assumption is replaced by a named observable stage/completion signal; longer sleeps, repeated flush loops or blanket retries do not close this item.
- [x] Preserve the original FIFO/coalescing/rollback or concurrency scenario and its intermediate-state assertions. The signal must originate from the tested path, not an unrelated timer.
- [x] All gates release in finally, all owned promises settle before resource removal, and the owning wrapper passes with positive executed tests.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/src/services/backup/change-folder-sqlite.test.ts` — the cited 250 ms `settle()` helper is DELETED (zero `setTimeout` in the file). `buildScenario()` now installs an OBSERVED process-level writer core (wrapping a fresh real core; the scenario's `writer` dependency delegates into it) exposing `untilEnqueueCount(n)` and `untilCoreSettled()`. The AUTO-leg site (I31-5) is re-pointed: `await s.untilEnqueueCount(1)` (the fire-and-forget hook has reached THE writer — the waiter registers synchronously in the same block as the `onRealSave()` call, latch-delivered) then `await s.untilCoreSettled()` (the committed result resolves only after the timestamp bookkeeping settles) before the reference-untouched/timestamp-refreshed/FIFO-census assertions; the cleanup site (the `finally` before `rmSync(autoDir)`) now awaits `untilCoreSettled()` — the resource-removal boundary is the observed chain settle, never a sleep. All five I31 assertions byte-identical; only one import reordered (biome organizeImports). Scenario/discovery mapping: all 5 tests in the file, same describe; direct file run `pass 5; fail 0` after the edit. Command: `bash scripts/dev/test-unit.sh --filter=mobile`. Counts/result: green — `Spec Tests: 699 total, 699 passed, 0 failed` (fresh uncached runs both before and after the negative control). Negative control: a disposable `atomicity.ts` plant making the timestamp bookkeeping fire-and-forget behind a setImmediate macrotask (the exact "under load the assertion observes an earlier stage" mask — the OLD 250 ms sleep covered it; the observed boundary does not) failed the run at 13 sites including THIS file's I31-2/I31-5 (`Spec Tests: 700 total, 687 passed, 13 failed`, timestamp assertions + the C01-6 FIFO-order pins), proving the new boundary has teeth; restored byte-identical before committing. Biome: error-level clean. Independent TEA result: pending.

### F015

**Split the oversized test file**

**Status:** Fixed awaiting review. **Severity:** High. **Rule:** H5 (oversize-test-file).

**Reviewed location:** [apps/mobile/src/services/backup/change-folder.test.ts:1](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/src/services/backup/change-folder.test.ts:1>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** [F016](#f016).

**Issue:** The file contains 1250 lines, exceeding the installed 1000-line limit.

**Required correction:** Split this file at coherent existing story/behavior boundaries. Extract reusable setup/builders into a non-test helper only when needed; keep assertions in named tests. Preserve mock evaluation order and filesystem-relative paths in each resulting file.

**Scope:** 1250 reviewed lines. Existing suite boundaries to consider:

- Line 355: `describe("Story 7.3 change-folder flow over the consumed engine (7.3-UNIT-001…004 ATDD RED scaffold)", () => {`

**Acceptance checks:**

- [x] Every resulting test file is at most 1000 physical lines; do not meet the limit by minifying, dropping acceptance comments/assertions, or excluding files from discovery.
- [x] Map every original test/story ID to its new file. All original scenarios and assertions still execute, with no skip/only and no zero-work success.
- [x] New render files retain *.render.test.tsx or *.render.test.ts discovery; shared helpers do not register duplicate tests. Verify per-file mock, timer and hook isolation after splitting.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: the 1354-line file (ONE describe) split along its EXISTING unit-arm boundaries — `apps/mobile/src/services/backup/change-folder.test.ts` keeps UNIT-001 (the R31-1…6 pipeline arms) + UNIT-003 (the F31-1…3 committed-file/composition proofs) under an honest re-titled describe; NEW `change-folder.failures.test.ts` takes UNIT-002 (the O31-1…5 old-folder/failure arms) + UNIT-004 (the H31-1…6 failure/surface arms) under its own honestly re-titled describe. The shared harness (fixture references, seeded entries, `metaDouble`/`buildScenario`/`plannedChangeCall` doubles, `COMMITTED_BYTES`/`assertWave1Bookkeeping` assertions) moves VERBATIM to test-support `change-folder.test.helpers.ts` (the `.test.helpers.ts` dot-joined suffix: outside lane discovery, under the censuses' `.test.`-substring exclusion — the lawful F012-learned name class). Scenario/discovery mapping: the same 21 arms (9 + 12), every test name and assertion byte-preserved, no renumbering. Command: direct `node --test` both files + `bash scripts/dev/test-unit.sh --filter=mobile` fresh `--force`. Counts/result: green — direct `tests 21, suites 2, pass 21, fail 0`; lane `Spec Tests: 699 total, 699 passed, 0 failed` (the 7.1-STAT-001 ST1-2 engine-core census green on the helpers module — no store-data imports reachable through the dot-joined name). Negative control: a `TEMP-F015-control` arm planted inside the failures file's describe failed `assert.equal(1, 2)` alone (`pass 21, fail 1`), removed and re-proved `pass 21, fail 0`. Biome: error-level clean; tsc: `--noEmit` clean. Independent TEA result: pending.

### F016

**Replace timer-based ordering**

**Status:** Fixed awaiting review. **Severity:** High. **Rule:** H1 (hard-wait).

**Reviewed location:** [apps/mobile/src/services/backup/change-folder.test.ts:304](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/src/services/backup/change-folder.test.ts:304>).
**Additional cited lines:** 622, 989, 1214.
**Same-file findings:** [F015](#f015).

**Issue:** A bare timeout is used to assume background work reached a stage or settled. Under load the assertion can observe an earlier stage.

**Required correction:** Replace every cited bare settling timeout with an explicit deferred signal at the port/read/write/commit boundary the next assertion depends on. Hold the intended in-flight work deliberately, assert the intermediate state, release it and await the actual operation/follow-up completion before cleanup.


**Original source excerpt:**

```typescript
302: 	// The 7.2 recorded wall-time settle: grants real-fs threadpool I/O the
303: 	// wall time it needs under load (never a setImmediate spin that races I/O).
304: 	await new Promise((resolve) => setTimeout(resolve, 250));
305: };
306: 
307: /** The auto-composition leg's eligibility seed (the consumed 7.2 adapter). */
308: function autoMetaSeed(): Record<string, string> {
309: 	return {
```

**Acceptance checks:**

- [x] Each cited ordering assumption is replaced by a named observable stage/completion signal; longer sleeps, repeated flush loops or blanket retries do not close this item.
- [x] Preserve the original FIFO/coalescing/rollback or concurrency scenario and its intermediate-state assertions. The signal must originate from the tested path, not an unrelated timer.
- [x] All gates release in finally, all owned promises settle before resource removal, and the owning wrapper passes with positive executed tests.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/src/services/backup/change-folder.test.ts` — the cited 250 ms `settle()` helper is DELETED and all four cited sites (304, 622, 989, 1214) plus the seven additional `settle()` cleanup/settle sites are re-pointed (zero `setTimeout` in the file). Harness: `buildScenario()` installs an OBSERVED process-level writer core exposing `untilEnqueueCount(n)`/`untilCoreSettled()`, and the picker double gains a pick-call LATCH `untilPickCount(n)`. Site mapping: (a) R31-5 auto legs 1/2 → `untilEnqueueCount(1|2)`+`untilCoreSettled()`; (b) R31-6's mid-flight site → a `writeReached` deferred fired at the gated port's `write()` ENTRY (the auto run provably HELD at the write gate before the change trigger — "hold deliberately, observe, release") and the post-commit/settles → `untilCoreSettled()`; (c) H31-2's mid-flight site → `untilPickCount(1)` (the first trigger's picker invocation observed mid-flight before sampling); (d) H31-7's mid-flight site → `untilPickCount(1)` (the run provably in flight at the held picker before the display drop); (e) every `finally` settle → `untilCoreSettled()` (resource removal awaits the owned chains' settle; idempotent no-op releases preserved). All assertions byte-identical; gate semantics (pickGate/writeGate/failWriteFor/failSetsAt) unchanged. Scenario/discovery mapping: all 21 tests in the file, same describes; direct file run `pass 21; fail 0`. Command: `bash scripts/dev/test-unit.sh --filter=mobile`. Counts/result: green — `Spec Tests: 699 total, 699 passed, 0 failed`; `Tasks: 1 successful` (fresh uncached runs before and after the control). Negative control: the fire-and-forget macrotask-delayed timestamp-bookkeeping plant (the load-mask the old 50/250 ms sleeps covered) failed the run at 13 sites including THIS file's R31-1/R31-2/H31-5/H31-6 bookkeeping-order pins (`Spec Tests: 700 total, 687 passed, 13 failed`), proving the observed boundaries have teeth; restored byte-identical before committing (`atomicity.ts` clean vs HEAD). Biome: error-level clean. Independent TEA result: pending.

### F017

**Replace timer-based ordering**

**Status:** Fixed awaiting review. **Severity:** High. **Rule:** H1 (hard-wait).

**Reviewed location:** [apps/mobile/src/services/backup/export-sqlite.test.ts:309](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/src/services/backup/export-sqlite.test.ts:309>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** None.

**Issue:** A bare timeout is used to assume background work reached a stage or settled. Under load the assertion can observe an earlier stage.

**Required correction:** Replace every cited bare settling timeout with an explicit deferred signal at the port/read/write/commit boundary the next assertion depends on. Hold the intended in-flight work deliberately, assert the intermediate state, release it and await the actual operation/follow-up completion before cleanup.


**Original source excerpt:**

```typescript
307: /** The planned wall-time settle (the 7.2 recorded I/O-clock-safe settle). */
308: async function settle(): Promise<void> {
309: 	await new Promise((resolve) => setTimeout(resolve, 250));
310: }
311: 
312: describe("Story 7.4 manual export over real migrated SQLite (7.4-I01)", () => {
313: 	test("7.4-I01 I41-1 [P0] the FIFO-serialized export read arm (the R2 run-time-truth property, re-proven for the export artifact class): pause a save between INSERT and COMMIT, run the export mid-window, fail the COMMIT (ROLLBACK) — the export read executes only AFTER the save settles and the exported bytes contain NO phantom row — RED: the planned adapter is absent", async () => {
314: 		const adapter = await plannedAdapter();
```

**Acceptance checks:**

- [x] Each cited ordering assumption is replaced by a named observable stage/completion signal; longer sleeps, repeated flush loops or blanket retries do not close this item.
- [x] Preserve the original FIFO/coalescing/rollback or concurrency scenario and its intermediate-state assertions. The signal must originate from the tested path, not an unrelated timer.
- [x] All gates release in finally, all owned promises settle before resource removal, and the owning wrapper passes with positive executed tests.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/src/services/backup/export-sqlite.test.ts` — the cited 250 ms `settle()` helper is DELETED (zero `setTimeout` in the file); all five former settle sites are re-pointed. Design: the two redundant settles after ALREADY-AWAITED operations (the step-0 save/export and I41-2's save) are removed outright (the awaited settled promise IS the boundary); the step-1 mid-window site now cuts at `drainOne()` — ONE fixed setImmediate macrotask boundary (Node drains the whole microtask queue first, so the held job's BEGIN→INSERT cascade is provably complete) with the byte-identical `midWindowCount === 2` assert carrying the INSERT-stage pin; the step-2 mid-window site cuts at `drainOne()` plus a NEW observed-queue counter assert (`queueEnqueueCount() === before + 1` — the export's run-time read composed through the store FIFO) ahead of the byte-identical `readsLog [1]` parked-read assert. The counter assert is deliberately deterministic in BOTH worlds (compliant: exactly one new FIFO job; a regressed direct read: the counter never moves AND readsLog gains a mid-transaction entry — clean bounded RED, never the unbounded latch wait an initial draft produced and replaced). Harness: the scenario writeQueue is wrapped by an enqueue-counting observer (`satisfies SnapshotFifoQueue`, wrapped behavior untouched). Scenario/discovery mapping: both I41 tests byte-identical; direct file run `pass 2; fail 0`. Command: `bash scripts/dev/test-unit.sh --filter=mobile`. Counts/result: green — `Spec Tests: 699 total, 699 passed, 0 failed` (fresh uncached runs before and after the control). Negative control: a disposable `manual-export.ts` plant making the export read bypass the FIFO (this arm's exact interleave regression) failed the run at the new boundary assert — `AssertionError: the mid-window export composed its run-time read through the observed store FIFO (dispatch-to-queue observed)` (counter expected 3, actual 2) in I41-1 — restored byte-identical before committing. Biome: error-level clean. Independent TEA result: pending.

### F018

**Replace timer-based ordering**

**Status:** Fixed awaiting review. **Severity:** High. **Rule:** H1 (hard-wait).

**Reviewed location:** [apps/mobile/src/services/backup/queue.test.ts:294](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/src/services/backup/queue.test.ts:294>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** None.

**Issue:** A bare timeout is used to assume background work reached a stage or settled. Under load the assertion can observe an earlier stage.

**Required correction:** Replace every cited bare settling timeout with an explicit deferred signal at the port/read/write/commit boundary the next assertion depends on. Hold the intended in-flight work deliberately, assert the intermediate state, release it and await the actual operation/follow-up completion before cleanup.

**Nearest preceding test declaration:** line 115: `test("7.1-UNIT-002 TQ3-1 [P0] rename is the atomicity seam: temp → final on success, and the final replaces the previous file atomically — exactly one rename per run, no partial state ever observable", async () => {`. This is a navigation anchor; inspect lexical scope before editing.

**Original source excerpt:**

```typescript
292: async function flush(): Promise<void> {
293: 	await new Promise<void>((resolve) => {
294: 		setTimeout(resolve, 0);
295: 	});
296: }
297: 
298: const REQUEST = { folderReference: WELL_FORMED_REFERENCE };
299: 
```

**Acceptance checks:**

- [x] Each cited ordering assumption is replaced by a named observable stage/completion signal; longer sleeps, repeated flush loops or blanket retries do not close this item.
- [x] Preserve the original FIFO/coalescing/rollback or concurrency scenario and its intermediate-state assertions. The signal must originate from the tested path, not an unrelated timer.
- [x] All gates release in finally, all owned promises settle before resource removal, and the owning wrapper passes with positive executed tests.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/src/services/backup/queue.test.ts` — the cited `flush()` (`setTimeout(resolve, 0)`) is DELETED (zero `setTimeout` in the file); all 10 flush sites are re-pointed at the gated harness's own dissolved boundaries. Kit: `untilReadCalls(n)`/`untilWrites(n)` LATCHES fired at the harness ports' read/write ENTRY points (before gates/faults, so a held run's mid-window is provably reached) for every POSITIVE stage site (TQ1-1 run-start, TQ2-1 read→write windows, TQ4-1 mid-write zero-meta window, TQ6-1/TQ7-1/fatal-fan-out run-in-flight); the two T-Q coalescing NEGATIVE sites (TQ1-1's "still 1 read"; the runtime-singleton test's "flow B wrote nothing") use one FIXED `drainOne()` setImmediate boundary — Node drains the entire microtask queue before any setImmediate callback, so a regressed concurrent run's first op settles deterministically before the still-held assert — plus the runtime-singleton test's flow-A site uses a local write-ENTRY latch on its gated wrapper. All T-Q assertions byte-identical; gates/unaffected arms untouched. Scenario/discovery mapping: all 10 tests in the file, same describes; direct file run `pass 10; fail 0`. Command: `bash scripts/dev/test-unit.sh --filter=mobile`. Counts/result: green — `Spec Tests: 699 total, 699 passed, 0 failed` (fresh uncached runs before and after the control). Negative control: a disposable `queue.ts` plant breaking T-Q1 (busy → start a second concurrent run instead of queueing) failed 13 sites deterministically, including BOTH new negative boundaries — TQ1-1's `readEntriesCalls` actual 2 vs expected 1 after `drainOne()` and the singleton arm's flow-B ops non-empty while flow A held (13 failing assertions in the direct file run); restored byte-identical before committing (`queue.ts` clean vs HEAD). Biome: error-level clean. Independent TEA result: pending.

### F019

**Split the oversized test file**

**Status:** Fixed awaiting review. **Severity:** High. **Rule:** H5 (oversize-test-file).

**Reviewed location:** [apps/mobile/src/services/backup/restore-flow.test.ts:1](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/src/services/backup/restore-flow.test.ts:1>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** [F020](#f020).

**Issue:** The file contains 1590 lines, exceeding the installed 1000-line limit.

**Required correction:** Split this file at coherent existing story/behavior boundaries. Extract reusable setup/builders into a non-test helper only when needed; keep assertions in named tests. Preserve mock evaluation order and filesystem-relative paths in each resulting file.

**Scope:** 1590 reviewed lines. Existing suite boundaries to consider:

- Line 557: `describe("Story 7.5 restore flow over port doubles (7.5-UNIT-002)", () => {`
- Line 1089: `describe("Story 7.5 remediation wave 1: the settle-and-recheck drain (7.5-UNIT-002 C45-13)", () => {`
- Line 1174: `describe("Story 7.5 remediation wave 2: the bounded drain EXHAUSTION terminal leg (7.5-UNIT-002 C45-14…16)", () => {`
- Line 1430: `describe("E7 automation expansion: the R2 canceled/failed-pick seam face (R2 row)", () => {`

**Acceptance checks:**

- [x] Every resulting test file is at most 1000 physical lines; do not meet the limit by minifying, dropping acceptance comments/assertions, or excluding files from discovery.
- [x] Map every original test/story ID to its new file. All original scenarios and assertions still execute, with no skip/only and no zero-work success.
- [x] New render files retain *.render.test.tsx or *.render.test.ts discovery; shared helpers do not register duplicate tests. Verify per-file mock, timer and hook isolation after splitting.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: the 1660-line file split along its EXISTING describe boundaries — `apps/mobile/src/services/backup/restore-flow.test.ts` keeps the 7.5-UNIT-002 port-doubles describe + the settle-and-recheck drain C45-13 describe; NEW `restore-flow.drain.test.ts` takes the bounded-drain EXHAUSTION C45-14…16 describe + the E7 R2 canceled/failed-pick seam describe (whole describes, zero body surgery). The shared harness (planned-shape types, fixture entries/keys, `plannedFlowModule`/`plannedReplaceModule` loaders, recording doubles) moves VERBATIM to test-support `restore-flow.test.helpers.ts` (the lawful `.test.helpers.ts` dot-joined suffix: outside lane discovery, under the censuses' `.test.`-substring exclusion). Scenario/discovery mapping: the same 19 arms across the same 4 describes, no renumbering; both files' ports stay injected doubles (the deferred-import discipline untouched — module paths unchanged inside the helpers). Command: direct `node --test` both files + `bash scripts/dev/test-unit.sh --filter=mobile` fresh `--force`. Counts/result: green — direct `tests 19, suites 4, pass 19, fail 0`; lane `Spec Tests: 699 total, 699 passed, 0 failed`. Negative control: a `TEMP-F019-control` arm planted inside the moved exhaustion describe failed `assert.equal(1, 2)` alone (`pass 19, fail 1`), removed and re-proved `pass 19, fail 0`. Biome: error-level clean; tsc: `--noEmit` clean. Independent TEA result: pending.

### F020

**Replace timer-based ordering**

**Status:** Fixed awaiting review. **Severity:** High. **Rule:** H1 (hard-wait).

**Reviewed location:** [apps/mobile/src/services/backup/restore-flow.test.ts:619](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/src/services/backup/restore-flow.test.ts:619>).
**Additional cited lines:** 624, 666, 668, 672, 1099, 1177.
**Same-file findings:** [F019](#f019).

**Issue:** A bare timeout is used to assume background work reached a stage or settled. Under load the assertion can observe an earlier stage.

**Required correction:** Replace every cited bare settling timeout with an explicit deferred signal at the port/read/write/commit boundary the next assertion depends on. Hold the intended in-flight work deliberately, assert the intermediate state, release it and await the actual operation/follow-up completion before cleanup.

**Nearest preceding test declaration:** line 607: `test("7.5-UNIT-002 C45-2 [P0] busy runtime — the sentinel joins THE queued follow-up (T-Q6) and settles only after BOTH runs; the replace cannot start until it does — RED: the planned flow module is absent", async () => {`. This is a navigation anchor; inspect lexical scope before editing.

**Original source excerpt:**

```typescript
617: 			h.armWriterGate();
618: 			const runA = core.enqueue(rawWriterPorts(h), { folderReference: null });
619: 			await new Promise((resolve) => setTimeout(resolve, 25));
620: 			assert.ok(h.events.includes("snapshot-read"), "control: run A started (in flight)");
621: 			const instance = flow.createRestoreFlow(plannedFlowOptions(h));
622: 			await instance.pickAndValidate();
623: 			const confirmPromise = instance.confirmRestore();
624: 			await new Promise((resolve) => setTimeout(resolve, 25));
```

**Acceptance checks:**

- [x] Each cited ordering assumption is replaced by a named observable stage/completion signal; longer sleeps, repeated flush loops or blanket retries do not close this item.
- [x] Preserve the original FIFO/coalescing/rollback or concurrency scenario and its intermediate-state assertions. The signal must originate from the tested path, not an unrelated timer.
- [x] All gates release in finally, all owned promises settle before resource removal, and the owning wrapper passes with positive executed tests.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/src/services/backup/restore-flow.test.ts` — zero `setTimeout` in the file after the fix; all seven cited sleep sites (619/624/666/668/672/1099 + the wave-2 `sleep()` helper at 1177) are re-pointed. Kit: the harness gains event-count LATCHES — `untilEvent(name, n)` waiters resolved by a `pushEvent`/`recordEvent` seam on every recorded boundary — plus a NEW `writer:hold` ENTRY marker fired at the gated write call BEFORE the gate await (the parked stage the old 25 ms sleeps bought; a plain read-latch provably hung, diagnosed by trace and replaced), and a fixed `drainOne()` setImmediate boundary used ONLY by the three T-Q coalescing negatives (C45-2/C45-3 busy-runtime "no FIFO job"; both correct-world no-event sits). Mapping: C45-2/C45-3/C45-13 run-start sits → `untilEvent("snapshot-read", 1)`; C45-3's runB slot-decision sleep removed with a recorded reason (synchronous T-Q decision inside core.enqueue); the wave-2 four-round contention choreography → per-stage hold/write latches (round 1 sentinel held → `writer:hold` 1; C1 held → 2; loop cars → hold 3/4; round 4 → `writer:write` 4); C45-16's sleep removed with a recorded reason (the scripted core's enqueue evaluated synchronously inside the drain's first await). All 19 C45-* assertions byte-identical (the two added event markers never enter any asserted range). Direct file run: `tests 19; pass 19; fail 0`. Command: `bash scripts/dev/test-unit.sh --filter=mobile`. Counts/result: green — `Spec Tests: 699 total, 699 passed, 0 failed` (fresh uncached runs before and after the control). Negative control: a disposable `writer-runtime.ts` plant making the drain report quiescence after the FIRST settle (the exact straggler-window regression the settle-and-recheck loop exists to prevent) failed 4 arms deterministically — C45-13's straggler-settle ordering, C45-14's exhaustion accounting, C45-15's `{attempts: 4, exhausted: true}` → observed `{attempts: 1}` (15 pass / 4 fail direct run), C45-16's continued-loop `{attempts: 2}` → 1; restored byte-identical before committing. Biome: error-level clean. Independent TEA result: pending.

### F021

**Split the oversized test file**

**Status:** Fixed awaiting review. **Severity:** High. **Rule:** H5 (oversize-test-file).

**Reviewed location:** [apps/mobile/src/services/backup/restore-sqlite.test.ts:1](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/src/services/backup/restore-sqlite.test.ts:1>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** [F022](#f022).

**Issue:** The file contains 1581 lines, exceeding the installed 1000-line limit.

**Required correction:** Split this file at coherent existing story/behavior boundaries. Extract reusable setup/builders into a non-test helper only when needed; keep assertions in named tests. Preserve mock evaluation order and filesystem-relative paths in each resulting file.

**Scope:** 1581 reviewed lines. Existing suite boundaries to consider:

- Line 541: `describe("Story 7.5 restore over real migrated SQLite (7.5-I01)", () => {`
- Line 1390: `describe("Story 7.5 remediation wave 1 over real SQLite (7.5-I01 I45-9)", () => {`
- Line 1450: `describe("E7 automation expansion: the composed E7-JOURNEY-001 restore hop", () => {`

**Acceptance checks:**

- [x] Every resulting test file is at most 1000 physical lines; do not meet the limit by minifying, dropping acceptance comments/assertions, or excluding files from discovery.
- [x] Map every original test/story ID to its new file. All original scenarios and assertions still execute, with no skip/only and no zero-work success.
- [x] New render files retain *.render.test.tsx or *.render.test.ts discovery; shared helpers do not register duplicate tests. Verify per-file mock, timer and hook isolation after splitting.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: the 1738-line file split along its EXISTING describe boundaries — `apps/mobile/src/services/backup/restore-sqlite.test.ts` keeps the whole 7.5-I01 real-migrated-SQLite describe; NEW `restore-sqlite.journeys.test.ts` takes the wave-1 I45-9 describe + the composed E7-JOURNEY-001 restore-hop describe (whole describes, zero body surgery). The shared harness (the `SqliteScenario` scenario builder + `plannedFlowOptions`/`pickerText` script tables, entry seeds, `openMigratedDb`, `drainOne`) moves VERBATIM to test-support `restore-sqlite.test.helpers.ts` (the lawful `.test.helpers.ts` dot-joined suffix: outside lane discovery, under the censuses' `.test.`-substring exclusion). Scenario/discovery mapping: the same 10 arms across the same 3 describes, no renumbering; the real-SQLite provenance (migrated store, FIPO-drained) rides the shared harness untouched. Command: direct `node --test` both files + `bash scripts/dev/test-unit.sh --filter=mobile` fresh `--force`. Counts/result: green — direct `tests 10, suites 3, pass 10, fail 0`; lane `Spec Tests: 699 total, 699 passed, 0 failed`. Negative control: a `TEMP-F021-control` arm planted inside the moved wave-1 describe failed `assert.equal(1, 2)` alone (`pass 10, fail 1`), removed and re-proved `pass 10, fail 0`. Biome: error-level clean; tsc: `--noEmit` clean. Independent TEA result: pending.

### F022

**Replace timer-based ordering**

**Status:** Fixed awaiting review. **Severity:** High. **Rule:** H1 (hard-wait).

**Reviewed location:** [apps/mobile/src/services/backup/restore-sqlite.test.ts:538](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/src/services/backup/restore-sqlite.test.ts:538>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** [F021](#f021).

**Issue:** A bare timeout is used to assume background work reached a stage or settled. Under load the assertion can observe an earlier stage.

**Required correction:** Replace every cited bare settling timeout with an explicit deferred signal at the port/read/write/commit boundary the next assertion depends on. Hold the intended in-flight work deliberately, assert the intermediate state, release it and await the actual operation/follow-up completion before cleanup.


**Original source excerpt:**

```typescript
536: /** The planned wall-time settle (the 7.2 recorded I/O-clock-safe settle). */
537: async function settle(): Promise<void> {
538: 	await new Promise((resolve) => setTimeout(resolve, 250));
539: }
540: 
541: describe("Story 7.5 restore over real migrated SQLite (7.5-I01)", () => {
542: 	test("7.5-I01 I45-1 [P0] the full restore over the REAL migrated store: a valid snapshot validates, gates, and replaces as ONE transaction — the post-restore DATABASE count equals the restored rows and replace-NEVER-merge holds — RED: the planned flow module is absent", async () => {
543: 		const flow = await plannedFlow();
```

**Acceptance checks:**

- [x] Each cited ordering assumption is replaced by a named observable stage/completion signal; longer sleeps, repeated flush loops or blanket retries do not close this item.
- [x] Preserve the original FIFO/coalescing/rollback or concurrency scenario and its intermediate-state assertions. The signal must originate from the tested path, not an unrelated timer.
- [x] All gates release in finally, all owned promises settle before resource removal, and the owning wrapper passes with positive executed tests.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/src/services/backup/restore-sqlite.test.ts` — the cited 250 ms `settle()` helper is DELETED (zero `setTimeout` in the file); all 12 former settle sites are re-pointed at observed boundaries installed in `buildScenario`: an observed store FIFO (enqueue-count latch `queueEnqueueCount()`/`untilQueueEnqueues(n)` + active-job `queueIdle()`), an OBSERVED process-level writer core installed as the runtime (`untilCoreSettled()` — serves default-runtime consumers: the drain sentinel and the post-restore final write; tests overriding with their own core keep their lane-reset), and a COMMIT-GATE ENTRY latch (`untilCommitHold(n)`) fired where a COMMIT statement is entered while the gate is armed. Mapping: I45-2's held replace and I45-4-B's mid-window replace and I45-6's two held confirms and I45-7's held save → `untilCommitHold(1)`; I45-4-A's busy run → a local write-ENTRY latch on the faulted port (F016 precedent); I45-4's two negatives (busy-writer replace-not-started; parked observer) → one fixed `drainOne()` setImmediate boundary each (correct-world no-event sits); I45-7's mid-window {m} read → relative `untilQueueEnqueues(before+1)` (the read job provably pooled behind the open transaction) with the post-release settle removed (the awaited `heldSave`/`midGatePromise` are the boundaries); I45-8's final-write bytes and I45-9's composed meta truth → `untilCoreSettled()+queueIdle()`. All I45 assertions byte-identical (the added entry markers never enter any asserted value). Direct file run: `tests 10; pass 10; fail 0`. Command: `bash scripts/dev/test-unit.sh --filter=mobile`. Counts/result: green — `Spec Tests: 699 total, 699 passed, 0 failed` (fresh uncached runs before and after the control). Negative control: a disposable `restore-flow.ts` plant starting the replace WITHOUT draining the writer (the exact drain-before-replace property the settle sites guard) failed I45-4 deterministically through the new boundaries (`pass 9, fail 1` direct run); restored byte-identical before committing. Biome: error-level clean. Independent TEA result: pending.

### F023

**Split the oversized test file**

**Status:** Fixed awaiting review. **Severity:** High. **Rule:** H5 (oversize-test-file).

**Reviewed location:** [apps/mobile/src/strings/content.test.ts:1](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/src/strings/content.test.ts:1>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** [F083](#f083).

**Issue:** The file contains 1161 lines, exceeding the installed 1000-line limit.

**Required correction:** Split this file at coherent existing story/behavior boundaries. Extract reusable setup/builders into a non-test helper only when needed; keep assertions in named tests. Preserve mock evaluation order and filesystem-relative paths in each resulting file.

**Scope:** 1161 reviewed lines. Existing suite boundaries to consider:
No describe/context headings were found; the following existing cases provide starting anchors for subject grouping.

- Line 17: `test("seeded set is non-vacuous: every value a non-empty string, key counter printed", () => {`
- Line 30: `test("frozen NFR-9 error-notice copy is seeded BYTE-EXACT (design §D verbatim map)", () => {`
- Line 59: `test("NFR-10-frozen restore sentence appears exactly once (no accidental duplication)", () => {`
- Line 69: `test("byte-drift guards: no value degrades to '--' em-dash or typographic apostrophe U+2019 (R-006)", () => {`
- Line 85: `test("codes are never user-visible: no value equals or embeds an ERR_* code literal (NFR-9/AC1)", () => {`
- Line 111: `test("keyed lookup: a known key returns its exact string; an unknown key is a TYPE error", () => {`
- Line 143: `test("Story 5.2 CPIN-1: the frozen palate framing cells are seeded BYTE-EXACT (UX-DR6)", () => {`
- Line 172: `test("Story 5.2 CPIN-2: the near-empty CTA is a DISTINCT third key with byte-identical wording; the four error cells stay consumed exactly once", () => {`

**Acceptance checks:**

- [x] Every resulting test file is at most 1000 physical lines; do not meet the limit by minifying, dropping acceptance comments/assertions, or excluding files from discovery.
- [x] Map every original test/story ID to its new file. All original scenarios and assertions still execute, with no skip/only and no zero-work success.
- [x] New render files retain *.render.test.tsx or *.render.test.ts discovery; shared helpers do not register duplicate tests. Verify per-file mock, timer and hook isolation after splitting.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: the 1161-line file split along its two existing subject lines — `apps/mobile/src/strings/content.test.ts` (145 lines; the 6 baseline/table-contract arms: non-vacuity, NFR-9 byte-exact error copy, NFR-10 restore sentence, byte-drift guards, ERR-code non-visibility, keyed-lookup + the `StringKey`/`@ts-expect-error` compile probe) and NEW `apps/mobile/src/strings/content-cpins.test.ts` (1037 lines; the 24 story CPIN arms 5.2→7.6 with the `unknownKeyProbe` const riding in-region). Both files describe-grouped per F083/M4: `describe("string-table baseline contracts (2.2 AC3 + NFR-9/NFR-10)")` and `describe("story CPIN cell pins: byte-exact seeding + consumption (5.2-7.6)")`. Scenario/discovery mapping: H5 split per subject + same-file F083 grouping executed jointly (one verified pass); all 28 test names/assertions byte-preserved (28 = 6 + 22 discovered), order stable within each subject. Command: direct `node --test src/strings/content.test.ts src/strings/content-cpins.test.ts` + `bash scripts/dev/test-unit.sh --filter=mobile`. Counts/result: green — direct `tests 28, suites 2, pass 28, fail 0`; lane `Spec Tests: 699 total, 699 passed, 0 failed` (mobile, fresh `--force`); the CPIN arms keep their consumption checks through the unchanged `en.ts` sibling import. Negative controls: a `TEMP-M4-control` arm planted in EACH file failed under its OWN suite subject (`✖ string-table baseline contracts…` pass 6 fail 1; `✖ story CPIN cell pins…` pass 22 fail 1) — both removed, byte-restore verified via `git diff`. tsc: `--noEmit` clean in all five package projects (mobile/domain/validation/design-tokens/test-utils); biome error-level clean. Independent TEA result: pending.

**Admission follow-up:** The 9416b80 source still exceeded the absolute 1000-physical-line H5 rule in resulting files. The isolated final-candidate correction is recorded in `docs/pr691-tea-final-split-evidence.json`, with exact per-test destination mapping and test-statement byte parity before formatting. Every resulting test file is now below 1000 physical lines after Biome formatting. Runtime validation and independent TEA approval remain pending; prior split-only green tests did not establish this criterion.

### F024

**Make the assertion unconditional and non-vacuous**

**Status:** Fixed awaiting review. **Severity:** High. **Rule:** H3 (conditional-assertion).

**Reviewed location:** [packages/domain/src/palate.test.ts:185](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/packages/domain/src/palate.test.ts:185>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** None.

**Issue:** The output-shape test seeds a smoke tag but checks family claim keys only inside a loop over result.flavor.families. Returning no families skips that contract check while the remaining shape/axis/freeze assertions can pass.

**Required correction:** Assert the exact expected family IDs and cardinality for the seeded smoke-tag input before looping over family claims. Derive expected IDs from the explicit fixture mapping, not from the returned output.

**Nearest preceding test declaration:** line 179: `test("5.1-UNIT-002 P02-3 [P0] the output shape is the locked structured-claims contract 5.2+ consume (guard: keys, axis order, deep freeze)", () => {`. This is a navigation anchor; inspect lexical scope before editing.

**Original source excerpt:**

```typescript
183: 		assert.deepEqual(Object.keys(result), ["flavor", "intensity"]);
184: 		assert.deepEqual(Object.keys(result.flavor), ["families", "leaning"]);
185: 		for (const claim of result.flavor.families) {
186: 			assert.deepEqual(Object.keys(claim), ["family", "observations", "tags"]);
187: 		}
188: 		assert.deepEqual(
189: 			result.intensity.map((claim) => claim.axis),
190: 			[...PALATE_INTENSITY_AXES],
```

**Acceptance checks:**

- [x] An empty families array fails even when all remaining axis assertions pass.
- [x] Preserve the per-claim shape, intensity-axis, immutability and freeze assertions; the correct seeded family set passes.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=@forgetfuldrinker/domain
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `packages/domain/src/palate.test.ts` inside the unchanged `5.1-UNIT-002 P02-3` shape test — a new `assert.deepEqual(result.flavor.families.map((claim) => claim.family), ["smoke"], …)` (exact cardinality + expected family ID from the seeded smoke-tag fixture mapping) now runs BEFORE the preserved per-claim keys loop. Scenario/discovery mapping: same test, same describe, all prior keys/axis/freeze assertions byte-preserved. Command: `bash scripts/dev/test-unit.sh --filter=@forgetfuldrinker/domain`. Counts/result: green — `Spec Tests: 68 total, 68 passed, 0 failed`; `suites 8; pass 68; fail 0` (fresh uncached run). Negative control: a disposable `familyOrder.slice(0, 0)` plant in `packages/domain/src/palate.ts` (empty families, all other assertions intact) failed the run at the new `H3/F024` assertion in P02-3 (`5 failed, 63 passed, 68 total`; the plant also tripped sibling family pins — broad empty-family detection), fully restored before committing (`palate.ts` byte-identical to HEAD). Biome: error-level clean. Independent TEA result: pending.

### F025

**Split the oversized test file**

**Status:** Fixed awaiting review. **Severity:** High. **Rule:** H5 (oversize-test-file).

**Reviewed location:** [packages/domain/src/share-payload.test.ts:1](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/packages/domain/src/share-payload.test.ts:1>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** None.

**Issue:** The file contains 1136 lines, exceeding the installed 1000-line limit.

**Required correction:** Split this file at coherent existing story/behavior boundaries. Extract reusable setup/builders into a non-test helper only when needed; keep assertions in named tests. Preserve mock evaluation order and filesystem-relative paths in each resulting file.

**Scope:** 1136 reviewed lines. Existing suite boundaries to consider:

- Line 158: `describe("share-payload: friend artifact (6.2-UNIT-001 red scaffold)", () => {`
- Line 438: `describe("share-payload: AI templates (6.2-UNIT-002 red scaffold)", () => {`
- Line 746: `describe("share-payload: forbidden content (6.2-UNIT-003 red scaffold, E6-R01 score 9)", () => {`
- Line 880: `describe("share-payload: sparse degradation (6.2-UNIT-004 red scaffold)", () => {`
- Line 980: `describe("share-payload: fail-closed boundary (6.2-UNIT-005 scaffold subset, D9)", () => {`
- Line 1049: `describe("share-payload: purity and fail-closed boundary (6.2-UNIT-005 DEV additions)", () => {`

**Acceptance checks:**

- [x] Every resulting test file is at most 1000 physical lines; do not meet the limit by minifying, dropping acceptance comments/assertions, or excluding files from discovery.
- [x] Map every original test/story ID to its new file. All original scenarios and assertions still execute, with no skip/only and no zero-work success.
- [x] New render files retain *.render.test.tsx or *.render.test.ts discovery; shared helpers do not register duplicate tests. Verify per-file mock, timer and hook isolation after splitting.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=@forgetfuldrinker/domain
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: the 1136-line file splits at the existing describe boundaries — `packages/domain/src/share-payload.test.ts` keeps the friend-artifact, AI-templates, and forbidden-content suites (770 lines), and the NEW `packages/domain/src/share-payload-boundary.test.ts` carries the sparse-degradation, fail-closed-scaffold, and purity suites (276 lines); the shared harness (the per-test `loadComposer` named-RED loader, snap/options builders, resolver label maps, SHORT_MONTHS, VERDICT_LOOP) extracts to the non-test helper `packages/domain/src/share-payload-fixtures.ts` (129 lines). The purity arms' filesystem-relative reads are unchanged (both files share the same directory), and no mock-evaluation order exists (pure per-test loaders). In-file lineage comments record the split on both sides. Every results file is under the 1000-line limit (770/276/129). Scenario/discovery mapping: the same 26 tests across 6 describes, zero assertions changed. Command: `bash scripts/dev/test-unit.sh --filter=@forgetfuldrinker/domain`. Counts/result: green — `Spec Tests: 68 total, 68 passed, 0 failed` (fresh uncached `--force`); direct two-file run `tests 26; suites 6; pass 26; fail 0`; `tsc --noEmit` clean. Negative control: a TEMP planted `shareFriendIntroLoved` cell corruption in the shared fixtures — exactly the arms pinning that byte failed on BOTH sides of the split under their OWN suite subjects (six `U01-*` arms under `friend artifact` plus `U04-3/U04-4` under `sparse degradation`; `8 failed, 18 passed, 26 total`), proving the split preserves independent discovery and full detection teeth through the shared helper; removed byte-identical and re-proved `26 pass`. Biome: error-level clean after one formatting pass. Independent TEA result: pending.

### F026

**Replace timer-based ordering**

**Status:** Fixed awaiting review. **Severity:** High. **Rule:** H1 (hard-wait).

**Reviewed location:** [packages/ui-native/src/components/cta-button.render.test.tsx:198](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/packages/ui-native/src/components/cta-button.render.test.tsx:198>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** [F090](#f090).

**Issue:** Real elapsed time orders the press/release assertion instead of advancing a controlled timer.

**Required correction:** Use the existing Jest fake-clock facilities to control the press duration inside act. Advance the relevant Pressability threshold deterministically, then release the responder and inspect styles/state. Preserve the direct responder contract this test is intentionally exercising.

**Nearest preceding test declaration:** line 170: `test("the pressed secondary steps one up on the surface scale (bgRaised) and never turns amber; release restores the calm surface", async () => {`. This is a navigation anchor; inspect lexical scope before editing.

**Original source excerpt:**

```typescript
196: 		// holding past it makes the release deactivate synchronously.
197: 		await act(async () => {
198: 			await new Promise((resolve) => setTimeout(resolve, 140));
199: 			(control.props.onResponderRelease as (event: never) => void)(gestureEvent);
200: 		});
201: 		const released = StyleSheet.flatten(control.props.style) as Record<string, unknown>;
202: 		expect(released.backgroundColor).toBe(colors.bgSurface);
203: 	});
```

**Acceptance checks:**

- [x] Pressed and released states are both asserted at the intended controlled-clock boundaries, preserving the production threshold and styling expectations.
- [x] No real setTimeout sleep is used to arrange press ordering. Timers and mocks are restored after each case, including failure paths.
- [x] The whole mobile render lane passes; no leaked fake clock affects a sibling suite. Coordinate the separate M5 ordinary-interaction finding without replacing this responder-specific proof.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --render --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `packages/ui-native/src/components/cta-button.render.test.tsx` (the pressed-secondary arm, now inside a `jest.useFakeTimers()` try/finally) — the cited real `setTimeout(resolve, 140)` sleep inside `act` is replaced by `jest.advanceTimersByTime(140)` in a synchronous `act` advance — the press-out is ordered by a CONTROLLED clock past the production `minPressDuration` (130 ms), never real elapsed time. The direct responder contract stays byte-identical (the grant/release probes and the measure stub are the arm's intentional proof; the sibling M5 finding F090's ordinary `fireEvent.press` interactions are untouched); `jest.useRealTimers()` restores the clock in `finally` on every path including assertion failures, so no fake clock leaks to a sibling suite. Scenario/discovery mapping: same single test, same describe, all assertions identical. Command: `bash scripts/dev/test-unit.sh --render --filter=mobile`. Counts/result: green — `Test Suites: 37 passed, 37 total; Tests: 653 passed, 653 total` (fresh uncached run, 10.5 s). Negative control: a disposable zero-advance plant (`jest.advanceTimersByTime(0)` — below the production threshold) failed exactly the released-state assert (`Received: <still-pressed bgRaised>`, `expect(released.backgroundColor).toBe(colors.bgSurface)`; `1 failed, 652 passed, 653 total`), proving the controlled clock gates the release rather than decorating it; restored before committing. Biome: error-level clean after one formatter reflow. Independent TEA result: pending.

### F027

**Replace timer-based ordering**

**Status:** Fixed awaiting review. **Severity:** High. **Rule:** H1 (hard-wait).

**Reviewed location:** [packages/ui-native/src/components/verdict-selector.render.test.tsx:176](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/packages/ui-native/src/components/verdict-selector.render.test.tsx:176>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** [F092](#f092).

**Issue:** Real elapsed time orders the press/release assertion instead of advancing a controlled timer.

**Required correction:** Use the existing Jest fake-clock facilities to control the press duration inside act. Advance the relevant Pressability threshold deterministically, then release the responder and inspect styles/state. Preserve the direct responder contract this test is intentionally exercising.

**Nearest preceding test declaration:** line 152: `test("3.9-C05 [P0] pressed state: capture buttons and filter chips resolve the pressed background through the shared target", async () => {`. This is a navigation anchor; inspect lexical scope before editing.

**Original source excerpt:**

```typescript
174: 			// Pressability defers press-out past its 130 ms minimum press duration.
175: 			await act(async () => {
176: 				await new Promise((resolve) => setTimeout(resolve, 200));
177: 			});
178: 			expect(flatten().backgroundColor).toBeUndefined();
179: 		};
180: 		const capture = render(
181: 			<VerdictSelector mode="capture" options={options} value={null} onSelect={() => {}} />,
```

**Acceptance checks:**

- [x] Pressed and released states are both asserted at the intended controlled-clock boundaries, preserving the production threshold and styling expectations.
- [x] No real setTimeout sleep is used to arrange press ordering. Timers and mocks are restored after each case, including failure paths.
- [x] The whole mobile render lane passes; no leaked fake clock affects a sibling suite. Coordinate the separate M5 ordinary-interaction finding without replacing this responder-specific proof.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --render --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `packages/ui-native/src/components/verdict-selector.render.test.tsx` (the 3.9-C05 pressed-state arm, now inside `jest.useFakeTimers()` try/finally spanning BOTH mounts) — the cited real `setTimeout(resolve, 200)` sleep after `responderRelease` is replaced by `jest.advanceTimersByTime(200)` inside a synchronous `act`: the deferred press-out advances past Pressability's production minimum press duration (130 ms) on a controlled clock, and the reset assert (`backgroundColor` undefined) samples the intended boundary. The real-responder contract stays byte-identical (`fireEvent ... responderGrant/responderRelease` probes unchanged; the sibling M5 finding F092's ordinary interactions untouched); `jest.useRealTimers()` restores the clock in `finally` on every path including assertion failures. Scenario/discovery mapping: same single test, same describe, both mounts (capture + filter) and all assertions identical; the `assertPressed` helper lost its `async` (the wait is now synchronous clock advance — same discovery). Command: `bash scripts/dev/test-unit.sh --render --filter=mobile`. Counts/result: green — `Test Suites: 37 passed, 37 total; Tests: 653 passed, 653 total` (fresh uncached `--force` run, 10.5 s). Negative control: a disposable zero-advance plant (`advanceTimersByTime(0)` — below the threshold) failed exactly the reset assert (`Received: <still-pressed bgRaised #26201A>`, `expect(flatten().backgroundColor).toBeUndefined()`; `1 failed, 652 passed, 653 total`), proving the clock boundary is load-bearing; restored before committing. Biome: error-level clean. Independent TEA result: pending.

### F028

**Split the oversized test file**

**Status:** Fixed awaiting review. **Severity:** High. **Rule:** H5 (oversize-test-file).

**Reviewed location:** [packages/validation/src/taxonomy.test.ts:1](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/packages/validation/src/taxonomy.test.ts:1>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** [F094](#f094).

**Issue:** The file contains 1157 lines, exceeding the installed 1000-line limit.

**Required correction:** Split this file at coherent existing story/behavior boundaries. Extract reusable setup/builders into a non-test helper only when needed; keep assertions in named tests. Preserve mock evaluation order and filesystem-relative paths in each resulting file.

**Scope:** 1157 reviewed lines. Existing suite boundaries to consider:
No describe/context headings were found; the following existing cases provide starting anchors for subject grouping.

- Line 212: `test("S1-starter-exact: FLAVOR_STARTER_10 == §B ten labels exactly (both directions) + a legal lexicon parses green", async () => {`
- Line 227: `test("S2-family-closed: FLAVOR_FAMILIES == §B seven exactly; schema REJECTS all four mutation fixtures", async () => {`
- Line 266: `test("S3-type-keys-exact: SPIRIT_TYPE_KEYS == ten exactly; origin-options missing-key AND invented 11th-key mutations REJECTED", async () => {`
- Line 290: `test("S4-scotch-regions: scotch kind 'region' + options == six pinned regions exactly; invented/missing region REJECTED", async () => {`
- Line 316: `test("S5-style-trio-verbatim: bourbon/rye/americian_single_malt each kind 'style' with options EXACTLY the founder-ruled trio; a state-name mutation REJECTED", async () => {`
- Line 343: `test("S6-rum-set: six pinned countries + Other exactly, 'Agricole' present as a style-kind chip; missing/extra/invented mutations REJECTED", async () => {`
- Line 386: `test("S7-preselect-map: PRESELECT_MAP == EXACTLY {irish→Ireland, japanese→Japan, canadian→Canada}; wrong-country mutation REJECTED", async () => {`
- Line 405: `test("S8-version-required-matrix: per-artifact schema × {missing · '1' · 1.5 · null · <1} ⇒ rejected; legal version 1 passes", async () => {`

**Acceptance checks:**

- [x] Every resulting test file is at most 1000 physical lines; do not meet the limit by minifying, dropping acceptance comments/assertions, or excluding files from discovery.
- [x] Map every original test/story ID to its new file. All original scenarios and assertions still execute, with no skip/only and no zero-work success.
- [x] New render files retain *.render.test.tsx or *.render.test.ts discovery; shared helpers do not register duplicate tests. Verify per-file mock, timer and hook isolation after splitting.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=@forgetfuldrinker/validation
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`; one shared H5/F028+M4/F094 pass). New location: the 1157-line file splits at coherent S-series boundaries — S1-S8 stay in `packages/validation/src/taxonomy.test.ts` (301 lines, the pinned-artifact-exactness suite) and S9-S16 move to the NEW `packages/validation/src/taxonomy-mutations.test.ts` (722 lines, the mutation-acceptance suite); the shared §C/§B harness (loaders, locked-set pins, legal fixtures, setEq/optionNames) extracts to the NON-TEST helper `packages/validation/src/taxonomy-fixtures.ts` (200 lines, import-only — never part of discovery). No mock-evaluation order exists (pure absence-red loaders), and filesystem-relative imports stay identical (`./index.ts` via the helper, same directory). In-file lineage comments record the split + the M4/F094 grouping on both sides. Both results files are under the 1000-line limit (301/722/200). Scenario/discovery mapping: the same 16 tests, zero assertions changed (S9-S16 consumed `assertCustomReject`/`SafeParseOutcome` moved intact with them; one import-line addition `setEq` to the mutations file where S15 needs it). Command: `bash scripts/dev/test-unit.sh --filter=@forgetfuldrinker/validation`. Counts/result: green — `Spec Tests: 21 total, 21 passed, 0 failed` (fresh uncached `--force`); direct two-file run `tests 16; suites 2; pass 16; fail 0`; mobile/domain lanes green (`699`/`68`); `tsc --noEmit` clean. Negative control: the TEMP starter-pin drift (F094's control, shared run) failed ONLY the consuming arm under its suite subject while the other file stayed green — the split preserves per-file independence and full detection teeth. Biome: error-level clean after one formatting pass. Independent TEA result: pending.

### F029

**Replace timer-based ordering**

**Status:** Fixed awaiting review. **Severity:** High. **Rule:** H1 (hard-wait).

**Reviewed location:** [scripts/tests/test-t3-manager.sh:86](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/scripts/tests/test-t3-manager.sh:86>).
**Additional cited lines:** 105, 130, 144, 158.
**Same-file findings:** None.

**Issue:** Fixed one-second sleeps substitute for child-process/listener readiness before manager assertions. Slow startup can race the checks.

**Required correction:** Replace each fixed sleep used for process/listener readiness with an observable readiness condition for the exact owned child, socket or marker. Poll only as needed under one bounded deadline, failing with the observed condition on timeout.


**Original source excerpt:**

```bash
84: duplicate_pid=$!
85: PIDS+=("${duplicate_pid}")
86: sleep 1
87: if manager status >"${TMP}/duplicate.out" 2>&1; then fail 'duplicate exact process was accepted'; fi
88: kill -- "-${duplicate_pid}"
89: wait "${duplicate_pid}" 2>/dev/null || true
90: PIDS=()
91: manager status >/dev/null
```

**Acceptance checks:**

- [x] Each cited wait advances only after the required child/listener condition is true; one elapsed second is never evidence of readiness.
- [x] The timeout path fails explicitly, preserves manager behavior assertions and cleans only test-owned processes/files.
- [x] The integration wrapper passes with positive test counters. A controlled never-ready condition reaches the bounded failure path without touching shared services.

**Owning validation command:**

```bash
bash scripts/dev/test-integration.sh
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `scripts/tests/test-t3-manager.sh` — all five cited sleeps (86/105/130/144/158; now 113/132/157/171/185–186) are replaced by two bounded readiness helpers: `wait_for_cmdline <pid> <needle>` (100×0.1 s poll of `/proc/<pid>/cmdline` until the OWNED child's argv carries the FAKE fixture path — exec-complete observable; timeout names the last observed cmdline or unreadable state) and `wait_for_port <port>` (100×0.1 s TCP probe of `127.0.0.1:<port>`; timeout names port + budget). Site mapping: duplicate FAKE_HANG child (never binds) + telemetry child + forged-argv child + hung exact child → `wait_for_cmdline`; the foreign python `http.server` listener and the hung-child health listener → `wait_for_port`; the hung-exact site holds BOTH conditions. Zero `sleep 1` remains (`grep -c "sleep 1$"` = 0); pairs are ordered observation-then-assert with the file's pre-existing 20 s manager-status deadline loop and PASS-line contract untouched. Scenario/discovery mapping: same six manager behaviors, same PASS line, all assertions unchanged. Command: `bash scripts/dev/test-integration.sh`. Counts/result: direct `bash scripts/tests/test-t3-manager.sh` green (`PASS [T3 manager]: idempotence, locking, executable identity, stale metadata, listener ownership, and safe stop`, ~20 s); wrapper INTEGRATION: PASS (real 5m49.665s) including `PASS [test-t3-manager.sh]` (confirmed in two consecutive full-suite runs), run with `DEVCONTAINER_QUALIFICATION_BASE=4cd5051` isolating the remediation diff because the DEFAULT base (origin/main `7d48f73`) halts at `check-devcontainer-qualification.sh` on the PRE-EXISTING branch-wide condition: the reconciled base candidate `4cd5051`'s own `package.json`/`pnpm-lock.yaml`/`apps/mobile/package.json`/`packages/validation/package.json` changes require devcontainer-qualification evidence that is pending on the governed host (no Docker in the remediation container; the receipt directory holds no receipt for the reconciled tree — that receipt is the standing final-admission obligation, independent of this finding; also materialized the ignored `.opencode/commands` BMAD state via the tracked installer so `test-bmad-toolchain.sh` runs live here, with the installer's tracked `_bmad/**` timestamp churn reverted). This wrapper run also surfaced and fixed two type regressions from the F008/F014/F022 deliveries (turbo `typecheck` AC5): `SnapshotWriteRequest` imported from `queue.ts` instead of its owner `atomicity.ts` (F008/F014) and the F022 kit members missing from the `SqliteScenario` type — corrected in the typecheck follow-up commit with mobile Node lane green (`Spec Tests: 699 total, 699 passed, 0 failed`) and `turbo run typecheck` 6/6 green. Negative control: a disposable `sleep 30` child (marked `TEMP-F029-NEGATIVE-CONTROL`) planted in place of the foreign `http.server` launcher — a never-ready listener — failed the suite EXPLICITLY at the bounded path (`FAIL [T3 manager]: owned listener on 127.0.0.1:35351 never became ready within the 10s readiness budget`, exit 1, real 18.781 s) with the trap cleaning only owned PIDs/temp, then was restored byte-identical and the suite re-proved green. `bash -n` clean. Independent TEA result: pending.

### F030

**Use the available user-level interaction API**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M5 (low-level-event-dispatch).

**Reviewed location:** [apps/mobile/app/(tabs)/_layout.render.test.tsx:105](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/app/(tabs)/_layout.render.test.tsx:105>).
**Additional cited lines:** 128, 132, 138, 149, 176, 179, 211.
**Same-file findings:** None.

**Issue:** Ordinary presses or text entry are dispatched through fireEvent, bypassing the user interaction sequence. The reviewed suite already imports and uses RNTL userEvent (for example flavor-tagging.render.test.tsx:163 and distillery-picker.render.test.tsx).

**Required correction:** Audit all cited dispatch sites and the rest of this file. Convert ordinary presses, typing and clearing to awaited userEvent actions supported by the installed held RNTL version. Keep raw events only where the test explicitly exercises a responder, lifecycle, synthetic event or non-interactive negative contract that userEvent cannot represent.

**Nearest preceding test declaration:** line 97: `test("S3-settings-door (L2 half): the ⚙ press records router.push('/settings') — the sole settings door", async () => {`. This is a navigation anchor; inspect lexical scope before editing.

**Original source excerpt:**

```typescript
103: 		const action = screen.getAllByTestId("global-header-action")[0]!;
104: 		await act(() => {
105: 			fireEvent.press(action);
106: 		});
107: 		const pushes = __control.calls.filter((c) => c.method === "push" && c.args[0] === "/settings");
108: 		expect(pushes).toHaveLength(1);
109: 	});
110: 
```

**Acceptance checks:**

- [x] Ordinary actions await their full interaction sequence before outcome assertions. Preserve callback counts, accessibility queries, disabled states and interaction intent.
- [x] Document retained raw-event sites individually with the native/synthetic contract they prove; do not bulk-replace responder/layout/scroll events.
- [x] Keep existing RNTL and React/RN versions. Verify local declarations and existing userEvent examples; handle fake timers through the supported adapter without introducing wall-clock sleeps.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --render --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/app/(tabs)/_layout.render.test.tsx` — EVERY ordinary press in the file converts to the held-RNTL userEvent house idiom (the flavor-tagging/distillery-picker precedent: `import { userEvent }` from RNTL, `const user = userEvent.setup()`, `await user.press(el)` — the awaited user-level action owns its act wrapper, so the old `await act(() => { fireEvent.press(el) })` double-act blocks are removed with it): S3's ⚙ settings door (1), S3b's four fast-press dedupe steps, S4's two active-tab reselects, S5's inactive-tab press — all eight cited dispatch sites plus the whole-file audit, leaving ZERO `fireEvent` usages and dropping it from the import. No responder/layout/scroll/lifecycle or synthetic-negatives existed in this file (nothing raw retained; no bulk-replacement outside ordinary presses); no timer work is involved (no fake-clock change, no wall-clock sleeps introduced — the retained `act(() => { __control.setSegments/focus })` calls are the mocked-router §F harness channel, not user interactions). RNTL/React/RN versions untouched. Scenario/discovery mapping: same five arms (S2/S3/S3b/S4/S5), same describe, all assertions and callback-count expectations byte-identical. Command: `bash scripts/dev/test-unit.sh --render --filter=mobile`. Counts/result: green — `Test Suites: 37 passed, 37 total; Tests: 653 passed, 653 total` (fresh uncached `--force` run); direct `_layout` pair `2 suites; 14 passed, 14 total` re-proved after the control restore. Negative control: a TEMP `disabled` on the REAL ⚙ `Pressable` in `packages/ui-native/src/components/global-header.tsx` (onPress preserved) — the awaited `user.press` RESPECTED the pressability state (no handler fired) and S3 + S3b failed at their pinned push-count asserts (`expect(pushes).toHaveLength(1)` — received 0), the EXACT false-proof class the finding names: the raw `fireEvent.press` dispatch bypasses disabled/pressability and would still have called `onPress` (green) — the user-level pipeline is provably load-bearing; the plant was restored byte-identical (`git checkout`, empty diff vs HEAD) before committing. Biome: error-level clean. Independent TEA result: pending.

### F031

**Use the available user-level interaction API**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M5 (low-level-event-dispatch).

**Reviewed location:** [apps/mobile/app/(tabs)/catalog.render.test.tsx:229](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/app/(tabs)/catalog.render.test.tsx:229>).
**Additional cited lines:** 311, 477, 482, 501, 503, 519, 560, 564, 584, 603, 732, 736, 740, 744, 746, 762, 766, 769, 772, 775, 802, 808, 818, 820, 822, 826, 827, 839, 910, 926, 931, 934, 938, 939, 962, 966, 970, 971, 976, 977, 990, 991, 1008, 1022, 1030, 1036, 1059, 1071, 1219, 1220, 1224, 1273, 1274, 1325, 1326, 1336, 1385, 1433, 1437, 1446, 1447, 1469, 1470, 1512, 1565, 1616, 1617, 1623, 1626, 1653, 1661, 1662, 1717, 1737, 1742, 1743, 1779, 2016, 2058, 2164, 2179.
**Same-file findings:** [F001](#f001).

**Issue:** Ordinary presses or text entry are dispatched through fireEvent, bypassing the user interaction sequence. The reviewed suite already imports and uses RNTL userEvent (for example flavor-tagging.render.test.tsx:163 and distillery-picker.render.test.tsx).

**Required correction:** Audit all cited dispatch sites and the rest of this file. Convert ordinary presses, typing and clearing to awaited userEvent actions supported by the installed held RNTL version. Keep raw events only where the test explicitly exercises a responder, lifecycle, synthetic event or non-interactive negative contract that userEvent cannot represent.

**Nearest preceding test declaration:** line 203: `test("4.1-C02 [P1] each row is one accessible whole-row button with word Verdict, optional Origin, target floor, and ID-only navigation", async () => {`. This is a navigation anchor; inspect lexical scope before editing.

**Original source excerpt:**

```typescript
227: 		// scopes to the row itself — same assertion, row-scoped lookup.
228: 		expect(within(row).getByText("⭐").props.accessible).toBe(false);
229: 		fireEvent.press(row);
230: 		expect(__control.calls).toEqual([{ method: "push", args: ["/entry/fixt-a"] }]);
231: 	});
232: 
233: 	test("4.1-C03 [P1] every focus performs exactly one read and late blur/unmount results cannot update state", async () => {
234: 		let resolveLate!: (rows: typeof fixtureRows) => void;
```

**Acceptance checks:**

- [x] Ordinary actions await their full interaction sequence before outcome assertions. Preserve callback counts, accessibility queries, disabled states and interaction intent.
- [x] Document retained raw-event sites individually with the native/synthetic contract they prove; do not bulk-replace responder/layout/scroll events.
- [x] Keep existing RNTL and React/RN versions. Verify local declarations and existing userEvent examples; handle fake timers through the supported adapter without introducing wall-clock sleeps.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --render --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/app/(tabs)/catalog.render.test.tsx` — 81 ordinary dispatch sites across 30 tests convert to the held-RNTL userEvent idiom (13.3.3, verified against installed local declarations): all 55 `fireEvent.press` sites (rows/doorways, verdict chips, All/Clear CTAs, retry, tab action, the 5.4 claim rows; incl. the three multiline presses and the `for (…verdict…) fireEvent.press` loop arm → `{ await user.press(chip(verdict)) }`) become `await user.press(…)`; all 26 ordinary `fireEvent.changeText` sites become `await user.clear(…); await user.type(…)` (wholesale-replace semantics preserved — clear+type, never append; per-char typing respects the TextInput maxLength, same visible outcome for every 120-cap arm); each affected test creates one `const user = userEvent.setup()`. RETAINED-RAW, individually documented at the sites (3): the `>maxLength` bulk `changeText(field, overCap)` (a synthetic event userEvent cannot emit — it alone drives the page's DEFENSIVE truncation half of the twice-enforced 120 cap) and the two `fireEvent.scroll(FlatList…, {contentOffset})` uses inside the `fireScroll` trial helpers (synthetic native-virtualized momentum events userEvent cannot express — the FR-16 offset-capture machinery). No responder/layout/lifecycle sites beyond those; RNTL/React/RN versions untouched; no timers involved anywhere. Scenario/discovery mapping: all 45 tests in the file, same describes, every assertion and read-census expectation byte-identical. Command: `bash scripts/dev/test-unit.sh --render --filter=mobile`. Counts/result: green — `Test Suites: 37 passed, 37 total; Tests: 653 passed, 653 total` (fresh uncached `--force`); direct file `45 passed, 45 total` (re-proved after the control restore); `tsc --noEmit` clean. Negative control: a TEMP `disabled` on the REAL catalog ✕ Pressable in `apps/mobile/app/(tabs)/catalog.tsx` (onPress preserved) — the awaited `user.press` RESPECTED the pressability state and the suite failed at exactly the two ✕-dependent arms — `4.2-C03` (✕ empties/restores/dismisses) and `4.3-C04` (the clear step of the AND-matrix arm) — `2 failed, 43 passed, 45 total`, the exact false-proof class the finding names (raw `fireEvent.press` would still invoke `clearSearch` through `disabled` and turn green); restored via checkout byte-identical (empty diff vs HEAD) and the file re-proved `45 passed, 45 total`. Biome: error-level clean (one formatter pass expanded the RNTL import). Independent TEA result: pending.

### F032

**Use the available user-level interaction API**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M5 (low-level-event-dispatch).

**Reviewed location:** [apps/mobile/app/(tabs)/palate.render.test.tsx:567](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/app/(tabs)/palate.render.test.tsx:567>).
**Additional cited lines:** 757, 774, 1271, 1479, 1490, 1522, 1543, 1620, 1641, 1657, 1672, 1691, 1704, 1905, 1996, 2052, 2088, 2188.
**Same-file findings:** [F002](#f002).

**Issue:** Ordinary presses or text entry are dispatched through fireEvent, bypassing the user interaction sequence. The reviewed suite already imports and uses RNTL userEvent (for example flavor-tagging.render.test.tsx:163 and distillery-picker.render.test.tsx).

**Required correction:** Audit all cited dispatch sites and the rest of this file. Convert ordinary presses, typing and clearing to awaited userEvent actions supported by the installed held RNTL version. Keep raw events only where the test explicitly exercises a responder, lifecycle, synthetic event or non-interactive negative contract that userEvent cannot represent.

**Nearest preceding test declaration:** line 553: `test("5.2-COMP-001 C01-3 [P0] Near-empty (1–2): statement + counts line + exactly ONE CtaButton [Log a pour] → /log/new; NO headline, NO claims — RED: nothing renders", async () => {`. This is a navigation anchor; inspect lexical scope before editing.

**Original source excerpt:**

```typescript
565: 		expect(ctas[0]?.props.variant).toBe("empty-state");
566: 		expect(ctas[0]?.props.label).toBe(NEAR_EMPTY_CTA);
567: 		fireEvent.press(screen.getByRole("button", { name: NEAR_EMPTY_CTA }));
568: 		expect(__control.calls).toEqual([{ method: "push", args: ["/log/new"] }]);
569: 		// NO headline, NO claims, NO context lines.
570: 		expect(screen.queryByText(/From your|Early signal from/)).toBeNull();
571: 		expect(screen.queryByText(KEPT_FAMILY)).toBeNull();
572: 		expect(screen.queryByText(BELOW_FLOOR_FAMILY)).toBeNull();
```

**Acceptance checks:**

- [x] Ordinary actions await their full interaction sequence before outcome assertions. Preserve callback counts, accessibility queries, disabled states and interaction intent.
- [x] Document retained raw-event sites individually with the native/synthetic contract they prove; do not bulk-replace responder/layout/scroll events.
- [x] Keep existing RNTL and React/RN versions. Verify local declarations and existing userEvent examples; handle fake timers through the supported adapter without introducing wall-clock sleeps.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --render --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/app/(tabs)/palate.render.test.tsx` — all 19 `fireEvent.press` sites across 18 tests convert to `await user.press(…)` with one `const user = userEvent.setup()` per affected test (zero `fireEvent` remains; the import drops it); the two non-interactive NEGATIVE-probe arms keep their exact zero-push/zero-write semantics through the user-level tap (verified against the installed 13.3.3 source: `user.press` delegates to host parents exactly as `fireEvent`'s handler walk does — claim-row child-Text presses reach the claim Pressable, and non-claim row presses land on their nearest responder, changing nothing the pinned negatives observe), and the two comments that NAMED `fireEvent` as the probe now name the user-level press. ONE observation-timing correction with an in-file reason (5.5-C01-8): the planted dismissal-write failure now REJECTS ON A CONTROLLED DEFERRED — the user-sequenced press drains its own event cascade, so an immediately-rejected write would already have reverted the optimistic hide inside `await user.press`; holding the rejection re-observes the SAME pinned sequence (optimistic hide visible while the write is held → revert on reject while the epoch is current → flag absent → exactly ONE write → no auto-retry) with every assertion byte-identical. No responder/layout/scroll/lifecycle dispatch sites existed; no timers introduced anywhere; RNTL/React/RN untouched. Scenario/discovery mapping: all 58 tests in the file, same describes. Command: `bash scripts/dev/test-unit.sh --render --filter=mobile`. Counts/result: green — `Test Suites: 37 passed, 37 total; Tests: 653 passed, 653 total` (fresh uncached `--force`); direct file `58 passed, 58 total` (re-proved after the control restore); `tsc --noEmit` clean. Negative control: a TEMP `disabled` on the shared `CtaButton` host (`packages/ui-native/src/components/cta-button.tsx`, onPress preserved) — the awaited `user.press` refused the disabled control and exactly the two CTA-dependent arms failed — `5.2-COMP-001 C01-3` (near-empty [Log a pour] → push never recorded) and `5.5-COMP-001 C01-3` (milestone CTA → `/settings` push never recorded) — `2 failed, 56 passed`, the exact false-proof class the finding names (raw `fireEvent.press` bypasses `disabled` and would still call `onPress`); restored byte-identical (empty diff vs HEAD) and re-proved `58 passed, 58 total`. Biome: error-level clean (one formatter pass removed a stray trailing blank). Independent TEA result: pending.

### F033

**Use the available user-level interaction API**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M5 (low-level-event-dispatch).

**Reviewed location:** [apps/mobile/app/_layout.render.test.tsx:129](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/app/_layout.render.test.tsx:129>).
**Additional cited lines:** 195.
**Same-file findings:** None.

**Issue:** Ordinary presses or text entry are dispatched through fireEvent, bypassing the user interaction sequence. The reviewed suite already imports and uses RNTL userEvent (for example flavor-tagging.render.test.tsx:163 and distillery-picker.render.test.tsx).

**Required correction:** Audit all cited dispatch sites and the rest of this file. Convert ordinary presses, typing and clearing to awaited userEvent actions supported by the installed held RNTL version. Keep raw events only where the test explicitly exercises a responder, lifecycle, synthetic event or non-interactive negative contract that userEvent cannot represent.

**Nearest preceding test declaration:** line 120: `test("retry: TRY AGAIN re-invokes the init seam; a successful retry re-routes — the RETIRED placeholder is NO MORE", async () => {`. This is a navigation anchor; inspect lexical scope before editing.

**Original source excerpt:**

```typescript
127: 		});
128: 		await act(async () => {
129: 			fireEvent.press(screen.getByText(strings.errorStoreReadAction));
130: 		});
131: 		expect(mockInit).toHaveBeenCalledTimes(2);
132: 		await act(async () => {
133: 			defers[1]?.resolve({ ok: true, runtime: FAKE_RUNTIME });
134: 		});
```

**Acceptance checks:**

- [x] Ordinary actions await their full interaction sequence before outcome assertions. Preserve callback counts, accessibility queries, disabled states and interaction intent.
- [x] Document retained raw-event sites individually with the native/synthetic contract they prove; do not bulk-replace responder/layout/scroll events.
- [x] Keep existing RNTL and React/RN versions. Verify local declarations and existing userEvent examples; handle fake timers through the supported adapter without introducing wall-clock sleeps.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --render --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/app/_layout.render.test.tsx` — both cited `fireEvent.press` sites (the boot-failure `Try again` recovery action at the reviewed 129/195) convert from `await act(async () => { fireEvent.press(…) })` double-act blocks to `await user.press(…)` (the user-level action owns its act wrapper), one `const user = userEvent.setup()` per affected test; `fireEvent` drops out of the import — the file's whole-file audit found NO other dispatch sites (no typing/scroll/responder sites; nothing raw retained). No timer work; RNTL/React/RN untouched. Scenario/discovery mapping: same 9 retry/journey arms, same describe, all assertions byte-identical. Command: `bash scripts/dev/test-unit.sh --render --filter=mobile`. Counts/result: green — `Test Suites: 37 passed, 37 total; Tests: 653 passed, 653 total` (fresh uncached `--force`); direct file `9 passed, 9 total` re-proved after the control restore; `tsc --noEmit` clean. Negative control: a TEMP `disabled` on the shared `QuietError` recovery action (`packages/ui-native/src/components/quiet-error.tsx`, onPress preserved) — the awaited `user.press` refused the disabled control and both retry arms failed (retry re-invocation never fired: `retry: TRY AGAIN re-invokes the init seam…` and `retry again: a 2nd failed init…` — `2 failed, 7 passed, 9 total`), the exact false-proof class the finding names (raw `fireEvent.press` bypasses `disabled`); restored via checkout byte-identical (empty diff vs HEAD) and re-proved `9 passed, 9 total`. Biome: error-level clean. Independent TEA result: pending.

### F034

**Use the available user-level interaction API**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M5 (low-level-event-dispatch).

**Reviewed location:** [apps/mobile/app/_layout.taxonomy-journey.render.test.tsx:143](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/app/_layout.taxonomy-journey.render.test.tsx:143>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** None.

**Issue:** Ordinary presses or text entry are dispatched through fireEvent, bypassing the user interaction sequence. The reviewed suite already imports and uses RNTL userEvent (for example flavor-tagging.render.test.tsx:163 and distillery-picker.render.test.tsx).

**Required correction:** Audit all cited dispatch sites and the rest of this file. Convert ordinary presses, typing and clearing to awaited userEvent actions supported by the installed held RNTL version. Keep raw events only where the test explicitly exercises a responder, lifecycle, synthetic event or non-interactive negative contract that userEvent cannot represent.

**Nearest preceding test declaration:** line 124: `test('shape ${shapeId}: retry press re-validates the TAXONOMY stage (init seam NOT re-invoked) ⇒ success proceeds — QuietError unmounted, replace recorded', async () => {`. This is a navigation anchor; inspect lexical scope before editing.

**Original source excerpt:**

```typescript
141: 			};
142: 			await act(async () => {
143: 				fireEvent.press(screen.getByText(cellText(pins.actionKey)));
144: 			});
145: 			expect(mockInit.mock.calls.length).toBe(initCallsAfterFailure); // stage-keyed retry (LIVE_SHAPE B shares the store code — init must NOT re-run)
146: 			await waitFor(
147: 				() => {
148: 					expect(screen.queryByTestId("quiet-error")).toBeNull();
```

**Acceptance checks:**

- [x] Ordinary actions await their full interaction sequence before outcome assertions. Preserve callback counts, accessibility queries, disabled states and interaction intent.
- [x] Document retained raw-event sites individually with the native/synthetic contract they prove; do not bulk-replace responder/layout/scroll events.
- [x] Keep existing RNTL and React/RN versions. Verify local declarations and existing userEvent examples; handle fake timers through the supported adapter without introducing wall-clock sleeps.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --render --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/app/_layout.taxonomy-journey.render.test.tsx` — the cited (`getByText(cellText(pins.actionKey))`) user press converts from its `await act(async () => { fireEvent.press(…) })` double-act block to `await user.press(…)` (RNTL 13.3.3 host-parent delegation, the F032-verified class); `fireEvent` drops from the import (the whole-file audit found no other dispatch sites; nothing raw retained, no timers involved). Both taxonomy-journey retry arms (LIVE_SHAPE A and B) keep the pinned stage-keyed retry semantics: retry re-validates the taxonomy stage with the init seam NOT re-invoked, then success proceeds. Scenario/discovery mapping: same 6 arms/tests, same describe, all assertions byte-identical. Command: `bash scripts/dev/test-unit.sh --render --filter=mobile`. Counts/result: green — `Test Suites: 37 passed, 37 total; Tests: 653 passed, 653 total` (fresh uncached `--force`); direct file `6 passed, 6 total` re-proved after the control restore; `tsc --noEmit` clean. Negative control: a TEMP `disabled` on the shared `QuietError` recovery action (`packages/ui-native/src/components/quiet-error.tsx`, onPress preserved) — the awaited `user.press` refused the disabled control and BOTH retry arms failed (the taxonomy re-validation never fired: shape A + shape B, `2 failed, 4 passed, 6 total`), the exact false-proof class (raw `fireEvent.press` bypasses `disabled`); restored via checkout byte-identical and re-proved `6 passed, 6 total`. Biome: error-level clean. Independent TEA result: pending.

### F035

**Use the available user-level interaction API**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M5 (low-level-event-dispatch).

**Reviewed location:** [apps/mobile/app/entry/\[id\].render.test.tsx:925](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/app/entry/[id].render.test.tsx:925>).
**Additional cited lines:** 1244, 1262, 1336.
**Same-file findings:** [F003](#f003), [F004](#f004).

**Issue:** Ordinary presses or text entry are dispatched through fireEvent, bypassing the user interaction sequence. The reviewed suite already imports and uses RNTL userEvent (for example flavor-tagging.render.test.tsx:163 and distillery-picker.render.test.tsx).

**Required correction:** Audit all cited dispatch sites and the rest of this file. Convert ordinary presses, typing and clearing to awaited userEvent actions supported by the installed held RNTL version. Keep raw events only where the test explicitly exercises a responder, lifecycle, synthetic event or non-interactive negative contract that userEvent cannot represent.

**Nearest preceding test declaration:** line 875: `test("4.6-C02 [P1] not-found commit (T2) renders the full-page Quiet Error 'This entry can't be found.' + Back — never the placeholder, never blank, never the internal code; message-then-Back; Back routes back", async () => {`. This is a navigation anchor; inspect lexical scope before editing.

**Original source excerpt:**

```typescript
923: 		// Exactly one recovery control inside the error surface: Back routes back.
924: 		const errorRegion = screen.getByTestId("quiet-error");
925: 		fireEvent.press(
926: 			within(errorRegion).getByRole("button", { name: strings.errorEntryNotFoundAction }),
927: 		);
928: 		expect(__control.calls[__control.calls.length - 1]).toEqual({ method: "back", args: [] });
929: 	});
930: 
```

**Acceptance checks:**

- [x] Ordinary actions await their full interaction sequence before outcome assertions. Preserve callback counts, accessibility queries, disabled states and interaction intent.
- [x] Document retained raw-event sites individually with the native/synthetic contract they prove; do not bulk-replace responder/layout/scroll events.
- [x] Keep existing RNTL and React/RN versions. Verify local declarations and existing userEvent examples; handle fake timers through the supported adapter without introducing wall-clock sleeps.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --render --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`, code commit `eccae90`). New location: `apps/mobile/app/entry/[id].render.test.tsx` — all four cited dispatch sites convert to `await user.press(…)` with a local `const user = userEvent.setup()`: the 4.6-T2b error-surface Back (the within(errorRegion) getByRole button multiline press), the 4.6-C05 Share tap, the 4.6-C05 Edit tap, and the 4.6-C08 return-from-Edit handoff tap; `fireEvent` drops from the import (whole-file audit: no other dispatch sites; nothing raw retained; no timers involved). All pinned encodings, push semantics, and referentially-stable-closure expectations unchanged. Scenario/discovery mapping: all 27 tests, same describe, assertions byte-identical. Command: `bash scripts/dev/test-unit.sh --render --filter=mobile`. Counts/result: green — `Test Suites: 37 passed, 37 total; Tests: 653 passed, 653 total` (fresh uncached `--force`); direct file `27 passed, 27 total` re-proved after the control restore; `tsc --noEmit` clean. Negative control: a TEMP `disabled` on the shared `ActionBar` action chip (`packages/ui-native/src/components/action-bar.tsx`, onPress preserved) — the awaited `user.press` refused the disabled control and exactly the three ActionBar-dependent arms failed (4.6-C05 Share push, 4.6-C05 Edit push, 4.6-C08 return-from-Edit handoff — the pushes never recorded; `3 failed, 24 passed, 27 total`), the exact false-proof class (raw `fireEvent.press` bypasses `disabled`); restored via checkout byte-identical and re-proved `27 passed, 27 total`. Biome: error-level clean. Independent TEA result: pending.

### F036

**Use the available user-level interaction API**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M5 (low-level-event-dispatch).

**Reviewed location:** [apps/mobile/app/entry/\[id\]/edit.render.test.tsx:651](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/app/entry/[id]/edit.render.test.tsx:651>).
**Additional cited lines:** 661, 666, 671, 675, 770, 789, 809, 824, 843, 857, 868, 887, 900, 1006, 1200, 1217, 1239, 1258, 1262, 1297, 1299, 1335, 1596, 1616, 1617, 1642, 1659, 1660, 1661, 1685, 1687, 1699, 1726, 1730, 1737, 1749, 1750, 1770, 1771, 1799, 1800, 1822, 1826, 1857, 1861, 1886, 1902, 1903, 1904, 1930, 1932, 1938, 1969, 1975, 1976, 2004, 2008, 2041, 2045, 2059, 2082, 2083, 2096, 2126, 2157, 2163, 2181, 2214.
**Same-file findings:** [F005](#f005).

**Issue:** Ordinary presses or text entry are dispatched through fireEvent, bypassing the user interaction sequence. The reviewed suite already imports and uses RNTL userEvent (for example flavor-tagging.render.test.tsx:163 and distillery-picker.render.test.tsx).

**Required correction:** Audit all cited dispatch sites and the rest of this file. Convert ordinary presses, typing and clearing to awaited userEvent actions supported by the installed held RNTL version. Keep raw events only where the test explicitly exercises a responder, lifecycle, synthetic event or non-interactive negative contract that userEvent cannot represent.

**Nearest preceding test declaration:** line 638: `test("4.7-C04 [P1] type-aware name placeholder until touched: composes entryNameFallback with the CURRENT type label; recomposes on an untouched re-key; freezes after input; clearing to empty is accepted", async () => {`. This is a navigation anchor; inspect lexical scope before editing.

**Original source excerpt:**

```typescript
649: 		expect(textInputs47()[0]!.placeholder).toBe(placeholderFor("Scotch"));
650: 		// T4: an untouched re-key recomposes the placeholder to the NEW type.
651: 		fireEvent.press(screen.getByLabelText("Rum"));
652: 		expect(textInputs47()[0]!.placeholder).toBe(placeholderFor("Rum"));
653: 		// Until-touched: the first input removes the hint — the field carries the
654: 		// user's value. Wave-1 remediation pin: the FREEZE is asserted, not
655: 		// presumed — the placeholder is absent after input and a type-chip
656: 		// interaction after input must never resurrect it (a dropped
```

**Acceptance checks:**

- [x] Ordinary actions await their full interaction sequence before outcome assertions. Preserve callback counts, accessibility queries, disabled states and interaction intent.
- [x] Document retained raw-event sites individually with the native/synthetic contract they prove; do not bulk-replace responder/layout/scroll events.
- [x] Keep existing RNTL and React/RN versions. Verify local declarations and existing userEvent examples; handle fake timers through the supported adapter without introducing wall-clock sleeps.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --render --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/app/entry/[id]/edit.render.test.tsx` — 67 ordinary sites convert to awaited userEvent actions: every ordinary press (`await user().press(…)`) incl. the multiline quiet-error Back, type chips, verdict options, Save taps, and the drill-in exit; every typing site (`await user().clear/type(…)`) over three NEW labeled-host queries (`nameFieldHost`/`notesFieldHost`/`priceFieldHost` via `getByLabelText` — the UNSAFE type-lookup nodes fail RNTL 13.3.3's host-TextInput check, verified against the installed `user-event` source) with wholesale-replace semantics (clear+type; an empty changeText becomes a single clear); the module-scope `user()` helper returns a fresh config-stateless `userEvent.setup()` per call, avoiding per-test scope placement entirely. RETAINED-RAW, documented at each site: the 4.8-C04 S9 arm's Save+exit presses (the ENQUEUED-NOT-YET-STARTED interleaving oracle — an awaited user press drains the write queue on its own cascade, making the zero-statement census unprovable; the arm comment is extended with the M5 reason), the two BipolarSlider `accessibilityAction` dispatches (an AT/synthetic contract RNTL 13.3.3 has no user API for), the `layout` lifecycle dispatches (the 4.8 layout-blanket arms), and the focus/blur lifecycle drives (the keyboard seams). No responder/scroll/lifecycle site is bulk-replaced; no timers introduced; RNTL/React/RN untouched. Scenario/discovery mapping: all 50 tests, same describes, assertions byte-identical. Command: `bash scripts/dev/test-unit.sh --render --filter=mobile`. Counts/result: green — `Test Suites: 37 passed, 37 total; Tests: 653 passed, 653 total` (fresh uncached `--force`); direct file `50 passed, 50 total` re-proved after the control restore; `tsc --noEmit` clean. Negative control: a TEMP `disabled` on the shared `VerdictSelector` option host (`packages/ui-native/src/components/verdict-selector.tsx`, onPress preserved) — the awaited `user().press` refused the disabled control and the verdict-tap arm failed (4.7-C06 field independence: the verdict change never fired; `1 failed, 49 passed`), the exact false-proof class (raw `fireEvent.press` bypasses `disabled`); restored via checkout byte-identical (empty diff) and re-proved `50 passed, 50 total`. Biome: error-level clean after one formatter pass. Independent TEA result: pending.

### F037

**Use the available user-level interaction API**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M5 (low-level-event-dispatch).

**Reviewed location:** [apps/mobile/app/entry/\[id\]/real-save-wiring.render.test.tsx:151](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/app/entry/[id]/real-save-wiring.render.test.tsx:151>).
**Additional cited lines:** 153, 181, 182, 205, 206.
**Same-file findings:** None.

**Issue:** Ordinary presses or text entry are dispatched through fireEvent, bypassing the user interaction sequence. The reviewed suite already imports and uses RNTL userEvent (for example flavor-tagging.render.test.tsx:163 and distillery-picker.render.test.tsx).

**Required correction:** Audit all cited dispatch sites and the rest of this file. Convert ordinary presses, typing and clearing to awaited userEvent actions supported by the installed held RNTL version. Keep raw events only where the test explicitly exercises a responder, lifecycle, synthetic event or non-interactive negative contract that userEvent cannot represent.

**Nearest preceding test declaration:** line 138: `test("7.2-COMP-001 W01-2 [P0] the edit root is the 4.8 hook's FIRST consumer: createEditUpdateRuntime receives the real-save hook (the enqueue adapter) and the hook contract itself is not altered — RED: the hook is not wired yet", async () ` (continued in source). This is a navigation anchor; inspect lexical scope before editing.

**Original source excerpt:**

```typescript
149: 		// Green prelude: the save path is untouched — a committed real save still
150: 		// writes the UPDATE and exits to the re-rendered Detail.
151: 		fireEvent.changeText(notesNode() as never, "Committed correction");
152: 		const save = screen.getAllByLabelText(SAVE_ORACLE)[0];
153: 		fireEvent.press(save as never);
154: 		await act(async () => {
155: 			await Promise.resolve();
156: 			await Promise.resolve();
```

**Acceptance checks:**

- [x] Ordinary actions await their full interaction sequence before outcome assertions. Preserve callback counts, accessibility queries, disabled states and interaction intent.
- [x] Document retained raw-event sites individually with the native/synthetic contract they prove; do not bulk-replace responder/layout/scroll events.
- [x] Keep existing RNTL and React/RN versions. Verify local declarations and existing userEvent examples; handle fake timers through the supported adapter without introducing wall-clock sleeps.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --render --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/app/entry/[id]/real-save-wiring.render.test.tsx` — all six cited dispatch sites convert: the three save-tap presses (W01-1/W01-3/W01-4) to `await user.press(…)` over one local `const user = userEvent.setup()` per test, and the three notes typings to clear+type over the LABELED host query (`getByLabelText(strings.entryDetailNotesLabel)` — the F036 host-check finding: UNSAFE type-lookup nodes fail RNTL 13.3.3's host-TextInput gate); `fireEvent` drops from the import (whole-file audit: no other dispatch sites; nothing raw retained; no timers involved). The post-press pinned drains (2×Promise microtask settle before the UPDATE/back assertions) are unchanged and the user-press cascade only deepens them. Scenario/discovery mapping: all 10 tests in the file's 4 arms, same describe, assertions byte-identical. Command: `bash scripts/dev/test-unit.sh --render --filter=mobile`. Counts/result: green — `Test Suites: 37 passed, 37 total; Tests: 653 passed, 653 total` (fresh uncached `--force`); direct file `10 passed, 10 total` re-proved after the control restore; `tsc --noEmit` clean. Negative control: a TEMP `disabled` on the shared `ActionBar` Save host (`packages/ui-native/src/components/action-bar.tsx`, onPress preserved) — the awaited `user.press` refused the disabled control and the two save-tap arms failed (the W01-1 committed-save and the W01-3 census save never recorded their UPDATE/exits; `2 failed, 8 passed, 10 total`), the exact false-proof class; restored via checkout byte-identical and re-proved `10 passed, 10 total`. Biome: error-level clean. Independent TEA result: pending.

### F038

**Use the available user-level interaction API**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M5 (low-level-event-dispatch).

**Reviewed location:** [apps/mobile/app/entry/\[id\]/share.render.test.tsx:484](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/app/entry/[id]/share.render.test.tsx:484>).
**Additional cited lines:** 485, 525, 654, 704, 759, 798, 804, 837, 1117, 1139, 1189, 1274, 1275, 1394, 1760, 1851, 1854, 1876, 1887, 1914, 1917, 1922, 1951, 1954, 1959, 1990, 1993, 1996, 2004, 2030, 2036, 2044, 2105, 2109, 2116, 2144, 2147, 2150, 2154, 2173, 2176, 2179, 2204, 2210, 2213, 2216, 2283, 2285, 2286, 2299, 2301, 2317, 2322, 2324, 2346, 2349, 2352, 2416, 2434, 2437, 2440, 2444, 2447, 2450, 2532, 2535, 2538, 2542, 2545, 2548, 2596, 2599, 2602, 2620, 2782, 2810, 2813, 2817, 2840, 2889, 2918, 2936, 2939, 2943, 2961, 2965, 2968, 2971, 2977, 3006, 3043, 3077, 3140, 3298, 3308, 3328, 3350, 3420, 3488.
**Same-file findings:** [F006](#f006).

**Issue:** Ordinary presses or text entry are dispatched through fireEvent, bypassing the user interaction sequence. The reviewed suite already imports and uses RNTL userEvent (for example flavor-tagging.render.test.tsx:163 and distillery-picker.render.test.tsx).

**Required correction:** Audit all cited dispatch sites and the rest of this file. Convert ordinary presses, typing and clearing to awaited userEvent actions supported by the installed held RNTL version. Keep raw events only where the test explicitly exercises a responder, lifecycle, synthetic event or non-interactive negative contract that userEvent cannot represent.

**Nearest preceding test declaration:** line 463: `test("6.1-COMP-001 C01-4 [P1] zero-write invariant: open → target switches → exit record ZERO write-queue/draft/meta engagement (planted-probe teeth)", async () => {`. This is a navigation anchor; inspect lexical scope before editing.

**Original source excerpt:**

```typescript
482: 		await flushRead61();
483: 		expect(screen.queryByTestId("share-target-friend")).not.toBeNull();
484: 		fireEvent.press(screen.getByTestId("share-target-ai-find-similar"));
485: 		fireEvent.press(screen.getByTestId("share-target-friend"));
486: 		expectZeroWriteEngagement61(spies);
487: 		// Exit leaves the store untouched.
488: 		__control.reset();
489: 		expectZeroWriteEngagement61(spies);
```

**Acceptance checks:**

- [x] Ordinary actions await their full interaction sequence before outcome assertions. Preserve callback counts, accessibility queries, disabled states and interaction intent.
- [x] Document retained raw-event sites individually with the native/synthetic contract they prove; do not bulk-replace responder/layout/scroll events.
- [x] Keep existing RNTL and React/RN versions. Verify local declarations and existing userEvent examples; handle fake timers through the supported adapter without introducing wall-clock sleeps.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --render --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/app/entry/[id]/share.render.test.tsx` — all 100 cited dispatch sites convert: every ordinary press (the target radios via `getByTestId`, the sparse-note link, both QuietError actions, the ✎ Edit toggle and the 6.4 send control) to `await user().press(…)`, and every typing site to clear+type over a NEW labeled-host editor query (`editorHost()` — the composed `✎ Edit` name's multiline TextInput, disambiguated from the identically-labeled toggle; the UNSAFE type-lookup nodes fail RNTL 13.3.3's host-TextInput check). The suite's tree-walk finds (`findEditToggle63`/`findSendControl64`) return the Pressable COMPOSITE — a non-host per the verified RNTL source — so those presses resolve the rendered host through a documented `hostOf()` walk (string-typed element; a minimal probe test in this suite's environment confirmed raw-Pressable testID queries return hosts while the tree-walk finds return composites). `fireEvent` drops from the import (whole-file audit: zero other dispatch sites; zero retained-raw; no timers). Scenario/discovery mapping: all 75 tests across the 6.1–6.4 describes, every assertion byte-identical (the toggle/census/properties assertions consume nodes via the retained helpers, never the converted sites). Command: `bash scripts/dev/test-unit.sh --render --filter=mobile`. Counts/result: green — `Test Suites: 37 passed, 37 total; Tests: 653 passed, 653 total` (fresh uncached `--force`); direct file `75 passed, 75 total` re-proved after the control restore; `tsc --noEmit` clean. Negative control: a TEMP `disabled` on the target radios (`apps/mobile/app/entry/[id]/share.tsx` Pressable, onPress preserved) — the awaited `user().press` refused the disabled controls and 15 radio-dependent arms failed (selection switches/formats/seam-consumption asserts), the exact false-proof class (raw `fireEvent.press` bypasses `disabled`); restored via checkout byte-identical (empty diff) and re-proved `75 passed, 75 total`. Biome: error-level clean after one formatter pass. Independent TEA result: pending.

### F039

**Use the available user-level interaction API**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M5 (low-level-event-dispatch).

**Reviewed location:** [apps/mobile/app/log/distillery-picker.render.test.tsx:145](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/app/log/distillery-picker.render.test.tsx:145>).
**Additional cited lines:** 148, 150, 172, 174, 176, 285, 371, 379.
**Same-file findings:** None.

**Issue:** Ordinary presses or text entry are dispatched through fireEvent, bypassing the user interaction sequence. The reviewed suite already imports and uses RNTL userEvent (for example flavor-tagging.render.test.tsx:163 and distillery-picker.render.test.tsx).

**Required correction:** Audit all cited dispatch sites and the rest of this file. Convert ordinary presses, typing and clearing to awaited userEvent actions supported by the installed held RNTL version. Keep raw events only where the test explicitly exercises a responder, lifecycle, synthetic event or non-interactive negative contract that userEvent cannot represent.

**Nearest preceding test declaration:** line 132: `test("3.2-COMP-002 [P0] type-to-filter narrows live PER KEYSTROKE and clearing restores the pinned list", async () => {`. This is a navigation anchor; inspect lexical scope before editing.

**Original source excerpt:**

```typescript
143: 		// census and fail the step it missed BY NAME.
144: 		for (const prefix of ["G", "Gl", "Gle"]) {
145: 			fireEvent.changeText(filter, prefix);
146: 			expect(pickerRowLabels()).toEqual(narrow(prefix));
147: 		}
148: 		fireEvent.changeText(filter, "Glen");
149: 		expect(pickerRowLabels()).toEqual(["Glenfiddich", "Glenmorangie"]);
150: 		fireEvent.changeText(filter, "");
```

**Acceptance checks:**

- [x] Ordinary actions await their full interaction sequence before outcome assertions. Preserve callback counts, accessibility queries, disabled states and interaction intent.
- [x] Document retained raw-event sites individually with the native/synthetic contract they prove; do not bulk-replace responder/layout/scroll events.
- [x] Keep existing RNTL and React/RN versions. Verify local declarations and existing userEvent examples; handle fake timers through the supported adapter without introducing wall-clock sleeps.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --render --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/app/log/distillery-picker.render.test.tsx` — the file already carries the house `const user = userEvent.setup()` idiom (the suite the finding itself cites as precedent); the nine remaining raw sites convert onto that SAME instance: the per-keystroke narrowing loop (`G`/`Gl`/`Gle` with its between-steps census asserts — TR-3.2-02 keeps its per-await step discipline), the `Glen`/empty filter sequences, the `Ard` filter, the Other free-text `FIXT Other Name`, the 80-cap boundary trio (`x`.repeat(79/80/81) — user.type's installed-source-verified maxLength acceptance keeps the 81-arm at 80 exactly as the raw changeText did), and the composed journey's drill-in exit press (the arm's comment records that the modal sheet hides the exit from SR only — never pointer-events — so the user-level press is the honest shape). Typing uses clear+type wholesale semantics on the host TextInput testIDs. `fireEvent` drops from the import (zero other dispatch sites; nothing retained raw; no timers involved). Scenario/discovery mapping: all 16 tests in the same describe, assertions byte-identical. Command: `bash scripts/dev/test-unit.sh --render --filter=mobile`. Counts/result: green — `Test Suites: 37 passed, 37 total; Tests: 653 passed, 653 total` (fresh uncached `--force`); direct file `16 passed, 16 total` re-proved after the control restore; `tsc --noEmit` clean. Negative control: a TEMP `disabled` on the distillery field Pressable (`apps/mobile/app/log/new.tsx`, onPress preserved) — the awaited `user.press` refused the disabled control and the picker-DEPENDENT arms failed by name at their opening step (3.2-COMP-001 through 3.2-COMP-006 among them — the sheet never opens; re-run for this record: `15 failed, 1 passed, 16 total`), the exact false-proof class; restored via checkout byte-identical (empty diff) and re-proved `16 passed, 16 total`. Biome: error-level clean. Independent TEA result: pending.

### F040

**Use the available user-level interaction API**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M5 (low-level-event-dispatch).

**Reviewed location:** [apps/mobile/app/log/draft-continuity-exit.render.test.tsx:81](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/app/log/draft-continuity-exit.render.test.tsx:81>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** None.

**Issue:** Ordinary presses or text entry are dispatched through fireEvent, bypassing the user interaction sequence. The reviewed suite already imports and uses RNTL userEvent (for example flavor-tagging.render.test.tsx:163 and distillery-picker.render.test.tsx).

**Required correction:** Audit all cited dispatch sites and the rest of this file. Convert ordinary presses, typing and clearing to awaited userEvent actions supported by the installed held RNTL version. Keep raw events only where the test explicitly exercises a responder, lifecycle, synthetic event or non-interactive negative contract that userEvent cannot represent.

**Nearest preceding test declaration:** line 67: `test("3.8-I01 [P0] a rejected pre-boot draft read resolves to a fresh form with no announcements and no discard prompt", async () => {`. This is a navigation anchor; inspect lexical scope before editing.

**Original source excerpt:**

```typescript
79: 
80: 		// Fresh form is empty: the ✕ exits immediately with no prompt.
81: 		fireEvent.press(exit);
82: 		// TQ-2 remediation: the POSITIVE exit arm — a dead exit handler after a
83: 		// rejected read must not pass as "fresh" (absence arms alone are not an
84: 		// exit oracle).
85: 		expect(__control.calls).toContainEqual({ method: "back", args: [] });
86: 		expect(alert).not.toHaveBeenCalled();
```

**Acceptance checks:**

- [x] Ordinary actions await their full interaction sequence before outcome assertions. Preserve callback counts, accessibility queries, disabled states and interaction intent.
- [x] Document retained raw-event sites individually with the native/synthetic contract they prove; do not bulk-replace responder/layout/scroll events.
- [x] Keep existing RNTL and React/RN versions. Verify local declarations and existing userEvent examples; handle fake timers through the supported adapter without introducing wall-clock sleeps.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --render --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/app/log/draft-continuity-exit.render.test.tsx` — the single cited exit press (3.8-I01's fresh-form ✕ exit, the arm's TQ-2 POSITIVE exit oracle) converts to `await user.press(exit)` over a local `const user = userEvent.setup()`; `fireEvent` drops from the import (whole-file audit: the only other arm is the non-interactive options census; nothing raw retained; no timers). All pinned outcomes kept: one back, no Alert, no announcement. Scenario/discovery mapping: both tests in the same describe, assertions byte-identical. Command: `bash scripts/dev/test-unit.sh --render --filter=mobile`. Counts/result: green — `Test Suites: 37 passed, 37 total; Tests: 653 passed, 653 total` (fresh uncached `--force`); direct file `2 passed, 2 total` re-proved after the control restore; `tsc --noEmit` clean. Negative control: a TEMP `disabled` on the shared DrillInHeader exit host (`packages/ui-native/src/components/drill-in-header.tsx`, onPress preserved) — the awaited `user.press` refused the disabled control and the positive-exit oracle failed by name (`3.8-I01 … no discard prompt` — the back call never recorded; `1 failed, 1 passed, 2 total`), the exact false-proof class (the raw dispatch would still call the exit handler through `disabled`); restored via checkout byte-identical (empty diff) and re-proved `2 passed, 2 total`. Biome: error-level clean. Independent TEA result: pending.

### F041

**Use the available user-level interaction API**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M5 (low-level-event-dispatch).

**Reviewed location:** [apps/mobile/app/log/draft-continuity-relaunch.render.test.tsx:231](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/app/log/draft-continuity-relaunch.render.test.tsx:231>).
**Additional cited lines:** 282, 284.
**Same-file findings:** None.

**Issue:** Ordinary presses or text entry are dispatched through fireEvent, bypassing the user interaction sequence. The reviewed suite already imports and uses RNTL userEvent (for example flavor-tagging.render.test.tsx:163 and distillery-picker.render.test.tsx).

**Required correction:** Audit all cited dispatch sites and the rest of this file. Convert ordinary presses, typing and clearing to awaited userEvent actions supported by the installed held RNTL version. Keep raw events only where the test explicitly exercises a responder, lifecycle, synthetic event or non-interactive negative contract that userEvent cannot represent.

**Nearest preceding test declaration:** line 210: `test("3.8-R2 [P0] a restored draft's next interaction persists restored AND new fields (and a pure restore never re-writes)", async () => {`. This is a navigation anchor; inspect lexical scope before editing.

**Original source excerpt:**

```typescript
229: 			expect(h.statements).toEqual([]);
230: 			// One new field: the expression input.
231: 			fireEvent.changeText(screen.getByTestId("log-flow-expression-input"), "New Expression");
232: 			jest.advanceTimersByTime(DRAFT_DEBOUNCE_WINDOW_MS);
233: 			await act(async () => {});
234: 			expect((await h.readRow())?.draftEntry).toEqual({
235: 				type: "scotch",
236: 				origin: origin.id,
```

**Acceptance checks:**

- [x] Ordinary actions await their full interaction sequence before outcome assertions. Preserve callback counts, accessibility queries, disabled states and interaction intent.
- [x] Document retained raw-event sites individually with the native/synthetic contract they prove; do not bulk-replace responder/layout/scroll events.
- [x] Keep existing RNTL and React/RN versions. Verify local declarations and existing userEvent examples; handle fake timers through the supported adapter without introducing wall-clock sleeps.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --render --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/app/log/draft-continuity.render.test.tsx` — the cited typing site (3.8-C07's user-input-lands-before-deferred-restore race) converts to clear+type on a local `const user = userEvent.setup()` over the expression input host (sequential awaits: the typed value provably lands BEFORE `releaseDraftRead`, preserving the arm's ordering contract). RETAINED-RAW, documented in place: the `tapSliderAxis` helper's BipolarSlider track dispatches (the measured `layout` + `responderGrant`/`responderRelease` with synthesized touch coordinates — real responder contracts userEvent cannot represent; the pre-existing fake-timer adapter usage in sibling arms untouched). No other dispatch sites; no timers introduced. Scenario/discovery mapping: all 15 tests, same describes, assertions byte-identical. Command: `bash scripts/dev/test-unit.sh --render --filter=mobile`. Counts/result: green — `Test Suites: 37 passed, 37 total; Tests: 653 passed, 653 total` (fresh uncached `--force`); direct file `15 passed, 15 total` re-proved after the control restore; `tsc --noEmit` clean. Negative control: a TEMP `editable={false}` on the real expression input (`apps/mobile/src/log/expression-autocomplete.tsx`, handler preserved) — the user-level `clear`/`type` refused the non-editable host (the installed-source-verified `isEditableTextInput` gate) and exactly the converted arm failed (3.8-C07 — `Typed First` never landed; `1 failed, 14 passed, 15 total`), while the old raw `changeText` bypasses `editable` (the exact false-proof class); restored via checkout byte-identical (empty diff) and re-proved `15 passed, 15 total`. Biome: error-level clean. Independent TEA result: pending.

### F042

**Use the available user-level interaction API**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M5 (low-level-event-dispatch).

**Reviewed location:** [apps/mobile/app/log/draft-continuity.render.test.tsx:265](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/app/log/draft-continuity.render.test.tsx:265>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** None.

**Issue:** Ordinary presses or text entry are dispatched through fireEvent, bypassing the user interaction sequence. The reviewed suite already imports and uses RNTL userEvent (for example flavor-tagging.render.test.tsx:163 and distillery-picker.render.test.tsx).

**Required correction:** Audit all cited dispatch sites and the rest of this file. Convert ordinary presses, typing and clearing to awaited userEvent actions supported by the installed held RNTL version. Keep raw events only where the test explicitly exercises a responder, lifecycle, synthetic event or non-interactive negative contract that userEvent cannot represent.

**Nearest preceding test declaration:** line 262: `test("3.8-C07 [P0] user input landing before the async mount read wins; the stale restore discards", async () => {`. This is a navigation anchor; inspect lexical scope before editing.

**Original source excerpt:**

```typescript
263: 		const { releaseDraftRead } = seedRuntime({ deferDraftRead: true });
264: 		render(<LogNew />);
265: 		fireEvent.changeText(screen.getByTestId("log-flow-expression-input"), "Typed First");
266: 		if (!releaseDraftRead) throw new Error("Story 3.8 harness: deferred read gate missing");
267: 		releaseDraftRead([
268: 			{
269: 				id: 1,
270: 				draft_entry: draftPayloadJson({ type: "scotch", distillery: "Ardbeg" }),
```

**Acceptance checks:**

- [x] Ordinary actions await their full interaction sequence before outcome assertions. Preserve callback counts, accessibility queries, disabled states and interaction intent.
- [x] Document retained raw-event sites individually with the native/synthetic contract they prove; do not bulk-replace responder/layout/scroll events.
- [x] Keep existing RNTL and React/RN versions. Verify local declarations and existing userEvent examples; handle fake timers through the supported adapter without introducing wall-clock sleeps.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --render --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/app/log/draft-continuity-relaunch.render.test.tsx` — the three cited sites convert: 3.8-R2's expression typing (inside its fake-timer block) to clear+type on a `userEvent.setup({ advanceTimers: jest.advanceTimersByTime })` instance — the SUPPORTED fake-timer adapter, with the pinned `advanceTimersByTime(DRAFT_DEBOUNCE_WINDOW_MS)` settle unchanged (the per-char typing drives MORE reschedules through the same trailing-edge debounce — a stronger single-write proof); 3.8-R4's suggestion journey (type `Ard` → press the `Ardbeg 10` suggestion) on the same adapter with sequential awaits BEFORE the deferred-read release — the tapped-value-wins-the-race ordering preserved. `fireEvent` drops from the import (whole-file audit: zero other dispatch sites; nothing retained raw). Scenario/discovery mapping: all 4 tests, same describes, assertions byte-identical. Command: `bash scripts/dev/test-unit.sh --render --filter=mobile`. Counts/result: green — `Test Suites: 37 passed, 37 total; Tests: 653 passed, 653 total` (fresh uncached `--force`); direct file `4 passed, 4 total` re-proved after the control restore; `tsc --noEmit` clean. Negative control: a TEMP `editable={false}` on the real expression input (`apps/mobile/src/log/expression-autocomplete.tsx`) — the user-level clear/type refused the non-editable host and exactly the two typing-dependent arms failed (3.8-R2 next-interaction persistence and 3.8-R4 suggestion race — the typed value never landed; `2 failed, 2 passed, 4 total`), while the raw `changeText` bypasses `editable`; restored via checkout byte-identical (empty diff) and re-proved `4 passed, 4 total`. Biome: error-level clean. Independent TEA result: pending.

### F043

**Use the available user-level interaction API**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M5 (low-level-event-dispatch).

**Reviewed location:** [apps/mobile/app/log/expression-autocomplete.render.test.tsx:113](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/app/log/expression-autocomplete.render.test.tsx:113>).
**Additional cited lines:** 116, 118, 121, 132, 141, 144, 153, 155, 157, 185, 193, 208, 222, 244, 268, 272, 317, 326.
**Same-file findings:** None.

**Issue:** Ordinary presses or text entry are dispatched through fireEvent, bypassing the user interaction sequence. The reviewed suite already imports and uses RNTL userEvent (for example flavor-tagging.render.test.tsx:163 and distillery-picker.render.test.tsx).

**Required correction:** Audit all cited dispatch sites and the rest of this file. Convert ordinary presses, typing and clearing to awaited userEvent actions supported by the installed held RNTL version. Keep raw events only where the test explicitly exercises a responder, lifecycle, synthetic event or non-interactive negative contract that userEvent cannot represent.

**Nearest preceding test declaration:** line 106: `test("3.3-COMP-001 [P0] suggestions derive ONLY from the own catalog and narrow per keystroke; bundled/foreign strings never appear", async () => {`. This is a navigation anchor; inspect lexical scope before editing.

**Original source excerpt:**

```typescript
111: 		// TR-3.2-02 pattern: per-keystroke assertions — a deferred narrowing leaves a
112: 		// stale intermediate census and fails the step it missed BY NAME.
113: 		fireEvent.changeText(input, "1");
114: 		expect(await screen.findByTestId("log-flow-expression-suggestions")).toBeTruthy();
115: 		expect(suggestionRowLabels()).toEqual(["12 Year Old", "18 Year Old"]);
116: 		fireEvent.changeText(input, "18");
117: 		expect(suggestionRowLabels()).toEqual(["18 Year Old"]);
118: 		fireEvent.changeText(input, "");
```

**Acceptance checks:**

- [x] Ordinary actions await their full interaction sequence before outcome assertions. Preserve callback counts, accessibility queries, disabled states and interaction intent.
- [x] Document retained raw-event sites individually with the native/synthetic contract they prove; do not bulk-replace responder/layout/scroll events.
- [x] Keep existing RNTL and React/RN versions. Verify local declarations and existing userEvent examples; handle fake timers through the supported adapter without introducing wall-clock sleeps.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --render --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/app/log/expression-autocomplete.render.test.tsx` — all 16 typing sites (the per-keystroke narrowing census in 3.3-COMP-001 — its between-steps censuses keep the TR-3.2-02 step discipline through the awaited clear+type — the injected-suggestion journeys, the 80-cap boundary trio 79/80/81 with the installed-source maxLength acceptance keeping 81→80, the own-catalog-only narrows, the hermetic `18`-journey typing) convert to clear+type with a local `const user = userEvent.setup()` placed after the input acquisition in tests previously lacking one (the pre-existing user arms keep theirs); the one press site (the composed discard journey's drill-in exit) converts to `await user.press` (the F039-documented hidden-from-SR-but-tappable shape). RETAINED-RAW, documented in place: the two standalone `submitEditing` dispatches (an independent IME-submit event userEvent cannot fire alone — `type()` only couples it to a typing pass) and the one `blur` lifecycle dispatch. Scenario/discovery mapping: all 11 tests, same describes, assertions byte-identical. Command: `bash scripts/dev/test-unit.sh --render --filter=mobile`. Counts/result: green — `Test Suites: 37 passed, 37 total; Tests: 653 passed, 653 total` (fresh uncached `--force`); direct file `11 passed, 11 total` re-proved after the control restore; `tsc --noEmit` clean. Negative control: a TEMP `editable={false}` on the real expression input (`apps/mobile/src/log/expression-autocomplete.tsx`) — the user-level clear/type refused the non-editable host and 10 typing-dependent arms failed (`10 failed, 1 passed, 11 total`) while the raw `changeText` bypasses `editable`; restored via checkout byte-identical (empty diff) and re-proved `11 passed, 11 total`. Biome: error-level clean. Independent TEA result: pending.

### F044

**Use the available user-level interaction API**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M5 (low-level-event-dispatch).

**Reviewed location:** [apps/mobile/app/log/intensity-sliders.render.test.tsx:139](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/app/log/intensity-sliders.render.test.tsx:139>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** None.

**Issue:** Ordinary presses or text entry are dispatched through fireEvent, bypassing the user interaction sequence. The reviewed suite already imports and uses RNTL userEvent (for example flavor-tagging.render.test.tsx:163 and distillery-picker.render.test.tsx).

**Required correction:** Audit all cited dispatch sites and the rest of this file. Convert ordinary presses, typing and clearing to awaited userEvent actions supported by the installed held RNTL version. Keep raw events only where the test explicitly exercises a responder, lifecycle, synthetic event or non-interactive negative contract that userEvent cannot represent.

**Nearest preceding test declaration:** line 130: `test("3.6-C20/C22/C24 [P0/P1] populated dependent resets and identity preserve mixed intensity", async () => {`. This is a navigation anchor; inspect lexical scope before editing.

**Original source excerpt:**

```typescript
137: 		await user.press(screen.getByTestId("log-flow-distillery-field"));
138: 		await user.press(screen.getByLabelText("Ardbeg"));
139: 		fireEvent.changeText(screen.getByTestId("log-flow-expression-input"), "Fixture Cask");
140: 		expect(values()).toEqual([0.5, null, 0]);
141: 		expect(screen.getByTestId("log-flow-distillery-field")).toHaveTextContent("Ardbeg");
142: 		expect(screen.getByTestId("log-flow-expression-input").props.value).toBe("Fixture Cask");
143: 		await user.press(screen.getByRole("button", { name: "Bourbon" }));
144: 		expect(values()).toEqual([0.5, null, 0]);
```

**Acceptance checks:**

- [x] Ordinary actions await their full interaction sequence before outcome assertions. Preserve callback counts, accessibility queries, disabled states and interaction intent.
- [x] Document retained raw-event sites individually with the native/synthetic contract they prove; do not bulk-replace responder/layout/scroll events.
- [x] Keep existing RNTL and React/RN versions. Verify local declarations and existing userEvent examples; handle fake timers through the supported adapter without introducing wall-clock sleeps.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --render --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`, code commit `4e28c96`). New location: `apps/mobile/app/log/intensity-sliders.render.test.tsx` — the single cited typing site (the 3.6-C20/C22/C24 populated-resets arm's `Fixture Cask` expression typing, on the test's existing `const user = userEvent.setup()`) converts to clear+type wholesale on the expression host. RETAINED-RAW, documented in place: the `tap()` slider helper's measured layout + responderGrant/responderRelease synthesized-touch sequence (a real responder contract userEvent cannot represent — the F041/F036 class) and the adjustable's `accessibilityAction` dispatch (an AT/synthetic contract; RNTL 13.3.3 has no adjustable API); no other dispatch sites (the suite's press sites were already userEvent — it is one of the two cited precedent suites). Scenario/discovery mapping: all 12 tests, same describes, assertions byte-identical. Command: `bash scripts/dev/test-unit.sh --render --filter=mobile`. Counts/result: green — `Test Suites: 37 passed, 37 total; Tests: 653 passed, 653 total` (fresh uncached `--force`); direct file `12 passed, 12 total` re-proved after the control restore; `tsc --noEmit` clean. Negative control: a TEMP `editable={false}` on the real expression input (`apps/mobile/src/log/expression-autocomplete.tsx`) — the user-level clear/type refused the non-editable host and exactly the exported typing arm failed (3.6-C20/C22/C24 populated-resets: the typed value never landed; `1 failed, 11 passed, 12 total`) while the raw `changeText` bypasses `editable`; restored via checkout byte-identical (empty diff) and re-proved `12 passed, 12 total`. Biome: error-level clean. Independent TEA result: pending.

### F045

**Use the available user-level interaction API**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M5 (low-level-event-dispatch).

**Reviewed location:** [apps/mobile/app/log/real-save-wiring.render.test.tsx:118](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/app/log/real-save-wiring.render.test.tsx:118>).
**Additional cited lines:** 144, 169, 206.
**Same-file findings:** None.

**Issue:** Ordinary presses or text entry are dispatched through fireEvent, bypassing the user interaction sequence. The reviewed suite already imports and uses RNTL userEvent (for example flavor-tagging.render.test.tsx:163 and distillery-picker.render.test.tsx).

**Required correction:** Audit all cited dispatch sites and the rest of this file. Convert ordinary presses, typing and clearing to awaited userEvent actions supported by the installed held RNTL version. Keep raw events only where the test explicitly exercises a responder, lifecycle, synthetic event or non-interactive negative contract that userEvent cannot represent.

**Nearest preceding test declaration:** line 102: `test("7.2-COMP-001 W01-1 [P0] the capture root passes the real-save hook (the enqueue adapter) into createEntrySaveRuntime, and the save promise stays byte-unchanged — never awaits backup — RED: the hook is not wired yet", async () => {`. This is a navigation anchor; inspect lexical scope before editing.

**Original source excerpt:**

```typescript
116: 		// Green prelude: the save path is untouched — the verdict tap still saves
117: 		// locally (INSERT lands, morph settles, catalog navigation fires).
118: 		fireEvent.press(screen.getByLabelText(srLabel("Liked")));
119: 		await act(async () => {});
120: 		expect(
121: 			harness.statements.some((statement) => /^INSERT INTO "entries"/.test(statement.sql)),
122: 		).toBe(true);
123: 		const nav = navCalls().filter((call) => call.method !== "back");
```

**Acceptance checks:**

- [x] Ordinary actions await their full interaction sequence before outcome assertions. Preserve callback counts, accessibility queries, disabled states and interaction intent.
- [x] Document retained raw-event sites individually with the native/synthetic contract they prove; do not bulk-replace responder/layout/scroll events.
- [x] Keep existing RNTL and React/RN versions. Verify local declarations and existing userEvent examples; handle fake timers through the supported adapter without introducing wall-clock sleeps.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --render --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/app/log/real-save-wiring.render.test.tsx` — the four cited verdict-save taps (the 3.9 verdict-tap-IS-the-save sites across the 7.2 W01-1/W01-3/W01-4/wiring arms) convert to `await user.press(screen.getByLabelText(srLabel(…)))` over a local `const user = userEvent.setup()`; the post-tap drains (`await act(async () => {})`) and the pinned INSERT/navigation/morph asserts are unchanged — the awaited user press only deepens the settle before the same drains. `fireEvent` drops from the import (whole-file audit: zero other dispatch sites; nothing retained raw; no timers). Scenario/discovery mapping: all 6 tests, same describes, assertions byte-identical. Command: `bash scripts/dev/test-unit.sh --render --filter=mobile`. Counts/result: green — `Test Suites: 37 passed, 37 total; Tests: 653 passed, 653 total` (fresh uncached `--force`); direct file `6 passed, 6 total` re-proved after the control restore; `tsc --noEmit` clean. Negative control: a TEMP `disabled` on the shared `VerdictSelector` option host (`packages/ui-native/src/components/verdict-selector.tsx`, onPress preserved) — the awaited `user.press` refused the disabled control and the save-tap arms failed (the saves never recorded: `2 failed, 4 passed, 6 total`), the exact false-proof class; restored via checkout byte-identical (empty diff) and re-proved `6 passed, 6 total`. Biome: error-level clean. Independent TEA result: pending.

### F046

**Use the available user-level interaction API**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M5 (low-level-event-dispatch).

**Reviewed location:** [apps/mobile/app/log/verdict-save.render.test.tsx:172](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/app/log/verdict-save.render.test.tsx:172>).
**Additional cited lines:** 216, 224, 228, 244, 266, 270, 280, 312, 326, 347, 370, 374, 379, 410, 418, 419, 436, 437, 439.
**Same-file findings:** None.

**Issue:** Ordinary presses or text entry are dispatched through fireEvent, bypassing the user interaction sequence. The reviewed suite already imports and uses RNTL userEvent (for example flavor-tagging.render.test.tsx:163 and distillery-picker.render.test.tsx).

**Required correction:** Audit all cited dispatch sites and the rest of this file. Convert ordinary presses, typing and clearing to awaited userEvent actions supported by the installed held RNTL version. Keep raw events only where the test explicitly exercises a responder, lifecycle, synthetic event or non-interactive negative contract that userEvent cannot represent.

**Nearest preceding test declaration:** line 159: `test("3.9-C01 [P0] verdict tap is the whole save: haptic tick → write → ✓ Saved morph on the tapped button → catalog, navigation gated on the morph settle — RED: the verdict bar is absent at baseline", async () => {`. This is a navigation anchor; inspect lexical scope before editing.

**Original source excerpt:**

```typescript
170: 		expect(screen.getByLabelText(copy.logTypeScotch)).toBeTruthy();
171: 		const liked = screen.getByLabelText(srLabel("Liked"));
172: 		fireEvent.press(liked);
173: 		await act(async () => {});
174: 		expect(vibrate).toHaveBeenCalled();
175: 		const insertIndex = harness.statements.findIndex((s) => /^INSERT INTO "entries"/.test(s.sql));
176: 		expect(insertIndex).toBeGreaterThanOrEqual(0);
177: 		expect(hapticAt[0]).toBeLessThanOrEqual(insertIndex);
```

**Acceptance checks:**

- [x] Ordinary actions await their full interaction sequence before outcome assertions. Preserve callback counts, accessibility queries, disabled states and interaction intent.
- [x] Document retained raw-event sites individually with the native/synthetic contract they prove; do not bulk-replace responder/layout/scroll events.
- [x] Keep existing RNTL and React/RN versions. Verify local declarations and existing userEvent examples; handle fake timers through the supported adapter without introducing wall-clock sleeps.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --render --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/app/log/verdict-save.render.test.tsx` — all 20 cited press sites convert to `await user().press(…)` over a module-scope fresh-instance helper (the F038 house shape): the verdict-save taps (incl. the triple-tap coalescing arm's three sequential presses — their between-press drains and exactly-one-INSERT census unchanged), the discard-confirm buttons, the RECOVERY_ACTION retry, the flavor chip dirty-marking tap (the one multiline press), the type-chips re-keying arm, and the saved-morph press. RETAINED-RAW, documented in place: the `tapIntensity` slider helper's measured layout + responderGrant/responderRelease synthesized-touch sequence (the F041/F044 responder class). Scenario/discovery mapping: all 10 tests in the same describe, assertions byte-identical. Command: `bash scripts/dev/test-unit.sh --render --filter=mobile`. Counts/result: green — `Test Suites: 37 passed, 37 total; Tests: 653 passed, 653 total` (fresh uncached `--force`); direct file `10 passed, 10 total` re-proved after the control restore; `tsc --noEmit` clean. Negative control: a TEMP `disabled` on the shared `VerdictSelector` option host (`packages/ui-native/src/components/verdict-selector.tsx`, onPress preserved) — the awaited user presses refused the disabled control and the save-dependent arms failed by name (3.9-C01/C03/C04/C06/C07/C10 among them), the exact false-proof class; restored via checkout byte-identical (empty diff) and re-proved `10 passed, 10 total`. Biome: error-level clean. Independent TEA result: pending.

### F047

**Use the available user-level interaction API**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M5 (low-level-event-dispatch).

**Reviewed location:** [apps/mobile/app/settings.render.test.tsx:468](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/app/settings.render.test.tsx:468>).
**Additional cited lines:** 484, 516, 538, 568, 688, 695, 740, 744, 774, 855, 1014, 1024, 1049, 1050, 1093, 1158, 1201, 1312, 1325, 1326, 1355, 1360, 1383, 1406, 1435, 1462, 1468, 1491, 1598, 1612, 1626, 1628, 1639, 1690, 1692, 1697, 1702, 1753, 1755, 1759, 1815, 1823, 1839, 1876, 1902, 1925, 1943, 1945, 1973, 1975, 1997, 1999, 2008, 2023, 2033, 2045, 2074, 2078, 2080, 2085, 2087, 2100, 2140, 2142, 2238, 2241, 2283, 2288, 2298, 2312, 2334, 2336, 2343, 2366, 2370, 2402, 2404, 2406, 2434, 2436, 2439, 2462, 2465, 2800, 2817, 2834, 2836, 2850, 2892, 2908, 2925, 2927, 2940, 3136, 3186, 3220, 3231, 3250, 3281, 3296, 3310, 3312, 3335, 3367, 3416, 3419, 3432, 3435, 3457, 3466, 3639, 3656, 3673, 3675, 3686, 3758.
**Same-file findings:** [F007](#f007), [F048](#f048).

**Issue:** Ordinary presses or text entry are dispatched through fireEvent, bypassing the user interaction sequence. The reviewed suite already imports and uses RNTL userEvent (for example flavor-tagging.render.test.tsx:163 and distillery-picker.render.test.tsx).

**Required correction:** Audit all cited dispatch sites and the rest of this file. Convert ordinary presses, typing and clearing to awaited userEvent actions supported by the installed held RNTL version. Keep raw events only where the test explicitly exercises a responder, lifecycle, synthetic event or non-interactive negative contract that userEvent cannot represent.

**Nearest preceding test declaration:** line 456: `test("7.1-COMP-001 C01-2 [P0] the cta tap invokes the picker EXACTLY once at the mocked FolderPickerPort render seam — RED: no CTA exists to press", async () => {`. This is a navigation anchor; inspect lexical scope before editing.

**Original source excerpt:**

```typescript
466: 		// RED: unable to find the "Choose a backup folder" button (the placeholder
467: 		// body renders no section-2 control).
468: 		fireEvent.press(screen.getByRole("button", { name: CHOOSE_CTA }));
469: 		await act(async () => {});
470: 		expect(pickFolder).toHaveBeenCalledTimes(1);
471: 		expect(mockCreateFolderPickerPort).toHaveBeenCalledTimes(1);
472: 		view.unmount();
473: 	});
```

**Acceptance checks:**

- [x] Ordinary actions await their full interaction sequence before outcome assertions. Preserve callback counts, accessibility queries, disabled states and interaction intent.
- [x] Document retained raw-event sites individually with the native/synthetic contract they prove; do not bulk-replace responder/layout/scroll events.
- [x] Keep existing RNTL and React/RN versions. Verify local declarations and existing userEvent examples; handle fake timers through the supported adapter without introducing wall-clock sleeps.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --render --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`, code commit `6976b14` — the commit message names F048 as a sibling, but F048 is the same file's M3 separation finding and REMAINS Open; the code change in `6976b14` is THIS finding's whole-file M5 conversion). New location: `apps/mobile/app/settings.render.test.tsx` — ALL 117 press sites in the file convert to `await user().press(…)` over a module-scope fresh-instance helper (the F038/F046 house shape), covering this finding's cited settings arms and the whole-file audit. TWO M5-documented restructures: the W31-4 rapid-press edge holds the FIRST change pipeline at an armed `deferredOutcome` picker seam (the user-level press drains on its own event cascade — the held pick, released with the granted PICKED_REFERENCE so the ONE-enqueue census still lands, re-establishes the rapid-double-tap observable), and the W41-4 edge holds the FIRST composition through the `armExporterDouble` harness's additive optional `holdFirstRun` parameter (existing callers unchanged). `fireEvent` drops from the import (no typing/scroll/responder sites existed; nothing retained raw; no timers). Scenario/discovery mapping: all 78 tests in the file, same describes, assertions byte-identical. Command: `bash scripts/dev/test-unit.sh --render --filter=mobile`. Counts/result: green — `Test Suites: 37 passed, 37 total; Tests: 653 passed, 653 total` (fresh uncached `--force`); direct file `78 passed, 78 total` re-proved after the control restore; `tsc --noEmit` clean. Negative control: a TEMP `disabled` on the shared `CtaButton` host (`packages/ui-native/src/components/cta-button.tsx`, onPress preserved) — the awaited user presses refused the disabled control and 38 CTA-dependent settings arms failed (the change-folder/restore-entry flows never fired; `38 failed, 40 passed, 78 total`), the exact false-proof class (raw `fireEvent.press` bypasses `disabled`); restored via checkout byte-identical (empty diff) and re-proved `78 passed, 78 total`. Biome: error-level clean. Independent TEA result: pending.

### F048

**Separate unrelated test subjects**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M3 (multi-concern-test).

**Reviewed location:** [apps/mobile/app/settings.render.test.tsx:3478](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/app/settings.render.test.tsx:3478>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** [F007](#f007), [F047](#f047).

**Issue:** W46-15 combines the Settings Linking/form/telemetry source contract, the separate zero-nag registry, and the repository lockfile hash in one test. A failure in any of these independent subjects prevents the others from being checked and shares one failure label.

**Required correction:** Split W46-15 into separately named tests for the Settings source transport/form/telemetry contract, the exact zero-nag registry membership, and the dependency lock baseline hash. Keep the assertions and pinned baseline values unchanged.

**Nearest preceding test declaration:** line 3478: `test("7.6-COMP-001 W46-15 [P0] static census: the page source consumes the RN core Linking seam with EXACTLY ONE openURL call site (OS-owned outward transport — the network-ban gate's consumption), no in-app form, zero telemetry tokens, the` (continued in source). This is a navigation anchor; inspect lexical scope before editing.

**Original source excerpt:**

```typescript
3476: 	});
3477: 
3478: 	test("7.6-COMP-001 W46-15 [P0] static census: the page source consumes the RN core Linking seam with EXACTLY ONE openURL call site (OS-owned outward transport — the network-ban gate's consumption), no in-app form, zero telemetry tokens, the zero-nag registry UNCHANGED, and pnpm-lock.yaml byte-identical to the pinned dependency baseline — RED: the mailto: seam is not wired yet", () => {
3479: 		const pageSource = readFileSync(join(__dirname, "settings.tsx"), "utf8");
3480: 		// The landed RN core Linking seam: the import + EXACTLY ONE openURL
3481: 		// call site.
3482: 		expect(pageSource.includes("Linking")).toBe(true);
3483: 		expect(pageSource.match(/openURL\(/g) ?? []).toHaveLength(1);
```

**Acceptance checks:**

- [x] Each of the three concerns reports its own failure and is executed independently of the other two.
- [x] Preserve exact one-openURL, prohibited-form/telemetry checks, full registry membership and strict lock SHA256 equality.
- [x] If F007 moves these tests, retain a W46-15 lineage mapping and correct the relative filesystem paths.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --render --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/app/settings.render.test.tsx` — the single W46-15 static census splits into three INDEPENDENT tests, every assertion and pinned baseline byte-preserved: W46-15a (the page-source Linking seam + EXACTLY ONE openURL + no-in-app-form TextInput + the six banned telemetry tokens), W46-15b (the zero-nag registry's exact three recorded entries + never-names-settings), and W46-15c (pnpm-lock.yaml byte-identical to PINNED_LOCK_SHA256). An in-place M3/F048 comment records the lineage mapping and the F007 instruction (retain the W46-15 a/b/c lineage + __dirname-relative paths when the H5 split moves them; F007 is not yet done, so nothing moved in this fix). Scenario/discovery mapping: same describe, same suite; the file's test count grows 78→80 (one test becomes three). Command: `bash scripts/dev/test-unit.sh --render --filter=mobile`. Counts/result: green — `Test Suites: 37 passed, 37 total; Tests: 655 passed, 655 total` (fresh uncached `--force` — the +2 over the usual 653 is exactly the split); direct file `80 passed, 80 total`; `tsc --noEmit` clean. Negative control (the concern-independence property): a TEMP zeroed PINNED_LOCK_SHA256 plant — exactly W46-15c fails RED while 15a and 15b stay GREEN in the same run (`3 passed → 2 pass/1 fail under the -t W46-15 filter`), proving each subject executes and reports independently (the old single test failed all three under one label); restored byte-identical and the file re-proved `80 passed, 80 total`. Biome: error-level clean. Independent TEA result: pending.

### F049

**Group the suite by subject**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M4 (ungrouped-suite).

**Reviewed location:** [apps/mobile/src/assets/data/taxonomy-artifacts.test.ts:147](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/src/assets/data/taxonomy-artifacts.test.ts:147>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** None.

**Issue:** 10 test declarations have no describe/context grouping; failures lack a suite-level subject.

**Required correction:** Group the existing cases under describe/context suites named for the module and its behavior. Use the installed test framework imports. Keep test names and assertions; move hooks only after checking their original scope and ordering.

**Scope:** The review counted 10 test declarations without subject grouping. Starting case anchors:

- Line 147: `test("T1-census-version-provenance: three artifacts exist at the exact pinned paths; integer version === 1 + non-empty meta.sources each", () => {`
- Line 178: `test("T2-flavor-conformance: REAL lexicon starter set == §B ten exactly (no more, no less) + parses green through the schema", async () => {`
- Line 207: `test("T3-family-integrity-floor: closedness FIRST (all seven pinned families present, walked from the PINNED enum) THEN per-family ≥2 members + total > 0", async () => {`
- Line 254: `test("T4-origin-keying-shapes: real origin-options keys == ten exactly; per-type sets per §B incl. the Agricole chip + free-text markers with empty options", () => {`

**Acceptance checks:**

- [x] All existing cases are discoverable under meaningful subject groups, with no lost or duplicated cases.
- [x] Setup/teardown still runs with the original per-test/per-suite semantics. Any before/after hooks, singleton resets and temporary resources remain isolated.
- [x] The owning wrapper passes with positive executed tests; any changed total is explained by an explicit old-to-new mapping.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/src/assets/data/taxonomy-artifacts.test.ts` — the 10 ungrouped T/R/N/G arms group under two suite subjects at their existing coherent boundary: `describe("taxonomy artifacts: shipped-shape contracts (T1-T6)")` (the census/provenance, flavor conformance, family integrity, origin keying, preselect, distilleries arms) and `describe("taxonomy artifacts: integrity and consumption proofs (R4, N2, T7, G3)")` (zero-retired, no-network-literals, the uniqueness census, and the generation-consumption proof with its co-located TEST_UTILS_SPEC const). `node:test` describe/test imports added; every test name and assertion byte-preserved; no hooks existed (module-scope harness untouched, mock order irrelevant — pure FS-safe loaders); M4/F049 lineage comments mark both groups. Scenario/discovery mapping: the same 10 tests, now 2 suites. Command: `bash scripts/dev/test-unit.sh --filter=mobile`. Counts/result: green — `Spec Tests: 699 total, 699 passed, 0 failed` (fresh uncached `--force`); direct file `tests 10; suites 2; pass 10; fail 0` (re-proved after the control restore); `tsc --noEmit` clean. Negative control: a TEMP planted absent artifact name in the ARTIFACTS list — the consumers failed under their OWN suite subjects in the same run (`T1` under `shipped-shape contracts`, `N2` under `integrity and consumption proofs`), proving the per-subject failure labels the grouping exists to provide; removed byte-identical and re-proved `10 pass`. Biome: error-level clean after one formatting pass. Independent TEA result: pending.

### F050

**Group the suite by subject**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M4 (ungrouped-suite).

**Reviewed location:** [apps/mobile/src/data/connection-open.test.ts:66](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/src/data/connection-open.test.ts:66>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** None.

**Issue:** 4 test declarations have no describe/context grouping; failures lack a suite-level subject.

**Required correction:** Group the existing cases under describe/context suites named for the module and its behavior. Use the installed test framework imports. Keep test names and assertions; move hooks only after checking their original scope and ordering.

**Scope:** The review counted 4 test declarations without subject grouping. Starting case anchors:

- Line 66: `test("A2-connection: the open seam is memoized — two connection() calls open the driver exactly once", async () => {`
- Line 88: `test("A2-connection: PRAGMA key is the first statement executed after open (position 0)", async () => {`
- Line 169: `test("S2-store-harness-recording-fidelity: known call sequence recorded EXACTLY with per-seam counters (open → key statement FIRST through the REAL composition root over the harness double → meta read` (continued in source)
- Line 211: `test("S3-store-harness-consumption-proof: the open seam's EXACT behavior holds when its double is SOURCED FROM THE HARNESS via public entry — memoized connection + PRAGMA key first (mirrors the pre-ex` (continued in source)

**Acceptance checks:**

- [x] All existing cases are discoverable under meaningful subject groups, with no lost or duplicated cases.
- [x] Setup/teardown still runs with the original per-test/per-suite semantics. Any before/after hooks, singleton resets and temporary resources remain isolated.
- [x] The owning wrapper passes with positive executed tests; any changed total is explained by an explicit old-to-new mapping.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/src/data/connection-open.test.ts` — every ungrouped test wrapped in ONE module-titled suite subject `describe("connection: memoized open + statement-order recording double (A2/S2/S3)")` with interleaved harness defs riding inside the describe scope (eval order preserved); node:test describe/test imports; every test name and assertion byte-preserved; no tests moved or deleted (run count identical). Scenario/discovery mapping: the same arms grouped per M4. Command: direct file `node --test` + `bash scripts/dev/test-unit.sh --filter=mobile` fresh `--force`. Counts/result: green — `suites 1`, per-file tests unchanged (4), lane `Spec Tests: 699 total, 699 passed, 0 failed`. Negative control: a `TEMP-M4-control` arm planted INSIDE the new describe failed `assert.equal(1, 2)` and the failure line PRINTED THE NEW SUITE SUBJECT (`✖ connection: memoized open + statement-order recording double (A2/S2/S3)`) with every real arm still green (`tests 5, pass 4, fail 1` — only the planted arm), removed after the run; byte-restore verified via `git diff`. Batch note: one of the 12-file mobile data M4 batch (F050–F055, F057–F062) sharing one fresh lane run; plant/control per file. Biome: error-level clean. `tsc --noEmit` clean. Independent TEA result: pending.

### F051

**Group the suite by subject**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M4 (ungrouped-suite).

**Reviewed location:** [apps/mobile/src/data/debounce-timing.test.ts:75](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/src/data/debounce-timing.test.ts:75>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** None.

**Issue:** 10 test declarations have no describe/context grouping; failures lack a suite-level subject.

**Required correction:** Group the existing cases under describe/context suites named for the module and its behavior. Use the installed test framework imports. Keep test names and assertions; move hooks only after checking their original scope and ordering.

**Scope:** The review counted 10 test declarations without subject grouping. Starting case anchors:

- Line 75: `test("6a-timing: sub-window burst (changes at 0/100/200/300/400 ms) coalesces to ONE write at the last payload's trailing edge", () => {`
- Line 95: `test("6a-timing: trailing edge fires at EXACTLY 500 ms — not at 499", () => {`
- Line 104: `test("6a-timing: sustained typing across multiple window boundaries resets the edge every time (0/499/998 changes)", () => {`
- Line 123: `test("6a-timing: edge-tie order — a change 1 ms before the due edge fully resets it; the pre-change payload never lands", () => {`

**Acceptance checks:**

- [x] All existing cases are discoverable under meaningful subject groups, with no lost or duplicated cases.
- [x] Setup/teardown still runs with the original per-test/per-suite semantics. Any before/after hooks, singleton resets and temporary resources remain isolated.
- [x] The owning wrapper passes with positive executed tests; any changed total is explained by an explicit old-to-new mapping.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/src/data/debounce-timing.test.ts` — every ungrouped test wrapped in ONE module-titled suite subject `describe("draft debounce timing window: the 500 ms trailing edge (6a-timing)")` with interleaved harness defs riding inside the describe scope (eval order preserved); node:test describe/test imports; every test name and assertion byte-preserved; no tests moved or deleted (run count identical). Scenario/discovery mapping: the same arms grouped per M4. Command: direct file `node --test` + `bash scripts/dev/test-unit.sh --filter=mobile` fresh `--force`. Counts/result: green — `suites 1`, per-file tests unchanged (10), lane `Spec Tests: 699 total, 699 passed, 0 failed`. Negative control: a `TEMP-M4-control` arm planted INSIDE the new describe failed `assert.equal(1, 2)` and the failure line PRINTED THE NEW SUITE SUBJECT (`✖ draft debounce timing window: the 500 ms trailing edge (6a-timing)`) with every real arm still green (`tests 11, pass 10, fail 1` — only the planted arm), removed after the run; byte-restore verified via `git diff`. Batch note: one of the 12-file mobile data M4 batch (F050–F055, F057–F062) sharing one fresh lane run; plant/control per file. Biome: error-level clean. `tsc --noEmit` clean. Independent TEA result: pending.

### F052

**Group the suite by subject**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M4 (ungrouped-suite).

**Reviewed location:** [apps/mobile/src/data/debounce.test.ts:41](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/src/data/debounce.test.ts:41>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** None.

**Issue:** 6 test declarations have no describe/context grouping; failures lack a suite-level subject.

**Required correction:** Group the existing cases under describe/context suites named for the module and its behavior. Use the installed test framework imports. Keep test names and assertions; move hooks only after checking their original scope and ordering.

**Scope:** The review counted 6 test declarations without subject grouping. Starting case anchors:

- Line 41: `test("§E window pin: DRAFT_DEBOUNCE_WINDOW_MS is 500 (3.8 contract, ≤500 ms batching)", () => {`
- Line 45: `test("A2-debounce: burst of 5 changes coalesces into exactly ONE write carrying the LAST payload", () => {`
- Line 65: `test("A2-debounce: a leading change waits for the trailing edge (no immediate write)", () => {`
- Line 81: `test("A2-debounce: boundary flush executes the pending write immediately", () => {`

**Acceptance checks:**

- [x] All existing cases are discoverable under meaningful subject groups, with no lost or duplicated cases.
- [x] Setup/teardown still runs with the original per-test/per-suite semantics. Any before/after hooks, singleton resets and temporary resources remain isolated.
- [x] The owning wrapper passes with positive executed tests; any changed total is explained by an explicit old-to-new mapping.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/src/data/debounce.test.ts` — every ungrouped test wrapped in ONE module-titled suite subject `describe("draft debounce scheduler: the E-section 500 ms coalescing window (A2)")` with interleaved harness defs riding inside the describe scope (eval order preserved); node:test describe/test imports; every test name and assertion byte-preserved; no tests moved or deleted (run count identical). Scenario/discovery mapping: the same arms grouped per M4. Command: direct file `node --test` + `bash scripts/dev/test-unit.sh --filter=mobile` fresh `--force`. Counts/result: green — `suites 1`, per-file tests unchanged (6), lane `Spec Tests: 699 total, 699 passed, 0 failed`. Negative control: a `TEMP-M4-control` arm planted INSIDE the new describe failed `assert.equal(1, 2)` and the failure line PRINTED THE NEW SUITE SUBJECT (`✖ draft debounce scheduler: the E-section 500 ms coalescing window (A2)`) with every real arm still green (`tests 7, pass 6, fail 1` — only the planted arm), removed after the run; byte-restore verified via `git diff`. Batch note: one of the 12-file mobile data M4 batch (F050–F055, F057–F062) sharing one fresh lane run; plant/control per file. Biome: error-level clean. `tsc --noEmit` clean. Independent TEA result: pending.

### F053

**Group the suite by subject**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M4 (ungrouped-suite).

**Reviewed location:** [apps/mobile/src/data/draft-read.test.ts:46](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/src/data/draft-read.test.ts:46>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** None.

**Issue:** 3 test declarations have no describe/context grouping; failures lack a suite-level subject.

**Required correction:** Group the existing cases under describe/context suites named for the module and its behavior. Use the installed test framework imports. Keep test names and assertions; move hooks only after checking their original scope and ordering.

**Scope:** The review counted 3 test declarations without subject grouping. Starting case anchors:

- Line 46: `test("B9-draft-read: absent row ⇒ null; the read seam issues SELECT-only (it never writes)", async () => {`
- Line 67: `test("B9-draft-read: sealed singleton id=1 with a NON-EMPTY payload ⇒ the row", async () => {`
- Line 86: `test("B9-draft-read: id=1 with an EMPTY payload ⇒ null (an empty draft is absent — the D-24-3 edge)", async () => {`

**Acceptance checks:**

- [x] All existing cases are discoverable under meaningful subject groups, with no lost or duplicated cases.
- [x] Setup/teardown still runs with the original per-test/per-suite semantics. Any before/after hooks, singleton resets and temporary resources remain isolated.
- [x] The owning wrapper passes with positive executed tests; any changed total is explained by an explicit old-to-new mapping.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/src/data/draft-read.test.ts` — every ungrouped test wrapped in ONE module-titled suite subject `describe("draft read seam: absent/empty semantics (B9, D-24-3)")` with interleaved harness defs riding inside the describe scope (eval order preserved); node:test describe/test imports; every test name and assertion byte-preserved; no tests moved or deleted (run count identical). Scenario/discovery mapping: the same arms grouped per M4. Command: direct file `node --test` + `bash scripts/dev/test-unit.sh --filter=mobile` fresh `--force`. Counts/result: green — `suites 1`, per-file tests unchanged (3), lane `Spec Tests: 699 total, 699 passed, 0 failed`. Negative control: a `TEMP-M4-control` arm planted INSIDE the new describe failed `assert.equal(1, 2)` and the failure line PRINTED THE NEW SUITE SUBJECT (`✖ draft read seam: absent/empty semantics (B9, D-24-3)`) with every real arm still green (`tests 4, pass 3, fail 1` — only the planted arm), removed after the run; byte-restore verified via `git diff`. Batch note: one of the 12-file mobile data M4 batch (F050–F055, F057–F062) sharing one fresh lane run; plant/control per file. Biome: error-level clean. `tsc --noEmit` clean. Independent TEA result: pending.

### F054

**Group the suite by subject**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M4 (ungrouped-suite).

**Reviewed location:** [apps/mobile/src/data/draft-runtime.test.ts:60](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/src/data/draft-runtime.test.ts:60>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** None.

**Issue:** 5 test declarations have no describe/context grouping; failures lack a suite-level subject.

**Required correction:** Group the existing cases under describe/context suites named for the module and its behavior. Use the installed test framework imports. Keep test names and assertions; move hooks only after checking their original scope and ordering.

**Scope:** The review counted 5 test declarations without subject grouping. Starting case anchors:

- Line 60: `test("F-7-3: a rejecting draft write is delivered to the registered observer (identity-equal) exactly once, and counted", async () => {`
- Line 88: `test("F-7-3: no observer registered — the rejection is still observed (never unhandled) and counted (silence is detectable)", async () => {`
- Line 106: `test("F-7-3: the single-writer tail survives a rejecting draft write — a later write still executes (FIFO intact)", async () => {`
- Line 139: `test("F-7-3: observer registration is replaceable/removable; the window constant stays the pinned 500 ms", () => {`

**Acceptance checks:**

- [x] All existing cases are discoverable under meaningful subject groups, with no lost or duplicated cases.
- [x] Setup/teardown still runs with the original per-test/per-suite semantics. Any before/after hooks, singleton resets and temporary resources remain isolated.
- [x] The owning wrapper passes with positive executed tests; any changed total is explained by an explicit old-to-new mapping.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/src/data/draft-runtime.test.ts` — every ungrouped test wrapped in ONE module-titled suite subject `describe("draft runtime failure observer sessions (F-7-3)")` with interleaved harness defs riding inside the describe scope (eval order preserved); node:test describe/test imports; every test name and assertion byte-preserved; no tests moved or deleted (run count identical). Scenario/discovery mapping: the same arms grouped per M4. Command: direct file `node --test` + `bash scripts/dev/test-unit.sh --filter=mobile` fresh `--force`. Counts/result: green — `suites 1`, per-file tests unchanged (5), lane `Spec Tests: 699 total, 699 passed, 0 failed`. Negative control: a `TEMP-M4-control` arm planted INSIDE the new describe failed `assert.equal(1, 2)` and the failure line PRINTED THE NEW SUITE SUBJECT (`✖ draft runtime failure observer sessions (F-7-3)`) with every real arm still green (`tests 6, pass 5, fail 1` — only the planted arm), removed after the run; byte-restore verified via `git diff`. Batch note: one of the 12-file mobile data M4 batch (F050–F055, F057–F062) sharing one fresh lane run; plant/control per file. Biome: error-level clean. `tsc --noEmit` clean. Independent TEA result: pending.

### F055

**Group the suite by subject**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M4 (ungrouped-suite).

**Reviewed location:** [apps/mobile/src/data/draft-singleton.test.ts:19](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/src/data/draft-singleton.test.ts:19>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** None.

**Issue:** 3 test declarations have no describe/context grouping; failures lack a suite-level subject.

**Required correction:** Group the existing cases under describe/context suites named for the module and its behavior. Use the installed test framework imports. Keep test names and assertions; move hooks only after checking their original scope and ordering.

**Scope:** The review counted 3 test declarations without subject grouping. Starting case anchors:

- Line 19: `test("A2-singleton: every draft write statement carries the singleton id=1 (upsert discipline)", () => {`
- Line 41: `test("A2-singleton: param tuple is exactly [1, payloadJson, updatedAtIso] (canonical shapes only)", () => {`
- Line 52: `test("A2-updatedat: updated_at is ISO 8601 UTC from the injected clock (regex pin)", () => {`

**Acceptance checks:**

- [x] All existing cases are discoverable under meaningful subject groups, with no lost or duplicated cases.
- [x] Setup/teardown still runs with the original per-test/per-suite semantics. Any before/after hooks, singleton resets and temporary resources remain isolated.
- [x] The owning wrapper passes with positive executed tests; any changed total is explained by an explicit old-to-new mapping.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/src/data/draft-singleton.test.ts` — every ungrouped test wrapped in ONE module-titled suite subject `describe("draft singleton upsert statement (A2/A2-updatedat)")` with interleaved harness defs riding inside the describe scope (eval order preserved); node:test describe/test imports; every test name and assertion byte-preserved; no tests moved or deleted (run count identical). Scenario/discovery mapping: the same arms grouped per M4. Command: direct file `node --test` + `bash scripts/dev/test-unit.sh --filter=mobile` fresh `--force`. Counts/result: green — `suites 1`, per-file tests unchanged (3), lane `Spec Tests: 699 total, 699 passed, 0 failed`. Negative control: a `TEMP-M4-control` arm planted INSIDE the new describe failed `assert.equal(1, 2)` and the failure line PRINTED THE NEW SUITE SUBJECT (`✖ draft singleton upsert statement (A2/A2-updatedat)`) with every real arm still green (`tests 4, pass 3, fail 1` — only the planted arm), removed after the run; byte-restore verified via `git diff`. Batch note: one of the 12-file mobile data M4 batch (F050–F055, F057–F062) sharing one fresh lane run; plant/control per file. Biome: error-level clean. `tsc --noEmit` clean. Independent TEA result: pending.

### F056

**Use the available user-level interaction API**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M5 (low-level-event-dispatch).

**Reviewed location:** [apps/mobile/src/data/init-failure-boundary.render.test.tsx:88](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/src/data/init-failure-boundary.render.test.tsx:88>).
**Additional cited lines:** 92, 102, 107.
**Same-file findings:** None.

**Issue:** Ordinary presses or text entry are dispatched through fireEvent, bypassing the user interaction sequence. The reviewed suite already imports and uses RNTL userEvent (for example flavor-tagging.render.test.tsx:163 and distillery-picker.render.test.tsx).

**Required correction:** Audit all cited dispatch sites and the rest of this file. Convert ordinary presses, typing and clearing to awaited userEvent actions supported by the installed held RNTL version. Keep raw events only where the test explicitly exercises a responder, lifecycle, synthetic event or non-interactive negative contract that userEvent cannot represent.

**Nearest preceding test declaration:** line 84: `test("press fires the init seam exactly once per press", async () => {`. This is a navigation anchor; inspect lexical scope before editing.

**Original source excerpt:**

```typescript
86: 		render(<Harness succeedOnAttempt={2} />);
87: 		const action = screen.getByText(strings.errorStoreReadAction);
88: 		fireEvent.press(action);
89: 		await waitFor(() => {
90: 			expect(retrySpy).toHaveBeenCalledTimes(1);
91: 		});
92: 		fireEvent.press(action);
93: 		await waitFor(() => {
```

**Acceptance checks:**

- [x] Ordinary actions await their full interaction sequence before outcome assertions. Preserve callback counts, accessibility queries, disabled states and interaction intent.
- [x] Document retained raw-event sites individually with the native/synthetic contract they prove; do not bulk-replace responder/layout/scroll events.
- [x] Keep existing RNTL and React/RN versions. Verify local declarations and existing userEvent examples; handle fake timers through the supported adapter without introducing wall-clock sleeps.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --render --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/src/data/init-failure-boundary.render.test.tsx` — all four cited retry-action presses (the per-press init-seam count arm and the fail-then-succeed re-arm arm) convert to `await user.press(action)` over one local `const user = userEvent.setup()` per test placed after the action lookup; `fireEvent` drops from the import (whole-file audit: no other dispatch sites; nothing retained raw; no timers). The retried-count and re-arm censuses keep their waits verbatim. Scenario/discovery mapping: all 8 tests, same describe, assertions byte-identical. Command: `bash scripts/dev/test-unit.sh --render --filter=mobile`. Counts/result: green — `Test Suites: 37 passed, 37 total; Tests: 653 passed, 653 total` (fresh uncached `--force`); direct file `8 passed, 8 total` re-proved after the control restore; `tsc --noEmit` clean. Negative control: a TEMP `disabled` on the shared `QuietError` recovery action (`packages/ui-native/src/components/quiet-error.tsx`, onPress preserved) — the awaited user presses refused the disabled control and the two retry arms failed (the init seam never re-invoked; `2 failed, 6 passed, 8 total`), the exact false-proof class; restored via checkout byte-identical (empty diff) and re-proved `8 passed, 8 total`. Biome: error-level clean. Independent TEA result: pending.

### F057

**Group the suite by subject**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M4 (ungrouped-suite).

**Reviewed location:** [apps/mobile/src/data/key-lifecycle-wiring.test.ts:78](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/src/data/key-lifecycle-wiring.test.ts:78>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** None.

**Issue:** 6 test declarations have no describe/context grouping; failures lack a suite-level subject.

**Required correction:** Group the existing cases under describe/context suites named for the module and its behavior. Use the installed test framework imports. Keep test names and assertions; move hooks only after checking their original scope and ordering.

**Scope:** The review counted 6 test declarations without subject grouping. Starting case anchors:

- Line 78: `test("F-7-1 null-stored + probe-pass (fresh file): mint in memory, persist AFTER the probe — the pinned generate-first-launch row", async () => {`
- Line 106: `test("F-7-1 null-stored + probe-fail (missing key over a present DB): NOTHING persisted — never mint-over-present (AC3 fail-closed)", async () => {`
- Line 130: `test("F-7-1 stored + probe-pass: reuse-stored byte-equal — zero mint, zero persist (§C no-regeneration)", async () => {`
- Line 144: `test("F-7-1 stored + probe-fail (present DB unreadable under the stored key): fail-closed throw, zero persist", async () => {`

**Acceptance checks:**

- [x] All existing cases are discoverable under meaningful subject groups, with no lost or duplicated cases.
- [x] Setup/teardown still runs with the original per-test/per-suite semantics. Any before/after hooks, singleton resets and temporary resources remain isolated.
- [x] The owning wrapper passes with positive executed tests; any changed total is explained by an explicit old-to-new mapping.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/src/data/key-lifecycle-wiring.test.ts` — every ungrouped test wrapped in ONE module-titled suite subject `describe("key lifecycle wiring through the decision-table orchestration (F-7-1)")` with interleaved harness defs riding inside the describe scope (eval order preserved); node:test describe/test imports; every test name and assertion byte-preserved; no tests moved or deleted (run count identical). Scenario/discovery mapping: the same arms grouped per M4. Command: direct file `node --test` + `bash scripts/dev/test-unit.sh --filter=mobile` fresh `--force`. Counts/result: green — `suites 1`, per-file tests unchanged (6), lane `Spec Tests: 699 total, 699 passed, 0 failed`. Negative control: a `TEMP-M4-control` arm planted INSIDE the new describe failed `assert.equal(1, 2)` and the failure line PRINTED THE NEW SUITE SUBJECT (`✖ key lifecycle wiring through the decision-table orchestration (F-7-1)`) with every real arm still green (`tests 7, pass 6, fail 1` — only the planted arm), removed after the run; byte-restore verified via `git diff`. Batch note: one of the 12-file mobile data M4 batch (F050–F055, F057–F062) sharing one fresh lane run; plant/control per file. Biome: error-level clean. `tsc --noEmit` clean. Independent TEA result: pending.

### F058

**Group the suite by subject**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M4 (ungrouped-suite).

**Reviewed location:** [apps/mobile/src/data/key-lifecycle.test.ts:27](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/src/data/key-lifecycle.test.ts:27>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** None.

**Issue:** 7 test declarations have no describe/context grouping; failures lack a suite-level subject.

**Required correction:** Group the existing cases under describe/context suites named for the module and its behavior. Use the installed test framework imports. Keep test names and assertions; move hooks only after checking their original scope and ordering.

**Scope:** The review counted 7 test declarations without subject grouping. Starting case anchors:

- Line 27: `test("A1-keygen: canonical form is exactly 64 lowercase hex chars derived from injected entropy", () => {`
- Line 38: `test("A1-keygen: wrong-width entropy is rejected loudly (never silently truncated/padded)", () => {`
- Line 46: `test("A1-keygen: existing key is never regenerated — returned byte-equal to the stored stand-in (§C)", () => {`
- Line 56: `test("A1-keygen: first launch (no stored key, no DB) plans a first-launch generation", () => {`

**Acceptance checks:**

- [x] All existing cases are discoverable under meaningful subject groups, with no lost or duplicated cases.
- [x] Setup/teardown still runs with the original per-test/per-suite semantics. Any before/after hooks, singleton resets and temporary resources remain isolated.
- [x] The owning wrapper passes with positive executed tests; any changed total is explained by an explicit old-to-new mapping.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/src/data/key-lifecycle.test.ts` — every ungrouped test wrapped in ONE module-titled suite subject `describe("keygen + key-lifecycle decision table (A1/R-010/A3)")` with interleaved harness defs riding inside the describe scope (eval order preserved); node:test describe/test imports; every test name and assertion byte-preserved; no tests moved or deleted (run count identical). Scenario/discovery mapping: the same arms grouped per M4. Command: direct file `node --test` + `bash scripts/dev/test-unit.sh --filter=mobile` fresh `--force`. Counts/result: green — `suites 1`, per-file tests unchanged (7), lane `Spec Tests: 699 total, 699 passed, 0 failed`. Negative control: a `TEMP-M4-control` arm planted INSIDE the new describe failed `assert.equal(1, 2)` and the failure line PRINTED THE NEW SUITE SUBJECT (`✖ keygen + key-lifecycle decision table (A1/R-010/A3)`) with every real arm still green (`tests 8, pass 7, fail 1` — only the planted arm), removed after the run; byte-restore verified via `git diff`. Batch note: one of the 12-file mobile data M4 batch (F050–F055, F057–F062) sharing one fresh lane run; plant/control per file. Biome: error-level clean. `tsc --noEmit` clean. Independent TEA result: pending.

### F059

**Group the suite by subject**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M4 (ungrouped-suite).

**Reviewed location:** [apps/mobile/src/data/meta-errors.test.ts:44](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/src/data/meta-errors.test.ts:44>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** None.

**Issue:** 6 test declarations have no describe/context grouping; failures lack a suite-level subject.

**Required correction:** Group the existing cases under describe/context suites named for the module and its behavior. Use the installed test framework imports. Keep test names and assertions; move hooks only after checking their original scope and ordering.

**Scope:** The review counted 6 test declarations without subject grouping. Starting case anchors:

- Line 44: `test("6a-meta: exec rejection propagates UNWRAPPED from set (same error object, no swallow/rewrite)", async () => {`
- Line 62: `test("6a-meta: queryRows rejection propagates UNWRAPPED from get (same error object)", async () => {`
- Line 76: `test("6a-meta: missing key maps to null on an empty row set — never throws, never fabricates", async () => {`
- Line 85: `test("6a-meta: channel discipline — get emits exactly ONE read statement and ZERO writes; set exactly ONE write and ZERO reads", async () => {`

**Acceptance checks:**

- [x] All existing cases are discoverable under meaningful subject groups, with no lost or duplicated cases.
- [x] Setup/teardown still runs with the original per-test/per-suite semantics. Any before/after hooks, singleton resets and temporary resources remain isolated.
- [x] The owning wrapper passes with positive executed tests; any changed total is explained by an explicit old-to-new mapping.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/src/data/meta-errors.test.ts` — every ungrouped test wrapped in ONE module-titled suite subject `describe("meta seam error and edge classes (6a-meta)")` with interleaved harness defs riding inside the describe scope (eval order preserved); node:test describe/test imports; every test name and assertion byte-preserved; no tests moved or deleted (run count identical). Scenario/discovery mapping: the same arms grouped per M4. Command: direct file `node --test` + `bash scripts/dev/test-unit.sh --filter=mobile` fresh `--force`. Counts/result: green — `suites 1`, per-file tests unchanged (6), lane `Spec Tests: 699 total, 699 passed, 0 failed`. Negative control: a `TEMP-M4-control` arm planted INSIDE the new describe failed `assert.equal(1, 2)` and the failure line PRINTED THE NEW SUITE SUBJECT (`✖ meta seam error and edge classes (6a-meta)`) with every real arm still green (`tests 7, pass 6, fail 1` — only the planted arm), removed after the run; byte-restore verified via `git diff`. Batch note: one of the 12-file mobile data M4 batch (F050–F055, F057–F062) sharing one fresh lane run; plant/control per file. Biome: error-level clean. `tsc --noEmit` clean. Independent TEA result: pending.

### F060

**Group the suite by subject**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M4 (ungrouped-suite).

**Reviewed location:** [apps/mobile/src/data/meta.test.ts:40](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/src/data/meta.test.ts:40>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** None.

**Issue:** 3 test declarations have no describe/context grouping; failures lack a suite-level subject.

**Required correction:** Group the existing cases under describe/context suites named for the module and its behavior. Use the installed test framework imports. Keep test names and assertions; move hooks only after checking their original scope and ordering.

**Scope:** The review counted 3 test declarations without subject grouping. Starting case anchors:

- Line 40: `test("A2-meta: seeded EMPTY at init — zero key rows (R-012 consumer-key pre-creation discipline)", () => {`
- Line 50: `test("A2-meta: get/set seam round-trips a value byte-equal via the recording double", async () => {`
- Line 59: `test("A2-meta: set upserts — writing the same key overwrites rather than duplicates", async () => {`

**Acceptance checks:**

- [x] All existing cases are discoverable under meaningful subject groups, with no lost or duplicated cases.
- [x] Setup/teardown still runs with the original per-test/per-suite semantics. Any before/after hooks, singleton resets and temporary resources remain isolated.
- [x] The owning wrapper passes with positive executed tests; any changed total is explained by an explicit old-to-new mapping.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/src/data/meta.test.ts` — every ungrouped test wrapped in ONE module-titled suite subject `describe("meta get/set seam (A2-meta)")` with interleaved harness defs riding inside the describe scope (eval order preserved); node:test describe/test imports; every test name and assertion byte-preserved; no tests moved or deleted (run count identical). Scenario/discovery mapping: the same arms grouped per M4. Command: direct file `node --test` + `bash scripts/dev/test-unit.sh --filter=mobile` fresh `--force`. Counts/result: green — `suites 1`, per-file tests unchanged (3), lane `Spec Tests: 699 total, 699 passed, 0 failed`. Negative control: a `TEMP-M4-control` arm planted INSIDE the new describe failed `assert.equal(1, 2)` and the failure line PRINTED THE NEW SUITE SUBJECT (`✖ meta get/set seam (A2-meta)`) with every real arm still green (`tests 4, pass 3, fail 1` — only the planted arm), removed after the run; byte-restore verified via `git diff`. Batch note: one of the 12-file mobile data M4 batch (F050–F055, F057–F062) sharing one fresh lane run; plant/control per file. Biome: error-level clean. `tsc --noEmit` clean. Independent TEA result: pending.

### F061

**Group the suite by subject**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M4 (ungrouped-suite).

**Reviewed location:** [apps/mobile/src/data/migrations-bookkeeping.test.ts:21](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/src/data/migrations-bookkeeping.test.ts:21>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** None.

**Issue:** 5 test declarations have no describe/context grouping; failures lack a suite-level subject.

**Required correction:** Group the existing cases under describe/context suites named for the module and its behavior. Use the installed test framework imports. Keep test names and assertions; move hooks only after checking their original scope and ordering.

**Scope:** The review counted 5 test declarations without subject grouping. Starting case anchors:

- Line 21: `test("A3-bookkeeping: forward-only continuation — strictly-append steps above max applied", () => {`
- Line 35: `test("A3-bookkeeping: re-application of an applied chain is a zero-statement no-op (OTA-survival core)", () => {`
- Line 41: `test("A3-bookkeeping: empty applied set plans the full chain (fresh install baseline)", () => {`
- Line 47: `test("A3-bookkeeping: a gap fails loudly into the init-failure decision — never a destructive rebuild", () => {`

**Acceptance checks:**

- [x] All existing cases are discoverable under meaningful subject groups, with no lost or duplicated cases.
- [x] Setup/teardown still runs with the original per-test/per-suite semantics. Any before/after hooks, singleton resets and temporary resources remain isolated.
- [x] The owning wrapper passes with positive executed tests; any changed total is explained by an explicit old-to-new mapping.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/src/data/migrations-bookkeeping.test.ts` — every ungrouped test wrapped in ONE module-titled suite subject `describe("migration bookkeeping: forward-only continuation (A3)")` with interleaved harness defs riding inside the describe scope (eval order preserved); node:test describe/test imports; every test name and assertion byte-preserved; no tests moved or deleted (run count identical). Scenario/discovery mapping: the same arms grouped per M4. Command: direct file `node --test` + `bash scripts/dev/test-unit.sh --filter=mobile` fresh `--force`. Counts/result: green — `suites 1`, per-file tests unchanged (5), lane `Spec Tests: 699 total, 699 passed, 0 failed`. Negative control: a `TEMP-M4-control` arm planted INSIDE the new describe failed `assert.equal(1, 2)` and the failure line PRINTED THE NEW SUITE SUBJECT (`✖ migration bookkeeping: forward-only continuation (A3)`) with every real arm still green (`tests 6, pass 5, fail 1` — only the planted arm), removed after the run; byte-restore verified via `git diff`. Batch note: one of the 12-file mobile data M4 batch (F050–F055, F057–F062) sharing one fresh lane run; plant/control per file. Biome: error-level clean. `tsc --noEmit` clean. Independent TEA result: pending.

### F062

**Group the suite by subject**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M4 (ungrouped-suite).

**Reviewed location:** [apps/mobile/src/data/migrations-rollback.test.ts:61](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/src/data/migrations-rollback.test.ts:61>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** None.

**Issue:** 5 test declarations have no describe/context grouping; failures lack a suite-level subject.

**Required correction:** Group the existing cases under describe/context suites named for the module and its behavior. Use the installed test framework imports. Keep test names and assertions; move hooks only after checking their original scope and ordering.

**Scope:** The review counted 5 test declarations without subject grouping. Starting case anchors:

- Line 61: `test("A3-rollback-pure: injected mid-chain fault leaves bookkeeping at last-good; prior state readable; resume at fault point", () => {`
- Line 105: `test("A3-rollback-pure: a clean chain commits every step and records full bookkeeping", () => {`
- Line 173: `test("F-7-4: the applied-id record lands INSIDE the step transaction (begin → run → record → commit per step)", () => {`
- Line 203: `test("F-7-4: a bookkeeping-record fault inside the transaction rolls the step back — last-good consistency, replay on resume, no terminal fail-closed loop", () => {`

**Acceptance checks:**

- [x] All existing cases are discoverable under meaningful subject groups, with no lost or duplicated cases.
- [x] Setup/teardown still runs with the original per-test/per-suite semantics. Any before/after hooks, singleton resets and temporary resources remain isolated.
- [x] The owning wrapper passes with positive executed tests; any changed total is explained by an explicit old-to-new mapping.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/src/data/migrations-rollback.test.ts` — every ungrouped test wrapped in ONE module-titled suite subject `describe("migration rollback purity + guarded bookkeeping (A3/F-7-4/F-7-5)")` with interleaved harness defs riding inside the describe scope (eval order preserved); node:test describe/test imports; every test name and assertion byte-preserved; no tests moved or deleted (run count identical). Scenario/discovery mapping: the same arms grouped per M4. Command: direct file `node --test` + `bash scripts/dev/test-unit.sh --filter=mobile` fresh `--force`. Counts/result: green — `suites 1`, per-file tests unchanged (5), lane `Spec Tests: 699 total, 699 passed, 0 failed`. Negative control: a `TEMP-M4-control` arm planted INSIDE the new describe failed `assert.equal(1, 2)` and the failure line PRINTED THE NEW SUITE SUBJECT (`✖ migration rollback purity + guarded bookkeeping (A3/F-7-4/F-7-5)`) with every real arm still green (`tests 6, pass 5, fail 1` — only the planted arm), removed after the run; byte-restore verified via `git diff`. Batch note: one of the 12-file mobile data M4 batch (F050–F055, F057–F062) sharing one fresh lane run; plant/control per file. Biome: error-level clean. `tsc --noEmit` clean. Independent TEA result: pending.

### F063

**Group the suite by subject**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M4 (ungrouped-suite).

**Reviewed location:** [apps/mobile/src/data/palate-evidence.test.ts:175](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/src/data/palate-evidence.test.ts:175>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** None.

**Issue:** 11 test declarations have no describe/context grouping; failures lack a suite-level subject.

**Required correction:** Group the existing cases under describe/context suites named for the module and its behavior. Use the installed test framework imports. Keep test names and assertions; move hooks only after checking their original scope and ordering.

**Scope:** The review counted 11 test declarations without subject grouping. Starting case anchors:

- Line 175: `test("5.3-UNIT-001 U01-1 [P0] denominator pairing: k = membership-set Loved rows, n = the locked derivation observations verbatim — a fixture where naive per-tag counting diverges — RED: the evidence ` (continued in source)
- Line 210: `test("5.3-UNIT-001 U01-1 sibling [P0] cross-family membership (5.3 remediation wave 1): an entry resolving to TWO families counts in BOTH families' supporting sets — its Loved verdict contributes k to` (continued in source)
- Line 228: `test("5.3-UNIT-001 U01-2 [P0] k <= n invariant: multi-tag same-family entries count ONCE; every-supporting-row-Loved still satisfies k == n; seeded sweep asserts k <= n for every family — RED: the evi` (continued in source)
- Line 246: `test("5.3-UNIT-001 U01-3 [P0] absent/null verdict = absence: such rows stay inside n (supporting membership) but never enter k; nothing is invented as Loved — RED: the evidence module does not exist",` (continued in source)

**Acceptance checks:**

- [x] All existing cases are discoverable under meaningful subject groups, with no lost or duplicated cases.
- [x] Setup/teardown still runs with the original per-test/per-suite semantics. Any before/after hooks, singleton resets and temporary resources remain isolated.
- [x] The owning wrapper passes with positive executed tests; any changed total is explained by an explicit old-to-new mapping.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/src/data/palate-evidence.test.ts` — every ungrouped test wrapped in ONE module-titled suite subject `describe("palate evidence composition + rendering-gate detectors (5.3-UNIT-001 U01)")` with interleaved harness defs riding inside the describe scope; node:test describe/test imports; every test name and assertion byte-preserved; run count identical. Scenario/discovery mapping: the same arms grouped per M4. Command: direct file `node --test` + `bash scripts/dev/test-unit.sh --filter=mobile` fresh `--force`. Counts/result: green — `suites 1`, per-file tests unchanged (11), lane `Spec Tests: 699 total, 699 passed, 0 failed`. Negative control: a `TEMP-M4-control` arm planted INSIDE the new describe failed `assert.equal(1, 2)` and the failure line PRINTED THE NEW SUITE SUBJECT (`✖ palate evidence composition + rendering-gate detectors (5.3-UNIT-001 U01)`) with every real arm still green (`fail 1`, only the planted arm), removed after the run; byte-restore verified via `git diff`. Batch note: one of the 8-file mobile data M4 batch (F063-F065, F067-F071) sharing one fresh lane run; plant/control per file. Biome: error-level clean. `tsc --noEmit` clean. Independent TEA result: pending.

### F064

**Group the suite by subject**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M4 (ungrouped-suite).

**Reviewed location:** [apps/mobile/src/data/pragma-key.test.ts:18](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/src/data/pragma-key.test.ts:18>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** None.

**Issue:** 3 test declarations have no describe/context grouping; failures lack a suite-level subject.

**Required correction:** Group the existing cases under describe/context suites named for the module and its behavior. Use the installed test framework imports. Keep test names and assertions; move hooks only after checking their original scope and ordering.

**Scope:** The review counted 3 test declarations without subject grouping. Starting case anchors:

- Line 18: `test("A1-pragma: builder emits exactly \"PRAGMA key = '<64-hex>';\"", () => {`
- Line 33: `test("A1-pragma: builder is deterministic and quote-delimited exactly once", () => {`
- Line 47: `test("A1-pragma: non-canonical key material is rejected loudly (builder never formats raw/garbage)", () => {`

**Acceptance checks:**

- [x] All existing cases are discoverable under meaningful subject groups, with no lost or duplicated cases.
- [x] Setup/teardown still runs with the original per-test/per-suite semantics. Any before/after hooks, singleton resets and temporary resources remain isolated.
- [x] The owning wrapper passes with positive executed tests; any changed total is explained by an explicit old-to-new mapping.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/src/data/pragma-key.test.ts` — every ungrouped test wrapped in ONE module-titled suite subject `describe("PRAGMA key statement builder (A1-pragma)")` with interleaved harness defs riding inside the describe scope; node:test describe/test imports; every test name and assertion byte-preserved; run count identical. Scenario/discovery mapping: the same arms grouped per M4. Command: direct file `node --test` + `bash scripts/dev/test-unit.sh --filter=mobile` fresh `--force`. Counts/result: green — `suites 1`, per-file tests unchanged (3), lane `Spec Tests: 699 total, 699 passed, 0 failed`. Negative control: a `TEMP-M4-control` arm planted INSIDE the new describe failed `assert.equal(1, 2)` and the failure line PRINTED THE NEW SUITE SUBJECT (`✖ PRAGMA key statement builder (A1-pragma)`) with every real arm still green (`fail 1`, only the planted arm), removed after the run; byte-restore verified via `git diff`. Batch note: one of the 8-file mobile data M4 batch (F063-F065, F067-F071) sharing one fresh lane run; plant/control per file. Biome: error-level clean. `tsc --noEmit` clean. Independent TEA result: pending.

### F065

**Group the suite by subject**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M4 (ungrouped-suite).

**Reviewed location:** [apps/mobile/src/data/schema.test.ts:18](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/src/data/schema.test.ts:18>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** None.

**Issue:** 4 test declarations have no describe/context grouping; failures lack a suite-level subject.

**Required correction:** Group the existing cases under describe/context suites named for the module and its behavior. Use the installed test framework imports. Keep test names and assertions; move hooks only after checking their original scope and ordering.

**Scope:** The review counted 4 test declarations without subject grouping. Starting case anchors:

- Line 18: `test("A2-schema: exactly two tables exported with spine-ER verbatim names", () => {`
- Line 23: `test("A2-schema: draft columns spine-ER exact (id INTEGER PK singleton, draft_entry JSON, updated_at TEXT)", () => {`
- Line 37: `test("A2-schema: meta columns spine-ER exact (key TEXT PK, value TEXT)", () => {`
- Line 45: `test("A2-schema: meta ownership comment block present at the schema source (record-owned vs device-local split visible)", () => {`

**Acceptance checks:**

- [x] All existing cases are discoverable under meaningful subject groups, with no lost or duplicated cases.
- [x] Setup/teardown still runs with the original per-test/per-suite semantics. Any before/after hooks, singleton resets and temporary resources remain isolated.
- [x] The owning wrapper passes with positive executed tests; any changed total is explained by an explicit old-to-new mapping.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/src/data/schema.test.ts` — every ungrouped test wrapped in ONE module-titled suite subject `describe("schema shape + meta ownership comment (A2-schema)")` with interleaved harness defs riding inside the describe scope; node:test describe/test imports; every test name and assertion byte-preserved; run count identical. Scenario/discovery mapping: the same arms grouped per M4. Command: direct file `node --test` + `bash scripts/dev/test-unit.sh --filter=mobile` fresh `--force`. Counts/result: green — `suites 1`, per-file tests unchanged (4), lane `Spec Tests: 699 total, 699 passed, 0 failed`. Negative control: a `TEMP-M4-control` arm planted INSIDE the new describe failed `assert.equal(1, 2)` and the failure line PRINTED THE NEW SUITE SUBJECT (`✖ schema shape + meta ownership comment (A2-schema)`) with every real arm still green (`fail 1`, only the planted arm), removed after the run; byte-restore verified via `git diff`. Batch note: one of the 8-file mobile data M4 batch (F063-F065, F067-F071) sharing one fresh lane run; plant/control per file. Biome: error-level clean. `tsc --noEmit` clean. Independent TEA result: pending.

### F066

**Flatten the nested case matrix**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M7 (excessive-nesting).

**Reviewed location:** [apps/mobile/src/data/share-payload-wiring.test.ts:284](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/src/data/share-payload-wiring.test.ts:284>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** None.

**Issue:** The parity assertion is nested inside four for loops (nameOverride, distillery, expression, target), exceeding three block levels.

**Required correction:** Generate the Cartesian case table separately and iterate it with a flat assertion body or named parameterized tests. Preserve four values for each of nameOverride, distillery and expression, crossed with all three targets.

**Nearest preceding test declaration:** line 218: `test("W01-4 buy/unnamed seam parity (automation expansion): the composer's ai-buy TypeError agrees with decideTargetAvailability's disabled state over the same fixture corpus — and friend/find-similar compose exactly when available", () => ` (continued in source). This is a navigation anchor; inspect lexical scope before editing.

**Original source excerpt:**

```typescript
282: 		let buyNamed = 0;
283: 		let buyDisabled = 0;
284: 		for (const nameOverride of factValues) {
285: 			for (const distillery of factValues) {
286: 				for (const expression of factValues) {
287: 					const snapshot = { ...baseSnapshot, name_override: nameOverride, distillery, expression };
288: 					const availability = decideTargetAvailability(snapshot);
289: 					for (const target of ["friend", "ai-find-similar", "ai-buy"] as const) {
```

**Acceptance checks:**

- [x] The resulting census is exactly 4 * 4 * 4 * 3 = 192 combinations, including all 64 identity combinations and each target.
- [x] Keep the original availability/projection parity assertions for every combination. Assertion nesting is no more than three block levels; useful case labels identify all four inputs.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/src/data/share-payload-wiring.test.ts` (the W01-4 seam-parity arm) — the 4×4×4×3 corpus is now GENERATED as a flat table (each entry pre-computes its snapshot/availability/target and carries a 4-input label `facts @ target`), then the parity assertion runs in ONE flat loop — assertion nesting is at most two block levels; a new `assert.equal(parityCases.length, 192, …)` pins the exact 192-combination census up front and the 64 buy census remains (per ai-buy case). Every original parity assertion value/message shape preserved (the message now names all four inputs); the fail-closed non-string boundary block was already at most three levels and stays untouched. Scenario/discovery mapping: same single W01-4 test, same describe, same modules. Command: `bash scripts/dev/test-unit.sh --filter=mobile`. Counts/result: green — `Spec Tests: 699 total, 699 passed, 0 failed` (fresh uncached `--force`); direct file `tests 5; pass 5; fail 0` (re-proved after the control restore); `tsc --noEmit` clean. Negative control: a TEMP drift in `isPresentFact` (`apps/mobile/src/data/share-decisions.ts` — a whitespace-only fact counts present while the domain predicate trims) — the exact parity-drift class this arm exists for — failed the file at the flat loop's NAMED label (`seam parity failed for {"nameOverride":null,"distillery":null,"expression":"  "} @ ai-buy`; `2 failed, 3 passed` — the W01-4 arm plus the non-vacuity consequence), proving the flattened table still has full per-case teeth; restored via checkout byte-identical (empty diff) and re-proved `5 pass`. Biome: error-level clean. Independent TEA result: pending.

### F067

**Group the suite by subject**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M4 (ungrouped-suite).

**Reviewed location:** [apps/mobile/src/data/taxonomy-loader.test.ts:96](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/src/data/taxonomy-loader.test.ts:96>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** None.

**Issue:** 10 test declarations have no describe/context grouping; failures lack a suite-level subject.

**Required correction:** Group the existing cases under describe/context suites named for the module and its behavior. Use the installed test framework imports. Keep test names and assertions; move hooks only after checking their original scope and ordering.

**Scope:** The review counted 10 test declarations without subject grouping. Starting case anchors:

- Line 96: `test("L1-loader-happy: injected legal trio ⇒ { ok:true } with parsed data + version map matching fixture versions", async () => {`
- Line 124: `test("L2-defect-distilleries: planted bad shape (record missing 'types') ⇒ typed fail naming artifact 'distilleries'; NEVER throws", async () => {`
- Line 151: `test("L3-defect-lexicon: planted missing version ⇒ typed fail naming 'flavorLexicon'; never throws", async () => {`
- Line 178: `test("L4-defect-origin: planted off-enum value (invented type key) ⇒ typed fail naming 'originOptions'; never throws", async () => {`

**Acceptance checks:**

- [x] All existing cases are discoverable under meaningful subject groups, with no lost or duplicated cases.
- [x] Setup/teardown still runs with the original per-test/per-suite semantics. Any before/after hooks, singleton resets and temporary resources remain isolated.
- [x] The owning wrapper passes with positive executed tests; any changed total is explained by an explicit old-to-new mapping.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/src/data/taxonomy-loader.test.ts` — every ungrouped test wrapped in ONE module-titled suite subject `describe("taxonomy loader happy/defect/import-surface arms (L1-L7/B4/N1/N3)")` with interleaved harness defs riding inside the describe scope; node:test describe/test imports; every test name and assertion byte-preserved; run count identical. Scenario/discovery mapping: the same arms grouped per M4. Command: direct file `node --test` + `bash scripts/dev/test-unit.sh --filter=mobile` fresh `--force`. Counts/result: green — `suites 1`, per-file tests unchanged (10), lane `Spec Tests: 699 total, 699 passed, 0 failed`. Negative control: a `TEMP-M4-control` arm planted INSIDE the new describe failed `assert.equal(1, 2)` and the failure line PRINTED THE NEW SUITE SUBJECT (`✖ taxonomy loader happy/defect/import-surface arms (L1-L7/B4/N1/N3)`) with every real arm still green (`fail 1`, only the planted arm), removed after the run; byte-restore verified via `git diff`. Batch note: one of the 8-file mobile data M4 batch (F063-F065, F067-F071) sharing one fresh lane run; plant/control per file. Biome: error-level clean. `tsc --noEmit` clean. Independent TEA result: pending.

### F068

**Group the suite by subject**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M4 (ungrouped-suite).

**Reviewed location:** [apps/mobile/src/data/wiring-config.test.ts:29](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/src/data/wiring-config.test.ts:29>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** None.

**Issue:** 4 test declarations have no describe/context grouping; failures lack a suite-level subject.

**Required correction:** Group the existing cases under describe/context suites named for the module and its behavior. Use the installed test framework imports. Keep test names and assertions; move hooks only after checking their original scope and ordering.

**Scope:** The review counted 4 test declarations without subject grouping. Starting case anchors:

- Line 29: `test("A1-config arm A: expo-sqlite plugin wired as ['expo-sqlite', { useSQLCipher: true }]", () => {`
- Line 47: `test("A1-config arm B: expo-secure-store plugin wired (key lifecycle storage channel)", () => {`
- Line 55: `test("A1-config arm C (GREEN guard): newArchEnabled + runtimeVersion policy appVersion retained", () => {`
- Line 64: `test("A1-backup-channels arm D: plugin default Android auto-backup exclusion not overridden", () => {`

**Acceptance checks:**

- [x] All existing cases are discoverable under meaningful subject groups, with no lost or duplicated cases.
- [x] Setup/teardown still runs with the original per-test/per-suite semantics. Any before/after hooks, singleton resets and temporary resources remain isolated.
- [x] The owning wrapper passes with positive executed tests; any changed total is explained by an explicit old-to-new mapping.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/src/data/wiring-config.test.ts` — every ungrouped test wrapped in ONE module-titled suite subject `describe("app config wiring pins (A1-config/A1-backup-channels)")` with interleaved harness defs riding inside the describe scope; node:test describe/test imports; every test name and assertion byte-preserved; run count identical. Scenario/discovery mapping: the same arms grouped per M4. Command: direct file `node --test` + `bash scripts/dev/test-unit.sh --filter=mobile` fresh `--force`. Counts/result: green — `suites 1`, per-file tests unchanged (4), lane `Spec Tests: 699 total, 699 passed, 0 failed`. Negative control: a `TEMP-M4-control` arm planted INSIDE the new describe failed `assert.equal(1, 2)` and the failure line PRINTED THE NEW SUITE SUBJECT (`✖ app config wiring pins (A1-config/A1-backup-channels)`) with every real arm still green (`fail 1`, only the planted arm), removed after the run; byte-restore verified via `git diff`. Batch note: one of the 8-file mobile data M4 batch (F063-F065, F067-F071) sharing one fresh lane run; plant/control per file. Biome: error-level clean. `tsc --noEmit` clean. Independent TEA result: pending.

### F069

**Group the suite by subject**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M4 (ungrouped-suite).

**Reviewed location:** [apps/mobile/src/data/wiring-docs.test.ts:25](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/src/data/wiring-docs.test.ts:25>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** None.

**Issue:** 3 test declarations have no describe/context grouping; failures lack a suite-level subject.

**Required correction:** Group the existing cases under describe/context suites named for the module and its behavior. Use the installed test framework imports. Keep test names and assertions; move hooks only after checking their original scope and ordering.

**Scope:** The review counted 3 test declarations without subject grouping. Starting case anchors:

- Line 25: `test("A1-docs arm A: docs/monorepo.md — hedge removed, dev-build requirement stated", () => {`
- Line 42: `test("A1-docs arm B: docs/ci-cd.md — hedge removed, dev-build requirement stated", () => {`
- Line 59: `test("A1/A2-wiring arm: docs/ci-cd.md inventories the L3 native-arms script with its cadence", () => {`

**Acceptance checks:**

- [x] All existing cases are discoverable under meaningful subject groups, with no lost or duplicated cases.
- [x] Setup/teardown still runs with the original per-test/per-suite semantics. Any before/after hooks, singleton resets and temporary resources remain isolated.
- [x] The owning wrapper passes with positive executed tests; any changed total is explained by an explicit old-to-new mapping.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/src/data/wiring-docs.test.ts` — every ungrouped test wrapped in ONE module-titled suite subject `describe("wiring docs pins (A1-docs/A1-A2-wiring)")` with interleaved harness defs riding inside the describe scope; node:test describe/test imports; every test name and assertion byte-preserved; run count identical. Scenario/discovery mapping: the same arms grouped per M4. Command: direct file `node --test` + `bash scripts/dev/test-unit.sh --filter=mobile` fresh `--force`. Counts/result: green — `suites 1`, per-file tests unchanged (3), lane `Spec Tests: 699 total, 699 passed, 0 failed`. Negative control: a `TEMP-M4-control` arm planted INSIDE the new describe failed `assert.equal(1, 2)` and the failure line PRINTED THE NEW SUITE SUBJECT (`✖ wiring docs pins (A1-docs/A1-A2-wiring)`) with every real arm still green (`fail 1`, only the planted arm), removed after the run; byte-restore verified via `git diff`. Batch note: one of the 8-file mobile data M4 batch (F063-F065, F067-F071) sharing one fresh lane run; plant/control per file. Biome: error-level clean. `tsc --noEmit` clean. Independent TEA result: pending.

### F070

**Group the suite by subject**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M4 (ungrouped-suite).

**Reviewed location:** [apps/mobile/src/data/wiring-pins-edge.test.ts:20](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/src/data/wiring-pins-edge.test.ts:20>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** None.

**Issue:** 4 test declarations have no describe/context grouping; failures lack a suite-level subject.

**Required correction:** Group the existing cases under describe/context suites named for the module and its behavior. Use the installed test framework imports. Keep test names and assertions; move hooks only after checking their original scope and ordering.

**Scope:** The review counted 4 test declarations without subject grouping. Starting case anchors:

- Line 20: `test("A1-pins+edge arm A (GREEN guard): root pins drizzle-orm@0.45.2 + drizzle-kit@0.31.10 exact", () => {`
- Line 35: `test("A1-pins+edge arm B: apps/mobile records drizzle-orm@0.45.2 as runtime dependency", () => {`
- Line 44: `test("A1-pins+edge arm C: apps/mobile records the @forgetfuldrinker/domain workspace edge", () => {`
- Line 53: `test("A1-pins+edge arm D: apps/mobile records exact-pinned expo-sqlite + expo-secure-store", () => {`

**Acceptance checks:**

- [x] All existing cases are discoverable under meaningful subject groups, with no lost or duplicated cases.
- [x] Setup/teardown still runs with the original per-test/per-suite semantics. Any before/after hooks, singleton resets and temporary resources remain isolated.
- [x] The owning wrapper passes with positive executed tests; any changed total is explained by an explicit old-to-new mapping.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/src/data/wiring-pins-edge.test.ts` — every ungrouped test wrapped in ONE module-titled suite subject `describe("wiring pins + dependency edges (A1-pins+edge)")` with interleaved harness defs riding inside the describe scope; node:test describe/test imports; every test name and assertion byte-preserved; run count identical. Scenario/discovery mapping: the same arms grouped per M4. Command: direct file `node --test` + `bash scripts/dev/test-unit.sh --filter=mobile` fresh `--force`. Counts/result: green — `suites 1`, per-file tests unchanged (4), lane `Spec Tests: 699 total, 699 passed, 0 failed`. Negative control: a `TEMP-M4-control` arm planted INSIDE the new describe failed `assert.equal(1, 2)` and the failure line PRINTED THE NEW SUITE SUBJECT (`✖ wiring pins + dependency edges (A1-pins+edge)`) with every real arm still green (`fail 1`, only the planted arm), removed after the run; byte-restore verified via `git diff`. Batch note: one of the 8-file mobile data M4 batch (F063-F065, F067-F071) sharing one fresh lane run; plant/control per file. Biome: error-level clean. `tsc --noEmit` clean. Independent TEA result: pending.

### F071

**Group the suite by subject**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M4 (ungrouped-suite).

**Reviewed location:** [apps/mobile/src/data/writer-seam-hardening.test.ts:19](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/src/data/writer-seam-hardening.test.ts:19>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** None.

**Issue:** 6 test declarations have no describe/context grouping; failures lack a suite-level subject.

**Required correction:** Group the existing cases under describe/context suites named for the module and its behavior. Use the installed test framework imports. Keep test names and assertions; move hooks only after checking their original scope and ordering.

**Scope:** The review counted 6 test declarations without subject grouping. Starting case anchors:

- Line 19: `test("6a-writer: starvation resistance — a burst behind a gated long job eventually all executes, exactly once, in order", async () => {`
- Line 61: `test("6a-writer: a job that throws SYNCHRONOUSLY (before returning a promise) rejects its own promise and never poisons the tail", async () => {`
- Line 80: `test("6a-writer: caller-abandonment (cancel shape) — an un-awaited job still executes exactly once; the queue never skips it, the tail never strands", async () => {`
- Line 135: `test("6a-writer: re-entrant enqueue from INSIDE a running job — no deadlock; the inner job runs after the outer completes", async () => {`

**Acceptance checks:**

- [x] All existing cases are discoverable under meaningful subject groups, with no lost or duplicated cases.
- [x] Setup/teardown still runs with the original per-test/per-suite semantics. Any before/after hooks, singleton resets and temporary resources remain isolated.
- [x] The owning wrapper passes with positive executed tests; any changed total is explained by an explicit old-to-new mapping.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/src/data/writer-seam-hardening.test.ts` — every ungrouped test wrapped in ONE module-titled suite subject `describe("single-writer queue hardening: starvation/throw/re-entry/burst (6a-writer)")` with interleaved harness defs riding inside the describe scope; node:test describe/test imports; every test name and assertion byte-preserved; run count identical. Scenario/discovery mapping: the same arms grouped per M4. Command: direct file `node --test` + `bash scripts/dev/test-unit.sh --filter=mobile` fresh `--force`. Counts/result: green — `suites 1`, per-file tests unchanged (6), lane `Spec Tests: 699 total, 699 passed, 0 failed`. Negative control: a `TEMP-M4-control` arm planted INSIDE the new describe failed `assert.equal(1, 2)` and the failure line PRINTED THE NEW SUITE SUBJECT (`✖ single-writer queue hardening: starvation/throw/re-entry/burst (6a-writer)`) with every real arm still green (`fail 1`, only the planted arm), removed after the run; byte-restore verified via `git diff`. Batch note: one of the 8-file mobile data M4 batch (F063-F065, F067-F071) sharing one fresh lane run; plant/control per file. Biome: error-level clean. `tsc --noEmit` clean. Independent TEA result: pending.

### F072

**Group the suite by subject**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M4 (ungrouped-suite).

**Reviewed location:** [apps/mobile/src/navigation/boot-taxonomy-extension.test.ts:144](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/src/navigation/boot-taxonomy-extension.test.ts:144>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** None.

**Issue:** 11 test declarations have no describe/context grouping; failures lack a suite-level subject.

**Required correction:** Group the existing cases under describe/context suites named for the module and its behavior. Use the installed test framework imports. Keep test names and assertions; move hooks only after checking their original scope and ordering.

**Scope:** The review counted 11 test declarations without subject grouping. Starting case anchors:

- Line 144: `test("M1-first-boot-record: key ABSENT ⇒ exactly ONE set on the device-local key with value == version map, ordered AFTER validation success and BEFORE launch replace", async () => {`
- Line 177: `test("M2-second-boot-noop: meta pre-seeded with the same map ⇒ ZERO writes across a full boot (upsert-on-change discipline)", async () => {`
- Line 200: `test("M3-bump-rewrite: artifacts at v2 vs meta holding v1 ⇒ exactly ONE rewrite with the NEW map value", async () => {`
- Line 222: `test("B1-boot-chain-order: initStore → validate (ONLY after {ok}) → record versions → launch decision → EXACTLY ONE replace", async () => {`

**Acceptance checks:**

- [x] All existing cases are discoverable under meaningful subject groups, with no lost or duplicated cases.
- [x] Setup/teardown still runs with the original per-test/per-suite semantics. Any before/after hooks, singleton resets and temporary resources remain isolated.
- [x] The owning wrapper passes with positive executed tests; any changed total is explained by an explicit old-to-new mapping.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/src/navigation/boot-taxonomy-extension.test.ts` — every ungrouped test wrapped in ONE module-titled suite subject `describe("boot taxonomy-extension meta/registry arms (M1-M4/B1-B6)")` with interleaved harness defs riding inside the describe scope; node:test describe/test imports; every test name and assertion byte-preserved; run count identical. Scenario/discovery mapping: the same arms grouped per M4. Command: direct file `node --test` + `bash scripts/dev/test-unit.sh --filter=mobile` fresh `--force`. Counts/result: green — `suites 1`, per-file tests unchanged (11), lane `Spec Tests: 699 total, 699 passed, 0 failed`. Negative control: a `TEMP-M4-control` arm planted INSIDE the new describe failed `assert.equal(1, 2)` and the failure line PRINTED THE NEW SUITE SUBJECT (`✖ boot taxonomy-extension meta/registry arms (M1-M4/B1-B6)`) with every real arm still green (`fail 1`, only the planted arm), removed after the run; byte-restore verified via `git diff`. Batch note: one of the 10-file navigation M4 batch (F072-F081) sharing one fresh lane run; plant/control per file. Biome: error-level clean. `tsc --noEmit` clean. Independent TEA result: pending.

### F073

**Group the suite by subject**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M4 (ungrouped-suite).

**Reviewed location:** [apps/mobile/src/navigation/boot.test.ts:85](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/src/navigation/boot.test.ts:85>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** None.

**Issue:** 6 test declarations have no describe/context grouping; failures lack a suite-level subject.

**Required correction:** Group the existing cases under describe/context suites named for the module and its behavior. Use the installed test framework imports. Keep test names and assertions; move hooks only after checking their original scope and ordering.

**Scope:** The review counted 6 test declarations without subject grouping. Starting case anchors:

- Line 85: `test("B2-boot-ok first-ever: init {ok} + no marker ⇒ replace('/log/new'), marker committed once AFTER the decision", async () => {`
- Line 117: `test("B2-boot-ok resume: init {ok} + marker + non-empty draft ⇒ replace('/log/new') via draftResume, marker NOT re-written", async () => {`
- Line 136: `test("B2-boot-fail: init {ok:false, code: ERR_STORE_READ_FAILED} (EXACT domain code) ⇒ NO replace; the failed outcome surfaces the code", async () => {`
- Line 157: `test("B2-boot-fail retry: retry() re-invokes the init seam; a 2nd {ok} ⇒ the replace proceeds (the recovery journey at unit level)", async () => {`

**Acceptance checks:**

- [x] All existing cases are discoverable under meaningful subject groups, with no lost or duplicated cases.
- [x] Setup/teardown still runs with the original per-test/per-suite semantics. Any before/after hooks, singleton resets and temporary resources remain isolated.
- [x] The owning wrapper passes with positive executed tests; any changed total is explained by an explicit old-to-new mapping.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/src/navigation/boot.test.ts` — every ungrouped test wrapped in ONE module-titled suite subject `describe("boot journey decision-table arms (B2)")` with interleaved harness defs riding inside the describe scope; node:test describe/test imports; every test name and assertion byte-preserved; run count identical. Scenario/discovery mapping: the same arms grouped per M4. Command: direct file `node --test` + `bash scripts/dev/test-unit.sh --filter=mobile` fresh `--force`. Counts/result: green — `suites 1`, per-file tests unchanged (6), lane `Spec Tests: 699 total, 699 passed, 0 failed`. Negative control: a `TEMP-M4-control` arm planted INSIDE the new describe failed `assert.equal(1, 2)` and the failure line PRINTED THE NEW SUITE SUBJECT (`✖ boot journey decision-table arms (B2)`) with every real arm still green (`fail 1`, only the planted arm), removed after the run; byte-restore verified via `git diff`. Batch note: one of the 10-file navigation M4 batch (F072-F081) sharing one fresh lane run; plant/control per file. Biome: error-level clean. `tsc --noEmit` clean. Independent TEA result: pending.

### F074

**Group the suite by subject**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M4 (ungrouped-suite).

**Reviewed location:** [apps/mobile/src/navigation/first-open.test.ts:28](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/src/navigation/first-open.test.ts:28>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** None.

**Issue:** 4 test declarations have no describe/context grouping; failures lack a suite-level subject.

**Required correction:** Group the existing cases under describe/context suites named for the module and its behavior. Use the installed test framework imports. Keep test names and assertions; move hooks only after checking their original scope and ordering.

**Scope:** The review counted 4 test declarations without subject grouping. Starting case anchors:

- Line 28: `test("B7-registry: the new device-local key is classified DEVICE-LOCAL in the meta registry comment (D-24-1)", () => {`
- Line 59: `test("B7-seedrows (GREEN guard): META_SEED_ROWS stays [] (2.3 invariant — the key is a runtime write, never a seed row)", () => {`
- Line 68: `test('B7-module: first-open.ts exports isFirstOpen + markFirstOpenDone; the marker VALUE is pinned "1" (TD-9)', async () => {`
- Line 126: `test("B8-idempotence: two orchestrated boots — marker written EXACTLY ONCE, on the first-ever boot, AFTER the decision (D-24-1)", async () => {`

**Acceptance checks:**

- [x] All existing cases are discoverable under meaningful subject groups, with no lost or duplicated cases.
- [x] Setup/teardown still runs with the original per-test/per-suite semantics. Any before/after hooks, singleton resets and temporary resources remain isolated.
- [x] The owning wrapper passes with positive executed tests; any changed total is explained by an explicit old-to-new mapping.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/src/navigation/first-open.test.ts` — every ungrouped test wrapped in ONE module-titled suite subject `describe("first-open marker + registry + GREEN guards (B7/B8)")` with interleaved harness defs riding inside the describe scope; node:test describe/test imports; every test name and assertion byte-preserved; run count identical. Scenario/discovery mapping: the same arms grouped per M4. Command: direct file `node --test` + `bash scripts/dev/test-unit.sh --filter=mobile` fresh `--force`. Counts/result: green — `suites 1`, per-file tests unchanged (4), lane `Spec Tests: 699 total, 699 passed, 0 failed`. Negative control: a `TEMP-M4-control` arm planted INSIDE the new describe failed `assert.equal(1, 2)` and the failure line PRINTED THE NEW SUITE SUBJECT (`✖ first-open marker + registry + GREEN guards (B7/B8)`) with every real arm still green (`fail 1`, only the planted arm), removed after the run; byte-restore verified via `git diff`. Batch note: one of the 10-file navigation M4 batch (F072-F081) sharing one fresh lane run; plant/control per file. Biome: error-level clean. `tsc --noEmit` clean. Independent TEA result: pending.

### F075

**Group the suite by subject**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M4 (ungrouped-suite).

**Reviewed location:** [apps/mobile/src/navigation/launch-decision.test.ts:22](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/src/navigation/launch-decision.test.ts:22>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** None.

**Issue:** 4 test declarations have no describe/context grouping; failures lack a suite-level subject.

**Required correction:** Group the existing cases under describe/context suites named for the module and its behavior. Use the installed test framework imports. Keep test names and assertions; move hooks only after checking their original scope and ordering.

**Scope:** The review counted 4 test declarations without subject grouping. Starting case anchors:

- Line 22: `test("B1-table-1st-ever: first-ever (no marker, no draft) → /log/new, branch firstEver (FR-1)", async () => {`
- Line 29: `test("B1-table-resume: marker + draft → /log/new resume, branch draftResume; DISTINCT from first-ever (TD-2)", async () => {`
- Line 42: `test("B1-table-catalog: neither marker-absent-draft nor draft → /(tabs)/catalog, branch catalog", async () => {`
- Line 49: `test("B1-table-order: marker ABSENT + draft present → firstEver wins (pinned table ORDER)", async () => {`

**Acceptance checks:**

- [x] All existing cases are discoverable under meaningful subject groups, with no lost or duplicated cases.
- [x] Setup/teardown still runs with the original per-test/per-suite semantics. Any before/after hooks, singleton resets and temporary resources remain isolated.
- [x] The owning wrapper passes with positive executed tests; any changed total is explained by an explicit old-to-new mapping.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/src/navigation/launch-decision.test.ts` — every ungrouped test wrapped in ONE module-titled suite subject `describe("launch decision-table arms (B1)")` with interleaved harness defs riding inside the describe scope; node:test describe/test imports; every test name and assertion byte-preserved; run count identical. Scenario/discovery mapping: the same arms grouped per M4. Command: direct file `node --test` + `bash scripts/dev/test-unit.sh --filter=mobile` fresh `--force`. Counts/result: green — `suites 1`, per-file tests unchanged (4), lane `Spec Tests: 699 total, 699 passed, 0 failed`. Negative control: a `TEMP-M4-control` arm planted INSIDE the new describe failed `assert.equal(1, 2)` and the failure line PRINTED THE NEW SUITE SUBJECT (`✖ launch decision-table arms (B1)`) with every real arm still green (`fail 1`, only the planted arm), removed after the run; byte-restore verified via `git diff`. Batch note: one of the 10-file navigation M4 batch (F072-F081) sharing one fresh lane run; plant/control per file. Biome: error-level clean. `tsc --noEmit` clean. Independent TEA result: pending.

### F076

**Group the suite by subject**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M4 (ungrouped-suite).

**Reviewed location:** [apps/mobile/src/navigation/scroll-registry.test.ts:37](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/src/navigation/scroll-registry.test.ts:37>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** None.

**Issue:** 4 test declarations have no describe/context grouping; failures lack a suite-level subject.

**Required correction:** Group the existing cases under describe/context suites named for the module and its behavior. Use the installed test framework imports. Keep test names and assertions; move hooks only after checking their original scope and ordering.

**Scope:** The review counted 4 test declarations without subject grouping. Starting case anchors:

- Line 37: `test("S6-register: topScrollFor resolves the registered callback of that tab only", async () => {`
- Line 55: `test("S6-unregister: after blur, topScrollFor(tab) ⇒ null — a stale callback NEVER resolves (R-007 ghost-scroll)", async () => {`
- Line 68: `test("S6-focus-cycle: a pure focus re-attach (unregister + register) never fires a scroll; only an explicit active-tab press does", async () => {`
- Line 95: `test("S6-one-per-tab: re-registering the same tab supersedes the old callback (exactly one live registration per tab)", async () => {`

**Acceptance checks:**

- [x] All existing cases are discoverable under meaningful subject groups, with no lost or duplicated cases.
- [x] Setup/teardown still runs with the original per-test/per-suite semantics. Any before/after hooks, singleton resets and temporary resources remain isolated.
- [x] The owning wrapper passes with positive executed tests; any changed total is explained by an explicit old-to-new mapping.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/src/navigation/scroll-registry.test.ts` — every ungrouped test wrapped in ONE module-titled suite subject `describe("scroll registry per-tab callbacks (S6)")` with interleaved harness defs riding inside the describe scope; node:test describe/test imports; every test name and assertion byte-preserved; run count identical. Scenario/discovery mapping: the same arms grouped per M4. Command: direct file `node --test` + `bash scripts/dev/test-unit.sh --filter=mobile` fresh `--force`. Counts/result: green — `suites 1`, per-file tests unchanged (4), lane `Spec Tests: 699 total, 699 passed, 0 failed`. Negative control: a `TEMP-M4-control` arm planted INSIDE the new describe failed `assert.equal(1, 2)` and the failure line PRINTED THE NEW SUITE SUBJECT (`✖ scroll registry per-tab callbacks (S6)`) with every real arm still green (`fail 1`, only the planted arm), removed after the run; byte-restore verified via `git diff`. Batch note: one of the 10-file navigation M4 batch (F072-F081) sharing one fresh lane run; plant/control per file. Biome: error-level clean. `tsc --noEmit` clean. Independent TEA result: pending.

### F077

**Group the suite by subject**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M4 (ungrouped-suite).

**Reviewed location:** [apps/mobile/src/navigation/wiring-chrome.test.ts:55](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/src/navigation/wiring-chrome.test.ts:55>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** None.

**Issue:** 4 test declarations have no describe/context grouping; failures lack a suite-level subject.

**Required correction:** Group the existing cases under describe/context suites named for the module and its behavior. Use the installed test framework imports. Keep test names and assertions; move hooks only after checking their original scope and ordering.

**Scope:** The review counted 4 test declarations without subject grouping. Starting case anchors:

- Line 55: `test("S1-chrome-place: the (tabs) GROUP LAYOUT imports BottomBar + GlobalHeader (mounted in the group)", () => {`
- Line 73: `test('S1-chrome-place: home route ${home} imports NEITHER BottomBar nor GlobalHeader (they live in the group layout)', () => {`
- Line 94: `test('S1-chrome-place: drill-in ${drill} imports DrillInHeader exactly once and NO BottomBar/GlobalHeader', () => {`
- Line 120: `test("S3-settings-door static: exactly the ⚙ chrome door, the 4.4 contractual catalog quiet link, and the 5.5 one-time milestone CTA are the /settings push sites in app/** non-test sources", () => {`

**Acceptance checks:**

- [x] All existing cases are discoverable under meaningful subject groups, with no lost or duplicated cases.
- [x] Setup/teardown still runs with the original per-test/per-suite semantics. Any before/after hooks, singleton resets and temporary resources remain isolated.
- [x] The owning wrapper passes with positive executed tests; any changed total is explained by an explicit old-to-new mapping.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/src/navigation/wiring-chrome.test.ts` — every ungrouped test wrapped in ONE module-titled suite subject `describe("(tabs) chrome + settings-door wiring (S1/S3)")` with interleaved harness defs riding inside the describe scope; node:test describe/test imports; every test name and assertion byte-preserved; run count identical (wiring-chrome: the loop-registered per-home/per-drill arms ride inside the same describe — 7 runtime-registered arms, static + loop-generated). Scenario/discovery mapping: the same arms grouped per M4. Command: direct file `node --test` + `bash scripts/dev/test-unit.sh --filter=mobile` fresh `--force`. Counts/result: green — `suites 1`, per-file tests unchanged (7), lane `Spec Tests: 699 total, 699 passed, 0 failed`. Negative control: a `TEMP-M4-control` arm planted INSIDE the new describe failed `assert.equal(1, 2)` and the failure line PRINTED THE NEW SUITE SUBJECT (`✖ (tabs) chrome + settings-door wiring (S1/S3)`) with every real arm still green (`fail 1`, only the planted arm), removed after the run; byte-restore verified via `git diff`. Batch note: one of the 10-file navigation M4 batch (F072-F081) sharing one fresh lane run; plant/control per file. Biome: error-level clean. `tsc --noEmit` clean. Independent TEA result: pending.

### F078

**Group the suite by subject**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M4 (ungrouped-suite).

**Reviewed location:** [apps/mobile/src/navigation/wiring-config.test.ts:37](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/src/navigation/wiring-config.test.ts:37>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** None.

**Issue:** 4 test declarations have no describe/context grouping; failures lack a suite-level subject.

**Required correction:** Group the existing cases under describe/context suites named for the module and its behavior. Use the installed test framework imports. Keep test names and assertions; move hooks only after checking their original scope and ordering.

**Scope:** The review counted 4 test declarations without subject grouping. Starting case anchors:

- Line 37: `test("B5-splash (GREEN GUARD): app.json plugins contain NO expo-splash-screen (FR-1: no splash anywhere)", () => {`
- Line 47: `test("B5-anchors (GREEN GUARD): scheme forgetfuldrinker + runtimeVersion policy appVersion intact", () => {`
- Line 61: `test("X5-appjson-pins (GREEN GUARD): the SDK-pinned plugin set is intact — expo-router, expo-sqlite(+useSQLCipher), expo-secure-store; 2.4 adds NO plugin", () => {`
- Line 76: `test("X2-jest-roots (TD-1): jest.config.js roots RETAIN src + ui-native AND GAIN <rootDir>/app; testMatch unchanged", () => {`

**Acceptance checks:**

- [x] All existing cases are discoverable under meaningful subject groups, with no lost or duplicated cases.
- [x] Setup/teardown still runs with the original per-test/per-suite semantics. Any before/after hooks, singleton resets and temporary resources remain isolated.
- [x] The owning wrapper passes with positive executed tests; any changed total is explained by an explicit old-to-new mapping.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/src/navigation/wiring-config.test.ts` — every ungrouped test wrapped in ONE module-titled suite subject `describe("app-config wiring pins (B5/X5/X2)")` with interleaved harness defs riding inside the describe scope; node:test describe/test imports; every test name and assertion byte-preserved; run count identical. Scenario/discovery mapping: the same arms grouped per M4. Command: direct file `node --test` + `bash scripts/dev/test-unit.sh --filter=mobile` fresh `--force`. Counts/result: green — `suites 1`, per-file tests unchanged (4), lane `Spec Tests: 699 total, 699 passed, 0 failed`. Negative control: a `TEMP-M4-control` arm planted INSIDE the new describe failed `assert.equal(1, 2)` and the failure line PRINTED THE NEW SUITE SUBJECT (`✖ app-config wiring pins (B5/X5/X2)`) with every real arm still green (`fail 1`, only the planted arm), removed after the run; byte-restore verified via `git diff`. Batch note: one of the 10-file navigation M4 batch (F072-F081) sharing one fresh lane run; plant/control per file. Biome: error-level clean. `tsc --noEmit` clean. Independent TEA result: pending.

### F079

**Group the suite by subject**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M4 (ungrouped-suite).

**Reviewed location:** [apps/mobile/src/navigation/wiring-consumers.test.ts:41](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/src/navigation/wiring-consumers.test.ts:41>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** None.

**Issue:** 5 test declarations have no describe/context grouping; failures lack a suite-level subject.

**Required correction:** Group the existing cases under describe/context suites named for the module and its behavior. Use the installed test framework imports. Keep test names and assertions; move hooks only after checking their original scope and ordering.

**Scope:** The review counted 5 test declarations without subject grouping. Starting case anchors:

- Line 41: `test("M5-smoke-runner: run-android-smoke.sh no longer references the placeholder flow (re-point pending — step 5)", () => {`
- Line 49: `test("M5-smoke-runner: run-android-smoke.sh targets the real shell flow (.maestro/shell-smoke.yaml, TD-5 pinned name)", () => {`
- Line 57: `test("M5-mobile-e2e: job/step text no longer 'placeholder smoke'", () => {`
- Line 65: `test("M5-mobile-e2e: the additive shell-cold-start L3 step is present (2.3 pattern: script named + continue-on-error)", () => {`

**Acceptance checks:**

- [x] All existing cases are discoverable under meaningful subject groups, with no lost or duplicated cases.
- [x] Setup/teardown still runs with the original per-test/per-suite semantics. Any before/after hooks, singleton resets and temporary resources remain isolated.
- [x] The owning wrapper passes with positive executed tests; any changed total is explained by an explicit old-to-new mapping.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/src/navigation/wiring-consumers.test.ts` — every ungrouped test wrapped in ONE module-titled suite subject `describe("smoke/e2e wiring consumers (M5)")` with interleaved harness defs riding inside the describe scope; node:test describe/test imports; every test name and assertion byte-preserved; run count identical. Scenario/discovery mapping: the same arms grouped per M4. Command: direct file `node --test` + `bash scripts/dev/test-unit.sh --filter=mobile` fresh `--force`. Counts/result: green — `suites 1`, per-file tests unchanged (5), lane `Spec Tests: 699 total, 699 passed, 0 failed`. Negative control: a `TEMP-M4-control` arm planted INSIDE the new describe failed `assert.equal(1, 2)` and the failure line PRINTED THE NEW SUITE SUBJECT (`✖ smoke/e2e wiring consumers (M5)`) with every real arm still green (`fail 1`, only the planted arm), removed after the run; byte-restore verified via `git diff`. Batch note: one of the 10-file navigation M4 batch (F072-F081) sharing one fresh lane run; plant/control per file. Biome: error-level clean. `tsc --noEmit` clean. Independent TEA result: pending.

### F080

**Group the suite by subject**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M4 (ungrouped-suite).

**Reviewed location:** [apps/mobile/src/navigation/wiring-docs.test.ts:29](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/src/navigation/wiring-docs.test.ts:29>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** None.

**Issue:** 4 test declarations have no describe/context grouping; failures lack a suite-level subject.

**Required correction:** Group the existing cases under describe/context suites named for the module and its behavior. Use the installed test framework imports. Keep test names and assertions; move hooks only after checking their original scope and ordering.

**Scope:** The review counted 4 test declarations without subject grouping. Starting case anchors:

- Line 29: `test("M6-tripwire-row: docs/ci-cd.md §Maestro tripwire names the REAL flow (shell-smoke.yaml)", () => {`
- Line 37: `test("M6-inventory-row: docs/ci-cd.md mobile-e2e inventory names the shell flow + the new L3 cold-start script", () => {`
- Line 45: `test("M6-known-defects (GREEN GUARD): the 2.6 known-defects register is INTACT verbatim — this story does not close it", () => {`
- Line 60: `test("X7-monorepo (P2): docs/monorepo.md layout gains the app/ route tree + src/navigation/ rows", () => {`

**Acceptance checks:**

- [x] All existing cases are discoverable under meaningful subject groups, with no lost or duplicated cases.
- [x] Setup/teardown still runs with the original per-test/per-suite semantics. Any before/after hooks, singleton resets and temporary resources remain isolated.
- [x] The owning wrapper passes with positive executed tests; any changed total is explained by an explicit old-to-new mapping.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/src/navigation/wiring-docs.test.ts` — every ungrouped test wrapped in ONE module-titled suite subject `describe("docs wiring tripwires (M6/X7)")` with interleaved harness defs riding inside the describe scope; node:test describe/test imports; every test name and assertion byte-preserved; run count identical. Scenario/discovery mapping: the same arms grouped per M4. Command: direct file `node --test` + `bash scripts/dev/test-unit.sh --filter=mobile` fresh `--force`. Counts/result: green — `suites 1`, per-file tests unchanged (4), lane `Spec Tests: 699 total, 699 passed, 0 failed`. Negative control: a `TEMP-M4-control` arm planted INSIDE the new describe failed `assert.equal(1, 2)` and the failure line PRINTED THE NEW SUITE SUBJECT (`✖ docs wiring tripwires (M6/X7)`) with every real arm still green (`fail 1`, only the planted arm), removed after the run; byte-restore verified via `git diff`. Batch note: one of the 10-file navigation M4 batch (F072-F081) sharing one fresh lane run; plant/control per file. Biome: error-level clean. `tsc --noEmit` clean. Independent TEA result: pending.

### F081

**Group the suite by subject**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M4 (ungrouped-suite).

**Reviewed location:** [apps/mobile/src/navigation/wiring-strings.test.ts:55](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/src/navigation/wiring-strings.test.ts:55>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** None.

**Issue:** 4 test declarations have no describe/context grouping; failures lack a suite-level subject.

**Required correction:** Group the existing cases under describe/context suites named for the module and its behavior. Use the installed test framework imports. Keep test names and assertions; move hooks only after checking their original scope and ordering.

**Scope:** The review counted 4 test declarations without subject grouping. Starting case anchors:

- Line 55: `test("X1-group1: the 4 FR-18 CONTRACT keys are present with the EXACT contract values", () => {`
- Line 76: `test("X1-group2: the 5 placeholder-body keys are present with non-empty values", () => {`
- Line 100: `test("X1-group3 (GREEN GUARD): the 12 seeded ERROR cells are BYTE-IDENTICAL (NFR-10 frozen-copy parity)", () => {`
- Line 130: `test("X1-appTitle (GREEN GUARD): the appTitle cell is untouched (additive-only discipline)", () => {`

**Acceptance checks:**

- [x] All existing cases are discoverable under meaningful subject groups, with no lost or duplicated cases.
- [x] Setup/teardown still runs with the original per-test/per-suite semantics. Any before/after hooks, singleton resets and temporary resources remain isolated.
- [x] The owning wrapper passes with positive executed tests; any changed total is explained by an explicit old-to-new mapping.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/src/navigation/wiring-strings.test.ts` — every ungrouped test wrapped in ONE module-titled suite subject `describe("contract/placeholder/error cell pins (X1)")` with interleaved harness defs riding inside the describe scope; node:test describe/test imports; every test name and assertion byte-preserved; run count identical. Scenario/discovery mapping: the same arms grouped per M4. Command: direct file `node --test` + `bash scripts/dev/test-unit.sh --filter=mobile` fresh `--force`. Counts/result: green — `suites 1`, per-file tests unchanged (4), lane `Spec Tests: 699 total, 699 passed, 0 failed`. Negative control: a `TEMP-M4-control` arm planted INSIDE the new describe failed `assert.equal(1, 2)` and the failure line PRINTED THE NEW SUITE SUBJECT (`✖ contract/placeholder/error cell pins (X1)`) with every real arm still green (`fail 1`, only the planted arm), removed after the run; byte-restore verified via `git diff`. Batch note: one of the 10-file navigation M4 batch (F072-F081) sharing one fresh lane run; plant/control per file. Biome: error-level clean. `tsc --noEmit` clean. Independent TEA result: pending.

### F082

**Await the snapshot writer and follow-up completion**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M6 (unawaited-async).

**Reviewed location:** [apps/mobile/src/services/backup/auto-snapshot.test.ts:814](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/src/services/backup/auto-snapshot.test.ts:814>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** [F012](#f012), [F013](#f013).

**Issue:** The singleton enqueue promise is discarded. Assertions after h.settle() and directory cleanup are not joined to that writer's completion, so slow or rejected work can outlive the test's checks.

**Required correction:** Retain the promise returned by the hung singleton enqueue. Add an explicit read-start signal before asserting the busy/coalesced state. Scope the release gate and pending promise so finally can always release and join the writer. Observe the coalesced follow-up through its own completion/commit signal before final assertions and before removing either temporary directory.

**Nearest preceding test declaration:** line 716: `test("7.2-UNIT-002 G01-6 [P0] consumption shape: zero fresh-factory calls in the wiring — the adapter AND BOTH composition roots — plant-verified fail-closed, and THE singleton is consumed — a request coalesces into an already-running pipel` (continued in source). This is a navigation anchor; inspect lexical scope before editing.

**Original source excerpt:**

```typescript
812: 					clock: () => CLOCK,
813: 				};
814: 				void getSnapshotWriterRuntime().enqueue(hungPorts, {
815: 					folderReference: REFERENCE,
816: 				} satisfies SnapshotWriteRequest);
817: 				await h.drain();
818: 				h.meta.seed(SENTINEL_KEY, "1");
819: 				h.meta.seed(REFERENCE_KEY, JSON.stringify(REFERENCE));
```

**Acceptance checks:**

- [x] While the first read is deliberately held, the adapter read count remains exactly zero; do not await the held writer before this assertion.
- [x] After release, await the first writer and the coalesced follow-up; assert exactly one adapter read and an existing committed snapshot.
- [x] Assertion failures still release the gate and join all owned asynchronous work before directory cleanup. Rejections remain observable; no dropped promise or background work survives test completion.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/src/services/backup/auto-snapshot.test.ts` — the G01-6 behavioral half over the cite (the discarded `void getSnapshotWriterRuntime().enqueue(hungPorts, …)`): the singleton's enqueue promise is now RETAINED (`hungEnqueue`) and JOINED bare inside the try right after the busy-assert (the observable rejection point); a NEW read-start ENTRY latch on the hung port's `readEntries` (fired synchronously at call entry, awaited before the seeds/adapter flow) proves the first read is DELIBERATELY HELD before the busy-state is asserted — without ever awaiting the held writer itself; `hungGate` + `hungEnqueue` are scoped OUTSIDE the inner try so the `finally` ALWAYS releases the gate (idempotent resolve) and JOINS the writer (non-masking `.catch(() => undefined)` — the bare await above is where a rejection is observed) BEFORE `rm(hungDir)`, so cleanup can never race live work and an assertion failure can never leave a closed gate or a dangling writer. The static factory census half and the coalescing boundary (`drain()` + `untilEnqueueCount(2)`, F013's kit) are unchanged; the follow-up is observed through its own completion (`await hungEnqueue` then `h.settle()` = core settled + queue idle) before the reads()==1 and `SNAPSHOT_FINAL_FILE_NAME`-exists asserts and before directory removal. Scenario/discovery mapping: the same single G01-6 test and describe; every assertion byte-identical. Command: `bash scripts/dev/test-unit.sh --filter=mobile`. Counts/result: green — `Spec Tests: 699 total, 699 passed, 0 failed` (fresh uncached `--force` run after the edit); direct file run `tests 22; pass 22; fail 0` (re-proved after the control restore). Typecheck: `tsc --noEmit` clean. Negative control: a disposable `queue.ts` T-Q6 plant (busy → start a SECOND CONCURRENT RUN instead of queueing the follow-up — the exact regression the busy boundary guards) failed the arm at the NAMED busy-assert — `AssertionError: Story 7.2 RED: while THE singleton is busy, the adapter's request must COALESCE into it — a second pipeline would have run immediately (expected 0 reads, received >0)` — plus the five sibling C01 arms (`tests 22; pass 16; fail 6` direct), with ZERO unhandled-rejection lines in the reporter output: the finally's always-release+always-join provably contained the failure path's owned work (no closed gate, no dangling writer past cleanup on a RED exit). Restored byte-identical (empty diff vs HEAD) immediately after. Biome: error-level clean (one formatter pass collapsed the widened type import). Independent TEA result: pending.

### F083

**Group the suite by subject**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M4 (ungrouped-suite).

**Reviewed location:** [apps/mobile/src/strings/content.test.ts:17](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/src/strings/content.test.ts:17>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** [F023](#f023).

**Issue:** 28 test declarations have no describe/context grouping; failures lack a suite-level subject.

**Required correction:** Group the existing cases under describe/context suites named for the module and its behavior. Use the installed test framework imports. Keep test names and assertions; move hooks only after checking their original scope and ordering.

**Scope:** The review counted 28 test declarations without subject grouping. Starting case anchors:

- Line 17: `test("seeded set is non-vacuous: every value a non-empty string, key counter printed", () => {`
- Line 30: `test("frozen NFR-9 error-notice copy is seeded BYTE-EXACT (design §D verbatim map)", () => {`
- Line 59: `test("NFR-10-frozen restore sentence appears exactly once (no accidental duplication)", () => {`
- Line 69: `test("byte-drift guards: no value degrades to '--' em-dash or typographic apostrophe U+2019 (R-006)", () => {`

**Acceptance checks:**

- [x] All existing cases are discoverable under meaningful subject groups, with no lost or duplicated cases.
- [x] Setup/teardown still runs with the original per-test/per-suite semantics. Any before/after hooks, singleton resets and temporary resources remain isolated.
- [x] The owning wrapper passes with positive executed tests; any changed total is explained by an explicit old-to-new mapping.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/src/strings/content.test.ts` — executed JOINTLY with F023's file split in the same verified pass (both resulting files describe-grouped; see F023's card for the full split evidence). The M4 grouping specifically: baseline arms under `describe("string-table baseline contracts (2.2 AC3 + NFR-9/NFR-10)")`, CPIN arms under `describe("story CPIN cell pins: byte-exact seeding + consumption (5.2-7.6)")` in the new sibling file. Scenario/discovery mapping: 28 tests = 6 + 22, no test moved between subjects beyond the split boundary. Command: direct `node --test` both files + fresh `--force` lane. Counts/result: green — `tests 28, suites 2, pass 28`; lane `Spec Tests: 699 total, 699 passed, 0 failed` (mobile, fresh `--force`); the CPIN arms keep their consumption checks through the unchanged `en.ts` sibling import. Negative control: per-file `TEMP-M4-control` plants printed each file's new suite subject (fail 1 each). Biome/tsc: error-level clean. Independent TEA result: pending.

### F084

**Group the suite by subject**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M4 (ungrouped-suite).

**Reviewed location:** [apps/mobile/src/strings/voice.test.ts:41](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/apps/mobile/src/strings/voice.test.ts:41>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** None.

**Issue:** 5 test declarations have no describe/context grouping; failures lack a suite-level subject.

**Required correction:** Group the existing cases under describe/context suites named for the module and its behavior. Use the installed test framework imports. Keep test names and assertions; move hooks only after checking their original scope and ordering.

**Scope:** The review counted 5 test declarations without subject grouping. Starting case anchors:

- Line 41: `test("voice: no value says 'Oops' (case-insensitive, whole-word — no false positives)", () => {`
- Line 67: `test("voice: no value contains an exclamation mark", () => {`
- Line 81: `test("voice: no value names a brand (whole-word, case-insensitive, against the maintained deny-list)", () => {`
- Line 133: `test("voice: deny-list discipline — entries trimmed, de-duplicated, never mutually subsuming (R-005 curation)", () => {`

**Acceptance checks:**

- [x] All existing cases are discoverable under meaningful subject groups, with no lost or duplicated cases.
- [x] Setup/teardown still runs with the original per-test/per-suite semantics. Any before/after hooks, singleton resets and temporary resources remain isolated.
- [x] The owning wrapper passes with positive executed tests; any changed total is explained by an explicit old-to-new mapping.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `apps/mobile/src/strings/voice.test.ts` — the 5 voice-rule arms wrapped under `describe("voice rules: no Oops/exclamation/brand/bare-OK (NFR-13)")` with the deny-list harness riding inside the describe scope; one module-titled suite subject; node:test describe/test imports; every test name and assertion byte-preserved; run count identical. Scenario/discovery mapping: same 5 arms grouped per M4. Command: direct `node --test` + fresh `--force` lane. Counts/result: green — `suites 1, tests 5, pass 5`; lane `Spec Tests: 699 total, 699 passed, 0 failed` (mobile, fresh `--force`); the CPIN arms keep their consumption checks through the unchanged `en.ts` sibling import. Negative control: a `TEMP-M4-control` arm planted INSIDE the new describe failed `assert.equal(1, 2)` and the failure line PRINTED THE NEW SUITE SUBJECT (`✖ voice rules: no Oops/exclamation/brand/bare-OK (NFR-13)`, pass 5 fail 1), removed; byte-restore verified via `git diff`. Biome/tsc: error-level clean. Independent TEA result: pending.

### F085

**Group the suite by subject**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M4 (ungrouped-suite).

**Reviewed location:** [packages/design-tokens/src/tokens.test.ts:80](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/packages/design-tokens/src/tokens.test.ts:80>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** None.

**Issue:** 5 test declarations have no describe/context grouping; failures lack a suite-level subject.

**Required correction:** Group the existing cases under describe/context suites named for the module and its behavior. Use the installed test framework imports. Keep test names and assertions; move hooks only after checking their original scope and ordering.

**Scope:** The review counted 5 test declarations without subject grouping. Starting case anchors:

- Line 80: `test("design-tokens exports exactly the 12 UX-DR1 color tokens with exact hex values", () => {`
- Line 84: `test("design-tokens exports exactly the 9-token spacing scale with exact values", () => {`
- Line 88: `test("design-tokens exports exactly the 9-token type scale with exact values", () => {`
- Line 92: `test("baselines: space-md = 16 and text-md = 16", () => {`

**Acceptance checks:**

- [x] All existing cases are discoverable under meaningful subject groups, with no lost or duplicated cases.
- [x] Setup/teardown still runs with the original per-test/per-suite semantics. Any before/after hooks, singleton resets and temporary resources remain isolated.
- [x] The owning wrapper passes with positive executed tests; any changed total is explained by an explicit old-to-new mapping.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=@forgetfuldrinker/design-tokens
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `packages/design-tokens/src/tokens.test.ts` — the 5 token-scale arms wrapped under `describe("design tokens: the UX-DR1 pinned scales + platform constants")`; one module-titled suite subject; node:test describe/test imports; every test name and assertion byte-preserved; run count identical. Scenario/discovery mapping: same 5 arms grouped per M4. Command: direct `node --test` + `bash scripts/dev/test-unit.sh --filter=@forgetfuldrinker/design-tokens` fresh `--force`. Counts/result: green — `suites 1, tests 5, pass 5`; lane `Spec Tests: 7 total, 7 passed, 0 failed`. Negative control: a `TEMP-M4-control` arm planted INSIDE the new describe failed `assert.equal(1, 2)` and the failure line PRINTED THE NEW SUITE SUBJECT (`✖ design tokens: the UX-DR1 pinned scales + platform constants`, pass 5 fail 1), removed; byte-restore verified via `git diff`. Biome/tsc: error-level clean. Independent TEA result: pending.

### F086

**Group the suite by subject**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M4 (ungrouped-suite).

**Reviewed location:** [packages/domain/src/errors.test.ts:102](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/packages/domain/src/errors.test.ts:102>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** None.

**Issue:** 12 test declarations have no describe/context grouping; failures lack a suite-level subject.

**Required correction:** Group the existing cases under describe/context suites named for the module and its behavior. Use the installed test framework imports. Keep test names and assertions; move hooks only after checking their original scope and ordering.

**Scope:** The review counted 12 test declarations without subject grouping. Starting case anchors:

- Line 102: `test("AC1: the error vocabulary is EXACTLY the eight locked codes (seven 2.2 + D-25-3; counter printed)", () => {`
- Line 109: `test("AC1: every code matches the internal-only machine shape /^ERR_[A-Z_]+$/", () => {`
- Line 124: `test("AC1: ERR_SHARE_SEND_FAILED is absent — as a value AND as an export key (NFR-9)", () => {`
- Line 154: `test("AC1: module exports nothing but the vocabulary carrier(s) and exactly one classifier function", () => {`

**Acceptance checks:**

- [x] All existing cases are discoverable under meaningful subject groups, with no lost or duplicated cases.
- [x] Setup/teardown still runs with the original per-test/per-suite semantics. Any before/after hooks, singleton resets and temporary resources remain isolated.
- [x] The owning wrapper passes with positive executed tests; any changed total is explained by an explicit old-to-new mapping.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=@forgetfuldrinker/domain
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `packages/domain/src/errors.test.ts` — the 12 vocabulary/cancellation arms wrapped under `describe("error vocabulary + cancellation-surface contracts (AC1/AC2)")` with the carrier/harness defs riding inside the describe scope; one module-titled suite subject; node:test describe/test imports; every test name and assertion byte-preserved; run count identical. Scenario/discovery mapping: same 12 arms grouped per M4. Command: direct `node --test` + `bash scripts/dev/test-unit.sh --filter=@forgetfuldrinker/domain` fresh `--force`. Counts/result: green — `suites 1, tests 12, pass 12`; lane `Spec Tests: 68 total, 68 passed, 0 failed`. Negative control: a `TEMP-M4-control` arm planted INSIDE the new describe failed `assert.equal(1, 2)` and the failure line PRINTED THE NEW SUITE SUBJECT (`✖ error vocabulary + cancellation-surface contracts (AC1/AC2)`, pass 12 fail 1), removed; byte-restore verified via `git diff`. Biome/tsc: error-level clean. Independent TEA result: pending.

### F087

**Group the suite by subject**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M4 (ungrouped-suite).

**Reviewed location:** [packages/test-utils/src/catalog-fixture.test.ts:43](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/packages/test-utils/src/catalog-fixture.test.ts:43>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** None.

**Issue:** 5 test declarations have no describe/context grouping; failures lack a suite-level subject.

**Required correction:** Group the existing cases under describe/context suites named for the module and its behavior. Use the installed test framework imports. Keep test names and assertions; move hooks only after checking their original scope and ordering.

**Scope:** The review counted 5 test declarations without subject grouping. Starting case anchors:

- Line 43: `test("G1-generator-determinism: two invocations of the seeded generator ⇒ byte-identical output (sha256 pair + counter 'runs = 2')", async () => {`
- Line 58: `test("G2-generator-census-conformance: ≥500 entries printed non-vacuously + every entry conforms to the pinned Entry contract (per-entry counters)", async () => {`
- Line 92: `test("G2-purity-by-construction: no RN/jest/expo specifier anywhere in the generator's TRANSITIVE closure (§E plain-Node invariant; D-26-4)", async () => {`
- Line 162: `test("G4-seed-sensitivity: distinct seeds ⇒ DISTINCT payloads in BOTH channels (a seed-ignoring generator passes G1 yet is a no-op for data diversity; self-discrimination control). Channel 1 = raw byt` (continued in source)

**Acceptance checks:**

- [x] All existing cases are discoverable under meaningful subject groups, with no lost or duplicated cases.
- [x] Setup/teardown still runs with the original per-test/per-suite semantics. Any before/after hooks, singleton resets and temporary resources remain isolated.
- [x] The owning wrapper passes with positive executed tests; any changed total is explained by an explicit old-to-new mapping.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=@forgetfuldrinker/test-utils
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `packages/test-utils/src/catalog-fixture.test.ts` — the 5 generator arms wrapped under `describe("catalog fixture generator contracts (G1-G5)")`; one module-titled suite subject; node:test describe/test imports; every test name and assertion byte-preserved; run count identical. Scenario/discovery mapping: same 5 arms grouped per M4. Command: direct `node --test` + `bash scripts/dev/test-unit.sh --filter=@forgetfuldrinker/test-utils` fresh `--force`. Counts/result: green — `suites 1, tests 5, pass 5`; lane `Spec Tests: 21 total, 21 passed, 0 failed`. Negative control: a `TEMP-M4-control` arm planted INSIDE the new describe failed `assert.equal(1, 2)` and the failure line PRINTED THE NEW SUITE SUBJECT (`✖ catalog fixture generator contracts (G1-G5)`, pass 5 fail 1), removed; byte-restore verified via `git diff`. Biome/tsc: error-level clean. Independent TEA result: pending.

### F088

**Group the suite by subject**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M4 (ungrouped-suite).

**Reviewed location:** [packages/test-utils/src/perf-scaffold.test.ts:59](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/packages/test-utils/src/perf-scaffold.test.ts:59>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** None.

**Issue:** 8 test declarations have no describe/context grouping; failures lack a suite-level subject.

**Required correction:** Group the existing cases under describe/context suites named for the module and its behavior. Use the installed test framework imports. Keep test names and assertions; move hooks only after checking their original scope and ordering.

**Scope:** The review counted 8 test declarations without subject grouping. Starting case anchors:

- Line 59: `test("F2a-fps-under-budget-green: a 16.0 ms frame series (under the ≈16.67 ms budget) ⇒ pass:true, verdict names measured + budget", async () => {`
- Line 86: `test("F2b-fps-over-budget-red: a 20 ms frame series ⇒ pass:false with measured + budget named", async () => {`
- Line 101: `test("F2c-fps-boundary-at-threshold-red: a mean of EXACTLY 1000/60 ms is RED (comparison strictness NAMED: fails at ≥ threshold)", async () => {`
- Line 120: `test("F2d-derivation-under-100-green: a 50 ms derivation wall-time ⇒ pass:true naming measured + the 100 ms budget", async () => {`

**Acceptance checks:**

- [x] All existing cases are discoverable under meaningful subject groups, with no lost or duplicated cases.
- [x] Setup/teardown still runs with the original per-test/per-suite semantics. Any before/after hooks, singleton resets and temporary resources remain isolated.
- [x] The owning wrapper passes with positive executed tests; any changed total is explained by an explicit old-to-new mapping.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=@forgetfuldrinker/test-utils
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `packages/test-utils/src/perf-scaffold.test.ts` — the 8 verdict-boundary arms wrapped under `describe("perf-scaffold frame/derivation verdict boundaries (F2)")`; one module-titled suite subject; node:test describe/test imports; every test name and assertion byte-preserved; run count identical. Scenario/discovery mapping: same 8 arms grouped per M4. Command: direct `node --test` + `bash scripts/dev/test-unit.sh --filter=@forgetfuldrinker/test-utils` fresh `--force`. Counts/result: green — `suites 1, tests 8, pass 8`; lane `Spec Tests: 21 total, 21 passed, 0 failed`. Negative control: a `TEMP-M4-control` arm planted INSIDE the new describe failed `assert.equal(1, 2)` and the failure line PRINTED THE NEW SUITE SUBJECT (`✖ perf-scaffold frame/derivation verdict boundaries (F2)`, pass 8 fail 1), removed; byte-restore verified via `git diff`. Biome/tsc: error-level clean. Independent TEA result: pending.

### F089

**Use the available user-level interaction API**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M5 (low-level-event-dispatch).

**Reviewed location:** [packages/ui-native/src/components/bottom-bar.render.test.tsx:82](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/packages/ui-native/src/components/bottom-bar.render.test.tsx:82>).
**Additional cited lines:** 83.
**Same-file findings:** None.

**Issue:** Ordinary presses or text entry are dispatched through fireEvent, bypassing the user interaction sequence. The reviewed suite already imports and uses RNTL userEvent (for example flavor-tagging.render.test.tsx:163 and distillery-picker.render.test.tsx).

**Required correction:** Audit all cited dispatch sites and the rest of this file. Convert ordinary presses, typing and clearing to awaited userEvent actions supported by the installed held RNTL version. Keep raw events only where the test explicitly exercises a responder, lifecycle, synthetic event or non-interactive negative contract that userEvent cannot represent.

**Nearest preceding test declaration:** line 73: `test("active-tab tap reports reselection (tap-to-top channel for 2.4 page wiring): onTabPress receives wasActive", () => {`. This is a navigation anchor; inspect lexical scope before editing.

**Original source excerpt:**

```typescript
80: 			/>,
81: 		);
82: 		fireEvent.press(screen.getByTestId("global-tab-catalog"));
83: 		fireEvent.press(screen.getByTestId("global-tab-palate"));
84: 		expect(calls).toEqual([
85: 			["catalog", true],
86: 			["palate", false],
87: 		]);
```

**Acceptance checks:**

- [x] Ordinary actions await their full interaction sequence before outcome assertions. Preserve callback counts, accessibility queries, disabled states and interaction intent.
- [x] Document retained raw-event sites individually with the native/synthetic contract they prove; do not bulk-replace responder/layout/scroll events.
- [x] Keep existing RNTL and React/RN versions. Verify local declarations and existing userEvent examples; handle fake timers through the supported adapter without introducing wall-clock sleeps.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --render --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `packages/ui-native/src/components/bottom-bar.render.test.tsx` — the two cited tab presses (the reselection wasActive reporting arm) convert to `await user.press(…)` over a local setup; `fireEvent` drops from the import (whole-file audit: no other dispatch sites; nothing retained raw; no timers); the recorded `[tab, wasActive]` census unchanged. Scenario/discovery mapping: same tests/describes as reviewed, assertions byte-identical. Command: `bash scripts/dev/test-unit.sh --render --filter=mobile`. Counts/result: green — `Test Suites: 37 passed, 37 total; Tests: 653 passed, 653 total` (fresh uncached `--force`); direct bottom-bar suite re-proved green after the control restore; `tsc --noEmit` clean. Negative control: a TEMP `disabled` on the tab Pressable host (`packages/ui-native/src/components/bottom-bar.tsx`, onPress preserved) — the awaited user presses refused the disabled control and the reselection arm failed (the onTabPress census never recorded; `1 failed, 9 passed, 10 total`), the exact false-proof class; restored via checkout byte-identical (empty diff) and re-proved `10 passed, 10 total`. Biome: error-level clean. Independent TEA result: pending.

### F090

**Use the available user-level interaction API**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M5 (low-level-event-dispatch).

**Reviewed location:** [packages/ui-native/src/components/cta-button.render.test.tsx:74](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/packages/ui-native/src/components/cta-button.render.test.tsx:74>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** [F026](#f026).

**Issue:** Ordinary presses or text entry are dispatched through fireEvent, bypassing the user interaction sequence. The reviewed suite already imports and uses RNTL userEvent (for example flavor-tagging.render.test.tsx:163 and distillery-picker.render.test.tsx).

**Required correction:** Audit all cited dispatch sites and the rest of this file. Convert ordinary presses, typing and clearing to awaited userEvent actions supported by the installed held RNTL version. Keep raw events only where the test explicitly exercises a responder, lifecycle, synthetic event or non-interactive negative contract that userEvent cannot represent.

**Nearest preceding test declaration:** line 71: `test('variant "${variant}" presses through to onPress exactly once', () => {`. This is a navigation anchor; inspect lexical scope before editing.

**Original source excerpt:**

```typescript
72: 			const onPress = jest.fn();
73: 			render(<CtaButton variant={variant} label={LABEL} onPress={onPress} />);
74: 			fireEvent.press(screen.getByLabelText(LABEL));
75: 			expect(onPress).toHaveBeenCalledTimes(1);
76: 		});
77: 	}
78: 
79: 	test("empty-state centers below the statement (alignSelf center)", () => {
```

**Acceptance checks:**

- [x] Ordinary actions await their full interaction sequence before outcome assertions. Preserve callback counts, accessibility queries, disabled states and interaction intent.
- [x] Document retained raw-event sites individually with the native/synthetic contract they prove; do not bulk-replace responder/layout/scroll events.
- [x] Keep existing RNTL and React/RN versions. Verify local declarations and existing userEvent examples; handle fake timers through the supported adapter without introducing wall-clock sleeps.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --render --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `packages/ui-native/src/components/cta-button.render.test.tsx` — the cited variant-matrix press converts to `await user.press(…)` over a local setup with the enclosing templated test asyncified (the exactly-once onPress census unchanged); `fireEvent` drops from the import (whole-file audit: no other dispatch sites; the F026 fake-clock pressed-secondary arm's responder probes were ALREADY raw responder dispatches and stay untouched); no timers. Scenario/discovery mapping: same tests/describes as reviewed, assertions byte-identical. Command: `bash scripts/dev/test-unit.sh --render --filter=mobile`. Counts/result: green — `Test Suites: 37 passed, 37 total; Tests: 653 passed, 653 total` (fresh uncached `--force`); direct cta-button suite re-proved green after the control restore; `tsc --noEmit` clean. Negative control: a TEMP `disabled` on the CtaButton host (`packages/ui-native/src/components/cta-button.tsx`, onPress preserved) — the awaited user press refused the disabled control and the variant-press arms failed (onPress never fired; `2 failed, 14 passed, 16 total`), the exact false-proof class; restored via checkout byte-identical (empty diff) and re-proved `16 passed, 16 total`. Biome: error-level clean. Independent TEA result: pending.

### F091

**Use the available user-level interaction API**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M5 (low-level-event-dispatch).

**Reviewed location:** [packages/ui-native/src/components/quiet-error.render.test.tsx:83](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/packages/ui-native/src/components/quiet-error.render.test.tsx:83>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** None.

**Issue:** Ordinary presses or text entry are dispatched through fireEvent, bypassing the user interaction sequence. The reviewed suite already imports and uses RNTL userEvent (for example flavor-tagging.render.test.tsx:163 and distillery-picker.render.test.tsx).

**Required correction:** Audit all cited dispatch sites and the rest of this file. Convert ordinary presses, typing and clearing to awaited userEvent actions supported by the installed held RNTL version. Keep raw events only where the test explicitly exercises a responder, lifecycle, synthetic event or non-interactive negative contract that userEvent cannot represent.

**Nearest preceding test declaration:** line 74: `test("pressing the recovery action fires onPress exactly once", () => {`. This is a navigation anchor; inspect lexical scope before editing.

**Original source excerpt:**

```typescript
81: 					/>,
82: 				);
83: 				fireEvent.press(screen.getByLabelText(ACTION_LABEL));
84: 				expect(onPress).toHaveBeenCalledTimes(1);
85: 			});
86: 
87: 			test("never a toast: notice persists after a 60s timer advance (no auto-dismiss)", () => {
88: 				jest.useFakeTimers();
```

**Acceptance checks:**

- [x] Ordinary actions await their full interaction sequence before outcome assertions. Preserve callback counts, accessibility queries, disabled states and interaction intent.
- [x] Document retained raw-event sites individually with the native/synthetic contract they prove; do not bulk-replace responder/layout/scroll events.
- [x] Keep existing RNTL and React/RN versions. Verify local declarations and existing userEvent examples; handle fake timers through the supported adapter without introducing wall-clock sleeps.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --render --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `packages/ui-native/src/components/quiet-error.render.test.tsx` — the cited recovery-action press (the variant-matrix firing arm) converts to `await user.press(…)` over a local setup with the enclosing templated test asyncified (the exactly-once census unchanged); `fireEvent` drops from the import (whole-file audit: no other dispatch sites; nothing retained raw; no timers). Scenario/discovery mapping: same tests/describes as reviewed, assertions byte-identical. Command: `bash scripts/dev/test-unit.sh --render --filter=mobile`. Counts/result: green — `Test Suites: 37 passed, 37 total; Tests: 653 passed, 653 total` (fresh uncached `--force`); direct quiet-error suite re-proved green after the control restore; `tsc --noEmit` clean. Negative control: a TEMP `disabled` on the recovery-action host (`packages/ui-native/src/components/quiet-error.tsx`, onPress preserved) — the awaited user press refused the disabled control and the recovery arms failed (onPress never fired; `2 failed, 20 passed, 22 total`), the exact false-proof class; restored via checkout byte-identical (empty diff) and re-proved `22 passed, 22 total`. Biome: error-level clean. Independent TEA result: pending.

### F092

**Use the available user-level interaction API**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M5 (low-level-event-dispatch).

**Reviewed location:** [packages/ui-native/src/components/verdict-selector.render.test.tsx:79](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/packages/ui-native/src/components/verdict-selector.render.test.tsx:79>).
**Additional cited lines:** 99, 116, 143.
**Same-file findings:** [F027](#f027).

**Issue:** Ordinary presses or text entry are dispatched through fireEvent, bypassing the user interaction sequence. The reviewed suite already imports and uses RNTL userEvent (for example flavor-tagging.render.test.tsx:163 and distillery-picker.render.test.tsx).

**Required correction:** Audit all cited dispatch sites and the rest of this file. Convert ordinary presses, typing and clearing to awaited userEvent actions supported by the installed held RNTL version. Keep raw events only where the test explicitly exercises a responder, lifecycle, synthetic event or non-interactive negative contract that userEvent cannot represent.

**Nearest preceding test declaration:** line 72: `test("3.9-C05 [P0] capture mode: every option is a pinned save gesture firing immediately with word+icon and caller SR labels — RED: wrong at baseline", () => {`. This is a navigation anchor; inspect lexical scope before editing.

**Original source excerpt:**

```typescript
77: 			expect(within(node).getByText(ICONS[index] ?? "")).toBeTruthy();
78: 			expect(node.props.accessibilityLabel).toBe(LOCKED_LABEL(word));
79: 			fireEvent.press(node);
80: 			expect(onSelect).toHaveBeenCalledWith(word);
81: 		}
82: 		expect(onSelect).toHaveBeenCalledTimes(WORDS.length);
83: 	});
84: 
```

**Acceptance checks:**

- [x] Ordinary actions await their full interaction sequence before outcome assertions. Preserve callback counts, accessibility queries, disabled states and interaction intent.
- [x] Document retained raw-event sites individually with the native/synthetic contract they prove; do not bulk-replace responder/layout/scroll events.
- [x] Keep existing RNTL and React/RN versions. Verify local declarations and existing userEvent examples; handle fake timers through the supported adapter without introducing wall-clock sleeps.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --render --filter=mobile
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `packages/ui-native/src/components/verdict-selector.render.test.tsx` — all four cited presses (capture-mode loop tap, filter-mode tap, display-mode read-only negative, edit-mode tap) convert to `await user.press(…)` over per-test setups with the four enclosings asyncified; the display-mode negative keeps its zero-onSelect observable through the user-level tap. RETAINED-RAW, documented in place: the pressed-state arm's real responderGrant/responderRelease probes (the F027 fake-clock Pressability contracts). No timers introduced. Scenario/discovery mapping: same tests/describes as reviewed, assertions byte-identical. Command: `bash scripts/dev/test-unit.sh --render --filter=mobile`. Counts/result: green — `Test Suites: 37 passed, 37 total; Tests: 653 passed, 653 total` (fresh uncached `--force`); direct verdict-selector suite re-proved green after the control restore; `tsc --noEmit` clean. Negative control: a TEMP `disabled` on the option host (`packages/ui-native/src/components/verdict-selector.tsx`, onPress preserved) — the awaited user presses refused the disabled control and the mode-matrix tap arms failed (`4 failed, 4 passed, 8 total`), the exact false-proof class; restored via checkout byte-identical (empty diff) and re-proved `8 passed, 8 total`. Biome: error-level clean. Independent TEA result: pending.

### F093

**Group the suite by subject**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M4 (ungrouped-suite).

**Reviewed location:** [packages/validation/src/retirement-helpers.test.ts:43](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/packages/validation/src/retirement-helpers.test.ts:43>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** None.

**Issue:** 3 test declarations have no describe/context grouping; failures lack a suite-level subject.

**Required correction:** Group the existing cases under describe/context suites named for the module and its behavior. Use the installed test framework imports. Keep test names and assertions; move hooks only after checking their original scope and ordering.

**Scope:** The review counted 3 test declarations without subject grouping. Starting case anchors:

- Line 43: `test("R1-resolution-covers-retired: resolveTagLabel returns the VERBATIM label for a retired id (exact match — AD-6 verbatim-as-text)", async () => {`
- Line 58: `test("R2-active-excludes-retired: activeTags EXCLUDES the retired id AND includes all others (counters printed, excluded id named)", async () => {`
- Line 81: `test("R3-absent-id (P1): resolveTagLabel on a never-seen FIXT-class id ⇒ null (unknown ≠ retired; no throw)", async () => {`

**Acceptance checks:**

- [x] All existing cases are discoverable under meaningful subject groups, with no lost or duplicated cases.
- [x] Setup/teardown still runs with the original per-test/per-suite semantics. Any before/after hooks, singleton resets and temporary resources remain isolated.
- [x] The owning wrapper passes with positive executed tests; any changed total is explained by an explicit old-to-new mapping.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=@forgetfuldrinker/validation
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`). New location: `packages/validation/src/retirement-helpers.test.ts` — the 3 resolution-surface arms wrapped under `describe("retirement-helpers resolution surface (R1-R3)")`; one module-titled suite subject; node:test describe/test imports; every test name and assertion byte-preserved; run count identical. Scenario/discovery mapping: same 3 arms grouped per M4. Command: direct `node --test` + `bash scripts/dev/test-unit.sh --filter=@forgetfuldrinker/validation` fresh `--force`. Counts/result: green — `suites 1, tests 3, pass 3`; lane `Spec Tests: 21 total, 21 passed, 0 failed`. Negative control: a `TEMP-M4-control` arm planted INSIDE the new describe failed `assert.equal(1, 2)` and the failure line PRINTED THE NEW SUITE SUBJECT (`✖ retirement-helpers resolution surface (R1-R3)`, pass 3 fail 1), removed; byte-restore verified via `git diff`. Biome/tsc: error-level clean. Independent TEA result: pending.

### F094

**Group the suite by subject**

**Status:** Fixed awaiting review. **Severity:** Medium. **Rule:** M4 (ungrouped-suite).

**Reviewed location:** [packages/validation/src/taxonomy.test.ts:212](</home/stirling/coding/015/.worktrees/pr691-reconcile-20261010/packages/validation/src/taxonomy.test.ts:212>).
**Additional cited lines:** None in the structured finding; inspect the surrounding case and whole-file criterion.
**Same-file findings:** [F028](#f028).

**Issue:** 16 test declarations have no describe/context grouping; failures lack a suite-level subject.

**Required correction:** Group the existing cases under describe/context suites named for the module and its behavior. Use the installed test framework imports. Keep test names and assertions; move hooks only after checking their original scope and ordering.

**Scope:** The review counted 16 test declarations without subject grouping. Starting case anchors:

- Line 212: `test("S1-starter-exact: FLAVOR_STARTER_10 == §B ten labels exactly (both directions) + a legal lexicon parses green", async () => {`
- Line 227: `test("S2-family-closed: FLAVOR_FAMILIES == §B seven exactly; schema REJECTS all four mutation fixtures", async () => {`
- Line 266: `test("S3-type-keys-exact: SPIRIT_TYPE_KEYS == ten exactly; origin-options missing-key AND invented 11th-key mutations REJECTED", async () => {`
- Line 290: `test("S4-scotch-regions: scotch kind 'region' + options == six pinned regions exactly; invented/missing region REJECTED", async () => {`

**Acceptance checks:**

- [x] All existing cases are discoverable under meaningful subject groups, with no lost or duplicated cases.
- [x] Setup/teardown still runs with the original per-test/per-suite semantics. Any before/after hooks, singleton resets and temporary resources remain isolated.
- [x] The owning wrapper passes with positive executed tests; any changed total is explained by an explicit old-to-new mapping.

**Owning validation command:**

```bash
bash scripts/dev/test-unit.sh --filter=@forgetfuldrinker/validation
```

**Closure evidence:** Fix commit: see git history (branch `codex/pr691-tea-remediation-20261011`; one shared H5/F028+M4/F094 pass, same commit). New location: the file's 16 S-tests are grouped under the H5/F028 split's two suite subjects — `taxonomy.test.ts` wraps S1-S8 in `describe("taxonomy pinned artifact exactness (§B locked sets + §C surface, S1-S8)")` and the new `taxonomy-mutations.test.ts` wraps S9-S16 in `describe("taxonomy schema mutation-acceptance matrix (uniqueness + closedness, S9-S16)")` (the `assertCustomReject`/`SafeParseOutcome` helpers moved WITH their S9-S16 consumers; `node:test` describe/test imports; every test name and assertion byte-preserved; no hooks existed so no hook-scope change). Scenario/discovery mapping: the same 16 tests, now two files with per-subject describes (each discovered by the Node lane: the validation package run counts the split files together). Command: `bash scripts/dev/test-unit.sh --filter=@forgetfuldrinker/validation`. Counts/result: green — `Spec Tests: 21 total, 21 passed, 0 failed` (fresh uncached `--force`); direct two-file run `tests 16; suites 2; pass 16; fail 0`; mobile/domain lanes re-proved green (`699 total`/`68 total`); `tsc --noEmit` clean. Negative control (the subject-report + independence property): a TEMP extra `TEMP-F028-CONTROL-EXTRA` starter entry planted in the shared fixtures — the S1 arm failed while its failure line carried the SUITE SUBJECT (`✖ taxonomy pinned artifact exactness (§B locked sets + §C surface, S1-S8)`) AND the mutations file's suite stayed GREEN in the same run (`15 pass, 1 fail`), proving the per-subject failure label and the split's independent execution; removed byte-identical and re-proved `16 pass`. Biome: error-level clean after one formatting pass. Independent TEA result: pending.

## Original file identities

SHA256 values below identify the exact source used for the anchors. Compare against the reviewed commit, not a partially remediated file. The finding list and original locations are retained even after files move.

| Original file | SHA256 | Findings |
| --- | --- | --- |
| `apps/mobile/app/(tabs)/_layout.render.test.tsx` | `5377ff5c9e904892c15fc4dea234cca8ae534cb0a0ca1afecd313f1f37811ae1` | F030 |
| `apps/mobile/app/(tabs)/catalog.render.test.tsx` | `4ca677564bf967b97c751c4564a32f9ef0058a526190243ac8b887c41c24d580` | F001, F031 |
| `apps/mobile/app/(tabs)/palate.render.test.tsx` | `62b75530c54f96a8d75ca9490ef2d04d219627449d1b5ec01757f8d3dd810217` | F002, F032 |
| `apps/mobile/app/_layout.render.test.tsx` | `9562f7bc755b5053f00f63f15d754f4cc7e513a03ed799ee9e81f81775ad3409` | F033 |
| `apps/mobile/app/_layout.taxonomy-journey.render.test.tsx` | `449958d7005fbe2bd20eabb4949fa0451ffdb7180f552ce4706c5e9d9721c46c` | F034 |
| `apps/mobile/app/entry/[id].render.test.tsx` | `f561674fcd70938f8db6595927e9071f485c2b79b773842e2252ba528fb53029` | F003, F004, F035 |
| `apps/mobile/app/entry/[id]/edit.render.test.tsx` | `22cc128c337f1cd2d52aa06fc11af4a481e84929ed2526a6abcb3ed2f2d54541` | F005, F036 |
| `apps/mobile/app/entry/[id]/real-save-wiring.render.test.tsx` | `a820c5f183ca0cc0e5c45250c44b95d9851825a3c8947a80f553075bd79d0284` | F037 |
| `apps/mobile/app/entry/[id]/share.render.test.tsx` | `78f987de1f53ab8106759064a2fa590a0265df73b72185142d74972d8c2edd87` | F006, F038 |
| `apps/mobile/app/log/distillery-picker.render.test.tsx` | `a46d0ecd163f3c9ded9c6f3c361ea7a50c7fbf8ef15b69d20c5d7a28a20c60eb` | F039 |
| `apps/mobile/app/log/draft-continuity-exit.render.test.tsx` | `c36f708a280f9f32f36687e417743f2e94b1661ff5236cfd57bfee96f630d425` | F040 |
| `apps/mobile/app/log/draft-continuity-relaunch.render.test.tsx` | `9a5e190c9d13a8f9cf6afb0f92d9f1f674794316b8f4f9b654bfe1d6359f7fcb` | F041 |
| `apps/mobile/app/log/draft-continuity.render.test.tsx` | `9c9437a46edc5e4ef0ffbe6927f4426b0e84140ff1da9bab18f80d323bfa13b8` | F042 |
| `apps/mobile/app/log/expression-autocomplete.render.test.tsx` | `fb2559d2ee7379d38cb80af85522732d20811aa7d3edbe4d37d6127b43cec3ef` | F043 |
| `apps/mobile/app/log/intensity-sliders.render.test.tsx` | `fafae3696bc511872d96a4a151ca6e4e24503802d5faf1eb7cc9e115ee96e964` | F044 |
| `apps/mobile/app/log/real-save-wiring.render.test.tsx` | `82326a597ba8534c7c5b1199b9cf3fffb5aef8e2cdd50b8d70f38135448e093b` | F045 |
| `apps/mobile/app/log/verdict-save.render.test.tsx` | `6a1e95d448a867cd81c9972ceb48d8b1534a81f722df66cb3c0284593c5114e2` | F046 |
| `apps/mobile/app/settings.render.test.tsx` | `f80cfa84a21c21f5dec430a17005f734df5aae5e5f9e932215c6b18efd9de6a3` | F007, F047, F048 |
| `apps/mobile/src/assets/data/taxonomy-artifacts.test.ts` | `d349635083d6ad69173b10e89ac42691d3be9249efdbb98490d511818a870d42` | F049 |
| `apps/mobile/src/data/auto-snapshot-sqlite.atdd.test.ts` | `a96adcd2cb9d9475d9f3c5bbb96e180cf26744b1b06c35386cef51d591f63425` | F008 |
| `apps/mobile/src/data/catalog-read.atdd.test.ts` | `2e41ea9a207fd36c0de52b32ae300e5844c1854845857cb277c1100a38e3d905` | F009, F010 |
| `apps/mobile/src/data/connection-open.test.ts` | `b8a201fa29a9ea70dbf24b3a2cbd4adfb96d0372c148d4479891bb48aa6a6bc3` | F050 |
| `apps/mobile/src/data/debounce-timing.test.ts` | `0943edd8f49cf245a0579e79e0351412c43f4b558b8c0b4c70683cc3ec7e7d52` | F051 |
| `apps/mobile/src/data/debounce.test.ts` | `7385d7badc92e96d972bbd501de4f911090a352d9b389808b7541e52ae29537a` | F052 |
| `apps/mobile/src/data/draft-read.test.ts` | `8c029bfef8899f5a6982c2b02081305a34b2ab4f8ad29cb00d20e5aecf057805` | F053 |
| `apps/mobile/src/data/draft-runtime.test.ts` | `5edbd9787c6315052cc0878894e90af22132b75d3193c5b9660d9fd15d926cba` | F054 |
| `apps/mobile/src/data/draft-singleton.test.ts` | `bde5d7474f62771781b31e125d2bd2390b0d76b0954992bd72a95f6eafb2e6aa` | F055 |
| `apps/mobile/src/data/init-failure-boundary.render.test.tsx` | `b38d5b5c76c5bc532d80a4bcabe6c85fde62e819ad2053e1847a0800c6471dc3` | F056 |
| `apps/mobile/src/data/key-lifecycle-wiring.test.ts` | `295e9893411d511c9f7400cfd906cf6dc52309c052fe12a12916fce2a251b2fc` | F057 |
| `apps/mobile/src/data/key-lifecycle.test.ts` | `1fba1e1c03b5a5bdf4bacb72ad57d849840d9f16dfb56d4d4765b4a72cc2ef96` | F058 |
| `apps/mobile/src/data/meta-errors.test.ts` | `f3215b5849f5c054aa73cecf52e53b07784a81a3177d079b233de5ce4ee3fa1b` | F059 |
| `apps/mobile/src/data/meta.test.ts` | `3e13dc4c906dfc91cd8504c968c6487f85b91d7ad5ed363e518d0a09837bc04c` | F060 |
| `apps/mobile/src/data/migrations-bookkeeping.test.ts` | `9e02c527ad4fd062227c48f865c12634f5373a5e37f10bedf52624db2b5fd7e8` | F061 |
| `apps/mobile/src/data/migrations-rollback.test.ts` | `813115096f5fabf096c296c0b9e450d8ed188317bb5bc0d27f64716b829d6b9c` | F062 |
| `apps/mobile/src/data/palate-evidence.test.ts` | `645b00eee949ea0649326a4ea37d1b5b26452d9717bb7b1332ebdd3c0ab586ca` | F063 |
| `apps/mobile/src/data/pragma-key.test.ts` | `5ad7c7434b6cd524c74bcd522e133355cf6fae5ab114c43b099b94b79b3c0046` | F064 |
| `apps/mobile/src/data/schema.test.ts` | `af69ef539a9e4d930cc1ef559f020dc191b08559c6b3d65aad206ecab409de4c` | F065 |
| `apps/mobile/src/data/share-payload-wiring.test.ts` | `748d236f063819bf8079753b2c98ede30003bbddb3a12668d801da64b9e3a3ef` | F066 |
| `apps/mobile/src/data/taxonomy-loader.test.ts` | `d0ccded7422a33f54594840808841e3ab4e25ab78b41a2ab5903ca8d9d7dba7c` | F067 |
| `apps/mobile/src/data/wiring-config.test.ts` | `773b2e44e2de16852d35aaa85178b8de761cc36bd0fd8650402449ce47b770c2` | F068 |
| `apps/mobile/src/data/wiring-docs.test.ts` | `8038f4ece11c5e87e6fe39928ad45e6bbb778e5dffbc756ddbe786dc3b314bbc` | F069 |
| `apps/mobile/src/data/wiring-pins-edge.test.ts` | `b26c7ef4b8edb6225e79aeac0669c3ee1b75d819b3d4d09e2c28a8a80062aafa` | F070 |
| `apps/mobile/src/data/writer-seam-hardening.test.ts` | `bbe4782ba2c78fc2a00ccaeef1a312dae5cc4925c4bbb19ce10fcc3e480b305e` | F071 |
| `apps/mobile/src/navigation/boot-taxonomy-extension.test.ts` | `8ead520a7395888c4b03fdf4fbe58ec6775095e15f59e668f0e98adbd857e30e` | F072 |
| `apps/mobile/src/navigation/boot.test.ts` | `7d2aea813e9ad56f6c8c6427069ecad381bccdecaeff2b4e08a3820a21121ce5` | F073 |
| `apps/mobile/src/navigation/first-open.test.ts` | `f2976c88fa2f3b9c46c260e747f90a01ca0825a2f7fb3e420b1ae587d00c75f0` | F074 |
| `apps/mobile/src/navigation/launch-decision.test.ts` | `11c29ffe7dade76299fbcef4f7c85943eeaa9de003d051e97ecb4bb382ee5fac` | F075 |
| `apps/mobile/src/navigation/scroll-registry.test.ts` | `3f944fdb9b807bb781fb47109ecd700c3938247a918c45b9bf381e80138c05db` | F076 |
| `apps/mobile/src/navigation/wiring-chrome.test.ts` | `20e14f81a6a5c33be9d37440dbdf8cfb0f56f2c3af8235bfb08517325881a4d7` | F077 |
| `apps/mobile/src/navigation/wiring-config.test.ts` | `1f8ddb988a3b2fca0cefbe7d9dc360e5948c40158b396a7b394263a90470014f` | F078 |
| `apps/mobile/src/navigation/wiring-consumers.test.ts` | `89d4e69bc534801b86c4a7383f29859fc126f45783891358a01f1c4d259b1e14` | F079 |
| `apps/mobile/src/navigation/wiring-docs.test.ts` | `8dabc15e791b4c34f9ca8d0c8adef310c90642fb4a5ecb077bad8da3cfc19a1a` | F080 |
| `apps/mobile/src/navigation/wiring-strings.test.ts` | `78f0dcebf7cfe73a684ba7a23d4b5297bc03669c9013902a82dc90cf6109885c` | F081 |
| `apps/mobile/src/navigation/wiring-taxonomy-gate.test.ts` | `6e7b0db359659fa9a262c439ca738b074d1364ab2313c90f1abcea133b993d4b` | F011 |
| `apps/mobile/src/services/backup/auto-snapshot.test.ts` | `3d95e31c695c6e984198ffb06f3e71a3ec3d9d758a546e49e3780289f940ddd2` | F012, F013, F082 |
| `apps/mobile/src/services/backup/change-folder-sqlite.test.ts` | `e07e350104f613e3104e3ae49eb3fdd0e3a2c56477d10e2a14a4f6e96551b3b6` | F014 |
| `apps/mobile/src/services/backup/change-folder.test.ts` | `d11d12c34a732fc936cace6db33d3a7b85e642f86adc08311fa73ece1b5293df` | F015, F016 |
| `apps/mobile/src/services/backup/export-sqlite.test.ts` | `a7ee623e0a5cffa9edd9e0a11bfb8207409382f1b61f9b5d74ec406e64f6553b` | F017 |
| `apps/mobile/src/services/backup/queue.test.ts` | `d2eb0b820313205afc06b77ca762736ac1726d62dc4f62a5c7959787f29edc4a` | F018 |
| `apps/mobile/src/services/backup/restore-flow.test.ts` | `0da6d30e014ec70c04166d0f5e366f99fb5eda0289a89a2ba0090a9524d90f17` | F019, F020 |
| `apps/mobile/src/services/backup/restore-sqlite.test.ts` | `aa6ceb3556e08ca33f54bd486d60cc21e39246decf49c26b58593317d18042c1` | F021, F022 |
| `apps/mobile/src/strings/content.test.ts` | `0061af27750ee78bad99f7cfda0ec494ffa8d9bc4ca903840fc41e7ea3f36880` | F023, F083 |
| `apps/mobile/src/strings/voice.test.ts` | `b09029e51ed99875ffa9b4404668020ee960653a236d86aa99ed0b4527327151` | F084 |
| `packages/design-tokens/src/tokens.test.ts` | `69aeccf803238e606aeedc895c8608f69a332b00447b968d62e8e712c8775827` | F085 |
| `packages/domain/src/errors.test.ts` | `14f39cd7e1b29c0773d2acfa45a55448dfaab0c3664b425fcc02a60873834fe7` | F086 |
| `packages/domain/src/palate.test.ts` | `64507ee023ef07ca4b4fb8e8303b794d5fd270ef5069ec5061ca321be0889853` | F024 |
| `packages/domain/src/share-payload.test.ts` | `234ea5b68340809db06adfedc78ba8ff3fdc98a62dad8d75c6ff3693fb6a44a5` | F025 |
| `packages/test-utils/src/catalog-fixture.test.ts` | `2e769c4008fdfd8119fce26e1a87223ab85d3ff00c668cd6f4c6a98f5ada4dda` | F087 |
| `packages/test-utils/src/perf-scaffold.test.ts` | `481ece152613cc996db2fd2af63a5fbf233d794645ce9ec58bcde2141bef62f5` | F088 |
| `packages/ui-native/src/components/bottom-bar.render.test.tsx` | `db039029ed077ba87644b62cc31a2063b5ebc7ff66899a3c2133588bc53a775b` | F089 |
| `packages/ui-native/src/components/cta-button.render.test.tsx` | `5455adf7c5d5726a78d23f5cc805af5869bd6443cdd98e3e2c2569116a18bff0` | F026, F090 |
| `packages/ui-native/src/components/quiet-error.render.test.tsx` | `c4a4570075e623290063a94b6ef5dcb7eca2d9dfbb839dab4187b156a02fc38b` | F091 |
| `packages/ui-native/src/components/verdict-selector.render.test.tsx` | `50bbb2aab4a5beca3a47df5e69cb1c5196613705a0ae993af72b00d75437acb3` | F027, F092 |
| `packages/validation/src/retirement-helpers.test.ts` | `e653f006f83ba27bfad5ba099e6151ba8974c44c3ec083754abfc4c23e9d2cdc` | F093 |
| `packages/validation/src/taxonomy.test.ts` | `3d70e5529c33b391ecd9e3e69b94b60f9ef74aa77b9a0162ba24e7906a028f85` | F028, F094 |
| `scripts/tests/test-t3-manager.sh` | `faf0a98b1e7084dfaba64428a1c91fbcf43b6cfaedc8686ada2108c3350e3317` | F029 |

## Handoff integrity

Coverage checked against the full verdict: 94 unique report IDs and locations, 29 high, 65 medium, 76 source files. Rule totals: H5 14, H3 4, H1 11, M5 23, M4 39, M3 1, M7 1, M6 1. All source locations and related line numbers exist in the reviewed checkout.

Documentation-only DOX pass: the existing root AGENTS.md continues to own this handoff. No new operating contract, subtree ownership boundary or Child DOX Index entry was introduced. Root instructions and all source/test/dependency files remain unchanged.

