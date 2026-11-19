import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { preflight, PROJECT_SKILL_FILES } from "../implementation-loop-preflight.mjs";
import { fixture } from "./implementation-loop-preflight-fixtures.mjs";

for (const executor of ["codex", "opencode"]) {
	const inspect = (f) => preflight({ cwd: f.repo, executor, runner: f.runner });
	const discovery = (result) => result.checks.find((c) => c.id === "project-release-review");
	test(`${executor} discovers owned project skill without claiming native qualification`, (t) => {
		const result = inspect(fixture(t));
		assert.equal(discovery(result).status, "passed");
		assert.equal(result.modelExecutionVerified, false);
		assert.equal(result.effectiveConfigVerified, false);
	});
	for (const mutation of ["missing", "unreadable", "installed-symlink"]) {
		test(`${executor} rejects ${mutation} project skill despite installed shadow`, (t) => {
			const f = fixture(t);
			const file = path.join(f.repo, "skills/release-review/SKILL.md");
			const shadow = path.join(f.repo, ".agents/skills/release-review/SKILL.md");
			fs.mkdirSync(path.dirname(shadow), { recursive: true });
			fs.writeFileSync(shadow, "installed shadow");
			if (mutation === "unreadable") fs.chmodSync(file, 0o000);
			else {
				fs.unlinkSync(file);
				if (mutation === "installed-symlink") fs.symlinkSync(shadow, file);
			}
			assert.equal(discovery(inspect(f)).status, "failed");
		});
	}
	test(`${executor} fingerprints skill and owning DOX content`, (t) => {
		const f = fixture(t);
		let before = inspect(f);
		for (const resource of PROJECT_SKILL_FILES) {
			fs.appendFileSync(path.join(f.repo, resource), "\nchanged\n");
			const after = inspect(f);
			assert.notEqual(after.sourceDigest, before.sourceDigest);
			assert.notEqual(after.identityDigest, before.identityDigest);
			before = after;
		}
	});
}
