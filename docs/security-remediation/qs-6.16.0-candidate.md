# qs 6.16.0 isolated candidate

The candidate replaces only qs 6.15.3 in the isolated T3 graph. T3 stays 0.0.36 and the graph retains 225 identities. The application graph and all five Project016 reviewed VEX blobs are byte-identical to main 931909ff1fc2b9ea75febc1ce14426b8ca1fa20e.

- Lock SHA256: `e1fea47f8bf428132e36ca28602e67717bf5beca4beab4b7ebc463f5f5aff3b6`.
- Sorted tuple SHA256: `cd51f8f81a48609846adad92591b36a7d9e17291dd163c1ac9f1ee2adfa72e2a`.
- pnpm 11.15.0 regenerated the lock with `install --lockfile-only --ignore-scripts`; the seven-day policy passed for all 225 entries. qs became normally eligible September 5, 2026 at 23:50:15.803 UTC. No exception was added.
- Exact tarball integrity was verified. Project016 shared evidence cryptographically verifies the npm registry signature; no publisher provenance attestation was advertised.

## Verification

Four old/new tests in `scripts/tests/qs-tooling-regression.test.cjs` reproduce both advisory defects against 6.15.3, prove fixes against 6.16.0, and preserve ordinary parse/stringify/Buffer behavior. Issue617 allowDots corruption reproduces identically in both versions; default parsing preserves the dotted bracket key. No claim is made that every runtime consumer is unaffected.

Run through the existing capped wrapper with `QS_BASELINE_PATH` and `QS_CANDIDATE_PATH` pointing to integrity-verified package directories, then `source scripts/dev/lib-filter.sh; run_capped qs-old-new -- node --test scripts/tests/qs-tooling-regression.test.cjs`. The recorded disposable run used old installed dependencies and new verified source, with no network or lifecycle scripts.

Targeted capped T3 and devcontainer contract tests passed, including manager and negative policy tests. All 12 integration gates passed in a networkless disposable container running as the WSL filesystem owner. The integration wrapper then stopped at the assigned Android emulator connectivity prerequisite. Full integration is outstanding; remote scratch-PR arms are outside candidate preparation authorization. Earlier Git provenance failures were caused by a mismatched disposable UID; matching UID 1001 passed both baseline and candidate checks.

## Rebuild audit and native authority

Only tool manifest, tool lock, workspace override, digest expectation, regression test and review documentation change. Dockerfile, lifecycle commands, mounts, publication, paths, file modes and ownership logic stay unchanged. JSON parsing, shell syntax, localized diff and build-context resolution were checked by the existing contracts. The tool verifier binds the exact new digest and all 225 identities before installation.

Existing `.devcontainer/AGENTS.md`, `docs/agent-instructions/security.md` and manifest policy authorize only `msgpackr-extract@3.0.4` and `node-pty@1.1.0` native rebuilds after frozen scriptless installation. Those tuples, integrities and allowlists remain identical. The isolated image build uses this existing authorization; no new lifecycle authorization is created. Live containers and state volumes remain untouched.

Local preparation evidence: `/home/stirling/coding/016/runtime/step4e-015-candidate/`. Publication, merge and live rebuild require the later landing gate. Runtime remediation is not claimed until the owner rebuilds and verifies installed tools.

## Isolated image result

The full Dockerfile build succeeded as `project015-qs:6.16.0-candidate`, immutable image `sha256:73f4095b0eec4c4471f18447dd99cbe737cd6cca1ce9aab0370cac3447f4c305`. Networkless, read-only probes passed the exact lock verifier, qs 6.16.0, T3 0.0.36, Codex CLI 0.153.4, root ownership and non-writable tooling closure, msgpackr round-trip and node-pty spawn. Credential/T3/Codex directories were empty, and image history passed the gitleaks secret scan. No runtime credential volume was mounted. The initial login-shell probe omitted T3 from PATH; the successful probe used the explicit lifecycle tool path, without changing product code. The live devcontainer has not been rebuilt.
