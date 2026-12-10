#!/usr/bin/env bash
# ATDD gate — Story 1.3 AC3 (+ risk R-003): no-secret sweep.
# The sweep gate must be committed, repeatable, green on the clean repo, and
# red-with-named-findings on every planted channel shape (persisted token file,
# token-bearing env incl. `export `-prefixed and git-config-injecting names,
# credential-embedded remote URL, helper-carried secrets, HTTP extraHeader,
# credentialed insteadOf rewrites, publishable-ref history leaks). Subdirectory
# targets, internal snapshot refs, and symlink evasions are regression-armed.
# Never a vacuous pass.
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

  # Fail-closed completeness: missing tracked entries and gitlinks are refused
  # as operational errors, never omitted from a clean corpus verdict.
  mkdir -p "$scratch/incomplete"
  ( cd "$scratch/incomplete" && git init -q -b main \
      && git config user.email tfd@users.noreply.github.com && git config user.name tfd \
      && echo benign > README.md && echo transient > missing.txt \
      && git add . && git commit -qm init && rm missing.txt \
      && git update-index --add --cacheinfo 160000 "$(git rev-parse HEAD)" nested-module ) \
    || FAILURES+=("incomplete corpus: scratch setup failed")
  out="$(bash "$GATE" "$scratch/incomplete" 2>&1)"; rc=$?
  if [ "$rc" -ne 2 ]; then
    FAILURES+=("incomplete corpus: expected operational rc 2 for missing/gitlink entries, got $rc")
  else
    printf '%s' "$out" | grep -qF "1 gitlink(s), 1 missing" \
      || FAILURES+=("incomplete corpus: refusal did not retain exact gitlink/missing counts")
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

  # NS-RUNTIME-1: deleted secrets reachable only from a secondary local branch,
  # a tag, or a remote-tracking ref remain publishable and must all be scanned.
  mkdir -p "$scratch/publishable-refs"
  ( cd "$scratch/publishable-refs" && git init -q -b main \
      && git config user.email tfd@users.noreply.github.com && git config user.name tfd \
      && echo benign > README.md && git add . && git commit -qm init \
      && git switch -qc secondary \
      && printf 'export EXPO_TOKEN="Br4nch8Qp2Lk6Vw0Ys5Hd9Fm3Nc7Tz1J"\n' > branch-only.sh \
      && git add . && git commit -qm 'add branch token' \
      && git rm -q branch-only.sh && git commit -qm 'delete branch token' \
      && git switch -q main && git switch -qc tag-source \
      && printf 'export EXPO_TOKEN="Qx8m2Zp4Rv7Nw1Lk6Tg3Hs5Yb9Ue0Ca2"\n' > tag-only.sh \
      && git add . && git commit -qm 'add tag token' \
      && git rm -q tag-only.sh && git commit -qm 'delete tag token' \
      && git tag archived-secret && git switch -q main && git branch -D tag-source >/dev/null \
      && git switch -qc remote-source \
      && printf 'export EXPO_TOKEN="R3mote8Qp2Lk6Vw0Ys5Hd9Fm3Nc7Tz1"\n' > remote-only.sh \
      && git add . && git commit -qm 'add remote token' \
      && git rm -q remote-only.sh && git commit -qm 'delete remote token' \
      && git update-ref refs/remotes/origin/archive HEAD \
      && git switch -q main && git branch -D remote-source >/dev/null \
      && git switch -q --detach main \
      && printf 'export EXPO_TOKEN="Dx7m2Qp4Rv9Nk1Lw6Tg3Hs5Yb8Ue0Ca2"\n' > detached-only.sh \
      && git add . && git commit -qm 'add detached token' \
      && git rm -q detached-only.sh && git commit -qm 'delete detached token' ) \
    || FAILURES+=("publishable refs: scratch setup failed (NS-RUNTIME-1)")
  out="$(bash "$GATE" "$scratch/publishable-refs" 2>&1)"; rc=$?
  if [ "$rc" -eq 0 ]; then
    FAILURES+=("publishable refs: sweep missed history outside current HEAD (NS-RUNTIME-1)")
  elif [ "$rc" -ne 1 ]; then
    FAILURES+=("publishable refs: expected finding rc 1, got operational rc $rc (NS-RUNTIME-1)")
  else
    for finding_path in branch-only.sh tag-only.sh remote-only.sh detached-only.sh; do
      printf '%s' "$out" | grep -qF "$finding_path" \
        || FAILURES+=("publishable refs: history finding missing for $finding_path (NS-RUNTIME-1)")
    done
    for planted_value in \
      Br4nch8Qp2Lk6Vw0Ys5Hd9Fm3Nc7Tz1J \
      Qx8m2Zp4Rv7Nw1Lk6Tg3Hs5Yb9Ue0Ca2 \
      R3mote8Qp2Lk6Vw0Ys5Hd9Fm3Nc7Tz1 \
      Dx7m2Qp4Rv9Nk1Lw6Tg3Hs5Yb8Ue0Ca2; do
      printf '%s' "$out" | grep -qF "$planted_value" \
        && FAILURES+=("publishable refs: finding output exposed planted secret value (NS-RUNTIME-1)")
    done
  fi

  # NS-RUNTIME-1: tool snapshots are not publishable refs. Even a large fanout
  # to a secret-bearing snapshot commit must not widen or alter the clean scan.
  mkdir -p "$scratch/internal-snapshots"
  ( cd "$scratch/internal-snapshots" && git init -q -b main \
      && git config user.email tfd@users.noreply.github.com && git config user.name tfd \
      && echo benign > README.md \
      && for i in $(seq 1 129); do printf 'benign\n' > "batch-$i.txt" || exit 1; done \
      && odd_name="$(printf 'odd\nname.txt')" && printf 'benign\n' > "$odd_name" \
      && git add . && git commit -qm init \
      && snapshot_blob="$(printf 'export EXPO_TOKEN="Sn4psh8Qp2Lk6Vw0Ys5Hd9Fm3Nc7Tz1"\n' | git hash-object -w --stdin)" \
      && snapshot_tree="$(printf '100644 blob %s\tsnapshot-only.sh\n' "$snapshot_blob" | git mktree)" \
      && snapshot_commit="$(printf 'internal snapshot\n' | git commit-tree "$snapshot_tree" -p HEAD)" \
      && for i in $(seq 1 256); do
        git update-ref "refs/codex/turn-diffs/checkpoints/$i" "$snapshot_commit" \
          && git update-ref "refs/t3/checkpoints/$i/turn/0" "$snapshot_commit" || exit 1
      done ) || FAILURES+=("internal snapshots: scratch fanout setup failed (NS-RUNTIME-1)")
  if out="$(bash "$GATE" "$scratch/internal-snapshots" 2>&1)"; then
    printf '%s' "$out" | grep -qF "NO-SECRET-SWEEP: clean" \
      || FAILURES+=("internal snapshots: clean boundary verdict missing (NS-RUNTIME-1)")
  else
    FAILURES+=("internal snapshots: non-publishable snapshot refs changed sweep verdict (NS-RUNTIME-1): $(printf '%s' "$out" | head -3)")
  fi

  # --- Narrowed fixture exemptions: only enumerated exact paths are exempt ------
  # Replacing the former broad `scripts/tests/` allowance must not reopen the
  # directory. A new file at that tree and a filename-suffix lookalike of an
  # exact fixture path must both fail with the named PII rule.
  mkdir -p "$scratch/exemption-scope/scripts/tests/fixtures"
  ( cd "$scratch/exemption-scope" && git init -q -b main \
      && git config user.email tfd@users.noreply.github.com && git config user.name tfd \
      && echo benign > README.md && git add . && git commit -qm init )
  printf 'contact: fixture.person@mail.invalid\n' \
    > "$scratch/exemption-scope/scripts/tests/fixtures/not-an-exempt-fixture.txt"
  printf 'contact: fixture.person@mail.invalid\n' \
    > "$scratch/exemption-scope/scripts/tests/fixtures/secrets-gitconfig.extra"
  if out="$(bash "$GATE" "$scratch/exemption-scope" 2>&1)"; then
    FAILURES+=("narrowed exemptions: gate passed with new/lookalike scripts/tests PII plants")
  else
    for finding_path in \
      scripts/tests/fixtures/not-an-exempt-fixture.txt \
      scripts/tests/fixtures/secrets-gitconfig.extra; do
      printf '%s' "$out" | grep -qF "pii-personal-email in $finding_path" \
        || FAILURES+=("narrowed exemptions: finding missing for $finding_path")
    done
    printf '%s' "$out" | grep -qF "fixture.person@mail.invalid" \
      && FAILURES+=("narrowed exemptions: finding output exposed the planted PII value")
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

  # Legal-notice allowance: the one generated app-notice path may reproduce public
  # upstream license contacts. Nested/suffix paths and other secret rules stay red.
  mkdir -p "$scratch/notice-scope/apps/mobile"
  ( cd "$scratch/notice-scope" && git init -q -b main \
      && git config user.email tfd@users.noreply.github.com && git config user.name tfd \
      && printf 'Upstream license contact: notice.author@mail.invalid\n' > apps/mobile/THIRD_PARTY_NOTICES.md \
      && git add . && git commit -qm notices ) \
    || FAILURES+=("legal-notice scope: exact-path scratch setup failed")
  if out="$(bash "$GATE" "$scratch/notice-scope" 2>&1)"; then :; else
    FAILURES+=("legal-notice scope: exact generated app-notice path was not exempt")
  fi
  printf 'access_key = AKIA1111222233334444\n' >> "$scratch/notice-scope/apps/mobile/THIRD_PARTY_NOTICES.md"
  if out="$(bash "$GATE" "$scratch/notice-scope" 2>&1)"; then
    FAILURES+=("legal-notice scope: PII exception suppressed another secret rule")
  else
    printf '%s' "$out" | grep -qF "aws-access-key-id in apps/mobile/THIRD_PARTY_NOTICES.md" \
      || FAILURES+=("legal-notice scope: same-file secret did not name its rule and path")
  fi

  mkdir -p "$scratch/notice-lookalike/apps/mobile/nested"
  ( cd "$scratch/notice-lookalike" && git init -q -b main \
      && git config user.email tfd@users.noreply.github.com && git config user.name tfd \
      && printf 'contact: notice.author@mail.invalid\n' > apps/mobile/THIRD_PARTY_NOTICES.md \
      && printf 'contact: notice.author@mail.invalid\n' > apps/mobile/THIRD_PARTY_NOTICES.md.suffix \
      && printf 'contact: notice.author@mail.invalid\n' > apps/mobile/nested/THIRD_PARTY_NOTICES.md \
      && git add . && git commit -qm lookalikes ) \
    || FAILURES+=("legal-notice scope: lookalike scratch setup failed")
  if out="$(bash "$GATE" "$scratch/notice-lookalike" 2>&1)"; then
    FAILURES+=("legal-notice scope: nested/suffix lookalikes inherited the exact-path exemption")
  else
    for finding_path in \
      apps/mobile/THIRD_PARTY_NOTICES.md.suffix \
      apps/mobile/nested/THIRD_PARTY_NOTICES.md; do
      printf '%s' "$out" | grep -qF "pii-personal-email in $finding_path" \
        || FAILURES+=("legal-notice scope: lookalike finding missing for $finding_path")
    done
    printf '%s' "$out" | grep -qF "notice.author@mail.invalid" \
      && FAILURES+=("legal-notice scope: gate output exposed the planted contact value")
  fi

  # The byte-identical generated in-app copy of the notice inherits ONLY the
  # same PII exemption for its exact path; lookalike paths stay red.
  mkdir -p "$scratch/notice-module/apps/mobile/src/legal"
  ( cd "$scratch/notice-module" && git init -q -b main \
      && git config user.email tfd@users.noreply.github.com && git config user.name tfd \
      && printf 'export const NOTICE = "Upstream license contact: notice.author@mail.invalid";\n' > apps/mobile/src/legal/third-party-notices.generated.ts \
      && git add . && git commit -qm notice-module ) \
    || FAILURES+=("legal-notice scope: generated in-app module scratch setup failed")
  if out="$(bash "$GATE" "$scratch/notice-module" 2>&1)"; then :; else
    FAILURES+=("legal-notice scope: exact generated in-app notice module was not exempt")
  fi

  mkdir -p "$scratch/notice-module-lookalike/apps/mobile/src/legal/nested"
  ( cd "$scratch/notice-module-lookalike" && git init -q -b main \
      && git config user.email tfd@users.noreply.github.com && git config user.name tfd \
      && printf 'contact: notice.author@mail.invalid\n' > apps/mobile/src/legal/third-party-notices.generated.ts \
      && printf 'contact: notice.author@mail.invalid\n' > apps/mobile/src/legal/third-party-notices.generated.ts.suffix \
      && printf 'contact: notice.author@mail.invalid\n' > apps/mobile/src/legal/nested/third-party-notices.generated.ts \
      && git add . && git commit -qm lookalikes ) \
    || FAILURES+=("legal-notice scope: generated-module lookalike scratch setup failed")
  if out="$(bash "$GATE" "$scratch/notice-module-lookalike" 2>&1)"; then
    FAILURES+=("legal-notice scope: generated-module lookalikes inherited the exact-path exemption")
  else
    for finding_path in \
      apps/mobile/src/legal/third-party-notices.generated.ts.suffix \
      apps/mobile/src/legal/nested/third-party-notices.generated.ts; do
      printf '%s' "$out" | grep -qF "pii-personal-email in $finding_path" \
        || FAILURES+=("legal-notice scope: generated-module lookalike finding missing for $finding_path")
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
