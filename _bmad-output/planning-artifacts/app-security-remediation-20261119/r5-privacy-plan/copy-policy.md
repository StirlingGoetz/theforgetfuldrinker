# Proposed externalized copy and policy

This is a draft for downstream implementation, derived from the memlog and verified source. CONTACT-1 below is an authority reference, never a literal product value or obfuscation mechanism. Product wiring must materialize the exact public address from frozen root-prompt line 1; no placeholder survives into the app/policy. Source-required wording adjustments may be finalized downstream with explicit INF-01/R5 reasons, source proof and matching pins/docs; do not perpetuate a false frozen claim.

## Exact current → new inventory

| Cell or surface | Current at assigned HEAD | Proposed | Reason / proof |
|---|---|---|---|
| `settingsAboutPrivacyStatement` | `This app collects no data. Everything stays on your device and in your backup folder.` | `No account, tracking or telemetry. Your local record is encrypted. Backups and exports you choose are plain text; shares and feedback use your device's apps.` | INF-01/R5: universal location claim is false. P01–P07, P11. One body cell retained; do not split into explanatory Settings paragraphs. |
| `settingsAboutPrivacyLink` | Absent | `Privacy policy →` | R5-AC1: explicit in-app access; P11/P12. Distinct control/cell; U+2192. |
| `settingsAboutSectionLabel` | `ABOUT` | Identical | Existing heading and role retained; no title-case About. |
| `settingsAboutFeedbackLink` | `Send feedback →` | Identical | Existing quiet link stays live in every state. P05/P06/P11. |
| Settings feedback recipient configuration | `feedback@example.com` | CONTACT-1, exact frozen authority | R5-AC4: replace placeholder, retain recipient-only single mailto. Not a localized action label. P05/P13. |
| `palateSharpeningLine` | `The picture sharpens as you log — around 10 pours it gets genuinely interesting.` | `Patterns reflect the pours already in your record.` | INF-02/R5: remove the specific reward attached to reaching a logged-pour count. P14; preserve internal thresholds and every state/CTA. |
| Policy route, policy cells, hosting policy | Absent | Complete cell set and ordered policy below | R5-AC1/2/3/5; P01–P12. |
| All other current prose, controls, headings, restore outcomes and templates | See full `copy-inventory.md` | Identical | No unsupported consumption/health rewrite, share-template change, R1–R4 alteration or new ERR code. |

## Complete proposed en.ts privacy cells

`settingsAboutPrivacyStatement` and `settingsAboutPrivacyLink` have the exact values above. Add every cell below in `apps/mobile/src/strings/en.ts`; reuse existing `backActionLabel` for back chrome. These are complete English strings, not fragmentary screen-local literals. CONTACT-1 is replaced by a literal only in product implementation.

| Key | Exact proposed value |
|---|---|
| `privacyPolicyTitle` | Privacy policy |
| `privacyPolicyIntro` | The Forgetful Drinker is an offline tasting journal. This policy describes the Android app. There is no account system, advertising, analytics, tracking or telemetry. You can use the journal and read this policy offline. |
| `privacyLocalHeading` | Your local record |
| `privacyLocalBody` | Your entries, unfinished draft and app settings are stored in an encrypted database on your device. A randomly generated key is kept separately in the device's secure storage. The app does not put that key into journal backups or exports. If the local database or key becomes unavailable, you need a usable journal backup to restore your record. |
| `privacyFilesHeading` | Backups and full exports |
| `privacyFilesBody` | Backups in a folder you choose and full JSON exports are plain text, not encrypted by the app. They can contain your entry names, spirit details, flavors, verdicts, intensity choices, notes, prices paid, logged and activity timestamps, export time and record-owned settings. They do not contain your unfinished draft or device encryption key. Anyone with access to a copy can read it. A folder or destination you choose may be managed or synced by another provider. |
| `privacySharesHeading` | Text shares and previews |
| `privacySharesBody` | Built-in text shares use selected entry details, not the full record. Tell a friend can include the spirit category, verdict, bottle identity, flavors and intensity descriptions; an unnamed entry can include its logged date. Ask AI to find similar can include the spirit type, category, verdict, flavors and, for a named entry, identity and intensity descriptions. Ask AI to buy uses bottle identity and category. Built-in text shares never include your notes or price paid. You can edit the preview and add your own content. The text shown in the preview is the text handed to your device's share sheet. |
| `privacyRecipientsHeading` | Other apps and providers |
| `privacyRecipientsBody` | You choose whether and where to share or export. The app does not contact an AI service directly; its AI options prepare text for you to share. The app or service you choose, including an AI or mail provider, handles the content under its own policies and may retain it. The journal cannot control or delete those copies. |
| `privacyCacheHeading` | Temporary files |
| `privacyCacheBody` | Restoring uses an app-cache copy of the file you select. The app attempts to delete that exact copy after reading and validation, including when the backup is rejected. Export uses a temporary JSON file and attempts to remove it after the share sheet settles, including after a partial write fails. Cleanup can fail or be interrupted, and a failed system copy may leave a temporary file whose location the app did not receive. Plaintext cache files may therefore remain. These cleanup attempts do not delete your selected original, chosen destination or recipient copies. |
| `privacyRetentionHeading` | Keeping and deleting your record |
| `privacyRetentionBody` | Entries stay in your local record until you replace the record by restoring a backup or remove app-local data. A confirmed restore replaces all current entries and discards the unfinished draft. Restoring an older backup can bring back entries that are no longer in your current record. Backup files, exports and copies held by other people or providers remain separate; manage those copies yourself. |
| `privacyRemovalBody` | Use Android's app-storage controls or uninstall the app to remove app-local data. This does not remove backup files, exports, shared messages, emails or copies held by other people or providers. Local deletion is not a guarantee of forensic erasure. The app has no account or remote deletion service. |
| `privacyFeedbackHeading` | Feedback and contact |
| `privacyFeedbackBody` | Feedback is optional. Send feedback opens your mail app with only the recipient filled in. The app does not attach your record or draft, prefill message text or send mail automatically. If you send a message, your mail service and the recipient receive its content and information your mail service supplies, such as your sender address. If no composer opens, use your own mail app to write to the address below. Include only what you choose to share. |
| `privacyContactAddress` | CONTACT-1 (authority reference only in this plan) |

The two About cells plus 18 policy cells above are the complete proposed privacy set. `palateSharpeningLine` is the separate minimal INF-02 change. The policy's contact value is localized display content; the mail-intent recipient remains fixed release configuration in settings.tsx. Tests compare both to the independently pinned CONTACT-1 fixture and frozen authority, not to each other alone.

## Policy content parity and hosting form

Implement `docs/privacy-policy.md` as the following ordered content, with each symbolic cell replaced by its exact value above. This is the complete body, with no extra promises or missing caveats. This plan's symbolic representation is not the hosting deliverable.

| Markdown position | App source cell(s), same order |
|---|---|
| H1 | `privacyPolicyTitle` (same title as DrillInHeader) |
| Paragraph | `privacyPolicyIntro` |
| H2 + paragraph | `privacyLocalHeading`, `privacyLocalBody` |
| H2 + paragraph | `privacyFilesHeading`, `privacyFilesBody` |
| H2 + paragraph | `privacySharesHeading`, `privacySharesBody` |
| H2 + paragraph | `privacyRecipientsHeading`, `privacyRecipientsBody` |
| H2 + paragraph | `privacyCacheHeading`, `privacyCacheBody` |
| H2 + two paragraphs | `privacyRetentionHeading`, `privacyRetentionBody`, `privacyRemovalBody` |
| H2 + paragraph + contact line | `privacyFeedbackHeading`, `privacyFeedbackBody`, `privacyContactAddress` |

Compare ordered heading/paragraph bytes after removing only Markdown heading markers and block separators. Do not normalize apostrophes, prose or the contact address. Static Markdown is hosting-ready content only: no tracking script, remotely fetched policy, chosen hosting destination, live URL or publication. No policy effective/publication date is invented.

## Claim → behavior → proof map

Each row becomes a named entry in proposed `docs/privacy-claims.md` and the controlled WDS5.1 NFR-10 amendment. P IDs are planned in `implementation-test-brief.md`; source bearings are in `current-behavior.md`.

| Proposed claim / cell group | Behavior and qualification limit | Planned proof |
|---|---|---|
| About/intro: no account/tracking/telemetry, offline | Local composition only; policy route imports no network/account/backend/store hooks and adds no instrumentation. Source assurance is separate from signed binary/store declarations. | P01/P11/P12; retained network/auth/telemetry gates through capped adapter. |
| About/local: encryption and key custody | SQLCipher configuration, key-first connection, SecureStore only, persist-after-probe. No iOS accessibility or native package assurance inferred. | P01 plus retained lifecycle suites; exact source/candidate map. |
| Files: plaintext, fields and exclusions | Same full JSON serializer for chosen backups/exports includes private fields and timestamps; excludes draft/device key/device-local meta. | P02 synthetic full entries and record flag, actual serializer/export seam. |
| Shares: three target classes/date exception | Actual composer over full snapshot, never notes/price; named/unnamed and AI differences retained. | P03 poisoned private getters and payload-class assertions. |
| Shares: editable preview | User content can contain anything; held value goes verbatim to OS sheet. | P04 actual preview editor and `Share.share` arguments, zero database/draft mutations. |
| Recipients: chosen third parties | OS owns destination; no direct AI call, no recipient erasure API. External retention is outside app control, not newly measured. | P03/P04/P05 source/handoff negatives; no invented provider claim. |
| Cache: attempts, failure and unknown-path limits | R4 cleans only exact owned paths after actual settlement; failures stay silent/countable; interruption/unreturned URI remains a limit. | P07 retained R4 arms and visible policy byte pins; no stronger guarantee. |
| Retention: assigned-source claim boundary | Assigned source lacks per-pour deletion; proposed offline/public cells make no such capability, action, undo or deletion-refresh claim. PR751 is separate primary context only. | P08 source-bound claim audit and offline/public parity; owner final-consolidation checkpoint after PR751 is in the EXACT actual release candidate. |
| Retention: replace-on-restore; copies remain | Confirmed restore replaces current entries/discards draft; older snapshots can reintroduce absent entries. Backups/exports/shares/emails/provider copies remain independent. | P02/P08/P09 plus R1/R3 retained contracts; no per-pour implementation assumed. |
| Removal: app-local scope/uninstall limits | Platform operation, no remote erase/account; no forensic-erasure/native extraction guarantee. | P09 source-limited copy audit; native/store proof pending elsewhere. |
| Feedback: voluntary, recipient only, fallback | One mailto per tap, no subject/body/query/attachment/automatic send; reader can see/select CONTACT-1 offline. | P05/P06/P11/P13; composer cancellation is not observable; inbox pending. |

## Explicit re-pin and reconciliation targets

- INF-01/R5: `apps/mobile/src/strings/content-cpins.part2.test.ts` CPIN-7.6a old summary bytes; preserve ABOUT/feedback bytes and existing key/uniqueness assertions. CPIN-7.6b keeps configuration-vs-action-label meaning; permit only the new policy contact display cell, not an invented mailto localization or new ERR code.
- R5: `apps/mobile/app/settings-matrices-part16.render.test.tsx` W46-11 replaces placeholder expectation with independent exact CONTACT-1 fixture (shape regex alone is insufficient); retain W46-12/13/14 state/silence semantics. Part17 W46-16 replaces universal summary expectation. W46-1/2 and shared rendered-text/control censuses admit precisely the new policy link and updated body; preserve liveness/negative-inventory guards and W46-19 heading rhythm/W46-20 verbatim status fills.
- INF-02/R5: `apps/mobile/src/strings/content-cpins.test.ts` CPIN-1 changes only the sharpening-line byte pin; preserve count/placeholder/other nine cells and independent content gates. Re-anchor any additional exact old-byte oracle found at the assigned candidate, naming it individually. No test is deleted or weakened to make the new wording pass.
- Reconcile `design-artifacts/C-UX-Scenarios/05-cole-protects-the-record/5.1-settings-data/5.1-settings-data.md`: section 4/always-presence, registry, About body + new privacy link, interactions, copy table, NFR-10 claims and spacing descriptions. Retain section headings, State B's omitted automatic-backup heading, sections 2–3 restore overlays and original R3 amendment.
- Reconcile its `Sketches/5.1-settings-data-ascii-v1.md` About surface; `design-artifacts/C-UX-Scenarios/03-drew-meets-his-palate/3.1-your-palate/3.1-your-palate.md` sharpening anatomy/copy/voice only; its sketch only if old sentence appears.
- Reconcile `_bmad-output/planning-artifacts/prds/prd-forgetfuldrinker-2026-08-02/prd.md` FR-49 (single new policy access), NFR-10 (truth map and controlled wording) and FR-31 sharpening words only. Preserve FR-48/R3, engine thresholds and all unrelated requirements. NFR-13 store declarations are a pending owner reconciliation, not classified here.
- Reconcile both `_bmad-output/planning-artifacts/ux-designs/ux-wds-bridge/DESIGN.md` and `EXPERIENCE.md` only where their summaries need to discover the new policy route/copy or require policy reconciliation at final consolidation after PR751 is in the EXACT actual release candidate. Canonical story/sprint/epic statuses stay unchanged; historical completed-story evidence stays historical.
- Implementation DOX: root AGENTS Settings/about privacy wording and INF-02 sharpening description must reflect actual new behavior; no zero-nag registry addition, no unrelated root-prefix/history rewrite. Planning leaves all these product/doc paths untouched.
