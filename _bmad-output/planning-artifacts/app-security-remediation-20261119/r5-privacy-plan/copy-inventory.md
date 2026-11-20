# Complete presentation-copy inventory

Pinned source `2fcaa4f6124aae5edb8a5ee7a931634689a933b3`; every static cell in en.ts is inventoried below (222 cells), including dormant/tombstoned values so absence cannot hide an incentive. Separate primary context PR751 has 7 additional cells inventoried below; they are not assigned-source cells or capability proof. This is source analysis, not an executed externalized-copy gate or a store-policy ruling.

## Decisions and interpretation

- INF-02 remains LOW advisory, original MEDIUM concern retained; no demonstrated store violation. One minimal wording amendment is proposed because the sharpening sentence explicitly rewards reaching a logged-pour count. It is a presentation decision within R5, not a claim that counts measure consumption volume or rate.
- Preserve internal 3/10 thresholds, every state/CTA and the factual count/leaning/observations templates. No consumption timer, quota, streak, badge, health/sobriety/breathalyzer claim or age wall is added.
- `catalogEmptyBody` promises quick logging, not faster drinking; `Log a pour` records an experience; Liked/Loved/Disliked/Fine describe taste. Backup protection and the milestone are data-protection prompts, not drinking achievements. Buy/price-comparison text is deliberate user-requested text, not a timed sale, transaction or volume incentive. Keep those bytes.
- Flavor descriptor `Medicinal`, when present in the data corpus, describes taste; it is not a health claim. Taxonomy/brand/place words and user-entered content are distinguished from app-authored encouragement.
- User-entered notes, prices, names, custom tags, folder display names and edited share text are verbatim dynamic content, not editorial copy. Do not silently sanitize stored facts or pretend arbitrary user wording was exhaustively screened.
- Proposed policy paragraphs in copy-policy.md are also part of this inventory; all are descriptive, with no consumption-volume/rate/urgency/health framing. The only editorial replacements are the two cells explicitly marked CHANGE below. Contact configuration changes separately to CONTACT-1.

## Every existing en.ts cell

| Key / line | Exact current copy | Current → proposed / finding |
|---|---|---|
| `appTitle`:25 | The Forgetful Drinker — placeholder | Identical; production-referenced |
| `tabCatalogLabel`:29 | Catalog | Identical; production-referenced |
| `tabPalateLabel`:30 | Palate | Identical; production-referenced |
| `logActionLabel`:31 | Log a pour | Identical; production-referenced |
| `settingsActionLabel`:32 | Settings | Identical; production-referenced |
| `appHeading`:36 | The Forgetful Drinker | Identical; dormant/tombstone or indirect data reference; no new consumer |
| `catalogHeading`:37 | Your Record | Identical; production-referenced |
| `palateHeading`:42 | Your Palate | Identical; production-referenced |
| `catalogTypeOther`:43 | Other | Identical; production-referenced |
| `backActionLabel`:44 | Back | Identical; production-referenced |
| `catalogSearchPlaceholder`:53 | Search name, origin, flavor… | Identical; production-referenced |
| `catalogSearchFieldLabel`:54 | Search your record | Identical; production-referenced |
| `catalogSearchClearLabel`:55 | Clear search | Identical; production-referenced |
| `catalogSearchGlyph`:56 | 🔍 | Identical; production-referenced |
| `catalogSearchClearGlyph`:57 | ✕ | Identical; production-referenced |
| `catalogFilterAllLabel`:64 | All | Identical; production-referenced |
| `catalogFilterAllAccessibilityLabel`:65 | Filter: All | Identical; production-referenced |
| `catalogFilterDislikedLabel`:66 | Filter: Disliked | Identical; production-referenced |
| `catalogFilterFineLabel`:67 | Filter: Fine | Identical; production-referenced |
| `catalogFilterLikedLabel`:68 | Filter: Liked | Identical; production-referenced |
| `catalogFilterLovedLabel`:69 | Filter: Loved | Identical; production-referenced |
| `catalogNoResultsBody`:80 | No matches — try a different search or clear the filter. | Identical; production-referenced |
| `catalogNoResultsClearAction`:81 | Clear search & filters | Identical; production-referenced |
| `catalogEmptyHeading`:82 | Nothing here yet | Identical; production-referenced |
| `catalogEmptyBody`:83 | Log your first pour — it takes less than a minute. | Identical; production-referenced |
| `catalogEmptyLogCta`:84 | Log a pour | Identical; production-referenced |
| `catalogEmptyRestoreLink`:85 | Restoring from a backup? Open Settings → | Identical; production-referenced |
| `entryDetailTastedLabel`:97 | What I tasted | Identical; production-referenced |
| `entryDetailIntensityLabel`:98 | How intense | Identical; production-referenced |
| `entryDetailNotesLabel`:99 | My notes | Identical; production-referenced |
| `entryDetailDetailsLabel`:100 | Details | Identical; production-referenced |
| `entryDetailPricePaidLabel`:101 | Price paid | Identical; production-referenced |
| `entryDetailLoggedTemplate`:102 | Logged {date} | Identical; production-referenced |
| `entryDetailShareLabel`:110 | Share | Identical; production-referenced |
| `entryDetailEditLabel`:111 | Edit | Identical; production-referenced |
| `entryDetailShareIcon`:112 | ↑ | Identical; production-referenced |
| `entryDetailEditIcon`:113 | ✎ | Identical; production-referenced |
| `catalogPlaceholderBody`:119 | Your catalog fills as you log pours. | Identical; dormant/tombstone or indirect data reference; no new consumer |
| `palatePlaceholderBody`:120 | Your palate takes shape from your logged pours. | Identical; dormant/tombstone or indirect data reference; no new consumer |
| `logPlaceholderBody`:121 | Log a pour and pick it back up any time. | Identical; dormant/tombstone or indirect data reference; no new consumer |
| `entryDetailPlaceholderBody`:129 | This entry can't be found right now. | Identical; dormant/tombstone or indirect data reference; no new consumer |
| `settingsPlaceholderBody`:137 | Your settings live here. | Identical; dormant/tombstone or indirect data reference; no new consumer |
| `entryEditPlaceholderBody`:148 | Editing this entry is on the way. | Identical; dormant/tombstone or indirect data reference; no new consumer |
| `entrySharePlaceholderBody`:156 | Sharing this entry is on the way. | Identical; dormant/tombstone or indirect data reference; no new consumer |
| `palateFullContextTemplate`:167 | From your {n} pours: | Identical; production-referenced |
| `palateEmergingContextTemplate`:168 | Early signal from {n} pours: | Identical; production-referenced |
| `palateSharpeningLine`:169 | The picture sharpens as you log — around 10 pours it gets genuinely interesting. | CHANGE → Patterns reflect the pours already in your record. (INF-02/R5) |
| `palateObservationsLabel`:171 | So far, in counts | Identical; production-referenced |
| `palateFullHeadlineTemplate`:172 | Your palate leans {family}. | Identical; production-referenced |
| `palateEmergingHeadlineTemplate`:173 | Your palate leans {family} so far. | Identical; production-referenced |
| `palateNearEmptyStatement`:174 | Your palate emerges from what you log. | Identical; production-referenced |
| `palateNearEmptyCountsTemplate`:180 | {n} pours logged · {liked} Liked · {loved} Loved | Identical; production-referenced |
| `palateNearEmptyCountsSingularTemplate`:181 | {n} pour logged · {liked} Liked · {loved} Loved | Identical; production-referenced |
| `palateNearEmptyLogCta`:182 | Log a pour | Identical; production-referenced |
| `palateFamilyFractionTemplate`:200 | {Tag} — {liked} of {n} Liked · {loved} of {n} Loved | Identical; production-referenced |
| `palateIntensityAnsweredTemplate`:201 | You lean {pole} over {pole} ({k} of {n} answered) | Identical; production-referenced |
| `milestoneSuggestionHeadline`:215 | Your palate is taking shape — protect it | Identical; production-referenced |
| `milestoneSuggestionCtaLabel`:216 | Set up automatic backups | Identical; production-referenced |
| `milestoneSuggestionDismissAction`:217 | Dismisses this suggestion permanently | Identical; production-referenced |
| `shareTargetFriend`:227 | Tell a friend | Identical; production-referenced |
| `shareTargetAiFindSimilar`:228 | Ask AI · find similar | Identical; production-referenced |
| `shareTargetAiBuy`:229 | Ask AI · buy this bottle | Identical; production-referenced |
| `shareBuyNeedsNameReason`:230 | needs a logged name | Identical; production-referenced |
| `shareFriendIntroLoved`:246 | I loved this {category}: | Identical; production-referenced |
| `shareFriendIntroLiked`:247 | I liked this {category}: | Identical; production-referenced |
| `shareFriendIntroFine`:248 | This {category} was fine: | Identical; production-referenced |
| `shareFriendIntroDisliked`:249 | I disliked this {category}: | Identical; production-referenced |
| `shareFriendIntroLovedUnnamed`:250 | I loved this {category}, logged {date}. | Identical; production-referenced |
| `shareFriendIntroLikedUnnamed`:251 | I liked this {category}, logged {date}. | Identical; production-referenced |
| `shareFriendIntroFineUnnamed`:252 | This {category} was fine, logged {date}. | Identical; production-referenced |
| `shareFriendIntroDislikedUnnamed`:253 | I disliked this {category}, logged {date}. | Identical; production-referenced |
| `shareFriendTagsTwo`:254 | {tag} and {tag} | Identical; production-referenced |
| `shareFriendTagsThree`:255 | {tag}, {tag} and {tag} | Identical; production-referenced |
| `shareFriendIntensityTwo`:256 | {pole}, {pole} | Identical; production-referenced |
| `shareFriendIntensityThree`:257 | {pole}, {pole}, {pole} | Identical; production-referenced |
| `shareFriendExperienceBoth`:258 | {tags} — {intensity}. | Identical; production-referenced |
| `shareFriendExperienceTagsOnly`:259 | {tags}. | Identical; production-referenced |
| `shareFriendExperienceIntensityOnly`:260 | {intensity}. | Identical; production-referenced |
| `shareFindSimilarTemplate`:261 | Find me other {type}s similar to one I {verdict}: {identity} ({category}) — {tags}, {intensity}. Suggest bottles with a one-line reason each. | Identical; production-referenced |
| `shareBuyTemplate`:263 | Find the best current price for {identity} ({category}) from reputable online shops. Only include results showing the bottle in stock at the quoted price — exclude listings where the price changes on the product page or stock isn't real. Report shop, price, and stock status. | Identical; production-referenced |
| `shareSparseNameNote`:265 | No name logged yet — add one in Edit for a findable share. | Identical; production-referenced |
| `sharePreviewLabel`:279 | EXACTLY WHAT SENDS: | Identical; production-referenced |
| `sharePreviewEditIcon`:280 | ✎ | Identical; production-referenced |
| `sharePreviewEditLabel`:281 | Edit | Identical; production-referenced |
| `shareSendLabel`:293 | Share… | Identical; production-referenced |
| `entryEditVerdictLabel`:306 | Verdict | Identical; production-referenced |
| `entryEditNameLabel`:307 | Name | Identical; production-referenced |
| `entryEditTypeLabel`:308 | Type | Identical; production-referenced |
| `entryEditOriginLabel`:309 | Origin | Identical; production-referenced |
| `entryEditLoggedNotEditableTemplate`:310 | Logged {date}, not editable | Identical; production-referenced |
| `entryEditVerdictOptionDisliked`:311 | Edit verdict to Disliked | Identical; production-referenced |
| `entryEditVerdictOptionFine`:312 | Edit verdict to Fine | Identical; production-referenced |
| `entryEditVerdictOptionLiked`:313 | Edit verdict to Liked | Identical; production-referenced |
| `entryEditVerdictOptionLoved`:314 | Edit verdict to Loved | Identical; production-referenced |
| `entryEditSaveAction`:324 | Save | Identical; production-referenced |
| `entryEditDiscardConfirmTitle`:325 | Discard changes? | Identical; production-referenced |
| `entryEditDiscardConfirmAction`:326 | Discard changes | Identical; production-referenced |
| `entryEditKeepEditingAction`:327 | Keep editing | Identical; production-referenced |
| `logTypeLabel`:330 | What kind of spirit? | Identical; production-referenced |
| `entryNameFallback`:331 | Untitled {type} | Identical; production-referenced |
| `logFlavorsLabel`:332 | What do you taste? | Identical; production-referenced |
| `logFlavorsMore`:341 | (+ more) | Identical; dormant/tombstone or indirect data reference; no new consumer |
| `logFlavorsMoreAccessibilityLabel`:342 | Show all flavor choices | Identical; dormant/tombstone or indirect data reference; no new consumer |
| `logFlavorsExpandedAnnouncement`:343 | All flavor choices shown. Sweet family first. | Identical; dormant/tombstone or indirect data reference; no new consumer |
| `logIntensityLabel`:344 | How intense? | Identical; production-referenced |
| `logIntensitySweet`:345 | Sweet | Identical; production-referenced |
| `logIntensityDry`:346 | Dry | Identical; production-referenced |
| `logIntensityLight`:347 | Light | Identical; production-referenced |
| `logIntensityFull`:348 | Full | Identical; production-referenced |
| `logIntensitySmooth`:349 | Smooth | Identical; production-referenced |
| `logIntensityPunchy`:350 | Punchy | Identical; production-referenced |
| `logIntensityUnanswered`:351 | Not answered | Identical; production-referenced |
| `logIntensityAxis`:352 | {left} to {right} | Identical; production-referenced |
| `logIntensityMidway`:353 | midway between {left} and {right} | Identical; production-referenced |
| `logIntensityCloser`:354 | closer to {pole} | Identical; production-referenced |
| `logOriginLabel`:355 | Where's it from? | Identical; production-referenced |
| `logTypeScotch`:356 | Scotch | Identical; production-referenced |
| `logTypeBourbon`:357 | Bourbon | Identical; production-referenced |
| `logTypeRye`:358 | Rye | Identical; production-referenced |
| `logTypeRum`:359 | Rum | Identical; production-referenced |
| `logTypeIrish`:360 | Irish | Identical; production-referenced |
| `logTypeOtherExpanded`:361 | Other (+) | Identical; production-referenced |
| `logTypeAmericanSingleMalt`:362 | American Single Malt | Identical; production-referenced |
| `logTypeJapanese`:363 | Japanese | Identical; production-referenced |
| `logTypeCanadian`:364 | Canadian | Identical; production-referenced |
| `logTypeWorldWhisky`:365 | World Whisky | Identical; production-referenced |
| `logTypeDependentResetAnnouncement`:366 | Spirit Type changed. Origin, distillery, and bottling choices were reset. | Identical; production-referenced |
| `logDiscardEntryActionLabel`:373 | Discard entry | Identical; production-referenced |
| `logDiscardConfirmTitle`:374 | Discard this entry? | Identical; production-referenced |
| `logDiscardKeepAction`:375 | Keep | Identical; production-referenced |
| `logDiscardDiscardAction`:376 | Discard | Identical; production-referenced |
| `logOriginRekeyAnnouncement`:381 | Origin options changed. Previous origin cleared. | Identical; production-referenced |
| `logDistilleryLabel`:385 | Distillery or brand | Identical; production-referenced |
| `logDistilleryPlaceholder`:386 | Tap to choose — or skip | Identical; production-referenced |
| `logDistilleryOtherOption`:387 | Other | Identical; production-referenced |
| `logDistilleryFieldLabel`:395 | Choose distillery or brand | Identical; production-referenced |
| `logDistilleryFilterLabel`:396 | Filter distilleries | Identical; production-referenced |
| `logDistilleryOtherInputLabel`:397 | Other distillery or brand | Identical; production-referenced |
| `logDistillerySheetOpenedAnnouncement`:398 | Distillery choices shown. Type to filter. | Identical; production-referenced |
| `logDistillerySheetCloseLabel`:401 | Close distillery choices | Identical; production-referenced |
| `logExpressionPlaceholder`:408 | Which bottling? (optional) | Identical; production-referenced |
| `logExpressionInputLabel`:409 | Bottling name (optional) | Identical; production-referenced |
| `logExpressionSuggestionsAnnouncement`:414 | Bottling suggestions shown. | Identical; production-referenced |
| `logVerdictSaveDisliked`:421 | Save entry as Disliked | Identical; production-referenced |
| `logVerdictSaveFine`:422 | Save entry as Fine | Identical; production-referenced |
| `logVerdictSaveLiked`:423 | Save entry as Liked | Identical; production-referenced |
| `logVerdictSaveLoved`:424 | Save entry as Loved | Identical; production-referenced |
| `logVerdictSavedMorph`:425 | ✓ Saved | Identical; production-referenced |
| `logEntryWriteRetryAction`:426 | Try again | Identical; production-referenced |
| `errorEntryWriteLog`:429 | Couldn't save — free up space and tap again. | Identical; production-referenced |
| `errorEntryWriteEdit`:430 | Couldn't save. Your changes are still here. | Identical; production-referenced |
| `errorEntryWriteEditAction`:431 | Try again | Identical; production-referenced |
| `errorEntryNotFound`:434 | This entry can't be found. | Identical; production-referenced |
| `errorEntryNotFoundAction`:435 | Back | Identical; production-referenced |
| `errorPalateDerive`:438 | Your pours are still here — the palate view couldn't be drawn. | Identical; production-referenced |
| `errorPalateDeriveAction`:439 | Go to Catalog | Identical; production-referenced |
| `errorShareCompose`:442 | This entry can't be read. | Identical; production-referenced |
| `errorShareComposeAction`:443 | Back to entry | Identical; production-referenced |
| `errorRestoreInvalidSentence`:447 | Your current record was not changed. | Identical; production-referenced |
| `errorStoreRead`:450 | Couldn't load your record. | Identical; production-referenced |
| `errorStoreReadAction`:451 | Try again | Identical; production-referenced |
| `errorTaxonomyLoad`:458 | The app couldn't load its built-in reference data. | Identical; production-referenced |
| `errorTaxonomyLoadAction`:459 | Try again | Identical; production-referenced |
| `settingsBackupSectionLabel`:470 | AUTOMATIC BACKUP | Identical; production-referenced |
| `settingsBackupHeadline`:471 | Protect your record | Identical; production-referenced |
| `settingsBackupBody`:472 | Back up automatically after every pour you log. Stored as a plain file in a folder you choose — anyone who can open that folder can read it. We never see it. | Identical; production-referenced |
| `settingsBackupChooseFolderCta`:474 | Choose a backup folder | Identical; production-referenced |
| `settingsBackupStatusTitle`:475 | ✓ Backed up | Identical; production-referenced |
| `settingsBackupLastBackupTemplate`:476 | Last backup: {relative date}, {time} | Identical; production-referenced |
| `settingsBackupFolderTemplate`:477 | Folder: {name} | Identical; production-referenced |
| `settingsBackupFailureReason`:478 | Couldn't use that folder. It may be read-only or unavailable. | Identical; production-referenced |
| `settingsBackupChangeFolderLabel`:484 | Change folder | Identical; production-referenced |
| `settingsExportSectionLabel`:493 | EXPORT / RESTORE | Identical; production-referenced |
| `settingsExportCtaLabel`:494 | Export a copy now | Identical; production-referenced |
| `settingsExportSavedLabel`:495 | Copy saved ✓ | Identical; production-referenced |
| `settingsRestoreCtaLabel`:509 | Restore from backup | Identical; production-referenced |
| `settingsRestoreGateTitle`:510 | Replace your current record? | Identical; production-referenced |
| `settingsRestoreGateBody`:511 | This will replace your current record ({m} entries) with {n} entries from {date}. Any unsaved log draft will be discarded. | Identical; production-referenced |
| `settingsRestoreGateConfirmLabel`:513 | Restore | Identical; production-referenced |
| `settingsRestoreGateCancelLabel`:514 | Cancel | Identical; production-referenced |
| `settingsRestoreSuccessTitle`:515 | ✓ Record restored | Identical; production-referenced |
| `settingsRestoreSuccessProof`:516 | {n} entries restored | Identical; production-referenced |
| `settingsRestoreSuccessBackupDate`:517 | Backup from {date} | Identical; production-referenced |
| `settingsRestoreTimestampTemplate`:518 | {date} at {time} UTC | Identical; production-referenced |
| `settingsRestoreViewCatalogLabel`:519 | View my catalog | Identical; production-referenced |
| `settingsRestoreFailureTitle`:520 | Couldn't restore | Identical; production-referenced |
| `settingsRestoreFailureReason`:521 | This file isn't a valid backup, or it's from an older app version. | Identical; production-referenced |
| `settingsRestoreFailureVersionReason`:523 | This backup was made by a different version of the app. | Identical; production-referenced |
| `settingsRestoreTryAnotherLabel`:524 | Try another file | Identical; production-referenced |
| `settingsRestoreUnverifiedTitle`:526 | Restore applied | Identical; production-referenced |
| `settingsRestoreUnverifiedBody`:527 | Your backup was applied, but confirmation could not finish. View your catalog to check your record. | Identical; production-referenced |
| `settingsRestoreUnknownTitle`:529 | Restore result unknown | Identical; production-referenced |
| `settingsRestoreUnknownBody`:530 | We couldn't confirm whether your backup was applied. View your catalog to check your record. | Identical; production-referenced |
| `settingsAboutSectionLabel`:544 | ABOUT | Identical; production-referenced |
| `settingsAboutPrivacyStatement`:545 | This app collects no data. Everything stays on your device and in your backup folder. | CHANGE → No account, tracking or telemetry. Your local record is encrypted. Backups and exports you choose are plain text; shares and feedback use your device's apps. (INF-01/R5) |
| `settingsAboutFeedbackLink`:547 | Send feedback → | Identical; production-referenced |
| `flavorSearchPlaceholder`:564 | Find a flavor… | Identical; production-referenced |
| `flavorSearchFieldLabel`:565 | Search flavors | Identical; production-referenced |
| `flavorSearchClearGlyph`:566 | ✕ | Identical; production-referenced |
| `flavorSearchClearLabel`:567 | Clear flavor search | Identical; production-referenced |
| `flavorSearchNoMatch`:568 | No flavors match that search. | Identical; production-referenced |
| `flavorCaskSectionLabel`:569 | FROM THE CASK | Identical; production-referenced |
| `flavorCaskExBourbon`:570 | Ex-Bourbon cask | Identical; production-referenced |
| `flavorCaskCabSauvignon`:571 | Cabernet Sauvignon cask | Identical; production-referenced |
| `flavorCaskMadeira`:572 | Madeira cask | Identical; production-referenced |
| `flavorCaskPort`:573 | Port cask | Identical; production-referenced |
| `flavorCaskRum`:574 | Rum cask | Identical; production-referenced |
| `flavorCaskLensAnnouncementTemplate`:575 | {cask} flavors shown: {flavors}. | Identical; production-referenced |
| `flavorCaskGlyph`:576 | 🥃 | Identical; production-referenced |
| `flavorFamilyGlyphSweet`:577 | 🍯 | Identical; production-referenced |
| `flavorFamilyGlyphFruit`:578 | 🍒 | Identical; production-referenced |
| `flavorFamilyGlyphSpiceHerbal`:579 | 🌿 | Identical; production-referenced |
| `flavorFamilyGlyphFloralGreen`:580 | 🌸 | Identical; production-referenced |
| `flavorFamilyGlyphSmokeEarth`:581 | 🔥 | Identical; production-referenced |
| `flavorFamilyGlyphAgedWoody`:582 | 🛢️ | Identical; production-referenced |
| `flavorFamilyGlyphGrain`:583 | 🌾 | Identical; production-referenced |
| `flavorTileCheckmark`:584 | ✓ | Identical; production-referenced |
| `flavorCaskSherry`:591 | Sherry cask | Identical; production-referenced |
| `flavorCustomFamilyLabel`:592 | Your flavors | Identical; production-referenced |
| `flavorCustomGlyph`:593 | ✨ | Identical; production-referenced |
| `flavorSearchAddTemplate`:594 | Add "{query}" as a flavor | Identical; production-referenced |
| `entryEditRetiredFlavorsNote`:602 | Still saved: {tags} | Identical; production-referenced |

## Separate primary context: PR751 additions (not assigned behavior proof)

Read-only source `040a1ebf17d32019b1ab9fb33bce30b7d17556a8`; these cells are absent from assigned HEAD and are retained solely as optional primary context. No R5 implementation, integration or test prerequisite follows. Owner reconciles policy/proof after PR751 is in the EXACT actual release candidate.

| Key / merged line | Exact merged copy | Proposed |
|---|---|---|
| `entryDetailDeleteLabel`:126 | Delete | Identical; destructive record management, no consumption encouragement |
| `entryDetailDeleteIcon`:127 | 🗑 | Identical; destructive record management, no consumption encouragement |
| `entryDeleteConfirmTitle`:128 | Delete this pour? | Identical; destructive record management, no consumption encouragement |
| `entryDeleteKeepAction`:129 | Keep it | Identical; destructive record management, no consumption encouragement |
| `entryDeleteConfirmAction`:130 | Delete | Identical; destructive record management, no consumption encouragement |
| `errorEntryWriteDelete`:457 | Couldn't delete. Your pour is still saved. | Identical; destructive record management, no consumption encouragement |
| `errorEntryWriteDeleteAction`:458 | Try again | Identical; destructive record management, no consumption encouragement |

## Full dynamic display-data coverage

`display-data-inventory.json` enumerates every label/name/family field in the three bundled display corpora, with JSON pointers and source SHA256, rather than silently omitting taxonomy/brand labels. Brand/place/flavor terms carry no app-authored consumption-rate or urgency instructions; preserve them. Distinct repeated terms remain identifiable by pointer.

| Remaining channel | Exact authority / disposition |
|---|---|
| Verdict words and icons | `packages/domain/src/verdict.ts`; locked Disliked/Fine/Liked/Loved and glyphs; preserve. |
| Date/folder/count/slider compositions | Existing en.ts templates plus stored values; UTC dates/relative-date vocabulary and numeric plain counts are factual context, not health or consumption-rate estimates. |
| DrillInHeader exit glyphs | Consumed UI component back/cancel glyphs; caller supplies localized label; no editorial advice. |
| OS-owned picker/share/mail/confirmation UI | App-supplied labels are inventoried above; native UI belongs to chosen OS/apps and is not relabeled app-authored copy. |
| Application name/native launcher | `apps/mobile/app.json` name The Forgetful Drinker; unchanged adult journal brand, no health/safety promise. |
| Derived identity/unknown/retired labels | Existing fallback template and stored text; no new transformation, threshold or incentive. |

## Coverage limits and owner handoff

Full assigned static prose inventory is based on all 222 en.ts cells; the seven separate primary deletion additions remain optional context only; production references were mapped over non-test app/shared UI TS/TSX. A targeted production-source search found the sharpening line as the sole matching incentive phrase and no breathalyzer, sobriety, health, consumption-volume/rate or urgency prose. Matches about key accessibility and backup health are comments/technical concepts, not user advice. This is not a scanner execution or proof against every imaginable phrasing; downstream copy census/externalization gates and independent review remain required.

Existing release/materials owner receives INF-02 LOW/original MEDIUM and the changed sentence for candidate screenshots/listing review. No age-rating number, store classification, underage feature, public audience expansion or legal conclusion is invented. Hosting/Console/inbox/candidate evidence stays pending with its owner.
