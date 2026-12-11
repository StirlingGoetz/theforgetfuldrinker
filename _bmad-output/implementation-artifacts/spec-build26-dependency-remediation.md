---
title: 'Qualify the security maintenance candidate for the private beta'
type: 'chore'
created: '2026-12-11'
status: 'in-progress'
baseline_commit: '1d3ea26d31a2b98dc5af74c0c547b188fac62057'
route: 'dispatch'
review_loop_iteration: 0
context: ['{project-root}/docs/agent-instructions/security.md']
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

- [ ] `.gitleaks.toml` — document the sample identifier finding privately against Git history. Verify the existing credential checks without printing matches.
- [ ] `pnpm-workspace.yaml`, `patches/`, `pnpm-lock.yaml` — rebase the CommonJS compatibility patch onto decode-uri-component 0.5.1. Target Terser 5.51.3, Zod 4.6.6 for Expo CLI, glob 14.0.6 and minimatch 11.0.10 for affected callers. Preserve unrelated versions. Test test-exclude 8 and narrowly adapt incompatible Jest imports if required. Validate registry identity, integrity, provenance and seven-day minimum age before installation.
- [ ] `apps/mobile/with-android-dependency-constraints.js` and `apps/mobile/app.json` — add idempotent prebuild constraints for Gson 2.11.0 and Commons IO 2.16.1. Verify Android minimum API support, native graph, file handling and compiled output.
- [ ] `security/dependency-change-build26.json`, `security/project015.openvex.json`, `scripts/tests/`, `apps/mobile/src/navigation/wiring-*.test.ts` and `apps/mobile/app/settings-matrices-part17.render.test.tsx` — bind exact deltas, retain full digest checks, update owning instructions and add caller and edge regressions. Regenerate `apps/mobile/THIRD_PARTY_NOTICES.md` and its in-app module.
- [ ] `apps/mobile/app.json` — verify code availability and reserve 26 privately. Use a clean committed source archive with version-only overlay. Build release AAB and derive APK with the original upload identity. Verify signatures, release flags, identifiers, bundle content, notices and private hashes.
- [ ] `scripts/dev/` and private candidate evidence — exercise offline launch, navigation, update from 25, backup, restore and deletion on an isolated emulator. Compare changed surfaces to approved assets. Repeat the hosted Dependabot check and locally match fresh advisory data against both lockfiles and the signed Android inventory.

**Acceptance Criteria**

- Given the prior findings, when rescanned, then every advisory has a verified fix or an explicit unresolved result. Distinguish GitHub default-branch state from local candidate results.
- Given the signed candidate, when the update and functional checks finish, then stored data survives, notices match and all evidence identifies its source build.
- Given changed payloads, when evaluating release readiness, then any missing representative ARM evidence or outstanding review keeps full qualification open.

## Implementation Notes

## Spec Change Log

## Review Triage Log

## Verification

- `scripts/dev/test-unit.sh`, `scripts/dev/test-unit.sh --render --filter=mobile` and `scripts/dev/test-integration.sh` must show positive counts and no failures. Run focused security and compatibility checks via the capped wrapper first.
- Verify releaseRuntimeClasspath, bundletool validation, signing certificate continuity, R8 mapping, emulator evidence and independent BMAD review. Keep build outputs private and clean only task-owned intermediates.
