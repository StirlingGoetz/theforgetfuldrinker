#!/usr/bin/env bash
# scripts/gates/check-no-secrets.sh — Story 1.3 AC3 no-secret sweep.
# Committed, repeatable sweep proving no secret/PII is persisted outside the
# sanctioned channels. Channels checked:
#   1. repo tree content     — gitleaks (repo config: defaults + project PII rules)
#   2. environment           — token-bearing variable names (GH_TOKEN et al.)
#   3. git configuration     — credential-embedded remote URLs, non-noreply identity
# The fd-github-creds volume (/home/node/.credentials) is the ONLY sanctioned
# secret location; it is excluded from the tree scan (lives outside the repo)
# and its contents are never read by this gate.
#
# Usage: check-no-secrets.sh [target-root] [--env-file FILE] [--gitconfig FILE]
# Exit: 0 clean · 1 findings (VIOLATION: lines) · 2 operational error / vacuity.
set -uo pipefail

GATE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
REPO_CONFIG=""
for candidate in "$GATE_DIR/../.gitleaks.toml" "$GATE_DIR/.gitleaks.toml"; do
  if [ -f "$candidate" ]; then REPO_CONFIG="$(cd "$(dirname "$candidate")" && pwd)/.gitleaks.toml"; break; fi
done

TARGET=""
ENV_FILE=""
GITCONFIG=""
while [ $# -gt 0 ]; do
  case "$1" in
    --env-file) ENV_FILE="$2"; shift 2 ;;
    --gitconfig) GITCONFIG="$2"; shift 2 ;;
    -*) echo "unknown flag: $1" >&2; exit 2 ;;
    *) [ -z "$TARGET" ] && TARGET="$1" || { echo "unexpected arg: $1" >&2; exit 2; }; shift ;;
  esac
done
TARGET="${TARGET:-.}"
[ -d "$TARGET" ] || { echo "ERROR: target root missing: $TARGET" >&2; exit 2; }
TARGET="$(cd "$TARGET" && pwd)"

findings=0
finding() { printf 'VIOLATION: %s\n' "$1"; findings=$((findings + 1)); }

# --- Channel 1: repo content (gitleaks, project config) ------------------------
[ -n "$REPO_CONFIG" ] || { echo "ERROR: .gitleaks.toml not found relative to gate" >&2; exit 2; }
scan_out="$(mktemp)"
scan_rc=0
SCANDIR="$TARGET"
corpus=""
if git -C "$TARGET" rev-parse --git-dir >/dev/null 2>&1; then
  # The publishable boundary is git-tracked content: scan exactly the files git
  # would carry (tracked + untracked-non-ignored), never gitignored runtime
  # trees (node_modules, .pnpm-store, .agents, .worktrees, build outputs) whose
  # vendored material is out of the publishable surface by design.
  corpus="$(mktemp -d)"
  count=0
  while IFS= read -r -d '' rel; do
    count=$((count + 1))
    mkdir -p "$corpus/$(dirname "$rel")"
    cp -- "$TARGET/$rel" "$corpus/$rel"
  done < <(git -C "$TARGET" ls-files -co --exclude-standard -z)
  if [ "$count" -eq 0 ]; then
    echo "ERROR: git corpus empty under $TARGET (vacuous scan refused)" >&2
    rm -rf "$corpus" "$scan_out"; exit 2
  fi
  SCANDIR="$corpus"
fi
# Run from inside the scan dir: gitleaks allowlist paths are CWD-relative, so the
# scan must anchor at the scan root for the project exemptions (scripts/tests/,
# lockfiles, vendored trees) to apply exactly as the pre-commit hook applies them
# — planted fixtures scanned as their own root get no exemption.
( cd "$SCANDIR" && gitleaks dir --no-banner --redact=25 --config "$REPO_CONFIG" \
    --report-format json --report-path "$scan_out" . >/dev/null 2>&1 ) || scan_rc=$?
[ -n "$corpus" ] && rm -rf "$corpus"
# gitleaks: 0 = no findings, 1 = leaks found, other = operational error
case "$scan_rc" in
  0) ;;
  1)
    # Name each finding by rule + file (secret values are redacted by gitleaks).
    while IFS= read -r item; do
      finding "secret-content finding: $item"
    done < <(python3 -c '
import json, sys
for e in json.load(open(sys.argv[1])):
    print("%s in %s" % (e.get("RuleID", "?"), e.get("File", "?")))
' "$scan_out" 2>/dev/null || echo '? (report unreadable)')
    ;;
  *) echo "ERROR: gitleaks operational failure (rc=$scan_rc)" >&2; rm -f "$scan_out"; exit 2 ;;
esac
rm -f "$scan_out"

# --- Channel 2: environment variable names -------------------------------------
dump="$(mktemp)"
if [ -n "$ENV_FILE" ]; then
  [ -f "$ENV_FILE" ] || { echo "ERROR: env-file missing: $ENV_FILE" >&2; rm -f "$dump"; exit 2; }
  cat "$ENV_FILE" > "$dump"
else
  printenv > "$dump"
fi
while IFS= read -r name; do
  finding "token-bearing environment variable set: $name"
done < <(sed -n 's/^\(GH_TOKEN\|GITHUB_TOKEN\|GH_ENTERPRISE_TOKEN\)=.*/\1/p' "$dump")
rm -f "$dump"

# --- Channel 3: git configuration ----------------------------------------------
cfg="$(mktemp)"
if [ -n "$GITCONFIG" ]; then
  [ -f "$GITCONFIG" ] || { echo "ERROR: gitconfig missing: $GITCONFIG" >&2; rm -f "$cfg"; exit 2; }
  cat "$GITCONFIG" > "$cfg"
elif git -C "$TARGET" rev-parse --git-dir >/dev/null 2>&1; then
  git -C "$TARGET" config --local --list > "$cfg" 2>/dev/null || : > "$cfg"
  git config --global --list >> "$cfg" 2>/dev/null || true
else
  : > "$cfg"
fi
# credential embedded in a remote URL (scheme://user:pass@host)
while IFS= read -r line; do
  value="${line#*=}"
  finding "credential embedded in git remote URL: ${value%%@*}@..."
done < <(grep -E 'url[[:space:]]*=[[:space:]]*[^[:space:]]*://[^/@[:space:]]+:[^/@[:space:]]+@' "$cfg")
# identity: only GitHub noreply emails permitted (both `git config --list`
# output and raw INI gitconfig files)
while IFS= read -r line; do
  email="${line#*=}"
  email="${email#"${email%%[![:space:]]*}"}"
  case "$email" in
    *@users.noreply.github.com) ;;
    *) finding "non-noreply git identity: $email" ;;
  esac
done < <(grep -E '^[[:space:]]*(user\.email|email)[[:space:]]*=' "$cfg")
rm -f "$cfg"

# --- Non-vacuity: a scan that touched nothing must not pass --------------------
if [ ! -e "$TARGET" ] || { [ -d "$TARGET" ] && [ -z "$(ls -A "$TARGET")" ]; }; then
  echo "ERROR: vacuous target (missing or empty): $TARGET" >&2
  exit 2
fi

if [ "$findings" -ne 0 ]; then
  printf 'NO-SECRET-SWEEP: %d finding(s) under %s\n' "$findings" "$TARGET" >&2
  exit 1
fi
printf 'NO-SECRET-SWEEP: clean (%s)\n' "$TARGET"
