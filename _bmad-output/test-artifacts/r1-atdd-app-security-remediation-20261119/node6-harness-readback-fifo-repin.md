# Node6 readback / FIFO harness repin

- Request `app-security-remediation-20261119`, run5, R1/8.101; root `01a1f341-df82-7f70-9c8a-141c6409341c`, story `01a1f342-84d2-7753-99a0-9d42b5bd7a70`, reason worker `01a1f344-9951-7740-824c-7576f9b4ec6e` (registered revision 72).
- Source: branch `codex/app-security-remediation-20261119`, HEAD `07d369283c6302af3056e280c2e662e45e9e424b` plus the five verified, immutable precommit overlay files. Requested route: codex / primary-medium / `gpt-6.1-sol` / medium; observed model/effort/usage are null. Historical run4 Node6 worker and high-effort binding remain historical, not this worker's identity or telemetry.
- Bounded reason-record adapter of the sole supplied `bmad-build` skill and committed `implementation-loop-task.md`; no renderer-generated artifacts, tests, approvals, delegation, reviews, lifecycle changes or commits in this task. Root owns subsequent progression.

## Reason and actual dispositions

Approved R1-AC4, spine AD-3, the R1 test brief and timestamp supplement AD-R1-TIME-1 require one put and one same-key acknowledgement read, timestamp last. Retained legacy ports obey that acknowledgement contract too. No production acknowledgement is removed; T-Q1–T-Q7 remain required. R3 record/flag/draft consistency remains prospective.

| Originally reported file | Current evidence and disposition |
|---|---|
| `queue.test.ts` | Three legacy doubles previously discarded puts and returned null. Existing diff retains actual key/value rows in Maps, including the process-writer flows. Gated harness records calls; TQ4 explicitly asserts reference put/get → configured put/get → timestamp put/get. Preserves committed-time, coalescing and single-writer assertions. |
| `restore-flow.test.ts` | C45-1 previously expected three jobs; actual was four (`4 !== 3`). Existing diff observes same-key timestamp get and asserts exact sentinel read → timestamp put → acknowledgement read → restore BEGIN ordering, each on FIFO. One sentinel snapshot remains required; this does not change restore behavior. |
| `wiring-consumers.test.ts` | Passes unchanged in retained six-file diagnostic and current full host overlay run; no repin. |
| `wiring-taxonomy-gate.test.ts` | Passes unchanged in those runs; no gate/census edit. Named negative-fixture diagnostics remain intentional evidence, not hidden failures. |
| `wiring-zod-promotion.test.ts` | Passes unchanged in those runs; no dependency or lock change. |
| `story-3-1-contract.atdd.test.ts` | Passes unchanged; diagnostic guard reports eight files / 53 child tests. No census repin or weakened contract. |

Thus six originally reported failed file wrappers required two harness corrections, not six source edits. Original diagnostics include `spawnSync bash EPERM`; later execution separates environmental failures from the nine queue bookkeeping failures (`failed`, `backup bookkeeping unconfirmed`, versus expected `committed`) and C45-1's job-count mismatch. `node6-primary-byte-comparison.json` proves unchanged wiring/story sources and listed relevant inputs against `30a8f2d06340352fd79fd1968ac0c25074468023`; it is byte comparison only, not an executed primary-baseline pass.

## Preserved provenance and verification boundary

- Run4 evidence under `/tmp/app-security-remediation-20261119/run4/`: `node6-host-task-verbatim.txt`, `node6-task-contract.json` and `node6-source-binding.json` retain original scope/identity; source-binding SHA256 `275aef29958f17a4fbea44ef1a5407287c4b94ce9365d0ef9147c10f39efba1b` matches the historical contract.
- Original `full-validation-failures-index.json` and `full-mobile-node-child.log` remain RED: 119/125 passed, six failed file wrappers. `node6-red-six-receipt.json` retains sandbox failure; `node6-red-six-escalation-receipt.json` retains 39/49 passed, ten failures. Later `node6-fixed-backup-receipt.json` records focused 23/23, five suites. Their original commands, manifests, logs, hashes and source bindings remain authoritative at their original scope.
- Earlier timestamp/matrix REDs remain unchanged: 1487/1749 passed with 262 failures; interrupted 1574/1840 with 266 failures, plus inherited timestamp and intermediate failures retained by `timestamp-readback-decision.md`. No later green relabels a RED receipt or changes the 1698 frozen IDs.
- `/tmp/app-security-remediation-20261119/run5-precommit/precommit-receipt.json`, SHA256 `4045786de70d230d6755252f590bbff9dce412406e83c84e32045fab8f5de233`, records host precommit overlay proof: render 1922/1922 across 17 suites; Node 801/801 across 141 suites; zero failed/skipped/pending work; compilation exit 0 and formatting exit 0 with three preexisting warnings.
- Root consumption receipt `/tmp/app-security-remediation-20261119/run5/host-evidence-consumption.json`, SHA256 `08d3fcf1044e2eb8d5e782a676311b0b2265f8b82d75e61f64ec18ee4102db77`, binds those exact bytes and logs. This leaf checked the receipt hash, all five overlay hashes and all five evidence-file hashes without executing tests.
- Immutable overlay: `queue.test.ts`, `restore-flow.test.ts`, `r1-matrix.test-helper.ts`, `r1-stale-temp.render.test.tsx` and `b07-harness-correction.md`; exact hashes remain in both receipts. Production bytes are unchanged by the overlay and this record. This additive Markdown record was not an input to the earlier execution.
- Host green is precommit overlay evidence only: no new committed-candidate qualification, independent review, automation pass, acceptance, native/provider durability or release claim. Root must reconcile exact committed bytes and obtain required subsequent evidence; this leaf does not advance that boundary.

## DOX and counters

Committed root `AGENTS.md` owns this artifact; no child applies. Leave it unchanged: its existing same-key acknowledgement/FIFO contract already explains these harness corrections; this record adds provenance, no durable behavior, ownership or workflow change. No Child DOX Index change. Waves 0, rulings 0, RV-1=1 and RV-2=1 remain unchanged. HEAD remains unchanged; only this reason record is added to candidate files by this leaf.
