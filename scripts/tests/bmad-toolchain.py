"""Offline checks for a real v7 installation and disposable repair cases."""
import hashlib
import importlib.util
import io
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tarfile
import tempfile
import tomllib
import unittest
from unittest.mock import patch

import yaml

ROOT = Path(__file__).resolve().parents[2]
SPEC = importlib.util.spec_from_file_location("restore", ROOT / ".devcontainer/bmad-reviewed-payloads.py")
restore = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(restore)
SKILLS = ROOT / restore.SKILLS
BMAD = ROOT / "_bmad"
OUTPUT = ROOT / "_bmad-output"
INIT = OUTPUT / "initiative-forgetfuldrinker"


def invoke(path, *args):
    return json.loads(subprocess.check_output([sys.executable, "-B", path, *args], cwd=ROOT))


def ticket_status(container):
    return invoke(BMAD / "method/scripts/tickets.py", "--project-root", ROOT, "status", container)


class Installation(unittest.TestCase):
    def test_exact_installation(self):
        restore.verify(ROOT)
        self.assertEqual(len(restore.REVIEW["skills"]), 40)
        self.assertEqual(len(restore.REVIEW["runtime"]), 14)
        self.assertFalse((ROOT / "node_modules/bmad-method").exists())
        knowledge = invoke(BMAD / "scripts/knowledge.py", "--root", SKILLS)
        self.assertEqual(knowledge["problems"], [])
        self.assertEqual({item["module"] for item in knowledge["skills"]},
                         {"core-tools", "method", "creative", "toolsmith", "infra", "tea"})
        for module in ("core-tools", "method", "creative", "toolsmith", "infra", "tea"):
            directory = {"infra": "bmad-agent-devops", "creative": "bmad-creative-agent-director"}.get(module, "bmod-" + module)
            manifest = tomllib.loads((SKILLS / directory / "bmod.toml").read_text())["bmod"]
            self.assertEqual(manifest["version"], {"infra": "0.6.8", "tea": "4.11.0"}.get(module, "7.3.0"))

    def test_v7_settings(self):
        args = ["--project-root", ROOT, "--root", SKILLS]
        script = BMAD / "scripts/resolve_config.py"
        self.assertTrue(invoke(script, *args, "--check")["ok"])
        config = invoke(script, *args)
        self.assertEqual(config["core"]["active_initiative"], INIT.name)
        self.assertEqual(config["modules"]["method"]["repo_topology"], "monorepo")
        tea = config["modules"]["tea"]
        defaults = tomllib.loads((SKILLS / "bmod-tea/bmod.toml").read_text())["bmod"]["config_defaults"]
        self.assertEqual(set(tea), set(defaults))
        self.assertTrue(all(isinstance(v, str) for v in tea.values()))
        self.assertEqual([tea["test_stack_type"], tea["tea_pact_mcp"], tea["tea_browser_automation"]], ["mobile", "none", "cli"])
        ci = invoke(BMAD / "scripts/resolve_customization.py", "--project-root", ROOT, "--skill",
                    SKILLS / "bmad-tea-framework", "--key", "workflow.ci")
        self.assertEqual(ci["workflow.ci"]["ci_platform"], "github-actions")
        old = invoke(SKILLS / "bmad/scripts/migrate_v6.py", *args, "--skill", SKILLS / "bmad")
        for key in ("legacy_leftovers", "stale_config_keys", "unused_customizations"):
            self.assertEqual(old[key], [])

    def test_catalog_containment(self):
        script = SKILLS / "bmad-brainstorming/scripts/brain.py"
        self.assertEqual(hashlib.sha256(script.read_bytes()).hexdigest(), restore.REVIEW["brainSha256"])
        self.assertIn("if not path.is_relative_to(base):", script.read_text())

    def test_ticket_joins(self):
        status = ticket_status(INIT)
        self.assertFalse(status["undeclared_after"] or status["order_conflict"] or status["unpinned_after"])
        old = yaml.safe_load((INIT / "archive-v6/sprint-status.yaml").read_text())["development_status"]
        original = {k for k in old if k[:1].isdigit()}
        self.assertEqual(len(original), 51)
        indexed = {}
        for epic in status["epics"]:
            if not epic.get("folder"):
                continue
            directory = INIT / "tickets" / epic["slug"]
            manifest = directory / "tickets/tickets.toml"
            if not manifest.is_file():
                continue
            requirements = (directory / (epic["slug"] + ".md")).read_text()
            for row in tomllib.loads(manifest.read_text())["entry"]:
                if "v6_key" not in row:
                    continue
                key = row["v6_key"]
                self.assertNotIn(key, indexed)
                self.assertEqual(key.split("-")[:2], [str(epic["id"]), str(row["id"])])
                self.assertTrue(row["covers"])
                for ref in row["covers"]:
                    self.assertIn("- " + ref + " (", requirements)
                indexed[key] = next(t for t in status["tickets"] if t["epic"] == epic["slug"] and t["id"] == row["id"])
        self.assertEqual(set(indexed), original)
        for key in original:
            if old[key] == "done":
                self.assertEqual(indexed[key]["status"], "done", key)
        self.assertFalse(ticket_status(OUTPUT / "backlog")["order_conflict"])


class Restore(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.root = Path(directory.name)
        shutil.copytree(BMAD, self.root / "_bmad", ignore=shutil.ignore_patterns("*.user.*", "__pycache__"))
        self.skills = self.root / restore.SKILLS
        self.skills.mkdir(parents=True)

    def stage(self, directory):
        for name in restore.REVIEW["skills"]:
            shutil.copytree(SKILLS / name, directory / name, ignore=shutil.ignore_patterns("__pycache__"))

    def test_repair_and_noop(self):
        other = self.skills / "unrelated"
        other.write_bytes(b"untouched")
        retired = self.skills / "bmad-create-story"
        retired.mkdir()
        old = self.root / ".opencode/commands/bmad-create-story.md"
        old.parent.mkdir(parents=True)
        old.write_text("@skills/bmad-create-story")
        personal = self.root / "_bmad/custom/config.user.toml"
        personal.write_text('[modules.creative]\nvoice_guide = "existing"\n')
        with patch.object(restore, "acquire", self.stage):
            restore.restore(self.root)
        self.assertFalse(old.exists() or retired.exists())
        self.assertEqual(other.read_bytes(), b"untouched")
        self.assertIn("existing", personal.read_text())
        before = list((self.root / "_bmad-backup").iterdir())
        self.assertEqual(len(before), 1)
        self.assertTrue((before[0] / "replaced/.opencode/commands/bmad-create-story.md").is_file())
        subprocess.run(["bash", ROOT / ".devcontainer/install-bmad.sh", "ensure", "--workspace", self.root], check=True)
        self.assertEqual(before, list((self.root / "_bmad-backup").iterdir()))
        script = self.root / "_bmad/method/scripts/tickets.py"
        script.write_bytes(b"drift")
        with self.assertRaisesRegex(ValueError, "stale"):
            restore.verify(self.root)
        with patch.object(restore, "acquire", self.stage), patch.object(restore, "verify", side_effect=ValueError("rollback")):
            with self.assertRaisesRegex(ValueError, "rollback"):
                restore.restore(self.root)
        self.assertEqual(script.read_bytes(), b"drift")
        self.assertEqual(other.read_bytes(), b"untouched")

    def test_drift_and_links(self):
        self.stage(self.skills)
        file = self.skills / "bmad-tea-automate/SKILL.md"
        file.write_text("stale")
        with self.assertRaisesRegex(ValueError, "inventory"):
            restore.verify(self.root)
        file.unlink()
        file.symlink_to(SKILLS / "bmad-tea-automate/SKILL.md")
        with self.assertRaisesRegex(ValueError, "Linked"):
            restore.verify(self.root)
        self.skills.rename(self.root / "prior")
        self.skills.symlink_to("prior")
        with self.assertRaisesRegex(ValueError, "linked"):
            restore.restore(self.root)

    def test_shared_skills_restore_only_local_runtime(self):
        self.stage(self.skills)
        shared = self.root / "shared-install"
        (self.root / ".agents").rename(shared)
        (self.root / ".agents").symlink_to(shared, target_is_directory=True)
        local = self.root / "_bmad/method/scripts/tickets.py"
        local.unlink()
        old = self.root / "_bmad/config.user.toml"
        old.write_text('[modules.bmm]\nuser_skill_level = "intermediate"\n')
        adapter = self.root / restore.ADAPTER
        original = adapter.stat()
        with patch.object(restore, "acquire", side_effect=AssertionError("unexpected download")):
            restore.restore(self.root)
        self.assertEqual(local.read_bytes(), (BMAD / "method/scripts/tickets.py").read_bytes())
        self.assertFalse(old.exists())
        self.assertTrue(next((self.root / "_bmad-backup").glob("*/replaced/_bmad/config.user.toml")).is_file())
        self.assertEqual(original.st_ino, adapter.stat().st_ino)
        self.assertEqual(original.st_mtime_ns, adapter.stat().st_mtime_ns)
        restore.verify(self.root)

    def test_archive(self):
        spec = restore.REVIEW["sources"]["tea"]
        with self.assertRaisesRegex(ValueError, "Unreviewed"):
            restore.extract(spec, self.skills, b"changed")
        prefix = spec["repo"].split("/")[-1] + "-" + spec["commit"]
        for suffix, kind in (("../other", tarfile.REGTYPE), ("bmad-tea/bad", tarfile.SYMTYPE),
                             ("bmad-tea/bad", tarfile.LNKTYPE), ("unknown/SKILL.md", tarfile.REGTYPE)):
            buf = io.BytesIO()
            with tarfile.open(fileobj=buf, mode="w:gz") as archive:
                item = tarfile.TarInfo(prefix + "/skills/" + suffix)
                item.type = kind
                archive.addfile(item)
            raw = buf.getvalue()
            test = {**spec, "bytes": len(raw), "sha256": hashlib.sha256(raw).hexdigest()}
            with self.assertRaises(ValueError):
                restore.extract(test, self.skills, raw)
        self.assertEqual(list(self.skills.iterdir()), [])


if __name__ == "__main__":
    os.umask(0o077)
    program = unittest.main(exit=False)
    result = program.result
    print(f"# tests {result.testsRun}")
    print(f"# pass {result.testsRun - len(result.errors) - len(result.failures) - len(result.skipped)}")
    print(f"# fail {len(result.errors) + len(result.failures)}")
    sys.exit(0 if result.wasSuccessful() and result.testsRun and not result.skipped else 1)
