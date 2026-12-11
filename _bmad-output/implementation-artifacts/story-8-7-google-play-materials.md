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
| Log, recall, edit and delete | Catalog and entry routes under `apps/mobile/app/`, including the Entry Detail deletion flow | Create, search by supported fields, edit and delete a fictional entry. In the final copy, describe the confirmed search fields. |
| Palate observations | Palate tab and `apps/mobile/src/strings/en.ts` | Verify the sparse state, then use a fictional record with at least ten entries and three supporting evaluations for the pattern shown. Confirm the app displays the promised pattern. |
| Offline core, no app account | [Privacy claims](../../docs/privacy-claims.md) and the local data path | Launch and try the stated journal flows offline. Treat Play, email, and remote file providers as separate services. |
| Backup, export and restore | `apps/mobile/src/services/backup/` and Settings | Open and read an exported copy. Restore a compatible fictional record and verify the resulting Catalog. |
| Current notices and privacy | Settings, `apps/mobile/app/notices.tsx`, bundled notices, and the published policy | Open both Settings links and inspect the notices text and privacy copy in the exact release installation. |

Capture the log form, Catalog, and entry detail with fictional names such as Example Lantern. Include Palate only if its actual display supports the claim. Use the app's existing tumbler and amber branding. Review each capture for authentic app UI, private notifications, account details, and unrelated screen content. Record source commit, package, version code, signed AAB digest, installation provenance, and original image digests in private evidence. Use a disposable device or emulator with fictional data. Screenshot acquisition begins only after the final release-signed build has been selected for upload. Earlier code-24 builds and mockups cannot establish this evidence. The historical accessibility evidence folders contain interaction screenshots and recordings from older validation builds. They have been excluded by build provenance. No retained original has been qualified as final listing material or privacy-reviewed for publication. [Google Play preview asset rules](https://support.google.com/googleplay/android-developer/answer/9866151)

The approval record preserves the owner's approval of earlier listing text. The exact wording was unavailable in the reviewed records. The text above is a new draft based on the current source and published product description. Owner review of this exact copy and the final assets is pending. [Google Play listing fields](https://support.google.com/googleplay/android-developer/answer/9859152)

## Declaration and Console worksheet

The last verified Play Console readback shows the public privacy URL and support email saved in the existing unpublished draft. The dashboard reports 1 of 11 complete because app category remains unselected. Recheck the live Console before applying any proposal. Google allows Internal testing before all general app setup is finished. For first delivery, confirm an eligible account list, the intended Internal track, an approved AAB, and whatever requirements that release screen actually presents. The 11-item dashboard is a general setup checklist. [Internal testing requirements](https://support.google.com/googleplay/android-developer/answer/9845334)

| Console item | Last verified state | Internal track / proposed answer |
|---|---|---|
| Privacy policy | URL saved, setup item complete | Confirm whether the Internal release asks for further action. Verify the final app's Privacy policy screen against the hosted copy and Play's in-app access requirement. |
| Sign-in details / app access | Open on setup checklist | General setup. Source shows no in-app sign-in, account, or special reviewer credentials. The invited Google account controls Play eligibility. Confirm feature access on the final build. |
| Ads | Open on setup checklist | General setup. Propose **No** from current source and inventory. Recheck packaged libraries and final screens. |
| Content rating | Open on setup checklist | General setup. Answer the live questionnaire about alcohol references and journal features. This is a personal tasting journal with no alcohol sales, public feed or competitive drinking. Use the rating returned by the rating authorities. |
| Target audience | Open on setup checklist | General setup. Propose adults only. Confirm the live age-group choices with the owner. Avoid visuals or descriptions encouraging underage, excessive, or competitive drinking. |
| Data safety | Open on setup checklist | Internal-only listing exemption. Before changing tracks, reconcile actual SDK and OS behavior with the form's collection and sharing questions. |
| Government apps | Open on setup checklist | General setup. Source shows no government agency service or representation. Check the actual form before proposing the corresponding negative answer. |
| Financial features | Open on setup checklist | General setup. Source shows no payments, financial services or financial transactions. Recording a price in a journal is a personal note. Check the live choices. |
| Health | Open on setup checklist | General setup. Source shows no medical, fitness or treatment feature. Confirm the form against Palate and the final listing wording. |
| App category and contact | Email saved, category unselected | General setup. Propose **Food & Drink** if offered. Prior app-origin mail-compose evidence covers handoff. Receipt of an actual test email remains open. |
| Store listing | Open on setup checklist | General setup. English (United States), App, Free, and the existing package. Review draft copy, the established icon, the feature graphic, and final-candidate phone screenshots before any submission. |

General setup indicates where the item appears in the Console. Item-by-item enforcement for the first Internal release has not been observed on the release screen.

The app keeps an encrypted journal on the device. Chosen JSON exports and backups contain full entries, potentially including notes, prices, and tasting intensity selections. Shares and feedback use system handoffs selected by the person using the app. File providers, recipients and mail services may keep copies. Review these distinctions against the exact build and current questionnaire. The owner reviews factual and legal declarations before submission. [App content guidance](https://support.google.com/googleplay/android-developer/answer/9859455) · [Alcohol policy](https://support.google.com/googleplay/android-developer/answer/9878810) · [Privacy claims](../../docs/privacy-claims.md)

## Friends beta guide draft

1. **Join and install.** On your Android phone, open the opt-in link supplied by the organizer. Use the same invited Google account on the opt-in page and in the Play Store. Join, then install from Google Play. For later updates, use **Update** in Play. Only approved accounts can join even if a link is forwarded. Leave invitations to the organizer and send any requests for additional access there. After an update, verify your records still appear before considering a restore.
2. **Back up first.** Before an update or restore, use **Settings → Export a copy now**. Save the file using the available destination, then locate it and make sure it is readable. Keep an independent copy away from the folder or file you will replace. You can also set up **Choose a backup folder** under Automatic Backup. Treat readable JSON as private. A share sheet opening is only a handoff.
3. **Try the journal.** Use a fictional entry such as Example Lantern. Save it, find it again in Catalog, edit its notes, and confirm the edit after reopening. Make another fictional entry and delete that one to check it disappears. Try the core actions with networking off. Play, email, and some file destinations may need a connection.
4. **Try recovery with fictional data.** Export a known journal, make a fictional change, then choose **Settings → Restore from backup**. Read the replacement warning and cancel if you are unsure. Confirm only if the selected file is the one you intended. Restore replaces your current journal and discards an unfinished draft. An older copy may contain deleted entries. If a backup is rejected or the result is unclear, check Catalog. Keep your current data and independent copy, and report what happened before trying again. Losing the app-local record without a usable backup may make it unrecoverable. If your journal contains real entries, skip the replacement exercise.
5. **Send feedback.** Use **Settings → Send feedback**. The device mail app opens a draft for you to review and send. If this fails, use your own mail app and the support contact in the privacy policy. Include the app version, steps, and what you expected and saw. Use fictional examples and keep real journal data out of reports. [Privacy policy](https://stirlinggoetz.github.io/theforgetfuldrinker/privacy/)

Owner-only distribution record: verify the first test roster privately, use the approved Play opt-in link once available, and check the guide against the final build before use. Store tester addresses, access checks, invite links and screenshots for review in private evidence.
