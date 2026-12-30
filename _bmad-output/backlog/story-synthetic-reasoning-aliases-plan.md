---
ticket: story-synthetic-reasoning-aliases
type: chore
status: done
title: Synthetic reasoning tiers and aliases for project 015
created: '2026-11-12'
route: oneshot
review_loop_iteration: 0
context:
- AGENTS.md
- _bmad-output/planning-artifacts/implementation-loop.md
---

<frozen-after-approval reason="Owner requested the equivalent 010 change in a dedicated 015 worktree, with explicit approval before merge">

## Intent

Expose Synthetic's five requested concrete models and all five documented aliases, especially `infinite:small:vision`, through project 015's tracked native OpenCode catalog and model-specific reasoning choices. Use current provider metadata and the installed OpenCode 2 schema. Keep all existing agent assignments, prompts, permissions, hierarchy and the custom compaction plugin unchanged.

Prepare, verify, independently review and publish the change from its dedicated worktree. Ask the owner before merging. Until that approval, never edit the active main checkout, project-global configuration, T3/OpenCode services or active sessions. Do not enable auto-merge. Preserve all unrelated worktrees and edits.

</frozen-after-approval>

## Implementation Notes

- Base: `191b0769b965a7c0e8175d02cb0f391cdd51ca22`; branch `chore/synthetic-model-aliases-20261112`; worktree `/workspace/.worktrees/synthetic-model-aliases-20261112`. Main has another agent's ongoing work; its files are outside this task's ownership. Small reversible catalog/docs change qualifies for BMAD Build oneshot; merge and activation are explicitly gated by the owner.
- Change `.opencode/opencode.json` provider catalog only. Preserve `agents` and `experimental` semantically and preferably byte-for-byte. Root `opencode.json` is byte-frozen legacy compatibility. Global `/home/node/.config/opencode/opencode.jsonc` and its `local/compaction-fill` plugin remain untouched. No dependency, image, CLI or T3 update is needed.
- Fresh Synthetic `/openai/v1/models` metadata was read privately on 2026-11-12 using project 015's existing credential. All ten requested entries report output 65536. DeepSeek 1017 and its large:text/small:vision/infinite aliases support none/low/high/xhigh/max; Kimi3.1, GLM5.3, GLM5.3Flash and large:vision low/high/max; Qwen low/medium/xhigh; small:text none/low/medium/high. Context: 524288 except Qwen262144 and small:text196608. Small:text and GLM5.3 are text-only; other requested entries support images.
- Concrete IDs: `hf:deepseek-ai/DeepSeek-V4.1-Flash-1017`, `hf:moonshotai/Kimi-K3.1-Pro`, `hf:zai-org/GLM-5.3`, `hf:zai-org/GLM-5.3-Flash`, `hf:Qwen/Qwen3.8-27B`. Alias IDs: `syn:large:text`, `syn:small:text`, `syn:large:vision`, `syn:small:vision`, `infinite:small:vision`. Keep actual alias modelID on the wire; do not replace aliases with concrete backends.
- Use `@opencode/ai/providers/openai-compatible`, `https://api.synthetic.new/openai/v1`, accurate capabilities/modalities/limits/pricing and `capabilities.reasoning`; explicit unique `variants` arrays serialize `body.reasoning_effort`. Concrete defaults: DeepSeek high, Kimi3.1/GLM5.3 max, GLMFlash low, Qwen xhigh. Explicit variants must win over defaults. Alias defaults may stay upstream. All stream reasoning uses `reasoning_content`; DeepSeek/current DeepSeek aliases retain required reasoning replay fields; compatibility maxTokensField is max_tokens. Infinite explicitly streams and gets no short production idle timeout.
- Retain existing Kimi-K3 and GLM-4.7-Flash because live alias backends and project independent/fallback routes still require them. Disable inherited GPT-OSS only after confirming it is not a configured role/default. Preserve any existing custom variant IDs. Adding selectable aliases does not authorize changing any of the seven primary DeepSeek1017#high bindings or qualify story-level alias-to-concrete dispatch.
- Minimal DOX pass in root `AGENTS.md` and the relevant paragraph of `_bmad-output/planning-artifacts/implementation-loop.md`: distinguish selectable catalog aliases from unchanged explicit primary routes and separately required story binding. Do not rewrite unrelated contracts or add new global approval rules.
- Verify using existing capped wrappers. Run focused implementation-loop/catalog checks and applicable hygiene/language/secret gates; do not run broad device/app suites for catalog-only changes or use a broad cleanup script against other worktrees. No new test is needed merely to mirror this static configuration; meaningful native wire verification covers added behavior.
- Given the worktree is loaded in an isolated native server, all ten routes must resolve with unique correct variants, modalities, context/output and literal alias IDs; protected agent routes remain exact. Given a concrete default or explicit effort, the installed adapter must submit the expected body effort, stream=true and max_tokens65536. Test lower effort overriding max, reasoning replay and Infinite image transport. Keep all probe XDG/session/database/cache state task-owned and disposable, using dummy credentials for loopback capture. Parent handles small authenticated live Synthetic/native vision checks with the real credential only in memory, never logs or tracked files.
- No refresh or inference through the active T3/OpenCode server before approval. A private worktree-loaded server and same installed adapter provide premerge evidence; actual T3 catalog activation/verification follows approval. Use supported CLI/RPC authentication if needed later; never extract credentials from process environments.
- Existing D/E Restic health is OK with full015 snapshots today; the backup manifest includes forgetfuldrinker-opencode-config/data/t3-state and worktrees under the primary project. No extra volume/VHDX/staging backup. Task scratch is `/tmp/015-synthetic-20261112`; remove probes/logs/sessions after review. Keep the committed spec and pending worktree/branch/PR because they are the reviewable deliverable until the owner's merge decision.

- Implementation: expanded only `providers.synthetic.models` with the ten metadata-backed entries, literal alias IDs, explicit effort variants and concrete defaults; retained unversioned DeepSeek variants plus Kimi-K3/GLM-4.7-Flash routes and disabled unused inherited GPT-OSS. Prefix/suffix outside the native models object, all agent bindings/permissions/hierarchy and legacy root config are unchanged. DOX clarifies selectable aliases versus separately qualified story dispatch; the historical routing capability table remains dated 2026-11-03. Verification is recorded below; independent review and publication remain parent-owned.

- Existing-suite repair: the DeepSeek1017 and GLM5.3Flash negative drift cases assumed the frozen high variant was array index zero. The expanded selectable catalog makes that position unrelated to the routed variant. Both existing cases now select the high variant by ID before planting the unsupported medium effort; assertions and production preflight constants are unchanged.

- Verification: existing capped implementation-loop wrapper passes all 85 tests across seven required suites with zero skips. Disposable native OpenCode loopback verification passes 54 unique checks: ten-model compiled catalog, all 39 canonical effort selections, five concrete defaults, five retained variants, reasoning stream/replay, none override and Infinite image transport. The image arm was rerun after fixing its disposable PNG fixture; no product fix was needed. The existing secret/PII gate and diff whitespace checks pass. Native bytes outside the models object and root legacy bytes are unchanged; all seven explicit primary/high bindings remain exact. Every isolated runtime and native process was removed after its run; small probe receipts remain in task scratch only until parent review cleanup.

- Parent live evidence: nine of ten direct hosted-model smoke checks passed. Infinite image/low did not return before the 180.26-second bound; an isolated native Infinite image/none attempt encountered transport ECONNRESET and reached its 360-second overall bound (exit 124). Live Infinite image verification remains incomplete. Current provider metadata and the local native wire/image checks support retaining its catalog entry, but they do not establish a successful hosted Infinite response. No further live retries are planned before review. Independent review found no source defects, including the two existing-fixture corrections. Merge and active-service activation remain pending explicit owner approval.

## Review Triage Log

- Blind Hunter: no grounded source defects. Independent comparison confirmed literal metadata, unchanged agent/hierarchy/legacy configuration and retained variants. The numerical finding floor did not justify invented findings.
- Native wire coverage gap: resolved by the corrected disposable harness; all 54 unique checks passed. Catalog transformation, automatic title generation and PNG fixture issues were probe defects; production configuration did not change to accommodate them.
- Both existing high-effort drift fixtures: independently reviewed after the index-to-ID correction; their negative assertions remain meaningful and the final 85-test suite passed.
- Live Infinite execution gap: unresolved external transport observation, not a proven source defect. Both bounded failures remain recorded above. The review candidate is not merged or activated, and the owner must approve the next step with this limitation visible.
- DOX: root and loop documentation clarify the selectable catalog. The devcontainer instructions remain unchanged because no image, service, lifecycle or hierarchy contract changes.

## Approved merge closeout

- The owner explicitly approved merging and activating PR #736 on 2026-11-12 after reviewing the recorded Infinite transport limitation. This closeout revision incorporates the unrelated latest main change before the approved merge. No model configuration changed during closeout.
- Activate by fast-forwarding the primary checkout while retaining its unrelated edits, then use the supported T3 provider refresh without restarting either service. Retire only this task worktree and its local/remote branch after SHA ancestry proves the merge. Live Infinite inference remains unverified; catalog availability does not change that conclusion.
