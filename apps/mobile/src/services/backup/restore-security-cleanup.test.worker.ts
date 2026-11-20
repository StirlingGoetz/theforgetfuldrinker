// Child-only real SQLite scratch/signal race probe; never discovered as a test.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { dirname } from "node:path";
import type { TestContext } from "node:test";
import { securityScenario } from "./restore-security-sqlite.test.helpers.ts";
import { getSnapshotWriterRuntime } from "./writer-runtime.ts";

let after: (() => Promise<void>) | undefined;
const previousWriter = getSnapshotWriterRuntime();
const h = await securityScenario({
	after: (fn: () => Promise<void>) => {
		after = fn;
	},
} as unknown as TestContext);
if (!after || !process.send) throw new Error("R2-CLEANUP-REGRESSION-PROTOCOL");
const cleanup = after;
const scratch = dirname(h.s.writeSnapshotFile("synthetic-cleanup-owned"));
const mode = process.env.R2_CLEANUP_ORDER;
const failure = process.env.R2_CLEANUP_FAIL === "1";
let release!: () => void, entered!: () => void;
const held = new Promise<void>((resolve) => {
	release = resolve;
});
const latched = new Promise<void>((resolve) => {
	entered = resolve;
});
const drain = h.s.drainDraft.bind(h.s);
let drains = 0,
	destroyed = 0;
h.s.drainDraft = async () => {
	drains += 1;
	entered();
	await held;
	await drain();
	if (failure) throw new Error("R2-CLEANUP-PLANTED-DRAIN-FAILURE");
};
const destroy = h.s.cleanup.bind(h.s);
h.s.cleanup = () => {
	destroyed += 1;
	destroy();
};
let first: Promise<void> | undefined,
	settled = false;
if (mode === "normal-first") {
	first = cleanup();
	void first.then(
		() => {
			settled = true;
		},
		() => {
			settled = true;
		},
	);
	await latched;
}
process.once("SIGTERM", () => {
	void (async () => {
		try {
			await latched;
			const second = cleanup(),
				third = cleanup();
			assert.equal(second, third, "R2-CLEANUP-SAME-INFLIGHT-PROMISE");
			if (first) assert.equal(first, second, "R2-CLEANUP-NORMAL-FIRST-SAME-PROMISE");
			void second.then(
				() => {
					settled = true;
				},
				() => {
					settled = true;
				},
			);
			await new Promise<void>((resolve) => setImmediate(resolve));
			await new Promise<void>((resolve) => setTimeout(resolve, 120));
			assert.equal(settled, false, "R2-CLEANUP-MUST-JOIN-LATCH");
			assert.equal(existsSync(scratch), true, "R2-CLEANUP-SCRATCH-OWNED-WHILE-LATCHED");
			release();
			const outcome = await second.then(
				() => "fulfilled",
				(e) => {
					assert.equal(e.message, "R2-SQLITE-CLEANUP-FAILED");
					return "rejected";
				},
			);
			assert.equal(outcome, failure ? "rejected" : "fulfilled", "R2-CLEANUP-ERROR-PROPAGATES");
			assert.equal(drains, 1, "R2-CLEANUP-ONE-DRAIN");
			assert.equal(destroyed, 1, "R2-CLEANUP-ONE-DESTROY");
			assert.equal(existsSync(scratch), false, "R2-CLEANUP-EXACT-SCRATCH-REMOVED");
			assert.equal(getSnapshotWriterRuntime(), previousWriter, "R2-CLEANUP-WRITER-RESTORED");
			await new Promise<void>((resolve, reject) => {
				process.send?.(
					{ type: "result", scratch, drains, destroyed, outcome, cleanup: true },
					(error) => (error ? reject(error) : resolve()),
				);
			});
		} catch (error) {
			process.stderr.write(
				`R2-CLEANUP-REGRESSION-FAILED ${error instanceof Error ? error.message : "unknown"}\n`,
			);
			process.exitCode = 1;
		} finally {
			release();
			await cleanup().catch(() => {});
			if (process.connected) process.disconnect();
		}
	})();
});
process.send({ type: "ready", scratch });
