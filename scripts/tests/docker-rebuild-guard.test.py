#!/usr/bin/python3
"""Behavioral regressions for VS Code's overlapping removal callers."""

import contextlib
import importlib.util
import io
import multiprocessing
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import time
import unittest
from unittest.mock import patch
import uuid

ROOT = Path(__file__).resolve().parents[2]


def load(name, filename):
    spec = importlib.util.spec_from_file_location(name, ROOT / "scripts/host" / filename)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


guard = load("guard", "docker-rebuild-guard.py")
installer = load("installer", "install-docker-rebuild-guard.py")
CID = "a" * 64
ARGS = ["rm", "-f", CID]
OWNED = f"{CID} 015 - false false\n"
ABSENT = f"Error: No such object: {CID}\n"
CONFLICT = f"Error response from daemon: removal of container {CID} is already in progress\n"


def result(code=0, stdout="", stderr=""):
    return subprocess.CompletedProcess([], code, stdout, stderr)


class Scenario:
    def __init__(self, responses):
        self.responses = iter(responses)
        self.calls = []
        self.now = 0.0

    def run(self, args, **kwargs):
        self.calls.append((args, kwargs["timeout"]))
        response = next(self.responses)
        if isinstance(response, Exception):
            raise response
        return response

    def sleep(self, duration):
        self.now += duration

    def execute(self, args=ARGS, timeout=120):
        output, error = io.StringIO(), io.StringIO()
        with contextlib.redirect_stdout(output), contextlib.redirect_stderr(error):
            code = guard.guarded_remove(args, run=self.run, timeout=timeout,
                                        monotonic=lambda: self.now, sleep=self.sleep)
        return code, output.getvalue(), error.getvalue()


class RemovalTests(unittest.TestCase):
    def test_slow_concurrent_removal_waits_past_extension_retry_budget(self):
        scenario = Scenario([result(stdout=OWNED), result(1, stderr=CONFLICT)]
                            + [result(stdout=OWNED)] * 100
                            + [result(1, stderr=ABSENT)])
        self.assertEqual(scenario.execute(), (0, CID + "\n", ""))
        self.assertEqual(scenario.now, 25)
        self.assertEqual(sum(call[0][1:3] == ["rm", "-f"] for call in scenario.calls), 1)
        self.assertTrue(all("events" not in call[0] for call in scenario.calls))
        self.assertLess(scenario.calls[-1][1], scenario.calls[0][1])

    def test_destroy_before_first_poll_is_not_missed(self):
        self.assertEqual(Scenario([result(stdout=OWNED), result(1, stderr=CONFLICT),
                                  result(1, stderr=ABSENT)]).execute(), (0, CID + "\n", ""))

    def test_disappears_between_identity_check_and_remove(self):
        self.assertEqual(Scenario([result(stdout=OWNED), result(1, stderr=ABSENT),
                                  result(1, stderr=ABSENT)]).execute()[0], 0)

    def test_success_preserves_docker_output(self):
        self.assertEqual(Scenario([result(stdout=OWNED), result(stdout="removed\n")]).execute(),
                         (0, "removed\n", ""))

    def test_non_target_commands_are_transparent(self):
        for args in (["version"], ["exec", "-it", CID, "bash"], ["rm", "-f", "015-dev-container"],
                     ["rm", "-f", CID[:12]], ["rm", "-f", CID, CID], ["rm", "-fv", CID],
                     ["--context", "other", *ARGS], ["volume", "rm", CID]):
            with self.subTest(args=args):
                scenario = Scenario([])
                self.assertIsNone(scenario.execute(args)[0])
                self.assertEqual(scenario.calls, [])

    def test_foreign_missing_or_unproven_identity_delegates(self):
        for identity in (result(stdout=f"{CID} 016 - true false\n"),
                         result(stdout=f"{CID} 10 - false false\n"),
                         result(stdout=f"{CID} - - false false\n"),
                         result(stdout="other 015 - false false\n"),
                         result(1, stderr=ABSENT), result(1, stderr="permission denied")):
            with self.subTest(identity=identity):
                scenario = Scenario([identity])
                self.assertIsNone(scenario.execute()[0])
                self.assertEqual(len(scenario.calls), 1)

    def test_all_three_project_labels_are_protected(self):
        for workspace in sorted(guard.PROTECTED_WORKSPACES):
            with self.subTest(workspace=workspace):
                scenario = Scenario([result(stdout=f"{CID} {workspace} - false false\n"),
                                     result(stdout=CID + "\n")])
                self.assertEqual(scenario.execute()[0], 0)

    def test_future_opted_in_project_is_protected(self):
        scenario = Scenario([result(stdout=f"{CID} 016 true false false\n"),
                             result(stdout=CID + "\n")])
        self.assertEqual(scenario.execute()[0], 0)

    def test_standard_future_devcontainer_is_protected(self):
        scenario = Scenario([result(stdout=f"{CID} - - true true\n"),
                             result(stdout=CID + "\n")])
        self.assertEqual(scenario.execute()[0], 0)

    def test_daemon_and_permission_errors_are_not_removal_success(self):
        for message in ("Cannot connect to the Docker daemon", "permission denied",
                        "Error: No such object: " + "b" * 64,
                        ABSENT + "transport failed", "unexpected server error"):
            with self.subTest(message=message):
                scenario = Scenario([result(stdout=OWNED), result(1, stderr=CONFLICT),
                                     result(1, stderr=message)])
                self.assertEqual(scenario.execute(), (1, "", message))

    def test_unrelated_removal_error_is_preserved(self):
        self.assertEqual(Scenario([result(stdout=OWNED), result(42, stderr="denied")]).execute(),
                         (42, "", "denied"))

    def test_stuck_removal_has_one_deadline(self):
        scenario = Scenario([result(stdout=OWNED), result(1, stderr=CONFLICT)]
                            + [result(stdout=OWNED)] * 10)
        code, _, error = scenario.execute(timeout=1)
        self.assertEqual(code, 124)
        self.assertEqual(scenario.now, 1)
        self.assertIn("Removal was not confirmed", error)
        self.assertNotIn("already in progress", error)  # no second upstream retry budget

    def test_hung_docker_call_fails_closed(self):
        scenario = Scenario([result(stdout=OWNED), subprocess.TimeoutExpired("docker", 120)])
        self.assertEqual(scenario.execute()[0], 124)

    def test_identity_change_fails_closed(self):
        scenario = Scenario([result(stdout=OWNED), result(1, stderr=CONFLICT),
                             result(stdout=f"{CID} 016 - true false\n")])
        self.assertEqual(scenario.execute()[0], 1)

    def test_container_rm_spelling(self):
        scenario = Scenario([result(stdout=OWNED), result(stdout=CID + "\n")])
        self.assertEqual(scenario.execute(["container", *ARGS])[0], 0)

    def test_delegation_uses_real_docker_and_unchanged_arguments(self):
        with patch.object(sys, "argv", ["docker", "exec", "-it", CID, "bash"]), \
                patch.object(guard.os, "execv") as execute:
            guard.main()
        execute.assert_called_once_with("/usr/bin/docker", ["/usr/bin/docker", "exec", "-it", CID, "bash"])


class InstallationTests(unittest.TestCase):
    def test_install_is_durable_idempotent_and_checked(self):
        with tempfile.TemporaryDirectory() as directory:
            home = Path(directory)
            launcher = installer.install(home)
            self.assertTrue(launcher.is_symlink())
            self.assertEqual(launcher.read_bytes(), installer.SOURCE.read_bytes())
            self.assertTrue(os.access(launcher, os.X_OK))
            self.assertEqual(installer.install(home), launcher)
            with patch.dict(os.environ, {"PATH": str(launcher.parent) + ":/usr/bin"}):
                self.assertEqual(installer.install(home, check=True), launcher)
                launcher.resolve().write_text("stale")
                with self.assertRaisesRegex(RuntimeError, "stale"):
                    installer.install(home, check=True)

    def test_install_migrates_the_project015_launcher(self):
        with tempfile.TemporaryDirectory() as directory:
            home = Path(directory)
            legacy = home / ".local/lib/project015/docker-rebuild-guard.py"
            launcher = home / ".local/bin/docker"
            legacy.parent.mkdir(parents=True)
            launcher.parent.mkdir(parents=True)
            legacy.write_text("legacy")
            launcher.symlink_to(legacy)
            self.assertEqual(installer.install(home).readlink(),
                             home / ".local/lib/devcontainer-rebuild-guard/docker")

    def test_foreign_launcher_is_never_replaced(self):
        for symlink in (False, True):
            with self.subTest(symlink=symlink), tempfile.TemporaryDirectory() as directory:
                home = Path(directory)
                launcher = home / ".local/bin/docker"
                launcher.parent.mkdir(parents=True)
                if symlink:
                    launcher.symlink_to("/usr/bin/docker")
                else:
                    launcher.write_text("foreign")
                with self.assertRaisesRegex(RuntimeError, "Refusing"):
                    installer.install(home)
                self.assertEqual(launcher.readlink() if symlink else launcher.read_text(),
                                 Path("/usr/bin/docker") if symlink else "foreign")

    def test_missing_install_and_wrong_path_fail_check(self):
        with tempfile.TemporaryDirectory() as directory:
            home = Path(directory)
            with self.assertRaisesRegex(RuntimeError, "not installed"):
                installer.install(home, check=True)
            installer.install(home)
            with patch.dict(os.environ, {"PATH": "/usr/bin"}):
                with self.assertRaisesRegex(RuntimeError, "PATH"):
                    installer.install(home, check=True)


def live_worker(cid, barrier, queue):
    def synchronized_run(args, **kwargs):
        if args[1:3] == ["rm", "-f"]:
            barrier.wait(timeout=15)  # both callers have proved ownership
        return subprocess.run(args, **kwargs)
    try:
        queue.put(guard.guarded_remove(["rm", "-f", cid], run=synchronized_run))
    except Exception as error:
        queue.put(str(error))


class DockerTests(unittest.TestCase):
    def test_two_real_docker_removers_and_missing_id(self):
        # Use an existing image explicitly selected by the caller; never pull.
        image = os.environ.get("PROJECT015_GUARD_TEST_IMAGE")
        self.assertTrue(image, "Set PROJECT015_GUARD_TEST_IMAGE to an existing Linux image with /bin/sh")
        name = "015-removal-regression-" + uuid.uuid4().hex[:12]
        cid = subprocess.check_output([guard.DOCKER, "run", "-d", "--network=none",
                                       "--name", name, "--label", "devcontainer.workspace=015",
                                       "--entrypoint", "/bin/sh", image, "-c", "sleep 120"], text=True).strip()
        workers = []
        try:
            barrier, queue = multiprocessing.Barrier(2), multiprocessing.Queue()
            workers = [multiprocessing.Process(target=live_worker, args=(cid, barrier, queue)) for _ in range(2)]
            for worker in workers:
                worker.start()
            for worker in workers:
                worker.join(30)
                self.assertFalse(worker.is_alive(), "remover did not complete")
                self.assertEqual(worker.exitcode, 0)
            self.assertEqual(sorted([queue.get(timeout=2), queue.get(timeout=2)]), [0, 0])
            state = subprocess.run([guard.DOCKER, "container", "inspect", "--format", guard.IDENTITY, cid],
                                   capture_output=True, text=True, timeout=5)
            self.assertTrue(guard.missing(state, cid), state.stderr)
        finally:
            for worker in workers:
                if worker.is_alive():
                    worker.terminate()
                    worker.join(5)
            subprocess.run([guard.DOCKER, "rm", "-f", cid], capture_output=True, timeout=30)


if __name__ == "__main__":
    suite = unittest.TestSuite()
    classes = [RemovalTests, InstallationTests]
    if "--docker" in sys.argv:
        classes.append(DockerTests)
    for case in classes:
        suite.addTests(unittest.defaultTestLoader.loadTestsFromTestCase(case))
    run = unittest.TextTestRunner(verbosity=2).run(suite)
    print(f"# tests {run.testsRun}\n# pass {run.testsRun - len(run.failures) - len(run.errors)}"
          f"\n# fail {len(run.failures) + len(run.errors)}")
    sys.exit(0 if run.wasSuccessful() else 1)
