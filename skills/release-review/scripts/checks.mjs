import { isDeepStrictEqual } from "node:util";
import {
	arr,
	bool,
	boundReview,
	choice,
	hash as hashSchema,
	nullable,
	obj,
	sha,
	str,
	validate,
} from "../../../scripts/implementation-loop-contracts.mjs";
import { fail, requireThat as need } from "./io.mjs";

export function structure(value, schema, field, code = "schema") {
	try {
		validate(value, schema, field);
	} catch {
		fail(code, field, "Missing, unknown, invalid or mismatched fields.");
	}
}
export const same = (a, b, field, code = "binding") =>
	need(isDeepStrictEqual(a, b), code, field, "Frozen binding differs.");
export function unique(values, field, code = "binding") {
	need(new Set(values).size === values.length, code, field, "Duplicate semantic identity.");
}
export function equalSet(a, b, field) {
	unique(a, field);
	unique(b, field);
	same([...a].sort(), [...b].sort(), field);
}
export function bounds(value, field = "packet") {
	if (!value || typeof value !== "object") return;
	if (Array.isArray(value)) {
		need(
			value.length <= (field === "binding.artifacts" ? 256 : 64),
			"limit",
			field,
			"Array count limit exceeded.",
		);
		for (const item of value) bounds(item, `${field}[]`);
	} else for (const [key, child] of Object.entries(value)) bounds(child, `${field}.${key}`);
}
export function routes(binding, packet) {
	const { root, coordinator } = binding.ownership;
	const participants = [
		root,
		coordinator,
		binding.judge.worker,
		...binding.authors,
		...binding.evaluators,
		...binding.reviewers.map((r) => r.worker),
		...packet.specialists.map((s) => s.worker),
	];
	unique(participants, "ownership.workers");
	need(
		binding.judge.route.tier === "primary-medium",
		"binding",
		"judge.route",
		"Judge tier must be primary-medium.",
	);
	for (const { route } of [binding.judge, ...binding.reviewers]) {
		const effort =
			route.executor === "opencode" || route.tier === "primary-high" ? "high" : "medium";
		const model =
			route.executor === "codex"
				? "gpt-6.1-sol"
				: "synthetic/hf:deepseek-ai/DeepSeek-V4.1-Flash-1017#high";
		if (route === binding.judge.route) same(route.model, model, "judge.route.model");
		same(route.desiredEffort, effort, "route.desiredEffort");
		same(route.configuredEffort, effort, "route.configuredEffort");
		need(
			route.observedEffort === null || route.observedEffort === effort,
			"binding",
			"route.observedEffort",
			"Known effort contradicts frozen route.",
		);
	}
}

export function reviews(binding, packet, json) {
	equalSet(
		packet.reviews.map((r) => r.id),
		binding.reviewers.map((r) => r.id),
		"reviews.ids",
	);
	equalSet(
		packet.reviews.map((r) => r.role),
		binding.requiredReviews,
		"reviews.roles",
	);
	equalSet(
		packet.specialists.map((s) => s.role),
		binding.requiredSpecialists,
		"specialists.roles",
	);
	const findings = new Map();
	for (const report of packet.reviews) {
		const slot = binding.reviewers.find((s) => s.id === report.id);
		same(report.role, slot.role, "review.role");
		same(report.worker, slot.worker, "review.worker");
		const expected = boundReview(slot, binding.source.head);
		same(json(report.schema), expected, "review.schema", "schema");
		const original = json(report.report);
		structure(original, expected, "review.original", "binding");
		unique(
			original.findings.map((f) => f.id),
			"review.findings",
		);
		need(
			(original.status === "findings") === original.findings.length > 0,
			"evidence",
			"review.status",
			"Review status contradicts findings.",
		);
		need(
			(original.status === "blocked") === (original.blockedReason !== null),
			"evidence",
			"review.blockedReason",
			"Blocked review requires its original reason.",
		);
		for (const finding of original.findings) findings.set(`${report.id}/${finding.id}`, finding);
	}
	const dispositions = packet.dispositions.map((d) => `${d.reviewId}/${d.findingId}`);
	equalSet(dispositions, [...findings.keys()], "dispositions");
	for (const d of packet.dispositions) {
		need(
			d.status !== "resolved" || d.evidence.length > 0,
			"evidence",
			"dispositions.evidence",
			"Resolved finding lacks proving evidence.",
		);
	}
	// Disposition sufficiency and unresolved blockers are semantic judgment.
}

export function receipts(binding, packet) {
	equalSet(
		packet.receipts.map((r) => r.id),
		binding.requiredReceipts,
		"receipts.ids",
	);
	for (const r of packet.receipts) {
		if (r.result === "pass") {
			need(
				r.tests > 0 && r.suites > 0 && r.reason === null,
				"evidence",
				"receipt.totals",
				"Passing execution needs positive authoritative totals.",
			);
		} else
			need(
				typeof r.reason === "string" &&
					r.reason.trim().length > 0 &&
					r.tests === 0 &&
					r.suites === 0,
				"evidence",
				"receipt.reason",
				"Not-applicable needs a scope reason and zero execution claim.",
			);
		need(
			r.head === packet.source.head || r.reuse !== null,
			"evidence",
			"receipt.reuse",
			"Prior-source execution lacks dependency proof.",
		);
	}
}

const artifact = obj({ path: str(1024), sha256: hashSchema });
const inventorySchema = obj({
	head: sha,
	event: { const: "pull_request" },
	mode: choice(["active", "paused"]),
	workflowPaths: arr(str(1024), 1),
	jobs: arr(obj({ name: str(), enabled: bool, skipProof: nullable(artifact) })),
	derivation: artifact,
});
export function ci(packet, json, reference) {
	const digest = packet.ci;
	same(digest.head, packet.source.head, "ci.head");
	const inventory = json(digest.expectedJobsSource);
	bounds(inventory, "inventory");
	structure(inventory, inventorySchema, "ci.inventory", "evidence");
	same(inventory.head, packet.source.head, "ci.inventory.head");
	same(inventory.event, digest.event, "ci.inventory.event");
	same(inventory.mode, digest.mode, "ci.inventory.mode");
	reference(inventory.derivation);
	unique(inventory.workflowPaths, "ci.workflowPaths");
	unique(
		inventory.jobs.map((j) => j.name),
		"ci.inventory.jobs",
	);
	const enabled = inventory.jobs.filter((j) => j.enabled);
	unique(
		digest.jobs.map((j) => j.name),
		"ci.jobs",
		"evidence",
	);
	same(
		enabled.map((j) => j.name).sort(),
		digest.jobs.map((j) => j.name).sort(),
		"ci.jobs",
		"evidence",
	);
	const prefix = digest.mode === "paused" ? ".github/workflows-disabled/" : ".github/workflows/";
	need(
		inventory.workflowPaths.every(
			(p) =>
				p.startsWith(prefix) &&
				!p.split("/").some((s) => !s || s === "." || s === ".." || s.includes("\\")),
		),
		"evidence",
		"ci.workflowPaths",
		"Mixed or invalid workflow locations.",
	);
	for (const job of digest.jobs) {
		const expected = enabled.find((j) => j.name === job.name);
		need(
			job.conclusion === "success" || (job.conclusion === "skipped" && expected.skipProof !== null),
			"evidence",
			"ci.conclusion",
			"Required job lacks terminal success or bound skip proof.",
		);
	}
	for (const job of inventory.jobs) if (job.skipProof !== null) reference(job.skipProof);
	unique(digest.localReceiptIds, "ci.localReceiptIds");
	for (const id of digest.localReceiptIds)
		need(
			packet.receipts.some((r) => r.id === id && r.result === "pass"),
			"evidence",
			"ci.localReceiptIds",
			"Local CI proof is not a passing execution receipt.",
		);
	if (digest.mode === "paused")
		need(
			enabled.length === 0 && digest.jobs.length === 0 && digest.localReceiptIds.length > 0,
			"evidence",
			"ci.paused",
			"Paused Actions need dormant definitions and authoritative local checks.",
		);
}

const ledgerSchema = obj({
	request: str(),
	root: str(),
	coordinator: str(),
	events: arr(
		obj({
			id: str(),
			kind: choice(["wave", "ruling"]),
			head: sha,
			outcome: choice(["completed", "accept", "do-not-merge"]),
			evidence: artifact,
		}),
	),
});
export function ledger(binding, packet, json, reference) {
	same(packet.ledger, binding.ledger, "ledger.summary", "ledger");
	const original = json(packet.ledger.report);
	structure(original, ledgerSchema, "ledger.original", "ledger");
	same(original.request, binding.request, "ledger.request", "ledger");
	same(original.root, binding.ownership.root, "ledger.root", "ledger");
	same(original.coordinator, binding.ownership.coordinator, "ledger.coordinator", "ledger");
	unique(
		original.events.map((e) => e.id),
		"ledger.events",
		"ledger",
	);
	let waves = 0;
	let rulings = 0;
	for (const event of original.events) {
		reference(event.evidence);
		if (event.kind === "wave") {
			need(
				event.outcome === "completed",
				"ledger",
				"ledger.wave",
				"Only completed remediation waves count.",
			);
			waves++;
		} else {
			need(
				event.outcome !== "completed",
				"ledger",
				"ledger.ruling",
				"Ruling must retain its original outcome.",
			);
			rulings++;
		}
	}
	need(
		waves <= 10 && rulings <= 3 && original.events.length <= 13,
		"ledger",
		"ledger.bounds",
		"Completed budgets exhausted.",
	);
	same(waves, packet.ledger.remediationWaves, "ledger.waves", "ledger");
	same(rulings, packet.ledger.rulings, "ledger.rulings", "ledger");
	const last = original.events.at(-1);
	if (last?.outcome === "accept")
		same(last.head, binding.source.head, "ledger.accept.head", "ledger");
	if (rulings === 3)
		need(
			last?.outcome === "accept" && last.head === binding.source.head,
			"ledger",
			"ledger.rulings",
			"No fourth judgment after three completed rulings.",
		);
	// Snapshot append-only provenance and remaining obligations require originals.
}
