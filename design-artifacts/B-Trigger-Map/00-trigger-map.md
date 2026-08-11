# Trigger Map: forgetfuldrinker

> Connect business goals to user psychology — understand why people act, not just what they do.

**Created:** 2026-07-28 · **Completed:** 2026-07-29
**Phase:** 2 — Trigger Mapping
**Agent:** Saga (Analyst)
**Source:** Validated Product Brief + Platform Requirements (`A-Product-Brief/`), synthesized through five workshops with founder confirmation at every step.

---

## The Trigger Map

```mermaid
%%{init: {'theme':'base', 'themeVariables': { 'fontFamily':'Inter, system-ui, sans-serif', 'fontSize':'14px'}}}%%
flowchart LR

    %% Business Goals (Left)
    BG0["<br/>⚡ LOW-FRICTION LOGGING<br/><br/>Lead objective<br/>Entry complete in under 60s<br/>Tap-and-slide, never typed-first<br/>Loggable mid-pour, one-handed<br/><br/>"]
    BG1["<br/>🧠 RECALL THAT WORKS<br/><br/>The reason the product exists<br/>Find entries weeks later<br/>Search by flavor, verdict, name<br/><br/>"]
    BG2["<br/>📊 A MEANINGFUL PALATE VIEW<br/><br/>Derived from ~10 real entries<br/>Matches the user's self-image<br/>Learned from history, not quizzes<br/><br/>"]
    BG3["<br/>📤 SHARE-OUT GETS USED<br/><br/>To friends via OS share sheet<br/>To AI via generated prompt<br/>Both paths exercised<br/><br/>"]
    BG4["<br/>🚀 ORGANIC ADOPTION SIGNAL<br/><br/>Interest beyond founder's circle<br/>Qualitative — no numeric target<br/>Free giveaway, no paywall<br/><br/>"]

    %% Central Platform
    PLATFORM["<br/>🥃 THE FORGETFUL DRINKER<br/><br/>Your palate, remembered<br/><br/>From fading memories of great drams<br/>to a living catalog of your palate —<br/>captured in the moment of the pour<br/>and shared with confidence<br/><br/>"]

    %% Target Groups (Right)
    TG0["<br/>🌱 DREW THE DEVELOPING ENTHUSIAST<br/>PRIMARY TARGET<br/><br/>Tastes widely, vocabulary still forming<br/>Logs at bars and dinners, in the moment<br/>Founder persona — user zero<br/>Values recall over community clout<br/><br/>"]
    TG1["<br/>📚 COLE THE COLLECTOR<br/>SECONDARY TARGET<br/><br/>Dozens of bottles and pours behind him<br/>Memory is the bottleneck, not curiosity<br/>Deep catalog, recall weeks later<br/>Privacy-conscious, bloat-averse<br/><br/>"]
    TG2["<br/>💬 FRIDA THE FRIEND<br/>TERTIARY TARGET<br/><br/>Never installs the app<br/>Meets the product via WhatsApp shares<br/>Needs actionable, legible artifacts<br/>Allergic to install pressure<br/><br/>"]

    %% Driving Forces (Far Right)
    DF0["<br/>🌱 DREW'S DRIVERS<br/><br/>WANTS<br/>✅ Capture a pour in under a minute<br/>✅ Learn his palate from real history<br/>✅ Answer 'what did I love?' and act<br/><br/>FEARS<br/>❌ Friction killing the habit<br/>❌ Feeling ignorant in jargon apps<br/>❌ Blindly re-ordering a disliked pour<br/><br/>"]
    DF1["<br/>📚 COLE'S DRIVERS<br/><br/>WANTS<br/>✅ A usable, searchable tasting record<br/>✅ Recommend and discover confidently<br/>✅ Privacy — his catalog stays his<br/><br/>FEARS<br/>❌ Great drams fading from memory<br/>❌ Re-buying and re-recommending blind<br/>❌ Dead notes nobody re-reads<br/><br/>"]
    DF2["<br/>💬 FRIDA'S DRIVERS<br/><br/>WANTS<br/>✅ Recommendations she can act on<br/>✅ Zero-install legibility<br/>✅ Genuine finds, not growth bait<br/><br/>FEARS<br/>❌ Vague 'you'd love this' messages<br/>❌ Install-or-sign-up pressure<br/>❌ Spam skepticism<br/><br/>"]

    %% Connections
    BG0 --> PLATFORM
    BG1 --> PLATFORM
    BG2 --> PLATFORM
    BG3 --> PLATFORM
    BG4 --> PLATFORM

    PLATFORM --> TG0
    PLATFORM --> TG1
    PLATFORM --> TG2

    TG0 --> DF0
    TG1 --> DF1
    TG2 --> DF2

    %% Styling
    classDef businessGoal fill:#f3f4f6,color:#1f2937,stroke:#d1d5db,stroke-width:2px
    classDef platform fill:#e5e7eb,color:#111827,stroke:#9ca3af,stroke-width:3px
    classDef targetGroup fill:#f9fafb,color:#1f2937,stroke:#d1d5db,stroke-width:2px
    classDef drivingForces fill:#f3f4f6,color:#1f2937,stroke:#d1d5db,stroke-width:2px

    class BG0,BG1,BG2,BG3,BG4 businessGoal
    class PLATFORM platform
    class TG0,TG1,TG2 targetGroup
    class DF0,DF1,DF2 drivingForces
```

---

## Summary

**Vision** *(confirmed as written in the validated brief):*

> The Forgetful Drinker becomes the default memory for brown-liquor palates — the app people reach for at the moment of the pour because it's the fastest way to not forget. It stays free and free of bloat.

**Primary Target:** 🌱 **Drew the Developing Enthusiast** — from *"I liked it, I think… what was it?"* to *"here's what I loved, why, and what to try next."*

**The Flywheel:**

1. ⚡ The pour happens — logging is so fast it actually gets done (BG0)
2. 🧠 The catalog grows — recall makes past finds retrievable weeks later (BG1)
3. 📊 The palate view emerges — ~10 entries in, the app reflects his taste back (BG2)
4. 📤 Finds go out — to friends via WhatsApp, to AI via discovery prompts (BG3)
5. 🚀 Frida receives something actionable — organic interest compounds (BG4)

**Key Transformation:** From fading memories of great drams to a living palate record — captured in the moment, recalled weeks later, shared with confidence.

**Design Focus Statement** *(confirmed in Workshop 4):*

> Design every flow for the moment of the pour: eliminate friction and jargon so Drew actually builds the record; guarantee the privacy and bloat-free discipline both primary personas demand; and make recall and confident sharing the payoff — with Cole's fear of loss shaping the catalog and palate view, and Frida's need for a zero-install, actionable share artifact shaping every share-out.

---

## Detailed Documentation

### 📋 Business Strategy — [01-business-goals.md](./01-business-goals.md)

Vision and the five strategic objectives, kept deliberately qualitative for this passion-project MVP, in confirmed priority order:

1. **Low-friction logging** *(lead)* — under 60 seconds at the moment of the pour
2. **Recall works** — find past entries weeks later by flavor, verdict, or name
3. **Palate view is meaningful** — derived tags match the user's self-image at ~10 entries
4. **Share-out is used** — friend-share *and* share-to-AI paths both exercised
5. **Adoption signal** — organic interest beyond the founder's circle, qualitative

### 👥 Target Users

**[02-drew-the-developing-enthusiast.md](./02-drew-the-developing-enthusiast.md)** — 🌱 Primary target; founder persona. Wants in-the-moment capture, a palate learned from real history, and answers he can act on. Fears friction killing the habit, jargon-driven ignorance, and blind re-ordering.

**[03-cole-the-collector.md](./03-cole-the-collector.md)** — 📚 Secondary target; experienced end. Wants a usable searchable record, confident recommendation/discovery, and privacy. Fears fading memory (his dominant force), blind re-buying, and dead notes.

**[04-frida-the-friend.md](./04-frida-the-friend.md)** — 💬 Tertiary target; never installs the app. Wants actionable, zero-install recommendations. Fears vague shares, install pressure, and spam. Served entirely through share-artifact quality.

### 🎯 Strategic Implications — [06-key-insights.md](./06-key-insights.md)

Ranked driving forces (friction #1, fear of loss #2, jargon exclusion #3, blind re-buying #4, paywall/noise resentment #5, vague shares #6), the strategic implications of the feature-impact scores, and the documented gaps deferred to future research.

### 🧮 Feature Impact — [05-feature-impact-analysis.md](./05-feature-impact-analysis.md)

All 10 v1 features scored against persona driving forces. **Must Have (7):** share-out to friends (11), explicit verdict (9), flavor capture, catalog, palate view, share-to-AI (all 8), no account wall (Primary High). **Consider (3):** backup export/import, zero-telemetry posture, origin pickers. Doubles as the design brief for Phases 3–5.

---

## Documents

| # | Document | Purpose | Status |
|---|----------|---------|--------|
| 01 | [Business Goals](./01-business-goals.md) | Vision, objectives, priorities | Ready (2026-07-29) |
| 02 | [Drew the Developing Enthusiast](./02-drew-the-developing-enthusiast.md) | Primary persona | Ready (2026-07-29) |
| 03 | [Cole the Collector](./03-cole-the-collector.md) | Secondary persona | Ready (2026-07-29) |
| 04 | [Frida the Friend](./04-frida-the-friend.md) | Tertiary persona | Ready (2026-07-29) |
| 05 | [Feature Impact Analysis](./05-feature-impact-analysis.md) | Forces × features scoring | Confirmed (2026-07-29) |
| 06 | [Key Insights](./06-key-insights.md) | Strategic implications & gaps | Ready (2026-07-29) |

---

## How to Read This Map

- **Left to right is causality:** business goals shape the platform; the platform serves target groups; each group is moved by its driving forces.
- **Top to bottom is priority:** BG0 (low-friction logging) leads the objectives; TG0 (Drew) is the primary design target.
- **✅ marks wants** (positive drivers — what pulls the persona toward the product); **❌ marks fears** (negative drivers — what pushes them away from the status quo, and often the stronger force).
- **Matching emojis** link each persona to their drivers: 🌱 Drew, 📚 Cole, 💬 Frida.
- Every Phase 3 scenario and Phase 4 page spec should trace back to a driving force shown here.

---

## For Agents

**Workflow:** `skill:wds-2-trigger-mapping` (complete) · **Next:** `skill:wds-3-scenarios`
**Rule for downstream phases:** every scenario and page spec must cite at least one driving force from this map. If a proposed feature serves no force here, it is scope creep — challenge it.

---

_Created using Whiteport Design Studio (WDS) methodology_
_Trigger Mapping adapted from Effect Mapping by Mijo Balic & Ingrid Domingues (inUse) — simplified (no features layer), enhanced with negative driving forces_
