---
type: report
title: Google Play Product Requirements compliance review (recorded 2026-12-10)
created: '2026-12-10'
---

# Google Play Product Requirements compliance review (recorded 2026-12-10)

Status: **HELD — NOT STARTED.** Begin only after the user sends exactly `Ready` in a later session, and only after the in-progress work named below has finished.

Hold reason: the user directed on 2026-12-10 that this need be recorded and that work wait for `Ready` because other work in progress must finish first. At recording time the working tree held the delete-logged-pour DOX closeout edits to `_bmad-output/initiative-forgetfuldrinker/deferred-work.md`.

This record is not evidence of compliance, a finding, or an approved change.

## Received notice

Source: Google Play Developer policy update email, received 2026-12-10.

### Policy clarification (effective immediately)

The Deceptive Behavior policy now explicitly includes **government seals** among the prohibited examples of enabling dishonest behavior. The email links an Announcement page but supplies no URL in the message body; retrieve the official announcement and the current policy text when work starts.

### Product Requirements (comply by 2027-02-15)

1. **Memory usage optimization.** Apps and games must keep memory usage (anonymous RSS and swap) and bitmap memory usage below the documented 90th-percentile (P90) thresholds on mobile and tablet devices. Check daily P90 memory metrics in Play Console → Android vitals overview. Suggested fixes: profile allocations, use lifecycle-aware components to avoid leaks, free unused in-memory bitmaps while UI is hidden.
2. **DEX code optimization.** Apps with more than 10 MB of DEX code (games: more than 50 MB) must achieve at least 25% coverage across optimization, shrinking and obfuscation on all form factors. Check DEX size per uploaded bundle in App Bundle Explorer. Suggested fix: R8 or another shrinker.

### Enforcement

From 2027-02-15, non-compliant apps may face reduced visibility, update limits, or paused new installs, with an email notice and resolve/appeal process.

The numeric thresholds and enforcement details above are transcribed from the email. They are not independently verified; the official Product Requirements documentation must be retrieved and dated when the analysis starts.

## Product context at recording time

- The Forgetful Drinker is a local-first React Native + Expo Android app (Expo SDK 57, Hermes, SQLCipher) in a free, invite-only private beta on Google Play Internal testing. Public/open release and audience expansion remain unauthorized.
- Existing release-evidence rules stay binding: representative-ARM performance, native assistive-technology, spoken-output, store approval and release readiness are open no-claim boundaries. Development-integrity evidence never promotes them.
- Android automation targets only the project-owned `Pixel_9_Pro_XL_015` AVD under the existing dynamic-placement and self-cleaning contracts.
- GitHub Actions remain paused by founder decision; do not register workflows.

## Scope of the analysis (when released)

1. **Government seals / Deceptive Behavior.** Review store listing text, screenshots, feature graphic, app icon, in-app copy, generated documents and bundled assets for government seals, emblems, official-looking badges or implied government endorsement. Record each hit with path and risk. No code or asset change without separate approval.
2. **Memory.** Determine whether Play Console Android vitals P90 memory data exists for this private beta and what coverage it represents. Record anonymous RSS + swap and bitmap P90 values if available, with retrieval date and device/form-factor scope. Identify a measurement plan on the owned AVD and, separately, any representative physical-device evidence the release rules require. Profile the app's actual memory behavior (Expo/RN/Hermes/SQLCipher, images, catalog volume) without introducing custom production monitoring. State clearly when vitals data is absent or too sparse to judge.
3. **DEX.** Inspect the current signed App Bundle and per-form-factor DEX size; verify the Expo Android release build's R8/shrinking/obfuscation configuration and whether artifacts are minified; compute the applicable coverage against the 25% rule using official tooling and record the exact bundle identity. Keep this separate from JavaScript/Hermes bytecode size and from install-size claims.
4. **Policy-clarification delta.** Confirm whether any listing, screenshot or in-app element could read as a government seal or official endorsement, and record the negative result explicitly if none.

## Constraints

- Read-only assessment first. Any remediation is a separate approved change with its own verification; no dependency, schema, workflow, release or evidence-rule change is authorized by this record.
- Use existing capped wrappers and device contracts for any measurement; no new production monitoring infrastructure.
- Do not guess Google thresholds, percentile definitions, measurement windows or form-factor coverage. Retrieve the official documentation at execution time and cite it with a retrieval date.
- Preserve the private-beta audience restriction, the Actions pause and every pending native/provider/ARM/store/release obligation.

## Deliverable on `Ready`

A written compliance assessment in `_bmad-output/` mapping each item to: current evidence and its provenance, gap, risk, recommended action, decision needed from the founder, and a verification plan using existing project tooling. Include an explicit unknowns list (notably sparse or absent Play Console vitals data for a small private beta) and a clear statement that no compliance or release claim follows from the assessment alone.

## Closeout

When the assessment is delivered, replace this HELD status with the outcome, link the assessment, and remove or resolve the matching `deferred-work.md` entry. No AGENTS.md contract changes are implied by this record.
