#!/usr/bin/env bash
# scripts/gates/check-no-secrets.sh — Story 1.3 AC3 no-secret sweep.
# Committed, repeatable sweep proving no secret/PII is persisted outside the
# sanctioned channels. Channels checked:
#   1a. repo tree content    — gitleaks (repo config: defaults + project PII
#                              rules) over EXACTLY the git-publishable corpus
#                              (tracked + untracked-non-ignored). Tracked
#                              symlinks are never dereferenced: the publishable
#                              content of a symlink is its link text, which is
#                              what gets scanned (EC-4).
#   1b. git history          — gitleaks git over every publishable ref class
#                              (HEAD, local branches, tags, remote-tracking
#                              refs). Tool-owned refs/codex/** and refs/t3/**
#                              snapshots are not publishable history (BH-2: a
#                              deleted file's secret remains reachable).
#   2.  environment          — token-bearing variable names (GH_TOKEN et al.,
#                              plus never-sanctioned git credential env vectors
#                              GIT_CONFIG_PARAMETERS/GIT_CONFIG_COUNT/GIT_ASKPASS/
#                              SSH_ASKPASS) and token-shaped values (gh*_/
#                              github_pat_ families); EXPO_TOKEN is the ONE
#                              sanctioned token env (§4.4a EAS channel), and
#                              checksum/pin names (*_SHA256/512, *_DIGEST,
#                              *_COMMIT) are sanctioned by design.
#   3.  git configuration    — credential-embedded URLs in ANY value (remote
#                              urls AND url.insteadOf/pushInsteadOf rewrites),
#                              credential helpers containing secrets/passwords/
#                              shell functions, http.*.extraHeader values, and
#                              non-noreply identities. Local, global AND system
#                              scopes are enumerated (--list + raw-file views).
# The fd-github-creds volume (/home/node/.credentials) is the ONLY sanctioned
# secret location; it is excluded from the tree scan (lives outside the repo)
# and its contents are never read by this gate.
#
# CI mode (CI=true in the environment — set automatically on GitHub runners,
# Story 1.4): the repo corpus + git history (channel 1a/1b) and the LOCAL git
# config of the checked-out repo (channel 3, local scope only) are swept; the
# environment channel (2) and the global/system git-config scopes are skipped
# because a runner environment legitimately contains CI-injected variables
# (e.g. GITHUB_TOKEN-adjacent plumbing) that are not the repo's publishable
# surface. This is a deliberate scope split — the CI job must check out with
# `persist-credentials: false` so the runner never writes its token into the
# local git config this sweep reads. Documented in docs/ci-cd.md.
#
# Usage: check-no-secrets.sh [target-root] [--env-file FILE] [--gitconfig FILE]
# Exit: 0 clean · 1 findings (VIOLATION: lines) · 2 operational error / vacuity.
set -euo pipefail

GATE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
REPO_CONFIG=""
for candidate in "$GATE_DIR/../.gitleaks.toml" "$GATE_DIR/.gitleaks.toml"; do
  if [ -f "$candidate" ]; then REPO_CONFIG="$(cd "$(dirname "$candidate")" && pwd)/.gitleaks.toml"; break; fi
done

error() { printf 'ERROR: %s\n' "$1" >&2; exit 2; }

_tmp_files=()
_tmp_dirs=()
cleanup() {
  [ "${#_tmp_files[@]}" -eq 0 ] || rm -f "${_tmp_files[@]}"
  [ "${#_tmp_dirs[@]}" -eq 0 ] || rm -rf "${_tmp_dirs[@]}"
}
trap cleanup EXIT INT TERM

TARGET=""
ENV_FILE=""
GITCONFIG=""
while [ $# -gt 0 ]; do
  case "$1" in
    --env-file) [ $# -ge 2 ] || error "--env-file requires a value"; ENV_FILE="$2"; shift 2 ;;
    --gitconfig) [ $# -ge 2 ] || error "--gitconfig requires a value"; GITCONFIG="$2"; shift 2 ;;
    -*) error "unknown flag: $1" ;;
    *) [ -z "$TARGET" ] && TARGET="$1" || error "unexpected arg: $1"; shift ;;
  esac
done
TARGET="${TARGET:-.}"
[ -d "$TARGET" ] || error "target root missing: $TARGET"
TARGET="$(cd "$TARGET" && pwd)"

CI_MODE=0
if [ "${CI:-}" = "true" ]; then
	CI_MODE=1
	echo ".. no-secret sweep CI mode: repo corpus + git history + LOCAL git config only (env channel + global/system git-config scopes skipped — documented scope split)"
fi

findings=0
finding() { printf 'VIOLATION: %s\n' "$1"; findings=$((findings + 1)); }

in_repo=0
if git -C "$TARGET" rev-parse --git-dir >/dev/null 2>&1; then
  repo_root="$(cd "$(git -C "$TARGET" rev-parse --show-toplevel)" && pwd)"
  # EC-1: git ls-files emits REPO-ROOT-relative paths; a subdirectory target
  # would either miss everything outside it or (pre-fix) silently scan nothing.
  # Scanning partial trees is never a valid "clean" verdict — refuse.
  [ "$TARGET" = "$repo_root" ] \
    || error "target is inside git repo but is not the repo root; run against: $repo_root"
  in_repo=1
fi

# --- Channel 1a: repo worktree corpus (gitleaks, project config) ----------------
[ -n "$REPO_CONFIG" ] || error ".gitleaks.toml not found relative to gate"
scan_out="$(mktemp)"; _tmp_files+=("$scan_out")
SCANDIR="$TARGET"
if [ "$in_repo" -eq 1 ]; then
  # The publishable boundary is git-tracked content: scan exactly the files git
  # would carry (tracked + untracked-non-ignored), never gitignored runtime
  # trees (node_modules, .pnpm-store, .agents, .worktrees, build outputs) whose
  # vendored material is out of the publishable surface by design.
  corpus="$(mktemp -d)"; _tmp_dirs+=("$corpus")
  corpus_manifest="$(mktemp)"; _tmp_files+=("$corpus_manifest")
  regular_manifest="$(mktemp)"; _tmp_files+=("$regular_manifest")
  if ! git -C "$TARGET" ls-files -co --exclude-standard -z > "$corpus_manifest"; then
    error "corpus incomplete: git entry listing failed"
  fi
  count=0
  regular_count=0
  symlink_count=0
  gitlink_count=0
  missing_count=0
  symlink_failed=0
  while IFS= read -r -d '' rel; do
    count=$((count + 1))
    src="$TARGET/$rel"
    dst="$corpus/$rel"
    if [ -L "$src" ]; then
      # EC-4: never dereference a tracked symlink. Git publishes only the link
      # text — scan exactly that.
      symlink_count=$((symlink_count + 1))
      mkdir -p "$(dirname "$dst")"
      if ! readlink -n -- "$src" > "$dst"; then
        symlink_failed=$((symlink_failed + 1))
      fi
    elif [ -f "$src" ]; then
      regular_count=$((regular_count + 1))
      printf '%s\0' "$rel" >> "$regular_manifest"
    else
      # Missing worktree files and submodule gitlinks are not materializable;
      # classify both and fail closed after the complete Git listing is counted.
      if git -C "$TARGET" ls-files --stage -- "$rel" | grep -q '^160000 '; then
        gitlink_count=$((gitlink_count + 1))
      else
        missing_count=$((missing_count + 1))
      fi
    fi
  done < "$corpus_manifest"
  [ "$count" -gt 0 ] || error "git corpus empty under $TARGET (vacuous scan refused)"
  [ "$gitlink_count" -eq 0 ] && [ "$missing_count" -eq 0 ] && [ "$symlink_failed" -eq 0 ] \
    || error "corpus incomplete: $count entries listed; $gitlink_count gitlink(s), $missing_count missing, $symlink_failed symlink read failure(s)"

  # Bound process startup while preserving arbitrary Git path bytes: xargs
  # receives NUL-delimited names and starts at most one cp per 128 files.
  if ! (cd "$TARGET" && xargs -0 -r -n 128 \
      cp --no-dereference --parents --target-directory="$corpus" -- < "$regular_manifest"); then
    error "corpus incomplete: batched regular-file copy failed ($regular_count regular entries)"
  fi
  materialized_count=0
  materialized_manifest="$(mktemp)"; _tmp_files+=("$materialized_manifest")
  if ! find "$corpus" -type f -print0 > "$materialized_manifest"; then
    error "corpus incomplete: materialized entry listing failed"
  fi
  while IFS= read -r -d '' _; do
    materialized_count=$((materialized_count + 1))
  done < "$materialized_manifest"
  [ "$materialized_count" -eq "$count" ] \
    || error "corpus incomplete: $count entries listed, $materialized_count materialized ($regular_count regular, $symlink_count symlink)"
  SCANDIR="$corpus"
fi
# Run from inside the scan dir: gitleaks allowlist paths are CWD-relative, so the
# scan must anchor at the scan root for the project exemptions (scripts/tests/,
# lockfiles, vendored trees) to apply exactly as the pre-commit hook applies them
# — planted fixtures scanned as their own root get no exemption.
scan_rc=0
( cd "$SCANDIR" && gitleaks dir --no-banner --redact=25 --config "$REPO_CONFIG" \
    --report-format json --report-path "$scan_out" . >/dev/null 2>&1 ) || scan_rc=$?
report_findings() {
  # Name each finding by rule + file (secret values are redacted by gitleaks).
  while IFS= read -r item; do
    finding "$1: $item"
  done < <(python3 -c '
import json, sys
for e in json.load(open(sys.argv[1])):
    print("%s in %s" % (e.get("RuleID", "?"), e.get("File", "?")))
' "$2" 2>/dev/null || echo '? (report unreadable)')
}
# gitleaks: 0 = no findings, 1 = leaks found, other = operational error
case "$scan_rc" in
  0) ;;
  1) report_findings "secret-content finding" "$scan_out" ;;
  *) error "gitleaks operational failure (rc=$scan_rc)" ;;
esac

# --- Channel 1b: git history (BH-2) --------------------------------------------
if [ "$in_repo" -eq 1 ]; then
  hist_out="$(mktemp)"; _tmp_files+=("$hist_out")
  hist_rc=0
  # gitleaks otherwise defaults to git log --all, which admits tool-owned
  # snapshot refs. These exact git-log selectors are the publishable boundary:
  # detached/current HEAD plus local branches, tags, and remote-tracking refs.
  history_log_opts='HEAD --branches --tags --remotes --full-history --diff-filter=tuxdb'
  ( cd "$TARGET" && gitleaks git --no-banner --redact=25 --config "$REPO_CONFIG" \
      --report-format json --report-path "$hist_out" \
      --log-opts="$history_log_opts" . >/dev/null 2>&1 ) || hist_rc=$?
  case "$hist_rc" in
    0) ;;
    1) report_findings "history secret-content finding" "$hist_out" ;;
    *) error "gitleaks history scan operational failure (rc=$hist_rc)" ;;
  esac
fi

# --- Channel 2: environment (skipped in CI mode — runner env is CI-owned) -------
dump="$(mktemp)"; _tmp_files+=("$dump")
if [ "$CI_MODE" -eq 0 ]; then
echo ".. sweep: environment channel"

if [ -n "$ENV_FILE" ]; then
  [ -f "$ENV_FILE" ] || error "env-file missing: $ENV_FILE"
  cat "$ENV_FILE" > "$dump"
else
  printenv > "$dump"
fi
# 2a: never-sanctioned token-bearing / credential-injection variable names
# (EC-5: tolerate `export ` prefix and leading whitespace — sourced-file format).
while IFS= read -r name; do
  finding "token-bearing or git-config-injecting environment variable set: $name"
done < <(sed -n 's/^[[:space:]]*\(export[[:space:]]\{1,\}\)\{0,1\}\(GH_TOKEN\|GITHUB_TOKEN\|GH_ENTERPRISE_TOKEN\|GIT_CONFIG_PARAMETERS\|GIT_CONFIG_COUNT\|GIT_ASKPASS\|SSH_ASKPASS\)[[:space:]]*=.*/\2/p' "$dump")
# 2b: token-shaped values under non-sanctioned names (BH-8). Values themselves
# are never printed.
while IFS= read -r line; do
  line="${line#"${line%%[![:space:]]*}"}"
  line="${line#export }"
  name="${line%%=*}"
  value="${line#*=}"
  case "$name" in
    EXPO_TOKEN|*_SHA256|*_SHA512|*_DIGEST|*_COMMIT|*PATH*|LS_COLORS) continue ;;
  esac
  if printf '%s' "$value" | grep -qE 'gh[pours]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}'; then
    finding "GitHub-token-shaped value persisted in environment variable: $name (value redacted)"
  fi
done < "$dump"
fi # CI_MODE=0 (channel 2)

# --- Channel 3: git configuration (local; global + system scopes, local-only in CI mode)
cfg="$(mktemp)"; _tmp_files+=("$cfg")
if [ -n "$GITCONFIG" ]; then
  [ -f "$GITCONFIG" ] || error "gitconfig missing: $GITCONFIG"
  cat "$GITCONFIG" > "$cfg"   # raw INI view
  # normalized view (keys lowercased, includes subsections)
  GIT_CONFIG_NOSYSTEM=1 git config --file "$GITCONFIG" --list >> "$cfg" 2>/dev/null || true
else
  if [ "$in_repo" -eq 1 ]; then
    git -C "$TARGET" config --local --list > "$cfg" 2>/dev/null || : > "$cfg"
  else
    : > "$cfg"
  fi
    if [ "$CI_MODE" -eq 0 ]; then
      git config --global --list >> "$cfg" 2>/dev/null || true
      # BH-12: system scope is writable at image build / by root processes — sweep it.
      GIT_CONFIG_NOSYSTEM= git config --system --list >> "$cfg" 2>/dev/null || true
    fi
fi

# 3a: credential embedded in ANY config value carrying a URL — remote urls and
# url.*.insteadOf / pushInsteadOf rewrites alike (BH-3a/EC: userinfo-in-URL form).
while IFS= read -r line; do
  case "$line" in
    *=*) key="${line%%=*}" ;;
    *) key="(raw config line)" ;;
  esac
  finding "credential embedded in git config value: ${key:-unknown} (redacted)"
done < <(grep -E '[a-zA-Z][a-zA-Z0-9+.-]*://[^/@[:space:]]+:[^/@[:space:]]+@' "$cfg" || true)

# 3b: credential helpers that ARE the secret or a shell function — helper values
# containing password/token/secret, or starting with '!' (arbitrary shell — the
# legacy VS Code bridge included) are never sanctioned. The ONLY sanctioned
# helper is the §4.4a canonical file-store on the credentials volume.
while IFS= read -r line; do
  value="${line#*=}"
  case "$value" in
    "store --file /home/node/.credentials/git-credentials"|"") continue ;;
  esac
  key="${line%%=*}"
  if printf '%s' "$value" | grep -qiE '^[[:space:]]*!|password|[A-Za-z]token|secret'; then
    finding "credential helper carries a secret/shell channel: ${key:-helper} (redacted)"
  fi
done < <(grep -E '(^credential\..*\.helper=|^credential\.helper=|^[[:space:]]*helper[[:space:]]*=)' "$cfg" || true)

# 3c: http.*.extraHeader — base64 Basic-auth headers are persisted credentials
# (BH-3c/EC-6). Presence alone is a finding; values never printed.
while IFS= read -r line; do
  case "$line" in
    *=*) key="${line%%=*}" ;;
    *) key="extraheader (raw config line)" ;;
  esac
  finding "credential persisted as HTTP extraHeader: $key (value redacted)"
done < <(grep -iE '^[[:space:]]*(http\..*\.extraheader|extraheader)[[:space:]]*=' "$cfg" || true)

# 3d: identity — only GitHub noreply emails permitted (both `git config --list`
# output and raw INI gitconfig files).
while IFS= read -r line; do
  email="${line#*=}"
  email="${email#"${email%%[![:space:]]*}"}"
  case "$email" in
    *@users.noreply.github.com) ;;
    *) finding "non-noreply git identity: $email" ;;
  esac
done < <(grep -E '^[[:space:]]*(user\.email|email)[[:space:]]*=' "$cfg" || true)

# --- Non-vacuity: a scan that touched nothing must not pass --------------------
if [ ! -e "$TARGET" ] || { [ -d "$TARGET" ] && [ -z "$(ls -A "$TARGET")" ]; }; then
  error "vacuous target (missing or empty): $TARGET"
fi

if [ "$findings" -ne 0 ]; then
  printf 'NO-SECRET-SWEEP: %d finding(s) under %s\n' "$findings" "$TARGET" >&2
  exit 1
fi
printf 'NO-SECRET-SWEEP: clean (%s)\n' "$TARGET"
