#!/usr/bin/env bash
# ATDD gate — Story 1.3 AC3 (+ risk R-003): no-secret sweep.
# The sweep gate must be committed, repeatable, green on the clean repo, and
# red-with-named-findings on every planted channel shape (persisted token file,
# token-bearing env incl. `export `-prefixed and git-config-injecting names,
# credential-embedded remote URL, helper-carried secrets, HTTP extraHeader,
# credentialed insteadOf rewrites, git-history leaks). Subdirectory targets and
# symlink evasions are regression-armed. Never a vacuous pass.
set -uo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
TEST_NAME="AC3 no-secret sweep"
cd "$REPO_ROOT"

source "$REPO_ROOT/scripts/tests/lib/expect.sh"

GATE="$REPO_ROOT/scripts/gates/check-no-secrets.sh"
FX="$REPO_ROOT/scripts/tests/fixtures"

# --- Gate passes on the clean repository ---------------------------------------
expect_pass "$GATE" "$REPO_ROOT" "sweep green on clean repo"

# --- Planted fixtures must fail with named findings -----------------------------
# The fixture lives inside this repo; EC-1 refuses subdirectory-of-repo targets,
# so scan a copied standalone root (the pre-commit exemption does not follow it).
planted="$(mktemp -d)"
trap 'rm -rf "$planted"' EXIT
cp -r "$FX/secrets-repo-bad/." "$planted/"
expect_fail_named "$GATE" "$planted" "post-create-poisoned.sh" \
  "persisted EAS token in a tracked file must be caught (finding names the file)"
rm -rf "$planted"
trap - EXIT

if [ -x "$GATE" ]; then
  # env channel: token-bearing variable names
  if out="$(bash "$GATE" "$REPO_ROOT" --env-file "$FX/secrets-env.env" 2>&1)"; then
    FAILURES+=("env-channel plant: sweep passed with GH_TOKEN/GITHUB_TOKEN planted in env")
  else
    printf '%s' "$out" | grep -qF "GH_TOKEN" \
      || FAILURES+=("env-channel failure does not name GH_TOKEN")
    printf '%s' "$out" | grep -qF "GITHUB_TOKEN" \
      || FAILURES+=("env-channel failure does not name GITHUB_TOKEN")
  fi

  # env channel (EC-5/BH-8): `export `-prefixed names + git-config-injecting names
  if out="$(bash "$GATE" "$REPO_ROOT" --env-file "$FX/secrets-env-export.env" 2>&1)"; then
    FAILURES+=("env-channel plant: sweep passed with export-prefixed GH_TOKEN / GIT_CONFIG_PARAMETERS planted")
  else
    printf '%s' "$out" | grep -qF "GH_TOKEN" \
      || FAILURES+=("export-prefixed GH_TOKEN not caught (EC-5)")
    printf '%s' "$out" | grep -qF "GIT_CONFIG_PARAMETERS" \
      || FAILURES+=("GIT_CONFIG_PARAMETERS env-injected helper not caught (BH-8)")
  fi

  # git-config channel: credential embedded in a remote URL
  if out="$(bash "$GATE" "$REPO_ROOT" --gitconfig "$FX/secrets-gitconfig" 2>&1)"; then
    FAILURES+=("gitconfig-channel plant: sweep passed with credential-embedded remote URL")
  else
    printf '%s' "$out" | grep -qiE "credential|token|url" \
      || FAILURES+=("gitconfig-channel failure does not name the credential URL finding: $(printf '%s' "$out" | head -3)")
  fi

  # git-config channel (BH-3/EC-6): helper-carried secret, extraHeader, insteadOf
  if out="$(bash "$GATE" "$REPO_ROOT" --gitconfig "$FX/secrets-gitconfig-evil" 2>&1)"; then
    FAILURES+=("gitconfig evasions: sweep passed with helper-secret/extraHeader/insteadOf-evasion planted")
  else
    printf '%s' "$out" | grep -qi "helper" \
      || FAILURES+=("helper-carried secret helper not caught (BH-3a)")
    printf '%s' "$out" | grep -qi "extraheader" \
      || FAILURES+=("HTTP extraHeader credential not caught (BH-3c/EC-6)")
    printf '%s' "$out" | grep -qi "insteadof\|credential embedded" \
      || FAILURES+=("credentialed url.insteadOf rewrite not caught (BH-3b)")
  fi

  # non-vacuity: an empty target must not pass as clean
  empty="$(mktemp -d)"
  if bash "$GATE" "$empty" >/dev/null 2>&1; then
    FAILURES+=("sweep passed vacuously on an empty target root")
  fi
  rm -rf "$empty"

  # --- Scratch-repo arms (operational correctness + evasion regression) --------
  scratch="$(mktemp -d)"
  trap 'rm -rf "$scratch"' EXIT

  # EC-1: a subdirectory inside a repo must be REFUSED (rc 2, named), not
  # silently scanned empty.
  mkdir -p "$scratch/proj/sub"
  ( cd "$scratch/proj" && git init -q && git config user.email tfd@users.noreply.github.com \
      && git config user.name tfd && echo benign > sub/clean.txt && git add . && git commit -qm init )
  if out="$(bash "$GATE" "$scratch/proj/sub" 2>&1)"; then
    FAILURES+=("sweep accepted a subdirectory-of-repo target (EC-1)")
  else
    printf '%s' "$out" | grep -qi "repo root" \
      || FAILURES+=("subdirectory refusal message does not name the repo-root requirement (EC-1): $(printf '%s' "$out" | head -2)")
  fi

  # BH-2: a secret committed then "removed" lives on in history — must be caught.
  mkdir -p "$scratch/history"
  ( cd "$scratch/history" && git init -q && git config user.email tfd@users.noreply.github.com \
      && git config user.name tfd \
      && printf 'export EXPO_TOKEN="kQ8m2Zp4Rv7Nx1Lw6Tg3Hs5Yb9Ue0Ca2"\n' > leak.sh \
      && git add . && git commit -qm 'add token' && git rm -q leak.sh && git commit -qm 'delete token' \
      && echo benign > README.md && git add . && git commit -qm benign )
  if out="$(bash "$GATE" "$scratch/history" 2>&1)"; then
    FAILURES+=("history leak: sweep passed with a token present only in git history (BH-2)")
  else
    printf '%s' "$out" | grep -q "leak.sh" \
      || FAILURES+=("history finding does not name the leaked file (BH-2): $(printf '%s' "$out" | head -3)")
  fi

  # SEC-PII-HIST-1: deleted generated WDS fixtures may contain synthetic role
  # emails. Only the two exact root paths are exempt; nested lookalikes stay red.
  mkdir -p "$scratch/wds-history/_bmad/wds/data/agent-guides/saga"
  mkdir -p "$scratch/wds-history/_bmad/wds/skills/shared"
  ( cd "$scratch/wds-history" && git init -q && git config user.email tfd@users.noreply.github.com \
      && git config user.name tfd \
      && printf 'role: generated.role@fixture.invalid\n' > _bmad/wds/data/agent-guides/saga/seo-strategy-guide.md \
      && printf 'example: generated.example@fixture.invalid\n' > _bmad/wds/skills/shared/git.md \
      && git add . && git commit -qm 'add generated WDS fixtures' \
      && git rm -qr _bmad && git commit -qm 'remove generated WDS fixtures' \
      && echo benign > README.md && git add . && git commit -qm benign ) \
    || FAILURES+=("generated WDS history: exact-path scratch setup failed (SEC-PII-HIST-1)")
  if bash "$GATE" "$scratch/wds-history" >/dev/null 2>&1; then :; else
    FAILURES+=("generated WDS history: exact synthetic-email fixture paths were not exempt (SEC-PII-HIST-1)")
  fi

  mkdir -p "$scratch/wds-secret-history/_bmad/wds/skills/shared"
  ( cd "$scratch/wds-secret-history" && git init -q && git config user.email tfd@users.noreply.github.com \
      && git config user.name tfd \
      && printf 'access_key = AKIA1111222233334444\n' > _bmad/wds/skills/shared/git.md \
      && git add . && git commit -qm 'add generated WDS secret plant' \
      && git rm -qr _bmad && git commit -qm 'remove generated WDS secret plant' \
      && echo benign > README.md && git add . && git commit -qm benign ) \
    || FAILURES+=("generated WDS history: rule-scope scratch setup failed (SEC-PII-HIST-1)")
  if out="$(bash "$GATE" "$scratch/wds-secret-history" 2>&1)"; then
    FAILURES+=("generated WDS history: PII exception suppressed another secret rule (SEC-PII-HIST-1)")
  else
    printf '%s' "$out" | grep -qF "aws-access-key-id in _bmad/wds/skills/shared/git.md" \
      || FAILURES+=("generated WDS history: exact-path secret finding did not name its rule and path (SEC-PII-HIST-1)")
  fi

  mkdir -p "$scratch/wds-lookalike/nested/_bmad/wds/data/agent-guides/saga"
  mkdir -p "$scratch/wds-lookalike/nested/_bmad/wds/skills/shared"
  mkdir -p "$scratch/wds-lookalike/_bmad/wds/data/agent-guides/saga"
  mkdir -p "$scratch/wds-lookalike/_bmad/wds/skills/shared"
  ( cd "$scratch/wds-lookalike" && git init -q && git config user.email tfd@users.noreply.github.com \
      && git config user.name tfd \
      && printf 'role: generated.role@fixture.invalid\n' > nested/_bmad/wds/data/agent-guides/saga/seo-strategy-guide.md \
      && printf 'example: generated.example@fixture.invalid\n' > nested/_bmad/wds/skills/shared/git.md \
      && printf 'role: generated.role@fixture.invalid\n' > _bmad/wds/data/agent-guides/saga/seo-strategy-guide.md.suffix \
      && printf 'example: generated.example@fixture.invalid\n' > _bmad/wds/skills/shared/git.md.suffix \
      && git add . && git commit -qm 'add nested lookalike' \
      && git rm -qr nested _bmad && git commit -qm 'remove path lookalikes' \
      && echo benign > README.md && git add . && git commit -qm benign ) \
    || FAILURES+=("generated WDS history: nested-lookalike scratch setup failed (SEC-PII-HIST-1)")
  if out="$(bash "$GATE" "$scratch/wds-lookalike" 2>&1)"; then
    FAILURES+=("generated WDS history: path lookalikes inherited an exact-path exemption (SEC-PII-HIST-1)")
  else
    for finding_path in \
      nested/_bmad/wds/data/agent-guides/saga/seo-strategy-guide.md \
      nested/_bmad/wds/skills/shared/git.md \
      _bmad/wds/data/agent-guides/saga/seo-strategy-guide.md.suffix \
      _bmad/wds/skills/shared/git.md.suffix; do
      printf '%s' "$out" | grep -qF "pii-personal-email in $finding_path" \
        || FAILURES+=("generated WDS history: lookalike finding did not name its PII rule and path: $finding_path")
    done
  fi

  # EC-4: tracked symlinks are never dereferenced (target content is NOT
  # scanned); the link text is what git publishes — a clean repo with a symlink
  # pointing at an external secret must stay clean, with no corpus error.
  printf 'export EXPO_TOKEN="Zy9w8Vr6Tq4Ns2Mk0Jh7Gd5Fb3Da1Cx0"\n' > "$scratch/ext-secret.sh"
  mkdir -p "$scratch/links"
  ( cd "$scratch/links" && git init -q && git config user.email tfd@users.noreply.github.com \
      && git config user.name tfd && echo benign > readme.txt \
      && ln -s "$scratch/ext-secret.sh" ext-link && git add . && git commit -qm init )
  if out="$(bash "$GATE" "$scratch/links" 2>&1)"; then
    printf '%s' "$out" | grep -qi "corpus incomplete" \
      && FAILURES+=("symlink handling produced an incomplete corpus (EC-4): $(printf '%s' "$out" | head -2)")
  else
    printf '%s' "$out" | grep -q "ext-secret" \
      && FAILURES+=("sweep dereferenced a tracked symlink and read out-of-boundary content (EC-4)")
    printf '%s' "$out" | grep -q "ext-link" \
      && FAILURES+=("sweep flagged symlink link-text as a finding (EC-4): $(printf '%s' "$out" | head-3)")
  fi

  rm -rf "$scratch"
  trap - EXIT

  # --- Story 1.4 arm: CI mode scope split --------------------------------------
  # Rationale (recorded per 1.2/1.3 update precedent): Story 1.4 wires the sweep
  # into ci.yml where the runner environment and global/system git config are
  # CI-owned, so CI=true confines the sweep to repo corpus + git history +
  # local git config. These arms prove: (a) CI mode announces its scope line,
  # (b) a planted env file does NOT trip the skipped channel in CI mode but
  # DOES in local mode, (c) CI mode stays green on the clean repo.
  if out="$(CI=true bash "$GATE" "$REPO_ROOT" --env-file "$FX/secrets-env.env" 2>&1)"; then
    printf '%s' "$out" | grep -qF "CI mode" \
      || FAILURES+=("CI mode: scope announcement line missing from sweep output")
    printf '%s' "$out" | grep -q "GH_TOKEN" \
      && FAILURES+=("CI mode: skipped env channel reported a finding (scope split violated)")
  else
    FAILURES+=("CI mode: sweep failed although the only plant was in the skipped env channel")
  fi
  if CI=true bash "$GATE" "$REPO_ROOT" >/dev/null 2>&1; then :; else
    FAILURES+=("CI mode: sweep not green on the clean repo")
  fi
  if bash "$GATE" "$REPO_ROOT" --env-file "$FX/secrets-env.env" >/dev/null 2>&1; then
    FAILURES+=("local mode regression: env-channel plant no longer caught")
  fi
fi

summarize "$TEST_NAME"
