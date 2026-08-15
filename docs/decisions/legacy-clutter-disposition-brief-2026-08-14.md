# Legacy-clutter disposition brief (Paige prepares → Stirling rules)

- **Status:** RULED + EXECUTED 2026-08-15 — Stirling ruled: "add 'this was deleted' notes to those maps" (annotate, all three pockets). Annotations applied by the agent in the same session: ARCHITECTURE-SPINE.md sources line, addendum.md full-reference-stack bullet, design-artifacts 02-platform-requirements.md (Related link + stack-doc consequence), story 1.2 both "noted for the founder" notes (append-only close-outs + Change Log row). Epic-1 retro action #8 (owner: Paige; decision: Stirling) — complete.
- **Prepared:** 2026-08-14, from git history + repo state verified in-session. **Ruled/executed:** 2026-08-15.

## Verdict on the files themselves: disposition ALREADY EXECUTED

Commit `a3200a9` (2026-08-11 21:11Z, on `main`, ancestor of current HEAD):

> chore: remove superseded TravelSync stack doc and stale package.json.orig
> docs/architecture/technology-stack.md described the abandoned predecessor project
> (Convex/web/Sentry) — landmine for planning agents; canonical sources are the
> architecture spine + project-context.md. package.json.orig was BMAD-install vintage
> clutter. **Founder-directed deletions (2026-08-11).**

- `docs/architecture/technology-stack.md` (480 lines) and `package.json.orig` (5 lines): both deleted, both confirmed absent from the working tree and untracked at HEAD.
- The founder ruling IS therefore already on record (in `a3200a9`). This brief formalizes it for the retro ledger and surfaces the residual pointer debt.

## Residual debt for the ruling — three pockets

1. **Dead pointers in agent-consumed canonical sources** (the live landmine risk — these files are cited in the loop manual §5 kickoff shared-context block, so every future story session reads them):
   - `…/architecture-forgetfuldrinker-2026-08-02/ARCHITECTURE-SPINE.md` line 13 — sources list names the deleted doc.
   - `…/prds/prd-forgetfuldrinker-2026-08-02/addendum.md` line 25 — "remains the approved full stack."
2. **Dead pointers in dated design artifacts** (historical record, WDS vintage):
   - `design-artifacts/A-Product-Brief/02-platform-requirements.md` lines 14 + 28.
3. **Open loops in the closed Story 1.2 record** ("recorded twice in Epic 1 stories" per the retro):
   - `1-2-monorepo-skeleton-hygiene-gates.md` Dev Notes (line ~96): the technology-stack landmine "noted for the founder."
   - Same file Completion Notes (line ~201): `package.json.orig` "noted for the founder."
   Both were accurate when written (deletion landed the same day, outside story scope).

## Options for the ruling

- **Pocket 1 (recommend: annotate in place).** Append "(superseded TravelSync doc — removed 2026-08-11, `a3200a9`)" to both pointer lines. These are planning artifacts agents treat as canonical; a naked dead pointer sends future sessions hunting a deleted file. Annotation preserves history AND kills the landmine.
- **Pocket 2 (recommend: annotate, or leave historical).** Same one-line annotation is cheapest; leaving as-is is defensible since the design-artifacts tree is dated-of-record.
- **Pocket 3 (recommend: close-out annotation).** One appended line per note — "resolved 2026-08-11 via `a3200a9` (founder-directed deletion); retro action #8" — rather than editing the original sentences. Closed story files stay append-only.
- Alternative: leave everything (rule the historical-record principle absolute). Rejected-by-preparation note: pocket 1's pointers sit in loop-kickoff context; the landmine the founder removed in git form survives in citation form.

## Ruling (Stirling)

- Pocket 1: ☐ annotate ☐ leave ☐ delete pointer lines
- Pocket 2: ☐ annotate ☐ leave
- Pocket 3: ☐ annotate (append-only) ☐ leave
- Signature: __________________  Date: __________

*On ruling, Paige's owner-side execution (the annotations) is mechanical; sprint-status
action #8 flips to done.*
