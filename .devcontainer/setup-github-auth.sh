#!/usr/bin/env bash
# One-time GitHub authentication for the project-only fd-github-creds volume.
# A new token is read without echo, passed only over stdin, and never printed.
# Re-running without arguments first verifies the already-stored token, allowing
# repository access to be corrected on GitHub without pasting the token again.
set -euo pipefail

# Thaw the frozen canonical global gitconfig (gitconfig-lock.sh) before the
# persistence block and re-freeze on every exit path — the re-freeze is
# idempotent even if post-create already froze it, so no early-exit branch
# (volume preflight, network failure, bad token) leaves the lock writable.
# shellcheck source=.devcontainer/gitconfig-lock.sh
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" >/dev/null 2>&1 && pwd)/gitconfig-lock.sh"

readonly CREDS_DIR="${FD_CREDENTIALS_DIR:-/home/node/.credentials}"
readonly GH_DIR="${CREDS_DIR}/gh"
readonly STORE_FILE="${CREDS_DIR}/git-credentials"
readonly STORE_HELPER="store --file ${STORE_FILE}"
readonly EXPECTED_VOLUME="${FD_EXPECTED_CREDENTIAL_SOURCE:-fd-github-creds}"
readonly API_ROOT="${FD_GITHUB_API_ROOT:-https://api.github.com}"
readonly REPOSITORY="StirlingGoetz/theforgetfuldrinker"

GCFG="${GIT_CONFIG_GLOBAL:-$HOME/.gitconfig}"
gitconfig_thaw "$GCFG"
trap 'gitconfig_freeze "$GCFG"' EXIT

usage() {
  printf '%s\n' \
    'Usage: bash .devcontainer/setup-github-auth.sh [--replace]' \
    '  no argument: verify the stored token first; prompt only if none exists' \
    '  --replace:   replace the stored token using one hidden prompt'
}

case "${1:-}" in
  "") ;;
  --replace) ;;
  -h|--help) usage; exit 0 ;;
  *) usage >&2; exit 2 ;;
esac

if [[ "${GH_CONFIG_DIR:-}" != "$GH_DIR" ]] || ! findmnt -T "$CREDS_DIR" -n -o SOURCE 2>/dev/null | grep -qF "$EXPECTED_VOLUME"; then
  printf '%s\n' \
    'The project credential volume is not mounted yet.' \
    'Run “Dev Containers: Rebuild Container”, return here, then run this command again.' >&2
  exit 1
fi

mkdir -p "$GH_DIR"
touch "$STORE_FILE"
chmod 700 "$CREDS_DIR" "$GH_DIR"
chmod 600 "$STORE_FILE"

token=""
token_source="new"
if [[ "${1:-}" != "--replace" ]] && token="$(gh auth token --hostname github.com 2>/dev/null)" && [[ -n "$token" ]]; then
  token_source="stored"
  printf '%s\n' 'Checking the GitHub token already stored in fd-github-creds…'
else
  printf '%s\n' \
    "Paste the fine-grained GitHub token for ${REPOSITORY}." \
    'The input is hidden; press Enter when finished.'
  IFS= read -r -s token
  printf '\n'
  if [[ -z "$token" ]]; then
    printf '%s\n' 'No token was entered; nothing changed.' >&2
    exit 1
  fi
fi

api_get() {
  local path="$1"
  local response
  response="$(
    printf 'header = "Authorization: Bearer %s"\n' "$token" \
      | curl -sS -K - \
          -H 'Accept: application/vnd.github+json' \
          -H 'X-GitHub-Api-Version: 2022-11-28' \
          -w '\n%{http_code}' \
          "${API_ROOT}${path}"
  )" || return 1
  API_STATUS="${response##*$'\n'}"
  API_BODY="${response%$'\n'*}"
}

printf '%s\n' 'Verifying account, repository selection, and write access…'
if ! api_get '/user'; then
  unset token
  printf '%s\n' 'Could not reach GitHub. The stored credential was not changed; try again when the connection is available.' >&2
  exit 1
fi
if [[ "$API_STATUS" != "200" ]]; then
  unset token
  printf '%s\n' 'GitHub rejected this token. Use --replace with a valid fine-grained token.' >&2
  exit 1
fi
if [[ "$(jq -r '.login // empty' <<<"$API_BODY")" != "StirlingGoetz" ]]; then
  unset token
  printf '%s\n' 'This token belongs to a different GitHub account. Use --replace with the StirlingGoetz token.' >&2
  exit 1
fi

if ! api_get "/repos/${REPOSITORY}"; then
  unset token
  printf '%s\n' 'Could not reach GitHub. The stored credential was not changed; try again when the connection is available.' >&2
  exit 1
fi
if [[ "$API_STATUS" == "404" ]]; then
  unset token
  printf '%s\n' \
    "GitHub accepted the token, but it cannot access ${REPOSITORY}." \
    'Open https://github.com/settings/personal-access-tokens, edit “forgetfuldrinker-devcontainer”,' \
    'set Repository access to “Only select repositories”, select “theforgetfuldrinker”, and save.' \
    'Then run this same command again. You will not need to paste the token again.' >&2
  exit 1
fi
if [[ "$API_STATUS" != "200" ]]; then
  unset token
  printf 'GitHub repository verification failed with HTTP %s; the stored credential was not changed.\n' "$API_STATUS" >&2
  exit 1
fi
if [[ "$(jq -r '.permissions.push // false' <<<"$API_BODY")" != "true" ]]; then
  unset token
  printf '%s\n' \
    "The token can read ${REPOSITORY}, but it does not have write access." \
    'Edit the token and set repository permission “Contents” to “Read and write”, save, then rerun this command.' >&2
  exit 1
fi
unset API_BODY API_STATUS

# Validation passed. Only now persist/replace the credential in both clients.
git config --global --unset-all credential.helper 2>/dev/null || true
while IFS= read -r scoped_key; do
  git config --global --unset-all "$scoped_key" 2>/dev/null || true
done < <(git config --global --get-regexp '^credential\..*\.helper$' 2>/dev/null | awk '{print $1}' || true)
git config --global credential.helper "$STORE_HELPER"

if [[ "$token_source" == "new" ]]; then
  if ! printf '%s' "$token" | gh auth login --hostname github.com --git-protocol https --with-token; then
    unset token
    printf '%s\n' 'GitHub CLI could not store the validated token; no git credential was written.' >&2
    exit 1
  fi
fi

# gh may adjust git integration during login; make the project-only helper the
# final effective global setting before approving the HTTPS credential.
git config --global --unset-all credential.helper 2>/dev/null || true
git config --global credential.helper "$STORE_HELPER"
printf 'protocol=https\nhost=github.com\nusername=StirlingGoetz\npassword=%s\n\n' "$token" | git credential approve
unset token

printf '%s\n' 'Running final GitHub CLI and Git checks…'
gh auth status --hostname github.com >/dev/null
GIT_TERMINAL_PROMPT=0 git ls-remote origin >/dev/null

printf '%s\n' \
  'GitHub authentication is ready.' \
  'The token is stored only in the project-specific fd-github-creds Docker volume.'
