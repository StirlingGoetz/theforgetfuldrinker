# Story 8.7 Google Play materials

Draft for the free, invite-only Android Internal testing track. This packet contains proposed listing text, a declaration worksheet, and a tester guide. Final candidate, screenshots, and submission remain open.

## Play listing draft

**App name**
The Forgetful Drinker

**Short description**
An offline tasting journal for adults to remember whiskey and other spirits.

**Full description**

The Forgetful Drinker is a personal tasting journal for adults. Save tasting notes and flavor impressions for whiskey and other spirits, then look them up when you want to remember what you thought.

- Keep a catalog of your tastings. Search your catalog by details such as name, origin, or flavor and revisit, edit, or delete individual entries.
- Explore the Palate view to see patterns in the tastings you have recorded.
- Keep your journal on your Android device. Core journal features work offline, and the app requires no account.
- Back up your journal to a folder you choose, export a copy, or restore from a compatible backup. Backups and exports are readable JSON files. Choose a destination you trust.

### Claim and asset checks

| Draft claim | Current source evidence | Exact release check still needed |
|---|---|---|
| Log, recall, edit and delete | [Catalog search facts](../../apps/mobile/src/data/catalog-search.ts#L46-L70) and Catalog and entry routes under `apps/mobile/app/`, including Entry Detail deletion | Create, search by supported fields, edit and delete a fictional entry. In the final copy, describe the confirmed search fields. |
| Palate observations | Palate tab and `apps/mobile/src/strings/en.ts` | Verify the sparse state, then use a fictional record with at least ten entries and three supporting evaluations for the pattern shown. Confirm the app displays the promised pattern. |
| Offline core, no app account | [Privacy claims](../../docs/privacy-claims.md) and the local data path | Launch and try the stated journal flows offline. Treat Play, email, and remote file providers as separate services. |
| Backup, export and restore | `apps/mobile/src/services/backup/` and Settings | Choose a backup folder, log a fictional entry, then locate and read the automatic snapshot in that folder. Separately export a copy, verify the saved export, and restore from a compatible fictional backup. Compare Catalog against the backup. |
| Current notices and privacy | Settings, `apps/mobile/app/notices.tsx`, bundled notices, and the published policy | Open both Settings links and inspect the notices text and privacy copy in the exact release installation. |

Capture the log form, Catalog, and entry detail with fictional names such as Example Lantern. Include Palate only if its actual display supports the claim. Use the app's existing tumbler and amber branding. Review each capture for authentic app UI, private notifications, account details, and unrelated screen content. Record source commit, package, version code, signed AAB digest, installation provenance, and original image digests in private evidence. Use a disposable device or emulator with fictional data. Screenshot acquisition begins only after the final release-signed build has been selected for upload. Earlier code-24 builds and mockups cannot establish this evidence. The private Story 8.7 capture inventory records the older code-20 and code-22 interaction screenshots and the code-24 Windows acceptance and visible TalkBack sets. It records available build and capture provenance, the limits of fictional-data verification, and unreviewed redaction status. All sets are excluded from the listing by build identity. No final listing images have been captured or cleared for publication. [Google Play preview asset rules](https://support.google.com/googleplay/android-developer/answer/9866151)

The approval record preserves the owner's approval of earlier listing text. The exact wording was unavailable in the reviewed records. The text above is a new draft based on the current source and published product description. Owner review of this exact copy and the final assets is pending. [Google Play listing fields](https://support.google.com/googleplay/android-developer/answer/9859152)

## Declaration and Console worksheet

The last verified dashboard readback was **1 of 11** general setup tasks complete. The completed task was **Set privacy policy**. The support email also persisted after reload, while the separate category/contact task stayed open because the category was unselected. Confirm any first-release prerequisites on the Internal release screen once a final AAB and the exact approved accounts are available. The dashboard inventory below records observed setup status. [Internal testing requirements](https://support.google.com/googleplay/android-developer/answer/9845334)

| Console item | Last verified general setup status | First Internal release | Proposed answer or evidence to review |
|---|---|---|---|
| Privacy policy | Complete. Saved URL persisted on reload. | Draft field saved. Check live release prompts and final in-app access. | Prior anonymous HTTPS GET returned 200. The public site is informational. Any new publishing destination needs owner approval. The [hosting record](../../docs/website-publication-20261210.md) and [privacy claim map](../../docs/privacy-claims.md) establish source parity. Compare final-binary wording and access to the hosted policy. |
| Sign-in details / app access | Open. | Release-screen requirement unverified. | [Privacy claim map](../../docs/privacy-claims.md) and the [bundled policy](../../docs/privacy-policy.md) say the app requires no in-app account. The invited Google account controls Play opt-in. Verify unrestricted app feature access on the selected build. |
| Ads | Open. | Release-screen requirement unverified. | Propose **No**, based on the [bundled policy](../../docs/privacy-policy.md), [mobile dependencies](../../apps/mobile/package.json) and [dependency reconciliation](../../docs/third-party-license-reconciliation-20261210.md). Inspect final packaged dependencies and screens before submission. |
| Content rating | Open. | Release-screen requirement unverified. | Review the actual questionnaire against the journal and [current English strings](../../apps/mobile/src/strings/en.ts), including alcohol references and the Palate reflection copy. Use the rating Google returns through the official rating process. |
| Target audience | Open. | Release-screen requirement unverified. | Propose adults only, consistent with the [published product positioning](../../website/index.html) and the adult tasting evidence in the [privacy claim map](../../docs/privacy-claims.md). Confirm live age groups and final imagery with the owner. |
| Data safety | Open on the dashboard. | The form and listing section are exempt while the app is exclusively on Internal testing. | If distribution changes, reconcile the final SDK and OS behavior described below before answering the form. [Data safety requirements](https://support.google.com/googleplay/android-developer/answer/10787469) |
| Government apps | Open. | Release-screen requirement unverified. | Propose the corresponding negative answer. The [app configuration](../../apps/mobile/app.json) and [product positioning](../../website/index.html) identify a private journal without a government service or agency affiliation. Confirm the live question, final app, and assets. |
| Financial features | Open. | Release-screen requirement unverified. | Propose no financial services or transactions. [Privacy claims](../../docs/privacy-claims.md) identify price as local journal data. Confirm the live question and final build. |
| Health | Open. | Release-screen requirement unverified. | Propose no health features. The [Palate strings](../../apps/mobile/src/strings/en.ts) convey personal tasting patterns. Confirm the live form and final listing carry no health or treatment claims. |
| App category and contact | Open. Approved support email persisted. Category unselected. | Release-screen requirement unverified. | Propose **Food & Drink** if available. The [feedback story](8-2-give-beta-users-a-working-feedback-route.md), [canonical contact fixture](../../apps/mobile/src/strings/privacy-contact.fixture.json), and prior Console readback establish the approved address and mail-compose handoff. Actual inbox receipt remains open. |
| Main store listing | Open. | Prepare listing material for later submission. First-release enforcement of individual assets is unverified. | English (United States), App, Free, existing package. Verify exact draft copy, the established icon, feature graphic, and final-candidate phone screenshots with the owner. |

Use the [privacy claims](../../docs/privacy-claims.md) and [dependency reconciliation](../../docs/third-party-license-reconciliation-20261210.md) as the source inventory for the final package review. App source shows no account, ads, tracking, or app telemetry. [App configuration](../../apps/mobile/app.json) and the privacy claim map tie local journal encryption to SQLCipher and separate key storage. Chosen backups and exports can include notes, prices, and tasting intensity selections in readable JSON. The [share composer](../../packages/domain/src/share-payload.ts) sends a limited set of entry details into the preview and excludes notes and prices by default. A user can add text before handing it to Android sharing. [Settings](../../apps/mobile/app/settings.tsx) passes only the configured feedback recipient to the device mail app. Sending is optional and there is no automatic send or attachment. File providers, recipient apps, and mail services can keep copies. Hosted policy delivery and website visitor logging are separate from app behavior.

This is a worksheet. Confirm the exact built package, current form wording, and owner decisions before submission. [App content guidance](https://support.google.com/googleplay/android-developer/answer/9859455) · [Alcohol policy](https://support.google.com/googleplay/android-developer/answer/9878810)

## Friends beta guide draft

1. **Join and install.** Open the organizer's opt-in link on Android. Use the same invited Google account on the opt-in page and in Play. Join, then install from Google Play. If **Install** is missing, check the account selected in Play and contact the organizer. Keep any existing installation and journal data. A forwarded link grants access only to an approved account. Leave invitations to the organizer.
2. **Verify a backup before updating or restoring.** In **Settings**, choose **Export a copy now**. Save the file to a destination you trust, locate it there, and make sure it opens as readable JSON containing the expected journal entries. Keep an independent copy away from the folder or file you could replace. If you cannot verify a readable, independent backup, pause both update and restore. An open share sheet alone does not confirm the file was saved.
3. **Update and check your journal.** After verifying that backup, use **Update** in Google Play. If the button is missing, check the invited account and ask the organizer. Keep the existing installation and data. After the update, check that your records still appear. If they are missing, stop and report it before attempting a restore.
4. **Try the journal.** Save a fictional entry named Example Lantern. Search for **Example Lantern** in **Catalog**, open it, edit its notes, and confirm the edit after reopening. Create and delete another fictional entry, then verify it is absent from Catalog. Deletion leaves earlier backups, exports, and shared copies in place. Try the core actions with networking off. Play, email, and some file destinations may need a connection.
5. **Try recovery with fictional data.** Skip this exercise if your journal contains real entries. Make and verify a readable backup as above, then make a fictional change. In **Settings**, select **Restore from backup**, choose the intended backup, and confirm the replacement warning. Check that the earlier entries and their values are back and the later fictional change is absent. Restore replaces the current journal and discards an unfinished draft. An older backup can bring back deleted entries. If you cancel or the backup is rejected, check that your current entries remain. If the result is unclear or the expected records are missing, keep your independent copy and contact the organizer before retrying. Losing the app-local record without a usable backup may make it unrecoverable.
6. **Send feedback.** Use **Settings → Send feedback** and review the draft in your mail app before deciding whether to send it. If it does not open, use your own mail app and the support contact in the privacy policy. Include the app version, steps, and what you expected and saw. Use fictional examples and leave your real journal out of reports. [Privacy policy](https://stirlinggoetz.github.io/theforgetfuldrinker/privacy/)

Owner-only distribution record: verify the first test roster privately, use the approved Play opt-in link once available, and check the guide against the final build before use. Store tester addresses, access checks, invite links and screenshots for review in private evidence.
