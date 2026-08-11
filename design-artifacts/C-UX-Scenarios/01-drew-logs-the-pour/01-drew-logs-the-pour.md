---
design_intent: S
design_status: not-started
---

# 01: Drew Logs the Pour

**Project:** forgetfuldrinker
**Created:** 2026-07-29
**Method:** Whiteport Design Studio (WDS)

---

## Transaction (Q1)

**What this scenario covers:**
Capture the pour that is in his glass *right now* — completely enough to find it weeks later — without leaving the moment.

---

## Business Goal (Q2)

**Goal:** ⚡ Low-Friction Logging — THE ENGINE (Priority #1)
**Objective:** A new entry completed during/right after the pour in under 60 seconds, one-handed, low light — a launch property, not an aspiration (Trigger Map `01-business-goals.md`).

---

## User & Situation (Q3)

**Persona:** 🌱 Drew the Developing Enthusiast (Primary — founder persona, user zero)
**Situation:** Early thirties, at a dim craft whisky bar on a Friday night with friends. The bartender has just poured him an Islay single malt he's never tried. Glass in one hand, phone in the other, mid-conversation.

---

## Driving Forces (Q4)

**Trigger:** The bartender pours an unfamiliar Islay — the memory countdown starts the moment the glass lands.

**Hope:** Get the pour down between sips and be back with his friends before anyone notices.

**Worry:** A slow form or jargon he hasn't earned ("does this count as *feinty*?") makes him close the app — and it joins the notes apps in the graveyard.

---

## Device & Starting Point (Q5 + Q6)

**Device:** Mobile — one-handed, dark mode, large tap targets.
**Entry:** Cold-opens the app from his home screen between sips — possibly his first-ever open. No account, no onboarding gate; the log action is one tap from where he lands.

---

## Best Outcome (Q7)

**User Success:**
Entry saved in under 60 seconds — name, spirit type, origin, flavor tags, intensity sliders, verdict — without typing a word. The dram is now retrievable forever; the evening never noticed.

**Business Success:**
THE ENGINE (BG0) validated in the harshest real-world environment. A habit-forming session whose entry feeds the catalog — and with it recall (BG1), the palate view (BG2), and every future share (BG3).

---

## Shortest Path (Q8)

1. **Log Flow (New Entry)** — Lands directly in capture (cold open, or one tap from Home): sets name + spirit type, picks origin from the flavor-predictive picker (region for Scotch / style for American whiskey / country + agricole style for rum / country for everything else), taps flavor tags, nudges intensity sliders, closes with the verdict gesture — saved ✓

*Single-view path — the minimum viable. Tag taps, slider nudges, and the verdict gesture are on-page interactions, documented as storyboard items in the page spec. The verdict rides as the closing gesture, not an added step (answers Phase-2 designer question #1).*

---

## Trigger Map Connections

**Persona:** 🌱 Drew the Developing Enthusiast (Primary)

**Driving Forces Addressed:**
- ✅ **Want:** Capture a pour in under a minute
- ❌ **Fear:** Friction killing the habit (#1-ranked force on the whole map)
- ❌ **Fear:** Feeling ignorant in jargon apps (#3-ranked force)

**Business Goal:** BG0 — Low-Friction Logging (THE ENGINE, Priority #1)

---

## Scenario Steps

| Step | Folder | Purpose | Exit Action |
|------|--------|---------|-------------|
| 1.1 | `1.1-log-flow/` | Complete the entire capture — identity, origin, tags, sliders, verdict — in under 60 seconds | Verdict gesture saves the entry — scenario success ✓ |

**First step** (1.1) includes full entry context (Q3 + Q4 + Q5 + Q6).
**On-step interactions** (tag taps, slider nudges, origin picking, verdict gesture) are documented as storyboard items within the page spec.

---

_Back to [UX Scenarios](../00-ux-scenarios.md)_
