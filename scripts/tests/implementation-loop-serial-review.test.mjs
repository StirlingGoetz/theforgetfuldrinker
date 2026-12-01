import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { reviewSchema, run, validateReview } from "../implementation-loop.mjs";
import { boundReview, schemas, validate } from "../implementation-loop-contracts.mjs";
import { digest, git, load, storeRoot, transaction } from "../implementation-loop-store.mjs";

// Fictional IDs are offline fixture inputs, never native execution evidence.
const request = "serial-review";
const owner = "epic-owner";
const roles = ["code", "trace", "quality", "security", "infrastructure"].map((id) => ({ id }));

function fixture(t) {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), "loop-serial-review-"));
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
			reviewers: roles.map(({ id }) => ({ id, worker: null })),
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
		open: (reviewers = roles) => invoke("review-open-serial", { wave: "obsolete", reviewers }),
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
function bind(f, id, worker = `native-${id}`) {
	f.invoke("review-bind", { id, worker });
	return { id, worker };
}
function submit(f, reviewer, status = "clean", findings = []) {
	const result = packet(reviewer, f.head(), status, findings);
	validate(result, reviewSchema(f.root, request, reviewer.id));
	assert.deepEqual(validateReview(f.root, request, result), { valid: true });
	f.invoke("review-submit", { packet: result });
	return result;
}
function stopped(f, ids, status = "completed") {
	return {
		executor: "codex",
		observer: "native-observer",
		evidence: f.evidence,
		sessions: ids.map((id) => ({ id, status })),
	};
}
function allFive(f, prefix = "native-") {
	for (const { id } of roles) submit(f, bind(f, id, `${prefix}${id}`));
}

test("all five declared serial roles bind actual workers, validate and aggregate without roster shrink", (t) => {
	const f = fixture(t);
	f.open();
	assert.deepEqual(
		f.state().active.wave.reviewers.map(({ id, worker }) => ({ id, worker })),
		roles.map(({ id }) => ({ id, worker: null })),
	);
	for (const [index, { id }] of roles.entries()) {
		const reviewer = bind(f, id);
		const schema = reviewSchema(f.root, request, id);
		assert.deepEqual(schema.properties.worker, { const: reviewer.worker });
		submit(f, reviewer);
		if (index < 4) f.refusal(() => f.invoke("aggregate"), /missing\/blocked review/);
	}
	f.invoke("aggregate");
	const a = f.state().active;
	assert.equal(a.wave.reviewers.length, 5);
	assert.equal(a.wave.aggregated, true);
	assert.equal(a.aggregateHead, f.base);
	assert.equal(a.waveHistory.at(-1).reviewers.filter((r) => r.packet).length, 5);
	assert.equal(a.remediationWaves, 0);
	assert.equal(a.rulings, 0);
	f.refusal(() => bind(f, "code", "late-worker"), /closed/);
	f.refusal(() => reviewSchema(f.root, request, "code"), /closed/);
});

test("vacancies cannot receive schemas, submit packets, resume, retry or aggregate", (t) => {
	const f = fixture(t);
	f.open();
	for (const { id } of roles) {
		f.refusal(() => reviewSchema(f.root, request, id), /no actual worker binding/);
		f.refusal(() => boundReview({ id, worker: null }, f.base), /no actual worker binding/);
		f.refusal(
			() => f.invoke("review-submit", { packet: packet({ id, worker: "unbound" }, f.base) }),
			/no actual worker binding/,
		);
		f.refusal(
			() =>
				f.invoke("review-resume", {
					id,
					newWorker: "new-worker",
					stopped: stopped(f, ["unbound"]),
				}),
			/vacant/,
		);
		f.refusal(
			() => f.invoke("review-format-retry", { id, newWorker: "new-worker", reason: "schema" }),
			/vacant/,
		);
	}
	f.refusal(() => f.invoke("aggregate"), /missing\/blocked review/);
});

test("duplicate roles, worker placeholders in declaration and repeated waves are refused atomically", (t) => {
	const f = fixture(t);
	f.refusal(() => f.open(roles.slice(0, 4)), /invalid array/);
	f.refusal(() => f.open([...roles, { id: "code" }]), /duplicate/);
	f.refusal(() => f.open(roles.map((r) => ({ ...r, worker: "reserved" }))), /unknown fields/);
	f.open();
	f.refusal(() => f.open(), /incomplete/);
	allFive(f);
	f.invoke("aggregate");
	f.refusal(() => f.open(), /wave already used/);
});

test("serial bindings reject unknown roles, duplicate workers and unfinished or blocked predecessors", (t) => {
	const f = fixture(t);
	f.open();
	f.refusal(() => bind(f, "omitted-role"), /not vacant/);
	f.refusal(() => bind(f, "code", owner), /fresh reviewer/);
	f.refusal(() => bind(f, "code", "story-owner"), /fresh reviewer/);
	const first = bind(f, "code");
	f.refusal(() => bind(f, "code", "duplicate-slot"), /not vacant/);
	f.refusal(() => bind(f, "trace"), /finish the current/);
	submit(f, first, "blocked");
	f.refusal(() => bind(f, "trace"), /finish the current/);
	f.refusal(() => f.invoke("aggregate"), /missing\/blocked/);
});

test("submission validates exact role, worker, HEAD and format and cannot overwrite a packet", (t) => {
	const f = fixture(t);
	f.open();
	const reviewer = bind(f, "code");
	const good = packet(reviewer, f.base);
	for (const changed of [
		{ worker: "stale-worker" },
		{ head: "0".repeat(40) },
		{ id: "trace" },
		{ status: "unknown" },
	])
		f.refusal(
			() => f.invoke("review-submit", { packet: { ...good, ...changed } }),
			/binding mismatch|no actual worker binding|unsupported value/,
		);
	f.refusal(
		() => f.invoke("review-submit", { packet: { ...good, extra: true } }),
		/unknown fields/,
	);
	submit(f, reviewer);
	f.refusal(() => f.invoke("review-submit", { packet: good }), /already recorded/);
	f.refusal(() => bind(f, "trace", reviewer.worker), /fresh reviewer/);
});

test("owner, revision, dirty source, HEAD and phase drift cannot change a declared roster", (t) => {
	const f = fixture(t);
	f.open();
	f.refusal(
		() => f.invoke("review-bind", { id: "code", worker: "new", owner: "stale" }),
		/owner\/revision/,
	);
	f.refusal(
		() => f.invoke("review-bind", { id: "code", worker: "new", revision: 0 }),
		/owner\/revision/,
	);
	fs.writeFileSync(path.join(f.worktree, "app.txt"), "dirty");
	f.refusal(() => bind(f, "code"), /clean and committed/);
	f.refusal(() => reviewSchema(f.root, request, "code"), /clean and committed/);
	git(f.worktree, "restore", "app.txt");
	f.refusal(() => f.checkpoint("sync"), /aggregated or superseded/);
	f.advance();
	f.refusal(() => bind(f, "code"), /HEAD drift/);
	f.refusal(() => reviewSchema(f.root, request, "code"), /HEAD drift/);
	f.refusal(() => f.checkpoint("review"), /aggregated or superseded/);
	assert.deepEqual(
		f.state().active.wave.reviewers.map(({ id }) => ({ id })),
		roles,
	);
});

test("one formatting replacement invalidates prior schema and resume preserves the consumed allowance", (t) => {
	const f = fixture(t);
	f.open();
	const first = bind(f, "code");
	const oldSchema = reviewSchema(f.root, request, "code");
	f.invoke("review-format-retry", { id: "code", newWorker: "formatted-code", reason: "json" });
	assert.equal(oldSchema.properties.worker.const, first.worker);
	f.refusal(() => f.invoke("review-submit", { packet: packet(first, f.base) }), /binding mismatch/);
	f.refusal(
		() =>
			f.invoke("review-format-retry", { id: "code", newWorker: "third-code", reason: "schema" }),
		/exhausted/,
	);
	for (const ids of [
		[first.worker],
		["formatted-code", "extra"],
		["formatted-code", "formatted-code"],
	])
		f.refusal(
			() =>
				f.invoke("review-resume", {
					id: "code",
					newWorker: "resumed-code",
					stopped: stopped(f, ids),
				}),
			/stopped proof|duplicate/,
		);
	f.refusal(
		() =>
			f.invoke("review-resume", {
				id: "code",
				newWorker: "resumed-code",
				stopped: { ...stopped(f, ["formatted-code"]), executor: "opencode" },
			}),
		/stopped proof/,
	);
	f.invoke("review-resume", {
		id: "code",
		newWorker: "resumed-code",
		stopped: stopped(f, ["formatted-code"], "cancelled"),
	});
	f.refusal(
		() =>
			f.invoke("review-format-retry", { id: "code", newWorker: "fourth-code", reason: "schema" }),
		/exhausted/,
	);
	f.refusal(
		() =>
			f.invoke("review-submit", {
				packet: packet({ id: "code", worker: "formatted-code" }, f.base),
			}),
		/binding mismatch/,
	);
	assert.deepEqual(f.state().active.formatRetries, ["obsolete/code"]);
	assert.equal(
		f.state().active.wave.reviewers[0].history[0].stopped.sessions[0].status,
		"cancelled",
	);
	submit(f, { id: "code", worker: "resumed-code" });
	f.refusal(() => bind(f, "trace", first.worker), /fresh reviewer/);
	f.refusal(() => bind(f, "trace", "formatted-code"), /fresh reviewer/);
});

test("pending/blocked resume retains provenance and refuses historical identities and bad evidence", (t) => {
	const f = fixture(t);
	f.open();
	const first = bind(f, "code");
	submit(f, first, "blocked");
	f.refusal(
		() =>
			f.invoke("review-resume", {
				id: "code",
				newWorker: "resumed-code",
				stopped: {
					...stopped(f, [first.worker]),
					evidence: { ...f.evidence, sha256: "0".repeat(64) },
				},
			}),
		/hash mismatch/,
	);
	f.invoke("review-resume", {
		id: "code",
		newWorker: "resumed-code",
		stopped: stopped(f, [first.worker], "failed"),
	});
	assert.equal(f.state().active.wave.reviewers[0].history[0].packet.status, "blocked");
	f.refusal(
		() =>
			f.invoke("review-resume", {
				id: "code",
				newWorker: first.worker,
				stopped: stopped(f, ["resumed-code"]),
			}),
		/fresh reviewer/,
	);
	f.refusal(
		() =>
			f.invoke("review-format-retry", { id: "code", newWorker: first.worker, reason: "schema" }),
		/fresh reviewer/,
	);
	submit(f, { id: "code", worker: "resumed-code" });
	f.refusal(
		() =>
			f.invoke("review-resume", {
				id: "code",
				newWorker: "done-replacement",
				stopped: stopped(f, ["resumed-code"]),
			}),
		/completed review/,
	);
});

test("serial supersede preserves full roster, findings, vacancies and counters with exact current individual stop proof", (t) => {
	const f = fixture(t);
	f.open();
	const code = bind(f, "code");
	submit(f, code, "findings", [finding("risk")]);
	bind(f, "trace");
	f.invoke("review-format-retry", { id: "trace", newWorker: "formatted-trace", reason: "schema" });
	const next = f.advance();
	for (const ids of [
		["native-code"],
		["native-code", "native-trace"],
		["native-code", "formatted-trace", "vacant-quality"],
	])
		f.refusal(() => f.supersede({ stopped: stopped(f, ids) }), /stopped proof/);
	f.refusal(() => f.supersede({ stopped: null }), /stopped proof/);
	f.refusal(
		() =>
			f.supersede({
				reviewers: roles.slice(0, 4).map(({ id }) => ({ id, worker: null })),
				stopped: stopped(f, ["native-code", "formatted-trace"]),
			}),
		/roles must match/,
	);
	f.refusal(
		() =>
			f.supersede({
				reviewers: roles.map(({ id }) => ({ id, worker: `eager-${id}` })),
				stopped: stopped(f, ["native-code", "formatted-trace"]),
			}),
		/match review mode/,
	);
	f.supersede({ stopped: stopped(f, ["native-code", "formatted-trace"]) });
	const a = f.state().active;
	assert.equal(a.head, next);
	assert.equal(a.wave.mode, "serial");
	assert.equal(a.wave.reviewers.length, 5);
	assert.ok(a.wave.reviewers.every((r) => r.worker === null && r.packet === null));
	assert.deepEqual(a.supersedeHistory[0].vacant, ["quality", "security", "infrastructure"]);
	assert.deepEqual(a.obligations[0].findings, ["code/risk"]);
	assert.equal(a.waveHistory[0].reviewers[0].packet.findings[0].id, "risk");
	assert.deepEqual(a.formatRetries, ["obsolete/trace"]);
	assert.equal(a.remediationWaves, 0);
	assert.equal(a.rulings, 0);
	f.refusal(() => bind(f, "code", "native-code"), /fresh reviewer/);
	f.refusal(
		() => f.invoke("review-submit", { packet: packet(code, f.base) }),
		/no actual worker binding/,
	);
	f.refusal(() => f.invoke("aggregate"), /missing\/blocked/);
	allFive(f, "fresh-");
	f.invoke("aggregate");
	assert.equal(f.state().active.wave.reviewers.length, 5);
	assert.deepEqual(f.state().active.obligations, []);
	assert.deepEqual(f.state().active.supersedeHistory[0].disposition, { wave: "fresh", head: next });
});

test("all-vacant supersede needs no fabricated stopped sessions and retains all five roles", (t) => {
	const f = fixture(t);
	f.open();
	f.advance();
	f.refusal(() => f.supersede({ stopped: stopped(f, ["invented"]) }), /only for required/);
	f.supersede({});
	assert.deepEqual(
		f.state().active.supersedeHistory[0].vacant,
		roles.map((r) => r.id),
	);
	assert.equal(f.state().active.wave.reviewers.length, 5);
});

test("owner replacement requires actual bound descendants and never vacancy identities", (t) => {
	const f = fixture(t);
	f.open();
	bind(f, "code");
	const replace = (ids) =>
		f.invoke("replace", { newOwner: owner, newWorker: "new-story", stopped: stopped(f, ids) });
	f.refusal(() => replace(["story-owner"]), /missing native stopped proof/);
	replace(["story-owner", "native-code"]);
	assert.equal(f.state().active.reconcileRequired, true);
	f.refusal(() => bind(f, "trace"), /reconcile native ownership/);
	f.refusal(() => reviewSchema(f.root, request, "code"), /reconcile native ownership/);
	assert.equal(f.state().active.wave.reviewers.length, 5);
});

test("original parallel API and schemas keep worker-bound slots and reject serial rebinding", (t) => {
	const f = fixture(t);
	const reviewers = roles.map(({ id }) => ({ id, worker: `parallel-${id}` }));
	validate(
		{ owner, revision: f.state().revision, wave: "parallel", reviewers },
		schemas["review-open"],
	);
	f.invoke("review-open", { wave: "parallel", reviewers });
	f.refusal(() => bind(f, "code", "new-code"), /requires a serial/);
	for (const reviewer of reviewers) submit(f, reviewer);
	f.invoke("aggregate");
	assert.equal(f.state().active.wave.aggregated, true);
	assert.equal(f.state().active.wave.mode, undefined);
});
