#!/usr/bin/env bash
# ATDD gate — Story 1.3 AC1/AC4 (+ risks R-002/R-004): devcontainer contract.
# Single-source pin assertions (devcontainer.json args == Dockerfile == post-create.sh
# == docs pins table), required build-context assets, env/mount/port shape, stale-doc purge.
# Red-phase scaffold: FAILS until the .devcontainer set is authored per story 1.3.
set -uo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
TEST_NAME="AC1/AC4 devcontainer contract"
cd "$REPO_ROOT"

source "$REPO_ROOT/scripts/tests/lib/expect.sh"

DC="$REPO_ROOT/.devcontainer"
JSON="$DC/devcontainer.json"

# --- Required build-context assets -------------------------------------------
for f in Dockerfile devcontainer.json post-create.sh install-bmad.sh README.md \
  seccomp-bwrap.json seccomp-bwrap.LICENSE bmad-loop-build-constraints.txt; do
  [ -f "$DC/$f" ] || FAILURES+=("missing build-context asset: .devcontainer/$f")
done
[ -f "$REPO_ROOT/docs/devcontainer.md" ] || FAILURES+=("missing docs/devcontainer.md (pins table + per-tool secret storage + rebuild + adb host steps)")

command -v node >/dev/null || { echo "node required for JSON assertions" >&2; exit 2; }

# --- Pin single-source: pins that must appear in all four sources -------------
# Name mapping: <key> exists as a devcontainer.json build arg, a Dockerfile ARG,
# and (for runtime-asserted tools) an EXPECTED_<key> in post-create.sh; every pin
# value must appear verbatim in docs/devcontainer.md.
if [ -f "$JSON" ] && [ -f "$DC/Dockerfile" ] && [ -f "$REPO_ROOT/docs/devcontainer.md" ]; then
  pin_violations="$(node - "$JSON" "$DC/Dockerfile" "$DC/post-create.sh" "$REPO_ROOT/docs/devcontainer.md" <<'NODEEOF'
const fs = require("fs");
const [, , jsonPath, dockerPath, postPath, docsPath] = process.argv;
const dc = JSON.parse(fs.readFileSync(jsonPath, "utf8").replace(/^\uFEFF/, ""));
const docker = fs.readFileSync(dockerPath, "utf8");
const post = fs.readFileSync(postPath, "utf8");
const docs = fs.readFileSync(docsPath, "utf8");
const args = (dc.build && dc.build.args) || {};
const runtimeChecked = [
  "NODE_VERSION", "COREPACK_VERSION", "PNPM_VERSION", "PYTHON_VERSION",
  "UV_VERSION", "BMAD_LOOP_VERSION", "GITLEAKS_VERSION", "GH_VERSION",
  "CODEX_VERSION", "KILO_CLI_VERSION", "PLATFORM_TOOLS_VERSION",
];
const out = [];
for (const [key, val] of Object.entries(args)) {
  if (!docker.includes(val)) out.push(`pin drift: ${key}=${val} absent from Dockerfile`);
  if (!docs.includes(val)) out.push(`pin drift: ${key}=${val} absent from docs/devcontainer.md pins table`);
}
for (const key of runtimeChecked) {
  const val = args[key];
  if (!val) { out.push(`required build arg missing from devcontainer.json: ${key}`); continue; }
  if (!post.includes(val)) out.push(`pin drift: EXPECTED ${key}=${val} absent from post-create.sh`);
}
process.stdout.write(out.join("\n"));
NODEEOF
)"
  if [ -n "$pin_violations" ]; then
    while IFS= read -r v; do FAILURES+=("$v"); done <<< "$pin_violations"
  fi
fi

# --- Env / mount / port shape (AC2 + AC5) -------------------------------------
if [ -f "$JSON" ]; then
  shape="$(node -e '
    const dc = require(process.argv[1]);
    const mounts = JSON.stringify(dc.mounts ?? []);
    const env = dc.containerEnv ?? {};
    const ports = (dc.forwardPorts ?? []).map(String);
    const out = [];
    out.push("fdvol=" + (/fd-github-creds[^"]*\/home\/node\/\.credentials|\/home\/node\/\.credentials/.test(mounts)));
    out.push("ghcfg=" + (env.GH_CONFIG_DIR ?? ""));
    out.push("adbsock=" + (env.ADB_SERVER_SOCKET ?? ""));
    out.push("legacygh=" + mounts.includes("forgetfuldrinker-gh-config"));
    out.push("legacycreds=" + mounts.includes("forgetfuldrinker-git-credentials"));
    out.push("ports=" + ports.join(","));
    process.stdout.write(out.join("\n"));
  ' "$JSON")"
  printf '%s\n' "$shape" | grep -q '^fdvol=true' \
    || FAILURES+=("devcontainer.json: fd-github-creds -> /home/node/.credentials volume missing (loop manual 4.4a)")
  printf '%s\n' "$shape" | grep -qx 'ghcfg=/home/node/.credentials/gh' \
    || FAILURES+=("devcontainer.json: containerEnv GH_CONFIG_DIR must be /home/node/.credentials/gh")
  printf '%s\n' "$shape" | grep -qx 'adbsock=tcp:host.docker.internal:5037' \
    || FAILURES+=("devcontainer.json: containerEnv ADB_SERVER_SOCKET must be tcp:host.docker.internal:5037")
  printf '%s\n' "$shape" | grep -q '^legacygh=true' \
    && FAILURES+=("devcontainer.json: legacy forgetfuldrinker-gh-config volume must be removed (superseded per 4.4a)")
  printf '%s\n' "$shape" | grep -q '^legacycreds=true' \
    && FAILURES+=("devcontainer.json: legacy forgetfuldrinker-git-credentials volume must be removed (superseded per 4.4a)")
  ports_line="$(printf '%s\n' "$shape" | sed -n 's/^ports=//p')"
  for p in 3000 3210 5173; do
    case ",$ports_line," in *",$p,"*) FAILURES+=("stale TravelSync-era forwarded port still present: $p");; esac
  done
  case ",$ports_line," in *",8081,"*) : ;; *) FAILURES+=("Expo Metro port 8081 must remain forwarded");; esac
fi

# --- Stale-doc purge (TravelSync-era claims) -----------------------------------
if [ -f "$DC/README.md" ]; then
  for stale in "TanStack" "Convex" "codex/gh" "no Android SDK"; do
    grep -qF "$stale" "$DC/README.md" \
      && FAILURES+=(".devcontainer/README.md still carries stale claim: '$stale'")
  done
fi

# --- docs/devcontainer.md required sections ------------------------------------
if [ -f "$REPO_ROOT/docs/devcontainer.md" ]; then
  for section in "Per-tool secret storage" "Rebuild" "docker history" "b867f45" \
    "Host-side adb TCP listener" "EXPO_TOKEN" "GH_CONFIG_DIR" "fd-github-creds"; do
    grep -qF "$section" "$REPO_ROOT/docs/devcontainer.md" \
      || FAILURES+=("docs/devcontainer.md missing required section/pin: '$section'")
  done
fi

# --- BMAD manifest: infra module pin recorded (AC1/AC2) ------------------------
MANIFEST="$REPO_ROOT/_bmad/_config/manifest.yaml"
if [ -f "$MANIFEST" ]; then
  grep -qF "b867f45" "$MANIFEST" \
    || FAILURES+=("_bmad/_config/manifest.yaml: infra module pin SHA b867f45 not recorded")
  grep -qF "bmad-module-infrastructure-devops" "$MANIFEST" \
    || FAILURES+=("_bmad/_config/manifest.yaml: infra module repoUrl not recorded")
else
  FAILURES+=("missing _bmad/_config/manifest.yaml")
fi

summarize "$TEST_NAME"
