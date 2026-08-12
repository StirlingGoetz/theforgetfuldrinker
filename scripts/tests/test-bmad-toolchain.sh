#!/usr/bin/env bash
# ATDD gate — Story 1.3 AC1/AC2 (+ risk R-005): BMAD toolchain persistence.
# Asserts the functional BMAD skill materialization exists (Kilo IDE channel),
# the infra-devops community module pin (b867f45, vendored-only) is recorded, and
# install-bmad.sh is verify-first (never clobbers a working materialization) and
# takes a _bmad backup before any module (re)install.
# Red-phase scaffold: FAILS until install-bmad.sh + manifest/docs pins are authored.
set -uo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
TEST_NAME="AC1/AC2 BMAD toolchain persistence"
cd "$REPO_ROOT"

source "$REPO_ROOT/scripts/tests/lib/expect.sh"

# --- Resolve the BMAD skills materialization ----------------------------------
# Skills live at <main-worktree>/.agents/skills (gitignored; the container's Kilo
# IDE channel). From a linked worktree, resolve via git-common-dir.
COMMON_DIR="$(git rev-parse --git-common-dir 2>/dev/null)" \
  || { FAILURES+=("cannot resolve git common dir"); summarize "$TEST_NAME"; }
MAIN_ROOT="$(cd "$COMMON_DIR/.." && pwd)"
SKILLS_DIR="$MAIN_ROOT/.agents/skills"
ENSURE="$REPO_ROOT/.devcontainer/install-bmad.sh"

# --- Functional materialization (AC1) ------------------------------------------
# One canonical skill per required module: core, bmm, tea, cis, infra.
declare -A module_skill=(
  [core]="bmad-brainstorming"
  [bmm]="bmad-create-story"
  [tea]="bmad-testarch-atdd"
  [cis]="bmad-cis-storytelling"
  [infra]="bmad-agent-devops"
)
for module in core bmm tea cis infra; do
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
  printf '%s' "$infra_block" | grep -qF "b867f45" \
    || FAILURES+=("manifest: infra module entry does not record pin sha b867f45")
  printf '%s' "$infra_block" | grep -qF "matthew-on-git/bmad-module-infrastructure-devops" \
    || FAILURES+=("manifest: infra module entry does not record repoUrl matthew-on-git/bmad-module-infrastructure-devops")
fi
if [ -f "$REPO_ROOT/docs/devcontainer.md" ]; then
  grep -qF "b867f45" "$REPO_ROOT/docs/devcontainer.md" \
    || FAILURES+=("docs/devcontainer.md: infra pin b867f45 not recorded")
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
grep -qF "b867f45" "$ENSURE" \
  || FAILURES+=("install-bmad.sh: infra pin b867f45 not baked into the ensure path")
if grep -vE '^\s*#' "$ENSURE" | grep -qE '(^|[^a-zA-Z-])npm install'; then
  FAILURES+=("install-bmad.sh invokes 'npm install' — infra module must be vendored markdown/Python only (AC2)")
fi
grep -qE '^(verify|main|ensure)\(\)|^usage\(\)|case ' "$ENSURE" \
  || FAILURES+=("install-bmad.sh: no command structure (verify/ensure modes expected)")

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
  for s in bmad-brainstorming bmad-create-story bmad-testarch-atdd bmad-cis-storytelling bmad-agent-devops; do
    mkdir -p "$scratch/empty/skills/$s"
    : > "$scratch/empty/skills/$s/SKILL.md"
  done
  cp "$MANIFEST" "$scratch/empty/_bmad/_config/manifest.yaml"
  if out="$(BMAD_SKILLS_DIR="$scratch/empty/skills" bash "$ENSURE" verify --workspace "$scratch/empty" 2>&1)"; then
    FAILURES+=("verify passed on emptied SKILL.md shells — content verification missing (BH-5)")
  else
    printf '%s' "$out" | grep -q "MISSING" \
      || FAILURES+=("emptied-shell verify failure does not name MISSING assets: $(printf '%s' "$out" | head -2)")
  fi

  # Proof-reading note: building the composite copies only the 5 module-canonical
  # skills; the digest of record is seeded exactly the way vendor_infra seeds it
  # (same computation), emulating a verified vendored state without network.
  mkdir -p "$scratch/composite/_bmad/_config" "$scratch/composite/skills"
  cp "$MANIFEST" "$scratch/composite/_bmad/_config/manifest.yaml"
  for s in bmad-brainstorming bmad-create-story bmad-testarch-atdd bmad-cis-storytelling bmad-agent-devops; do
    cp -a "$SKILLS_DIR/$s" "$scratch/composite/skills/"
  done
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

  # BH-5/AA-2 fidelity: tamper with one vendored file → verify must fail and
  # name the digest drift (the no-op green above plus this arm bracket the
  # fidelity contract).
  victim="$(cd "$scratch/composite/skills/bmad-agent-devops" && find . -type f ! -name .vendor-sha256sums | head -1)"
  printf 'tampered\n' >> "$scratch/composite/skills/bmad-agent-devops/${victim#./}"
  if out="$(BMAD_SKILLS_DIR="$scratch/composite/skills" bash "$ENSURE" verify --workspace "$scratch/composite" 2>&1)"; then
    FAILURES+=("verify passed after vendored-content tamper — digest fidelity missing (BH-5/AA-2)")
  else
    printf '%s' "$out" | grep -qi "fidelity\|digest" \
      || FAILURES+=("tamper verify failure does not name digest drift: $(printf '%s' "$out" | head -2)")
  fi

  rm -rf "$scratch"
  trap - EXIT
fi

summarize "$TEST_NAME"
