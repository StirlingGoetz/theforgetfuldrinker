# Third-party license artifact reconciliation — 2026-12-10

This record closes the source-level reconciliation left open by
[`third-party-license-review.md`](third-party-license-review.md): the 52
declared-only package identities, the MPL-2.0 `lightningcss` question, and the
identified native inputs (SQLCipher/SQLite, OpenSSL and DoubleConversion). It
does **not** clear the product for distribution. The current signed release
artifact has not been produced or inspected, and this is not legal advice or a
legal clearance.

## Binding and method

- Repository commit: `3256bed4642865fea8515b5941a20b849d908b65`.
- Lockfile: `pnpm-lock.yaml` SHA-256
  `c5caee64960dbaf00f97a5013da2c23948a5ce1f4408db3dad841e6c91da933f`.
- Installed graph: the isolated worktree was refreshed with
  `pnpm install --frozen-lockfile --filter mobile... --ignore-scripts` before
  inspection. The primary checkout's `node_modules` was stale (installed
  2026-11-27, before the 2026-12-10 lockfile update) and was not used as
  current evidence.
- Inventory command: `pnpm --filter mobile... licenses list --prod --long
  --json`.
- The app notice
  [`apps/mobile/THIRD_PARTY_NOTICES.md`](../apps/mobile/THIRD_PARTY_NOTICES.md)
  remains byte-identical at SHA-256
  `b1095bb491d2957c32bff07dcfcbcbbf492bc3c6403eccf3435838b6fe529f66`.
  Its generated section is current, and its verified native section already
  contained every applicable term identified below. The repository's evidence
  suite requires those non-generated native bytes to remain unchanged, so this
  record adds evidence rather than rewriting the notice.

## Current declared graph

`pnpm --filter mobile... licenses list --prod --long --json` reports **649
package-name entries**, resolving to **724 installed name/version identities**
in the production graph. All 724 appear in the app notice. This corrects the
earlier `650`/`725` counts in the review document, which predated the
2026-12-10 dependency maintenance update.

**52 name/version identities** have no standalone license, licence, copying or
notice file in their installed package contents. That is the same count the
earlier review recorded, re-derived against the current lockfile. The notice
supplies the applicable standard terms for those identities and retains the
supplied package metadata attribution.

| Declared license | Package-name entries |
|---|---:|
| MIT | 564 |
| ISC | 33 |
| Apache-2.0 | 14 |
| BSD-3-Clause | 15 |
| BlueOak-1.0.0 | 7 |
| BSD-2-Clause | 4 |
| MPL-2.0 | 2 |
| Unlicense | 2 |
| 0BSD | 2 |
| (BSD-3-Clause OR GPL-2.0) | 1 |
| (MIT OR Apache-2.0) | 1 |
| (MIT OR CC0-1.0) | 1 |
| MIT AND Apache-2.0 | 1 |
| Python-2.0 | 1 |
| CC-BY-4.0 | 1 |
| **Total** | **649** |

No GPL-only, LGPL, AGPL or SSPL declaration appears in the declared graph.
That remains an inventory observation about npm declarations, not a guarantee
about non-npm native code or later bundle additions.

## Declared-only reconciliation

Each of the 52 identities was checked against its exact-version upstream
source where a version tag exists, otherwise the source repository's default
branch. Where the package publishes no repository or no license file, the
installed package's README or `UNLICENSE` was read. Findings:

- **33** exact-version upstream license files verified.
- **8** default-branch upstream license files verified (no exact-version tag
  is published at the source repository).
- **3** identities carry a full license text embedded in the installed
  README; **1** carries a README pointer to the base project's MIT text
  (`jimp-compact`).
- **2** version-era metadata cases: installed `bser@2.1.1` and
  `fb-watchman@2.0.2` declare Apache-2.0, while the latest published versions
  (`2.1.2` and `2.0.4`) and the current `meta/watchman` repository license are
  MIT. Both terms are permissive and both packages are build tooling, not
  app-binary inputs. The notice retains the installed versions' declared
  Apache-2.0 fallback.
- **5** identities have no standalone or README license text:
  `@expo/sdk-runtime-versions`, `@expo/ws-tunnel`, `@expo/xcpretty`,
  `client-only` and `server-only`. Three are Expo CLI/config/build-tool inputs;
  `client-only` and `server-only` are expo-router runtime shims that may be
  bundled into app JavaScript. None supplies its own license text; the
  published npm tarballs were checked as well as the installed trees. The
  notice's declared-license fallback is the only term source. These remain
  recorded residuals for supplier clarification, not verified upstream texts.

`@expo/xcpretty@4.4.4` declares BSD-3-Clause. Its archived `expo/expo-cli`
repository contains per-package licenses for other packages but no xcpretty
license file, and the published 4.4.4 tarball contains no license-like file.
The later `4.4.7` release declares MIT and points to `expo/expo`, but that is a
different release contract. The installed version's declared BSD-3-Clause text
is retained; its exact upstream text was not located.

| Identity | Declared | Finding | Evidence |
|---|---|---|---|
| `@expo/devcert@1.2.1` | MIT | Default-branch upstream | `expo/devcert@master/LICENSE` sha256 `ddd64c9417c7…` |
| `@expo/sdk-runtime-versions@1.0.0` | MIT | No standalone text | no repository or standalone/README license text in the published package |
| `@expo/ws-tunnel@2.0.0` | MIT | No standalone text | no repository or standalone/README license text in the published package |
| `@expo/xcpretty@4.4.4` | BSD-3-Clause | No standalone text | archived `expo/expo-cli` tree has no xcpretty license file; declared BSD-3-Clause retained |
| `@react-native/assets-registry@0.86.2` | MIT | Exact-version upstream | `react/react-native@v0.86.2/LICENSE` sha256 `da6d3703ed11…` |
| `@react-native/babel-plugin-codegen@0.86.2` | MIT | Exact-version upstream | `react/react-native@v0.86.2/LICENSE` sha256 `da6d3703ed11…` |
| `@react-native/babel-preset@0.86.2` | MIT | Exact-version upstream | `react/react-native@v0.86.2/LICENSE` sha256 `da6d3703ed11…` |
| `@react-native/codegen@0.86.2` | MIT | Exact-version upstream | `react/react-native@v0.86.2/LICENSE` sha256 `da6d3703ed11…` |
| `@react-native/community-cli-plugin@0.86.2` | MIT | Exact-version upstream | `react/react-native@v0.86.2/LICENSE` sha256 `da6d3703ed11…` |
| `@react-native/debugger-shell@0.86.2` | MIT | Exact-version upstream | `react/react-native@v0.86.2/LICENSE` sha256 `da6d3703ed11…` |
| `@react-native/dev-middleware@0.86.2` | MIT | Exact-version upstream | `react/react-native@v0.86.2/LICENSE` sha256 `da6d3703ed11…` |
| `@react-native/gradle-plugin@0.86.2` | MIT | Exact-version upstream | `react/react-native@v0.86.2/LICENSE` sha256 `da6d3703ed11…` |
| `@react-native/jest-preset@0.86.2` | MIT | Exact-version upstream | `react/react-native@v0.86.2/LICENSE` sha256 `da6d3703ed11…` |
| `@react-native/js-polyfills@0.86.2` | MIT | Exact-version upstream | `react/react-native@v0.86.2/LICENSE` sha256 `da6d3703ed11…` |
| `@react-native/metro-babel-transformer@0.86.2` | MIT | Exact-version upstream | `react/react-native@v0.86.2/LICENSE` sha256 `da6d3703ed11…` |
| `@react-native/metro-config@0.86.2` | MIT | Exact-version upstream | `react/react-native@v0.86.2/LICENSE` sha256 `da6d3703ed11…` |
| `@react-native/normalize-colors@0.86.2` | MIT | Exact-version upstream | `react/react-native@v0.86.2/LICENSE` sha256 `da6d3703ed11…` |
| `@react-native/virtualized-lists@0.86.2` | MIT | Exact-version upstream | `react/react-native@v0.86.2/LICENSE` sha256 `da6d3703ed11…` |
| `babel-plugin-react-compiler@1.0.0` | MIT | Default-branch upstream | `facebook/react@main/LICENSE` sha256 `da6d3703ed11…` |
| `bplist-parser@0.3.1` | MIT | Embedded package text | installed `bplist-parser/README.md` sha256 `4a09c55c64d5…` |
| `bplist-parser@0.3.2` | MIT | Embedded package text | installed `bplist-parser/README.md` sha256 `4a09c55c64d5…` |
| `bser@2.1.1` | Apache-2.0 | Metadata drift | `2.1.1` declares Apache-2.0; latest `2.1.2` declares MIT and current `meta/watchman@main/LICENSE` is MIT |
| `client-only@0.0.1` | MIT | No standalone text | no repository or standalone/README license text in the published package |
| `drizzle-orm@0.45.2` | Apache-2.0 | Exact-version upstream | `drizzle-team/drizzle-orm@0.45.2/LICENSE` (Apache-2.0) |
| `fb-dotslash@0.5.8` | (MIT OR Apache-2.0) | Exact-version upstream | `facebook/dotslash@v0.5.8/LICENSE-MIT` sha256 `da6d3703ed11…` |
| `fb-watchman@2.0.2` | Apache-2.0 | Metadata drift | `2.0.2` declares Apache-2.0; latest `2.0.4` declares MIT and current `meta/watchman@main/LICENSE` is MIT |
| `hermes-compiler@250829098.0.16` | MIT | Default-branch upstream | `facebook/hermes@main/LICENSE` sha256 `da6d3703ed11…` |
| `imurmurhash@0.1.4` | MIT | Exact-version upstream | `jensyt/imurmurhash-js@0.1.4/LICENSE` sha256 `fa0943ddcaa8…` |
| `jest-pnp-resolver@1.2.3` | MIT | Embedded package text | installed `jest-pnp-resolver/README.md` sha256 `c98cc8dba220…` |
| `jimp-compact@0.16.1` | MIT | Readme pointer | installed `jimp-compact/README.md` declares MIT and links Jimp; `oliver-moran/jimp@master/LICENSE` sha256 `942eab097945…` |
| `metro-babel-transformer@0.84.4` | MIT | Exact-version upstream | `facebook/metro@v0.84.4/LICENSE` sha256 `da6d3703ed11…` |
| `metro-cache-key@0.84.4` | MIT | Exact-version upstream | `facebook/metro@v0.84.4/LICENSE` sha256 `da6d3703ed11…` |
| `metro-cache@0.84.4` | MIT | Exact-version upstream | `facebook/metro@v0.84.4/LICENSE` sha256 `da6d3703ed11…` |
| `metro-config@0.84.4` | MIT | Exact-version upstream | `facebook/metro@v0.84.4/LICENSE` sha256 `da6d3703ed11…` |
| `metro-core@0.84.4` | MIT | Exact-version upstream | `facebook/metro@v0.84.4/LICENSE` sha256 `da6d3703ed11…` |
| `metro-file-map@0.84.4` | MIT | Exact-version upstream | `facebook/metro@v0.84.4/LICENSE` sha256 `da6d3703ed11…` |
| `metro-minify-terser@0.84.4` | MIT | Exact-version upstream | `facebook/metro@v0.84.4/LICENSE` sha256 `da6d3703ed11…` |
| `metro-resolver@0.84.4` | MIT | Exact-version upstream | `facebook/metro@v0.84.4/LICENSE` sha256 `da6d3703ed11…` |
| `metro-runtime@0.84.4` | MIT | Exact-version upstream | `facebook/metro@v0.84.4/LICENSE` sha256 `da6d3703ed11…` |
| `metro-source-map@0.84.4` | MIT | Exact-version upstream | `facebook/metro@v0.84.4/LICENSE` sha256 `da6d3703ed11…` |
| `metro-symbolicate@0.84.4` | MIT | Exact-version upstream | `facebook/metro@v0.84.4/LICENSE` sha256 `da6d3703ed11…` |
| `metro-transform-plugins@0.84.4` | MIT | Exact-version upstream | `facebook/metro@v0.84.4/LICENSE` sha256 `da6d3703ed11…` |
| `metro-transform-worker@0.84.4` | MIT | Exact-version upstream | `facebook/metro@v0.84.4/LICENSE` sha256 `da6d3703ed11…` |
| `metro@0.84.4` | MIT | Exact-version upstream | `facebook/metro@v0.84.4/LICENSE` sha256 `da6d3703ed11…` |
| `natural-compare@1.4.0` | MIT | Default-branch upstream | `litejs/natural-compare-lite@main/LICENSE` sha256 `353fe762ba59…` |
| `ob1@0.84.4` | MIT | Exact-version upstream | `facebook/metro@v0.84.4/LICENSE` sha256 `da6d3703ed11…` |
| `react-devtools-core@6.1.5` | MIT | Default-branch upstream | `facebook/react@main/LICENSE` sha256 `da6d3703ed11…` |
| `react-remove-scroll-bar@2.3.8` | MIT | Default-branch upstream | `theKashey/react-remove-scroll-bar@master/LICENSE` sha256 `a79aae0c0f21…` |
| `server-only@0.0.1` | MIT | No standalone text | no repository or standalone/README license text in the published package |
| `standard-navigation@0.0.5` | MIT | Default-branch upstream | `react-navigation/standard-navigation@main/LICENSE` sha256 `77aa111867b2…` |
| `stream-buffers@2.2.0` | Unlicense | Exact-version upstream | `samcday/node-stream-buffer@v2.2.0/UNLICENSE`; installed `UNLICENSE` sha256 `ca2abdf69588…` |
| `structured-headers@0.4.1` | MIT | Default-branch upstream | `evert/structured-header@main/LICENSE` sha256 `b4856b2985b5…` |

All linked files are standard license texts supplied by the package or its
source repository, not newly authored license terms. The app notice's
fallback texts remain the applicable standard MIT/BSD/Apache/Unlicense terms
for the declared-only group.

Full hashes for the installed README/`UNLICENSE` evidence and the linked Jimp
base text:

- `bplist-parser@0.3.1` and `@0.3.2` `README.md`:
  `4a09c55c64d57abe284e09318763dcd69795ed7a201a84edf1bf8774c3b91a8e`
- `jest-pnp-resolver@1.2.3` `README.md`:
  `c98cc8dba220103450a22775c64354d8e3786d9b7299912f75c1f7ffdbf00e98`
- `jimp-compact@0.16.1` `README.md`:
  `972c97f9a3650668316b09c45508054ebb51b6630010dde5d64b4c92687e5b29`
- Jimp base `LICENSE` linked from that README:
  `942eab097945c835cf41abcbf1b9a6659c5d0c3493e60c56796d2e045c219278`
- `stream-buffers@2.2.0` `UNLICENSE`:
  `ca2abdf695884c77ea4b4a5b64ca7b732d9d9dbade4eebc1c2e76c53e9e3bc83`

### Verification

`node scripts/dev/generate-mobile-third-party-notices.mjs --check` completed
with exit 0 and reported:

`PASS mobile third-party notices: entries=649 identities=724 noticeGroups=283 sourceFiles=678 declaredOnly=52`

The published npm tarballs for the five no-text identities were listed and
contain no license-like file; the installed trees agree. The published
`bser@2.1.1`/`fb-watchman@2.0.2` tarballs likewise contain no license file, so
their `package.json` declarations are the available term source.

### Generator coverage limitations

The generator scans files named `LICENSE`, `LICENCE`, `COPYING` or `NOTICE`
(and prefixed variants) but not `UNLICENSE`, and it does not read license
sections embedded in or linked from README files. This is why `stream-buffers`'s
installed `UNLICENSE`, the three README-embedded texts and the `jimp-compact`
README pointer were classified as declared-only. The fallback texts are still
correct for their declared licenses, so no notice term is missing. Changing the
generator would alter its pinned hash and the dependency receipt, so the
limitation is recorded here for the next generator revision rather than changed
in this pass.

## MPL-2.0 determination

The declared graph contains **two MPL-2.0 package names**, resolving to **six
installed identities**:

- `lightningcss@1.30.1`, `lightningcss@1.32.0`, `lightningcss@1.33.0`
- `lightningcss-linux-x64-gnu@1.30.1`, `@1.32.0`, `@1.33.0`

`pnpm why lightningcss` resolves them only through build tooling:
`uniwind@1.12.2` (1.30.1), `@tailwindcss/node@4.3.3` (1.32.0) and
`@expo/metro-config@57.0.8` (1.33.0). The platform package contains a Node
native addon (`lightningcss.linux-x64-gnu.node`), not an Android or iOS
library. The inspected APK contains no `lightningcss` entry or library.

**Determination:** for the inspected build, `lightningcss` is build-only and
no MPL-2.0 source-availability or notice duty attaches to the app binary. Its
MPL-2.0 license texts are already in the app notice. If any MPL-covered file
or binary is later shipped, MPL-2.0 section 3.2 source availability for the
covered files, plus the notice, must be satisfied; MPL does not require
unrelated original app files to be disclosed.

## Native inputs

### SQLCipher and SQLite

The installed `expo-sqlite@57.0.1` source confirms the versions already in the
notice:

- SQLCipher amalgamation: `CIPHER_VERSION_NUMBER 4.7.0`,
  `SQLITE_VERSION "3.49.1"`.
- Ordinary vendored SQLite: `SQLITE_VERSION "3.50.3"`.
- The installed `vendor/sqlcipher` and `vendor/sqlite3` trees contain no
  standalone license files. The notice reproduces the embedded SQLite
  public-domain dedication and the 2008–2024 Zetetic BSD-3-Clause notice.

SQLCipher symbols are present in the built `libexpo-sqlite.so`
(`sqlcipher_extra_init`, `sqlcipherPagerSetCodec`).

### OpenSSL

- Maven AAR: `io.github.ronickg:openssl:3.3.2-1` at SHA-256
  `bdd7fdc6d5534b0c3d1d1b233de4c7a688086aa8b13dcee70699a178a89ee298`.
- The AAR's `META-INF/LICENSE.txt` is the OpenSSL 3.3.2 Apache-2.0 text. The
  POM still declares “Dual OpenSSL and SSLeay License”; both texts remain in
  the notice and the discrepancy is unresolved at the supplier/POM level.
- The built `expo-sqlite-release.aar` contains
  `jni/arm64-v8a/libcrypto.so` (4,978,952 bytes). The inspected APK contains
  the same `libcrypto.so` (SHA-256
  `da06ab9b38e9e28d2f9ab0040d398ec076d981f3a309325971a978e6135b80b1`) and its
  version string is `OpenSSL 3.3.2 3 Sep 2024`. The OpenSSL AAR's prefab
  `libcrypto.so` has a different hash
  (`f8d880e3f14913da95ad31c12650f8c44630962740b05b1e925e930976bd9118`) because
  the app/AAR build strips native libraries; the version identity is the
  reliable link.
- This resolves the earlier `compileOnly` uncertainty for the inspected build:
  OpenSSL is actually present in the built AAR and APK. It does not prove that
  a future build will include it; each release artifact must be re-inspected.

### DoubleConversion

- Installed React Native `third-party-podspecs/DoubleConversion.podspec`
  declares version `1.1.6` with `:license => { :type => 'MIT' }`.
- The exact upstream `google/double-conversion` `v1.1.6` `LICENSE` is
  BSD-3-Clause (SHA-256
  `4af93c12062c58058378de2397dc1c92bbff9ddfb1d583a01c84127557ce97ca`).
- The inspected APK has no separate `libdouble-conversion.so`; the code is
  statically linked into React Native support libraries, where a
  `folly::detail::formatAsDoubleConversion` symbol is visible.
- The notice includes the BSD-3-Clause text and records the podspec
  discrepancy. The source license controls the notice; the discrepancy remains
  a supplier-metadata item.

## Release artifact status

No current signed AAB or APK with provenance to this commit was available. The
only inspected APK is:

- path: `apps/mobile/android/app/build/outputs/apk/release/app-release.apk`
- SHA-256: `fd063f79eea5e8ba8977de73105633218821eeec24830cf2a115220d06e15920`
- built: 2026-11-17 14:30 UTC
- `output-metadata.json`: `versionCode 1`, `versionName 0.0.1`
- current `apps/mobile/app.json`: `versionCode 24`, version `0.0.1`

It is **stale relative to the current candidate** and is not signed-artifact
evidence. It is still useful for native-composition checks because the
expo-sqlite/OpenSSL inputs it contains match the installed package versions.

The APK does **not** bundle `THIRD_PARTY_NOTICES.md` or the SQLCipher,
OpenSSL or DoubleConversion license texts. Its only license/notice entries are
AndroidX `LICENSE.txt` files and an OkHttp `NOTICE`. If the notice is delivered
only as repository documentation, the distribution must host or attach it as
accompanying material and the store listing must expose it. That packaging and
presentation step remains open.

## Remaining open items

1. Produce a current signed AAB/APK at the release commit; record its hash,
   versionCode/versionName, signer and build provenance, then inspect its full
   JavaScript and native contents against the notice.
2. Deliver the notice with the app or as store/accompanying material and verify
   the user-visible path to it.
3. Obtain supplier confirmation for the five identities with no standalone
   text and for the two watchman metadata-drift packages, or record a
   deliberate acceptance decision. Three are tooling inputs and two are small
   expo-router runtime shims; none supplies its own text, so the notice
   attribution remains incomplete for them.
4. Re-check `lightningcss` if the build ever ships an MPL-covered file or
   binary; then satisfy MPL-2.0 section 3.2 source availability.
5. Keep the OpenSSL POM and DoubleConversion podspec discrepancies recorded;
   do not silently replace the supplied texts with inferred ones.
6. Complete qualified legal review. Nothing in this record is a legal
   clearance, a signed-artifact compliance result or a release authorization.

## Evidence identities

- Lockfile: `c5caee64960dbaf00f97a5013da2c23948a5ce1f4408db3dad841e6c91da933f`
- App notice: `b1095bb491d2957c32bff07dcfcbcbbf492bc3c6403eccf3435838b6fe529f66`
- Stale APK: `fd063f79eea5e8ba8977de73105633218821eeec24830cf2a115220d06e15920`
- OpenSSL AAR: `bdd7fdc6d5534b0c3d1d1b233de4c7a688086aa8b13dcee70699a178a89ee298`
- OpenSSL `META-INF/LICENSE.txt` = official 3.3.2 text: `7d5450cb2d142651b8afa315b5f238efc805dad827d91ba367d8516bc9d49e7a`
- Packaged `libcrypto.so`: `da06ab9b38e9e28d2f9ab0040d398ec076d981f3a309325971a978e6135b80b1`
- OpenSSL prefab `libcrypto.so` (unstripped): `f8d880e3f14913da95ad31c12650f8c44630962740b05b1e925e930976bd9118`
- DoubleConversion `v1.1.6` LICENSE: `4af93c12062c58058378de2397dc1c92bbff9ddfb1d583a01c84127557ce97ca`
- React Native/metro Meta MIT text: `da6d3703ed11cbe42bd212c725957c98da23cbff1998c05fa4b3d976d1a58e93`
- `stream-buffers@2.2.0` `UNLICENSE`: `ca2abdf695884c77ea4b4a5b64ca7b732d9d9dbade4eebc1c2e76c53e9e3bc83`

## Follow-up disposition (2026-12-10)

- **Notice delivery:** the app now exposes the complete notice offline under
  Settings → ABOUT → Third-party notices. The screen renders the exact
  canonical notice text through a generated module and is covered by the Node
  and render lanes. The source-level delivery step is closed, and the current
  inspection build confirms the compiled bundle; a release-signed artifact and
  on-device check remain separate.
- **Five no-text packages:** the owner accepts their published MIT/BSD-3-Clause
  declarations with the standard fallback terms already in the notice. See
  [third-party-license-no-text-acceptance-20261210.md](third-party-license-no-text-acceptance-20261210.md).
  This is neither supplier confirmation nor legal clearance. The two watchman
  metadata-drift identities retain their installed-version Apache-2.0
  fallbacks and need no supplier action for this release.
- **Qualified legal review:** excluded by owner decision because the project has
  no legal counsel. No legal-clearance claim is made.
- **MPL-2.0:** the inspected build ships no `lightningcss` file or binary, so no
  section 3.2 source publication is due. The conditional obligation remains if
  a future artifact ships MPL-covered material.
- **OpenSSL and DoubleConversion:** the POM/podspec discrepancies remain
  recorded with the supplied texts; no inferred replacement was made.
- **Signed artifact:** the 10 December 2026 inspection build and its signer
  provenance are recorded in
  [third-party-license-artifact-inspection-20261210.md](third-party-license-artifact-inspection-20261210.md).
  The build is debug-signed: it proves the compiled bundle and notice content,
  but it is an inspection artifact only, never release authorization.
