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
- `dependency-change-bmad-20261016.json` binds the historical BMAD 6 update and brace-expansion security fix; the historical maintenance receipt is validated at its explicit candidate commit.
- `dependency-change-maintenance-20261015.json` historically binds the four maintenance updates and exact React DOM 19.2.3 compatibility override. Existing audit findings remain visible; no new suppression or acceptance.
- `dependency-change-story4-1-wave6.json` is historical: validate its graph/policy hashes at its explicit `candidateCommit`, never against a later merged graph. Current-source OpenVEX still binds the current exact lock and patch.
- `dependency-change-mobile-branding-20261113.json` binds the user-requested SDK-57 `expo-splash-screen@57.0.11` addition and its exact ten-package additive graph; it adds no audit suppression and no native-readiness claim.
- `dependency-change-story83-direct-mobile-20261126.json` binds three direct mobile importer references to already-frozen packages; OpenVEX v15 changes only document metadata and lock binding, preserving every mitigation statement and patch.
- `dependency-change-pr786-20261208.json` binds only cross-spawn 7.0.6 → 7.1.2 and shell-quote 1.10.0 → 1.12.0, two exact overrides, five requester edges and the equivalent empty-exclusion serialization repair (YAML null → `[]`, zero exclusions and unchanged 10080-minute hold); all remaining policy is unchanged. OpenVEX v16 advances metadata/current lock binding only; historical receipts and every mitigation statement remain exact. Admission signatures are HOST-reported; attestations remain null.
- `dependency-change-image-size-20261208.json` owns the exact Metro 0.84.4 requester-only upgrade to unmodified upstream image-size 2.0.3, caller compatibility patch, installed requester/orphan proof, retired scanner ignores and full-byte lock fences. The caller source oracle binds 395 unchanged official shipped files, excludes only the two patched Assets sources and package-root `node_modules` shims, and verifies both patched runtime/Flow hashes exactly. Preserve the six ordinary PNG/JPEG/GIF/BMP/WebP/SVG fixtures and the additive two nonimage no-extra-read cases. Historical dependency receipts and revalidation records remain immutable. Original source-security bytes remain only in immutable Git baseline `6d9667e9a7750777abe7a83a7f20ebc541f68995`; omit the redundant runnable historical copy. Default checks preserve all unaffected ordinary/structural assertions, including ICNS/JXL, and retain frozen installed YAML/XML source trees, unchanged baseline lock entries and explicit guard structure. Hashes captured from the frozen installation are not independently authenticated upstream archives. Malformed-input security behavior remains deferred and is never established by these benign/static checks. Direct S5/current-source gates own fixed-graph, zero-exception and image-specific wiring/receipt assertions; generic structure fixtures stay unchanged and consume no image-size block. OpenVEX preserves prior mitigation statements and evidence as historical provenance; active fixed dispositions require official advisory ranges validated after comma-to-space normalization.
- Consumers must verify patch and lock hashes from the same immutable source commit before passing this VEX document to a scanner; generic consumers do not enforce its extension fields.
- `dependency-change-dependency-high-dec09.json` records the December 9 lock/policy and full-byte fence binding for eight admitted version replacements across seven packages, two direct Zod 4.6.6 pins and thirteen requester overrides. Preserve all baseline unrelated peer contexts and the tunnel's upstream `^8.0.0` peer; actual installed provider evidence must resolve 8.23.0. Compression adds only the existing destroy 1.2.0 edge. The source-security bridge checks the complete image receipt source bindings at immutable baseline `7d189d7c0d1328e8cb7b8c4335af84032b701e60`, the intermediate source bindings through the December 9 receipt, and unchanged image-specific advisory/qualification/provenance fields. OpenVEX v19 advances only document metadata, receipt bridge and current lock/policy hashes; every statement remains exact. Historical receipt censuses remain complete and immutable; private control paths and alert mappings stay outside tracked evidence. Installation and source comparisons do not establish ordinary compatibility, scanner, native or release qualification.
- `dependency-change-build26.json` binds the historical build 26 graph, admitted archives and installed patch digests. Verify its source bindings at immutable main `c6c0c140e7cdab1f2a237be36f016608150e7698`. Keep the surviving requester, applied patch and ordinary compatibility checks on the current installation.
- `dependency-change-bmad-20261229.json` binds the current graph, mobile notices and full-byte lock fences. BMAD 7 retires the BMAD 6 installer, its 64 exclusive packages and snapshots, and the two orphaned glob and CSV overrides. Derive the removal from all baseline importers and preserve every surviving edge, patch and peer context. Require absent BMAD and CSV packages and exercise both retained YAML versions through installed requesters. OpenVEX v21 updates document metadata and current receipt, lock and policy bindings only. Run `test-dependency-high-dec09.sh` through `run_capped` for the historical and live checks. Keep advisory mappings, signed artifacts and device evidence private.
- Preserve raw advisory matches. A local mitigation is not an upstream fixed release or an installed-image assessment.
- Do not add unsupported risk acceptance, blanket suppression, or new expiry exceptions.
- Project 017 must explicitly enable and validate Project 015 VEX consumption before operational reporting may use this document; source-only candidate scans do not change the current service configuration.

## Work Guidance

Update patch/lock evidence and behavioral regressions together. Keep source credentials and application/user data absent from security records.

PR786 historical preservation derives exactly nine receipt paths from immutable baseline `14bf444c6d337305c9f6825a188db25553ffb72f`; require each current file present and SHA-256 identical. Missing/modified controls use disposable fixtures only and emit symbolic paths or hashes, never receipt payloads.

## Verification

Run `scripts/dev/test-integration.sh` only when its full lanes are authorized. For the image-size 2.0.3 scope, use `scripts/dev/lib-filter.sh` and `run_capped` with `scripts/tests/test-image-size-metro.sh`; retain the full log and positive counts. `test-source-security.sh` defaults to current ordinary/frozen-source/structural/history checks plus the unchanged 24-test Metro suite; `--historical-malformed` exits with status 2 and never imports historical bodies. Scoped benign checks may select current source tests through `run_capped` without repeating unchanged Metro execution; require exact dependency reuse proof. S5 and tripwire-retirement checks are offline fixture/static checks through the same capped wrapper. HOST owns final committed-candidate registry/canonical integration verification; prior source-bound terminal failures remain red history. Never execute historical malformed bodies for this scope. Current Metro checks require independent installed parser and applied-patch proof first; partial linking or source-only OpenVEX does not establish completed supply-chain validation. Ordinary-only checks never establish full integration green. Live scratch-PR checks require separate publication authorization.

## Child DOX Index

- No child instructions.
