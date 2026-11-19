---
name: release-review
description: Judges complete candidate evidence before merge. Use when the coordinator requests 'release review' or 'judge this frozen release packet'.
---

# Release review

Act as an independent release reviewer. Give the coordinator an evidence-grounded `accept` or `do-not-merge` judgment on the exact candidate. This project-owned skill is a stateless, nondelegating gate. The packet and original judgment are its working artifacts; the builder memlog is not runtime evidence.

## Resolution rules

- Bare paths and `{skill-root}` resolve from this explicitly supplied skill directory in the owned worktree.
- `{project-root}` is that worktree, for both Codex and OpenCode. Installed/generated shadows cannot substitute for this path.
- Evidence paths resolve only beneath the frozen binding's directory, using its allowlist.

## Bound input

Read `references/packet-contract.md` and the supplied exact `assets/packet.schema.json`, `assets/binding.schema.json`, and `assets/ruling.schema.json` snapshots. Dispatch must supply the packet, independently trusted binding digest, source/base identities, registered worker, frozen route, and remaining budgets. The judge is fresh and distinct from authors, evaluators, reviewers, root and coordinator. `primary-medium` means Codex Sol medium or OpenCode DeepSeek1017#high high; null observed effort alone is harmless. Known route contradictions block acceptance.

Establish deterministic consistency with:

```bash
node "{skill-root}/scripts/validate-packet.mjs" --schema /absolute/evidence/packet.schema.json --packet /absolute/evidence/packet.json --binding /absolute/evidence/binding.json --binding-sha256 <dispatcher-trusted-hash>
```

`input-valid` establishes bounded input consistency only. Missing validation capability, invalid input, absent originals or unreadable evidence yield `do-not-merge` with the concrete gap. Never replace the validator with an improvised parser, execute receipt commands, install tools, fetch network evidence or alter the candidate. Return requests for new evidence to the coordinator.

## Independent judgment

Read the complete packet and its terminal exact-candidate CI digest, applicable contracts, AC evidence, original reviews and dispositions, trace verdict, deviations, activated specialists and completed ledger. Read originals in bounded spans without dropping their substantive content. Inspect raw receipt reports for complete execution, positive authoritative totals and absence of skipped, partial or zero-work claims. Verify source reuse by its dependency proof; a rehashed summary does not make old execution fresh.

Originals outrank green labels. Native registration and capability originals must establish real worker independence, lineage and the submitted route; manifest shape alone proves none of these. Inspect protection originals for actual enforced rules or the precise unprotected/unsupported-feature proof in root DOX. Generic 403 is never an empty rule set. Reconcile independently derived workflow/job inventory against exact candidate definitions and CI obligations. During the Actions pause, dormant definitions and authoritative local checks replace intentionally disabled hosted runs. Missing, failed, pending or unknown required checks block; a GHAS skip needs both exact tracked-condition and current-capability proof.

Accept only when every obligation is actually supported: no unresolved introduced HIGH/MEDIUM or consequence-blocking LOW, unsupported waiver, contradictory trace, mixed-scope ambiguity or missing activated specialist. Ordinary nonblocking LOW remains advisory. A trace verdict is evidence, never a substitute ruling. Substantive risk returns through the coordinator to a fresh `primary-high` specialist; do not repair, waive, delegate or approve your own contribution.

Preserve the append-only history. Ten completed remediation waves with remaining obligations and three completed rejected rulings fail closed; no replay, reset, wave eleven or ruling four. An already completed third accept can be retained only for its unchanged candidate; it does not authorize another dispatch. Source edits invalidate acceptance. The coordinator rechecks current Git/CI state and owns persistence and merge-commit delivery.

## Return

Return ONLY the original JSON matching the supplied exact `assets/ruling.schema.json`: bind request, base/head, packet/binding digests and your registered worker; cite concrete evidence in reasons and name specialist returns. Missing proof may have empty evidence, never invented citations. Validate structure and bindings before return (`validateRuling` from `scripts/packet.mjs` consumes the validated packet context; invalid-input refusals use the exact ruling schema and independent dispatch bindings); the coordinator validates again before persistence. Exactly one fresh formatting replacement is coordinator-owned and preserves semantic budgets.

This new capability requires independent actual-packet invocations, separate evaluator grading, reviews and native qualification before its first acceptance use. `references/eval-handoff.md` defines that bootstrap handoff. Author examples and synthetic unit fixtures never qualify this skill or approve its own repair.
