#!/usr/bin/env bash
# ATDD gate — Story 1.3 AC1/AC2 (+ risk R-005): BMAD toolchain persistence.
# Asserts the functional BMAD skill materialization exists for Codex/OpenCode,
# the infra-devops community module pin (33f0795, vendored-only) is recorded, and
# install-bmad.sh is verify-first (never clobbers a working materialization) and
# takes a _bmad backup before any module (re)install.
# Red-phase scaffold: FAILS until install-bmad.sh + manifest/docs pins are authored.
set -uo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
TEST_NAME="AC1/AC2 BMAD toolchain persistence"
cd "$REPO_ROOT"

source "$REPO_ROOT/scripts/tests/lib/expect.sh"

# --- Resolve the BMAD skills materialization ----------------------------------
# Skills live at <main-worktree>/.agents/skills (gitignored; shared by the
# container's Codex/OpenCode channels). From a linked worktree, resolve via
# git-common-dir.
COMMON_DIR="$(git rev-parse --git-common-dir 2>/dev/null)" \
  || { FAILURES+=("cannot resolve git common dir"); summarize "$TEST_NAME"; }
MAIN_ROOT="$(cd "$COMMON_DIR/.." && pwd)"
SKILLS_DIR="${BMAD_SKILLS_DIR:-$REPO_ROOT/.agents/skills}"
ENSURE="$REPO_ROOT/.devcontainer/install-bmad.sh"

# --- Functional materialization (AC1) ------------------------------------------
# One canonical skill per required module: core, bmm, tea, bmb, cis, infra.
declare -A module_skill=(
  [core]="bmad-brainstorming"
  [bmm]="bmad-create-story"
  [tea]="bmad-testarch-atdd"
  [bmb]="bmad-agent-builder"
  [cis]="bmad-cis-storytelling"
  [infra]="bmad-agent-devops"
)
for module in core bmm tea bmb cis infra; do
  skill="${module_skill[$module]}"
  [ -f "$SKILLS_DIR/$skill/SKILL.md" ] \
    || FAILURES+=("BMAD functional materialization missing: $SKILLS_DIR/$skill/SKILL.md (module $module)")
done

# --- Infra module pin + install-method records (AC2) ---------------------------
MANIFEST="$REPO_ROOT/_bmad/_config/manifest.yaml"
infra_block=""
if [ -f "$MANIFEST" ]; then
  # EC-8: exact "- name: infra" entry only ("infra-extra" must NOT match);
  # block ends at the next module entry or the ides: section.
  infra_block="$(awk '
    /^[[:space:]]*- name:[[:space:]]*infra[[:space:]]*$/ { in_infra = 1; print; next }
    in_infra && /^[[:space:]]*- name:/ { in_infra = 0 }
    in_infra && /^ides:/ { in_infra = 0 }
    in_infra { print }
  ' "$MANIFEST")"
  printf '%s' "$infra_block" | grep -qF "33f0795" \
    || FAILURES+=("manifest: infra module entry does not record pin sha 33f0795")
  printf '%s' "$infra_block" | grep -qF "matthew-on-git/bmad-module-infrastructure-devops" \
    || FAILURES+=("manifest: infra module entry does not record repoUrl matthew-on-git/bmad-module-infrastructure-devops")
fi

# Exact module identities and IDE channels are rebuild inputs, not merely
# descriptive manifest data.
for required in \
  'version: v1.27.3' \
  'sha: c3d4f345f21388052dff7f86bd975d6eb9bddb98' \
  'version: v2.2.2' \
  'sha: 4a1422274a2acb0fb0ec0511753da6263948f072' \
  'version: v0.3.2' \
  'sha: 97298b22fee1c7e482710d3a8414adb5cfccccd9'; do
  grep -qF "$required" "$MANIFEST" \
    || FAILURES+=("manifest: missing updated BMAD contract '$required'")
done
grep -A3 '^ides:$' "$MANIFEST" | grep -qE '^  - codex$' \
  || FAILURES+=("manifest: Codex IDE integration missing")
grep -A3 '^ides:$' "$MANIFEST" | grep -qE '^  - opencode$' \
  || FAILURES+=("manifest: OpenCode IDE integration missing")
[ -s "$REPO_ROOT/.opencode/commands/bmad-build.md" ] \
  || FAILURES+=("OpenCode BMAD command wrapper missing or empty")

if ! out="$(python3 - "$REPO_ROOT/_bmad/custom/config.toml" <<'PYEOF'
import sys, tomllib

with open(sys.argv[1], "rb") as handle:
    config = tomllib.load(handle)
required = {
    ("core", "project_name"): "forgetfuldrinker",
    ("modules", "bmm", "project_knowledge"): "{project-root}/docs",
    ("modules", "tea", "test_stack_type"): "mobile",
    ("modules", "tea", "ci_platform"): "github-actions",
    ("modules", "bmb", "bmad_builder_output_folder"): "{project-root}/skills",
    ("modules", "cis", "visual_tools"): ["mermaid"],
    ("modules", "infra", "infra_container_platform"): "none",
}
for path, expected in required.items():
    value = config
    for segment in path:
        value = value[segment]
    if value != expected:
        raise SystemExit(f"{'.'.join(path)}={value!r}, expected {expected!r}")
PYEOF
)"; then
  FAILURES+=("_bmad/custom/config.toml is invalid or incomplete: $out")
fi

if [ -f "$REPO_ROOT/docs/devcontainer.md" ]; then
  grep -qF "33f0795" "$REPO_ROOT/docs/devcontainer.md" \
    || FAILURES+=("docs/devcontainer.md: infra pin 33f0795 not recorded")
  grep -qF "re-audit" "$REPO_ROOT/docs/devcontainer.md" \
    || FAILURES+=("docs/devcontainer.md: re-audit-on-update rule not recorded")
  grep -qiF "backup" "$REPO_ROOT/docs/devcontainer.md" \
    || FAILURES+=("docs/devcontainer.md: backup-before-install rule not recorded")
else
  FAILURES+=("docs/devcontainer.md missing (AC2 records)")
fi

# --- install-bmad.sh: verify-first + backup-before-install + vendored-only -----
[ -f "$ENSURE" ] || { FAILURES+=("missing .devcontainer/install-bmad.sh"); summarize "$TEST_NAME"; }
grep -qF "_bmad-backup" "$ENSURE" \
  || FAILURES+=("install-bmad.sh: no _bmad-backup step before module (re)install (AC2)")
grep -qF "33f0795" "$ENSURE" \
  || FAILURES+=("install-bmad.sh: infra pin 33f0795 not baked into the ensure path")
for required in \
  '--modules bmm,tea,bmb,cis' \
  '--tools codex,opencode' \
  '--custom-source "$tmp/payloads/infra"' \
  'bmad-reviewed-payloads.py' \
  'bmad-reviewed-resolver.cjs' \
  'bmad-security-patch.py'; do
  grep -qF -- "$required" "$ENSURE" \
    || FAILURES+=("install-bmad.sh: missing rebuild argument '$required'")
done
grep -qF 'INFRA_VENDOR_MANIFEST_SHA256="dc6ea5a6029ec99814aa01fb00fae63ac1a81635fab330062930c94dc1f3d8f3"' "$ENSURE" \
  || FAILURES+=("install-bmad.sh: trusted infra tree-manifest digest missing")
if grep -vE '^\s*#' "$ENSURE" | grep -qE '(^|[^a-zA-Z-])npm install'; then
  FAILURES+=("install-bmad.sh invokes 'npm install' — infra module must be vendored markdown/Python only (AC2)")
fi
grep -qE '^(verify|main|ensure)\(\)|^usage\(\)|case ' "$ENSURE" \
  || FAILURES+=("install-bmad.sh: no command structure (verify/ensure modes expected)")
if out="$(bash "$ENSURE" verify --workspace "$REPO_ROOT" 2>&1)"; then
  printf '%s' "$out" | grep -qiE 'present|verified' \
    || FAILURES+=("live BMAD verification passed without a positive status message")
else
  FAILURES+=("live BMAD verification failed: $(printf '%s' "$out" | tail -3)")
fi

# BH-1 ordering: post-create must install project deps (node_modules carries the
# repo-frozen bmad installer) BEFORE install-bmad.sh ensure, or fresh-clone
# containers fail postCreateCommand.
POST_CREATE="$REPO_ROOT/.devcontainer/post-create.sh"
if [ -f "$POST_CREATE" ]; then
  deps_line="$(grep -n '^  install_project_deps$' "$POST_CREATE" | tail -1 | cut -d: -f1)"
  ensure_line="$(grep -n 'install-bmad.sh ensure' "$POST_CREATE" | tail -1 | cut -d: -f1)"
  if [ -z "$deps_line" ] || [ -z "$ensure_line" ]; then
    FAILURES+=("post-create.sh: cannot locate install_project_deps / install-bmad.sh ensure invocations (BH-1 ordering check)")
  elif [ "$deps_line" -ge "$ensure_line" ]; then
    FAILURES+=("post-create.sh runs install-bmad.sh ensure before pnpm install — fresh-clone containers cannot find the repo-frozen installer (BH-1)")
  fi
fi

# --- Dynamic arms (scratch-safe — the live tree is never passed to ensure) ------
if [ -f "$ENSURE" ]; then
  # verify on a workspace missing all assets → must fail naming missing assets
  scratch="$(mktemp -d)"
  trap 'rm -rf "$scratch"' EXIT
  mkdir -p "$scratch/_bmad" "$scratch/.agents/skills"
  if out="$(BMAD_SKILLS_DIR="$scratch/.agents/skills" bash "$ENSURE" verify --workspace "$scratch" 2>&1)"; then
    FAILURES+=("install-bmad.sh verify: passed vacuously on an empty scratch workspace")
  else
    printf '%s' "$out" | grep -qE "missing|MISSING" \
      || FAILURES+=("install-bmad.sh verify: failure output does not name missing assets: $(printf '%s' "$out" | head -2)")
  fi

  # BH-5: presence-without-content must NOT verify — emptied SKILL.md shells and
  # an absent vendor digest are missing assets, not a toolchain.
  mkdir -p "$scratch/empty/_bmad/_config" "$scratch/empty/skills"
  for s in bmad-brainstorming bmad-create-story bmad-testarch-atdd bmad-agent-builder bmad-cis-storytelling bmad-agent-devops; do
    mkdir -p "$scratch/empty/skills/$s"
    : > "$scratch/empty/skills/$s/SKILL.md"
  done
  cp "$MANIFEST" "$scratch/empty/_bmad/_config/manifest.yaml"
  cp "$REPO_ROOT/_bmad/_config/skill-manifest.csv" "$scratch/empty/_bmad/_config/"
  cp "$REPO_ROOT/_bmad/_config/files-manifest.csv" "$scratch/empty/_bmad/_config/"
  if out="$(BMAD_SKILLS_DIR="$scratch/empty/skills" bash "$ENSURE" verify --workspace "$scratch/empty" 2>&1)"; then
    FAILURES+=("verify passed on emptied SKILL.md shells — content verification missing (BH-5)")
  else
    printf '%s' "$out" | grep -q "MISSING" \
      || FAILURES+=("emptied-shell verify failure does not name MISSING assets: $(printf '%s' "$out" | head -2)")
  fi

  # The composite copies the complete manifest-declared generated surface; the
  # digest of record is seeded exactly the way vendor_infra seeds it.
  mkdir -p "$scratch/composite/_bmad" "$scratch/composite/skills" \
    "$scratch/composite/.opencode/commands"
  cp -a "$REPO_ROOT/_bmad/." "$scratch/composite/_bmad/"
  cp -a "$REPO_ROOT/.opencode/commands/." "$scratch/composite/.opencode/commands/"
  cp -a "$SKILLS_DIR/." "$scratch/composite/skills/"
  ( cd "$scratch/composite/skills/bmad-agent-devops" \
      && find . -type f ! -name .vendor-sha256sums -print0 | sort -z | xargs -0 sha256sum ) \
      > "$scratch/composite/skills/bmad-agent-devops/.vendor-sha256sums"

  # ensure on the complete composite must be a verify-first no-op: output
  # confirms it, and nothing is written anywhere.
  before_manifest="$(sha256sum "$scratch/composite/_bmad/_config/manifest.yaml" | cut -d' ' -f1)"
  snap_before="$(cd "$scratch/composite" && find . -type f -exec sha256sum {} + | sha256sum | cut -d' ' -f1)"
  if out="$(BMAD_SKILLS_DIR="$scratch/composite/skills" bash "$ENSURE" ensure --workspace "$scratch/composite" 2>&1)"; then
    printf '%s' "$out" | grep -qiE "no-op|present|verify" \
      || FAILURES+=("install-bmad.sh ensure (complete scratch composite): output does not confirm verify-first path: $(printf '%s' "$out" | head -2)")
    after_manifest="$(sha256sum "$scratch/composite/_bmad/_config/manifest.yaml" | cut -d' ' -f1)"
    [ "$before_manifest" = "$after_manifest" ] \
      || FAILURES+=("install-bmad.sh ensure modified the scratch manifest (verify-first violated)")
    snap_after="$(cd "$scratch/composite" && find . -type f -exec sha256sum {} + | sha256sum | cut -d' ' -f1)"
    [ "$snap_before" = "$snap_after" ] \
      || FAILURES+=("install-bmad.sh ensure modified the composite workspace (verify-first violated)")
    [ ! -d "$scratch/composite/_bmad-backup" ] \
      || FAILURES+=("install-bmad.sh ensure took a backup on a passing verify (should be no-op)")
  else
    FAILURES+=("install-bmad.sh ensure on complete scratch composite must be a no-op green, got: $(printf '%s' "$out" | head -3)")
  fi

  # Truncated skills, malformed wrappers, and retired extra IDs must not pass.
  cp "$scratch/composite/skills/bmad-build/SKILL.md" "$scratch/quick-dev.valid.md"
  printf '%s\n' '---' > "$scratch/composite/skills/bmad-build/SKILL.md"
  if BMAD_SKILLS_DIR="$scratch/composite/skills" bash "$ENSURE" verify --workspace "$scratch/composite" >/dev/null 2>&1; then
    FAILURES+=("verify passed a one-line SKILL.md front-matter delimiter")
  fi
  cp "$scratch/quick-dev.valid.md" "$scratch/composite/skills/bmad-build/SKILL.md"

  cp "$scratch/composite/.opencode/commands/bmad-build.md" "$scratch/quick-command.valid.md"
  printf '%s\n' '---' '@skills/bmad-build' > "$scratch/composite/.opencode/commands/bmad-build.md"
  if BMAD_SKILLS_DIR="$scratch/composite/skills" bash "$ENSURE" verify --workspace "$scratch/composite" >/dev/null 2>&1; then
    FAILURES+=("verify passed a malformed OpenCode command wrapper")
  fi
  cp "$scratch/quick-command.valid.md" "$scratch/composite/.opencode/commands/bmad-build.md"

  mkdir -p "$scratch/composite/skills/retired-wds"
  cp "$scratch/quick-dev.valid.md" "$scratch/composite/skills/retired-wds/SKILL.md"
  cp "$scratch/quick-command.valid.md" "$scratch/composite/.opencode/commands/retired-wds.md"
  if BMAD_SKILLS_DIR="$scratch/composite/skills" bash "$ENSURE" verify --workspace "$scratch/composite" >/dev/null 2>&1; then
    FAILURES+=("verify passed retired generated skill/command IDs absent from skill-manifest.csv")
  fi
  rm -rf "$scratch/composite/skills/retired-wds"
  rm "$scratch/composite/.opencode/commands/retired-wds.md"

  # Exact identity is verified: a syntactically valid stale version cannot
  # produce a false green and must name the affected manifest contract.
  cp "$scratch/composite/_bmad/_config/manifest.yaml" "$scratch/manifest.valid.yaml"
  sed -i 's/version: v1.27.3/version: v1.19.1/' "$scratch/composite/_bmad/_config/manifest.yaml"
  if out="$(BMAD_SKILLS_DIR="$scratch/composite/skills" bash "$ENSURE" verify --workspace "$scratch/composite" 2>&1)"; then
    FAILURES+=("verify passed with a stale TEA version — exact module identity is not enforced")
  else
    printf '%s' "$out" | grep -qi "manifest contract.*tea version" \
      || FAILURES+=("stale-version failure does not name TEA manifest drift: $(printf '%s' "$out" | head -2)")
  fi
  if out="$(BMAD_SKILLS_DIR="$scratch/composite/skills" bash "$ENSURE" ensure --workspace "$scratch/composite" 2>&1)"; then
    FAILURES+=("ensure unexpectedly repaired stale TEA without the repo-frozen installer")
  else
    printf '%s' "$out" | grep -q "installer not found" \
      || FAILURES+=("stale official-module drift did not take the guarded full-repair path: $(printf '%s' "$out" | tail -2)")
    [ ! -d "$scratch/composite/_bmad-backup" ] \
      || FAILURES+=("full-repair preflight took a backup before confirming the installer path")
  fi
  cp "$scratch/manifest.valid.yaml" "$scratch/composite/_bmad/_config/manifest.yaml"

  # BH-5/AA-2 fidelity: tamper with one vendored file → verify must fail and
  # name the digest drift (the no-op green above plus this arm bracket the
  # fidelity contract).
  victim="$(cd "$scratch/composite/skills/bmad-agent-devops" && find . -type f ! -name .vendor-sha256sums ! -name SKILL.md | head -1)"
  printf 'tampered\n' >> "$scratch/composite/skills/bmad-agent-devops/${victim#./}"
  if out="$(BMAD_SKILLS_DIR="$scratch/composite/skills" bash "$ENSURE" verify --workspace "$scratch/composite" 2>&1)"; then
    FAILURES+=("verify passed after vendored-content tamper — digest fidelity missing (BH-5/AA-2)")
  else
    printf '%s' "$out" | grep -qi "fidelity\|digest" \
      || FAILURES+=("tamper verify failure does not name digest drift: $(printf '%s' "$out" | head -2)")
  fi
  ( cd "$scratch/composite/skills/bmad-agent-devops" \
      && find . -type f ! -name .vendor-sha256sums -print0 | sort -z | xargs -0 sha256sum ) \
      > "$scratch/composite/skills/bmad-agent-devops/.vendor-sha256sums"
  if BMAD_SKILLS_DIR="$scratch/composite/skills" bash "$ENSURE" verify --workspace "$scratch/composite" >/dev/null 2>&1; then
    FAILURES+=("verify trusted a rewritten adjacent infra digest after content tampering")
  fi

  rm -rf "$scratch"
  trap - EXIT
fi

summarize "$TEST_NAME"
