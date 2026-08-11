---
title: "The Forgetful Drinker"
status: ready
created: 2026-06-23
updated: 2026-06-23
---

# Product Brief: The Forgetful Drinker

## Executive Summary

The Forgetful Drinker is a free, cross-platform mobile app for brown-liquor drinkers — whisky, rum, and the rest — who keep losing track of what they tasted, what they liked about it, and how to find it again. Three months after a great dram, the memory has faded: the name, the notes, the bar that poured it. The app closes that gap.

You log a spirit with a few taps and sliders, give it an explicit verdict, and over time build a personal catalog of what you like and don't. When you want to share a find — or hunt for something similar — you send it out via the phone's native Share sheet: to a friend on WhatsApp, or to an AI assistant as a generated discovery prompt. No social feed, no paywall, no e-commerce funnel. Just your palate, remembered.

## The Problem

Brown-liquor enthusiasts taste widely but remember poorly. The great bottle from a trip, the standout pour at a bar, the single cask a friend shared — these experiences accumulate faster than memory holds them. Weeks later the specifics are gone: which one, what made it good, whether you'd buy it again.

Today's coping tools are inadequate:
- **Notes apps / spreadsheets** capture text but not the *shape* of a palate, and nobody re-reads them.
- **Incumbent apps** (Distiller, Whiskeybase) center on pre-purchase research and catalogs, not the personal memory-and-recall job. Others pile on social feeds and bottle databases that add noise to what should be a quick, private capture.
- **Untappd** has the habit loop but treats spirits as shallow check-ins.

The cost of the status quo: good experiences leak away, drinkers re-buy or re-recommend blindly, and a developing palate never becomes a usable personal record.

## The Solution

A free cross-platform (React Native) mobile app centered on three things:

1. **Fast flavor capture.** Log a spirit by tapping curated flavor tags (peaty, vanilla, oak, dried fruit, funk/hogo, etc.) and nudging a few intensity sliders (sweet↔dry, light↔full, smoky↔clean). Tactile and quick — logging happens during or right after a pour, so friction is the enemy. Flavor vocabularies are grounded in established tasting standards and visualized rather than typed. Origin is captured at the granularity that actually predicts flavor — Scotland region for Scotch, style for American whiskey, country for rum (with agricole as a distinct style), country of origin for everything else (full taxonomy detail in the addendum).

2. **A living palate catalog.** Each entry carries an explicit verdict (like / dislike / rating). The app derives and surfaces the flavor tags you tend to favor most across your history — a "your palate" view that grows from what you've actually tasted, not from a quiz taken once at sign-up.

3. **Native share-out, including to AI.** Any entry can be pushed through the OS Share sheet: send the find to a friend on WhatsApp so they can track down a bottle, or share to an AI assistant (e.g. Gemini) via an app-generated discovery prompt — *"find similar peated Islay single malts with strong vanilla and mild smoke"* — turning your catalog into a discovery engine without the app hosting a recommendation backend.

## What Makes This Different

Most spirits apps optimize for pre-purchase research or social broadcast. This one optimizes for the **personal memory job** — and strips out everything that gets in its way: free with no paywall (where Distiller interrupts logging to upsell Pro, this app never will), no social graph (sharing rides the OS Share sheet into channels people already use), AI-assisted discovery without a backend (the app generates a prompt and hands off to the user's AI assistant of choice), and flavor-first tap-and-slide input built for the moment of the pour.

The moat here is not technical. It is focus: a small, free, opinionated app that does one job and refuses the bloat that made the alternatives noisy — a moat of discipline, not patents.

## Who This Serves

**Primary users** — brown-liquor enthusiasts (whisky and rum first) who taste regularly enough that memory is the bottleneck. They range from curious newcomers developing a palate to experienced drinkers who've lost track of dozens of bottles. They value recall and personal record over community clout; they're put off by paywalls and social noise. Success for them: they can answer "what did I drink that I loved?" and act on it — share it, or find something similar.

**Secondary users** — the friends they share finds with. These people may never install the app; a shared entry via WhatsApp or an AI prompt is enough. The app serves them as a sender's tool, not a destination.

## Success Criteria

This is a passion project testing adoption, so success is calibrated to that — not to revenue:

- **Recall works.** Users return weeks later and successfully find a past entry by flavor, verdict, or name.
- **Low-friction logging.** A new entry can be completed during/right after a pour in under a minute.
- **Palate view is meaningful.** After ~10 entries the derived "flavor tags you like most" reflects what the user subjectively agrees that their palate is.
- **Share-out is used.** Users send entries to friends or to AI assistants (the share-to-AI path is exercised, not just the friend-share path).
- **Adoption signal.** Beyond the founder's friend group, the app is given away free, and organic interest indicates broader traction worth pursuing. Kept qualitative for v1 — no numeric threshold set at this stage.

## Scope

**In for v1:**
- Spirit entry logging: name, type, origin (granularity per Solution §1), freeform notes (optional), tap-to-select flavor tags, intensity sliders.
- Explicit per-entry verdict (like / dislike / rating).
- Personal catalog with search/filter by name, flavor, verdict.
- Derived "your palate" view (flavor tags favored most, from history).
- Native OS share-out of an entry: to a friend (WhatsApp etc.) and to an AI assistant via a generated discovery prompt.
- Cross-platform (iOS + Android, React Native); standalone, no backend — catalog persists locally on-device.
- Optional user-initiated backup to the user's own personal cloud storage (Google Drive / iCloud). Not a sync service; no app server, no accounts.
- Distributed and updated via standard App Store mechanisms.

**Explicitly OUT for v1:**
- Barcode / label scanning.
- A pre-built bottle database / catalog to search from (entries are user-entered, freeform).
- Social feed, profiles, follows, in-app social graph.
- Pricing / collection-value / cellar-inventory tracking.
- Usage analytics / telemetry (none collected in v1).
- A recommendation engine / ML model in-app (discovery is delegated to the AI hand-off).
- User accounts, cloud sync, app-side server.

## Vision

If the free giveaway proves broader interest, The Forgetful Drinker becomes the default memory for brown-liquor palates — the app people reach for at the moment of the pour because it's the fastest way to not forget. It stays free and free of bloat. The AI share-to-discover path hints at a future where the catalog doesn't just remember the past but quietly shapes the next bottle, without the app ever needing to become a social network, a shop, or an ad surface. The discipline that defines v1 — one job, done well — is the thing worth protecting as it grows.

# Addendum — The Forgetful Drinker

Depth that supports downstream PRD/architecture work but does not belong in the brief itself.

## Flavor Taxonomy & Origin Granularity (detail)

### Flavor vocabularies (grounded in established standards)
- **Whisky:** Scotch Whisky Research Institute (SWRI) wheel — 8 primary categories (Cereal, Fruity/estery, Floral/aldehydic, Peaty/phenolic, Feinty, Sulphury, Woody, Winey). Visualized in-app as tap-to-select tags rather than typed.
- **Rum:** Cadwallader lab (U. Illinois) sensory lexicon — 147 terms across 22 categories. Practical community shorthand uses four axes: sweetness, funk/hogo, oak, spice.

### Origin granularity (follows what predicts flavor)
Granularity is chosen per spirit based on where geography — or a legally-defined style — actually predicts the flavor profile. Research-backed:

- **Scotch whisky → Scotland region picker.** The five legally-defined regions under the Scotch Whisky Regulations 2009: Islay (heavily peated, smoky, medicinal, briny), Speyside (fruity, floral, light), Highland (broad; heather, honey, dried fruit), Lowland (light, floral, grassy), Campbeltown (briny, oily, lightly peated, maritime). "Islands" is informal/marketing only — no legal status — so excluded from the picker.
  - Caveat: region is a tendency, not a guarantee. Production method (peat ppm, cask type, still type) predicts flavor variance better than region. Worth surfacing peat-level/cask-type as secondary filters in a future version.
- **American whiskey → style picker (bourbon / rye / Tennessee), not a region picker.** Bourbon has no federal geographic requirement (can be made anywhere in the US). The flavor-predictive axis is mash bill / process: Tennessee whiskey is legally distinct (made in Tennessee + Lincoln County Process charcoal mellowing → softer, sweeter). Kentucky micro-regions do not reliably predict flavor.
- **Rum → country picker, with agricole captured as a distinct style.** Country maps tightly onto flavor via colonial tradition + feedstock + still type (e.g. Jamaica → funky/high-ester, Barbados → rich/balanced, Martinique → agricole/grassy, Puerto Rico/Cuba → light/clean, Guyana/Demerara → heavy/dark). Martinique agricole deserves explicit capture as a distinct style (AOC-protected, fresh cane juice, different feedstock/still paradigm). No meaningful sub-country rum regions improve prediction.
- **Other whisky (Japanese, Indian, Irish, Canadian) → country of origin only.** Japan and India have no sub-region frameworks (JSLMA 2021 defines no protected regional designations). Ireland's distinctions (Single Pot Still, Single Malt, Grain, Blended) are style-based, not geographic. Canadian has no sub-regions.
- **All other spirits → country of origin only.**
