// Merged worktree & branch retirement runner — implementation for
// scripts/dev/cleanup-merged-worktrees.sh.
//
// The gate (scripts/gates/check-worktree-retirement.sh) judges; this runner
// retires. Both consume the SAME engine (scripts/gates/lib/worktree-retirement.mjs)
// so the tool that fixes a red guardrail can never disagree with the guardrail.
//
// Safety model (fail-closed, never force past real work):
//   - Only <primary>/.worktrees/* is considered. Out-of-policy placements are
//     reported and left alone (a container must never prune a host checkout).
//   - Only copies whose commits are ALL ancestors of origin/main are retired.
//     Anything unmerged is preserved and named.
//   - A merged copy holding tracked edits or real untracked files is BLOCKED,
//     never deleted: unrecovered work must be seen by a human. The one allowed
//     untracked entry is the harness's `.agents` skills symlink (generated
//     installer state), which is removed by name BEFORE the plain
//     `git worktree remove` — so the runner never needs `--force`.
//   - Local branches are deleted with `git branch -d` (safe delete). The remote
//     branch is deleted by exact name only after the same ancestry proof.
//   - DRY RUN by default. `--apply` performs the retirement.
//
// Usage:
//   cleanup-merged-worktrees.sh              (dry run: report only)
//   cleanup-merged-worktrees.sh --apply      (retire merged copies)
//   cleanup-merged-worktrees.sh --apply --keep-remote
//   cleanup-merged-worktrees.sh --verify     (exit non-zero if anything merged
//                                             is still present; post-merge ritual)
//   cleanup-merged-worktrees.sh --selftest   (scratch-repo behaviour proof)
import fs from "node:fs";
import path from "node:path";
import {
	collectState,
	git,
	isMerged,
	makeFixture,
	PROTECTED_BRANCHES,
	residueAt,
} from "../../gates/lib/worktree-retirement.mjs";

const RUNNER = "cleanup-merged-worktrees";
/** Generated installer state that never counts as unrecovered work. */
const HARNESS_SYMLINK = ".agents";

function parseArgs(argv) {
	const parsed = { apply: false, verify: false, selftest: false, keepRemote: false, root: null };
	for (const arg of argv) {
		if (arg === "--apply") parsed.apply = true;
		else if (arg === "--verify") parsed.verify = true;
		else if (arg === "--selftest") parsed.selftest = true;
		else if (arg === "--keep-remote") parsed.keepRemote = true;
		else if (!arg.startsWith("--") && parsed.root === null) parsed.root = arg;
	}
	return parsed;
}

/**
 * Remove the harness symlink by name when it is the only untracked entry, then
 * remove the worktree without `--force`. Returns a result the caller reports.
 */
function removeWorktree(root, entry, apply) {
	const residue = residueAt(entry.path);
	const blockers = residue.blockers;
	const harnessPresent = residue.lines.some(
		(line) =>
			line.startsWith("?? ") &&
			path.basename(line.replace(/^\?\?\s+/, "").replace(/\/$/, "")) === HARNESS_SYMLINK,
	);
	if (blockers.length > 0) {
		return {
			ok: false,
			skipped: `holds uncommitted work (${blockers.length} path(s), e.g. ${blockers[0]})`,
		};
	}
	if (!apply) return { ok: true, skipped: null };
	// The `.agents` skills symlink is generated installer state pointing at the
	// primary checkout's shared skills. Plain `git worktree remove` refuses any
	// untracked entry, so drop exactly that path first — then remove WITHOUT
	// --force, keeping the safety net that a real dirty tree still blocks.
	if (harnessPresent) fs.rmSync(path.join(entry.path, HARNESS_SYMLINK), { force: true });
	const removed = git(root, ["worktree", "remove", entry.path]);
	if (removed.status !== 0)
		return { ok: false, skipped: `git worktree remove failed: ${removed.err || removed.out}` };
	return { ok: true, skipped: null };
}

function run(root, { apply, verify, keepRemote }) {
	const state = collectState(root);
	if (state.error) {
		console.error(`VIOLATION: ${RUNNER}: ${state.error}`);
		return 2;
	}

	const judged = state.worktrees.filter((entry) => entry.inProjectRoot && !entry.isPrimary);
	// Branches owned by a copy that is still in flight or carries no change are
	// that copy's business: neither the branch nor its remote ref is residue.
	const protectedOwners = new Set(
		judged
			.filter((entry) => entry.inProgress || entry.alignedWithMain)
			.map((entry) => entry.branch)
			.filter(Boolean),
	);
	const outOfPolicy = state.worktrees.filter((entry) => !entry.inProjectRoot && !entry.isPrimary);
	const actions = [];
	const blocked = [];
	let retiredWorktrees = 0;
	let retiredLocal = 0;
	let retiredRemote = 0;

	// --- merged worktrees ------------------------------------------------------
	for (const entry of judged) {
		if (!entry.exists || !entry.merged) continue;
		// In-flight work is never retirement-owed; a copy sitting exactly on
		// origin/main's tip carries no change at all. Both are left alone — the
		// in-progress one is named for the operator.
		if (entry.alignedWithMain) continue;
		if (entry.inProgress) {
			blocked.push(
				`worktree ${entry.rel}: holds uncommitted work (${entry.blockers.length} path(s)) — commit, stash, or discard deliberately`,
			);
			continue;
		}
		const label = `worktree ${entry.rel}`;
		const result = removeWorktree(root, entry, apply);
		if (!result.ok) {
			blocked.push(`${label}: ${result.skipped}`);
			continue;
		}
		retiredWorktrees += 1;
		actions.push(
			`${apply ? "retired" : "would retire"} ${label}${entry.branch ? ` [${entry.branch}]` : " [detached HEAD]"}`,
		);
	}

	// --- merged local branches -------------------------------------------------
	const attached = new Set(judged.map((entry) => entry.branch).filter(Boolean));
	for (const branch of state.localBranches) {
		if (PROTECTED_BRANCHES.has(branch.name) || !branch.merged) continue;
		if (branch.foreignNamespace) continue; // checked out in another path namespace
		if (attached.has(branch.name)) continue; // deleted with its worktree below
		if (!apply) {
			retiredLocal += 1;
			actions.push(`would delete branch "${branch.name}"`);
			continue;
		}
		const deleted = git(root, ["branch", "-d", branch.name]);
		if (deleted.status !== 0) {
			blocked.push(`branch "${branch.name}": ${deleted.err || deleted.out}`);
			continue;
		}
		retiredLocal += 1;
		actions.push(`deleted branch "${branch.name}"`);
	}

	// Branches attached to retired merged worktrees are now free to delete.
	if (apply) {
		for (const entry of judged) {
			if (!entry.branch || !entry.merged || PROTECTED_BRANCHES.has(entry.branch)) continue;
			if (!state.localBranches.some((branch) => branch.name === entry.branch && branch.merged))
				continue;
			if (!fs.existsSync(entry.path)) {
				const deleted = git(root, ["branch", "-d", entry.branch]);
				if (deleted.status === 0) {
					retiredLocal += 1;
					actions.push(`deleted branch "${entry.branch}"`);
				}
			}
		}
	}

	// --- merged remote branches ------------------------------------------------
	for (const branch of state.remoteBranches) {
		if (!branch.merged) continue;
		if (keepRemote) continue;
		if (protectedOwners.has(branch.name)) continue;
		if (!apply) {
			retiredRemote += 1;
			actions.push(`would delete remote branch "origin/${branch.name}"`);
			continue;
		}
		const deleted = git(root, ["push", "origin", "--delete", branch.name]);
		if (deleted.status !== 0) {
			blocked.push(`remote branch "origin/${branch.name}": ${deleted.err || deleted.out}`);
			continue;
		}
		retiredRemote += 1;
		actions.push(`deleted remote branch "origin/${branch.name}"`);
	}

	for (const action of actions) console.log(`  ${action}`);
	for (const entry of outOfPolicy) {
		console.log(
			`  out-of-policy worktree left alone: ${entry.path}${entry.exists ? "" : " (missing)"}`,
		);
	}
	for (const entry of blocked) console.error(`  BLOCKED ${entry}`);

	const remaining = collectState(root);
	const remainingViolations = remaining.error ? [remaining.error] : collectMerged(remaining);
	console.log(
		`${RUNNER}: ${apply ? "apply" : "dry-run"} mergedWorktrees=${retiredWorktrees} localBranches=${retiredLocal} remoteBranches=${retiredRemote} outOfPolicy=${outOfPolicy.length} blocked=${blocked.length} remaining=${remainingViolations.length}`,
	);

	if (blocked.length > 0) {
		console.error(
			`VIOLATION: ${RUNNER}: ${blocked.length} merged cop(ies) could not be retired — resolve the named uncommitted work or delete deliberately`,
		);
		return 1;
	}
	if (verify && remainingViolations.length > 0) {
		for (const violation of remainingViolations)
			console.error(`VIOLATION: ${RUNNER}: ${violation}`);
		return 1;
	}
	if (!apply && remainingViolations.length > 0) {
		console.log(`${RUNNER}: run with --apply to retire the copies listed above`);
	}
	return 0;
}

/** Merged-but-present shapes, for the post-run and --verify counts. */
function collectMerged(state) {
	const violations = [];
	const judged = state.worktrees.filter((entry) => entry.inProjectRoot && !entry.isPrimary);
	const protectedOwners = new Set(
		judged
			.filter((entry) => entry.inProgress || entry.alignedWithMain)
			.map((entry) => entry.branch)
			.filter(Boolean),
	);
	for (const entry of judged) {
		if (!entry.exists || !entry.merged) continue;
		if (entry.inProgress || entry.alignedWithMain) continue;
		violations.push(`merged worktree still present: ${entry.rel}`);
	}
	const attached = new Set(judged.map((entry) => entry.branch).filter(Boolean));
	for (const branch of state.localBranches) {
		if (PROTECTED_BRANCHES.has(branch.name) || !branch.merged) continue;
		if (branch.foreignNamespace) continue;
		if (attached.has(branch.name) || protectedOwners.has(branch.name)) continue;
		violations.push(`merged branch still present: ${branch.name}`);
	}
	for (const branch of state.remoteBranches) {
		if (!branch.merged || protectedOwners.has(branch.name)) continue;
		violations.push(`merged remote branch still present: origin/${branch.name}`);
	}
	return violations;
}

/**
 * Behavioural selftest against real scratch repositories (local bare origin,
 * no network). Pins the safety arms, not just the happy path.
 */
function selftest() {
	const cases = [];
	const record = (name, ok, detail) => cases.push({ name, ok, detail });

	const withFixture = (run) => {
		const fixture = makeFixture();
		try {
			return run(fixture);
		} finally {
			fixture.cleanup();
		}
	};

	// 1. Dry run retires nothing.
	record(
		"dry run mutates nothing",
		withFixture((fixture) => {
			const branch = fixture.branch("feature/merged-dry", { merged: true, published: true });
			const worktree = fixture.worktree("merged-dry", branch);
			const code = capture(() =>
				run(fixture.repo, { apply: false, verify: false, keepRemote: false }),
			);
			const intact =
				fs.existsSync(worktree) &&
				isMerged(fixture.repo, branch) &&
				git(fixture.repo, ["rev-parse", "--verify", `refs/heads/${branch}`]).status === 0;
			return { ok: code === 0 && intact, detail: `exit=${code} intact=${intact}` };
		}),
	);

	// 2. Apply retires a merged clean copy: worktree + local + remote gone.
	record(
		"apply retires merged copy",
		withFixture((fixture) => {
			const branch = fixture.branch("feature/merged-apply", { merged: true, published: true });
			const worktree = fixture.worktree("merged-apply", branch);
			const code = capture(() =>
				run(fixture.repo, { apply: true, verify: false, keepRemote: false }),
			);
			const worktreeGone = !fs.existsSync(worktree);
			const localGone =
				git(fixture.repo, ["rev-parse", "--verify", `refs/heads/${branch}`]).status !== 0;
			const remoteGone =
				git(fixture.repo, ["rev-parse", "--verify", `refs/remotes/origin/${branch}`]).status !== 0;
			return {
				ok: code === 0 && worktreeGone && localGone && remoteGone,
				detail: `exit=${code} worktreeGone=${worktreeGone} localGone=${localGone} remoteGone=${remoteGone}`,
			};
		}),
	);

	// 3. Unmerged work survives apply (never delete unrecovered work).
	record(
		"apply preserves unmerged work",
		withFixture((fixture) => {
			const branch = fixture.branch("feature/live", { published: true });
			const worktree = fixture.worktree("live", branch);
			capture(() => run(fixture.repo, { apply: true, verify: false, keepRemote: false }));
			const kept =
				fs.existsSync(worktree) &&
				git(fixture.repo, ["rev-parse", "--verify", `refs/heads/${branch}`]).status === 0;
			return { ok: kept, detail: `preserved=${kept}` };
		}),
	);

	// 4. Uncommitted work in a merged copy blocks retirement, non-zero.
	record(
		"residue blocks retirement",
		withFixture((fixture) => {
			const branch = fixture.branch("feature/dirty", { merged: true });
			const worktree = fixture.worktree("dirty", branch);
			fs.writeFileSync(path.join(worktree, "unsaved.txt"), "work in progress\n");
			const code = capture(() =>
				run(fixture.repo, { apply: true, verify: false, keepRemote: false }),
			);
			const kept = fs.existsSync(worktree) && fs.existsSync(path.join(worktree, "unsaved.txt"));
			return { ok: code === 1 && kept, detail: `exit=${code} preserved=${kept}` };
		}),
	);

	// 5. --verify fails while a merged copy is still present, passes after apply.
	record(
		"verify red then green",
		withFixture((fixture) => {
			const branch = fixture.branch("feature/verify", { merged: true });
			fixture.worktree("verify", branch);
			const before = capture(() =>
				run(fixture.repo, { apply: false, verify: true, keepRemote: true }),
			);
			capture(() => run(fixture.repo, { apply: true, verify: false, keepRemote: true }));
			const after = capture(() =>
				run(fixture.repo, { apply: false, verify: true, keepRemote: true }),
			);
			return { ok: before === 1 && after === 0, detail: `before=${before} after=${after}` };
		}),
	);

	// 6. --keep-remote leaves published merged branches alone.
	record(
		"keep-remote preserves published branches",
		withFixture((fixture) => {
			const branch = fixture.branch("feature/keep-remote", { merged: true, published: true });
			capture(() => run(fixture.repo, { apply: true, verify: false, keepRemote: true }));
			const remoteKept =
				git(fixture.repo, ["rev-parse", "--verify", `refs/remotes/origin/${branch}`]).status === 0;
			return { ok: remoteKept, detail: `remoteKept=${remoteKept}` };
		}),
	);

	// 7. Out-of-policy worktrees are never touched.
	record(
		"out-of-policy worktrees untouched",
		withFixture((fixture) => {
			const branch = fixture.branch("feature/host", { merged: true });
			const elsewhere = path.join(fixture.scratch, "host-namespace");
			git(fixture.repo, ["worktree", "add", elsewhere, branch]);
			capture(() => run(fixture.repo, { apply: true, verify: false, keepRemote: true }));
			const kept = fs.existsSync(elsewhere);
			return { ok: kept, detail: `kept=${kept}` };
		}),
	);

	// 8. Harness symlink residue alone never blocks retirement.
	record(
		"harness symlink never blocks",
		withFixture((fixture) => {
			const branch = fixture.branch("feature/harness", { merged: true });
			const worktree = fixture.worktree("harness", branch);
			fs.symlinkSync(fixture.repo, path.join(worktree, HARNESS_SYMLINK));
			const code = capture(() =>
				run(fixture.repo, { apply: true, verify: false, keepRemote: true }),
			);
			const gone = !fs.existsSync(worktree);
			return { ok: code === 0 && gone, detail: `exit=${code} retired=${gone}` };
		}),
	);

	let failed = 0;
	for (const testCase of cases) {
		const ok = testCase.ok.ok ?? testCase.ok;
		const detail = testCase.ok.detail ?? "";
		if (!ok) failed += 1;
		console.log(`${ok ? "✓" : "✗"} ${testCase.name}${detail ? ` (${detail})` : ""}`);
	}
	console.log(`${RUNNER} selftest: checked=${cases.length} failed=${failed}`);
	if (failed > 0 || cases.length !== 8) {
		console.error(
			`VIOLATION: ${RUNNER}: selftest: ${failed} case(s) failed (checked=${cases.length}, expected=8)`,
		);
		process.exit(1);
	}
}

/** Capture a run's exit code without its stdout polluting the selftest log. */
function capture(run) {
	const log = console.log;
	const error = console.error;
	console.log = () => {};
	console.error = () => {};
	try {
		return run();
	} finally {
		console.log = log;
		console.error = error;
	}
}

function main(argv) {
	const options = parseArgs(argv);
	if (options.selftest) return selftest();
	const root = path.resolve(options.root ?? path.resolve(import.meta.dirname, "..", "..", ".."));
	const code = run(root, options);
	process.exit(code);
}

main(process.argv.slice(2));
