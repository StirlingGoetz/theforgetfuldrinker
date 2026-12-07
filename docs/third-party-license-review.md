# Third-party license and proprietary-distribution review

Reviewed 6 December 2026 against the checked-in mobile package manifest, the installed production-dependency graph for that manifest, `THIRD_PARTY_NOTICES.md`, the new `apps/mobile/THIRD_PARTY_NOTICES.md`, the bundled flavor data and local native-module sources. The follow-up added the missing JavaScript notices and verified the specifically identified native-library notices.

**Scope and limit:** This is a source-inventory and license-obligation review, not legal advice or a legal clearance. It does not verify the final signed app bundle, its stores, notices rendered inside it, ownership of original contributions, trademark availability or contracts outside this repository. Those points need confirmation before distribution; the final bundle and its notice surfaces must be re-audited whenever dependencies or bundled content change.

## Conclusion

The reviewed dependency declarations are compatible **in principle** with distributing the app while keeping original project code under default copyright and an all-rights-reserved, non-open-source license. No declared dependency requires the original app as a whole to use an open-source license.

The missing source-level notices identified by the initial review are now supplied in `apps/mobile/THIRD_PARTY_NOTICES.md`. It includes the declared production graph, supplied license/NOTICE texts, explicit license choices and the verified identified native inputs. Fifty-two installed package identities have no standalone license/notice file in their package contents; the document retains their license declarations and package metadata attribution with the applicable standard terms, rather than silently omitting them. Reconcile those distributions with upstream source notices and compare the entire app notice against the actual release artifacts before publishing. This is **not a final signed-artifact compliance result**. Retaining attribution, license texts and any required source or change notices is separate from licensing the original app itself.

## What the inspected notices cover

- The BMAD Core, Method, Builder, Test Architecture, Creative Intelligence, DevOps and historical Whiteport material quoted in `THIRD_PARTY_NOTICES.md` is MIT-licensed. MIT permits commercial and proprietary reuse, modification and distribution when its copyright and permission notices are retained.
- The linked seccomp profile is Apache-2.0. It is development-container infrastructure, not an observed shipped-app component. Apache-2.0 likewise permits proprietary distribution subject to its license, attribution, NOTICE and change-notice requirements.
- Trademark paragraphs in those licenses do not relicense original project material and do not authorize use of third-party names or logos as product branding.
- The checked-in local native modules introduce no separate copyleft grant or third-party license claim in their sources. They do not replace the licenses of the Expo/React Native and native libraries they consume.

## Declared mobile production graph

The audit used `pnpm --filter mobile... licenses list --prod --long --json` with the installed app manifest, excluding devDependencies. This yields a **declared dependency graph**, not proof of which files Metro, the native build or an app store ultimately packages. Some build/configuration tools appear in this graph even when they do not ship on a device. The table's 650 package-name entries resolve to 725 installed name/version identities because the command groups multiple versions under one name; the app notice inventories all 725 identities.

Regenerate the JavaScript portion with `node scripts/dev/generate-mobile-third-party-notices.mjs` and check freshness with the same command plus `--check`. The generator changes only the marked JavaScript section, preserving the verified native notices and remaining obligations.

| Declared license | Package-name entries | Proprietary-distribution treatment |
|---|---:|---|
| MIT | 565 | Permissive; retain copyright and license notices. |
| ISC | 33 | Permissive; retain notices. |
| Apache-2.0 | 14 | Permissive with license, NOTICE where supplied, and modified-file notice obligations. |
| BSD-3-Clause | 15 | Permissive; retain notices and endorsement restriction. |
| BSD-2-Clause | 4 | Permissive; retain notices and endorsement restriction. |
| BlueOak-1.0.0 | 7 | Permissive; retain license notices. |
| Unlicense | 2 | Public-domain dedication/permissive fallback, not a reason to suppress supplied notices. |
| 0BSD | 2 | Zero-obligation BSD variant; preserve provenance in the notice inventory. |
| MIT AND Apache-2.0 | 1 | Both license sets apply to their identified material. |
| MIT OR Apache-2.0 | 1 | A dual-licensing choice is available; record the chosen notices. |
| MIT OR CC0-1.0 | 1 | MIT is the straightforward attribution-preserving choice. |
| BSD-3-Clause OR GPL-2.0 | 1 | Choose **BSD-3-Clause**, not the GPL-2.0 branch. |
| Python-2.0 | 1 | Permissive with notice obligations; identified in build tooling. |
| CC BY 4.0 | 1 | Attribution and change indication are required when the covered data is distributed. |
| MPL-2.0 | 2 | File-level weak copyleft, not whole-app copyleft; covered-file source and notice duties apply if shipped. |
| **Total** | **650** | Package-name entries; **725 installed name/version identities** are separately inventoried in the app notice. |

No GPL-only, LGPL, AGPL, SSPL or similarly strong network/copyleft declaration appeared in this declared graph. That is an inventory observation, not a guarantee about non-npm native code or arbitrary additions to a release bundle.

### Items needing deliberate treatment

- **lightningcss / lightningcss-linux-x64-gnu:** MPL-2.0. Local package placement associates this with CSS/native build processing. If it remains build-only, it is not an app-binary obligation. If any MPL-covered file or binary is shipped, comply with MPL notices and make the corresponding covered source available under MPL-2.0. MPL does not generally require unrelated original app files to be disclosed.
- **node-forge:** declared `(BSD-3-Clause OR GPL-2.0)`. The app notice selects BSD-3-Clause, preserves the supplied attribution and does not select the GPL-2.0 branch.
- **fb-dotslash / type-fest:** declared MIT alternatives. The app notice selects MIT for fb-dotslash `(MIT OR Apache-2.0)` and type-fest `(MIT OR CC0-1.0)`, without treating those alternatives as an additional copyleft obligation.
- **caniuse-lite:** CC BY 4.0. Its supplied attribution and complete bundled text are included. It is ordinarily build support data; if distributed inside an app or website payload, apply the license's attribution, link and change-indication requirements.
- **@expo-google-fonts/material-symbols:** declared `MIT AND Apache-2.0`. Font/software attribution and both applicable notice texts must be retained if this material enters the bundle; do not confuse this with serving third-party web fonts.
- **argparse:** Python-2.0 appears in build tooling, not as a reason to relicense the app.
- The many MIT/BSD/ISC/Apache components are not “attribution-free.” Their permission allows proprietary licensing of original code, not removal of their own notices.

## Native notices supplied and remaining artifact review

Npm declarations alone do not cover native artifacts. The app notice now includes the following verified inputs, while leaving final bundle reconciliation open:

- The installed Expo SQLite package vendors SQLite and SQLCipher and, when SQLCipher is enabled, selects a crypto provider for the target platform. The SQLCipher amalgamation identifies SQLite 3.49.1 and SQLCipher 4.7.0; the ordinary SQLite amalgamation identifies 3.50.3. The actual embedded SQLite public-domain dedication and 2008–2024 Zetetic BSD-3-Clause notice are reproduced.
- `io.github.ronickg:openssl:3.3.2-1` was inspected as the exact Maven AAR, not inferred from its name. Its ARM64 binary identifies OpenSSL 3.3.2 and its embedded license is byte-identical to the official `openssl-3.3.2` Apache-2.0 text; the app notice records the AAR SHA-256 and includes that text. The POM instead names legacy “Dual OpenSSL and SSLeay License,” so the legacy texts are also retained and the discrepancy is recorded rather than silently resolved. A `compileOnly` declaration in Expo SQLite's build file remains insufficient proof of final app inclusion or exclusion.
- iOS SQLCipher selects the platform CommonCrypto path in the installed podspec; this does not remove SQLite/SQLCipher notice duties.
- React Native 0.86.2 and Hermes `hermes-v0.17.0` have byte-identical MIT notices, reproduced once. Exact notices for fbjni 0.7.0, Folly 2024.11.18.00, Boost 1.83.0 and boost-for-react-native 1.84.0, fast_float 8.0.0, fmt 12.1.0, glog 0.3.5, nlohmann/json 3.11.2, gflags 2.2.0 and SocketRocket 0.7.1 are included.
- DoubleConversion 1.1.6's React Native podspec says `MIT`, while its exact upstream `v1.1.6` license is BSD-3-Clause. The actual source text is included and the discrepancy is explicitly retained for final artifact/supplier reconciliation.

These additions do not claim a census of every native object, transitive Maven/CocoaPods artifact or store addition. Compare the final APK/AAB and later iOS archive with the notice file and add any further supplied copyright, license, NOTICE and source-availability notices. The current website has no dependency bundle; this section concerns the mobile app, not the static HTML/CSS payload.

## Bundled flavor content and other non-code material

`apps/mobile/src/assets/data/flavor-lexicon.json` records research sources including SWRI and other flavor wheels, Wikipedia, WSET material, sherry-cask literature and Irish-whiskey tasting references. Its shipped entries are 70 short flavor labels, seven family groupings and cask associations; it does not embed wheel artwork or long tasting article passages.

Short factual descriptors are ordinarily a lower copyright risk than copied prose, artwork, diagrams or a substantially reproduced creative compilation. Nevertheless:

- The team's selection, ordering and family/cask mappings should be reviewed against the actual source material if any compilation was substantially copied. A research citation is not a license.
- Do not add wheel images, logos, proprietary diagrams or descriptive text without confirming the applicable rights and attribution/share-alike terms.
- Wikipedia and other CC BY-SA text, if later copied or adapted beyond short factual descriptors, can carry attribution and share-alike duties. None is established by the brief JSON labels alone.
- Product names used as tasting examples or sources do not supply trademark endorsements. This review performs no trademark clearance for the app name, third-party brands or store presentation.

## Required pre-distribution checks

1. Produce the release candidates for every intended platform and resolve the exact bundled JavaScript, native libraries, fonts, images and data.
2. Compare those resolved artifacts with `apps/mobile/THIRD_PARTY_NOTICES.md`; add anything missing, including copyright attribution, NOTICE files and required change notices. Reconcile the 52 declared-only fallback entries with their upstream source distributions. Preserve the reconciled notice with each release candidate.
3. Keep the documented MPL and CC BY treatment and BSD/MIT dual-license choices explicit; neither silently exclude them nor publish the whole app under their terms by default. Retain any MPL-covered-file source obligations that apply to shipped material.
4. Reconcile native AAB/APK and later iOS contents with the notices, especially the OpenSSL POM discrepancy, DoubleConversion podspec discrepancy, SQLCipher/OpenSSL, Hermes and all other React Native support libraries found in those artifacts.
5. Make required attribution and licenses available in the distributed app or accompanying distribution material as appropriate to each component.
6. Confirm original-code ownership: contributor, contractor, employer or other rights assignments cannot be proved from dependency metadata. Default copyright for original material assumes those rights are secured.
7. Have qualified counsel review any uncertain flavor-compilation copying, contribution ownership or remaining licensing edge case before commercial or public distribution.

Until those artifact-specific checks are completed, describe licensing as **prepared for proprietary distribution but not finally cleared**, not as legally approved.
