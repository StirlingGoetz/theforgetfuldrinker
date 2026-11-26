# Story 8.3 static store build handoff

Status: AC1 predicate correction verified; fresh code, DevOps and changed-test quality reviews, construction and full AC1–AC5 pending. Request `private-google-play-beta-20261117`. No release authorization.

## Frozen source and version plan

Existing Expo owner `futurehack`, slug `forgetfuldrinker`, project UUID `f7dbbba7-2a25-4dbd-b21e-93980147d9d3`; Android package `com.forgetfuldrinker`. Do not initialize another project. The revised private `/tmp/story83-ac1-author/host-ready.json` binds full B/C commit and tree IDs, per-file SHA-256, lock/native/build input inventories, resolved official-schema settings, original RED and fresh GREEN pointers. The tracked JSON beside this document is an unfilled template, never execution evidence.

New B′ uses app version `0.0.1`, versionCode `1`; new C′ uses `0.0.1`, versionCode `2`. Both retain runtime policy `appVersion`, resolving to `0.0.1`. C differs from B only in the static Android versionCode. Neither code is remotely allocated or certified unused. HOST checks the real existing build and Play history, queued/unfinished builds and any prior reservations before action. Used/ambiguous codes hold both builds and require newly committed/reviewed B/C revisions; never edit the checkout or inject a replacement code at build time.

Profile `beta`: explicit store distribution, developmentClient false, app-bundle output, local versions, autoIncrement false at both common/Android levels, remote signing credentials, production environment, beta channel, Node 24.18.0, pnpm 11.28.2 and Corepack. There is no custom Gradle/prebuild command or custom workflow. Standard store app-bundle construction is intended to select release; actual Gradle task, non-debuggability and optimization must be observed in the build/binary. Existing development/preview internal profiles and production profile remain byte-equivalent JSON values. EAS internal distribution is separate from a Play testing track. A channel/runtime policy establishes no OTA service or Play signing/update proof.

Original planned B `24af990d85e642b59364ac0039992cfdf9d73494` / C `0857829dac471ea0a1d8f2974bce9db74645a183` are superseded planned source, never fixed/signed evidence. Their bytes and private logs remain historical. The new pair shares the exact guard and unchanged focused tests; its only mutual delta is app.json code1→2. Correction attempt 1/1 adopts pre-existing MEDIUM/blocking css83-001 as initial AC1 source completion in REVIEW; formal waves/rulings remain 0/0 and the old formatting allowance is unchanged. Exact new commits/trees and materialization receipts live in the revised private handoff; source review remains pending.

## Review and construction gates

1. Fresh changed-test quality review and two fresh independent source reviews (code/source acceptance and DevOps) must inspect BOTH exact B/C commits, official EAS 27.10.0 schema/resolver evidence, static version plan, input materialization and this handoff. This author has performed no review. Full step 8, test-quality, trace, security, risk and artifact review obligations remain deferred until HOST returns evidence. There is no waiver, ruling, merge or done transition. Parent owns required local security/privacy/build and frozen-candidate verification; no broad reruns occurred here.
2. HOST freshly proves authorized account, existing project identity, Free entitlement/remaining Android allowance and no charge for each action. Historical same-day 0/15 is insufficient. Unknown/changed/exhausted allowance or unexpected billing holds construction; no paid fallback. Before retry, inspect queued/running/ambiguous submissions and reuse their build ID rather than submit duplicates.
3. HOST freezes the actual official CLI version/schema hashes, build image/resolved settings, environment-variable metadata and build input archive. No unreviewed environment injection or development/benchmark flags. Production EAS environment selection alone does not prove absence of remote variables. Keep secret values/private signing output out of shared logs and artifacts.
4. HOST performs only separately authorized remote upload-key generation/selection, authentication, B/C build and artifact download. No upload/auto-submit to Play, invitation, device mutation or paid action is authorized by this handoff. Before download, retain source/build-ID/artifact-URL association privately; verify resulting hashes and actual binary identity.

Run from `apps/mobile` in a clean exact reviewed checkout for B, then a separate clean exact reviewed checkout for C. Resolve the final machine B/C SHA in the current host namespace; do not switch the active author worktree or replay receipt commands. The installed official isolated CLI supplies `eas` below:

The sole intended remote build invocation is:

```bash
eas build --platform android --profile beta --non-interactive --json --wait
```

This is a future HOST instruction after every gate, not an action performed here. Never append auto-submit, alter the profile or silently fall back to a different tool/model/image.

## Clean checkout materialization

All five runtime workspace packages (`design-tokens`, `domain`, `validation`, `ui-native`, `test-utils`) export tracked `src/index.ts` for types/default. Metro watches the workspace and resolves app/root node_modules. Root .gitignore excludes dist/node_modules and generated mobile android/ios; no dependency on local ignored dist is justified by those exports. No package build output is required by their entrypoints, so no speculative hook or recursive mobile build was added. Mobile build remains Expo export; package build scripts remain TypeScript compilation.

The local Android module `apps/mobile/modules/project015-backup-tree` ships tracked index.ts, package.json, expo-module.config.json, Android manifest, build.gradle and Kotlin sources. Standard Expo prebuild/autolinking must discover it in the source archive and regenerate native Android. Preserve SQLCipher, SecureStore, splash/launcher configuration and tracked image assets. Root manifest/packageManager, pnpm-lock.yaml, pnpm-workspace.yaml (including patches/build allowlist/overrides), patches, all runtime workspace sources/manifests, Expo/Babel/Metro/CSS/Tailwind and native module inputs must be present. The private machine inventory hashes every tracked apps/mobile, packages and patches file plus root build inputs; it also records a clean git-archive materialization check.

Before construction HOST compares EAS archive inventory and actual resolved workspace entrypoints with that exact revision (including patches and native module), verifies frozen lock installation with Node/pnpm pins and no lock drift, and retains archive/settings hashes. Missing sources or unexpected generated Android/config outputs hold construction. Local archive checks establish tracked input availability, not EAS archive equivalence, native compilation or a completed export. No reinstall, full export or native build was executed by this leaf.

## Ordinary store validation and binary absence proof

Static controls require explicit non-development/store/app-bundle, no environment/Gradle/prebuild/custom-artifact overrides, preserved Metro test exclusion and no benchmark launch flags. Existing Catalog seed, ready/frame observation and scroll handlers are guarded by __DEV__; the seed helper remains imported in source. Source guarding is not proof the optimized bundle removes every helper/control. HOST must inspect each actual AAB manifest for package/version, debuggable=false, release optimization and bundled JS, and inspect the actual release JS/Hermes bundle plus native resources for benchmark seeding/observation/development controls. Record inspection tools/versions, exact inputs, marker inventory, outputs/hashes, scope and result. Inactive strings versus reachable controls require independent artifact judgment; do not relabel a source guard or grep-only string result as binary absence. Any live ordinary-store control holds promotion and returns a bounded remediation to the coordinator; the shared Catalog performanceParamsActive predicate now requires __DEV__, preserving development isolation and ordinary production scroll/claim behavior. The unchanged focused suite executed GREEN: 20/20 tests, 1 suite, 1 Turbo task, zero cached; source proof does not supply binary absence. All binary absence fields remain null/pending.

## Signing, updates and recovery

Upload key, pre-Play test-install certificate and eventual Play App Signing certificate are distinct identities. HOST records SHA-256 fingerprints and actual custody/recovery private references separately; do not assume equality. Keep keystore/password/key/token and tester contacts outside Git/shared logs; use repository/project-limited access, an accountable recovery owner and protected private backup with a documented recovery procedure. Actual key creation/selection, enrollment, access and recovery remain pending. No silent rotation.

Retain B and C signed AAB hashes/size/private locations and actual EAS build IDs/status/source/settings. For each derived APK/split, record its exact AAB input hash, tool/version/settings, output hash, package/version and test-install signing fingerprint. Prove compatible B/C test-install certificates before later authorized synthetic-data update testing. Never substitute a debug carrier or equate AAB/APK hashes. Actual Play build/track/installer/generated-split lineage and Play update proof remain pending Story 8.8; normal-use/data-survival testing belongs to 8.5.

A mismatch against an installed sideloaded app holds installation. Inspect actual certificate and backup coverage first; preserve the app and all owner data. Use an explicitly authorized isolated target for synthetic B/C tests. If migration is needed, verify a usable owner-approved export/backup and its omissions (device-local grants/settings/draft/key access), validate restore on an isolated compatible target, and obtain a specific data-preserving migration plan. Never uninstall, clear data, downgrade, rotate keys or promise automatic recovery of deleted/unbacked data. No device command is authorized here.

Failed or uncertain builds retain receipts. Reconcile remote status before retry, preserve valid prior artifacts and invalidate only evidence whose source/input/tool changed. A changed candidate needs fresh source review and affected signed artifacts. Cleanup covers only task-owned scratch; retained private provenance/signing backups are intentional records, not disposable tooling. No HOST tooling cleanup.

## Promotion and unfinished evidence

Every full AC remains unfinished: AC1 actual optimized signed ordinary AAB/absence; AC2 actual unique B/C versions and bundle-derived compatible signing; AC3 actual custody/certificates/recovery; AC4 build/source/settings/artifact/certificate lineage and parent checks; AC5 independent actual DevOps assessment. Two source reviews and full post-HOST review are pending. Private JSON must retain null observations and constructionAuthorized=false until the parent explicitly reconciles the required evidence and HOST gates.

Preserve Pixel first display 374.977 ms, scroll P95 9.333/8.988/9.393 ms, deadline misses 0.164%/0%/0%, original receipts unchanged. Fully interactive readiness remains unmeasured. Story 8.4 owns final-store-candidate/RQ-4.1 reconciliation; no inherited performance qualification claim. No 8.2 reopening. Actions remain disabled.

Servers, clusters, backend/cloud networks, backend telemetry and GitOps are inapplicable: this is an offline mobile bundle with no new backend. EAS build/signing/account access, artifact provenance, cost, recovery and promotion remain applicable. No infrastructure is created to satisfy inapplicable rows. No Play upload, audience expansion, invitation, iOS work or public release.

DOX: root owns this build contract; child indexes unchanged. Native-module child DOX remains unchanged because the module and its local contracts are untouched.
