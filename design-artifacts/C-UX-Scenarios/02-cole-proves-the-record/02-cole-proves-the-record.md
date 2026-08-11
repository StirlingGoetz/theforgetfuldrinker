---
design_intent: S
design_status: not-started
---

# 02: Cole Proves the Record

**Project:** forgetfuldrinker
**Created:** 2026-07-29
**Method:** Whiteport Design Studio (WDS)

---

## Transaction (Q1)

**What this scenario covers:**
Retrieve one specific dram from a deep, months-old catalog — by the dimensions memory fails on (flavor, verdict, name) — and trust what comes back.

---

## Business Goal (Q2)

**Goal:** 🧠 Recall That Works — THE PAYOFF (Priority #2)
**Objective:** Users return weeks later and successfully find a past entry by flavor, verdict, or name — without scrolling the full catalog (Trigger Map `01-business-goals.md`).

---

## User & Situation (Q3)

**Persona:** 📚 Cole the Collector (Secondary — the stress test; recall at depth)
**Situation:** Late forties, at home in his whisky library planning a dinner — or standing in a bottle shop. His app catalog now holds hundreds of entries spanning months. He remembers *that* a briny Campbeltown was great — not *which* one.

---

## Driving Forces (Q4)

**Trigger:** Dinner planning (or a bottle-shop shelf) surfaces the question: "what was that briny Campbeltown I loved?"

**Hope:** The right entry surfaces in seconds — "that briny Campbeltown I loved" becomes a name, a verdict, and his own notes.

**Worry:** He's built another write-only archive — diligent months of logging he can't actually find anything in (dead notes, again).

---

## Device & Starting Point (Q5 + Q6)

**Device:** Mobile — offline-always, instant at 500+ entries, 60fps scroll.
**Entry:** Opens the app (already installed, habit formed) and lands on the Catalog; types "Campbeltown" into search and tightens with the verdict filter — no network anywhere in the loop.

---

## Best Outcome (Q7)

**User Success:**
The exact entry in seconds on the first try — verdict and notes intact; a stale detail corrected on the spot via edit; his "never again" list as retrievable as his favorites.

**Business Success:**
BG1 validated at maximum depth and time scale — if recall works for Cole's hundreds-deep catalog, it works for anyone. The record becomes an asset worth keeping, locking in long-term retention.

---

## Shortest Path (Q8)

1. **Home / Catalog** — Searches "Campbeltown," applies the loved-verdict filter; the months-old entry surfaces at the top of a calm, feed-free list
2. **Entry Detail** — Opens the entry: name, verdict, flavor tags, origin, his notes — the memory, fully restored
3. **Edit Entry** — Corrects one stale detail (the price he paid is wrong); saves — the record stays true ✓

*The disliked-pour visibility (Drew's fear #3: blind re-ordering) rides in this scenario's catalog design — the verdict filter surfaces "never again" as readily as favorites.*

---

## Trigger Map Connections

**Persona:** 📚 Cole the Collector (Secondary)

**Driving Forces Addressed:**
- ✅ **Want:** A usable, searchable tasting record
- ❌ **Fear:** Great drams fading from memory (his dominant force — #2-ranked on the map)
- ❌ **Fear:** Re-buying and re-recommending blind (#4-ranked)
- ❌ **Fear:** Dead notes nobody re-reads

**Business Goal:** BG1 — Recall That Works (THE PAYOFF, Priority #2)

---

## Scenario Steps

| Step | Folder | Purpose | Exit Action |
|------|--------|---------|-------------|
| 2.1 | `2.1-home-catalog/` | Find the months-old dram by search + verdict filter in a deep catalog | Taps the surfaced entry → Entry Detail |
| 2.2 | `2.2-entry-detail/` | Read the fully restored memory — name, verdict, tags, origin, notes | Spots a stale detail, taps edit → Edit Entry |
| 2.3 | `2.3-edit-entry/` | Correct the detail and keep the record true | Saves the correction — scenario success ✓ |

**First step** (2.1) includes full entry context (Q3 + Q4 + Q5 + Q6).
**On-step interactions** (search typing, filter application, list scrolling) are documented as storyboard items within each page spec.

---

_Back to [UX Scenarios](../00-ux-scenarios.md)_
