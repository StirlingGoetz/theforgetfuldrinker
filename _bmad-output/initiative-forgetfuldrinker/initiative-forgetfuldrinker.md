---
type: initiative
title: The Forgetful Drinker
sources:
- _bmad-output/initiative-forgetfuldrinker/prd-forgetfuldrinker-2026-08-02/prd-forgetfuldrinker-2026-08-02.md
- _bmad-output/initiative-forgetfuldrinker/archive-v6/epics.md
companions:
- _bmad-output/initiative-forgetfuldrinker/prd-forgetfuldrinker-2026-08-02/addendum.md
- _bmad-output/initiative-forgetfuldrinker/architecture-forgetfuldrinker-2026-08-02/architecture-forgetfuldrinker-2026-08-02.md
- _bmad-output/initiative-forgetfuldrinker/architecture-forgetfuldrinker-2026-08-02/ARCHITECTURE.md
- _bmad-output/initiative-forgetfuldrinker/ux-wds-bridge/DESIGN.md
- _bmad-output/initiative-forgetfuldrinker/ux-wds-bridge/EXPERIENCE.md
- _bmad-output/initiative-forgetfuldrinker/archive-v6/spec-bmad-release-review-repair-20261118/SPEC.md
- _bmad-output/initiative-forgetfuldrinker/implementation-readiness-report-2026-08-09/implementation-readiness-report-2026-08-09.md
- _bmad-output/initiative-forgetfuldrinker/sprint-change-proposal-2026-09-13/sprint-change-proposal-2026-09-13.md
- _bmad-output/initiative-forgetfuldrinker/google-play-product-requirements-compliance-20261210/google-play-product-requirements-compliance-20261210.md
- _bmad-output/initiative-forgetfuldrinker/ux-wds-bridge/ux-wds-bridge.md
status: in-progress
risk: high
---

# The Forgetful Drinker

## Description

A personal tasting record for people who want to remember what they tried, what they liked and why. It opens directly to logging or recall and keeps records on the device.

## Outcome

A drinker can log a pour between sips, find it later and recognize preferences from their own history without an account or a network connection.

## Requirements

- R1 (FR-1): Instant cold-open capture — user begins logging immediately on app open; no splash, no account wall, no onboarding gate; first-ever open routes directly to the log flow; no spinner anywhere on the page.
- R2 (FR-2): Spirit-type selection with dependency cascade — type chip selection instantly pre-filters the distillery picker, loads the origin option set, and enables the origin row; origin row dimmed/untappable until a type is chosen; re-tap deselects and visibly resets dependent inputs.
- R3 (FR-3): Distillery/brand selection from bundled offline data — optional pick from bundled, type-filtered `distilleries.json`; own-record distilleries pinned on top; type-to-filter; "Other" opens inline free text ≤80 chars; works at zero connectivity.
- R4 (FR-4): Expression capture with own-catalog autocomplete — optional free text ≤80 chars; autocomplete row of user's own expressions above the keyboard, hidden when catalog is empty; Return/dismiss keeps entered text.
- R5 (FR-5): Adaptive origin selection — option set keyed to Spirit Type per Glossary taxonomy (`origin-options.json`); pre-selected country for Irish/Japanese/Canadian types; re-tap deselects.
- R6 (FR-6): Closed-lexicon flavor tagging — multi-select from locked lexicon (`flavor-lexicon.json`); starter-10 chips by default with "(+ more)" revealing 7 families inline; no selection limit; selected chips show filled state + ✓ glyph; no free-text tags.
- R7 (FR-7): Unset-by-default intensity sliders — three bipolar axes (Sweet↔Dry · Light↔Full · Smooth↔Punchy) start hollow/dim; any touch sets a value; unset persisted as unset, never serialized as neutral midpoint.
- R8 (FR-8): Verdict-as-save — the verdict tap performs: haptic tick → local write → ✓ Saved morph → navigation to catalog with new entry at top; no separate Save button, confirmation, or summary; SR labels "Save entry as Liked" etc.; morph respects prefers-reduced-motion; < 60 s end-to-end achievable.
- R9 (FR-9): Draft continuity — in-progress Draft persisted on every interaction; OS kill + relaunch restores byte-for-byte silently; interrupted save preserves the entire Draft.
- R10 (FR-10): Discard semantics — ✕ or back gesture: empty Draft exits immediately; dirty Draft confirms "Discard this entry?" [Keep] [Discard].
- R11 (FR-11): Derived entry naming — Name = `{Distillery/brand} {Expression}`, fallback `Untitled {Type}` (never "Unknown", never blank); skipping identity entirely still saves a valid entry.
- R12 (FR-12): Log write-failure handling — on local write failure raise `ERR_ENTRY_WRITE_FAILED` as Quiet Error "Couldn't save — free up space and tap again."; entry held in memory; verdict tap retries; discard stays available; the only error this page can raise.
- R13 (FR-13): Activity-ordered catalog listing — most-recent-activity-first (create or edit save bumps to top); row anatomy: name, meta `{Type} · {Origin} · {Date}`, verdict icon; displayed date is original Logged Timestamp; row is one tappable unit to Entry Detail; ties break by Logged Timestamp; 60 fps at 500+ entries (virtualized list).
- R14 (FR-14): Live local search — live-filter by typing ("Search name, origin, flavor…"); scope: name, type, origin, flavor tags, expression, notes; in-memory local query, instant, no submit/spinner; input capped at 120 chars; malformed queries degrade to no-results; AND-combines with verdict filter; ✕ clear button visible only when text present.
- R15 (FR-15): Verdict filter — pinned chip row "All" (default) + 👎 😐 👍 ⭐; single-select, instant apply, re-tap returns to "All"; icons with SR labels; Disliked exactly as retrievable as Loved.
- R16 (FR-16): Query-state continuity — search text, active filter, and scroll position preserved across drill-in round trips and restored on Back; not persisted across app relaunch (fresh launch = calm default).
- R17 (FR-17): Catalog states and recovery — four non-populated states with contractual copy: no results (+ [Clear search & filters]), empty catalog ("Nothing here yet" + [Log a pour] + quiet restore deep link to Settings), read error ("Couldn't load your record." + [Try again]); no loading state, no pull-to-refresh.
- R18 (FR-18): Global navigation and launch routing — bottom bar on home-level pages only (Catalog · ＋Log · Palate); center ＋ opens log flow resuming persisted Draft if one exists; ⚙ header is sole navigation-chrome door to Settings (plus two mandated contextual deep links); bottom bar hides on drill-ins; single-doorway parent-agnostic drill-in contracts (entry-ID in, re-read from store); launch routing: first-ever open → log flow; persisted Draft → resume; otherwise → catalog populated/empty state.
- R19 (FR-19): Complete, fresh read view — all entry fields displayed, loaded fresh from local store on every open; verdict (icon + word), name, type, origin, logged date, flavor tags, slider values, notes, price paid; identity name never truncates (scales text-3xl → text-2xl); OS font scaling to 130%; slider read mode shows track + dot with endpoint labels, no numeric value; SR announces plain-language position; no network wait, no spinner.
- R20 (FR-20): Sparse-entry rendering — sections render conditionally; absent data = absent section; no empty furniture, no "Add notes!" CTAs; each slider row renders only if it has a value.
- R21 (FR-21): Detail actions (and only these) — Back (context preserved per FR-16); Edit → 4.4 with entry loaded; Share → 4.6 (entry-ID handoff); long-press notes → OS-native copy; chips/sliders non-interactive read mode; re-read + re-render on return from Edit; no delete, no inline editing, no related-entries rail, no external deep links, no other long-press menus.
- R22 (FR-22): Entry-missing handling — missing/corrupt entry raises `ERR_ENTRY_NOT_FOUND` as full-page Quiet Error "This entry can't be found." + Back; never a blank page, never a crash.
- R23 (FR-23): Full editability with field ownership — every entry field editable, pre-filled; page receives entry ID only and loads fresh from store; editable: verdict, name (plain text, no distillery picker), type, origin, flavor tags, sliders, notes (multiline, no placeholder), price paid (free-form currency, empty valid); Logged date read-only; name placeholder type-aware `Untitled {Type}` until touched; clearing to empty valid everywhere; all sections always present (sparse rule inverts).
- R24 (FR-24): Type re-key integrity — changing Spirit Type re-keys origin option set; invalid origin cleared visibly with SR announcement "Origin options changed. Previous origin cleared."; previously unset sliders stay hollow until touched.
- R25 (FR-25): Save semantics — full-width Save never disabled; persists touched fields only (untouched round-trip byte-identical); real save updates Activity Timestamp → entry bumps to top of catalog; confirmation is re-rendered Entry Detail (no toast); no-op save: no writes, no timestamp update, no backup trigger; single-field correction < 15 s.
- R26 (FR-26): Cancel semantics — ✕ or system back: unchanged → instant exit; dirty → one quiet confirm "Discard changes?" (Discard / Keep editing); cancel performs no writes and no timestamp change.
- R27 (FR-27): Edit write-failure handling — save failure raises `ERR_ENTRY_WRITE_FAILED`: "Couldn't save. Your changes are still here." + Try again; changes held in place; entry missing on load → `ERR_ENTRY_NOT_FOUND` per FR-22.
- R28 (FR-28): Interruption safety — rotation, keyboard toggle, and backgrounding preserve dirty state; nothing typed ever lost to a layout event; focused field scrolls above keyboard; Save stays pinned.
- R29 (FR-29): Pure local derivation — palate view computed by reading entries only; never writes; recomputed on every open (no caching); no spinner, no pull-to-refresh; < 100 ms at v1 volumes; leanings from flavor-family groupings, not raw tag counts; unset sliders never counted.
- R30 (FR-30): Threshold policy (locked) — PATTERN FLOOR = 3 (no interpretive Claim without ≥3 supporting entries; independent floors per subsection; the number 3 never in user-facing copy); FULL VIEW = 10 (only threshold copy may mention); Observations (raw counts labeled as counts) allowed at any entry count.
- R31 (FR-31): Five data-driven states — Full (10+: headline claim + ranked claims); Emerging (3–9: claims framed as early signal with "so far" framing, visually separated from tallies); Near-empty (1–2: statement + counts + single "Log a pour" CTA, no headline/claims); Zero entries (near-empty minus counts); Derivation failure (`ERR_PALATE_DERIVE_FAILED` quiet error + Go to Catalog).
- R32 (FR-32): Evidence honesty — every interpretive statement carries evidence inline or one tap away; evidence as fractions of the relevant verdict set (`{Tag} — {liked} of {n} Liked · {loved} of {n} Loved` (founder-ruled 2026-10-31: BOTH Liked and Loved report, over one shared denominator)); percentages, scores, numeric ranks, charts, radar plots, count-up animations forbidden; adjectives without counts forbidden; intensity rows show answered-count evidence.
- R33 (FR-33): Claim-to-catalog navigation — tapping any claim opens catalog filtered to the claim's evidence set; filter state expressed only as visible search text + verdict chip (never hidden structured state); rows open Entry Detail normally; intensity leaning rows not tappable.
- R34 (FR-34): One-time milestone suggestion — on first reaching Full View, show once: "Your palate is taking shape — protect it" + [Set up automatic backups] → deep link to 4.7; dismissal persisted as a record-owned flag in `meta` that travels in backup snapshots (founder-ruled 2026-08-05); suppressed when automatic backup already configured; sole permitted proactive prompt in the product.
- R35 (FR-35): Share entry point and data integrity — Share-Out entered only from Entry Detail; receives entry ID, re-reads from local store; flow reads entries only, never writes; session-local payload edits never touch the store.
- R36 (FR-36): Three share targets — radio targets: Tell a friend (default, pre-selected every open, no target memory) · Ask AI · find similar · Ask AI · buy this bottle; payload recomposes instantly and locally; buy-this-bottle disabled with inline reason "needs a logged name" when entry unnamed; session-local edits never carry across a target switch.
- R37 (FR-37): Payload composition (locked templates) — plain-text payloads composed locally from locked templates; `{category}` = `{origin} {type}`; friend artifact: verdict word in line 1 for all four verdicts, identity line omitted if unnamed (date joins intro), experience line ≤3 tags + answered slider poles only, silent omission of absent parts; AI find-similar and buy-this-bottle templates with verbatim anti-fraud instructions; payloads never contain notes, price, app name, attribution, links, hashtags, images; sparse-name note offers Edit link and recomposes on return.
- R38 (FR-38): Preview-is-the-promise — preview bubble labeled "EXACTLY WHAT SENDS:" is byte-identical to what the OS share sheet sends; nothing appended at send time; ✎ Edit makes bubble editable multiline, session-local, discarded on exit; whitespace-only edit quietly reverts to composed payload.
- R39 (FR-39): Share mechanics — Share… button never disabled; OS share sheet is the only send path and final target picker; no link generation, web preview, share history, inbound receiving, or in-app copy button; sheet dismissal not an error (compose state preserved); calm action-bar styling; send returns to Entry Detail with no toast; `ERR_SHARE_SEND_FAILED` does not exist.
- R40 (FR-40): Compose-failure handling — compose failure raises `ERR_SHARE_COMPOSE_FAILED` as full-page Quiet Error "This entry can't be read." + "Back to entry"; nothing sent, nothing lost.
- R41 (FR-41): One-time automatic-backup setup — choose Backup Folder once via OS picker (Android SAF / iOS file provider) with persisted read/write permission; setup validates by test-file round-trip (write → read → delete) and writes first full backup immediately; setup failure shows `ERR_BACKUP_FAILED` inline with plain reason; button stays live; canceled picker is silent no-op.
- R42 (FR-42): Automatic full-snapshot backup after every save — once configured, backup written automatically after every entry save (create or edit), silently; complete full snapshot, never a delta, written atomically (temp + rename); fire-and-forget (never blocks save path); fires only on saves that persist changes; writers serialized with at most one queued follow-up that reads current DB state at execution time.
- R43 (FR-43): Save always succeeds locally — entry save succeeds regardless of backup health; failed backup never interrupts save, never notifies, retries at next save; post-setup failures silent; staleness of "Last backup" date is the only failure signal (identical styling, no escalation).
- R44 (FR-44): Change folder — user can change Backup Folder at any time; control never disabled; backup written to new folder immediately; old folder's file left untouched.
- R45 (FR-45): Plain-file, no-password backup format — Backup Snapshot is a plain file requiring no password; page states plainly: "Stored as a plain file in a folder you choose — anyone who can open that folder can read it. We never see it."
- R46 (FR-46): Manual export — "Export a copy now" at any time, independent of automatic backup; works with no folder configured; writes current catalog to OS save sheet; fire-and-forget; success shows transient "Copy saved ✓" that auto-reverts.
- R47 (FR-47): Restore entry point — "Restore from backup" always present, fixed position, never hidden or disabled in any state (A–E, including temporary restore-outcome overlays); reachable via all three entry paths (⚙ header, milestone suggestion, empty-catalog restore link), behaving identically.
- R48 (FR-48): Validate-before-touch, confirm-before-replace restore — file selected via OS document picker validated entirely before any write (parses + Zod schema + version compatible + entry count ≥ 0); restore always replaces, never merges; valid → confirmation gate with count delta ("replace your current record ({m} entries) with {n} entries from {date}. Any unsaved log draft will be discarded.") + [Restore] [Cancel]; confirmed → replace as one SQLite transaction (failure rolls back with catalog intact) → draft discarded → success panel with proof "{n} entries restored" + "Backup from {date}" → [View my catalog]; post-restore fresh snapshot if folder configured; invalid → `ERR_RESTORE_INVALID` failure panel + "Your current record was not changed." + [Try another file]; canceled picker/gate → no change, no message; single-operation page during writes (spinner on invoked button, rest inert; polite live region announcements).
- R49 (FR-49): Exhaustive settings inventory — page contains exactly: Choose a backup folder (State A) / status row + Change folder (State B) · Export a copy now · Restore from backup · Send feedback (mailto: intent) · About/privacy statement; deliberately absent: account section, cloud-brand picker, backup-frequency control, notifications section, telemetry toggle, backup-health score, encrypted backup option, push notifications; status row one SR announcement; ✓ never carries meaning alone; 5.1 copy table frozen verbatim (NFR-10).
- R50 (BETA-FR1): Deliver a free, invite-only Android beta of The Forgetful Drinker through Google Play. Restrict eligibility to the founder's invited Google accounts; a non-Gmail address is valid when it is the tester's Google account. Keep the contact list outside Git. No public production release, open testing or audience expansion is authorized.
- R51 (BETA-FR2): Produce a signed, production-style Android App Bundle with EAS, correct application identity, monotonically increasing Android version codes, and a reproducible build record. Prove normal Play installation and a subsequent data-preserving update. EAS internal distribution is not the Play Internal testing track; do not send an internal-distribution APK to Play as a store bundle.
- R52 (BETA-FR3): Apply existing release checks to manual submission too. Reuse the recorded passing physical performance measurements, reconcile evidence against the selected release candidate, and verify saving/editing/deletion as applicable, draft continuity, encrypted local storage, backup/export/restore, accessibility, offline use and upgrades. Unsupported or stale evidence does not authorize release.
- R53 (BETA-FR4): Prepare accurate app description, screenshots, privacy information, age/content-rating answers and a working support contact reflecting the actual candidate. Evaluate Google Play declarations against the real binary and dependencies, including the offline/no-telemetry contract. Use synthetic examples in screenshots. Distinguish mandatory Internal testing setup from fuller listing requirements for later tracks; retain the requested materials even when not required for the first internal test.
- R54 (BETA-FR5): Give invited friends concise opt-in, installation, update and testing instructions, plus a simple feedback route. Explain using the same Google account in the opt-in page and Play Store, retaining backups, and the beta's limits. Prove access with an invited account and document the exclusion of non-invited accounts. Do not send invitations or feedback on the founder's behalf without the applicable explicit instruction.
- R55 (BETA-FR6): Keep iPhone development, EAS iOS builds, TestFlight and App Store publication as a separate later phase. Android beta completion does not claim iOS readiness or authorize iOS account creation, spending or publication.

## Constraints

- C1 (NFR-1): Zero telemetry (locked) — no Sentry, PostHog, or analytics of any kind; store-provided crash reports only; no analytics/ads/social-graph/payment SDKs in the binary; no A/B tests; store privacy declarations ("no data collected, no data shared, no tracking") must remain literally true.
- C2 (NFR-2): Zero-nag (structural) — no push notifications, badges, feeds, nudges, splash screens, rating prompts, or gates anywhere; FR-34 one-time milestone suggestion is the sole exception; backup staleness is the only passive failure signal; Quiet Errors are the only error style.
- C3 (NFR-3): Offline-always — every screen fully functional at zero connectivity; no loading state ever waits on a network; no pull-to-refresh; distillery list bundled; all derivation local.
- C4 (NFR-4): No auth, ever — no sign-up, sign-in, onboarding gate, or account wall; first open → usable; no backend, no accounts, no cloud sync; single-device, single-writer local database; no sync or conflict semantics; no account-deletion flow required.
- C5 (NFR-5): Platform — React Native + Expo, one codebase for iOS and Android; all data on-device; distribution via App Store / Google Play via EAS; mobile-only (no web surface); Expo SQLite + SQLCipher + Drizzle ORM; database key in Expo SecureStore only — losing the key loses the catalog.
- C6 (NFR-6): English-only v1 — all user-facing strings externalized from the first commit so localization is additive later; palate and share copy template-composed.
- C7 (NFR-7): Dark baseline, token-based values only — dark mode is the baseline; no light-mode tokens in v1; all values reference design-token names; raw dp/pt only as platform constants (44×44pt / 48×48dp touch targets, WCAG 4.5:1, 56dp chrome, 360/480dp breakpoints); one scarce amber accent spent only on commitment moments; optical adjustments as annotated token math.
- C8 (NFR-8): Verdict vocabulary locked — exactly Disliked · Fine · Liked · Loved, fixed order, icons 👎 😐 👍 ⭐, identical across capture, filter, display, edit, share artifacts, and palate evidence; any change is a founder-level re-decision.
- C9 (NFR-9): Error vocabulary locked — internal codes only, never user-visible: `ERR_ENTRY_WRITE_FAILED`, `ERR_ENTRY_NOT_FOUND`, `ERR_PALATE_DERIVE_FAILED`, `ERR_SHARE_COMPOSE_FAILED`, `ERR_BACKUP_FAILED`, `ERR_RESTORE_INVALID`, plus `ERR_STORE_READ_FAILED` (catalog read error, added as seventh code 2026-08-02); users see Quiet Errors (plain language, factual, blame-free, recovery action); `ERR_SHARE_SEND_FAILED` explicitly does not exist; extending the set is a founder-level decision.
- C10 (NFR-10): Settings copy freeze — literal truth — every claim on Settings / Data must remain literally true to ship; copy changes require re-verifying literal truth against behavior; behavior changes that would falsify frozen copy are blocked until reconciled; same terms bind the 2.2↔2.3 copy-parity rule and share-artifact byte-identity.
- C11 (NFR-11): Performance budgets (requirements, not hopes) — cold start to interactive < 2 s on mid-range Android; new-entry flow < 60 s end-to-end in real conditions; catalog scroll 60 fps at 500+ entries; palate derivation < 100 ms at v1 volumes; single-field edit correction < 15 s.
- C12 (NFR-12): Accessibility floor — tap targets ≥ 44×44pt / 48×48dp; WCAG AA 4.5:1 contrast for all interactive pairs on the dark baseline (muted hint ≥ 3:1, never sole carrier); color never the sole signal; screen-reader pass on log/browse/share flows including announced re-keys and word-form verdicts; one scroll container per page; prefers-reduced-motion respected; OS font scaling to 130%.
- C13 (NFR-13): Privacy and store compliance — privacy labels truthfully state no data collected/shared/tracked; age rating 17+ (Apple) / 18+ (Play); contact = store listing email + in-app `mailto:` only; releases via EAS Submit with manual release gate; OTA updates respect runtime-version compatibility.
- C14 (NFR-14): Data integrity — Drizzle migrations must survive OTA (EAS Update) delivery; backup import Zod-validated before touching the local database; entries saved under older taxonomy versions preserved as-is, never silently migrated; backup snapshots write atomically.
- C15 (BETA-NFR1): Preserve offline operation, zero application telemetry, no app account wall, encrypted on-device records, plain-file owner-controlled backups, and truthful privacy claims. Google-account eligibility is a store distribution requirement, not an in-app login feature.
- C16 (BETA-NFR2): Preserve existing data during installation/update qualification. Use task-owned synthetic fixtures and self-cleaning tests; never clear the founder's physical-phone app data as a shortcut. Check relevant backup coverage before any additional recovery copy; remove task-created temporary artifacts after verification.
- C17 (BETA-NFR3): Bind release authorization to the selected source revision, EAS build identity, version code, signed bundle digest, signing-certificate identity and the corresponding Play-delivered installation evidence. Explicitly reconcile benchmark instrumentation and Play-generated APKs with that candidate; an unrelated APK pass is not automatically a bundle qualification.
- C18 (BETA-NFR4): Keep GitHub Actions paused. Use the project's local check wrappers and required independent reviews, then the branch/worktree/PR and retirement workflow. Implementation uses the qualified native epic → story → task hierarchy. No waiver arises from manual publishing.
- C19 (BETA-NFR5): Use BMAD TEA for risk-based test design, evidence traceability and release-readiness assessment; use the installed Infrastructure/DevOps module for EAS, signing, credentials and release-operation validation. Scope these to this mobile app; no backend, cloud platform, custom performance-monitoring framework or CI reactivation is implied.

## Done when

- A first tasting can be recorded in under a minute, then found, corrected and shared offline.
- Palate claims can be traced to the drinker's records, with safe backup and restore.
- Invited Android testers can install and update the verified build without losing their records.

## Boundaries

Current Android distribution is restricted to invited friends through supervised Google Play Closed testing (Alpha). Historical references to Internal testing are superseded. No release, audience expansion or iPhone work follows from this migration.

## References

- PRD — `_bmad-output/initiative-forgetfuldrinker/prd-forgetfuldrinker-2026-08-02/prd-forgetfuldrinker-2026-08-02.md`
- Addendum — `_bmad-output/initiative-forgetfuldrinker/prd-forgetfuldrinker-2026-08-02/addendum.md`
- Architecture spine — `_bmad-output/initiative-forgetfuldrinker/architecture-forgetfuldrinker-2026-08-02/architecture-forgetfuldrinker-2026-08-02.md`
- Architecture — `_bmad-output/initiative-forgetfuldrinker/architecture-forgetfuldrinker-2026-08-02/ARCHITECTURE.md`
- Design — `_bmad-output/initiative-forgetfuldrinker/ux-wds-bridge/DESIGN.md`
- Experience — `_bmad-output/initiative-forgetfuldrinker/ux-wds-bridge/EXPERIENCE.md`
- Original acceptance criteria — `_bmad-output/initiative-forgetfuldrinker/archive-v6/epics.md`


- Archived release-review scope — `_bmad-output/initiative-forgetfuldrinker/archive-v6/spec-bmad-release-review-repair-20261118/SPEC.md`

- Implementation — `_bmad-output/initiative-forgetfuldrinker/implementation-readiness-report-2026-08-09/implementation-readiness-report-2026-08-09.md`

- Sprint — `_bmad-output/initiative-forgetfuldrinker/sprint-change-proposal-2026-09-13/sprint-change-proposal-2026-09-13.md`

- Google — `_bmad-output/initiative-forgetfuldrinker/google-play-product-requirements-compliance-20261210/google-play-product-requirements-compliance-20261210.md`

- Ux — `_bmad-output/initiative-forgetfuldrinker/ux-wds-bridge/ux-wds-bridge.md`

## Notes

- Action item: Epic 4, RQ-4.1 (Release owner, engineering and test architecture). Qualify Catalog scrolling before release on a representative physical device using an optimized production-style build; retain the strict 500+ entry / three-trial performance target and close only with verified candidate-bound evidence. Founder-authorized deferral permits Story 4.1 completion/merge after its other checks pass; no performance compliance claim.
- Action item: Epic 1, follow-up (Amelia). Scheduled supply-chain hygiene clock: prune the 2026-08-07 dated minimumReleaseAgeExclude batch after 2026-08-14T20:56Z (ratchet reds at 23:59Z by design); image-size allowlist halves REMOVE 2026-09-12; LICENSE choice due at go-public
- Action item: Epic 2, follow-up (Stirling (host), Amelia (harness)). Release-only cold-start qualification: capture a sub-2000 ms result on a representative mid-range ARM target and replace BOTH diagnostic rows (baseline + measurement) with release-qualified evidence in one change; the retained x86_64 pair satisfies development evidence without a compliance claim, so this item does not block subsequent story completion (F-V26-2 path (b), D-26-1)
- Action item: Epic 2, follow-up (Amelia (decision: Stirling)). (Clock, Epic-1 #6 continuation) image-size allowlist halves REMOVE 2026-09-12; LICENSE choice at go-public
- Action item: Epic 2, follow-up (Amelia). Obtained full three-arm recipe green re-run under calm fleet conditions (2.6 Driver condition (4), 2.4 lineage)
- Action item: Epic 3, follow-up (Stirling (host), Amelia (harness)). (Carries E2-A1) ARM cold-start qualification: representative ARM result < 2,000 ms replaces BOTH diagnostic rows in one change; publish gate stays fail-closed until then
- Action item: Epic 3, follow-up (Stirling (host), Murat (inventory)). Consolidated native assistive-technology pass (debug APK) over the full Epic 3 announcement inventory; discharges 3.2's F-H remainder
- Action item: Epic 3, follow-up (Stirling (decision), Alex). xmldom advisory (GHSA-6gmq-8vp8-gcm6): founder disposition at the seven-day hold expiry; image-size clock continues under E2-A3 to 2026-09-12
- Action item: Epic 3, follow-up (Murat). Codify scaffold-executability: a committed ATDD RED scaffold counts as a freeze receipt only after at least one execution (wrapper or probe)
- Action item: Epic 3, follow-up (Murat, with Sally). Epic 4 ATDD test-design enumerates the full SR-announcement matrix per story up front (closes the recurring a11y-timing wave theme)
- Action item: Epic 7, E7-A1 (Stirling (host), Murat (inventory)). Consolidated native assistive-technology pass over the Epic 7 announcement inventory (7.6 recomposed status-row utterance; 7.5 restore gate/success/failure live regions) — consolidate with the standing E3-A3 second-pass item into ONE device session
- Action item: Epic 7, E7-A2 (Amelia (loop owner)). Story-orchestrator dispatch hardening: one-stage-per-turn dispatches with mandatory bounded results become the default loop guidance (empty returns and fabricated reports are failed returns, replaced per the native-stopped-proof protocol)
- Action item: Epic 7, E7-A3 (Amelia (harness), Stirling (host)). Devcontainer-qualification economics: request the founder receipt exactly once per story, only at the final rebased candidate (hold-before-ruling pattern codified); record the founder command verbatim in the story record
- Action item: Epic 7, E7-A4 (Stirling (host), Amelia (harness)). (Carries E2-A1/E3-A1) ARM cold-start qualification: representative ARM result < 2,000 ms replaces both diagnostic rows in one change; publish gate stays fail-closed until then
