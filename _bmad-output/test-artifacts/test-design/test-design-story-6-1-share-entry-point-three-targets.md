---
mode: story-delta
runScope: story-delta
story: 6.1
storyKey: 6-1-share-entry-point-three-targets
runKey: story-6-1-share-entry-point-three-targets
status: design-complete
workflowStatus: completed
sourceHead: 9ab257660b7bc859d712b569e1830c6194d313c5
storySpec: _bmad-output/implementation-artifacts/6-1-share-entry-point-three-targets.md
storySpecSha256: 77d232d5e56f48328279ec30548ed2835468b8622ed2caba4c90276827f1acca
epicStrategy: _bmad-output/test-artifacts/test-design-epic-6.md
epicStrategySourceHead: 9ab257660b7bc859d712b569e1830c6194d313c5
epicStrategySha256: c3751bbaaf5abda45d3a38e77a9ccf920e68a858a4ff8ba13f044cd93dfc8379
specialistTags: [security-privacy, shared-api, accessibility]
acceptanceTestCount: 6
acceptanceInventory: [6.1-UNIT-001, 6.1-UNIT-002, 6.1-COMP-001, 6.1-COMP-002, 6.1-UNIT-003, 6.1-I01]
---
# Story 6.1 Test Brief — Share Entry Point & Three Targets

Inputs are the Story 6.1 specification (`Status: ready-for-dev`, frozen at worktree HEAD `9ab2576`, sha256-pinned above) and the Epic 6 strategy bound by the hashes above. `epicStrategySourceHead` records the worktree HEAD this delta binds the strategy at (dispatch-pinned); the strategy file itself is byte-identical to its authored state (its own frontmatter `sourceHead c7ea68f…`, hash-verified before and after this write). This delta elaborates the strategy's `6.1-UNIT-001` (L128), `6.1-UNIT-002` (L129), `6.1-COMP-001` (L130), `6.1-COMP-002` (L131), `6.1-UNIT-003` (L148), and `6.1-I01` (L149), plus Cross-Story Coverage Contracts 1–8 (L52–59), without weakening any of them — the strategy's inventory rows are the planned floor, never the ceiling. Every case below is **PLANNED**: this brief makes no implementation, execution, NFR, or release verdict, and runs no test. `test-design-epic-6.md`, its progress checkpoint (`test-design-progress-epic-6.md`, run key `epic-6`), and every sibling test-design artifact remain byte-for-byte untouched (hash verified before and after this write).

Story 6.1 owns the share ENTRY POINT and the three honest targets: the share flow opens only from Entry Detail's verified single ID-only push site, consumes the `[id]` route param only (never props or passed-in data), re-reads the entry through `readEntryRow` per landing (4.7 `cancelled` pattern, deliberately without focus-return re-read), renders three page-local radio rows in FR-36 order (Tell a friend · Ask AI · find similar · Ask AI · buy this bottle) with Tell a friend pre-selected on EVERY open and no target memory of any kind, recomposes instantly and locally at open and on every switch through a synchronous page-local seam consuming ONLY the re-read snapshot + selected target, and disables buy-this-bottle with the frozen verbatim reason "needs a logged name" exactly when the entry is unnamed (no `name_override` AND no `distillery` AND no expression, trimmed non-blank = present; the derived `Untitled {Type}` fallback NEVER qualifies). The flow is read-only and zero-telemetry. Out of scope and forbidden: payload template text (6.2), the preview bubble (6.3), send mechanics and compose failure (6.4 — the pre-provisioned `errorShareCompose`/`errorShareComposeAction` pair stays UNCONSUMED).

## Singleton / persistence-arm determination (explicit)

**Persistence arm NOT required (`persistenceArmRequired: no`).** Story 6.1 persists nothing and owns no singleton: the flow performs zero writes (no `writeQueue`/transaction/draft/meta engagement — the read-only invariant is itself an AC), holds no persisted, cross-screen, or queued state, and every session-local value (selected target + recompose output) dies with the screen — matching the story spec's state-transition determination `concurrency=false, transitionTable=null` verbatim. No meta key, no schema/migration change, no serializer, no route-param state exists to prove at rest, so no mandatory same-runtime persistence lane is owed (the 5.5 `meta`-flag class does not arise). The strategy's `6.1-I01` (L149) remains planned as a P1 family, but it is a **read-truth integration row, not a persistence arm**: it seeds named/unnamed/whitespace-identity/unreadable rows through the schema-shaped insert path and proves the unnamed/disabled decision over REAL stored shapes read back through the production `readEntryRow` seam — store-reading evidence for decision correctness, never persisted-effect evidence for anything the flow writes (it writes nothing). Because a planned case touches persisted state as read-truth, the I-lane runs; because nothing is persisted by the flow, `persistenceArmRequired` stays `no`.

## Frozen AC text (preserved verbatim — no AC dropped, no AC rewritten)

- **Given** an open Entry Detail
- **When** Share is invoked
- **Then** the share flow opens with the entry ID only, re-reads from the store, and can be entered from nowhere else (negative test); the flow performs no writes and session-local edits never touch the store
- **And** the three radio targets render with Tell a friend pre-selected on every open (no target memory), target switches recompose the payload instantly and locally, buy-this-bottle is disabled with the inline reason "needs a logged name" (frozen verbatim) when the entry is unnamed — and the other two targets remain available, with find-similar composing from type/origin/tags alone (FR-36) — and edits never carry across a target switch

**Out of scope:** payload template content (6.2), preview bubble (6.3), send mechanics (6.4).

Pinned decisions consumed (not re-derived): the verified single push site `apps/mobile/app/entry/[id].tsx:164` (`router.push(\`/entry/${encodeURIComponent(id)}/share\`)`, ID-only) is verified, never rebuilt; the read seam `apps/mobile/src/data/entry-read.ts` (`readEntryRow(query, id)`, exactly one statement parameter, SELECT-only) is consumed as-is with the 4.7 read discipline (mount/param-change, `cancelled` stale suppression, NO focus-return re-read — FR-35's return-from-Edit recompose is 6.2's recorded boundary); readability shapes are 4.7's `isReadableStoredRow` class (nonblank `type`, verdict inside the locked vocabulary, parseable `logged_at`); missing (`null`), rejected, and unreadable re-reads all funnel to the ONE 4.6 full-page `QuietError` arm (`errorEntryNotFound`/`errorEntryNotFoundAction` → `router.back()`; `ERR_ENTRY_NOT_FOUND` never rendered); the unnamed definition is locked at 6.1 and consumed everywhere (strategy contract 2); the recomposition seam is the shared contract whose TRIGGER/ALLOWED-INPUTS/STRUCTURAL-RESET 6.1 owns and whose TEXT 6.2 fills (strategy contract 1); 6.1 asserts recompose behaviour and NEVER template content.

## Acceptance criteria to planned tests

AC-clause coverage is 2/2 (100%): the AC `Then` decomposes into four clauses (opens ID-only + re-reads from the store; entered from nowhere else; no writes; session-local edits never touch the store) and the `And` into six clauses (three radio targets render with Tell a friend pre-selected every open / no target memory; switches recompose instantly and locally; buy disabled with the frozen verbatim reason when unnamed; the other two targets remain available; find-similar composes from type/origin/tags alone; edits never carry across a target switch). Wrapper lanes: mobile Node wrapper `scripts/dev/test-unit.sh --filter=mobile` (pure decision module + real-migrated-SQLite read-truth arms + frozen-copy pins), mobile render wrapper `scripts/dev/test-unit.sh --render --filter=mobile` (body render matrix, entry-point consumption, read-only/zero-telemetry negatives), static source census blocks inside the render suite (compile-time evidence, never behaviour), and the integration wrapper `scripts/dev/test-integration.sh` as gate regression only (no new gate — infrastructure inactive). No device/browser lane in this story.

| AC clause | Planned tests | Wrapper lane | Proving assertion pinned |
|---|---|---|---|
| AC Then (a) — opens with the entry ID only, re-reads from the store | 6.1-COMP-001 (C01-2, C01-3) | mobile render wrapper | Entry ID consumed from route params ONLY — no props, no passed-in data (FR-35 "never trusts passed-in data"); the harness read double receives exactly `(query, id)` through `readEntryRow` and the body renders from ITS re-read snapshot, never from passed-in data; one fresh read per landing (mount/param-change) with `cancelled` suppression, no focus-return re-read. |
| AC Then (b) — can be entered from nowhere else (negative test) | 6.1-COMP-001 (C01-1) | render-wrapper static census block | Source census over production sources proves EXACTLY ONE production push site (the detail action bar's ID-only `encodeURIComponent` push) and ZERO other production navigators of `/entry/<id>/share`; fail-closed on ambiguity — a second site or a params-carrying push fails the census. |
| AC Then (c) — the flow performs no writes | 6.1-COMP-001 (C01-4) + 6.1-I01 (I01-5) | render wrapper + real migrated SQLite | Zero write-seam engagement across open → target switches → exit (write queue, draft runtime, meta — all spy-doubles assert zero calls); leaving the flow leaves the entry byte-identical; I01-5 is the store-runtime companion selecting the seeded row before/after and asserting stored-truth identity. |
| AC Then (d) — session-local edits never touch the store | 6.1-UNIT-003 (U03-3) | mobile Node wrapper | The seam consumes ONLY (snapshot, target) — no edit-carry state exists at the seam (the structural reset contract 6.3's editor must ride); repeated invocations with equal inputs are identical, proving no hidden state channel to the store. |
| AC And (a) — three radio targets render; Tell a friend pre-selected on every open (no target memory) | 6.1-COMP-002 (C02-4, C02-5) | mobile render wrapper | Three page-local radio rows in FR-36 order (Tell a friend · Ask AI · find similar · Ask AI · buy this bottle); Tell a friend selected at EVERY open; remount resets to Tell a friend; no target memory via persistence, route param, module memo, or serializer (import-census negative); single-select control-state exposure on the chip precedent, 44pt/48dp targets, no announcement utterance on switch. |
| AC And (b) — target switches recompose the payload instantly and locally | 6.1-COMP-002 (C02-6) + 6.1-UNIT-003 (U03-2) | render wrapper + Node wrapper | The seam fires at open (default target) AND on every switch; synchronous page-local — no store access, no network, no async wait, no spinner; the recompose output lives only in page-local display state (no payload renders at 6.1). |
| AC And (c) — buy-this-bottle disabled with the inline reason "needs a logged name" (frozen verbatim) when unnamed | 6.1-UNIT-001 (U01-1…U01-6) + 6.1-UNIT-002 (U02-1, U02-2) + 6.1-COMP-002 (C02-7) + 6.1-I01 (I01-1…I01-4) | Node wrapper + render wrapper + real migrated SQLite | Unnamed = no `name_override` AND no `distillery` AND no `expression` (trimmed non-blank = present); whitespace/empty facts are NOT naming; the derived `Untitled {Type}` fallback NEVER qualifies; buy disabled with the frozen reason EXACTLY when unnamed — disabled row rendered, never hidden, reason from the additive frozen cell; real stored shapes decide identically through the production read seam. |
| AC And (d) — the other two targets remain available | 6.1-UNIT-002 (U02-1, U02-4) + 6.1-COMP-002 (C02-7) | Node wrapper + render wrapper | Friend and find-similar stay available for named AND unnamed entries; the disabled buy target is a disabled control, never dropped from the target list. |
| AC And (e) — find-similar composing from type/origin/tags alone (FR-36) | 6.1-UNIT-002 (U02-3) + 6.1-UNIT-003 (U03-1) | mobile Node wrapper | The find-similar allowed-input class is exactly type/origin/tags — the per-target input selection admits those snapshot fields alone (never notes, never price, never identity facts beyond the class); asserted as input-class/shape, never payload text. |
| AC And (f) — edits never carry across a target switch | 6.1-UNIT-003 (U03-3, U03-4) | mobile Node wrapper | Structural reset: switching A→B→A reproduces A's original compose inputs from the same snapshot byte-identically; no edit-carry parameter, field, or module slot exists (strategy contract 1's reset, pinned at 6.1 for 6.3 to ride). |

## Planned test inventory (executable cases)

**L1 — Node unit, decision module** — NEW `apps/mobile/src/data/share-decisions.ts` + co-located `apps/mobile/src/data/share-decisions.atdd.test.ts` (suggested names locked at implementation; house norm: pure/copy-free/store-free, `edit-form-decisions.ts`/`milestone-suggestion.ts` shape), lane `scripts/dev/test-unit.sh --filter=mobile`:

- **6.1-UNIT-001 — unnamed predicate** (strategy L128; E6-R10) — `describe("share-decisions: unnamed predicate")`:
  - **U01-1** naming truth table: each single fact present names — nonblank `name_override` → named; nonblank `distillery` → named; nonblank `expression` → named; all three → named (row-oracle over the three-fact matrix).
  - **U01-2** unnamed when all three identity facts are absent (`null`, `undefined`, omitted) — absence is never naming.
  - **U01-3** whitespace-only facts are NOT naming: whitespace-only `name_override`/`distillery`/`expression` (spaces/tabs/newlines) each leave the entry unnamed (trimmed non-blank = present).
  - **U01-4** fallback-never-qualifies negative: an entry whose derived display name is the `Untitled {Type}` fallback (all three facts absent) NEVER satisfies the buy gate — the predicate reads the three STORED facts only, never the derived display name or any projection output (OQ-9).
  - **U01-5** fail-closed malformed inputs: non-object snapshot and non-string fact values raise `TypeError` (house norm) — never silently classified as named or unnamed; absent/null facts are legitimate unnamed input, not malformed.
  - **U01-6** purity: imports nothing (type-only at most), copy-free/store-free/RN-free; deterministic same-in/same-out; input-immutability negative (the snapshot object is never mutated).
- **6.1-UNIT-002 — buy-disabled decision** (strategy L129; E6-R10) — `describe("share-decisions: target availability")`:
  - **U02-1** decision truth table: named → buy available (disabled=false, no reason); unnamed → buy disabled WITH the reason marker; friend available in both states; find-similar available in both states.
  - **U02-2** reason binding: the disabled reason is carried as the additive frozen cell reference (the module stays copy-free; the visible bytes "needs a logged name" are pinned by CPIN-1) — the decision never inlines or rewords copy.
  - **U02-3** find-similar allowed-input class: the per-target projection admits exactly type/origin/tags for find-similar — never notes, never price, never the wider friend class (input-class assertion, never payload text).
  - **U02-4** disabled-not-hidden: the decision never drops the buy target from the target list — the disabled state is an availability+reason pair on a present row (render companion C02-7).
- **6.1-UNIT-003 — recompose seam decisions** (strategy L148; E6-R06) — `describe("share-decisions: recompose seam")`:
  - **U03-1** per-target allowed-input selection: for each of the three targets the seam's input projection consumes the target's allowed inputs from the snapshot alone (friend class; find-similar type/origin/tags; buy class available only when named) — input-shape assertions, never template content.
  - **U03-2** synchronous/local: the seam is a synchronous pure transition — returns a value, never a Promise; no store read, no network, no async wait inside recompose.
  - **U03-3** structural reset: the seam consumes ONLY (snapshot, target) — no edit-carry state exists; repeated invocations with equal inputs yield identical results; no module-level slot, parameter, or field can carry prior selections or edits into an output.
  - **U03-4** switch-reset semantics: switching A→B→A from one snapshot reproduces A's original compose inputs byte-identically — nothing carries across a switch.
  - **U03-5** fail-closed/pure: malformed snapshot or unknown target id raises `TypeError`; deterministic; input-immutability proven.

**Frozen-copy pins** — `apps/mobile/src/strings/content.test.ts` (EXTEND; mobile Node lane):

- **CPIN-1** the four additive cells (suggested keys per story Task 5 — exact key names locked at implementation): `shareTargetFriend` "Tell a friend", `shareTargetAiFindSimilar` "Ask AI · find similar", `shareTargetAiBuy` "Ask AI · buy this bottle", `shareBuyNeedsNameReason` "needs a logged name" — distinct keys (NFR-9 one code per surface), pinned byte-frozen, no digit tokens.
- **CPIN-2** consumed cells never re-added or reworded: `entryDetailShareLabel`, `backActionLabel`, `errorEntryNotFound`/`errorEntryNotFoundAction`; and the R07 negative — the pre-provisioned `errorShareCompose`/`errorShareComposeAction` pair (L321–323) is asserted UNCONSUMED by the share page (no import, no render) until 6.4 owns it.

**L1b — real migrated SQLite read-truth arms** — NEW `apps/mobile/src/data/share-decisions-sqlite.atdd.test.ts`, lane `scripts/dev/test-unit.sh --filter=mobile`. Suite shape (pinned): create the real migrated schema (migration chain, append-only, untouched); seed named / unnamed (all three facts NULL) / whitespace-identity (facts stored as whitespace strings) / unreadable rows through the schema-shaped insert path; read each back through the PRODUCTION `readEntryRow` seam and decide through the production decision module. Database evidence selects stored values; this lane proves decision correctness over real stored shapes — NOT persisted effects (determination section above):

- **6.1-I01 — decision over real stored shapes** (strategy L149; E6-R10) — `describe("share-decisions over real migrated SQLite")`:
  - **I01-1** seeded named row → predicate says named (buy available) through the production read chain.
  - **I01-2** seeded unnamed row → predicate says unnamed (buy disabled with reason).
  - **I01-3** seeded whitespace-identity row → unnamed — real stored whitespace truth, not only synthetic objects.
  - **I01-4** unreadable stored shapes (blank `type` / verdict outside the locked vocabulary / unparseable `logged_at`) reject exactly as the 4.7 read boundary — the page-level funnel is C02-3's evidence.
  - **I01-5** read-only store companion: after the full read+decide sequence over the seeded store, the `entries` table is byte-identical (row set and stored values unchanged) — the store-runtime companion of the COMP-001 read-only family (one family, multiple executable tests).

**L2 — Jest/RNTL render** — `apps/mobile/app/entry/[id]/share.render.test.tsx` (EXTEND; 4.6-C05 stub pins preserved then re-pinned), lane `scripts/dev/test-unit.sh --render --filter=mobile`:

- **6.1-COMP-001 — entry-point integrity + read-only + zero telemetry** (strategy L130; E6-R03/R04) — `describe("share: entry point, read-only, zero telemetry")`:
  - **C01-1** single-push-site census (static block inside the suite; compile-time evidence, never behaviour): exactly one production push site opens `/entry/<id>/share` — the detail action bar's ID-only `encodeURIComponent` push; ZERO other production navigators (the entered-from-nowhere negative); fail-closed on ambiguity or a params-carrying push.
  - **C01-2** route-param-only consumption: the `[id]` route param is the only entry identity input; no props accepted, no passed-in data consumed; a planted extra param/prop never reaches the body (FR-35 violation class negative).
  - **C01-3** re-read seam: the body reads through `readEntryRow(createStoreQuery(), id)` — the injected read double receives exactly `(query, id)` and the body renders from its result; one fresh read per landing (mount/param-change) with `cancelled` stale suppression; NO focus-return re-read.
  - **C01-4** zero-write invariant: across open → target switches → exit, write-queue/draft/meta spy-doubles record zero engagement; the seeded entry is byte-identical after exit; no toast, no success surface anywhere.
  - **C01-5** zero telemetry: static import scan proves no analytics/telemetry import anywhere in the share page + its data modules; a behavioral census proves no instrumentation call fires on open or on any target switch (no record of target choice — NFR-13/PRD §4.6).
- **6.1-COMP-002 — share body render matrix** (strategy L131; E6-R07/R08) — `describe("share: body render matrix")`:
  - **C02-1** preserved chrome: back-only `DrillInHeader` titled by the SAME frozen `entryDetailShareLabel` cell the detail action bar uses; outside `(tabs)`; the chrome clause is preserved, not rebuilt.
  - **C02-2** `firstReadLanded` bare chrome: monotonic page-local gate — pre-first-commit the page is bare chrome only (no body paint from uninitialized state); the gate never resets.
  - **C02-3** error funnels: missing (`null`), rejected (read throws), and unreadable (blank type / verdict outside vocabulary / unparseable `logged_at`) re-reads ALL funnel to the SAME full-page `QuietError` (`errorEntryNotFound`/`errorEntryNotFoundAction` → `router.back()`; `ERR_ENTRY_NOT_FOUND` never rendered; the committed error state is the page's ONLY content — no action bar, no body).
  - **C02-4** radio rows: exactly three page-local rows in FR-36 order; single-select semantics; the selected target's control state is the only exposure (chip precedent — NO announcement utterance on switch); platform minimum touch targets 44pt/48dp.
  - **C02-5** default-target every open: Tell a friend pre-selected on EVERY open; remount resets to Tell a friend; no target memory via persistence, route param, module memo, or serializer (import-census negative companion).
  - **C02-6** recompose trigger: the seam fires at open (default target) AND on every switch; the trigger is synchronous and local — no store access, no network, no async wait, no spinner, no skeleton (the seam spy records the invocation and its inputs).
  - **C02-7** disabled buy row: unnamed entry → the buy row renders DISABLED (never hidden) with the frozen reason "needs a logged name" (from the additive cell; bytes pinned by CPIN-1); friend + find-similar remain enabled.
  - **C02-8** zero-button-role census over non-target body: non-target body content carries zero button roles — the radio rows are the page's only pressables at 6.1 (no preview bubble, no send button, no edit affordance exists yet).
  - **C02-9** tombstone: the placeholder body (`entrySharePlaceholderBody`) never renders — tombstoned at 6.1, retained only as a never-renders anti-regression oracle, never re-adopted.
  - **C02-10** no-extra-furniture: no loading state, no skeleton, no pull-to-refresh, no toast anywhere (house rule).

**Regression pins (obligations, not new families):**

- **RPIN-1** the 4.6-C05 stub pins in `share.render.test.tsx` re-pinned with EXPLICIT 6.1 reasons (story Task 5): the stub body is replaced by the verified body while the chrome clause stays byte-identical — never silently relaxed.
- **RG-1** the 4.6/4.7/4.8 freeze suites stay byte-green through both mobile lanes, re-pinned ONLY with explicit 6.1 reasons where the body replacement legitimately touches them.
- **RG-2** the locked `packages/domain` suites pass untouched (zero `packages/domain` edits — the composer is 6.2's; the purity scanned set is unchanged).
- **RG-3** sibling gates stay green unchanged: `check-externalized-strings.sh` (additive cells only), `check-zero-nag-prompts.sh` (the share flow never appears in the registry — it is never a proactive prompt), and the integration wrapper's gate glob; `RQ-4.1` receipts/machinery and Catalog/Palate surfaces untouched (regression only when shared files change).

Planned executable-case count: **42** (U01 ×6, U02 ×4, U03 ×5, CPIN ×2, I01 ×5, C01 ×5, C02 ×10, RPIN ×1, RG ×4) across the 6 acceptance families.

## State-transition coverage

**Not required — `concurrency=false, transitionTable=null` (story spec, verbatim determination).** The flow performs no writes (no FIFO queue, no transactions, no meta/draft writes), holds no persisted or cross-screen state, and every session-local value dies with the screen; the only async step is the 4.7-class re-read whose staleness is the established `cancelled`-flag read-freshness pattern, not a durability/concurrency facet. No approved state-transition table is required before ATDD or coding, so no table is mapped here; the read-freshness behaviour is pinned by C01-3's `cancelled` suppression assertions.

## Risks and boundaries (review-wave activation)

Epic 6 scale (1–3), score = P×I; epic scores reused — no re-scoring. Story 6.1 maps to: E6-R03 (read-only breach — C01-4, C01-5, I01-5, U01-6/U03-5 purity), E6-R04 (entry-point drift — C01-1, C01-2, C01-3), E6-R06 (session-edit/target leak — U03-3, U03-4, C02-5), E6-R07 (error-surface drift: `errorShareCompose` consumed early or an `ERR_*` rendered — C02-3, CPIN-2), E6-R08 (stub replacement regresses chrome/doorway/freeze suites — C02-1, RPIN-1, RG-1), E6-R10 (unnamed misclassification — U01-1…U01-5, U02-1, I01-1…I01-4). E6-R01's zero-telemetry half is 6.1's (C01-5); its forbidden-content half is 6.2's. E6-R02/R05 are 6.2/6.3/6.4-owned and untouched here.

### Boundary cases (each owned by a planned case)

1. **6.2 owns template TEXT** — 6.1 asserts recompose behaviour and NEVER payload content: U03-1/U02-3 assert input classes/shapes only; RG-2 proves zero `packages/domain` edits; any user-visible payload wording or preview output at 6.1 fails the boundary (C02-8/C02-9 negatives).
2. **6.3 owns the preview bubble** — nothing payload-bearing renders at 6.1: C02-8 (zero-button-role census) + C02-9 (tombstone).
3. **6.4 owns send/compose-failure** — 6.1 must NOT consume the `errorShareCompose`/`errorShareComposeAction` pair and adds no send surface: CPIN-2 (unconsumed-pair negative) + C02-3 (the page's only error arm is the 4.6 funnel) + C02-8.
4. **Zero `packages/domain` edits** — RG-2 (domain suites byte-green untouched; purity scanned set unchanged).
5. **Radio rows stay page-local (UX-DR9)** — never promoted to `packages/ui-native` on first use: C02-4 proves the page-local rows; RG-2's sibling fence keeps `packages/ui-native` untouched.
6. **Recompose stays synchronous/local** — no store access, no network, no async wait inside the seam: U03-2 + C02-6.

**Transition-table note:** no approved state-transition table is required or exists (`concurrency=false, transitionTable=null` — see the State-transition coverage section); the read-only/zero-telemetry invariants are pinned by the negative probes above, not by a table.

## Specialist obligations and exclusions

Epic strategy L87 activates three tags for 6.1; recorded here with evidence boundaries:

- **security-privacy — ACTIVATED.** Read-only invariant (zero write-seam engagement; byte-identical exit — C01-4, I01-5), zero telemetry including no record of target choice (C01-5), privacy-verification negatives (C01-2's passed-in-data negative). Evidence boundary: Node/render/static negatives only; no device evidence exists or is claimed.
- **shared-api — ACTIVATED.** Single production push site verified, never rebuilt (C01-1); `readEntryRow` consumed as-is (C01-3, I01); additive frozen cells only (CPIN-1/CPIN-2). Evidence boundary: the census and consumption probes; the push site itself receives zero edits.
- **accessibility — ACTIVATED.** Radio control-state exposure on the chip precedent (selected state is the exposure, no announcement on switch), 44pt/48dp targets, zero-button-role census over non-target body (C02-4, C02-8), merged-element/chrome semantics preserved (C02-1). Evidence boundary: render-lane role/label/state/target checks; native assistive-technology traversal and native spoken output stay pending/no-claim.
- **migration-data — NOT activated:** zero schema/migration changes; the store is read-only for the whole flow; session state never persists (determination section).
- **external-integration — NOT activated:** the OS share sheet is 6.4's single external surface; 6.1 touches no external integration (`tea_pact_mcp: none`).
- **infrastructure — NOT activated:** no new gate, wrapper, or workflow (owner-approved Actions pause persists; no workflow registration); existing gate globs cover the regression scope.

### Exclusions and evidence cost

- **Out of scope (binding):** payload template content (6.2), preview bubble (6.3), send mechanics and compose-failure handling (6.4 — the pre-provisioned error pair stays unconsumed).
- **Not tested in wrappers:** native assistive-technology traversal, native spoken output, and representative-ARM evidence stay **pending/no-claim obligations outside the wrappers**; NO device/browser lane, NO Maestro, NO Playwright/Pact in this story. `test-e2e.sh smoke` is the epic's regression-sanity row after app-surface changes (E6-REG-001), never an acceptance claim and not part of this brief's planned acceptance evidence; the story's terminal verification (story Task 7) names the Node, render, and integration lanes.
- **Frozen-surface exclusions:** NO change to `packages/domain`, `packages/ui-native`, `apps/mobile/app/entry/[id].tsx` (the doorway push is verified, not rebuilt), `entry-read.ts` (consumed as-is), `entry-update.ts`/`entry-write.ts`/draft/meta seams, schema/migrations, `.github/workflows/` (owner-approved Actions pause), `RQ-4.1` receipts and machinery, or Catalog/Palate surfaces; no new dependencies; sprint-status.yaml and the story file's Status field stay the orchestrator's.
- **Evidence honesty:** this brief makes no PASS/CONCERNS/FAIL claim; a committed RED scaffold counts as a freeze receipt only after ≥1 execution (wrapper or probe) — committed-but-never-executed is never carried as proven.

## Test levels

- **L1 — Node unit (decision core):** `share-decisions.atdd.test.ts` (NEW) + `strings/content.test.ts` (EXTEND). Plain-Node, copy-free, store-free decision module. Lane `scripts/dev/test-unit.sh --filter=mobile`. No rendered, DB, OS, or native claim.
- **L1b — Integration/store (real migrated SQLite, read-truth):** `share-decisions-sqlite.atdd.test.ts` (NEW). Real migrated schema + seeded rows through the production read seam. Lane `scripts/dev/test-unit.sh --filter=mobile`. Proves stored-shape decision correctness, never persisted effects (determination section).
- **L2 — Jest/RNTL component:** `share.render.test.tsx` (EXTEND; static census blocks included and labeled compile-time evidence). Props/events/semantics/structure only — not real SQLite, native scrolling, OS-sheet presentation, or spoken output.
- **L3 — Static/regression:** sibling gates via `scripts/dev/test-integration.sh` (externalized-strings, zero-nag, purity — all green unchanged) and the freeze-suite regression scope (RG-1…RG-3).
- **Explicit exclusions:** NO native/device/frame lane, NO Maestro, NO Playwright/Pact, NO smoke execution as acceptance evidence.

## ATDD handoff (step 5 red-phase scope)

The interleave contract is binding (story Task 1; strategy L184): the four red families — **entry-point integrity, read-only, default-target, disabled-reason** — are committed, executed ≥1 time, and observed FAILING through the truncated wrappers BEFORE the share body is written. REDs must be behavioral: import, compile, skip, zero-work, or exit-zero-empty failures are never accepted as the RED observation; where the implementation is absent, the scaffold asserts presence/behavior explicitly so the failure is a named assertion failure identifying the missing implementation. RED scaffolds (suite files + families), execution order:

1. `apps/mobile/src/data/share-decisions.atdd.test.ts` (NEW) — `scripts/dev/test-unit.sh --filter=mobile` — families: unnamed predicate (U01-1…U01-6), buy-disabled decision (U02-1…U02-4), recompose seam (U03-1…U03-5). RED reason: the decision module does not exist — the missing implementation, not missing tests.
2. `apps/mobile/src/data/share-decisions-sqlite.atdd.test.ts` (NEW) — same lane — families: real-shape decision arms (I01-1…I01-5). RED reason: the decision module (and its production-seam consumption) does not exist — the real-shape arms fail before implementation. May ride the same Node-lane run as scaffold 1.
3. `apps/mobile/app/entry/[id]/share.render.test.tsx` (EXTEND; 4.6-C05 pins preserved) — `scripts/dev/test-unit.sh --render --filter=mobile` — families: entry-point integrity (C01-1…C01-3), read-only (C01-4, C01-5), default-target (C02-4, C02-5), render matrix (C02-1…C02-3, C02-6…C02-10). RED reason: the body is still the 4.6 stub — no re-read, no radio rows, no default-selection contract, no recompose trigger exists. The read-only family's negative probes are planted-probe-proven (a deliberately injected write/telemetry call must be CAUGHT, proving the probes' teeth — 5.4 precedent) while the family's body assertions fail against the stub.
4. `apps/mobile/src/strings/content.test.ts` (EXTEND) — same Node lane — families: CPIN-1, CPIN-2. RED reason: the four frozen cells do not exist yet.

Recommended red order: 1 → 2 → 3 → 4 (1+2 and 4 ride the same Node-lane run). The first receipt records exact HEAD, wrapper, environment identity, positive discovered suite/test counts, and each named behavioral RED; independent oracles are the story AC text, the epic strategy contracts (L52–59), the pinned unnamed definition, and the frozen copy cells — never solely production helpers. Planned artifacts: `_bmad-output/test-artifacts/atdd-checklist-6-1-share-entry-point-three-targets.md` (checklist + executed RED receipt) plus the suite files above. Post-implementation loop (story Task 7): `scripts/dev/test-unit.sh --filter=mobile`, `scripts/dev/test-unit.sh --render --filter=mobile`, `scripts/dev/test-integration.sh`, terminal lint/typecheck/format; positive authoritative totals required on every executed lane — skipped, zero-work, missing-prerequisite, and partial runs are never green.

## Checklist receipt (testarch checklist, story-delta adaptation)

| Item | Verdict | Note |
|---|---|---|
| Story markdown with clear ACs exists | pass | sha-pinned `77d232d5…` at HEAD `9ab2576`; both AC clauses + out-of-scope preserved verbatim above; `Status: ready-for-dev` |
| Epic strategy available and unmodified | pass | sha-pinned `c3751bba…`; bound at worktree HEAD `9ab2576` per dispatch; strategy file byte-identical to its authored state (own frontmatter `sourceHead c7ea68f…`), verified before and after this write |
| Requirements testable and unambiguous | pass | AC clause map 2/2 (4 + 6 sub-clauses); unnamed definition, seam trigger/inputs/reset, read discipline, and error funnel are pinned decisions (no open ambiguity remains) |
| Existing test coverage analyzed | pass | 4.6 stub chrome + C05 pins in `share.render.test.tsx`, 4.7 read/`cancelled`/`isReadableStoredRow` precedent, `edit-form-decisions.ts`/`milestone-suggestion.ts` pure-module precedent, content.test.ts byte-pin convention, existing gate glob |
| Knowledge-base fragments loaded | n/a | story-delta adapter: bounded inputs = epic strategy + story spec only; the epic's frozen risk/level/priority scales are applied |
| NFR criteria planning | n/a | NFR-13 (zero telemetry) and the read-only invariant are AC-core — planned as C01-4/C01-5 negatives; NFR-9 untouched (no new error codes; additive cells only); no performance budget introduced (strategy L103); no NFR verdict claimed |
| Genuine risks identified, categorized, P/I scored, scores computed | pass | E6-R03/R04/R06/R07/R08/R10 mapped with per-risk planned tests; epic scale reused, no re-scoring |
| High-priority risks (≥6) flagged with mitigation, owner, story-gate timeline | pass | E6-R03/R04 (score 6) mitigated before 6.1 merge per strategy owners (C01 + I01 evidence); E6-R01 (score 9) stays 6.2-owned — 6.1 carries only its zero-telemetry half (C01-5) and zero `packages/domain` edits (RG-2) |
| Residual risk documented | pass | native AT/spoken output/ARM and device lanes pending/no-claim; exact decision-module/key names locked at implementation per story Tasks 4–5 (suggested names recorded) |
| ACs → atomic scenarios with levels, priorities, no duplicate coverage | pass | 42 planned executable cases over 6 strategy families; L1/L1b/L2/L3 split; I01 proves real stored shapes, U01/U02 prove the predicate class, C02 proves render semantics — composable, never duplicative |
| State-transition coverage | n/a | `concurrency=false, transitionTable=null` per the story spec — no approved table exists and none is required before ATDD/coding; read-freshness pinned by C01-3 |
| Data prerequisites and tooling documented | pass | real migrated schema + named/unnamed/whitespace-identity/unreadable row seeds; project wrapper lanes only; no device/browser prerequisite anywhere |
| Execution order defined | pass | red order 1→2→3→4; post-implementation loop listed; smoke explicitly outside acceptance evidence |
| Deliverables complete at the correct location | pass | this file; pinned decisions + risk activation + handoff + exclusions + determination included |
| Output validation (unique IDs, valid P/I, correct scores, HIGH marked, realistic counts) | pass | 6.1-{U01-1…6, U02-1…4, U03-1…5, CPIN-1…2, I01-1…5, C01-1…5, C02-1…10, RPIN-1, RG-1…4}; no duplicate coverage |
| Epic strategy / run key / progress checkpoint untouched | pass | adapter rule honored; `test-design-epic-6.md`, run key `epic-6`, and `test-design-progress-epic-6.md` hash-verified before and after this write |
| No discovery phase, status-file writes, or human checkpoints | n/a | waived by the STORY-DELTA adapter contract |
| Evidence honesty (pending/no-claim kept; no NFR verdicts) | pass | exclusions + evidence-boundary statements; this brief makes no PASS/CONCERNS/FAIL claim |

DOX pass: root `AGENTS.md` is the nearest owner for this path (no child AGENTS.md exists under `_bmad-output/`, verified in this run) and remains unchanged because this delta instantiates existing workflow/evidence contracts without changing durable purpose, ownership, structure, or operating rules; the root-DOX entry-detail/Catalog/frozen-copy clauses this brief references are implementation-time obligations (story Tasks 2–6), not of this planning artifact. The Epic 6 strategy and its progress checkpoint remain byte-for-byte untouched (hash verified).

**Generated by:** BMad TEA Agent — Test Architect Module
**Workflow:** `bmad-testarch-test-design` story-delta adapter
