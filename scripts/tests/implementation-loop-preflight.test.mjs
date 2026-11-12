// Legacy/base layer and effective-hierarchy subject suite.
// Split from the former single 1053-line file (registry H5) so each validator
// subject groups under its own describe block (registry M3/M4).
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
	CONCRETE_ROUTES,
	LEGACY_EFFORT_MAPPING,
	preflight,
	TASK_EFFORTS,
	validateEffectiveHierarchy,
	validateHierarchy,
	validateNativeHierarchy,
} from "../implementation-loop-preflight.mjs";
import { config, copy, nativeConfig } from "./implementation-loop-preflight-fixtures.mjs";

describe("legacy base layer", () => {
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
});

describe("executor selection", () => {
	test("executor selection is explicit", () => {
		assert.throws(() => preflight({}), /select --executor/);
		assert.throws(() => preflight({ executor: "auto" }), /select --executor/);
	});
});

describe("reasoning requests", () => {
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
			validateNativeHierarchy(unmapped).some((issue) =>
				issue.endsWith("leaf-delegation-must-be-denied"),
			),
		);
		const drifted = copy(nativeConfig);
		const driftedVariant = drifted.providers.synthetic.models["hf:deepseek-ai/DeepSeek-V4.1-Flash-1017"].variants.find(
			(entry) => entry.id === "high",
		);
		driftedVariant.body.reasoning_effort = "medium";
		assert.ok(
			validateNativeHierarchy(drifted).includes(
				"concrete-route-effort-mismatch:implementation-task-primary-low",
			),
		);
	});
});
