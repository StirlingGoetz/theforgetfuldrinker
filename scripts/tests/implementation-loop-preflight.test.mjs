import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
	CONTRACT_FILES,
	preflight,
	REQUIRED_SKILLS,
	readinessIdentity,
	TASK_EFFORTS,
	TASK_MODELS,
	validateHierarchy,
	verifyStorageAccess,
} from "../implementation-loop-preflight.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
const config = JSON.parse(fs.readFileSync(path.join(root, "opencode.json"), "utf8"));
const copy = (value) => JSON.parse(JSON.stringify(value));

function fixture(t) {
	const directory = fs.mkdtempSync(path.join(os.tmpdir(), "015-loop-preflight-"));
	t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
	const repo = path.join(directory, "repo");
	const common = path.join(repo, ".git");
	fs.mkdirSync(common, { recursive: true });
	fs.writeFileSync(path.join(common, "index"), "index");
	for (const file of new Set(CONTRACT_FILES)) {
		const target = path.join(repo, file);
		fs.mkdirSync(path.dirname(target), { recursive: true });
		fs.writeFileSync(target, file === "opencode.json" ? JSON.stringify(config) : "fixture");
	}
	fs.writeFileSync(
		path.join(repo, ".devcontainer/Dockerfile"),
		"ARG NODE_VERSION=24.18.0\nARG PNPM_VERSION=11.15.0\nARG CODEX_VERSION=0.159.2\nARG OPENCODE_VERSION=1.18.33\n",
	);
	for (const skill of REQUIRED_SKILLS) {
		const target = path.join(repo, ".agents/skills", skill, "SKILL.md");
		fs.mkdirSync(path.dirname(target), { recursive: true });
		fs.writeFileSync(target, `${skill} fixture`);
	}
	fs.mkdirSync(path.join(repo, "node_modules/.bin"), { recursive: true });
	fs.writeFileSync(path.join(repo, "node_modules/.bin/bmad"), "#!/bin/sh\n", { mode: 0o700 });
	const calls = [];
	const runner = (command, args) => {
		calls.push([command, ...args]);
		if (command === "git" && args[0] === "rev-parse") {
			const stdout = args.includes("--show-toplevel")
				? repo
				: args.includes("--git-common-dir")
					? common
					: path.join(common, "index");
			return { status: 0, stdout: `${stdout}\n` };
		}
		if (args[0] === "--check") return { status: 0, stdout: "" };
		if (command === "opencode" && args[0] === "models")
			return { status: 0, stdout: [...new Set(Object.values(TASK_MODELS))].join("\n") };
		const versions = {
			node: "v24.18.0",
			pnpm: "11.15.0",
			codex: "codex-cli 0.159.2",
			opencode: "1.18.33",
			git: "git version 2.47.0",
			bash: "GNU bash, version 5.2.15",
			timeout: "timeout (GNU coreutils) 9.1",
			gh: "gh version 2.74.0",
		};
		return { status: 0, stdout: versions[command] };
	};
	return { directory, repo, common, calls, runner };
}

test("tracked hierarchy opts in and isolates epic, story and leaf delegation", () => {
	assert.deepEqual(validateHierarchy(config), []);
	for (const mutate of [
		(c) => {
			c.subagent_depth = 1;
		},
		(c) => {
			c.autoupdate = true;
		},
		(c) => {
			c.default_agent = "epic-orchestrator";
		},
		(c) => {
			c.permission = { task: "allow" };
		},
		(c) => {
			c.agent["epic-orchestrator"].permission.task["implementation-task"] = "allow";
		},
		(c) => {
			c.agent["story-orchestrator"].permission.task["*"] = "allow";
		},
		(c) => {
			c.agent["implementation-task-primary-high"].permission.task = "allow";
		},
		(c) => {
			c.agent["implementation-task"].permission["*"] = "allow";
		},
		(c) => {
			c.agent["implementation-task-primary-medium"].model = "unreviewed/model";
		},
		(c) => {
			c.agent["story-orchestrator"].prompt = "{file:./foreign.md}";
		},
	]) {
		const changed = copy(config);
		mutate(changed);
		assert.ok(validateHierarchy(changed).length > 0);
	}
});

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

test("missing roles, fixtures, skills and local BMAD block readiness", (t) => {
	const f = fixture(t);
	fs.rmSync(path.join(f.repo, `.agents/skills/${REQUIRED_SKILLS[0]}/SKILL.md`));
	fs.rmSync(path.join(f.repo, "scripts/tests/implementation-loop.test.mjs"));
	fs.rmSync(path.join(f.repo, "node_modules/.bin/bmad"));
	const result = preflight({ cwd: f.repo, executor: "codex", runner: f.runner });
	assert.equal(result.status, "not-ready");
	for (const id of ["bmad-skills", "loop-contracts", "local-bmad-cli"])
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

test("missing or failed Synthetic catalog never counts as route qualification", (t) => {
	const f = fixture(t);
	for (const response of [
		{ status: 1, stdout: "private raw response" },
		{ status: 0, stdout: "" },
	]) {
		const result = preflight({
			cwd: f.repo,
			executor: "opencode",
			runner: (command, args) =>
				command === "opencode" && args[0] === "models" ? response : f.runner(command, args),
		});
		assert.equal(result.status, "not-ready");
		assert.equal(result.checks.find((c) => c.id === "opencode-model-catalog").status, "failed");
		assert.equal(JSON.stringify(result).includes("private raw response"), false);
	}
});

test("executor selection is explicit", () => {
	assert.throws(() => preflight({}), /select --executor/);
	assert.throws(() => preflight({ executor: "auto" }), /select --executor/);
});

test("reasoning requests reject missing, misspelled and wrong task/model levels", () => {
	assert.equal(TASK_EFFORTS["implementation-task-primary-low"], "low");
	assert.equal(TASK_EFFORTS["implementation-task-primary-max"], "xhigh");
	assert.equal(TASK_EFFORTS["implementation-task-primary-medium"], "low");
	assert.equal(TASK_EFFORTS["implementation-task-narrow-medium"], "medium");
	const unsupportedMedium = copy(config);
	unsupportedMedium.agent["implementation-task-primary-medium"].reasoningEffort = "medium";
	assert.ok(
		validateHierarchy(unsupportedMedium).includes(
			"explicit-reviewed-leaf-reasoning-requests-required",
		),
	);
	for (const value of [undefined, "max", "xhigh"]) {
		const changed = copy(config);
		changed.agent["implementation-task-primary-high"].reasoningEffort = value;
		assert.ok(
			validateHierarchy(changed).includes("explicit-reviewed-leaf-reasoning-requests-required"),
		);
	}
	const snakeCase = copy(config);
	delete snakeCase.agent["implementation-task-primary-medium"].reasoningEffort;
	snakeCase.agent["implementation-task-primary-medium"].reasoning_effort = "medium";
	assert.ok(
		validateHierarchy(snakeCase).includes("explicit-reviewed-leaf-reasoning-requests-required"),
	);
});

test("tracked reasoning cannot be shadowed by a variant or alternate option", () => {
	for (const shadow of [
		{ variant: "max" },
		{ options: { reasoningEffort: "high" } },
		{ reasoning_effort: "max" },
	]) {
		const changed = copy(config);
		Object.assign(changed.agent["implementation-task-primary-low"], shadow);
		assert.ok(validateHierarchy(changed).includes("leaf-reasoning-overrides-forbidden"));
	}
});
