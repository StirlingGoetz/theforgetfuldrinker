# The Forgetful Drinker

The Forgetful Drinker is a mobile tasting journal for whiskey and other spirits. It is an offline-first app: your entries stay in an encrypted local database, and there is no account, advertising, analytics, tracking or telemetry.

## Status

Private friends-beta preparation. The app is not publicly released, and this repository and its GitHub settings remain private for now. Nothing here is a launch announcement. Public release or audience expansion requires an explicit owner decision.

The prepared public website source lives in `website/`. It is not live. Publication requires an explicit owner decision followed by `docs/publication-checklist.md`.

## What the app does

- Records a pour with spirit type, maker, bottling, flavors, intensity, notes, price paid and verdict.
- Builds a personal flavor profile from your own pours, showing flavor-family leanings and sweet–dry, light–full and smooth–punchy patterns with the supporting counts.
- Offers six cask-inspired flavor lenses, 70 bundled flavors across seven families and custom tasting-note entries.
- Searches and filters the catalog instantly, and links palate patterns to the pours behind them.
- Keeps the record local and encrypted, with the key stored separately in the device's secure storage.
- Writes backups to a folder you choose and creates plain JSON exports on request.
- Prepares text shares from selected entry details; built-in share text never includes your notes or price paid, and you can edit the preview before sharing.
- Deletes one pour from the local record on its detail screen.

## Privacy

The complete mobile-app privacy policy is [docs/privacy-policy.md](docs/privacy-policy.md). The prepared hosted copy is [website/privacy/index.html](website/privacy/index.html). Backups and exports are plain JSON files in locations you choose, so treat them like any other private file. Restoring a backup replaces the current record and discards the unfinished draft.

## Security

See [SECURITY.md](SECURITY.md). Do not open a public issue for a suspected vulnerability; use the private reporting channel described there.

## Repository layout

- `apps/mobile/` — Expo/React Native mobile application.
- `packages/` — shared domain, design-token and native UI packages.
- `docs/` — operational and policy documentation; not part of the website payload.
- `website/` — prepared dependency-free public website source.
- `scripts/` — local gates, tests and development wrappers.

## Development

This is a pnpm/Turborepo workspace. Local verification uses the project wrappers, including `bash scripts/dev/test-unit.sh`, `bash scripts/dev/test-unit.sh --render`, and `bash scripts/dev/test-integration.sh`. The website has its own dependency-free gate: `bash scripts/gates/check-public-website.sh`.

## Copyright

© 2026 Stirling Goetz. All rights reserved. No open-source license is granted for original project material. Repository and tooling notices are recorded in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md); the declared production graph and verified native inputs are covered by the [app third-party notices](apps/mobile/THIRD_PARTY_NOTICES.md). Their compatibility with proprietary app distribution and the remaining artifact-specific obligations are assessed in the [third-party license review](docs/third-party-license-review.md).
