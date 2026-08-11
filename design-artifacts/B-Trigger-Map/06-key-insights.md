# Key Insights & Strategic Implications

> How the Trigger Map informs design and development decisions

**Document:** Trigger Map — Key Insights
**Created:** 2026-07-29
**Status:** COMPLETE
*(Numbered 06 to follow the confirmed Feature Impact Analysis at 05.)*

---

## The Flywheel: Effortless Entries Drive Everything

**THE ENGINE (Priority #1):**
- ⚡ Low-friction logging is THE PRIMARY GOAL
- Timeline: launch property — present from the first release
- Drinkers capture pours in under 60 seconds because the app asks almost nothing: no typing, no account, no interruption of the evening
- Every effortless entry creates the raw material that drives ALL other objectives

**The Payoff (Priority #2):**
- Driven BY the accumulating catalog
- 🧠 Recall: weeks later, "what did I love?" has an answer — by flavor, verdict, or name
- 📊 Palate view: ~10 entries in, users see their own taste reflected and learn its language
- Timeline: first weeks of use
- Focus: turning captured pours into a record worth keeping

**The Ripple (Priority #3):**
- Real-world benefits FOR users
- 📤 Shares travel to friends (💬 Frida acts without installing) and to AI assistants (the catalog shapes the next bottle)
- 🚀 Useful shares create awesome new users organically — the only growth channel the product has or wants
- **Key benefit:** palates develop, finds stop leaking away, and nobody pays — with money or with data

---

## Primary Development Focus

1. **Create Awesome Drinkers Who Become Sharers** — 🌱 Drew is the profile: effortless entries → a record he trusts → shares that carry the product outward
2. **Kill Friction at the Moment of the Pour** — move Drew from "I'll log it later" (never happens) to logged-between-sips; this is the #1 ranked driver on the whole map
3. **Build Palate Fluency from Real History** — the derived palate view turns Drew's curiosity into vocabulary and confidence; grounded in SWRI/rum lexicons, never a sign-up quiz
4. **Prove Recall at Depth for Cole** — 📚 Cole validates the record across years and hundreds of entries; his privacy audit ("collects no data") is the entry ticket
5. **Make the Share Artifact Complete for Frida** — 💬 Frida acts only if name, verdict, flavor, and origin all survive into plain chat text with zero install pressure

---

## Critical Success Factors

- **Sub-60-second capture in real conditions**: one-handed, low-light, mid-conversation (the engine in action — Platform Requirements §6 makes this a hard constraint, not an aspiration)
- **The verdict is mandatory and effortless**: like/dislike/rating closes every entry — it powers recall, prevents blind re-buying, and gives shares their credibility
- **Derivation that feels true**: the palate view must earn the user's "yes, that IS me" at ~10 entries (brief success criterion #3 — a wrong palate view is worse than none)
- **Zero-install share artifacts**: the friend-share text and the AI discovery prompt are products in themselves; Frida never sees any other surface
- **Discipline as scope control**: free, no paywall, no social graph, no telemetry, no backend — the refusals are features (Cole's trust, Drew's loyalty, and the store-listing claim all depend on them)

---

## Design Implications

### Content Priorities Based on Triggers:

**The Log Flow Must:**
- Open in one tap from first launch — no account wall, no onboarding gate (Drew's fear #1: friction)
- Offer flavor tags and sliders as the entire input model — nothing typed-first (Drew's fear #2: jargon)
- Close on the verdict gesture — entries end with like/dislike/rating (driver #4: blind re-buying)

**The Catalog Must:**
- Search and filter by name, flavor, and verdict — fully offline, instant at 500+ entries (Cole's want #1: usable record)
- Surface disliked entries as readily as favorites — "never again" is recall too (Drew's fear #3)
- Remain calm: no feeds, no badges, no engagement mechanics (driver #5: paywall/noise resentment)

**The Palate View Must:**
- Derive only from real entries and stay honest before ~10 of them (Drew's want #2: learned, not quizzed)
- Use plain language over taxonomy jargon while teaching the vocabulary gradually
- Feel like recognition, not evaluation — a mirror, not a scorecard

**Share-Out Must:**
- Treat friend-share and share-to-AI as equal first-class targets (brief: both paths must be exercised)
- Produce a self-contained artifact: name, verdict, flavor profile, origin — legible in WhatsApp with no app (Frida's fears #1–2)
- Generate discovery prompts from the actual entry data — specific enough to hunt with (Cole's want #2)

**Trust Surfaces Must:**
- Make backup export discoverable without nagging — zero telemetry means no behavioral triggers to time prompts (Cole's fear #1, applied to the record itself)
- Keep the store listing's "collects no data" claim literally true — it is a checkable differentiator (Cole's want #3)

---

## Emotional Transformation Goals

- **Drew at the bar:** "I logged it between sips — my friends didn't even notice."
- **Drew at the bottle shop:** "I know what I love, and I can prove it — it's all right here."
- **Drew about himself:** "I don't just drink whisky anymore — I know my palate, and it's getting sharper."
- **Cole about his history:** "Thirty years of great drams, and now every single one of them is findable."
- **Frida about a share:** "Sam sent me a bottle tip I could actually buy from — no app, no catch."

---

## Design Focus Statement

**The Forgetful Drinker experience transforms curious drinkers from "I liked it, I think… what was it?" into people who know their own taste — a well-kept cellar of memory, not a pile of dead notes.**

**Primary Design Target:** Drew the Developing Enthusiast (🌱 Primary)

**Must Address (Critical to the Engine):**
1. Friction killing the habit → sub-60s tap-and-slide logging, no account wall, instant first use
2. Feeling ignorant in jargon apps → visual tags and sliders; plain language grounded in real lexicons
3. Blindly re-ordering a disliked pour → mandatory effortless verdict + verdict-filtered recall
4. Capture a pour in under a minute → log flow as home-adjacent primary action, one-handed, dark-mode
5. Learn his palate from real history → derived palate view, honest from ~10 entries

**Should Address (Supporting the Flywheel):**
1. Cole needs recall at depth → fast offline search across hundreds of entries, 60fps
2. Cole needs privacy he can verify → zero telemetry, encrypted local DB, user-controlled backup
3. Frida needs actionable shares → self-contained artifacts; share-to-AI as a first-class target
4. Both primaries resent paywalls/noise → free with no upsell surfaces, no feed, no badge mechanics
5. Everyone needs the record to survive the device → discoverable backup export/import

---

## Development Phases

### **First Deliverable: forgetfuldrinker v1 (MVP)**
Focus on empowering Drew from leaky memory to documented palate, one effortless pour at a time:
- **Log flow** — tags, sliders, origin pickers, verdict; the engine, designed first
- **Catalog** — search/filter by name, flavor, verdict; offline-always
- **Palate view** — derived favored tags; honest empty states before ~10 entries
- **Share-out** — friend-share artifact + AI discovery prompt via OS share sheet
- **Backup** — user-initiated export/import through OS document sheets
- **Trust baseline** — no account, no telemetry, encrypted local storage from day one

### **Future Phases: Post-v1 (Re-entry Triggers per Platform Requirements §9)**
- **Phase 2**: Peat-level / cask-type secondary filters (brief addendum caveat)
- **Phase 3**: Direct Drive/iCloud backup APIs — only if share-sheet export proves clunky
- **Phase 4**: Backend sync + accounts — only if adoption signal justifies it AND the brief is amended
- **Phase 5**: Shared-entry web viewer — only if a web surface gains a defined job

---

## Known Gaps & Future Research

Deferred from the Phase 2 gap analysis (founder-approved as "note for later," none critical):

1. **Single-subject evidence base** — Drew's drivers are lived experience (founder); Cole's and Frida's are inferred. Revisit if organic adoption brings unlike users.
2. **Frida's psychology is the thinnest** — only observable through the share flow. First real-world shares will confirm or correct her profile.
3. **Adoption signal undefined** — deliberately qualitative per the brief; flagged so it isn't mistaken for an oversight later.

---

## Related Documents

- **[00-trigger-map.md](./00-trigger-map.md)** — Visual overview and navigation
- **[01-business-goals.md](./01-business-goals.md)** — Objectives and success criteria
- **[02-drew-the-developing-enthusiast.md](./02-drew-the-developing-enthusiast.md)** — Primary persona
- **[03-cole-the-collector.md](./03-cole-the-collector.md)** — Secondary persona
- **[04-frida-the-friend.md](./04-frida-the-friend.md)** — Tertiary persona
- **[05-feature-impact-analysis.md](./05-feature-impact-analysis.md)** — Feature prioritization

---

_Back to [Trigger Map](./00-trigger-map.md)_
