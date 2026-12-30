// Readiness and native Codex subject suite: Codex hierarchy/capacity parsing,
// static readiness, git refusal, executor/tool versions, contract fingerprints,
// loop storage and the post-start ordering. Each concern is a named test under
// its subject describe (registry M3/M4). Every original assertion is preserved.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, test } from "node:test";
import {
	CODEX_ALLOWED_AGENTS_KEYS,
	CODEX_MODEL_MIGRATION_KEYS,
	REQUIRED_SKILLS,
	preflight,
	readinessIdentity,
	validateCodexHierarchy,
	verifyStorageAccess,
} from "../implementation-loop-preflight.mjs";
import { codexConfig, fixture, root } from "./implementation-loop-preflight-fixtures.mjs";

describe("native Codex hierarchy and capacity", () => {
	test("native Codex hierarchy and capacity are exact and never migrate models", () => {
		assert.deepEqual(validateCodexHierarchy(codexConfig), []);
		assert.match(codexConfig, /max_concurrent_threads_per_session\s*=\s*3/);
		assert.match(codexConfig, /max_depth\s*=\s*2/);
		// Global/default model and effort must NOT be pinned by the native layer.
		assert.doesNotMatch(codexConfig, /default_subagent_model/);
		assert.doesNotMatch(codexConfig, /default_subagent_reasoning_effort/);
		assert.doesNotMatch(codexConfig, /^model\s*=/m);
		for (const [reason, text] of [
			["codex-max-depth-missing", "[agents]\nmax_concurrent_threads_per_session = 3\n"],
			[
				"codex-max-depth-must-be-two",
				"[agents]\nmax_concurrent_threads_per_session = 3\nmax_depth = 1\n",
			],
			[
				"codex-max-depth-must-be-two",
				"[agents]\nmax_concurrent_threads_per_session = 3\nmax_depth = \"2\"\n",
			],
			["codex-max-concurrency-missing", "[agents]\nmax_depth = 2\n"],
			[
				"codex-max-concurrency-must-be-three",
				"[agents]\nmax_depth = 2\nmax_concurrent_threads_per_session = 2\n",
			],
			["codex-agents-table-missing", "note = 1\n[other]\nx = 1\n"],
			[
				"codex-model-migration-forbidden:default_subagent_model",
				"[agents]\nmax_depth = 2\nmax_concurrent_threads_per_session = 3\ndefault_subagent_model = 'gpt-6.1-sol'\n",
			],
			[
				"codex-model-migration-forbidden:default_subagent_reasoning_effort",
				"[agents]\nmax_depth = 2\nmax_concurrent_threads_per_session = 3\ndefault_subagent_reasoning_effort = 'low'\n",
			],
			[
				"codex-control-outside-agents-table:max_depth",
				"max_depth = 2\n[agents]\nmax_concurrent_threads_per_session = 3\n",
			],
			// Real Codex global/default model keys are the prohibited migration and
			// are refused anywhere in the file (never silently accepted).
			[
				"codex-model-migration-forbidden:model",
				'model = "gpt-6.1-sol"\n[agents]\nmax_depth = 2\nmax_concurrent_threads_per_session = 3\n',
			],
			[
				"codex-model-migration-forbidden:model_reasoning_effort",
				'model_reasoning_effort = "low"\n[agents]\nmax_depth = 2\nmax_concurrent_threads_per_session = 3\n',
			],
			[
				"codex-model-migration-forbidden:model",
				'[agents]\nmax_depth = 2\nmax_concurrent_threads_per_session = 3\nmodel = "gpt-6.1-sol"\n',
			],
			// An unexpected table and a malformed non-empty line both fail closed.
			[
				"codex-unexpected-table:profiles",
				"[agents]\nmax_depth = 2\nmax_concurrent_threads_per_session = 3\n[profiles]\nx = 1\n",
			],
			[
				"codex-malformed-line:4",
				"[agents]\nmax_depth = 2\nmax_concurrent_threads_per_session = 3\nthis is not toml\n",
			],
			// A duplicate key silently overwriting an earlier value is rejected.
			[
				"codex-duplicate-key:max_depth",
				"[agents]\nmax_depth = 2\nmax_concurrent_threads_per_session = 3\nmax_depth = 2\n",
			],
			// A repeated `[agents]` table is rejected.
			[
				"codex-duplicate-table:agents",
				"[agents]\nmax_depth = 2\nmax_concurrent_threads_per_session = 3\n[agents]\nmax_depth = 2\n",
			],
			// A float is not the integer control.
			[
				"codex-max-depth-must-be-two",
				"[agents]\nmax_depth = 2.0\nmax_concurrent_threads_per_session = 3\n",
			],
			[
				"codex-max-concurrency-must-be-three",
				"[agents]\nmax_depth = 2\nmax_concurrent_threads_per_session = 3.0\n",
			],
		]) {
			assert.ok(
				validateCodexHierarchy(text).includes(reason),
				`${reason} not raised for ${JSON.stringify(text)}`,
			);
		}
		assert.ok(CODEX_MODEL_MIGRATION_KEYS.includes("model"));
		assert.ok(CODEX_MODEL_MIGRATION_KEYS.includes("model_reasoning_effort"));
	});

	test("an unknown nonmigration [agents] key is refused by exact issue identity", () => {
		// `max_parallel_threads` is not one of the two native Codex controls and is
		// not a model/effort migration key, so it is refused as an unsupported
		// agents control rather than silently accepted.
		assert.ok(
			validateCodexHierarchy(
				"[agents]\nmax_depth = 2\nmax_concurrent_threads_per_session = 3\nmax_parallel_threads = 4\n",
			).includes("codex-unsupported-agents-control:max_parallel_threads"),
		);
		assert.equal(CODEX_ALLOWED_AGENTS_KEYS.includes("max_parallel_threads"), false);
	});

	test("Codex native capacity is proven through the read-only tracked-hierarchy check", (t) => {
		const f = fixture(t);
		const result = preflight({ cwd: f.repo, executor: "codex", runner: f.runner });
		assert.equal(result.checks.find((c) => c.id === "tracked-hierarchy").status, "passed");
		fs.writeFileSync(
			path.join(f.repo, ".codex/config.toml"),
			"[agents]\nmax_depth = 1\nmax_concurrent_threads_per_session = 3\n",
		);
		const broken = preflight({ cwd: f.repo, executor: "codex", runner: f.runner });
		assert.equal(broken.status, "not-ready");
		assert.equal(broken.checks.find((c) => c.id === "tracked-hierarchy").status, "failed");
	});
});

describe("static readiness", () => {
	test("static readiness verifies prerequisites without claiming native execution or mutating", (t) => {
		const f = fixture(t);
		const before = fs.statSync(path.join(f.common, "index"));
		const result = preflight({ cwd: f.repo, executor: "post-rebuild", runner: f.runner });
		assert.equal(result.status, "static-ready");
		assert.equal(result.modelExecutionVerified, false);
		assert.equal(result.effectiveConfigVerified, false);
		assert.deepEqual(result.requiredNextChecks, [
			"matching-deterministic-self-test",
			"native-three-level-route-smoke",
		]);
		assert.match(result.identityDigest, /^[a-f0-9]{64}$/);
		assert.equal(result.tools.opencode, "1.18.33");
		assert.equal(result.tools.codex, "0.159.2");
		assert.equal(fs.statSync(path.join(f.common, "index")).mtimeMs, before.mtimeMs);
		assert.ok(
			f.calls.every(([command, first]) =>
				command === "git"
					? ["rev-parse", "--version"].includes(first)
					: ["--version", "--check", "models"].includes(first),
			),
		);
		assert.equal(fs.existsSync(path.join(f.common, "implementation-loop-015")), false);
	});

	test("Git refusal is fail-closed and never tries a trust or ownership repair", (t) => {
		const f = fixture(t);
		let count = 0;
		const result = preflight({
			cwd: f.repo,
			executor: "codex",
			runner: () => {
				count++;
				return { status: 128, stderr: "private failure detail" };
			},
		});
		assert.equal(result.status, "not-ready");
		assert.equal(count, 1);
		assert.equal(JSON.stringify(result).includes("private failure detail"), false);
	});

	test("one failed node --check runner result fails its exact syntax check and readiness", (t) => {
		const f = fixture(t);
		const result = preflight({
			cwd: f.repo,
			executor: "codex",
			runner: (command, args) =>
				command === "node" &&
				args[0] === "--check" &&
				args[1] === "scripts/implementation-loop.mjs"
					? { status: 1, stdout: "" }
					: f.runner(command, args),
		});
		assert.equal(result.status, "not-ready");
		const failed = result.checks.find((check) => check.id === "syntax-implementation-loop.mjs");
		assert.equal(failed.status, "failed");
		assert.match(failed.detail, /syntax failed or timed out/);
		// Only the injected failure is refused; a sibling helper whose check
		// succeeds stays passed.
		assert.equal(
			result.checks.find((check) => check.id === "syntax-implementation-loop-preflight.mjs").status,
			"passed",
		);
	});
});

describe("executor and tool versions", () => {
	test("each selected executor must match the reviewed version and report a usable version", (t) => {
		const f = fixture(t);
		for (const tool of ["opencode", "codex", "node", "pnpm", "git"]) {
			const result = preflight({
				cwd: f.repo,
				executor: "post-rebuild",
				runner: (command, args) =>
					command === tool && args[0] === "--version"
						? { status: 0, stdout: tool === "git" ? "" : "99.0.0" }
						: f.runner(command, args),
			});
			assert.equal(result.status, "not-ready");
			assert.equal(result.checks.find((c) => c.id === `tool-${tool}`).status, "failed");
		}
	});
});

describe("contract fixtures and fingerprints", () => {
	test("missing roles, fixtures, skills and local BMAD block readiness", (t) => {
		const f = fixture(t);
		fs.rmSync(path.join(f.repo, `.agents/skills/${REQUIRED_SKILLS[0]}/SKILL.md`));
		fs.rmSync(path.join(f.repo, "scripts/tests/implementation-loop.test.mjs"));
		fs.rmSync(path.join(f.repo, "_bmad/method/scripts/tickets.py"));
		const result = preflight({ cwd: f.repo, executor: "codex", runner: f.runner });
		assert.equal(result.status, "not-ready");
		for (const id of ["bmad-skills", "loop-contracts", "local-bmad-runtime"])
			assert.equal(result.checks.find((c) => c.id === id).status, "failed");
	});

	test("source and skill fingerprints invalidate qualification when contracts change", (t) => {
		const f = fixture(t);
		const before = preflight({ cwd: f.repo, executor: "codex", runner: f.runner });
		fs.appendFileSync(path.join(f.repo, "scripts/implementation-loop-contracts.mjs"), "\nchanged");
		const changed = readinessIdentity(f.repo);
		assert.notEqual(changed.sourceDigest, before.sourceDigest);
		assert.equal(changed.runtimeId, before.runtimeId);
		fs.writeFileSync(path.join(f.repo, "scripts/implementation-loop-extra.mjs"), "new helper");
		assert.notEqual(readinessIdentity(f.repo).sourceDigest, changed.sourceDigest);
		fs.appendFileSync(
			path.join(f.repo, ".agents/skills", REQUIRED_SKILLS[0], "SKILL.md"),
			"\nchanged",
		);
		const after = preflight({ cwd: f.repo, executor: "codex", runner: f.runner });
		assert.notEqual(after.skillsDigest, before.skillsDigest);
		assert.notEqual(after.identityDigest, before.identityDigest);
	});
});

describe("loop storage access", () => {
	test("loop storage rejects symlinks, foreign ownership and missing write permission", (t) => {
		const f = fixture(t);
		const store = path.join(f.common, "implementation-loop-015");
		fs.mkdirSync(store);
		const payload = path.join(store, "record.json");
		fs.writeFileSync(payload, "payload must not be read");
		assert.doesNotThrow(() => verifyStorageAccess(store));
		assert.throws(() => verifyStorageAccess(store, (process.getuid?.() ?? 0) + 1), /owner-mismatch/);
		fs.chmodSync(payload, 0o400);
		assert.throws(() => verifyStorageAccess(store), /write-bit-missing/);
		fs.chmodSync(payload, 0o600);
		fs.symlinkSync(f.directory, path.join(store, "external"));
		assert.throws(() => verifyStorageAccess(store), /unsafe-loop-storage-node/);
		const result = preflight({ cwd: f.repo, executor: "codex", runner: f.runner });
		assert.equal(result.checks.find((c) => c.id === "git-trust-and-access").status, "failed");
	});
});

describe("post-start ordering", () => {
	test("post-start preflight is non-blocking and precedes the existing T3 startup", () => {
		const source = fs.readFileSync(path.join(root, ".devcontainer/post-start.sh"), "utf8");
		assert.match(
			source,
			/if ! \(cd \/workspace && node scripts\/implementation-loop-preflight\.mjs --executor post-rebuild --json\); then/,
		);
		assert.ok(
			source.indexOf("implementation-loop-preflight.mjs") < source.indexOf("readonly MANAGER="),
		);
		assert.match(source, /if ! "\$\{MANAGER\}" start; then/);
		assert.doesNotMatch(
			source
				.split("\n")
				.filter((line) => !line.trim().startsWith("#"))
				.join("\n"),
			/\b(?:chown|chmod|safe\.directory)\b/,
		);
	});
});

test("Infinite adapter source inputs invalidate readiness but generated paths do not", (t) => {
  const f = fixture(t);
  let previous = readinessIdentity(f.repo).sourceDigest;
  for (const name of ["model.js", "package.json", "package-lock.json"]) {
    fs.appendFileSync(path.join(f.repo, "tools/opencode-infinite-header-timeout", name), "\nchanged");
    const current = readinessIdentity(f.repo).sourceDigest;
    assert.notEqual(current, previous, name);
    previous = current;
  }
  fs.writeFileSync(path.join(f.repo, "tools/opencode-infinite-header-timeout/runtime-package.txt"), "file:///fixture/model.js");
  assert.equal(readinessIdentity(f.repo).sourceDigest, previous);
});
