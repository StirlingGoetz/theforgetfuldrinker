---
ticket: story-gh-797-source-security-hash
type: bugfix
status: done
title: Refresh the PR 797 source-security hash
created: '2026-12-11'
route: oneshot
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

Restore the exact current-source hash check blocked by PR 797. Update only the `AGENTS.md` pin in the current dependency receipt to the verified bytes of the immutable merge commit. Preserve the verifier and every other binding. Reuse the qualified build 25 evidence, leave the Pixel untouched and keep Play uploads and tester invitations held. Open and merge the build 25 gate PR after checks pass.

</frozen-after-approval>

## Implementation Notes

The stale-binding test refused with the original pin. The previous hash matched the exact bytes at `c7befef16ad54975c0627faa2d4563c304b97c8f`. The replacement matches the exact bytes at PR 797 merge `d70d6c65b865e69a9b5e6d5edd465bcbdf02569c` and the checkout. One of 24 current bindings changed. All 18 historical bindings remain intact. There are no intent gaps or local irreversible actions. The verifier and its comparison rules are unchanged.

The only receipt change is `sourceBindings["AGENTS.md"]` in `security/dependency-change-dependency-high-dec09.json`. The focused check was `node --test --test-name-pattern='current image-size obligations' scripts/tests/source-security-regression.test.cjs`. It reported `CURRENT-SOURCE-BINDING-DRIFT:AGENTS.md` with the prior pin and passed with the replacement. The complete source-security check passed 41 source tests and 24 Metro tests. Build 25 passed both local performance gates from the saved evidence. Both default release invocations still refused.

## Review Triage Log

- Low, corrected. The implementation record now identifies the receipt and the single field.
- Low, corrected. The implementation record now contains the exact focused command, expected stale refusal and passing result. The committed-head integration run is the separate merge requirement.
