#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

export const TASK_MODELS = {
	"implementation-task": "synthetic/syn:large:text",
	"implementation-task-primary-low": "synthetic/syn:large:text",
	"implementation-task-primary-medium": "synthetic/syn:large:text",
	"implementation-task-primary-high": "synthetic/syn:large:text",
	"implementation-task-primary-max": "synthetic/syn:large:text",
	"implementation-task-narrow-medium": "synthetic/syn:small:text",
	// Inactive byte-frozen legacy identities; CONCRETE_ROUTES owns active aliases.
	"implementation-task-narrow-high": "synthetic/hf:zai-org/GLM-5.3-Flash",
	"implementation-task-emergency-high": "synthetic/hf:moonshotai/Kimi-K3",
};
export const TASK_EFFORTS = {
	"implementation-task-primary-low": "low",
	"implementation-task-primary-medium": "low",
	"implementation-task-primary-high": "high",
	"implementation-task-primary-max": "xhigh",
	"implementation-task-narrow-medium": "medium",
	"implementation-task-narrow-high": "high",
	"implementation-task-emergency-high": "high",
};
// The canonical native layer that governs the installed OpenCode 2.x runtime.
// Root `opencode.json` remains legacy/base compatibility only.
export const NATIVE_LAYER = ".opencode/opencode.json";
export const LEGACY_LAYER = "opencode.json";
// Snapshot 2026-12-31: `requested`/`nativeModel` are frozen Synthetic aliases;
// `resolved` is dated qualification evidence, never a native binding. The legacy
// export name remains for mechanical contract compatibility.
export const CONCRETE_ROUTES = {
	"epic-orchestrator": {
		requested: "synthetic/syn:large:text",
		resolved: "synthetic/hf:deepseek-ai/DeepSeek-V4.1-Flash-1214",
		aliasOf: "DeepSeek V4.1 Flash 12/14",
		selection: "synthetic-owned-alias",
		effort: "high",
		nativeModel: "synthetic/syn:large:text",
		variant: "high",
		workload: "epic coordination through fresh story orchestrators",
	},
	"story-orchestrator": {
		requested: "synthetic/syn:large:text",
		resolved: "synthetic/hf:deepseek-ai/DeepSeek-V4.1-Flash-1214",
		aliasOf: "DeepSeek V4.1 Flash 12/14",
		selection: "synthetic-owned-alias",
		effort: "high",
		nativeModel: "synthetic/syn:large:text",
		variant: "high",
		workload: "one assigned story with bounded leaf dispatch",
	},
	"implementation-task": {
		requested: "synthetic/syn:large:text",
		resolved: "synthetic/hf:deepseek-ai/DeepSeek-V4.1-Flash-1214",
		aliasOf: "DeepSeek V4.1 Flash 12/14",
		selection: "synthetic-owned-alias",
		effort: "high",
		nativeModel: "synthetic/syn:large:text",
		variant: "high",
		workload: "harmless read-only native hierarchy canary",
	},
	"implementation-task-primary-low": {
		requested: "synthetic/syn:large:text",
		resolved: "synthetic/hf:deepseek-ai/DeepSeek-V4.1-Flash-1214",
		aliasOf: "DeepSeek V4.1 Flash 12/14",
		selection: "synthetic-owned-alias",
		effort: "high",
		nativeModel: "synthetic/syn:large:text",
		variant: "high",
		workload: "routine bounded interpretation",
	},
	"implementation-task-primary-medium": {
		requested: "synthetic/syn:large:text",
		resolved: "synthetic/hf:deepseek-ai/DeepSeek-V4.1-Flash-1214",
		aliasOf: "DeepSeek V4.1 Flash 12/14",
		selection: "synthetic-owned-alias",
		effort: "high",
		nativeModel: "synthetic/syn:large:text",
		variant: "high",
		workload: "ordinary briefs, implementation, scoped repair and bounded revalidation",
	},
	"implementation-task-primary-high": {
		requested: "synthetic/syn:large:text",
		resolved: "synthetic/hf:deepseek-ai/DeepSeek-V4.1-Flash-1214",
		aliasOf: "DeepSeek V4.1 Flash 12/14",
		selection: "synthetic-owned-alias",
		effort: "high",
		nativeModel: "synthetic/syn:large:text",
		variant: "high",
		workload: "complex ATDD, diagnosis, substantive review and integrity design",
	},
	"implementation-task-primary-max": {
		requested: "synthetic/syn:large:text",
		resolved: "synthetic/hf:deepseek-ai/DeepSeek-V4.1-Flash-1214",
		aliasOf: "DeepSeek V4.1 Flash 12/14",
		selection: "synthetic-owned-alias",
		effort: "high",
		nativeModel: "synthetic/syn:large:text",
		variant: "high",
		workload: "selective integrity-design escalation after demonstrated difficulty at high",
	},
	"implementation-task-narrow-medium": {
		requested: "synthetic/syn:small:text",
		resolved: "synthetic/hf:zai-org/GLM-4.7-Flash",
		aliasOf: "GLM 4.7 Flash",
		effort: "medium",
		nativeModel: "synthetic/syn:small:text",
		variant: "medium",
		workload: "independent narrow-medium interpretation and traceability",
	},
	"implementation-task-narrow-high": {
		requested: "synthetic/syn:large:vision",
		resolved: "synthetic/hf:moonshotai/Kimi-K3.1-Pro",
		aliasOf: "Kimi K3.1 Pro",
		effort: "high",
		nativeModel: "synthetic/syn:large:vision",
		variant: "high",
		workload: "independent narrow-high review",
	},
	"implementation-task-emergency-high": {
		requested: "synthetic/infinite:small:vision",
		resolved: "synthetic/hf:deepseek-ai/DeepSeek-V4.1-Flash-1214",
		aliasOf: "DeepSeek V4.1 Flash 12/14",
		effort: "high",
		nativeModel: "synthetic/infinite:small:vision",
		variant: "high",
		workload: "emergency-high escalation after two evidence-confirmed same-cause failures",
	},
};
// Provider capability snapshot reviewed 2026-12-31 through Synthetic's model
// catalog. Unknown observed effort stays null; accepted submission is not proof
// of internal effort. Native metadata must agree with this dated alias snapshot.
export const ROUTE_CAPABILITY = {
	"synthetic/syn:large:text": { efforts: ["none", "low", "high", "xhigh", "max"] },
	"synthetic/syn:small:text": { efforts: ["none", "low", "medium", "high"] },
	"synthetic/syn:large:vision": { efforts: ["low", "high", "max"] },
	"synthetic/syn:small:vision": { efforts: ["low", "medium", "xhigh"] },
	"synthetic/infinite:small:vision": { efforts: ["none", "low", "high", "xhigh", "max"] },
};
// Resolve current provider catalog evidence without changing the tracked alias.
// This is dated static evidence only, never an execution or internal-effort claim.
export function resolveNativeAliases(config, catalog) {
	if (!Array.isArray(catalog?.data)) throw new TypeError("alias-catalog-invalid");
	const entries = new Map(catalog.data.map((entry) => [entry?.id, entry]));
	return Object.entries(config?.agents ?? {}).map(([name, role]) => {
		const binding = role?.model?.match(/^synthetic\/((?:syn|infinite):[^#]+)#([^#]+)$/);
		if (!binding) throw new Error(`alias-route-concrete-active-binding:${name}`);
		const [, alias, effort] = binding;
		const entry = entries.get(alias);
		if (!entry) throw new Error(`alias-route-unavailable:${name}`);
		if (typeof entry.hugging_face_id !== "string" || !entry.hugging_face_id.trim()) {
			throw new Error(`alias-resolution-missing:${name}`);
		}
		const efforts = entry.reasoning_parameters?.efforts;
		if (!Array.isArray(efforts) || !efforts.includes(effort)) {
			throw new Error(`alias-route-effort-unsupported:${name}`);
		}
		return {
			role: name,
			requested: `synthetic/${alias}`,
			nativeBinding: role.model,
			resolved: `synthetic/hf:${entry.hugging_face_id}`,
			effort,
			effortMode: "explicit",
			supportedEfforts: [...efforts],
			observedEffort: null,
			modelExecutionVerified: false,
		};
	});
}

// Legacy per-agent camel/snake-case reasoning fields. OpenCode 2.0.30 IGNORES
// these; they must be explicitly mapped to a native variant, never silently accepted.
export const LEGACY_EFFORT_FIELDS = ["reasoningEffort", "reasoning_effort"];
export const LEGACY_EFFORT_MAPPING = {
	"implementation-task-primary-low": { ignored: "low", mappedToVariant: "high", mode: "explicit" },
	"implementation-task-primary-medium": { ignored: "low", mappedToVariant: "high", mode: "explicit" },
	"implementation-task-primary-high": {
		ignored: "high",
		mappedToVariant: "high",
		mode: "explicit",
	},
	"implementation-task-primary-max": {
		ignored: "xhigh",
		mappedToVariant: "high",
		mode: "explicit",
	},
	"implementation-task-narrow-medium": {
		ignored: "medium",
		mappedToVariant: "medium",
		mode: "explicit",
	},
	"implementation-task-narrow-high": {
		ignored: "high",
		mappedToVariant: "high",
		mode: "explicit",
	},
	"implementation-task-emergency-high": {
		ignored: "high",
		mappedToVariant: "high",
		mode: "explicit",
	},
};
// The native ordered permission grammar: last matching rule wins.
// Recognized OpenCode actions for the project role set. In 2.7, webfetch
// remains a permission for fetch inside Code Mode. Its execute and
// opencode_api actions are outside the approved implementation tool set.
export const NATIVE_PERMISSION_ACTIONS = [
	"*",
	"read",
	"edit",
	"write",
	"patch",
	"shell",
	"skill",
	"glob",
	"grep",
	"webfetch",
	"websearch",
	"execute",
	"opencode_api",
	"question",
	"browser",
	"subagent",
	"external_directory",
];
export const NATIVE_PERMISSION_RESOURCES = {
	"*": "*",
	read: "read",
	edit: "edit",
	write: "write",
	patch: "patch",
	shell: "shell",
	skill: "skill",
	glob: "glob",
	grep: "grep",
	webfetch: "webfetch",
	websearch: "websearch",
	execute: "execute",
	opencode_api: "opencode_api",
	question: "question",
	browser: "browser",
	subagent: "subagent",
	external_directory: "external_directory",
};
// Legacy `bash` and other non-native tokens are recognized only to refuse them
// with a precise diagnostic instead of an anonymous unsupported-action issue.
export const LEGACY_PERMISSION_ACTIONS = ["bash"];
export const NATIVE_PERMISSION_EFFECTS = ["allow", "ask", "deny"];
const planning = "_bmad-output/planning-artifacts";
export const ROLE_FILES = {
	"epic-orchestrator": `${planning}/implementation-loop.md`,
	"story-orchestrator": `${planning}/implementation-loop-story.md`,
	...Object.fromEntries(
		Object.keys(TASK_MODELS).map((name) => [name, `${planning}/implementation-loop-task.md`]),
	),
};
// Native `{file:}` references resolve relative to the directory holding the
// config document. `.opencode/opencode.json` reaches project-root planning
// artifacts through `../`, never `./` (which would resolve under `.opencode/`).
export const NATIVE_SYSTEM_PREFIX = "{file:../";
export const NATIVE_BASE_DIRECTORY = ".opencode";
// The canary stays a deliberately tool-less read-only profile.
export const CANARY_ROLES = ["implementation-task"];
// Product leaves must expose the tools their contracts require; they remain
// nondelegating (no subagent allow at all).
export const LEAF_REQUIRED_TOOLS = ["read", "edit", "write", "patch", "shell", "skill"];
// Parent roles orchestrate (read contracts/control packets, run deterministic
// helpers) but never implement or review; they get read/shell/skill only.
export const PARENT_REQUIRED_TOOLS = ["read", "shell", "skill"];
// The one exact shared BMAD skill root a fresh leaf may read outside the worktree.
// The installed native public `FileAccess.resolve` builds the external resource
// as `parentdir + "/*"` (e.g. `/workspace/.agents/skills/bmad-code-review/*`) and
// authorizes THOSE strings, so a bare directory constant never matches a
// descendant read. The canonical allow therefore carries the subtree wildcard,
// and the validator matches it against the descendant construction.
export const SHARED_SKILL_ROOT_DIR = "/workspace/.agents/skills";
export const SHARED_SKILL_ROOT = `${SHARED_SKILL_ROOT_DIR}/*`;
// Exact installed-native permission semantics (public `nb`, installed OpenCode
// binary sha256 3eb9af9b...): normalize backslashes to `/`, escape regex
// literals, map `*` -> `.*` and `?` -> `.`, anchor `^...$` and match with the
// `s` (dotall) flag, so `*` crosses directory separators and `?` is a single
// character exactly as the runtime does. A rule whose resource does not match
// keeps its native default (`ask`) and never fabricates an allow.
export function nativePermissionMatching(ruleValue, targetValue) {
	if (typeof ruleValue !== "string" || typeof targetValue !== "string") return false;
	const subject = targetValue.replaceAll("\\", "/");
	let pattern = ruleValue
		.replaceAll("\\", "/")
		.replace(/[.+^${}()|[\]\\]/g, "\\$&")
		.replace(/\*/g, ".*")
		.replace(/\?/g, ".");
	if (pattern.endsWith(" .*")) pattern = `${pattern.slice(0, -3)}( .*)?`;
	return new RegExp(`^${pattern}$`, "s").test(subject);
}
// The allowed `external_directory` ALLOW resource stays EXACTLY the shared
// skill subtree `/workspace/.agents/skills/*`; the matcher above is only used to
// resolve which rules participate for a required target, so a later explicit
// deny/ask pattern (`?` or other wildcard included) can never be missed.
export function externalDirectoryResourceAllowed(ruleResource, targetResource) {
	return nativePermissionMatching(ruleResource, targetResource);
}
export const SENSITIVE_ENV_RULES = [
	["*.env", "ask"],
	["*.env.*", "ask"],
	["*.env.example", "allow"],
];
// CONCRETE env targets per sensitive rule, covering the bare, nested and
// suffixed shapes the runtime resolves. The static invariant must resolve the
// FINAL matching rule under the installed native matcher for BOTH action and
// resource (not literal equality), so a later grant that shadows an ask only
// through a wildcard action (`r*d`, `re?d`) or resource (`*env*`, `.env`,
// `*.env*`, `?`) is visible here exactly as it is at runtime.
export const SENSITIVE_ENV_TARGETS = {
	"*.env": [".env", "secrets.env", "config/.env"],
	"*.env.*": [".env.local", "secrets.env.production", "config/.env.staging"],
	"*.env.example": [".env.example", "secrets.env.example", "config/.env.example"],
};
// Native compiled agent fields (installed OpenCode 2.0.30 `/api/agent`).
// The runtime compiles `system` and has no `prompt` field; `prompt` is legacy.
export const NATIVE_AGENT_FIELDS = [
	"mode",
	"description",
	"system",
	"model",
	"permissions",
	"steps",
	"hidden",
];
// Non-native capacity controls the loop must never invent or accept.
export const UNSUPPORTED_CAPACITY_FIELDS = [
	"available_capacity",
	"capacity",
	"workers",
	"max_workers",
];
export const REQUIRED_SKILLS = [
	"bmad",
	"bmad-agent-po",
	"bmad-agent-dev",
	"bmad-tea-test-design",
	"bmad-tea-automate",
	"bmad-code-review",
	"bmad-tea-test-review",
	"bmad-tea-trace",
	"bmad-party-mode",
	"bmad-retrospective",
];
export const PROJECT_SKILL_FILES = ["skills/AGENTS.md", "skills/release-review/SKILL.md"];
export const CONTRACT_FILES = [
	...PROJECT_SKILL_FILES,
	"AGENTS.md",
	"opencode.json",
	".opencode/opencode.json",
	"tools/opencode-infinite-header-timeout/model.js",
	"tools/opencode-infinite-header-timeout/package.json",
	"tools/opencode-infinite-header-timeout/package-lock.json",
	".codex/config.toml",
	"package.json",
	"pnpm-lock.yaml",
	"pnpm-workspace.yaml",
	".devcontainer/AGENTS.md",
	".devcontainer/Dockerfile",
	".devcontainer/devcontainer.json",
	".devcontainer/install-bmad.sh",
	".devcontainer/bmad-reviewed-payloads.py",
	".devcontainer/tools/bmad-7.3.0-review.json",
	".devcontainer/tools/bmad-agent-devops/bmod.toml",
	"_bmad/config.toml",
	"_bmad/custom/config.toml",
	"_bmad/custom/bmad-tea-framework.toml",
	".devcontainer/post-start.sh",
	"scripts/implementation-loop.mjs",
	"scripts/implementation-loop-contracts.mjs",
	"scripts/implementation-loop-store.mjs",
	"scripts/implementation-loop-plan.py",
	"scripts/implementation-loop-preflight.mjs",
	"scripts/implementation-loop-self-test.mjs",
	"scripts/dev/codex-loop-catalog.mjs",
	"scripts/dev/codex-loop-stdio.mjs",
	"scripts/dev/codex-loop-transport.mjs",
	"scripts/dev/codex-loop-canary.mjs",
	"scripts/dev/codex-loop-launch.mjs",
	"scripts/dev/codex-loop-product.mjs",
	"scripts/dev/test-loop.sh",
	"scripts/tests/test-implementation-loop.sh",
	"scripts/tests/implementation-loop.test.mjs",
	"scripts/tests/implementation-loop-preflight.test.mjs",
	...Object.values(ROLE_FILES),
];
const hash = (value) => createHash("sha256").update(value).digest("hex");
export function run(command, args, cwd, timeout = 10000) {
	return spawnSync(command, args, {
		cwd,
		encoding: "utf8",
		timeout,
		killSignal: "SIGKILL",
		maxBuffer: 1024 * 1024,
		env: { ...process.env, GIT_OPTIONAL_LOCKS: "0", GIT_TERMINAL_PROMPT: "0" },
	});
}

// The frozen delegation graph: yes-edges only, every other edge is forbidden.
export function requiredSubagentEdges(name) {
	if (name === "epic-orchestrator") return ["story-orchestrator"];
	if (name === "story-orchestrator") return Object.keys(TASK_MODELS);
	return [];
}
export function expectedRoleNames() {
	return Object.keys(CONCRETE_ROUTES);
}

export function validateNativeHierarchy(config) {
	const issues = [];
	const agents = config?.agents;
	if (!agents || typeof agents !== "object" || Array.isArray(agents)) {
		issues.push("native-agents-layer-missing");
		return issues;
	}
	// AC2: dropped top-level depth is not an effective control.
	if (config.subagent_depth !== undefined) issues.push("dropped-top-level-depth-forbidden");
	if (config.experimental?.subagent_depth !== 2) issues.push("effective-subagent-depth-must-be-two");
	if (config.autoupdate !== undefined && config.autoupdate !== false)
		issues.push("automatic-updates-must-remain-disabled");
	for (const name of ["default_agent", "defaultAgent"]) {
		if (config[name] !== undefined) issues.push("epic-mode-must-remain-opt-in");
	}
	if (config.permission?.task !== undefined) issues.push("global-task-permission-forbidden");
	if (config.provider !== undefined) issues.push("legacy-provider-layer-forbidden");
	if (config.default_model !== undefined || config.model !== undefined)
		issues.push("global-default-model-forbidden");
	// Unsupported/invented capacity controls are refused outright; OpenCode 2.x
	// exposes no `available_capacity` and the loop must never fabricate one.
	for (const key of UNSUPPORTED_CAPACITY_FIELDS) {
		if (config[key] !== undefined) issues.push(`native-unsupported-capacity-field:${key}`);
	}
	const leafNames = Object.keys(TASK_MODELS);
	const productLeaves = leafNames.filter((name) => !CANARY_ROLES.includes(name));
	const isLeaf = (name) => leafNames.includes(name);
	for (const [name, role] of Object.entries(agents)) {
		if (/q015|route-|canary|temporary/i.test(name)) issues.push(`temporary-agent-forbidden:${name}`);
		if (!role || typeof role !== "object") {
			issues.push(`${name}-native-agent-missing`);
			continue;
		}
		// The runtime compiles `system`; legacy `prompt` is not a native field.
		if (role.prompt !== undefined) issues.push(`${name}-non-native-legacy-prompt-field`);
		for (const key of Object.keys(role)) {
			if (!NATIVE_AGENT_FIELDS.includes(key))
				issues.push(`${name}-unsupported-native-field:${key}`);
		}
		// AC2/AC4: agent.request is dropped and can never be an effective control.
		if (role.request !== undefined) issues.push(`${name}-ignored-agent-request-field`);
		for (const field of LEGACY_EFFORT_FIELDS) {
			if (role[field] !== undefined) issues.push(`${name}-ignored-legacy-effort-field:${field}`);
		}
		if (role.variant !== undefined || role.options?.reasoningEffort !== undefined) {
			issues.push(`${name}-leaf-reasoning-overrides-forbidden`);
		}
		const expectedLeaf = isLeaf(name);
		const expectedMode = name === "epic-orchestrator" ? "primary" : "subagent";
		const route = CONCRETE_ROUTES[name];
		if (!expectedLeaf && name !== "epic-orchestrator" && name !== "story-orchestrator") {
			// A catalog agent outside the frozen role set cannot be an effective
			// control: only the explicit named-leaf routes may delegate/dispatch.
			issues.push(`${name}-unexpected-agent`);
		}
		if (role.mode !== expectedMode) issues.push(`${name}-mode-missing`);
		// Every frozen role binds its Synthetic-owned alias#variant directly.
		if (route) {
			const expectedBinding = `${route.nativeModel}#${route.variant}`;
			if (role.model !== expectedBinding) {
				issues.push(`${name}-alias-route-binding-mismatch`);
				const alias = typeof role.model === "string"
					? role.model.match(/^synthetic\/((?:syn|infinite):[^#]+)#[^#]+$/)?.[1]
					: null;
				if (alias && !config.providers?.synthetic?.models?.[alias]) {
					issues.push(`alias-route-unknown:${name}`);
				}
			}
			if (
				role.system !== `${NATIVE_SYSTEM_PREFIX}${ROLE_FILES[name]}}`
			) {
				issues.push(`${name}-canonical-system-missing`);
			}
		}
		if (!Array.isArray(role.permissions)) {
			issues.push(`${name}-native-permissions-missing`);
			continue;
		}
		const rules = [];
		for (const [index, rule] of role.permissions.entries()) {
			if (!rule || typeof rule !== "object") {
				issues.push(`${name}-permission-rule-malformed`);
				continue;
			}
			if (LEGACY_PERMISSION_ACTIONS.includes(rule.action)) {
				issues.push(`${name}-legacy-permission-action-forbidden:${index}`);
			} else if (!NATIVE_PERMISSION_ACTIONS.includes(rule.action)) {
				issues.push(`${name}-unsupported-permission-action:${index}`);
			}
			if (!NATIVE_PERMISSION_EFFECTS.includes(rule.effect)) {
				issues.push(`${name}-unsupported-permission-effect:${index}`);
			}
			if (typeof rule.resource !== "string" || !rule.resource.trim()) {
				issues.push(`${name}-permission-resource-missing:${index}`);
			}
			// Path-shaped resources (`*.env*`, the skill root) are legitimate and
			// never treated as a mismatch.
			const plainResource =
				typeof rule.resource === "string" &&
				!rule.resource.includes("*") &&
				!rule.resource.includes("/");
			const expectedResource = NATIVE_PERMISSION_RESOURCES[rule.action];
			if (
				rule.action !== "subagent" &&
				rule.action !== "external_directory" &&
				rule.action !== "read" &&
				expectedResource &&
				plainResource &&
				rule.resource !== "*" &&
				rule.resource !== expectedResource
			) {
				issues.push(`${name}-permission-resource-mismatch:${index}`);
			}
			rules.push(rule);
		}
		// Ordered, last-match-wins semantics under the INSTALLED native matcher
		// for BOTH the action and the resource pattern. The runtime never
		// compares rule values literally, so resolving the FINAL matching rule
		// here uses `nativePermissionMatching` on both sides: a grant that
		// shadows an earlier deny only through a wildcard action (`sub*agent`,
		// `r?d`) or a wildcard resource (`implementation-task-*`, `.env`, `?`)
		// resolves exactly as it does at runtime. Literal equality would miss
		// both, leaving the delegation graph, the canary, the required-tool
		// selectors and the sensitive-env selector fail-open.
		const effective = (action, resource) => {
			let matched = false;
			let effect = null;
			for (const rule of rules) {
				if (
					nativePermissionMatching(rule.action, action) &&
					nativePermissionMatching(rule.resource, resource)
				) {
					matched = true;
					effect = rule.effect;
				}
			}
			return { matched, effect };
		};
		// Code Mode can call API routes independently of shell permissions.
		// Every resource must remain denied, including narrowly named routes.
		for (const action of ["execute", "opencode_api"]) {
			const applicable = rules.filter((rule) => nativePermissionMatching(rule.action, action));
			const blanket = applicable.findLastIndex((rule) => rule.resource === "*");
			if (blanket < 0 || applicable.slice(blanket).some((rule) => rule.effect !== "deny")) {
				issues.push(`${name}-code-mode-action-not-denied:${action}`);
			}
		}
		// Sensitive `.env` asks must survive any inherited/wildcard read grant.
		// The strict-deny canary is exempt: deny can never leak a secret.
		if (!CANARY_ROLES.includes(name)) {
			const canonicalEnvRules = new Set(
				SENSITIVE_ENV_RULES.map(([resource, effect]) => `${resource}\u0000${effect}`),
			);
			for (const [resource, effect] of SENSITIVE_ENV_RULES) {
				for (const target of SENSITIVE_ENV_TARGETS[resource]) {
					const resolved = effective("read", target);
					if (!resolved.matched || resolved.effect !== effect) {
						issues.push(`${name}-sensitive-env-read-not-${effect}:${resource}`);
					}
				}
			}
			// Fail UNKNOWN: any read-matching rule after the FIRST canonical env
			// rule that is not itself one of the canonical env rules is refused,
			// whether or not it looks env-shaped. Anchoring at the FIRST canonical
			// rule also closes a grant inserted BETWEEN canonical asks (e.g. before
			// the `.env.example` allow): that grant is still later than the first
			// ask and its target shape (`private/.e?v.secret`) may be one no bounded
			// sample set anticipates, so no heuristic decides safety. This is a
			// bounded order/whitelist guard, not universal glob coverage.
			let firstCanonicalEnvIndex = Infinity;
			rules.forEach((rule, index) => {
				if (
					index < firstCanonicalEnvIndex &&
					canonicalEnvRules.has(`${rule.resource}\u0000${rule.effect}`) &&
					nativePermissionMatching(rule.action, "read")
				) {
					firstCanonicalEnvIndex = index;
				}
			});
			rules.forEach((rule, index) => {
				if (index <= firstCanonicalEnvIndex) return;
				if (!nativePermissionMatching(rule.action, "read")) return;
				if (canonicalEnvRules.has(`${rule.resource}\u0000${rule.effect}`)) return;
				issues.push(`${name}-sensitive-env-shadowed-later-read-grant:${index}:${rule.resource}`);
			});
			// The one permitted external directory is the shared BMAD skill
			// subtree. Any allow resource other than the exact substring form is
			// refused: a bare root without `/*` cannot authorize the descendant
			// construction, a `*`/home/provider-state grant is broader policy.
			// The participating ACTION is resolved through the installed native
			// matcher, never by literal equality: `*` and `?` selectors grant the
			// `external_directory` action exactly as the literal token does, so a
			// `*`/`*` allow (inserted or a flipped leading deny) is refused here
			// instead of silently passing while the subtree probe resolves allow.
			// The RESOURCE stays byte-exact, and the refusal is order-independent:
			// a broad grant is refused even when a later canonical rule shadows
			// it, so no ordering can re-legalize broader external reach.
			for (const rule of rules) {
				if (
					nativePermissionMatching(rule.action, "external_directory") &&
					rule.effect === "allow" &&
					rule.resource !== SHARED_SKILL_ROOT
				) {
					issues.push(`${name}-unsupported-external-directory-allow:${rule.resource}`);
				}
			}
			// Ordered last-match-wins resolution over the narrow subtree matcher:
			// the FINAL matching rule for the skills subtree must be the allow.
			// Probing the root resource alone misses a later explicit deny/ask on
			// a descendant construction (`<root>/<skill>/*`), so every required
			// descendant target is resolved too.
			const externalTargets = [
				SHARED_SKILL_ROOT,
				...REQUIRED_SKILLS.map((skill) => `${SHARED_SKILL_ROOT_DIR}/${skill}/*`),
			];
			for (const target of externalTargets) {
				let matched = false;
				let effect = null;
				for (const rule of rules) {
					if (
						nativePermissionMatching(rule.action, "external_directory") &&
						externalDirectoryResourceAllowed(rule.resource, target)
					) {
						matched = true;
						effect = rule.effect;
					}
				}
				if (!matched || effect !== "allow") {
					issues.push(`${name}-shared-skill-root-not-allowed:${target}`);
				}
			}
		}
		// Fully enumerate the delegation graph: every required allow edge must
		// resolve to allow and every other subagent edge must resolve to deny.
		const requiredEdges = requiredSubagentEdges(name);
		for (const target of requiredEdges) {
			const resolved = effective("subagent", target);
			if (!resolved.matched || resolved.effect !== "allow")
				issues.push(`${name}-task-allowlist-invalid:${target}`);
		}
		const allowedEdgeSet = new Set(requiredEdges);
		const forbiddenEdges = new Set();
		for (const rule of rules) {
			if (rule.effect !== "allow") continue;
			// The scan resolves the rule's ACTION pattern through the installed
			// native matcher: `*` grants delegation exactly as the literal
			// `subagent` token does, so a literal comparison leaves this
			// fail-open. A patterned RESOURCE that does not literally name a
			// required edge is refused: it may widen delegation to a role
			// outside the frozen graph, and no bounded expansion may approve it.
			if (!nativePermissionMatching(rule.action, "subagent")) continue;
			if (rule.resource === "*") continue;
			if (!allowedEdgeSet.has(rule.resource)) forbiddenEdges.add(rule.resource);
		}
		// Enumerate the frozen role set: every CONCRETE role that is not a
		// required edge of this role must resolve to deny for the concrete
		// target name, not merely for the literal `*` probe. A resource pattern
		// (`implementation-task-*`, `story?orchestrator`) grants a concrete
		// role under native matching while never equalling `*`, so probing only
		// `*` leaves the delegation graph fail-open.
		for (const target of expectedRoleNames()) {
			if (target === name || allowedEdgeSet.has(target)) continue;
			const resolved = effective("subagent", target);
			if (!resolved.matched || resolved.effect !== "deny") forbiddenEdges.add(target);
		}
		for (const edge of forbiddenEdges) {
			issues.push(`${name}-forbidden-subagent-edge:${edge}`);
		}
		if (!requiredEdges.length) {
			const resolved = effective("subagent", "*");
			if (!resolved.matched || resolved.effect !== "deny") {
				issues.push(`${name}-leaf-delegation-must-be-denied`);
			}
		} else {
			const resolved = effective("subagent", "*");
			if (!resolved.matched || resolved.effect !== "deny") {
				issues.push(`${name}-unmatched-subagent-edge-must-be-denied`);
			}
		}
		// Product leaves need their real tool surface; the canary stays tool-less.
		if (productLeaves.includes(name)) {
			for (const tool of LEAF_REQUIRED_TOOLS) {
				if (effective(tool, "*").effect !== "allow") {
					issues.push(`${name}-leaf-tool-not-allowed:${tool}`);
				}
			}
		}
		if (name === "epic-orchestrator" || name === "story-orchestrator") {
			for (const tool of PARENT_REQUIRED_TOOLS) {
				if (effective(tool, "*").effect !== "allow") {
					issues.push(`${name}-parent-tool-not-allowed:${tool}`);
				}
			}
		}
		if (CANARY_ROLES.includes(name)) {
			// The canary stays a deliberately tool-less profile. Ordered
			// last-match-wins means a LATER explicit allow/ask for any native
			// action can bypass the leading `*`/`*` deny while the final `*`/`*`
			// rule still reports deny, so every non-deny rule fails closed and
			// the FINAL matching rule for every native action must resolve deny.
			for (const [index, rule] of rules.entries()) {
				if (rule.effect !== "deny") {
					issues.push(`${name}-canary-tool-grant-forbidden:${index}:${rule.action}`);
				}
			}
			for (const action of NATIVE_PERMISSION_ACTIONS) {
				const resolved = effective(action, NATIVE_PERMISSION_RESOURCES[action]);
				if (!resolved.matched || resolved.effect !== "deny") {
					issues.push(`${name}-canary-action-not-denied:${action}`);
				}
			}
			if (effective("*", "*").effect !== "deny") {
				issues.push(`${name}-canary-tools-must-be-denied`);
			}
		}
	}
	for (const name of expectedRoleNames()) {
		if (!agents[name]) issues.push(`${name}-role-missing`);
	}
	// Alias representation, current capability metadata and frozen variants.
	const variants = config?.providers?.synthetic?.models;
	if (!variants || typeof variants !== "object") {
		issues.push("native-provider-variants-missing");
		return issues;
	}
	for (const [name, route] of Object.entries(CONCRETE_ROUTES)) {
		const model = variants[route.nativeModel.replace(/^synthetic\//, "")];
		if (!model) {
			issues.push(`alias-route-model-missing:${name}`);
			continue;
		}
		// A duplicated variant id is ambiguous: a `find` takes the FIRST match
		// silently while the native compile may take the LAST, so the selected
		// id must be unique before any capsule is trusted.
		const variantList = Array.isArray(model.variants) ? model.variants : [];
		const matchingVariants = variantList.filter((entry) => entry?.id === route.variant);
		if (matchingVariants.length > 1) {
			issues.push(`alias-route-variant-duplicate:${name}`);
			continue;
		}
		const capsule = matchingVariants[0];
		if (!capsule) {
			issues.push(`alias-route-variant-missing:${name}`);
			continue;
		}
		if (capsule.body?.reasoning_effort !== route.effort) {
			issues.push(`alias-route-effort-mismatch:${name}`);
		}
		const capability = ROUTE_CAPABILITY[route.nativeModel];
		const advertised = model.capabilities?.reasoning?.effort;
		if (
			!capability ||
			!capability.efforts.includes(route.effort) ||
			!Array.isArray(advertised) ||
			!advertised.includes(route.effort)
		) {
			issues.push(`alias-route-effort-unsupported:${name}`);
		}
		if (
			!Array.isArray(advertised) ||
			!capability ||
			advertised.length !== capability.efforts.length ||
			!advertised.every((effort, index) => effort === capability.efforts[index])
		) {
			issues.push(`alias-capability-metadata-mismatch:${name}`);
		}
	}
	const mapping = LEGACY_EFFORT_MAPPING;
	for (const name of Object.keys(TASK_EFFORTS)) {
		const entry = mapping[name];
		const route = CONCRETE_ROUTES[name];
		if (!entry || !route) {
			issues.push(`legacy-effort-mapping-missing:${name}`);
			continue;
		}
		if (entry.ignored !== TASK_EFFORTS[name]) issues.push(`legacy-effort-mapping-mismatch:${name}`);
		if (entry.mappedToVariant !== route.variant)
			issues.push(`legacy-effort-mapping-not-frozen:${name}`);
	}
	return issues;
}

export function validateEffectiveHierarchy({ legacy, native } = {}) {
	const issues = [...validateHierarchy(legacy), ...validateNativeHierarchy(native)];
	if (!legacy?.subagent_depth) issues.push("legacy-layer-depth-missing");
	if (LEGACY_LAYER === NATIVE_LAYER) issues.push("native-layer-must-not-be-the-legacy-root");
	return issues;
}

// Native Codex 0.163 hierarchy/capacity. The project `.codex/config.toml` owns
// ONLY the `[agents]` table with `max_depth` and
// `max_concurrent_threads_per_session`; it must never migrate a global/default
// model or reasoning effort, and no other table or key is accepted.
export const CODEX_NATIVE_DEPTH = 2;
export const CODEX_NATIVE_CAPACITY = 3;
export const CODEX_AGENTS_TABLE = "agents";
export const CODEX_ALLOWED_AGENTS_KEYS = [
	"max_depth",
	"max_concurrent_threads_per_session",
];
// Real Codex global/default model keys. Their presence anywhere is the
// prohibited model/effort migration this layer must never carry.
export const CODEX_MODEL_MIGRATION_KEYS = [
	"model",
	"model_reasoning_effort",
	"model_provider",
	"default_subagent_model",
	"default_subagent_reasoning_effort",
	"review_model",
];
export function parseCodexAgents(text) {
	const lines = String(text).split(/\r?\n/);
	const values = {};
	const seenAgentsKeys = new Set();
	const duplicateAgentsKeys = [];
	const duplicateTables = [];
	const outsideKeys = [];
	const otherTables = [];
	const malformed = [];
	let insideAgents = false;
	let hasAgentsTable = false;
	lines.forEach((line, index) => {
		const stripped = line.replace(/#.*$/, "").trim();
		if (!stripped) return;
		const section = stripped.match(/^\[([^\]\[]+)\]$/);
		if (section) {
			const name = section[1].trim();
			if (name === CODEX_AGENTS_TABLE) {
				if (hasAgentsTable) duplicateTables.push(name);
				hasAgentsTable = true;
				insideAgents = true;
			} else {
				insideAgents = false;
				otherTables.push({ name, line: index + 1 });
			}
			return;
		}
		const entry = stripped.match(/^([A-Za-z0-9_.-]+)\s*=\s*(.+)$/);
		if (!entry) {
			// A non-empty line that is neither a table nor an entry is malformed
			// TOML; it is never silently skipped.
			malformed.push({ text: stripped, line: index + 1 });
			return;
		}
		if (insideAgents) {
			// A duplicate key would silently overwrite an earlier value; it is a
			// strict-scope violation rather than a last-wins convenience.
			if (seenAgentsKeys.has(entry[1])) duplicateAgentsKeys.push(entry[1]);
			seenAgentsKeys.add(entry[1]);
			values[entry[1]] = entry[2].trim();
		} else {
			outsideKeys.push(entry[1]);
		}
	});
	return {
		hasAgentsTable,
		values,
		outsideKeys,
		otherTables,
		malformed,
		duplicateAgentsKeys,
		duplicateTables,
	};
}

export function validateCodexHierarchy(text) {
	const issues = [];
	if (typeof text !== "string") return ["codex-config-unreadable"];
	const { hasAgentsTable, values, outsideKeys, otherTables, malformed, duplicateAgentsKeys, duplicateTables } =
		parseCodexAgents(text);
	if (!hasAgentsTable) issues.push("codex-agents-table-missing");
	// Model/effort migration is forbidden anywhere in the file.
	for (const key of outsideKeys) {
		if (CODEX_MODEL_MIGRATION_KEYS.includes(key))
			issues.push(`codex-model-migration-forbidden:${key}`);
		else issues.push(`codex-control-outside-agents-table:${key}`);
	}
	for (const key of Object.keys(values)) {
		if (CODEX_MODEL_MIGRATION_KEYS.includes(key))
			issues.push(`codex-model-migration-forbidden:${key}`);
		else if (!CODEX_ALLOWED_AGENTS_KEYS.includes(key))
			issues.push(`codex-unsupported-agents-control:${key}`);
	}
	for (const table of otherTables) issues.push(`codex-unexpected-table:${table.name}`);
	for (const key of duplicateAgentsKeys) issues.push(`codex-duplicate-key:${key}`);
	for (const table of duplicateTables) issues.push(`codex-duplicate-table:${table}`);
	for (const bad of malformed) issues.push(`codex-malformed-line:${bad.line}`);
	// A decimal value is a bare integer literal only; "2.0" is not the integer 2.
	const strictInteger = (raw) => (typeof raw === "string" && /^[+-]?\d+$/.test(raw.trim()) ? Number(raw) : NaN);
	const depth = strictInteger(values.max_depth);
	if (values.max_depth === undefined) issues.push("codex-max-depth-missing");
	else if (!Number.isInteger(depth) || depth !== CODEX_NATIVE_DEPTH) {
		issues.push("codex-max-depth-must-be-two");
	}
	const capacity = strictInteger(values.max_concurrent_threads_per_session);
	if (values.max_concurrent_threads_per_session === undefined) {
		issues.push("codex-max-concurrency-missing");
	} else if (!Number.isInteger(capacity) || capacity !== CODEX_NATIVE_CAPACITY) {
		issues.push("codex-max-concurrency-must-be-three");
	}
	return issues;
}
export const CODEX_NATIVE_LAYER = ".codex/config.toml";

export function validateHierarchy(config) {
	const issues = [];
	if (config.subagent_depth !== 2) issues.push("subagent-depth-must-be-two");
	if (config.autoupdate !== false) issues.push("automatic-updates-must-remain-disabled");
	if (config.default_agent !== undefined) issues.push("epic-mode-must-remain-opt-in");
	if (config.permission?.task !== undefined) issues.push("global-task-permission-forbidden");
	for (const [name, file] of Object.entries(ROLE_FILES)) {
		const role = config.agent?.[name];
		if (!role || role.mode !== (name === "epic-orchestrator" ? "primary" : "subagent")) {
			issues.push(`${name}-mode-missing`);
			continue;
		}
		if (role.prompt !== `{file:./${file}}`) issues.push(`${name}-canonical-prompt-missing`);
		const allowed =
			name === "epic-orchestrator"
				? ["story-orchestrator"]
				: name === "story-orchestrator"
					? Object.keys(TASK_MODELS)
					: [];
		const permission = role.permission?.task;
		if (!allowed.length) {
			if (permission !== "deny") issues.push(`${name}-leaf-delegation-must-be-denied`);
		} else if (
			!permission ||
			typeof permission !== "object" ||
			permission["*"] !== "deny" ||
			allowed.some((key) => permission[key] !== "allow") ||
			Object.keys(permission).some((key) => key !== "*" && !allowed.includes(key))
		) {
			issues.push(`${name}-task-allowlist-invalid`);
		}
	}
	if (Object.entries(TASK_MODELS).some(([name, model]) => config.agent?.[name]?.model !== model)) {
		issues.push("explicit-reviewed-leaf-model-routes-required");
	}
	if (
		Object.entries(TASK_EFFORTS).some(
			([name, effort]) => config.agent?.[name]?.reasoningEffort !== effort,
		)
	) {
		issues.push("explicit-reviewed-leaf-reasoning-requests-required");
	}
	if (
		Object.keys(TASK_EFFORTS).some((name) => {
			const role = config.agent?.[name];
			return (
				role?.variant !== undefined ||
				role?.options?.reasoningEffort !== undefined ||
				role?.reasoning_effort !== undefined
			);
		})
	) {
		issues.push("leaf-reasoning-overrides-forbidden");
	}
	if (config.agent?.["implementation-task"]?.permission?.["*"] !== "deny") {
		issues.push("canary-tools-must-be-denied");
	}
	return issues;
}

export function readinessIdentity(root) {
	const digest = createHash("sha256");
	const dynamic = ["scripts", "scripts/tests"].flatMap((directory) =>
		fs
			.readdirSync(path.join(root, directory))
			.filter((name) => /^implementation-loop.*\.mjs$/.test(name))
			.map((name) => `${directory}/${name}`),
	);
	for (const file of [...new Set([...CONTRACT_FILES, ...dynamic])].sort()) {
		digest
			.update(`${file}\0`)
			.update(fs.readFileSync(path.join(root, file)))
			.update("\0");
	}
	const init = process.platform === "linux" ? fs.statSync("/proc/1") : null;
	return {
		sourceDigest: digest.digest("hex"),
		runtimeId: hash(
			JSON.stringify({
				host: os.hostname(),
				platform: process.platform,
				arch: process.arch,
				initCreated: init?.ctimeMs ?? null,
				node: process.version,
			}),
		),
	};
}

// Metadata only, limited to known loop storage. Never read payloads or traverse credentials.
export function verifyStorageAccess(directory, expectedUid = process.getuid?.()) {
	let visited = 0;
	const inspect = (file, depth) => {
		if (++visited > 10000 || depth > 8) throw new Error("loop-storage-inspection-limit");
		const metadata = fs.lstatSync(file);
		if (metadata.isSymbolicLink() || (!metadata.isDirectory() && !metadata.isFile())) {
			throw new Error("unsafe-loop-storage-node");
		}
		if (expectedUid !== undefined && metadata.uid !== expectedUid)
			throw new Error("loop-storage-owner-mismatch");
		if (!(metadata.mode & 0o200)) throw new Error("loop-storage-owner-write-bit-missing");
		fs.accessSync(
			file,
			fs.constants.R_OK | fs.constants.W_OK | (metadata.isDirectory() ? fs.constants.X_OK : 0),
		);
		if (metadata.isDirectory())
			for (const entry of fs.readdirSync(file)) inspect(path.join(file, entry), depth + 1);
	};
	try {
		fs.lstatSync(directory);
	} catch (error) {
		if (error.code === "ENOENT") return;
		throw error;
	}
	if (fs.realpathSync(directory) !== directory) throw new Error("noncanonical-loop-storage");
	inspect(directory, 0);
}

export function preflight({ cwd = process.cwd(), executor, runner = run } = {}) {
	if (!["opencode", "codex", "post-rebuild"].includes(executor)) {
		throw new Error("select --executor opencode, codex, or post-rebuild explicitly");
	}
	const checks = [];
	const record = (id, passed, detail) =>
		checks.push({ id, status: passed ? "passed" : "failed", detail });
	const git = (...args) => runner("git", args, cwd);
	const result = {
		schemaVersion: 1,
		executor,
		status: "not-ready",
		checkedAt: new Date().toISOString(),
		modelExecutionVerified: false,
		effectiveConfigVerified: false,
		requiredNextChecks: ["matching-deterministic-self-test", "native-three-level-route-smoke"],
		checks,
	};
	const rootProbe = git("rev-parse", "--show-toplevel");
	if (rootProbe.status !== 0) {
		record(
			"git-trust",
			false,
			"Git refused repository access. Inspect checkout ownership and exact Git trust; no repair was attempted.",
		);
		return result;
	}
	const root = rootProbe.stdout.trim();
	let installRoots = [root];
	try {
		const commonProbe = git("rev-parse", "--path-format=absolute", "--git-common-dir");
		if (commonProbe.status !== 0) throw new Error("unavailable-common-directory");
		const common = fs.realpathSync(commonProbe.stdout.trim());
		installRoots = [...new Set([root, path.dirname(common)])];
		const uid = process.getuid?.();
		for (const directory of [root, common]) {
			fs.accessSync(directory, fs.constants.R_OK | fs.constants.W_OK | fs.constants.X_OK);
			if (uid !== undefined && fs.statSync(directory).uid !== uid)
				throw new Error("owner-mismatch");
		}
		const index = git("rev-parse", "--path-format=absolute", "--git-path", "index");
		if (index.status !== 0) throw new Error("unavailable-index");
		fs.accessSync(index.stdout.trim(), fs.constants.R_OK | fs.constants.W_OK);
		if (uid !== undefined && fs.statSync(index.stdout.trim()).uid !== uid)
			throw new Error("index-owner-mismatch");
		verifyStorageAccess(path.join(common, "implementation-loop-015"), uid);
		for (const installation of installRoots)
			verifyStorageAccess(path.join(installation, ".worktrees/loop-control"), uid);
		record(
			"git-trust-and-access",
			true,
			"Checkout, common Git directory, index and existing loop storage are owner-accessible. No files or settings were changed.",
		);
	} catch {
		record(
			"git-trust-and-access",
			false,
			"Ownership, access or contained loop storage is invalid; inspect the exact paths. No ownership or Git trust changes were attempted.",
		);
	}
	try {
		const digest = createHash("sha256");
		const missing = [];
		for (const skill of REQUIRED_SKILLS) {
			const file = installRoots
				.map((base) => path.join(base, ".agents/skills", skill, "SKILL.md"))
				.find((candidate) => fs.existsSync(candidate));
			if (!file) missing.push(skill);
			else digest.update(`${skill}\0`).update(fs.readFileSync(file)).update("\0");
		}
		result.skillsDigest = digest.digest("hex");
		record(
			"bmad-skills",
			!missing.length,
			missing.length
				? `Missing required skills: ${missing.join(", ")}`
				: "Required installed BMAD skills are readable.",
		);
	} catch {
		record("bmad-skills", false, "Required BMAD skills are unreadable.");
	}
	try {
		for (const relative of PROJECT_SKILL_FILES) {
			let current = root;
			for (const part of relative.split("/")) {
				current = path.join(current, part);
				if (fs.lstatSync(current).isSymbolicLink()) throw new Error("project-skill-link");
			}
			const stat = fs.statSync(current);
			if (!stat.isFile() || !(stat.mode & 0o444) || !stat.size)
				throw new Error("project-skill-unreadable");
			fs.accessSync(current, fs.constants.R_OK);
		}
		record("project-release-review", true, "Owned worktree release-review skill is readable; static discovery only.");
	} catch {
		record("project-release-review", false, "Owned release-review source missing, linked or unreadable; installed aliases cannot substitute.");
	}
	try {
		Object.assign(result, readinessIdentity(root));
		record(
			"loop-contracts",
			true,
			"Role contracts, helpers, lifecycle configuration and test fixtures are present and fingerprinted.",
		);
	} catch {
		record(
			"loop-contracts",
			false,
			"A required loop contract, helper or fixture is missing or unreadable.",
		);
	}
	try {
		const legacy = JSON.parse(fs.readFileSync(path.join(root, LEGACY_LAYER), "utf8"));
		const native = JSON.parse(fs.readFileSync(path.join(root, NATIVE_LAYER), "utf8"));
		const codex = validateCodexHierarchy(fs.readFileSync(path.join(root, CODEX_NATIVE_LAYER), "utf8"));
		const issues = [...validateEffectiveHierarchy({ legacy, native }), ...codex];
		record(
			"tracked-hierarchy",
			!issues.length,
			issues.length
				? issues.join(", ")
				: "Desired/declared tracked native OpenCode 2 and Codex 0.163 hierarchies are valid. This is a static source check only: observed runtime model/variant/permission values and native execution remain UNAVAILABLE here and are proven by the separate effective-native inspection and canary gates.",
		);
	} catch {
		record(
			"tracked-hierarchy",
			false,
			"Tracked OpenCode native or root, or Codex native configuration is missing or invalid.",
		);
	}
	let pins = {};
	try {
		const source = fs.readFileSync(path.join(root, ".devcontainer/Dockerfile"), "utf8");
		pins = Object.fromEntries(
			["node", "pnpm", "codex", "opencode"].map((tool) => [
				tool,
				source.match(
					new RegExp(`^ARG ${tool.toUpperCase()}_VERSION=(\\d+\\.\\d+\\.\\d+)$`, "m"),
				)?.[1],
			]),
		);
	} catch {
		/* Required pin failures are reported by tool checks. */
	}
	result.tools = {};
	for (const tool of [
		"node",
		"pnpm",
		"git",
		"bash",
		"timeout",
		"gh",
		...(executor === "post-rebuild" ? ["opencode", "codex"] : [executor]),
	]) {
		const probe = runner(tool, ["--version"], root);
		const version =
			probe.status === 0
				? probe.stdout?.match(/(?:^|[^a-z0-9])v?(\d+\.\d+(?:\.\d+)?(?:-[a-z0-9.]+)?)/i)?.[1]
				: null;
		result.tools[tool] = version ?? null;
		const valid =
			!!version &&
			(!["node", "pnpm", "codex", "opencode"].includes(tool) || pins[tool] === version);
		record(
			`tool-${tool}`,
			valid,
			valid
				? `Available: ${version}`
				: "Tool unavailable, timed out, returned no version or differs from its reviewed image pin.",
		);
	}
	if (executor === "opencode" || executor === "post-rebuild") {
		// Catalog admission covers exactly the aliases the effective native layer
		// binds, including the two orchestrators. Concrete resolutions belong only
		// to dated qualification evidence and are never required active bindings.
		const required = [...new Set(Object.values(CONCRETE_ROUTES).map((route) => route.nativeModel))];
		// Supported 2.x enumeration: one route per line. The legacy positional
		// provider filter is unsupported and is never inferred here.
		const catalog = runner("opencode", ["models", "--standalone"], root, 30000);
		const available = new Set((catalog.stdout ?? "").split(/\r?\n/).map((line) => line.trim()));
		const missing = required.filter((model) => !available.has(model));
		result.catalogDigest = hash(
			JSON.stringify(required.filter((model) => available.has(model)).sort()),
		);
		record(
			"opencode-model-catalog",
			catalog.status === 0 && !missing.length,
			catalog.status !== 0
				? "Supported standalone model enumeration failed or timed out; no raw provider response was retained."
				: missing.length
					? `Reviewed routes missing from installed catalog: ${missing.join(", ")}`
					: "All reviewed Synthetic model routes are listed by supported standalone enumeration. This does not prove account access or model execution.",
		);
	}
	// The v7 runtime is copied from the two reviewed skill trees. A stale
	// v6 npm shim or a mixed primary/worktree pair cannot qualify an install.
	const localBmad = installRoots.some((base) => {
		try {
			return [
				["_bmad/method/scripts/tickets.py", "bmod-method/scripts/tickets.py"],
				["_bmad/scripts/resolve_config.py", "bmad/scripts/resolve_config.py"],
			].every(([target, source]) => {
				const runtime = fs.readFileSync(path.join(base, target));
				return runtime.length > 0 && runtime.equals(fs.readFileSync(path.join(base, ".agents/skills", source)));
			});
		} catch {
			return false;
		}
	});
	record(
		"local-bmad-runtime",
		localBmad,
		localBmad
			? "BMAD ticket and configuration scripts match their installed v7 skills."
			: "Missing or stale BMAD v7 runtime. No install was attempted.",
	);
	for (const file of [
		"scripts/implementation-loop.mjs",
		"scripts/implementation-loop-contracts.mjs",
		"scripts/implementation-loop-store.mjs",
		"scripts/implementation-loop-preflight.mjs",
	]) {
		const probe = runner("node", ["--check", file], root);
		record(
			`syntax-${path.basename(file)}`,
			probe.status === 0,
			probe.status === 0 ? "Syntax valid." : "Loop helper syntax failed or timed out.",
		);
	}
	result.status = checks.every((check) => check.status === "passed") ? "static-ready" : "not-ready";
	result.identityDigest = hash(
		JSON.stringify([
			result.sourceDigest,
			result.skillsDigest,
			result.runtimeId,
			result.tools,
			result.catalogDigest ?? null,
		]),
	);
	return result;
}

export function main(argv = process.argv.slice(2)) {
	let executor;
	for (let index = 0; index < argv.length; index++) {
		if (argv[index] === "--json") continue;
		if (argv[index] === "--executor" && executor === undefined) executor = argv[++index];
		else
			throw new Error(
				"usage: implementation-loop-preflight.mjs --executor opencode|codex|post-rebuild [--json]",
			);
	}
	const result = preflight({ executor });
	process.stdout.write(`${JSON.stringify(result)}\n`);
	return result.status === "static-ready" ? 0 : 1;
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
	try {
		process.exitCode = main();
	} catch {
		process.stderr.write(
			"implementation-loop-preflight: invalid arguments or unavailable runtime; no changes made.\n",
		);
		process.exitCode = 2;
	}
}
