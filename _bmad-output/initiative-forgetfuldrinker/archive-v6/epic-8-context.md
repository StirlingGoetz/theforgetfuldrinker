# Epic 8 Context: Friends Beta — Install, Use and Update on Android

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Prepare and verify the full Android friends-beta journey for The Forgetful Drinker, a personal tasting journal for adults. Invited friends should be able to install it from Google Play, use their journal offline, keep their records through a compatible update, and provide useful feedback. Prepare the account, signing, release evidence, privacy and listing materials, and tester guidance needed for that journey.

## Stories

- Story 8.1: Establish the private-beta account and audience plan
- Story 8.2: Give beta users a working feedback route
- Story 8.3: Create a signed Android store build with durable update identity
- Story 8.4: Reconcile the passing performance evidence with release authorization
- Story 8.5: Verify records survive normal beta use and upgrades
- Story 8.6: Verify accessible, offline use on the Android candidate
- Story 8.7: Prepare truthful store materials and simple tester guidance
- Story 8.8: Deliver and verify the invited Google Play beta

## Requirements & Constraints

- Keep Android Internal testing free and restricted to the founder-approved Google accounts. A non-Gmail address is eligible when it is the tester's Google account. Keep private contact lists and credentials outside Git. Require explicit authority for invitations and any change to distribution scope. Closed-test production eligibility, open testing, production publication, and iOS are outside this phase.
- Preserve the existing offline journal, no in-app account, zero app telemetry, and encrypted on-device records. The Google account is for Play eligibility. Explain that user-chosen backups and exports are readable plain files. File providers, recipient apps, and the device mail app operate under their own policies, may need connectivity, and can retain independent copies.
- Tie release claims to the exact selected build. Record the source revision, build identity, increasing version code, bundle digest and signing identities. Reconcile any reused instrumentation, verification APK and Play-delivered APKs with that build. Existing startup and scrolling measurements retain their original meaning and provenance. First display does not establish fully interactive readiness.
- Verify core journal behavior, draft continuity, storage encryption and authorized reopen, backup/export/restore, compatible updates, accessibility, and offline use. Use task-owned fictional records and self-cleaning device tests. Protect the founder's existing device data. Confirm backup coverage before creating extra recovery copies and remove task-owned temporary artifacts after verification.
- Keep GitHub Actions paused. Use local checks, independent review and the project worktree and pull request process. Use risk-based BMAD testing and the mobile-relevant Infrastructure/DevOps checks for signing, credential custody, artifact identity, costs and release operation. No server, cloud architecture or custom monitoring is added by this epic.

## Technical Decisions

- Build the existing Expo/React Native app as a non-debuggable Android store AAB with bundled JavaScript and the ordinary production surface. EAS distribution profiles and Play tracks are separate settings. Record the actual version, signed artifact and build provenance. Keep the upload identity, any compatible test-install signature and the eventual Play signing identity distinct.
- Establish same-signature, increasing-version upgrade evidence using an isolated lower-version baseline and a higher-version candidate. Verify that local records, decryption access and required device preferences remain available. An uninstall/reinstall cannot demonstrate an update. Reconcile Play installation and upgrade independently once a release is authorized.
- Preserve the existing local encryption and user-controlled recovery model. Validate a backup before replacement, give the user a clear confirmation, and make the replacement transactional. Reflect what the app can verify about a write or handoff. A later deletion cannot retroactively remove copies already exported, shared or saved by a provider.

## UX & Interaction Patterns

- Describe the app as a tasting journal for adults. Tie each store claim to verified candidate behavior. Use established branding and capture listing screenshots using fictional entries on the final selected release-signed candidate. Use candid privacy, data handling, age/content and support wording. Keep later listing material distinct from the observed requirements of the selected test track.
- Give testers a short opt-in, install and update guide with the same Google account in Play and on the opt-in page. Put backup first before updating or replacing a record. Cover save, recall, edit, delete, backup/restore and offline use. Explain practical recovery limits and how to report concise steps and the app version without sharing their real journal.
- Keep sharing user-initiated through Android. Feedback hands off to the device mail app and needs a usable fallback. Verify accessibility with native evidence where required, including TalkBack, large text and reduced motion. Check keyboard and interruption behavior without substituting component-test claims for native results.

## Cross-Story Dependencies

- Build on the released scope of Epics 1–7 and the independently reviewed logged-pour deletion change. Keep founder-controlled account, signing and roster inputs private. Epic 9 is deferred and does not block Android.
- Complete account and feedback setup before signing. Bind performance and native checks to the selected candidate and carry those results into the listing and tester guide. Release only after the candidate, materials, eligibility and approval are verified. Retain truthful evidence for delivery and compatible updates through Play.
