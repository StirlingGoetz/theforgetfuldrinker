// Generated schemas and runtime validation share this contract. No dependencies.
export const str = (maxLength = 500) => ({
	type: "string",
	minLength: 1,
	maxLength,
	pattern: "^[^\\u0000\\r\\n]+$",
});
export const id = { ...str(96), pattern: "^[a-z0-9][a-z0-9._-]*$" };
export const sha = { ...str(40), pattern: "^[a-f0-9]{40}$" };
export const hash = { ...str(64), pattern: "^[a-f0-9]{64}$" };
export const story = { ...str(32), pattern: "^[1-9][0-9]*\\.[1-9][0-9]*$" };
export const num = { type: "integer", minimum: 0 };
export const bool = { type: "boolean" };
export const nullable = (value) => ({ anyOf: [value, { type: "null" }] });
export const arr = (items, minItems = 0) => ({
	type: "array",
	items,
	minItems,
	maxItems: 500,
	uniqueItems: true,
});
export const obj = (properties) => ({
	type: "object",
	properties,
	required: Object.keys(properties),
	additionalProperties: false,
});
export const choice = (values) => ({ enum: values });
const binding = { owner: str(), revision: num };
const artifact = obj({ path: str(1024), sha256: hash });
export const phases = [
	"readiness",
	"strategy",
	"brief",
	"atdd",
	"implementation",
	"automation",
	"review",
	"remediation",
	"revalidation",
	"sync",
	"validation",
	"ruling",
	"merge",
	"postmerge",
	"bookkeeping",
	"complete",
];
const route = obj({ name: id, model: str(), effort: nullable(str(32)) });
const stopped = obj({
	executor: choice(["codex", "opencode"]),
	observer: str(),
	sessions: arr(
		obj({ id: str(), status: choice(["completed", "stopped", "failed", "cancelled"]) }),
		1,
	),
	evidence: artifact,
});
const counters = obj({ remediationWaves: num, rulings: num, formatRetries: arr(str()) });
const impact = obj({ paths: arr(str(1024), 1), contracts: arr(artifact), environment: hash });
const finding = obj({
	id: id,
	invariant: str(),
	severity: choice(["HIGH", "MEDIUM", "LOW"]),
	origin: choice(["story-introduced", "pre-existing", "undetermined"]),
	blocking: bool,
	reachability: str(1500),
	affectedPaths: arr(str(1024), 1),
	rootCause: str(1500),
	siblingCases: arr(str()),
	provingCheck: str(1500),
	citations: arr(obj({ path: str(1024), line: { type: "integer", minimum: 1 } }), 1),
});
export const review = obj({
	id: id,
	head: sha,
	worker: str(),
	status: choice(["clean", "findings", "blocked"]),
	findings: arr(finding),
	artifacts: arr(str(1024)),
	blockedReason: nullable(str(1500)),
});
export const schemas = {
	init: obj({
		owner: str(),
		executor: choice(["codex", "opencode"]),
		target: obj({ kind: choice(["story", "epic"]), id: str(32) }),
		stories: arr(story, 1),
		selectionSha: sha,
	}),
	scope: obj({ ...binding, selectionSha: sha, stories: arr(story, 1), reason: str(1500) }),
	decompose: obj({
		...binding,
		replacements: arr(story, 1),
		planningHead: sha,
		landed: sha,
		main: sha,
		acceptanceMap: artifact,
	}),
	"record-done": obj({
		...binding,
		story: story,
		pr: { type: "integer", minimum: 1 },
		landed: sha,
		main: sha,
		doneRecord: artifact,
	}),
	claim: obj({
		...binding,
		story: story,
		worker: str(),
		head: sha,
		base: sha,
		branch: str(),
		worktree: str(1024),
		routes: arr(route, 1),
		dependencies: arr(obj({ story: story, doneRecord: artifact })),
		resume: nullable(obj({ source: artifact, counters: counters })),
	}),
	checkpoint: obj({ ...binding, head: sha, phase: choice(phases), note: str(1500) }),
	synchronize: obj({ ...binding, head: sha, base: sha }),
	context: obj({
		...binding,
		artifacts: arr(artifact),
		sameCauseFailures: arr(obj({ cause: str(), count: num })),
		telemetry: arr(
			obj({
				worker: str(),
				route: id,
				requestedModel: str(),
				resolvedModel: str(),
				effort: nullable(str(32)),
				inputTokens: nullable(num),
				cachedInputTokens: nullable(num),
				outputTokens: nullable(num),
				turns: nullable(num),
				wallMs: num,
				outcome: str(),
			}),
		),
	}),
	"worker-start": obj({ ...binding, worker: str(), phase: choice(phases), route: id }),
	"worker-stop": obj({
		...binding,
		worker: str(),
		status: choice(["completed", "stopped", "failed", "cancelled"]),
		evidence: artifact,
	}),
	readiness: obj({
		...binding,
		scopeApproved: bool,
		concurrency: bool,
		acceptanceMap: artifact,
		transitionTable: nullable(artifact),
	}),
	replace: obj({ ...binding, newOwner: str(), newWorker: nullable(str()), stopped: stopped }),
	"review-open": obj({ ...binding, wave: id, reviewers: arr(obj({ id: id, worker: str() }), 1) }),
	"review-open-serial": obj({ ...binding, wave: id, reviewers: arr(obj({ id: id }), 5) }),
	"review-bind": obj({ ...binding, id: id, worker: str() }),
	"review-format-retry": obj({
		...binding,
		id: id,
		newWorker: str(),
		reason: choice(["json", "schema"]),
	}),
	"review-resume": obj({ ...binding, id: id, newWorker: str(), stopped: stopped }),
	"review-supersede": obj({
		...binding,
		head: sha,
		wave: id,
		reviewers: arr(obj({ id: id, worker: nullable(str()) }), 1),
		reason: str(1500),
		evidence: artifact,
		stopped: nullable(stopped),
	}),
	"review-submit": obj({ ...binding, packet: review }),
	aggregate: obj({ ...binding }),
	receipt: obj({
		...binding,
		id: id,
		phase: choice(phases),
		head: sha,
		command: str(2000),
		impact: impact,
		tests: num,
		suites: num,
		result: choice(["pass", "not-applicable"]),
		reason: nullable(str(1500)),
		evidence: artifact,
	}),
	reuse: obj({ ...binding, id: id, head: sha, environment: hash }),
	ruling: obj({
		...binding,
		verdict: choice(["accept", "do-not-merge"]),
		head: sha,
		packet: artifact,
	}),
	"complete-story": obj({
		...binding,
		pr: { type: "integer", minimum: 1 },
		candidate: sha,
		landed: sha,
		main: sha,
		doneRecord: artifact,
		postmergeReceipt: id,
		bookkeeping: sha,
		cleanup: choice(["complete", "safely-deferred"]),
		cleanupReason: nullable(str(1500)),
	}),
	finish: obj({ ...binding, main: sha, retrospective: nullable(artifact) }),
	status: obj({}),
	summary: obj({}),
};
export function validate(value, schema, label = "packet") {
	const fail = (message) => {
		throw new Error(`${label}: ${message}`);
	};
	if (schema.anyOf) {
		if (
			!schema.anyOf.some((s) => {
				try {
					validate(value, s, label);
					return true;
				} catch {
					return false;
				}
			})
		)
			fail("unsupported value");
		return;
	}
	if (schema.enum && !schema.enum.includes(value)) fail("unsupported value");
	if (schema.const !== undefined && schema.const !== value) fail("binding mismatch");
	if (schema.type === "object") {
		if (!value || typeof value !== "object" || Array.isArray(value)) fail("object required");
		if (
			schema.required.some((k) => !Object.hasOwn(value, k)) ||
			Object.keys(value).some((k) => !Object.hasOwn(schema.properties, k))
		)
			fail("missing or unknown fields");
		for (const [k, s] of Object.entries(schema.properties)) validate(value[k], s, `${label}.${k}`);
	} else if (schema.type === "array") {
		if (!Array.isArray(value) || value.length < schema.minItems || value.length > schema.maxItems)
			fail("invalid array");
		if (schema.uniqueItems && new Set(value.map((v) => JSON.stringify(v))).size !== value.length)
			fail("duplicate entries");
		value.forEach((v, i) => {
			validate(v, schema.items, `${label}[${i}]`);
		});
	} else if (schema.type === "string") {
		if (
			typeof value !== "string" ||
			value.length < schema.minLength ||
			value.length > schema.maxLength ||
			(schema.pattern && !new RegExp(schema.pattern).test(value))
		)
			fail("invalid string");
	} else if (schema.type === "integer") {
		if (!Number.isSafeInteger(value) || value < schema.minimum) fail("invalid integer");
	} else if (schema.type === "boolean" && typeof value !== "boolean") fail("boolean required");
	else if (schema.type === "null" && value !== null) fail("null required");
}
export function boundReview(slot, head) {
	if (typeof slot.worker !== "string" || !slot.worker.length)
		throw new Error("review slot has no actual worker binding");
	const result = structuredClone(review);
	result.properties.id = { const: slot.id };
	result.properties.head = { const: head };
	result.properties.worker = { const: slot.worker };
	return { $schema: "https://json-schema.org/draft/2020-12/schema", ...result };
}
