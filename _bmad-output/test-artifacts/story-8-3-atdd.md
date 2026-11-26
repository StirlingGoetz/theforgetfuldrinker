# Story 8.3 — executed static configuration ATDD freeze

Worker `01a21713-8530-71d2-a4e8-a9a82cd06084`, rev306; request `private-google-play-beta-20261117`. Codex primary-high, requested/configured `gpt-6.1-sol/high`; observed model/effort and usage null.
Source B/C: `92e4fd37bae7606cbdbd653889f8ecfacc2406b6`; Node `v24.18.0`; official EAS schema/resolver 27.10.0 (exact hashes in private receipt).

- Executed expected RED: 13 checks, 6 passed, 7 failed, 0 skipped; exit 1. Named failures: baseline/candidate identity owner, explicit beta profile, positive integer versionCode; pair fails missing versionCode.
- Executed controls: 43 checks, 43 passed, 0 failed/skipped; exit 0. Synthetic static versions 1/2, official schema/default distinction and isolated rejection mutations; no actual allocation or remote uniqueness claim.
- Scope: static app/EAS JSON, explicit/effective store/nondev/app-bundle/local versions, exact identity, internal profiles, native launch/SQLCipher/SecureStore preservation and B/C ordering. No product/config/dependency changes. Binary/signing, HOST handoff/provenance, remote uniqueness and full ACs remain pending.
- In-memory fixtures released; owned scratch absent after green/red. Private checker/log archive intentionally retained. DOX: root/index unchanged because this evidence applies existing contracts without changing behavior or ownership.

Executed source command:
```bash
bash /tmp/story83-atdd/run.sh source --repo /workspace/.worktrees/agent-8-3-store-build-20261126 --baseline-revision 92e4fd37bae7606cbdbd653889f8ecfacc2406b6 --candidate-revision 92e4fd37bae7606cbdbd653889f8ecfacc2406b6
bash /tmp/story83-atdd/run.sh controls
```

Author rerun: use the same source command with reviewed lower B and higher C commit SHAs replacing the two revision arguments. Source input hashes below bind original RED; unchanged app/EAS bytes permit evidence reuse across this receipt-only commit. HOST must confirm actual version-code uniqueness before build.

Private archive: `/tmp/story83-atdd/freeze.json`; source/config/schema hashes, commands, counters and original provenance retained there. SHA-256:

| File | SHA-256 |
|---|---|
| `/tmp/story83-atdd/checker.mjs` | `01747972ac9472452c83a81898d000f5eb41a32d75f950768451753b15a80825` |
| `/tmp/story83-atdd/source.test.mjs` | `30ecbffa10464efca24a8f1ffeddf6a74936cfe8a93463ae580e2704310295c8` |
| `/tmp/story83-atdd/controls.test.mjs` | `18a87b9fea42fea6215ff34666efd3e8524743924d492fa331e40ab5a45c739a` |
| `/tmp/story83-atdd/run.sh` | `cd407d920c4b33f1093b4261a414b6b493943d38e9e4323942959867a45aefd0` |
| `/tmp/story83-atdd/source-frozen.log` | `5ab429477c52f5f26d3a79d8da824c706ba5816188d5181d3d7efe44a1c5448f` |
| `/tmp/story83-atdd/controls-frozen.log` | `807ac9e5785319921542a4b17e93092175c2d5df2628353c48cc1ea7d62dc5b7` |
| `/tmp/story83-atdd/freeze.json` | `4a38b8f62b56c13d9ddb66dfdaf465f13ebf4f66e511553b3689e9fd8c2ed968` |
| `apps/mobile/app.json` | `f7270d4427bea7d4c059f6d2cbb2197f9980f05f0d2bd752185e4cf626fa3ae2` |
| `apps/mobile/eas.json` | `a09cc5f8569d76eecd76e39343dcd022b574cf5210a613290cf1b8299afaa594` |
