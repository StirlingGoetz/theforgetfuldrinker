# Third-party notice artifact inspection (2026-12-10)

## Purpose and limit

This record checks a freshly built Android App Bundle and release-mode APK for
the third-party notice delivery shipped by this change. It is an
**inspection-only** artifact: both files are signed with the local Android debug
key, not with a release/upload identity. It is therefore not a signed release
artifact, not store-submission evidence and not release authorization. The
source review, the 52-identity reconciliation and the five no-text acceptance
remain separate records; nothing here is legal clearance.

## Build inputs

- Source: the working tree of `feat/third-party-notice-delivery` based on
  `origin/main` `72f0a3f4cdeedfd4cf8e18fd3c53478cb7ea3fb2`.
- App identity: `com.forgetfuldrinker`, versionName `0.0.1`, versionCode `24`
  (`apps/mobile/app.json` and the generated Gradle project agree).
- Canonical app notice: `apps/mobile/THIRD_PARTY_NOTICES.md`, 692,393 UTF-8
  bytes, SHA-256 `b1095bb491d2957c32bff07dcfcbcbbf492bc3c6403eccf3435838b6fe529f66`.
- Toolchain: Temurin OpenJDK `17.0.21.1`, Gradle `9.3.1`, Android platform 36,
  build-tools `36.0.0`, NDK `27.1.12297006` (Gradle also installed
  `27.0.12077973` for `expo-sqlite`).
- Command (from `apps/mobile/android`, with `JAVA_HOME`/`ANDROID_HOME` set to a
  provisioned SDK and telemetry disabled):
  `./gradlew :app:bundleRelease :app:assembleRelease --no-daemon`.

## Artifacts

| Artifact | Size (bytes) | SHA-256 |
|---|---:|---|
| `app-release.apk` | 125,474,943 | `293dfa377862128a46158ed8e6e264e9f431d47ae56858d3c6d0d148fa434657` |
| `app-release.aab` | 92,988,218 | `7dc47cda8eecf7aaf547df4f83890e99a5caf365d67aebe87b6178cb880a10a9` |

- APK badging: `package=com.forgetfuldrinker`, `versionCode=24`,
  `versionName=0.0.1`, `minSdkVersion=24`, `targetSdkVersion=36`,
  `compileSdkVersion=36`; native code for `arm64-v8a`, `armeabi-v7a`, `x86`,
  `x86_64`.
- APK signer (`apksigner verify`): certificate `CN=Android Debug, OU=Android,
  O=Unknown, L=Unknown, ST=Unknown, C=US`, certificate SHA-256
  `fac61745dc0903786fb9ede62a962b399f7348f0bb6f899b8332667591033b9c`.
  This is the debug keystore.
- AAB signer (`keytool -printcert -jarfile`): the same `CN=Android Debug`
  certificate (SHA-256 `FA:C6:17:45:…:03:3B:9C`); `jarsigner -verify` reports
  `jar verified` with per-entry stream warnings. Debug signing again.

## Compiled JavaScript bundle

The APK entry `assets/index.android.bundle` and the AAB entry
`base/assets/index.android.bundle` are byte-identical:

- Size 5,053,520 bytes, SHA-256
  `01e09c64d35aacb36eff3b645f7d4933e60fe3fd6c820d7d7c43fce920261ca9`.
- Hermes bytecode (magic `c6 1f bc 03`), built by the release Gradle task.

Content checks against the compiled bundle:

- The complete canonical notice text occurs **exactly once**, byte-for-byte, as
  UTF-8-decoded JavaScript text stored in Hermes UTF-16 form. The check searched
  for the entire 692,393-byte text as UTF-16LE and verified both the leading and
  trailing 200 characters; the exact UTF-8 byte encoding is not present, as
  expected for a non-ASCII Hermes string.
- Notice markers are present inside that text: `declared-only fallback`,
  `@expo/xcpretty@4.4.4`, `OpenSSL 3.3.2`, `DoubleConversion`,
  `SQLCipher 4.7.0`.
- The delivered screen and link compiled into the bundle:
  `settings-about-notices-link`, `third-party-notices-list`, `"/notices"` and
  `parseNoticeMarkdown` are found; `Third-party notices` is present.
- `lightningcss` occurs zero times in both artifacts' entry lists and zero times
  in the bundle, consistent with the build-only MPL determination.

## Native inputs spot check

- `lib/arm64-v8a/libcrypto.so`: SHA-256
  `da06ab9b38e9e28d2f9ab0040d398ec076d981f3a309325971a978e6135b80b1`; version
  string `OpenSSL 3.3.2 3 Sep 2024`. The hash matches the value recorded in
  [third-party-license-review.md](third-party-license-review.md).
- `lib/arm64-v8a/libexpo-sqlite.so`: SHA-256
  `b28c1403ad44b2b89a6fc307e33b86557ce0f7033772a776ec5a09c6034dfe25`; SQLCipher
  amalgamation version string `3.49.1`.

This is a spot check of the inputs named in the review, not a full native object
census. A future build must be re-inspected rather than assumed.

## Result and remaining obligations

- The in-app delivery step is proven at source level and confirmed in this
  compiled artifact: the exact notice text travels inside the app bundle and the
  Settings → ABOUT → Third-party notices screen and route string are compiled
  in.
- On-device rendering, native assistive-technology traversal and spoken output
  remain separate, unproven obligations.
- A build signed with the actual release/upload identity, and any store-upload
  inspection, remains required. This debug-signed artifact cannot satisfy that
  or any release gate.
