# Story 5.5 — One-Time Milestone Suggestion: Readiness Analysis

Story: 5-5-one-time-milestone-suggestion (Epic 5; FR-34; NFR-2; UX-DR6)
Phase: readiness (step-1) · skill: none · route: primary-high (synthetic/hf:zai-org/GLM-5.3-Flash, effort null) · executor: opencode
Worktree: /workspace/.worktrees/agent-5-5-one-time-milestone-suggestion-20260919 · branch agent/5-5-one-time-milestone-suggestion-20260919 · base HEAD 0b884d0dc25c3c6956375455d8996184a8275256
AC source verified verbatim: `_bmad-output/planning-artifacts/epics.md` lines 1156–1164 (matches dispatch; "Given a catalog reaching Full View (10+)… zero-nag gate test… Out of scope: the backup setup flow (E7)").

## 1. Prerequisite evidence (exact quotes)

- `sprint-status.yaml` line 310: `  5-4-claim-to-catalog-navigation: done`
- `sprint-status.yaml` line 311: `  5-5-one-time-milestone-suggestion: backlog`
- No later Epic-5 story keys exist (grep `5-4|5-5|5-6|5-7` → only those two lines) — no later blocker.
- `_bmad-output/implementation-artifacts/5-4-claim-to-catalog-navigation.md` line 7: `Status: done`
- Worktree clean (`git status --porcelain` empty), HEAD == expected `0b884d0dc25c3c6956375455d8996184a8275256` == origin/main tip commit "Stamp Story 5.4 done with accepted merge ruling…".

## 2. AC → verification-surface map

| AC (epics.md 1156–1164) | Planned verification surface | Evidence lane / cost |
|---|---|---|
| Suggestion appears exactly once on first Full View (10+), dismissal persists as record-owned `meta` flag traveling in backup snapshots (founder-ruled 2026-08-05), never re-fires after restore; suppressed entirely when automatic backup already configured | Render: Full-arm suggestion mount + absence in other four states + suppression arm. Node: pure decision module + **real migrated SQLite same-runtime persistence arms** for the persisted flag (read-after-write, re-open/persistence, restore-shaped re-open) — never component-simulation-only for the flag | `scripts/dev/test-unit.sh --filter=mobile` (Node lane); `scripts/dev/test-unit.sh --render --filter=mobile` (render lane). TEA ATDD red scaffolds (show-once / suppression / deep-link / zero-nag) exist and FAIL first; a committed scaffold counts as a freeze receipt only after ≥1 execution |
| Deep link routes to the Settings route (exists from 2.4; E7 cross-epic note, not a blocked dependency) | Render probe: CTA press pushes exactly `/settings` with no params (catalog `catalogEmptyRestoreLink` precedent, `router.push("/settings")` at `catalog.tsx:313`); route file `apps/mobile/app/settings.tsx` confirmed present | Render lane |
| Zero-nag gate proves this is the ONLY proactive prompt in the product | New structural gate `scripts/gates/check-zero-nag-prompts.sh` + `scripts/gates/lib/check-zero-nag-prompts.mjs` | `scripts/dev/test-integration.sh` auto-picks via `check-*.sh` glob; direct gate runs for `--selftest`/`--plant` proof |
| Out of scope: E7 backup setup flow | No route/body work under `app/settings.tsx` beyond zero edits | — |

No device work in this story phase. No browser matrix. No new workflow registration (owner-approved Actions pause).

## 3. Change surface (exact candidate paths)

1. `apps/mobile/app/(tabs)/palate.tsx` (563 lines) — Full View arm (`activeDecision.state === "full"` inside the `palate-derivation-result` container, `PalateClaimsBody` sibling) owns the suggestion banner. Gate reads ride the existing recompute (`runRecompute` + `epochRef` stale suppression, recompute on EVERY open mount+focus) — the one-time gate is re-read from persisted meta per epoch, never module-level memory. 5.2/5.3/5.4 chrome, hold rule, and `palate-patterns`/`palate-tallies` separation stay byte-green.
2. `apps/mobile/src/data/milestone-suggestion.ts` (NEW; mirrors the 2.4 `src/navigation/first-open.ts` precedent — type-only `import type { MetaStore }`, node-safe, meta-row name constants + read predicate + exactly-once write): owns the two meta-row names, eligibility/suppression/dismissal read logic, and the idempotent dismissal write. Pure decision core stays copy-free; visible copy stays in the strings table.
3. Store/meta seam — **no schema migration needed**: `meta` { key TEXT PK, value TEXT } exists since 2.3 (`apps/mobile/src/data/meta.ts`, 52 lines; table in `apps/mobile/src/data/schema.ts` lines 39–42; chain `apps/mobile/src/data/migrations/chain.ts` steps 1–2, append-only drizzle-mirror convention). Migration convention = **runtime-created consumer keys, seeded-empty table** (`META_SEED_ROWS = []`): 2.5 `taxonomy_versions` and 2.4 `first_open_done` (`apps/mobile/src/navigation/first-open.ts`, `FIRST_OPEN_META_KEY = "first_open_done"`, value pinned `"1"`, exactly-once write) are the binding precedents. Writes ride `StoreRuntime.meta` (`connection.ts` lines 196–202, 395–398: direct `runAsync` upsert, `ON CONFLICT("key") DO UPDATE`; the FIFO `writeQueue` is entry/draft-job machinery, not bookkeeping). `schema.ts` lines 11–18 already pin the founder-ruled split: record-owned = the FR-34 milestone-dismissed flag (5.5, travels); device-local = backup folder reference, last-backup timestamp, `taxonomy_versions`, `first_open_done`.
4. Strings table `apps/mobile/src/strings/en.ts` (327 lines; palate block ~146–155) — additive frozen cells (UX-DR6, verbatim): suggestion headline "Your palate is taking shape — protect it" and CTA "Set up automatic backups" (distinct keys, never reusing `palateNearEmptyLogCta`), pinned verbatim in `strings/content.test.ts`. Zero-nag accessible names per house convention.
5. `scripts/gates/check-zero-nag-prompts.sh` + `lib/check-zero-nag-prompts.mjs` (NEW) per `scripts/gates/AGENTS.md`: wrapper parses nothing (`exec node lib/…`); `--selftest` closed cases with positive `checked=N`; `--plant` arms FAIL non-zero with named `VIOLATION:` naming the planted offender, never the sanctioned surface; non-vacuous counters; scan scope = production app sources + `packages/ui-native/src`, excluding test/mock files; fail-closed whitelist bound to REAL surfaces; **NO** `.github/workflows/` registration (pause preserved).
6. Zero packages/domain edits (domain stays store-free/copy-free); zero `packages/ui-native` edits expected (CtaButton is copy-free with `empty-state`/`page-action` variants; note the exactly-one-primary-per-screen rule is satisfied — the Full arm currently renders no CTA).

## 4. Failure modes (independent analysis)

(a) **Restore-travel semantics.** The dismissal flag is record-owned: a restored snapshot carries it, so the suggestion never re-fires after restore. Today no snapshot serializer exists (E7/7.2); 5.5 proves the PERSISTED-ROW semantics (real migrated SQLite: write flag → fresh re-open/persistence arm), while the travel proof is 7.2's compose-on-the-split obligation already pinned in `schema.ts` lines 11–13. Residual flagged in §6/§8.

(b) **Re-fire across recompute.** The 5.2 page recomputes on EVERY open (mount + focus). The one-time gate must read the persisted meta flag per epoch inside `runRecompute` — never a module-level boolean, never a page-local untracked memo (both would re-fire after process restart or hide the first show). Stale epoch must never commit a dismissal or render from a superseded read.

(c) **Suppression seam (decision — see §7).** "Automatic backup is already configured" must be readable TODAY while E7 owns no control. Proposed E7-owned device-local meta key, 5.5 read-only.

(d) **Zero-nag classification honesty.** Two production `Alert.alert` sites exist (`app/log/new.tsx`, `app/entry/[id]/edit.tsx`) — both OS discard confirms triggered by an explicit user action (user-initiated exit gate), NOT proactive prompts. A naive "any Alert = nag" scan would fail honestly-green products; a naive "no scan" would pass planted nags. Gate design: locked positive registry enumerating every sanctioned prompt surface with its user-initiated trigger justification (5.5 suggestion site once implemented + the two discard confirms), plus zero-match detectors for proactive-prompt API classes (in-app review/rating, push/notification scheduling, badge counters, badge-number props, timers-delayed prompts). Any prompt-shaped surface NOT in the registry fails closed. Planted arms prove both directions.

(e) **Meta read failure.** A failed meta read must NOT invent a dismissal and must NOT show the suggestion (cannot know dismissed-state); the body's own `errorStoreRead` arm owns the surface; the decision defers to the next successful read — "exactly once" is preserved because the first SUCCESSFUL Full View read that finds not-dismissed + not-configured shows it once.

(f) **Dismissal write failure.** Write failure = not persisted; suggestion stays visible (no false suppression, no silent flag loss); retry only via further user action (no auto-retry — NFR-2).

## 5. State-transition table (persisted one-time flag)

States: **S0** = unsuggested (dismissal flag absent), **S1** = suggested-dismissed (flag `"1"`). Suppression key is an orthogonal input evaluated first. Precedence: suppression (backup configured) > dismissal > eligibility (Full View + read success).

| # | Current | Event / precondition | Next | Persisted effect | Proving test |
|---|---|---|---|---|---|
| 1 | S0, not suppressed, read ok, `state=full` (≥10) | Full View render, flag absent | S0 (shown once) | none (display only) | Render: banner mounts in Full arm only; Node: eligibility decision unit |
| 2 | S0, shown | User dismisses | S1 | `meta.set(dismissal,"1")` idempotent upsert | Node real-SQLite: read-after-write; re-open stays hidden |
| 3 | S0, shown | User taps CTA | S0 (unchanged) | none — push `/settings` is NOT a dismissal | Render: push probe; returning still shows |
| 4 | any, suppression key present (`"1"`) | Any render | unchanged | none | Node: suppression wins over both S0 and S1 |
| 5 | S1 (restored snapshot carries flag) | Full View render | S1 (hidden) | none | Node real-SQLite restore-shaped re-open: never re-fires |
| 6 | S0 via snapshot WITHOUT flag (pre-5.5/fresh restore) | Full View render | S0 (may show once) | none | Node: eligibility recomputed from persisted truth only |
| 7 | any, meta read rejects | Recompute epoch fails | unchanged (NO suggestion, NO write) | none — never invent a dismissal | Node failure arm + render: errorStoreRead arm owns surface |
| 8 | S0, read ok, `state ≠ full` (0/1–2/3–9/derive-failed) | Render | unchanged | none | Render census: banner absent in all four non-Full arms |
| 9 | S1 or S0, every subsequent open/focus | Recompute re-read | persisted truth only | none | Render: focus-return probe re-reads persisted flag (no module memory) |
| 10 | S0, shown, dismissal write rejects | User dismisses, write fails | S0 (stays shown) | none (flag still absent) | Node: write-failure arm; next open re-shows; retry only user-initiated |
| 11 | any epoch superseded | Stale commit lands late | discarded | none — cancelled epoch never writes/renders | Node epoch probe (5.2 precedent) |

Retry bounds: dismissal write retries only on user action (row 10); no auto-retry, no re-scheduling (NFR-2). Cancellation/abort: epoch stale suppression (row 11). Failure recovery: rows 7/10 — read failure defers, write failure holds visible, neither invents nor erases persisted truth.

## 6. Suppression-seam decision

- **Dismissal flag (5.5 owns write):** key `milestone_backup_suggestion_dismissed`, value pinned `"1"` (TD-9 sentinel precedent), record-owned per `schema.ts` lines 11–15 — travels in 7.x backup snapshots, never re-fires after restore. Idempotent exactly-once write via `StoreRuntime.meta.set` (2.4 `first-open.ts` precedent shape).
- **Suppression key (E7 owns write; 5.5 read-only):** key `backup_auto_configured`, value `"1"` when automatic backup is configured; **absent = not configured**. 5.5 calls only `meta.get` — no write, no seeding, no schema change. Rationale for device-local class: `schema.ts` line 16 already classifies the backup folder reference and last-backup timestamp as device-local; automation-configured is the same device-setting class — a restored snapshot must not silently re-enable automatic backups on a new device, while the DISMISSED decision is a record-level choice that must travel. Absence-reads-as-not-configured is the minimal E7-compatible seam: E7 adds the write side with zero migration and zero contract change; until E7 lands the key is always absent so the suggestion behaves correctly for every current user.
- **Flagged for implementation step:** the record-owned/device-local split lives in `schema.ts` prose with no machine-checkable key-naming convention; 7.2's snapshot serializer needs a discoverable rule. Implementation should pin both key names into the `schema.ts` split comment (additive) and the root AGENTS.md Palate contract gains a 5.5 clause in the DOX pass. Not a readiness blocker.

## 7. Evidence cost summary

- Node lane (`test-unit.sh --filter=mobile`): decision-module units + real migrated SQLite persistence arms (pattern: `meta.test.ts`, `draft-sqlite.atdd.test.ts`) for flag rows 2/4/5/7/10.
- Render lane (`test-unit.sh --render --filter=mobile`): Full-arm mount, four-state absence census, deep-link push, focus re-read, suppression render (pattern: `palate.render.test.tsx`).
- Gate: new `check-zero-nag-prompts` auto-picked by `scripts/dev/test-integration.sh` glob; `--selftest` + planted arms proven explicitly when built.
- Frozen copy pinned in `strings/content.test.ts`. Zero device, zero browser, zero install, no test suites run in this readiness phase.

## 8. Split judgment

**One unit — independently shippable.** Single mechanism (one page arm + one decision module + two meta keys + one gate + four-ish string cells); no concurrency/oversize risk; no schema migration; E7 dependency is a recorded cross-epic note (the link points at an existing route; the backup control is out of scope). No reviewed split proposed.

## 9. Structure checks (numbers; no suites run, nothing installed)

- Line counts: `palate.tsx` 563 (largest page — 5.5 must add a bounded banner arm; keep logic in the decision module), `palate-evidence.ts` 376, `en.ts` 327, `palate-read.ts` 102, `schema.ts` 75, `meta.ts` 52, `catalog-claim-intent.ts` 51, `first-open.ts` 40. New decision module expected ≤ ~80 lines on this norm.
- Module boundaries: decision module store-seam-adjacent with type-only `MetaStore` import (node-safe, `first-open.ts` precedent); zero `packages/domain` edits; no import cycles (page → decision module → meta type only).
- Zero-nag baseline scan: zero proactive-prompt API matches in production sources today (only mock file hit, excluded by scope); two sanctioned user-initiated discard-confirm sites enumerated for the registry.
- Settings route exists (`apps/mobile/app/settings.tsx`); `/settings` push precedent at `catalog.tsx:313`.

## 10. DOX pass

Artifact path `_bmad-output/implementation-artifacts/` has no child AGENTS.md (verified by listing); root AGENTS.md governs. Readiness analysis changes no durable contract — docs intentionally unchanged; the implementation step owns the additive `schema.ts` split-comment pin and the root AGENTS.md Palate-contract 5.5 clause (§6).
