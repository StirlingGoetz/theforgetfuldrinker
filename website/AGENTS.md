# website DOX

## Purpose

Owns the dependency-free static public website source prepared for future GitHub Pages publication: a product introduction landing page and a hosted privacy page that mirrors the mobile app's policy. Nothing in this folder is live, and preparing it is not a publication decision.

## Ownership

- `website/index.html`, `website/privacy/index.html`, `website/styles.css`, `website/assets/icon.svg` and `website/.nojekyll` are the explicit future publication payload.
- `apps/mobile/assets/images/icon.source.svg` owns the artwork master; `website/assets/icon.svg` is an exact byte copy, never a new drawing.
- `docs/privacy-policy.md` and the frozen privacy cells in `apps/mobile/src/strings/en.ts` own the app policy text; `website/privacy/index.html` mirrors it without edits.
- Root `AGENTS.md` owns publication approval, repository visibility, GitHub Pages settings and the Actions pause. `docs/publication-checklist.md` owns the manual publication sequence.
- `scripts/gates/check-public-website.sh` plus `scripts/gates/lib/check-public-website.mjs` own local verification.

## Local Contracts

- Plain HTML and CSS only: no JavaScript, forms, frames, analytics, advertising, trackers, cookies, third-party fonts or external resources. All links and assets are relative local targets. Page navigation uses explicit `index.html` targets, never directory-only links, so the site also works when a page is opened directly from disk; GitHub Pages resolves the same files under the expected directory URLs. The payload stays free of package manifests and dependencies.
- The public website and README use platform-neutral product wording. The landing page leads with implemented user features, with privacy as supporting information rather than the main sales message. Both HTML pages consume the same `website/styles.css`; never fork their colors, typography or spacing into page-local styles.
- The complete app policy (18 ordered heading/paragraph blocks, including the contact address) matches `docs/privacy-policy.md` and the frozen `en.ts` privacy cells exactly. Operator, effective/update dates and GitHub Pages visitor-IP logging are separate website additions, never interleaved with app policy text.
- Default copyright and all rights reserved; no open-source license is granted for original project material.
- The site must never claim the app, website or release is live. Publication requires an explicit owner decision and the manual checklist.
- `website/AGENTS.md` is repository guidance and is excluded from the publication payload; so are `docs/`, `_bmad-output/`, scripts, evidence and repository metadata.
- Future hosting URLs are `https://stirlinggoetz.github.io/theforgetfuldrinker/` and `https://stirlinggoetz.github.io/theforgetfuldrinker/privacy/`; they are expectations only and do not establish availability.
- The gate fails closed on missing files, broken local targets, prohibited resources, policy drift, missing disclosures and asset drift. Its `--selftest` and `--plant` fixtures are self-cleaning.

## Work Guidance

- Run `bash scripts/gates/check-public-website.sh --selftest` and the main gate after any page, style, policy or icon change; run `scripts/dev/test-integration.sh` before closeout.
- Keep `website/assets/icon.svg` byte-identical to its master (`cmp` is the check).
- Change the page dates/status and the gate's required disclosure constants together; keep `docs/privacy-claims.md` aligned. A date change without the gate update fails closed.
- Inspect both pages at narrow and wide viewports for readable semantic content, visible keyboard focus and no horizontal overflow.
- If the publication payload changes, update `docs/publication-checklist.md` in the same change.
- Keep `docs/privacy-policy.md`, the `en.ts` privacy cells and the hosted policy in lockstep; never edit only the website copy.

## Verification

- `bash scripts/gates/check-public-website.sh --selftest` — ten closed fixture cases (`checked=10`).
- `bash scripts/gates/check-public-website.sh` — positive page/link/policy/disclosure counters on the prepared tree.
- `bash scripts/gates/check-public-website.sh --plant broken-link|directory-link|broken-anchor|tracking|missing-disclosure|policy-drift` — each of the six arms is the expected red demonstration with a named `VIOLATION:`.
- `bash scripts/dev/test-integration.sh` — full local gate/test lane, including the website gate, secret/PII arms and public-website regression.
- Local browser inspection at narrow and wide viewports.

## Child DOX Index

- (none — no subdirectories own durable rules; `assets/` and `privacy/` are part of this scope)
