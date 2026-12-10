# Five no-text packages: declaration acceptance (2026-12-10)

## Decision

The project accepts the published package-metadata license declarations for the
five production-graph identities that ship no standalone or README license
text:

| Identity | Declared | Role in the production graph |
|---|---|---|
| `@expo/sdk-runtime-versions@1.0.0` | MIT | Expo runtime-version metadata |
| `@expo/ws-tunnel@2.0.0` | MIT | Expo CLI/config tunnel transport |
| `@expo/xcpretty@4.4.4` | BSD-3-Clause | Expo CLI/config log formatting |
| `client-only@0.0.1` | MIT | React Server Components marker shim |
| `server-only@0.0.1` | MIT | React Server Components marker shim |

The app-distribution notice already prints the applicable standard MIT or
BSD-3-Clause terms for each identity under its documented **declared-only
fallback** convention. This decision accepts that treatment. It does not claim
that an upstream license file exists, that a supplier replied, or that counsel
reviewed the result.

## Why the five are different

Most declared-only identities were resolved by finding the exact upstream
license text, a README-embedded text, or a README link to the base project's
license. These five had none of those:

- The published npm tarballs and the installed package trees contain no file
  whose name begins with `LICENSE`, `LICENCE`, `COPYING` or `NOTICE`.
- The linked repositories do not expose a standalone license for the installed
  release. `@expo/xcpretty@4.4.4` points at the archived `expo/expo-cli`
  repository, which has no xcpretty license file; the later `4.4.7` release
  changed to MIT and points at a different repository, so it is not evidence
  for `4.4.4`.
- The only supplier statement available is the `license` field in each
  published `package.json`. That is a declaration, not a file we can copy.

## Executive summary

Five small packages say they are MIT or BSD-3-Clause, but they forgot to put a
license file in the box. We already print the standard MIT/BSD text for them in
the app's notice, exactly as those licenses require. Waiting for five large
publishers to answer an email would not produce better terms; it would only
delay the release. The project therefore accepts the publishers' own written
declarations, records the missing-file fact, and keeps the normal notice text
in the app.

The residual risk is narrow: if a publisher's declaration were wrong, the
notice wording for that package could be wrong. All five are permissive
licenses, none is copyleft, and the packages are small build/runtime helpers.
This is a documented owner acceptance, not a legal opinion.

## Conditions

1. Keep the standard MIT/BSD-3-Clause fallback text in
   `apps/mobile/THIRD_PARTY_NOTICES.md` for these five identities.
2. If a later release supplies a real upstream license file, replace the
   fallback with the supplied text at the next dependency refresh.
3. Re-run `node scripts/dev/generate-mobile-third-party-notices.mjs --check` and
   the in-app module sync after any version or graph change.
4. Revisit this decision if any of the five changes license family, becomes a
   copyleft component, or gains a materially different role in the app binary.
5. Do not describe this decision as supplier confirmation or legal clearance.

## Evidence

- `docs/third-party-license-reconciliation-20261210.md` — the 52-identity
  declared-only census, including the five no-text findings.
- `apps/mobile/THIRD_PARTY_NOTICES.md` — the shipped fallback terms and
  attribution inventory.
- `scripts/dev/generate-mobile-third-party-notices.mjs --check` — graph/notice
  freshness.
- `scripts/dev/sync-mobile-third-party-notices-module.mjs --check` — in-app
  notice parity with the canonical notice.

Qualified legal review is excluded from this project's release gates by owner
decision because the project has no legal counsel. That exclusion is recorded
separately from this acceptance and does not convert this decision into legal
clearance.
