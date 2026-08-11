---
design_intent: S
design_status: not-started
---

# 05: Cole Protects the Record

**Project:** forgetfuldrinker
**Created:** 2026-07-29
**Method:** Whiteport Design Studio (WDS)

---

## Transaction (Q1)

**What this scenario covers:**
Make the archive survive the device — export a backup he controls end-to-end, and restore it when the phone doesn't survive.

---

## Business Goal (Q2)

**Goal:** Durability guardrail for 🧠 BG1 (Recall That Works) + trust posture underpinning 🚀 BG4 (Organic Adoption)
**Objective:** Cole's dominant fear — great drams fading — applies to the record itself; backup export/import is the user's only safety net (SQLCipher key lives only in SecureStore — Platform Requirements §11). A user who verifies "collects no data" becomes the most credible advocate there is.

---

## User & Situation (Q3)

**Persona:** 📚 Cole the Collector (Secondary)
**Situation:** Catalog now hundreds of entries deep — the thought arrives unprompted: "this record matters; what happens if the phone dies?" Later: new phone in hand, restore time.

---

## Driving Forces (Q4)

**Trigger:** The unprompted thought — "this record matters; what happens if the phone dies?" — later made urgent by a new phone in hand.

**Hope:** A backup he controls end-to-end — a file in *his* Drive, placed there by the OS, with the app never touching a credential.

**Worry:** The export is hidden, naggy, or quietly wants OAuth access to his cloud — any of which reads as the surveillance model he audits against.

---

## Device & Starting Point (Q5 + Q6)

**Device:** Mobile — OS save sheet for export; OS document picker for import.
**Entry:** Self-directed: opens Settings on his own initiative. Zero telemetry means no behavioral trigger nudges him — discoverability must carry it alone.

---

## Best Outcome (Q7)

**User Success:**
Backup file exported to his own Google Drive via the OS save sheet in under a minute — unprompted, no account, no OAuth. Later, restore via document picker validates (Zod) and rebuilds the catalog intact.

**Business Success:**
The trust-but-verify gesture that converts Cole's skepticism into loyalty and advocacy; the guardrail holding BG1's promise ("nothing you taste is ever lost again") even across devices.

---

## Shortest Path (Q8)

1. **Settings / Data** — Finds Backup without hunting (discoverable, never nagging); taps Export → OS save sheet places the file in his Drive; (later, new phone) taps Import → document picker → validated restore — the archive survives ✓

*Single settings view hosting both flows; export and import/restore are short screen flows within it. Answers Phase-2 designer question #5: discoverable without nagging — placement and labeling do the work, since zero telemetry forbids timed prompts.*

---

## Trigger Map Connections

**Persona:** 📚 Cole the Collector (Secondary)

**Driving Forces Addressed:**
- ✅ **Want:** Privacy — his catalog stays his
- ❌ **Fear:** Great drams fading from memory — applied to the record itself

**Business Goal:** BG1 durability guardrail + BG4 trust posture

---

## Scenario Steps

| Step | Folder | Purpose | Exit Action |
|------|--------|---------|-------------|
| 5.1 | `5.1-settings-data/` | Find Backup without hunting; export to his own cloud via the OS save sheet; later restore via document picker | Validated restore completes — scenario success ✓ |

**First step** (5.1) includes full entry context (Q3 + Q4 + Q5 + Q6).
**On-step interactions** (export via OS save sheet, import via document picker, validation feedback, privacy statement, feedback `mailto:`) are documented as storyboard items within the page spec.

---

_Back to [UX Scenarios](../00-ux-scenarios.md)_
