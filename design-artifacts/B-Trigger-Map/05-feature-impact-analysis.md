# Feature Impact Analysis: forgetfuldrinker

**Created:** 2026-07-29
**Phase:** 2 — Trigger Mapping, Workshop 5
**Agent:** Saga (Analyst)
**Status:** Confirmed by founder (2026-07-29)

## Scoring

**Primary Persona (⭐ Drew):** High = 5 pts | Medium = 3 pts | Low = 1 pt
**Other Personas (Cole, Frida):** High = 3 pts | Medium = 1 pt | Low = 0 pts

**Max Possible Score:** 11 (with 3 personas)
**Must Have Threshold:** 8+ or Primary High (5)

> **Reading this table:** scores measure *impact on confirmed driving forces*, not build order. Tap-and-slide capture is the entry point for everything — without it no other score is achievable. Read this as "where design excellence pays off most," not "what to build first." All 10 features are already v1 scope per the Product Brief; tiers below guide design attention, not scope cuts.

---

## Prioritized Features

| Rank | Feature | Drew ⭐ | Cole | Frida | Score | Decision |
| ---- | ------- | ------ | ---- | ----- | ----- | -------- |
| 1 | Native share-out to friends | HIGH (5) | HIGH (3) | HIGH (3) | **11** | Must Have |
| 2 | Explicit per-entry verdict | HIGH (5) | HIGH (3) | MED (1) | **9** | Must Have |
| 3 | Tap-and-slide flavor capture | HIGH (5) | HIGH (3) | LOW (0) | **8** | Must Have |
| 3 | Searchable personal catalog | HIGH (5) | HIGH (3) | LOW (0) | **8** | Must Have |
| 3 | Derived "your palate" view | HIGH (5) | HIGH (3) | LOW (0) | **8** | Must Have |
| 3 | Share-to-AI discovery prompt | HIGH (5) | HIGH (3) | LOW (0) | **8** | Must Have |
| 7 | No account wall, instant first use | HIGH (5) | MED (1) | LOW (0) | **6** | Must Have (Primary High) |
| 8 | Backup export/import | MED (3) | HIGH (3) | LOW (0) | **6** | Consider |
| 8 | Zero-telemetry privacy posture | MED (3) | HIGH (3) | LOW (0) | **6** | Consider |
| 10 | Flavor-predictive origin pickers | MED (3) | MED (1) | MED (1) | **5** | Consider |

---

## Decisions

**Must Have MVP (Primary High OR Top Tier Score):**

- Native share-out to friends (11)
- Explicit per-entry verdict (9)
- Tap-and-slide flavor capture (8)
- Searchable personal catalog (8)
- Derived "your palate" view (8)
- Share-to-AI discovery prompt (8)
- No account wall, instant first use (6 — Primary High)

**Consider for MVP:**

- Backup export/import (6)
- Zero-telemetry privacy posture (6)
- Flavor-predictive origin pickers (5)

**Defer (Nice-to-Have or Low Strategic Value):**

- None — every assessed feature is confirmed v1 scope. "Consider" features remain in v1 per the Product Brief; the tier signals they need competence, not excellence.

---

## Feature Details & Rationale

### 1. Native share-out to friends — 11 (Must Have)

The only feature scoring High on all three personas. For **Drew** it fulfills the explicit want to share a find the moment it happens. For **Cole** it converts his catalog into confident recommendations. For **Frida** it is her *entire* product experience — an actionable, zero-install share artifact is the difference between a recommendation she can use and a message she ignores. Rides the OS Share sheet: full reach, zero social infrastructure, zero violation of the no-social-graph guardrail.

### 2. Explicit per-entry verdict — 9 (Must Have)

The smallest feature with the broadest driver coverage. One field kills **Drew's** fear of blind re-ordering, **Cole's** fear of blind re-recommending, powers recall-by-verdict, and gives **Frida** a credibility signal inside the shared artifact. Cheap to build, expensive to omit.

### 3. Tap-and-slide flavor capture — 8 (Must Have)

Directly answers the #1 ranked driver (friction kills the habit) and #3 (jargon exclusion): visual tags and sliders, never typed-first, completable in under 60 seconds one-handed in a dark bar. For **Cole** it is the anti-"dead notes" mechanism — structured capture he'll actually re-read. The entry point for the entire product loop.

### 3. Searchable personal catalog — 8 (Must Have)

The recall surface. Answers driver #2 (fear of loss): weeks later, find the entry by name, flavor, or verdict. For **Cole**, whose history is deep, search/filter is what makes the catalog a *usable personal record* rather than a pile.

### 3. Derived "your palate" view — 8 (Must Have)

**Drew's** learning engine: his favored tags emerge from ~10 real tastings, letting him say *why* he liked something — directly defusing the jargon-exclusion fear. For **Cole** it delivers the "shape of a palate" that notes apps never gave him. Must feel true to the user's subjective palate (brief success criterion #3).

### 3. Share-to-AI discovery prompt — 8 (Must Have)

Turns the catalog into a discovery engine with no backend, no ML, no API: the app generates the prompt, the user's own AI assistant does the rest. Serves both primaries' "find something similar" want. The brief insists this path be exercised independently of friend-share — design must make it a first-class share target, not an afterthought.

### 7. No account wall, instant first use — 6 (Must Have, Primary High)

A stance rather than a screen, but it scores Primary High because it *is* the friction driver applied to first contact: first open → usable. Any sign-up or onboarding gate would contradict the lead objective before the product can demonstrate value.

### 8. Backup export/import — 6 (Consider)

For **Cole**, fear of loss extends to the record itself — the SQLCipher key lives only in SecureStore, so export is the user's only safety net (Platform Requirements §11). Competence required: it must exist and be discoverable. It does not need to be delightful.

### 8. Zero-telemetry privacy posture — 6 (Consider)

**Cole's** explicit reason to trust the app; for **Drew**, adjacent to his paywall/noise resentment. Its design impact is mostly *absence* — no consent dialogs, no tracking prompts — plus the store-listing claim ("collects no data") as a checkable differentiator against Distiller et al.

### 10. Flavor-predictive origin pickers — 5 (Consider)

Supports rather than carries the drivers: pick-don't-type eases **Drew's** jargon burden, region/style/country structure sharpens **Cole's** recall, and origin detail makes **Frida's** shared artifact actionable. The taxonomy research is done (brief addendum); design effort is competent pickers, not invention.

---

## Strategic Implications

1. **The 8-point cluster is the product.** Capture → catalog → palate view → share (friend + AI) is one loop, not five features. Phase 3 scenarios should treat it as a single connected journey with the moment of the pour at its center.
2. **Share-out is a first-class design surface, not an export button.** It tops the matrix because it serves all three personas at once. The shared artifact (what Frida sees in WhatsApp) deserves the same design rigor as any in-app screen.
3. **The verdict field punches far above its weight.** Cheap, universal, load-bearing for three drivers. It should be mandatory and effortless in the log flow — never an optional extra.
4. **"Consider" features are guardrails, not afterthoughts.** Backup, zero telemetry, and no account wall don't need design brilliance, but violating any of them (hidden backup, a consent banner, a sign-up gate) would damage the trust drivers the Must-Haves depend on.
5. **Frida is served entirely through output quality.** No flows, no onboarding, no app — her whole experience is the share artifact and the discovery prompt text. If those are legible and actionable, priority 3 is fully served for free.

## Questions for the Designer (Phase 3/4 input)

1. How does the log flow surface the verdict without adding a step to the <60s budget? (Suggestion to explore: verdict as the closing gesture, not a field.)
2. What does the shared artifact look like as plain text in WhatsApp — what survives when there is no app chrome, no images, no formatting guarantees?
3. Where does the share-to-AI prompt live in the share flow so it is discovered and exercised, not just present?
4. How does the palate view behave *before* ~10 entries, when derivation isn't yet meaningful — empty state, teaser, or hidden?
5. How is backup export made discoverable without nagging — given zero telemetry means no behavioral triggers to time a prompt?

---

## Related Documents

- **[00-trigger-map.md](./00-trigger-map.md)** — Visual overview and navigation
- **[01-business-goals.md](./01-business-goals.md)** — Objectives and success criteria
- **[02-drew-the-developing-enthusiast.md](./02-drew-the-developing-enthusiast.md)** — Primary persona
- **[03-cole-the-collector.md](./03-cole-the-collector.md)** — Secondary persona
- **[04-frida-the-friend.md](./04-frida-the-friend.md)** — Tertiary persona
- **[06-key-insights.md](./06-key-insights.md)** — Strategic implications

---

_Generated with Whiteport Design Studio framework_
_Strategic input for Phase 3: UX Scenarios, Phase 4: UX Design, and Phase 5: Development_

_Back to [Trigger Map](./00-trigger-map.md)_
