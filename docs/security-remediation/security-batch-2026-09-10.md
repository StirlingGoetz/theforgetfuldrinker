# Project 015 security batch — 2026-09-10

## Decision

Patch the six actionable dependency findings reported by Project 016 while preserving the two existing `image-size@1.2.1` OpenVEX suppressions and their exact patch/lock binding.

## Remediation

- Pin the isolated devcontainer T3 graph from `hono@4.13.3` to `hono@4.13.5`. This fixes GHSA-crvj-82cr-hjcx, GHSA-g6gw-c38x-mqfc, and GHSA-gqvv-2mrq-wpjv without changing T3 itself.
- Override root 3.x and 4.x `js-yaml` consumers to `3.15.2` and `4.3.2`. This fixes GHSA-2883-xcg3-v3hh.
- Override BMAD's `csv-parse` 6.x request to `7.0.2`. This fixes GHSA-8cw4-87c7-c6xx while retaining `bmad-method@6.10.0` and its existing generated toolchain contract.
- All fixed releases were published more than 168 hours before candidate preparation. No release-age exclusion was added.

## Exact bindings

- Root `pnpm-lock.yaml` SHA-256: `20e64c61ffd49df59e5ad5bfd2d6ea1cd78a18008ddba186d16b9ab1b2a54768`.
- Devcontainer tool lock SHA-256: `cdd3852cf7742d2f552cae29580144e3b761955bf4df027b7c10b63eeb7eb8f4`.
- Reviewed devcontainer closure: 225 tuples; SHA-256 `283afd9e4ebf6548ced8b34e6bd2ac94fae29d0af6f209a8a65f8326b193e662`.
- The source OpenVEX lock binding and mobile lockfile ratchet move with the root lock digest.

## Verification

- Root `pnpm audit --audit-level=moderate`: only the two explicitly ignored `image-size` advisories remain.
- Devcontainer-tool `pnpm audit --audit-level=moderate`: no known vulnerabilities.
- Unit wrapper: 395 of 395 tests passed.
- T3 manager, T3 devcontainer, and devcontainer contract suites passed.
- An isolated devcontainer image build passed. Post-build probes confirmed T3 0.0.36, Codex CLI 0.153.4, Hono 4.13.5, and the image-stage read-only tool-tree assertion.
- Complete integration wrapper: passed, including the self-cleaning live GitHub CI behavior matrix and all supply-chain ratchets.
- Project 016 post-merge report is required before completion.
