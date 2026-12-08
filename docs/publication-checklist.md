# Publication checklist — prepared public website

This checklist is preparation only. It does not authorize publication, enable GitHub Pages, change repository visibility or make any launch claim. Publication requires an explicit owner decision.

## 1. Preconditions

- Record explicit owner approval for publication.
- Decide repository visibility separately; publishing the website does not require or authorize changing visibility.
- Keep the owner-approved GitHub Actions pause unchanged. Do not add workflows or enable hosted runs. GitHub Pages deployment is on HOLD while this pause applies, including branch-source deployment with `.nojekyll`. Publication approval alone does not authorize the managed deployment run; obtain separate explicit owner permission for that run or an owner-approved alternative hosting plan.
- Do not rewrite history, change the GitHub tier, add an open-source license or add analytics, advertising, forms, trackers or third-party fonts.
- Confirm the default-copyright decision remains in force for original project material.
- Confirm the public feature list reflects actual app behavior and platform-neutral product wording, with no unsupported platform, release or availability claim.
- Confirm the policy dates and operator details are current, that both pages consume `website/styles.css`, and that the app policy text still matches `docs/privacy-policy.md`.
- If publishing this website, replace its prepared/not-yet-live status and `Effective on publication` wording with the actual publication state and date, updating the page, website gate, `website/AGENTS.md` and `docs/privacy-claims.md` together. Do not present this website publication as an Android public release while the app remains in private beta.

## 2. Required review before publication

- Review the open issues, pull requests, review records, decision records and retained logs for secrets, personal data, device identifiers, network addresses, private paths and unapproved content.
- Run `bash scripts/gates/check-public-website.sh`, its `--selftest`, and all six `--plant` arms (`broken-link`, `directory-link`, `broken-anchor`, `tracking`, `missing-disclosure`, `policy-drift`).
- Open `website/index.html` directly from disk and use each header/body navigation link to confirm the pages resolve without a file-not-found error; keep internal links on explicit `index.html` targets.
- Run `bash scripts/dev/test-integration.sh` and confirm the secret/PII scanner and public-website arms are green.
- Review the staged diff, commit messages and any publication description for publication hygiene.
- Confirm no new personal, device or network detail has entered the website payload.
- Re-read `docs/privacy-claims.md` and keep hosting availability, URL, inbox arrival, store and release status as pending where no evidence exists.

## 3. Repository and hosting settings

- Do not enable GitHub Pages, change repository visibility or alter the GitHub tier before the owner decision.
- After publication approval AND separate explicit owner permission for the necessary managed Actions deployment run, use a dedicated `gh-pages` branch with the branch root (`/`) as the Pages publishing source. Never publish from `main`. Confirm hosting eligibility separately without changing visibility or tier.
- Manual branch copying and `.nojekyll` do not avoid GitHub Pages' managed Actions deployment. Keep deployment on HOLD until the separate permission is recorded; do not enable hosted runs or change settings during preparation.

## 4. Copy only the explicit website payload

For local preparation, materialize a clean staging directory representing the future `gh-pages` branch root. Extract relative to `website/`, dropping that source prefix. Copy exactly these five source → destination mappings:

| Repository source | Staging / future branch-root destination |
|---|---|
| `website/index.html` | `index.html` |
| `website/privacy/index.html` | `privacy/index.html` |
| `website/styles.css` | `styles.css` |
| `website/assets/icon.svg` | `assets/icon.svg` |
| `website/.nojekyll` | `.nojekyll` |

Require exactly those five destination files, no nested `website/` directory, and a zero-byte root `.nojekyll`. Local links retain their existing relationships. This staging check grants no branch creation or hosting permission.

Exclude `website/AGENTS.md`, all `docs/`, `_bmad-output/`, evidence, fixtures, scripts, application source, `.github/`, lockfiles, test material and repository metadata. Never use `git add -A` for the publication branch.

## 5. Verify after an approved publication

- Expected landing URL: `https://stirlinggoetz.github.io/theforgetfuldrinker/`
- Expected privacy URL: `https://stirlinggoetz.github.io/theforgetfuldrinker/privacy/`
- Confirm HTTPS, readable narrow and wide layouts, keyboard focus, working local links, no horizontal overflow and no external requests.
- Confirm the complete app policy still appears in order, with operator, effective/update dates and GitHub Pages visitor-IP logging clearly separate.
- Re-run the website gate against the published source and record the result.

## 6. Rollback

If the result is wrong, stop and request owner direction. Disable Pages or remove the `gh-pages` branch through an owner-approved action; preserve history and do not rewrite it.

## 7. Non-claims

Finishing this checklist before approval changes nothing publicly. It creates no hosted URL, no store listing, no release and no audience expansion.
