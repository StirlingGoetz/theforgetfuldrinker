# Corrective readiness validation

- Phase/status: **readiness / findings; transition approval withheld**. No ATDD/coding authorization is established by this receipt. This is the registered revision-10 planning validation, not implementation review, a generated review packet, step-8 approval or release clearance.
- Native validator `01a1f1c8-19a7-71b1-958a-6356473b1465`; root `01a1f1af-da1a-7e21-985a-cba2e4197bf4`; coordinator `01a1f1b1-1f68-7d52-9fa1-6e7e0f07f84e`; active helper **8.101 / R1**. Identity matches the registered readiness dispatch and native environment.
- Examined commit `9600310738410d8daf36d2a77837243745b05597`, base `bfd0797cec20902ef75c912f0e6a5a254159b3ea`, branch `codex/app-security-remediation-20261119`, owned worktree `/workspace/.worktrees/app-security-remediation-20261119`. The input diff contains only SPEC and the integrity spine; product/framework/canonical planning files are unchanged from base.
- Acceptance-map candidate: `SPEC.md`, SHA256 `603a39ef41fb3ba2d48e9f01cce0e68b22209a38e83dc63b38a8f128878269c6`. Transition candidate: `backup-restore-integrity.md`, SHA256 `099a8c66e4286a249b47eba72241793d08eddb29f7f1d8d414bee48fed1e6b04`. **Approved artifact hashes: none** pending the two ambiguities below; coverage sufficiency is not whole-artifact readiness approval.
- Authority: `root-prompt.txt` SHA256 `f84b9e086f408fcc0953357a43005779ddf53291e73f4c6aaf0db15206781609`, and `native-ownership.json` SHA256 `4c1702c78bb1148d0eaafce6cf966bc7f9167d026a622c4e88e9a8741b800f29`, both under `/workspace/.git/implementation-loop-015/app-security-remediation-20261119/`. The prompt is directly in that directory, not in an `authority/` subdirectory. No authority/audit file was changed.

## Blocking ambiguities for a fresh author

### RV-1 — Previous-generation ownership after completed-operation cleanup

**Bindings:** R1-AC1/2/3/5; spine AD-1/2/3, B02–B05, B14, B18 (lines 60, 68–74, 84, 125–128, 137, 141).

The retained P must be refreshed on subsequent saves. AD-2 requires a recorded document URI for role lookup, explicitly permits adoption of legacy F, and describes unjournaled P/T as read-only recovery candidates. AD-3 requires keeping J only until bookkeeping/cleanup is acknowledged; B14 does not specify whether a completed ownership record survives. B03 nevertheless permits deleting an undefined **adopted-valid P**. The plan does not determine whether successful cleanup removes the only P ownership record, or how that P becomes eligible for deletion on the next operation. A fully valid copied app snapshot is not, by itself, proof of this operation's creation ownership.

Reachable discriminator: setup generation A; replace with B, retaining P=A; complete cleanup; recreate the adapter/runtime; replace with C. If J is discarded and P remains read-only, normal autosave can become permanently refused; if B03 simply adopts/deletes P, the stated orphan-protection policy is weakened without a defined authorization rule. This is unresolved planning, not a reproduced implementation defect.

**Required author decision:** specify completed-checkpoint retention/retirement and role rollover, or an explicit bounded adoption rule consistent with foreign/orphan protection. Define the exact next-operation transition and persistent authority. Add future proving obligations for at least three successful generations across fresh runtime reopen, completed-checkpoint cleanup failure, and a distinct valid but unowned P. Do not have the implementation leaf choose this policy. This validator selects neither design.

### RV-2 — R1 acceptance currently inherits R3 consistency obligations

**Bindings:** SPEC R1-AC4/5 versus R3-AC3/4/5 and sequential-unit contract (lines 50–51, 69–71, 100–102); spine AD-4, B20, R16 and minimum-acceptance/compatibility map (lines 88–94, 143, 165, 170–172, 189).

AD-4 binds R1/R3 readers and requires all shared-connection mutations, including milestone dismissal, to enter FIFO; it also changes export/snapshot reads to one entries-plus-flag projection. B20 requires that projection, and the unconditional R1 minimum requires BI-B01–B20. The handoff simultaneously assigns transaction/draft/UI consistency changes to R3. Current `restore-flow.ts:258–291,322–345` commits entries before direct flag replacement; `auto-snapshot.ts:144–150,182–190` and `manual-export.ts:179–183` read entries and flag separately. Combining a read alone cannot prove old-or-new generation parity while the existing restore still separates those writes. That is the already-authorized R3 gap, not permission to implement R3 in R1.

**Required author decision:** map the shared rows/consumers and their proving obligations explicitly to R1 now versus prospective R3, retaining all R3 obligations. State the exact R1 checkpoint/bookkeeping FIFO prerequisites and current-consumer regressions that can pass independently, and distinguish prospective cross-generation parity from R1 delivery evidence. If a true R3 prerequisite is intended, return its sequencing consequence rather than silently moving its code into R1 or resetting the active helper. This validator does not alter decomposition, dependencies or scope.

After these decisions, refresh SPEC's stale absent-spine statement/companion discovery and both approval/status references against the newly validated hashes. They remain untouched now because the current spine is not approved.

## Acceptance preservation: 26 distinct criteria

Every row below is an authorized obligation retained by SPEC, not an executed pass. Approved Epic 8 bearings are `epics.md:231–251,1480–1617`; canonical consumers remain evidence consumers only. Existing PRD bearings are FR-48/49 at `602–625` and NFR-10/14 at `676–696`.

| AC | Requirement / canonical consumer | Source-confirmed boundary and required proof |
|---|---|---|
| R1-AC1 | NFR-14, BETA-FR3/NFR1; 8.5 | `platform.ts:237–247`, `atomicity.ts:202–215`: retain provider-resident A before destructive replacement; RV-1. |
| R1-AC2 | FR-48, NFR-14; 8.5/8.6 | Real SAF recovery, complete validation and foreign refusal; B01–B18, RV-1. |
| R1-AC3 | BETA-FR3; 8.5 | Actual adapter plus real pipeline faults, before/after effects and fresh restart; B02–B19. |
| R1-AC4 | NFR-14, FR-42/43; 8.5 | Serializer v1, global writer/coalescing, success-only timestamp and silent next-save retry; RV-2. |
| R1-AC5 | BETA-FR3; 8.5/8.6 | Setup/auto/change/post-restore consumers and owned-AVD provider evidence; B20, RV-2. |
| R2-AC1 | FR-48/NFR-14; 8.5 | `restore-flow.ts:158,173–175`: byte/chunk cap before decode; local handle API, unknown size/growth/close cases. |
| R2-AC2 | FR-48; 8.5 | `restore-decisions.ts:350–406`: nesting/work/issues bounds before consent, no private logs or writes. |
| R2-AC3 | NFR-14; 8.5 | Producer-supported uncapped text/custom flavors preserved; over-budget rejection is explicit, never truncation. |
| R2-AC4 | BETA-NFR1; 8.3/8.5 | Conditional exact Zod 4.6.6 Project-017 admission; otherwise bounded validator and advisory stays open. |
| R2-AC5 | BETA-FR3; 8.5 | Hostile multibyte/deep/high-error cases, measured resource bounds, real unchanged entries/draft. |
| R3-AC1 | NFR-10, FR-48; 8.5/8.7 | `restore-flow.ts:322–345`: acknowledged commit versus proved rollback versus unknown, R05–R10. |
| R3-AC2 | NFR-10, FR-48/49; 8.5/8.7 | Applied/unverified and unknown copy, healthy current-record access, no blind replay; AD-5/R14. |
| R3-AC3 | FR-34/48, NFR-14; 8.5 | `restore-replace.ts:110–170`, existing meta table/driver: same-FIFO exact-set sentinel upsert/absence-delete; R07. |
| R3-AC4 | BETA-FR3, NFR-14; 8.5 | Real migrated SQLite full rows/flag/draft, COMMIT uncertainty and deferred tail failures; R06–R16. |
| R3-AC5 | NFR-10, FR-48/49; 8.7 | Controlled PRD/UX/string reconciliation; preserve bounded four-sentinel drain residual. |
| R4-AC1 | BETA-NFR1, NFR-10/14; 8.5/8.7 | Picker default cached copy is app-owned; exact lifetime cleanup, never original/provider URI. |
| R4-AC2 | FR-48; 8.5 | Cache-disabled alternative only with installed-SDK provider-original read proof. |
| R4-AC3 | FR-46/49; 8.5/8.7 | `manual-export.ts:179–207`: known cache path cleanup after partial-write rejection; preserve primary outcome. |
| R4-AC4 | BETA-FR3/4; 8.5/8.7 | Import/export outcomes, foreign negatives, cleanup failure and OS recipient delayed-read limits. |
| R5-AC1 | NFR-10, FR-49, BETA-FR4; 8.7 | `en.ts:538–539`: replace universal-location claim; offline comprehensive policy and actual custody. |
| R5-AC2 | NFR-10; 8.7 | Domain `share-payload.ts:386–511` is authoritative: text shares omit notes/price, edited preview may add data. |
| R5-AC3 | BETA-FR4/5; 8.7 | Hosting-ready public artifact, exact CONTACT-1; hosting/Console remain external-owner evidence. |
| R5-AC4 | FR-49, BETA-FR5; 8.2 | `settings.tsx:689–724`: exact authorized recipient/encoding, one mail intent, cancellation/no-handler/fallback. |
| R5-AC5 | NFR-10, BETA-NFR1; 8.2/8.7 | Copy/inventory reconciliation and exact-address/exact-path scanner exception with positive/negative cases. |
| R5-AC6 | BETA-FR4/5; 8.2/8.7 | Prepared synthetic owner-operated arrival check; no email sent, no inferred delivery/hosting pass. |
| R5-AC7 | BETA-FR4/6; 8.7/later iOS | SEC-05 MEDIUM deferred, misleading string expectation retained; INF-02 LOW/original MEDIUM, adult wording only. |

## Ratified boundaries and remaining proof

- **Journal scope:** a closed device-local namespace/port in the existing `meta(key,value)` table is within the authorized R1 recoverability correction without schema/migration or snapshot-format change. Existing `schema.ts:9–20,40–44` and `meta.ts:48–76` support it. Approval of this boundary does not resolve RV-1 or authorize arbitrary metadata import. Serializer and validator must explicitly exclude the journal namespace; no journal contents belong in snapshots/logs.
- **Unrecorded create:** AD-2/B04/B07/B10 correctly preserve an ambiguous create-then-throw or create-before-checkpoint occupant and retain A in F/P (first setup has no prior A). Automatic mutation is refused when identity cannot be proved; owner removal/change-folder is a bounded residual, not automatic repair proof. Known recorded partials permit one bounded safe repair; interruption of repair must retain its independent source. No filesystem API here removes the create/checkpoint gap.
- **Provider guarantee:** write return includes stream close plus fresh exact complete readback/checkpoint, not fsync, cloud replication, adversarial-provider or power-loss durability. Retained P is required even after app-observable completion. Hung calls retain the writer slot; no overlapping timeout retry. These qualifications preserve ordinary-failure last-good protection rather than waiving it.
- **R3 design assessment:** same-driver parameterized exact-set flag replacement inside entries/draft FIFO transaction is feasible. Acknowledged commit is latched before later awaits; failed verification is committed-unverified, rejected/uncertain COMMIT is unknown, not unchanged. A reversible session draft hold is a necessary proposed follow-up: existing `DraftRuntime.discardDraft(): void` enqueues a late delete and cannot serve as the restore barrier (`connection.ts:150–188,281–355`). R3 implementation must establish its new hold/quarantine/reopen behavior with real-state evidence; none is claimed implemented or authorized in R1 by this receipt.
- **Canonical boundaries:** helpers 8.101–8.105 map only R1–R5; they do not complete/change canonical 8.1–8.8, status or dependencies. Canonical 8.2 still requires 8.1 support-destination confirmation. The exact public CONTACT-1 in the authority's first line is directly authorized for corrective R5; no new address-choice question or canonical completion inference. No contact is copied into this receipt.
- **Supply chain:** read the complete frozen `dependency-exposure.md` inventory and assessment findings/gaps. Retain 31 distinct GHSA objects versus 33 scan counts (1 critical/16 high/10 moderate/6 low), full/prod closures 1008/766, both exit 1. Private banner 35 remains unreconciled/UNTRIAGED; arithmetic is not identity proof. OpenVEX14 covers only patched image-size 1.2.1's two advisories with exact lock/patch bindings, not router compatibility patches or global/native/signed cleanliness. No scan rerun, suppression, dependency change or native/signed release claim.
- **Sequencing:** only 8.101/R1 is active. After readiness correction, continue permitted R1 code/tests/independent reviews and parent-owned reviewed PR even if the final judge remains unavailable. Then checkpoint R1 active/not delivered, exact candidate/PR, missing ruling, counters and dependency reason; R2–R5 remain outstanding. No next-unit claim, counter reset, false completion, forced merge or framework repair. Mandatory generated step-8 slots remain required after code; this receipt substitutes for none.

## Supported bounded implementation adapter

Installed catalog `_bmad/_config/skill-manifest.csv:31,41–48` identifies **bmad-build** as the current implementation method; create-story/dev-story/quick-dev are deprecated explicit-only shims. `_bmad/bmm/module-help.csv:4` declares spec/project implementation input. This validator loaded only bmad-spec, not another skill's instructions.

After blockers are authored and independently validated, dispatch a fresh nondelegating implementation leaf with exactly bmad-build, the explicit owned SPEC path, exact approved integrity revision, **R1-AC1–5 / helper 8.101 only**, frozen test-design/ATDD inputs, allowed product paths, route and HEAD. The project task contract makes assigned scope and nondelegation binding over default discovery/delegation/lifecycle behavior. Do not invoke headless story breakdown, canonical sprint discovery or deprecated story creation to materialize this helper. Built-in downstream ceremonies remain parent-owned separately registered phases/reviews, not extra leaf skills or spawned reviewers.

Helper support is concrete: `implementation-loop-contracts.mjs:11,149–155` accepts numeric helper identity 8.101 and hashed acceptance/transition artifacts; `implementation-loop.mjs:611–626` checks committed supplied artifacts without canonical-story discovery. This is an authorized prompt adapter over the installed spec-input method, not a new CLI flag, canonical story or framework edit. The later implementation leaf must check its one skill's actual activation against this bounded assignment and return any incompatible requirement; this receipt does not claim that unread skill's full internals were qualified.

## Verification, skill adapter and DOX

- Mechanical document inspection: 26 unique ACs (5/5/5/4/7); 36 unique transitions (20 backup/16 restore), all ten cells nonempty. Counts establish coverage/shape only, not semantic approval. Source and installed declarations/native implementation corroborate the boundaries above; no product tests, scans, ATDD or device mutation ran.
- Installed `expo-file-system@57.0.2` declarations: `NativeFileSystem.types.d.ts` SHA256 `34fb5d2ca94d3fd4cc87a20b08d2d811b02a42b2e0ffc46c6fdfb95071399016`, `File.types.d.ts` SHA256 `c1e59a5d1f7ad0531358681e33e995c632bd226bae3fcff556e14de0b87cae15`; ranges 42–43/82–86/118–160/195–219 and 80–86. Native `FileSystemFile.kt:65–84`, `FileSystemDirectory.kt:77–84` corroborate create/stream-close semantics. Installed crypto digest/UUID and SQLite transaction-presence APIs support the proposed seams, without proving durable replacement or commit outcome. Primary-checkout installed packages were read only; no install/configuration change.
- Exactly one skill: bmad-spec SHA256 `46a2c3d5541d63af1520fac6b7abfff161a94b52fed51df6454115e3da5639c7`, analytical validation adapter explicitly authorized by revision 10. Both read-only activation resolvers completed after the cache-permission retry; activation hooks/facts/on-complete are empty. Headless English; no memlog, story breakdown, substantive design rewrite or extra skill. Coherence pass: two blocking ambiguities. Preservation pass: all five units/26 ACs, original severity differences, canonical/external-owner boundaries and sequencing preserved.
- Frozen audit remains FAIL/release BLOCKED; independent report-quality validation remains CONCERNS. Root's verification of all 15 audit artifact hashes is inherited, not re-executed here. Reported AVD availability is inherited availability only; no fresh device qualification or performance rerun.
- DOX: reread committed root AGENTS and task contract; no child AGENTS exists along this planning path. Read security's child contract for VEX interpretation. Root/child AGENTS and indexes intentionally remain unchanged: this request-specific validation records no new global policy, ownership boundary or user preference. SPEC/spine intentionally remain unchanged because approval is withheld and substantive decisions belong to a fresh author. Only this receipt is committed; external bounded result is `/tmp/app-security-readiness-validation-result.json`. Normal commit hooks and whitespace verification apply; product wrappers are not claimed executed for this planning-only change.
- Telemetry: executor codex; frozen primary-high requested/resolved model `gpt-6.1-sol`, desired/configured effort high per registered dispatch; actual observed effort/tokens/cache/turn totals/wall time unavailable (`null`). No hidden runtime/model attestation or delegated work.

**Next action:** coordinator registers a fresh bounded author to resolve RV-1/RV-2 and refresh the two planning documents, then obtains independent same-source readiness validation. Keep R1 active and all five units outstanding; do not begin durability/concurrency ATDD or product code from this unapproved revision.
