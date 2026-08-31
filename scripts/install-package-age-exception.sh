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
readonly VERIFIER="${ROOT}/.devcontainer/verify-devcontainer-tool-pin.js"
readonly EXPECTED_ELIGIBILITY_AT='2026-09-05T00:21:52.405Z'

fail() { printf 'ERROR: %s\n' "$*" >&2; exit 1; }
[[ $# -eq 1 && "${SPEC}" == "${EXPECTED_SPEC}" ]] || fail "usage: pnpm run deps:install-age-exception -- ${EXPECTED_SPEC}"
for command in flock jq node pnpm rg sha256sum; do command -v "${command}" >/dev/null || fail "missing required command: ${command}"; done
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
[[ "${expires}" == "${EXPECTED_ELIGIBILITY_AT}" ]] || fail "T3 release-age eligibility timestamp drifted"
expires_epoch="$(date -u -d "${expires}" +%s)"
(( now < expires_epoch )) || fail "T3 release-age exception is expired"
[[ "$(jq '[.exceptions[] | select(.package=="t3" and .version=="0.0.36")] | length' "${RECORD}")" == 1 ]] || fail "expected exactly one T3 exception"
readonly SELECTOR='.exceptions[] | select(.package=="t3" and .version=="0.0.36")'
[[ "$(jq -r "(${SELECTOR}).authorizationMode" "${RECORD}")" == solo-maintainer ]] || fail "authorization mode drifted"
[[ "$(jq -r "(${SELECTOR}).registryIntegrity.integrity" "${RECORD}")" == "${EXPECTED_INTEGRITY}" ]] || fail "registry integrity drifted"
[[ "$(jq -r "(${SELECTOR}).provenance.status" "${RECORD}")" == verified ]] || fail "verified provenance is required"
[[ "$(jq -r "(${SELECTOR}).provenance.repositoryId" "${RECORD}")" == 1153130349 ]] || fail "upstream repository identity drifted"
[[ "$(jq -r "(${SELECTOR}).provenance.repositoryOwnerId" "${RECORD}")" == 89191727 ]] || fail "upstream owner identity drifted"
auth_ref="$(jq -er "(${SELECTOR}).soloMaintainerAuthorization.authorizationReference" "${RECORD}")"
[[ "${auth_ref}" =~ ^https://github.com/StirlingGoetz/theforgetfuldrinker/pull/[0-9]+#issuecomment-[0-9]+$ ]] || fail "durable project 015 owner authorization is missing"
lock_ref="$(jq -er "(${SELECTOR}).soloMaintainerAuthorization.lockReview.reviewReference" "${RECORD}")"
[[ "${lock_ref}" != "${auth_ref}" ]] || fail "pre-resolution and lock-review references must be distinct"
for native_spec in msgpackr-extract@3.0.4 node-pty@1.1.0; do
  native_name="${native_spec%@*}"
  native_version="${native_spec##*@}"
  native_selector="(${SELECTOR}).transitiveInstallScripts[] | select(.package==\"${native_name}\" and .version==\"${native_version}\")"
  [[ "$(jq "[${native_selector}] | length" "${RECORD}")" == 1 ]] || fail "expected one native authorization for ${native_spec}"
  [[ "$(jq -r "(${native_selector}).authorizedBy" "${RECORD}")" == StirlingGoetz ]] || fail "native lifecycle owner authorization is missing for ${native_spec}"
  [[ "$(jq -r "(${native_selector}).expiresAt" "${RECORD}")" == "${expires}" ]] || fail "native lifecycle expiry drifted for ${native_spec}"
  script_ref="$(jq -er "(${native_selector}).authorizationReference" "${RECORD}")"
  [[ "${script_ref}" =~ ^https://github.com/StirlingGoetz/theforgetfuldrinker/pull/[0-9]+#issuecomment-[0-9]+$ ]] || fail "durable native lifecycle authorization is missing"
done
[[ -x "${VERIFIER}" ]] || fail "missing executable lock verifier"

tmp="$(mktemp -d "${TMPDIR:-/tmp}/forgetfuldrinker-t3-resolve.XXXXXX")"
snapshot="$(mktemp "${TMPDIR:-/tmp}/forgetfuldrinker-t3-lock.XXXXXX")"
lock_candidate="${LOCK}.new.$$"
lock_existed=false
restore=true
cleanup() {
  if [[ "${restore}" == true ]]; then
    if [[ "${lock_existed}" == true ]]; then cp -- "${snapshot}" "${LOCK}"; else rm -f -- "${LOCK}"; fi
  fi
  rm -rf -- "${tmp}"
  rm -f -- "${snapshot}"
  rm -f -- "${lock_candidate}"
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
node "${VERIFIER}" "${TOOLS}/package.json" "${tmp}/pnpm-lock.yaml" "${TOOLS}/pnpm-workspace.yaml" "${RECORD}" "${EXPECTED_SPEC}"
node - "${tmp}/pnpm-lock.yaml" "${RECORD}" <<'NODE'
const fs = require('node:fs');
const crypto = require('node:crypto');
const lock = fs.readFileSync(process.argv[2], 'utf8');
const record = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));
const matches = record.exceptions.filter((entry) => entry.package === 't3' && entry.version === '0.0.36');
if (matches.length !== 1) process.exit(1);
const exception = matches[0];
const packagesBlock = lock.split('\npackages:\n')[1]?.split('\nsnapshots:\n')[0] ?? '';
const actual = [...new Set([...packagesBlock.matchAll(/^  (?:'([^'\r\n]+)'|([^\s':][^:\r\n]*)):\s*$/gm)].map((match) => match[1] ?? match[2]))].sort();
const expected = [...exception.transitiveDelta.added].sort();
if (JSON.stringify(actual) !== JSON.stringify(expected)) process.exit(1);
const digest = crypto.createHash('sha256').update(lock).digest('hex');
const review = exception.soloMaintainerAuthorization?.lockReview;
if (review?.lockSha256 !== digest || review?.conclusion !== 'approved') process.exit(1);
if (!/^https:\/\/github\.com\/StirlingGoetz\/theforgetfuldrinker\/pull\/\d+#issuecomment-\d+$/.test(review.reviewReference ?? '')) process.exit(1);
if (typeof review.evidence !== 'string' || review.evidence.length < 40) process.exit(1);
NODE
install -m 0644 -- "${tmp}/pnpm-lock.yaml" "${lock_candidate}"
mv -f -- "${lock_candidate}" "${LOCK}"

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
