import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { describe, test } from "node:test";
import {
	CONCRETE_ROUTES,
	ROUTE_CAPABILITY,
	resolveNativeAliases,
	validateNativeHierarchy,
} from "../implementation-loop-preflight.mjs";
import { copy, nativeConfig, root } from "./implementation-loop-preflight-fixtures.mjs";

const catalogFixture = () => ({
	data: Object.values(CONCRETE_ROUTES)
		.filter((route, index, routes) => routes.findIndex((other) => other.requested === route.requested) === index)
		.map((route) => ({
			id: route.requested.replace(/^synthetic\//, ""),
			hugging_face_id: route.resolved.replace(/^synthetic\/hf:/, ""),
			reasoning_parameters: { efforts: ROUTE_CAPABILITY[route.requested].efforts },
		})),
});

const digest = (value) => createHash("sha256").update(JSON.stringify(value)).digest("hex");

describe("Synthetic alias migration ATDD", () => {
	test("[P1] AC-1 every active Synthetic role binding is an alias", () => {
		const bindings = Object.values(nativeConfig.agents).map((role) => role.model);
		assert.ok(
			bindings.every((binding) => /^synthetic\/(?:syn|infinite):[^#]+#[^#]+$/.test(binding)),
			bindings.join("\n"),
		);
	});

	test("[P1] AC-2 alias reasoning metadata matches current provider support", () => {
		assert.deepEqual(
			nativeConfig.providers.synthetic.models["syn:small:vision"].capabilities.reasoning.effort,
			["low", "medium", "xhigh"],
		);
	});

	test("[P1] AC-3 alias target turnover leaves the tracked binding unchanged", () => {
		const route = CONCRETE_ROUTES["epic-orchestrator"];
		assert.equal(route.nativeModel, route.requested);
		assert.notEqual(route.resolved, route.nativeModel);
	});

	test("[P1] AC-4 an unknown alias produces a named availability failure", () => {
		const unknownAlias = copy(nativeConfig);
		unknownAlias.agents["epic-orchestrator"].model = "synthetic/syn:missing:route#high";
		const issues = validateNativeHierarchy(unknownAlias);
		assert.ok(issues.includes("alias-route-unknown:epic-orchestrator"), issues.join("\n"));
	});

	test("[P1] AC-5 independent review workload bindings stay distinct", () => {
		assert.equal(
			nativeConfig.agents["implementation-task-narrow-high"].model,
			"synthetic/syn:large:vision#high",
		);
		assert.equal(
			nativeConfig.agents["implementation-task-emergency-high"].model,
			"synthetic/infinite:small:vision#high",
		);
	});

	test("[P1] every configured provider model is a Synthetic-owned alias", () => {
		assert.deepEqual(
			Object.keys(nativeConfig.providers.synthetic.models).sort(),
			["infinite:small:vision", "syn:large:text", "syn:large:vision", "syn:small:text", "syn:small:vision"],
		);
	});

	test("[P1] every advertised alias effort set has only declared variants", () => {
		for (const [alias, capability] of Object.entries(ROUTE_CAPABILITY)) {
			const model = nativeConfig.providers.synthetic.models[alias.replace(/^synthetic\//, "")];
			assert.deepEqual(model.capabilities.reasoning.effort, capability.efforts, alias);
			assert.deepEqual(model.variants.map((variant) => variant.id), capability.efforts, alias);
		}
	});

	test("[P1] alias target turnover preserves configuration bytes and changes evidence identity", () => {
		const before = JSON.stringify(nativeConfig);
		const previous = resolveNativeAliases(nativeConfig, catalogFixture());
		const turnover = catalogFixture();
		turnover.data.find((entry) => entry.id === "syn:large:text").hugging_face_id =
			"deepseek-ai/Example-Only-Next-Target";
		const current = resolveNativeAliases(nativeConfig, turnover);
		assert.notEqual(current[0].resolved, previous[0].resolved);
		assert.notEqual(digest(current), digest(previous));
		assert.equal(current[0].nativeBinding, "synthetic/syn:large:text#high");
		assert.equal(JSON.stringify(nativeConfig), before);
		assert.equal(current[0].modelExecutionVerified, false);
		assert.equal(current[0].observedEffort, null);
	});

	test("[P1] a catalog missing an active alias refuses its first affected role", () => {
		const incomplete = catalogFixture();
		incomplete.data = incomplete.data.filter((entry) => entry.id !== "syn:large:text");
		assert.throws(
			() => resolveNativeAliases(nativeConfig, incomplete),
			/alias-route-unavailable:epic-orchestrator/,
		);
	});

	test("[P1] an unsupported requested effort refuses static-resolution dispatch", () => {
		const altered = copy(nativeConfig);
		altered.agents["implementation-task-narrow-high"].model = "synthetic/syn:large:vision#medium";
		assert.throws(
			() => resolveNativeAliases(altered, catalogFixture()),
			/alias-route-effort-unsupported:implementation-task-narrow-high/,
		);
	});

	test("[P1] stale capability metadata and concrete substitution are named refusals", () => {
		const stale = copy(nativeConfig);
		stale.providers.synthetic.models["syn:large:vision"].capabilities.reasoning.effort = ["low"];
		const staleIssues = validateNativeHierarchy(stale);
		assert.ok(staleIssues.includes("alias-capability-metadata-mismatch:implementation-task-narrow-high"));
		assert.ok(staleIssues.includes("alias-route-effort-unsupported:implementation-task-narrow-high"));
		const concrete = copy(nativeConfig);
		concrete.agents["epic-orchestrator"].model = "synthetic/hf:example/Concrete-Target#high";
		assert.ok(
			validateNativeHierarchy(concrete).includes("epic-orchestrator-alias-route-binding-mismatch"),
		);
		assert.throws(
			() => resolveNativeAliases(concrete, catalogFixture()),
			/alias-route-concrete-active-binding:epic-orchestrator/,
		);
	});

	test("[P1] hierarchy and permission payloads remain byte-equal to the approved baseline", () => {
		const baseline = JSON.parse(
			execFileSync("git", ["show", "074d3274b4236bf5b91e50b16adac30e3c688f31:.opencode/opencode.json"], {
				cwd: root,
				encoding: "utf8",
			}),
		);
		for (const [name, role] of Object.entries(nativeConfig.agents)) {
			assert.equal(role.mode, baseline.agents[name].mode, name);
			assert.equal(role.system, baseline.agents[name].system, name);
			assert.deepEqual(role.permissions, baseline.agents[name].permissions, name);
		}
		assert.equal(nativeConfig.experimental.subagent_depth, 2);
		assert.notEqual(
			nativeConfig.agents["implementation-task-narrow-high"].model,
			nativeConfig.agents["implementation-task-emergency-high"].model,
		);
	});
});
