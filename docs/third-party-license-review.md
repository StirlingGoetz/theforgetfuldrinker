# Third-party license and proprietary-distribution review

Reviewed 6 December 2026 against the checked-in mobile package manifest, the installed production-dependency graph for that manifest, `THIRD_PARTY_NOTICES.md`, the new `apps/mobile/THIRD_PARTY_NOTICES.md`, the bundled flavor data and local native-module sources. The follow-up added the missing JavaScript notices and verified the specifically identified native-library notices. A 10 December 2026 pass re-derived the graph from the current lockfile, reconciled all 52 declared-only identities against upstream source or embedded package text, resolved the `lightningcss` build-only question and re-inspected the SQLCipher/OpenSSL/DoubleConversion inputs; its evidence is recorded in [third-party-license-reconciliation-20261210.md](third-party-license-reconciliation-20261210.md). A same-day delivery pass added the in-app notice screen, recorded the owner acceptance for the five no-text packages in [third-party-license-no-text-acceptance-20261210.md](third-party-license-no-text-acceptance-20261210.md), and excluded qualified legal review by owner decision because the project has no counsel.

**Scope and limit:** This is a source-inventory and license-obligation review, not legal advice or a legal clearance. It does not verify the final signed app bundle, its stores, ownership of original contributions, trademark availability or contracts outside this repository. The 10 December 2026 delivery pass adds a source-level in-app notice path and a current-build artifact check where recorded; the final signed bundle and its store presentation must still be re-audited whenever dependencies or bundled content change.

## Conclusion

The reviewed dependency declarations are compatible **in principle** with distributing the app while keeping original project code under default copyright and an all-rights-reserved, non-open-source license. No declared dependency requires the original app as a whole to use an open-source license.

The missing source-level notices identified by the initial review are now supplied in `apps/mobile/THIRD_PARTY_NOTICES.md`. It includes the declared production graph, supplied license/NOTICE texts, explicit license choices and the verified identified native inputs. Fifty-two installed package identities have no standalone license/notice file in their package contents; the document retains their license declarations and package metadata attribution with the applicable standard terms, rather than silently omitting them. The 10 December 2026 pass verified 45 of those 52 against exact-version or default-branch upstream files, license text embedded in the installed package, or a base-project license linked from the installed README; five have no located license text and two show package-metadata drift from the current upstream repository. The five no-text identities are now covered by a documented owner acceptance of their published declarations, with the standard fallback terms retained; that is an owner risk decision, not supplier confirmation. Compare the entire app notice against the actual release artifacts before publishing. This is **not a final signed-artifact compliance result**. Retaining attribution, license texts and any required source or change notices is separate from licensing the original app itself.

Qualified legal review is excluded from the release gates by owner decision (2026-12-10) because this project has no legal counsel. That exclusion does not convert this engineering reconciliation into legal clearance, and it does not waive any third-party license term.

## What the inspected notices cover

- The BMAD Core, Method, Builder, Test Architecture, Creative Intelligence, DevOps and historical Whiteport material quoted in `THIRD_PARTY_NOTICES.md` is MIT-licensed. MIT permits commercial and proprietary reuse, modification and distribution when its copyright and permission notices are retained.
- The linked seccomp profile is Apache-2.0. It is development-container infrastructure, not an observed shipped-app component. Apache-2.0 likewise permits proprietary distribution subject to its license, attribution, NOTICE and change-notice requirements.
- Trademark paragraphs in those licenses do not relicense original project material and do not authorize use of third-party names or logos as product branding.
- The checked-in local native modules introduce no separate copyleft grant or third-party license claim in their sources. They do not replace the licenses of the Expo/React Native and native libraries they consume.

## Declared mobile production graph

The audit used `pnpm --filter mobile... licenses list --prod --long --json` with the installed app manifest, excluding devDependencies. This yields a **declared dependency graph**, not proof of which files Metro, the native build or an app store ultimately packages. Some build/configuration tools appear in this graph even when they do not ship on a device. The table's 649 package-name entries resolve to 724 installed name/version identities because the command groups multiple versions under one name; the app notice inventories all 724 identities.

Regenerate the JavaScript portion with `node scripts/dev/generate-mobile-third-party-notices.mjs` and check freshness with the same command plus `--check`. The generator changes only the marked JavaScript section, preserving the verified native notices and remaining obligations.

| Declared license | Package-name entries | Proprietary-distribution treatment |
|---|---:|---|
| MIT | 564 | Permissive; retain copyright and license notices. |
| ISC | 33 | Permissive; retain notices. |
| Apache-2.0 | 14 | Permissive with license, NOTICE where supplied, and modified-file notice obligations. |
| BSD-3-Clause | 15 | Permissive; retain notices and endorsement restriction. |
| BSD-2-Clause | 4 | Permissive; retain notices. |
| BlueOak-1.0.0 | 7 | Permissive; retain license notices. |
| Unlicense | 2 | Public-domain dedication/permissive fallback, not a reason to suppress supplied notices. |
| 0BSD | 2 | Zero-obligation BSD variant; preserve provenance in the notice inventory. |
| MIT AND Apache-2.0 | 1 | Both license sets apply to their identified material. |
| MIT OR Apache-2.0 | 1 | A dual-licensing choice is available; record the chosen notices. |
| MIT OR CC0-1.0 | 1 | MIT is the straightforward attribution-preserving choice. |
| BSD-3-Clause OR GPL-2.0 | 1 | Choose **BSD-3-Clause**, not the GPL-2.0 branch. |
| Python-2.0 | 1 | Permissive with notice obligations; identified in build tooling. |
| CC BY 4.0 | 1 | Attribution and change indication are required when the covered data is distributed. |
| MPL-2.0 | 2 | File-level weak copyleft, not whole-app copyleft; two package names resolve to six installed identities, all build-only in the inspected build. Covered-file source and notice duties apply only if shipped. |
| **Total** | **649** | Package-name entries; **724 installed name/version identities** are separately inventoried in the app notice. |

No GPL-only, LGPL, AGPL, SSPL or similarly strong network/copyleft declaration appeared in this declared graph. That is an inventory observation, not a guarantee about non-npm native code or arbitrary additions to a release bundle.

### Items needing deliberate treatment

- **lightningcss / lightningcss-linux-x64-gnu:** MPL-2.0. Two package names resolve to six installed identities across versions 1.30.1, 1.32.0 and 1.33.0. `pnpm why lightningcss` resolves them only through `uniwind`, `@tailwindcss/node` and `@expo/metro-config`; the platform package supplies a Node native addon, not an Android/iOS library, and the inspected APK contains no lightningcss entry. They are build-only in the inspected build, so no app-binary obligation attaches. If any MPL-covered file or binary is shipped, comply with MPL notices and make the corresponding covered source available under MPL-2.0. MPL does not generally require unrelated original app files to be disclosed.
- **node-forge:** declared `(BSD-3-Clause OR GPL-2.0)`. The app notice selects BSD-3-Clause, preserves the supplied attribution and does not select the GPL-2.0 branch.
- **fb-dotslash / type-fest:** declared MIT alternatives. The app notice selects MIT for fb-dotslash `(MIT OR Apache-2.0)` and type-fest `(MIT OR CC0-1.0)`, without treating those alternatives as an additional copyleft obligation.
- **caniuse-lite:** CC BY 4.0. Its supplied attribution and complete bundled text are included. It is ordinarily build support data; if distributed inside an app or website payload, apply the license's attribution, link and change-indication requirements.
- **@expo-google-fonts/material-symbols:** declared `MIT AND Apache-2.0`. Font/software attribution and both applicable notice texts must be retained if this material enters the bundle; do not confuse this with serving third-party web fonts.
- **argparse:** Python-2.0 appears in build tooling, not as a reason to relicense the app.
- The many MIT/BSD/ISC/Apache components are not “attribution-free.” Their permission allows proprietary licensing of original code, not removal of their own notices.

## In-app notice delivery (2026-12-10)

The app-distribution notice is now reachable inside the app:

- **Settings → ABOUT → Third-party notices →** opens a back-only, scrollable
  screen. The control is a user-initiated link, not a prompt or telemetry event.
- `apps/mobile/app/notices.tsx` renders the notice offline. It has no store,
  network, share, analytics or lifecycle side effects.
- The delivered source is the exact canonical
  `apps/mobile/THIRD_PARTY_NOTICES.md`, materialized into
  `apps/mobile/src/legal/third-party-notices.generated.ts` by
  `scripts/dev/sync-mobile-third-party-notices-module.mjs`. The Node lane proves
  byte equality, and `scripts/tests/test-third-party-notice-delivery.sh` fails
  closed if the module is stale.
- `apps/mobile/src/legal/notice-markdown.ts` is a display-only projection: it
  removes the generator's Markdown formatting markers for readability and keeps
  fenced license and notice line content intact (edge blank lines are trimmed
  for display). It is not a second legal source.

This resolves the source-level "deliver the notice with the app" step. The
notice text is now part of the app's JavaScript bundle rather than a
repository-only document. The 10 December 2026 inspection build confirms the
compiled APK/AAB bundle contains the complete notice text exactly once and
compiles the Settings link and `/notices` route; see
[third-party-license-artifact-inspection-20261210.md](third-party-license-artifact-inspection-20261210.md).
That build is debug-signed and inspection-only, so a release-identity artifact
and an on-device check remain separate obligations. Store material may
additionally point to the in-app screen; no hosted notice URL is required by
this implementation.

Npm declarations alone do not cover native artifacts. The app notice now includes the following verified inputs, while leaving final bundle reconciliation open:

- The installed Expo SQLite package vendors SQLite and SQLCipher and, when SQLCipher is enabled, selects a crypto provider for the target platform. The SQLCipher amalgamation identifies SQLite 3.49.1 and SQLCipher 4.7.0; the ordinary SQLite amalgamation identifies 3.50.3. The actual embedded SQLite public-domain dedication and 2008–2024 Zetetic BSD-3-Clause notice are reproduced.
- `io.github.ronickg:openssl:3.3.2-1` was inspected as the exact Maven AAR, not inferred from its name. Its ARM64 binary identifies OpenSSL 3.3.2 and its embedded license is byte-identical to the official `openssl-3.3.2` Apache-2.0 text; the app notice records the AAR SHA-256 and includes that text. The POM instead names legacy “Dual OpenSSL and SSLeay License,” so the legacy texts are also retained and the discrepancy is recorded rather than silently resolved. The built `expo-sqlite` AAR and the inspected APK both contain `libcrypto.so` (the APK copy hashes to `da06ab9b…` and reports OpenSSL 3.3.2), so the earlier `compileOnly` uncertainty is resolved for that built artifact: OpenSSL is present. A future build must be re-inspected rather than assumed.
- iOS SQLCipher selects the platform CommonCrypto path in the installed podspec; this does not remove SQLite/SQLCipher notice duties.
- React Native 0.86.2 and Hermes `hermes-v0.17.0` have byte-identical MIT notices, reproduced once. Exact notices for fbjni 0.7.0, Folly 2024.11.18.00, Boost 1.83.0 and boost-for-react-native 1.84.0, fast_float 8.0.0, fmt 12.1.0, glog 0.3.5, nlohmann/json 3.11.2, gflags 2.2.0 and SocketRocket 0.7.1 are included.
- DoubleConversion 1.1.6's React Native podspec says `MIT`, while its exact upstream `v1.1.6` license is BSD-3-Clause (license SHA-256 `4af93c12062c…`). The actual source text is included and the discrepancy is explicitly retained for final artifact/supplier reconciliation. The inspected APK has no separate `libdouble-conversion.so`; the code is statically linked into React Native support libraries.

These additions do not claim a census of every native object, transitive Maven/CocoaPods artifact or store addition. Compare the final APK/AAB and later iOS archive with the notice file and add any further supplied copyright, license, NOTICE and source-availability notices. The current website has no dependency bundle; this section concerns the mobile app, not the static HTML/CSS payload.

The previously inspected APK reports `versionCode 1`/`version 0.0.1`, was built on 2026-11-17 and does not bundle the notice texts; it is now stale and is not signed-artifact evidence. The 10 December 2026 inspection build (`versionCode 24`, debug-signed) supersedes it for content review: both its APK and AAB bundles carry the complete canonical notice exactly once, together with the Settings link and `/notices` route. Delivering the notice with the app is therefore closed at source and compiled-bundle level. A release-identity-signed artifact and an on-device screen check remain required before distribution.

## Bundled flavor content and other non-code material

`apps/mobile/src/assets/data/flavor-lexicon.json` records research sources including SWRI and other flavor wheels, Wikipedia, WSET material, sherry-cask literature and Irish-whiskey tasting references. Its shipped entries are 70 short flavor labels, seven family groupings and cask associations; it does not embed wheel artwork or long tasting article passages.

Short factual descriptors are ordinarily a lower copyright risk than copied prose, artwork, diagrams or a substantially reproduced creative compilation. Nevertheless:

- The team's selection, ordering and family/cask mappings should be reviewed against the actual source material if any compilation was substantially copied. A research citation is not a license.
- Do not add wheel images, logos, proprietary diagrams or descriptive text without confirming the applicable rights and attribution/share-alike terms.
- Wikipedia and other CC BY-SA text, if later copied or adapted beyond short factual descriptors, can carry attribution and share-alike duties. None is established by the brief JSON labels alone.
- Product names used as tasting examples or sources do not supply trademark endorsements. This review performs no trademark clearance for the app name, third-party brands or store presentation.

## Required pre-distribution checks

1. Produce the release candidates for every intended platform and resolve the exact bundled JavaScript, native libraries, fonts, images and data.
2. Compare those resolved artifacts with `apps/mobile/THIRD_PARTY_NOTICES.md`; add anything missing, including copyright attribution, NOTICE files and required change notices. The 52 declared-only fallback entries have now been reconciled at source level in [third-party-license-reconciliation-20261210.md](third-party-license-reconciliation-20261210.md): 45 have located upstream, embedded or README-linked text, five have no located text and two show metadata drift. Preserve the reconciled notice with each release candidate.
3. Keep the documented MPL and CC BY treatment and BSD/MIT dual-license choices explicit; neither silently exclude them nor publish the whole app under their terms by default. Retain any MPL-covered-file source obligations that apply to shipped material.
4. Reconcile native AAB/APK and later iOS contents with the notices, especially the OpenSSL POM discrepancy, DoubleConversion podspec discrepancy, SQLCipher/OpenSSL, Hermes and all other React Native support libraries found in those artifacts. The inspected build confirms SQLCipher 4.7.0/SQLite 3.49.1 and 3.50.3, OpenSSL 3.3.2 and the DoubleConversion discrepancy; a release-identity-signed candidate remains uninspected.
5. The source now delivers the full notice inside the app under Settings → ABOUT → Third-party notices, and the 10 December 2026 inspection build confirms the compiled bundle carries the complete text. Confirm the same on a release-identity-signed artifact and that the on-device path opens and reads correctly; store material may also point to it.
6. Confirm original-code ownership: contributor, contractor, employer or other rights assignments cannot be proved from dependency metadata. Default copyright for original material assumes those rights are secured.
7. Qualified legal review is excluded by owner decision because the project has no legal counsel. Do not claim legal clearance. Revisit the documented residual questions only if the project scope, dependency set or distribution model materially changes.

Until those artifact-specific checks are completed, describe licensing as **prepared for proprietary distribution but not finally cleared**, not as legally approved.
