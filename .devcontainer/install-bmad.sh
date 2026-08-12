#!/usr/bin/env bash
# BMAD toolchain ensure — verify-first, install-only-if-missing.
# Story 1.3 AC1/AC2: BMAD Method (core, BMM, TEA, CIS) + the community
# infra-devops module (matthew-on-git/bmad-module-infrastructure-devops,
# MIT, pinned to commit b867f450cb66ec758a9926211577610cc35e85b6, vendored
# markdown/Python only — never `npm install` inside the module repo).
#
# Commands:
#   verify --workspace <dir>   Assert functional assets exist. Exit 1 with
#                              MISSING lines when they do not.
#   ensure --workspace <dir>   verify; on failure back up _bmad/ to
#                              _bmad-backup/<utc-timestamp>, install missing
#                              modules via the repo-frozen bmad-method installer
#                              (non-interactive), vendor the pinned infra
#                              module, then re-verify.
#
# BMAD_SKILLS_DIR overrides <workspace>/.agents/skills (tests target scratch
# workspaces; the container's Kilo IDE materialization lives at the workspace
# root and is never modified when verification passes).
set -euo pipefail

readonly BMAD_METHOD_VERSION="6.10.0"
readonly INFRA_REPO="matthew-on-git/bmad-module-infrastructure-devops"
readonly INFRA_SHA="b867f450cb66ec758a9926211577610cc35e85b6"
readonly INFRA_TARBALL_SHA256="dcaaf25643163cbd23c085b38b1cb6dc9209916f6a2749e5895cb0e3cbcb4ede"

# One canonical skill per required module (install-test via SKILL.md).
readonly -a REQUIRED_SKILLS=(
  "bmad-brainstorming"      # core
  "bmad-create-story"       # bmm
  "bmad-testarch-atdd"      # tea
  "bmad-cis-storytelling"   # cis
  "bmad-agent-devops"       # infra (community)
)

usage() {
  printf 'usage: %s {verify|ensure} --workspace <dir>\n' "$0" >&2
  exit 2
}

workspace=""
command=""
while [[ $# -gt 0 ]]; do
  case "$1" in
    verify|ensure) command="$1"; shift ;;
    --workspace) workspace="$2"; shift 2 ;;
    *) usage ;;
  esac
done
[[ -n "$command" && -n "$workspace" ]] || usage

workspace="$(cd "$workspace" && pwd)"
skills_dir="${BMAD_SKILLS_DIR:-$workspace/.agents/skills}"
manifest="$workspace/_bmad/_config/manifest.yaml"

missing=0

verify() {
  local failures=0
  for skill in "${REQUIRED_SKILLS[@]}"; do
    if [[ ! -f "$skills_dir/$skill/SKILL.md" ]]; then
      printf 'MISSING skill asset: %s\n' "$skills_dir/$skill/SKILL.md" >&2
      failures=1
    fi
  done
  if [[ ! -f "$manifest" ]]; then
    printf 'MISSING manifest: %s\n' "$manifest" >&2
    failures=1
  elif ! grep -qF "$INFRA_SHA" "$manifest"; then
    printf 'MISSING manifest pin: infra module sha %s\n' "$INFRA_SHA" >&2
    failures=1
  fi
  return "$failures"
}

backup_bmad() {
  local stamp
  stamp="$(date -u +%Y%m%dT%H%M%SZ)"
  local backup_root="$workspace/_bmad-backup/$stamp"
  if [[ -d "$workspace/_bmad" ]]; then
    mkdir -p "$backup_root"
    cp -a "$workspace/_bmad/." "$backup_root/"
    printf 'Backed up _bmad -> %s\n' "$backup_root"
  fi
}

install_modules() {
  # Repo-frozen installer (root devDependency bmad-method@6.10.0 — the lockfile
  # pins it; no new dependencies are introduced here). Non-interactive.
  local installer="$workspace/node_modules/bmad-method/tools/installer/bmad-cli.js"
  if [[ ! -f "$installer" ]]; then
    printf 'bmad-method@%s installer not found at %s — run: pnpm install --frozen-lockfile --ignore-scripts\n' \
      "$BMAD_METHOD_VERSION" "$installer" >&2
    return 1
  fi
  node "$installer" install \
    --directory "$workspace" \
    --modules bmm,tea,cis \
    --tools kilo,codex \
    --user-name Stirling \
    -y
}

vendor_infra() {
  local tmp
  tmp="$(mktemp -d)"
  curl -fsSLo "$tmp/infra.tar.gz" \
    "https://github.com/${INFRA_REPO}/archive/${INFRA_SHA}.tar.gz"
  printf '%s  %s\n' "$INFRA_TARBALL_SHA256" "$tmp/infra.tar.gz" | sha256sum --check --strict -
  tar -xzf "$tmp/infra.tar.gz" -C "$tmp"
  local src
  src="$(find "$tmp" -maxdepth 1 -type d -name 'bmad-module-infrastructure-devops-*' | head -1)"
  [[ -d "$src/skills/bmad-agent-devops" ]] \
    || { printf 'infra tarball layout unexpected: %s\n' "$src" >&2; return 1; }

  # Vendored markdown/Python only: copy skill assets and module metadata; the
  # module's package.json/package-lock.json are explicitly NOT installed
  # (never `npm install` inside the module repo — AC2).
  mkdir -p "$skills_dir" "$workspace/_bmad/infra"
  rm -rf "$skills_dir/bmad-agent-devops"
  cp -a "$src/skills/bmad-agent-devops" "$skills_dir/"
  cp "$src/skills/module.yaml" "$src/skills/module-help.csv" "$workspace/_bmad/infra/"

  # Record the pin in the BMAD manifest.
  if [[ -f "$manifest" ]]; then
    python3 - "$manifest" "$INFRA_REPO" "$INFRA_SHA" <<'PYEOF'
import re, sys
path, repo, sha = sys.argv[1], sys.argv[2], sys.argv[3]
text = open(path).read()
needle = "- name: infra"
start = text.index(needle)
end = text.find("\n  - name:", start + 1)
if end == -1:
    end = text.index("\nides:", start)
block = text[start:end]
block = re.sub(r"repoUrl:.*", f"repoUrl: https://github.com/{repo}", block)
if "sha:" in block:
    block = re.sub(r"sha:.*", f"sha: {sha}", block)
else:
    block = block.rstrip("\n") + f"\n    sha: {sha}\n"
text = text[:start] + block + text[end:]
open(path, "w").write(text)
PYEOF
  fi
  rm -rf "$tmp"
  printf 'Vendored infra module at %s (markdown/Python only).\n' "$INFRA_SHA"
}

if [[ "$command" == "verify" ]]; then
  if verify; then
    printf 'BMAD toolchain assets present (workspace: %s).\n' "$workspace"
    exit 0
  fi
  exit 1
fi

# ensure
if verify; then
  printf 'BMAD toolchain present — verify-first no-op (workspace: %s).\n' "$workspace"
  exit 0
fi
backup_bmad
install_modules
vendor_infra
if verify; then
  printf 'BMAD toolchain installed and verified (workspace: %s).\n' "$workspace"
  exit 0
fi
printf 'BMAD toolchain ensure failed verification after install.\n' >&2
exit 1
