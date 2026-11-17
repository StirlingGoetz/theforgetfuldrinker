import assert from "node:assert/strict";
import test from "node:test";
import { selectCodexLoopCatalog } from "../dev/codex-loop-catalog.mjs";

const selectors = ["gpt-6.1-sol", "gpt-6-astra", "gpt-6.1-terra", "gpt-6-luna"];

function fixture() {
	const makeModel = (slug, mode, visibility = "list") => ({
		slug,
		display_name: slug,
		description: null,
		base_instructions: "text with braces {}, brackets [], and a quoted \"multi_agent_version\" key",
		visibility,
		supported_in_api: true,
		shell_type: "unified_exec",
		priority: 0,
		support_verbosity: true,
		truncation_policy: { mode: "tokens", limit: 10000 },
		experimental_supported_tools: [],
		supported_reasoning_levels: [
			{ effort: "medium", description: "Medium" },
			{ effort: "high", description: "High" },
		],
		multi_agent_version: mode,
		unlisted_metadata: { multi_agent_version: "v2", arbitrary: [null, false, 1] },
	});
	// Visible slugs and modes follow the recorded separate stdio canary. Other
	// fields and unpublished rows are synthetic.
	const catalog = {
		models: [
			makeModel(selectors[0], "v2"),
			makeModel(selectors[1], "v2"),
			makeModel(selectors[2], "v2"),
			makeModel("gpt-6-sol", "v2"),
			makeModel(selectors[3], "v2"),
			makeModel("gpt-5.6-sol", "v2"),
			makeModel("gpt-5.6-terra", "v2"),
			makeModel("gpt-5.6-luna", "v1"),
			makeModel("unpublished-one", "v2", "hide"),
			makeModel("unpublished-two", "v1", "none"),
		],
		unrecognized_metadata: { payload: [{ models: [{ multi_agent_version: "v2" }] }] },
	};
	const ordinary = {
		data: catalog.models.filter((row) => row.visibility === "list").map((row) => ({
			id: row.slug,
			model: row.slug,
			multiAgentVersion: row.multi_agent_version,
			supportedReasoningEfforts: row.supported_reasoning_levels.map(({ effort, description }) => ({
				reasoningEffort: effort,
				description,
			})).reverse(),
		})),
		nextCursor: null,
	};
	const frozenRoutes = [
		{ name: "epic", model: "gpt-6.1-sol", effort: "high" },
		{ name: "story", model: "gpt-6.1-sol", effort: "medium" },
		{ name: "leaf", model: "gpt-6.1-terra", effort: null },
	];
	return { catalog, ordinary, frozenRoutes, provider: "openai" };
}

function select(input, extra) {
	return selectCodexLoopCatalog({
		catalogJson: JSON.stringify(input.catalog, null, 2),
		modelListJson: JSON.stringify(input.ordinary),
		provider: input.provider,
		frozenRoutes: input.frozenRoutes,
		...extra,
	});
}

test("changes just the four V2 selectors and preserves unrelated source bytes", () => {
	const input = fixture();
	const source = JSON.stringify(input.catalog, null, 2)
		.replace('"multi_agent_version": "v2"', '"multi_agent_version": "v\\u0032"')
		.replace('"arbitrary": [', '"large_number": 9007199254740993,\n        "arbitrary": [');
	const expected = structuredClone(input.catalog);
	expected.models[0].unlisted_metadata.large_number = 9007199254740992;
	for (const model of expected.models) {
		if (selectors.includes(model.slug)) model.multi_agent_version = "v1";
	}
	const result = select(input, { catalogJson: source });
	assert.deepEqual(JSON.parse(result), expected);
	assert.equal(
		result.replace(/^ {6}"multi_agent_version": "v1"/gm, (token, index) => {
			const prefix = result.slice(0, index);
			const slug = [...prefix.matchAll(/^ {6}"slug": "([^"]+)"/gm)].at(-1)[1];
			if (!selectors.includes(slug)) return token;
			return slug === selectors[0] ? '      "multi_agent_version": "v\\u0032"' : '      "multi_agent_version": "v2"';
		}),
		source,
	);
	assert.equal(select(input, { catalogJson: source }), result);
});

test("accepts a complete terminal response with omitted cursor and a frozen provider default", () => {
	const input = fixture();
	delete input.ordinary.nextCursor;
	input.frozenRoutes = [{ model: "gpt-6.1-sol", effort: null }];
	assert.equal(JSON.parse(select(input)).models[0].multi_agent_version, "v1");
});

test("rejects duplicate decoded keys anywhere in each input", () => {
	const input = fixture();
	const catalogJson = JSON.stringify(input.catalog).replace(
		'"unlisted_metadata":{',
		'"unlisted_metadata":{"\\u006dulti_agent_version":"v1",',
	);
	assert.throws(() => select(input, { catalogJson }), /Duplicate JSON key in typed catalog/);
	const modelListJson = JSON.stringify(input.ordinary).replace('"nextCursor":null', '"nextCursor":"pending","nextCursor":null');
	assert.throws(() => select(input, { modelListJson }), /Duplicate JSON key in ordinary model\/list/);
});

const rejectionCases = [
	["duplicate typed model slug", ({ catalog }) => catalog.models.push(catalog.models[0]), /Duplicate typed catalog slug/],
	["duplicate ordinary slug", ({ ordinary }) => ordinary.data.push(ordinary.data[0]), /Duplicate ordinary model\/list slug/],
	["mismatched ordinary id", ({ ordinary }) => { ordinary.data[0].id = "alias"; }, /ordinary model\/list identity/],
	["missing unrelated visible model", ({ ordinary }) => ordinary.data.pop(), /missing a visible model/],
	["unexpected hidden model", ({ ordinary, catalog }) => {
		catalog.models[0].visibility = "hide";
	}, /visibility mismatch/],
	["unlisted drift", ({ ordinary }) => { ordinary.data[7].multiAgentVersion = "v2"; }, /mode mismatch/],
	["partial ordinary view", ({ ordinary }) => { ordinary.nextCursor = "more"; }, /Incomplete ordinary/],
	["effort discrepancy", ({ ordinary }) => ordinary.data[0].supportedReasoningEfforts.pop(), /reasoning efforts mismatch/],
	["missing typed capability", ({ catalog }) => { delete catalog.models[0].supported_reasoning_levels; }, /Invalid supported reasoning efforts/],
	["duplicate advertised effort", ({ catalog }) => {
		catalog.models[0].supported_reasoning_levels.push(catalog.models[0].supported_reasoning_levels[0]);
	}, /Duplicate reasoning effort/],
	["lossy typed catalog projection", ({ catalog }) => { delete catalog.models[0].base_instructions; }, /Malformed typed catalog/],
	["already selected route", ({ catalog, ordinary }) => {
		catalog.models[0].multi_agent_version = ordinary.data[0].multiAgentVersion = "v1";
	}, /Missing visible V2 selector route/],
	["missing selector route", ({ catalog, ordinary }) => {
		catalog.models.shift();
		ordinary.data.shift();
	}, /Missing visible V2 selector route/],
	["unavailable frozen effort", ({ frozenRoutes }) => { frozenRoutes[0].effort = "xhigh"; }, /Frozen route or effort unavailable/],
	["unresolved frozen effort", ({ frozenRoutes }) => { delete frozenRoutes[0].effort; }, /Frozen route or effort unavailable/],
	["unavailable frozen model", ({ frozenRoutes }) => { frozenRoutes[0].model = "gpt-6-sol"; }, /Frozen route or effort unavailable/],
	["contradictory provider", (input) => { input.provider = "synthetic"; }, /Invalid frozen OpenAI routes/],
];
for (const [name, edit, error] of rejectionCases) {
	test("rejects " + name, () => {
		const input = fixture();
		edit(input);
		assert.throws(() => select(input), error);
	});
}

test("rejects truncated, oversized, too-wide or overly nested input", () => {
	const input = fixture();
	assert.throws(() => select(input, { catalogJson: '{"models":[' }), { name: "SyntaxError", message: "Malformed JSON in typed catalog" });
	assert.throws(() => select(input, { catalogJson: " ".repeat(4 * 1024 * 1024 + 1) }), /oversized typed catalog/);
	assert.throws(() => select(input, { modelListJson: " ".repeat(1024 * 1024 + 1) }), /oversized ordinary model\/list/);
	assert.throws(() => select(input, { catalogJson: JSON.stringify({ models: Array(129).fill({}) }) }), /Invalid typed ModelsResponse/);
	assert.throws(() => select(input, { catalogJson: "[".repeat(65) + "0" + "]".repeat(65) }), /nesting exceeds limit/);
});
