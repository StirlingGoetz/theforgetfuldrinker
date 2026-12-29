# Public website publication checklist

This checklist covers repeatable source and hosting verification. On 10 December 2026 the owner explicitly approved public repository visibility and GitHub Pages publication, with the necessary managed-deployment permission if required by the chosen hosting mechanism. The app remains in private beta; this website approval grants no unrelated deployment, store release or app-audience expansion.

## 1. Preconditions

- For this publication, the owner approved public repository visibility, GitHub Pages and the required managed deployment run on 10 December 2026. Repository visibility is now public.
- Preserve the owner-approved GitHub Actions pause for ordinary CI: keep repository Actions disabled, add no workflow definitions, and do not enable other hosted runs. The owner's explicit Pages instruction authorizes the necessary managed deployment only; branch-source `.nojekyll` remains excluded code rather than a bypass.
- Do not rewrite history, change the GitHub tier, add an open-source license or add analytics, advertising, forms, trackers or third-party fonts.
- Confirm the default-copyright decision remains in force for original project material.
- Confirm the public feature list reflects actual app behavior and platform-neutral product wording, with no unsupported platform, release or availability claim.
- Confirm the policy dates and operator details are current, that both pages consume `website/styles.css`, and that the app policy text still matches `docs/privacy-policy.md`.
- Keep publication state and effective/update dates truthful in the pages, website gate, `website/AGENTS.md`, root `AGENTS.md` and `docs/privacy-claims.md`. Do not present this website publication as an app-store public release while the app remains in private beta.

## 2. Required review before publication

- Review the open issues, pull requests, review records, decision records and retained logs for secrets, personal data, device identifiers, network addresses, private paths and unapproved content.
- Run `bash scripts/gates/check-public-website.sh`, its `--selftest`, and all six `--plant` arms (`broken-link`, `directory-link`, `broken-anchor`, `tracking`, `missing-disclosure`, `policy-drift`).
- Open `website/index.html` directly from disk and use each header/body navigation link to confirm the pages resolve without a file-not-found error; keep internal links on explicit `index.html` targets.
- Run `bash scripts/dev/test-integration.sh` and confirm the secret/PII scanner and public-website arms are green.
- Review the staged diff, commit messages and any publication description for publication hygiene.
- Publish only owner-authorized screen content. Inspect each capture for identifiers, free-form personal notes and notifications. Verify the approved image hashes and keep the raw backup, device details and capture records private.
- Re-read `docs/privacy-claims.md` and keep hosting availability, URL, inbox arrival, store and release status as pending where no evidence exists.

## 3. Repository and hosting settings

- The owner approved GitHub Pages and any necessary managed deployment on 10 December 2026. Use the dedicated `gh-pages` branch with branch root (`/`) as the publishing source. Never publish from `main`. Hosting eligibility is satisfied by the public repository; the GitHub tier is unchanged. The observed deployment used GitHub's legacy branch-source mechanism with `build_type=legacy`, HTTPS enforced and no repository workflow added.
- Ordinary hosted Actions stay disabled under the existing pause. Do not register repository workflows or infer any broader hosted-run, app-release or later-deployment authorization from this website publication.
- Preserve the owner-approved PR-only protection on `main`: pull request required, zero approvals, administrators included, no required checks, merge commits allowed, and force pushes and deletion blocked. Keep `gh-pages` outside this rule. Do not add required checks without dependable producers, and verify actual repository settings rather than inferring them from plan or visibility.

## 4. Copy only the explicit website payload

For local preparation, materialize a clean staging directory representing the future `gh-pages` branch root. Extract relative to `website/`, dropping that source prefix. Copy exactly these nine source → destination mappings:

| Repository source | Staging / future branch-root destination |
|---|---|
| `website/index.html` | `index.html` |
| `website/privacy/index.html` | `privacy/index.html` |
| `website/styles.css` | `styles.css` |
| `website/assets/icon.svg` | `assets/icon.svg` |
| `website/.nojekyll` | `.nojekyll` |
| `website/assets/log-a-pour.png` | `assets/log-a-pour.png` |
| `website/assets/finish.png` | `assets/finish.png` |
| `website/assets/tasting-notes.png` | `assets/tasting-notes.png` |
| `website/assets/palate.png` | `assets/palate.png` |

Require exactly those nine destination files, no nested `website/` directory, and a zero-byte root `.nojekyll`. Local links retain their existing relationships. This staging check grants no branch creation or hosting permission.

Exclude `website/AGENTS.md`, all `docs/`, `_bmad-output/`, evidence, fixtures, scripts, application source, `.github/`, lockfiles, test material and repository metadata. Never use `git add -A` for the publication branch.

## 5. Verify after an approved publication

- Landing URL: `https://stirlinggoetz.github.io/theforgetfuldrinker/`
- Privacy URL: `https://stirlinggoetz.github.io/theforgetfuldrinker/privacy/`
- Confirm HTTPS, readable narrow and wide layouts, keyboard focus, working local links, no horizontal overflow and no external requests.
- Confirm the complete app policy still appears in order, with operator, effective/update dates and GitHub Pages visitor-IP logging clearly separate.
- Re-run the website gate against the published source and record the result.

## 6. Rollback

If the result is wrong, stop and request owner direction. Disable Pages or remove the `gh-pages` branch through an owner-approved action; preserve history and do not rewrite it.

## 7. Non-claims

Finishing this checklist before approval changes nothing publicly. It creates no hosted URL, no store listing, no release and no audience expansion.
