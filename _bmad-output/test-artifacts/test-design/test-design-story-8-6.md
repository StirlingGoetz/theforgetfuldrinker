---
runKey: story-8-6
runScope: story-delta
workflowStatus: awaiting-independent-sufficiency-review
independentApproval: pending
execution: NOT RUN
---

# Story 8.6 accessible offline candidate plan

Design only. RELEASE HOLD; invitations HOLD. Every original test row remains
**NOT RUN**. This plan neither issues the HOST request nor authorizes tests.
Fresh independent review must freeze this entire linked bundle first.

## Frozen source and scope

Authoritative selection `e01ce562c67c9b314415bd1b78f64f9edefe70e8`;
readiness/story checkpoint `92b737588dd1da99734a49a79a2048b6e9bab306`.
The committed [readiness map](../../implementation-artifacts/8-6-readiness-map.json)
binds dependency 8.3/8.5 done records and private original receipt hashes.
No candidate-changing 8.5 fixes. Existing signed `com.forgetfuldrinker`, code11:

- AAB SHA256 `222747939013d63c3150b948f9aca36bc6346c6bd14d06451131c8af64934ef8`.
- APK SHA256 `85964a56b52d2b7d7849bb5e14b1c1196c535c4a577b8a37a9f138d4658eba5a`.
- Production base `7e5d01a95ee97f4be33cdde1bbd1c388313ebbfe`, only app.json
  android.versionCode10→11; root comparison receipt SHA256
  `d76ce2a11fd509d8e6c7f685a041da7021c3a23297bcb05108421953bce1d3b6`.

Preserve Epic 8 strategy `test-design-epic-8.md`, SHA256
`9291d13788415bdc070254ddcc17ec7793b58da146beb64f3475e907f9e8a78f`;
rows120–123 and epic progress unchanged. Documentation descendants are not builds.
No implementation, fixes, dependencies, rebuild, device actions or tests here.

## Exact four acceptance criteria

Verbatim ordered clauses from selected epics.md1564–1580:

1. **Given** the release candidate with networking unavailable, **when** capture, recall/search, editing/deletion, Palate and local backup/restore paths are exercised, **then** they retain the existing offline behavior, **and** OS-provider-dependent external destinations are described accurately rather than claimed as universally offline.
2. **Given** TalkBack, 130% font scaling and reduced-motion settings, **when** core capture, detail, edit, settings and recovery paths are traversed, **then** labels/order, touch targets, visible controls and announcements meet the existing contracts, **and** native spoken/geometry evidence is not replaced by component-test claims.
3. **Given** keyboard, background/resume and relevant Android navigation changes, **when** the tester edits or saves a record, **then** controls remain reachable and entered data is preserved, **and** known native carryovers from completed stories are reconciled explicitly in the TEA traceability record.
4. **Given** a frozen candidate and test exit, **when** results are reviewed, **then** unresolved release-blocking findings prevent rollout, **and** device/test state is restored without altering the founder's data or broadening app permissions.

## Risk, level and evidence mapping

Inherited P=2 possible, I=3 material harm, score6 for each E8-R06(DATA),
R07(SEC), R09(BUS), R11(OPS); no new risk scores or residual acceptance.
Mitigation due before acceptance: HOST proves native observations; parent/TEA
assesses provenance, missing evidence and blockers. P0 reflects absent safe
workarounds for data/privacy/access/cleanup; P1 is inherited interruption priority.

| Epic scenario / AC / priority | Risks | Native pass oracle | Fail / unavailable oracle | Original result |
|---|---|---|---|---|
| 8.6-E2E-001 / 1 / P0 | E8-R07,R09 | O1–O6: strong offline bracket; capture, exact search/edit/delete/Palate; full local JSON backup/restore equality | FAIL: mismatch, data loss or connected trial. UNAVAILABLE: network/provider/content proof missing; icon/count-only is insufficient | NOT RUN |
| 8.6-E2E-002 / 2 / P0 | E8-R09 | A1–A6: actual spoken traversal/utterances, visible 130% controls, reduced motion and every measured target ≥48dp width AND height | FAIL: wrong/missing speech with healthy observer, clipping or undersized target. UNAVAILABLE: speech/geometry observation or safe recovery trigger absent | NOT RUN |
| 8.6-E2E-003 / 3 / P1 | E8-R06,R09 | T1–T9: exact values retained, save reachable, exit choices correct; every carryover disposition linked individually | FAIL: lost input/wrong persistence/navigation. UNAVAILABLE: relevant transition or required native carryover unobserved | NOT RUN |
| 8.6-E2E-004 / 4 / P0 | E8-R09,R11 | G1–G3: exact frozen inputs, authoritative case census, independent disposition and verified every-exit destruction | FAIL: blocker bypass, wrong target, permission expansion or failed cleanup. UNAVAILABLE: provenance/cleanup proof missing; rollout remains held | NOT RUN |

Risk shorthand R09 etc in lists means E8-R09. E2E is necessary for OS speech,
native hit bounds, keyboard, offline networking and local SAF composition.
COMP/real-store tests remain antecedent evidence only: no rerun or new scaffold
authorized. Layer1 is inherited Epic8 risk/coverage strategy; layer2 is this
atomic story delta, avoiding duplicate epic compilation.

## Review bundle and order

- [Fixtures and offline O1–O6](story-8-6-offline-oracles.md).
- [Spoken/geometry A1–A6](story-8-6-accessibility-oracles.md).
- [Transitions T1–T9](story-8-6-transitions.md).
- [Native carryover reconciliation](story-8-6-native-carryovers.md).
- [One draft HOST request, G1–G3](story-8-6-host-request.md).

Freeze source/artifact hashes, fixture bytes/expected deltas, settings, native
observer/capped runner, exact private identity, command units, cleanup and all
linked documents together. Parent records independent sufficiency ruling and
bundle hashes separately; any change invalidates affected review, never silently
weakens an oracle. No HOST app execution before that ruling and explicit dispatch.
Do not mark a plan freeze as an executed RED scaffold.

Use one bounded HOST batch: prerequisites → O/A/T observations interleaved →
cleanup → private results. Estimate 2–4h P0 and 1–2h P1, 3–6h total planning
range. No nightly/Actions/browser lane; Actions pause persists.
**HOST refinement within existing user scope**: SESSION STOP only for safety,
identity/scope, ownership or
cleanup failure. Product findings hold acceptance/rollout; continue independent
valid AC paths. Missing prerequisites block dependent observations only. The HOST
request bounds observer recovery and justified reproduction; keep every original
and subsequent result distinct. No fixes, pass conversion or broader exploration.
This interpretation grants no new authority, waiver, scope or gate. Historical
private logs retain their provenance; this corrected attribution governs summaries.

NFR1 privacy/offline→O/G; NFR2 continuity/cleanup→O/T/G; NFR3 exact candidate
and truthful native/performance boundaries→G; NFR5 trace/review→all four rows.
Native accessibility contract: 130% type, reduced motion, actual TalkBack speech,
≥48×48dp Android controls. Existing contrast/color token evidence remains
antecedent, not a fresh contrast measurement. First display stays distinct from
interactive readiness; performance equivalence UNKNOWN, startup interactive
UNMEASURED, RQ-4.1 OPEN. No ARM/iOS/provider-wide durability/Play/release claim.

## Verification, DOX and route

Static doc checks only: exact AC equality, unique IDs, links, file sizes <8192B,
unchanged epic strategy/progress, scoped diff, hygiene and whitespace. No tests.
Root AGENTS.md owns existing artifact paths; no intervening child applies.
Root/index unchanged: applying existing contracts to one story introduces no
new durable rule, ownership or boundary. Private target/path values stay private.
Exactly one installed skill: bmad-testarch-test-design. Resolved workflow defaults
have no hooks/facts; explicit dispatch adapts output/run key to story-8-6 and
sequential nondelegating execution. English/mobile config; no browser probing.
Codex primary-high, requested/configured gpt-6.1-sol/high; observed effort,
usage, turns and wall time null. Parent owns lifecycle and formal acceptance.
