import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { reviewSchema, run } from "../implementation-loop.mjs";
import { digest, git, load, readArchive } from "../implementation-loop-store.mjs";

// Independent fixture: real Git history and dedicated story worktree, no state
// injection. Every boundary below is reached through public lifecycle commands.
function fixture(t) {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), "loop015-limits-"));
	t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
	const root = path.join(dir, "repo"),
		worktree = path.join(dir, "story");
	fs.mkdirSync(root);
	git(root, "init", "-q", "-b", "main");
	git(root, "config", "user.name", "Loop Boundary Test");
	git(root, "config", "user.email", "loop-boundary@example.invalid");
	for (const [name, text] of Object.entries({
		".gitignore": "evidence/\n",
		"app.txt": "initial\n",
		"acceptance.md": "AC1: atomic save and bounded retry\n",
		"transitions.md": "ready | save | committed | rollback\n",
		"4-4-story.md": "Status: review\n",
	}))
		fs.writeFileSync(path.join(root, name), text);
	git(root, "add", ".");
	git(root, "commit", "-qm", "base");
	const base = git(root, "rev-parse", "HEAD");
	git(root, "update-ref", "refs/remotes/origin/main", base);
	git(root, "worktree", "add", "-qb", "codex/boundary-story", worktree);
	fs.mkdirSync(path.join(root, "evidence"));
	fs.writeFileSync(
		path.join(root, "evidence", "execution.json"),
		'{"tests":1,"suites":1,"result":"pass"}\n',
	);
	let revision = 0,
		owner = "/root/Boundary-Epic",
		serial = 0;
	const request = "boundary-epic-4";
	const state = () => load(root, request);
	const head = () => git(worktree, "rev-parse", "HEAD");
	const artifact = (name, where = worktree) => ({
		path: name,
		sha256: digest(fs.readFileSync(path.join(where, name))),
	});
	const evidence = artifact("evidence/execution.json", root);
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
	const start = (resume = null) => {
		invoke("init", {
			owner,
			executor: "codex",
			target: { kind: "epic", id: "4" },
			stories: ["4.4"],
			selectionSha: base,
		});
		invoke("claim", {
			story: "4.4",
			worker: "/root/Boundary-Story",
			head: base,
			base,
			branch: "codex/boundary-story",
			worktree,
			routes: [{ name: "primary-high", model: "gpt-5.6-sol", effort: "high" }],
			dependencies: [],
			resume,
		});
	};
	const phase = (name) =>
		invoke("checkpoint", {
			head: head(),
			phase: name,
			note: "Independent boundary fixture verified current source",
		});
	const ready = () =>
		invoke("readiness", {
			scopeApproved: true,
			concurrency: true,
			acceptanceMap: artifact("acceptance.md"),
			transitionTable: artifact("transitions.md"),
		});
	const reachReview = () => {
		ready();
		for (const p of ["strategy", "brief", "atdd", "implementation", "automation", "review"])
			phase(p);
	};
	const review = (hasFinding = false) => {
		const number = ++serial,
			worker = `/root/Boundary-Review-${number}`;
		invoke("review-open", { wave: `wave-${number}`, reviewers: [{ id: "code", worker }] });
		const findings = hasFinding
			? [
					{
						id: "atomic-save",
						invariant: "save commits atomically",
						severity: "MEDIUM",
						origin: "story-introduced",
						blocking: true,
						reachability: "save after edit",
						affectedPaths: ["app.txt"],
						rootCause: "write ordering",
						siblingCases: ["cancel", "retry"],
						provingCheck: "atomic-save transition assertion",
						citations: [{ path: "app.txt", line: 1 }],
					},
				]
			: [];
		invoke("review-submit", {
			packet: {
				id: "code",
				head: head(),
				worker,
				status: hasFinding ? "findings" : "clean",
				findings,
				artifacts: [],
				blockedReason: null,
			},
		});
		invoke("aggregate");
	};
	const remediate = () => {
		phase("remediation");
		phase("revalidation");
		phase("review");
	};
	const receipt = (p, id = `${p}-${++serial}`) =>
		invoke("receipt", {
			id,
			phase: p,
			head: head(),
			command: "scripts/dev/test-loop.sh",
			impact: { paths: ["."], contracts: [], environment: "e".repeat(64) },
			tests: 1,
			suites: 1,
			result: "pass",
			reason: null,
			evidence,
		});
	const toRuling = () => {
		phase("sync");
		invoke("synchronize", { head: head(), base: git(root, "rev-parse", "origin/main") });
		phase("validation");
		for (const p of ["readiness", "atdd", "implementation", "automation", "validation"]) receipt(p);
		phase("ruling");
	};
	const accept = () => invoke("ruling", { verdict: "accept", head: head(), packet: evidence });
	const finish = ({ differentTree = false } = {}) => {
		const candidate = head();
		phase("merge");
		if (differentTree) {
			fs.writeFileSync(path.join(worktree, "app.txt"), "unreviewed landing\n");
			git(worktree, "add", "app.txt");
			git(worktree, "commit", "-qm", "different landing tree");
		} else {
			const tree = git(root, "rev-parse", `${candidate}^{tree}`);
			const landed = git(root, "commit-tree", tree, "-p", base, "-m", `rebase landing ${++serial}`);
			assert.notEqual(landed, candidate);
			git(worktree, "reset", "--hard", landed);
		}
		const landed = head();
		phase("postmerge");
		receipt("postmerge", "postmerge-executed");
		phase("bookkeeping");
		fs.writeFileSync(path.join(worktree, "4-4-story.md"), "Status: done\n");
		git(worktree, "add", "4-4-story.md");
		git(worktree, "commit", "-qm", "terminal story record");
		const bookkeeping = head();
		git(root, "update-ref", "refs/remotes/origin/main", bookkeeping);
		phase("complete");
		const completion = {
			pr: 444,
			candidate,
			landed,
			main: bookkeeping,
			doneRecord: artifact("4-4-story.md"),
			postmergeReceipt: "postmerge-executed",
			bookkeeping,
			cleanup: "safely-deferred",
			cleanupReason: "Fixture retains owned worktree until terminal archive assertions finish",
		};
		return { completion, candidate, landed, bookkeeping };
	};
	return {
		root,
		worktree,
		base,
		request,
		invoke,
		state,
		head,
		artifact,
		evidence,
		start,
		phase,
		ready,
		reachReview,
		review,
		remediate,
		receipt,
		toRuling,
		accept,
		finish,
	};
}

test("a surviving obligation after ten completed remediation waves cannot start wave eleven", (t) => {
	const f = fixture(t);
	f.start();
	f.reachReview();
	f.review(true);
	for (let wave = 1; wave <= 10; wave++) {
		f.remediate();
		f.review(true);
		assert.equal(f.state().active.remediationWaves, wave);
	}
	assert.throws(() => f.phase("remediation"), /bound exhausted/);
	assert.throws(() => f.phase("sync"), /not clear/);
	assert.equal(f.state().active.remediationWaves, 10);
	assert.equal(f.state().active.obligations.length, 1);
});

test("a clean tenth remediation wave remains eligible and completes with counters archived", (t) => {
	const f = fixture(t);
	f.start();
	f.reachReview();
	f.review(true);
	for (let wave = 1; wave <= 10; wave++) {
		f.remediate();
		f.review(wave !== 10);
	}
	assert.equal(f.state().active.remediationWaves, 10);
	f.toRuling();
	f.accept();
	const { completion, bookkeeping } = f.finish();
	f.invoke("complete-story", completion);
	f.invoke("finish", { main: bookkeeping, retrospective: null });
	assert.equal(f.state().finished, true);
	const archive = readArchive(f.root, f.state().completed[0].archive);
	assert.equal(archive.remediationWaves, 10);
	assert.equal(archive.waveHistory.length, 11);
});

test("three completed rejecting rulings exhaust further release attempts without a reset", (t) => {
	const f = fixture(t);
	f.start();
	f.reachReview();
	f.review();
	for (let ruling = 1; ruling <= 3; ruling++) {
		f.toRuling();
		f.invoke("ruling", { verdict: "do-not-merge", head: f.head(), packet: f.evidence });
		assert.equal(f.state().active.rulings, ruling);
		if (ruling < 3) {
			f.remediate();
			f.review();
		}
	}
	assert.throws(
		() => f.invoke("ruling", { verdict: "accept", head: f.head(), packet: f.evidence }),
		/bound/,
	);
	assert.throws(() => f.phase("merge"), /accepted/);
	assert.throws(() => f.phase("remediation"), /bound/);
	assert.equal(f.state().active.rulings, 3);
});

test("hash-bound legacy JSON counters and formatting history survive claim and completion", (t) => {
	const f = fixture(t);
	const counters = { remediationWaves: 9, rulings: 2, formatRetries: ["legacy-wave/code"] };
	fs.writeFileSync(path.join(f.root, "evidence", "legacy.json"), JSON.stringify(counters));
	const source = f.artifact("evidence/legacy.json", f.root);
	f.start({ source, counters });
	assert.deepEqual(f.state().active.formatRetries, counters.formatRetries);
	assert.equal(f.state().active.remediationWaves, 9);
	assert.equal(f.state().active.rulings, 2);
	f.reachReview();
	f.review();
	f.toRuling();
	f.accept();
	const { completion } = f.finish();
	f.invoke("complete-story", completion);
	const archive = readArchive(f.root, f.state().completed[0].archive);
	assert.equal(archive.remediationWaves, 9);
	assert.equal(archive.rulings, 3);
	assert.deepEqual(archive.formatRetries, counters.formatRetries);
	assert.deepEqual(archive.resume, { source, counters });
	assert.deepEqual(JSON.parse(fs.readFileSync(path.join(f.root, source.path))), counters);
});

test("legacy exhausted or contradicted counters refuse a new active claim", (t) => {
	for (const [label, counters, supplied] of [
		["ten-waves", { remediationWaves: 10, rulings: 0, formatRetries: [] }, null],
		["three-rulings", { remediationWaves: 0, rulings: 3, formatRetries: [] }, null],
		[
			"counter-reset",
			{ remediationWaves: 4, rulings: 1, formatRetries: ["old/code"] },
			{ remediationWaves: 0, rulings: 0, formatRetries: [] },
		],
	]) {
		const f = fixture(t);
		fs.writeFileSync(path.join(f.root, "evidence", `${label}.json`), JSON.stringify(counters));
		assert.throws(
			() =>
				f.start({
					source: f.artifact(`evidence/${label}.json`, f.root),
					counters: supplied || counters,
				}),
			/exhausted|counters differ/,
		);
		assert.equal(f.state().active, null);
	}
});

test("a different rebase commit with the accepted tree lands; a changed tree fails closed", (t) => {
	for (const differentTree of [false, true]) {
		const f = fixture(t);
		f.start();
		f.reachReview();
		f.review();
		f.toRuling();
		f.accept();
		const { completion, candidate, landed } = f.finish({ differentTree });
		assert.notEqual(candidate, landed);
		if (differentTree) {
			assert.throws(() => f.invoke("complete-story", completion), /landing tree differs/);
			assert.equal(f.state().completed.length, 0);
			assert.ok(f.state().active);
		} else {
			f.invoke("complete-story", completion);
			assert.equal(f.state().completed[0].candidate, candidate);
			assert.equal(f.state().completed[0].landed, landed);
		}
	}
});

test("stopped story-only replacement retains the epic owner and resumes the same workflow", (t) => {
	const f = fixture(t);
	f.start();
	f.ready();
	for (const p of ["strategy", "brief", "atdd", "implementation"]) f.phase(p);
	f.invoke("worker-start", {
		worker: "/root/Boundary-Implementation",
		phase: "implementation",
		route: "primary-high",
	});
	const originalOwner = f.state().owner;
	const stopped = {
		executor: "codex",
		observer: "native session tree",
		sessions: [
			{ id: "/root/Boundary-Story", status: "stopped" },
			{ id: "/root/Boundary-Implementation", status: "cancelled" },
		],
		evidence: f.evidence,
	};
	f.invoke("replace", {
		newOwner: originalOwner,
		newWorker: "/root/Boundary-Story-Replacement",
		stopped,
	});
	assert.equal(f.state().owner, originalOwner);
	assert.equal(f.state().active.phase, "implementation");
	assert.equal(f.state().active.worker, "/root/Boundary-Story-Replacement");
	assert.throws(() => f.phase("automation"), /reconcile/);
	f.phase("implementation");
	f.phase("automation");
	f.phase("review");
	f.review();
	f.toRuling();
	f.accept();
	const { completion, bookkeeping } = f.finish();
	f.invoke("complete-story", completion);
	f.invoke("finish", { main: bookkeeping, retrospective: null });
	assert.equal(f.state().finished, true);
	assert.equal(f.state().owner, originalOwner);
	assert.equal(readArchive(f.root, f.state().completed[0].archive).worker, "/root/Boundary-Story-Replacement");
});

test("pending review context replacement regenerates native binding without a formatting retry", (t) => {
	const f = fixture(t);
	f.start();
	f.reachReview();
	f.invoke("review-open", {
		wave: "context-wave",
		reviewers: [{ id: "code", worker: "/root/Review-Before-Loss" }],
	});
	const stopped = {
		executor: "codex",
		observer: "native session tree",
		sessions: [{ id: "/root/Review-Before-Loss", status: "stopped" }],
		evidence: f.evidence,
	};
	f.invoke("review-resume", { id: "code", newWorker: "/root/Review-After-Loss", stopped });
	assert.equal(
		reviewSchema(f.root, f.request, "code").properties.worker.const,
		"/root/Review-After-Loss",
	);
	assert.deepEqual(f.state().active.formatRetries, []);
	f.invoke("review-submit", {
		packet: {
			id: "code",
			head: f.head(),
			worker: "/root/Review-After-Loss",
			status: "clean",
			findings: [],
			artifacts: [],
			blockedReason: null,
		},
	});
	f.invoke("aggregate");
	f.toRuling();
	f.accept();
	const { completion } = f.finish();
	f.invoke("complete-story", completion);
	assert.deepEqual(readArchive(f.root, f.state().completed[0].archive).formatRetries, []);
});
