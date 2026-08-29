// Story 2.6 AC2 And (design §G, F1) — the frame-timing hook: records per-frame durations into a
// test-mode buffer under jest-expo's mocked RN frame callbacks. Labeled UNIT-LEVEL by its consuming
// suites — never cited as native or live-loader proof; deterministic by construction (no real timers).
//
// Documented contract (F1 pins it): installFrameTimingHook() → FrameTimingBuffer where
//   record(tMs)    feeds one frame timestamp (the mocked RN frame-callback channel drives this in production),
//   durations()    per-frame deltas, in order (n timestamps ⇒ n−1 consecutive deltas; fresh buffer is EMPTY),
//   reset()        clears the buffer (stale frames must not poison E4's volume proofs).

/** The test-mode recording surface (the documented §G frame-timing contract). */
export interface FrameTimingBuffer {
	record(tMs: number): void;
	durations(): number[];
	reset(): void;
}

/** Install a fresh frame-timing buffer. Each call returns an independent buffer (no shared state between suites/arms). */
export function installFrameTimingHook(): FrameTimingBuffer {
	let timestamps: number[] = [];
	return {
		record(tMs) {
			timestamps.push(tMs);
		},
		durations() {
			const out: number[] = [];
			for (let i = 1; i < timestamps.length; i++) out.push(timestamps[i]! - timestamps[i - 1]!); // consecutive deltas, in order
			return out;
		},
		reset() {
			timestamps = [];
		},
	};
}
