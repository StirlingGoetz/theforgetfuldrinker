#!/usr/bin/env bash
# theforgetfuldrinker commit gate — secret + PII scan of staged changes and commit metadata.
# Invoked by .githooks/pre-commit, .githooks/pre-merge-commit, and .githooks/prepare-commit-msg
# (cherry-picks). Fails closed: missing/ancient gitleaks, missing config, broken TMPDIR, and
# non-noreply commit identity all BLOCK the commit — never silently skip a security gate.
set -euo pipefail

REPO_ROOT="$(git rev-parse --show-toplevel)"

block() {
  echo "COMMIT BLOCKED: $1" >&2
  exit 1
}

SCAN_OUTPUT="$(mktemp 2>/dev/null)" \
  || block "cannot create a temp file (check TMPDIR='${TMPDIR:-/tmp}'); the gate cannot run safely."
STAGED_CONFIG="$(mktemp 2>/dev/null)" \
  || block "cannot create a temp file (check TMPDIR='${TMPDIR:-/tmp}'); the gate cannot run safely."
trap 'rm -f "$SCAN_OUTPUT" "$STAGED_CONFIG"' EXIT

# --- 1. Toolchain ---
command -v gitleaks >/dev/null 2>&1 \
  || block "gitleaks is not installed — the secret+PII gate cannot run. Install gitleaks >= 8 (the devcontainer provides it). Never bypass with --no-verify."
GL_MAJOR="$(gitleaks version 2>/dev/null | grep -oE '[0-9]+' | head -1 || true)"
[ -n "${GL_MAJOR:-}" ] && [ "$GL_MAJOR" -ge 8 ] \
  || block "gitleaks >= 8 required (found: ${GL_MAJOR:-unknown})."

# --- 2. Commit metadata identity (author + committer) — no personal email in history ---
# Explicit env overrides win (git semantics); otherwise parse git's resolved idents.
AUTHOR_EMAIL="${GIT_AUTHOR_EMAIL:-$(git var GIT_AUTHOR_IDENT 2>/dev/null | sed -n 's/.*<\([^>]*\)>.*/\1/p')}"
COMMITTER_EMAIL="${GIT_COMMITTER_EMAIL:-$(git var GIT_COMMITTER_IDENT 2>/dev/null | sed -n 's/.*<\([^>]*\)>.*/\1/p')}"
for who in "author:$AUTHOR_EMAIL" "committer:$COMMITTER_EMAIL"; do
  role="${who%%:*}"; email="${who#*:}"
  case "$email" in
    *@users.noreply.github.com) : ;;
    *) block "commit metadata PII: $role email '${email:-<unresolved>}' is not a GitHub noreply address. Set repo-local identity: git config user.email '<you>@users.noreply.github.com'" ;;
  esac
done

# --- 3. Gate-config integrity (staged, not just worktree) ---
# The scan MUST run against a config that still contains the project rules — this blocks
# the single-commit self-disarm attack (weaken config + plant a violation together).
# Uses the STAGED .gitleaks.toml (index), so partial-staging tricks can't substitute content.
git show :.gitleaks.toml >"$STAGED_CONFIG" 2>/dev/null \
  || block ".gitleaks.toml is missing from the index (deleted or never added) — the gate config must be in every commit."
for sentinel in 'useDefault = true' 'id = "pii-personal-email"' 'id = "aws-access-key-id"'; do
  grep -qF "$sentinel" "$STAGED_CONFIG" \
    || block ".gitleaks.toml (staged) is missing required sentinel: $sentinel — self-disarm protection."
done
if git diff --cached --name-only | grep -q '^\.githooks/'; then
  git show :.githooks/secret-pii-gate.sh 2>/dev/null | grep -q 'gitleaks protect --staged' \
    || block "staged .githooks/secret-pii-gate.sh no longer invokes 'gitleaks protect --staged' — self-disarm protection."
fi

# --- 4. Content scan (staged content, findings named, values redacted) ---
set +e
gitleaks protect --staged --config "$STAGED_CONFIG" --redact --verbose >"$SCAN_OUTPUT" 2>&1
GL_EXIT=$?
set -e

if [ "$GL_EXIT" -eq 0 ]; then
  exit 0
fi
if [ "$GL_EXIT" -ne 1 ]; then
  block "gitleaks itself failed (exit $GL_EXIT) — gate infrastructure error, not a finding: $(tail -1 "$SCAN_OUTPUT")"
fi
echo "COMMIT BLOCKED: secret or PII finding(s) in staged changes (values redacted):" >&2
grep -E "^Finding:|^RuleID:|^File:|^Line:" "$SCAN_OUTPUT" >&2 || cat "$SCAN_OUTPUT" >&2
echo "" >&2
echo "Remove the finding and re-stage. False positive? Raise it — do NOT bypass with --no-verify." >&2
exit 1
