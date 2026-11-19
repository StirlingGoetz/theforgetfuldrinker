import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { preflight } from "../implementation-loop-preflight.mjs";
import { fixture as sharedFixture } from "./implementation-loop-preflight-fixtures.mjs";

// Independent contract expectations: never derive these from production discovery.
const requiredFiles = ["skills/AGENTS.md", "skills/release-review/SKILL.md"];
const ownedCleanup = new Set();
function fixture(t) {
	return sharedFixture({
		after(cleanup) {
			// The shared helper registers this immediately after allocating its exact directory.
			ownedCleanup.add(cleanup);
			t.after(() => {
				cleanup();
				ownedCleanup.delete(cleanup);
			});
		},
	});
}
function cleanupOwnedFixtures() {
	for (const cleanup of ownedCleanup) {
		cleanup();
		ownedCleanup.delete(cleanup);
	}
}
process.once("exit", cleanupOwnedFixtures);
for (const [signal, code] of [
	["SIGINT", 130],
	["SIGTERM", 143],
]) {
	process.once(signal, () => {
		cleanupOwnedFixtures();
		process.exit(code);
	});
}

function assertFingerprints(inspect, f) {
	let before = inspect(f);
	for (const resource of requiredFiles) {
		fs.appendFileSync(path.join(f.repo, resource), "\nchanged\n");
		const after = inspect(f);
		assert.notEqual(after.sourceDigest, before.sourceDigest, `${resource} source fingerprint`);
		assert.notEqual(
			after.identityDigest,
			before.identityDigest,
			`${resource} identity fingerprint`,
		);
		before = after;
	}
}

for (const executor of ["codex", "opencode"]) {
	const inspect = (f) => preflight({ cwd: f.repo, executor, runner: f.runner });
	const discovery = (result) => result.checks.find((c) => c.id === "project-release-review");
	test(`${executor} discovers owned project skill without claiming native qualification`, (t) => {
		const result = inspect(fixture(t));
		assert.equal(discovery(result).status, "passed");
		assert.equal(result.modelExecutionVerified, false);
		assert.equal(result.effectiveConfigVerified, false);
	});
	for (const resource of requiredFiles) {
		for (const mutation of ["missing", "unreadable", "installed-symlink"]) {
			test(`${executor} rejects ${mutation} ${resource} despite installed shadow`, (t) => {
				const f = fixture(t);
				const file = path.join(f.repo, resource);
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
	}
	test(`${executor} fingerprints skill and owning DOX content`, (t) => {
		assertFingerprints(inspect, fixture(t));
	});
	for (const omitted of requiredFiles) {
		test(`${executor} catches production omission of ${omitted}`, async (t) => {
			const source = fs.readFileSync(
				new URL("../implementation-loop-preflight.mjs", import.meta.url),
				"utf8",
			);
			const declaration = `export const PROJECT_SKILL_FILES = ${JSON.stringify(requiredFiles)};`;
			// Match the declaration exactly, failing rather than silently running an unmutated source.
			assert.ok(source.includes(declaration.replaceAll(",", ", ")));
			const mutant = source.replace(
				declaration.replaceAll(",", ", "),
				`export const PROJECT_SKILL_FILES = ${JSON.stringify(requiredFiles.filter((file) => file !== omitted))};`,
			);
			const { preflight: mutated } = await import(
				`data:text/javascript;base64,${Buffer.from(mutant).toString("base64")}`
			);
			assert.throws(
				() =>
					assertFingerprints(
						(f) => mutated({ cwd: f.repo, executor, runner: f.runner }),
						fixture(t),
					),
				(error) =>
					error.code === "ERR_ASSERTION" && error.message.includes(`${omitted} source fingerprint`),
			);
		});
	}
}
