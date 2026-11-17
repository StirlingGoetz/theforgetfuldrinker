---
title: 'Review the Codex 0.167.1 release for Project 015'
type: 'chore'
created: '2026-11-17'
status: 'done'
route: 'oneshot'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent">

## Intent

**Problem:** Project 015 preflight requires the reviewed image pin, while the live container already has Codex 0.167.1. The newest exact optional package reaches seven days at 2026-11-17T21:44:23.820Z.

**Approach:** Record the exact public release evidence in `.devcontainer/tools/codex-0.167.1-review.json` and hold admission while the seven-day policy and environment qualification remain open. Check the installed launcher and native executable against the reviewed Linux artifact without running the candidate. Preserve the live service, state, repository policy and unrelated work.

</frozen-after-approval>

## Implementation Notes

- Verified signatures and provenance for seven exact npm tuples. Checked streamed archive integrity for the launcher and both Linux platforms, and matched the live container's shell-selected launcher and binary to the reviewed bytes. The finished evidence stays on HOLD.
- After the cutoff, recheck every tuple and retain HOLD if any identity, integrity, or provenance binding changes or cannot be verified. Source admission precedes the pin update. Image qualification precedes integration and merge. Live rebuild has a separate owner-approval requirement, and product work requires native route requalification.
- Keep this review on the draft branch. The review JSON alone is a devcontainer-sensitive change. Qualify the final pinned commit in a disposable image and compare its installed launcher and platform executable with the reviewed hashes. The earlier Astra/xhigh comparison applies to 0.164.0.

## Review Triage Log

- Clarified the ordering of source admission, candidate qualification, live approval and product readiness.
- Recorded that the review-only draft also triggers the devcontainer qualification gate.
- Added the selected shim, resolved files and separately observed hashes to the installed binding.
- Required byte identity checks in the future disposable image.
- Made the cutoff recheck and failure conditions explicit.
- Recorded the version limit on the historical Astra/xhigh result.
