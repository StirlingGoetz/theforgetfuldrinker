# Extract: Trigger Map (Phase 2) → PRD Bridge

**Source:** `/workspace/design-artifacts/B-Trigger-Map/` (00–06), created 2026-07-28/29, founder-confirmed (Saga, Analyst).
**Product:** The Forgetful Drinker — "Your palate, remembered."

---

## 1. Business Goals BG0–BG5

**Vision (verbatim):**
> The Forgetful Drinker becomes the default memory for brown-liquor palates — the app people reach for at the moment of the pour because it's the fastest way to not forget. It stays free and free of bloat.

Objectives are **deliberately qualitative** (founder decision, 2026-07-29): no numeric thresholds, verifiable in real use and user testing. Priority order is confirmed and binding when trade-offs appear.

### BG0 — ⭐ PRIMARY: Low-Friction Logging (THE ENGINE)
- **Statement:** "A new entry can be completed during or right after a pour — tap-to-select flavor tags, intensity sliders, never typed-first."
- **Metric:** End-to-end entry time in real bar/dinner conditions.
- **Target:** Under 60 seconds, one-handed, low-light.
- **Timeline:** Launch property, from first release.
- **Impact:** Drives ALL other objectives; "Logging speed is the product" (Platform Requirements §6).

### BG1 — Recall That Works
- **Statement:** "Users return weeks later and successfully find a past entry — the great bottle from a trip, the standout bar pour — by flavor, verdict, or name."
- **Metric:** Successful retrieval of a specific past dram weeks after logging.
- **Target:** Recall succeeds without scrolling the full catalog.
- **Timeline:** Emerges once a catalog spans weeks of tastings.

### BG2 — A Meaningful Palate View
- **Statement:** "The derived 'flavor tags you like most' view reflects the user's own sense of their palate — learned from actual history, never from a sign-up quiz."
- **Metric:** User recognition — "yes, that IS what I like."
- **Target:** Subjectively accurate after ~10 entries.
- **Timeline:** Achievable within a user's first month of regular tasting.

### BG3 — Share-Out Gets Used
- **Statement:** "Users send entries to friends (WhatsApp etc.) and to AI assistants via the generated discovery prompt — both paths exercised, not just friend-share."
- **Metric:** Share sheet opened from real entries; share-to-AI prompt used.
- **Target:** Both share paths used in the wild.
- **Timeline:** From first release.

### BG4 — Organic Adoption Signal
- **Statement:** "Interest appears beyond the founder's friend group — the free giveaway finds people it was never pushed to."
- **Metric:** Qualitative — unprompted installs, mentions, requests.
- **Target:** Any genuine organic signal; no numeric threshold at this stage.
- **Timeline:** Post-release, observed not engineered.

*(Numbered BG0–BG4 in the map / Objectives 1–5 in 01-business-goals.md; no BG5 exists. Structure: THE ENGINE (BG0) → THE PAYOFF (BG1–2) → THE RIPPLE (BG3–4).)*

---

## 2. Personas

### 🌱 Drew the Developing Enthusiast — PRIMARY (TG0)
- **Role/context:** Primary target; founder persona, user zero (strongest evidence base). Early thirties; tastes widely (whisky first, rum close), orders the unfamiliar on purpose, logs at bars and dinners in the moment. Enthusiasm outrunning vocabulary — knows what he likes in the glass, loses it within months. Notes apps tried and abandoned; Distiller upsell mid-task felt like betrayal.
- **Goals (wants):** (1) Capture a pour in under a minute — loggable while the glass is in hand, bad light, mid-conversation; (2) Learn his palate from real history — derived, never quizzed, recognizable after ~10 entries; (3) Answer "what did I love?" and act on it — recall by flavor/verdict/name in seconds, then share to friend or AI.
- **Fears:** (1) Friction killing the habit (ranked #1 across the whole map — one slow form and the app dies); (2) Feeling ignorant in jargon apps (every unfamiliar term is a small humiliation); (3) Blindly re-ordering a disliked pour (money-and-pride leak).
- **Emotional drivers / key quotes:** Before: "have I had this? did I like it?"; "an enthusiast with a leaky memory"; resignation — "I like what I like, I just couldn't tell you what that is." After: logging is "a 45-second ritual between sips"; "someone who knows his own taste"; app as "invisible infrastructure." Target emotions: "I logged it between sips — my friends didn't even notice"; "I know what I love, and I can prove it."
- **Business goals served:** All. His habit IS BG0's test environment; his catalog proves BG1; his recognition validates BG2; his friend-shares and AI prompts exercise BG3; friends receiving his shares seed BG4.

### 📚 Cole the Collector — SECONDARY (TG1)
- **Role/context:** Experienced end; the stress test — "his years of tastings are where 'recall weeks later' stops being a claim and becomes a fact." Late forties; decades of bottles, fluent vocabulary, dozens of memorable pours with no usable record. Evidence base inferred from the brief, not interviewed (flagged for validation). Privacy by conviction, bloat-averse, audits privacy labels before feature lists.
- **Goals (wants):** (1) A usable, searchable tasting record — retrieval, not capture ("what was that briny Campbeltown I loved?"), offline, fast at hundreds of entries; (2) Recommend and discover with confidence — evidence-based recommendations and "show me something like the thing I loved" with no backend; (3) Privacy — catalog on his device, encrypted, unmined; store label says "collects no data" and behavior never contradicts it.
- **Fears:** (1) Great drams fading from memory (his DOMINANT force — the brief's founding pain); (2) Re-buying and re-recommending blind (money and credibility); (3) Dead notes nobody re-reads (capture succeeding pointlessly — write-only archives).
- **Emotional drivers / key quotes:** Before: "an expert with a leaking archive"; notebooks "diligently kept and never opened." After: "a collector whose collection includes his own history"; "Thirty years of great drams, and now every single one of them is findable." Advocacy line: "it's the only one that doesn't want anything from you."
- **Business goals served:** BG0 (validates capture loop at high volume/long horizon); BG1 (deep catalog is recall's real proving ground); BG2 (strictest possible "yes, that's me" test); BG3 (highest-trust shares in the system); BG4 (most credible organic adoption channel; tripwire against scope creep toward accounts/sync/telemetry).

### 💬 Frida the Friend — TERTIARY (TG2) — RECEIVING persona
- **Role/context:** **Never installs the app; her entire product experience is a message in WhatsApp.** Served entirely through share-artifact quality — no flows, no onboarding, no app. Early thirties, social drinker; every good bottle she ever bought traces to a specific person's specific recommendation. Evidence base thinnest — inferred from the share flow; first real-world shares will confirm or correct her. Role in flywheel: THE RIPPLE — her ability to act on a share closes the outer loop and is the organic adoption signal made visible. The app serves her "as a sender's tool, not a destination."
- **Goals (wants):** (1) Recommendations she can act on — name, profile, reason, in the message itself, not behind a link; (2) Zero-install legibility — the entire value arrives inside WhatsApp; no "open in app" walls, no partial previews; (3) Genuine finds, not growth bait — reads as a person sharing a discovery, because that's what it is.
- **Fears:** (1) Vague "you'd love this" messages ("she can't buy a feeling"); (2) Install-or-sign-up pressure ("where goodwill goes to die"); (3) Spam skepticism ("is this a tip or a tactic?").
- **Emotional drivers / key quotes:** Before: "happy beneficiary of other people's taste"; recommendation pipeline is entirely other people's leaky memory. After: "someone whose friends send *good* recommendations"; target emotion: "Sam sent me a bottle tip I could actually buy from — no app, no catch." "Happy to be recommended to, allergic to being recruited."
- **Business goals served:** BG3 primarily — she IS the share-out success condition ("shares are only 'used' if they work for her"); BG4 — her onward re-shares and occasional installs are the purest organic adoption signal; BG0 indirectly — her replies ("found it, buying it") reward the sender's logging habit. Her zero-install constraint is absolute and disciplines share design.

---

## 3. Driving Forces (Psychological/Behavioral Triggers)

Ranked across the whole map (from 00/06):

1. **Friction killing the habit** (#1 overall, Drew fear) — logging competes with the evening itself; one slow form and the app dies. Answer: sub-60s entry, cold start <2s, no account wall, first open → usable.
2. **Fear of loss / great drams fading from memory** (#2, Cole's dominant force; the founding pain) — each lost dram is doubly gone: the experience and every future decision it should have informed.
3. **Jargon exclusion / feeling ignorant** (#3, Drew fear) — incumbent apps assume fluency; unfamiliar terms humiliate. Answer: visual tap-and-slide input, plain language grounded in real lexicons (SWRI wheel, rum lexicon).
4. **Blind re-buying / re-ordering a disliked pour** (#4, Drew + Cole fear) — money and credibility leak. Answer: mandatory explicit verdict (like/dislike/rating) + verdict-filtered recall.
5. **Paywall/noise resentment** (#5, Drew + Cole) — paywall mid-task reads as betrayal; bloat reads as disrespect. Answer: free, no upsell surfaces, no feed, no badges, no telemetry.
6. **Vague shares / install pressure / spam skepticism** (#6, Frida) — actionable zero-install artifacts only; nothing mechanical to smell.

Positive drivers (wants): capture in under a minute; learn palate from real history; answer "what did I love?" and act (Drew); usable searchable record; recommend/discover with confidence; privacy/verifiable restraint (Cole); actionable recommendations; zero-install legibility; genuine finds (Frida).

**Rule for downstream phases (binding):** every scenario and page spec must cite at least one driving force from this map; a feature serving no force is scope creep.

---

## 4. Feature Impact Analysis

**Scoring:** Primary (Drew): High=5, Med=3, Low=1. Others (Cole, Frida): High=3, Med=1, Low=0. Max 11. Must Have threshold: 8+ OR Primary High (5). Scores measure impact on driving forces — "where design excellence pays off most," NOT build order. All 10 features are confirmed v1 scope; tiers guide design attention, not scope cuts.

| Rank | Feature | Drew | Cole | Frida | Score | Decision |
|---|---|---|---|---|---|---|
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

**Explicit prioritization decisions:**
- **Must Have MVP (7):** share-out to friends (11), explicit verdict (9), tap-and-slide capture, searchable catalog, palate view, share-to-AI prompt (all 8), no account wall (Primary High at 6).
- **Consider for MVP (3):** backup export/import (6), zero-telemetry posture (6), origin pickers (5) — remain in v1 but "need competence, not excellence."
- **Defer:** None — "every assessed feature is confirmed v1 scope."

**Strategic implications from the analysis:**
1. The 8-point cluster (capture → catalog → palate view → share friend+AI) is ONE loop, not five features; treat as a single connected journey centered on the moment of the pour.
2. Share-out is a first-class design surface, not an export button; the shared artifact deserves the same design rigor as any in-app screen.
3. The verdict field punches far above its weight — cheap, universal, load-bearing for three drivers; mandatory and effortless (suggestion: verdict as the closing gesture, not a field).
4. "Consider" features are guardrails, not afterthoughts — violating them (hidden backup, consent banner, sign-up gate) damages trust drivers the Must-Haves depend on.
5. Frida is served entirely through output quality — no flows, no onboarding; if artifacts are legible and actionable, priority 3 is fully served for free.

**Open design questions handed to Phase 3/4:** verdict within the <60s budget; what the plain-text WhatsApp artifact looks like; where share-to-AI lives in the share flow; palate view behavior before ~10 entries; making backup discoverable without nagging (zero telemetry = no behavioral triggers).

---

## 5. Key Insights (load-bearing)

1. **Low-friction logging is THE PRIMARY GOAL and the engine of everything.** "Logging speed is the product." If logging has friction, the catalog never forms and recall, palate view, and share-out have nothing to work with. Sub-60s in real conditions (one-handed, low-light, mid-conversation) is a hard constraint per Platform Requirements §6, not an aspiration.
2. **The 8-point feature cluster is one loop, not five features.** Capture → catalog → palate view → share (friend + AI) is a single connected journey with the moment of the pour at its center.
3. **The verdict field is the smallest feature with the broadest driver coverage.** One field kills blind re-ordering (Drew), blind re-recommending (Cole), powers recall-by-verdict, and gives Frida a credibility signal. It must be mandatory and effortless — "cheap to build, expensive to omit."
4. **Frida is served entirely through output quality, and her constraint is absolute.** Her whole experience is the share artifact; zero-install completeness ("the design constraint is absolute: Frida's experience must be complete with zero installs") keeps share-out honest and is the hardest constraint in the share design.
5. **Discipline as scope control: the refusals are features.** Free, no paywall, no social graph, no telemetry, no backend. Cole's trust, Drew's loyalty, and the store-listing "collects no data" claim (a checkable differentiator vs. Distiller) all depend on them. Cole is the standing tripwire against scope creep toward accounts, sync, telemetry.
6. **Derivation must feel true.** The palate view must earn "yes, that IS me" at ~10 entries (brief success criterion #3); a wrong palate view is worse than none. Learned from real history, grounded in SWRI/rum lexicons, never a sign-up quiz.
7. **Structure over prose defeats dead notes.** Tags, sliders, and origin pickers make entries queryable by design; the record answers questions, it doesn't just store them. Capture failing isn't the risk — capture *succeeding pointlessly* is.
8. **Emotional transformation goals:** Drew: "I logged it between sips — my friends didn't even notice"; "I know what I love, and I can prove it." Cole: "Thirty years of great drams, and now every single one of them is findable." Frida: "Sam sent me a bottle tip I could actually buy from — no app, no catch."
9. **Known gaps (founder-approved, none critical):** single-subject evidence base (Drew lived; Cole/Frida inferred); Frida's psychology thinnest (validated only via share flow); adoption signal deliberately qualitative.

**v1 MVP scope (from Development Phases):** log flow (tags, sliders, origin pickers, verdict — designed first), catalog (offline search/filter by name/flavor/verdict), palate view (honest empty states before ~10 entries), share-out (friend artifact + AI prompt via OS share sheet), backup (user-initiated export/import via OS document sheets), trust baseline (no account, no telemetry, encrypted local storage from day one). Post-v1 re-entry triggers: secondary filters; direct Drive/iCloud backup APIs only if share-sheet export proves clunky; backend sync/accounts only if adoption justifies AND brief amended; shared-entry web viewer only with a defined job.

---

## 6. Candidate User Journeys

### UJ-A: Drew — first-open to first logged pour (THE ENGINE)
- **Who:** Drew (primary), first-ever session.
- **Entry state:** Just opened the app at a bar; glass in hand, low light, mid-conversation; no account, no onboarding gate.
- **Path:** One tap from launch into the log flow → tap-to-select flavor tags → nudge intensity sliders → (optionally) origin pickers → close on the verdict gesture (like/dislike/rating).
- **Payoff:** Entry complete in under 60 seconds, one-handed, before his friends notice; the habit survives real evenings. *Success marker: "Logs a pour in under 60 seconds on his first-ever session — no account created."*

### UJ-B: Drew — recall weeks later and act ("what did I love?")
- **Who:** Drew (or Cole at depth).
- **Entry state:** Weeks later, at a bar or bottle shop; catalog spans weeks of tastings; needs an answer, not a scroll.
- **Path:** Open catalog → search/filter by flavor, verdict, or name (fully offline, instant) → find the specific past dram → act immediately: share to friend via OS share sheet, or generate share-to-AI discovery prompt ("find similar peated Islay single malts with strong vanilla and mild smoke") and hand to his AI assistant.
- **Payoff:** "What did I drink that I loved?" has an actionable answer; his "never again" list is as retrievable as his favorites; the catalog quietly shapes his next bottle.

### UJ-C: Drew — palate recognition at ~10 entries
- **Who:** Drew.
- **Entry state:** ~10 real entries accumulated over his first month of regular tasting.
- **Path:** Open the derived "your palate" view → favored flavor tags surfaced from actual history ("you keep loving vanilla-forward Speysides") → recognition: "yes, that IS what I like" — and he learns the words for it.
- **Payoff:** Curiosity converts to vocabulary and confidence; "someone who knows his own taste." Before ~10 entries the view must stay honest (empty state/teaser, never fabricated derivation). A wrong palate view is worse than none.

### UJ-D: Cole — trust audit to advocacy at scale
- **Who:** Cole (secondary).
- **Entry state:** A friend's detailed shared entry lands in WhatsApp, or a mention in a whisky circle; skeptical, privacy-auditing.
- **Path:** Reads store listing like an audit (privacy label → permissions → feature list) → installs because all three pass → logs recent memorable bottles from memory, then captures at the pour → first successful retrieval of a months-old entry by flavor/verdict converts trial to habit → confirms palate view against decades-deep self-image → exports a backup unprompted → issues evidence-backed shares and AI prompts.
- **Payoff:** Recall proven at hundreds of entries over years; recommendations issued from a record, not a hunch; "it's the only one that doesn't want anything from you" — advocacy in exactly the circles the app wants.

### UJ-E: Frida — receiving and acting on a share (THE RIPPLE, zero install)
- **Who:** Frida (tertiary; never installs).
- **Entry state:** At dinner, glancing at WhatsApp; a share arrives from Drew/Cole.
- **Path:** Reads a self-contained plain-text artifact — bottle name, verdict, flavor tags, origin, why it suits her → identifies the exact bottle with no follow-up questions → walks into a shop, asks for it by name, buys with confidence → optionally re-shares onward to her own circle → after the 2nd–3rd suspiciously good tip, curiosity about the source (an install offered, never pushed).
- **Payoff:** The share-out objective's success condition fulfilled from the receiving end; the flywheel's outer loop closes; organic adoption compounds. Hard constraint: no install wall, account gate, "open in app" dead end, or growth mechanics anywhere in her experience.

### UJ-F: The flywheel loop (composite)
Pour happens → effortless <60s log (BG0) → catalog grows → recall works weeks later (BG1) → palate view emerges at ~10 entries (BG2) → find shared to Frida via WhatsApp and to AI via discovery prompt (BG3) → Frida acts ("found it — picking up a bottle") → her reply rewards the sender's habit; occasionally a Frida becomes a Drew (BG4). Loop closes: organic adoption is the only growth channel the product has or wants.

---

## Design Focus Statement (confirmed, Workshop 4 — binding for PRD)
> Design every flow for the moment of the pour: eliminate friction and jargon so Drew actually builds the record; guarantee the privacy and bloat-free discipline both primary personas demand; and make recall and confident sharing the payoff — with Cole's fear of loss shaping the catalog and palate view, and Frida's need for a zero-install, actionable share artifact shaping every share-out.
