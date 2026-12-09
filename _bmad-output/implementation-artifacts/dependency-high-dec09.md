# dependency-high-dec09

Status: implementation prepared; committed-candidate verification, independent review, release ruling and merge pending.

## Goal and authority

Apply the approved narrow maintenance batch, beginning with node-forge, while preserving caller behavior, dependency policy and immutable security history. This is the exact freeform identity `dependency-high-dec09`; it creates no numbered epic, sprint or story.

Design baseline: commit `7d189d7c0d1328e8cb7b8c4335af84032b701e60`, tree `337e5ee49d3d00cf74051645a4bc356414eb1683`, full-lock SHA-256 `4eedc8dfd2c07eb5dcc336c3cd98bc5de185ea98bc2115aaed4c9e3b8eb7ea2c`. The new lock digest is unknown until HOST generates the actual bytes. Prior passing verification is historical baseline evidence only.

ROOT has resolved exclusive ownership of the narrow direct Zod and compression changes. Leave PR690's broader breaking migration, PR696's automated branch and PR689's Expo migration untouched. Existing open PRs do not exclude the approved narrow batch.

HOST owns package/worktree setup, network/registry and every Git mutation, including staging, commits, branches, publishing and merging. Leaves return only assigned uncommitted edits. Reuse the parent-supplied completed artifact admission; do not repeat signatures, age fetches or archive authentication. All eight target versions are artifact-admitted; API and installed-runtime compatibility remain pending. Zod/compression attestation presence is declared only, not cryptographically verified; npm signatures were verified.

## Exact graph delta

| Target replacement | Existing requester(s), with unchanged versions | Expected result |
| --- | --- | --- |
| node-forge 1.4.0 → 1.4.4, FIRST | @expo/cli 57.0.14; @expo/code-signing-certificates 0.0.6, both ^1.3.3 | Both installed requester paths resolve 1.4.4. |
| ws 7.5.13 → 7.5.14 | metro 0.84.4; react-native 0.86.2; @react-native/dev-middleware 0.86.2 (^7.5.10); react-devtools-core 6.1.5 (^7) | Preserve the 7.x Server API and requester edges. |
| ws 8.21.3 → 8.23.0 | @expo/cli 57.0.14 (^8.12.1); jsdom 20.0.3 (^8.11.0); @expo/ws-tunnel 2.0.0 peer ^8.0.0 | Prove actual tunnel peer snapshot/provider rebinding to 8.23.0; an override alone is insufficient. |
| brace-expansion 1.1.18 → 1.1.21 | minimatch 3.1.5 (^1.1.7) | Preserve callable CommonJS behavior; retain brace-expansion 5.0.12 for minimatch 10/11. |
| source-map-js 1.2.1 → 1.2.2 | postcss 8.5.26; @tailwindcss/node 4.3.3, both ^1.2.1 | Preserve synchronous consumer/generator and ordinary CSS maps. |
| minimatch 11.0.5 → 11.0.10 | glob 14.0.3 (^11.0.2) | Preserve named Minimatch, set/globParts; retain minimatch 3.1.5 and 10.2.5 and their callers. |
| Zod 4.6.5 → 4.6.6 | Exact direct pins ONLY in apps/mobile/package.json and packages/validation/package.json | Update both pins/importers together; retain Expo CLI's Zod 3.25.76. |
| compression 1.8.1 → 1.8.2 | @expo/cli 57.0.14 (^1.7.4) | Add compression → destroy 1.2.0; reuse the existing destroy package/snapshot and preserve its prior edge. |

Use requester-scoped overrides proposed in the accepted readiness packet, serialized as supported by pinned pnpm 11.28.2. Enumerate every actual importer/package/snapshot/optional/peer change, including propagated peer labels; reject unexplained changes. Prove superseded target nodes have no current requester/orphan, without pruning unrelated installed-store contexts. Compression's only declared dependency delta is the destroy edge, not a new version. Its archive changes five files to four; Zod retains 840 paths with 20 changed and no declared entry/export/engine/dependency change. These are static facts, not runtime passes.

## Acceptance criteria

| ID | Given / When / Then |
| --- | --- |
| AC1 | Given the pinned baseline and admitted artifacts, when HOST resolves and installs the batch, then exactly the eight approved versions and enumerated requester/peer deltas above are present, with both direct Zod pins updated and no unplanned version or lifecycle change. |
| AC2 | Given existing dependency controls, when policy and lock change, then the 10080-minute hold, explicit empty `minimumReleaseAgeExclude: []`, esbuild-only allowBuilds, other overrides/versions, both existing patches and zero security exclusions remain intact. |
| AC3 | Given fictional invocation-owned keys/certificates, when the actual Expo requesters exercise node-forge 1.4.4, then valid key/PEM, certificate, SHA256 manifest signing/verification, CSR and development-certificate operations retain ordinary behavior without account/cache access or secret output. |
| AC4 | Given ordinary fictional WebSocket, glob/brace and CSS/source-map inputs, when installed requesters consume the replacements, then exchanges, matching/traversal and map outputs retain expected values and unchanged-major callers remain compatible. |
| AC5 | Given valid fictional taxonomy/schema/backup examples, when both direct consumers use Zod 4.6.6, then parsing/inference and ordinary serialization/restore compatibility remain intact; current restore resource/issue-allocation contracts and the retained Zod 3 requester are preserved. |
| AC6 | Given an isolated HTTP server using Expo's resolved compression middleware, when ordinary negotiated and uncompressed requests run, then decoded body, status, headers and encoding negotiation agree with the intended response; all sockets/streams/server resources are cleaned on every exit. |
| AC7 | Given immutable historical receipts and current OpenVEX v18, when a new receipt/current bridge is added, then actual lock/policy/patch hashes are verified, historical bytes/statements/timestamps/provenance stay exact, and only document metadata/current lock-policy binding advances; no new disposition, suppression or qualification is claimed. |
| AC8 | Given HOST's actual final lock, when the two live full-byte fences are rebound through the new reviewed receipt, then they assert that exact complete digest with the existing nonempty guard and original assertions; no historical lock pin/receipt is rewritten. |
| AC9 | Given the installed final graph, when notices and owning DOX are updated and verification completes, then JavaScript notices match that graph, supplied license/attribution and native notice bytes remain intact, and all required current-candidate checks and independent reviews have truthful evidence. |

## Implementation and evidence handoff

1. A fresh ATDD leaf creates ordinary positive graph/caller regressions through the existing capped harness; execute the scaffold before claiming its freeze. No target runtime execution is credited in this design.
2. A fresh implementation leaf applies exact policy/direct-pin edits. HOST performs lock-only resolution with scripts disabled, compares the complete semantic delta, then performs the real frozen install under unchanged build policy. Stop for any unadmitted dependency or lifecycle delta; do not silently expand scope.
3. Add `security/dependency-change-dependency-high-dec09.json`, binding the immutable baseline, actual old/new lock and policy hashes, complete requester/peer delta, unchanged patch/source hashes, historical-receipt census and properly attributed admission/execution evidence. Planned hashes are never acceptance evidence.
4. Update current checks in `scripts/tests/source-security-regression.test.cjs`: they currently use the image-size receipt as current lock/policy authority. Add an explicit new-current receipt bridge. Validate image-specific advisory/qualification/source assertions against their immutable binding; continue verifying current graph/policy/patch bytes independently. Preserve ordinary YAML/CSV/XML checks, frozen source trees and prior receipt assertions, including PR786's nine-path baseline-derived preservation census.
5. Preserve exact PR787 Metro/image sources, image-size 2.0.3 and `patches/metro-0.84.4.patch`, plus `patches/decode-uri-component-0.5.0.patch`. Unchanged Metro/image execution may be reused only with independent actual resolved-path and hash dependency proof, including both patched Assets files and all 395 unchanged official shipped files. ws peer snapshot LABEL changes alone do not invalidate unchanged source-byte evidence. Changed source/runtime/test dependencies require targeted revalidation; authentication is already complete.
6. Advance OpenVEX document version/timestamp for the metadata-only rebind; preserve both fixed image-size statements, their explicit timestamps, official ranges, historicalProvenance, patch bindings and original qualification provenance. Do not manufacture a new qualification from the metadata rebind.
7. Rebind `apps/mobile/src/navigation/wiring-lockfile.test.ts` and `apps/mobile/app/settings-matrices-part17.render.test.tsx` to the actual new full-lock digest through the new receipt; retain raw byte equality, nonempty guard, original assertions and historical decisions.
8. Regenerate `apps/mobile/THIRD_PARTY_NOTICES.md` with the existing generator after HOST's frozen install and check freshness. Preserve node-forge's existing dual-license selection and supplied license text; retain the native section.
9. Update root `AGENTS.md` current dependency-maintenance authority (including the stale Zod 4.6.5 hold) and `security/AGENTS.md` current evidence/bridge contract during implementation. Preserve historical clauses as history, remove contradictory current guidance, and keep existing child indexes; this batch introduces no new boundary. Read any additional owning DOX before changing its subtree.

## Applicability and boundaries

No new product persistence, schema, queue, retry, cancellation or concurrency behavior is designed. A new product state-transition table is **not applicable**; existing tables remain binding. Test socket/stream ownership and every-exit cleanup remain mandatory and do not authorize lifecycle redesign. Unexpected product behavior changes return to the parent for scope assessment before ATDD/code.

Zod 3.25.76 requester migration/backport and decode-uri-component 0.5.1 exports/CommonJS/patch migration are separate work. Keep their unresolved security status visible; do not drop the decode patch. Preserve minimatch 10.x residual findings. Private alert-ID mapping and uncertain release reachability stay in private exact-lock triage, not publishable claims.

No framework/SDK/Jest changes, broad migration, exploit reproduction, historical malformed body, hostile/complexity fixture, account/cache access, real-device work or Actions enablement is authorized. Current-source checks and ordinary compatibility never establish scanner, signed-artifact, native, ARM-performance or release qualification. Required review and test plan: [test brief](../test-artifacts/test-design/test-design-story-dependency-high-dec09.md).

## Dev Agent Record

- Applied eight admitted replacements, two exact direct Zod pins and thirteen requester overrides. Removed only the redundant tunnel override after source-provider proof; its actual installed 8.23.0 binding and original `^8.0.0` peer are retained. No acceptance criterion is waived.
- Rejected the original generated graph's unrelated Jest/Router peer changes. The owner-authorized deterministic transform preserves all 1,008 baseline snapshot contexts, changes only the admitted matrix and adds compression's edge to existing destroy 1.2.0. The prior destroy caller remains.
- HOST genuine pnpm 11.28.2 frozen installation completed with scripts governed by unchanged esbuild-only policy; before/after source hashes agree. Installed metadata proof covers fourteen requester edges, two direct Zod consumers and two destroy callers. These are installation/resolution results, not ordinary compatibility results.
- HOST regenerated notices with the existing generator: 649 entries, 724 identities, 678 source files; full notice SHA-256 `b1095bb491d2957c32bff07dcfcbcbbf492bc3c6403eccf3435838b6fe529f66`. Outside-generated/native bytes remain exact. HOST separate capped freshness check passed with the same lock/notice/generator hashes and positive 649/724/678 counters. The first check-wrapper attempt failed because counters were hidden despite generator exit zero; retain that named failure separately.
- Added the current dependency receipt and source-security bridge. All eleven historical dependency receipts, every OpenVEX statement/timestamp and original image qualification remain exact. OpenVEX v19 changes only document metadata/current lock-policy binding and receipt path. Both live fences retain full-byte equality; navigation retains its nonempty guard.
- Actual installed Metro/image source hashes match the original 395-file Metro oracle, both patched Assets hashes and the 118-file upstream parser digest. Thirty-seven restore/domain source inputs remain exact; source equality does not create a new behavioral/resource qualification.
- Historical executed baseline remains 71 tests: 42 pass, 29 fail; the separate scoped policy baseline remains four tests: three pass, one intended failure. No fresh 71-test execution or current compatibility result is claimed here.
- Root and security DOX identify current dependency authority and retire the stale current Zod hold. Other child docs and indexes intentionally remain unchanged because no owned boundary or local contract changes.
- Final clean-candidate HOST focused/canonical checks, exact-candidate native qualification, fresh automation, independent reviews, release ruling, merge and post-merge verification remain pending. Private provenance and alert mappings stay outside tracked records. No scanner, native/device, signed-artifact, performance or release claim.

## File List

- Policy/lock: `pnpm-workspace.yaml`, `pnpm-lock.yaml`, `apps/mobile/package.json`, `packages/validation/package.json`.
- Current evidence: `security/dependency-change-dependency-high-dec09.json`, `security/project015.openvex.json`, `scripts/tests/source-security-regression.test.cjs`.
- Fences/notices: `apps/mobile/src/navigation/wiring-lockfile.test.ts`, `apps/mobile/app/settings-matrices-part17.render.test.tsx`, `apps/mobile/THIRD_PARTY_NOTICES.md`.
- Owning instructions: `AGENTS.md`, `security/AGENTS.md`.
- Maintenance scaffold: `scripts/tests/dependency-high-dec09-{cleanup,data,evidence,forge,graph,network}.test.mjs`, `scripts/tests/lib/dependency-high-dec09-{cleanup-fixture,context,owner,suite}.mjs`, `scripts/tests/test-dependency-high-dec09.sh`.
- Planning/implementation record: this file and `_bmad-output/test-artifacts/test-design/test-design-story-dependency-high-dec09.md`.

## Change Log

- Prepared narrow dependency implementation, additive current evidence, full-byte fence rebinds, preserved notice regeneration and DOX reconciliation. Verification and acceptance remain separate pending phases.
