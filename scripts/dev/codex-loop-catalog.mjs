const MAX_CATALOG_BYTES = 4 * 1024 * 1024;
const MAX_LIST_BYTES = 1024 * 1024;
const MAX_ROWS = 128;
const MAX_DEPTH = 64;

const selectedModels = new Set(["gpt-6.1-sol", "gpt-6.1-terra", "gpt-6-luna", "gpt-6-astra"]);

function requireValid(condition, message) {
	if (!condition) throw new Error(message);
}

const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const isText = (value) => typeof value === "string" && value.length > 0;
const isMode = (value) => value === "v1" || value === "v2";
const isRows = (value) => Array.isArray(value) && value.length > 0 && value.length <= MAX_ROWS;

function readJson(text, maxBytes, label) {
	requireValid(typeof text === "string" && Buffer.byteLength(text) <= maxBytes, "Invalid or oversized " + label);
	let value;
	try {
		value = JSON.parse(text);
	} catch {
		throw new SyntaxError("Malformed JSON in " + label);
	}

	// JSON.parse checks grammar. The token scan checks duplicate decoded keys and
	// locates the original selector values so unrelated bytes never get re-serialized.
	const stack = [];
	const modelSelectors = [];
	for (const token of text.matchAll(/"(?:[^"\\]|\\.)*"(\s*:)?|[\[\]{}]/gsu)) {
		const parent = stack.at(-1);
		switch (token[0]) {
			case "{": {
				const keys = new Set();
				const selector = parent?.models ? {} : null;
				if (selector) modelSelectors.push(selector);
				stack.push({ keys, selector });
				break;
			}
			case "[":
				stack.push({ models: stack.length === 1 && parent?.key === "models" });
				break;
			case "}":
			case "]":
				stack.pop();
				break;
			default:
				if (token[1]) {
					const key = JSON.parse(token[0].slice(0, -token[1].length));
					requireValid(!parent.keys.has(key), "Duplicate JSON key in " + label);
					parent.keys.add(key);
					parent.key = key;
				} else if (parent?.selector && parent.key === "multi_agent_version") {
					parent.selector.start = token.index;
					parent.selector.end = token.index + token[0].length;
				}
		}
		requireValid(stack.length <= MAX_DEPTH, "JSON nesting exceeds limit in " + label);
	}
	return { value, modelSelectors };
}

function efforts(rows, key) {
	requireValid(Array.isArray(rows) && rows.length <= MAX_ROWS, "Invalid supported reasoning efforts");
	const result = new Set();
	for (const row of rows) {
		requireValid(isRecord(row) && isText(row[key]) && typeof row.description === "string", "Malformed reasoning effort");
		requireValid(!result.has(row[key]), "Duplicate reasoning effort");
		result.add(row[key]);
	}
	return result;
}

function readCatalog(value) {
	requireValid(isRecord(value) && isRows(value.models), "Invalid typed ModelsResponse");
	const models = new Map();
	for (const row of value.models) {
		requireValid(
			isRecord(row) && isText(row.slug) && isText(row.display_name) &&
				typeof row.base_instructions === "string" &&
				["list", "hide", "none"].includes(row.visibility) &&
				typeof row.supported_in_api === "boolean" &&
				["unified_exec", "disabled"].includes(row.shell_type) &&
				Number.isSafeInteger(row.priority) && typeof row.support_verbosity === "boolean" &&
				Array.isArray(row.experimental_supported_tools) && row.experimental_supported_tools.every(isText) &&
				isRecord(row.truncation_policy) && ["bytes", "tokens"].includes(row.truncation_policy.mode) &&
				Number.isSafeInteger(row.truncation_policy.limit),
			"Malformed typed catalog model",
		);
		requireValid(row.multi_agent_version == null || isMode(row.multi_agent_version), "Unknown catalog mode");
		requireValid(!models.has(row.slug), "Duplicate typed catalog slug");
		models.set(row.slug, { row, efforts: efforts(row.supported_reasoning_levels, "effort") });
	}
	return models;
}

function matchVisibleModels(value, catalog) {
	requireValid(isRecord(value) && isRows(value.data) && value.nextCursor == null, "Incomplete ordinary model/list");
	const visible = new Set();
	for (const row of value.data) {
		requireValid(isRecord(row) && isText(row.model) && row.id === row.model, "Malformed ordinary model/list identity");
		requireValid(!visible.has(row.model), "Duplicate ordinary model/list slug");
		const match = catalog.get(row.model);
		requireValid(match?.row.visibility === "list", "Ordinary model/list visibility mismatch");
		requireValid(
			(row.multiAgentVersion ?? null) === (match.row.multi_agent_version ?? null),
			"Ordinary model/list mode mismatch",
		);
		const observedEfforts = efforts(row.supportedReasoningEfforts, "reasoningEffort");
		requireValid(
			observedEfforts.size === match.efforts.size && [...observedEfforts].every((effort) => match.efforts.has(effort)),
			"Ordinary model/list reasoning efforts mismatch",
		);
		visible.add(row.model);
	}
	for (const [slug, { row }] of catalog) {
		requireValid(row.visibility !== "list" || visible.has(slug), "Ordinary model/list is missing a visible model");
	}
}

/**
 * Prepare a catalog for an isolated OpenAI stdio qualification. The caller
 * supplies complete observations from the same launch context and already
 * frozen routes. A null effort preserves a previously qualified provider default.
 */
export function selectCodexLoopCatalog({ catalogJson, modelListJson, provider, frozenRoutes }) {
	requireValid(provider === "openai" && isRows(frozenRoutes), "Invalid frozen OpenAI routes");
	const { value, modelSelectors } = readJson(catalogJson, MAX_CATALOG_BYTES, "typed catalog");
	const catalog = readCatalog(value);
	const ordinary = readJson(modelListJson, MAX_LIST_BYTES, "ordinary model/list");
	matchVisibleModels(ordinary.value, catalog);
	for (const slug of selectedModels) {
		const row = catalog.get(slug)?.row;
		requireValid(row?.visibility === "list" && row.multi_agent_version === "v2", "Missing visible V2 selector route");
	}
	for (const route of frozenRoutes) {
		requireValid(
			isRecord(route) && selectedModels.has(route.model) &&
				(route.effort === null || catalog.get(route.model).efforts.has(route.effort)),
			"Frozen route or effort unavailable in corroborated catalog",
		);
	}

	let output = "";
	let offset = 0;
	for (const [index, row] of value.models.entries()) {
		if (!selectedModels.has(row.slug)) continue;
		const { start, end } = modelSelectors[index];
		requireValid(Number.isInteger(start) && start >= offset, "Missing original selector token");
		output += catalogJson.slice(offset, start) + '"v1"';
		offset = end;
	}
	return output + catalogJson.slice(offset);
}
