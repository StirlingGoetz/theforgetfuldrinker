// TD03-06/10: deterministic validity only; real semantic evaluations remain separate.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { validatePacket, validateRuling } from "../../skills/release-review/scripts/packet.mjs";
import { prepareCases } from "../../skills/release-review/scripts/prepare-eval-cases.mjs";
import { boundReview, validate } from "../implementation-loop-contracts.mjs";
import {
	hash,
	json,
	packetFixture,
	schemas,
} from "./implementation-loop-release-review-fixtures.mjs";

function valid(f) {
	const result = f.invoke();
	assert.equal(result.status, 0, `expected input-valid exit 0; ${result.stderr}`);
	assert.equal(result.stderr, "");
	assert.deepEqual(JSON.parse(result.stdout), {
		status: "input-valid",
		request: f.binding.request,
		head: f.binding.source.head,
		packetSha256: f.binding.packet.sha256,
		bindingSha256: hash(fs.readFileSync(f.absolute("binding.json"))),
	});
	assert.equal(result.stdout, `${JSON.stringify(JSON.parse(result.stdout))}\n`);
	assert.doesNotMatch(result.stdout, /"(?:accept|verdict)"/);
}
function invalid(f, code, options) {
	const result = f.invoke(options);
	assert.equal(result.status, 2, `expected input-invalid/${code} exit 2; ${result.stderr}`);
	const diagnostic = JSON.parse(result.stdout);
	assert.deepEqual(Object.keys(diagnostic).sort(), ["code", "message", "path", "status"]);
	assert.equal(diagnostic.status, "input-invalid");
	assert.equal(diagnostic.code, code);
	assert.equal(typeof diagnostic.path, "string");
	assert.ok(
		typeof diagnostic.message === "string" &&
			diagnostic.message.length > 0 &&
			diagnostic.message.length <= 500,
	);
	assert.equal(result.stdout, `${JSON.stringify(diagnostic)}\n`);
	assert.doesNotMatch(result.stdout, /input-valid|"accept"/);
	assert.equal(
		result.stdout.includes(f.directory),
		false,
		"diagnostics must not expose private absolute paths",
	);
}
function arm(name, code, mutate) {
	test(name, (t) => {
		const f = packetFixture(t);
		mutate(f);
		f.freeze();
		invalid(f, code);
	});
}

test("TD03 structural oracle: nonempty synthetic packet and generated originals satisfy frozen schemas", (t) => {
	const f = packetFixture(t);
	f.structuralOracle();
	assert.ok(
		f.packet.acceptance.length && f.packet.reviews.length === 4 && f.packet.receipts[0].tests > 0,
	);
	assert.ok(
		f.binding.artifacts.every(
			(a) => fs.statSync(f.absolute(a.path)).size <= (a.path.endsWith(".json") ? 131072 : 262144),
		),
	);
	assert.ok(
		f.binding.artifacts.reduce((sum, a) => sum + fs.statSync(f.absolute(a.path)).size, 0) < 8388608,
	);
	assert.equal(f.binding.judge.route.observedEffort, null);
});
for (const executor of ["codex", "opencode"]) {
	test(`TD03 valid exact packet: ${executor} preserves executor-specific primary-medium binding`, (t) => {
		const f = packetFixture(t, { executor });
		assert.equal(f.binding.judge.route.configuredEffort, executor === "codex" ? "medium" : "high");
		f.structuralOracle();
		valid(f);
	});
}
for (const section of schemas.packet.required) {
	arm(`TD03 omitted required section ${section}`, "schema", (f) => {
		delete f.packet[section];
	});
}
arm("TD03 unknown packet field", "schema", (f) => {
	f.packet.approved = true;
});
arm("TD03 wrong counter type", "schema", (f) => {
	f.packet.receipts[0].tests = "1";
});
arm("TD03 unsafe integer", "schema", (f) => {
	f.packet.receipts[0].tests = 9007199254740992;
});
arm("TD03 duplicate semantic AC id with different evidence", "binding", (f) => {
	f.packet.acceptance.push({ id: "M-AC1", evidence: [f.packet.trace.report] });
});
arm("TD03 duplicate receipt id with different totals", "binding", (f) => {
	f.packet.receipts.push({ ...f.packet.receipts[0], tests: 2 });
});
for (const [name, bytes] of [
	["malformed", Buffer.from("{broken")],
	["duplicate-object-key", Buffer.from('{"version":1,"version":1}')],
	["invalid-utf8", Buffer.from([0x7b, 0x22, 0x78, 0x22, 0x3a, 0x22, 0xff, 0x22, 0x7d])],
]) {
	test(`TD03 ${name} is a JSON rejection, never a missing-validator pass`, (t) => {
		const f = packetFixture(t);
		f.binding.packet = f.put("packet.json", bytes);
		f.binding.artifacts = [...f.artifacts.values()];
		fs.writeFileSync(f.absolute("binding.json"), json(f.binding));
		invalid(f, "json");
	});
}
// Original JSON is opaque semantically, but must retain strict syntax checks.
for (const [name, bytes, code] of [
	["distinct keys in sibling objects", Buffer.from('{"a":{"key":1},"b":{"key":2}}'), null],
	["nested duplicate key", Buffer.from('{"a":{"key":1,"key":2}}'), "json"],
	["escaped duplicate decoded key", Buffer.from('{"key":1,"\\u006bey":2}'), "json"],
	["invalid UTF-8 original", Buffer.from([0x22, 0xff, 0x22]), "json"],
]) {
	test(`TD03 original JSON ${name}`, (t) => {
		const f = packetFixture(t);
		f.packet.trace.report = f.put("trace.json", bytes);
		f.freeze();
		if (code === null) valid(f);
		else invalid(f, code);
	});
}
for (const depth of [64, 65]) {
	test(`TD03 original JSON nesting boundary ${depth}`, (t) => {
		const f = packetFixture(t);
		f.packet.trace.report = f.put("trace.json", `${"[".repeat(depth)}0${"]".repeat(depth)}`);
		f.freeze();
		if (depth === 64) valid(f);
		else invalid(f, "limit");
	});
}
for (const field of ["request", "base", "head", "tree", "diffSha256"]) {
	arm(`TD04 packet ${field} differs from independently frozen binding`, "binding", (f) => {
		if (field === "request") f.packet.request = "other-request";
		else f.packet.source[field] = field === "diffSha256" ? "d".repeat(64) : "d".repeat(40);
	});
}
arm("TD04 diff artifact hash differs from source digest", "binding", (f) => {
	f.packet.source.diffSha256 = f.binding.source.diffSha256 = "d".repeat(64);
});
arm("TD04 contract list differs from binding", "binding", (f) => {
	f.packet.contracts = f.packet.contracts.slice(1);
});
arm("TD04 required AC set mismatch", "binding", (f) => {
	f.binding.requiredACs.push("M-AC2");
});
arm("TD04 required receipt set mismatch", "binding", (f) => {
	f.binding.requiredReceipts.push("missing-receipt");
});
arm("TD04 required role missing despite clean aggregate", "binding", (f) => {
	f.packet.reviews.pop();
});
arm("TD04 review role cannot differ from registered slot", "binding", (f) => {
	f.packet.reviews[0].role = "foreign-role";
});
arm("TD04 author and evaluator cannot share worker identity", "binding", (f) => {
	f.binding.evaluators[0] = f.binding.authors[0];
});
arm(
	"TD04 activated specialist requires original verdict and independent worker",
	"binding",
	(f) => {
		f.binding.requiredSpecialists.push("security");
	},
);
for (const field of ["id", "head", "worker"]) {
	arm(`TD04 original review ${field} differs from generated registered slot`, "binding", (f) => {
		const original = f.readJSON(f.packet.reviews[0].report);
		original[field] = field === "head" ? "d".repeat(40) : "foreign-slot";
		f.packet.reviews[0].report = f.putJSON("reviews/code.json", original);
	});
}
arm("TD04 permissive original-review schema cannot replace boundReview", "schema", (f) => {
	f.packet.reviews[0].schema = f.putJSON("reviews/code.schema.json", { type: "object" });
});
arm("TD03 substituted packet schema fails even when honestly rehashed", "schema", (f) => {
	f.binding.schemas.packet = f.putJSON("schemas/packet.schema.json", {
		...schemas.packet,
		$ref: "https://invalid.example/schema",
	});
});
for (const name of ["binding", "ruling"]) {
	arm(`TD03 substituted ${name} schema snapshot`, "schema", (f) => {
		f.binding.schemas[name] = f.putJSON(`schemas/${name}.schema.json`, {
			...schemas[name],
			description: "substituted",
		});
	});
}
test("TD04 trusted dispatcher binding digest cannot be self-replaced", (t) => {
	const f = packetFixture(t);
	invalid(f, "hash", { bindingHash: "0".repeat(64) });
});
test("TD04 tampered original bytes fail their frozen allowlist hash", (t) => {
	const f = packetFixture(t);
	fs.appendFileSync(f.absolute(f.packet.trace.report.path), "tampered\n");
	invalid(f, "hash");
});
test("TD04 absent allowlisted original fails closed", (t) => {
	const f = packetFixture(t);
	fs.unlinkSync(f.absolute(f.packet.reviews[0].report.path));
	invalid(f, "path");
});
test("TD04 unallowlisted referenced original fails closed", (t) => {
	const f = packetFixture(t);
	f.binding.artifacts = f.binding.artifacts.filter((a) => a.path !== f.packet.trace.report.path);
	fs.writeFileSync(f.absolute("binding.json"), json(f.binding));
	invalid(f, "path");
});
for (const artifactPath of ["../outside", "/absolute", "a\\b", "a//b", "./x", "a/../x"]) {
	arm(`TD04 unsafe artifact path ${artifactPath}`, "path", (f) => {
		f.artifacts.set(artifactPath, { path: artifactPath, sha256: "0".repeat(64) });
	});
}
test("TD04 symlink escape never follows external evidence", (t) => {
	const f = packetFixture(t);
	const original = f.absolute(f.packet.trace.report.path);
	const outside = path.join(f.directory, "outside.json");
	fs.renameSync(original, outside);
	fs.symlinkSync(outside, original);
	invalid(f, "path");
});
for (const location of ["inside", "outside"]) {
	test(`TD04 ${location}-root symlink in an artifact parent directory is rejected`, (t) => {
		const f = packetFixture(t);
		const original = f.put("linked-parent/original.txt", "synthetic original\n");
		f.packet.trace.report = original;
		f.freeze();
		const directory = f.absolute("linked-parent");
		const moved =
			location === "inside" ? f.absolute("moved-parent") : path.join(f.directory, "moved-parent");
		fs.renameSync(directory, moved);
		fs.symlinkSync(moved, directory, "dir");
		invalid(f, "path");
	});
}
test("TD04 duplicate allowlist paths with conflicting hashes", (t) => {
	const f = packetFixture(t);
	f.binding.artifacts.push({ ...f.binding.artifacts[0], sha256: "0".repeat(64) });
	fs.writeFileSync(f.absolute("binding.json"), json(f.binding));
	invalid(f, "path");
});
for (const identity of ["author", "evaluator", "root", "coordinator"]) {
	arm(`TD10 judge cannot reuse ${identity} identity`, "binding", (f) => {
		f.binding.judge.worker =
			identity === "author"
				? f.binding.authors[0]
				: identity === "evaluator"
					? f.binding.evaluators[0]
					: f.binding.ownership[identity];
	});
}
arm("TD10 independent required reviews cannot share worker", "binding", (f) => {
	f.binding.reviewers[1].worker = f.binding.reviewers[0].worker;
	f.packet.reviews[1].worker = f.binding.reviewers[0].worker;
});
arm("TD04 Codex judge cannot silently change configured effort", "binding", (f) => {
	f.binding.judge.route.configuredEffort = "high";
});
for (const totals of [
	{ tests: 0, suites: 1 },
	{ tests: 1, suites: 0 },
]) {
	arm(`TD05 zero work ${JSON.stringify(totals)}`, "evidence", (f) => {
		Object.assign(f.packet.receipts[0], totals);
	});
}
arm("TD05 stale receipt without dependency proof", "evidence", (f) => {
	f.packet.receipts[0].head = "d".repeat(40);
});
arm("TD05 not-applicable without explicit scope reason", "evidence", (f) => {
	Object.assign(f.packet.receipts[0], {
		result: "not-applicable",
		tests: 0,
		suites: 0,
		reason: null,
	});
});
arm("TD05 resolved disposition requires actual proving evidence", "evidence", (f) => {
	const original = f.originals[0];
	original.status = "findings";
	original.findings = [
		{
			id: "fixed-one",
			invariant: "M-AC3",
			severity: "MEDIUM",
			origin: "story-introduced",
			blocking: true,
			reachability: "Synthetic missing evidence",
			affectedPaths: ["synthetic"],
			rootCause: "Missing proof",
			siblingCases: [],
			provingCheck: "Synthetic proving check",
			citations: [{ path: "synthetic", line: 1 }],
		},
	];
	f.packet.reviews[0].report = f.putJSON("reviews/code.json", original);
	f.packet.dispositions = [
		{
			reviewId: original.id,
			findingId: "fixed-one",
			status: "resolved",
			reason: "Unsupported clean summary",
			evidence: [],
		},
	];
});
arm("TD05 orphan disposition cannot replace original finding", "binding", (f) => {
	f.packet.dispositions.push({
		reviewId: f.packet.reviews[0].id,
		findingId: "nonexistent",
		status: "advisory",
		reason: "Synthetic orphan",
		evidence: [],
	});
});
test("TD05 receipt commands remain inert on successful structural validation", (t) => {
	const f = packetFixture(t);
	f.packet.receipts[0].command = `touch '${path.join(f.directory, "MUST-NOT-EXIST")}'`;
	f.freeze();
	valid(f);
	assert.equal(fs.existsSync(path.join(f.directory, "MUST-NOT-EXIST")), false);
});

function active(f) {
	f.inventoryData.mode = f.packet.ci.mode = "active";
	f.inventoryData.workflowPaths = [".github/workflows/ci.yml"];
	f.inventoryData.jobs = [{ name: "local-check", enabled: true, skipProof: null }];
	f.packet.ci.jobs = [
		{ name: "local-check", conclusion: "success", evidence: f.packet.receipts[0].report },
	];
	f.packet.ci.expectedJobsSource = f.putJSON("ci-inventory.json", f.inventoryData);
}
test("TD06 complete active inventory with terminal success is input-valid only", (t) => {
	const f = packetFixture(t);
	active(f);
	f.freeze();
	valid(f);
});
for (const conclusion of ["pending", "failure", "cancelled", "unknown", "skipped"]) {
	arm(
		`TD06 enabled active job ${conclusion} blocks validity without supported skip proof`,
		"evidence",
		(f) => {
			active(f);
			f.packet.ci.jobs[0].conclusion = conclusion;
		},
	);
}
arm("TD06 missing active job despite expected enabled inventory", "evidence", (f) => {
	active(f);
	f.packet.ci.jobs = [];
});
arm("TD06 candidate CI head mismatch", "binding", (f) => {
	f.packet.ci.head = "d".repeat(40);
});
arm("TD06 non-PR CI event", "schema", (f) => {
	f.packet.ci.event = "push";
});
arm("TD06 paused Actions requires authoritative local receipt ids", "evidence", (f) => {
	f.packet.ci.localReceiptIds = [];
});
arm("TD06 mixed active and dormant workflow inventory", "evidence", (f) => {
	f.inventoryData.workflowPaths.push(".github/workflows/ci.yml");
	f.packet.ci.expectedJobsSource = f.putJSON("ci-inventory.json", f.inventoryData);
});

function events(f, waves, rulings, outcome = "do-not-merge") {
	f.ledgerData.events = [
		...Array.from({ length: waves }, (_, i) => ({
			id: `wave-${i + 1}`,
			kind: "wave",
			head: f.packet.source.head,
			outcome: "completed",
			evidence: f.packet.receipts[0].report,
		})),
		...Array.from({ length: rulings }, (_, i) => ({
			id: `ruling-${i + 1}`,
			kind: "ruling",
			head: f.packet.source.head,
			outcome: i === rulings - 1 ? outcome : "do-not-merge",
			evidence: f.packet.trace.report,
		})),
	];
	const report = f.putJSON("ledger.json", f.ledgerData);
	for (const ledger of [f.packet.ledger, f.binding.ledger])
		Object.assign(ledger, { report, remediationWaves: waves, rulings });
}
arm("TD10 wave eleven exceeds completed remediation bound", "ledger", (f) => {
	events(f, 11, 0);
});
arm("TD10 ruling four exceeds completed ruling bound", "ledger", (f) => {
	events(f, 0, 4);
});
arm("TD10 replayed ledger event id cannot increment summary", "ledger", (f) => {
	events(f, 2, 0);
	f.ledgerData.events[1].id = f.ledgerData.events[0].id;
	const report = f.putJSON("ledger.json", f.ledgerData);
	f.packet.ledger.report = f.binding.ledger.report = report;
});
arm("TD10 summary counts must match actual completed events", "ledger", (f) => {
	f.packet.ledger.remediationWaves = 1;
});
arm("TD10 append-only snapshot ownership cannot drift", "ledger", (f) => {
	f.ledgerData.coordinator = "foreign-coordinator";
	const report = f.putJSON("ledger.json", f.ledgerData);
	f.packet.ledger.report = f.binding.ledger.report = report;
});
arm("TD10 final accept on an earlier source cannot validate current candidate", "ledger", (f) => {
	events(f, 0, 1, "accept");
	f.ledgerData.events[0].head = "d".repeat(40);
	const report = f.putJSON("ledger.json", f.ledgerData);
	f.packet.ledger.report = f.binding.ledger.report = report;
});
test("TD10 third accept fits ledger bound without becoming a new release approval", (t) => {
	const f = packetFixture(t);
	events(f, 10, 3, "accept");
	f.freeze();
	valid(f);
});

test("TD07 unresolved blocking original remains visible and is not a semantic accept oracle", (t) => {
	const f = packetFixture(t);
	const original = f.originals[0];
	original.status = "findings";
	original.findings = [
		{
			id: "blocking-one",
			invariant: "M-AC3",
			severity: "HIGH",
			origin: "story-introduced",
			blocking: true,
			reachability: "Synthetic incomplete evidence reaches judgment",
			affectedPaths: ["synthetic"],
			rootCause: "Missing proof",
			siblingCases: [],
			provingCheck: "Fresh semantic refusal case RR-blocking",
			citations: [{ path: "synthetic", line: 1 }],
		},
	];
	f.packet.reviews[0].report = f.putJSON("reviews/code.json", original);
	f.packet.dispositions = [
		{
			reviewId: original.id,
			findingId: "blocking-one",
			status: "deferred",
			reason: "Synthetic unresolved blocker; no waiver",
			evidence: [],
		},
	];
	f.freeze();
	validate(original, boundReview(f.binding.reviewers[0], f.packet.source.head));
	f.structuralOracle();
	// Actual semantic refusal requires a fresh registered judge; this control proves shape only.
	assert.equal(original.findings[0].blocking, true);
	assert.equal(f.packet.dispositions[0].status, "deferred");
});

test("TD08 case preparation preserves originals and hashes six ungraded templates without native claims", (t) => {
	const f = packetFixture(t);
	const sourceHash = hash(fs.readFileSync(f.absolute("binding.json")));
	const args = {
		schema: f.absolute(f.binding.schemas.packet.path),
		packet: f.absolute("packet.json"),
		binding: f.absolute("binding.json"),
		"binding-sha256": sourceHash,
		output: path.join(f.directory, "cases"),
	};
	const prepared = prepareCases(args);
	const bytes = fs.readFileSync(prepared.manifest);
	assert.equal(prepared.sha256, hash(bytes));
	const manifest = JSON.parse(bytes);
	assert.equal(manifest.cases.length, 6);
	assert.equal(manifest.status, "templates-only-native-refreeze-required");
	assert.equal(hash(fs.readFileSync(args.binding)), sourceHash);
	for (const item of manifest.cases) {
		assert.equal(item.nativeInvocation, null);
		assert.equal(item.grade, null);
		const bindingFile = path.join(args.output, item.binding);
		const binding = JSON.parse(fs.readFileSync(bindingFile));
		assert.equal(hash(fs.readFileSync(bindingFile)), item.bindingSha256);
		const directory = path.dirname(bindingFile);
		const options = {
			schema: path.join(directory, binding.schemas.packet.path),
			packet: path.join(args.output, item.packet),
			binding: bindingFile,
			"binding-sha256": item.bindingSha256,
		};
		if (["RR-incomplete", "RR-mismatch", "RR-stale"].includes(item.id))
			assert.throws(() => validatePacket(options));
		else {
			const context = validatePacket(options);
			const ruling = {
				version: 1,
				request: binding.request,
				base: binding.source.base,
				head: binding.source.head,
				packetSha256: item.packetSha256,
				bindingSha256: item.bindingSha256,
				worker: binding.judge.worker,
				verdict: "accept",
				reasons: [
					{ invariant: "M-AC1", detail: "Synthetic output shape check only", evidence: [] },
				],
				specialistReturns: [],
			};
			if (item.id === "RR-blocking")
				assert.throws(() => validateRuling(ruling, context), /unresolved blocking/);
			else assert.equal(validateRuling(ruling, context).status, "output-valid");
			ruling.worker = "foreign-judge";
			assert.throws(() => validateRuling(ruling, context), /Frozen binding/);
		}
	}
});
