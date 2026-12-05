import type { TypeFeedback } from "../../modules/project015-type-feedback/index.tsx";
import { type AnnouncementSerializer, announcementGapFor } from "./announcement-serializer.ts";

export type TypeAnnouncementActivation = {
	label: string;
	startedAt: number;
	matched: boolean;
	committed: boolean;
};

/** One Capture mount owns this event fence. No elapsed-time-only release. */
export function createTypeAnnouncementHandoff(announce: AnnouncementSerializer["announce"]) {
	let live = true;
	let enabled: boolean | null = null;
	let generation = 0;
	let pending: ReturnType<typeof setTimeout> | null = null;
	let activations: TypeAnnouncementActivation[] = [];
	const queue: { activation: TypeAnnouncementActivation; message: string }[] = [];
	const stopTimer = () => {
		if (pending !== null) clearTimeout(pending);
		pending = null;
	};
	const clear = () => {
		generation += 1;
		stopTimer();
		activations = [];
		queue.length = 0;
	};
	function arm() {
		stopTimer();
		if (
			!live ||
			enabled !== true ||
			queue.length === 0 ||
			activations.some((a) => !a.committed || !a.matched)
		)
			return;
		// A local quiet reservation AFTER actual forwarded feedback, using the
		// existing short-copy allowance. Not a TTS duration/completion estimate.
		const allowance = Math.max(
			...queue.map(({ activation }) => announcementGapFor(activation.label)),
		);
		pending = setTimeout(() => {
			pending = null;
			if (!live || enabled !== true) return;
			const batches = queue.splice(0);
			activations = [];
			// Ownership survives transfer: OFF invalidates even shared-queue work,
			// and a later ON cannot revive a previous generation.
			const transferredGeneration = generation;
			const isEligible = () => live && enabled === true && generation === transferredGeneration;
			for (const batch of batches) announce(batch.message, isEligible);
		}, allowance);
	}
	return {
		setEnabled(value: boolean) {
			if (!live) return;
			enabled = value;
			if (!value) clear();
			else arm();
		},
		begin(label: string): TypeAnnouncementActivation | null {
			if (!live || enabled === false) return null;
			stopTimer();
			// Intermediate intents that never committed own no speech.
			activations = activations.filter((a) => a.committed);
			const activation = { label, startedAt: Date.now(), matched: false, committed: false };
			activations.push(activation);
			return activation;
		},
		commit(activation: TypeAnnouncementActivation | null, messages: string[]) {
			if (
				!live ||
				enabled === false ||
				activation === null ||
				!activations.includes(activation) ||
				activation.committed
			)
				return;
			activation.committed = true;
			// One cohesive delivery unit retains both frozen sentences, avoiding
			// an inter-sentence timer that could truncate Origin. No global merge.
			queue.push({ activation, message: messages.join(" ") });
			arm();
		},
		feedback(event: TypeFeedback) {
			if (
				!live ||
				enabled === false ||
				(event.eventType !== 1 && event.eventType !== 4) ||
				!Number.isFinite(event.dispatchedAt)
			)
				return;
			let relevant = false;
			for (const activation of activations) {
				if (event.dispatchedAt < activation.startedAt) continue;
				relevant = true;
				if (event.label === activation.label) activation.matched = true;
			}
			if (relevant) arm();
		},
		cancel() {
			live = false;
			clear();
		},
	};
}
