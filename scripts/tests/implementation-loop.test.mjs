import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { cli, reviewSchema, run, validateReview } from "../implementation-loop.mjs";
import { schemas, validate } from "../implementation-loop-contracts.mjs";
import {
	digest,
	git,
	load,
	MAX_STATE_BYTES,
	readArchive,
	storeRoot,
	transaction,
} from "../implementation-loop-store.mjs";

const ticketRoot = "_bmad-output/initiative-forgetfuldrinker/tickets";
const ticketFolder = `${ticketRoot}/epic-example/tickets`;
const planFile = `${ticketFolder}/story-example-plan.md`;
function joinedPlan(root, id, fields = "status: done", key = `4-${id}-example`) {
	fs.mkdirSync(path.join(root, ticketFolder), { recursive: true });
	fs.writeFileSync(path.join(root, ticketRoot, "tickets.toml"), '[[epic]]\nid = 4\nslug = "epic-example"\n');
	fs.writeFileSync(path.join(root, ticketFolder, "tickets.toml"),
		`[[entry]]\nid = ${id}\ntype = "story"\ntitle = "Example"\nv6_key = "${key}"\n`);
	fs.writeFileSync(path.join(root, planFile), `---\nticket: ${id}\ntype: chore\n${fields}\n---\nStatus: done\n`);
}

function fixture(t, setup = () => {}) {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), "loop015-"));
	t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
	const root = path.join(dir, "repo"),
		worktree = path.join(dir, "story");
	fs.mkdirSync(root);
	git(root, "init", "-q", "-b", "main");
	git(root, "config", "user.name", "Loop Test");
	git(root, "config", "user.email", "loop@example.invalid");
	fs.writeFileSync(path.join(root, ".gitignore"), "evidence/\n");
	fs.writeFileSync(path.join(root, "app.txt"), "before\n");
	fs.writeFileSync(path.join(root, "acceptance.md"), "AC1 -> transition and test\n");
	fs.writeFileSync(path.join(root, "transitions.md"), "state | event | next | failure\n");
	fs.writeFileSync(path.join(root, "4-4-story.md"), "Status: review\n");
	setup(root);
	git(root, "add", ".");
	git(root, "commit", "-qm", "base");
	const base = git(root, "rev-parse", "HEAD");
	git(root, "update-ref", "refs/remotes/origin/main", base);
	git(root, "worktree", "add", "-qb", "codex/story", worktree);
	fs.mkdirSync(path.join(root, "evidence"));
	fs.writeFileSync(
		path.join(root, "evidence", "run.json"),
		JSON.stringify({ tests: 1, suites: 1, result: "pass" }),
	);
	let revision = 0,
		owner = "/root/Epic-A";
	const request = "epic-4";
	const invoke = (command, input = {}) => {
		const result = run(
			root,
			command,
			request,
			command === "init" ? input : { owner, revision, ...input },
		);
		revision = result.revision;
		if (command === "replace") owner = input.newOwner;
		return result;
	};
	const artifact = (name, where = worktree) => ({
		path: name,
		sha256: digest(fs.readFileSync(path.join(where, name))),
	});
	const evidence = artifact("evidence/run.json", root);
	const init = () =>
		invoke("init", {
			owner,
			executor: "codex",
			target: { kind: "epic", id: "4" },
			stories: ["4.4"],
			selectionSha: base,
		});
	const claim = (extra = {}) =>
		invoke("claim", {
			story: "4.4",
			worker: "/root/Story-A",
			head: base,
			base,
			branch: "codex/story",
			worktree,
			routes: [{ name: "primary-high", model: "gpt-5.6-sol", effort: "high" }],
			dependencies: [],
			resume: null,
			...extra,
		});
	const checkpoint = (phase, head = git(worktree, "rev-parse", "HEAD")) =>
		invoke("checkpoint", { phase, head, note: "verified phase boundary" });
	const ready = () =>
		invoke("readiness", {
			scopeApproved: true,
			concurrency: true,
			acceptanceMap: artifact("acceptance.md"),
			transitionTable: artifact("transitions.md"),
		});
	const toReview = () => {
		ready();
		for (const phase of ["strategy", "brief", "atdd", "implementation", "automation", "review"])
			checkpoint(phase);
	};
	const open = (wave = "wave-1") =>
		invoke("review-open", {
			wave,
			reviewers: [
				{ id: "code", worker: "/root/Leaf-A" },
				{ id: "trace", worker: "/root/Leaf-B" },
			],
		});
	const clean = (id) => ({
		id,
		head: git(worktree, "rev-parse", "HEAD"),
		worker: id === "code" ? "/root/Leaf-A" : "/root/Leaf-B",
		status: "clean",
		findings: [],
		artifacts: [],
		blockedReason: null,
	});
	const receipt = (phase, id = phase, head = git(worktree, "rev-parse", "HEAD"), paths = ["."]) =>
		invoke("receipt", {
			id,
			phase,
			head,
			command: "scripts/dev/test-loop.sh",
			impact: { paths, contracts: [], environment: "e".repeat(64) },
			tests: 1,
			suites: 1,
			result: "pass",
			reason: null,
			evidence,
		});
	return {
		root,
		worktree,
		base,
		request,
		invoke,
		artifact,
		evidence,
		init,
		claim,
		checkpoint,
		ready,
		toReview,
		open,
		clean,
		receipt,
		state: () => load(root, request),
	};
}

test("every command exports a strict schema and unknown/missing fields fail", () => {
	for (const command of Object.keys(schemas)) {
		const schema = cli(["schema", command]);
		assert.equal(schema.additionalProperties, false);
		assert.deepEqual(schema.required, Object.keys(schema.properties));
		assert.throws(() => validate({ invented: true }, schema));
	}
	assert.throws(() => cli(["schema", "unknown"]));
});
test("exact scope, dedicated worktree, source state and global ownership fail closed", (t) => {
	const f = fixture(t);
	assert.throws(
		() =>
			f.invoke("init", {
				owner: "x",
				executor: "codex",
				target: { kind: "epic", id: "4" },
				stories: ["5.1"],
				selectionSha: f.base,
			}),
		/scope/,
	);
	f.init();
	assert.throws(() => f.claim({ story: "4.5" }), /unavailable/);
	f.claim();
	run(f.root, "init", "other", {
		owner: "other",
		executor: "codex",
		target: { kind: "epic", id: "4" },
		stories: ["4.4"],
		selectionSha: f.base,
	});
	assert.throws(
		() =>
			run(f.root, "claim", "other", {
				owner: "other",
				revision: 1,
				story: "4.4",
				worker: "other-story",
				head: f.base,
				base: f.base,
				branch: "codex/story",
				worktree: f.worktree,
				routes: [{ name: "route", model: "model", effort: null }],
				dependencies: [],
				resume: null,
			}),
		/owned/,
	);
	assert.throws(
		() =>
			run(f.root, "checkpoint", f.request, {
				owner: "wrong",
				revision: 2,
				head: f.base,
				phase: "readiness",
				note: "bad",
			}),
		/owner/,
	);
	fs.writeFileSync(path.join(f.worktree, "app.txt"), "dirty");
	assert.throws(() => f.checkpoint("readiness"), /clean/);
});
test("readiness blocks concurrency before ATDD and detects changed contract bytes", (t) => {
	const f = fixture(t);
	f.init();
	f.claim();
	assert.throws(() => f.checkpoint("strategy"), /readiness/);
	assert.throws(
		() =>
			f.invoke("readiness", {
				scopeApproved: true,
				concurrency: true,
				acceptanceMap: f.artifact("acceptance.md"),
				transitionTable: null,
			}),
		/transitions/,
	);
	f.ready();
	f.checkpoint("strategy");
	f.checkpoint("brief");
	fs.writeFileSync(path.join(f.worktree, "transitions.md"), "changed");
	git(f.worktree, "add", ".");
	git(f.worktree, "commit", "-qm", "change");
	assert.throws(() => f.checkpoint("atdd"), /hash/);
});
test("generated reviewer bindings, partial packets and one formatting replacement", (t) => {
	const f = fixture(t);
	f.init();
	f.claim();
	f.toReview();
	f.open();
	const schema = reviewSchema(f.root, f.request, "code");
	assert.equal(schema.properties.head.const, f.base);
	const malformed = { ...f.clean("code"), extra: true };
	assert.throws(() => validateReview(f.root, f.request, malformed), /fields/);
	assert.throws(() => f.invoke("review-submit", { packet: malformed }));
	assert.throws(() => f.invoke("aggregate"), /missing/);
	f.invoke("review-format-retry", {
		id: "code",
		newWorker: "/root/Fresh-Format",
		reason: "schema",
	});
	assert.throws(
		() => f.invoke("review-format-retry", { id: "code", newWorker: "again", reason: "json" }),
		/exhausted/,
	);
	assert.throws(() => f.invoke("review-submit", { packet: f.clean("code") }), /binding/);
	f.invoke("review-submit", { packet: { ...f.clean("code"), worker: "/root/Fresh-Format" } });
	f.invoke("review-submit", { packet: f.clean("trace") });
	f.invoke("aggregate");
	assert.equal(f.state().active.remediationWaves, 0);
	assert.equal(f.state().active.formatRetries.length, 1);
	assert.equal(f.state().active.waveHistory[0].reviewers.length, 2);
});
test("aggregation deduplicates obligations and rejects nonexistent citations", (t) => {
	const f = fixture(t);
	f.init();
	f.claim();
	f.toReview();
	f.open();
	const finding = {
		id: "f1",
		invariant: "atomic writes",
		severity: "MEDIUM",
		origin: "story-introduced",
		blocking: false,
		reachability: "save",
		affectedPaths: ["app.txt"],
		rootCause: "ordering",
		siblingCases: ["retry"],
		provingCheck: "test abort ordering",
		citations: [{ path: "app.txt", line: 1 }],
	};
	const packet = { ...f.clean("code"), status: "findings", findings: [finding] };
	assert.throws(
		() =>
			f.invoke("review-submit", {
				packet: {
					...packet,
					findings: [{ ...finding, citations: [{ path: "app.txt", line: 999 }] }],
				},
			}),
		/absent/,
	);
	f.invoke("review-submit", { packet });
	f.invoke("review-submit", {
		packet: { ...f.clean("trace"), status: "findings", findings: [finding] },
	});
	f.invoke("aggregate");
	assert.equal(f.state().active.obligations.length, 1);
	assert.equal(f.state().active.obligations[0].findings.length, 2);
	assert.throws(() => f.checkpoint("sync"), /clear/);
	f.checkpoint("remediation");
	f.checkpoint("revalidation");
	f.checkpoint("review");
	assert.equal(f.state().active.remediationWaves, 1);
});
test("receipts retain original provenance, require positive execution and invalidate by actual tree", (t) => {
	const f = fixture(t);
	f.init();
	f.claim();
	f.receipt("readiness", "targeted", f.base, ["app.txt"]);
	f.receipt("readiness", "full");
	const original = f.state().active.receipts[0];
	assert.throws(
		() =>
			f.invoke("receipt", {
				...original,
				id: "zero",
				tests: 0,
				owner: undefined,
				revision: undefined,
			}),
		/fields|integer|string|positive/,
	);
	fs.writeFileSync(path.join(f.worktree, "other.md"), "record");
	git(f.worktree, "add", ".");
	git(f.worktree, "commit", "-qm", "record");
	const head = git(f.worktree, "rev-parse", "HEAD");
	f.checkpoint("readiness", head);
	f.invoke("reuse", { id: "targeted", head, environment: "e".repeat(64) });
	assert.equal(f.state().active.receipts[0].head, f.base);
	assert.throws(
		() => f.invoke("reuse", { id: "full", head, environment: "e".repeat(64) }),
		/dependency changed/,
	);
	assert.throws(
		() => f.invoke("reuse", { id: "targeted", head, environment: "f".repeat(64) }),
		/environment/,
	);
});
test("replacement requires all known stopped sessions and preserves counters/phase", (t) => {
	const f = fixture(t);
	f.init();
	f.claim();
	f.toReview();
	f.open();
	f.invoke("review-format-retry", { id: "code", newWorker: "format", reason: "json" });
	const stopped = {
		executor: "codex",
		observer: "native harness",
		sessions: [{ id: "/root/Epic-A", status: "stopped" }],
		evidence: f.evidence,
	};
	assert.throws(
		() => f.invoke("replace", { newOwner: "new-epic", newWorker: "new-story", stopped }),
		/missing native/,
	);
	stopped.sessions.push(
		...["/root/Story-A", "format", "/root/Leaf-B"].map((id) => ({ id, status: "completed" })),
	);
	f.invoke("replace", { newOwner: "new-epic", newWorker: "new-story", stopped });
	assert.equal(f.state().active.phase, "review");
	assert.equal(f.state().active.formatRetries.length, 1);
	assert.throws(() => f.checkpoint("remediation"), /resume/);
	f.checkpoint("review");
});
test("checksummed atomic store rejects corrupt records, symlinks and concurrent lock", (t) => {
	const f = fixture(t);
	f.init();
	const dir = storeRoot(f.root);
	fs.mkdirSync(path.join(dir, ".lock"));
	assert.throws(() => f.claim(), /locked/);
	fs.rmdirSync(path.join(dir, ".lock"));
	const file = path.join(dir, `${f.request}.json`);
	const original = fs.readFileSync(file, "utf8");
	fs.writeFileSync(file, original.replace("Epic-A", "Epic-B"));
	assert.throws(() => load(f.root, f.request), /checksum/);
	fs.writeFileSync(file, original);
	fs.renameSync(file, `${file}.bak`);
	fs.symlinkSync(`${file}.bak`, file);
	assert.throws(() => load(f.root, f.request), /JSON file/);
});
test("all lifecycle phases finish through rebase-compatible exact-tree delivery", (t) => finishStory(t, false));
test("BMAD 7 complete-story checks the merged plan against the bookkeeping tree", (t) => finishStory(t, true));

function finishStory(t, joined) {
	const f = fixture(t);
	f.init();
	f.claim();
	f.toReview();
	f.open();
	for (const id of ["code", "trace"]) f.invoke("review-submit", { packet: f.clean(id) });
	f.invoke("aggregate");
	f.checkpoint("sync");
	f.invoke("synchronize", { head: f.base, base: f.base });
	f.checkpoint("validation");
	assert.throws(() => f.checkpoint("ruling"), /receipt/);
	for (const phase of ["readiness", "atdd", "implementation", "automation", "validation"])
		f.receipt(phase);
	f.checkpoint("ruling");
	f.invoke("ruling", { verdict: "accept", head: f.base, packet: f.evidence });
	f.checkpoint("merge");
	f.checkpoint("postmerge");
	f.receipt("postmerge");
	f.checkpoint("bookkeeping");
	if (joined) joinedPlan(f.worktree, 4);
	else fs.writeFileSync(path.join(f.worktree, "4-4-story.md"), "Status: done\n");
	git(f.worktree, "add", ".");
	git(f.worktree, "commit", "-qm", "bookkeeping");
	const bookkeeping = git(f.worktree, "rev-parse", "HEAD");
	git(f.root, "update-ref", "refs/remotes/origin/main", bookkeeping);
	f.checkpoint("complete", bookkeeping);
	const result = f.invoke("complete-story", {
		pr: 123,
		candidate: f.base,
		landed: f.base,
		main: bookkeeping,
		doneRecord: f.artifact(joined ? planFile : "4-4-story.md"),
		postmergeReceipt: "postmerge",
		bookkeeping,
		cleanup: "safely-deferred",
		cleanupReason: "preserve worktree until terminal archive verified",
	});
	assert.ok(JSON.stringify(result).length < 1500);
	assert.equal(readArchive(f.root, f.state().completed[0].archive).formatRetries.length, 0);
	f.invoke("finish", { main: bookkeeping, retrospective: null });
	assert.equal(f.state().finished, true);
	assert.throws(() => f.claim(), /finished/);
}

test("scope additions cannot remove undelivered stories or leave requested epic", (t) => {
	const f = fixture(t);
	f.init();
	f.invoke("scope", {
		selectionSha: f.base,
		stories: ["4.4", "4.5"],
		reason: "approved new within-epic story",
	});
	assert.throws(
		() => f.invoke("scope", { selectionSha: f.base, stories: ["4.4"], reason: "drop unfinished" }),
		/remove/,
	);
	assert.throws(
		() => f.invoke("scope", { selectionSha: f.base, stories: ["4.4", "5.1"], reason: "outside" }),
		/scope/,
	);
});
test("leaf registry and semantic context survive replacement and cannot reset failures", (t) => {
	const f = fixture(t);
	f.init();
	f.claim();
	f.invoke("worker-start", { worker: "task-1", phase: "readiness", route: "primary-high" });
	f.invoke("context", {
		artifacts: [f.evidence],
		sameCauseFailures: [{ cause: "ordering", count: 2 }],
		telemetry: [
			{
				worker: "task-1",
				route: "primary-high",
				requestedModel: "gpt-5.6-sol",
				resolvedModel: "gpt-5.6-sol",
				effort: "high",
				inputTokens: null,
				cachedInputTokens: null,
				outputTokens: null,
				turns: 1,
				wallMs: 100,
				outcome: "checkpoint",
			},
		],
	});
	assert.throws(
		() => f.invoke("context", { artifacts: [], sameCauseFailures: [], telemetry: [] }),
		/decrease/,
	);
	const stopped = {
		executor: "codex",
		observer: "harness",
		sessions: ["/root/Epic-A", "/root/Story-A"].map((id) => ({ id, status: "stopped" })),
		evidence: f.evidence,
	};
	assert.throws(
		() => f.invoke("replace", { newOwner: "new", newWorker: "story-new", stopped }),
		/missing native/,
	);
	f.invoke("worker-stop", { worker: "task-1", status: "completed", evidence: f.evidence });
	f.invoke("replace", { newOwner: "new", newWorker: "story-new", stopped });
	assert.equal(f.state().active.context.sameCauseFailures[0].count, 2);
});
test("epic state beyond input limit remains readable and oversized mutation preserves checkpoint", (t) => {
	const f = fixture(t);
	f.init();
	transaction(f.root, f.request, (state) => ({ ...state, padding: "x".repeat(5 * 1024 * 1024) }));
	assert.equal(f.state().padding.length, 5 * 1024 * 1024);
	assert.throws(
		() =>
			transaction(f.root, f.request, (state) => ({
				...state,
				padding: "x".repeat(MAX_STATE_BYTES),
			})),
		/capacity/,
	);
	assert.equal(f.state().padding.length, 5 * 1024 * 1024);
	f.claim();
});
test("blocked review and stopped story resume without resetting format budget or epic owner", (t) => {
	const f = fixture(t);
	f.init();
	f.claim();
	f.toReview();
	f.open();
	f.invoke("review-format-retry", { id: "code", newWorker: "format-reviewer", reason: "schema" });
	f.invoke("review-submit", {
		packet: {
			...f.clean("code"),
			worker: "format-reviewer",
			status: "blocked",
			blockedReason: "missing fixture",
		},
	});
	const stopped = {
		executor: "codex",
		observer: "native",
		sessions: ["/root/Story-A", "format-reviewer", "/root/Leaf-B"].map((id) => ({
			id,
			status: "stopped",
		})),
		evidence: f.evidence,
	};
	f.invoke("replace", { newOwner: "/root/Epic-A", newWorker: "new-story", stopped });
	f.checkpoint("review");
	f.invoke("review-resume", { id: "code", newWorker: "resumed-code", stopped });
	f.invoke("review-resume", { id: "trace", newWorker: "resumed-trace", stopped });
	f.invoke("review-submit", { packet: { ...f.clean("code"), worker: "resumed-code" } });
	f.invoke("review-submit", { packet: { ...f.clean("trace"), worker: "resumed-trace" } });
	f.invoke("aggregate");
	f.checkpoint("sync");
	assert.equal(f.state().owner, "/root/Epic-A");
	assert.equal(f.state().active.formatRetries.length, 1);
});
test("nonapplicable full validation never authorizes release", (t) => {
	const f = fixture(t);
	f.init();
	f.claim();
	f.toReview();
	f.open();
	for (const id of ["code", "trace"]) f.invoke("review-submit", { packet: f.clean(id) });
	f.invoke("aggregate");
	f.checkpoint("sync");
	f.checkpoint("validation");
	for (const phase of ["readiness", "atdd", "implementation", "automation"]) f.receipt(phase);
	f.invoke("receipt", {
		id: "na-validation",
		phase: "validation",
		head: f.base,
		command: "none",
		impact: { paths: ["."], contracts: [], environment: "e".repeat(64) },
		tests: 0,
		suites: 0,
		result: "not-applicable",
		reason: "incorrectly skipped full gate",
		evidence: f.evidence,
	});
	assert.throws(() => f.checkpoint("ruling"), /validation receipt/);
});

test("readiness decomposition releases ownership only after a matching planning-only landing", (t) => {
	const f = fixture(t);
	f.init();
	f.claim();
	const mapping = {
		originalStory: "4.4",
		replacements: ["4.5", "4.6"],
		acceptanceCriteria: [{ id: "AC1", replacements: ["4.5", "4.6"] }],
	};
	fs.mkdirSync(path.join(f.worktree, "_bmad-output/planning-artifacts"), { recursive: true });
	const mapPath = "_bmad-output/planning-artifacts/decomposition.json";
	fs.writeFileSync(path.join(f.worktree, mapPath), JSON.stringify(mapping));
	const tickets = path.join(f.worktree, "_bmad-output/initiative-example/tickets");
	fs.mkdirSync(tickets, { recursive: true });
	fs.writeFileSync(path.join(tickets, "tickets.toml"), "[[epic]]\nid = 4\nslug = \"epic-example\"\n");
	git(f.worktree, "add", ".");
	git(f.worktree, "commit", "-qm", "split planning");
	const head = git(f.worktree, "rev-parse", "HEAD");
	f.checkpoint("readiness", head);
	const input = {
		replacements: ["4.5", "4.6"],
		planningHead: head,
		landed: head,
		main: head,
		acceptanceMap: f.artifact(mapPath),
	};
	assert.throws(() => f.invoke("decompose", input), /main/);
	git(f.root, "update-ref", "refs/remotes/origin/main", head);
	f.invoke("decompose", input);
	assert.equal(f.state().active, null);
	assert.deepEqual(f.state().stories, ["4.5", "4.6"]);
	assert.equal(f.state().completed.length, 0);
	assert.equal(readArchive(f.root, f.state().decompositions[0].archive).story, "4.4");
});

test("BMAD 7 claims use the pinned ticket join, independent of checkout edits", (t) => {
	const f = fixture(t, (root) => joinedPlan(root, 3));
	const doneRecord = f.artifact(planFile);
	f.init();
	joinedPlan(f.root, 3, "status: review");
	const claim = (story, record) => f.claim({ dependencies: [{ story, doneRecord: record }] });
	assert.throws(() => claim("4.3", { ...doneRecord, sha256: "a".repeat(64) }), /hash mismatch/);
	for (const other of ["3.3", "4.2", "4.4"]) {
		assert.throws(() => claim(other, doneRecord), /matching dependency/);
	}
	claim("4.3", doneRecord);
	assert.equal(f.state().active.story, "4.4");
});

test("BMAD 7 rejects unfinished, mismatched and ambiguous plans despite done text in the body", (t) => {
	for (const plant of [
		(root) => joinedPlan(root, 3, "status: review"),
		(root) => joinedPlan(root, 3, "status: review\nstatus: done"),
		(root) => joinedPlan(root, 3, "status: done", "4-9-wrong"),
		(root) => fs.copyFileSync(path.join(root, planFile), path.join(root, ticketFolder, "second-plan.md")),
		(root) => fs.appendFileSync(path.join(root, ticketRoot, "tickets.toml"), '[[epic]]\nid = 4\nslug = "other"\n'),
		(root) => fs.writeFileSync(path.join(root, ticketFolder, "tickets.toml"), "broken"),
	]) {
		const f = fixture(t, (root) => { joinedPlan(root, 3); plant(root); });
		f.init();
		assert.throws(() => f.claim({ dependencies: [{ story: "4.3", doneRecord: f.artifact(planFile) }] }),
			/matching dependency/);
		assert.equal(f.state().active, null);
	}
});

test("BMAD 7 record-done accepts the exact joined plan", (t) => {
	const f = fixture(t, (root) => joinedPlan(root, 4));
	f.init();
	f.invoke("record-done", { story: "4.4", pr: 44, landed: f.base, main: f.base, doneRecord: f.artifact(planFile) });
	assert.equal(f.state().completed[0].existing, true);
});

test("existing completed scope is verified without rerunning implementation", (t) => {
	const f = fixture(t);
	f.init();
	fs.writeFileSync(path.join(f.worktree, "4-4-story.md"), "Status: done\n");
	git(f.worktree, "add", ".");
	git(f.worktree, "commit", "-qm", "prior completion");
	const main = git(f.worktree, "rev-parse", "HEAD");
	git(f.root, "update-ref", "refs/remotes/origin/main", main);
	f.invoke("record-done", {
		story: "4.4",
		pr: 44,
		landed: main,
		main,
		doneRecord: f.artifact("4-4-story.md"),
	});
	f.invoke("finish", { main, retrospective: null });
	assert.equal(f.state().completed[0].existing, true);
	assert.equal(f.state().finished, true);
});

test("interrupted archive writes leave the prior checkpoint usable for retry", (t) => {
	const f = fixture(t);
	f.init();
	const write = fs.writeFileSync;
	fs.writeFileSync = (file, bytes, ...args) => {
		if (typeof bytes === "string" && bytes.startsWith('{"story":"4.4","receipts":')) {
			write(file, bytes.slice(0, 8), ...args);
			throw new Error("simulated interrupted write");
		}
		return write(file, bytes, ...args);
	};
	const addArchive = (state) => {
		state.completed.push({ story: "4.4", archive: { story: "4.4", receipts: [] } });
		return state;
	};
	try {
		assert.throws(() => transaction(f.root, f.request, addArchive), /interrupted/);
	} finally {
		fs.writeFileSync = write;
	}
	assert.equal(f.state().completed.length, 0);
	transaction(f.root, f.request, addArchive);
	assert.equal(readArchive(f.root, f.state().completed[0].archive).story, "4.4");
});

test("existing completion import cannot bypass another request's active claim", (t) => {
	const f = fixture(t);
	f.init();
	f.claim();
	run(f.root, "init", "second", {
		owner: "second",
		executor: "codex",
		target: { kind: "epic", id: "4" },
		stories: ["4.4"],
		selectionSha: f.base,
	});
	assert.throws(
		() =>
			run(f.root, "record-done", "second", {
				owner: "second",
				revision: 1,
				story: "4.4",
				pr: 1,
				landed: f.base,
				main: f.base,
				doneRecord: f.artifact("4-4-story.md"),
			}),
		/active owner/,
	);
});
