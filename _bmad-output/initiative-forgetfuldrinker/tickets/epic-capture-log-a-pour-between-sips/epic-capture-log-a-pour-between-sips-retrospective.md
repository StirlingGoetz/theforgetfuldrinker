---
epic: epic-capture-log-a-pour-between-sips
---

# Epic 3 Retrospective — Capture: "Log a Pour Between Sips"

**Date:** 2026-09-07 · **Facilitator:** Amelia (Developer) · **Participants:** Stirling (Project Lead), Alice (Product Owner), Winston (Architect), Murat (TEA), Charlie (Senior Dev), Dana (QA), Elena (Junior Dev)
**Epic status:** done — 9/9 stories (3.1–3.9) · **Retro requiredness:** optional → completed

---

## Epic Summary

Epic 3 delivered the capture engine (PRD §4.1, FR-1…FR-12, FR-18): instant log-flow shell with type cascade and the OTA-safe `entries` table (3.1), bundled distillery picker with own-records pinned (3.2), expression autocomplete from own catalog (3.3), adaptive origin with frozen SR copy (3.4), closed flavor lexicon (3.5), unset-by-default bipolar sliders (3.6), pure derived naming (3.7), byte-for-byte draft continuity and honest discard (3.8), and verdict-as-save with transactional write-failure handling (3.9).

**Delivery metrics**

- Completion: 9/9 stories (100%), 2026-09-01 → 2026-09-07
- Test surface grew monotonically: unit 304 → 395 (mobile node 317/317 at close); render 126 → 31 suites / 297 tests; integration 12 gates/42 arms → 57 PASS records
- Zero do-not-merge rulings after Story 3.1; every remediation closed inside the 10-wave bound
- Production incidents: none (never deployed; publish gate intentionally closed)
- Party-review binding kept: chip-group, bipolar-slider, and verdict-selector shipped with full mode matrices at first build — Epic 4 inherits no refactor tax

## What Went Well

1. **Lesson propagation worked to zero.** CR-3.2-01's "every file under `app/` becomes a route" was consumed verbatim by 3.3, 3.4, and 3.6; the F-7-5/F-7-9 renderless-seam contract rides as retained pins in three successor stories. No foundational defect class repeated downstream.
2. **Cross-story contract reasoning caught real production defects.** 3.9's OB-8 unset-type decision was resolved by citing 3.7's defensive naming contract (a stored `""` is a read-time crash class → sanctioned `other` id); 3.9's proving arm exposed a genuine seam defect (`suppressForSave()` sharing 3.8's session flag silently defused `discardDraft()` → DELETE must always deliver).
3. **Spec conflicts resolved by hierarchy, never invention.** Starter-8-vs-ten (FR-6 won, 3.5), hollow-thumb-vs-DS-mode-matrix (AD-8 won, 3.6), domain-owned-vs-caller-owned copy (localization boundary won, 3.7). No scope was smuggled anywhere.
4. **Constraint quality is compounding.** Copy gate, wrapper vacuity rules ("zero-work green is RED"), replace-not-extend scaffolds, byte-exact frozen copy, and append-only records are now reflexes rather than review findings.

## Challenges & Growth Areas

1. **Accessibility timing was the dominant review theme in 6 of 9 stories** (3.1 read-mode semantics, 3.2 states, 3.3 reset/appearance announcements, 3.4 additive re-key, 3.5 committed-transition handoff, 3.9 OB-2/OB-3). Functionality, not a11y timing, was never the wave-driver — yet each story re-discovered it.
2. **The environment, not feature code, is now the bottleneck.** 3.6 absorbed an AVD-wipe + Metro-routing repair; 3.5's release judging was blocked by GitHub API 403s; 3.9 needed probe-bisection of a 2.2-era virtual-mock defect plus a VERBOSE escalation. Every story carried an external infra event.
3. **A committed-but-never-executed RED scaffold was mistaken for proven** (3.9: four harness defects — reference error, wrong destructure, raw-vs-parsed comparison, exactOptionalPropertyTypes — surfaced only when witnesses flipped).
4. **Record hygiene regressed at the tail:** story files 3.8/3.9 were left at `in-progress`/`review` after merge while sprint-status recorded `done` — exactly the defect class Epic 1 action #1 was meant to kill. Corrected with this retro.
5. **Story 3.1's cost was deliberately instructive, not typical:** ~16 review-refinement rounds (10 loop bounces + 6 consolidated waves; founder raised the loop bound mid-flight), versus one or two consolidated waves for each of 3.2–3.9.

## Key Insights & Learnings

- Review cost correlates with **spec-boundary ambiguity** (copy ownership, localization, announcement timing), not code size — 3.7 (smallest pure-function story) took the most waves of the back half.
- Remediation stays surgical when packets are frozen-HEAD consolidated: no story churned production code after its clean step-7 review.
- Evidence accounting discipline (baseline vs. working vs. accepted-candidate receipts) never allowed an exit-zero or wrong-commit run to count as proof.
- Executor/model churn (Codex → GLM-5.3-Flash) did not degrade record shape — the loop's record contract outweighs agent identity.
- Honest naming of external blockers (xmldom GHSA-6gmq-8vp8-gcm6, GitHub outages, Maestro bridge precondition) kept every red attributable and none silently absorbed.

## Epic 2 Follow-Through

- **E2-A1** (ARM cold-start qualification): ❌ not addressed — blocked on Stirling host window; rides forward as E3-A1. Every Epic 3 story honored pending/no-claim verbatim.
- **E2-A2** (platform-recovery handshake): ✅ **done** (ruled at this retro) — CI green at every merge since Story 3.5 (all checks success at the 3.5/3.7/3.8/3.9 heads; only the externally-attributed xmldom red at 3.2–3.4). The C-5 standing-red never rode again after 2.5. Sprint-status updated.
- **E2-A3** (image-size halves clock): open by design — fires 2026-09-12 (five days out). Unmodified.
- **E2-A4** (three-arm calm-fleet re-run): ⏳ partial — adb/integration arms ran green repeatedly, but the named attempted=3/failed=0 capture isn't on record. Unmodified.
- All four Epic 3 preparation tasks from the Epic 2 retro (chip-group 5-mode matrix pre-audit; taxonomy-artifact ATDD pins; OTA-safe `entries` migration; environment-facts refresh): ✅ discharged.

## Epic 4 Preview — "Recall & Correction"

Epic 4 (4.1–4.8, FR-13…FR-28) builds directly on Epic 3's deliveries: activity-ordered catalog at 60 fps/500+ entries, live local search, verdict filter, query-state continuity, fresh-read detail, and full in-place edit with touched-fields-only saves. **No epic update required** — Epic 3's execution confirmed Epic 4's premises (entries table live, mode matrices complete, save/draft seams proven, naming contract read-time-only). ADV-3's display-mode a11y deferral already lands inside 4.2/4.3 scope, and 4.1 inherits the explicit "no blank-type special case" contract from OB-8.

## Action Items (committed this retro)

| # | Action | Owner | Done-when |
|---|---|---|---|
| E3-A1 | (Carries E2-A1) ARM cold-start qualification: representative ARM result < 2,000 ms replaces both diagnostic rows; publish gate stays fail-closed until then | Stirling (host), Amelia (harness) | Release-qualified capture lands; both evidence rows updated in one change |
| E3-A2 | Restore the Maestro ADB bridge precondition (`Pixel_9_Pro_XL_015` at `emulator-5554`), then run the consolidated device pass in one session: E3-R8 capture budget (< 60 s), J6 device-kill/relaunch draft arm, B01 device-budget arm | Stirling (host), Amelia | All three arms machine-executed with rc + output-path receipts; **critical path before 4.1 kickoff** |
| E3-A3 | Consolidated native assistive-technology pass (debug APK) over the full Epic 3 announcement inventory; discharges 3.2's F-H remainder | Stirling (host), Murat (inventory) | VoiceOver/TalkBack matrix executed on-device, results recorded per announcement |
| E3-A4 | xmldom advisory (GHSA-6gmq-8vp8-gcm6): founder disposition at the seven-day hold expiry; image-size clock continues under E2-A3 to 2026-09-12 | Stirling (decision), Alex | Named disposition (patch/hold/document) on the security ledger |
| E3-A5 | Codify scaffold-executability: a committed ATDD RED scaffold counts as a freeze receipt only after at least one execution (wrapper or probe) | Murat | Convention written into the loop manual; first Epic 4 scaffold demonstrates it |
| E3-A6 | Epic 4 ATDD test-design enumerates the full SR-announcement matrix per story up front (closes the recurring a11y-timing wave theme) | Murat, with Sally | 4.1's test-design document contains the complete matrix before first red |
| E3-A7 | Fix Story 3.8/3.9 file lifecycle statuses left at `in-progress`/`review` post-merge | Amelia | **done** — corrected with this retro's PR; team agreement prevents recurrence |

## Team Agreement (ratified by Stirling this retro)

- Story-file lifecycle `Status` fields are stamped `done` at merge close and verified against sprint-status at retrospective time. Both corrections (3.8, 3.9) are executed in this retro's PR, and the convention is recorded in the root AGENTS.md.

## Significant Discoveries

**Epic update required: NO.** Nothing from Epic 3's execution changes Epic 4's plan. The pending/no-claim boundary grew (native AT across ~a dozen new announcements, device-kill arms, capture budget, ARM qualification) — it blocks **publish authorization only**, never Epic 4 story work, and is fully owned by E3-A1/A2/A3.

## Readiness Assessment

- **Testing & Quality:** dev lane green and growing (unit 395, render 31/297, integration 57); ⚠️ consolidated device pass (E3-A2) and native-AT pass (E3-A3) remain open.
- **Deployment:** not deployed; publish authorization deliberately fail-closed pending E3-A1. ⚠️ by design.
- **Stakeholder acceptance:** founder-accepted at every story close (two conditioned merges accepted with named obligations honored verbatim).
- **Technical health:** HEALTHY — every obligation named, owned, scheduled; zero silent debt. ⚠️ xmldom disposition due at hold expiry (E3-A4).
- **Unresolved blockers:** Maestro ADB bridge precondition (E3-A2) — critical path before 4.1.

**Verdict:** Epic 3 complete. Clear to proceed to Epic 4 story creation once E3-A2's bridge precondition is restored; publication remains fail-closed on E3-A1.

## Critical Path (before Epic 4.1)

1. **E3-A2** — Maestro bridge restore + consolidated device pass (Stirling host session).
2. **E3-A6** — SR-announcement matrix in 4.1's ATDD test-design, before first red.
3. **E3-A5** — scaffold-executability convention demonstrated on 4.1's first scaffold.

## Next Steps

1. Execute E3-A2 critical-path device pass (Stirling host window).
2. Complete E3-A5 + E3-A6 inside 4.1's ATDD kickoff.
3. Review E3 action items at the next standup point; E3-A1/A3/A4 ride until their dated/named conditions fire.
4. Begin Epic 4 via `create-story` for 4.1 when the critical-path items are in place (epic auto-marks in-progress on first story).
