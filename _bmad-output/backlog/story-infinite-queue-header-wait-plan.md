---
ticket: story-infinite-queue-header-wait
type: bugfix
status: done
title: Let Synthetic Infinite wait for response headers in project 015
created: '2026-11-19'
route: oneshot
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="Owner requested the verified project 010 behavior for project 015">

## Intent

Allow a queued `synthetic/infinite:small:vision` request to outlive the former ten-minute response-header limit. Keep cancellation, explicit whole-request budgets, stream deadlines, native provider errors and all five project 015 reasoning variants. Qualify the change from the dedicated worktree while existing T3 and OpenCode sessions continue running. Obtain owner approval before merging.

</frozen-after-approval>

## Implementation Notes

- The reviewed GalleryApp project 010 PR 738 is the reference. The two projects share the prior transport and isolated SDK baseline. Project 015 owns its separate native catalog, verification wrapper and effort variants.

- The runtime factory is byte-identical to the 010 reference, SHA-256 `447cd5c83a10babc51b461ead75d9f349ac1564706c8ddbd9507b6012b9faf7c`. All 70 non-root resolved lock entries match the base. The only dependency declaration change promotes the already-pinned Effect 4.0.1 to a direct import. The frozen install verified the seven-day age and integrity of 68 unique registry tuples, with zero scoped npm audit findings.
- Project 015's tracked native config retains the exact alias, image input and all five explicit reasoning variants. Its active server on the main checkout reported the existing package and variants. The isolated candidate returned exactly `OK` on live Synthetic/High in 16.806 seconds with no error event.
- In project 010 a successful setup had published its pointer after OpenCode cached a missing file. The installed version watches the owning native config. A timestamp-only notification after publication restores the package in the same server. The installer retains its existing validation, publication and lock boundaries and triggers this notification on each successful checkout install.
- In a disposable 015 checkout, an OpenCode 2.1.3 server first reported an empty Infinite package. After normal verified installation it reported the exact checkout URL with the same PID and start time, within 0.263 seconds of setup exit. Config bytes stayed identical. The server then returned exactly `OK` on one loopback `/v1/chat/completions` request with the Infinite selector, streaming and High reasoning. No active session was restarted.

- In a separate real-time qualification with installed OpenCode 2.1.3, the loopback server withheld all response headers for 610.000 seconds after receiving the only HTTP request. The worktree CLI decoded exactly `OK` and exited 0 after 612.161 seconds, with `stream: true`, `reasoning_effort: high`, the exact Infinite selector and no error event.
- Final verification passed the 77 adapter and project-variant tests and 40 native configuration, catalog and readiness tests. The helper SHA-256 was `a0ba92c8ac7881da3bcfbc1e77ecf5f65a8a8279fc5e8bb33e3ead738d124e67`. An unprepared checkout still needs installation. A server that imported an older version of the factory at the same URL needs a fresh process to use changed module code.

## Review Triage Log

- The review identified that a directory-symlink fixture could also fail because of its hard-link count. The revised fixture uses a single-link target. The standalone fixture places a sentinel at the actual unowned path. Independent rereview confirmed both cases.
- Clarified that middleware opening its own connection owns that connection. The adapter bounds native error-text reads. Project 015's configured compaction plugin does not open such a connection.
- Independent review found no remaining issues for project 015's configured path. The project main checkout and active T3/OpenCode sessions were preserved. Merge and main-checkout preparation await owner approval.
