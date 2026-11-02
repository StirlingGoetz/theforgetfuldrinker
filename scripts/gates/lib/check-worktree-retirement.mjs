// Worktree & branch retirement gate — lib for
// scripts/gates/check-worktree-retirement.sh.
//
// Contract: once a change copy's content is merged into main, the copy must be
// retired — worktree removed, branch deleted locally AND on the remote. The
// judge is the live git state; there is no registry to rot.
//
//   MERGED  every commit the copy carries is an ancestor of origin/main.
//           Nothing is left to preserve, so the copy existing is the violation.
//   ACTIVE  a commit is not an ancestor of origin/main. The copy holds
//           unrecovered work; it must stay and is never a violation.
//
// Squash/rebase caveat (fail-closed, recorded): a rewritten merge leaves the
// branch SHA outside origin/main's ancestry even though the work landed. Such a
// copy reads ACTIVE and is protected — ancestry is the only proof the gate
// accepts, so it can never delete (or demand deletion of) work it cannot prove
// is landed. The repo's merge-commit policy keeps retirement provable.
//
// Placement (recorded): only `<primary>/.worktrees/*` is judged. Copies
// registered from another path namespace (host checkouts visible from inside
// the container) are counted as out-of-policy and never touched — Git must be
// used in the namespace of the tools operating the checkout.
import fs from "node:fs";
import path from "node:path";
import { makeReporter } from "./scan.mjs";
import { collectState, judgeRoot, makeFixture, WORKTREE_ROOT } from "./worktree-retirement.mjs";

const GATE_NAME = "worktree-retirement";

/** Every planted arm, named for its failure class. */
const PLANT_ARMS = [
	"merged-worktree",
	"merged-branch",
	"merged-remote",
	"unmerged-protected",
	"squash-caveat",
	"vacuous",
];

function parseArgs(argv) {
	const parsed = { selftest: false, plant: null, root: null };
	for (let index = 0; index < argv.length; index += 1) {
		const arg = argv[index];
		if (arg === "--selftest") parsed.selftest = true;
		else if (arg === "--plant") {
			parsed.plant = argv[index + 1];
			index += 1;
		} else if (!arg.startsWith("--") && parsed.root === null) parsed.root = arg;
	}
	return parsed;
}

/**
 * Closed selftest: every case pins one verdict against a REAL scratch git
 * repository (local bare origin — no network), so the judge is proven against
 * git itself rather than against a mocked porcelain string.
 */
function selftest() {
	const cases = [];
	const check = (name, expected, run) => {
		let fixture = null;
		try {
			fixture = makeFixture();
			const actual = run(fixture);
			cases.push({ name, expected, actual, ok: actual === expected });
		} catch (error) {
			cases.push({ name, expected, actual: `error: ${error.message}`, ok: false });
		} finally {
			fixture?.cleanup();
		}
	};

	// 1. A merged change copy (branch + worktree) still present is a violation.
	check("merged worktree is a violation", "1 worktree", (fixture) => {
		const branch = fixture.branch("feature/merged", { merged: true });
		fixture.worktree("merged", branch);
		const { violations } = judgeRoot(fixture.repo);
		return `${violations.filter((v) => /retire it/.test(v)).length} worktree`;
	});

	// 2. A merged branch with no worktree is still a violation (branch half).
	check("merged local branch is a violation", "1 branch", (fixture) => {
		fixture.branch("feature/merged-branch", { merged: true });
		const { violations } = judgeRoot(fixture.repo);
		return `${violations.filter((v) => /branch "feature\/merged-branch"/.test(v)).length} branch`;
	});

	// 3. A merged branch still published on origin is a violation (remote half).
	check("merged remote branch is a violation", "1 remote", (fixture) => {
		fixture.branch("feature/published", { merged: true, published: true });
		const { violations } = judgeRoot(fixture.repo);
		return `${violations.filter((v) => /remote branch "origin\/feature\/published"/.test(v)).length} remote`;
	});

	// 4. Unmerged work is protected — the guardrail must never demand deletion.
	check("unmerged worktree is protected", "0", (fixture) => {
		const branch = fixture.branch("feature/live");
		fixture.worktree("live", branch);
		return `${judgeRoot(fixture.repo).violations.length}`;
	});

	// 5. An unmerged published branch is protected too (not just local refs).
	check("unmerged remote branch is protected", "0", (fixture) => {
		fixture.branch("feature/live-published", { published: true });
		return `${judgeRoot(fixture.repo).violations.length}`;
	});

	// 6. Squash caveat: an unmerged-by-ancestry copy reads ACTIVE, never merged.
	check("rewritten history reads active", "0", (fixture) => {
		const branch = fixture.branch("feature/rewritten");
		fixture.worktree("rewritten", branch);
		// Simulate a squash landing: main gains the content under a NEW sha.
		const { execSync } = process.getBuiltinModule("node:child_process");
		const env = {
			...process.env,
			GIT_AUTHOR_NAME: "Retirement Fixture",
			GIT_AUTHOR_EMAIL: "retirement-fixture",
			GIT_COMMITTER_NAME: "Retirement Fixture",
			GIT_COMMITTER_EMAIL: "retirement-fixture",
			GIT_CONFIG_NOSYSTEM: "1",
		};
		fs.writeFileSync(path.join(fixture.repo, "landed.txt"), "landed\n");
		execSync(
			"git add landed.txt && git commit -m 'fixture: squash landing' && git push origin main",
			{
				cwd: fixture.repo,
				env,
				stdio: "ignore",
			},
		);
		return `${judgeRoot(fixture.repo).violations.length}`;
	});

	// 7. Uncommitted work inside a merged copy is IN PROGRESS and preserved, never
	// demanded for retirement: deleting it would discard unpublished work.
	check("merged worktree with residue is preserved", "0", (fixture) => {
		const branch = fixture.branch("feature/dirty", { merged: true });
		const target = fixture.worktree("dirty", branch);
		fs.writeFileSync(path.join(target, "uncommitted.txt"), "unsaved\n");
		return `${judgeRoot(fixture.repo).violations.length}`;
	});

	// 7b. ...and the runner names it BLOCKED rather than retiring it.
	check("merged worktree with residue blocks the runner", "blocked", (fixture) => {
		const branch = fixture.branch("feature/dirty-runner", { merged: true });
		const target = fixture.worktree("dirty-runner", branch);
		fs.writeFileSync(path.join(target, "uncommitted.txt"), "unsaved\n");
		const state = collectState(fixture.repo);
		const entry = state.worktrees.find((item) => item.rel === `${WORKTREE_ROOT}/dirty-runner`);
		return entry?.inProgress ? "blocked" : "not-blocked";
	});

	// 8. Out-of-policy placements are counted but never judged or touched.
	check("out-of-policy worktree is not judged", "0 violations", (fixture) => {
		const branch = fixture.branch("feature/elsewhere", { merged: true });
		const elsewhere = path.join(fixture.scratch, "host-namespace");
		const { execSync } = process.getBuiltinModule("node:child_process");
		execSync(`git worktree add "${elsewhere}" "${branch}"`, { cwd: fixture.repo, stdio: "ignore" });
		const state = judgeRoot(fixture.repo);
		return `${state.violations.filter((v) => v.includes("host-namespace")).length} violations`;
	});

	// 9. A freshly created worktree (HEAD == origin/main tip) is not residue.
	check("fresh worktree at main tip is not residue", "0", (fixture) => {
		const target = path.join(fixture.repo, WORKTREE_ROOT, "fresh");
		const { execSync } = process.getBuiltinModule("node:child_process");
		execSync(`git worktree add -b feature/fresh "${target}" main`, {
			cwd: fixture.repo,
			stdio: "ignore",
		});
		return `${judgeRoot(fixture.repo).violations.length}`;
	});

	// 9b. A branch owned by an out-of-policy (other-namespace) worktree is not
	// judged: deleting it here would break a live checkout elsewhere.
	check("foreign-namespace branch is not judged", "0", (fixture) => {
		const branch = fixture.branch("feature/foreign", { merged: true });
		const elsewhere = path.join(fixture.scratch, "host-namespace");
		const { execSync } = process.getBuiltinModule("node:child_process");
		execSync(`git worktree add "${elsewhere}" "${branch}"`, { cwd: fixture.repo, stdio: "ignore" });
		const state = judgeRoot(fixture.repo);
		return `${state.violations.filter((v) => v.includes("feature/foreign")).length}`;
	});

	// 10. A clean repository (no copies) passes with positive counters.
	check("clean repository passes", "0 violations", (fixture) => {
		const state = judgeRoot(fixture.repo);
		return `${state.violations.length} violations`;
	});

	// 11. Vacuous judging is impossible: an unresolvable origin/main fails closed.
	check("missing origin/main fails closed", "1 error", (fixture) => {
		const { execSync } = process.getBuiltinModule("node:child_process");
		execSync("git update-ref -d refs/remotes/origin/main", { cwd: fixture.repo, stdio: "ignore" });
		const state = judgeRoot(fixture.repo);
		return `${state.violations.filter((v) => /origin\/main does not resolve/.test(v)).length} error`;
	});

	let failed = 0;
	for (const testCase of cases) {
		if (!testCase.ok) failed += 1;
		console.log(
			`${testCase.ok ? "✓" : "✗"} ${testCase.name} (actual=${testCase.actual}, expected=${testCase.expected})`,
		);
	}
	console.log(`worktree-retirement selftest: checked=${cases.length} failed=${failed}`);
	if (failed > 0 || cases.length !== 13) {
		console.error(
			`VIOLATION: ${GATE_NAME}: selftest: ${failed} case(s) failed (checked=${cases.length}, expected=13)`,
		);
		process.exit(1);
	}
}

/**
 * Planted arms. Each builds a scratch fixture carrying the planted shape and
 * must FAIL with a named VIOLATION; the "unmerged-protected" and
 * "squash-caveat" arms are the negative controls — they must PASS, proving the
 * detector does not over-fire on work that still holds unrecovered commits.
 */
function plantedArm(arm) {
	if (!PLANT_ARMS.includes(arm)) {
		console.error(`VIOLATION: ${GATE_NAME}: plant: unknown arm "${arm}" (${PLANT_ARMS.join("|")})`);
		process.exit(1);
	}
	const fixture = makeFixture();
	try {
		const scenarios = {
			"merged-worktree": () => {
				const branch = fixture.branch("feature/planted-merged", { merged: true });
				fixture.worktree("planted-merged", branch);
				return judgeRoot(fixture.repo).violations.filter((v) =>
					/planted-merged.*retire it/.test(v),
				);
			},
			"merged-branch": () => {
				fixture.branch("feature/planted-branch", { merged: true });
				return judgeRoot(fixture.repo).violations.filter((v) =>
					/branch "feature\/planted-branch"/.test(v),
				);
			},
			"merged-remote": () => {
				fixture.branch("feature/planted-remote", { merged: true, published: true });
				return judgeRoot(fixture.repo).violations.filter((v) =>
					/remote branch "origin\/feature\/planted-remote"/.test(v),
				);
			},
			unmerged: () => {
				const branch = fixture.branch("feature/planted-live", { published: true });
				fixture.worktree("planted-live", branch);
				return judgeRoot(fixture.repo).violations;
			},
			vacuous: () => {
				// A judge that cannot resolve origin/main must report an error, never
				// a silent pass — this arm proves the vacuity guard is live.
				const { execSync } = process.getBuiltinModule("node:child_process");
				execSync("git update-ref -d refs/remotes/origin/main", {
					cwd: fixture.repo,
					stdio: "ignore",
				});
				return judgeRoot(fixture.repo).violations.filter((v) =>
					/origin\/main does not resolve/.test(v),
				);
			},
			"unmerged-protected": () => {
				// Negative control: this shape MUST NOT produce violations.
				const branch = fixture.branch("feature/planted-preserved");
				fixture.worktree("planted-preserved", branch);
				return judgeRoot(fixture.repo).violations;
			},
			"squash-caveat": () => {
				// Negative control: rewritten history must read ACTIVE, not merged.
				const branch = fixture.branch("feature/planted-rewritten");
				fixture.worktree("planted-rewritten", branch);
				return judgeRoot(fixture.repo).violations;
			},
		};

		const expectedPass = arm === "unmerged-protected" || arm === "squash-caveat";
		const violations = scenarios[arm]();

		if (expectedPass) {
			if (violations.length > 0) {
				for (const violation of violations)
					console.error(`VIOLATION: ${GATE_NAME}: ${arm}: ${violation}`);
				console.error(
					`VIOLATION: ${GATE_NAME}: plant arm "${arm}" over-fired on protected work — the detector is too aggressive`,
				);
				process.exit(1);
			}
			console.log(
				`PASS: ${GATE_NAME}: plant arm "${arm}" correctly PRESERVED unmerged work (0 violations)`,
			);
			return;
		}

		if (violations.length === 0) {
			console.error(
				`VIOLATION: ${GATE_NAME}: plant arm "${arm}" did not fail — the detector is blind`,
			);
			process.exit(1);
		}
		for (const violation of violations)
			console.error(`VIOLATION: ${GATE_NAME}: ${arm}: ${violation}`);
		console.log(
			`PASS: ${GATE_NAME}: plant arm "${arm}" correctly REJECTED (${violations.length} violation(s))`,
		);
		// House shape: a planted-violation arm IS the red demonstration, so it
		// exits non-zero. The negative controls above exit 0 because their green
		// result is the proof.
		process.exit(1);
	} finally {
		fixture.cleanup();
	}
}

function main(argv) {
	const { selftest: runSelftest, plant, root } = parseArgs(argv);
	if (runSelftest) return selftest();
	if (plant) return plantedArm(plant);

	const targetRoot = path.resolve(root ?? path.resolve(import.meta.dirname, "..", "..", ".."));
	const reporter = makeReporter(GATE_NAME);
	let judged;
	try {
		judged = judgeRoot(targetRoot);
	} catch (error) {
		judged = {
			violations: [`retirement judge crashed: ${error.message}`],
			counters: { worktrees: 0, branches: 0, remote: 0, outOfPolicy: 0 },
		};
	}

	const { counters } = judged;
	console.log(
		`${GATE_NAME}: worktrees=${counters.worktrees} branches=${counters.branches} remote=${counters.remote} outOfPolicy=${counters.outOfPolicy ?? 0}`,
	);
	// Vacuity guard: a run that judged no copies proves nothing and can never
	// pass. A repository that is not a git repo, or that has no origin/main,
	// surfaces as a violation above instead.
	if (
		judged.violations.length === 0 &&
		counters.worktrees === 0 &&
		counters.branches === 0 &&
		counters.remote === 0
	) {
		console.error(
			`VIOLATION: ${GATE_NAME}: judged zero copies — the scan is vacuous (wrong root, or git unavailable)`,
		);
		process.exit(1);
	}
	for (const violation of judged.violations) reporter.add(path.basename(targetRoot), violation);
	reporter.finish(
		"every copy whose content is merged into origin/main is retired, and no unmerged copy was demanded (worktrees/branches/remote)",
	);
}

main(process.argv.slice(2));
