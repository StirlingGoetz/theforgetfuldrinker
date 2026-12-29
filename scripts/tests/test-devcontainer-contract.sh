#!/usr/bin/env bash
# ATDD gate — Story 1.3 AC1/AC4 (+ risks R-002/R-004): devcontainer contract.
# Single-source pin assertions (devcontainer.json args == Dockerfile ARG values
# == post-create.sh EXPECTED_* == docs pins table), required build-context
# assets, env/mount/port shape, stale-doc purge. Pin comparisons are parsed-value
# equality / bounded-token matches — never raw substring (EC-9). devcontainer.json
# is loaded JSONC-tolerantly; an unparseable file is a named red, never a silent
# skip (EC-11).
set -uo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
TEST_NAME="AC1/AC4 devcontainer contract"
cd "$REPO_ROOT"

source "$REPO_ROOT/scripts/tests/lib/expect.sh"

DC="$REPO_ROOT/.devcontainer"
JSON="$DC/devcontainer.json"
VSCODE_EXTENSIONS="$REPO_ROOT/.vscode/extensions.json"
VSCODE_SETTINGS="$REPO_ROOT/.vscode/settings.json"

# --- Required build-context assets -------------------------------------------
for f in Dockerfile devcontainer.json on-create.sh post-create.sh setup-github-auth.sh install-bmad.sh gitconfig-lock.sh README.md \
  seccomp-bwrap.json seccomp-bwrap.LICENSE bmad-loop-build-constraints.txt; do
  [ -f "$DC/$f" ] || FAILURES+=("missing build-context asset: .devcontainer/$f")
done
[ -x "$REPO_ROOT/.devcontainer/setup-github-auth.sh" ] \
  || FAILURES+=(".devcontainer/setup-github-auth.sh must be executable")
[ -f "$REPO_ROOT/docs/devcontainer.md" ] || FAILURES+=("missing docs/devcontainer.md (pins table + per-tool secret storage + rebuild + adb host steps)")
[ -f "$VSCODE_EXTENSIONS" ] || FAILURES+=("missing .vscode/extensions.json (extension recommendation policy)")
[ -f "$VSCODE_SETTINGS" ] || FAILURES+=("missing .vscode/settings.json (workspace VS Code policy)")

command -v node >/dev/null || { echo "node required for JSON assertions" >&2; exit 2; }

# --- Single evaluation: pins + shape from one JSONC-tolerant parse --------------
if [ -f "$JSON" ] && [ -f "$DC/Dockerfile" ] && [ -f "$REPO_ROOT/docs/devcontainer.md" ] && [ -f "$VSCODE_EXTENSIONS" ] && [ -f "$VSCODE_SETTINGS" ]; then
  if ! contract_out="$(node - "$JSON" "$DC/Dockerfile" "$DC/post-create.sh" "$REPO_ROOT/docs/devcontainer.md" "$VSCODE_EXTENSIONS" "$VSCODE_SETTINGS" <<'NODEEOF'
const fs = require("fs");
const [, , jsonPath, dockerPath, postPath, docsPath, vscodeExtensionsPath, vscodeSettingsPath] = process.argv;

// JSONC-tolerant load (devcontainer spec permits comments/trailing commas);
// a parse failure must surface, never silently skip the pin block (EC-11).
function loadJsonc(p) {
  let s = fs.readFileSync(p, "utf8").replace(/^﻿/, "");
  s = s.replace(/\/\*[\s\S]*?\*\//g, " ");
  s = s.replace(/([^:"'])\/\/[^\n"]*/g, "$1");
  s = s.replace(/,(\s*[}\]])/g, "$1");
  return JSON.parse(s);
}
const esc = (v) => v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// Bounded-token containment: "0.35.015".includes("0.35.0") must NOT pass (EC-9).
// Left boundary allows a version-letter prefix (v24.18.0) but not digits;
// right boundary rejects any trailing alnum/dot-run.
const boundedContains = (hay, val) =>
  new RegExp("(^|[^0-9])" + esc(val) + "($|[^A-Za-z0-9])").test(hay);

const dc = loadJsonc(jsonPath);
const workspaceExtensions = loadJsonc(vscodeExtensionsPath);
const workspaceSettings = loadJsonc(vscodeSettingsPath);
const docker = fs.readFileSync(dockerPath, "utf8");
const post = fs.readFileSync(postPath, "utf8");
const docs = fs.readFileSync(docsPath, "utf8");

const args = (dc.build && dc.build.args) || {};
const dmap = {};
for (const m of docker.matchAll(/^ARG ([A-Z0-9_]+)=(\S*)$/gm)) dmap[m[1]] = m[2];
const emap = {};
for (const m of post.matchAll(/^readonly EXPECTED_([A-Z0-9_]+)="([^"]*)"$/gm)) emap[m[1]] = m[2];

const runtimeChecked = [
  "NODE_VERSION", "COREPACK_VERSION", "PNPM_VERSION", "PYTHON_VERSION",
  "UV_VERSION", "BMAD_LOOP_VERSION", "GITLEAKS_VERSION", "GH_VERSION",
  "CODEX_VERSION", "OPENCODE_VERSION", "T3_VERSION", "PLATFORM_TOOLS_VERSION",
];

const pins = [];
for (const [key, val] of Object.entries(args)) {
  if (!(key in dmap)) pins.push(`pin drift: ${key} has no Dockerfile ARG (dead or renamed arg)`);
  else if (dmap[key] !== val)
    pins.push(`pin drift: ${key} devcontainer.json=${val} != Dockerfile ARG=${dmap[key]} (parsed-value mismatch)`);
  if (!boundedContains(docs, val))
    pins.push(`pin drift: ${key}=${val} absent from docs/devcontainer.md (bounded-token check)`);
}
for (const key of runtimeChecked) {
  const val = args[key];
  if (!val) { pins.push(`required build arg missing from devcontainer.json: ${key}`); continue; }
  if (!emap[key]) { pins.push(`pin drift: no EXPECTED_${key} in post-create.sh`); continue; }
  if (!boundedContains(emap[key], val))
    pins.push(`pin drift: EXPECTED_${key}="${emap[key]}" does not contain build-arg value ${val}`);
}

// Env / mount / port shape (AC2 + AC5)
const mounts = JSON.stringify(dc.mounts ?? []);
const env = dc.containerEnv ?? {};
const ports = (dc.forwardPorts ?? []).map(String);
const runArgs = dc.runArgs ?? [];
const portAttrs = dc.portsAttributes ?? {};
const publishes = [];
const containerNames = [];
for (let i = 0; i < runArgs.length; i++) {
  if (runArgs[i] === "--publish") publishes.push(runArgs[i + 1] ?? "<missing>");
  if (runArgs[i] === "--name") containerNames.push(runArgs[i + 1] ?? "<missing>");
}
const metroPublishes = publishes.filter((value) => /:8081\/tcp$/.test(value));
const shape = [];
shape.push("fdvol=" + /fd-github-creds[^"]*\/home\/node\/\.credentials/.test(mounts));
shape.push("codexvol=" + /015-codex-home[^"]*\/home\/node\/\.codex/.test(mounts));
shape.push("codexenv=" + (env.CODEX_HOME ?? ""));
shape.push("codexsqlenv=" + (env.CODEX_SQLITE_HOME ?? ""));
shape.push("legacyext=" + JSON.stringify(dc.customizations?.vscode?.extensions ?? []).includes("openai.chatgpt"));
shape.push("vscodeextensions=" + JSON.stringify(dc.customizations?.vscode?.extensions ?? []));
shape.push("ignorerecommendations=" + (dc.customizations?.vscode?.settings?.["extensions.ignoreRecommendations"] === true));
shape.push("workspacerecommendations=" + JSON.stringify(workspaceExtensions.recommendations ?? []));
shape.push("workspaceunwanted=" + JSON.stringify(workspaceExtensions.unwantedRecommendations ?? []));
shape.push("workspaceignorerecommendations=" + (workspaceSettings["extensions.ignoreRecommendations"] === true));
shape.push("vscodeuserdata=" + /015-vscode-user-data[^"]*\/home\/node\/\.vscode-server\/data\/User/.test(mounts));
shape.push("opencodecfgvol=" + /forgetfuldrinker-opencode-config[^"]*\/home\/node\/\.config\/opencode/.test(mounts));
shape.push("opencodedatavol=" + /forgetfuldrinker-opencode-data[^"]*\/home\/node\/\.local\/share\/opencode/.test(mounts));
shape.push("ghcfg=" + (env.GH_CONFIG_DIR ?? ""));
shape.push("gitnosys=" + (env.GIT_CONFIG_NOSYSTEM ?? ""));
shape.push("gitglobal=" + (env.GIT_CONFIG_GLOBAL ?? ""));
shape.push("adbsock=" + (env.ADB_SERVER_SOCKET ?? ""));
shape.push("androidserial=" + (env.ANDROID_SERIAL ?? ""));
shape.push("projectavd=" + (env.PROJECT_ANDROID_AVD ?? ""));
shape.push("containername=" + containerNames.join(","));
shape.push("metropublish=" + (metroPublishes.length === 1 && metroPublishes[0] === "127.0.0.1:8015:8081/tcp"));
shape.push("metropublishcount=" + metroPublishes.length);
shape.push("metroattr=" + (portAttrs["8081"]?.onAutoForward ?? ""));
shape.push("metrolabel=" + (portAttrs["8081"]?.label ?? ""));
shape.push("legacygh=" + mounts.includes("forgetfuldrinker-gh-config"));
shape.push("legacycreds=" + mounts.includes("forgetfuldrinker-git-credentials"));
shape.push("ports=" + ports.join(","));

process.stdout.write(pins.map((p) => "PIN:" + p).concat(shape.map((s) => "SHAPE:" + s)).join("\n") + "\n");
NODEEOF
)"; then
    FAILURES+=("devcontainer contract evaluation failed (unparseable devcontainer.json or evaluator error)")
  else
    shape_lines=""
    while IFS= read -r line; do
      case "$line" in
        PIN:?*) FAILURES+=("${line#PIN:}") ;;
        SHAPE:*) shape_lines+="${line#SHAPE:}"$'\n' ;;
      esac
    done <<< "$contract_out"
    printf '%s' "$shape_lines" | grep -q '^fdvol=true' \
      || FAILURES+=("devcontainer.json: fd-github-creds -> /home/node/.credentials volume missing (loop manual 4.4a)")
    printf '%s' "$shape_lines" | grep -q '^codexvol=true' \
      || FAILURES+=("devcontainer.json: 015-codex-home -> /home/node/.codex volume missing (Codex CLI sessions/auth durability)")
    printf '%s' "$shape_lines" | grep -qx 'codexenv=/home/node/.codex' \
      || FAILURES+=("devcontainer.json: containerEnv CODEX_HOME must be /home/node/.codex (Codex state on the 015-codex-home volume)")
    printf '%s' "$shape_lines" | grep -qx 'codexsqlenv=/home/node/.codex' \
      || FAILURES+=("devcontainer.json: containerEnv CODEX_SQLITE_HOME must be /home/node/.codex (Codex state on the 015-codex-home volume)")
    printf '%s' "$shape_lines" | grep -q '^legacyext=true' \
      && FAILURES+=("devcontainer.json: openai.chatgpt extension must stay removed (Codex CLI restored without the IDE extension, owner decision 2026-09-01)")
    printf '%s' "$shape_lines" | grep -Fqx 'vscodeextensions=["biomejs.biome"]' \
      || FAILURES+=("devcontainer.json: only biomejs.biome may be installed automatically as a VS Code extension")
    printf '%s' "$shape_lines" | grep -qx 'ignorerecommendations=true' \
      || FAILURES+=("devcontainer.json: VS Code extension recommendations must remain disabled")
    printf '%s' "$shape_lines" | grep -Fqx 'workspacerecommendations=[]' \
      || FAILURES+=(".vscode/extensions.json: workspace recommendations must remain empty")
    printf '%s' "$shape_lines" | grep -Fqx 'workspaceunwanted=["kilocode.Kilo-Code","bradlc.vscode-tailwindcss","ms-playwright.playwright"]' \
      || FAILURES+=(".vscode/extensions.json: removed devcontainer extensions must remain explicitly unwanted")
    printf '%s' "$shape_lines" | grep -qx 'workspaceignorerecommendations=true' \
      || FAILURES+=(".vscode/settings.json: VS Code extension recommendations must remain disabled")
    printf '%s' "$shape_lines" | grep -q '^vscodeuserdata=true' \
      || FAILURES+=("devcontainer.json: 015-vscode-user-data -> /home/node/.vscode-server/data/User volume missing (VS Code user/workspace history durability)")
    grep -qE 'KILO_CLI_VERSION|@kilocode/cli' "$DC/Dockerfile" "$DC/devcontainer.json" \
      && FAILURES+=("Kilo CLI installation residue remains in devcontainer configuration")
    grep -qE 'forgetfuldrinker-kilo-(config|data)|/home/node/\.config/kilo|/home/node/\.local/share/kilo' "$DC/devcontainer.json" \
      && FAILURES+=("Kilo CLI state volumes must not be mounted")
    grep -qF '! command -v kilo >/dev/null 2>&1' "$DC/Dockerfile" \
      || FAILURES+=("Dockerfile must assert the Kilo CLI is absent")
    grep -qF '! command -v kilocode >/dev/null 2>&1' "$DC/Dockerfile" \
      || FAILURES+=("Dockerfile must assert the kilocode launcher is absent")
    printf '%s' "$shape_lines" | grep -q '^opencodecfgvol=true' \
      || FAILURES+=("devcontainer.json: forgetfuldrinker-opencode-config -> /home/node/.config/opencode volume missing (OpenCode CLI config durability)")
    printf '%s' "$shape_lines" | grep -q '^opencodedatavol=true' \
      || FAILURES+=("devcontainer.json: forgetfuldrinker-opencode-data -> /home/node/.local/share/opencode volume missing (OpenCode CLI auth/session durability — auth.json/mcp-auth.json live under .local/share)")
    printf '%s' "$shape_lines" | grep -qx 'ghcfg=/home/node/.credentials/gh' \
      || FAILURES+=("devcontainer.json: containerEnv GH_CONFIG_DIR must be /home/node/.credentials/gh")
    printf '%s' "$shape_lines" | grep -qx 'gitnosys=true' \
      || FAILURES+=("devcontainer.json: containerEnv GIT_CONFIG_NOSYSTEM must be true (image/system-scope git config smuggling guard, EC-2)")
    printf '%s' "$shape_lines" | grep -qx 'gitglobal=/home/node/.git-config.d/gitconfig' \
      || FAILURES+=("devcontainer.json: containerEnv GIT_CONFIG_GLOBAL must be /home/node/.git-config.d/gitconfig (frozen location; blocks post-attach bridge re-injection)")
    printf '%s' "$shape_lines" | grep -qx 'adbsock=tcp:host.docker.internal:5037' \
      || FAILURES+=("devcontainer.json: containerEnv ADB_SERVER_SOCKET must be tcp:host.docker.internal:5037")
    printf '%s' "$shape_lines" | grep -qx 'androidserial=emulator-5554' \
      || FAILURES+=("devcontainer.json: containerEnv ANDROID_SERIAL must be emulator-5554")
    printf '%s' "$shape_lines" | grep -qx 'projectavd=Pixel_9_Pro_XL_015' \
      || FAILURES+=("devcontainer.json: containerEnv PROJECT_ANDROID_AVD must be Pixel_9_Pro_XL_015")
    printf '%s' "$shape_lines" | grep -qx 'containername=015-dev-container' \
      || FAILURES+=("devcontainer.json: exactly one runArgs pair must pin the Docker container name to 015-dev-container")
    printf '%s' "$shape_lines" | grep -qx 'metropublish=true' \
      || FAILURES+=("devcontainer.json: Docker must pair exactly one --publish with 127.0.0.1:8015:8081/tcp and no other container-8081 publication")
    printf '%s' "$shape_lines" | grep -qx 'metropublishcount=1' \
      || FAILURES+=("devcontainer.json: exactly one Docker publication may target container TCP 8081")
    printf '%s' "$shape_lines" | grep -qx 'metroattr=ignore' \
      || FAILURES+=("devcontainer.json: container port 8081 auto-forwarding must be ignored")
    printf '%s' "$shape_lines" | grep -qx 'metrolabel=Project 015 Expo Metro (host 8015 to container 8081)' \
      || FAILURES+=("devcontainer.json: Metro port label must identify the project 015 host/container mapping")
    printf '%s' "$shape_lines" | grep -q '^legacygh=true' \
      && FAILURES+=("devcontainer.json: legacy forgetfuldrinker-gh-config volume must be removed (superseded per 4.4a)")
    printf '%s' "$shape_lines" | grep -q '^legacycreds=true' \
      && FAILURES+=("devcontainer.json: legacy forgetfuldrinker-git-credentials volume must be removed (superseded per 4.4a)")
    ports_line="$(printf '%s' "$shape_lines" | sed -n 's/^ports=//p')"
    for p in 3000 3210 5173; do
      case ",$ports_line," in *",$p,"*) FAILURES+=("stale TravelSync-era forwarded port still present: $p");; esac
    done
    case ",$ports_line," in *",8081,"*) FAILURES+=("Expo Metro 8081 must not use generic VS Code forwarding");; esac
  fi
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
  for section in "Per-tool secret storage" "Rebuild" "docker history" "33f0795" \
    "Host-side adb TCP listener" "EXPO_TOKEN" "GH_CONFIG_DIR" "fd-github-creds" \
    "GIT_CONFIG_NOSYSTEM" "dev.containers.copyGitConfig"; do
    grep -qF "$section" "$REPO_ROOT/docs/devcontainer.md" \
      || FAILURES+=("docs/devcontainer.md missing required section/pin: '$section'")
  done
fi

# --- BMAD manifest: infra module pin recorded (AC1/AC2) ------------------------
MANIFEST="$REPO_ROOT/.devcontainer/tools/bmad-7.3.0-review.json"
if [ -f "$MANIFEST" ]; then
  grep -qF "33f0795" "$MANIFEST" \
    || FAILURES+=(".devcontainer/tools/bmad-7.3.0-review.json: infra module pin SHA 33f0795 not recorded")
  grep -qF "bmad-module-infrastructure-devops" "$MANIFEST" \
    || FAILURES+=(".devcontainer/tools/bmad-7.3.0-review.json: infra module repoUrl not recorded")
else
  FAILURES+=("missing .devcontainer/tools/bmad-7.3.0-review.json")
fi

summarize "$TEST_NAME"
