# Public repository readiness — 2026-12-10

## Status

The owner requested completion of publication-preparation items 1–4 from the readiness review. This record covers `main` at `b1c2be43bf2cc595436501ba2f77e50904fe5f70` plus this document. It does **not** change repository visibility, approve publication, deploy the website, or make a store-release claim.

## 1. Secret and publishable-history review

- `bash scripts/gates/check-no-secrets.sh .` returned `NO-SECRET-SWEEP: clean` when run from the repository root at the reviewed source.
- The sweep covered the current publishable tree, HEAD and every local branch, tag and remote-tracking ref (excluding only the contract's tool-owned internal refs), the environment channel, and Git configuration.
- No release signing material or store credential was found. Historical source was preserved; no rewrite or credential deletion was performed.
- The final public-visibility candidate must receive the same sweep again after the readiness record merges and before visibility changes.

## 2. Public-facing review and retained logs

- The twelve open pull requests were reviewed and closed with public explanations: #156, #157, #292, #297, #643, #647, #648, #660, #689, #690, #696 and #701. The two dependency updates in #696/#701 already exist on `main`; the remaining items were stale prototypes, held upgrades or test-only probes and require fresh review if pursued later. Closing them does not assert that their proposed work landed.
- The post-cleanup open-PR enumeration returned zero. The earlier open-issue enumeration returned no issues; a later API recheck was permission-denied and is not used as additional proof.
- The latest retained product CI log (run `34601225929`, 750,994 bytes) and latest CodeQL result (run `34601226018`, skipped with an empty log) were examined. The independent no-secret sweep over both downloaded log files returned clean. Path matches in the CI log were exclusively the standard hosted-runner account; no private-key, AWS-access-key or GitHub-token pattern matched.
- Targeted tracked-content review found only generic container/build paths and emulator identifiers, with no physical-phone-serial-shaped identifier. Apparent public-IP matches were version strings or network-boundary constants, not personal network addresses.
- Internal planning and test evidence remains intentionally present as technical project history. Build IDs, commit hashes and synthetic fixtures are not credentials; their presence is not a native, store or release qualification.

## 3. Legal framing — owner confirmed

- Original project material remains all-rights-reserved; making the repository visible does not add an open-source license.
- The complete production third-party notice and its in-app delivery were merged in #790. The five no-text package dispositions remain limited to their recorded published declarations.
- `lightningcss` remains build-only. No MPL-covered material was found in the inspected application artifact, so the conditional MPL source-publication obligation is not triggered.
- This is source publication preparation, not qualified legal review or legal clearance.

## 4. Privacy-policy hosting decision

- Repository visibility and website publication remain separate decisions. This task does not include publication of `website/`, a GitHub Pages run, or a hosted privacy-policy URL.
- `bash scripts/gates/check-public-website.sh .` passed: two pages, fourteen links, eighteen matched policy blocks and all disclosure/resource checks were green.
- The prepared website remains marked not live. GitHub Pages settings were not changed; the hosted-settings API was permission-denied, which is not treated as proof of deployment state.
- The owner-approved GitHub Actions pause remains unchanged. Any future managed Pages deployment requires separate explicit owner permission.

## Remaining visibility step

Before making the repository public, the owner still needs to give explicit visibility approval and intentionally review public-repository controls (security features, branch protection and outside issue/PR access). This readiness work supplies no store signing, device, accessibility, representative-device performance, hosted privacy URL or release approval.
