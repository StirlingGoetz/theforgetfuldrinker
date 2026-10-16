// Effective native runtime-surface subject suite: sensitive-env asks (including
// wildcard action/resource shadow mutants), the shared skill-root external
// directory policy, the installed permission matcher, and leaf/parent tool
// surfaces. Each concern is its own test so a failure localizes (registry M3),
// grouped under its subject describe (registry M4). Every original assertion is
// preserved; the f10 wildcard mutants are added fail-closed coverage.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
	LEAF_REQUIRED_TOOLS,
	PARENT_REQUIRED_TOOLS,
	SHARED_SKILL_ROOT,
	SHARED_SKILL_ROOT_DIR,
	externalDirectoryResourceAllowed,
	validateNativeHierarchy,
} from "../implementation-loop-preflight.mjs";
import { copy, nativeConfig } from "./implementation-loop-preflight-fixtures.mjs";

const insertBeforeLast = (changed, role, rule) => {
	changed.agents[role].permissions.splice(
		changed.agents[role].permissions.length - 1,
		0,
		rule,
	);
};

describe("sensitive env asks survive wildcard grants", () => {
	test("a removed canonical env ask is still refused", () => {
		// Removing a trailing env ask that a wildcard read grant would shadow fails.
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
	});

	test("a later wildcard RESOURCE grant cannot shadow an env ask", () => {
		// A grant whose resource only matches env files via the installed wildcard
		// matcher (`*env*`, `.env`, `*.env*`, `.env.production`, or a `?`-pattern)
		// must be caught; literal resource equality would miss every one of them.
		for (const resource of ["*env*", ".env", "*.env*", ".env.production", "private/.e?v.secret"]) {
			const changed = copy(nativeConfig);
			insertBeforeLast(changed, "story-orchestrator", {
				action: "read",
				resource,
				effect: "allow",
			});
			const issues = validateNativeHierarchy(changed);
			assert.ok(
				issues.some((issue) => issue.includes("sensitive-env-")),
				`later resource grant ${resource} not closed`,
			);
		}
	});

	test("a later wildcard ACTION grant cannot shadow an env ask", () => {
		// Installed runtime matches the ACTION through the same matcher, so `r*d`
		// and `re?d` read-class grants must not evade the sensitive-env check.
		for (const action of ["r*d", "re?d"]) {
			const changed = copy(nativeConfig);
			insertBeforeLast(changed, "story-orchestrator", {
				action,
				resource: "*env*",
				effect: "allow",
			});
			const issues = validateNativeHierarchy(changed);
			assert.ok(
				issues.some((issue) => issue.includes("sensitive-env-")),
				`later action grant ${action} not closed`,
			);
			assert.ok(
				issues.some((issue) => issue.includes("unsupported-permission-action")),
				`unknown action ${action} must also be reported unknown`,
			);
		}
	});

	test("a later grant BETWEEN canonical env rules is still refused", () => {
		// Inserting an unknown read grant before the `.env.example` allow must not
		// be masked by the trailing canonical rule; the guard anchors at the FIRST
		// canonical env rule, not the last.
		const changed = copy(nativeConfig);
		const rules = changed.agents["story-orchestrator"].permissions;
		const exampleIndex = rules.findIndex(
			(rule) => rule.action === "read" && rule.resource === "*.env.example",
		);
		rules.splice(exampleIndex, 0, {
			action: "read",
			resource: "private/.e?v.secret",
			effect: "allow",
		});
		const issues = validateNativeHierarchy(changed);
		assert.ok(
			issues.some((issue) =>
				issue.includes("sensitive-env-shadowed-later-read-grant"),
			),
		);
	});

	test("bounded canonical env rules stay green and the canary needs no env ask", () => {
		// The shipped canonical tail resolves every concrete env target correctly.
		assert.equal(
			validateNativeHierarchy(nativeConfig).filter((issue) => issue.includes("sensitive-env-"))
				.length,
			0,
		);
		// The strict-deny canary needs no env ask and no skill root.
		assert.equal(
			validateNativeHierarchy(nativeConfig).filter((issue) =>
				issue.startsWith("implementation-task-") && issue.includes("-sensitive-env-"),
			).length,
			0,
		);
	});
});

describe("shared skill root external directory policy", () => {
	test("a broadened external_directory allow is rejected", () => {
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
	});

	test("removing the canonical skill subtree allow fails for every descendant", () => {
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
	});

	test("a bare skill root without the subtree wildcard is refused", () => {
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
	});

	test("a later descendant deny/ask shadows the subtree allow and fails closed", () => {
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
	});
});

describe("installed permission matcher semantics", () => {
	test("the narrow subtree matcher honors descendants and refuses anywhere else", () => {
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
	});

	test("`?` is a single character and `*` crosses separators, exactly as native", () => {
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
	});
});

describe("leaf and parent tool surfaces", () => {
	test("a product leaf missing a required tool fails; the canary stays tool-less", () => {
		const missingTool = copy(nativeConfig);
		missingTool.agents["implementation-task-narrow-medium"].permissions = missingTool.agents[
			"implementation-task-narrow-medium"
		].permissions.filter((rule) => rule.action !== "shell");
		assert.ok(
			validateNativeHierarchy(missingTool).includes(
				"implementation-task-narrow-medium-leaf-tool-not-allowed:shell",
			),
		);
	});

	test("a parent missing a required tool fails", () => {
		const parentMissingTool = copy(nativeConfig);
		parentMissingTool.agents["story-orchestrator"].permissions = parentMissingTool.agents[
			"story-orchestrator"
		].permissions.filter((rule) => rule.action !== "read" || rule.resource === "*.env");
		assert.ok(
			validateNativeHierarchy(parentMissingTool).includes(
				"story-orchestrator-parent-tool-not-allowed:read",
			),
		);
	});

	test("leaf and parent required-tool lists are frozen", () => {
		assert.deepEqual(LEAF_REQUIRED_TOOLS, ["read", "edit", "write", "patch", "shell", "skill"]);
		assert.deepEqual(PARENT_REQUIRED_TOOLS, ["read", "shell", "skill"]);
	});
});
