// Shared share-payload test harness — extracted in the H5/F025 pass: the
// per-test composer loader (the named RED stays per-test, never at module
// load), the snapshot/options builders, the resolver label maps, and the
// verdict loop. A NON-TEST helper consumed by both share-payload test files.
import assert from "node:assert/strict";

export type ComposerFn = (...args: unknown[]) => unknown;

// Per-test loader: the missing-export RED is caught HERE, per test, never at
// module load (the brief's scaffold strategy).
export async function loadComposer(): Promise<ComposerFn> {
	const mod = (await import("./index.ts")) as Record<string, unknown>;
	assert.equal(
		typeof mod.composeSharePayload,
		"function",
		"6.2 RED: composeSharePayload is not exported from the @forgetfuldrinker/domain public entry yet — the locked-payload composer does not exist (interleave contract: this RED must be observed before DEV Task 2 lands)",
	);
	return mod.composeSharePayload as ComposerFn;
}

// ---------------------------------------------------------------------------
// Fixture corpus. Stored-shape snapshot (the readEntryRow row.data shape the
// page holds) + the injected options (17 payload template cells + the six
// consumed endpoint words + four resolvers; cell 18 shareSparseNameNote is the
// PAGE's note copy, never a composer input).
// ---------------------------------------------------------------------------

export function snap(overrides: Record<string, unknown> = {}): Record<string, unknown> {
	return {
		id: "FIXT-ENTRY-6201",
		type: "single malt",
		name_override: null,
		distillery: null,
		expression: null,
		origin: null,
		flavor_tags: null,
		verdict: "Loved",
		slider_sweet_dry: null,
		slider_light_full: null,
		slider_smooth_punchy: null,
		notes: null,
		price_paid: null,
		logged_at: "2026-07-30T23:30:00.000Z",
		activity_at: "2026-09-16T00:00:00.000Z",
		...overrides,
	};
}

export const TYPE_LABELS: Record<string, string> = {
	scotch: "Scotch",
	bourbon: "Bourbon",
	other: "Other",
};

export const ORIGIN_LABELS: Record<string, string> = {
	islay: "Islay",
	speyside: "Speyside",
};

export const FLAVOR_LABELS: Record<string, string> = {
	"flavor-peat": "Peat",
	"flavor-smoke": "smoke",
	"flavor-honey": "honey",
	"flavor-vanilla": "Vanilla",
};

export const SHORT_MONTHS = [
	"Jan",
	"Feb",
	"Mar",
	"Apr",
	"May",
	"Jun",
	"Jul",
	"Aug",
	"Sep",
	"Oct",
	"Nov",
	"Dec",
];

export function options(overrides: Record<string, unknown> = {}): Record<string, unknown> {
	return {
		shareFriendIntroLoved: "I loved this {category}:",
		shareFriendIntroLiked: "I liked this {category}:",
		shareFriendIntroFine: "This {category} was fine:",
		shareFriendIntroDisliked: "I disliked this {category}:",
		shareFriendIntroLovedUnnamed: "I loved this {category}, logged {date}.",
		shareFriendIntroLikedUnnamed: "I liked this {category}, logged {date}.",
		shareFriendIntroFineUnnamed: "This {category} was fine, logged {date}.",
		shareFriendIntroDislikedUnnamed: "I disliked this {category}, logged {date}.",
		shareFriendTagsTwo: "{tag} and {tag}",
		shareFriendTagsThree: "{tag}, {tag} and {tag}",
		shareFriendIntensityTwo: "{pole}, {pole}",
		shareFriendIntensityThree: "{pole}, {pole}, {pole}",
		shareFriendExperienceBoth: "{tags} — {intensity}.",
		shareFriendExperienceTagsOnly: "{tags}.",
		shareFriendExperienceIntensityOnly: "{intensity}.",
		shareFindSimilarTemplate:
			"Find me other {type}s similar to one I {verdict}: {identity} ({category}) — {tags}, {intensity}. Suggest bottles with a one-line reason each.",
		shareBuyTemplate:
			"Find the best current price for {identity} ({category}) from reputable online shops. Only include results showing the bottle in stock at the quoted price — exclude listings where the price changes on the product page or stock isn't real. Report shop, price, and stock status.",
		logIntensitySweet: "Sweet",
		logIntensityDry: "Dry",
		logIntensityLight: "Light",
		logIntensityFull: "Full",
		logIntensitySmooth: "Smooth",
		logIntensityPunchy: "Punchy",
		typeLabelFor: (stored: unknown) =>
			typeof stored === "string" ? (TYPE_LABELS[stored] ?? stored) : "",
		originLabelFor: (stored: unknown) =>
			typeof stored === "string" && stored.trim().length > 0
				? (ORIGIN_LABELS[stored] ?? stored)
				: null,
		flavorLabelFor: (tag: unknown) =>
			typeof tag === "string" ? (FLAVOR_LABELS[tag] ?? null) : null,
		dateFor: (iso: unknown) => {
			if (typeof iso !== "string") return null;
			const d = new Date(iso);
			if (!Number.isFinite(d.getTime())) return null;
			return `${String(d.getUTCDate()).padStart(2, "0")} ${SHORT_MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
		},
		...overrides,
	};
}

export const VERDICT_LOOP = ["Loved", "Liked", "Fine", "Disliked"] as const;

// ---------------------------------------------------------------------------
