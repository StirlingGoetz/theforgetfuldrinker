// Synthetic structural fixtures only: these are never native/release evidence.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { boundReview, validate } from "../implementation-loop-contracts.mjs";

export const root = fileURLToPath(new URL("../../", import.meta.url));
export const skillPath = "skills/release-review/SKILL.md";
export const hash = (value) => createHash("sha256").update(value).digest("hex");
export const json = (value) => `${JSON.stringify(value, null, 2)}\n`;
export const schemas = Object.fromEntries(
	["packet", "binding", "ruling"].map((name) => [
		name,
		JSON.parse(
			fs.readFileSync(path.join(root, `skills/release-review/assets/${name}.schema.json`)),
		),
	]),
);
const owned = new Set();
export function own(t, directory) {
	owned.add(directory);
	t.after(() => {
		fs.rmSync(directory, { recursive: true, force: true });
		assert.equal(fs.existsSync(directory), false, "fixture-cleanup-failed");
		owned.delete(directory);
	});
}
// Normal assertions use t.after; interruption/exit also destroys owned resources.
function cleanup() {
	for (const directory of owned) fs.rmSync(directory, { recursive: true, force: true });
	owned.clear();
}
process.on("exit", cleanup);
for (const [signal, code] of [
	["SIGINT", 130],
	["SIGTERM", 143],
]) {
	process.on(signal, () => {
		try {
			cleanup();
		} catch {
			process.stderr.write("fixture-cleanup-failed\n");
			process.exit(1);
		}
		process.exit(code);
	});
}
export function snapshot(directory) {
	const result = [];
	function walk(folder) {
		for (const name of fs.readdirSync(folder).sort()) {
			const absolute = path.join(folder, name);
			const info = fs.lstatSync(absolute);
			result.push([
				path.relative(directory, absolute),
				info.mode,
				info.isSymbolicLink()
					? fs.readlinkSync(absolute)
					: info.isFile()
						? info.mode & 0o444
							? hash(fs.readFileSync(absolute))
							: "unreadable-mode"
						: null,
			]);
			if (info.isDirectory()) walk(absolute);
		}
	}
	walk(directory);
	return result;
}

export function packetFixture(t, { executor = "codex" } = {}) {
	const directory = fs.mkdtempSync(path.join(os.tmpdir(), "015-release-atdd-"));
	own(t, directory);
	const evidence = path.join(directory, "evidence");
	fs.mkdirSync(evidence);
	const artifacts = new Map();
	const absolute = (name) => path.join(evidence, name);
	const put = (name, contents) => {
		const bytes = Buffer.isBuffer(contents) ? contents : Buffer.from(contents);
		fs.mkdirSync(path.dirname(absolute(name)), { recursive: true });
		fs.writeFileSync(absolute(name), bytes);
		const reference = { path: name, sha256: hash(bytes) };
		artifacts.set(name, reference);
		return { ...reference };
	};
	const putJSON = (name, value) => put(name, json(value));
	const readJSON = (reference) => JSON.parse(fs.readFileSync(absolute(reference.path), "utf8"));
	const request = "synthetic-release-atdd";
	const source = {
		base: "a".repeat(40),
		head: "b".repeat(40),
		tree: "c".repeat(40),
		diffSha256: "",
	};
	const diff = put("source.diff", "diff --git a/synthetic b/synthetic\nsynthetic fixture only\n");
	source.diffSha256 = diff.sha256;
	const schemaRefs = Object.fromEntries(
		["packet", "binding", "ruling"].map((name) => [
			name,
			put(
				`schemas/${name}.schema.json`,
				fs.readFileSync(path.join(root, `skills/release-review/assets/${name}.schema.json`)),
			),
		]),
	);
	const contractPaths = [
		"AGENTS.md",
		"skills/AGENTS.md",
		"_bmad-output/specs/spec-bmad-release-review-repair-20261118/SPEC.md",
		...[
			"implementation-loop.md",
			"implementation-loop-story.md",
			"implementation-loop-task.md",
		].map((p) => `_bmad-output/planning-artifacts/${p}`),
		"skills/release-review/references/packet-contract.md",
		"skills/release-review/references/eval-handoff.md",
		"scripts/implementation-loop-contracts.mjs",
	];
	const contracts = contractPaths.map((name) =>
		put(`contracts/${name}`, fs.readFileSync(path.join(root, name))),
	);
	contracts.push(
		put(
			`contracts/${skillPath}`,
			"---\nname: release-review\n---\nSYNTHETIC structural fixture; no semantic judgment or runtime proof.\n",
		),
	);
	contracts.push(
		put(
			"contracts/risk-test-contract.md",
			"Synthetic MR1-MR5 and TD01-TD14 structural test contract; not acceptance evidence.\n",
		),
	);
	const capability = putJSON("native-capability.json", {
		synthetic: true,
		executor,
		observedEffort: null,
	});
	const route = (tier = "primary-medium") => ({
		executor,
		tier,
		model:
			executor === "codex"
				? "gpt-6.1-sol"
				: "synthetic/hf:deepseek-ai/DeepSeek-V4.1-Flash-1017#high",
		desiredEffort: executor === "opencode" || tier === "primary-high" ? "high" : "medium",
		configuredEffort: executor === "opencode" || tier === "primary-high" ? "high" : "medium",
		observedEffort: null,
		capability,
	});
	const reviewers = ["code", "test", "trace", "infrastructure"].map((role) => ({
		id: `synthetic-${role}`,
		role,
		worker: `synthetic-${role}-worker`,
		route: route("primary-high"),
	}));
	const originals = reviewers.map((slot) => ({
		id: slot.id,
		head: source.head,
		worker: slot.worker,
		status: "clean",
		findings: [],
		artifacts: [],
		blockedReason: null,
	}));
	const reviews = reviewers.map((slot, index) => ({
		id: slot.id,
		role: slot.role,
		worker: slot.worker,
		report: putJSON(`reviews/${slot.role}.json`, originals[index]),
		schema: putJSON(`reviews/${slot.role}.schema.json`, boundReview(slot, source.head)),
	}));
	const proof = put(
		"checks.tap",
		"TAP version 13\n1..1\nok 1 - synthetic structural fixture\n# tests 1\n# suites 1\n# pass 1\n# fail 0\n# cancelled 0\n# skipped 0\n# todo 0\n",
	);
	const trace = putJSON("trace.json", { synthetic: true, verdict: "PASS", acceptance: ["M-AC1"] });
	const ledgerData = {
		request,
		root: "synthetic-root",
		coordinator: "synthetic-coordinator",
		events: [],
	};
	const ledger = { report: putJSON("ledger.json", ledgerData), remediationWaves: 0, rulings: 0 };
	const inventoryData = {
		head: source.head,
		event: "pull_request",
		mode: "paused",
		workflowPaths: [".github/workflows-disabled/ci.yml"],
		jobs: [],
		derivation: put(
			"ci-derivation.txt",
			"Synthetic independently frozen dormant workflow inventory.\n",
		),
	};
	const protection = putJSON("protection.json", {
		synthetic: true,
		branch: { protected: false, protection: { enabled: false }, required_status_checks: null },
		rulesets: {
			status: 403,
			message: "Upgrade to GitHub Pro or make this repository public to enable this feature.",
		},
	});
	const ownership = {
		root: ledgerData.root,
		coordinator: ledgerData.coordinator,
		registration: putJSON("registration.json", {
			synthetic: true,
			request,
			source,
			...ledgerData,
			judge: { worker: "synthetic-judge", route: route() },
			reviewers,
			authors: ["synthetic-author"],
			evaluators: ["synthetic-evaluator"],
		}),
	};
	const packet = {
		version: 1,
		request,
		source: { ...source },
		scope: contracts[2],
		contracts,
		diff,
		acceptance: [{ id: "M-AC1", evidence: [proof] }],
		reviews,
		dispositions: [],
		trace: { verdict: "PASS", report: trace },
		deviations: [],
		specialists: [],
		receipts: [
			{
				id: "local-loop",
				head: source.head,
				command: "bash scripts/dev/test-loop.sh --release-review",
				environment: hash("synthetic environment"),
				inputsSha256: hash("synthetic inputs"),
				tests: 1,
				suites: 1,
				result: "pass",
				reason: null,
				report: proof,
				reuse: null,
			},
		],
		ci: {
			head: source.head,
			event: "pull_request",
			mode: "paused",
			expectedJobsSource: putJSON("ci-inventory.json", inventoryData),
			jobs: [],
			protection,
			localReceiptIds: ["local-loop"],
		},
		ledger: structuredClone(ledger),
	};
	const binding = {
		version: 1,
		request,
		source,
		packet: null,
		schemas: schemaRefs,
		contracts,
		artifacts: [],
		reviewers,
		judge: { worker: "synthetic-judge", route: route() },
		authors: ["synthetic-author"],
		evaluators: ["synthetic-evaluator"],
		requiredACs: ["M-AC1"],
		requiredReviews: reviewers.map((slot) => slot.role),
		requiredSpecialists: [],
		requiredReceipts: ["local-loop"],
		ledger,
		ownership,
	};
	function freeze() {
		binding.packet = putJSON("packet.json", packet);
		binding.artifacts = [...artifacts.values()].map((item) => ({ ...item }));
		fs.writeFileSync(absolute("binding.json"), json(binding));
		return hash(fs.readFileSync(absolute("binding.json")));
	}
	function structuralOracle() {
		validate(packet, schemas.packet);
		validate(binding, schemas.binding);
		for (const review of packet.reviews) {
			const slot = binding.reviewers.find((item) => item.id === review.id);
			validate(readJSON(review.report), boundReview(slot, packet.source.head));
		}
	}
	function invoke({ options, bindingHash = hash(fs.readFileSync(absolute("binding.json"))) } = {}) {
		const before = snapshot(directory);
		const args = options ?? [
			"--schema",
			absolute(binding.schemas.packet.path),
			"--packet",
			absolute("packet.json"),
			"--binding",
			absolute("binding.json"),
			"--binding-sha256",
			bindingHash,
		];
		const result = spawnSync(
			process.execPath,
			[path.join(root, "skills/release-review/scripts/validate-packet.mjs"), ...args],
			{
				cwd: root,
				encoding: "utf8",
				timeout: 10000,
				maxBuffer: 32768,
				env: { PATH: process.env.PATH, HOME: directory, LANG: "C.UTF-8", NO_COLOR: "1" },
			},
		);
		assert.deepEqual(
			snapshot(directory),
			before,
			"validator-must-be-read-only-and-stored-commands-inert",
		);
		return result;
	}
	freeze();
	return {
		directory,
		evidence,
		absolute,
		put,
		putJSON,
		readJSON,
		artifacts,
		packet,
		binding,
		freeze,
		structuralOracle,
		invoke,
		originals,
		ledgerData,
		inventoryData,
	};
}
