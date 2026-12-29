---
ticket: 3
type: feature
status: done
---

# Story 6.3: Preview-Is-the-Promise

Original build status: done

*Created by the canonical `bmad-create-story` leaf at worktree `/workspace/.worktrees/agent-6-3-preview-is-the-promise-20260920` (branch `agent/6-3-preview-is-the-promise-20260920`), base HEAD `911c7c9a3b2164c326e6a01b1f1d28939f60fd12` (= main/origin/main = post-6.2 merge bookkeeping). Executor route: opencode, model `synthetic/hf:zai-org/GLM-5.3-Flash`, effort null (frozen; policy 2026-09-15).*

## Story

As a user,
I want the preview to be the exact bytes that will send — no more, no less,
so that I can trust what I see before anything leaves my phone.

## Acceptance Criteria (verbatim from epics.md L1218–1223 at HEAD `911c7c9`; verified byte-identical to the epic-strategy pinned blob `8fe6ad5b` L1208–1225)

**Given** a composed payload from 6.2
**When** the preview renders
**Then** the bubble labeled "EXACTLY WHAT SENDS:" is byte-identical to the payload handed to the OS share sheet (contract test comparing both), and nothing is appended at send time
**And** ✎ Edit makes the bubble editable multiline with edits held session-local and discarded on exit, and a whitespace-only edit quietly reverts to the composed payload

**Out of scope:** send mechanics and failure handling (6.4).

## Requirements grounded (verbatim from epics.md L1214)

FR-38 (preview bubble labeled "EXACTLY WHAT SENDS:" (frozen verbatim — copy freeze; changing is a founder-level decision) is byte-identical to what the OS share sheet sends; nothing appended at send time; ✎ Edit makes the bubble editable multiline, session-local, discarded on exit; whitespace-only edit quietly reverts to the composed payload) · UX-DR9 (payload preview bubble built page-local).

## Interleave contract (verbatim from epics.md L1216)

TEA ATDD red-phase scaffolds before DEV — byte-identity, session-local-edit, and whitespace-revert tests exist and fail before implementation.

## Readiness gates (story-orchestrator assignment; verdicts recorded at creation)

1. **Acceptance coverage — PASS.** Both epics.md AC clauses (the `Then` and the `And`) plus the out-of-scope line are carried verbatim above, with the Requirements-grounded and Interleave-contract rows verbatim.
2. **Dependencies/eligibility — PASS.** Epic 6 is `in-progress` (sprint-status.yaml L325) with 6.1 `done` (PR 664) and 6.2 `done` (PR 665; landed `9a41a7d`; bookkeeping `911c7c9` = this base). 6.3 consumes the LOCKED 6.1/6.2 seams — the page-local `recompose` seam (`projectShareInputs` + `composeSharePayload` at the same triggers), the display-only `composedPayload` hold, and the structural reset — and must not fork any of them. 6.4 is out of scope and MUST NOT be implemented: the OS share-sheet invocation, the Share… action, and the pre-provisioned `errorShareCompose`/`errorShareComposeAction` pair (en.ts) stay UNCONSUMED by this story; `ERR_SHARE_SEND_FAILED` must never exist (AD-9).
3. **Change surface — PASS.** Body extension of `apps/mobile/app/entry/[id]/share.tsx` (preview bubble + session-local edit state over the byte-green 6.2 body — the chrome clause and all 6.1/6.2 arms stay intact); additive cells in `apps/mobile/src/strings/en.ts` + additive byte-pins in `apps/mobile/src/strings/content.test.ts`; page-local test files (`share.render.test.tsx` new arms + the sanctioned C01-4 re-pin; Node-lane additions only if a pin demands them). ZERO `packages/domain` edits (the composer is 6.2's, byte-green), ZERO `packages/ui-native` edits (the bubble is page-local per UX-DR9), zero schema/migration changes, no workflow files (owner-approved Actions pause), RQ-4.1 receipts/machinery untouched, `share-decisions.ts` byte-green.
4. **Independent failure modes + evidence cost — PASS (ownership recorded).** (a) Byte-identity drift (the preview rendering anything but the verbatim held payload — trim, normalization, label concatenation) → the AC's contract test (D1/D6). (b) Edit-state leakage across target switch / landing / focus-return / screen exit → the exhaustive discard arms (D3) over the locked structural reset. (c) Whitespace-only revert missing or announced → the quiet-revert arm (D4). (d) Frozen-label drift → CPIN byte-pin + `check-externalized-strings.sh` green. (e) 6.2 render-lane collision: `6.2-COMP-001 C01-4`'s in-test "zero payload bytes in the tree" negative now contradicts the rendered preview → the SINGLE sanctioned re-pin with an explicit 6.3 reason (assessed in Dev Notes §Sanctioned re-pin). (f) Zero-nag false trip by the new inline Edit affordance → `check-zero-nag-prompts.sh` run at implementation, green recorded (the 6.2 sparse-note precedent: user-initiated inline affordance, never a proactive prompt, never registered). (g) Accessible-name/merged-element drift on the toggle control → the house merged-element rule. Evidence cost: Node + render lanes only; NO device/browser lane; native assistive-technology traversal, native spoken output, and representative-ARM evidence stay pending/no-claim.
5. **Splitting check — PASS (no split).** One mechanism family: preview render + session-local edit over an already-locked seam, one screen, one copy-freeze surface. Nothing here is two independently shippable mechanisms or distinct journeys; the readiness splitting rule does not trigger.
6. **State-transition determination — `concurrency=false`; transitionTable=INCLUDED (recommended).** NOT a durability/concurrency feature: zero writes (the read-only invariant holds), zero persistence (no storage/route param/serializer/module memory — the edit dies with the screen), no queue, no cross-screen or shared state — the only async step is the established `cancelled`-flag re-read (read freshness, not durability). No APPROVED table is required before ATDD/coding; the compact table IS included below because the edit-mode machine has four distinct exit arms whose precedence the DEV/TEA leaves must share (Dev Notes §State-transition table).
7. **6.2-carried advisory disposition — RECORDED (resolver-closure identity pinning; LOW, non-blocking).** The advisory notes the composer's injected resolver closures (`typeLabelFor`/`originLabelFor`/`flavorLabelFor`/`dateFor`) are census-proven (W01-R: presence + value identity across all three targets) but their per-call resolution teeth are only partially pinned. 6.3's changed surface does NOT touch `sharePayloadOptionsFor` or the composer — the closures ride byte-green — so the pinning obligation does NOT activate here. 6.3 IS the advisory's named first user-visible surface (the preview renders composed output), which raises visibility but adds no resolver-teeth pins: the render lane's compose spy wraps the REAL composer, so the 6.3 byte-identity contract compares rendered bytes to REAL composed output. The advisory stays CARRIED to 6.4 unchanged — never dropped with the review packets, never silently promoted to remediation. Sibling carried advisories (r01 marker-corpus completeness; the two latent share.tsx guards) are likewise untouched by this story's surface and stay carried.
8. **Frozen-copy discipline — PASS (recorded).** "EXACTLY WHAT SENDS:" is FOUNDER-FROZEN verbatim (FR-38; epics.md L1214) — it MUST externalize into `apps/mobile/src/strings/en.ts` as a distinct additive key and byte-pin in `apps/mobile/src/strings/content.test.ts`; changing it is a founder-level decision and is FORBIDDEN at story level. The "✎ Edit" control bytes are AC-grounded (the epics name the control verbatim at L1214/L1223) — externalized as the share surface's OWN additive cells (distinct keys, never reused/reworded from the detail page's `entryDetailEditIcon`/`entryDetailEditLabel`), pinned the same way. No other user-facing copy exists in this story: the whitespace-only revert is SILENT (no announcement, no error, no invented copy), and no confirmation/done cell is invented (D2).
9. **Interleave contract — PASS (recorded).** TEA red scaffolds for the three named families — byte-identity (preview == held payload, contract test), session-local-edit (hold + discard arms), whitespace-revert (quiet revert) — must exist, be executed at least once (freeze-receipt rule — never carried committed-but-never-executed), and FAIL before DEV.
10. **Cheap structure checks — PASS.** Sizes at base: `share.tsx` 524, `en.ts` 397, `content.test.ts` 583, `share.render.test.tsx` 1431, `share-payload-wiring.test.ts` 315, `share-decisions.ts` 178 (byte-green). Expected growth: `share.tsx` +~80–150 (bubble + edit toggle + edit hold + revert); `en.ts` +~6–10 (3–4 additive cells); `content.test.ts` +~15–30; `share.render.test.tsx` +~150–260 (new arms + re-pin). Scope-growth observations: none beyond the named surfaces; no test wrappers were run in THIS creation task (no behavioral surface exists yet; no receipt).

## Tasks / Subtasks

- [x] Task 1 — TEA ATDD red scaffolds FIRST (AC: 1, 2; interleave contract)
  - [x] Commit red scaffolds for the three families — byte-identity (preview == the held payload, the contract comparison), session-local-edit (edit hold + the exhaustive discard arms), whitespace-revert (quiet revert) — and observe each FAILING through the truncated wrappers BEFORE implementation; execute each ≥1 time (a committed-but-never-executed scaffold is never carried as a freeze receipt).
- [x] Task 2 — Frozen label + control cells (AC: 1, 2; readiness gate 8)
  - [x] Additive `en.ts` cells (suggested keys, TEXT byte-frozen where founder-frozen): `sharePreviewLabel` "EXACTLY WHAT SENDS:" (FOUNDER-FROZEN — copy freeze, founder-level to change), and the AC-grounded control cells (suggested `sharePreviewEditIcon` "✎" + `sharePreviewEditLabel` "Edit", distinct keys — never reused from the detail cells). Byte-pin all of them in `strings/content.test.ts` (additive block; no digit tokens; the label's trailing colon is part of the frozen bytes).
- [x] Task 3 — Preview bubble over the held payload (AC: 1)
  - [x] Render the page-local bubble in the existing body after the radio rows (D5): the frozen label as display furniture OUTSIDE the payload (D6) + the payload text rendered verbatim from the page's held payload state. The `void composedPayload;` display-only hold is replaced by real rendering.
  - [x] The byte-identity CONTRACT TEST: the rendered preview payload bytes are byte-exact (including `\n` line breaks) equal to the compose spy's recorded return — the REAL composer through the existing requireActual seam; the label/control bytes are excluded from the comparison (D6). Pin the no-transformation negative: the render never trims, normalizes, or appends.
  - [x] Sanctioned re-pin: `6.2-COMP-001 C01-4`'s in-test "zero payload bytes in the tree" negative is re-pinned with an explicit 6.3 reason (Dev Notes §Sanctioned re-pin); every other 6.1/6.2 pin stays byte-green.
- [x] Task 4 — Session-local edit (AC: 2; D2/D3)
  - [x] ✎ Edit as a page-local mode toggle (merged-element house rule: the host is the only accessible element; children `accessible={false}`; platform minimum touch target; no announcement on mode change). Entering edit renders the bubble as a page-local multiline `TextInput` (the 4.7 edit.tsx notes precedent, `multiline`; NO DS text-field exists — verified) prefilled with the current payload value; no persistence of any kind.
  - [x] Toggling off with non-whitespace text commits the edit as the held preview + send value; the byte-identity contract re-proves on the edited value (the preview == the held post-edit text — AD-9 "post-edit text" bound to what the OS sheet receives).
  - [x] Exhaustive discard arms (D3): target switch, landing/param-change commit, focus-return commit, screen exit — in every arm the held edit resets and the next preview is the composer's output for the current (snapshot, target); edits NEVER carry across a target switch (the 6.1 structural reset).
- [x] Task 5 — Whitespace-only quiet revert (AC: 2; D4)
  - [x] A whitespace-only edit (trim removes every character; empty string included) evaluated at the edit-mode exit quietly reverts to the composed payload: the held edit is discarded, the composed payload is restored, no announcement, no error surface, no copy.
- [x] Task 6 — Negatives + gates (AC: 1, 2)
  - [x] Read-only invariant stays green (zero write-queue/draft/meta engagement — the C01-4 zero-write probe untouched); zero telemetry; the Edit affordance is user-initiated and never registered with the zero-nag registry — run `bash scripts/gates/check-zero-nag-prompts.sh` and record green; `bash scripts/gates/check-externalized-strings.sh` green.
  - [x] 6.4 boundary negatives: no OS-sheet invocation, no Share… action added, `errorShareCompose`/`errorShareComposeAction` unconsumed, no new route/param/serializer.
- [x] Task 7 — Verification + closeout (all ACs)
  - [x] Terminal lint/typecheck/format; Node lane + render lane green with positive authoritative totals (exit-zero zero-work is never accepted); 6.1/6.2 freeze suites byte-green except the single sanctioned C01-4 re-pin; integration wrapper green. NO device/browser lane; native assistive-technology traversal, native spoken output, and representative-ARM evidence stay pending/no-claim.
  - [x] DOX pass: extend the root AGENTS.md Share flow contract with the landed 6.3 preview-bubble contract; remove stale text; report any doc intentionally left unchanged. Story file Status → done is stamped at MERGE close (not by the implementation step).

## Dev Notes

### The locked 6.1/6.2 seams (consume, never fork — binding)

`apps/mobile/src/data/share-decisions.ts` (sha256 `95ca89c8…`, 178 lines) stays BYTE-GREEN through 6.3: `SHARE_TARGET_ORDER`, `entryIsUnnamed`, `decideTargetAvailability`, `projectShareInputs` (arity exactly 2; the returned projection ALIASES the held snapshot — 6.3 consumers must NEVER mutate a returned projection in place, the 6.1 w1 remediation record). The 6.2 composer `composeSharePayload` (single-pass `fillTemplateOnce`; the 18 frozen cells + consumed endpoint words) stays byte-green; the page's `sharePayloadOptionsFor(source)` builder and its resolver closures are UNTOUCHED by 6.3 (readiness gate 7).

`apps/mobile/app/entry/[id]/share.tsx` (sha256 `04bd001f…`, 524 lines) carries the locked page: ID-only doorway + landing read with `cancelled` suppression; `isReadableStoredRow` gate; the page-level fail-closed `TypeError` catch funnelling into the ONE 4.6 full-page `QuietError`; monotonic `firstReadLanded`; the synchronous `recompose` seam fired at open (default target), on every switch, and at every focus-return commit (D10) — `setRecomposedInputs(inputs); setComposedPayload(payload)` (L264–269); the `void composedPayload;` display-only hold (L456–457) that 6.3 REPLACES with real rendering; the sparse-name note (byte-green; coexists with the bubble per D5). The flow stays READ-ONLY with zero writes/telemetry/instrumentation.

**6.3's seam relationship:** 6.3 adds NO new seam trigger and NO new composition input — the preview and the edit hold are page-local DISPLAY state riding the existing seam commits. The edit hold never feeds back into the seam (recompose always consumes the snapshot alone — that identity IS the discard contract).

### Binding adjudications (readiness, committed at HEAD; "6.3-frozen" = semantics/copy choice flagged for founder visibility)

**D1 — What "byte-identical" binds in 6.3.** The preview bubble's payload bytes are byte-identical to the page's held payload state — the composed `composedPayload` (or the committed non-whitespace edit hold) — which is the SINGLE page-local value 6.4 will hand to the OS share sheet. "Nothing is appended at send time" is pinned at 6.3 as the no-transformation contract: the render consumes the held state verbatim (no trim, no normalization, no prefix/suffix), and the contract test compares the rendered payload bytes byte-exactly (including `\n`) against the compose spy's recorded return (the REAL composer through the existing requireActual seam). The sheet-invocation half of the negative ("what the sheet receives == this value, unmodified") completes as 6.4's hand-off proof consuming the SAME state — recorded boundary, not an omission: 6.3 owns the preview↔held-state identity; 6.4 owns the held-state↔sheet identity over the identical value. flaggedFounderLevel: false.

> Clause-allocation note (remediation wave 1, finding c1-clause-allocation-nuance; documentation only): AC clause (b)'s "byte-identical to the payload handed to the OS share sheet" decomposes across the 6.3-side contract arms C01-1/C01-3/C01-4 (the preview↔held-value identity) with the sheet half as 6.4's recorded hand-off over the SAME value — recorded in-test at the C01-1 comment block; no copy or behavior change.

**D2 — Edit-mode semantics.** "✎ Edit" is a page-local MODE TOGGLE on the bubble (entry and exit — the same control, the same externalized bytes; the AC names only "✎ Edit" and no separate Done cell exists, so inventing one would be uncited copy). Entering edit renders the bubble as a page-local multiline `TextInput` (the 4.7 edit.tsx notes precedent, `multiline`; no `text-field` DS component exists in `packages/ui-native` — verified) prefilled with the current payload value; while editing, the live text IS the preview. Toggling off with NON-whitespace text commits the edit as the held preview + send value (byte-identity re-proves on it); toggling off with whitespace-only text quietly reverts to the composed payload (D4). Rationale: "discarded on exit" binds the SESSION (the screen — FR-35's "session-local payload edits never touch the store"; AD-9's "preview-bubble edits are session-local"), never the toggle — an edit that could never survive within its own session would make the feature pointless; AD-9 explicitly binds POST-EDIT text to what the OS sheet receives, so a non-whitespace edit must be the sendable value within the session. flaggedFounderLevel: false (the AC's words are honored verbatim; the toggle detail is DEV-owned within these bounds).

**D3 — Discard arms (exhaustive).** The held edit resets and the next preview is the composer's output for the current (snapshot, target) in ALL of: (a) screen exit (unmount/route change — session-local state dies by construction); (b) target switch (the 6.1 structural reset — the seam recomposes from the snapshot alone; "edits never carry across a target switch"); (c) landing/param-change re-read commit (a new open — the default-target reset is the OPEN semantic); (d) focus-return re-read commit (D10 — the session left the screen; the return commits composed truth and the edit hold resets with it). No discard arm writes anything. flaggedFounderLevel: false.

**D4 — Whitespace-only definition and evaluation point.** Whitespace-only = the edited value's trim removes every character (empty string included). The evaluation point is the EDIT-MODE EXIT (toggle-off): mid-typing whitespace states never hijack live editing (a user clearing the field to retype must not be fought); at toggle-off a whitespace-only value quietly reverts to the composed payload — silent (no announcement, no error surface, no copy), and the held edit is discarded. A whitespace-only value never becomes the send value. flaggedFounderLevel: false.

**D5 — Bubble placement and sparse-note coexistence.** The bubble renders in the existing body after the radio rows (before/around the sparse-name note — exact visual order is DEV-owned within the existing body structure; one scroll container discipline of the page body is preserved as-is). The 6.2 sparse-name note stays byte-green and may coexist: the NOTE edits the ENTRY (via the existing `/entry/[id]/edit` route, push target and bytes unchanged); the bubble's ✎ Edit edits the MESSAGE text session-locally. Distinct controls, distinct semantics — never conflated, never merged into one control. flaggedFounderLevel: false.

**D6 — Display furniture is outside the payload.** The "EXACTLY WHAT SENDS:" label and the ✎ Edit control are page chrome, NEVER payload bytes: the byte-identity contract compares the payload TEXT only (label/control excluded from the comparison). This prevents the naive contract-test failure class of comparing the label into the payload, and keeps the composer's output the only thing the sheet can ever receive. flaggedFounderLevel: false.

### Sanctioned re-pin (the ONE collision with 6.2's render lane)

`6.2-COMP-001 C01-4`'s return-from-Edit test carries the in-test negative "zero payload bytes in the tree at 6.2 (display-only hold, never rendered)" (`share.render.test.tsx` L1171–1190: the recorded composer return AND its first line appear in no rendered Text child). 6.3's preview legitimately renders those bytes — the negative is RE-PINNED with an explicit 6.3 reason per the sanctioned re-pin convention (6.1→6.2 C01-3 precedent): the negative's intent (the payload rides the held state, never invented at render) is preserved by flipping it to the byte-identity positive (D1) — the rendered preview bytes EQUAL the recorded composer return exactly. Every other 6.1/6.2 pin (C01-3 focus-return discipline, C02-6 seam spy, W01-R options census, C02-7, the zero-write probe) stays byte-green; any further collision discovered at DEV is a recorded correction, never a silent weakening.

### Error-surface ownership (6.3 owns vs defers)

- 6.3 OWNS nothing new: a fail-closed composer/decision `TypeError` at any recompose trigger already funnels through the existing page-level catch into the 4.6 full-page `QuietError` arm (the held edit drops with the error arm — no partial body, never a crash at render).
- 6.3 DEFERS: send mechanics, the Share… action, sheet dismissal semantics, and compose-failure — `errorShareCompose`/`errorShareComposeAction` stay UNCONSUMED (6.4's arm; en.ts stays as-is for that pair); `ERR_SHARE_SEND_FAILED` must never exist (AD-9).
- No loading state, no skeleton, no pull-to-refresh, no toast anywhere (house rule); the whitespace revert is silent (D4); no announcement on mode change or revert (control state is the exposure; the bubble text itself is the honest surface).

### State-transition table (session-local edit machine; concurrency=false — no durability/concurrency facet, table included for shared DEV/TEA semantics)

| Current state | Event | Precondition | Next state | Persisted effects | Ordering/cancellation | Failure recovery | Proving test |
|---|---|---|---|---|---|---|---|
| read-only preview | tap ✎ Edit | readable snapshot + committed payload | editing (multiline TextInput prefilled with current payload value) | none — session-local | toggle is synchronous, page-local | n/a (no write) | render: toggle enters editing |
| editing | text change | — | editing (live text held page-local) | none | synchronous; the held text never feeds the seam | n/a | render: hold arm |
| editing | toggle ✎ off, text non-whitespace | — | read-only preview on the EDITED value (held preview + send value) | none | commit is synchronous | n/a | render: edited byte-identity arm |
| editing | toggle ✎ off, text whitespace-only | — | read-only preview on the COMPOSED payload (quiet revert; edit discarded) | none | silent — no announcement, no error | the revert IS the recovery | render: whitespace-revert arm |
| any | target switch | availability allows the target | read-only preview recomposed for the new target (edit discarded) | none | the seam recomposes from the snapshot alone (6.1 structural reset) | composer TypeError → existing 4.6 arm | render: switch-discard arm |
| any | landing / param-change re-read commit | readable row | read-only preview, default target, composed payload (edit discarded — a NEW open) | none | `cancelled` stale suppression; superseded commits drop nothing | gate failure → existing 4.6 arm | render: landing-reset arm |
| any | focus-return re-read commit (D10) | readable row | read-only preview recomposed for the HELD target (edit discarded — the session left the screen) | none | first-focus guarded no-op; `cancelled` suppression | gate failure → existing 4.6 arm | render: return-discard arm |
| any | screen exit (✕ / OS back / unmount) | — | state destroyed (nothing persists, nothing crosses a boundary) | none | nothing to cancel — zero writes by the read-only invariant | n/a | render: exit-discard / zero-write arms |

### Verified repo facts (read before writing — do not re-derive)

- `apps/mobile/app/entry/[id]/share.tsx` (524 lines, sha256 `04bd001f0c5f8e0ecadf13046e64e947f7b7dfe083f957e680f1dc9d3b7dee78`): the locked 6.1/6.2 body — state block L216–254, `recompose` seam L264–269, landing effect L314–344, D10 focus effect L346–383, `selectTarget` L392–407, chrome L409–418, arms L420–450, the `void` display-only hold L452–457, radio rows L463–498, sparse note L499–520. The 6.3 body edit replaces ONLY the `void` hold region + adds the bubble/edit toggle; every other region is byte-green.
- `apps/mobile/src/strings/en.ts` (397 lines, sha256 `b812d221…`): 6.1 share cells L200–203, 6.2 payload cells L219–238 (`shareSparseNameNote` L238), the `errorShareCompose`/`errorShareComposeAction` pair reserved for 6.4 (do not consume). New cells are additive; typed keyed lookup makes key typos compile errors.
- `apps/mobile/src/strings/content.test.ts` (583 lines, sha256 `ebd2196d…`): the 6.2 CPIN block region L473–496 (byte-exact, distinct, exactly-once, no digit tokens; consumed-cells guard convention) — 6.3 adds an additive block in the same convention.
- `apps/mobile/app/entry/[id]/share.render.test.tsx` (1431 lines, sha256 `d0df7c1d…`): the compose spy wraps the REAL `composeSharePayload` via `requireActual` (L1001–1009 — never stubbed), so recorded returns are real composed output; the C01-4 in-test payload-absence negative lives at L1171–1190 (the sanctioned re-pin target); C01-3 focus-return discipline and C02-6 seam-spy conventions are the house shapes to mirror.
- `apps/mobile/app/entry/[id]/edit.tsx` L971–981: the multiline `TextInput` precedent (notes — `multiline`, line breaks preserved, no placeholder).
- `packages/ui-native/src/components/`: NO `text-field` component exists (action-bar, bipolar-slider, bottom-bar, chip-group, cta-button, drill-in-header, global-header, quiet-error, section-label, verdict-selector) — the edit input is page-local per UX-DR9; do NOT create a DS component (extract-on-second-use never triggers here).
- sprint-status.yaml at base (sha256 `5b5c47fe…`): L325 `epic-6: in-progress`; L326–327 6.1/6.2 `done`; L328 `6-3-preview-is-the-promise: backlog`; `last_updated` mirrored in the L2 comment and the L44 field; `action_items` L406+ verbatim-preserved.
- epics.md Story 6.3 section (L1208–1225, sha256 `fd3a510b…` whole-file): verified byte-identical to the epic-strategy pinned blob `8fe6ad5b` for the 6.3 section.

### Failure modes watch list

- Byte-identity drift: any trim/normalization/label-concatenation between the held payload and the rendered preview breaks FR-38 — the contract test compares payload text ONLY (D6), byte-exact.
- Edit-state leakage: the held edit surviving a target switch, landing, focus-return commit, or screen exit violates FR-35/FR-36 — D3's arms are exhaustive; the edit hold never feeds the seam.
- Whitespace revert noise: an announcement, error surface, or invented copy on the revert is a violation — the revert is silent by AC.
- Copy invention: no Done/confirm cell, no helper text, no announcement copy — the AC's "✎ Edit" bytes and the frozen label are the story's ONLY new user-facing bytes (gate 8).
- Zero-nag false trip: the Edit affordance is user-initiated; if the gate ever flags it, the finding is recorded and dispositioned — never register it as a sanctioned prompt.
- Store-write drift: any write-seam engagement from the edit hold breaks the read-only invariant (the C01-4 zero-write probe stays green untouched).
- Compose-failure arm stolen early: wiring `errorShareCompose` before 6.4 pre-empts 6.4's honest-failure design.
- Freeze-suite drift: 6.1/6.2 pins are re-pinned ONLY with explicit 6.3 reasons; the single sanctioned C01-4 re-pin is enumerated above — anything else is a recorded correction, never silent.

### Testing requirements

- Interleave is binding: the three red families (byte-identity, session-local-edit, whitespace-revert) are committed, executed ≥1 time, and observed FAILING through the truncated wrappers before implementation.
- Render lane (`scripts/dev/test-unit.sh --render --filter=mobile`): the bubble renders the held payload verbatim (contract test vs the compose spy's recorded return — real composer); the label is display furniture outside the payload (D6); the toggle enters/exits editing; the multiline input is prefilled; non-whitespace commit becomes preview + send value; whitespace-only quiet revert; the exhaustive discard arms (switch/landing/focus-return/exit); the sanctioned C01-4 re-pin; zero-button-role census over non-control body content (the edit toggle is the only new control).
- Node lane (`scripts/dev/test-unit.sh --filter=mobile`): no new pure module is required (the whitespace predicate is page-local, D4); Node-lane additions only if a pin demands them (e.g., a wiring census extension) — `share-payload-wiring.test.ts` stays byte-green unless a 6.3 arm legitimately extends it.
- Gates at implementation: `check-externalized-strings.sh`, `check-zero-nag-prompts.sh`, `check-purity.sh` (untouched composer), integration wrapper; terminal lint/typecheck/format.
- NO device/browser lane; native assistive-technology traversal, native spoken output, and representative-ARM evidence stay pending/no-claim. OS font scaling never disabled; the multiline input carries an externalized accessible name.

### Previous story intelligence (6.2 done — sha256 per merge close; 6.1 done)

- 6.2 landed the composer + the display-only composed-text hold; its w1 remediation made template fills SINGLE-PASS (`fillTemplateOnce`) — stored user text containing token-shaped bytes stays byte-verbatim in the payload; the preview must render that output verbatim, never re-escape or re-interpret it.
- The render lane's compose spy wraps the REAL composer — the 6.3 contract test inherits real composed output for free; do NOT stub the composer in the contract arm.
- 6.2's w1 render census (W01-R) pins every recorded composer call's injected options object byte-identical to the frozen cells across all three targets — stays byte-green; 6.3 adds no composer call sites.
- Carried non-blocking LOW advisories from 6.2's close (all stay carried, never dropped, never silently promoted): resolver-closure identity pinning (dispositioned at readiness gate 7 — first user-visible surface is THIS story; closures untouched; stays carried to 6.4), r01 marker-corpus completeness (composer-internal; untouched), the two latent share.tsx guards (unreachable in current product UI; 6.3 does not reach them — the bubble rides the committed readable-snapshot state).
- 6.1's re-pin convention (explicit in-test reason, assertions byte-identical or intent-preserving) is the template for the single sanctioned C01-4 re-pin.
- Lane pattern to mirror: 6.2 close gates — unit 591/591, integration 71/71 == inventory, lint/typecheck, purity/externalized-strings/zero-nag green.

### Latest tech information

- Web research: NOT performed — zero new dependencies; every consumed API is a pinned repo-internal seam verified by direct read per the Context-Resolution Hierarchy (local artifacts first). No external API/SDK surface is introduced.

### Project Structure Notes

- Modified: `apps/mobile/app/entry/[id]/share.tsx` (body extension: bubble + edit toggle/hold/revert over the byte-green 6.2 body), `apps/mobile/src/strings/en.ts` (additive cells), `apps/mobile/src/strings/content.test.ts` (additive byte-pins), `apps/mobile/app/entry/[id]/share.render.test.tsx` (new arms + the sanctioned C01-4 re-pin).
- NOT touched: `packages/domain` (zero edits), `packages/ui-native` (zero edits — bubble page-local per UX-DR9), `apps/mobile/src/data/share-decisions.ts` + `share-payload-wiring.test.ts` (byte-green), `entry-read.ts`/`entry-update.ts`/draft/meta seams (read-only invariant), schema/migrations (none), routes/params (none), `.github/workflows/` (owner-approved Actions pause), RQ-4.1 receipts and machinery, Catalog/Palate surfaces, other worktrees.

### References

- [Source: epics.md pinned blob `git show 8fe6ad5b1c400d7b0d84c47220711ed5fa33acab:_bmad-output/initiative-forgetfuldrinker/archive-v6/epics.md` L1208–1225 — Story 6.3 (binding source; verified byte-identical to the worktree copy at HEAD `911c7c9`)]
- [Source: prd.md FR-38 (L513–518 region), FR-35/FR-36 (L485–501) — the session-local/read-only posture 6.3 rides; NFR-10 truth conditions (share-artifact byte-identity frozen on the same terms)]
- [Source: ARCHITECTURE §9 Share-out (AD-9) — OS sheet sole send path; preview-bubble edits session-local; "byte-identical" binds POST-EDIT text to what the OS sheet receives; `ERR_SHARE_SEND_FAILED` never added]
- [Source: `_bmad-output/project-context.md` — Constitution (zero telemetry/zero-nag/EN-only externalized copy/offline-always), share-out (AD-9), locked error codes, UX-DR6/DR9]
- [Source: implementation-artifacts/6-1-share-entry-point-three-targets.md (Status: done) — the locked page/chrome/funnel seams, the structural reset contract, w1 remediation record]
- [Source: implementation-artifacts/6-2-locked-payload-composition.md (Status: done) — the composer + display-only hold, D1–D10, the single-pass fill, W01-R census, carried advisories + merge close record]
- [Source: root `AGENTS.md` — Share flow contract (the recompose seam, `void composedPayload` hold, 6.4 boundary), merged-element house rule, frozen-copy discipline]
- [Source: apps/mobile/app/entry/[id]/share.tsx (04bd001f…); share.render.test.tsx (d0df7c1d…, spy L1001–1009, C01-4 negative L1171–1190); en.ts (b812d221…); content.test.ts (ebd2196d…); edit.tsx L971–981 (multiline precedent)] — all verified in this worktree at base HEAD `911c7c9`.

## Dev Agent Record

### Agent Model Used

`synthetic/hf:zai-org/GLM-5.3-Flash` (executor opencode, effort null — frozen route; requested = resolved)

### Debug Log References

- Final verification digests at implementation commit `f224427889b104b733c2065c7e303bf0a8a26849` (clean tree, `--force`): `/workspace/.git/implementation-loop-015/evidence/story-6-3-impl-{render,node,unit-full,lint-typecheck,gates,integration,smoke-precondition.log` + `story-6-3-impl-render-red-iteration.log` (the first post-implementation render run that exposed the scaffold-defect class).
- REMEDIATION WAVE 1 (2026-09-20, at base HEAD `aeff6394daa97f81f6fff04f42bfd9e1512b28c3`, tree clean): probe runs through the truncated render wrapper (`--render --filter=mobile --force`, 0 cached) — Run A baseline after arm insertion: `Tests: 1 failed, 535 passed, 536 total`, red-set = exactly `C02-4b` (the unpatched predicate commits a Cf-only edit — the arm's RED-first proof); Probe 1 (`setPreviewOverride(draft.trim())`, observed then reverted): `Tests: 2 failed, 534 passed`, red-set = exactly `C02-3a` + baseline `C02-4b`; Probe 2 (`setPreviewDraft(composedPayload ?? "")` at the prefill site, observed then reverted): `Tests: 2 failed, 534 passed`, red-set = exactly `C02-3b` + baseline `C02-4b`. Both mutations reverted byte-exact before the fix and commit.
- Worktree generated-state materialization receipt: `install-bmad.sh verify --workspace` → "BMAD toolchain assets present" (environment-only; no tracked change).
- Smoke: `PRECONDITION-MISSING` (dev build artifact absent in this worktree) — recorded, no claim, regression sanity only.

### Completion Notes List

- Landed the 6.3 preview bubble + session-local edit over the byte-green 6.2 seam: founder-frozen label as display furniture (D6), payload TEXT rendered verbatim from the single held value `previewOverride ?? composedPayload` (D1 — the value 6.4 will hand to the OS sheet), merged-element button-role ✎ Edit toggle (same control both directions, no Done cell), page-local multiline TextInput editor (4.7 notes precedent), non-whitespace commit verbatim with NO seam re-run, silent whitespace-only quiet revert at edit-mode exit (D4), and the D3 discard mechanism riding the recompose commit (triggers/arity/inputs byte-green; screen exit dies by construction). Zero writes/persistence/telemetry; the 6.4 compose-failure pair stays UNCONSUMED; `ERR_SHARE_SEND_FAILED` never exists.
- Lane totals (all positive, 0 cached): render 532/532 (34 suites) · Node 472/472 (48 suites) · full unit 593/593 · lint/typecheck 2/2 · gates (externalized-strings / zero-nag / purity) PASS · integration PASS (71 files). Smoke = PRECONDITION-MISSING (recorded, no claim).
- Nine recorded corrections/re-pins (never silent; full detail in `_bmad-output/test-artifacts/verification-story-6-3-implementation.md`): (1) `editorNodes63` get→query (UNSAFE_getAllByType throws on empty — zero-editor assertions unrunnable as scaffolded); (2) C02-1 carrier census admits the framework-forwarded Pressable a11y host layer (probe-verified; authored ✎/Edit children still pinned `accessible={false}`); (3) C03-3 button census admits the AC-owned button-role toggle (resolves the C02-1↔C03-3 scaffold self-contradiction in favor of the brief's positive "button role" pin; every other button-role node still fails); (4) C03-1 DS-directory path off-by-one fixed; (5) C03-4 zero-census get→query + query-before-unmount; (6) CPIN-6.3a distinctness: the founder-frozen label stays byte-unique, the AC-bound "✎"/"Edit" bytes capped at the named twin pair (entryDetailEditIcon/entryDetailEditLabel); (7) W01-2 sanctioned re-pin — the 6.2 display-only-hold clause retires with the story-mandated real rendering, hold teeth byte-green; (8) worktree BMAD materialization restored + pin-verified (environment-only); (9) the carried 6.2 resolver-closure advisory stays CARRIED to 6.4 unchanged.
- The dispatch's named census re-pins landed with explicit 6.3 reasons: 6.1 C02-8 and 6.2 C01-6 (onPress admission + button-role admission for the toggle).
- DOX pass: root `AGENTS.md` Share flow contract extended with the 6.3 preview-bubble clause and the stale 6.2 never-rendered clause updated; no other DOX surface changed (no child AGENTS.md exists for any touched path; no Child DOX Index changes).

### Remediation wave 1 record (2026-09-20; findings → dispositions)

- **[MEDIUM] c02-3-commit-verbatim-tooth-gap — FIXED (test-only).** New sanctioned post-plan arm `6.3-COMP-002 C02-3a` (explicit in-test reason; C02-5c/6.2-C01-3a-3b precedent): commits the PADDED non-whitespace marker `  6.3-EDIT-MARKER-B  ` and requires the EDITED bytes verbatim — padding included — as the single byte-identity carrier, with the trimmed variant asserted absent. Mutation-proven: probe `setPreviewOverride(draft.trim())` in `togglePreviewEdit` went red on EXACTLY `C02-3a` (render lane `Tests: 2 failed, 534 passed`, 0 cached) with all other arms green; reverted before commit.
- **[MEDIUM] c02-2-reentry-prefill-override-leg-unpinned — FIXED (test-only).** New sanctioned post-plan arm `6.3-COMP-002 C02-3b`: commits a non-whitespace edit, then RE-ENTERS edit and requires `editorNodes63()[0].props.value` to be the COMMITTED OVERRIDE (never a regression to the composed payload). Mutation-proven: probe `setPreviewDraft(composedPayload ?? "")` at the prefill site went red on EXACTLY `C02-3b` (`Tests: 2 failed, 534 passed`, 0 cached); reverted before commit.
- **[LOW, blocking-flagged] c1-clause-allocation-nuance — FIXED (documentation only).** Clause-allocation note added in-test at the C01-1 comment block (naming C01-1/C01-3/C01-4 as the 6.3-side decomposition and the 6.4 hand-off as the sheet half) and as a one-line note under Dev Notes D1. No copy changes to frozen cells; no production-code change; no assertion changes.
- **[ADVISORY] 6-3-w1-low-01-whitespace-only-zero-width-chars — FIXED in this wave (trivial).** Decision: fix (a U+200B/U+2060-only edit shipping as the "EXACTLY WHAT SENDS" value is a silent integrity gap; the fix is bounded). Production change confined to the whitespace-only CLASSIFICATION predicate in `share.tsx`: the new module-scope `isWhitespaceOnlyPreviewDraft` strips the full Unicode Cf format set before the trim test (explicit in-code reason; the commit path is untouched — a Cf char added to real content still commits that content verbatim, D2). New arm `6.3-COMP-002 C02-4b` proves a U+200B-only and a U+2060-only edit now quietly revert (silent, never the send value); the arm was RED-first against the unpatched predicate (`Tests: 1 failed, 535 passed`) and green after the fix. C02-4's existing arms stay byte-green (byte-green run confirmed in the final lane totals).
- **Wave verification (all `--force`, 0 cached, positive authoritative totals):** render lane 536/536 tests (34 suites) — final run at the fixed tree; Node lane 472/472; full unit 593/593; lint+typecheck (`turbo run lint typecheck --filter=mobile --force`) 2/2 (one biome format-only error on the inserted C02-4b block during the first lint run — scoped format fix, re-verified 0 errors, no semantic change).

### File List

- apps/mobile/app/entry/[id]/share.tsx
- apps/mobile/app/entry/[id]/share.render.test.tsx
- apps/mobile/src/strings/en.ts
- apps/mobile/src/strings/content.test.ts
- apps/mobile/src/data/share-payload-wiring.test.ts
- _bmad-output/test-artifacts/verification-story-6-3-implementation.md (new record artifact)
- _bmad-output/initiative-forgetfuldrinker/tickets/epic-share-tips-frida-can-act-on/tickets/story-preview-is-the-promise-plan.md (Tasks/Dev Agent Record only; Status untouched)
- AGENTS.md (root Share flow contract: 6.3 extension + stale-clause update)


## Original story contract

As a user,
I want the preview to be the exact bytes that will send — no more, no less,
so that I can trust what I see before anything leaves my phone.

**Requirements grounded:** FR-38 (preview bubble labeled "EXACTLY WHAT SENDS:" (frozen verbatim — copy freeze; changing is a founder-level decision) is byte-identical to what the OS share sheet sends; nothing appended at send time; ✎ Edit makes the bubble editable multiline, session-local, discarded on exit; whitespace-only edit quietly reverts to the composed payload) · UX-DR9 (payload preview bubble built page-local).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — byte-identity, session-local-edit, and whitespace-revert tests exist and fail before implementation.

**Acceptance Criteria:**

**Given** a composed payload from 6.2
**When** the preview renders
**Then** the bubble labeled "EXACTLY WHAT SENDS:" is byte-identical to the payload handed to the OS share sheet (contract test comparing both), and nothing is appended at send time
**And** ✎ Edit makes the bubble editable multiline with edits held session-local and discarded on exit, and a whitespace-only edit quietly reverts to the composed payload

**Out of scope:** send mechanics and failure handling (6.4).
