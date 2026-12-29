---
epic: epic-foundation-a-trustworthy-app-that-opens
---

# Epic 2 Retrospective — Foundation: A Trustworthy App That Opens

- **Date:** 2026-09-01
- **Facilitator:** Amelia (Developer)
- **Format:** Party-mode team retrospective (BMAD bmad-retrospective workflow)
- **Epic status at retro:** all 6 stories `done` and merged (2.3 = PR #158 · 2.4 = PR #225 · 2.5 = PR #265 · 2.6 = PR #279, closed 2026-08-31 under Stirling's conditioned ACCEPT); `epic-2` flips to `done` with this retro's status write
- **Previous retrospective:** epic-1-retro-2026-08-14.md — the 8-action-item accountability baseline, graded below

## Participants

| Agent | Role in Epic 2 |
|---|---|
| Stirling | Project Lead / founder (bounce-bound ruling 3→6, parser-swap ruling, C1/C2 merge conditions, NFR-9 vocabulary ratification, F-V26-2 timing directive, acceptance of all conditioned merges) |
| Amelia (Developer) | Loop driver across 2.1–2.6; facilitator |
| John (Product Manager) | Product/scope stewardship — full acceptance, no scope dropped |
| Winston (Architect) | Spine steward; correct-course adjudicator (zod narrowing proven in practice) |
| Murat (Master Test Architect) | TEA gatekeeper; no-false-green conventions exercised every story |
| Alex (DevOps) | E2E-economics DR governance; CI platform-outage attribution and tracking |
| Paige (Tech Writer) | Docs layer; naming of the budget-gate proven-but-unproven distinction |

## Epic Summary & Metrics

| Dimension | Evidence |
|---|---|
| Delivery | 6/6 stories done (100%), all merged to main |
| Review findings | ~110 across 3-layer adversarial reviews (2.1=31 · 2.2=32 · 2.3=7+successors · 2.4=9 · 2.5=~12 · 2.6=6+party) — all remediated zero-tolerance; bounces: 2.3=6, 2.4=2, 2.5=5, 2.6=3; do-not-merge rulings: **0** |
| Traceability | 2.1 PASS · 2.2 PASS · 2.3 CONCERNS-with-named-precondition · 2.4 CONCERNS-with-named-obligations (33/33) · 2.5 PASS-based · 2.6 CONCERNS-with-named-preconditions |
| Close batteries | unit up to 199/199 mobile · render 109/109 · node 21/21 · build/typecheck/lint 6/6+7/7 forced 0-cached; exactly two standing named reds, both by design (budget gate UNPROVEN pending first sub-budget pair; its harness derivative); C-5 platform outage standing on main |
| Incidents | 0 production (pre-release); 2 real app defects caught pre-merge by host-device proof work (status-bar tap occlusion; deep-link cold-start stomp) and fixed |
| External | GitHub Actions outage 2026-08-20 (2.4 close); main CI platform-red since 2026-08-25 (C-5) — attribution externally proven (empty steps[], sub-5s deaths, BlobNotFound; Dependabot positive control), founder-visible, never absorbed |
| Founder rulings | Bounce bound 3→6 (`79d280f`) · "Fix — parser swap" (2.3) · C1/C2 merge conditions (2.4) · NFR-9 vocabulary seven→EIGHT codes ratified shape A (2.5) · timing re-anchor directive `7d25e7c` (2.6) |

## Successes & Strengths

1. **Honest-evidence culture held under pressure.** Two standing reds named and left standing rather than greenwashed; checkbox-reality precedent kept (Task 6 of 2.6 closed with CI-green half unobtainable, never claimed); F1/F3/C-5 environmental reds carried byte-parity-proven, never absorbed.
2. **Zero-tolerance remediation scaled.** ~110/110 findings closed across increasingly complex stories; bounces peaked at 6 and still converged — bound amended once by ruling, never silently stretched.
3. **The parser swap — the epic's signature breakthrough.** Regex confinement over code proved a sibling-class generator (2.3's four-round regress chain); the AST-walker replacement reached the fixed point: "whack-a-mole terminated, fixed point reached at the parser layer."
4. **Managed correct-course worked twice, as designed.** Zod narrowing (Epic-1 action #2) enabled 2.5 with zero purity regressions; NFR-9's founder gate fired correctly — the eighth error code (ERR_TAXONOMY_LOAD_FAILED) arrived via ratification, not drift.
5. **Founder-in-the-loop rulings were decisive and fast.** C1/C2 conditions, the timing re-anchor, and the vocabulary ratification each unblocked a close that would otherwise have stalled.
6. **Real defects found by proof work, not by luck.** R-001 device work surfaced two genuine app bugs (inset occlusion, deep-link stomp) — evidence-forcing device lanes paying for themselves.

## Challenges & Growth Areas

1. **Text/regex enforcement always births evasion classes** (2.2 gate channels · 2.3 §A arm · 2.4 extractor · 2.6 needle) — parser/AST-level enforcement with anti-loosening needle-form pins is the house rule going forward.
2. **Vacuous/misdirected arms pass over broken machinery** (2.2 TR-1 tautology · 2.5 B1–B4 neutralization · 2.6 G4) — self-discrimination probes ("neutralized ⇒ red by its own named control") now standard; corroboration claims must be *executed*, not asserted (the M4/M5 disproof precedent).
3. **Placeholder-era config shape diverges silently** (rewriteRelativeImportExtensions latent from 2.1 to 2.5's F-V25-1; gate default roots) — latent-shape audits needed when a story first exposes a public surface.
4. **Fail-fast aggregates mask later-lane reds** (2.5 turbo-pipeline, 2.6 close chain) — uncapped check-all aggregates with in-band verdict authority adopted at close.
5. **Model/engine output-limit deaths are a reality of long loops** (2.3 ×3 · 2.4 ×5 · 2.5 · 2.6 ×4) — completion-pass-from-artifact-state plus early commit/push of durable state is the validated recovery pattern.
6. **Platform outages are a standing cost, not an event.** C-5 red since 2026-08-25 with definitive attribution; REST per-job verification at every close is now the operating posture.
7. **Fleet stability** (ANR storms, AVD wedges, adb push 36–47 s vs 30 s timeouts, port-forwarder ownership) repeatedly consumed close windows — the host-emulator bridge remains the epic's least reliable dependency.

## Key Insights & Learnings

- Enforcement arms belong at the parse layer; text-layer arms are adversarially fertile.
- "Every async failure must surface" — silent-failure channels (void-discarded promises, swallowed buffer clears) were the deepest defect class (2.3 F-7-3, 2.6 F-TR-1); fail-closed guards on instrumentation itself.
- Record claims must end true at close — append-only corrections with prior lines left as history (F-6b-r2 precedent).
- Corroboration-by-simultaneous-trip claims were empirically false when executed (M5) — proof beats plausibility.
- Party-mode dissent materially changed rulings (Murat D1 → 2.4 condition C1) — dissent capture is not ceremony.
- E2E-economics DR held: 2/2 dispatch cap in 2.6; stop-and-escalate on zero-step failure signature.

## Previous Retrospective Follow-Through (Epic 1 audit)

| # | Epic 1 commitment | Verdict |
|---|---|---|
| 1 | Story-record hygiene + loop §3 record-shape self-check | ✅ Done — self-check passed at every Epic 2 close (2.6: "one/one; checkbox reality") |
| 2 | Zod-in-validation narrowing DR, founder-signed pre-import | ✅ Done — ratified 2026-08-15; enabled 2.5 with zero purity regressions |
| 3 | No-false-green conventions in loop manual | ✅ Done — exercised in all 6 stories; standing reds named, never buried |
| 4 | Probe-hygiene convention (ci-probe/ prefix contract) | ✅ Done — recorded 2026-08-14; no repeat of the PR #24 pollution class |
| 5 | Founder UI-verification host checklist | ✅ Done — executed ~14:21Z 2026-08-15 (Dependabot + security updates enabled) |
| 6 | Supply-chain hygiene clock | ⏳ Open-by-design — 2026-08-07 batch + all decay prunes fired on schedule (final decay `a7c124b`, terminal-empty guard `5618a9e`); remaining: image-size halves REMOVE 2026-09-12, LICENSE at go-public |
| 7 | Actions-minutes governance + E2E economics DR | ✅ Done — landed in docs/ci-cd.md; governed 2.4–2.6; D-26-6 cap held |
| 8 | Legacy clutter disposition | ✅ Done — ruled and executed 2026-08-15 |

**Continuity verdict: 7/8 closed, 1 open-by-design (clock item, on schedule, not debt).**

## Next Epic Preview

**Epic 3: Capture** (9 stories) — completes FR-1 (log flow = first-open destination) and FR-18 (＋ draft-resume). Dependencies on Epic 2: chip-group ships full 5-mode matrix at first build (2.1 DS contract, binding party-review note) · `entries` table on 2.3's store machinery · 2.5's three taxonomy artifacts (first draw on bundled data) · 2.4's routes and launch routing · 2.2's Quiet Error path.

## Significant Discoveries / Epic Update Assessment

**Epic update required: NO.** Epic 2's execution confirmed Epic 3's premises: store machinery green and OTA-survival-proven, taxonomy shipped with closedness pins, routes live, error path exercised. Carried obligations (below) ride as named conditions, not plan changes. The 5,191 ms x86_64 capture is retained as diagnostic development evidence with no compliance claim; representative ARM qualification remains scheduled (item E2-A1) and blocks publishing, not subsequent stories.

## Action Items

| # | Action | Owner | Done-when |
|---|---|---|---|
| E2-A1 | Release-only cold-start qualification: approve a physical/hosted-physical target, capture below 2,000 ms on it, preserve the diagnostic record in the history ledger, and update BOTH current rows with release-qualified evidence in one change (F-V26-2 path (b), D-26-1) | Stirling (host), Amelia (harness) | `check-cold-start-budget.sh --release` passes and names the approved ARM target, timing, device model, and build; development evidence remains non-blocking until then |
| E2-A2 | Platform-recovery handshake: when GitHub Actions recovers, re-verify main CI and the PR-gates job with the named pending development-evidence result; retire the C-5 standing-red record | Alex (dev), Stirling (owner) | Main green post-recovery; C-5 record closed; release qualification remains independently enforced |
| E2-A3 | (Clock, Epic-1 #6 continuation) image-size allowlist halves REMOVE 2026-09-12; LICENSE choice at go-public | Amelia (decision: Stirling) | Each entry closed at its dated gate |
| E2-A4 | Obtained full three-arm recipe green re-run under calm fleet conditions (standing red 2.4 lineage; 2.6 condition (4)) | Amelia | attempted=3 failed=0 captured in a calm-fleet window |

## Preparation Tasks (Epic 3)

- [ ] Chip-family mode-matrix pre-audit: confirm 2.1's chip-group contract path supports the full 5-mode matrix build in 3.1 — party-review note is binding; first use must not shrink to capture-mode-only — Owner: Sally/Amelia
- [ ] ATDD scaffolds cite 2.5's taxonomy artifacts + closedness contracts (CP-1..CP-3) from the first red test — Owner: Murat
- [ ] `entries`-table migration authored strictly on 2.3 machinery (OTA-safe, execSql mid-step quirk documented) — Owner: Amelia
- [ ] Environment facts kickoff section (Epic-1 team agreement) refreshed for Epic 3's first mobile UI stories — Owner: Amelia

## Critical Path

1. **E2-A1 ARM release qualification** — gates publishing on Stirling host-window + representative hardware; Epic 3 proceeds against the complete diagnostic pair, and any cold-start-affecting work re-records both evidence rows.
2. **Epic 3.1 ATDD kickoff** — chip-group full-matrix contract check before first red.
3. **Epic-3 carried conditions honored verbatim:** C-3 (E5 derivation-ignore forward pin — Epic 5), C-4 (CP-4 close-or-accept at first taxonomy bump), F-PARTY-3 D1 mount-asymmetry watch item, AC1-native doorway arms deferred to 4.5/4.6, L3 native-live lane (store at-rest bytes) — continue-on-error in mobile-e2e.yml until environment unblocks.

## Team Agreements

- Enforcement arms go parser-first; text-layer arms out of band must be justified at ATDD.
- Corroboration claims must be executed, not asserted (M4/M5 precedent).
- Fail-fast wrappers may not be the terminal evidence at close — uncapped aggregates only.
- Silent-failure channels fail closed at the instrumentation layer (clear_ok precedent).
- Early commit/push of durable state; completion-pass-from-artifact-state after any spawn death.

## Readiness Assessment

| Area | Verdict |
|---|---|
| Testing & Quality | Development gate green with explicit pending/no-compliance-claim evidence; release gate fail-closed pending representative ARM; C-5 external |
| Production incidents | NONE |
| Stakeholder acceptance | FOUNDER-ACCEPTED — conditioned merges ruled and accepted at every story close; NFR-9 extension ratified |
| Technical health | HEALTHY — obligations named, owned, and scheduled; zero silent debt |
| Unresolved blockers | None blocking Epic 3 — the budget-pair capture is the highest-value scheduled follow-through |

**Verdict: Epic 2 complete.** Retrospective done; `epic-2` flips to `done` with this record's status write.

## Next Steps

1. Execute action items E2-A1..E2-A4 (owners as tabled; E2-A1 is the flagship follow-through).
2. Review these action items at next standup; the Epic 3 retrospective grades their closure.
3. Begin Epic 3 (`create-story` for 3.1) — preparation list above first.

---

*Method note: this retrospective is structured self-review from the Epic 2 story records, review artifacts, merge packets, traceability gates, and repo/GitHub state verified in-session at 2026-09-01. All agent positions are recorded from the artifacts cited, not invented. — Amelia*
