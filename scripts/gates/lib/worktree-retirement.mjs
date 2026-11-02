// Worktree & branch retirement — shared engine for
// scripts/gates/check-worktree-retirement.sh and
// scripts/dev/cleanup-merged-worktrees.sh.
//
// Founder instruction 2026-11-02: "ensure that project guardrails ensure that
// all temporary worktrees and branches are cleaned up after their content has
// been merged into main".
//
// The standing project-change workflow creates one short-lived branch in one
// dedicated worktree per change, and the implementation loop creates one per
// story. Merging a PR does not retire that copy on its own: the branch lingers
// locally and on the remote, and the directory lingers on disk looking like
// live work. Merging is not finishing; RETIRING is.
//
// The judge is deliberately REGISTRY-FREE. A hand-maintained list of copies
// rots: every new worktree has to be declared, every retirement has to be
// deleted by hand, and a forgotten entry silently disables the guardrail. The
// live git state IS the registry, and the proof is the ancestry of the SHA:
//
//   merged  every commit the copy carries is already an ancestor of
//           origin/main. There is nothing left to preserve: the content is on
//           main, so the copy must go.
//   active  some commit is NOT an ancestor of origin/main. The copy holds
//           unrecovered work and must stay; deleting it would destroy work.
//
// Never infer landed-ness from PR state alone. A squash or rebase merge
// rewrites the commits, so the branch SHA stops being an ancestor even though
// the work landed — such a copy stays ACTIVE (fail-closed: never delete what
// ancestry cannot prove) until the branch is reconciled onto main. The repo's
// merge-commit policy is what keeps retirement provable.
//
// Placement: only `<primary>/.worktrees/*` is judged. That is the contract
// named in AGENTS.md. Worktrees registered from another path namespace (host
// checkouts seen from inside the container) are reported as out-of-policy and
// left alone — "use Git in the same path namespace as the tools operating the
// checkout" — a container must never prune a host's live checkout.

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export const WORKTREE_ROOT = ".worktrees";
export const PROTECTED_BRANCHES = new Set(["main", "HEAD"]);

/** Harness/installer residue that never blocks retirement (generated state). */
const HARNESS_RESIDUE = new Set([".agents"]);

/** Run git in `cwd`; never throws. */
export function git(cwd, args, io = {}) {
	const runner = io.spawnSync ?? spawnSync;
	const result = runner("git", ["-C", cwd, ...args], {
		encoding: "utf8",
		env: { ...process.env, ...(io.env ?? {}) },
	});
	return {
		status: result.status ?? 1,
		out: (result.stdout ?? "").trim(),
		err: (result.stderr ?? "").trim(),
	};
}

/** Parse `git worktree list --porcelain`. */
export function parseWorktrees(porcelain) {
	const items = [];
	let current = null;
	for (const line of porcelain.split("\n")) {
		if (line.startsWith("worktree ")) {
			if (current) items.push(current);
			current = { path: line.slice("worktree ".length), head: null, branch: null, detached: false };
		} else if (!current) {
		} else if (line.startsWith("HEAD ")) {
			current.head = line.slice("HEAD ".length);
		} else if (line.startsWith("branch ")) {
			current.branch = line.slice("branch ".length).replace(/^refs\/heads\//, "");
		} else if (line === "detached") {
			current.detached = true;
		}
	}
	if (current) items.push(current);
	return items;
}

/**
 * Dirty state of a checkout. Harness residue (the `.agents` skills symlink) is
 * generated installer state and never preserved by a checkout, so it is the one
 * allowed untracked entry. Everything else — tracked edits and real untracked
 * files — blocks retirement: unrecovered work must be seen, never discarded
 * silently.
 */
export function residueAt(checkoutPath, io = {}) {
	const status = git(checkoutPath, ["status", "--porcelain"], io);
	if (status.status !== 0) {
		return { blockers: [`git status failed: ${status.err || "(no stderr)"}`], lines: [] };
	}
	const lines = status.out === "" ? [] : status.out.split("\n");
	const blockers = lines.filter((line) => {
		const trimmed = line.replace(/^\?\?\s+/, "").replace(/\/$/, "");
		return !(line.startsWith("?? ") && HARNESS_RESIDUE.has(path.basename(trimmed)));
	});
	return { blockers, lines };
}

/** Is `ref` an ancestor of origin/main? The only merge proof used. */
export function isMerged(cwd, ref, io = {}) {
	return git(cwd, ["merge-base", "--is-ancestor", ref, "origin/main"], io).status === 0;
}

/**
 * The live retirement state of a repository.
 *
 * Returns every checkout and branch with its proven merge status plus the
 * out-of-policy worktrees that must never be touched from this namespace.
 */
export function collectState(root, io = {}) {
	const common = git(root, ["rev-parse", "--path-format=absolute", "--git-common-dir"], io);
	if (common.status !== 0) {
		return { error: `not a git repository: ${root} (${common.err || "no git dir"})` };
	}
	const primary = path.dirname(common.out);
	const originMain = git(root, ["rev-parse", "--verify", "origin/main"], io);
	if (originMain.status !== 0) {
		return { error: "origin/main does not resolve — fetch it before judging retirement" };
	}
	const listed = git(root, ["worktree", "list", "--porcelain"], io);
	if (listed.status !== 0) {
		return { error: `git worktree list failed: ${listed.err || "(no stderr)"}` };
	}
	const mainTip = git(root, ["rev-parse", "origin/main"], io).out;

	const worktrees = parseWorktrees(listed.out).map((entry) => {
		const relative =
			path.relative(primary, entry.path) === "" ? "." : path.relative(primary, entry.path);
		const rel = relative.split(path.sep).join("/");
		const inProjectRoot = rel.startsWith(`${WORKTREE_ROOT}/`);
		const exists = fs.existsSync(entry.path);
		const merged = entry.head === null ? false : isMerged(root, entry.head, io);
		const residue = exists && merged ? residueAt(entry.path, io) : { blockers: [], lines: [] };
		return {
			path: entry.path,
			rel,
			head: entry.head,
			branch: entry.branch,
			detached: entry.detached,
			isPrimary: rel === ".",
			inProjectRoot,
			exists,
			merged,
			// A copy still carrying uncommitted work is IN PROGRESS: it is never
			// retirement-owed, because removing it would discard work nobody has
			// published. The runner reports it as BLOCKED instead.
			inProgress: residue.blockers.length > 0,
			// A copy whose HEAD IS origin/main's tip carries no change at all: a
			// freshly created checkout (or one already aligned with main), not the
			// residue of a merge. Judging those would turn every new worktree red
			// the moment it is created.
			alignedWithMain: mainTip !== "" && entry.head === mainTip,
			blockers: residue.blockers,
		};
	});

	const localRaw = git(root, ["for-each-ref", "--format=%(refname:short)", "refs/heads"], io);
	// Branches checked out by an out-of-policy worktree belong to another path
	// namespace. This namespace must never delete them: `git branch -d` fails
	// here, and doing it from a container would break a live host checkout.
	const outOfPolicyBranches = new Set(
		worktrees
			.filter((entry) => !entry.inProjectRoot && !entry.isPrimary)
			.map((entry) => entry.branch)
			.filter(Boolean),
	);
	const localBranches = (localRaw.status === 0 ? localRaw.out.split("\n").filter(Boolean) : []).map(
		(name) => ({
			name,
			merged: isMerged(root, name, io),
			foreignNamespace: outOfPolicyBranches.has(name),
		}),
	);

	const remoteRaw = git(
		root,
		["for-each-ref", "--format=%(refname:short)", "refs/remotes/origin"],
		io,
	);
	const remoteBranches = (remoteRaw.status === 0 ? remoteRaw.out.split("\n").filter(Boolean) : [])
		.map((name) => ({ name: name.replace(/^origin\//, ""), merged: isMerged(root, name, io) }))
		.filter((entry) => entry.name !== "main" && entry.name !== "HEAD");

	return { primary, worktrees, localBranches, remoteBranches, outOfPolicyBranches };
}

/**
 * Judge retirement state. Registry-free: anything provably merged and still
 * present is a violation; anything unmerged is protected by construction.
 */
export function judgeState(state) {
	if (state.error)
		return { violations: [state.error], counters: { worktrees: 0, branches: 0, remote: 0 } };
	const violations = [];

	const judged = state.worktrees.filter((entry) => entry.inProjectRoot && !entry.isPrimary);
	const outOfPolicy = state.worktrees.filter((entry) => !entry.inProjectRoot && !entry.isPrimary);
	for (const entry of judged) {
		if (!entry.exists) {
			// A registered copy whose directory is gone is stale metadata; never a
			// retirement failure in itself.
			continue;
		}
		if (!entry.merged) continue;
		// Uncommitted work means the change is still in flight, and a HEAD equal
		// to origin/main's tip means the copy carries no change to retire. Both
		// are preserved, never demanded; the runner names the in-progress one.
		if (entry.inProgress) continue;
		if (entry.alignedWithMain) continue;
		violations.push(
			`${WORKTREE_ROOT}/${path.basename(entry.path)} is fully merged into origin/main but still exists — retire it (scripts/dev/cleanup-merged-worktrees.sh --apply)`,
		);
	}

	const attached = new Set(judged.map((entry) => entry.branch).filter(Boolean));
	for (const branch of state.localBranches) {
		if (PROTECTED_BRANCHES.has(branch.name)) continue;
		if (!branch.merged) continue;
		if (branch.foreignNamespace) continue; // another namespace owns its checkout
		if (attached.has(branch.name)) continue; // reported with its worktree
		// A branch attached to an in-progress or still-core worktree is that
		// copy's business, not a stray ref.
		const owner = judged.find((entry) => entry.branch === branch.name);
		if (owner && (owner.inProgress || owner.alignedWithMain)) continue;
		violations.push(
			`branch "${branch.name}" is fully merged into origin/main but still exists — delete it (scripts/dev/cleanup-merged-worktrees.sh --apply)`,
		);
	}

	for (const branch of state.remoteBranches) {
		if (!branch.merged) continue;
		violations.push(
			`remote branch "origin/${branch.name}" is fully merged into origin/main but still exists — delete it (scripts/dev/cleanup-merged-worktrees.sh --apply)`,
		);
	}

	return {
		violations,
		counters: {
			worktrees: judged.length,
			branches: state.localBranches.length,
			remote: state.remoteBranches.length,
			outOfPolicy: outOfPolicy.length,
		},
	};
}

/** Convenience: collect + judge. */
export function judgeRoot(root, io = {}) {
	return judgeState(collectState(root, io));
}

// ---------------------------------------------------------------------------
// Scratch fixtures — real git repositories, no network, deterministic.
// Used by the gate selftest/plant arms and the runner selftest.
// ---------------------------------------------------------------------------

const FIXTURE_ENV = {
	GIT_AUTHOR_NAME: "Retirement Fixture",
	GIT_AUTHOR_EMAIL: "retirement-fixture",
	GIT_COMMITTER_NAME: "Retirement Fixture",
	GIT_COMMITTER_EMAIL: "retirement-fixture",
	GIT_CONFIG_NOSYSTEM: "1",
	GIT_TERMINAL_PROMPT: "0",
};

function sh(cwd, args, io, env = {}) {
	const result = (io.spawnSync ?? spawnSync)("git", ["-C", cwd, ...args], {
		encoding: "utf8",
		env: { ...process.env, ...FIXTURE_ENV, ...env },
	});
	if ((result.status ?? 1) !== 0) {
		throw new Error(`fixture git ${args.join(" ")} failed: ${result.stderr || result.stdout}`);
	}
	return (result.stdout ?? "").trim();
}

/**
 * Build a scratch clone whose origin is a local bare repository, so every
 * remote-branch arm is provable without a network.
 */
export function makeFixture(io = {}) {
	const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "worktree-retirement-"));
	const origin = path.join(scratch, "origin.git");
	const repo = path.join(scratch, "repo");

	fs.mkdirSync(origin, { recursive: true });
	sh(origin, ["init", "--bare", "--initial-branch=main", "."], io);
	fs.mkdirSync(repo, { recursive: true });
	sh(repo, ["init", "--initial-branch=main", "."], io);
	sh(repo, ["remote", "add", "origin", origin], io);
	sh(repo, ["config", "user.name", "Retirement Fixture"], io);
	sh(repo, ["config", "user.email", "retirement-fixture"], io);
	sh(repo, ["config", "commit.gpgsign", "false"], io);
	fs.writeFileSync(path.join(repo, "README.md"), "retirement fixture\n");
	sh(repo, ["add", "README.md"], io);
	sh(repo, ["commit", "-m", "fixture: base"], io);
	sh(repo, ["push", "-u", "origin", "main"], io);

	const fixture = {
		scratch,
		origin,
		repo,
		/** Create a branch, optionally merged into main and published. */
		branch(name, { merged = false, published = false } = {}) {
			sh(repo, ["checkout", "-b", name, "main"], io);
			fs.writeFileSync(path.join(repo, `${name.replace(/\W/g, "-")}.txt`), `${name}\n`);
			sh(repo, ["add", "."], io);
			sh(repo, ["commit", "-m", `fixture: ${name}`], io);
			if (published) sh(repo, ["push", "-u", "origin", name], io);
			sh(repo, ["checkout", "main"], io);
			if (merged) {
				sh(repo, ["merge", "--no-ff", "-m", `fixture: merge ${name}`, name], io);
				sh(repo, ["push", "origin", "main"], io);
			}
			return name;
		},
		/** Create a linked worktree under the contract-named container. */
		worktree(name, branchName) {
			const target = path.join(repo, WORKTREE_ROOT, name);
			sh(repo, ["worktree", "add", target, branchName], io);
			return target;
		},
		cleanup() {
			fs.rmSync(scratch, { recursive: true, force: true });
		},
	};
	return fixture;
}
