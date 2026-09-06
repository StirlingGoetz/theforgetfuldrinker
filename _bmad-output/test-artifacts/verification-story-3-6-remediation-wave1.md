# Story 3.6 remediation wave 1 receipt

Input snapshot: `20ae600da441dfe64900811d5f0b1731bcf7d6a7`. Skill: `bmad-dev-story`. Consolidated obligations: control `review-packet.md` R1/R2 and `review-trace.md`. Status: implemented and locally revalidated; independent revalidation pending. Completed-wave counter remains 0; wave 1 pending. No push or merge.

## Fixes and advisory dispositions

- R1: accessible adjustment retains an original controlled position and an integer tenths offset. Decimal coefficient arithmetic rounds only once when producing the emitted Number, preventing accumulated binary error. Zero offset returns the exact original supplied Number. Valid pointer events reset the origin without quantizing their geometry-derived value; independently changed controlled values and modes start a new sequence. Endpoint clamping discards overshoot so reversal immediately moves.
- R1 proof: capture/edit sequential increment/decrement and reverse-direction recovery at 0.2, 0.3 and 0.12345678901234566; silent initial layout, precise pointer replacement/recovery, independent controlled-value replacement, repeated exact 0.5/0/1 values and wording. All three actual capture axes exercise repeated accessible actions and assert pole/midpoint wording and untouched sibling values.
- R2: all composed route tests are grouped under `Story 3.6 capture intensity sliders`; existing setup cleanup and assertions remain intact.
- TQ-02 advisory resolved: read positions assert independent exact `23%` and `0%` marker locations, retaining null/handler/wording coverage.
- SHARED-02 advisory deferred: optional callback remains public API-compatible. Existing production callers supply the callback; discriminated props are not required to resolve either mandatory defect.

## Executed verification

Logs live outside Git in `/workspace/.worktrees/loop-control/3-6-intensity-sliders-20260906/`.

| Command | Result | Log |
|---|---|---|
| `scripts/dev/test-unit.sh --render --filter=mobile --force` before fix | exit 1; 11 failed, 248 passed, 259 total; 2 failed/24 passed suites; 0 cached tasks; precise recovery and midpoint failures | `remediation-wave1-red.log` |
| `scripts/dev/test-unit.sh --render --filter=mobile --force` final | exit 0; 259/259 tests, 26/26 suites; 1/1 task, 0 cached | `remediation-wave1-render-final.log` |
| `scripts/dev/test-unit.sh --filter=mobile --force` | exit 0; 277/277 tests, 18 suites; 1/1 task, 0 cached; includes unchanged production projection and real migrated SQLite cases | `remediation-wave1-unit.log` |
| `pnpm exec turbo run lint typecheck build --force` final | exit 0; 19/19 tasks, 0 cached; Android/iOS Metro export | `remediation-wave1-quality-final.log` |
| All 12 `scripts/gates/check-*.sh` via existing `scripts/dev/lib-filter.sh` `run_capped` | exit 0; 12/12 PASS | `remediation-wave1-source-gates.log` |

An initial quality run rejected two test literals whose decimal spelling exceeded Number precision. Their literals now use actual representable Number spellings; new non-null assertions were also removed. Final checks above supersede that diagnostic (`remediation-wave1-quality.log`).

## Scope and remaining evidence

Production impact is restricted to shared accessible-step arithmetic and origin reset behavior. Re-review R1 shared API, numeric/data invariants and accessible semantics plus R2 grouping on this commit. Pointer geometry, strings, capture/projection, schema, dependencies and native responder logic are unchanged. The test-design brief remains unchanged because remediation fulfills its existing C12/C15–C17 contract rather than changing behavior requirements.

Full integration remains blocked by the previously observed assigned-AVD mismatch (`emulator-5554` returned unknown instead of `Pixel_9_Pro_XL_015`); its tail remains unexecuted. No external integration rerun, device operation or full-green claim. Native speech, scrolling and visual 130% evidence remain unmeasured; representative ARM cold-start remains pending/no-compliance-claim.

DOX pass: all changed code/test/story/receipt paths resolve directly to root `AGENTS.md`; no intervening child docs exist. Root and project context intentionally unchanged: this corrects existing exact-value/accessibility contracts without changing ownership, structure, workflows or durable requirements. No Child DOX Index change. Historical evidence and sprint state remain unchanged.
