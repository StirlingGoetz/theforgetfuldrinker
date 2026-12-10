# Website publication — 2026-12-10

## Owner decision and delivery

- The owner explicitly approved public repository visibility and this GitHub Pages website. No app-store release or public app-audience expansion was approved.
- PR #794 merged the website status, effective/update dates and synchronized gates/contracts. Website source verification passed: 18 policy blocks, 19 selftests, six planted refusal arms and 41 recurring controls (`failed=0`).
- The dedicated `gh-pages` branch contains commit `dc6be4efd1ef65daa1dfc21763089030774ed70c` with exactly `.nojekyll`, `index.html`, `privacy/index.html`, `styles.css` and `assets/icon.svg`. Each file was compared byte-for-byte with the five `website/` files on merged `main` `729f0b598ff5a8f05c8d210dc3f63a50bd7d3ba6`.
- GitHub Pages reports `build_type=legacy`, branch `gh-pages`, path `/`, public delivery and HTTPS enforced. No repository workflow was added and ordinary repository Actions remain disabled. The endpoint's generic managed-action prerequisite did not apply to this observed legacy branch delivery.

## Anonymous delivery checks

- `https://stirlinggoetz.github.io/theforgetfuldrinker/`, `/index.html`, `/privacy/` and `/privacy/index.html` all returned HTTPS 200 with `text/html`.
- Anonymous HTTPS downloads of `index.html`, `privacy/index.html`, `styles.css` and `assets/icon.svg` were byte-identical to the authenticated source payload. The site is live, not merely configured.
- The full publishable-history sweep initially identified the authorized contact at the new branch-root path. The response preserved the exact literal requirement and added only that publication path, with real-hook verification expanded to 6 positive paths, 31 named negative controls and 5 omission counterfactuals. No credential was printed or committed.

## Public controls follow-up

- Secret scanning and push protection are enabled; Dependabot security updates remain enabled. GitHub refuses to disable forking for this public personal repository (`allow_forking` cannot be changed on personal public repositories). Public code can still be copied; no open-source license is granted.
- The owner approved and enabled PR-only branch protection on `main`: a pull request is required with zero approvals, administrators are included, there are no required checks, merge commits remain allowed, and force pushes and deletion are blocked. This preserves autonomous AI authoring, review and merge without a new human gate. `gh-pages` is unchanged.
- The Git-auth guardrail now requires this owner-approved public repository state, while retaining all credential-channel assertions. The exact source-binding receipt also advances its `AGENTS.md` hash for these publication controls; its strict comparison and every dependency binding are unchanged. The complete clean-candidate `scripts/dev/test-integration.sh` lane is green, including the full secret/PII sweeps, website controls, credential assertions and source-integrity checks. The final sweep will be rerun at the merged tip; no app release or native qualification follows.

## Boundaries

No store signing, native/device, assistive-technology, representative-device performance, legal-clearance or release approval is established. Source copyright, private friends-beta scope and the ordinary-Actions pause remain unchanged.
