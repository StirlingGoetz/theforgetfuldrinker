// Test-only producer corpus. No replacement or recovery algorithm lives here.
import { serializeSnapshot } from "./serializer.ts";

export const R1_F = "forgetfuldrinker-backup.json";
export const R1_T = "forgetfuldrinker-backup.tmp.json";
export const R1_P = "forgetfuldrinker-backup.previous.json";
export const R1_PROOF = "forgetfuldrinker-backup-proof.txt";
export const R1_REFERENCE = {
	platform: "android-saf" as const,
	uri: "content://r1.synthetic.documents/tree/backup-fixture",
	displayName: "Synthetic R1 backup",
};
export const R1_TIMES = {
	A: "2026-11-19T01:00:00.000Z",
	B: "2026-11-19T02:00:00.000Z",
	C: "2026-11-19T03:00:00.000Z",
};

export function r1Entries(generation: keyof typeof R1_TIMES) {
	return [
		{
			id: `synthetic-r1-${generation}`,
			type: "scotch",
			distillery: "Synthetic Maker",
			expression: `Fixture ${generation}`,
			name_override: null,
			origin: "speyside",
			flavor_tags: ["flavor-vanilla", "flavor-retired-synthetic", "青い林檎"],
			slider_sweet_dry: 0.25,
			slider_light_full: null,
			slider_smooth_punchy: 0.5,
			verdict: "Loved",
			notes: `${generation}: café 🥃 青い林檎 ${"synthetic long free text ".repeat(60)}`,
			price_paid: "£12.34",
			logged_at: R1_TIMES[generation],
			activity_at: R1_TIMES[generation],
		},
	];
}

export function r1Bytes(generation: keyof typeof R1_TIMES): string {
	return serializeSnapshot(r1Entries(generation), R1_TIMES[generation], {
		milestone_backup_suggestion_dismissed: "1",
	});
}

export function r1Deferred<T>() {
	let resolve!: (value: T | PromiseLike<T>) => void;
	const promise = new Promise<T>((done) => {
		resolve = done;
	});
	return { promise, resolve };
}
