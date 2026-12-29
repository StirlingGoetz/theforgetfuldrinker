// Effective native layer subject suite: depth/mode, ordered permission
// semantics, canary escape closure, ignored legacy fields, the delegation graph,
// capacity controls and the native permission grammar.
// Split from the former single 1053-line file (registry H5) so per-subject
// failures localize (registry M3) and each subject groups under a describe
// block (registry M4). Every original assertion is preserved verbatim.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
	NATIVE_AGENT_FIELDS,
	NATIVE_PERMISSION_ACTIONS,
	NATIVE_SYSTEM_PREFIX,
	ROLE_FILES,
	SHARED_SKILL_ROOT,
	SHARED_SKILL_ROOT_DIR,
	TASK_MODELS,
	UNSUPPORTED_CAPACITY_FIELDS,
	requiredSubagentEdges,
	validateNativeHierarchy,
} from "../implementation-loop-preflight.mjs";
import { copy, nativeConfig } from "./implementation-loop-preflight-fixtures.mjs";

describe("native depth, mode and global-scope controls", () => {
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
});

describe("native ordered permission semantics", () => {
	test("Code Mode and API routes stay denied independently of shell access", () => {
		for (const action of ["execute", "opencode_api"]) {
			assert.ok(NATIVE_PERMISSION_ACTIONS.includes(action));
			for (const role of Object.keys(nativeConfig.agents)) {
				for (const rule of [
					{ action, resource: "*", effect: "allow" },
					{ action, resource: "POST /api/session", effect: "ask" },
					{ action: "*", resource: "POST /api/session", effect: "allow" },
				]) {
					const changed = copy(nativeConfig);
					changed.agents[role].permissions.push(rule);
					assert.ok(validateNativeHierarchy(changed).includes(`${role}-code-mode-action-not-denied:${action}`));
				}
			}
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
});

describe("strict-deny canary", () => {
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
});

describe("ignored legacy fields", () => {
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
});

describe("delegation graph", () => {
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
});

describe("invented capacity controls", () => {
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
});

describe("unsupported native agent field refusal", () => {
	test("an unknown native agent field literal is refused by exact issue identity", () => {
		// `temperature` is not a compiled native agent field. The refusal is
		// asserted by its exact identity rather than derived from the allowlist,
		// so a drifted allowlist cannot silently legitimize the field.
		const changed = copy(nativeConfig);
		changed.agents["implementation-task-primary-low"].temperature = 1;
		assert.ok(
			validateNativeHierarchy(changed).includes(
				"implementation-task-primary-low-unsupported-native-field:temperature",
			),
		);
		assert.equal(NATIVE_AGENT_FIELDS.includes("temperature"), false);
	});
});

describe("native absence cases fail closed", () => {
	test("an absent entire native agents layer is refused", () => {
		const changed = copy(nativeConfig);
		delete changed.agents;
		assert.deepEqual(validateNativeHierarchy(changed), ["native-agents-layer-missing"]);
	});

	test("an absent required role is refused by exact issue identity", () => {
		const changed = copy(nativeConfig);
		delete changed.agents["implementation-task-primary-high"];
		assert.ok(
			validateNativeHierarchy(changed).includes("implementation-task-primary-high-role-missing"),
		);
	});

	test("an absent role permissions array is refused by exact issue identity", () => {
		const changed = copy(nativeConfig);
		delete changed.agents["implementation-task-primary-low"].permissions;
		assert.ok(
			validateNativeHierarchy(changed).includes(
				"implementation-task-primary-low-native-permissions-missing",
			),
		);
	});

	test("an absent provider variants block is refused by exact issue identity", () => {
		const changed = copy(nativeConfig);
		delete changed.providers.synthetic.models;
		assert.ok(validateNativeHierarchy(changed).includes("native-provider-variants-missing"));
	});

	test("an absent selected variant capsule is refused by exact issue identity", () => {
		const changed = copy(nativeConfig);
		changed.providers.synthetic.models["hf:zai-org/GLM-4.7-Flash"].variants = changed.providers
			.synthetic.models["hf:zai-org/GLM-4.7-Flash"].variants.filter(
				(entry) => entry.id !== "medium",
			);
		assert.ok(
			validateNativeHierarchy(changed).includes(
				"concrete-route-variant-missing:implementation-task-narrow-medium",
			),
		);
	});
});

describe("native wildcard action/resource resolution", () => {
	test("a patterned action or resource grant cannot shadow a deny into an allow", () => {
		// Independent literal oracle: the installed native matcher maps `*` to
		// `.*` and `?` to `.` for BOTH the action and the resource pattern, and
		// the LAST matching rule wins. Each expected issue below is written from
		// that rule set by hand, never recomputed with the production helper.
		const wildcardResourceGrant = copy(nativeConfig);
		const leaf = wildcardResourceGrant.agents["implementation-task-primary-low"];
		leaf.permissions = leaf.permissions.filter(
			(rule) => !(rule.action === "subagent" && rule.resource === "*" && rule.effect === "deny"),
		);
		leaf.permissions.splice(1, 0, {
			action: "*",
			resource: "implementation-task-*",
			effect: "allow",
		});
		const resourceIssues = validateNativeHierarchy(wildcardResourceGrant);
		// `*` matches the `subagent` action, so the grant delegates; the patterned
		// resource never equals `*`, so the older `*` probe alone would miss it.
		assert.ok(
			resourceIssues.includes(
				"implementation-task-primary-low-forbidden-subagent-edge:implementation-task-narrow-high",
			),
			"patterned-resource delegation reach not enumerated",
		);
		assert.ok(
			resourceIssues.includes(
				"implementation-task-primary-low-forbidden-subagent-edge:implementation-task-*",
			),
			"patterned-resource grant itself not refused",
		);
		assert.equal(
			resourceIssues.some((issue) => issue.endsWith("leaf-delegation-must-be-denied")),
			false,
			"the unrelated `*` probe is expected to still resolve deny here",
		);

		// A single-character `?` resource selector on the frozen parent edge.
		const questionResource = copy(nativeConfig);
		questionResource.agents["epic-orchestrator"].permissions.splice(1, 0, {
			action: "subagent",
			resource: "story?orchestrator",
			effect: "allow",
		});
		assert.ok(
			validateNativeHierarchy(questionResource).includes(
				"epic-orchestrator-forbidden-subagent-edge:story?orchestrator",
			),
			"`?` resource selector grant not refused",
		);

		// A single-character `?` ACTION selector (`sub?gent` matches `subagent`).
		const questionAction = copy(nativeConfig);
		questionAction.agents["story-orchestrator"].permissions.splice(
			questionAction.agents["story-orchestrator"].permissions.length - 1,
			0,
			{ action: "sub?gent", resource: "plan", effect: "allow" },
		);
		assert.ok(
			validateNativeHierarchy(questionAction).includes(
				"story-orchestrator-forbidden-subagent-edge:plan",
			),
			"`?` action selector grant not refused",
		);
	});

	test("a later rule wins over an earlier patterned grant in both directions", () => {
		// Negative direction: an earlier wildcard-action allow is masked by a
		// later patterned deny, so the required allow edges are LOST.
		const laterDeny = copy(nativeConfig);
		laterDeny.agents["story-orchestrator"].permissions = [
			{ action: "*", resource: "*", effect: "deny" },
			{ action: "*", resource: "implementation-task-*", effect: "allow" },
			{ action: "subagent", resource: "implementation-task-*", effect: "deny" },
		];
		assert.ok(
			validateNativeHierarchy(laterDeny).includes(
				"story-orchestrator-task-allowlist-invalid:implementation-task-primary-low",
			),
			"a later patterned deny must win over an earlier patterned allow",
		);

		// Positive direction: the trailing patterned deny is itself a forbidding
		// grant on a role whose frozen graph never allows that edge.
		const leafDenyAfterAllow = copy(nativeConfig);
		leafDenyAfterAllow.agents["implementation-task-primary-high"].permissions.push({
			action: "subagent",
			resource: "implementation-task-*",
			effect: "allow",
		});
		const caught = validateNativeHierarchy(leafDenyAfterAllow);
		assert.ok(
			caught.includes(
				"implementation-task-primary-high-forbidden-subagent-edge:implementation-task-primary-max",
			),
			"a trailing patterned allow on a leaf must be refused",
		);
	});

	test("the tool-less canary selector stays closed under patterned grants", () => {
		// A patterned ACTION grant cannot slip past the canary's tool-less rule.
		const patternedAction = copy(nativeConfig);
		patternedAction.agents["implementation-task"].permissions.push({
			action: "re?d",
			resource: "*",
			effect: "allow",
		});
		const actionIssues = validateNativeHierarchy(patternedAction);
		assert.ok(
			actionIssues.includes("implementation-task-canary-tool-grant-forbidden:2:re?d"),
			"patterned canary action grant not refused by rule index",
		);
		assert.ok(
			actionIssues.includes("implementation-task-canary-action-not-denied:read"),
			"patterned canary action grant did not resolve to allow for read",
		);
		// A patterned RESOURCE grant resolves the same native action too.
		const patternedResource = copy(nativeConfig);
		patternedResource.agents["implementation-task"].permissions.push({
			action: "read",
			resource: "re*",
			effect: "ask",
		});
		const resourceIssues = validateNativeHierarchy(patternedResource);
		assert.ok(
			resourceIssues.includes("implementation-task-canary-tool-grant-forbidden:2:read"),
			"patterned canary resource grant not refused by rule index",
		);
		assert.ok(
			resourceIssues.includes("implementation-task-canary-action-not-denied:read"),
			"patterned canary resource grant did not resolve for read",
		);
	});
});

describe("external_directory selector breadth", () => {
	// Independent literal oracle: this local matcher mirrors the installed native
	// translation (`*` -> `.*`, `?` -> `.`, anchored, dotall) WITHOUT importing the
	// production helper or `externalDirectoryResourceAllowed`, so every expected
	// value below is produced by an independent implementation of the rule set the
	// runtime applies. Last matching rule wins.
	const localMatch = (pattern, subject) => {
		if (typeof pattern !== "string" || typeof subject !== "string") return false;
		const source = pattern
			.replaceAll("\\", "/")
			.replace(/[.+^${}()|[\]\\]/g, "\\$&")
			.replace(/\*/g, ".*")
			.replace(/\?/g, ".");
		return new RegExp(`^${source}$`, "s").test(subject.replaceAll("\\", "/"));
	};
	const resolvedEffect = (permissions, action, resource) => {
		let effect = null;
		for (const rule of permissions) {
			if (localMatch(rule.action, action) && localMatch(rule.resource, resource))
				effect = rule.effect;
		}
		return effect;
	};
	const breadthIssues = (issues) =>
		issues.filter((issue) => issue.includes("unsupported-external-directory-allow"));
	const wildcardBroadGrant = { action: "*", resource: "*", effect: "allow" };

	test("a wildcard-action/resource allow cannot grant broad external reach", () => {
		for (const [label, mutate] of [
			[
				"wildcard allow inserted after the leading deny",
				(leaf) => leaf.permissions.splice(1, 0, { ...wildcardBroadGrant }),
			],
			[
				"leading deny flipped to a wildcard allow",
				(leaf) => {
					leaf.permissions[0] = { ...wildcardBroadGrant };
				},
			],
		]) {
			const changed = copy(nativeConfig);
			const leaf = changed.agents["implementation-task-primary-low"];
			mutate(leaf);
			// The literal oracle proves arbitrary external resources are granted by
			// the mutant under installed native semantics, while a literal-action
			// comparison in the validator sees no `external_directory` allow at all.
			assert.equal(
				resolvedEffect(leaf.permissions, "external_directory", "/home/node/.config/*"),
				"allow",
				`${label}: literal oracle did not observe the granted external reach`,
			);
			assert.equal(
				resolvedEffect(leaf.permissions, "external_directory", SHARED_SKILL_ROOT),
				"allow",
				`${label}: literal oracle did not observe the granted subtree reach`,
			);
			const issues = validateNativeHierarchy(changed);
			assert.ok(
				issues.includes(
					"implementation-task-primary-low-unsupported-external-directory-allow:*",
				),
				`${label}: broad external_directory grant not refused`,
			);
			assert.equal(breadthIssues(issues).length, 1, `${label}: refusal count drifted`);
		}
	});

	test("breadth refusal is order-independent and the exact subtree stays valid", () => {
		// Control: the shipped canonical configuration raises no breadth refusal and
		// keeps exactly the reviewed shared-subtree allow.
		assert.equal(breadthIssues(validateNativeHierarchy(nativeConfig)).length, 0);
		// Breadth, not the action spelling, is the refusal: a wildcard ACTION with
		// the exact canonical RESOURCE is not broader and is never refused.
		const wildcardActionExactResource = copy(nativeConfig);
		wildcardActionExactResource.agents["implementation-task-primary-low"].permissions.splice(13, 0, {
			action: "*",
			resource: SHARED_SKILL_ROOT,
			effect: "allow",
		});
		assert.equal(breadthIssues(validateNativeHierarchy(wildcardActionExactResource)).length, 0);
		// A literal broad grant is refused at ANY position: before the canonical
		// subtree allow and after it (a later canonical rule may legally shadow the
		// broad grant under last-match-wins, and the refusal still stands).
		for (const index of [1, 14]) {
			const broadened = copy(nativeConfig);
			broadened.agents["implementation-task-primary-low"].permissions.splice(index, 0, {
				action: "external_directory",
				resource: "/home/node/.config",
				effect: "allow",
			});
			assert.ok(
				validateNativeHierarchy(broadened).includes(
					"implementation-task-primary-low-unsupported-external-directory-allow:/home/node/.config",
				),
				`literal broad grant at index ${index} not refused`,
			);
		}
		// A patterned ACTION selecting external_directory is resolved natively too.
		const patternedAction = copy(nativeConfig);
		patternedAction.agents["implementation-task-primary-low"].permissions.splice(1, 0, {
			action: "external_*",
			resource: "/home/node/.config",
			effect: "allow",
		});
		assert.ok(
			validateNativeHierarchy(patternedAction).includes(
				"implementation-task-primary-low-unsupported-external-directory-allow:/home/node/.config",
			),
			"patterned external_directory action grant not refused",
		);
		// The reviewed subtree itself still resolves allow under the same oracle.
		assert.equal(
			resolvedEffect(
				nativeConfig.agents["implementation-task-primary-low"].permissions,
				"external_directory",
				`${SHARED_SKILL_ROOT_DIR}/bmad-code-review/*`,
			),
			"allow",
		);
	});
});

describe("frozen native constants", () => {
	test("declared native constants reflect the repaired grammar exactly", () => {
		assert.ok(NATIVE_PERMISSION_ACTIONS.includes("shell"));
		assert.equal(NATIVE_PERMISSION_ACTIONS.includes("bash"), false);
		assert.ok(NATIVE_AGENT_FIELDS.includes("system"));
		assert.equal(NATIVE_AGENT_FIELDS.includes("prompt"), false);
		assert.equal(NATIVE_SYSTEM_PREFIX, "{file:../");
		assert.deepEqual(ROLE_FILES["epic-orchestrator"], "_bmad-output/planning-artifacts/implementation-loop.md");
	});
});
