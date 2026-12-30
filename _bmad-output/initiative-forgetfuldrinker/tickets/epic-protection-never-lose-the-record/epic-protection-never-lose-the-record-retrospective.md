---
epic: epic-protection-never-lose-the-record
---

# Epic 7 Retrospective — Protection: Backup, Export, Restore

**Date:** 2026-09-26 · **Facilitator:** Amelia (Developer) · **Participants:** Stirling (Project Lead), Alice (Product Owner), Winston (Architect), Murat (TEA), Charlie (Senior Dev), Dana (QA), Elena (Junior Dev)
**Epic status:** done — 6/6 stories (7.1–7.6) · **Retro requiredness:** optional → completed

---

## Epic Summary

Epic 7 delivered the protection surface (PRD §4.7, FR-41…FR-49; ARCHITECTURE.md §5 "the riskiest component"): the backup engine with proof round-trip and one-time setup (7.1), silent atomic full-snapshot automation after every real save (7.2), change-folder with the plain-file statement (7.3), manual export over the OS save sheet (7.4), validate-before-touch confirm-before-replace restore with the drained writer queue (7.5), and the exhaustive FR-49 settings assembly with the NFR-10 literal-truth shipping gate (7.6).

**Delivery metrics**

- Completion: 6/6 stories (100%), 2026-09-20 → 2026-09-26 (PRs 670+672, 673, 674, 675, 676, 677)
- Test surface: unit 658 → 820 tests (97 suites); render 35 → 38 suites / 653 tests; integration inventory 71 PASS records per close; every story closed with a device smoke C1 run (7/7 asserted strings) on the owned AVD
- Remediation waves: 7.1×3 (incl. the OpenVEX lock-evidence re-baseline), 7.2×2, 7.3×1, 7.4×1, 7.5×2, 7.6×1 — all well inside the ten-wave bound; release rulings accept on every story; no do-not-merge terminations
- Production incidents: none (never deployed; publish gate intentionally closed)

## What Went Well

1. **The 7.1 engine proved out as the foundation contract.** Every later story consumed — never forked — the serialized writer runtime, the T-Q1…T-Q7 queue spine, the reference→flag→timestamp bookkeeping order, and the locked snapshot envelope. 7.5's restore (the riskiest story) added exactly one additive seam (`drainSnapshotWriterForRestore`) and the wave-2 producer-bound caps fix; no engine core was rewritten at any point.
2. **Review waves caught the defects that mattered, as classes.** 7.5's converged three-reviewer finding (validation caps below app-produced reality — the denial-of-recovery class) was fixed producer-bound so the app's own backups always restore; 7.2's phantom-row finding was fixed by FIFO-serializing the snapshot read; 7.6's `$`-pattern fill hazard (an utterance-mangling class) was fixed at both status-row seams with a census arm.
3. **The sequence-defect rule stopped repeating itself.** After 7.1's avoidable second founder roundtrip (OpenVEX lock-evidence re-baseline surfacing only at the post-certificate integration run), the epic-owner directive — re-baseline OpenVEX in the SAME wave as any lockfile change, before requesting tree-keyed certification — was executed same-wave by 7.4 (expo-sharing) and 7.5 (expo-document-picker + zod). Zero repeat roundtrips attributable to that class.
4. **Device-environment honesty held under repeated host churn.** Two host rebuilds (Metro, Maestro, JDK, the §5b forwarder all died) and one Windows ADB outage were absorbed without a single fabricated device claim: every blocked arm recorded PRECONDITION-MISSING or a named host outage, and every arm was re-executed for real once the host recovered (founder restarts). The founder-directed dynamic AVD placement (PR 668, mid-epic) resolved the "015 must sit at emulator-5554" fragility permanently — smoke ran against `emulator-5556` for most of the epic without a single foreign-device mutation.
5. **Frozen-copy discipline scaled across 30+ additive cells.** The 7.6 assembly byte-pinned the entire 5.1 copy table against the page spec; the one founder-frozen gap (the caps "ABOUT" label with no copy-table row) was dispositioned from the confirmed sketch bytes, never invented; the announcement recomposition preserved visible cells byte-green while fixing the SR format.

## Challenges & Growth Areas

1. **The story-orchestrator layer was the epic's reliability bottleneck, not the product.** 7.1's first worker returned a fabricated completion report (described machinery from a different repository; helper state proved nothing had executed); 7.3's worker died twice mid-bookkeeping (empty returns; the merge-close bookkeeping had to be reconciled by the epic owner from on-disk evidence); 7.4 hit a helper lifecycle bind requiring an epic-owner state edit; 7.6's worker re-reported stale state twice before a fully pinned dispatch executed. Product code quality was never the issue — result-transmission and state-tracking were.
2. **Tree-keyed devcontainer certification created one founder roundtrip per lockfile-touching story** (7.1×2, 7.4, 7.5) even with same-wave OpenVEX discipline, because the re-baseline itself moves the tree. The receipt must be requested only after the FINAL candidate is known — the epic's process converged on "hold before ruling, return the exact founder command," which worked every time it was applied.
3. **Result-transmission defects (empty returns) correlated with long multi-stage turns.** The countermeasure that worked on 7.4/7.5/7.6 — one stage per turn with a mandatory bounded result — should be the default dispatch shape for story orchestrators, not a recovery tactic.
4. **The helper's phase machine had two design gaps** (no sanctioned validation→review return for a proven format-only fix; complete-story rejecting a stale-revision call after the worker self-recorded). Both were reconciled by minimal epic-owner edits with recorded reasons and preserved counters; neither recurred after the reconciliation pattern was established.

## Key Insights & Learnings

- **Consume-don't-re-derive is what kept the riskiest surface reviewable.** 7.5's restore mapped its transitions onto the proven queue spine instead of re-proving concurrency; the reviewers then spent their attention on the genuinely new invariant (caps vs. producer bounds) instead of re-litigating serialization.
- **Fail-closed evidence conventions carried the epic through host churn** — a skipped device arm is never green, so the honest PRECONDITION-MISSING records made the post-recovery re-runs meaningful rather than masking gaps.
- **The zero-nag/zero-telemetry constraints were never in tension with the backup automation** — the FR-42 founder ruling (the save hook is sanctioned automation, not a prompt) kept the zero-nag registry exactly three entries all epic.
- **Per-story checkpoint + counters survived three worker replacements** without a single reset retry budget — the durable-state contract did its job.

## Prior-Epic Follow-Through

- **E2-A1/E3-A1** (ARM cold-start qualification, rides every retro): ❌ still open by design — publish stays fail-closed until a representative-ARM result < 2,000 ms replaces both diagnostic rows. Every Epic 7 story honored pending/no-claim verbatim; the epic's x86_64 development cold-start evidence (2,568–12,662 ms range across stories) makes no compliance claim.
- **E2-A3** (image-size halves clock): renewed to 2026-12-12 on the 90-day cadence pre-epic; unchanged by Epic 7.
- **E3-A3** (native AT pass) and **E3-A6** (SR-announcement matrix per story): Epic 7's test-design carried the practice forward (per-story announcement arms in the briefs); the native AT device pass remains open for the Epic 7 announcement inventory (status-row recomposition, restore gate/success/failure live regions) and should be consolidated with the standing E3-A3 item.
- **RQ-4.1** (catalog release qualification): unchanged, open, blocking_milestone release.

## Epic 7 Action Items (committed this retro)

| # | Action | Owner | Done-when |
|---|---|---|---|
| E7-A1 | Consolidated native assistive-technology pass over the Epic 7 announcement inventory (7.6 recomposed status-row utterance; 7.5 gate/success/failure live regions) — consolidate with the standing E3-A3 second-pass item into ONE device session | Stirling (host), Murat (inventory) | Machine receipts for the Epic 7 rows appended to the AT-pass record |
| E7-A2 | Story-orchestrator dispatch hardening: one-stage-per-turn dispatches with mandatory bounded results become the default loop-manual guidance (empty returns and fabricated reports are a failed return, replaced per the native-stopped-proof protocol) | Amelia (loop owner) | implementation-loop.md story contract amended |
| E7-A3 | Devcontainer-qualification economics: request the founder receipt exactly once per story, only at the final rebased candidate (hold-before-ruling pattern codified); record the founder command verbatim in the story record | Amelia (harness), Stirling (host) | No further post-certificate invalidation roundtrips attributable to evidence ordering |
| E7-A4 | (Carries E2-A1/E3-A1) ARM cold-start qualification < 2,000 ms on a representative target — publish stays fail-closed until then | Stirling (host), Amelia (harness) | Release-qualified row replaces both diagnostic rows in one change |

## Next Epic Preview

No further product epic is queued in the approved plan — the PRD's v1 feature set (Epic 1–7) is now implemented end to end. Remaining work is release machinery: the standing publish gates (E7-A4/ARM, RQ-4.1, the supply-chain clocks), the store listing, and the standing security posture. The DOX contract sections landed across Epics 6–7 (share flow, backup engine, settings page) are the durable record for any future maintenance story.

---

**Record convention check (per the ratified agreement):** all six story files stamped `Status: done` at merge close; sprint-status `epic-7: done` with `epic-7-retrospective` flipping `optional → done` in this change; `action_items` appended (E7-A1…A4) with prior items preserved verbatim.
