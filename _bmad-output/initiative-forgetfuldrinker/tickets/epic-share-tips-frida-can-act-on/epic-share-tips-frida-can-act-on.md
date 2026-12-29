---
type: epic
title: Share — Tips Frida Can Act On
parent: initiative-forgetfuldrinker
covers:
- R35
- R36
- R37
- R38
- R39
- R40
after:
- epic-foundation-a-trustworthy-app-that-opens
- epic-recall-correction-find-it-fix-it
risk: medium
status: done
---

# Share — Tips Frida Can Act On

## Description

Three locked share targets with byte-identical preview, session-local edits, OS-sheet-only mechanics, honest compose failure, sparse-entry degradation.

## Outcome

A drinker sees the exact text before handing it to the operating system for sharing.

## Requirements

- R1 (parent R35): Share entry point and data integrity — Share-Out entered only from Entry Detail; receives entry ID, re-reads from local store; flow reads entries only, never writes; session-local payload edits never touch the store.
- R2 (parent R36): Three share targets — radio targets: Tell a friend (default, pre-selected every open, no target memory) · Ask AI · find similar · Ask AI · buy this bottle; payload recomposes instantly and locally; buy-this-bottle disabled with inline reason "needs a logged name" when entry unnamed; session-local edits never carry across a target switch.
- R3 (parent R37): Payload composition (locked templates) — plain-text payloads composed locally from locked templates; `{category}` = `{origin} {type}`; friend artifact: verdict word in line 1 for all four verdicts, identity line omitted if unnamed (date joins intro), experience line ≤3 tags + answered slider poles only, silent omission of absent parts; AI find-similar and buy-this-bottle templates with verbatim anti-fraud instructions; payloads never contain notes, price, app name, attribution, links, hashtags, images; sparse-name note offers Edit link and recomposes on return.
- R4 (parent R38): Preview-is-the-promise — preview bubble labeled "EXACTLY WHAT SENDS:" is byte-identical to what the OS share sheet sends; nothing appended at send time; ✎ Edit makes bubble editable multiline, session-local, discarded on exit; whitespace-only edit quietly reverts to composed payload.
- R5 (parent R39): Share mechanics — Share… button never disabled; OS share sheet is the only send path and final target picker; no link generation, web preview, share history, inbound receiving, or in-app copy button; sheet dismissal not an error (compose state preserved); calm action-bar styling; send returns to Entry Detail with no toast; `ERR_SHARE_SEND_FAILED` does not exist.
- R6 (parent R40): Compose-failure handling — compose failure raises `ERR_SHARE_COMPOSE_FAILED` as full-page Quiet Error "This entry can't be read." + "Back to entry"; nothing sent, nothing lost.

## Constraints

Preserve the initiative's privacy, offline operation, accessibility and data integrity requirements. Keep test evidence separate from release authorization.

## Done when

- Share Entry Point & Three Targets meets the acceptance criteria in ticket 1.
- Locked Payload Composition meets the acceptance criteria in ticket 2.
- Preview-Is-the-Promise meets the acceptance criteria in ticket 3.
- Share Mechanics & Compose-Failure Handling meets the acceptance criteria in ticket 4.

## Boundaries

Current Android distribution is restricted to invited friends through supervised Google Play Closed testing (Alpha). Historical references to Internal testing are superseded. No release, audience expansion or iPhone work follows from this migration.

## References

- Parent — `_bmad-output/initiative-forgetfuldrinker/initiative-forgetfuldrinker.md`
- Scope and original criteria — `_bmad-output/initiative-forgetfuldrinker/archive-v6/epics.md`, Epic 6

## Notes

Retrospective optional.
