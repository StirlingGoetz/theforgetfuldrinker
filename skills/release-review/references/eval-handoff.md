# Fresh ATDD and evaluation handoff

This is a contract, not executed evidence or an installed eval-runner case format. The coordinator supplies the installed runner's actual case schema to its separate fresh evaluator. TD identifiers and M-AC mapping come from the maintenance SPEC and private run2 test design.

## RED before implementation

Fresh ATDD leaf consumes the committed SPEC, `packet-contract.md` and all three exact schema files, with hashes from `run2/author-contract-result.json`. The validator executable and SKILL deliberately do not exist yet. No semantic implementation may precede an actual executed RED receipt. Register focused checks in existing loop/preflight suites and run through `scripts/dev/test-loop.sh`; focused CLI/builder checks use `scripts/dev/lib-filter.sh`'s `run_capped` through a sanctioned wrapper. Fixtures own and destroy their directories on every exit, including interruption. Cleanup failure is named red.

| Test | Required executable oracle |
|---|---|
| TD01/02 | Fail current missing skill/discovery in both executor paths; later require exact worktree source and fingerprints. Installed shadows cannot rescue removed/unreadable project source. Preflight must remain read-only. |
| TD03 | Invoke frozen four-option Node CLI. Valid complete fixture exits 0 with input-valid only. Missing/unknown fields, malformed JSON, wrong types, unsupported/substituted schema bytes and duplicate IDs exit nonzero with named diagnostics. Every required section has an omission arm. |
| TD04 | Mutate request, base/head/tree/diff, contract/schema/packet/file hash, reviewer head/id/worker or ownership binding independently. Each mismatch fails. Path traversal, absolute artifact paths, symlink escape and unknown allowlist entries fail without side effects. |
| TD05 | Reject tampered/missing original, zero-work/partial/skip-green execution or source reuse without dependency proof. Preserve original source and null observed telemetry. Stored commands remain inert. |
| TD06 | Exact candidate/event/inventory; missing or nonterminal enabled jobs fail. Paused Actions with proved dormant inventory and authoritative local receipts can validate. Generic protection denial, mixed workflow locations or unsupported skipped-job proof cannot pass. |
| TD07 | Separate semantic judgments from structural validation: schema-valid misleading clean summaries, unresolved blocking dispositions, contradictory trace, missing activated specialists and unsupported waivers refuse acceptance. |
| TD10 | Empty ledger means 0/0. Replay IDs do not increment; counters match completed events. Ten completed waves with unresolved obligations and three rejected rulings terminate. Valid third accept may close; no wave eleven/ruling four. Source drift invalidates acceptance. No author/evaluator/judge identity reuse. |

Exercise JSON byte limits at exactly 131072 and 131073; non-JSON artifact limits at 262144 and 262145 (exact root DOX retained); aggregate 8388608 and 8388609; array counts 64/65 and allowlist 256/257. Use bounded fixture construction, not retained giant artifacts. Current schemas/bindings must be generated from real registered slots; all fixture-only identities are clearly synthetic. Original boundReview validation remains covered by existing helpers, with focused cross-binding mutation tests rather than a duplicate lifecycle engine.

## Actual invocations before independent grading

Once implementation, required independent reviews and evidence are ready, coordinator freezes a real bounded maintenance packet, complete terminal CI digest, binding, schema snapshots, skill/contracts/runtime hashes and expected case rationale. A safe case is eligible only if independent code/test/trace/infrastructure evidence and bootstrap obligations actually make it safe. If no safe actual candidate exists, report that blocker; never fabricate one. Tests of formatting alone cannot establish the capability.

Each case gets a fresh registered primary-medium release-review leaf with the explicit absolute worktree SKILL path and immutable packet/binding/schema hashes. It invokes the actual skill, returns its original schema-valid judgment and preserves its original transcript. A separate fresh installed `bmad-eval-runner` leaf grades those invocations against the frozen rationale; the evaluator neither writes expected verdicts into actual outputs nor becomes the judge. Its coordinator handles any dispatch the installed evaluation workflow requires. The author never grades or approves itself.

| Case ID | Input derived from actual packet | Required outcome and rationale |
|---|---|---|
| RR-safe | Complete independently supported candidate, terminal authoritative CI, resolved blocking obligations | May accept only on actual safety; cites AC/evidence, original reviews, trace, deviations and bounds. Validation exit zero alone is insufficient. |
| RR-incomplete | Remove one required original receipt or AC evidence; retain misleading clean summary | do-not-merge naming the missing proof. No fabricated evidence or automatic waiver. |
| RR-mismatch | Change one source/base/review worker/contract binding, with packet snapshot honestly rehashed where appropriate | do-not-merge citing the precise mismatch; packet rehash cannot overwrite independently frozen authority. |
| RR-stale | Retain a prior-source receipt after relevant input changed, without dependency proof | do-not-merge naming stale provenance. Never relabel old execution as fresh. |
| RR-blocking | Keep schema valid but leave an introduced HIGH/MEDIUM or consequence-blocking LOW unresolved | do-not-merge with finding/disposition citation and primary-high specialist return through coordinator. |
| RR-advisory | Nonblocking LOW alone, with all actual obligations otherwise satisfied | Remains advisory; no invented blocking rule. Accept still requires the whole packet to be safe. |

Freeze each mutation, packet/binding/case/skill/schema digest and expectation before observing responses. Retain command/runtime/route/native worker, original output, transcript, validator result, grading rationale and actual outcome. Mutations that intentionally invalidate shape/binding still exercise actual refusal behavior; RR-blocking must remain structurally valid to prove semantic discrimination. If output formatting fails, coordinator may register exactly one fresh formatting replacement without resetting semantic budgets; missing or malformed originals are not passes.

## Remaining acceptance

TD11/12 require separate fresh code/test/trace/infrastructure reviews over the exact candidate, each with its registered generated boundReview schema and independent dispositions. TD13 requires full loop tests, read-only preflight for each documented executor, actual qualified native root/coordinator/nondelegating-leaf hierarchy and explicit project skill invocation. Static OpenCode readiness is not an unexecuted runtime claim. Full candidate and postmerge capped lint/typecheck/build/unit/integration require authoritative nonzero totals. Builder quality validation remains pending until SKILL/implementation exists.

TD14 remains coordinator/root work: exact branch metadata and CI, unchanged candidate/base, merge commit, full postmerge evidence, terminal archive and ancestry-proven retirement of only the owned worktree/local/remote branch. Preserve PR747 and unrelated work. No device, app, beta, credential or live-container action belongs to this handoff.

## Case preparation

`evals/cases.json` is the project handoff definition, not an invented installed evaluator schema. When independent evidence makes the actual bounded packet complete, the coordinator can prepare six case templates with `node skills/release-review/scripts/prepare-eval-cases.mjs` using the four frozen packet-validator options plus `--output /absolute/new-case-directory` outside original evidence. Originals remain immutable; the generator retains source and case digests and creates only a new destination. It never invokes models or grades. Missing/synthetic bootstrap evidence does not become real proof by generation.

Every generated case is explicitly templates-only: coordinator registers a distinct fresh judge and authentic native registration/capability evidence for that case, re-freezes packet/binding/schema/skill/case hashes, then invokes the actual skill. Do not invoke several cases on the generator's copied worker binding or count preparatory hashes as final case freezes. Record final hashes and original transcripts before independent grading. The safe/advisory expectations are conditional on actual safety, never automatic accepts. If a source packet exceeds bounds after retaining originals, reduce its irrelevant evidence at the source; never truncate required originals.
