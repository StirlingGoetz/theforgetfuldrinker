import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { reviewSchema, run } from "../implementation-loop.mjs";
import { digest, git, load, storeRoot, transaction } from "../implementation-loop-store.mjs";

const request = "supersede";
const owner = "epic-owner";
const original = ["code", "trace", "security", "data", "quality", "accessibility"].map((id) => ({
	id,
	worker: `old-${id}`,
}));
const replacement = original.map(({ id }) => ({ id, worker: `new-${id}` }));

function fixture(t) {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), "loop-supersede-"));
	t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
	const root = path.join(dir, "repo");
	const worktree = path.join(dir, "story");
	fs.mkdirSync(root);
	git(root, "init", "-q", "-b", "main");
	git(root, "config", "user.name", "Loop Test");
	git(root, "config", "user.email", "loop@example.invalid");
	fs.writeFileSync(path.join(root, "app.txt"), "original\narchived evidence line\n");
	git(root, "add", ".");
	git(root, "commit", "-qm", "base");
	const base = git(root, "rev-parse", "HEAD");
	git(root, "update-ref", "refs/remotes/origin/main", base);
	git(root, "worktree", "add", "-qb", "codex/story", worktree);
	const evidence = { path: ".git/supersede-evidence.json", sha256: digest("{}") };
	fs.writeFileSync(path.join(root, evidence.path), "{}");
	const state = () => load(root, request);
	const invoke = (command, input = {}) =>
		run(root, command, request, { owner, revision: state().revision, ...input });
	const head = () => git(worktree, "rev-parse", "HEAD");
	const advance = () => {
		fs.writeFileSync(path.join(worktree, "app.txt"), "new candidate");
		git(worktree, "add", ".");
		git(worktree, "commit", "-qm", "new candidate");
		return head();
	};
	const checkpoint = (phase, at = head()) =>
		invoke("checkpoint", { phase, head: at, note: "test boundary" });
	const supersede = (extra) =>
		invoke("review-supersede", {
			head: head(),
			wave: "fresh",
			reviewers: replacement,
			reason: "obsolete candidate",
			evidence,
			stopped: null,
			...extra,
		});
	const editFixture = (edit) =>
		transaction(root, request, (s) => {
			edit(s.active, s);
			return s;
		});
	const stateBytes = () => fs.readFileSync(path.join(storeRoot(root), `${request}.json`));
	const refusal = (fn, error) => {
		const before = stateBytes();
		assert.throws(fn, error);
		assert.deepEqual(stateBytes(), before);
	};
	run(root, "init", request, {
		owner,
		executor: "codex",
		target: { kind: "epic", id: "4" },
		stories: ["4.4"],
		selectionSha: base,
	});
	invoke("claim", {
		story: "4.4",
		worker: "story-owner",
		head: base,
		base,
		branch: "codex/story",
		worktree,
		routes: [{ name: "primary-high", model: "test-model", effort: "high" }],
		dependencies: [],
		resume: null,
	});
	invoke("readiness", {
		scopeApproved: true,
		concurrency: false,
		transitionTable: null,
		acceptanceMap: { path: "app.txt", sha256: digest(fs.readFileSync(path.join(root, "app.txt"))) },
	});
	for (const phase of ["strategy", "brief", "atdd", "implementation", "automation", "review"])
		checkpoint(phase);
	return {
		root,
		worktree,
		base,
		head,
		advance,
		invoke,
		checkpoint,
		supersede,
		state,
		editFixture,
		refusal,
		evidence,
		open: () => invoke("review-open", { wave: "obsolete", reviewers: original }),
	};
}

function packet(reviewer, head, status = "clean", findings = []) {
	return {
		...reviewer,
		head,
		status,
		findings,
		artifacts: [],
		blockedReason: status === "blocked" ? "previous review evidence incomplete" : null,
	};
}
function finding(id, options) {
	return {
		id,
		invariant: "preserve record",
		severity: "MEDIUM",
		origin: "story-introduced",
		blocking: false,
		reachability: "test path",
		affectedPaths: ["app.txt"],
		rootCause: "test cause",
		siblingCases: [],
		provingCheck: "test receipt",
		citations: [{ path: "app.txt", line: 2 }],
		...options,
	};
}
function settle(f) {
	f.open();
	for (const reviewer of original) {
		const entry = {
			code: finding("risk"),
			trace: finding("unknown", { origin: "undetermined", severity: "LOW" }),
			quality: finding("advisory", { severity: "LOW" }),
		}[reviewer.id];
		f.invoke("review-submit", {
			packet: packet(reviewer, f.base, entry ? "findings" : "blocked", entry ? [entry] : []),
		});
	}
}

test("legacy supersede archives all six reviews and carries unresolved obligations to a fresh, bound wave", (t) => {
	const f = fixture(t);
	settle(f);
	const intermediate = f.advance();
	git(f.worktree, "commit", "--allow-empty", "-qm", "newest candidate");
	const newest = f.head();
	f.editFixture((a) => {
		a.head = intermediate;
		a.obligations = [
			{ invariant: "preserve record", findings: ["code/risk"], paths: ["legacy.txt"] },
		];
		a.remediationWaves = 2;
		a.rulings = 1;
	});
	const before = f.state();
	f.supersede({ reviewers: [...replacement].reverse() });
	const after = f.state();
	assert.equal(after.revision, before.revision + 1);
	assert.equal(after.active.head, newest);
	assert.deepEqual(
		after.active.wave.reviewers,
		replacement.map((entry) => ({ ...entry, packet: null })),
	);
	const { superseded, ...archived } = after.active.waveHistory.at(-2);
	assert.deepEqual(archived, before.active.wave);
	assert.equal(superseded.revision, after.revision);
	assert.equal(superseded.replacement, "fresh");
	const history = after.active.supersedeHistory[0];
	assert.deepEqual(history.commits, [intermediate, newest]);
	assert.equal(history.legacyDrift, true);
	assert.equal(history.disposition, null);
	assert.equal(history.stopped, null);
	assert.deepEqual(
		history.blocked.map(({ slot, reason }) => [slot, reason]),
		[
			["security", "previous review evidence incomplete"],
			["data", "previous review evidence incomplete"],
			["accessibility", "previous review evidence incomplete"],
		],
	);
	assert.deepEqual(
		history.carried.map(({ findingId, obligation }) => [findingId, obligation]),
		[
			["risk", true],
			["unknown", true],
			["advisory", false],
		],
	);
	assert.deepEqual(after.active.obligations, [
		{
			invariant: "preserve record",
			findings: ["code/risk", "trace/unknown"],
			paths: ["app.txt", "legacy.txt"],
		},
	]);
	for (const key of [
		"base",
		"receipts",
		"aggregateHead",
		"accepted",
		"remediationWaves",
		"rulings",
		"rulingHistory",
		"formatRetries",
		"formatRetryHistory",
		"context",
		"readiness",
		"routes",
	])
		assert.deepEqual(after.active[key], before.active[key], key);
	const schema = reviewSchema(f.root, request, "code");
	assert.equal(schema.properties.head.const, newest);
	assert.equal(schema.properties.worker.const, "new-code");
	f.refusal(
		() => f.invoke("review-submit", { packet: before.active.wave.reviewers[0].packet }),
		/binding mismatch/,
	);
	f.refusal(() => f.invoke("aggregate"), /missing\/blocked review/);
	f.refusal(() => f.checkpoint("sync"), /must be aggregated or superseded/);
	f.refusal(() => f.checkpoint("ruling"), /illegal lifecycle transition/);
	f.refusal(
		() => f.invoke("ruling", { head: newest, verdict: "accept", packet: f.evidence }),
		/ruling state\/bound mismatch/,
	);
	for (const reviewer of replacement)
		f.invoke("review-submit", { packet: packet(reviewer, newest) });
	f.invoke("aggregate");
	const aggregate = f.state().active;
	assert.deepEqual(aggregate.obligations, []);
	assert.deepEqual(aggregate.supersedeHistory[0].disposition, { wave: "fresh", head: newest });
	assert.equal(aggregate.aggregateHead, newest);
	f.checkpoint("sync");
	f.checkpoint("validation");
	f.refusal(() => f.checkpoint("ruling"), /candidate full-validation receipt missing/);
});

test("refuses missing or aggregated waves and an unchanged HEAD", (t) => {
	const f = fixture(t);
	f.refusal(() => f.supersede(), /open unaggregated review wave/);
	f.open();
	f.refusal(() => f.supersede(), /must advance/);
	for (const reviewer of original) f.invoke("review-submit", { packet: packet(reviewer, f.base) });
	f.invoke("aggregate");
	f.advance();
	f.refusal(() => f.supersede(), /open unaggregated review wave/);
});

test("refuses sibling, backward, caller-mismatched, dirty and foreign source", (t) => {
	const f = fixture(t);
	settle(f);
	const actual = f.advance();
	git(f.worktree, "commit", "--allow-empty", "-qm", "recorded descendant");
	const recorded = f.head();
	f.editFixture((a) => {
		a.head = recorded;
	});
	f.refusal(() => f.supersede({ head: actual }), /recorded HEAD must be an ancestor/);
	const sibling = git(f.root, "commit-tree", `${f.base}^{tree}`, "-m", "unrelated");
	f.refusal(() => f.supersede({ head: sibling }), /obsolete review HEAD must be an ancestor/);
	f.editFixture((a) => {
		a.head = f.base;
	});
	f.refusal(() => f.supersede({ head: actual }), /worktree HEAD drift/);
	fs.writeFileSync(path.join(f.worktree, "app.txt"), "dirty tracked");
	f.refusal(() => f.supersede(), /worktree must be clean/);
	git(f.worktree, "restore", "app.txt");
	const extra = path.join(f.worktree, "extra.txt");
	fs.writeFileSync(extra, "untracked");
	f.refusal(() => f.supersede(), /worktree must be clean/);
	fs.unlinkSync(extra);
	const foreign = path.join(path.dirname(f.root), "clone");
	git(f.root, "clone", "-q", "--branch", "codex/story", f.root, foreign);
	f.editFixture((a) => {
		a.worktree = foreign;
	});
	f.refusal(() => f.supersede(), /foreign repository/);
});

test("refuses duplicate IDs, role drift, and any reused worker including telemetry-only identity", (t) => {
	const f = fixture(t);
	settle(f);
	f.advance();
	f.editFixture((a, s) => {
		a.context.telemetry.push({ worker: "telemetry-only" });
		a.formatRetryHistory.push({ oldWorker: "format-old", newWorker: "format-new" });
		a.workers.push({ worker: "task-history", status: "stopped" });
		a.wave.reviewers[0].history = [{ worker: "slot-history" }];
		a.waveHistory.unshift({
			id: "older",
			reviewers: [{ worker: "wave-history", history: [{ worker: "older-slot-history" }] }],
		});
		a.supersedeHistory = [{ wave: "old-history", replacement: "replacement-history" }];
		s.replacements = [{ oldWorker: "replaced-story", newOwner: "new-epic" }];
	});
	for (const wave of ["obsolete", "old-history", "replacement-history"])
		f.refusal(() => f.supersede({ wave }), /wave already used/);
	const alteredFirst = (fields) => [{ ...replacement[0], ...fields }, ...replacement.slice(1)];
	f.refusal(() => f.supersede({ reviewers: replacement.slice(1) }), /roles must match/);
	f.refusal(
		() => f.supersede({ reviewers: [...replacement, { id: "extra", worker: "extra-worker" }] }),
		/roles must match/,
	);
	f.refusal(
		() => f.supersede({ reviewers: alteredFirst({ id: replacement[1].id }) }),
		/duplicate reviewer slot/,
	);
	f.refusal(
		() => f.supersede({ reviewers: alteredFirst({ worker: replacement[1].worker }) }),
		/duplicate reviewer worker/,
	);
	for (const worker of [
		owner,
		"story-owner",
		"old-code",
		"telemetry-only",
		"format-old",
		"format-new",
		"task-history",
		"slot-history",
		"wave-history",
		"older-slot-history",
		"replaced-story",
		"new-epic",
	])
		f.refusal(
			() => f.supersede({ reviewers: alteredFirst({ worker }) }),
			/needs fresh reviewer workers/,
		);
});

test("refuses unsettled and invalid packets, then retains a stopped-only slot", (t) => {
	const f = fixture(t);
	settle(f);
	f.advance();
	f.editFixture((a) => {
		a.wave.reviewers[0].packet.findings[0].citations[0].line = 20;
	});
	f.refusal(() => f.supersede(), /citation line absent/);
	f.editFixture((a) => {
		a.wave.reviewers[0].packet = null;
	});
	f.refusal(() => f.supersede(), /current stopped proof required/);
	const predecessorProof = {
		executor: "codex",
		observer: owner,
		sessions: [{ id: "stopped-code", status: "stopped" }],
		evidence: f.evidence,
	};
	f.editFixture((a) => {
		a.wave.reviewers[0].history = [
			{ worker: "stopped-code", packet: null, stopped: predecessorProof },
		];
	});
	f.refusal(() => f.supersede(), /current stopped proof required/);
	f.refusal(
		() => f.supersede({ stopped: predecessorProof }),
		/stopped proof must match the current packetless reviewer workers/,
	);
	const currentProof = { ...predecessorProof, sessions: [{ id: "old-code", status: "stopped" }] };
	f.refusal(
		() => f.supersede({ stopped: { ...currentProof, executor: "opencode" } }),
		/stopped proof executor mismatch/,
	);
	f.refusal(
		() =>
			f.supersede({
				stopped: {
					...currentProof,
					sessions: [...currentProof.sessions, ...predecessorProof.sessions],
				},
			}),
		/stopped proof must match the current packetless reviewer workers/,
	);
	f.refusal(
		() =>
			f.supersede({
				stopped: { ...currentProof, evidence: { ...f.evidence, sha256: "a".repeat(64) } },
			}),
		/artifact hash mismatch/,
	);
	f.refusal(
		() =>
			f.supersede({ stopped: currentProof, evidence: { ...f.evidence, sha256: "a".repeat(64) } }),
		/artifact hash mismatch/,
	);
	f.supersede({ stopped: currentProof });
	const history = f.state().active.supersedeHistory[0];
	assert.deepEqual(history.noPacket, ["code"]);
	assert.deepEqual(history.stopped, currentProof);
});

test("refuses wrong phase, outstanding reconciliation, active tasks, accepted state and bad archive binding", (t) => {
	const f = fixture(t);
	settle(f);
	f.advance();
	for (const [key, value, restore, error] of [
		["phase", "remediation", "review", /requires review phase/],
		["reconcileRequired", true, false, /reconcile native ownership/],
		["workers", [{ worker: "pending", status: "active" }], [], /record stopped task workers/],
		["accepted", { head: f.base }, null, /accepted review cannot be superseded/],
		[
			"waveHistory",
			[{ id: "other", head: f.base }],
			[{ id: "obsolete", head: f.base }],
			/history mismatch/,
		],
	]) {
		f.editFixture((a) => {
			a[key] = value;
		});
		f.refusal(() => f.supersede(), error);
		f.editFixture((a) => {
			a[key] = restore;
		});
	}
});

test("blocks all process drift while a wave is open and permits reconciliation checkpoints", (t) => {
	const f = fixture(t);
	f.open();
	f.editFixture((a) => {
		a.reconcileRequired = true;
	});
	f.checkpoint("review");
	assert.equal(f.state().active.reconcileRequired, false);
	f.refusal(() => f.checkpoint("remediation"), /must be aggregated or superseded/);
	f.editFixture((a) => {
		a.phase = "remediation";
	});
	f.refusal(() => f.checkpoint("revalidation"), /must be aggregated or superseded/);
	f.advance();
	f.refusal(() => f.checkpoint("remediation"), /must be aggregated or superseded/);
	f.editFixture((a) => {
		a.phase = "revalidation";
	});
	f.refusal(() => f.checkpoint("review"), /must be aggregated or superseded/);
	assert.equal(f.state().active.remediationWaves, 0);
});

test("permits normal forward transitions with newer source after aggregate", (t) => {
	const f = fixture(t);
	f.open();
	for (const reviewer of original) {
		const findings = reviewer.id === "code" ? [finding("risk")] : [];
		f.invoke("review-submit", {
			packet: packet(reviewer, f.base, findings.length ? "findings" : "clean", findings),
		});
	}
	f.invoke("aggregate");
	const newHead = f.advance();
	f.checkpoint("remediation", newHead);
	f.checkpoint("revalidation", newHead);
	git(f.worktree, "commit", "--allow-empty", "-qm", "revalidated");
	f.checkpoint("review");
	assert.equal(f.state().active.remediationWaves, 1);
	assert.equal(f.state().active.head, f.head());
});
