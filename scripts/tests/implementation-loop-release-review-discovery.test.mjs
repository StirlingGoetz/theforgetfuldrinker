// TD01/02: static preflight behavior, never native executor qualification.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { preflight } from "../implementation-loop-preflight.mjs";
import { fixture } from "./implementation-loop-preflight-fixtures.mjs";
import { own, root, skillPath, snapshot } from "./implementation-loop-release-review-fixtures.mjs";

function projectFixture(t) {
	const f = fixture(t);
	own(t, f.directory);
	fs.cpSync(path.join(root, "skills/release-review"), path.join(f.repo, "skills/release-review"), { recursive: true });
	fs.writeFileSync(path.join(f.repo, skillPath), "---\nname: release-review\n---\nSynthetic project skill discovery fixture.\n");
	return f;
}
function inspect(f, executor) {
	const before = snapshot(f.directory);
	const result = preflight({ cwd: f.repo, executor, runner: f.runner });
	assert.deepEqual(snapshot(f.directory), before, "preflight-discovery-must-remain-read-only");
	assert.equal(result.modelExecutionVerified, false, "static discovery is not native runtime proof");
	assert.equal(result.effectiveConfigVerified, false);
	return result;
}
const discoveryChecks = (result) => result.checks.filter((check) =>
	["bmad-skills", "loop-contracts"].includes(check.id) || /project.*skill|release.review/i.test(`${check.id} ${check.detail}`));

for (const executor of ["codex", "opencode"]) {
	test(`TD01 ${executor} explicit project skill discovery accepts owned source without a native claim`, (t) => {
		const f = projectFixture(t);
		const result = inspect(f, executor);
		assert.ok(discoveryChecks(result).some((check) => check.status === "passed" && /release.review|project.*skill/i.test(`${check.id} ${check.detail}`)),
			"explicit project release-review discovery is required");
	});
	for (const mutation of ["removed", "wrong-path-installed-shadow", "unreadable", "symlink-to-installed-shadow"]) {
		test(`TD02 ${executor} ${mutation} cannot satisfy owned project skill discovery`, (t) => {
			const f = projectFixture(t);
			const file = path.join(f.repo, skillPath);
			const shadow = path.join(f.repo, ".agents/skills/release-review/SKILL.md");
			fs.mkdirSync(path.dirname(shadow), { recursive: true });
			fs.writeFileSync(shadow, "Installed shadow must not substitute for project source.\n");
			if (mutation === "unreadable") fs.chmodSync(file, 0o000);
			else {
				fs.unlinkSync(file);
				if (mutation === "symlink-to-installed-shadow") fs.symlinkSync(shadow, file);
			}
			const result = inspect(f, executor);
			assert.ok(discoveryChecks(result).some((check) => check.status === "failed"),
				`${mutation} must produce a failed project-discovery check`);
		});
	}
	for (const resource of [skillPath, "skills/release-review/references/packet-contract.md", "skills/release-review/assets/ruling.schema.json"]) {
		test(`TD02 ${executor} content fingerprint covers ${resource}`, (t) => {
			const f = projectFixture(t);
			const before = inspect(f, executor);
			fs.appendFileSync(path.join(f.repo, resource), "\nsynthetic mutation\n");
			const after = inspect(f, executor);
			assert.notEqual(after.sourceDigest, before.sourceDigest, "changed project source must invalidate qualification fingerprint");
			assert.notEqual(after.identityDigest, before.identityDigest, "combined qualification identity must change");
		});
	}
}
test("TD01 worktree owns an actual project SKILL before capability can be qualified", () => {
	assert.equal(fs.existsSync(path.join(root, skillPath)), true, "project release-review SKILL is currently absent");
});
test("TD01 executor-neutral entry names the explicit owned project release-review skill", () => {
	const contract = fs.readFileSync(path.join(root, "_bmad-output/planning-artifacts/implementation-loop.md"), "utf8");
	assert.ok(contract.includes(skillPath), "Codex/OpenCode entry must name skills/release-review/SKILL.md");
	assert.doesNotMatch(contract, /`bmad-release-judge`/, "absent upstream skill cannot remain the dispatch target");
});
