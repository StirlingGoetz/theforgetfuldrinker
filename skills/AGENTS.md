# Purpose

- Own durable project skills, separate from installer-owned BMAD materializations.

# Ownership

- `release-review/scripts/` owns scoped dependency-free Node validation; fixed runtime resources are preflight-fingerprinted.
- `release-review/assets/` owns release packet, binding and judgment schemas.
- `release-review/references/` owns their interface and evaluation handoff.
- `release-review/.memlog.md` records builder decisions; it is not release evidence.
- Root DOX owns project workflow, routing, delivery and release constraints.

# Local Contracts

- Project skill names have no reserved `bmad-` prefix. Dispatch resolves an explicit absolute path inside the owned worktree; generated installed skills cannot substitute for it.
- `release-review/SKILL.md` is a stateless independent judge; `scripts/` performs bounded read-only consistency checks. JSON inputs stay within 131072 bytes; non-JSON originals within 262144; aggregate within 8388608. Retain originals for semantic inspection; input-valid grants no approval.
- Frozen packet and manifest hashes bind a fresh independent judgment. Structural validation grants no merge or release approval.
- Never modify installer-owned `.agents/skills`, `.opencode/commands` or exact restoration manifests to install a project skill.

# Work Guidance

- Builder runs headless with no customization for this repair. Keep deterministic validation separate from semantic judgment and coordinator lifecycle operations.
- Reread the nearest contracts before changes; keep schema and interface changes together and invalidate affected evidence.

# Verification

- All tests use the root's capped wrappers. Existing loop/preflight suites run through `scripts/dev/test-loop.sh`; integration uses `scripts/dev/test-integration.sh`.
- Schema/CLI and semantic evaluation obligations are in `release-review/references/eval-handoff.md`; planned checks are not executed evidence.

# Child DOX Index

- None. This document owns the entire project-skills subtree.
