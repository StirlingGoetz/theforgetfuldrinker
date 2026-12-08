# Source security evidence

## Purpose

Own exact-source vulnerability dispositions and their evidence bindings.

## Ownership

- `project015.openvex.json` records only dispositions supported by this repository's exact patched dependency graph.
- The root pnpm policy/lock and `patches/` remain root-owned; runtime service configuration is governed by Project 017.

## Local Contracts

- A source disposition applies only to an immutable commit containing the declared patch and lock hashes. Never apply it to an unpatched installation or another project's findings.
- Every OpenVEX document content change advances its document version and issue timestamp. When unchanged statements previously inherited the document timestamp, pin that prior timestamp on each statement before advancing the document metadata.
- `dependency-change-gate3d.json` binds the intentional lockfile ratchet update to its prior baseline and reviewed graph delta.
- `dependency-change-pr691-reconciled.json` is historical and binds the narrow Biome/Turbo/Zod reconciliation at its explicit `candidateCommit`; qualification results remain separate native evidence.
- `dependency-change-bmad-20261016.json` binds the current reviewed BMAD update and brace-expansion security fix; the historical maintenance receipt is validated at its explicit candidate commit.
- `dependency-change-maintenance-20261015.json` historically binds the four maintenance updates and exact React DOM 19.2.3 compatibility override. Existing audit findings remain visible; no new suppression or acceptance.
- `dependency-change-story4-1-wave6.json` is historical: validate its graph/policy hashes at its explicit `candidateCommit`, never against a later merged graph. Current-source OpenVEX still binds the current exact lock and patch.
- `dependency-change-mobile-branding-20261113.json` binds the user-requested SDK-57 `expo-splash-screen@57.0.11` addition and its exact ten-package additive graph; it adds no audit suppression and no native-readiness claim.
- `dependency-change-story83-direct-mobile-20261126.json` binds three direct mobile importer references to already-frozen packages; OpenVEX v15 changes only document metadata and lock binding, preserving every mitigation statement and patch.
- `dependency-change-pr786-20261208.json` binds only cross-spawn 7.0.6 → 7.1.2 and shell-quote 1.10.0 → 1.12.0, two exact overrides, five requester edges and the equivalent empty-exclusion serialization repair (YAML null → `[]`, zero exclusions and unchanged 10080-minute hold); all remaining policy is unchanged. OpenVEX v16 advances metadata/current lock binding only; historical receipts and every mitigation statement remain exact. Admission signatures are HOST-reported; attestations remain null.
- Consumers must verify patch and lock hashes from the same immutable source commit before passing this VEX document to a scanner; generic consumers do not enforce its extension fields.
- Preserve raw advisory matches. A local mitigation is not an upstream fixed release or an installed-image assessment.
- Do not add unsupported risk acceptance, blanket suppression, or new expiry exceptions.
- Project 017 must explicitly enable and validate Project 015 VEX consumption before operational reporting may use this document; source-only candidate scans do not change the current service configuration.

## Work Guidance

Update patch/lock evidence and behavioral regressions together. Keep source credentials and application/user data absent from security records.

PR786 historical preservation derives exactly nine receipt paths from immutable baseline `14bf444c6d337305c9f6825a188db25553ffb72f`; require each current file present and SHA-256 identical. Missing/modified controls use disposable fixtures only and emit symbolic paths or hashes, never receipt payloads.

## Verification

Run `scripts/dev/test-integration.sh` within its authorized environment. For scoped local review, use `scripts/dev/lib-filter.sh` and `run_capped` to execute `scripts/tests/test-source-security.sh`; retain the full capped log and positive test counts. Live scratch-PR checks require separate publication authorization.

## Child DOX Index

- No child instructions.
