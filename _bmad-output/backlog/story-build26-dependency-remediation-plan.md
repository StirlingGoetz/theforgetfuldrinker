---
ticket: story-build26-dependency-remediation
type: chore
status: done
baseline_revision: 1d3ea26d31a2b98dc5af74c0c547b188fac62057
title: Qualify the security maintenance candidate for the private beta
created: '2026-12-11'
route: dispatch
review_loop_iteration: 0
context:
- '{project-root}/docs/agent-instructions/security.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem** — The signed Android candidate includes an affected URI decoder. Repository and bundle scans also flag build tools and native libraries. A separate credential warning needs a documented ruling.

**Approach** — Resolve the dependency findings at their callers, verify compatibility, and assess signed build 26 with fresh scans and evidence tied to the actual artifact.

## Boundaries & Constraints

**Always** — Preserve build 25 and use its evidence only where the inputs still match. Use direct BMAD, local signing, private evidence and an isolated disposable emulator with fictional records. Preserve the approved copy and screenshots with original provenance.

**Never** — Access the owner's Pixel, upload to Play, invite testers, change the audience, rotate credentials, rewrite history, dismiss alerts, suppress findings or relax release checks. Keep secret values and private evidence out of Git.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Link opening | Normal, escaped or malformed query | Fixed decoder, existing navigation behavior | Reject regression |
| File operations | Valid backup or interrupted selection | Correct restore or unchanged records on cancel | Hold candidate on loss |
| Different release bytes | Prior measurements or images | Retain original attribution and identify gaps | Never infer a new pass |

</frozen-after-approval>

## Code Map

- `AGENTS.md` and `security/dependency-change-dependency-high-dec09.json` govern current graph proof. Keep historical receipts immutable. Check changes against main `cb663161a8aa6235f7458dab3abe4cfa4d94cd9b`. Isolate application changes from pending listing work.
- `pnpm-workspace.yaml`, `patches/` and `pnpm-lock.yaml` control exact resolution. Router uses query-string. Expo CLI owns the old Zod. Metro uses Terser. Jest and coverage tools rely on legacy glob APIs.
- `apps/mobile/app.json` governs Expo prebuild. Use the existing local beta signing procedure. `scripts/gates/lib/build25-arm-evidence.mjs` accepts only the earlier candidate.

## Tasks & Acceptance

**Execution**

- [x] `.gitleaks.toml` — document the sample identifier finding privately against Git history. Verify the existing credential checks without printing matches.
- [x] `pnpm-workspace.yaml`, `patches/`, `pnpm-lock.yaml` — rebase the CommonJS compatibility patch onto decode-uri-component 0.5.1. Target Terser 5.51.3, Zod 4.6.6 for Expo CLI, glob 14.0.6 and minimatch 11.0.10 for affected callers. Preserve unrelated versions. Test test-exclude 8 and narrowly adapt incompatible Jest imports if required. Validate registry identity, integrity, provenance and seven-day minimum age before installation.
- [x] `apps/mobile/with-android-dependency-constraints.js` and `apps/mobile/app.json` — add idempotent prebuild constraints for Gson 2.11.0 and Commons IO 2.16.1. Verify Android minimum API support, native graph, file handling and compiled output.
- [x] `security/dependency-change-build26.json`, `security/project015.openvex.json`, `scripts/tests/`, `apps/mobile/src/navigation/wiring-*.test.ts` and `apps/mobile/app/settings-matrices-part17.render.test.tsx` — bind exact deltas, retain full digest checks, update owning instructions and add caller and edge regressions. Regenerate `apps/mobile/THIRD_PARTY_NOTICES.md` and its in-app module.
- [x] `apps/mobile/app.json` — verify code availability and reserve 26 privately. Use a clean committed source archive with version-only overlay. Build release AAB and derive APK with the original upload identity. Verify signatures, release flags, identifiers, bundle content, notices and private hashes.
- [x] `scripts/dev/` and private candidate evidence — exercise offline launch, navigation, update from 25, backup, restore and deletion on an isolated emulator. Compare changed surfaces to approved assets. Repeat the hosted Dependabot check and locally match fresh advisory data against both lockfiles and the signed Android inventory.

**Acceptance Criteria**

- Given the prior findings, when rescanned, then every advisory has a verified fix or an explicit unresolved result. Distinguish GitHub default-branch state from local candidate results.
- Given the signed candidate, when the update and functional checks finish, then stored data survives, notices match and all evidence identifies its source build.
- Given changed payloads, when evaluating release readiness, then any missing representative ARM evidence or outstanding review keeps full qualification open.

## Implementation Notes

- Signed source `b77cc329c2894b265897317ffb9c0a039e6d9723` is a separate change on top of the approved listing drafts. The private signing workspace overlaid version code 26 on the archived source. A reviewer checked the optimized input before signing. Bundletool validation, R8 mapping, resource shrinking, target API 36, the upload certificate and matching embedded text were verified. The universal APK derives from this AAB.
- The credential finding matches a documentation example in a historical scanner rule. No credential operation, dismissal or exception was necessary. Both the historical rules and the existing checks remain in place.
- The December 11 local OSV comparison covered 1,239 distinct package versions, including 191 Maven components from the AAB. All eleven prior findings were reconciled to fixed versions. No active matches were found within the scan's scope. GitHub still reports one high and five moderate alerts on the default branch. Recheck after the fixes reach that branch.
- The normal, escaped and malformed link cases passed the Router regression and the API 34 navigation check. On an offline API 34 guest, an in-place upgrade preserved the record, automatic backup and folder grant. Cancel left the backup unchanged. Deleting one record, restoring two and restarting preserved the full saved entry array. On the API 24 guest, offline save, backup, file selection, restore and cold restart retained the original entry. The restore messages use the plural for a single entry.
- The private Android attribution supplement has 22 verified materials including the Commons IO license and notice. All six approved image hashes still match the original build 25 record. The feature screens have no source edits. The changed executable and Catalog digests preclude inheriting the earlier ARM measurements. Retain original image provenance and check the selected build before submission.
- Local verification only. Hold full qualification for representative ARM startup and scrolling for this payload. Reconfirm version availability before any submission. Play upload and invitations remain on hold.

## Spec Change Log

## Review Triage Log

| Finding | Verdict and disposition | Evidence |
|---|---|---|
| Blind 01 • Version overlay | false, reject | The source guard runs against tracked code 24. The signed archive has its own original and materialized configuration hashes. The independent comparison checked the version-only change, and a second prebuild reproduced the exact release Gradle digest. |
| Blind 02 • CRLF | low, reject | The block comparison is newline-sensitive. Generated Gradle files are absent from Git and the clean Linux prebuild emits LF. Preserving manually converted native files would require a second conversion policy. |
| Blind 03 • Commented block | low, reject | The substring check can match a commented block. The clean prebuild has no prior native project, and the actual application contributed two active constraints. A Groovy comment parser for hand-edited output is unwarranted. |
| Blind 04 • Unmarked declarations | low, reject | An unrelated unmarked block could coexist in custom Gradle input. No such block is generated here. Detecting arbitrary Groovy declarations would add parsing to a generated-only path. |
| Blind 05 • Real prebuild | medium, patch | The callback fixture alone cannot prove registration. Replayed Expo prebuild from the exact archived source and pinned configuration, compared the release Gradle digest and tested the real resolved edges separately from the callback. |
| Blind 06 • Receipt coordinates | medium, patch | The earlier test did not read the native pins. The exact constraint-only expected delta now reads both entries and compares them to fixed coordinates. The native capture confirms both selections. |
| Blind 07 • Windows Jest globs | low, reject | Both callers resolve native paths, so backslashes could change glob interpretation in native Windows Jest. Project Jest runs inside the Linux container. Additional Windows path options across third-party imports would serve an unused route. |
| Blind 08 • Jest normalization | low, patch | The glob-only probe bypassed project normalization. Each installed Jest configuration now expands two real fixture projects through its normalizer. |
| Blind 09 • Babel instrumentation | medium, patch | A filter result cannot prove emitted counters. Real Babel Jest transforms and executes an in-project and an out-of-project TSX fixture, checking the actual coverage objects. |
| Blind 10 • Peer context loss | medium, patch | A nonempty set could omit a peer. The exact two locked and installed Jest configurations are now compared with their resolved Node type versions. |
| Blind 11 • Admission drift | medium, patch | A digest-shaped field or positive count alone could change. The test now pins the originally verified package metadata as a whole and distinguishes offline drift detection from the original registry verification. |
| Blind 12 • Applied patch omissions | medium, patch | A nonempty subset could omit code. Each applied file list is now compared with patch targets and a missing decoder file fails the negative control. |
| Blind 13 • Source omissions | medium, patch | Nonempty receipt bindings did not enforce coverage. The independent 38-file list includes the suite wrapper and a negative control removes that binding. |
| Blind 14 • Historical qualification | low, defer | The historical qualification still references 1,007 entries next to newer lock metadata. This predates this change and the provenance test pins the original object. The build 26 receipt records 987 packages separately. |
| Blind 15 • Dated license totals | false, reject | The review explicitly dates its inventory to December 6 and 10. The December 11 notice and receipt identify 641 names and 710 identities for this candidate. Historical totals do not describe the new graph. |
| Edge 01 • Coverage path | low, reject | The coverage reporter resolves platform separators. The supported container produces forward slashes and the reporter threshold fixture executes there. A native Windows branch would add behavior to the import patch for a different host. |
| Edge 02 • Sibling paths | low, reject | The helper resolves before globbing. Backslashes could affect a native Windows suggestion, but the supported Linux route returns the sibling in its real helper test. Special-casing another platform adds an unneeded branch. |
| Edge 03 • Projects paths | low, reject | Jest expands root tokens before globbing. Both installed configurations now expand the fixture paths on the supported Linux runner. A Windows-only code path would require another vendor patch. |
| Edge 04 • CRLF | low, reject | Converting generated Gradle text to CRLF could fail a second run. The archived project starts without Android output and the real prebuild reproduced the LF digest. No conversion fallback was introduced. |
| Edge 05 • Inactive block | low, reject | A hand-commented marker could survive exact substring matching. The clean generated graph contains two live app constraints. Supporting hand-edited Groovy would require extra parsing. |
| Edge 06 • Partial patch record | medium, patch | The decoder has two applied files. The independent target check and omission case now fail a one-file record. |
| Edge 07 • Partial source record | medium, patch | The old source test trusted the receipt to declare its own coverage. The new required set includes both the plugin and the generated notice module. |
| Verification 01 • Expo parser | medium, patch | The core parser test alone missed the installed linking fork. A new fork test checks the destination, path parameter, ordinary, escaped, malformed and repeated keys. The signed guest navigation check remains separate. |
| Verification 02 • Native edge types | medium, patch | The exact generated delta rejects direct declarations and removal of the wrapper. The release graph capture found one constraint and zero direct edges from the app for each coordinate, plus the expected Expo requesters. |
| Verification 03 • Actual Jest coverage | medium, patch | The previous fixtures could miss a project-wide coverage loss. The Babel Jest probe executes both TSX fixtures and checks in-scope counters and out-of-scope exclusion. |
| Verification 04 • Decoder evidence | medium, patch | The previous digest loop accepted any listed file. All declared applied-file keys now match actual patch targets before byte comparisons. |

## Verification

- `scripts/dev/test-unit.sh`, `scripts/dev/test-unit.sh --render --filter=mobile` and `scripts/dev/test-integration.sh` must show positive counts and no failures. Run focused security and compatibility checks via the capped wrapper first.
- Verify releaseRuntimeClasspath, bundletool validation, signing certificate continuity, R8 mapping, emulator evidence and independent BMAD review. Keep build outputs private and clean only task-owned intermediates.

- The signed source passed 97 focused dependency checks, 1,246 unit tests, 5,297 render tests across 120 suites and 87 integration scripts. Counts overlap in focused and full runs. The unfiltered render rerun used the original timeout after an isolated backup case passed. Jest reported forcing a worker to exit at teardown. No render workers remained. The cause is unconfirmed.
- After review, 102 dependency checks, 1,246 unit tests and all 87 integration scripts passed. Turbo reused the 120-suite, 5,297-test render result. The application, lockfiles, patch set, package sources and signing inputs were unchanged. All 38 source bindings matched. On the release runtime classpath, both version pins belong to the app solely as constraints.
