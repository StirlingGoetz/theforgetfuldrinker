#!/usr/bin/env bash
# One-purpose resolver for the provenance-reviewed T3 0.0.36 devcontainer tool.
set -euo pipefail
umask 077

if [[ "${1:-}" == "--" ]]; then
  shift
fi

readonly SPEC="${1:-}"
readonly EXPECTED_SPEC="t3@0.0.36"
readonly ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
readonly TOOLS="${ROOT}/.devcontainer/tools"
readonly RECORD="${ROOT}/.package-age-exceptions.json"
readonly LOCK="${TOOLS}/pnpm-lock.yaml"
readonly EXPECTED_INTEGRITY='sha512-q4Pm/6RoD2JmbXCVipS+sypKJ5Iu7jZCShamaInK75/l+sXSZQHa+rN5egZWKGgBz8QQgBMcaNRQvqOAcddjkQ=='

fail() { printf 'ERROR: %s\n' "$*" >&2; exit 1; }
[[ $# -eq 1 && "${SPEC}" == "${EXPECTED_SPEC}" ]] || fail "usage: pnpm run deps:install-age-exception -- ${EXPECTED_SPEC}"
for command in flock jq node pnpm sha256sum; do command -v "${command}" >/dev/null || fail "missing required command: ${command}"; done
for file in "${RECORD}" "${TOOLS}/package.json" "${TOOLS}/pnpm-workspace.yaml"; do [[ -f "${file}" ]] || fail "missing required file: ${file}"; done

exec 9>"${TMPDIR:-/tmp}/forgetfuldrinker-t3-age-exception.lock"
flock -n 9 || fail "another guarded T3 resolution is active"

node - "${TOOLS}/package.json" <<'NODE'
const fs = require('node:fs');
const manifest = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
if (manifest.private !== true || manifest.dependencies?.t3 !== '0.0.36') process.exit(1);
if (Object.keys(manifest.dependencies).join(',') !== 't3') process.exit(1);
const built = [...(manifest.onlyBuiltDependencies ?? [])].sort();
if (built.join(',') !== 'msgpackr-extract,node-pty') process.exit(1);
NODE

now="$(date -u +%s)"
expires="$(jq -er '.exceptions[] | select(.package=="t3" and .version=="0.0.36") | .expiresAt' "${RECORD}")"
expires_epoch="$(date -u -d "${expires}" +%s)"
(( now < expires_epoch )) || fail "T3 release-age exception is expired"
[[ "$(jq '[.exceptions[] | select(.package=="t3" and .version=="0.0.36")] | length' "${RECORD}")" == 1 ]] || fail "expected exactly one T3 exception"
[[ "$(jq -r '.exceptions[0].authorizationMode' "${RECORD}")" == solo-maintainer ]] || fail "authorization mode drifted"
[[ "$(jq -r '.exceptions[0].registryIntegrity.integrity' "${RECORD}")" == "${EXPECTED_INTEGRITY}" ]] || fail "registry integrity drifted"
[[ "$(jq -r '.exceptions[0].provenance.status' "${RECORD}")" == verified ]] || fail "verified provenance is required"
[[ "$(jq -r '.exceptions[0].provenance.repositoryId' "${RECORD}")" == 1153130349 ]] || fail "upstream repository identity drifted"
[[ "$(jq -r '.exceptions[0].provenance.repositoryOwnerId' "${RECORD}")" == 89191727 ]] || fail "upstream owner identity drifted"
auth_ref="$(jq -er '.exceptions[0].soloMaintainerAuthorization.authorizationReference' "${RECORD}")"
[[ "${auth_ref}" =~ ^https://github.com/StirlingGoetz/theforgetfuldrinker/pull/[0-9]+#issuecomment-[0-9]+$ ]] || fail "durable project 015 owner authorization is missing"
for index in 0 1; do
  [[ "$(jq -r ".exceptions[0].transitiveInstallScripts[${index}].authorizedBy" "${RECORD}")" == StirlingGoetz ]] || fail "native lifecycle owner authorization is missing"
  script_ref="$(jq -er ".exceptions[0].transitiveInstallScripts[${index}].authorizationReference" "${RECORD}")"
  [[ "${script_ref}" =~ ^https://github.com/StirlingGoetz/theforgetfuldrinker/pull/[0-9]+#issuecomment-[0-9]+$ ]] || fail "durable native lifecycle authorization is missing"
done

tmp="$(mktemp -d "${TMPDIR:-/tmp}/forgetfuldrinker-t3-resolve.XXXXXX")"
snapshot="$(mktemp "${TMPDIR:-/tmp}/forgetfuldrinker-t3-lock.XXXXXX")"
lock_existed=false
restore=true
cleanup() {
  if [[ "${restore}" == true ]]; then
    if [[ "${lock_existed}" == true ]]; then cp -- "${snapshot}" "${LOCK}"; else rm -f -- "${LOCK}"; fi
  fi
  rm -rf -- "${tmp}"
  rm -f -- "${snapshot}"
}
trap cleanup EXIT HUP INT TERM
if [[ -f "${LOCK}" ]]; then cp -- "${LOCK}" "${snapshot}"; lock_existed=true; fi
cp -- "${TOOLS}/package.json" "${TOOLS}/pnpm-workspace.yaml" "${tmp}/"
printf '\nminimumReleaseAgeExclude:\n  - t3@0.0.36\n' >>"${tmp}/pnpm-workspace.yaml"

pnpm --dir "${tmp}" install --lockfile-only --ignore-scripts
[[ -f "${tmp}/pnpm-lock.yaml" ]] || fail "guarded resolution produced no lockfile"
grep -qF 't3@0.0.36' "${tmp}/pnpm-lock.yaml" || fail "T3 is absent from resolved lock"
grep -qF "integrity: ${EXPECTED_INTEGRITY}" "${tmp}/pnpm-lock.yaml" || fail "T3 lock integrity differs from reviewed registry integrity"
if rg -n 'minimumReleaseAgeExclude' "${tmp}/pnpm-lock.yaml" >/dev/null; then fail "temporary exclusion leaked into lockfile"; fi
cp -- "${tmp}/pnpm-lock.yaml" "${LOCK}"

# Frozen install runs no code; only the two separately authorized native packages
# are rebuilt explicitly after the complete lock has been reviewed structurally.
pnpm --dir "${tmp}" install --frozen-lockfile --ignore-scripts
pnpm --dir "${tmp}" rebuild msgpackr-extract node-pty
[[ "$(node "${tmp}/node_modules/t3/dist/bin.mjs" --version)" == 't3 v0.0.36' ]] || fail "installed T3 version mismatch"
chmod 0644 "${LOCK}"
restore=false
printf 'Guarded resolution complete: %s\n' "${SPEC}"
printf 'Lock SHA-256: '
sha256sum "${LOCK}" | cut -d ' ' -f1
