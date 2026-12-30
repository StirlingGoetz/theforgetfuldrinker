---
ticket: story-codex-0167-beta-prerequisite
type: chore
status: done
title: Review the Codex 0.167.1 release for Project 015
created: '2026-11-17'
route: oneshot
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent">

## Intent

**Problem:** Project 015 preflight requires the reviewed image pin, while the live container already has Codex 0.167.1. The newest exact optional package reaches seven days at 2026-11-17T21:44:23.820Z.

**Approach:** Record the exact public release evidence in `.devcontainer/tools/codex-0.167.1-review.json` and hold admission while the seven-day policy and environment qualification remain open. Check the installed launcher and native executable against the reviewed Linux artifact without running the candidate. Preserve the live service, state, repository policy and unrelated work.

</frozen-after-approval>

## Implementation Notes from the initial HOLD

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

## Post-cutoff source preparation

- Rechecked all seven exact npm tuples and matched the official release, reviewed integrity, signatures and provenance after the cutoff. The launcher and both Linux archives matched their original compressed bytes. OSV and GitHub returned no matching package advisory records.
- The exact installed Linux x64 Codex 0.167.1 binary completed one read-only ephemeral Astra/xhigh checksum command and returned the expected digest. The source admission record binds the result to the existing launcher and native artifact hashes. The original release-age HOLD remains in the historical review.
- Updated the three pins, build-time byte checks and active documentation. Exact disposable image, integration, and independent review are required before landing. Live activation requires owner approval. Native BMAD execution requires separate route evidence from the actual product executor.

### Post-cutoff review disposition

- The independent BMAD and DevOps review found gaps in generated shim target binding, dependency metadata, canonical path and executable checks, admission digest binding, final image placement, version exit status, per-tuple observations and historical wording. Addressed all eight before freezing the candidate.
- The final Dockerfile check runs after store pruning and ownership setup in a networkless node-user login shell. The Dev Containers qualifier separately probes the resulting image read-only with no mounted state.
- The first exact image build could not read the verifier through a BuildKit bind mount. Replaced the mount with explicit copies of the verifier and compact public package evidence, using the same build-context approach as the T3 review.
- The qualifier checks out its disposable source under umask 077. Set explicit root-owned image modes so the final node-user verification can read the public inputs from that private checkout.
