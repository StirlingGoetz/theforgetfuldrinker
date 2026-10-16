#!/usr/bin/env bash
# BMAD toolchain ensure — verify-first, install-only-if-missing.
# Story 1.3 AC1/AC2: BMAD Method (core, BMM, TEA, BMB, CIS) + the community
# infra-devops module (matthew-on-git/bmad-module-infrastructure-devops,
# MIT, pinned to commit 33f0795dd47afbab0f5c2673f3f329ee69d62ccc, vendored
# markdown/Python only — never `npm install` inside the module repo).
#
# Commands:
#   verify --workspace <dir>   Assert functional, pin-faithful assets exist.
#                              Exit 1 with MISSING lines when they do not.
#   ensure --workspace <dir>   verify; on failure repair the minimal surface:
#                              infra-only drift re-vendors from the pinned,
#                              sha256-verified tarball without touching module
#                              installs; missing modules back up _bmad/ to
#                              _bmad-backup/<utc-timestamp>-<pid>, install via
#                              the repo-frozen bmad-method installer
#                              (non-interactive), vendor the pinned infra
#                              module, then re-verify.
#
# BMAD_SKILLS_DIR overrides <workspace>/.agents/skills (tests target scratch
# workspaces; Codex and OpenCode share the workspace-root skill materialization).
set -euo pipefail

readonly BMAD_METHOD_VERSION="6.12.4"
readonly TEA_VERSION="v1.27.2"
readonly TEA_SHA="d99ad29c62697c152e3393351406686d5bcd323c"
readonly BMB_VERSION="v2.2.2"
readonly BMB_SHA="4a1422274a2acb0fb0ec0511753da6263948f072"
readonly CIS_VERSION="v0.3.2"
readonly CIS_SHA="97298b22fee1c7e482710d3a8414adb5cfccccd9"
readonly INFRA_REPO="matthew-on-git/bmad-module-infrastructure-devops"
readonly INFRA_SHA="33f0795dd47afbab0f5c2673f3f329ee69d62ccc"
# Single source of the infra tarball pin (BBH-6: a Dockerfile ARG for a
# runtime-fetched artifact is a dead pin; this constant + docs/devcontainer.md
# are the two records).
readonly INFRA_TARBALL_SHA256="2764e9530dc647e2c698d00f7d7bf3dbb58c113d135aed0b949118821a1fb65f"
readonly VENDOR_DIGEST=".vendor-sha256sums"
readonly INFRA_VENDOR_MANIFEST_SHA256="dc6ea5a6029ec99814aa01fb00fae63ac1a81635fab330062930c94dc1f3d8f3"

# One canonical skill per required module (install-test via SKILL.md).
readonly -a REQUIRED_SKILLS=(
  "bmad-brainstorming"      # core
  "bmad-create-story"       # bmm
  "bmad-testarch-atdd"      # tea
  "bmad-agent-builder"      # bmb
  "bmad-cis-storytelling"   # cis
  "bmad-agent-devops"       # infra (community)
)

usage() {
  printf 'usage: %s {verify|ensure} --workspace <dir>\n' "$0" >&2
  exit 2
}

workspace=""
command=""
while [[ $# -gt 0 ]]; do
  case "$1" in
    verify|ensure) command="$1"; shift ;;
    --workspace) [[ $# -ge 2 ]] || usage; workspace="$2"; shift 2 ;;
    *) usage ;;
  esac
done
[[ -n "$command" && -n "$workspace" ]] || usage

workspace="$(cd "$workspace" && pwd)"
skills_dir="${BMAD_SKILLS_DIR:-$workspace/.agents/skills}"
opencode_commands_dir="${BMAD_OPENCODE_COMMANDS_DIR:-$workspace/.opencode/commands}"
manifest="$workspace/_bmad/_config/manifest.yaml"
skill_manifest="$workspace/_bmad/_config/skill-manifest.csv"
files_manifest="$workspace/_bmad/_config/files-manifest.csv"

# The generated manifest is the installed-state record. Reject stale but
# syntactically valid module sets, pins, and IDE selections. The optional
# skip-infra mode lets ensure distinguish isolated infra drift from a stale
# official-module/IDE contract so only true infra drift takes the narrow repair.
manifest_contract_ok() {
  local mode="${1:-full}"
  python3 - "$manifest" \
    "$BMAD_METHOD_VERSION" "$TEA_VERSION" "$TEA_SHA" \
    "$BMB_VERSION" "$BMB_SHA" "$CIS_VERSION" "$CIS_SHA" "$INFRA_SHA" "$mode" "$INFRA_REPO" <<'PYEOF'
import re, sys

path = sys.argv[1]
expected_versions = {
    "core": sys.argv[2], "bmm": sys.argv[2], "tea": sys.argv[3],
    "bmb": sys.argv[5], "cis": sys.argv[7],
}
expected_shas = {
    "tea": sys.argv[4], "bmb": sys.argv[6], "cis": sys.argv[8],
}
if sys.argv[10] != "skip-infra":
    expected_shas["infra"] = sys.argv[9]
expected_modules = ["core", "bmm", "tea", "bmb", "cis", "infra"]
expected_ides = ["codex", "opencode"]

modules, ides, current, duplicates = {}, [], None, []
section = None
for raw in open(path):
    line = raw.rstrip("\n")
    if line == "modules:":
        section = "modules"
        continue
    if line == "ides:":
        section, current = "ides", None
        continue
    if section == "modules":
        match = re.match(r"^\s*- name:\s*(\S+)\s*$", line)
        if match:
            current = match.group(1)
            if current in modules:
                duplicates.append(current)
            modules[current] = {}
            continue
        field = re.match(r"^\s+(version|sha|repoUrl|source|channel):\s*(.*?)\s*$", line)
        if current and field:
            modules[current][field.group(1)] = field.group(2)
    elif section == "ides":
        match = re.match(r"^\s*-\s*(\S+)\s*$", line)
        if match:
            ides.append(match.group(1))

failures = []
if duplicates:
    failures.append(f"duplicate module entries {duplicates!r}")
if list(modules) != expected_modules:
    failures.append(f"module set/order {list(modules)!r}, expected {expected_modules!r}")
for name, version in expected_versions.items():
    if modules.get(name, {}).get("version") != version:
        failures.append(f"{name} version {modules.get(name, {}).get('version')!r}, expected {version!r}")
for name, sha in expected_shas.items():
    if modules.get(name, {}).get("sha") != sha:
        failures.append(f"{name} sha {modules.get(name, {}).get('sha')!r}, expected {sha!r}")
if ides != expected_ides:
    failures.append(f"IDE set/order {ides!r}, expected {expected_ides!r}")
expected_infra_repo = f"https://github.com/{sys.argv[11]}"
if modules.get("infra", {}).get("repoUrl") != expected_infra_repo:
    failures.append(
        f"infra repoUrl {modules.get('infra', {}).get('repoUrl')!r}, expected {expected_infra_repo!r}"
    )
for field, expected in (("version", "v0.6.8"), ("source", "custom"), ("channel", "stable")):
    if modules.get("infra", {}).get(field) != expected:
        failures.append(f"infra {field} {modules.get('infra', {}).get(field)!r}, expected {expected!r}")
for failure in failures:
    print(f"MISSING manifest contract: {failure}", file=sys.stderr)
sys.exit(bool(failures))
PYEOF
}

# A SKILL.md asserts content, not presence: non-empty with YAML front matter
# (BH-5: an emptied/tampered file must never verify as "toolchain present").
skill_ok() {
  local f="$skills_dir/$1/SKILL.md"
  python3 - "$f" <<'PYEOF'
import pathlib, sys
path = pathlib.Path(sys.argv[1])
if not path.is_file():
    raise SystemExit(1)
lines = path.read_text().splitlines()
if not lines or lines[0] != "---":
    raise SystemExit(1)
try:
    close = lines.index("---", 1)
except ValueError:
    raise SystemExit(1)
if not any(line.strip() for line in lines[close + 1:]):
    raise SystemExit(1)
PYEOF
}

# Validate the complete generated surface against the tracked installer
# manifests. Hashes bind every materialized skill to the exact installed
# module content; strict wrapper bodies prevent malformed false greens.
materialization_ok() {
  local mode="${1:-full}"
  python3 "$(dirname "${BASH_SOURCE[0]}")/bmad-security-patch.py" "$skills_dir" --skills --verify || return 1
  python3 - "$skill_manifest" "$files_manifest" "$skills_dir" "$opencode_commands_dir" "$mode" <<'PYEOF'
import csv, hashlib, pathlib, sys

skill_manifest = pathlib.Path(sys.argv[1])
files_manifest = pathlib.Path(sys.argv[2])
skills_dir = pathlib.Path(sys.argv[3])
commands_dir = pathlib.Path(sys.argv[4])
mode = sys.argv[5]
failures = []

for required in (skill_manifest, files_manifest):
    if not required.is_file():
        failures.append(f"tracked manifest missing: {required}")
if failures:
    for failure in failures:
        print(f"MISSING materialization contract: {failure}", file=sys.stderr)
    raise SystemExit(1)

with skill_manifest.open(newline="") as handle:
    rows = list(csv.DictReader(handle))
with files_manifest.open(newline="") as handle:
    file_hashes = {row["path"]: row["hash"] for row in csv.DictReader(handle)}

ids = [row["canonicalId"] for row in rows]
if len(ids) != len(set(ids)):
    failures.append("duplicate canonicalId entries in skill-manifest.csv")
expected = {row["canonicalId"]: row for row in rows}
if mode == "skip-infra":
    expected = {key: row for key, row in expected.items() if row["module"] != "infra"}

actual_skills = {path.name for path in skills_dir.iterdir() if path.is_dir()} if skills_dir.is_dir() else set()
actual_commands = {path.stem for path in commands_dir.glob("*.md")} if commands_dir.is_dir() else set()
if mode == "skip-infra":
    actual_skills.discard("bmad-agent-devops")
    actual_commands.discard("bmad-agent-devops")
expected_ids = set(expected)
if actual_skills != expected_ids:
    failures.append(
        f"skill IDs missing={sorted(expected_ids - actual_skills)!r} extra={sorted(actual_skills - expected_ids)!r}"
    )
if actual_commands != expected_ids:
    failures.append(
        f"OpenCode command IDs missing={sorted(expected_ids - actual_commands)!r} extra={sorted(actual_commands - expected_ids)!r}"
    )

for skill_id, row in expected.items():
    skill_path = skills_dir / skill_id / "SKILL.md"
    manifest_path = row["path"].removeprefix("_bmad/")
    expected_hash = file_hashes.get(manifest_path)
    if not skill_path.is_file() or not expected_hash:
        failures.append(f"{skill_id}: skill or tracked hash missing")
    elif hashlib.sha256(skill_path.read_bytes()).hexdigest() != expected_hash:
        failures.append(f"{skill_id}: skill hash differs from files-manifest.csv")

    command_path = commands_dir / f"{skill_id}.md"
    if not command_path.is_file():
        failures.append(f"{skill_id}: OpenCode command missing")
        continue
    lines = command_path.read_text().splitlines()
    try:
        close = lines.index("---", 1) if lines and lines[0] == "---" else -1
    except ValueError:
        close = -1
    body = "\n".join(lines[close + 1:]).strip() if close > 0 else ""
    if close <= 0 or body != f"@skills/{skill_id}":
        failures.append(f"{skill_id}: OpenCode command is malformed or targets the wrong skill")

for failure in failures:
    print(f"MISSING materialization contract: {failure}", file=sys.stderr)
raise SystemExit(bool(failures))
PYEOF
}

# The vendored infra tree carries a digest of record (sha256 of every file,
# written by vendor_infra straight out of the pinned tarball). verify re-checks
# content against it (AA-2/BH-5: pin fidelity, not presence).
infra_ok() {
  local dir="$skills_dir/bmad-agent-devops"
  skill_ok bmad-agent-devops || return 1
  [[ -f "$dir/$VENDOR_DIGEST" ]] || return 1
  [[ "$(sha256sum "$dir/$VENDOR_DIGEST" | cut -d' ' -f1)" == "$INFRA_VENDOR_MANIFEST_SHA256" ]] || return 1
  ( cd "$dir" && sha256sum --check --quiet "$VENDOR_DIGEST" )
}

verify() {
  local failures=0
  python3 "$(dirname "${BASH_SOURCE[0]}")/bmad-security-patch.py" "$skills_dir" --skills --verify || failures=1
  if [[ -d "$workspace/node_modules/bmad-method" ]]; then
    python3 "$(dirname "${BASH_SOURCE[0]}")/bmad-security-patch.py" "$workspace/node_modules/bmad-method" --verify || failures=1
  fi
  for skill in "${REQUIRED_SKILLS[@]}"; do
    if ! skill_ok "$skill"; then
      printf 'MISSING skill asset: %s (absent, empty, or no front matter)\n' "$skills_dir/$skill/SKILL.md" >&2
      failures=1
    fi
  done
  if ! materialization_ok; then
    failures=1
  fi
  if [[ ! -f "$manifest" ]]; then
    printf 'MISSING manifest: %s\n' "$manifest" >&2
    failures=1
  elif ! manifest_contract_ok; then
    failures=1
  fi
  if ! durable_config check; then
    failures=1
  fi
  if ! python3 "$(dirname "${BASH_SOURCE[0]}")/bmad-final-manifest.py" "$workspace" --verify; then
    failures=1
  fi
  if skill_ok bmad-agent-devops; then
    if [[ ! -f "$skills_dir/bmad-agent-devops/$VENDOR_DIGEST" ]]; then
      printf 'MISSING infra vendor digest: %s (unverifiable provenance — re-vendor)\n' \
        "$skills_dir/bmad-agent-devops/$VENDOR_DIGEST" >&2
      failures=1
    elif ! infra_ok; then
      printf 'MISSING infra pin fidelity: vendored content or its trusted digest drifted from the pinned tarball\n' >&2
      failures=1
    fi
  fi
  return "$failures"
}

backup_bmad() {
  # BH-10: timestamp+pid, no -p — a same-second collision is an invariant
  # violation, not data to silently merge.
  local stamp
  stamp="$(date -u +%Y%m%dT%H%M%SZ)-$$"
  local backup_root="$workspace/_bmad-backup/$stamp"
  if [[ -d "$workspace/_bmad" ]]; then
    mkdir -p "$workspace/_bmad-backup"
    mkdir "$backup_root" \
      || { printf 'backup collision at %s — refusing to merge snapshots\n' "$backup_root" >&2; return 1; }
    cp -a "$workspace/_bmad/." "$backup_root/"
    [[ ! -d "$skills_dir" ]] || cp -a "$skills_dir" "$backup_root/agents-skills"
    [[ ! -d "$opencode_commands_dir" ]] || cp -a "$opencode_commands_dir" "$backup_root/opencode-commands"
    printf 'Backed up _bmad -> %s\n' "$backup_root"
  fi
}

fetch_infra_source() {
  local tmp="$1"
  curl -fsSLo "$tmp/infra.tar.gz" \
    "https://github.com/${INFRA_REPO}/archive/${INFRA_SHA}.tar.gz"
  printf '%s  %s\n' "$INFRA_TARBALL_SHA256" "$tmp/infra.tar.gz" \
    | sha256sum --check --strict --status
  tar -xzf "$tmp/infra.tar.gz" -C "$tmp"
  local src
  src="$(find "$tmp" -maxdepth 1 -type d -name 'bmad-module-infrastructure-devops-*' | head -1)"
  [[ -d "$src/skills/bmad-agent-devops" ]] \
    || { printf 'infra tarball layout unexpected: %s\n' "$src" >&2; return 1; }
  printf '%s\n' "$src"
}

durable_config() {
  local mode="${1:-check}"
  python3 - "$workspace/_bmad" "$mode" <<'PYEOF'
import json, os, pathlib, re, sys, tomllib

bmad = pathlib.Path(sys.argv[1])
mode = sys.argv[2]
custom_path = bmad / "custom/config.toml"
user_path = bmad / "config.user.toml"
team_path = bmad / "config.toml"
if not custom_path.is_file() or not user_path.is_file() or not team_path.is_file():
    print("MISSING durable BMAD config file", file=sys.stderr)
    raise SystemExit(1)
with custom_path.open("rb") as handle:
    team = tomllib.load(handle)
with user_path.open("rb") as handle:
    user = tomllib.load(handle)

def merge_nested(base, override):
    result = dict(base)
    for key, value in override.items():
        result[key] = merge_nested(result.get(key, {}), value) if isinstance(value, dict) and isinstance(result.get(key, {}), dict) else value
    return result

private_path = bmad / "custom/config.user.toml"
if private_path.is_file():
    with private_path.open("rb") as handle:
        user = merge_nested(user, tomllib.load(handle))

def yaml_value(value):
    if isinstance(value, (dict, list)):
        return json.dumps(value)
    if isinstance(value, bool):
        return "true" if value else "false"
    if isinstance(value, (int, float)):
        return str(value)
    return json.dumps(str(value))

def yaml_lines(values):
    lines = []
    for key, value in values.items():
        if isinstance(value, list):
            lines.append(f"{json.dumps(key)}:")
            lines.extend(f"  - {json.dumps(item)}" for item in value)
        else:
            lines.append(f"{json.dumps(key)}: {yaml_value(value)}")
    return lines

core = {**team.get("core", {}), **user.get("core", {})}
modules = team.get("modules", {})
user_modules = user.get("modules", {})
failures = []
for module in ("core", "bmm", "tea", "bmb", "cis", "infra"):
    path = bmad / module / "config.yaml"
    if not path.is_file():
        failures.append(f"missing {path}")
        continue
    existing = path.read_text()
    header = []
    for line in existing.splitlines():
        if line.startswith("#") or not line.strip():
            header.append(line)
        else:
            break
    values = core if module == "core" else {
        **modules.get(module, {}), **user_modules.get(module, {})
    }
    body = yaml_lines(values)
    if module != "core":
        body.extend(["", "# Core Configuration Values"])
        body.extend(yaml_lines(core))
    expected = "\n".join(header + body).rstrip() + "\n"
    if mode == "write":
        path.write_text(expected)
    elif existing != expected:
        failures.append(f"{path} does not reflect custom/config.toml")

def section_blocks(text):
    blocks, current, lines = {}, None, []
    for line in text.splitlines():
        match = re.match(r"^\[(core|modules\.[^]]+)\]$", line.strip())
        any_section = re.match(r"^\[[^]]+\]$", line.strip())
        if match:
            if current:
                blocks[current] = lines
            current, lines = match.group(1), [line]
        elif any_section:
            if current:
                blocks[current] = lines
            current, lines = None, []
        elif current:
            lines.append(line)
    if current:
        blocks[current] = lines
    return blocks

custom_blocks = section_blocks(custom_path.read_text())
central = team_path.read_text()
central_blocks = section_blocks(central)
for name, expected in custom_blocks.items():
    actual = central_blocks.get(name, [])
    if [line for line in actual if line.strip()] != [line for line in expected if line.strip()]:
        failures.append(f"config.toml section [{name}] differs from custom/config.toml")

if mode == "write":
    lines = central.splitlines()
    kept, skipping = [], False
    for line in lines:
        section = re.match(r"^\[([^]]+)\]$", line.strip())
        if section:
            skipping = section.group(1) == "core" or section.group(1).startswith("modules.")
        if not skipping:
            kept.append(line)
    insert = next((i for i, line in enumerate(kept) if line.startswith("[agents.")), len(kept))
    rendered = []
    for block in custom_blocks.values():
        rendered.extend(block)
        rendered.append("")
    merged = kept[:insert] + rendered + kept[insert:]
    team_path.write_text("\n".join(merged).rstrip() + "\n")
    failures = []

# Standalone community skill compatibility is generated from our durable TOML.
# Never invoke upstream setup/legacy migration helpers; they can remove core files.
shared_core = {key: value for key, value in team.get("core", {}).items()
               if key not in ("user_name", "communication_language")}
shared_lines = yaml_lines(shared_core)
for name, values in modules.items():
    shared_lines.extend(["", f"{name}:"])
    shared_lines.extend("  " + line for line in yaml_lines(values))
personal_lines = yaml_lines(user.get("core", {}))
for name, values in user_modules.items():
    personal_lines.extend(["", f"{name}:"])
    personal_lines.extend("  " + line for line in yaml_lines(values))
compatibility = {
    bmad / "config.yaml": "\n".join(shared_lines).rstrip() + "\n",
    bmad / "config.user.yaml": "\n".join(personal_lines).rstrip() + "\n",
}
help_source = bmad / "infra/module-help.csv"
if help_source.is_file():
    compatibility[bmad / "module-help.csv"] = help_source.read_text()
else:
    failures.append("missing infra help source")
for path, expected in compatibility.items():
    if path.is_symlink():
        failures.append(f"refusing generated compatibility symlink: {path}")
    elif mode == "write":
        if path.name == "config.user.yaml":
            fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC | os.O_NOFOLLOW, 0o600)
            os.fchmod(fd, 0o600)
            with os.fdopen(fd, "w") as handle:
                handle.write(expected)
        else:
            path.write_text(expected)
    elif not path.is_file() or path.read_text() != expected:
        failures.append(f"{path} does not reflect durable standalone skill compatibility")

for failure in failures:
    print(f"MISSING durable config contract: {failure}", file=sys.stderr)
raise SystemExit(bool(failures))
PYEOF
}

install_modules() (
  # Repo-frozen installer (root devDependency bmad-method@6.12.4 — the lockfile
  # pins it; no new dependencies are introduced here). The audited infra
  # tarball is exposed as a package-free local custom source so the installer
  # generates its manifest/help/IDE artifacts instead of deleting them.
  local installer="$workspace/node_modules/bmad-method/tools/installer/bmad-cli.js"
  if [[ ! -f "$installer" ]]; then
    printf 'bmad-method@%s installer not found at %s — run: pnpm install --frozen-lockfile --ignore-scripts\n' \
      "$BMAD_METHOD_VERSION" "$installer" >&2
    return 1
  fi
  local tmp src
  tmp="$(mktemp -d)"
  trap 'rm -rf "$tmp"' EXIT
  local support_dir runtime_root
  support_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
  runtime_root="$(cd "$workspace/node_modules/bmad-method" && pwd -P)"
  python3 "$support_dir/bmad-reviewed-payloads.py" "$tmp/payloads"
  python3 "$support_dir/bmad-security-patch.py" "$runtime_root"
  mkdir -m 700 "$tmp/home"
  env -u NODE_OPTIONS -u NODE_PATH -u GITHUB_TOKEN -u GH_TOKEN -u NPM_TOKEN \
  HOME="$tmp/home" NPM_CONFIG_USERCONFIG=/dev/null NPM_CONFIG_GLOBALCONFIG=/dev/null \
  BMAD_REVIEWED_PAYLOAD_ROOT="$tmp/payloads" \
  BMAD_REVIEWED_RUNTIME_ROOT="$runtime_root" \
  npm_config_ignore_scripts=true npm_config_offline=true \
  node --require "$support_dir/bmad-reviewed-resolver.cjs" "$installer" install \
    --directory "$workspace" \
    --modules bmm,tea,bmb,cis \
    --tools codex,opencode \
    --custom-source "$tmp/payloads/infra" \
    --action update --shims \
    --user-name Stirling \
    --communication-language English \
    --document-output-language English \
    --output-folder _bmad-output \
    --set core.project_name=forgetfuldrinker \
    -y
  vendor_infra_from_source "$tmp/payloads/infra"
  durable_config write
)

vendor_infra_from_source() {
  local src="$1"
  [[ ! -d "$src/skills" ]] || src="$src/skills"
  # Vendored markdown/Python only: copy skill assets and module metadata; the
  # module's package.json/package-lock.json are explicitly NOT installed
  # (never `npm install` inside the module repo — AC2).
  mkdir -p "$skills_dir" "$workspace/_bmad/infra"
  rm -rf "$skills_dir/bmad-agent-devops"
  cp -a "$src/bmad-agent-devops" "$skills_dir/"
  cp "$src/module.yaml" "$src/module-help.csv" "$workspace/_bmad/infra/"

  # Digest of record: sha256 of every vendored file (the digest file itself
  # excluded). verify() re-checks content against this at every run.
  ( cd "$skills_dir/bmad-agent-devops" \
      && find . -type f ! -name "$VENDOR_DIGEST" -print0 | sort -z | xargs -0 sha256sum ) \
      > "$skills_dir/bmad-agent-devops/$VENDOR_DIGEST"

  # Record the pin in the BMAD manifest (exact "- name: infra" entry only).
  if [[ -f "$manifest" ]]; then
    python3 - "$manifest" "$INFRA_REPO" "$INFRA_SHA" <<'PYEOF'
import re, sys
path, repo, sha = sys.argv[1], sys.argv[2], sys.argv[3]
lines = open(path).read().splitlines(keepends=True)
start = None
for i, line in enumerate(lines):
    if re.match(r"^\s*- name:\s*infra\s*$", line):
        start = i
        break
if start is None:
    print("infra entry missing from manifest", file=sys.stderr)
    sys.exit(1)
end = len(lines)
for j in range(start + 1, len(lines)):
    if re.match(r"^\s*- name:", lines[j]) or re.match(r"^ides:", lines[j]):
        end = j
        break
block = "".join(lines[start:end])
block = re.sub(r"^\s+localPath:.*\n", "", block, flags=re.MULTILINE)
fields = {
    "version": "v0.6.8",
    "source": "custom",
    "repoUrl": f"https://github.com/{repo}",
    "channel": "stable",
    "sha": sha,
}
for key, value in fields.items():
    if re.search(rf"^\s+{key}:", block, re.MULTILINE):
        block = re.sub(rf"^(\s+){key}:.*$", rf"\g<1>{key}: {value}", block, flags=re.MULTILINE)
    else:
        block = block.rstrip("\n") + f"\n    {key}: {value}\n"
lines[start:end] = [block]
open(path, "w").write("".join(lines))
PYEOF
  fi
  printf 'Vendored infra module at %s (markdown/Python only).\n' "$INFRA_SHA"
}

# Subshell body: BH-11 — the tarball temp dir is reclaimed via trap on ANY
# failure path (curl/sha256/tar/copy), never leaked into /tmp.
vendor_infra() (
  local tmp src
  tmp="$(mktemp -d)"
  trap 'rm -rf "$tmp"' EXIT
  src="$(fetch_infra_source "$tmp")"
  vendor_infra_from_source "$src"
)

if [[ "$command" == "verify" ]]; then
  if verify; then
    printf 'BMAD toolchain assets present (workspace: %s).\n' "$workspace"
    exit 0
  fi
  exit 1
fi

# Ensure repairs the exact reviewed npm source before the verify-first fast path.
# A fresh package install may restore upstream bytes while skills remain intact.
runtime_root="$workspace/node_modules/bmad-method"
if [[ -d "$runtime_root" ]]; then
  python3 "$(dirname "${BASH_SOURCE[0]}")/bmad-security-patch.py" "$runtime_root"
fi

if [[ -f "$skills_dir/bmad-brainstorming/scripts/brain.py" ]]; then
  if ! python3 "$(dirname "${BASH_SOURCE[0]}")/bmad-security-patch.py" "$skills_dir" --skills; then
    printf 'Generated BMAD helper requires complete reviewed regeneration.\n' >&2
  fi
fi

# ensure
if verify; then
  printf 'BMAD toolchain present — verify-first no-op (workspace: %s).\n' "$workspace"
  exit 0
fi

# Minimal-surface repair: config-only drift is re-synchronized from the tracked
# custom file; isolated infra drift is re-vendored. Official materialization or
# manifest drift takes the guarded full installer path.
modules_intact=1
for skill in "bmad-brainstorming" "bmad-create-story" "bmad-testarch-atdd" "bmad-agent-builder" "bmad-cis-storytelling"; do
  skill_ok "$skill" || { modules_intact=0; break; }
done
materialization_ok skip-infra || modules_intact=0
manifest_contract_ok skip-infra || modules_intact=0

if materialization_ok && manifest_contract_ok && infra_ok; then
  backup_bmad
  durable_config write
elif [[ "$modules_intact" -eq 1 && -f "$manifest" ]]; then
  backup_bmad
  vendor_infra
  durable_config write
else
  # Full install path. BH-1/BH-10: confirm the repo-frozen installer BEFORE
  # taking any backup, so an aborted run leaves no noise snapshot.
  installer="$workspace/node_modules/bmad-method/tools/installer/bmad-cli.js"
  if [[ ! -f "$installer" ]]; then
    printf 'bmad-method@%s installer not found at %s — run: pnpm install --frozen-lockfile --ignore-scripts\n' \
      "$BMAD_METHOD_VERSION" "$installer" >&2
    exit 1
  fi
  backup_bmad
  install_modules
fi

# Bind final adapter-modified YAML bytes after every repair/install path.
python3 "$(dirname "${BASH_SOURCE[0]}")/bmad-final-manifest.py" "$workspace"

if verify; then
  printf 'BMAD toolchain installed and verified (workspace: %s).\n' "$workspace"
  exit 0
fi
printf 'BMAD toolchain ensure failed verification after install.\n' >&2
exit 1
