// Concrete-route and catalog subject suite: per-route model#variant/effort
// freeze, role route binding, and the opencode standalone catalog gate.
// Split from the former single 1053-line file (registry H5) so each concern is a
// named subject (registry M3) grouped under its describe (registry M4). Every
// original assertion is preserved; the concrete-only / partial / alias-masking
// negatives close the AC3 required-set branch (missing.length > 0).
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, test } from "node:test";
import {
	CONCRETE_ROUTES,
	ROUTE_CAPABILITY,
	TASK_MODELS,
	preflight,
	validateNativeHierarchy as validateNative,
} from "../implementation-loop-preflight.mjs";
import {
	CONCRETE_CATALOG_ROUTES,
	REQUIRED_ROUTES,
	copy,
	fixture,
	nativeConfig,
	root,
} from "./implementation-loop-preflight-fixtures.mjs";

const catalogPreflight = (f, models) =>
	preflight({
		cwd: f.repo,
		executor: "opencode",
		runner: (command, args) =>
			command === "opencode" && args[0] === "models"
				? { status: 0, stdout: models.join("\n") }
				: f.runner(command, args),
	});

describe("concrete route freeze", () => {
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
		assert.equal(CONCRETE_ROUTES["implementation-task-primary-low"].aliasOf, null);
		assert.equal(CONCRETE_ROUTES["implementation-task-primary-low"].variant, "high");
		assert.equal(CONCRETE_ROUTES["implementation-task-primary-medium"].effort, "high");
		assert.equal(CONCRETE_ROUTES["implementation-task-narrow-medium"].effort, "medium");
	});
});

// Kept separate so the freeze test above stays focused on positive freeze facts;
// the negative route mutants localize under their own name.
describe("concrete route mismatches fail closed", () => {
	test("dropped provider capsule, drifted effort and duplicate variant are refused", () => {
		const drifted = copy(nativeConfig);
		const driftedVariant = drifted.providers.synthetic.models["hf:zai-org/GLM-5.3-Flash"].variants.find(
			(entry) => entry.id === "high",
		);
		driftedVariant.body.reasoning_effort = "medium";
		assert.ok(
			validateNative(drifted).includes("concrete-route-effort-mismatch:implementation-task-narrow-high"),
		);
		const dropped = copy(nativeConfig);
		delete dropped.providers.synthetic.models["hf:moonshotai/Kimi-K3"];
		assert.ok(
			validateNative(dropped).includes("concrete-route-model-missing:implementation-task-emergency-high"),
		);
		// A duplicated route-variant id is ambiguous: the FIRST match is correct
		// while a later duplicate carries a wrong effort the native compile may take,
		// so the selected id must be unique and the route fails closed.
		const duplicated = copy(nativeConfig);
		duplicated.providers.synthetic.models["hf:deepseek-ai/DeepSeek-V4.1-Flash-1017"].variants.push({
			id: "high",
			body: { reasoning_effort: "low" },
		});
		const duplicateIssues = validateNative(duplicated);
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
});

describe("role route binding", () => {
	test("role route binding is validated against the compiled role model, not only capsules", () => {
		// A role whose bound model#variant differs from CONCRETE_ROUTES is rejected
		// even when every provider capsule stays intact.
		const driftedVariant = copy(nativeConfig);
		driftedVariant.agents["implementation-task-primary-high"].model =
			"synthetic/hf:deepseek-ai/DeepSeek-V4.1-Flash-1017#low";
		assert.ok(
			validateNative(driftedVariant).includes(
				"implementation-task-primary-high-concrete-route-binding-mismatch",
			),
		);
		// All seven primary roles reject the former model and wrong explicit effort.
		const primaryRoles = Object.entries(CONCRETE_ROUTES).filter(
			([, route]) => route.selection === "explicit-user-choice-alias-deferred",
		);
		assert.equal(primaryRoles.length, 7);
		for (const [name, route] of primaryRoles) {
			assert.equal(route.requested, "synthetic/syn:large:text");
			assert.equal(route.nativeModel, "synthetic/hf:deepseek-ai/DeepSeek-V4.1-Flash-1017");
			assert.equal(route.effort, "high");
			for (const model of [
				"synthetic/hf:deepseek-ai/DeepSeek-V4.1-Flash#high",
				"synthetic/hf:deepseek-ai/DeepSeek-V4.1-Flash-1017#low",
			]) {
				const drifted = copy(nativeConfig);
				drifted.agents[name].model = model;
				assert.ok(validateNative(drifted).includes(name + "-concrete-route-binding-mismatch"));
			}
		}
		const unbound = copy(nativeConfig);
		delete unbound.agents["implementation-task-primary-max"].model;
		assert.ok(
			validateNative(unbound).includes(
				"implementation-task-primary-max-concrete-route-binding-mismatch",
			),
		);
		// A valid native `system` field is accepted; the legacy `prompt` field is not.
		const legacyprompt = copy(nativeConfig);
		legacyprompt.agents["story-orchestrator"].prompt = "{file:./x.md}";
		assert.ok(
			validateNative(legacyprompt).includes(
				"story-orchestrator-non-native-legacy-prompt-field",
			),
		);
		const missingSystem = copy(nativeConfig);
		missingSystem.agents["epic-orchestrator"].system = "inline text";
		assert.ok(
			validateNative(missingSystem).includes("epic-orchestrator-canonical-system-missing"),
		);
	});
});

describe("opencode standalone catalog gate", () => {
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

	test("a concrete-routes-only catalog passes: the required set is the bound native routes", (t) => {
		const f = fixture(t, CONCRETE_CATALOG_ROUTES);
		const result = catalogPreflight(f, CONCRETE_CATALOG_ROUTES);
		assert.equal(result.checks.find((c) => c.id === "opencode-model-catalog").status, "passed");
		assert.equal(result.status, "static-ready");
	});

	test("a successful partial catalog missing one bound route fails readiness", (t) => {
		const f = fixture(t, CONCRETE_CATALOG_ROUTES);
		// Every concrete route except the bound DeepSeek model: enumeration
		// succeeds, yet a required reviewed route is absent.
		const partial = CONCRETE_CATALOG_ROUTES.filter(
			(model) => model !== "synthetic/hf:deepseek-ai/DeepSeek-V4.1-Flash-1017",
		);
		const result = catalogPreflight(f, partial);
		assert.equal(result.status, "not-ready");
		assert.equal(result.checks.find((c) => c.id === "opencode-model-catalog").status, "failed");
		assert.match(
			result.checks.find((c) => c.id === "opencode-model-catalog").detail,
			/synthetic\/hf:deepseek-ai\/DeepSeek-V4\.1-Flash/,
		);
	});

	test("legacy alias ids present never mask a missing concrete route", (t) => {
		const f = fixture(t, CONCRETE_CATALOG_ROUTES);
		// The legacy-root alias catalog lists the alias ids (plus two concrete
		// models) but omits the bound DeepSeek concrete route; it must not pass.
		const aliases = REQUIRED_ROUTES.filter(
			(model) => model !== "synthetic/hf:deepseek-ai/DeepSeek-V4.1-Flash-1017",
		);
		const result = catalogPreflight(f, aliases);
		assert.equal(result.status, "not-ready");
		assert.equal(result.checks.find((c) => c.id === "opencode-model-catalog").status, "failed");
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
});
