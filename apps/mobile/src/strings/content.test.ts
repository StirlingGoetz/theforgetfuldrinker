import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { strings } from "./en.ts";

// ATDD Story 2.2 AC3 content contract (test-design-story-2-2 §D + NFR-9).
// The seeded strings table is discovered by VALUE (key names: implementer's
// choice); the verbatim frozen copies themselves are pinned byte-exact below —
// U+2014 em dashes and ASCII U+0027 apostrophes, verified story↔prd 2026-08-16.
// RED phase: this file fails at the import — apps/mobile/src/strings/en.ts is
// absent until DEV authors the module (never a config failure).

const ALL_VALUES = () => Object.values(strings).filter((v): v is string => typeof v === "string");

test("seeded set is non-vacuous: every value a non-empty string, key counter printed", () => {
	const keys = Object.keys(strings);
	assert.ok(keys.length > 0, "strings table must be seeded (empty table is RED, never a pass)");
	let checked = 0;
	for (const [key, value] of Object.entries(strings)) {
		assert.equal(typeof value, "string", `value for key "${key}" must be a string`);
		assert.ok(value.trim().length > 0, `value for key "${key}" must be non-empty`);
		checked += 1;
	}
	assert.equal(checked, keys.length, "counter consistency: every key's value verified");
	console.log(`[strings] seeded set: ${checked} keys, every value non-empty`);
});

test("frozen NFR-9 error-notice copy is seeded BYTE-EXACT (design §D verbatim map)", () => {
	const values = ALL_VALUES();
	const requiredVerbatim = [
		"Couldn't save — free up space and tap again.",
		"Couldn't save. Your changes are still here.",
		"Try again",
		"This entry can't be found.",
		"Back",
		"Your pours are still here — the palate view couldn't be drawn.",
		"Go to Catalog",
		"This entry can't be read.",
		"Back to entry",
		"Your current record was not changed.",
		"Couldn't load your record.",
		"The Forgetful Drinker — placeholder",
	];
	let pinned = 0;
	for (const verbatim of requiredVerbatim) {
		assert.ok(
			values.includes(verbatim),
			`frozen copy cell missing from the seeded table (byte-exact): ${JSON.stringify(verbatim)}`,
		);
		pinned += 1;
	}
	console.log(
		`[strings] frozen-copy pins: ${pinned}/${requiredVerbatim.length} verbatim cells present`,
	);
});

test("NFR-10-frozen restore sentence appears exactly once (no accidental duplication)", () => {
	const sentence = "Your current record was not changed.";
	const hits = ALL_VALUES().filter((v) => v === sentence);
	assert.equal(
		hits.length,
		1,
		`restore sentence must be present exactly once (got ${hits.length})`,
	);
});

test("byte-drift guards: no value degrades to '--' em-dash or typographic apostrophe U+2019 (R-006)", () => {
	const values = ALL_VALUES();
	assert.ok(values.length > 0, "non-vacuity: values must exist before drift guards run");
	for (const value of values) {
		assert.ok(
			!value.includes("--"),
			`em dash must be U+2014, never a double hyphen: ${JSON.stringify(value)}`,
		);
		assert.ok(
			!value.includes("’"),
			`apostrophes are ASCII U+0027, never typographic U+2019: ${JSON.stringify(value)}`,
		);
	}
	console.log(`[strings] drift guards clean across ${values.length} values`);
});

test("codes are never user-visible: no value equals or embeds an ERR_* code literal (NFR-9/AC1)", () => {
	const values = ALL_VALUES();
	assert.ok(values.length > 0, "non-vacuity: values must exist before the ERR_* sweep");
	for (const value of values) {
		assert.doesNotMatch(
			value,
			/ERR_[A-Z_]+/,
			`user-facing copy must never contain an internal code literal: ${JSON.stringify(value)}`,
		);
	}
	// The forbidden code in particular must never appear in any user-facing form.
	for (const value of values) {
		assert.ok(
			!value.includes("ERR_SHARE_SEND_FAILED"),
			"ERR_SHARE_SEND_FAILED does not exist and never reaches users (AD-9)",
		);
	}
	console.log(`[strings] ERR_* code literals verified absent across ${values.length} values`);
});

// Keyed-lookup contract (P1): the typed accessor makes an unknown key a compile
// error — the probe below is consumed by `tsc --noEmit` (@ts-expect-error bites
// only while the key is genuinely unknown; if it ever became legal, this file
// would itself fail typecheck).
type StringKey = keyof typeof strings;

test("keyed lookup: a known key returns its exact string; an unknown key is a TYPE error", () => {
	const keys = Object.keys(strings) as StringKey[];
	assert.ok(keys.length > 0, "non-vacuity: at least one key must exist");
	// Amendment #2 (noUncheckedIndexedAccess): iterate keys instead of keys[0]
	// index access (which cannot typecheck under base.json); same contract, and
	// now EVERY key's lookup round-trips — strengthened, never weakened.
	let checked = 0;
	for (const knownKey of keys) {
		const lookedUp: string = strings[knownKey];
		// 6b TR-1 (registry C3 repair): comparing lookedUp against strings[knownKey]
		// asserted a value against itself and could never fail. Byte-exactness of every
		// seeded cell is owned by the frozen-pins arm above (all 13 keys covered);
		// this arm proves the round-trip resolves a non-empty string for EVERY key.
		assert.equal(
			typeof lookedUp,
			"string",
			`key "${knownKey}" resolves to a string value in the seeded table`,
		);
		assert.ok(lookedUp.length > 0, "keyed lookup yields the non-empty seeded value");
		checked += 1;
	}
	console.log(
		`[strings] keyed lookup verified over ${checked}/${keys.length} keys (every key round-trips)`,
	);
});

// Story 5.2 CPIN-1/CPIN-2 (ATDD RED scaffold; ADDITIVE — the 2.2 pins above are
// untouched): the seven frozen palate framing cells (UX-DR6; story Dev Notes
// list) are pinned by VALUE like the seeded-set precedent (key naming is the
// dev agent's under the typed accessor contract). RED phase: the new cells do
// not exist yet — the missing verbatim values ARE the expected REDs.

test("Story 5.2 CPIN-1: the frozen palate framing cells are seeded BYTE-EXACT (UX-DR6)", () => {
	const values = ALL_VALUES();
	const requiredVerbatim = [
		"From your {n} pours:",
		"Early signal from {n} pours:",
		"The picture sharpens as you log — around 10 pours it gets genuinely interesting.",
		"So far, in counts",
		"Your palate emerges from what you log.",
		"{n} pours logged · {k} Loved",
		// Bounded headline gap (5.2 Dev Notes): the headline-claim templates the dev
		// agent froze under the same discipline — the engine leaning composes the
		// {family} token; the Emerging variant carries the AC-pinned lowercase
		// "so far" inside the headline.
		"Your palate leans {family}.",
		"Your palate leans {family} so far.",
	];
	let pinned = 0;
	for (const verbatim of requiredVerbatim) {
		assert.ok(
			values.includes(verbatim),
			`frozen palate framing cell missing from the seeded table (byte-exact): ${JSON.stringify(verbatim)}`,
		);
		pinned += 1;
	}
	console.log(
		`[strings] 5.2 palate framing pins: ${pinned}/${requiredVerbatim.length} verbatim cells present`,
	);
});

test("Story 5.2 CPIN-2: the near-empty CTA is a DISTINCT third key with byte-identical wording; the four error cells stay consumed exactly once", () => {
	const values = ALL_VALUES();
	// catalogEmptyLogCta precedent: byte-identical wording to logActionLabel but a
	// DISTINCT control with its OWN key — the palate near-empty CTA is the third.
	const ctaHits = values.filter((v) => v === "Log a pour");
	assert.equal(
		ctaHits.length,
		3,
		`"Log a pour" must ride exactly three distinct keys (bottom bar, catalog empty-state CTA, palate near-empty CTA); found ${ctaHits.length}`,
	);
	// Consumed, never re-added/reworded: each locked error cell exists under its
	// own locked key with its byte-exact value.
	// Oracle defect corrected in-file at DEV (4.8-C07 UNSAFE_queryAllByType
	// precedent class; 5.2 SANCTIONED RE-PIN — 4.6 tombstone precedent): the
	// scaffold's "exists exactly once" premise never executed at RED (the arm
	// failed earlier at the CTA count) and is false for the SHARED recovery word
	// "Try again" — the one-key-per-control house rule (A11Y-3.2-01) gives each
	// error surface its OWN key (logEntryWriteRetryAction,
	// errorEntryWriteEditAction, errorStoreReadAction, errorTaxonomyLoadAction),
	// so the word legitimately rides four locked keys. The pin now proves the
	// consume-don't-re-add contract where it actually binds: keyed existence +
	// byte-exact values for all four locked cells, plus value-uniqueness for the
	// derive pair (the pair this story could actually duplicate).
	const errorStoreReadActionKey: StringKey = "errorStoreReadAction";
	assert.equal(
		strings[errorStoreReadActionKey],
		"Try again",
		"errorStoreReadAction stays consumed byte-exact (the shared recovery word legitimately rides four locked keys)",
	);
	for (const [key, verbatim] of [
		["errorPalateDerive", "Your pours are still here — the palate view couldn't be drawn."],
		["errorPalateDeriveAction", "Go to Catalog"],
		["errorStoreRead", "Couldn't load your record."],
	] as const) {
		const typedKey: StringKey = key;
		assert.equal(
			strings[typedKey],
			verbatim,
			`locked error cell "${key}" stays consumed byte-exact, never re-added/reworded`,
		);
		assert.equal(
			values.filter((v) => v === verbatim).length,
			1,
			`the derive/store-read pair wording stays unique (never duplicated): ${JSON.stringify(verbatim)}`,
		);
	}
	console.log("[strings] 5.2 CTA distinctness + consumed error cells verified");
});

// Story 5.3 CPIN-1/CPIN-2 (DEV; ADDITIVE — the 5.2 pins above are untouched):
// the two evidence-honesty claim-row cells (FR-32; UX-DR6) are pinned by VALUE
// byte-exact like the 5.2 precedent (key naming is the dev agent's under the
// typed accessor contract; the em dash is U+2014). The ATDD red phase deferred
// these arms to DEV (no committed CPIN red for 5.3); the pins land green with
// the cells in the same change. Placeholders only — {Tag}/{k}/{n}/{pole}, no
// digit tokens 3 or 10 (the dedicated copy gate holds).
test("Story 5.3 CPIN-1: the evidence-honesty claim-row cells are seeded BYTE-EXACT (FR-32; UX-DR6)", () => {
	const values = ALL_VALUES();
	const requiredVerbatim = [
		"{Tag} — {k} of {n} Loved",
		"You lean {pole} over {pole} ({k} of {n} answered)",
	];
	let pinned = 0;
	for (const verbatim of requiredVerbatim) {
		assert.ok(
			values.includes(verbatim),
			`frozen evidence-honesty cell missing from the seeded table (byte-exact): ${JSON.stringify(verbatim)}`,
		);
		pinned += 1;
	}
	console.log(
		`[strings] 5.3 evidence-honesty pins: ${pinned}/${requiredVerbatim.length} verbatim cells present`,
	);
});

test("Story 5.3 CPIN-2: consumed endpoint cells stay untouched; the new cells carry placeholders only (no digit tokens)", () => {
	// Consumed, never re-added/reworded: the six locked endpoint words the
	// positional {pole} fill composes from stay byte-exact under their keys.
	const endpointCells = [
		["logIntensitySweet", "Sweet"],
		["logIntensityDry", "Dry"],
		["logIntensityLight", "Light"],
		["logIntensityFull", "Full"],
		["logIntensitySmooth", "Smooth"],
		["logIntensityPunchy", "Punchy"],
	] as const;
	for (const [key, verbatim] of endpointCells) {
		const typedKey: StringKey = key;
		assert.equal(
			strings[typedKey],
			verbatim,
			`locked endpoint cell "${key}" stays consumed byte-exact, never re-added/reworded`,
		);
	}
	// The new cells carry {Tag}/{k}/{n}/{pole} placeholders ONLY — a digit
	// character in the static cell would breach the dedicated copy-threshold
	// gate (Unicode digit-TOKEN semantics: token 3 never, token 10 whitelisted
	// only on the 5.2 sharpening line).
	for (const key of ["palateFamilyFractionTemplate", "palateIntensityAnsweredTemplate"] as const) {
		const typedKey: StringKey = key;
		const value = strings[typedKey];
		assert.ok(
			!/\p{N}/u.test(value),
			`evidence cell "${key}" carries placeholders only (no digit tokens): ${JSON.stringify(value)}`,
		);
	}
	console.log("[strings] 5.3 consumed endpoint cells + placeholder-only evidence cells verified");
});

// @ts-expect-error — NFR-6 typed-accessor contract: unknown keys are compile
// errors, so localization stays additive by construction (never a runtime miss).
const unknownKeyProbe: StringKey = "err.key.that.does.not.exist";
void unknownKeyProbe;

// Story 5.5 ATDD RED scaffold (test-design-story-5-5 §CPIN-1/CPIN-2; story
// Task 5): the additive milestone-suggestion cells are the DEV-phase copy
// and did not exist at scaffold time — CPIN-1 REDed on the missing byte-exact
// cells (the values are discovered by VALUE, so a missing cell is an
// expected-vs-received count failure, never an import/compile failure).
test("Story 5.5 CPIN-1: the one-time milestone suggestion cells are seeded BYTE-EXACT exactly once (FR-34; UX-DR6) — 5.5 REMEDIATION W1 re-pin (explicit reason): the dismiss host's SR accessible name must disclose the permanent one-time consequence, so the additive third cell `milestoneSuggestionDismissAction` joins the two frozen prompt cells (three verbatim cells now)", () => {
	const values = ALL_VALUES();
	const requiredVerbatim = [
		"Your palate is taking shape — protect it",
		"Set up automatic backups",
		"Dismisses this suggestion permanently",
	];
	let pinned = 0;
	for (const verbatim of requiredVerbatim) {
		const hits = values.filter((v) => v === verbatim);
		assert.equal(
			hits.length,
			1,
			`frozen milestone cell must exist BYTE-EXACT exactly once (never re-added, never duplicated): ${JSON.stringify(verbatim)}`,
		);
		pinned += 1;
	}
	// UX-DR6 byte-freeze detail: the headline composes the U+2014 em dash, and
	// both cells carry no digit tokens (the dedicated copy-threshold gate
	// semantics — Unicode digit-TOKEN units).
	const headline = values.find((v) => v === requiredVerbatim[0]);
	assert.ok(headline !== undefined, "the frozen headline cell exists byte-exact");
	assert.ok(headline.includes("—"), "the headline composes the U+2014 em dash byte-exactly");
	for (const verbatim of requiredVerbatim) {
		const value = values.find((v) => v === verbatim);
		assert.ok(value !== undefined, `frozen milestone cell missing: ${JSON.stringify(verbatim)}`);
		assert.ok(
			!/\p{N}/u.test(value),
			`milestone cell carries no digit tokens: ${JSON.stringify(value)}`,
		);
	}
	console.log(
		`[strings] 5.5 milestone suggestion pins: ${pinned}/${requiredVerbatim.length} verbatim cells present`,
	);
});

test("Story 5.5 CPIN-2: the consumed failure-arm cells stay byte-exact and are never reworded or reused by the suggestion; the new cells are distinct additions after the palate block", () => {
	// Consumed, never re-added/reworded: the read-failure arm the suggestion
	// must never overlay keeps its frozen pair byte-exact under its keys.
	const consumedCells = [
		["errorStoreRead", "Couldn't load your record."],
		["errorStoreReadAction", "Try again"],
	] as const;
	for (const [key, verbatim] of consumedCells) {
		const typedKey: StringKey = key;
		assert.equal(
			strings[typedKey],
			verbatim,
			`consumed cell "${key}" stays byte-exact, never reworded by the suggestion work`,
		);
	}
	// The new cells are DISTINCT additions: neither frozen suggestion copy
	// aliases a consumed cell's value (one code per surface, NFR-9), and each
	// appears exactly once across the whole table (CPIN-1's exactly-once half,
	// re-pinned here against accidental duplication).
	const values = ALL_VALUES();
	const suggestionCells = ["Your palate is taking shape — protect it", "Set up automatic backups"];
	for (const verbatim of suggestionCells) {
		assert.equal(
			values.filter((v) => v === verbatim).length,
			1,
			`the suggestion cell is a distinct single addition: ${JSON.stringify(verbatim)}`,
		);
		assert.ok(
			!consumedCells.some(([, consumed]) => consumed === verbatim),
			`the suggestion must never alias the consumed failure-arm copy: ${JSON.stringify(verbatim)}`,
		);
	}
	console.log(
		"[strings] 5.5 consumed failure-arm cells + distinct additive suggestion cells verified",
	);
});

// Story 6.1 ATDD RED scaffold (test-design-story-6-1 §CPIN-1/CPIN-2; story
// Task 1; interleave contract): the four additive share cells (story Task 5
// suggested key names; exact names locked at implementation) do not exist yet
// — CPIN-1 REDs on the named missing-cell assertion (the defensive table
// lookup keeps the suite loadable; never an import failure). CPIN-2 is the
// green-now consumption guard: consumed cells stay byte-exact and the
// pre-provisioned 6.4 error pair stays UNCONSUMED by the share page.

test("Story 6.1 CPIN-1: the four additive share cells are seeded BYTE-EXACT, distinct, exactly once, with no digit tokens (FR-36; NFR-9) — RED: the cells do not exist yet", () => {
	// Defensive table lookup: the additive keys are absent until DEV Task 5
	// lands them — the named RED fires here, never as a load failure.
	const table = strings as unknown as Record<string, unknown>;
	const requiredCells = [
		["shareTargetFriend", "Tell a friend"],
		["shareTargetAiFindSimilar", "Ask AI · find similar"],
		["shareTargetAiBuy", "Ask AI · buy this bottle"],
		["shareBuyNeedsNameReason", "needs a logged name"],
	] as const;
	let pinned = 0;
	for (const [key, verbatim] of requiredCells) {
		assert.equal(
			typeof table[key],
			"string",
			`6.1 CPIN-1 RED: the frozen cell "${key}" is absent from the seeded table — DEV Task 5 adds the additive cells (expected byte-exact: ${JSON.stringify(verbatim)})`,
		);
		assert.equal(
			table[key],
			verbatim,
			`the frozen cell "${key}" must be byte-exact: ${JSON.stringify(verbatim)}`,
		);
		pinned += 1;
	}
	assert.equal(pinned, 4, "non-vacuity: all four additive cells pinned");
	// NFR-9 one code per surface: each cell is a DISTINCT single addition
	// (byte-unique across the whole table, never aliasing a consumed cell).
	const values = ALL_VALUES();
	for (const [, verbatim] of requiredCells) {
		assert.equal(
			values.filter((v) => v === verbatim).length,
			1,
			`the share cell is a distinct single addition: ${JSON.stringify(verbatim)}`,
		);
	}
	// No digit tokens in user-facing copy (the frozen-copy discipline).
	for (const [, verbatim] of requiredCells) {
		assert.doesNotMatch(
			verbatim,
			/\p{Nd}/u,
			`the share copy carries no digit tokens: ${JSON.stringify(verbatim)}`,
		);
	}
	console.log(`[strings] 6.1 share pins: ${pinned}/${requiredCells.length} verbatim cells present`);
});

test("Story 6.1 CPIN-2: the consumed share cells stay byte-exact and the compose-failure pair is CONSUMED by the compose-failed arm (6.4 re-pin)", () => {
	// Consumed, never re-added/reworded: the chrome title, the back exit, and
	// the 6.1-owned full-page error pair keep their frozen bytes under their
	// keys (the funnel target; C02-3 renders exactly this pair).
	const consumedCells = [
		["entryDetailShareLabel", "Share"],
		["backActionLabel", "Back"],
		["errorEntryNotFound", "This entry can't be found."],
		["errorEntryNotFoundAction", "Back"],
	] as const;
	for (const [key, verbatim] of consumedCells) {
		const typedKey: StringKey = key;
		assert.equal(
			strings[typedKey],
			verbatim,
			`consumed cell "${key}" stays byte-exact, never reworded by the share work`,
		);
	}
	// 6.4 SANCTIONED RE-PIN (explicit reason, recorded — never silent): the
	// reserved ERR_SHARE_COMPOSE_FAILED pair is now CONSUMED by the share
	// page's compose-failed arm — Story 6.4's own AC (the epics' FR-40),
	// superseding the 6.1 w1 single-funnel disposition and 6.2 D9's
	// no-re-partition clause. The pair's byte-pin assertions stay
	// byte-identical; only the consumption clause flips.
	const composePair = [
		["errorShareCompose", "This entry can't be read."],
		["errorShareComposeAction", "Back to entry"],
	] as const;
	for (const [key, verbatim] of composePair) {
		const typedKey: StringKey = key;
		assert.equal(strings[typedKey], verbatim, `the seeded pair cell "${key}" stays byte-exact`);
	}
	const sharePage = readFileSync(
		join(import.meta.dirname, "../../app/entry/[id]/share.tsx"),
		"utf8",
	);
	for (const [key] of composePair) {
		assert.ok(
			sharePage.includes(key),
			`the share page's compose-failed arm must consume the seeded compose-failure cell "${key}" (6.4 owns it)`,
		);
	}
	console.log("[strings] 6.1 consumed cells + consumed 6.4 pair verified");
});

// Story 6.2 ATDD RED scaffold (test-design-story-6-2 §L1b CPIN-1/CPIN-2;
// story Task 4; E6-R05 byte-pin floor). The 18 additive payload-template cells
// (story spec §Frozen-copy inventory — EXACT bytes binding; suggested key
// names, final at implementation) do not exist yet — CPIN-1 REDs on the named
// missing-cell assertion via the defensive table lookup (the 6.1 CPIN
// pattern; never a load failure). Byte-exact + distinct + exactly-once +
// no-digit-token, mirroring content.test.ts's 6.1 block. CPIN-2 is the
// consumed-cells guard plus the 6.1 CPIN-2 negative extended: the
// pre-provisioned 6.4 compose-failure pair stays UNCONSUMED by the share page.

test("Story 6.2 CPIN-1: the 18 additive payload-template cells are seeded BYTE-EXACT, distinct, exactly once, with no digit tokens (FR-37; NFR-9) — RED: the cells do not exist yet", () => {
	const table = strings as unknown as Record<string, unknown>;
	const requiredCells = [
		["shareFriendIntroLoved", "I loved this {category}:"],
		["shareFriendIntroLiked", "I liked this {category}:"],
		["shareFriendIntroFine", "This {category} was fine:"],
		["shareFriendIntroDisliked", "I disliked this {category}:"],
		["shareFriendIntroLovedUnnamed", "I loved this {category}, logged {date}."],
		["shareFriendIntroLikedUnnamed", "I liked this {category}, logged {date}."],
		["shareFriendIntroFineUnnamed", "This {category} was fine, logged {date}."],
		["shareFriendIntroDislikedUnnamed", "I disliked this {category}, logged {date}."],
		["shareFriendTagsTwo", "{tag} and {tag}"],
		["shareFriendTagsThree", "{tag}, {tag} and {tag}"],
		["shareFriendIntensityTwo", "{pole}, {pole}"],
		["shareFriendIntensityThree", "{pole}, {pole}, {pole}"],
		["shareFriendExperienceBoth", "{tags} — {intensity}."],
		["shareFriendExperienceTagsOnly", "{tags}."],
		["shareFriendExperienceIntensityOnly", "{intensity}."],
		[
			"shareFindSimilarTemplate",
			"Find me other {type}s similar to one I {verdict}: {identity} ({category}) — {tags}, {intensity}. Suggest bottles with a one-line reason each.",
		],
		[
			"shareBuyTemplate",
			"Find the best current price for {identity} ({category}) from reputable online shops. Only include results showing the bottle in stock at the quoted price — exclude listings where the price changes on the product page or stock isn't real. Report shop, price, and stock status.",
		],
		["shareSparseNameNote", "No name logged yet — add one in Edit for a findable share."],
	] as const;
	let pinned = 0;
	for (const [key, verbatim] of requiredCells) {
		assert.equal(
			typeof table[key],
			"string",
			`6.2 CPIN-1 RED: the frozen cell "${key}" is absent from the seeded table — DEV Task 4 adds the additive cells (expected byte-exact: ${JSON.stringify(verbatim)})`,
		);
		assert.equal(
			table[key],
			verbatim,
			`the frozen cell "${key}" must be byte-exact: ${JSON.stringify(verbatim)}`,
		);
		pinned += 1;
	}
	assert.equal(pinned, 18, "non-vacuity: all 18 additive cells pinned");
	// NFR-9 one code per surface: each cell is a DISTINCT single addition
	// (byte-unique across the whole table, never aliasing a consumed cell).
	const values = ALL_VALUES();
	for (const [, verbatim] of requiredCells) {
		assert.equal(
			values.filter((v) => v === verbatim).length,
			1,
			`the 6.2 cell is a distinct single addition: ${JSON.stringify(verbatim)}`,
		);
	}
	// No digit tokens in user-facing copy (the frozen-copy discipline).
	for (const [, verbatim] of requiredCells) {
		assert.doesNotMatch(
			verbatim,
			/\p{Nd}/u,
			`the 6.2 copy carries no digit tokens: ${JSON.stringify(verbatim)}`,
		);
	}
	console.log(`[strings] 6.2 pins: ${pinned}/${requiredCells.length} verbatim cells present`);
});

test("Story 6.2 CPIN-2: the consumed payload-fill cells stay byte-exact and the compose-failure pair is CONSUMED by the compose-failed arm (6.4 re-pin)", () => {
	// Consumed, never re-added/re-cased: the six logIntensity endpoint words
	// (the D7 pole fills), the type labels + catalogTypeOther (the D3
	// guaranteed type fill), and the 6.1 share target/reason cells.
	const consumedCells = [
		["logIntensitySweet", "Sweet"],
		["logIntensityDry", "Dry"],
		["logIntensityLight", "Light"],
		["logIntensityFull", "Full"],
		["logIntensitySmooth", "Smooth"],
		["logIntensityPunchy", "Punchy"],
		["logTypeScotch", "Scotch"],
		["catalogTypeOther", "Other"],
		["shareTargetFriend", "Tell a friend"],
		["shareTargetAiFindSimilar", "Ask AI · find similar"],
		["shareTargetAiBuy", "Ask AI · buy this bottle"],
		["shareBuyNeedsNameReason", "needs a logged name"],
	] as const;
	for (const [key, verbatim] of consumedCells) {
		const typedKey: StringKey = key;
		assert.equal(
			strings[typedKey],
			verbatim,
			`consumed cell "${key}" stays byte-exact, never reworded by the payload-composition work`,
		);
	}
	// 6.4 SANCTIONED RE-PIN (explicit reason, recorded — never silent): the
	// reserved 6.4 pair stays seeded and byte-exact, and is now CONSUMED by
	// the share page's compose-failed arm (no import omission, no render
	// omission — compose-failure is 6.4's OWN AC; the 6.2 D9
	// no-re-partition clause is superseded by the epics' FR-40).
	const composePair = [
		["errorShareCompose", "This entry can't be read."],
		["errorShareComposeAction", "Back to entry"],
	] as const;
	for (const [key, verbatim] of composePair) {
		const typedKey: StringKey = key;
		assert.equal(strings[typedKey], verbatim, `the seeded pair cell "${key}" stays byte-exact`);
	}
	const sharePage = readFileSync(
		join(import.meta.dirname, "../../app/entry/[id]/share.tsx"),
		"utf8",
	);
	for (const [key] of composePair) {
		assert.ok(
			sharePage.includes(key),
			`the share page's compose-failed arm must consume the seeded compose-failure cell "${key}" (6.4 owns it)`,
		);
	}
	console.log("[strings] 6.2 consumed cells + consumed 6.4 pair verified");
});

// Story 6.3 ATDD RED scaffold (test-design-story-6-3 §L1b CPIN-6.3a/6.3b;
// story Task 2; E6-R05 byte-pin floor; the sanctioned pre-implementation
// phase — NOT one of the three binding interleave families). The three
// additive preview cells (story spec §Tasks/Task 2; FR-38; readiness gate 8)
// do not exist yet — CPIN-6.3a REDs on the named missing-cell assertion via
// the defensive table lookup (the 6.1/6.2 CPIN pattern; never a load
// failure). `sharePreviewLabel` "EXACTLY WHAT SENDS:" is FOUNDER-FROZEN
// verbatim (copy freeze — changing it is a founder-level decision, forbidden
// at story level); the trailing colon is part of the frozen bytes. The
// ✎/Edit control bytes are AC-grounded and ride DISTINCT keys — never
// reused or reworded from the detail page's entryDetailEditIcon /
// entryDetailEditLabel. CPIN-6.3b is the consumed-cells continuity: the new
// cells are consumed by the share page and the pre-provisioned 6.4
// compose-failure pair stays UNCONSUMED (the 6.2 CPIN-2 negative extended
// additively, never weakened).

test("Story 6.3 CPIN-6.3a: the three additive preview cells are seeded BYTE-EXACT, distinct, exactly once, with no digit tokens (FR-38; founder-frozen label) — RED: the cells do not exist yet", () => {
	const table = strings as unknown as Record<string, unknown>;
	const requiredCells = [
		["sharePreviewLabel", "EXACTLY WHAT SENDS:"],
		["sharePreviewEditIcon", "✎"],
		["sharePreviewEditLabel", "Edit"],
	] as const;
	let pinned = 0;
	for (const [key, verbatim] of requiredCells) {
		assert.equal(
			typeof table[key],
			"string",
			`6.3 CPIN-6.3a RED: the frozen cell "${key}" is absent from the seeded table — DEV Task 2 adds the additive cells (expected byte-exact: ${JSON.stringify(verbatim)})`,
		);
		assert.equal(
			table[key],
			verbatim,
			`the frozen cell "${key}" must be byte-exact: ${JSON.stringify(verbatim)}`,
		);
		pinned += 1;
	}
	assert.equal(pinned, 3, "non-vacuity: all 3 additive preview cells pinned");
	// NFR-9 one code per surface: each cell is a distinct single addition that
	// never aliases a consumed cell. 6.3 SCAFFOLD CORRECTION (recorded,
	// explicit reason — never silent): the scaffolded exactly-once loop over
	// ALL three verbatim values is unsatisfiable for the AC-grounded control
	// bytes — the story freezes `sharePreviewEditIcon` to "✎" and
	// `sharePreviewEditLabel` to "Edit", the SAME bytes the detail page's
	// entryDetailEditIcon/entryDetailEditLabel already pin under their own
	// keys (distinct keys, never reused cells — the byte-identical-values-
	// across-distinct-keys precedent is catalogEmptyLogCta/logActionLabel;
	// NFR-9 binds one CODE per surface, not byte coincidence). The corrected
	// assertion preserves the tooth's anti-aliasing intent: the founder-frozen
	// label stays byte-unique across the whole table, and each control byte
	// may occur ONLY as the named AC-bound twin pair (exactly twice: the 6.3
	// cell + its detail-page twin, both byte-verified) — any third occurrence
	// still fails.
	const values = ALL_VALUES();
	assert.equal(
		values.filter((v) => v === "EXACTLY WHAT SENDS:").length,
		1,
		`the founder-frozen preview label is a distinct single addition: ${JSON.stringify("EXACTLY WHAT SENDS:")}`,
	);
	const twinPairs = [
		["sharePreviewEditIcon", "✎", "entryDetailEditIcon"],
		["sharePreviewEditLabel", "Edit", "entryDetailEditLabel"],
	] as const;
	for (const [key, verbatim, twinKey] of twinPairs) {
		assert.equal(
			values.filter((v) => v === verbatim).length,
			2,
			`the AC-bound control byte occurs only as the 6.3 cell + its named detail-page twin: ${JSON.stringify(verbatim)}`,
		);
		assert.equal(
			table[twinKey],
			verbatim,
			`the twin cell "${twinKey}" stays byte-exact under its own key`,
		);
		assert.notEqual(key, twinKey, "the 6.3 key is distinct from its detail-page twin");
	}
	// No digit tokens in user-facing copy (the frozen-copy discipline).
	for (const [, verbatim] of requiredCells) {
		assert.doesNotMatch(
			verbatim,
			/\p{Nd}/u,
			`the 6.3 copy carries no digit tokens: ${JSON.stringify(verbatim)}`,
		);
	}
	console.log(`[strings] 6.3 pins: ${pinned}/${requiredCells.length} verbatim cells present`);
});

test("Story 6.3 CPIN-6.3b: the preview cells are consumed by the share page and the compose-failure pair is CONSUMED by the compose-failed arm (6.4 re-pin — the continuation clause flips, the consumption pins stay)", () => {
	const sharePage = readFileSync(
		join(import.meta.dirname, "../../app/entry/[id]/share.tsx"),
		"utf8",
	);
	// The three preview cells are consumed by the share page (the key names
	// ride the page source; the BYTES bind and are byte-pinned by CPIN-6.3a).
	for (const key of ["sharePreviewLabel", "sharePreviewEditIcon", "sharePreviewEditLabel"]) {
		assert.ok(sharePage.includes(key), `the share page must consume the preview cell "${key}"`);
	}
	// 6.4 SANCTIONED RE-PIN (explicit reason, recorded — never silent): the
	// 6.3 block carried the 6.1/6.2 unconsumed negative "extended additively";
	// Story 6.4's own AC (the epics' FR-40) consumes the pair through the
	// compose-failed arm, so the continuation clause flips with the same
	// explicit reason. The pair's byte-pin assertions stay byte-identical.
	const composePair = [
		["errorShareCompose", "This entry can't be read."],
		["errorShareComposeAction", "Back to entry"],
	] as const;
	for (const [key, verbatim] of composePair) {
		const typedKey: StringKey = key;
		assert.equal(strings[typedKey], verbatim, `the seeded pair cell "${key}" stays byte-exact`);
		assert.ok(
			sharePage.includes(key),
			`the share page's compose-failed arm must consume the seeded compose-failure cell "${key}" (6.4 owns it)`,
		);
	}
	console.log("[strings] 6.3 preview cells consumed + consumed 6.4 pair continuity verified");
});

// Story 6.4 DEV block (test-design-story-6-4 §L1b 6.4-NODE-001 CPIN-6.4a/6.4b;
// story Task 2; E6-R05 byte-pin floor): the ONE additive send cell is
// byte-frozen to the epics'/UX spec's verbatim "Share…" bytes (the ellipsis
// verified as U+2026 against the pinned epics bytes at implementation); the
// icon is NOT a new cell — the UX spec's reuse directive binds it to the
// EXISTING entryDetailShareIcon "↑" cell (consumed, never re-added; the
// byte-identical-values-across-distinct-keys precedent is catalogEmptyLogCta
// / sharePreviewEdit*). CPIN-6.4b is the consumed-cells continuity: the send
// cell is consumed by the page, the compose-failure pair stays consumed by
// the compose-failed arm, and the icon stays consumed-not-re-added.

test("Story 6.4 CPIN-6.4a: the additive send cell is seeded BYTE-EXACT, distinct, exactly once, with no digit tokens (FR-39; NFR-9)", () => {
	const table = strings as unknown as Record<string, unknown>;
	const requiredCells = [["shareSendLabel", "Share…"]] as const;
	let pinned = 0;
	for (const [key, verbatim] of requiredCells) {
		assert.equal(
			typeof table[key],
			"string",
			`the frozen cell "${key}" must exist in the seeded table (expected byte-exact: ${JSON.stringify(verbatim)})`,
		);
		assert.equal(
			table[key],
			verbatim,
			`the frozen cell "${key}" must be byte-exact: ${JSON.stringify(verbatim)}`,
		);
		pinned += 1;
	}
	assert.equal(pinned, 1, "non-vacuity: the additive send cell pinned");
	// The ellipsis is the EXACT pinned codepoint U+2026 (the epics' verbatim
	// bytes — never a three-period ASCII stand-in).
	assert.equal(
		(table.shareSendLabel as string).codePointAt(5),
		0x2026,
		"the send label's ellipsis is the exact U+2026 codepoint",
	);
	// NFR-9 one code per surface: the send label is a distinct single addition
	// (the detail page's "Share" label cell is NOT reused — different bytes).
	const values = ALL_VALUES();
	assert.equal(
		values.filter((v) => v === "Share…").length,
		1,
		`the send label is a distinct single addition: ${JSON.stringify("Share…")}`,
	);
	// No digit tokens in user-facing copy (the frozen-copy discipline).
	assert.doesNotMatch("Share…", /\p{Nd}/u, "the send copy carries no digit tokens");
	console.log("[strings] 6.4 pins: 1/1 verbatim cell present (U+2026 verified)");
});

test("Story 6.4 CPIN-6.4b: the send cell and the compose-failure pair are consumed by the share page (continuity)", () => {
	const sharePage = readFileSync(
		join(import.meta.dirname, "../../app/entry/[id]/share.tsx"),
		"utf8",
	);
	// The send cell is consumed by the page (the key rides the page source;
	// the BYTES bind and are byte-pinned by CPIN-6.4a).
	assert.ok(
		sharePage.includes("shareSendLabel"),
		"the share page must consume the send cell shareSendLabel",
	);
	// The icon byte is CONSUMED, never re-added: the page rides the EXISTING
	// entryDetailShareIcon cell (the UX spec's reuse directive).
	assert.ok(
		sharePage.includes("entryDetailShareIcon"),
		"the share page must consume the existing entryDetailShareIcon icon cell",
	);
	// The compose-failure pair stays consumed by the compose-failed arm (the
	// 6.4 re-pin continuity; byte-pinned above and in the 6.1/6.2/6.3 blocks).
	for (const key of ["errorShareCompose", "errorShareComposeAction"]) {
		assert.ok(sharePage.includes(key), `the share page's compose-failed arm must consume "${key}"`);
	}
	console.log("[strings] 6.4 consumed cells continuity verified");
});

// Story 7.1 DEV block (test-design-story-7-1 §7.1-NODE-001 CPIN-7.1a/7.1b;
// story Task 6; E7-R09 byte-pin floor): the EIGHT additive E7-owned cells are
// byte-frozen to the page-spec 5.1 copy-table bytes (State A section label +
// headline + body, the State A CTA, the State B status-row cells, and the
// AC-frozen ERR_BACKUP_FAILED setup-failure reason). The em dash in the body is
// U+2014; the ✓ glyph rides the status-title cell and never carries meaning
// alone (the composed announcement carries the word). CPIN-7.1b is the
// ownership-split header mapping amendment: ERR_BACKUP_FAILED resolves to the
// NEW E7-owned settingsBackupFailureReason cell (never the shared 2.2 frozen
// block), and the settings page consumes the cells.

test("Story 7.1 CPIN-7.1a: the eight additive backup-setup cells are seeded BYTE-EXACT, distinct, exactly once, with no digit tokens (FR-41; NFR-9)", () => {
	const table = strings as unknown as Record<string, unknown>;
	const requiredCells = [
		["settingsBackupSectionLabel", "AUTOMATIC BACKUP"],
		["settingsBackupHeadline", "Protect your record"],
		[
			"settingsBackupBody",
			"Back up automatically after every pour you log. Stored as a plain file in a folder you choose — anyone who can open that folder can read it. We never see it.",
		],
		["settingsBackupChooseFolderCta", "Choose a backup folder"],
		["settingsBackupStatusTitle", "✓ Backed up"],
		["settingsBackupLastBackupTemplate", "Last backup: {relative date}, {time}"],
		["settingsBackupFolderTemplate", "Folder: {name}"],
		[
			"settingsBackupFailureReason",
			"Couldn't use that folder. It may be read-only or unavailable.",
		],
	] as const;
	let pinned = 0;
	for (const [key, verbatim] of requiredCells) {
		assert.equal(
			typeof table[key],
			"string",
			`the frozen cell "${key}" must exist in the seeded table (expected byte-exact: ${JSON.stringify(verbatim)})`,
		);
		assert.equal(
			table[key],
			verbatim,
			`the frozen cell "${key}" must be byte-exact: ${JSON.stringify(verbatim)}`,
		);
		pinned += 1;
	}
	assert.equal(pinned, 8, "non-vacuity: the eight additive backup-setup cells pinned");
	// The body's dash is the EXACT pinned codepoint U+2014 (the page-spec bytes —
	// never a hyphen or double-hyphen stand-in).
	const body = table.settingsBackupBody as string;
	assert.equal(
		body.codePointAt(body.indexOf("—")),
		0x2014,
		"the body copy's dash is the exact U+2014 codepoint",
	);
	// NFR-9 one code per surface: every 7.1 value is a DISTINCT single addition.
	const values = ALL_VALUES();
	for (const [, verbatim] of requiredCells) {
		assert.equal(
			values.filter((v) => v === verbatim).length,
			1,
			`the frozen bytes are a distinct single addition: ${JSON.stringify(verbatim)}`,
		);
	}
	// No digit tokens in user-facing copy (the frozen-copy discipline; the
	// relative timestamp composes from the stored instant, never a literal).
	for (const [key] of requiredCells) {
		assert.doesNotMatch(
			table[key] as string,
			/\p{Nd}/u,
			`the cell "${key}" carries no digit tokens`,
		);
	}
	console.log("[strings] 7.1 pins: 8/8 verbatim cells present (U+2014 verified)");
});

test("Story 7.1 CPIN-7.1b: the ownership-split header maps ERR_BACKUP_FAILED to the E7-owned cell and the settings page consumes the cells (continuity)", () => {
	const enSource = readFileSync(join(import.meta.dirname, "en.ts"), "utf8");
	// The header mapping amendment: ERR_BACKUP_FAILED resolves to the NEW
	// E7-owned setup-panel cell (never the shared 2.2 frozen block).
	assert.ok(
		enSource.includes("ERR_BACKUP_FAILED → settingsBackupFailureReason"),
		"the en.ts ownership-split header must map ERR_BACKUP_FAILED → settingsBackupFailureReason",
	);
	assert.ok(
		!enSource.includes("ERR_BACKUP_FAILED → E7-owned setup panel, not seeded"),
		"the stale not-seeded mapping text is replaced by the amendment",
	);
	// The settings page consumes the frozen cells (the BYTES bind via CPIN-7.1a).
	const settingsPage = readFileSync(join(import.meta.dirname, "../../app/settings.tsx"), "utf8");
	for (const key of [
		"settingsBackupSectionLabel",
		"settingsBackupHeadline",
		"settingsBackupBody",
		"settingsBackupChooseFolderCta",
		"settingsBackupStatusTitle",
		"settingsBackupLastBackupTemplate",
		"settingsBackupFolderTemplate",
		"settingsBackupFailureReason",
	]) {
		assert.ok(settingsPage.includes(key), `the settings page must consume "${key}"`);
	}
	// The tombstone posture: the placeholder cell stays seeded with ZERO
	// production consumers (the render suites assert it never renders).
	assert.ok(
		enSource.includes("settingsPlaceholderBody:"),
		"the tombstoned placeholder cell stays seeded (never-renders oracle)",
	);
	console.log("[strings] 7.1 header amendment + consumed cells continuity verified");
});

// Story 7.3 DEV block (test-design-story-7-3 §7.3-STAT-001 ST31-1/ST31-2;
// story Task 3; the frozen-copy interleave family): the ONE additive
// change-folder cell is byte-frozen to the page-spec 5.1 copy-table byte
// (OBJ-5.1-06) — additive DISTINCT key (NFR-9), no digit tokens — and the
// FR-45 statement cell's CPIN continuity stays byte-green (preserved-by-7.1,
// verified-by-7.3; NFR-10: the change flow never removes or alters it).

test("Story 7.3 CPIN-7.3a: the ONE additive change-folder cell is seeded BYTE-EXACT, distinct, exactly once, with no digit tokens (FR-44; NFR-9)", () => {
	const table = strings as unknown as Record<string, unknown>;
	const requiredCells = [["settingsBackupChangeFolderLabel", "Change folder"]] as const;
	let pinned = 0;
	for (const [key, verbatim] of requiredCells) {
		assert.equal(
			typeof table[key],
			"string",
			`the frozen cell "${key}" must exist in the seeded table (expected byte-exact: ${JSON.stringify(verbatim)})`,
		);
		assert.equal(
			table[key],
			verbatim,
			`the frozen cell "${key}" must be byte-exact: ${JSON.stringify(verbatim)}`,
		);
		pinned += 1;
	}
	assert.equal(pinned, 1, "non-vacuity: the ONE additive change-folder cell pinned");
	// NFR-9 one code per surface: the cell's value is a DISTINCT single addition.
	const values = ALL_VALUES();
	for (const [, verbatim] of requiredCells) {
		assert.equal(
			values.filter((v) => v === verbatim).length,
			1,
			`the frozen bytes are a distinct single addition: ${JSON.stringify(verbatim)}`,
		);
	}
	// No digit tokens in user-facing copy (the frozen-copy discipline).
	for (const [key] of requiredCells) {
		assert.doesNotMatch(
			table[key] as string,
			/\p{Nd}/u,
			`the cell "${key}" carries no digit tokens`,
		);
	}
	console.log("[strings] 7.3 pins: 1/1 verbatim change-folder cell present");
});

test("Story 7.3 CPIN-7.3b: the settings page consumes the change-folder cell; the FR-45 statement cell and the failure-reason cell continuity hold (no duplicate cell, never re-added)", () => {
	const enSource = readFileSync(join(import.meta.dirname, "en.ts"), "utf8");
	const settingsPage = readFileSync(join(import.meta.dirname, "../../app/settings.tsx"), "utf8");
	// The page consumes the additive cell (the BYTES bind via CPIN-7.3a).
	assert.ok(
		settingsPage.includes("settingsBackupChangeFolderLabel"),
		'the settings page must consume "settingsBackupChangeFolderLabel"',
	);
	// The failure arm consumes the EXISTING reason cell (never re-added; NFR-9).
	assert.ok(
		settingsPage.includes("settingsBackupFailureReason"),
		'the settings page must consume "settingsBackupFailureReason"',
	);
	// FR-45 preservation (NFR-10): the verbatim statement stays the ONE seeded
	// occurrence in the table — the change flow adds NO duplicate cell.
	const fr45Sentence =
		"Stored as a plain file in a folder you choose — anyone who can open that folder can read it. We never see it.";
	const occurrences = enSource.split(fr45Sentence).length - 1;
	assert.equal(
		occurrences,
		1,
		"the FR-45 sentence stays a single seeded occurrence (no duplicate cell)",
	);
	console.log("[strings] 7.3 consumed cells + FR-45 continuity verified");
});

// Story 7.4 CPIN-7.4a/b (ATDD RED scaffold — the static frozen-copy family,
// ST41-1/ST41-2): the THREE additive export cells are pinned BYTE-EXACT — the
// same shape as the CPIN-7.1a/b + CPIN-7.3a/b precedent, appended after the 7.3
// block. Production `en.ts` is NOT touched by this scaffold task (the 7.4
// dispatch) — the pins FAIL against absence until DEV lands the cells; the DEV
// leaf adds exactly these three cells with the suggested keys (the TEXT is
// frozen, never the key's spelling authority — a key rename at implementation
// is a recorded scaffold correction). The existing CPIN-7.1a/b + 7.3a/b pins
// stay byte-green in the same lane (never re-pinned as failing here).

test("Story 7.4 CPIN-7.4a: the THREE additive export cells are seeded BYTE-EXACT, distinct, exactly once, with no digit tokens (FR-46/FR-49; NFR-9; the transient cell's ✓ rides the words) — RED: the cells do not exist yet", () => {
	const table = strings as unknown as Record<string, unknown>;
	const requiredCells = [
		["settingsExportSectionLabel", "EXPORT / RESTORE"],
		["settingsExportCtaLabel", "Export a copy now"],
		["settingsExportSavedLabel", "Copy saved ✓"],
	] as const;
	let pinned = 0;
	for (const [key, verbatim] of requiredCells) {
		assert.equal(
			typeof table[key],
			"string",
			`the frozen cell "${key}" must exist in the seeded table (expected byte-exact: ${JSON.stringify(verbatim)})`,
		);
		assert.equal(
			table[key],
			verbatim,
			`the frozen cell "${key}" must be byte-exact: ${JSON.stringify(verbatim)}`,
		);
		pinned += 1;
	}
	assert.equal(pinned, 3, "non-vacuity: all THREE additive export cells pinned");
	// FR-49 (the ✓ never carries meaning alone): the transient cell's composed
	// bytes pair ✓ WITH the words — never a bare ✓.
	assert.ok(
		(table.settingsExportSavedLabel as string).includes("Copy saved") &&
			(table.settingsExportSavedLabel as string).includes("✓"),
		"the transient cell pairs ✓ with the words (FR-49 satisfied by the composed cell bytes)",
	);
	// NFR-9 one code per surface: each cell's value is a DISTINCT single addition.
	const values = ALL_VALUES();
	for (const [, verbatim] of requiredCells) {
		assert.equal(
			values.filter((v) => v === verbatim).length,
			1,
			`the frozen bytes are a distinct single addition: ${JSON.stringify(verbatim)}`,
		);
	}
	// No digit tokens in user-facing copy (the frozen-copy discipline).
	for (const [key] of requiredCells) {
		assert.doesNotMatch(
			table[key] as string,
			/\p{Nd}/u,
			`the cell "${key}" carries no digit tokens`,
		);
	}
	console.log("[strings] 7.4 pins: 3/3 verbatim export cells present");
});

test("Story 7.4 CPIN-7.4b: the settings page consumes the export cells; the ownership-split header and the 7.1/7.3 cell continuity hold (no duplicate cell, never re-added) — RED: the page arm does not exist yet", () => {
	const enSource = readFileSync(join(import.meta.dirname, "en.ts"), "utf8");
	const settingsPage = readFileSync(join(import.meta.dirname, "../../app/settings.tsx"), "utf8");
	// Continuity (byte-green): the ownership-split header still maps the locked
	// codes (the E7-owned setup panel mapping is the recorded shape).
	assert.ok(
		enSource.includes("ERR_BACKUP_FAILED → settingsBackupFailureReason"),
		"the ownership-split header mapping stays byte-green",
	);
	// RED: the page consumes the THREE export cells (the BYTES bind via
	// CPIN-7.4a) — the section-3 export surface is the DEV leaf's page arm.
	for (const key of [
		"settingsExportSectionLabel",
		"settingsExportCtaLabel",
		"settingsExportSavedLabel",
	]) {
		assert.ok(
			settingsPage.includes(key),
			`the settings page must consume "${key}" (expected the section-3 export arm, received none)`,
		);
	}
	// Continuity (byte-green): the FR-45 statement stays the ONE seeded
	// occurrence in the table — the export flow adds NO duplicate cell.
	const fr45Sentence =
		"Stored as a plain file in a folder you choose — anyone who can open that folder can read it. We never see it.";
	const occurrences = enSource.split(fr45Sentence).length - 1;
	assert.equal(
		occurrences,
		1,
		"the FR-45 sentence stays a single seeded occurrence (no duplicate cell)",
	);
	console.log("[strings] 7.4 consumed cells + continuity verified");
});

// Story 7.6 CPIN-7.6a/b (ATDD RED scaffold — the static frozen-copy family,
// test-design-story-7-6 §Part d): the THREE additive About cells are pinned
// BYTE-EXACT — the same shape as the CPIN-7.1a/b + 7.3a/b + 7.4a/b precedent,
// appended after the 7.4 block. Production `en.ts` is NOT touched by this
// scaffold task (the 7.6 dispatch) — the pins FAIL against absence until DEV
// lands the cells; the DEV leaf adds exactly these three cells with the
// suggested keys (the TEXT is frozen, never the key's spelling authority — a
// key rename at implementation is a recorded scaffold correction). The TEXT
// bytes bind the CONFIRMED SOURCES: the caps `ABOUT` label rides the
// founder-confirmed sketch bytes (Sketches L37 — the recorded copy-table gap;
// never invented), the privacy statement + feedback link ride the page-spec
// 5.1 copy table (L256/L257, byte-verified; the arrow is U+2192). The existing
// CPIN-7.1a/b + 7.3a/b + 7.4a/b pins stay byte-green in the same lane (never
// re-pinned as failing here).

test("Story 7.6 CPIN-7.6a: the THREE additive About cells are seeded BYTE-EXACT, distinct, exactly once, with no digit tokens (FR-49; NFR-9; the section-4 label rides the founder-confirmed sketch caps bytes) — RED: the cells do not exist yet", () => {
	const table = strings as unknown as Record<string, unknown>;
	const requiredCells = [
		["settingsAboutSectionLabel", "ABOUT"],
		[
			"settingsAboutPrivacyStatement",
			"This app collects no data. Everything stays on your device and in your backup folder.",
		],
		["settingsAboutFeedbackLink", "Send feedback →"],
	] as const;
	let pinned = 0;
	for (const [key, verbatim] of requiredCells) {
		assert.equal(
			typeof table[key],
			"string",
			`the frozen cell "${key}" must exist in the seeded table (expected byte-exact: ${JSON.stringify(verbatim)})`,
		);
		assert.equal(
			table[key],
			verbatim,
			`the frozen cell "${key}" must be byte-exact: ${JSON.stringify(verbatim)}`,
		);
		pinned += 1;
	}
	assert.equal(pinned, 3, "non-vacuity: all THREE additive About cells pinned");
	// The feedback link's arrow is the EXACT pinned codepoint U+2192 (the
	// page-spec OBJ-5.1-11 bytes — never a hyphen-arrow stand-in).
	const feedback = table.settingsAboutFeedbackLink as string;
	assert.equal(
		feedback.codePointAt(feedback.indexOf("→")),
		0x2192,
		"the feedback link's arrow is the exact U+2192 codepoint",
	);
	// NFR-9 one code per surface: each cell's value is a DISTINCT single addition.
	const values = ALL_VALUES();
	for (const [, verbatim] of requiredCells) {
		assert.equal(
			values.filter((v) => v === verbatim).length,
			1,
			`the frozen bytes are a distinct single addition: ${JSON.stringify(verbatim)}`,
		);
	}
	// No digit tokens in user-facing copy (the frozen-copy discipline; the
	// privacy statement and feedback bytes carry none).
	for (const [key] of requiredCells) {
		assert.doesNotMatch(
			table[key] as string,
			/\p{Nd}/u,
			`the cell "${key}" carries no digit tokens`,
		);
	}
	console.log("[strings] 7.6 pins: 3/3 verbatim About cells present (U+2192 verified)");
});

test("Story 7.6 CPIN-7.6b: the settings page consumes the About cells; the ownership-split header and the locked ERR vocabulary gain NOTHING (no ERR code rides section 4); the mailto: recipient is release-config data, never a copy cell — RED: the page arm does not exist yet", () => {
	const enSource = readFileSync(join(import.meta.dirname, "en.ts"), "utf8");
	const settingsPage = readFileSync(join(import.meta.dirname, "../../app/settings.tsx"), "utf8");
	// RED: the page consumes the THREE About cells (the BYTES bind via
	// CPIN-7.6a) — the section-4 About surface is the DEV leaf's page arm.
	for (const key of [
		"settingsAboutSectionLabel",
		"settingsAboutPrivacyStatement",
		"settingsAboutFeedbackLink",
	]) {
		assert.ok(
			settingsPage.includes(key),
			`the settings page must consume "${key}" (expected the section-4 About arm, received none)`,
		);
	}
	// Continuity (byte-green): the ownership-split header mapping stays
	// byte-green — 7.6 gains NOTHING (no ERR code rides section 4).
	assert.ok(
		enSource.includes("ERR_BACKUP_FAILED → settingsBackupFailureReason"),
		"the ownership-split header mapping stays byte-green",
	);
	// The locked ERR vocabulary is UNCHANGED by 7.6: the en.ts source carries
	// EXACTLY the recorded seven-code set — no eighth/ninth member is added.
	const errTokens = [...new Set(enSource.match(/ERR_[A-Z_]+/g) ?? [])].sort();
	assert.deepEqual(errTokens, [
		"ERR_BACKUP_FAILED",
		"ERR_ENTRY_NOT_FOUND",
		"ERR_ENTRY_WRITE_FAILED",
		"ERR_PALATE_DERIVE_FAILED",
		"ERR_RESTORE_INVALID",
		"ERR_SHARE_COMPOSE_FAILED",
		"ERR_STORE_READ_FAILED",
	]);
	// The mailto: recipient is RELEASE/STORE-CONFIG data (the recorded
	// obligation): no en.ts CELL carries the mailto: bytes — the composition
	// never rides copy.
	const mailtoCells = Object.entries(strings).filter(([, value]) =>
		String(value).includes("mailto:"),
	);
	assert.equal(mailtoCells.length, 0, "no strings-table cell carries the mailto: bytes");
	console.log("[strings] 7.6 consumed cells + vocabulary continuity verified");
});
