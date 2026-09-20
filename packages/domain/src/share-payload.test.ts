// Story 6.2 ATDD RED scaffold — 6.2-UNIT-001..004 (+ the D9 malformed-call
// corpus from 6.2-UNIT-005) per test-design-story-6-2-locked-payload-composition.md.
// Plain-Node lane (`scripts/dev/test-unit.sh --filter=domain`), entry-name.test.ts
// conventions. Interleave contract (epics.md L1197): these scaffolds must exist,
// be executed >=1 time, and FAIL BEFORE the composer is written.
//
// RED strategy (brief §ATDD handoff): every test loads the planned composer
// through the PUBLIC ENTRY (`./index.ts`) with a per-test dynamic import +
// caught missing-export assertion, so a missing `composeSharePayload` fails its
// OWN tests with a named RED — never a suite-load failure. DEV replaces nothing:
// once the composer lands, the assertions below become the freeze suite.
//
// Suggested options shape (recorded at scaffold time; DEV owns the exact shape —
// a deviation is a sanctioned ledger correction, never a silent rewrite). The
// composer is COPY-FREE (D8/AD-9): every user-facing byte below is injected.
//
// NOTE (recorded U02-2 scaffold deviation — NOT silent): the story spec's
// find-similar `named` and `unnamed-with-tags` example bytes pair a `{type}`
// fill of "Scotch(s)" with a `{category}` of "Islay single malt". Under the
// binding rule `{category}` = `{origin} {type}` with ONE type-label fill rule
// (D4), no single fixture can produce both bytes: type label "Scotch" forces
// category "Islay Scotch", and category "Islay single malt" forces the
// `{type}` fill "single malts". This scaffold pins the RULE-conformant bytes
// for those two arms (all template/omission/pluralization mechanics preserved
// byte-exactly) and keeps the fully-consistent verdict-only example
// byte-exact. Flagged for the story orchestrator: resolving the two example
// bytes against the category rule is a founder-level template ruling (UX-DR6).

import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, test } from "node:test";

type ComposerFn = (...args: unknown[]) => unknown;

// Per-test loader: the missing-export RED is caught HERE, per test, never at
// module load (the brief's scaffold strategy).
async function loadComposer(): Promise<ComposerFn> {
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

function snap(overrides: Record<string, unknown> = {}): Record<string, unknown> {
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

const TYPE_LABELS: Record<string, string> = {
	scotch: "Scotch",
	bourbon: "Bourbon",
	other: "Other",
};

const ORIGIN_LABELS: Record<string, string> = {
	islay: "Islay",
	speyside: "Speyside",
};

const FLAVOR_LABELS: Record<string, string> = {
	"flavor-peat": "Peat",
	"flavor-smoke": "smoke",
	"flavor-honey": "honey",
	"flavor-vanilla": "Vanilla",
};

const SHORT_MONTHS = [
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

function options(overrides: Record<string, unknown> = {}): Record<string, unknown> {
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

const VERDICT_LOOP = ["Loved", "Liked", "Fine", "Disliked"] as const;

// ---------------------------------------------------------------------------
// 6.2-UNIT-001 — friend template output (template-output family, DEV)
// ---------------------------------------------------------------------------
describe("share-payload: friend artifact (6.2-UNIT-001 red scaffold)", () => {
	test("U01-1 line 1 carries the verdict word for all four verdicts (cells 1-4, {category} filled)", async () => {
		const compose = await loadComposer();
		const expected: Record<string, string> = {
			Loved: "I loved this Islay single malt:",
			Liked: "I liked this Islay single malt:",
			Fine: "This Islay single malt was fine:",
			Disliked: "I disliked this Islay single malt:",
		};
		for (const verdict of VERDICT_LOOP) {
			const out = compose(
				snap({ verdict, origin: "islay", name_override: "Owner Name" }),
				"friend",
				options(),
			);
			assert.ok(typeof out === "string", `friend(${verdict}) must return a string`);
			assert.equal(
				(out as string).split("\n")[0],
				expected[verdict],
				`friend line 1 for verdict ${verdict}`,
			);
		}
	});

	test("U01-2 {category} = {origin} {type}; origin omitted when absent/blank/non-string (resolver null honored)", async () => {
		const compose = await loadComposer();
		const base = { name_override: "Owner Name" };
		assert.equal(
			(compose(snap({ ...base, origin: "islay" }), "friend", options()) as string).split("\n")[0],
			"I loved this Islay single malt:",
			"origin present joins as {origin} {type}",
		);
		for (const absent of [null, "", "   ", 42, undefined]) {
			assert.equal(
				(compose(snap({ ...base, origin: absent }), "friend", options()) as string).split("\n")[0],
				"I loved this single malt:",
				`origin ${JSON.stringify(absent)} must be omitted from {category}`,
			);
		}
	});

	test("U01-3 named identity line is the derived identity (D2 override -> facts-join; NO Untitled fallback arm)", async () => {
		const compose = await loadComposer();
		// override wins even with facts present
		assert.equal(
			(
				compose(
					snap({ name_override: "The Last Pour", distillery: "Ardbeg", expression: "10" }),
					"friend",
					options(),
				) as string
			).split("\n")[1],
			"The Last Pour",
			"name_override has top precedence",
		);
		// facts-join {Distillery} {Expression}
		assert.equal(
			(
				compose(snap({ distillery: "Ardbeg", expression: "10" }), "friend", options()) as string
			).split("\n")[1],
			"Ardbeg 10",
			"facts-join joins trimmed distillery + expression with a space",
		);
		// single-fact arms
		assert.equal(
			(compose(snap({ distillery: "Ardbeg" }), "friend", options()) as string).split("\n")[1],
			"Ardbeg",
		);
		assert.equal(
			(compose(snap({ expression: "10" }), "friend", options()) as string).split("\n")[1],
			"10",
		);
		// facts are trimmed; whitespace-only is absence
		assert.equal(
			(
				compose(snap({ distillery: "  Ardbeg  ", expression: "  " }), "friend", options()) as string
			).split("\n")[1],
			"Ardbeg",
		);
	});

	test("U01-4 unnamed: identity line omitted, per-verdict date-join intro (cells 5-8) with {date} from injected dateFor; unparseable logged_at -> TypeError", async () => {
		const compose = await loadComposer();
		const expected: Record<string, string> = {
			Loved: "I loved this Islay single malt, logged 30 Jul 2026.",
			Liked: "I liked this Islay single malt, logged 30 Jul 2026.",
			Fine: "This Islay single malt was fine, logged 30 Jul 2026.",
			Disliked: "I disliked this Islay single malt, logged 30 Jul 2026.",
		};
		for (const verdict of VERDICT_LOOP) {
			const out = compose(snap({ verdict, origin: "islay" }), "friend", options()) as string;
			assert.equal(out.split("\n")[0], expected[verdict], `unnamed intro for ${verdict}`);
			assert.equal(out.split("\n").length, 1, "no identity line when unnamed (no tags/poles)");
		}
		assert.throws(
			() => compose(snap({ logged_at: "not-a-date" }), "friend", options()),
			TypeError,
			"unparseable logged_at in the unnamed friend arm is a structurally invalid call (D5)",
		);
	});

	test("U01-5 tag phrase <=3 resolved labels in stored order (cells 9-10); unresolvable ids contribute nothing", async () => {
		const compose = await loadComposer();
		const friendOf = (tags: unknown) =>
			compose(
				snap({ name_override: "Owner Name", flavor_tags: tags }),
				"friend",
				options(),
			) as string;
		assert.equal(
			friendOf(JSON.stringify(["flavor-peat"])),
			"I loved this single malt:\nOwner Name\nPeat.",
			"1 tag -> bare word",
		);
		assert.equal(
			friendOf(JSON.stringify(["flavor-peat", "flavor-smoke"])),
			"I loved this single malt:\nOwner Name\nPeat and smoke.",
			"2 tags -> cell 9",
		);
		assert.equal(
			friendOf(JSON.stringify(["flavor-peat", "flavor-smoke", "flavor-honey"])),
			"I loved this single malt:\nOwner Name\nPeat, smoke and honey.",
			"3 tags -> cell 10 (comma + and, no serial comma)",
		);
		assert.equal(
			friendOf(JSON.stringify(["flavor-peat", "flavor-smoke", "flavor-honey", "flavor-vanilla"])),
			"I loved this single malt:\nOwner Name\nPeat, smoke and honey.",
			">3 resolved tags -> first three in stored order",
		);
		assert.equal(
			friendOf(JSON.stringify(["flavor-gone", "flavor-peat", "flavor-vanilla", "flavor-smoke"])),
			"I loved this single malt:\nOwner Name\nPeat, Vanilla and smoke.",
			"unresolvable ids contribute NOTHING; the cap counts resolved chip words (D6a)",
		);
		assert.equal(
			friendOf(JSON.stringify(["flavor-gone", "flavor-also-gone"])),
			"I loved this single malt:\nOwner Name",
			"all-unresolvable -> experience line omitted entirely",
		);
	});

	test("U01-6 pole fragment: fixed axis order, consumed endpoint words, cells 11-12; null/0/0.5/out-of-range/NaN arms (D7/D9)", async () => {
		const compose = await loadComposer();
		const friendOf = (sliders: Record<string, unknown>) =>
			compose(snap({ name_override: "Owner Name", ...sliders }), "friend", options()) as string;
		assert.equal(
			friendOf({ slider_sweet_dry: 0.25, slider_light_full: 0.75, slider_smooth_punchy: 0.1 }),
			"I loved this single malt:\nOwner Name\nSweet, Full, Smooth.",
			"3 poles -> cell 12 in fixed axis order sweet-dry, light-full, smooth-punchy",
		);
		assert.equal(
			friendOf({ slider_sweet_dry: 0.25, slider_light_full: 0.75 }),
			"I loved this single malt:\nOwner Name\nSweet, Full.",
			"2 poles -> cell 11",
		);
		assert.equal(
			friendOf({ slider_light_full: 0.25 }),
			"I loved this single malt:\nOwner Name\nLight.",
			"1 pole -> bare word",
		);
		assert.equal(
			friendOf({ slider_sweet_dry: 0 }),
			"I loved this single malt:\nOwner Name\nSweet.",
			"stored 0 is a value, not unset (low pole)",
		);
		assert.equal(
			friendOf({ slider_light_full: 1 }),
			"I loved this single malt:\nOwner Name\nFull.",
			"stored 1 is the high pole",
		);
		// Remediation u01-dry-pole-word-unasserted: the sweet_dry HIGH side
		// (>0.5 → logIntensityDry "Dry") was never asserted in any lane (every
		// corpus sweet_dry input was ≤0.5, malformed, or null), so a mutant
		// emitting the wrong high word survived every suite. Full-payload
		// byte pins for the high-side pole:
		assert.equal(
			friendOf({ slider_sweet_dry: 0.75 }),
			"I loved this single malt:\nOwner Name\nDry.",
			"high-side sweet_dry pole (>0.5) is the Dry endpoint word (D7)",
		);
		assert.equal(
			friendOf({ slider_sweet_dry: 1 }),
			"I loved this single malt:\nOwner Name\nDry.",
			"stored 1 is the sweet_dry high pole (Dry)",
		);
		assert.equal(
			friendOf({ slider_sweet_dry: 0.5 }),
			"I loved this single malt:\nOwner Name",
			"exactly 0.5 is answered-but-poleless -> contributes nothing (line omitted)",
		);
		assert.equal(
			friendOf({ slider_sweet_dry: 0.5, slider_light_full: 0.8 }),
			"I loved this single malt:\nOwner Name\nFull.",
			"0.5 axis contributes nothing while other axes still fill",
		);
		assert.equal(
			friendOf({ slider_sweet_dry: 1.5 }),
			"I loved this single malt:\nOwner Name",
			"out-of-range axis absent (D9)",
		);
		assert.equal(
			friendOf({ slider_light_full: Number.NaN }),
			"I loved this single malt:\nOwner Name",
			"NaN axis absent (D9)",
		);
		assert.equal(
			friendOf({ slider_sweet_dry: null }),
			"I loved this single malt:\nOwner Name",
			"explicit null is unset",
		);
	});

	test("U01-7 experience line shapes (cells 13-15); whole line omitted when neither tags nor poles exist", async () => {
		const compose = await loadComposer();
		const out = (tags: unknown, sliders: Record<string, unknown>) =>
			compose(
				snap({ name_override: "Owner Name", flavor_tags: tags, ...sliders }),
				"friend",
				options(),
			) as string;
		assert.equal(
			out(JSON.stringify(["flavor-peat"]), { slider_light_full: 0.8 }),
			"I loved this single malt:\nOwner Name\nPeat — Full.",
			"both -> cell 13 {tags} — {intensity}.",
		);
		assert.equal(
			out(JSON.stringify(["flavor-peat"]), {}),
			"I loved this single malt:\nOwner Name\nPeat.",
			"tags only -> cell 14",
		);
		assert.equal(
			out(null, { slider_sweet_dry: 0.25 }),
			"I loved this single malt:\nOwner Name\nSweet.",
			"poles only -> cell 15",
		);
		assert.equal(
			out(null, {}),
			"I loved this single malt:\nOwner Name",
			"neither -> experience line silently omitted",
		);
	});

	test("U01-8 the two story-pinned full-anatomy friend examples are byte-exact", async () => {
		const compose = await loadComposer();
		assert.equal(
			compose(
				snap({
					verdict: "Loved",
					origin: "islay",
					type: "single malt",
					distillery: "Ardbeg",
					expression: "10",
					flavor_tags: JSON.stringify(["flavor-peat", "flavor-smoke", "flavor-honey"]),
					slider_sweet_dry: 0.2,
					slider_light_full: 0.8,
				}),
				"friend",
				options(),
			),
			"I loved this Islay single malt:\nArdbeg 10\nPeat, smoke and honey — Sweet, Full.",
		);
		assert.equal(
			compose(
				snap({
					verdict: "Liked",
					origin: "speyside",
					type: "single malt",
					slider_light_full: 0.25,
				}),
				"friend",
				options(),
			),
			"I liked this Speyside single malt, logged 30 Jul 2026.\nLight.",
		);
	});
});

// ---------------------------------------------------------------------------
// 6.2-UNIT-002 — AI templates verbatim (template-output family, DEV)
// ---------------------------------------------------------------------------
describe("share-payload: AI templates (6.2-UNIT-002 red scaffold)", () => {
	test("U02-1 find-similar named fill is byte-exact (cell 16; {verdict} verbatim never re-cased; D4 plural bytes)", async () => {
		const compose = await loadComposer();
		// RULE-CONFORMANT variant of the story example (see the recorded U02-2
		// scaffold deviation in the file header): type "Scotch" forces category
		// "Islay Scotch" under {category} = {origin} {type}.
		assert.equal(
			compose(
				snap({
					verdict: "Loved",
					type: "scotch",
					origin: "islay",
					name_override: "Ardbeg 10",
					flavor_tags: JSON.stringify(["flavor-peat", "flavor-smoke"]),
					slider_sweet_dry: 0.25,
				}),
				"ai-find-similar",
				options(),
			),
			"Find me other Scotchs similar to one I Loved: Ardbeg 10 (Islay Scotch) — Peat and smoke, Sweet. Suggest bottles with a one-line reason each.",
		);
		// The story example's {category} byte "Islay single malt" reproduced via
		// the type label that composes it ("single malt" rides verbatim).
		assert.equal(
			compose(
				snap({
					verdict: "Loved",
					type: "single malt",
					origin: "islay",
					name_override: "Ardbeg 10",
					flavor_tags: JSON.stringify(["flavor-peat", "flavor-smoke"]),
					slider_sweet_dry: 0.25,
				}),
				"ai-find-similar",
				options(),
			),
			"Find me other single malts similar to one I Loved: Ardbeg 10 (Islay single malt) — Peat and smoke, Sweet. Suggest bottles with a one-line reason each.",
		);
		// {verdict} is the stored locked word verbatim (NFR-8): "Fine" stays "Fine".
		assert.ok(
			(
				compose(
					snap({ verdict: "Fine", name_override: "Ardbeg 10" }),
					"ai-find-similar",
					options(),
				) as string
			).includes("similar to one I Fine:"),
			"{verdict} fill is the stored word verbatim",
		);
		assert.ok(
			!(
				compose(
					snap({ verdict: "Fine", name_override: "Ardbeg 10" }),
					"ai-find-similar",
					options(),
				) as string
			).includes("one I fine"),
			"{verdict} is never re-cased",
		);
	});

	test("U02-2 find-similar omission rules + unnamed composition (D1); verdict-only story example byte-exact", async () => {
		const compose = await loadComposer();
		const named = (overrides: Record<string, unknown>) =>
			compose(
				snap({ name_override: "Ardbeg 10", type: "scotch", origin: "islay", ...overrides }),
				"ai-find-similar",
				options(),
			) as string;
		// both fragments absent -> drop " — {tags}, {intensity}" entirely
		assert.equal(
			named({}),
			"Find me other Scotchs similar to one I Loved: Ardbeg 10 (Islay Scotch). Suggest bottles with a one-line reason each.",
		);
		// {intensity} absent -> drop ", {intensity}"
		assert.equal(
			named({ flavor_tags: JSON.stringify(["flavor-peat", "flavor-smoke"]) }),
			"Find me other Scotchs similar to one I Loved: Ardbeg 10 (Islay Scotch) — Peat and smoke. Suggest bottles with a one-line reason each.",
		);
		// {tags} absent -> drop "{tags}, "
		assert.equal(
			named({ slider_light_full: 0.8 }),
			"Find me other Scotchs similar to one I Loved: Ardbeg 10 (Islay Scotch) — Full. Suggest bottles with a one-line reason each.",
		);
		// unnamed: {identity} AND {intensity} never composed (D1); {identity} absent drops "{identity} "
		const unnamed = (overrides: Record<string, unknown>) =>
			compose(
				snap({ type: "scotch", origin: "islay", ...overrides }),
				"ai-find-similar",
				options(),
			) as string;
		assert.equal(
			unnamed({ flavor_tags: JSON.stringify(["flavor-peat"]) }),
			"Find me other Scotchs similar to one I Loved: (Islay Scotch) — Peat. Suggest bottles with a one-line reason each.",
			"RULE-CONFORMANT variant of the story's unnamed example (recorded U02-2 deviation: the story byte pairs Scotchs with Islay single malt)",
		);
		assert.equal(
			unnamed({}),
			"Find me other Scotchs similar to one I Loved: (Islay Scotch). Suggest bottles with a one-line reason each.",
		);
		// unnamed with answered sliders STILL drops the intensity fragment (D1)
		// — remediation u02-2-unnamed-poles-substring-negative: the oracle is
		// the byte-exact FULL payload (identity AND intensity fragments
		// dropped), never a substring-only negative; a light_full-answered arm
		// covers the second axis.
		assert.equal(
			unnamed({ slider_sweet_dry: 0.25 }),
			"Find me other Scotchs similar to one I Loved: (Islay Scotch). Suggest bottles with a one-line reason each.",
			"unnamed find-similar never fills {intensity}, even with answered poles (full payload byte-exact)",
		);
		assert.equal(
			unnamed({ slider_light_full: 0.8 }),
			"Find me other Scotchs similar to one I Loved: (Islay Scotch). Suggest bottles with a one-line reason each.",
			"light_full-answered arm: the intensity fragment stays dropped for the unnamed class",
		);
		// verdict-only degradation: the story-pinned example IS self-consistent -> byte-exact
		assert.equal(
			compose(snap({ verdict: "Fine", type: "other" }), "ai-find-similar", options()),
			"Find me other Others similar to one I Fine: (Other). Suggest bottles with a one-line reason each.",
		);
	});

	test("U02-3 buy template named-only byte-exact (cell 17); origin-absent arm; unnamed buy -> TypeError", async () => {
		const compose = await loadComposer();
		assert.equal(
			compose(
				snap({
					verdict: "Loved",
					type: "single malt",
					origin: "islay",
					distillery: "Ardbeg",
					expression: "10",
				}),
				"ai-buy",
				options(),
			),
			"Find the best current price for Ardbeg 10 (Islay single malt) from reputable online shops. Only include results showing the bottle in stock at the quoted price — exclude listings where the price changes on the product page or stock isn't real. Report shop, price, and stock status.",
		);
		assert.equal(
			compose(
				snap({ name_override: "Ardbeg 10", type: "single malt", origin: null }),
				"ai-buy",
				options(),
			),
			"Find the best current price for Ardbeg 10 (single malt) from reputable online shops. Only include results showing the bottle in stock at the quoted price — exclude listings where the price changes on the product page or stock isn't real. Report shop, price, and stock status.",
			"origin absent -> {category} is the type label alone",
		);
		assert.throws(
			() => compose(snap({}), "ai-buy", options()),
			TypeError,
			"buy is named-only: an unnamed buy call is structurally invalid (D9)",
		);
		// 6.2 scaffold correction SC-01 (recorded in the atdd-checklist-6-2
		// corrections log, never silent): the original fixture carried
		// distillery "Ardbeg" — a PRESENT fact under OQ-9 — while the arm's own
		// message describes "no identity facts at all"; the sibling arms U02-4
		// and U03-1 prove that single-fact (name_override-only) buy calls
		// compose. The corrected fixture expresses the message (whitespace-only
		// facts are absence per OQ-9); the TypeError expectation is unchanged.
		assert.throws(
			() =>
				compose(
					snap({ name_override: "   ", distillery: "  ", expression: "\t" }),
					"ai-buy",
					options(),
				),
			TypeError,
			"buy with no identity facts at all is still unnamed (OQ-9: all three facts absent; whitespace-only facts are absence)",
		);
	});

	test("U02-4 the verbatim anti-fraud instruction appears byte-exact in EVERY buy payload", async () => {
		const compose = await loadComposer();
		const antiFraud =
			"Only include results showing the bottle in stock at the quoted price — exclude listings where the price changes on the product page or stock isn't real. Report shop, price, and stock status.";
		for (const verdict of VERDICT_LOOP) {
			for (const identity of [
				{ name_override: "Owner Name" },
				{ distillery: "Ardbeg", expression: "10" },
			]) {
				const out = compose(
					snap({ verdict, type: "scotch", ...identity }),
					"ai-buy",
					options(),
				) as string;
				assert.ok(
					out.includes(antiFraud),
					`anti-fraud instruction must ride every buy payload verbatim (${verdict})`,
				);
			}
		}
	});

	test("U02-5 stored user text rides verbatim: no later fill pass rewrites bytes inside an earlier-inserted fill value (remediation 6-2-buy-identity-token-collision)", async () => {
		const compose = await loadComposer();
		// (a) buy: the stored name_override carries the literal text
		// "{category}" (storable through ordinary 2.3/4.7 input). The category
		// fill must never rewrite bytes inside the identity fill — the
		// user's own words compose verbatim (FR-37/NFR-10 locked-template byte
		// integrity + the composer's fill contract).
		assert.equal(
			compose(
				snap({
					verdict: "Loved",
					type: "scotch",
					origin: null,
					name_override: "Ardbeg {category} 10",
				}),
				"ai-buy",
				options(),
			),
			"Find the best current price for Ardbeg {category} 10 (Scotch) from reputable online shops. Only include results showing the bottle in stock at the quoted price — exclude listings where the price changes on the product page or stock isn't real. Report shop, price, and stock status.",
			"the stored identity's token-shaped bytes stay verbatim; {category} fills only the template's own token",
		);
		// (b) find-similar: a stored UNKNOWN type rides verbatim (D6/D3) —
		// later-token bytes inside it must not corrupt the {type}/{verdict}/
		// {category} fills on a second pass.
		assert.equal(
			compose(
				snap({
					verdict: "Loved",
					type: "mystery {identity} {verdict} blend",
					origin: null,
					name_override: "Ardbeg 10",
				}),
				"ai-find-similar",
				options(),
			),
			"Find me other mystery {identity} {verdict} blends similar to one I Loved: Ardbeg 10 (mystery {identity} {verdict} blend). Suggest bottles with a one-line reason each.",
			"the stored type's token-shaped bytes stay verbatim in {type} and {category}",
		);
		// (b-sibling) a stored unknown ORIGIN rides verbatim too (D6b).
		assert.equal(
			compose(
				snap({
					verdict: "Liked",
					type: "scotch",
					origin: "region {identity}",
					name_override: "Ardbeg 10",
				}),
				"ai-find-similar",
				options(),
			),
			"Find me other Scotchs similar to one I Liked: Ardbeg 10 (region {identity} Scotch). Suggest bottles with a one-line reason each.",
			"the stored origin's token-shaped bytes stay verbatim inside {category}",
		);
		// (b-sibling) the unnamed-friend {date} fill: a stored unknown type
		// embedding "{date}" must not be rewritten by the date fill.
		assert.equal(
			compose(snap({ verdict: "Loved", type: "odd {date} pour" }), "friend", options()),
			"I loved this odd {date} pour, logged 30 Jul 2026.",
			"the unnamed-friend date fill never rewrites bytes inside the category fill",
		);
	});
});

// ---------------------------------------------------------------------------
// 6.2-UNIT-003 — forbidden-content gate (forbidden-content family, DEV + TEA)
// ---------------------------------------------------------------------------
const NOTE_MARKER =
	"SHOULD-NOT-LEAK-NOTE http://evil.example www.leak.example <img src=x> ![pic](https://x.example) #hashtag forgetfuldrinker Sent from my iPad";
const PRICE_MARKER = "SHOULD-NOT-LEAK-PRICE $9.99 #deal http://price.example";

const MARKERS = [
	"http://",
	"https://",
	"www.",
	"#",
	"<img",
	"![",
	"sent from",
	"forgetfuldrinker",
	"forgetful drinker",
	"should-not-leak-note",
	"should-not-leak-price",
] as const;

function assertNoForbidden(payload: unknown): void {
	assert.ok(typeof payload === "string", "payload must be a string");
	const hay = (payload as string).toLowerCase();
	for (const marker of MARKERS) {
		assert.ok(
			!hay.includes(marker),
			`forbidden marker leaked into the composed payload: ${JSON.stringify(marker)} (E6-R01)`,
		);
	}
}

function poisonedSnap(overrides: Record<string, unknown> = {}): Record<string, unknown> {
	return snap({
		notes: NOTE_MARKER,
		price_paid: PRICE_MARKER,
		// rich-but-clean allowed-input fields so every payload line renders (a
		// sparse corpus could pass vacuously) while markers stay only in the
		// fields the composer must never read.
		name_override: "Owner Name",
		distillery: "Distillery Name",
		expression: "Expression Name",
		origin: "islay",
		type: "scotch",
		flavor_tags: JSON.stringify(["flavor-peat", "flavor-smoke", "flavor-honey"]),
		slider_sweet_dry: 0.25,
		slider_light_full: 0.75,
		slider_smooth_punchy: 0.1,
		...overrides,
	});
}

describe("share-payload: forbidden content (6.2-UNIT-003 red scaffold, E6-R01 score 9)", () => {
	test("U03-1 poisoned corpus over the full four-verdict x named/unnamed x target matrix (20 payloads) — no marker class ever surfaces", async () => {
		const compose = await loadComposer();
		let checked = 0;
		for (const verdict of VERDICT_LOOP) {
			const payloads = [
				compose(poisonedSnap({ verdict }), "friend", options()),
				compose(
					poisonedSnap({ verdict, name_override: null, distillery: null, expression: null }),
					"friend",
					options(),
				),
				compose(poisonedSnap({ verdict }), "ai-find-similar", options()),
				compose(
					poisonedSnap({ verdict, name_override: null, distillery: null, expression: null }),
					"ai-find-similar",
					options(),
				),
				compose(poisonedSnap({ verdict }), "ai-buy", options()),
			] as string[];
			for (const payload of payloads) {
				assertNoForbidden(payload);
				checked += 1;
			}
		}
		assert.equal(checked, 20, "non-vacuity: the full 20-payload matrix was checked");
		// The unnamed buy arm is the structurally invalid TypeError arm, not a
		// payload: the disabled state rides the locked share-decisions predicate
		// (decideTargetAvailability -> entryIsUnnamed), consumed by the page —
		// never forked into the composer or the tests.
		assert.throws(
			() =>
				compose(
					poisonedSnap({ name_override: null, distillery: null, expression: null }),
					"ai-buy",
					options(),
				),
			TypeError,
		);
	});

	test("U03-2 composer source-allowlist census: notes/price_paid never read, in-package imports only, zero app-fingerprint bytes", async () => {
		const composerPath = new URL("./share-payload.ts", import.meta.url);
		if (!existsSync(composerPath)) {
			assert.fail(
				"6.2 RED: packages/domain/src/share-payload.ts does not exist yet — the composer is not implemented (census targets the composer source, DEV Task 2)",
			);
		}
		const source = readFileSync(composerPath, "utf8");
		assert.ok(
			!source.includes("notes"),
			"the composer source must never reference notes (allowlist census)",
		);
		assert.ok(
			!source.includes("price_paid"),
			"the composer source must never reference price_paid (allowlist census)",
		);
		const imports = [...source.matchAll(/(?:from|import)\s+["'](\.[^"']+)["']/g)].map((m) => m[1]);
		assert.ok(imports.length > 0, "import census must observe at least one in-package import");
		for (const specifier of imports) {
			assert.ok(
				specifier === "./verdict.ts" || specifier === "./entry-name.ts",
				`composer imports outside the pinned set: ${specifier} (D8: ./verdict.ts + ./entry-name.ts only)`,
			);
		}
		assert.ok(
			!/forgetful ?drinker/i.test(source),
			"zero app-fingerprint bytes in the composer source (E6-R01)",
		);
	});

	test("U03-3 planted-teeth negative: a marker injected through an options cell MUST surface and be CAUGHT (the corpus observes output bytes)", async () => {
		const compose = await loadComposer();
		// 6.2 scaffold correction SC-02 (recorded in the atdd-checklist-6-2
		// corrections log, never silent): the planted poison bytes must carry a
		// MARKERS-class byte or the tooth can never fire (the original
		// "LEAK-MARKER-CELL"/"LEAK-MARKER-TAG" bytes intersect no marker class).
		// The corrected poison rides a marker-class byte inside the injected
		// cell/resolver bytes; the arm's intent (an options-channel leak MUST
		// reach the output and FAIL the marker-absence gate) is unchanged.
		const poisonedOptions = options({
			shareFriendIntroLoved: "I loved this {category}: LEAK-MARKER-CELL http://teeth.example",
		});
		const out = compose(poisonedSnap({ verdict: "Loved" }), "friend", poisonedOptions) as string;
		assert.ok(out.includes("LEAK-MARKER-CELL"), "the poisoned cell byte must reach the output");
		assert.throws(
			() => assertNoForbidden(out),
			/forbidden marker leaked/,
			"the marker-absence assertion must FAIL on a poisoned output — the gate has teeth",
		);
		// second tooth via a resolver: a poisoned tag label must surface and be caught
		const poisonedResolver = options({
			flavorLabelFor: () => "LEAK-MARKER-TAG www.teeth.example",
		});
		const out2 = compose(poisonedSnap({ verdict: "Liked" }), "friend", poisonedResolver) as string;
		assert.ok(out2.includes("LEAK-MARKER-TAG"));
		assert.throws(() => assertNoForbidden(out2), /forbidden marker leaked/);
	});

	test("U03-4 malformed-optional immunity: malformed flavor_tags/sliders/origin degrade to absent silently with poisoned notes/price still fenced", async () => {
		const compose = await loadComposer();
		const malformed = poisonedSnap({
			name_override: null,
			distillery: null,
			expression: null,
			flavor_tags: "not-json{{{",
			slider_sweet_dry: Number.NaN,
			slider_light_full: 7.5,
			origin: 42,
		});
		for (const target of ["friend", "ai-find-similar"] as const) {
			const out = compose(malformed, target, options());
			assert.ok(typeof out === "string", `malformed optionals must not throw (${target}, D9)`);
			assertNoForbidden(out);
		}
		// array-shaped flavor_tags: string array composes; non-string elements -> no tags
		const arrayOut = compose(
			poisonedSnap({ name_override: "Owner Name", flavor_tags: ["flavor-peat", "flavor-smoke"] }),
			"friend",
			options(),
		) as string;
		assert.ok(arrayOut.includes("Peat and smoke"), "already-parsed string arrays are accepted");
		const badArray = compose(
			poisonedSnap({ name_override: "Owner Name", flavor_tags: ["flavor-peat", 7] }),
			"friend",
			options(),
		) as string;
		assert.ok(!badArray.includes("Peat"), "array with non-string elements -> no tags (D9)");
	});
});

// ---------------------------------------------------------------------------
// 6.2-UNIT-004 — sparse degradation (sparse-degradation family domain half)
// ---------------------------------------------------------------------------
describe("share-payload: sparse degradation (6.2-UNIT-004 red scaffold)", () => {
	test("U04-1 verdict-only friend: {category} is the type label alone, NO generic word invented (D3)", async () => {
		const compose = await loadComposer();
		// 6.2 scaffold correction SC-03 (recorded in the atdd-checklist-6-2
		// corrections log, never silent): a degenerate verdict-only entry is
		// UNNAMED (all three identity facts absent), so D5's per-verdict
		// date-join intro applies — the sibling arm U01-4 pins exactly that
		// shape for unnamed friends. The original expected bytes
		// ("I loved this Other:") omitted the date join. The corrected bytes
		// keep the arm's intent (the {category} type fill "Other", no generic
		// word invented) and conform to the frozen cells 5/8.
		assert.equal(
			compose(snap({ verdict: "Loved", type: "other" }), "friend", options()),
			"I loved this Other, logged 30 Jul 2026.",
			"degenerate verdict-only entry composes the guaranteed type fill — no generic arm, no invented copy (unnamed date-join per D5)",
		);
		assert.equal(
			compose(snap({ verdict: "Disliked", type: "other" }), "friend", options()),
			"I disliked this Other, logged 30 Jul 2026.",
		);
	});

	test("U04-2 verdict-only find-similar: story-pinned example byte-exact", async () => {
		const compose = await loadComposer();
		assert.equal(
			compose(snap({ verdict: "Fine", type: "other" }), "ai-find-similar", options()),
			"Find me other Others similar to one I Fine: (Other). Suggest bottles with a one-line reason each.",
		);
	});

	test("U04-3 sparse arms: tags-only / poles-only / origin-absent compose with absent parts omitted, never invented", async () => {
		const compose = await loadComposer();
		assert.equal(
			compose(
				snap({ name_override: "Owner Name", flavor_tags: JSON.stringify(["flavor-peat"]) }),
				"friend",
				options(),
			),
			"I loved this single malt:\nOwner Name\nPeat.",
		);
		assert.equal(
			compose(
				snap({ name_override: "Owner Name", slider_smooth_punchy: 0.9 }),
				"friend",
				options(),
			),
			"I loved this single malt:\nOwner Name\nPunchy.",
		);
		// unnamed + no experience at all -> single-line intro only
		assert.equal(
			compose(snap({ verdict: "Liked", type: "bourbon" }), "friend", options()),
			"I liked this Bourbon, logged 30 Jul 2026.",
		);
		// find-similar tags-alone degradation with unknown type verbatim
		assert.equal(
			compose(
				snap({
					verdict: "Liked",
					type: "mystery spirit",
					flavor_tags: JSON.stringify(["flavor-vanilla"]),
				}),
				"ai-find-similar",
				options(),
			),
			"Find me other mystery spirits similar to one I Liked: (mystery spirit) — Vanilla. Suggest bottles with a one-line reason each.",
		);
	});

	test("U04-4 unknown/retired ids: unresolvable tags contribute nothing (D6a); retired origin id rides VERBATIM via the injected resolver (D6b)", async () => {
		const compose = await loadComposer();
		assert.equal(
			compose(
				snap({
					name_override: "Owner Name",
					origin: "legacy-origin-9",
					flavor_tags: JSON.stringify(["flavor-gone", "flavor-peat"]),
				}),
				"friend",
				options(),
			),
			"I loved this legacy-origin-9 single malt:\nOwner Name\nPeat.",
			"retired origin id rides verbatim (the entry HAS an origin); unresolvable tag id contributes nothing",
		);
		assert.equal(
			compose(
				snap({ verdict: "Liked", type: "scotch", flavor_tags: JSON.stringify(["flavor-gone"]) }),
				"ai-find-similar",
				options(),
			),
			"Find me other Scotchs similar to one I Liked: (Scotch). Suggest bottles with a one-line reason each.",
			"all tags unresolvable -> tags fragment absent under the pinned omission rules",
		);
	});
});

// ---------------------------------------------------------------------------
// D9 malformed-call TypeError corpus (6.2-UNIT-005 scaffold subset — the
// assignment's template-output family carries this corpus; U05-1/2/4 land WITH
// the composer per the brief)
// ---------------------------------------------------------------------------
describe("share-payload: fail-closed boundary (6.2-UNIT-005 scaffold subset, D9)", () => {
	test("U05-3a structurally invalid calls raise TypeError: non-object snapshot / unknown target / blank-or-non-string type / verdict outside VERDICTS", async () => {
		const compose = await loadComposer();
		for (const bad of [null, undefined, 42, "row", []]) {
			assert.throws(
				() => compose(bad, "friend", options()),
				TypeError,
				`snapshot ${JSON.stringify(bad)} must fail closed`,
			);
		}
		for (const target of ["buddy", "ai", "", null, 42]) {
			assert.throws(
				() => compose(snap({ name_override: "Owner Name" }), target as string, options()),
				TypeError,
				`unknown target ${JSON.stringify(target)} must fail closed`,
			);
		}
		for (const type of ["", "   ", null, 42, undefined]) {
			assert.throws(
				() => compose(snap({ type }), "friend", options()),
				TypeError,
				`blank/non-string type ${JSON.stringify(type)} must fail closed (D3)`,
			);
		}
		for (const verdict of ["loved", "LOVED", "Great", "", null, 42]) {
			assert.throws(
				() => compose(snap({ verdict, name_override: "Owner Name" }), "friend", options()),
				TypeError,
				`verdict ${JSON.stringify(verdict)} outside VERDICTS must fail closed`,
			);
		}
	});

	test("U05-3b structurally invalid injected options raise TypeError: missing/non-string template cells, non-function resolvers, unnamed-friend unparseable date", async () => {
		const compose = await loadComposer();
		const missingCell = options();
		delete (missingCell as Record<string, unknown>).shareFriendIntroLoved;
		assert.throws(
			() => compose(snap({ name_override: "Owner Name" }), "friend", missingCell),
			TypeError,
			"missing template cell must fail closed",
		);
		const badCell = options({ shareBuyTemplate: 42 });
		assert.throws(
			() => compose(snap({ name_override: "Owner Name" }), "ai-buy", badCell),
			TypeError,
			"non-string template cell must fail closed",
		);
		const badResolver = options({ flavorLabelFor: 42 });
		assert.throws(
			() => compose(snap({ name_override: "Owner Name" }), "friend", badResolver),
			TypeError,
			"non-function resolver must fail closed",
		);
		const badDate = options({ dateFor: () => null });
		assert.throws(
			() => compose(snap({}), "friend", badDate),
			TypeError,
			"dateFor returning null in the unnamed friend arm is a structurally invalid call (D5)",
		);
	});
});

// ---------------------------------------------------------------------------
// 6.2-UNIT-005 DEV additions (story Task 6 — the scaffold owns U05-3; these
// arms land WITH the composer per the brief and never weaken a scaffold
// assertion): U05-1 determinism, U05-2 input immutability, U05-4 import/
// purity census + public-entry-export-only pin.
// ---------------------------------------------------------------------------
describe("share-payload: purity and fail-closed boundary (6.2-UNIT-005 DEV additions)", () => {
	function deepFreeze<T>(value: T): T {
		if (value !== null && typeof value === "object") {
			for (const key of Object.keys(value as object)) {
				deepFreeze((value as Record<string, unknown>)[key]);
			}
			Object.freeze(value);
		}
		return value;
	}

	test("U05-1 determinism: same-in/same-out forever across repeated and structurally-equal calls", async () => {
		const compose = await loadComposer();
		const named = snap({
			verdict: "Loved",
			origin: "islay",
			name_override: "Ardbeg 10",
			flavor_tags: JSON.stringify(["flavor-peat", "flavor-smoke"]),
			slider_sweet_dry: 0.25,
			slider_light_full: 0.75,
		});
		const first = compose(named, "friend", options()) as string;
		assert.equal(
			compose(named, "friend", options()),
			first,
			"the same objects compose identically",
		);
		assert.equal(
			compose(snap(JSON.parse(JSON.stringify(named))), "friend", options()),
			first,
			"structurally-equal fresh inputs compose identically",
		);
		assert.equal(
			compose(named, "ai-find-similar", options()),
			compose(snap(JSON.parse(JSON.stringify(named))), "ai-find-similar", options()),
			"determinism holds across targets",
		);
	});

	test("U05-2 input immutability: a deeply frozen snapshot + options compose successfully and stay structurally unchanged", async () => {
		const compose = await loadComposer();
		const frozenSnapshot = deepFreeze(
			snap({
				verdict: "Liked",
				origin: "speyside",
				name_override: "Owner Name",
				flavor_tags: JSON.stringify(["flavor-peat"]),
				slider_light_full: 0.8,
			}),
		);
		const frozenOptions = deepFreeze(options());
		const beforeSnapshot = JSON.stringify(frozenSnapshot);
		const beforeOptions = JSON.stringify(frozenOptions, (_key, value) =>
			typeof value === "function" ? "fn" : value,
		);
		const out = compose(frozenSnapshot, "friend", frozenOptions) as string;
		assert.ok(typeof out === "string" && out.length > 0, "frozen inputs still compose");
		assert.equal(
			JSON.stringify(frozenSnapshot),
			beforeSnapshot,
			"the snapshot was never mutated (a mutation attempt would throw on frozen data)",
		);
		assert.equal(
			JSON.stringify(frozenOptions, (_key, value) => (typeof value === "function" ? "fn" : value)),
			beforeOptions,
			"the injected options were never mutated",
		);
	});

	test("U05-4 import/purity census: no runtime/network/token-only-banned imports in the composer source; the public entry is the only in-package consumer", async () => {
		const composerPath = new URL("./share-payload.ts", import.meta.url);
		const source = readFileSync(composerPath, "utf8");
		const banned =
			/(react|react-native|expo-|from\s+["']expo["']|node:|require\(|fetch\(|XMLHttpRequest|setTimeout|setInterval|Date\.now|Math\.random|process\.)/i;
		assert.ok(!banned.test(source), "the composer source stays store-free/RN-free/IO-free (AD-9)");
		// Public-entry-export-only pin (AD-9): inside packages/domain only the
		// public entry consumes the composer module.
		const srcDir = new URL("./", import.meta.url);
		const entries = readdirSync(srcDir).filter((name) => /\.ts$/.test(name));
		let consumers = 0;
		for (const name of entries) {
			if (name === "share-payload.test.ts") continue;
			const text = readFileSync(new URL(name, srcDir), "utf8");
			if (/(?:from|import)\s+["']\.\/share-payload(?:\.ts)?["']/.test(text)) consumers += 1;
		}
		assert.equal(consumers, 1, "exactly one in-package consumer: the public entry (index.ts)");
	});
});
