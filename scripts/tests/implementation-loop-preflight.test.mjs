import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
	CONCRETE_ROUTES,
	CONTRACT_FILES,
	LEGACY_EFFORT_MAPPING,
	NATIVE_LAYER,
	preflight,
	REQUIRED_SKILLS,
	readinessIdentity,
	ROUTE_CAPABILITY,
	TASK_EFFORTS,
	TASK_MODELS,
	validateEffectiveHierarchy,
	validateHierarchy,
	validateNativeHierarchy,
	validateCodexHierarchy,
	verifyStorageAccess,
} from "../implementation-loop-preflight.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
const config = JSON.parse(fs.readFileSync(path.join(root, "opencode.json"), "utf8"));
const nativeConfig = JSON.parse(fs.readFileSync(path.join(root, NATIVE_LAYER), "utf8"));
const codexConfig = fs.readFileSync(path.join(root, ".codex/config.toml"), "utf8");
const copy = (value) => JSON.parse(JSON.stringify(value));
const REQUIRED_ROUTES = [...new Set(Object.values(TASK_MODELS))];
const versionFor = (tool) =>
	({
		node: "v24.18.0",
		pnpm: "11.15.0",
		codex: "codex-cli 0.159.2",
		opencode: "1.18.33",
		git: "git version 2.47.0",
		bash: "GNU bash, version 5.2.15",
		timeout: "timeout (GNU coreutils) 9.1",
		gh: "gh version 2.74.0",
	})[tool];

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
		fs.writeFileSync(
			target,
			file === "opencode.json" ? JSON.stringify(config) : "fixture",
		);
	}
	fs.writeFileSync(path.join(repo, NATIVE_LAYER), JSON.stringify(nativeConfig));
	fs.writeFileSync(
		path.join(repo, ".codex/config.toml"),
		fs.readFileSync(path.join(root, ".codex/config.toml"), "utf8"),
	);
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
		if (command === "opencode" && args[0] === "models" && args[1] === "--standalone")
			return { status: 0, stdout: REQUIRED_ROUTES.join("\n") };
		// The unsupported legacy positional provider filter must never be used.
		if (command === "opencode" && args[0] === "models")
			return { status: 1, stdout: "" };
		return { status: 0, stdout: versionFor(command) };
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

test("the effective native layer governs depth, allowlists and leads with deny", () => {
	assert.deepEqual(validateNativeHierarchy(nativeConfig), []);
	for (const [reason, mutate] of [
		["effective-subagent-depth-must-be-two", (c) => delete c.experimental.subagent_depth],
		["effective-subagent-depth-must-be-two", (c) => {
			c.experimental.subagent_depth = 1;
		}],
		["effective-subagent-depth-must-be-two", (c) => {
			c.experimental.subagent_depth = "2";
		}],
		["dropped-top-level-depth-forbidden", (c) => {
			c.subagent_depth = 2;
		}],
		[
			"story-orchestrator-task-allowlist-invalid:implementation-task-primary-high",
			(c) => {
				c.agents["story-orchestrator"].permissions = c.agents[
					"story-orchestrator"
				].permissions.filter((rule) => rule.resource !== "implementation-task-primary-high");
			},
		],
		[
			"epic-orchestrator-task-allowlist-invalid:story-orchestrator",
			(c) => {
				c.agents["epic-orchestrator"].permissions = c.agents[
					"epic-orchestrator"
				].permissions.filter((rule) => rule.resource !== "story-orchestrator");
			},
		],
		["leaf-delegation-must-be-denied", (c) => {
			c.agents["implementation-task-primary-low"].permissions.push({
				action: "*",
				resource: "*",
				effect: "allow",
			});
		}],
		["epic-orchestrator-mode-missing", (c) => {
			c.agents["epic-orchestrator"].mode = "subagent";
		}],
		["epic-mode-must-remain-opt-in", (c) => {
			c.default_agent = "epic-orchestrator";
		}],
		["epic-mode-must-remain-opt-in", (c) => {
			c.defaultAgent = "epic-orchestrator";
		}],
		["global-task-permission-forbidden", (c) => {
			c.permission = { task: "allow" };
		}],
		["global-default-model-forbidden", (c) => {
			c.default_model = "synthetic/syn:large:text";
		}],
	]) {
		const changed = copy(nativeConfig);
		mutate(changed);
		assert.ok(
			validateNativeHierarchy(changed).some((issue) => issue.includes(reason)),
			`${reason} not raised for ${JSON.stringify(changed).slice(0, 40)}`,
		);
	}
});

test("the native ordered permission semantics are last-match-wins, not legacy shape", () => {
	const shadowed = copy(nativeConfig);
	// A trailing catch-all allow AFTER a leading deny silently re-opens every tool.
	shadowed.agents["implementation-task-primary-low"].permissions.push({
		action: "*",
		resource: "*",
		effect: "allow",
	});
	assert.ok(
		validateNativeHierarchy(shadowed).some((issue) => issue.endsWith("leaf-delegation-must-be-denied")),
	);
	const reordered = copy(nativeConfig);
	// The allow-first / trailing-deny order also re-opens delegation by shadowing.
	reordered.agents["story-orchestrator"].permissions.reverse();
	assert.ok(
		validateNativeHierarchy(reordered).includes(
			"story-orchestrator-task-allowlist-invalid:implementation-task",
		),
	);
	for (const [reason, rule] of [
		["implementation-task-primary-low-unsupported-permission-action:0", { action: "teleport" }],
		["implementation-task-primary-low-unsupported-permission-effect:0", { effect: "maybe" }],
		["implementation-task-primary-low-permission-resource-missing:0", { resource: "" }],
	]) {
		const changed = copy(nativeConfig);
		changed.agents["implementation-task-primary-low"].permissions[0] = {
			action: "*",
			resource: "*",
			effect: "deny",
			...rule,
		};
		assert.ok(validateNativeHierarchy(changed).includes(reason), reason);
	}
	const extra = copy(nativeConfig);
	extra.agents["shortcut-agent"] = {
		mode: "primary",
		description: "undocumented shortcut",
		permissions: [{ action: "*", resource: "*", effect: "allow" }],
	};
	assert.ok(validateNativeHierarchy(extra).includes("shortcut-agent-unexpected-agent"));
});

test("ignored legacy effort fields and dropped agent.request are explicit, never silently accepted", () => {
	for (const field of ["reasoningEffort", "reasoning_effort"]) {
		const changed = copy(nativeConfig);
		changed.agents["implementation-task-primary-low"][field] = "low";
		assert.ok(
			validateNativeHierarchy(changed).includes(
				`implementation-task-primary-low-ignored-legacy-effort-field:${field}`,
			),
			field,
		);
	}
	const requested = copy(nativeConfig);
	requested.agents["implementation-task-primary-low"].request = { reasoning_effort: "low" };
	assert.ok(
		validateNativeHierarchy(requested).includes(
			"implementation-task-primary-low-ignored-agent-request-field",
		),
	);
	const modeled = copy(nativeConfig);
	modeled.agents["implementation-task-primary-low"].model = "synthetic/syn:large:text";
	assert.ok(
		validateNativeHierarchy(modeled).includes(
			"implementation-task-primary-low-unexpected-agent-model-override",
		),
	);
	const canary = copy(nativeConfig);
	canary.agents["q015-route-canary"] = copy(nativeConfig.agents["implementation-task"]);
	assert.ok(validateNativeHierarchy(canary).includes("temporary-agent-forbidden:q015-route-canary"));
});

test("each concrete route stays distinct: model#variant, effort, capability and alias freeze", () => {
	assert.equal(Object.keys(CONCRETE_ROUTES).length, 4 + Object.keys(TASK_MODELS).length - 5);
	for (const [name, route] of Object.entries(CONCRETE_ROUTES)) {
		const model = nativeConfig.providers.synthetic.models[route.nativeModel.replace(/^synthetic\//, "")];
		assert.ok(model, `${name} model missing`);
		const capsule = model.variants.find((entry) => entry.id === route.variant);
		assert.equal(capsule.body.reasoning_effort, route.effort, name);
		assert.ok(ROUTE_CAPABILITY[route.nativeModel].efforts.includes(route.effort), name);
		assert.equal(nativeConfig.agents[name].mode, "subagent");
		assert.equal(nativeConfig.agents[name].model, undefined, `${name} must not carry a model override`);
	}
	assert.equal(CONCRETE_ROUTES["implementation-task-primary-low"].aliasOf, "DeepSeek V4.1 Flash");
	assert.equal(CONCRETE_ROUTES["implementation-task-primary-low"].variant, "low");
	assert.equal(CONCRETE_ROUTES["implementation-task-primary-medium"].effort, "low");
	assert.equal(CONCRETE_ROUTES["implementation-task-narrow-medium"].effort, "medium");
	const wrongModel = copy(nativeConfig);
	wrongModel.providers.synthetic.models["hf:zai-org/GLM-5.3-Flash"].variants[0].body.reasoning_effort =
		"medium";
	assert.ok(
		validateNativeHierarchy(wrongModel).includes(
			"concrete-route-effort-mismatch:implementation-task-narrow-high",
		),
	);
	const unsupported = copy(nativeConfig);
	unsupported.providers.synthetic.models["hf:zai-org/GLM-5.3-Flash"].variants[0].body.reasoning_effort =
		"medium";
	assert.ok(validateNativeHierarchy(unsupported).length > 0);
	const dropped = copy(nativeConfig);
	delete dropped.providers.synthetic.models["hf:moonshotai/Kimi-K3"];
	assert.ok(
		validateNativeHierarchy(dropped).includes(
			"concrete-route-model-missing:implementation-task-emergency-high",
		),
	);
});

test("legacy ignored effort fields map explicitly to frozen native variants", () => {
	for (const name of Object.keys(CONCRETE_ROUTES)) {
		const entry = LEGACY_EFFORT_MAPPING[name];
		assert.ok(entry, `${name} mapping missing`);
		assert.equal(entry.ignored, TASK_EFFORTS[name]);
		assert.equal(entry.mappedToVariant, CONCRETE_ROUTES[name].variant);
		assert.equal(entry.mode, "explicit");
	}
	assert.equal(LEGACY_EFFORT_MAPPING["implementation-task"], undefined);
	const unmapped = copy(nativeConfig);
	unmapped.agents["implementation-task-primary-low"].permissions.push({
		action: "*",
		resource: "*",
		effect: "allow",
	});
	assert.ok(
		validateNativeHierarchy(unmapped).some((issue) => issue.endsWith("leaf-delegation-must-be-denied")),
	);
	const drifted = copy(nativeConfig);
	drifted.providers.synthetic.models["hf:deepseek-ai/DeepSeek-V4.1-Flash"].variants[0].body.reasoning_effort =
		"medium";
	assert.ok(
		validateNativeHierarchy(drifted).includes(
			"concrete-route-effort-mismatch:implementation-task-primary-low",
		),
	);
});

test("effective hierarchy combines legacy base compatibility with the native layer", () => {
	assert.deepEqual(validateEffectiveHierarchy({ legacy: config, native: nativeConfig }), []);
	const missingLegacyDepth = copy(config);
	delete missingLegacyDepth.subagent_depth;
	assert.ok(
		validateEffectiveHierarchy({ legacy: missingLegacyDepth, native: nativeConfig }).includes(
			"subagent-depth-must-be-two",
		),
	);
	assert.ok(
		validateEffectiveHierarchy({ legacy: missingLegacyDepth, native: nativeConfig }).includes(
			"legacy-layer-depth-missing",
		),
	);
	const weakened = copy(nativeConfig);
	weakened.experimental.subagent_depth = 1;
	assert.ok(
		validateEffectiveHierarchy({ legacy: config, native: weakened }).includes(
			"effective-subagent-depth-must-be-two",
		),
	);
});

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
			"codex-max-concurrency-insufficient",
			"[agents]\nmax_depth = 2\nmax_concurrent_threads_per_session = 2\n",
		],
		["codex-agents-table-missing", "model = 'gpt-6.1-sol'\n"],
		[
			"codex-unsupported-agents-control:default_subagent_model",
			"[agents]\nmax_depth = 2\nmax_concurrent_threads_per_session = 3\ndefault_subagent_model = 'gpt-6.1-sol'\n",
		],
		[
			"codex-unsupported-agents-control:default_subagent_reasoning_effort",
			"[agents]\nmax_depth = 2\nmax_concurrent_threads_per_session = 3\ndefault_subagent_reasoning_effort = 'low'\n",
		],
		[
			"codex-control-outside-agents-table:max_depth",
			"max_depth = 2\n[agents]\nmax_concurrent_threads_per_session = 3\n",
		],
	]) {
		assert.ok(
			validateCodexHierarchy(text).includes(reason),
			`${reason} not raised for ${JSON.stringify(text)}`,
		);
	}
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

test("the catalog path uses supported 2.x standalone enumeration with no provider inference", (t) => {
	const f = fixture(t);
	const result = preflight({ cwd: f.repo, executor: "opencode", runner: f.runner });
	assert.equal(result.checks.find((c) => c.id === "opencode-model-catalog").status, "passed");
	assert.match(result.catalogDigest, /^[a-f0-9]{64}$/);
	assert.ok(
		f.calls.some(
			(call) => call[0] === "opencode" && call[1] === "models" && call[2] === "--standalone",
		),
	);
	assert.equal(
		f.calls.some(
			(call) => call[0] === "opencode" && call[1] === "models" && call[2] === "synthetic",
		),
		false,
	);
	const positional = preflight({
		cwd: f.repo,
		executor: "opencode",
		runner: (command, args) =>
			command === "opencode" && args[0] === "models" && args[1] === "synthetic"
				? { status: 1, stdout: "private raw response" }
				: f.runner(command, args),
	});
	assert.equal(positional.status, "static-ready");
	// A positional provider filter is never issued, so a refusal of it never runs.
	assert.equal(
		positional.checks.find((c) => c.id === "opencode-model-catalog").status,
		"passed",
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

test("an unsupported positional catalog argument is refused, never inferred", () => {
	const source = fs.readFileSync(
		path.join(root, "scripts/implementation-loop-preflight.mjs"),
		"utf8",
	);
	assert.match(source, /runner\("opencode", \["models", "--standalone"\]/);
	assert.doesNotMatch(source, /\["models", "synthetic"\]/);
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
