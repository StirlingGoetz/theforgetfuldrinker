---
runScope: story-delta
runKey: story-3-6-unset-by-default-intensity-sliders
workflowStatus: completed
status: planned-not-executed
sourceHead: e3f640af338a9bd46fb08a8aabfa4639a2f0fc59
storySha256: eff557da4e4149e5a7bbd6a0f2bf5ded82a0a1bda8abaf3036362e834bea7e44
epicStrategySha256: 1de844df90d0a44aca7c594a3a1c14b156207cad9a28ceff8f8ada9c438a9cee
---
# Story 3.6 test design — honest intensity values

Inputs: `_bmad-output/implementation-artifacts/3-6-unset-by-default-intensity-sliders.md` and `_bmad-output/test-artifacts/test-design-epic-3.md`, bound by the hashes above. This J4 delta instantiates the existing epic strategy; no epic plan or progress checkpoint is changed. This is planning evidence, not a functional or NFR verdict.

## Risk and testability decisions

| Risk | P×I | Story mitigation / owner before review |
|---|---|---|
| E3-R1 DATA: unrelated resets lose intensity | 3×3=9 | Developer + TEA: populated transition cases C20–C24; retain dependent-field reset assertions. |
| E3-R2 DATA: unset silently becomes neutral or zero disappears | 2×3=6 | Developer + TEA: C01–C12 and D01–D05; production projection plus real migrated SQLite rows. |
| E3-R5 TECH: offline/package/schema contracts bypassed | 2×3=6 | Developer + TEA: C25, G01; public export, existing migrations and pure local state. |
| E3-R6 BUS: modes/accessible controls misrepresent state | 2×2=4 | Developer + TEA: C13–C19, G01; native-only limits remain explicit. |
| E3-R7 OPS: mocked/zero-work evidence overclaimed | 2×3=6 | TEA: positive wrapper totals, real controls/DB, exact snapshot receipts; no native claim from fabricated events. |

L1 = Node pure contract; L2 = existing Jest Expo/RNTL component or composed capture; L3 = real Node SQLite fixture or existing integration gates. Real component handlers and measured geometry are observable; OS gesture arbitration and spoken output are not observable in RNTL. No browser/Pact stack is applicable. No new dependency or framework is planned.

## Atomic acceptance map

Each row is one planned case or explicit parameterized case family; suffix each executed mode/axis/event fixture in the test inventory. All P0/P1 cases are required to pass, with every in-scope AC branch mapped.

| ID | AC | Priority / level | Action and decisive assertion |
|---|---|---|---|
| C01 | 1 | P0 / L2 route | Fresh form without Spirit Type: How intense? follows Flavors in the sole ScrollView; Sweet–Dry, Light–Full, Smooth–Punchy ordered, optional, enabled, null and without filled markers. |
| C02 | 1,3 | P0 / L2 shared | Parameterize capture/edit × null/recorded: mount, layout and focus emit no callback; supplied visual value is unchanged. |
| C03 | 2 | P0 / L2 shared | Stationary track tap at midpoint emits 0.5 and controlled rerender shows a solid midpoint; no movement event required. |
| C04 | 2 | P0 / L2 shared | Tap left/right endpoints emits exact 0/1; zero stays visibly answered. |
| C05 | 2 | P0 / L2 shared | Non-midpoint tap and subsequent drag emit actual measured positions; controlled rerender tracks each callback. |
| C06 | 2 | P1 / L2 shared | Non-origin and narrow tracks map real native location/page coordinates correctly; layout remeasurement changes conversion correctly. |
| C07 | 2 | P1 / L2 shared | Out-of-track movement clamps to 0/1, never outside the domain. |
| C08 | 2 | P1 / L2 shared | Zero/negative/non-finite width and missing/non-finite coordinate payloads never emit NaN/Infinity or fabricate an answer. |
| C09 | 2,6 | P1 / L2 shared/route | Vertical gesture does not capture the scroll responder as horizontal adjustment; responder termination does not leave a stuck adjustment. Native scrolling remains separately unmeasured. |
| C10 | 2 | P0 / L2 route | Interact through each real axis control independently: only its value changes; untouched siblings stay null. |
| C11 | 3 | P0 / L2 shared | Controlled rerenders through 0.23 → 0 → null → 0.5 show exactly supplied values and emit nothing. |
| C12 | 3 | P0 / L2 shared | Edit recorded value → adjust away → return to original: last emitted value equals original; opening/focusing/other-field edits emit nothing. No save service assertion. |
| C13 | 3,5 | P1 / L2 shared | Read × null/recorded: labels and meaningful text, no fabricated null marker; recorded dot static; no numeric display, press state, adjustable actions or press/drag/change handlers. |
| C14 | 3,5 | P1 / L2 shared | Capture/edit × null/recorded: named adjustable role and plain-language value; null and recorded states differ by hollow/solid shape, not color alone. Completes all six mode cells with C13. |
| C15 | 5 | P1 / L2 shared | Increment/decrement from null emit 0.6/0.4 respectively; focusing alone stays null. |
| C16 | 5 | P1 / L2 shared | Increment/decrement from supplied values uses 0.1 step and clamps at both endpoints; no overflow or implicit mount quantization. |
| C17 | 5 | P1 / L2 route | Caller wording says Not answered, midway between both poles, closer to the appropriate pole, or endpoint word; app supplies no percentage/score announcement. |
| C18 | 5 | P1 / L2 shared | iOS/Android interactive hit geometry meets 44pt/48dp floors; labels wrap and permit 130% font scaling; inspect token-derived geometry. Native layout appearance is not claimed. |
| C19 | 5,6 | P1 / L2 route | If explicit announcements are introduced, they use committed state and existing serializer without per-move queue flooding; otherwise assert native value text/actions and preserve current announcement tests. |
| C20 | 6 | P0 / L2 route | Mixed set/null axes survive Spirit Type switch while origin/distillery/expression dependent resets remain exact. |
| C21 | 6 | P0 / L2 route | Mixed axes survive Spirit Type deselection and remain usable. |
| C22 | 6 | P1 / L2 route | Mixed axes survive origin re-key. |
| C23 | 6 | P1 / L2 route | Mixed axes survive flavor expansion and toggles; post-commit family announcement ordering remains intact. |
| C24 | 6 | P1 / L2 route | Identity input changes preserve mixed axes and frozen announcement behavior. |
| C25 | 6 | P1 / L2 route | Intensity interactions are synchronous with fail-on-call network and persistence/navigation spies; no new reads/writes, navigation, spinner or scheduled persistence. Account for existing mount-only catalog reads. |
| D01 | 4 | P0 / L1 | Production capture-consumed projection returns all three explicit null keys for untouched state. |
| D02 | 4 | P0 / L1 | Midpoint, zero, one and mixed axis values preserve exact finite numbers; JSON stringify/parse preserves null versus numbers. |
| D03 | 4 | P0 / L3 SQLite | Insert production-projected untouched fixture into migrated entries, select all three slider columns and SQL typeof/IS NULL: all are actual SQL NULL. |
| D04 | 4 | P0 / L3 SQLite | Insert projected 0.5/0/null fixture; selected values and SQL types prove numeric midpoint, numeric zero and NULL independently. |
| D05 | 4 | P0 / L3 SQLite | Rotate mixed fixture across all axes, including endpoint 1; prove column mapping and JSON round-trip values agree with independent expected tuples. |
| G01 | 3,5,6 | P1 / L3 gates | Public package import/export works; string/token/import/offline gates pass; all English endpoint/value wording originates in EN strings and is passed to shared UI. Existing regression suites remain intact. |

## Fixtures and ATDD handoff

- Use `packages/ui-native/src/components/bipolar-slider.render.test.tsx` for real exported controlled component cases, `apps/mobile/app/log/intensity-sliders.render.test.tsx` for composed route cases, and `apps/mobile/src/log/intensity-state.test.ts` for production state/projection. Suggested filenames are implementation seams, not existing-test claims.
- Reuse `apps/mobile/src/data/entries-migration.atdd.test.ts` harness pattern in a focused data test: isolated DatabaseSync, actual migration chain, valid required synthetic entry fields, parameter-bound projected values, SELECT of `slider_sweet_dry`, `slider_light_full`, `slider_smooth_punchy`, and database cleanup. No schema-only or mocked database substitute; no production writer or migration change.
- Stable selectors: `log-flow-intensity`, `log-flow-slider-sweet-dry`, `log-flow-slider-light-full`, `log-flow-slider-smooth-punchy`; assertions must reach behavior/accessible state, not merely testID presence. Shared component imported through the public package; no mocked slider.
- ATDD first freezes C01/C03/C04/C10–C15 and D01–D05 red against the missing feature, with representative capture/read/edit cases. Record exact missing-feature failure reasons and positive execution counts; infrastructure/import failures alone cannot substitute for behavioral red. Follow with geometry, continuity and accessibility parameter families before review; developer tests cover implementation-specific defensive branches without duplicating serializers.
- Existing flavor, origin, picker, expression and shared ChipGroup suites stay intact. Reset spies and fixture state per case; use actual installed native event shapes and measured widths, not invented gesture payloads.

## Execution and evidence boundaries

Run P0 then P1 through `scripts/dev/test-unit.sh --filter=mobile` and `scripts/dev/test-unit.sh --render --filter=mobile`; use relevant existing package filters if needed. Required integration/quality gates follow the existing loop, with tests only through `scripts/dev/test-integration.sh`. Record selected integration scope, exact HEAD, command, exit and authoritative positive test/suite/Turbo totals. Zero-work, skipped-only or mock-only results never establish these obligations. Escalate inadequate failure tails with VERBOSE=1 on the same wrapper. Planning estimate: 1–2 focused ATDD passes plus 1–3 implementation/verification passes; no elapsed-time commitment or new CI cadence.

Specialist review tags: `migration-data` owns true NULL/column mapping without schema change; `shared-api` owns all mode rows/export/controlled contracts; `accessibility` owns semantics/actions/target and copy behavior; `security-privacy` owns local-only regression boundaries. These reviews inspect one frozen snapshot and consolidate findings before remediation.

Excluded: draft recovery/live save (3.8/3.9), atomic save failure, verdict/naming/discard, Epic 4 page integration, palate derivation and new libraries. Actual VoiceOver/TalkBack speech, native gesture arbitration/scrolling and visual 130% scaling require device evidence when claimed; component simulations do not qualify them. Representative ARM cold-start remains pending/no-compliance-claim and release-only. No per-field latency threshold is invented.

DOX pass: root AGENTS.md remains nearest owner; no child contract exists along this output path. Docs intentionally unchanged: root AGENTS.md, epic strategy and epic progress, because this artifact instantiates their existing workflow without changing ownership, structure or operating rules. No code/tests changed or executed; input hashes and document whitespace verified. Re-register this brief if either bound input changes.
