---
mode: story-delta
runScope: story-delta
story: 7.6
storyKey: 7-6-exhaustive-settings-page
runKey: story-7-6
status: design-complete
workflowStatus: completed
updated: 2026-09-23
sourceHead: 8839b843f2543d39ccb9bb3585431c286cd216c3
recordedAtHead: 8839b843f2543d39ccb9bb3585431c286cd216c3
storySpec: _bmad-output/implementation-artifacts/7-6-exhaustive-settings-page.md
storySpecSha256: 6febae00cfa2372f5df0c4f458060ebee57c69c68227850859fbece813e772d9
epicStrategy: _bmad-output/test-artifacts/test-design-epic-7.md
epicStrategySha256: f1ec38ce44609600b1388d826f11fa621b5eb2660f272df48af60d1233f7395b
epicStrategySourceHead: af019785
artifactPath: _bmad-output/test-artifacts/test-design/test-design-story-7-6.md
pinnedInputs:
  - "_bmad-output/test-artifacts/test-design-epic-7.md @ f1ec38ce44609600b1388d826f11fa621b5eb2660f272df48af60d1233f7395b (dispatch READ FIRST input; reused epic strategy — sha byte-identical to the sha the 7.1–7.5 deltas pinned, so the shared risk/env/fixture strategy is the same authored state consumed unchanged; hash re-verified at this dispatch HEAD. This delta consumes its shared risks E7-R09/E7-R05, environments L119–131, specialist rows L194–200, test levels L191, and test rows 7.6-COMP-001 (L168, P1) + E7-REG-001 (L169) — referenced, never weakened)"
  - "_bmad-output/implementation-artifacts/7-6-exhaustive-settings-page.md @ 6febae00cfa2372f5df0c4f458060ebee57c69c68227850859fbece813e772d9 (dispatch READ SECOND story spec; Status: ready-for-dev; its `## FR-49 exact-inventory map`, `## Deliberate-absence negative inventory`, `## Status-row announcement — the frozen format and the RECORDED DELTA`, `## Frozen-copy plan` (incl. the RECORDED COPY-TABLE GAP), `## NFR-10 literal-truth audit`, the readiness-gate verdicts, and Tasks 1–5 are binding)"
  - "design-artifacts/C-UX-Scenarios/05-cole-protects-the-record/5.1-settings-data/5.1-settings-data.md @ ed5c771563e75ff6977e3d63b6a4c9081a911281f9179563b1c9302eb12979ad (dispatch READ THIRD page-spec input: L184–188 section 4 About/privacy + Send feedback; L194–198 the states table incl. section-4 'Always' presence; L202 the component-states row — feedback `default, pressed` ONLY; L211 OBJ-5.1-11 the mailto: handoff; L233–234 the frozen announcement format + ✓ decorative-adjacent; L246–262 the verified copy table — OBJ-5.1-10 and OBJ-5.1-11 bytes re-verified byte-verbatim this session, U+2192 confirmed)"
  - "design-artifacts/C-UX-Scenarios/05-cole-protects-the-record/5.1-settings-data/Sketches/5.1-settings-data-ascii-v1.md @ b28cfab1fd221d8257fcd6ec037d40c868ed74a8def98aa24cebc8688670d992 (the section-4 structure authority: L37 'ABOUT' caps label + L43 'Send feedback →' — founder-confirmed 2026-08-01 without revisions per spec L301; the copy-table-gap disposition binds here, never to invented bytes)"
  - "Root AGENTS.md — 'Backup engine & one-time setup contract' (the 7.1–7.5 binding contracts this page assembles: consumed seams, zero-nag registry EXACTLY its recorded entries, frozen-copy/CPIN discipline, pending/no-claim boundaries) + 'Token-Optimized Agent Protocol' (wrapper lanes)"
canonicalSourceCrossChecks:
  - "Repo seams verified at dispatch HEAD 8839b843 (grounding only — no product edits made): `apps/mobile/app/settings.render.test.tsx` L284 `OUT_OF_SCOPE_LABELS = [\"About\", \"Send feedback →\"]` (the 7.6 sanctioned re-pin site) · L569 the C01-7 anchor with the 7.3/7.4/7.5 explicit-reason re-pin chain (7.6 appends the same shape) · `apps/mobile/app/settings.tsx` L385 `announceStateB(timestamp, displayName)` (the composition the recorded delta binds) · `apps/mobile/src/strings/en.ts` L447–449 (the ✓/colon visible cells — byte-green per CPIN-7.1a) · `apps/mobile/src/data/backup-relative-date.ts` L106 `composeBackupLastBackupLine(storedIso, nowIso, lastBackupTemplate)` — the template is CALLER-OWNED, so the colon-free announcement composition needs zero byte edits there · `Linking`/`openURL`/`mailto` ABSENT from `settings.tsx` production code today (verified this session; the story spec verified app-wide at creation) · the four gates present: `scripts/gates/check-externalized-strings.sh`, `check-network-ban.sh`, `check-purity.sh`, `check-zero-nag-prompts.sh`"
specialistTags: [accessibility, shared-api, security-privacy]
acceptanceTestCount: 28
acceptanceInventory: [7.6-COMP-001, E7-REG-001]
---
# Story 7.6 Test Brief — Exhaustive Settings Page (FR-49 Exact Inventory, Deliberate Absence, Literal Truth)

Inputs are the Story 7.6 specification (`Status: ready-for-dev`, sha256-pinned above) and the Epic 7 strategy bound by the hash above — dispatch-mandated inputs ONLY (plus the page-spec/sketch artifacts and verified repo seams for grounding, listed above). This delta elaborates the strategy's `7.6-COMP-001` (L168, P1 — the exhaustive FR-49 inventory + negative inventory + NFR-10 literal-truth audit + 5.1 copy table verbatim) and `E7-REG-001` (L169, the freeze/regression fence), the 7.6 risk-tag row (L100: `accessibility` + `shared-api` + `security-privacy` active; `external-integration`/`migration-data` inactive — no new OS seam, no new data format), and the L191 test-levels row ("Render inventory + negative inventory + literal-truth audit"), without weakening any of them — the strategy's inventory rows are the planned floor, never the ceiling. Every case below is **PLANNED**: this brief makes no implementation, execution, NFR, or release verdict, and runs no test. `test-design-epic-7.md`, the story spec, the page spec, the sketch, `epics.md`, and `sprint-status.yaml` remain byte-for-byte untouched (the epic strategy hash re-verified after this write); no progress checkpoint is written (story deltas write none — the 7.1–7.5 delta precedent). **Dispatch-path record:** this delta's artifact is the dispatch-MANDATED path `_bmad-output/test-artifacts/test-design/test-design-story-7-6.md`; the dispatch run key `story-7-6` is owned by this delta (registered in this header); the epic run key `epic-7` and the epic progress checkpoint are untouched.

Story 7.6 is an **ASSEMBLY + COMPLETION** story (the story spec's founding note): the settings page already carries 7.1's State A→B setup + status row, 7.3's Change folder, 7.4's Export (section 3), and 7.5's Restore (section 3) — all consumed byte-green, never forked. 7.6 adds ONLY: (1) section 4 About — the privacy statement verbatim + the `Send feedback →` mailto: text link (RN core `Linking.openURL`, zero dependency churn); (2) the status-row SR announcement recomposed in the EXACT frozen format (composition-only; the visible row's cell bytes stay byte-green); (3) the ATDD evidence families themselves. `concurrency=false` per the story spec's readiness gate 6 — NO new persistence, NO new state machine, NO new state-transition table (the T-Q1…T-Q7 spine and every 7.x seam are consumed, never re-derived; no durability/concurrency ATDD trigger fires). Out of scope (binding): store listing content (release machinery owns it), any settings beyond the FR-49 inventory (founder-level to extend), native device evidence (the invocation-seam boundary, E7-R11).

## Runtime / persistence-arm determination (explicit — dispatch-shaped)

The **component render lane is the dominant level** (`scripts/dev/test-unit.sh --render --filter=mobile`): 7.6's evidence is presence/absence/semantics over the assembled page — the existing `settings.render.test.tsx` route suite (2434 L at creation HEAD) is the host, the C01-7 out-of-scope probe is the planted-liveness precedent, and the `AccessibilityInfo.announceForAccessibility` recorder spy is the announcement oracle. Injected doubles remain correct harness practice for the picker/proof/save-sheet/document-picker seam doubles already established by 7.1–7.5 (consumed arm shapes; no new port). The **plain-Node lane** (`scripts/dev/test-unit.sh --filter=mobile`) owns the announcement-composition pure arms beside `backup-relative-date.ts` (the frozen-format segments compose from committed truth; absent/malformed never composes) — pure, store-free, RN-free. **Static/structure lanes** own the byte pins (CPIN-7.6a/b), the four gates, the zero-churn check, and the never-widened seam scans. **Integration is NOT a 7.6 level**: no new store seam, no new transaction, no new meta key — the real-SQLite integration rows stay 7.1–7.5's, rerun as regression under E7-REG-001 only. **No device lane is authorized** (strategy L129): OS mail-app handoff presentation, native AT traversal, spoken output, and representative-ARM stay pending/no-claim obligations — the mailto: intent is render-provable at the `Linking.openURL` seam, never relabelled as native evidence (E7-R11).

## Frozen AC text (preserved verbatim — no AC dropped, no AC rewritten)

- **AC1 (Given all protection machinery from 7.1–7.5 / When the settings page is assembled / Then):** it contains exactly the FR-49 inventory — backup folder control (State A) / status row + Change folder (State B), Export a copy now, Restore from backup, Send feedback (mailto:), About/privacy statement — rendered on the 2.1 chrome with the status row page-local (UX-DR9), one SR announcement in the frozen format ("Backed up. Last backup today, 21:14. Folder: {name}"), and ✓ never carrying meaning alone. **And** a negative-inventory test proves the deliberate absences: no account section, cloud-brand picker, backup-frequency control, notifications section, telemetry toggle, backup-health score, encrypted-backup option, or push notifications.
- **AC2 (Given the assembled page / When the 5.1 copy table is verified / Then):** every frozen string renders verbatim, and a literal-truth audit (NFR-10) maps every claim on the page to the behavior that keeps it true — evaluated against NFR-10's stated truth conditions (the app never transmits; a cloud-synced Backup Folder is user-side behavior disclosed by "in a folder you choose") — recorded as the page's shipping gate.
- **Out of scope:** store listing content (release machinery owns it), any settings beyond the FR-49 inventory (founder-level decision to extend).

AC IDs ride the story spec's hash-bound mapping (readiness gate 1; consumed, not re-derived): **AC1** → 7.6-COMP-001 (the exact-inventory census + the frozen-format announcement arms + the ✓-never-alone arms + the EIGHT-item negative inventory); **AC2** → 7.6-COMP-001 (verbatim-copy arms) + CPIN-7.6a/b + the NFR-10 literal-truth audit as the SHIPPING GATE. **E7-REG-001** reruns every byte-green fence after the app-surface change. The interleave contract (epics L1371, verbatim): TEA ATDD red-phase scaffolds BEFORE DEV — the exact-inventory, deliberate-absence, literal-truth, frozen-copy, and announcement-format families exist and FAIL before the page is assembled, each executed ≥1 time through the truncated wrappers (never carried committed-but-never-executed — the standing record convention).

## Part (a) — FR-49 EXACT-INVENTORY census + the deliberate-absence negative census (7.6-COMP-001; E7-R09)

The positive census proves EXACTLY the FR-49 inventory (nothing beyond; armed both directions per the story spec's failure mode (d)) over every settings state; the EIGHT-item negative census proves the constitution's deliberate absences; the planted matcher probe keeps both never-vacuous. Level: Component render (`scripts/dev/test-unit.sh --render --filter=mobile`). Risk: E7-R09.

The SIX-item FR-49 inventory the census must prove exactly (consumed verbatim from the story spec's FR-49 exact-inventory map; every item rides an EXISTING 7.1–7.5 surface byte-green except the two section-4 items):

| # | FR-49 item | Page surface | Story | Census arm |
|---|---|---|---|---|
| 1 | Choose a backup folder (State A) | `settingsBackupChooseFolderCta` — section 2 primary (DS cta-button page-action) | 7.1 | W46-1 |
| 2 | Status row + Change folder (State B) | `settingsBackupStatusTitle`/`settingsBackupLastBackupTemplate`/`settingsBackupFolderTemplate` + `settingsBackupChangeFolderLabel` — section 2 page-local composite (UX-DR9) | 7.1/7.3 | W46-2 |
| 3 | Export a copy now (+ transient "Copy saved ✓") | `settingsExportCtaLabel`/`settingsExportSavedLabel` — section 3 (DS cta-button page-action SECONDARY) | 7.4 | W46-1/W46-2 |
| 4 | Restore from backup | `settingsRestoreCtaLabel` — section 3 (DS cta-button page-action SECONDARY) + gate/C/D overlays | 7.5 | W46-1/W46-2/W46-3 |
| 5 | Send feedback — mailto: intent | `Send feedback →` (OBJ-5.1-11) — section 4 text link + the RN core `Linking.openURL` handoff | **7.6** | W46-1/W46-2/W46-3/W46-11..14 |
| 6 | About/privacy statement | `This app collects no data. Everything stays on your device and in your backup folder.` (OBJ-5.1-10) — section 4 text block | **7.6** | W46-1/W46-2/W46-3/W46-16 |

| Row | Atomic scenario | Level | Risk |
|---|---|---|---|
| W46-1 | State A exact-inventory census: sections 1/2(setup)/3/4 present; the FR-49 controls EXACTLY — `Choose a backup folder` (7.1 primary), `Export a copy now` (7.4 secondary), `Restore from backup` (7.5 secondary), the section-4 privacy statement + `Send feedback →` — and NOTHING else renders beyond the inventory map's rows (every rendered text/control maps to a FR-49 row or its frozen cells). | Component render | E7-R09 |
| W46-2 | State B exact-inventory census: the status row (✓ title + relative line + folder line, the frozen cell bytes) + `Change folder` replace the State-A setup control; sections 3/4 unchanged; the census's "exactly" side holds. | Component render | E7-R09 |
| W46-3 | Section-4 presence through EVERY state: State E (spinner on the invoked write control) and the temporary gate/C/D panels — the overlays replace sections 2–3 ONLY (spec L120); section 4 is present "Always" (spec L118/L194–198) and the feedback control stays default/pressed through them. | Component render | E7-R09 |
| W46-4 | The planted out-of-scope matcher liveness probe (the C01-7 precedent): every negative matcher is proven LIVE when its bytes are rendered before the negative arms run — never vacuous. | Component render | E7-R09 |
| W46-5 | The zero-surplus census: a zero-button-role/zero-content census over the whole page beyond the FR-49 inventory in every state (A/B/E + gate/C/D) — no nagging, tracking, or upselling surface anywhere (the E7-R09 negative-inventory census's structural half). | Component render | E7-R09 |

## Part (a-neg) — the EIGHT-item deliberate-absence negative inventory (7.6-COMP-001; E7-R09)

| Row | Deliberate absence (never renders, in ANY state) | Level | Risk |
|---|---|---|---|
| N46-1 | No account section (constitution; no OAuth, no server). | Component render | E7-R09 |
| N46-2 | No cloud-brand picker (commitment 10 — the OS picker shows the brand, the copy never does). | Component render | E7-R09 |
| N46-3 | No backup-frequency control (every save, always). | Component render | E7-R09 |
| N46-4 | No notifications section (zero-nag). | Component render | E7-R09 |
| N46-5 | No telemetry toggle (zero telemetry is the product, never a setting). | Component render | E7-R09 |
| N46-6 | No backup-health score (commitment 4 — staleness is the notification; no badges/scores/gamification). | Component render | E7-R09 |
| N46-7 | No encrypted-backup option (founder rule 2026-08-01). | Component render | E7-R09 |
| N46-8 | No push notifications for failure (campfire ruling — silent retry instead). | Component render | E7-R09 |

All eight ride W46-4's liveness proof; the census also pins the SANCTIONED `OUT_OF_SCOPE_LABELS` re-pin both-sided (see Part d, W46-17).

## Part (b) — Status-row SR announcement recomposition (7.6-COMP-001 render + the Node-lane pure arms; E7-R09)

ONE polite announcement on the setup commit AND the change-folder commit, composed in the EXACT frozen format **"Backed up. Last backup today, 21:14. Folder: {name}"** (the three byte-agreeing sources: epics AC = FR-49 = spec 5.1 L233). The RECORDED DELTA binds the arms (story spec L107–111): the current composition joins the visible cells with `". "` producing "✓ Backed up. Last backup: today, 21:14. …"; the fix composes the word-only title (✓ stripped from the utterance, never from the visible cell) and the colon-free relative line via `composeBackupLastBackupLine` with a caller-owned colon-free template. NO new `en.ts` announcement cell (NFR-9 — one surface per composed status row); the visible row's frozen cells stay byte-green (CPIN-7.1a holds).

| Row | Atomic scenario | Level | Risk |
|---|---|---|---|
| N46-1 | Node-lane pure composition: the frozen-format segments compose page-locally from committed truth — word-only title + colon-free relative segment + folder line; absent/malformed stored timestamps never compose (the R01-5 class); no segment ever emits empty (the join-filter discipline); deterministic. | Unit (plain-Node) | E7-R09 |
| W46-6 | The setup-commit announcement: exactly ONE polite `announceForAccessibility` call whose utterance is byte-exact "Backed up. Last backup {relative date}, {time}. Folder: {name}" with a composed concrete timestamp — no ✓ glyph, no colon in the relative segment. | Component render (AccessibilityInfo spy) | E7-R09 |
| W46-7 | The change-folder-commit announcement: the SAME frozen format, SAME single-call shape (7.3's same-composed-announcement contract, trigger byte-green, bytes recomposed). | Component render (AccessibilityInfo spy) | E7-R09 |
| W46-8 | Committed-truth-only: the announcement composes from a COMMITTED timestamp only — never invented; a superseded epoch's late resolution commits nothing visible; no announcement on render, on the canceled arms, or from any overlay arm (the 7.5 C/D announcements stay byte-green; the zero-nag unchanged census holds). | Component render | E7-R09 |
| W46-9 | Visible-row byte-green + silence discipline: the visible cells render the frozen bytes (`✓ Backed up` / `Last backup: {relative date}, {time}` / `Folder: {name}`) with colons intact while the utterance is colon-free/glyph-free; the CPIN-7.1a pins stay byte-green; exactly one announcement per commit (never a second surface — the no-new-`en.ts`-cell census). | Component render | E7-R09 |
| W46-10 | ✓-never-alone: the word "Backed up" carries the meaning in the announcement (the ✓ is decorative-adjacent, spec L234); the export transient's "Copy saved ✓" rides the words (7.4 byte-green rerun); the State-C "✓ Record restored" cell rides the words (7.5 byte-green rerun). | Component render | E7-R09 |

## Part (c) — Send feedback mailto: intent (7.6-COMP-001 render + one static census; E7-R09)

The mailto: handoff is the RN core `Linking.openURL(url: string): Promise<void>` seam (react-native@0.86.2, verified against the installed declarations — zero dependency churn; `expo-linking` stays unconsumed, and any lockfile change is the recorded sequence-defect path). The composition is `mailto:` + the DEV-pinned release-config recipient constant (co-located beside the 7.4 `2500 ms` DEV-pinned-constant precedent; NEVER an `en.ts` cell, never invented user-facing copy — recorded in the implementation verification artifact when bound). Instant fire-and-forget OUTWARD handoff composing NO page state; component states `default, pressed` ONLY (spec L202) — never loading, never disabled, never State-E inert; live in EVERY state including State E; the network-ban/static gate consumes the link (OS-owned outward transport); a failed/absent Link handoff is the CALM SILENT arm: no error surface, no announcement, no toast, no ERR code (UX-DR8 — the 6.4/7.4 outcome-silence class; the seven-code vocabulary unchanged), and the control stays live for the next tap. Zero telemetry (nothing records the tap or its outcome); a user-initiated ACTION never registered with the zero-nag gate.

| Row | Atomic scenario | Level | Risk |
|---|---|---|---|
| W46-11 | Seam composition: one tap → `Linking.openURL` called EXACTLY once with `mailto:` + the pinned recipient constant; no in-app form; no URL/title/subject extras — the mailto: link is the whole handoff. | Component render | E7-R09 |
| W46-12 | Fire-and-forget: the handoff composes NO page state (no epoch bump, no spinner, no State E, no overlay, no re-render side effect); the page-lock census stays byte-green (the stateless intent never acquires a write token). | Component render | E7-R09 |
| W46-13 | States + liveness: `default, pressed` ONLY in every state (A/B/E + gate/C/D panels); never `loading`, never `disabled` (never an `accessibilityState` disabled); the tap stays live in State E where write controls are inert. | Component render | E7-R09 |
| W46-14 | The calm arm: a rejected `openURL` promise (no mail app / scheme unhandled) → the CALM SILENT arm — zero error surface, zero announcement, zero toast, zero ERR code — and the control stays live for the next tap. | Component render | E7-R09 |
| W46-15 | Static census: the network-ban gate consumes the mailto: link (OS-owned outward transport, no HTTP client); no in-app form exists; zero telemetry (no record of the tap/outcome anywhere — no storage, no route params, no serializer); the zero-nag registry is UNCHANGED (the feedback control never enters it); `pnpm-lock.yaml` byte-identical to base. | Static/structure | E7-R09 |

## Part (d) — About/privacy statement + the ABOUT-label gap disposition (7.6-COMP-001 render + copy-pin census; E7-R09/E7-R05)

| Row | Atomic scenario | Level | Risk |
|---|---|---|---|
| W46-16 | The privacy statement renders VERBATIM: `This app collects no data. Everything stays on your device and in your backup folder.` (spec L187 = L256 OBJ-5.1-10, byte-verified this session — no em dash in these bytes; `text-md`/weight 400 per L185). | Component render | E7-R09 |
| W46-17 | The ABOUT-label gap disposition + the re-pin both-sided: the section-4 label has NO copy-table row (the recorded source-spec gap); its frozen TEXT binds the founder-confirmed sketch caps bytes `ABOUT` (Sketches L37, confirmed 2026-08-01 without revisions — the confirmed structure's bytes, never invented). Title-case "About" NEVER renders and STAYS in `OUT_OF_SCOPE_LABELS` as a never-renders negative (case-sensitive matching — the caps label must not bite the title-case matcher); `Send feedback →` LEAVES the set in the same change (7.6 lands OBJ-5.1-11); the C01-7 anchor gains the explicit 7.6 re-pin reason in the 7.3/7.4/7.5 shape. | Component render | E7-R09 |
| W46-18 | Section-4 structure: the `set-v-separator-2xl` major boundary above the section (the spacing table's second 2xl + divider row, spec L290); the feedback link's quiet-affordance typography (`text-sm`/weight 500, spec L295/L188). | Component render | E7-R09 |
| CPIN-7.6a/b | The THREE additive `en.ts` cells (`settingsAboutSectionLabel` `ABOUT` / `settingsAboutPrivacyStatement` / `settingsAboutFeedbackLink` `Send feedback →`, U+2192) byte-pinned in `strings/content.test.ts`: byte-exact, distinct, exactly-once, no digit tokens, consumed-cells guard; the existing CPIN-7.1a/b, 7.3a/b, 7.4a/b pins byte-green; the ownership-split header gains nothing (no ERR code rides section 4 — the locked seven-code vocabulary unchanged). | Static/structure (byte pins) | E7-R09/E7-R05 |

## Part (e) — NFR-10 LITERAL-TRUTH AUDIT as the SHIPPING GATE (review obligation + render censuses; E7-R09)

The audit maps EVERY claim rendered on the assembled page to the behavior that keeps it literally true, evaluated against NFR-10's STATED truth conditions (the app itself never transmits anything; a cloud-synced Backup Folder is user-side behavior outside the app — exactly what "in a folder you choose" discloses; store-provided crash reports are the only non-user-initiated data leaving the device, disclosed in store labels). The audit is RECORDED in the implementation verification artifact and the story record; it rides 7.6-COMP-001's census arms and reruns under E7-REG-001. The ten-row claim→behavior→proving-row mapping is consumed VERBATIM from the story spec's audit table (§ NFR-10 literal-truth audit) — no claim without a mapped behavior and proving row:

| # | Frozen claim | Behavior that keeps it true | Proving rows (byte-green reruns unless noted) |
|---|---|---|---|
| 1 | "Back up automatically after every pour you log." | every REAL save triggers the full snapshot (3.9/4.8 emission seams); no-op saves never trigger | 7.2-UNIT-001/002 + E7-JOURNEY-001 |
| 2 | "Stored as a plain file in a folder you choose — anyone who can open that folder can read it." | the committed file is plain JSON with no password (raw-byte-verified); the folder is the user's own OS-picker choice | 7.3-STAT-001/7.3-COMP-001 |
| 3 | "We never see it." | the app never transmits: no HTTP client (network-ban gate); only OS-owned outward paths (share/save sheets, pickers, mailto:) | network-ban gate + E7-R05 write-surface census |
| 4 | "Couldn't use that folder. It may be read-only or unavailable." | the round-trip proof owns the failure surface (write/read/delete each observed) | 7.1-COMP-001 C01-5 |
| 5 | "✓ Backed up" + "Last backup: …" + "Folder: …" | the row reflects the COMMITTED timestamp only (never invented); ✓ never carries meaning alone | 7.1-NODE-002 R01-5 + W46-6..9 (new) |
| 6 | "This app collects no data." | zero telemetry: no analytics/crash-reporting/social/payment SDKs (store crash reports only, disclosed in store labels); export/restore/feedback record-keeping in-memory-or-absent | E7-R05 census + W46-15 (new) |
| 7 | "Everything stays on your device and in your backup folder." | record-owned meta travels only inside the user's own sends; device-local meta never travels; the record stays in local SQLite + the user's backup folder | E7-R05 + 7.2-UNIT-003 snapshot-content contract |
| 8 | "Export a copy now" / "Copy saved ✓" | the OS owns the save-sheet outcome; ✓ rides WITH the words, never bare | 7.4-COMP-001 W41 |
| 9 | "Replace your current record? …" gate + State C/D cells | validate-before-touch; the gate is the ONLY write-authorization point; post-restore DB-count proof | 7.5-UNIT-001/002 + 7.5-COMP-001 |
| 10 | "Couldn't restore" / invalid-file reasons / "Your current record was not changed." | zero writes in every invalid arm (the pre-restore record guaranteed untouched) | 7.5-COMP-001 |

The mailto: intent is evaluated under the SAME conditions (the story spec's recorded evaluation): `mailto:` is an OS-owned outward path — the user's send is exactly what the claim discloses ("nothing leaves the device except what the user sends", spec L211); a rejected/failed handoff transmits nothing and surfaces nothing (W46-14). The disclosure sentences' stated truth conditions are the audit's evaluation basis, not a specialist waiver (strategy L198: the plain-file disclosure is disclosed copy; its literal truth is THIS audit's).

## Part (f) — Byte-green preservation + assembly regressions (E7-REG-001; E7-R05/R08/R09/R12)

| Row | Fence | Level | Risk |
|---|---|---|---|
| R46-1 | The 7.1–7.5 freeze suites byte-green (or explicit sanctioned re-pins carrying explicit 7.6 reasons — the ONLY sanctioned edit is the OUT_OF_SCOPE_LABELS re-pin): 7.1-COMP-001/NODE-002/I01, 7.2-UNIT-*, 7.3 suites, 7.4-COMP-001, 7.5-UNIT-*/COMP-001/I01, the CPIN inventory, the census chains; catalog/palate suites rerun as regression only if shared files change. | CI/static + render | E7-R12 |
| R46-2 | The static gates green UNCHANGED: externalized-strings, purity, zero-nag (the registry stays EXACTLY its recorded entries — no Epic 7 surface in the prompt registry), network-ban. | Static | E7-R05/R09 |
| R46-3 | Byte pins in `strings/content.test.ts` (CPIN-7.1a/b, 7.3a/b, 7.4a/b byte-green; CPIN-7.6a/b appended) + the 7.5 pins in `services/backup/structure.test.ts` byte-green. | Static | E7-R09 |
| R46-4 | `RQ-4.1` machinery untouched and unconsumed; no schema/migration change; no new ERR code (the locked seven-code vocabulary unchanged); zero `packages/domain`/`packages/ui-native` edits; `.github/workflows/` untouched (owner-approved Actions pause — NO workflow registration). | Static | E7-R05/R08 |
| R46-5 | `scripts/dev/test-e2e.sh smoke` after the app-surface change (regression sanity only; no acceptance claim rests on it). | E2E smoke | E7-R08 |
| R46-6 | Assembly regressions over the preserved partitions: sections 1–3 render UNCHANGED in every state (the W41/W45 byte-green arms); the section-4 presence arms (W46-3); ONE scroll container; zero helper text anywhere; the page-lock/epoch/announcer machinery consumed byte-green. | Component render | E7-R09/R10 |

## Part (g) — Specialist obligations + exclusions (strategy L194–200; recorded, never executed here)

- `accessibility` — ONE SR announcement in the frozen format (Parts b); merged-element/minimum-touch house rules carry to the feedback text link; ✓-never-alone (W46-10); section labels exposed as headings (spec L233); native AT traversal and spoken output stay pending/no-claim (E7-R11).
- `shared-api` — page assembly consumes the 7.1–7.5 controls UNMODIFIED (zero forks, zero byte-frozen-seam edits; the DS `cta-button`/`DrillInHeader` consumed unchanged); `backup-relative-date.ts` consumed via a caller-template call, never a byte edit; RN core `Linking` is the only new platform binding (zero churn).
- `security-privacy` — the FR-49 negative inventory (Part a-neg); mailto: ONLY contact (no in-app form, no network); zero telemetry everywhere including the feedback tap; zero-write/no-record negatives ride the E7-R05 census rerun.

**EXCLUSIONS (binding):** store listing content (release machinery owns store-listing feedback-address verification — the recipient constant is release-config data, recorded when bound, never tested as page copy); any settings beyond the FR-49 inventory (founder-level to extend — an extension is a strategy violation surfaced to the orchestrator, never a story-local choice); native device-level evidence — OS mail-app handoff presentation, native AT traversal, spoken output, representative-ARM stay pending/no-claim (the invocation-seam boundary, E7-R11; never satisfied by render/engine evidence).

## Verification-command map (per part)

- Parts (a), (a-neg), (b) render arms, (c) render arms, (d) render arms, (f) R46-6: `scripts/dev/test-unit.sh --render --filter=mobile` (the `settings.render.test.tsx` suite + the announcement-composition Node arms' render counterparts).
- Part (b) N46-1: `scripts/dev/test-unit.sh --filter=mobile` (plain-Node, beside `backup-relative-date.ts`).
- Parts (d) CPIN-7.6a/b, (e) static legs, (c) W46-15, (f) R46-1..R46-4: `scripts/dev/test-integration.sh` (the gates) + targeted static scans (the never-widened seam scans, zero-churn check).
- Part (f) R46-5: `scripts/dev/test-e2e.sh smoke`.
- Interleave ordering: the five red families (exact-inventory, deliberate-absence, literal-truth, frozen-copy, announcement-format) are committed and executed ≥1 time OBSERVED FAILING through these wrappers BEFORE the page is assembled (Task 1; never committed-but-never-executed as proven).

## Failure-modes watch (consumed from the story spec's independent-failure-modes list; each named arm is the planned counter)

(a) mailto: rejection → the calm arm (W46-14). (b) unparseable/foreign recipient composition → the bounded composition (W46-11; never user-derived). (c) announcement from absent/malformed truth → N46-1/W46-8. (d) assembly regression or an inventory surplus → W46-1/2/5 + R46-1. (e) section 4 absent from State E or the overlays → W46-3. (f) the About/feedback re-pin one-sided → W46-17. Evidence cost: render + Node lanes through the truncated wrappers, static gates, one smoke regression; NO device lane (E7-R11).

**Boundaries restated:** this brief plans evidence only — it executes nothing, writes no product code, owns no lifecycle state, and touches nothing outside `_bmad-output/test-artifacts/test-design/`. Native/device rows stay pending/no-claim.
