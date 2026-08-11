# UX Scenarios: forgetfuldrinker

> Design experiences, not screens — every page serves a user with a goal and an emotion.

**Created:** 2026-07-28 · **Outlined:** 2026-07-29
**Author:** Stirling with Saga (Scenario Outline), Freya (Page Specifications)
**Method:** Whiteport Design Studio (WDS)
**Phase:** 3 (Scenario Outline) + Phase 4 (UX Design)
**Source:** [Trigger Map](../B-Trigger-Map/00-trigger-map.md) — every scenario below cites its driving forces

---

## Scenario Summary

| ID | Scenario | Persona | Pages | Priority | Status |
|----|----------|---------|-------|----------|--------|
| 01 | Drew Logs the Pour | 🌱 Drew (Primary) | 1 | ⭐ P1 | ✅ Outlined |
| 02 | Cole Proves the Record | 📚 Cole (Secondary) | 3 | ⭐ P1 | ✅ Outlined |
| 03 | Drew Meets His Palate | 🌱 Drew (Primary) | 1 | P2 | ✅ Outlined |
| 04 | Drew Shares, Frida Acts | 🌱 Drew → 💬 Frida (Tertiary) | 1 | P2 | ✅ Outlined |
| 05 | Cole Protects the Record | 📚 Cole (Secondary) | 1 | P3 | ✅ Outlined |

**Site type:** Dynamic App (mobile, local-first, offline-always) · **Format:** Storyboard + Screen Flow for multi-step processes · **Coverage:** 7/7 views, no repetition

---

## Scenarios

### [01: Drew Logs the Pour](01-drew-logs-the-pour/01-drew-logs-the-pour.md)
**Persona:** 🌱 Drew — ❌ friction killing the habit (#1-ranked force) / ✅ capture a pour in under a minute
**Pages:** Log Flow (New Entry)
**User Value:** A dram captured in <60 seconds, one-handed, mid-conversation — the evening never interrupted
**Business Value:** THE ENGINE (BG0) proven in real conditions; every other objective's raw material

---

### [02: Cole Proves the Record](02-cole-proves-the-record/02-cole-proves-the-record.md)
**Persona:** 📚 Cole — ❌ great drams fading (dominant force, #2-ranked) / ✅ a usable, searchable record
**Pages:** Home / Catalog, Entry Detail, Edit Entry
**User Value:** A months-old dram retrieved by flavor + verdict in seconds, hundreds of entries deep; a detail corrected on the spot
**Business Value:** BG1 (recall) validated at maximum depth — the strictest possible test

---

### [03: Drew Meets His Palate](03-drew-meets-his-palate/03-drew-meets-his-palate.md)
**Persona:** 🌱 Drew — ✅ learn his palate from real history / ❌ jargon exclusion
**Pages:** Your Palate
**User Value:** At ~10 entries, recognition — "yes, that IS my palate" — plus the vocabulary to say why
**Business Value:** BG2 validated; the habit-lock moment that converts a logger into an advocate

---

### [04: Drew Shares, Frida Acts](04-drew-shares-frida-acts/04-drew-shares-frida-acts.md)
**Persona:** 🌱 Drew (sender) / 💬 Frida (receiver, zero installs) — ✅ actionable zero-install artifact / ❌ vague shares, install pressure
**Pages:** Share-Out Flow
**User Value:** Drew sends while the glass is in hand; Frida receives name, verdict, flavor, origin — complete inside WhatsApp
**Business Value:** BG3 (both share paths exercised) + BG4 (organic adoption — the flywheel's outer loop)

---

### [05: Cole Protects the Record](05-cole-protects-the-record/05-cole-protects-the-record.md)
**Persona:** 📚 Cole — ❌ losing the record itself / ✅ privacy he can verify
**Pages:** Settings / Data
**User Value:** Backup exported to his own Drive via OS save sheet — unprompted, discoverable; restored via document picker
**Business Value:** Durability guardrail for BG1; the trust gesture that earns Cole's loyalty and advocacy (BG4 posture)

---

## Page Coverage Matrix

| Page | Scenario | Purpose in Flow |
|------|----------|----------------|
| Log Flow (New Entry) | 01 | Complete capture — identity, origin, tags, sliders, verdict — in <60s |
| Home / Catalog | 02 | Find the months-old dram by search + verdict filter |
| Entry Detail | 02 | Read the fully restored memory of one pour |
| Edit Entry | 02 | Correct a stale detail; keep the record true |
| Your Palate | 03 | Recognize his own taste in the derived view |
| Share-Out Flow | 04 | Send a self-contained share — friend artifact or AI prompt |
| Settings / Data | 05 | Discoverable backup export; validated restore |

**Coverage:** 7/7 pages assigned to scenarios

---

## What Belongs Here

Scenarios organize the product into meaningful user journeys. Each scenario groups related pages. Each page gets a full specification that a developer can build from.

**Folder structure per scenario:**
```
C-UX-Scenarios/
├── 00-ux-scenarios.md          ← This file (scenario guide + page index)
├── 01-scenario-name/
│   ├── 1.1-page-name/
│   │   ├── 1.1-page-name.md   ← Page specification
│   │   └── Sketches/           ← Wireframes and concepts
│   ├── 1.2-page-name/
│   │   ├── 1.2-page-name.md
│   │   └── Sketches/
│   └── ...
├── 02-scenario-name/
│   └── ...
├── Components/                  ← Shared component specs
└── Features/
    └── Storyboards/             ← Multi-step interaction flows
```

**Learn more:**
- WDS Course Module 08: Outline Scenarios — Design Experiences Not Screens
- WDS Course Module 09: Conceptual Sketching
- WDS Course Module 10: Storyboarding
- WDS Course Module 11: Conceptual Specifications
- WDS Course Tutorial 08: From Trigger Map to Scenarios

---

## For Agents

### Scenario Outline (Saga)
**Workflow:** `skill:wds-3-scenarios`
**Agent trigger:** `SC` (Saga)

### Page Specifications (Freya)
**Workflow:** `skill:wds-4-ux-design`
**Agent trigger:** `UX` (Freya)
**Page template:** `./resources/wds-4-ux-design/templates/page-specification.template.md`
**Scenario template:** `./resources/wds-4-ux-design/templates/scenario-overview.template.md`
**Quality guide:** `./resources/agent-guides/freya/specification-quality.md`
**Object types:** `./resources/wds-4-ux-design/object-types/`

### Specification Audit (Freya)
**Workflow:** `skill:wds-4-ux-design`
**Agent trigger:** `SA` (Freya)

**Before writing any page specification:**
1. Read `B-Trigger-Map/` — know the personas and their driving forces
2. Read the page specification template — use it as your scaffold, not memory
3. Discuss the page purpose with the user before filling in details
4. Each page folder needs a `Sketches/` subfolder for wireframes

**Harm:** Producing page specs from memory of what the template "roughly" contains. Plausible-looking specs that use wrong structure break the pipeline — developers can't trust them, audits can't validate them, and the user must correct what should have been right.

**Help:** Reading the actual template into context, discussing page purpose with the user, then filling the template with specific content. Specs that follow the template work across projects, pass audits, and give developers confidence.

---

## Phase-2 Designer Questions → Scenario Routing

| # | Question (from `B-Trigger-Map/05-feature-impact-analysis.md`) | Routed to |
|---|---------------------------------------------------------------|-----------|
| 1 | Verdict surfaced without adding a step to the <60s budget | Scenario 01 (verdict = closing gesture) |
| 2 | Shared artifact as plain WhatsApp text | Scenario 04 |
| 3 | Share-to-AI prompt placement — discovered, not just present | Scenario 04 |
| 4 | Palate view before ~10 entries — empty state, teaser, or hidden | Scenario 03 (honest teaser state) |
| 5 | Backup discoverable without nagging (zero telemetry) | Scenario 05 |

---

## Page Index

_This section will be updated as page specifications are created during Phase 4._

| Step | Page | Status |
|------|------|--------|
| 1.1 | Log Flow (New Entry) | Outlined |
| 2.1 | Home / Catalog | Outlined |
| 2.2 | Entry Detail | Outlined |
| 2.3 | Edit Entry | Outlined |
| 3.1 | Your Palate | Outlined |
| 4.1 | Share-Out Flow | Outlined |
| 5.1 | Settings / Data | Outlined |

---

## Next Phase

These scenario outlines feed into **Phase 4: UX Design** (`skill:wds-4-ux-design`, Freya) where each page gets:
- Detailed page specifications
- Wireframe sketches
- Component definitions
- Interaction details

---

_Created using Whiteport Design Studio (WDS) methodology_
