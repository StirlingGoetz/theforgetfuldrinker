import { AccessibilityInfo } from "react-native";

// Advisory remediation ADV-3.4-02 (A11Y-3.4-01, paired-announcement truncation):
// two announcements fired synchronously back-to-back are eaten by platform
// articulation (iOS VoiceOver interrupts the first; TalkBack may truncate it).
// This page-local SERIALIZER fires the first of a synchronously-pushed burst
// immediately and queues the rest, flushing one utterance at a time with an
// inter-utterance gap so every pinned copy is fully articulated, in push order.
//
// Gap math (named constants, documented decision): a 1200 ms floor covers short
// utterances; longer copies get 50 ms per announced character (≈ a 20 char/s
// SR articulation pace), whichever is larger, measured on the utterance just
// spoken so the next copy never lands mid-articulation.

/** Inter-utterance gap floor in milliseconds (short-copy minimum). */
export const ANNOUNCE_GAP_FLOOR_MS = 1200;
/** Per-character gap allowance in milliseconds on the utterance just spoken. */
export const ANNOUNCE_GAP_PER_CHAR_MS = 50;

/** Gap before the next queued message, sized on the copy just announced. */
export function announcementGapFor(message: string): number {
	return Math.max(ANNOUNCE_GAP_FLOOR_MS, ANNOUNCE_GAP_PER_CHAR_MS * message.length);
}

export type AnnounceFn = (message: string) => void;
export type SetTimerFn = (callback: () => void, delayMs: number) => ReturnType<typeof setTimeout>;
export type ClearTimerFn = (timer: ReturnType<typeof setTimeout>) => void;

/** Injectable seams so jest fake timers / spies fully control a test instance. */
export interface AnnouncementSerializerDeps {
	announce?: AnnounceFn;
	setTimer?: SetTimerFn;
	clearTimer?: ClearTimerFn;
}

export interface AnnouncementSerializer {
	/** Optional caller ownership is checked again at actual queued dispatch. */
	announce(message: string, isEligible?: () => boolean): void;
	/** Unmount cleanup: clears the pending timer and drops every queued message. */
	cancel(): void;
}

/**
 * Creates a self-contained serializer instance. Instances are intentionally
 * instance-scoped (one per screen mount) — no module-level sticky timing state
 * can leak across tests. Default seams resolve react-native's house channel;
 * the timer seams resolve the CURRENT globals at invocation time so jest fake
 * timers installed before a render control every scheduled flush.
 */
export function createAnnouncementSerializer(
	deps: AnnouncementSerializerDeps = {},
): AnnouncementSerializer {
	const announce: AnnounceFn =
		deps.announce ?? ((message) => AccessibilityInfo.announceForAccessibility(message));
	const setTimer: SetTimerFn =
		deps.setTimer ?? ((callback, delayMs) => setTimeout(callback, delayMs));
	const clearTimer: ClearTimerFn = deps.clearTimer ?? ((timer) => clearTimeout(timer));

	const queue: { message: string; isEligible: (() => boolean) | undefined }[] = [];
	let pendingTimer: ReturnType<typeof setTimeout> | null = null;
	let cancelled = false;

	function flushNext() {
		pendingTimer = null;
		for (let next = queue.shift(); next !== undefined; next = queue.shift()) {
			if (next.isEligible && !next.isEligible()) continue;
			announce(next.message);
			arm(next.message);
			return;
		}
	}

	function arm(justAnnounced: string) {
		pendingTimer = setTimer(flushNext, announcementGapFor(justAnnounced));
	}

	return {
		announce(message: string, isEligible?: () => boolean) {
			if (cancelled || (isEligible && !isEligible())) return;
			if (pendingTimer !== null) {
				queue.push({ message, isEligible });
				return;
			}
			announce(message);
			arm(message);
		},
		cancel() {
			cancelled = true;
			queue.length = 0;
			if (pendingTimer !== null) {
				clearTimer(pendingTimer);
				pendingTimer = null;
			}
		},
	};
}
