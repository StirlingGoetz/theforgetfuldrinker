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
if [ -f "$MANIFEST" ]; then
  awk '/- name: infra/,/^  - name: [a-z]/' "$MANIFEST" | grep -qF "b867f45" \
    || FAILURES+=("manifest: infra module entry does not record pin sha b867f45")
  awk '/- name: infra/,/^  - name: [a-z]/' "$MANIFEST" | grep -qF "matthew-on-git/bmad-module-infrastructure-devops" \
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
if grep -qE '(^|[^-])npm install' "$ENSURE"; then
  FAILURES+=("install-bmad.sh invokes 'npm install' — infra module must be vendored markdown/Python only (AC2)")
fi
grep -qE '^(verify|main|ensure)\(\)|^usage\(\)|case ' "$ENSURE" \
  || FAILURES+=("install-bmad.sh: no command structure (verify/ensure modes expected)")

# --- Dynamic arms (scratch-safe) -----------------------------------------------
if [ -f "$ENSURE" ]; then
  # verify on a workspace missing all assets → must fail naming a missing module
  scratch="$(mktemp -d)"
  mkdir -p "$scratch/_bmad" "$scratch/.agents/skills"
  if out="$(BMAD_SKILLS_DIR="$scratch/.agents/skills" bash "$ENSURE" verify --workspace "$scratch" 2>&1)"; then
    FAILURES+=("install-bmad.sh verify: passed vacuously on an empty scratch workspace")
  else
    printf '%s' "$out" | grep -qE "missing|MISSING" \
      || FAILURES+=("install-bmad.sh verify: failure output does not name missing assets: $(printf '%s' "$out" | head -2)")
  fi
  # ensure on the live materialization → verify-first no-op: no writes anywhere
  before="$(find "$SKILLS_DIR" -newer "$ENSURE" -type f 2>/dev/null | head -1)"
  if out="$(BMAD_SKILLS_DIR="$SKILLS_DIR" bash "$ENSURE" ensure --workspace "$MAIN_ROOT" 2>&1)"; then
    printf '%s' "$out" | grep -qiE "present|already|verify|no-op|ok" \
      || FAILURES+=("install-bmad.sh ensure on live materialization: output does not confirm verify-first path: $(printf '%s' "$out" | head -2)")
    after="$(find "$SKILLS_DIR" -newer "$ENSURE" -type f 2>/dev/null | head -1)"
    [ "$before" = "$after" ] \
      || FAILURES+=("install-bmad.sh ensure modified the working skills materialization (verify-first violated): $after")
  else
    FAILURES+=("install-bmad.sh ensure on live materialization must be a no-op green, got: $(printf '%s' "$out" | head -3)")
  fi
  rm -rf "$scratch"
fi

summarize "$TEST_NAME"
