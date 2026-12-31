---
ticket: story-public-website
type: chore
status: done
baseline_revision: cb8cd69cd9e6bb0aeaf972f5f8d2542e10cace7d
title: Prepare the public application website
created: '2026-12-05'
route: dispatch
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The application has no public-facing introduction or hosted privacy page, and publication hygiene needs a final preparation pass. The repository and all GitHub settings must remain unchanged and private for now.

**Approach:** Prepare a dependency-free static website and repository documentation, tighten local hygiene, extend the hosted privacy presentation with website-specific disclosures, and record the remaining manual publication checks without publishing anything.

## Boundaries & Constraints

**Always:** Keep website source in `website/`, separate from operational `docs/`; use plain HTML/CSS, existing app artwork, the app palette, accessible semantic markup and responsive layouts. Keep the app policy text unchanged and mirrored exactly in the hosted page, with clearly separate additions for operator Stirling Goetz, effective/update dates and GitHub Pages visitor-IP logging. Preserve default copyright/all-rights-reserved, the Actions pause, current dependencies and existing app behavior. Add local fail-closed consistency checks with self-cleaning fixtures. Use a future dedicated `gh-pages` branch, with expected URLs `https://stirlinggoetz.github.io/theforgetfuldrinker/` and `/privacy/`.

**Never:** Do not change visibility, enable Pages, alter the GitHub tier, rewrite history, add workflows/dependencies, create an open-source license, add analytics/ads/forms/trackers/third-party fonts, or claim that the app, website or public release is live. Do not expose new personal/device/network details. Do not delete evidence or fixtures needed by tests or release records.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| HAPPY_PATH | Prepared static source and canonical app policy | Local links/assets resolve; policy sequence matches; required hosting disclosures and operator are present | Missing files, links or required content fail closed |
| ERROR_CASE | External resource, tracker, form, policy drift or planted broken anchor | Named `VIOLATION:` and non-zero result | Fixture is removed on every exit path |

</frozen-after-approval>

## Code Map

- `docs/privacy-policy.md` — canonical app policy; preserve every ordered heading/paragraph and contact.
- `docs/privacy-claims.md` — claim/evidence boundaries; update hosting preparation status without making a publication claim.
- `apps/mobile/src/strings/en.ts` — frozen in-app policy; do not edit.
- `apps/mobile/assets/images/icon.source.svg` — existing artwork master copied byte-for-byte to `website/assets/icon.svg`; no new artwork.
- `packages/design-tokens/src/colors.ts` — warm-dark/off-white/amber palette.
- `.gitignore`, `.gitleaks.toml`, `scripts/tests/test-no-secret-sweep.sh`, `scripts/tests/test-precommit-pii-gate.sh` — add `/.aws/`/`*.orig`, replace broad test-directory exemptions with the verified exact fixture paths, and extend CONTACT-1 only to `website/privacy/index.html` with 5 real positives, 26 negatives and 4 omission counterfactuals.
- `scripts/gates/check-*.sh` + `lib/*.mjs` — wrapper/lib, selftest/planted-arm and positive-counter conventions; new `check-public-website.sh` + `lib/check-public-website.mjs` uses Node built-ins only.
- `docs/repo-setup.md`, `THIRD_PARTY_NOTICES.md` — update the current scanner policy without rewriting history; preserve default-copyright and third-party notice context.
- `website/`, `README.md`, `SECURITY.md`, `docs/publication-checklist.md`, root `AGENTS.md` — new public surface, reporting guidance, manual checklist and DOX ownership.
- `_bmad-output/backlog/story-fix-devcontainer-pnpm-metadata-plan.md.orig` plus seven unreferenced Story 7.3 logs (`impl-gate-externalized.log`, `impl-gate-zero-nag.log`, `impl-lint-typecheck.log`, `impl-node.log`, `impl-render.log`, `reval-node.log`, `reval-render.log`) — reference-safe removals; retain cited `impl-static-st31.log` and all fixtures/evidence.

## Tasks & Acceptance

**Execution:**
- [x] Static website files and copied artwork — build accessible landing/privacy pages and `.nojekyll` — root of a future `gh-pages` branch.
- [x] Website consistency gate and regression arms — validate structure, local targets, prohibited resources, privacy parity and disclosures — repeatable non-vacuous local proof.
- [x] `README.md`, `SECURITY.md`, `docs/publication-checklist.md`, `docs/privacy-claims.md` — explain product/status, private reporting and remaining manual publication steps — no launch or release claim.
- [x] `.gitignore`, `.gitleaks.toml`, scanner tests and selected generated files — tighten hygiene without losing required coverage/evidence — safer public-source preparation.
- [x] `website/AGENTS.md` and root `AGENTS.md` — record local website ownership, constraints, verification and a supplemental index strictly by appending after existing root bytes — DOX remains accurate without invalidating prior addenda.

**Acceptance Criteria:**
- Given the prepared tree, when the website gate runs, then it reports positive page/link/policy counters and the complete privacy app text matches in order.
- Given planted broken-link, tracking, missing-disclosure and policy-drift fixtures, when their arms run, then each fails with a named violation and leaves no fixture state.
- Given the automation pause and no publication approval, when the diff is inspected, then there are no active workflows, new dependencies, history rewrites, repository setting changes or publication side effects.
- Given a future owner-approved publication, when following `docs/publication-checklist.md`, then it requires the remaining issue/review/retained-log review and copies only the explicit website payload, excluding `website/AGENTS.md`, operational docs, evidence and repository metadata.

## Implementation Notes

- Prepared on branch `chore/public-website` from `cb8cd69…`; all changes are staged locally and remain uncommitted and unpushed.
- 2026-12-06 follow-up: the owner requested platform-neutral site/README wording and a more feature-led landing page. The page now foregrounds the personal flavor profile, flavor lenses/search, catalog discovery, sharing ideas and draft/backup continuity, with privacy retained as a supporting link. The two Android-specific sentences in the mirrored app policy were generalized to mobile/device wording in `website/privacy/index.html`, `docs/privacy-policy.md`, `apps/mobile/src/strings/en.ts` and the independent policy oracle together. `docs/third-party-license-review.md` records the proprietary-distribution dependency/data audit and its outstanding artifact-specific obligations; it is not legal clearance.
- 2026-12-06 notices follow-up: added `apps/mobile/THIRD_PARTY_NOTICES.md` and `scripts/dev/generate-mobile-third-party-notices.mjs`. Its reproducible marked JavaScript section inventories 650 package-name entries as 725 installed name/version identities, with 284 grouped supplied notice texts and 52 explicitly marked declared-only fallbacks. The preserved native section includes SQLite, SQLCipher 4.7.0's actual vendored Zetetic notice, the exact inspected OpenSSL 3.3.2-1 AAR and its legacy-POM discrepancy, React Native 0.86.2/Hermes 0.17.0, fbjni, Folly, Boost, DoubleConversion, fast_float, fmt, glog, nlohmann/json, gflags and SocketRocket. Node-forge selects BSD-3-Clause; fb-dotslash and type-fest select MIT; material-symbols retains both MIT and Apache font notices. The final archive and 52 upstream distributions remain reconciliation boundaries, not claims of final legal clearance.
- `website/` holds the five-file payload (landing, mirrored privacy page, stylesheet, byte-identical icon copy, zero-byte `.nojekyll`) plus the excluded local `AGENTS.md`. The privacy article mirrors all 18 policy blocks in order; operator, prepared/effective/update dates and GitHub Pages visitor-IP logging are separate additions. `cmp` proves the icon copy.
- 2026-12-06 navigation fix: the owner reported that the landing page's privacy link produced a file-not-found error when opened directly. All page navigation now uses explicit `index.html` targets (including the privacy page's Home/brand links), while the expected hosted privacy URL remains `/privacy/`. The website gate rejects directory-only targets, requires the landing page's explicit privacy link, and adds a tenth self-cleaning fixture plus a sixth planted-red arm for this class.
- The website gate uses Node built-ins, ten self-cleaning selftest fixtures and six self-cleaning planted red arms; it is auto-picked by the integration glob and registers no workflow.
- Scanner hygiene replaces the broad `scripts/tests/` exemption with exact enumerated fixture paths, adds the website privacy page as CONTACT-1's fifth approved path, and covers 5 real positives, 26 named negatives and 4 omission counterfactuals. `.gitignore` adds `/.aws/` and `*.orig`. The spec-listed unreferenced `.orig` and Story 7.3 logs are removed; the cited `impl-static-st31.log` remains.
- README, SECURITY, the publication checklist and privacy claims describe preparation only. Root DOX appends the website contract; `website/AGENTS.md` owns the local rules.
- Verification: selftest `checked=10`; current main gate `pages=2 links=14 anchors=3 policyBlocks=18 disclosures=5`; all six `--plant` arms red with named violations; secret sweep and PII matrix pass; full integration passes after the follow-up. The follow-up mobile Node lane passes 1,120/1,120 tests, and the three privacy-focused render suites pass 22/22. The unrelated full render lane remains red in shared backup fixtures with the same failure class reproduced on the untouched primary checkout; it is not counted as follow-up verification. Static markup/CSS review covers landmarks, skip link, focus-visible outlines, wrapping, responsive grid collapse and responsive padding. Live narrow/wide browser observation was not available in this environment and remains a manual owner/publication step.
- Notices verification: the generator passes Node syntax/Biome and repeatable `--check`, reporting 650 entries, 725 identities, 284 notice groups and 52 declared-only fallbacks. All 725 inventory links resolve to their unique anchors; 15 fetched native source texts and the embedded SQLCipher notice were compared with their sources before mechanical CRLF/trailing-space normalization preserved their wording and attribution; required MPL, CC BY, dual-license/material-symbols and native-boundary tokens are present; no local filesystem path or temporary download remains. The exact OpenSSL AAR license matches upstream bytes, its ARM64 binary identifies OpenSSL 3.3.2, and the AAR hash is recorded in the app notice. Personal metadata contacts were removed after the first review caught them; the sole exact-path license-text exception now covers only required upstream notices, with passing nested/suffix/same-file secret boundary arms. Full integration passes after this notices revision.
- No visibility, Pages, tier, workflow, dependency, history or publication change was made.

## Verification

**Commands:**
- `bash scripts/gates/check-public-website.sh --selftest` — expected: `checked=19 fixtures-cleaned=19`, including all original ten cases.
- `bash scripts/gates/check-public-website.sh` from repository root — expected: positive page/link/policy counters.
- `bash scripts/gates/check-public-website.sh --plant broken-link|directory-link|broken-anchor|tracking|missing-disclosure|policy-drift` — expected: each arm red with its named `VIOLATION:` and no fixture leak.
- Open `website/index.html` directly from disk and follow each navigation link — expected: pages resolve without a file-not-found error.
- `node scripts/dev/generate-mobile-third-party-notices.mjs --check` — expected: 650 entries, 725 identities, 284 notice groups and 52 declared-only fallbacks, with the manually verified native section untouched.
- `bash scripts/dev/test-integration.sh` — expected: all integration gates/tests pass, including new and existing secret-scan arms.
- Local HTML/CSS/link inspection at narrow and wide viewport sizes — expected: readable semantic content, visible keyboard focus and no horizontal overflow.

## Owner closure — 2026-12-30

The owner confirmed this story done at `https://stirlinggoetz.github.io/theforgetfuldrinker/`. The separate [publication record](../../docs/website-publication-20261210.md) verifies the approved public deployment and anonymous delivery. This later publication supersedes the preparation-only status remarks above without changing their historical scope or evidence.
