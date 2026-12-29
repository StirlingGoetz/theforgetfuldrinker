# website DOX

## Purpose

Owns the dependency-free static public website source for the dedicated `gh-pages` GitHub Pages deployment: a product introduction landing page and a hosted privacy page that mirrors the mobile app's policy. The owner approved website publication and any necessary managed Pages deployment on 10 December 2026. GitHub serves this public repository's `gh-pages` root through its legacy branch-source mechanism, with no repository workflow or ordinary Actions enablement. This does not authorize an app-store release or audience expansion.

## Ownership

- `website/index.html`, `website/privacy/index.html`, `website/styles.css`, `website/assets/icon.svg`, `website/.nojekyll` and the four reviewed phone screenshots are the complete publication payload for the dedicated branch root; repository and process files remain excluded.
- `apps/mobile/assets/images/icon.source.svg` owns the artwork master; `website/assets/icon.svg` is an exact byte copy, never a new drawing.
- `docs/privacy-policy.md` and the frozen privacy cells in `apps/mobile/src/strings/en.ts` own the app policy text; `website/privacy/index.html` mirrors it without edits.
- Root `AGENTS.md` owns publication authority, repository visibility, GitHub Pages settings and the Actions pause. `docs/publication-checklist.md` owns the publication verification sequence.
- `scripts/gates/check-public-website.sh` plus `scripts/gates/lib/check-public-website.mjs` own local verification; `public-website-fixture-owner.mjs` owns supervised scratch teardown. `scripts/tests/test-public-website.sh` and its `lib/public-website-regression.mjs` helper own the recurring integration controls.

## Local Contracts

- Plain HTML and CSS only: no JavaScript, forms, frames, analytics, advertising, trackers, cookies, third-party fonts or external resources. All links and assets are relative local targets. Page navigation uses explicit `index.html` targets, never directory-only links, so the site also works when a page is opened directly from disk; GitHub Pages resolves the same files under the expected directory URLs. The payload stays free of package manifests and dependencies.
- The public website and README use platform-neutral product wording. The landing page leads with implemented user features, with privacy as supporting information rather than the main sales message. Both HTML pages consume the same `website/styles.css`; never fork their colors, typography or spacing into page-local styles.
- The complete app policy (18 ordered heading/paragraph blocks, including the contact address) matches `docs/privacy-policy.md` and the frozen `en.ts` privacy cells exactly. Operator, effective/update dates and GitHub Pages visitor-IP logging are separate website additions, never interleaved with app policy text.
- Default copyright and all rights reserved; no open-source license is granted for original project material.
- The site may state that the website is published, but must never imply that the app has a public store release. Subsequent publication changes require owner approval and the manual checklist.
- `website/AGENTS.md` is repository guidance and is excluded from the publication payload; so are `docs/`, `_bmad-output/`, scripts, evidence and repository metadata.
- Hosting URLs are `https://stirlinggoetz.github.io/theforgetfuldrinker/` and `https://stirlinggoetz.github.io/theforgetfuldrinker/privacy/`; verify anonymous HTTPS availability after deployment rather than treating configuration as proof.
- The gate fails closed on missing files, broken local targets (including quoted, unquoted and empty target attributes), prohibited resources, policy drift, missing disclosures and asset drift. Policy diagnostics report block/key metadata and symbolic CONTACT-1 only; actual/expected text never enters output.
- A separate supervisor owns scratch before copying/scanning, awaits construction and worker exit, and restores it on green, red, INT, TERM and HUP. Cleanup failure is named RED. Bounded descriptor writes preserve child diagnostics; output failure also stays RED without bypassing teardown. No cleanup claim covers uncatchable termination.
- Focused skip-link text retains the --on-accent/--accent pair even while hovered; both pages keep their shared stylesheet, focus outline and #main activation target.
- The owner authorized this publication on 10 December 2026; ordinary Actions remain disabled. The checklist maps exactly nine source files relative to `website/` into the `gh-pages` branch root. Repository `docs/` and contracts stay on `main`; subsequent site changes need a fresh copy and verification before pushing `gh-pages`.

## Work Guidance

- Use actual, owner-authorized app captures for the landing page. Keep the four local PNGs (log-a-pour, finish, tasting-notes and palate) readable at full size with descriptive alternatives. Verify the release and review the visible data before replacing a capture or changing its digest. Keep raw exports, signing material and device records outside the publication payload.

- Run `bash scripts/gates/check-public-website.sh --selftest` and the main gate after any page, style, policy or icon change; run `scripts/dev/test-integration.sh` before closeout.
- Keep `website/assets/icon.svg` byte-identical to its master (`cmp` is the check).
- Change the page dates/status and the gate's required disclosure constants together; keep `docs/privacy-claims.md` aligned. A date change without the gate update fails closed.
- Inspect both pages at narrow and wide viewports for readable semantic content, visible keyboard focus and no horizontal overflow.
- If the publication payload changes, update `docs/publication-checklist.md` in the same change.
- Keep `docs/privacy-policy.md`, the `en.ts` privacy cells and the hosted policy in lockstep; never edit only the website copy.

## Verification

- `bash scripts/gates/check-public-website.sh --selftest` — 20 closed fixture cases (`checked=20 fixtures-cleaned=20`), retaining all original ten and positive accepted-form link/anchor counts.
- `bash scripts/gates/check-public-website.sh` — positive page/link/policy/disclosure counters on the publication source.
- `bash scripts/gates/check-public-website.sh --plant broken-link|directory-link|broken-anchor|tracking|missing-disclosure|policy-drift` — each of the six arms is the expected red demonstration with a named `VIOLATION:`.
- Integration-discovered `scripts/tests/test-public-website.sh` — 41 closed controls: original selftests/six plants with actual offender-specific diagnostics and positive counters, detector-suppression refusal, 24 INT/TERM/HUP controls across creating/owned/partial-copy/scan boundaries for both callers, construction/cleanup/output failures, private symbolic diagnostics, static CSS cascade and exact nine-destination staging. Cleanup census is 35 with zero child scratch remaining.
- `bash scripts/dev/test-integration.sh` — full local gate/test lane, including the website gate, secret/PII arms and the recurring public-website adapter.
- Local browser inspection at narrow and wide viewports.

## Child DOX Index

- (none — no subdirectories own durable rules; `assets/` and `privacy/` are part of this scope)
