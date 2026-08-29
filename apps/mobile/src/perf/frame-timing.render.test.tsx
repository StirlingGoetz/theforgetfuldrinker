// UNIT-LEVEL (mocked expo-router + injected seams) — never cited as native or live-loader proof.
// ATDD Story 2.6 AC2 And (F1, design §G perf-scaffold contract + Coverage Plan F1): the frame-timing
// hook's EXISTENCE + CALLABILITY under jest-expo's mocked RN frame callbacks, with a documented
// deterministic contract — no real timers anywhere (L2 flake surface near-zero by construction).
// RED at baseline (NAMED): @forgetfuldrinker/test-utils undeclared in apps/mobile until step 5
// promotes it (D-26-4) and the perf-scaffold export is absent from the placeholder entry — each arm
// fails loudly naming which stage failed; never a config crash.
// PINNED PROPOSAL (names/shape DEV-final per §G; same-pass re-anchor + recorded deviation if the
// DEV-final contract differs): installFrameTimingHook() → FrameTimingBuffer where
//   FrameTimingBuffer = { record(tMs: number): void  — feed one frame timestamp (the mocked RN
//                        frame-callback channel drives this in production)
//                       durations(): number[]       — per-frame deltas, in order
//                       reset(): void }
// F1 feeds SYNTHETIC monotonic timestamps and asserts the buffer holds exactly the synthetic
// per-frame deltas (existence + callability proven; determinism by construction).

import assert from "node:assert/strict";
import * as testUtils from "@forgetfuldrinker/test-utils"; // D-26a-9 re-anchor (F-S5A-2): STATIC literal import — variable-specified dynamic import() is unsatisfiable in this lane (plain-jest VM carries no ESM import callback; even a literal import("react") throws ERR_VM_DYNAMIC_IMPORT_CALLBACK_MISSING_FLAG); post-step-5 promotion the specifier resolves in tsc AND jest, so the baseline-hygiene rationale for the string-typed specifier no longer binds
import { test } from "@jest/globals";

interface FrameTimingBuffer {
	record(tMs: number): void;
	durations(): number[];
	reset(): void;
}

function installHook(mod: object, arm: string): FrameTimingBuffer {
	const h = (mod as Record<string, unknown>).installFrameTimingHook; // D-26a-9: a static namespace import carries no string index signature — the single cast sits at the delivery site; this export-absent NAMED stage stays armed as the post-promotion negative control
	assert.equal(
		typeof h,
		"function",
		`${arm} NAMED RED: export 'installFrameTimingHook' absent from the public entry — the perf-scaffold family lands step 5 (design §G; E4/E5 forward pins cite this contract verbatim)`,
	);
	const buf = (h as () => FrameTimingBuffer)();
	assert.ok(
		buf && typeof buf.record === "function" && typeof buf.durations === "function",
		`${arm} NAMED RED: the hook did not return a frame-timing buffer with record()/durations() — the documented §G contract is unmet`,
	);
	return buf;
}

test("F1-frame-timing-hook-callable: synthetic monotonic frames through the mocked frame-callback channel ⇒ the test-mode buffer records EXACTLY the per-frame deltas (counters non-vacuous)", async () => {
	const buf = installHook(testUtils, "F1"); // D-26a-9 delivery form (static namespace import)
	// fresh buffer: empty by contract (non-vacuity guard — a pre-populated buffer would fake the census)
	assert.equal(
		buf.durations().length,
		0,
		"F1 NAMED RED: a fresh buffer is NOT empty — the test-mode recording surface starts dirty",
	);
	const frames = [0, 16.7, 33.4, 50.1]; // synthetic monotonic timestamps (deterministic; no real timers)
	for (const t of frames) buf.record(t);
	const d = buf.durations();
	console.log(`[F1] frames fed = ${frames.length} · per-frame durations recorded = ${d.length}`);
	assert.equal(
		d.length,
		frames.length - 1,
		`F1 NAMED RED: expected ${frames.length - 1} per-frame deltas, buffer holds ${d.length}`,
	);
	const expected = [16.7, 16.7, 16.7]; // consecutive deltas of the synthetic series
	for (let i = 0; i < d.length; i++) {
		assert.ok(
			Math.abs((d[i] ?? -1) - expected[i]!) <= 0.05,
			`F1 NAMED RED: delta[${i}]=${String(d[i])} ≠ ${expected[i]} — per-frame duration recording is wrong`,
		);
	}
});

test("F1-reset-clears-the-buffer: reset() empties the test-mode buffer (the documented contract's lifecycle half)", async () => {
	const buf = installHook(testUtils, "F1"); // D-26a-9 delivery form (static namespace import)
	buf.record(0);
	buf.record(20);
	assert.equal(
		buf.durations().length,
		1,
		"F1 NAMED RED: pre-reset buffer should hold exactly one delta (recording not working)",
	);
	buf.reset();
	assert.equal(
		buf.durations().length,
		0,
		"F1 NAMED RED: reset() did NOT clear the test-mode buffer — stale frames would poison E4's volume proofs",
	);
});
