#!/usr/bin/env bash
# BMAD toolchain ensure — verify-first, install-only-if-missing.
# Story 1.3 AC1/AC2: BMAD Method (core, BMM, TEA, CIS) + the community
# infra-devops module (matthew-on-git/bmad-module-infrastructure-devops,
# MIT, pinned to commit b867f450cb66ec758a9926211577610cc35e85b6, vendored
# markdown/Python only — never `npm install` inside the module repo).
#
# Commands:
#   verify --workspace <dir>   Assert functional, pin-faithful assets exist.
#                              Exit 1 with MISSING lines when they do not.
#   ensure --workspace <dir>   verify; on failure repair the minimal surface:
#                              infra-only drift re-vendors from the pinned,
#                              sha256-verified tarball without touching module
#                              installs; missing modules back up _bmad/ to
#                              _bmad-backup/<utc-timestamp>-<pid>, install via
#                              the repo-frozen bmad-method installer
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
# Single source of the infra tarball pin (BBH-6: a Dockerfile ARG for a
# runtime-fetched artifact is a dead pin; this constant + docs/devcontainer.md
# are the two records).
readonly INFRA_TARBALL_SHA256="dcaaf25643163cbd23c085b38b1cb6dc9209916f6a2749e5895cb0e3cbcb4ede"
readonly VENDOR_DIGEST=".vendor-sha256sums"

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
    --workspace) [[ $# -ge 2 ]] || usage; workspace="$2"; shift 2 ;;
    *) usage ;;
  esac
done
[[ -n "$command" && -n "$workspace" ]] || usage

workspace="$(cd "$workspace" && pwd)"
skills_dir="${BMAD_SKILLS_DIR:-$workspace/.agents/skills}"
manifest="$workspace/_bmad/_config/manifest.yaml"

# Extract the EXACT "- name: infra" block (EC-8: substring needles match
# "infra-extra" first; a missing entry must be a named error, not a traceback).
# Prints the block; exit 3 when missing.
infra_block() {
  python3 - "$manifest" <<'PYEOF'
import re, sys
lines = open(sys.argv[1]).read().splitlines(keepends=True)
start = None
for i, line in enumerate(lines):
    if re.match(r"^\s*- name:\s*infra\s*$", line):
        start = i
        break
if start is None:
    print("infra entry missing from manifest", file=sys.stderr)
    sys.exit(3)
end = len(lines)
for j in range(start + 1, len(lines)):
    if re.match(r"^\s*- name:", lines[j]) or re.match(r"^ides:", lines[j]):
        end = j
        break
sys.stdout.write("".join(lines[start:end]))
PYEOF
}

# A SKILL.md asserts content, not presence: non-empty with YAML front matter
# (BH-5: an emptied/tampered file must never verify as "toolchain present").
skill_ok() {
  local f="$skills_dir/$1/SKILL.md"
  [[ -s "$f" ]] || return 1
  head -n 1 "$f" | grep -q '^---' || return 1
}

# The vendored infra tree carries a digest of record (sha256 of every file,
# written by vendor_infra straight out of the pinned tarball). verify re-checks
# content against it (AA-2/BH-5: pin fidelity, not presence).
infra_ok() {
  local dir="$skills_dir/bmad-agent-devops"
  skill_ok bmad-agent-devops || return 1
  [[ -f "$dir/$VENDOR_DIGEST" ]] || return 1
  ( cd "$dir" && sha256sum --check --quiet "$VENDOR_DIGEST" )
}

verify() {
  local failures=0
  for skill in "${REQUIRED_SKILLS[@]}"; do
    if ! skill_ok "$skill"; then
      printf 'MISSING skill asset: %s (absent, empty, or no front matter)\n' "$skills_dir/$skill/SKILL.md" >&2
      failures=1
    fi
  done
  if [[ ! -f "$manifest" ]]; then
    printf 'MISSING manifest: %s\n' "$manifest" >&2
    failures=1
  else
    local block
    if ! block="$(infra_block 2>/dev/null)"; then
      printf 'MISSING manifest entry: "- name: infra" in %s\n' "$manifest" >&2
      failures=1
    elif ! printf '%s' "$block" | grep -qF "$INFRA_SHA"; then
      printf 'MISSING manifest pin: infra module sha %s (scoped to the infra entry)\n' "$INFRA_SHA" >&2
      failures=1
    fi
  fi
  if skill_ok bmad-agent-devops; then
    if [[ ! -f "$skills_dir/bmad-agent-devops/$VENDOR_DIGEST" ]]; then
      printf 'MISSING infra vendor digest: %s (unverifiable provenance — re-vendor)\n' \
        "$skills_dir/bmad-agent-devops/$VENDOR_DIGEST" >&2
      failures=1
    elif ! infra_ok; then
      printf 'MISSING infra pin fidelity: vendored content drifted from the pinned tarball digest\n' >&2
      failures=1
    fi
  fi
  return "$failures"
}

backup_bmad() {
  # BH-10: timestamp+pid, no -p — a same-second collision is an invariant
  # violation, not data to silently merge.
  local stamp
  stamp="$(date -u +%Y%m%dT%H%M%SZ)-$$"
  local backup_root="$workspace/_bmad-backup/$stamp"
  if [[ -d "$workspace/_bmad" ]]; then
    mkdir -p "$workspace/_bmad-backup"
    mkdir "$backup_root" \
      || { printf 'backup collision at %s — refusing to merge snapshots\n' "$backup_root" >&2; return 1; }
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

# Subshell body: BH-11 — the tarball temp dir is reclaimed via trap on ANY
# failure path (curl/sha256/tar/copy), never leaked into /tmp.
vendor_infra() (
  local tmp
  tmp="$(mktemp -d)"
  trap 'rm -rf "$tmp"' EXIT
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

  # Digest of record: sha256 of every vendored file (the digest file itself
  # excluded). verify() re-checks content against this at every run.
  ( cd "$skills_dir/bmad-agent-devops" \
      && find . -type f ! -name "$VENDOR_DIGEST" -print0 | sort -z | xargs -0 sha256sum ) \
      > "$skills_dir/bmad-agent-devops/$VENDOR_DIGEST"

  # Record the pin in the BMAD manifest (exact "- name: infra" entry only).
  if [[ -f "$manifest" ]]; then
    python3 - "$manifest" "$INFRA_REPO" "$INFRA_SHA" <<'PYEOF'
import re, sys
path, repo, sha = sys.argv[1], sys.argv[2], sys.argv[3]
lines = open(path).read().splitlines(keepends=True)
start = None
for i, line in enumerate(lines):
    if re.match(r"^\s*- name:\s*infra\s*$", line):
        start = i
        break
if start is None:
    print("infra entry missing from manifest", file=sys.stderr)
    sys.exit(1)
end = len(lines)
for j in range(start + 1, len(lines)):
    if re.match(r"^\s*- name:", lines[j]) or re.match(r"^ides:", lines[j]):
        end = j
        break
block = "".join(lines[start:end])
block = re.sub(r"repoUrl:.*", f"repoUrl: https://github.com/{repo}", block)
if "sha:" in block:
    block = re.sub(r"sha:.*", f"sha: {sha}", block)
else:
    block = block.rstrip("\n") + f"\n    sha: {sha}\n"
lines[start:end] = [block]
open(path, "w").write("".join(lines))
PYEOF
  fi
  printf 'Vendored infra module at %s (markdown/Python only).\n' "$INFRA_SHA"
)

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

# Minimal-surface repair: if only the infra module failed verification (drift,
# tamper, or missing vendor digest) while the bmad-method modules are intact,
# re-vendor from the pinned tarball — no installer, no module rewrite.
modules_intact=1
for skill in "bmad-brainstorming" "bmad-create-story" "bmad-testarch-atdd" "bmad-cis-storytelling"; do
  skill_ok "$skill" || { modules_intact=0; break; }
done

if [[ "$modules_intact" -eq 1 && -f "$manifest" ]]; then
  backup_bmad
  vendor_infra
else
  # Full install path. BH-1/BH-10: confirm the repo-frozen installer BEFORE
  # taking any backup, so an aborted run leaves no noise snapshot.
  installer="$workspace/node_modules/bmad-method/tools/installer/bmad-cli.js"
  if [[ ! -f "$installer" ]]; then
    printf 'bmad-method@%s installer not found at %s — run: pnpm install --frozen-lockfile --ignore-scripts\n' \
      "$BMAD_METHOD_VERSION" "$installer" >&2
    exit 1
  fi
  backup_bmad
  install_modules
  vendor_infra
fi

if verify; then
  printf 'BMAD toolchain installed and verified (workspace: %s).\n' "$workspace"
  exit 0
fi
printf 'BMAD toolchain ensure failed verification after install.\n' >&2
exit 1
