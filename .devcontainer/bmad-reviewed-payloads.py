"""Restore the pinned v7 skills and the exact runtime produced by BMad setup."""
import argparse
import hashlib
import io
import json
import os
from pathlib import Path, PurePosixPath
import shutil
import tarfile
import tempfile
import tomllib
import urllib.request

TOOLS = Path(__file__).resolve().parent / "tools"
REVIEW = json.loads((TOOLS / "bmad-7.3.0-review.json").read_text())
SKILLS = Path(".agents/skills")
INFRA = "bmad-agent-devops"
ADAPTER = SKILLS / INFRA / "bmod.toml"


def check(condition, message):
    if not condition:
        raise ValueError(message)


def extract(spec, dest, raw):
    check(len(raw) == spec["bytes"] and hashlib.sha256(raw).hexdigest() == spec["sha256"],
          f"Unreviewed release archive for {spec['repo']}")
    prefix = spec["repo"].split("/")[-1] + "-" + spec["commit"]
    expanded = 0
    with tarfile.open(fileobj=io.BytesIO(raw), mode="r:gz") as tar:
        for i, member in enumerate(tar):
            expanded += member.size
            check(i < 20000 and 0 <= member.size <= 32 << 20 and expanded <= 256 << 20,
                  "Archive expansion limit exceeded")
            path = PurePosixPath(member.name)
            check(path.parts[0] == prefix and ".." not in path.parts, "Invalid archive path")
            for subtree in spec["subtrees"]:
                base = PurePosixPath(prefix, subtree)
                if not path.is_relative_to(base) or member.isdir():
                    continue
                check(member.isfile() and not member.islnk(), "Unexpected payload member")
                rel = path.relative_to(base)
                if subtree.endswith(INFRA):
                    rel = PurePosixPath(INFRA, rel)
                check(len(rel.parts) >= 2 and rel.parts[0] in REVIEW["skills"], "Unexpected skill")
                target = dest / rel
                target.parent.mkdir(parents=True, exist_ok=True)
                with target.open("xb") as output:
                    shutil.copyfileobj(tar.extractfile(member), output)


def acquire(dest):
    for spec in REVIEW["sources"].values():
        if not spec["subtrees"]:
            continue
        url = f"https://codeload.github.com/{spec['repo']}/tar.gz/{spec['commit']}"
        with urllib.request.urlopen(url, timeout=120) as response:
            check(response.url == url, "Unexpected archive redirect")
            extract(spec, dest, response.read(spec["bytes"] + 1))


def verify_skills(root):
    for name, expected in REVIEW["skills"].items():
        folder = root / SKILLS / name
        check(folder.is_dir() and not folder.is_symlink(), f"Missing or linked skill {name}")
        files = {}
        for item in folder.rglob("*"):
            check(not item.is_symlink(), f"Linked content in {name}")
            if item.is_dir() or item == root / ADAPTER or "__pycache__" in item.parts:
                continue
            check(item.is_file(), f"Invalid content in {name}")
            files[item.relative_to(folder).as_posix()] = hashlib.sha256(item.read_bytes()).hexdigest()
        digest = hashlib.sha256(json.dumps(files, sort_keys=True).encode()).hexdigest()
        check(digest == expected, f"Skill inventory mismatch for {name}")


def legacy():
    yield Path("_bmad/config.user.toml")
    for name in sorted(set(REVIEW["legacySkills"]) - REVIEW["skills"].keys()):
        yield SKILLS / name
    for name in REVIEW["legacySkills"]:
        yield Path(".opencode/commands") / (name + ".md")


def generated(root, source):
    yield ADAPTER, (TOOLS / INFRA / "bmod.toml").read_bytes()
    for path, src in REVIEW["runtime"].items():
        yield Path(path), (source / SKILLS / src).read_bytes()
    team = tomllib.loads((root / "_bmad/custom/config.toml").read_text())
    user = root / "_bmad/custom/config.user.toml"
    check(not user.is_symlink(), "Refusing linked personal configuration")
    personal = tomllib.loads(user.read_text()) if user.is_file() else {}
    # JSON strings are YAML scalars. No community setup or cleanup helpers run.
    infra = {**team["modules"]["infra"], **personal.get("modules", {}).get("infra", {})}
    lines = [f"{k}: {json.dumps(v)}" for k, v in team["core"].items() if k in ("project_name", "output_folder")]
    lines += ['document_output_language: "English"', "infra:"]
    lines += [f"  {k}: {json.dumps(v)}" for k, v in infra.items()]
    yield Path("_bmad/config.yaml"), ("\n".join(lines) + "\n").encode()
    profile = personal.get("core", {})
    personal_lines = [f"{k}: {json.dumps(v)}" for k, v in profile.items() if k == "user_name"]
    personal_lines.append('communication_language: "English"')
    yield Path("_bmad/config.user.yaml"), ("\n".join(personal_lines) + "\n").encode()
    yield Path("_bmad/module-help.csv"), (root / "_bmad/infra/module-help.csv").read_bytes()


def verify(root):
    verify_skills(root)
    for folder in ("_bmad", "_bmad/custom", "_bmad/scripts", "_bmad/method", "_bmad/method/scripts"):
        check(not (root / folder).is_symlink(), f"Linked runtime directory: {folder}")
    for path, data in generated(root, root):
        file = root / path
        check(not file.is_symlink() and file.is_file() and file.read_bytes() == data,
              f"Runtime output missing or stale: {path}")
    check((root / "_bmad/config.user.yaml").stat().st_mode & 0o077 == 0, "Private config permissions")
    for path in legacy():
        check(not (root / path).exists() and not (root / path).is_symlink(),
              f"Retired v6 materialization: {path}")
    print(f"BMAD 7.3.0 verified: {len(REVIEW['skills'])} skills and {len(REVIEW['runtime'])} runtime files")


def restore(root):
    # A worktree may read an already verified shared installation. Its local
    # scripts and compatibility files still belong to this checkout.
    shared = (root / ".agents").is_symlink()
    for directory in (SKILLS, "_bmad", "_bmad/custom", "_bmad/scripts", "_bmad/method",
                      "_bmad/method/scripts", ".opencode", ".opencode/commands", "_bmad-backup"):
        check(not (root / directory).is_symlink(), f"Refusing repair through linked {directory}")
    with tempfile.TemporaryDirectory(dir=root, prefix=".bmad-stage-") as stage:
        staging = Path(stage)
        source = root if shared else staging
        if not shared:
            acquire(staging / SKILLS)
        verify_skills(source)
        changes = [] if shared else [SKILLS / name for name in REVIEW["skills"]]
        # Do not shadow an existing personal choice. The new optional Creative
        # voice guide has no equivalent in v6 and defaults to no custom guide.
        user = Path("_bmad/custom/config.user.toml")
        check(not (root / user).is_symlink(), "Refusing linked personal configuration")
        if not (root / user).exists() or (root / user).stat().st_size == 0:
            (staging / user).parent.mkdir(parents=True, exist_ok=True)
            (staging / user).write_text('[modules.creative]\nvoice_guide = ""\n')
            changes.append(user)
        for path, data in generated(root, source):
            if shared and path == ADAPTER:
                check((root / path).read_bytes() == data, "Stale shared infrastructure module")
                continue
            target = staging / path
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(data)
            if path != ADAPTER:
                changes.append(path)
        backups = root / "_bmad-backup"
        backups.mkdir(exist_ok=True)
        backup = Path(tempfile.mkdtemp(dir=backups, prefix="before-v7-"))
        shutil.copytree(root / "_bmad", backup / "_bmad", symlinks=True)
        moved, written = [], []
        try:
            for path in [*changes, *legacy()]:
                if shared and path.is_relative_to(SKILLS):
                    continue
                target = root / path
                if target.exists() or target.is_symlink():
                    prior = backup / "replaced" / path
                    prior.parent.mkdir(parents=True, exist_ok=True)
                    target.rename(prior)
                    moved.append((target, prior))
                if (staging / path).exists():
                    target.parent.mkdir(parents=True, exist_ok=True)
                    (staging / path).rename(target)
                    written.append((target, staging / path))
            verify(root)
        except BaseException:
            for target, replacement in reversed(written):
                target.rename(replacement)
            for target, prior in reversed(moved):
                prior.rename(target)
            raise


def main():
    os.umask(0o077)
    parser = argparse.ArgumentParser()
    parser.add_argument("mode", choices=["verify", "ensure"])
    parser.add_argument("--workspace", required=True, type=Path)
    args = parser.parse_args()
    root = args.workspace.resolve(strict=True)
    try:
        verify(root)
    except (OSError, ValueError) as error:
        if args.mode != "ensure":
            raise SystemExit(str(error)) from error
        print(f"Restoring BMAD: {error}", flush=True)
        restore(root)


if __name__ == "__main__":
    main()
