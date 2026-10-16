import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
	CODEX_MODEL_MIGRATION_KEYS,
	CONCRETE_ROUTES,
	CONTRACT_FILES,
	LEAF_REQUIRED_TOOLS,
	LEGACY_EFFORT_MAPPING,
	NATIVE_AGENT_FIELDS,
	NATIVE_LAYER,
	NATIVE_PERMISSION_ACTIONS,
	NATIVE_SYSTEM_PREFIX,
	PARENT_REQUIRED_TOOLS,
	preflight,
	REQUIRED_SKILLS,
	readinessIdentity,
	requiredSubagentEdges,
	ROLE_FILES,
	ROUTE_CAPABILITY,
	SHARED_SKILL_ROOT,
	SHARED_SKILL_ROOT_DIR,
	TASK_EFFORTS,
	TASK_MODELS,
	UNSUPPORTED_CAPACITY_FIELDS,
	externalDirectoryResourceAllowed,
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
				action: "subagent",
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
	// A trailing catch-all subagent allow AFTER a leading deny re-opens delegation.
	shadowed.agents["implementation-task-primary-low"].permissions.push({
		action: "subagent",
		resource: "*",
		effect: "allow",
	});
	assert.ok(
		validateNativeHierarchy(shadowed).some((issue) => issue.endsWith("leaf-delegation-must-be-denied")),
	);
	const reordered = copy(nativeConfig);
	// The trailing-deny order masks the required allow edges (last match wins).
	reordered.agents["story-orchestrator"].permissions = [
		{ action: "*", resource: "*", effect: "deny" },
		{ action: "subagent", resource: "implementation-task", effect: "allow" },
		{ action: "subagent", resource: "*", effect: "deny" },
	];
	assert.ok(
		validateNativeHierarchy(reordered).includes(
			"story-orchestrator-task-allowlist-invalid:implementation-task-primary-low",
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

test("the strict-deny canary closes later explicit tool allow/ask escapes", () => {
	// The untouched canary is exactly two trailing deny rules and raises nothing.
	assert.deepEqual(nativeConfig.agents["implementation-task"].permissions, [
		{ action: "*", resource: "*", effect: "deny" },
		{ action: "subagent", resource: "*", effect: "deny" },
	]);
	assert.equal(
		validateNativeHierarchy(nativeConfig).some(
			(issue) => issue.startsWith("implementation-task-canary"),
		),
		false,
	);
	// A later explicit allow/ask for any native action would win under ordered
	// last-match-wins while `*`/`*` still reports deny; every case fails closed.
	for (const [action, effect] of [
		["read", "allow"],
		["edit", "allow"],
		["write", "allow"],
		["patch", "allow"],
		["shell", "allow"],
		["skill", "allow"],
		["read", "ask"],
	]) {
		const changed = copy(nativeConfig);
		changed.agents["implementation-task"].permissions.push({
			action,
			resource: "*",
			effect,
		});
		const issues = validateNativeHierarchy(changed);
		assert.ok(
			issues.includes(`implementation-task-canary-tool-grant-forbidden:2:${action}`),
			`${action}/${effect} later grant not closed`,
		);
		assert.ok(
			issues.includes(`implementation-task-canary-action-not-denied:${action}`),
			`${action}/${effect} final resolution not closed`,
		);
	}
	// A later explicit allow for the wildcard action itself is also caught.
	const wildcardEscape = copy(nativeConfig);
	wildcardEscape.agents["implementation-task"].permissions.push({
		action: "*",
		resource: "*",
		effect: "allow",
	});
	assert.ok(
		validateNativeHierarchy(wildcardEscape).includes(
			"implementation-task-canary-tools-must-be-denied",
		),
	);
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
			"implementation-task-primary-low-concrete-route-binding-mismatch",
		),
	);
	const canary = copy(nativeConfig);
	canary.agents["q015-route-canary"] = copy(nativeConfig.agents["implementation-task"]);
	assert.ok(validateNativeHierarchy(canary).includes("temporary-agent-forbidden:q015-route-canary"));
});

test("each concrete route stays distinct: model#variant, effort, capability and alias freeze", () => {
	// Two orchestrators plus every TASK_MODELS entry carry a frozen route.
	assert.equal(Object.keys(CONCRETE_ROUTES).length, Object.keys(TASK_MODELS).length + 2);
	for (const [name, route] of Object.entries(CONCRETE_ROUTES)) {
		const model = nativeConfig.providers.synthetic.models[route.nativeModel.replace(/^synthetic\//, "")];
		assert.ok(model, `${name} model missing`);
		const capsule = model.variants.find((entry) => entry.id === route.variant);
		assert.equal(capsule.body.reasoning_effort, route.effort, name);
		assert.ok(ROUTE_CAPABILITY[route.nativeModel].efforts.includes(route.effort), name);
		assert.equal(nativeConfig.agents[name].mode, name === "epic-orchestrator" ? "primary" : "subagent");
		// Each role binds its own concrete model#variant, not the provider capsule.
		assert.equal(
			nativeConfig.agents[name].model,
			`${route.nativeModel}#${route.variant}`,
			`${name} must bind its concrete route`,
		);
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
	const dropped = copy(nativeConfig);
	delete dropped.providers.synthetic.models["hf:moonshotai/Kimi-K3"];
	assert.ok(
		validateNativeHierarchy(dropped).includes(
			"concrete-route-model-missing:implementation-task-emergency-high",
		),
	);
	// A duplicated route-variant id is ambiguous: the FIRST match is correct
	// while a later duplicate carries a wrong effort the native compile may take,
	// so the selected id must be unique and the route fails closed.
	const duplicated = copy(nativeConfig);
	duplicated.providers.synthetic.models["hf:deepseek-ai/DeepSeek-V4.1-Flash"].variants.push({
		id: "low",
		body: { reasoning_effort: "high" },
	});
	const duplicateIssues = validateNativeHierarchy(duplicated);
	assert.ok(
		duplicateIssues.includes("concrete-route-variant-duplicate:implementation-task-primary-low"),
		"duplicate selected variant id not refused",
	);
	assert.equal(
		duplicateIssues.includes("concrete-route-effort-mismatch:implementation-task-primary-low"),
		false,
		"duplicate must fail closed before any capsule is trusted",
	);
});

test("role route binding is validated against the compiled role model, not only capsules", () => {
	// A role whose bound model#variant differs from CONCRETE_ROUTES is rejected
	// even when every provider capsule stays intact.
	const driftedVariant = copy(nativeConfig);
	driftedVariant.agents["implementation-task-primary-high"].model =
		"synthetic/hf:deepseek-ai/DeepSeek-V4.1-Flash#low";
	assert.ok(
		validateNativeHierarchy(driftedVariant).includes(
			"implementation-task-primary-high-concrete-route-binding-mismatch",
		),
	);
	const unbound = copy(nativeConfig);
	delete unbound.agents["implementation-task-primary-max"].model;
	assert.ok(
		validateNativeHierarchy(unbound).includes(
			"implementation-task-primary-max-concrete-route-binding-mismatch",
		),
	);
	// A valid native `system` field is accepted; the legacy `prompt` field is not.
	const legacyprompt = copy(nativeConfig);
	legacyprompt.agents["story-orchestrator"].prompt = "{file:./x.md}";
	assert.ok(
		validateNativeHierarchy(legacyprompt).includes(
			"story-orchestrator-non-native-legacy-prompt-field",
		),
	);
	const missingSystem = copy(nativeConfig);
	missingSystem.agents["epic-orchestrator"].system = "inline text";
	assert.ok(
		validateNativeHierarchy(missingSystem).includes("epic-orchestrator-canonical-system-missing"),
	);
});

test("the whole delegation graph is enumerated: extra and missing edges fail closed", () => {
	// Every non-required subagent allow edge is forbidden.
	const extraEdge = copy(nativeConfig);
	extraEdge.agents["story-orchestrator"].permissions.splice(
		extraEdge.agents["story-orchestrator"].permissions.length - 1,
		0,
		{ action: "subagent", resource: "plan", effect: "allow" },
	);
	assert.ok(
		validateNativeHierarchy(extraEdge).includes("story-orchestrator-forbidden-subagent-edge:plan"),
	);
	const epicExtra = copy(nativeConfig);
	epicExtra.agents["epic-orchestrator"].permissions.splice(
		epicExtra.agents["epic-orchestrator"].permissions.length - 1,
		0,
		{ action: "subagent", resource: "implementation-task", effect: "allow" },
	);
	assert.ok(
		validateNativeHierarchy(epicExtra).includes(
			"epic-orchestrator-forbidden-subagent-edge:implementation-task",
		),
	);
	// A required edge removed is rejected.
	const missingEdge = copy(nativeConfig);
	missingEdge.agents["epic-orchestrator"].permissions = missingEdge.agents[
		"epic-orchestrator"
	].permissions.filter((rule) => rule.resource !== "story-orchestrator");
	assert.ok(
		validateNativeHierarchy(missingEdge).includes(
			"epic-orchestrator-task-allowlist-invalid:story-orchestrator",
		),
	);
	// The frozen graph matches the required-edge helper.
	assert.deepEqual(requiredSubagentEdges("epic-orchestrator"), ["story-orchestrator"]);
	assert.deepEqual(requiredSubagentEdges("story-orchestrator"), Object.keys(TASK_MODELS));
	assert.deepEqual(requiredSubagentEdges("implementation-task-primary-low"), []);
});

test("sensitive env asks, the shared skill root and leaf/parent tools are enforced", () => {
	// Removing a trailing env ask that a wildcard read grant would shadow fails.
	const shadowedEnv = copy(nativeConfig);
	for (const role of ["story-orchestrator", "implementation-task-primary-low"]) {
		const before = copy(nativeConfig).agents[role].permissions;
		const filtered = before.filter(
			(rule) => !(rule.action === "read" && rule.resource === "*.env"),
		);
		const changed = copy(nativeConfig);
		changed.agents[role].permissions = filtered;
		assert.ok(
			validateNativeHierarchy(changed).includes(`${role}-sensitive-env-read-not-ask:*.env`),
			role,
		);
	}
	// A broadened external_directory allow (home/provider state) is rejected.
	const broadSkill = copy(nativeConfig);
	broadSkill.agents["story-orchestrator"].permissions.splice(
		broadSkill.agents["story-orchestrator"].permissions.length - 1,
		0,
		{ action: "external_directory", resource: "/home/node/.config", effect: "allow" },
	);
	assert.ok(
		validateNativeHierarchy(broadSkill).includes(
			"story-orchestrator-unsupported-external-directory-allow:/home/node/.config",
		),
	);
	// Removing the canonical shared skill-subtree allow fails for every
	// required descendant target the native matcher asserts, not just the root.
	const noSkillRoot = copy(nativeConfig);
	noSkillRoot.agents["implementation-task-primary-high"].permissions = noSkillRoot.agents[
		"implementation-task-primary-high"
	].permissions.filter((rule) => rule.resource !== SHARED_SKILL_ROOT);
	const noSkillRootIssues = validateNativeHierarchy(noSkillRoot);
	assert.ok(
		noSkillRootIssues.some((issue) =>
			issue.startsWith("implementation-task-primary-high-shared-skill-root-not-allowed:"),
		),
	);
	assert.ok(
		noSkillRootIssues.includes(
			`implementation-task-primary-high-shared-skill-root-not-allowed:${SHARED_SKILL_ROOT_DIR}/bmad-code-review/*`,
		),
	);
	// A BARE skill root (no subtree wildcard) never authorizes the descendant
	// construction, so it is refused instead of silently accepted.
	const bareSkillRoot = copy(nativeConfig);
	bareSkillRoot.agents["story-orchestrator"].permissions = bareSkillRoot.agents[
		"story-orchestrator"
	].permissions.map((rule) =>
		rule.action === "external_directory" && rule.effect === "allow"
			? { ...rule, resource: SHARED_SKILL_ROOT_DIR }
			: rule,
	);
	const bareIssues = validateNativeHierarchy(bareSkillRoot);
	assert.ok(
		bareIssues.includes(
			`story-orchestrator-unsupported-external-directory-allow:${SHARED_SKILL_ROOT_DIR}`,
		),
	);
	assert.ok(
		bareIssues.some((issue) =>
			issue.startsWith("story-orchestrator-shared-skill-root-not-allowed:"),
		),
	);
	// A later explicit external_directory deny/ask on ONE required descendant
	// construction shadows the subtree allow (last match wins) and fails closed.
	// The installed native matcher maps `?` -> `.` and `*` -> `.*` (dotall), so
	// a `?`-pattern shadow is matched too; a prefix-only probe would miss it.
	for (const [shadowResource, targetSuffix] of [
		[`${SHARED_SKILL_ROOT_DIR}/bmad-code-review/*`, `${SHARED_SKILL_ROOT_DIR}/bmad-code-review/*`],
		[`${SHARED_SKILL_ROOT_DIR}/bmad-code-revie?/*`, `${SHARED_SKILL_ROOT_DIR}/bmad-code-review/*`],
	]) {
		for (const effect of ["deny", "ask"]) {
			const descendantShadow = copy(nativeConfig);
			descendantShadow.agents["story-orchestrator"].permissions.splice(
				descendantShadow.agents["story-orchestrator"].permissions.length - 1,
				0,
				{
					action: "external_directory",
					resource: shadowResource,
					effect,
				},
			);
			const shadowIssues = validateNativeHierarchy(descendantShadow);
			assert.ok(
				shadowIssues.includes(
					`story-orchestrator-shared-skill-root-not-allowed:${targetSuffix}`,
				),
				`descendant ${effect} shadow ${shadowResource} not closed`,
			);
			assert.equal(
				shadowIssues.some((issue) =>
					issue.endsWith(`shared-skill-root-not-allowed:${SHARED_SKILL_ROOT}`),
				),
				false,
				`root-only probe would have missed the ${effect} shadow ${shadowResource}`,
			);
		}
	}
	// The narrow subtree matcher honors descendants and refuses anywhere else.
	assert.equal(externalDirectoryResourceAllowed(SHARED_SKILL_ROOT, SHARED_SKILL_ROOT), true);
	assert.equal(
		externalDirectoryResourceAllowed(
			SHARED_SKILL_ROOT,
			`${SHARED_SKILL_ROOT_DIR}/bmad-code-review/*`,
		),
		true,
	);
	assert.equal(externalDirectoryResourceAllowed(SHARED_SKILL_ROOT, "/home/node/.config/*"), false);
	assert.equal(
		externalDirectoryResourceAllowed("/home/node/.config", SHARED_SKILL_ROOT),
		false,
	);
	assert.equal(
		externalDirectoryResourceAllowed(
			`${SHARED_SKILL_ROOT_DIR}x/*`,
			`${SHARED_SKILL_ROOT_DIR}/bmad-code-review/*`,
		),
		false,
	);
	assert.equal(externalDirectoryResourceAllowed(SHARED_SKILL_ROOT_DIR, SHARED_SKILL_ROOT), false);
	// `?` is a single character and `*` crosses separators, exactly as native.
	assert.equal(
		externalDirectoryResourceAllowed(
			`${SHARED_SKILL_ROOT_DIR}/bmad-code-revie?/*`,
			`${SHARED_SKILL_ROOT_DIR}/bmad-code-review/*`,
		),
		true,
	);
	assert.equal(
		externalDirectoryResourceAllowed(
			`${SHARED_SKILL_ROOT_DIR}/bmad-code-revie?/*`,
			`${SHARED_SKILL_ROOT_DIR}/bmad-code-reviewx/*`,
		),
		false,
	);
	// A product leaf missing a required tool fails; the canary stays tool-less.
	const missingTool = copy(nativeConfig);
	missingTool.agents["implementation-task-narrow-medium"].permissions = missingTool.agents[
		"implementation-task-narrow-medium"
	].permissions.filter((rule) => rule.action !== "shell");
	assert.ok(
		validateNativeHierarchy(missingTool).includes(
			"implementation-task-narrow-medium-leaf-tool-not-allowed:shell",
		),
	);
	const parentMissingTool = copy(nativeConfig);
	parentMissingTool.agents["story-orchestrator"].permissions = parentMissingTool.agents[
		"story-orchestrator"
	].permissions.filter((rule) => rule.action !== "read" || rule.resource === "*.env");
	assert.ok(
		validateNativeHierarchy(parentMissingTool).includes(
			"story-orchestrator-parent-tool-not-allowed:read",
		),
	);
	// The strict-deny canary needs no env ask and no skill root.
	assert.equal(
		validateNativeHierarchy(nativeConfig).filter((issue) =>
			issue.startsWith("implementation-task-") && issue.includes("-sensitive-env-"),
		).length,
		0,
	);
	// Declared native constants reflect the repaired grammar exactly.
	assert.ok(NATIVE_PERMISSION_ACTIONS.includes("shell"));
	assert.equal(NATIVE_PERMISSION_ACTIONS.includes("bash"), false);
	assert.ok(NATIVE_AGENT_FIELDS.includes("system"));
	assert.equal(NATIVE_AGENT_FIELDS.includes("prompt"), false);
	assert.deepEqual(LEAF_REQUIRED_TOOLS, ["read", "edit", "write", "patch", "shell", "skill"]);
	assert.deepEqual(PARENT_REQUIRED_TOOLS, ["read", "shell", "skill"]);
	assert.equal(NATIVE_SYSTEM_PREFIX, "{file:../");
	assert.deepEqual(ROLE_FILES["epic-orchestrator"], "_bmad-output/planning-artifacts/implementation-loop.md");
});

test("invented capacity controls are refused instead of fabricated", () => {
	// The loop never accepts a native capacity field, and there is no fallback.
	for (const key of UNSUPPORTED_CAPACITY_FIELDS) {
		const changed = copy(nativeConfig);
		changed[key] = 3;
		assert.ok(
			validateNativeHierarchy(changed).includes(`native-unsupported-capacity-field:${key}`),
			key,
		);
	}
	assert.equal(validateNativeHierarchy(nativeConfig).includes("native-capacity-insufficient"), false);
});

test("native permission grammar uses real shell/skill tokens and refuses legacy bash", () => {
	const legacyBash = copy(nativeConfig);
	legacyBash.agents["implementation-task-primary-low"].permissions.splice(
		legacyBash.agents["implementation-task-primary-low"].permissions.length - 1,
		0,
		{ action: "bash", resource: "*", effect: "allow" },
	);
	assert.ok(
		validateNativeHierarchy(legacyBash).some((issue) =>
			issue.includes("implementation-task-primary-low-legacy-permission-action-forbidden"),
		),
	);
	const realShell = copy(nativeConfig);
	assert.equal(validateNativeHierarchy(realShell).length, 0);
	// An exact native external_directory skill-root allow is preserved verbatim.
	const rules = nativeConfig.agents["implementation-task-primary-low"].permissions;
	assert.ok(
		rules.some(
			(rule) =>
				rule.action === "external_directory" &&
				rule.resource === SHARED_SKILL_ROOT &&
				rule.effect === "allow",
		),
	);
});

test("legacy ignored effort fields map explicitly to frozen native variants", () => {
	for (const name of Object.keys(TASK_EFFORTS)) {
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
