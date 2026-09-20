// Story 6.2 (FR-37; ARCHITECTURE §9 AD-9) — the pure locked-template share
// payload composer: `composeSharePayload(snapshot, target, options) → string`.
//
// Purity boundary (U05-4 / scripts/gates/check-purity.sh): store-free,
// RN-free, IO-free, COPY-FREE and deterministic — same snapshot + target +
// injected options in, byte-identical payload out, forever; inputs are never
// mutated (including the aliased stored values the 6.1 projection hands
// through). Every user-facing byte is INJECTED: the 17 payload template cells
// + the six consumed intensity endpoint words ride `options`, and the four
// resolvers (type label, origin label, flavor label, date part) are
// caller-owned functions. This module owns no visible copy and declares its
// OWN target union (never the app's ShareTargetId). The private note and the
// price fields of the snapshot are never read: the composer reads ONLY its
// explicit per-target allowlist (6.2-UNIT-003 proves the gate).
//
// Composition rules (binding decisions D1–D9, story spec §Payload anatomy):
//   - friend: per-verdict intro line (verdict word in line 1 for all four
//     verdicts); the identity line only when the entry is named (override →
//     facts-join → absent, NO fallback arm — D2); unnamed composes the
//     per-verdict date-join intro instead (D5, `{date}` from the injected
//     date resolver — an unusable date there is a structurally invalid call);
//     the experience line is `{tags} — {intensity}.` / `{tags}.` /
//     `{intensity}.` and is omitted entirely when neither exists.
//   - ai-find-similar: the one frozen template with `{type}` filled as-is
//     (D4), the stored verdict word verbatim (NFR-8), and the pinned omission
//     rules — each absent fragment drops itself AND the separator bytes that
//     exist solely to join it. Unnamed: the identity and intensity fragments
//     are never composed (D1 adjudication); tags still fill.
//   - ai-buy: named only — an unnamed buy call is structurally invalid
//     (the page's disabled state is the seam; D9 fail-closed).
//   - `{category}` = the resolved origin label (absent when the resolver
//     returns null — D6b) + the resolved type label, space-joined.
//   - Template fills are SINGLE-PASS (one scan substitutes every structural
//     token; inserted values are never rescanned): stored user text that
//     itself contains token-shaped bytes stays byte-verbatim in the payload.
//   - Malformed OPTIONAL stored fields degrade to absent silently (D9):
//     unparseable/non-array tag JSON with non-string elements → no tags;
//     non-finite/out-of-range slider values → that axis absent; a blank or
//     non-string stored origin is absent through the injected resolver.
//     Structurally invalid CALLS (non-object snapshot, unknown target,
//     blank/non-string type, verdict outside the locked vocabulary, missing/
//     non-string injected cells, non-function resolvers, an unusable unnamed
//     friend date) raise TypeError fail-closed.

import { deriveEntryIdentity } from "./entry-name.ts";
import { VERDICTS, type Verdict } from "./verdict.ts";

/** The composer's own target union — never the app's ShareTargetId (D8). */
export type SharePayloadTarget = "friend" | "ai-find-similar" | "ai-buy";

const SHARE_TARGETS: readonly SharePayloadTarget[] = ["friend", "ai-find-similar", "ai-buy"];

/**
 * The injected copy + resolver contract (D8): 17 frozen payload template
 * cells, the six consumed intensity endpoint words, and four caller-owned
 * resolvers. The composer validates every member fail-closed at the boundary.
 */
export interface SharePayloadOptions {
	shareFriendIntroLoved: string;
	shareFriendIntroLiked: string;
	shareFriendIntroFine: string;
	shareFriendIntroDisliked: string;
	shareFriendIntroLovedUnnamed: string;
	shareFriendIntroLikedUnnamed: string;
	shareFriendIntroFineUnnamed: string;
	shareFriendIntroDislikedUnnamed: string;
	shareFriendTagsTwo: string;
	shareFriendTagsThree: string;
	shareFriendIntensityTwo: string;
	shareFriendIntensityThree: string;
	shareFriendExperienceBoth: string;
	shareFriendExperienceTagsOnly: string;
	shareFriendExperienceIntensityOnly: string;
	shareFindSimilarTemplate: string;
	shareBuyTemplate: string;
	logIntensitySweet: string;
	logIntensityDry: string;
	logIntensityLight: string;
	logIntensityFull: string;
	logIntensitySmooth: string;
	logIntensityPunchy: string;
	typeLabelFor: (stored: unknown) => string;
	originLabelFor: (stored: unknown) => string | null;
	flavorLabelFor: (tag: unknown) => string | null;
	dateFor: (iso: unknown) => string | null;
}

/** Every injected string cell + endpoint word (fail-closed presence check). */
const TEMPLATE_CELL_KEYS = [
	"shareFriendIntroLoved",
	"shareFriendIntroLiked",
	"shareFriendIntroFine",
	"shareFriendIntroDisliked",
	"shareFriendIntroLovedUnnamed",
	"shareFriendIntroLikedUnnamed",
	"shareFriendIntroFineUnnamed",
	"shareFriendIntroDislikedUnnamed",
	"shareFriendTagsTwo",
	"shareFriendTagsThree",
	"shareFriendIntensityTwo",
	"shareFriendIntensityThree",
	"shareFriendExperienceBoth",
	"shareFriendExperienceTagsOnly",
	"shareFriendExperienceIntensityOnly",
	"shareFindSimilarTemplate",
	"shareBuyTemplate",
	"logIntensitySweet",
	"logIntensityDry",
	"logIntensityLight",
	"logIntensityFull",
	"logIntensitySmooth",
	"logIntensityPunchy",
] as const;

/** The four injected resolvers (fail-closed function check). */
const RESOLVER_KEYS = ["typeLabelFor", "originLabelFor", "flavorLabelFor", "dateFor"] as const;

/** The fixed intensity axis order with the consumed endpoint-word cells (D7). */
const AXIS_COLUMNS: ReadonlyArray<{
	column: string;
	low: keyof SharePayloadOptions;
	high: keyof SharePayloadOptions;
}> = [
	{ column: "slider_sweet_dry", low: "logIntensitySweet", high: "logIntensityDry" },
	{ column: "slider_light_full", low: "logIntensityLight", high: "logIntensityFull" },
	{ column: "slider_smooth_punchy", low: "logIntensitySmooth", high: "logIntensityPunchy" },
];

/** The per-verdict friend intro cells (verdict word in line 1 — cells 1–4). */
const FRIEND_INTRO_CELLS: Record<Verdict, keyof SharePayloadOptions> = {
	Disliked: "shareFriendIntroDisliked",
	Fine: "shareFriendIntroFine",
	Liked: "shareFriendIntroLiked",
	Loved: "shareFriendIntroLoved",
};

/** The per-verdict unnamed date-join intro cells (D5 — cells 5–8). */
const FRIEND_INTRO_UNNAMED_CELLS: Record<Verdict, keyof SharePayloadOptions> = {
	Disliked: "shareFriendIntroDislikedUnnamed",
	Fine: "shareFriendIntroFineUnnamed",
	Liked: "shareFriendIntroLikedUnnamed",
	Loved: "shareFriendIntroLovedUnnamed",
};

const IDENTITY_FACT_KEYS = ["name_override", "distillery", "expression"] as const;

/** Fail-closed snapshot boundary: only a stored-shape plain object is legal. */
function requireSnapshot(snapshot: unknown): Record<string, unknown> {
	if (snapshot === null || typeof snapshot !== "object" || Array.isArray(snapshot)) {
		throw new TypeError("share-payload: the entry snapshot must be a stored-shape object");
	}
	return snapshot as Record<string, unknown>;
}

/** Fail-closed target boundary: only the composer's own union is legal. */
function requireTarget(target: unknown): SharePayloadTarget {
	if (typeof target !== "string" || !(SHARE_TARGETS as readonly string[]).includes(target)) {
		throw new TypeError(`share-payload: unknown share target ${JSON.stringify(target)}`);
	}
	return target as SharePayloadTarget;
}

/** Fail-closed options boundary: every cell a string, every resolver a function. */
function requireOptions(options: unknown): SharePayloadOptions {
	if (options === null || typeof options !== "object" || Array.isArray(options)) {
		throw new TypeError("share-payload: the injected options must be an options object");
	}
	const record = options as Record<string, unknown>;
	for (const key of TEMPLATE_CELL_KEYS) {
		if (typeof record[key] !== "string") {
			throw new TypeError(`share-payload: the injected template cell "${key}" must be a string`);
		}
	}
	for (const key of RESOLVER_KEYS) {
		if (typeof record[key] !== "function") {
			throw new TypeError(`share-payload: the injected resolver "${key}" must be a function`);
		}
	}
	return options as SharePayloadOptions;
}

/** A blank/non-string stored type is a structurally invalid call (D3/D9). */
function requireStoredType(data: Record<string, unknown>): string {
	const type = data.type;
	if (typeof type !== "string" || type.trim().length === 0) {
		throw new TypeError("share-payload: the stored type must be a nonblank string");
	}
	return type;
}

/** A verdict outside the locked vocabulary is a structurally invalid call (D9). */
function requireStoredVerdict(data: Record<string, unknown>): Verdict {
	const verdict = data.verdict;
	if (typeof verdict !== "string" || !(VERDICTS as readonly string[]).includes(verdict)) {
		throw new TypeError("share-payload: the stored verdict must be a locked vocabulary word");
	}
	return verdict as Verdict;
}

/** Identity facts must be stored strings or absent/null — anything else fails closed. */
function requireIdentityFacts(data: Record<string, unknown>): void {
	for (const key of IDENTITY_FACT_KEYS) {
		const value = data[key];
		if (value === null || value === undefined) continue;
		if (typeof value !== "string") {
			throw new TypeError(
				`share-payload: the identity fact "${key}" must be a stored string or null`,
			);
		}
	}
}

/**
 * The D2 identity fill: the trimmed override, else the facts-join, else null —
 * the SAME precedence owner `deriveEntryName` consumes (no fallback arm here;
 * the `Untitled {Type}` word never enters a payload).
 */
function composeIdentity(data: Record<string, unknown>): string | null {
	return deriveEntryIdentity({
		nameOverride: data.name_override as string | null | undefined,
		distillery: data.distillery as string | null | undefined,
		expression: data.expression as string | null | undefined,
	});
}

/**
 * `{category}` = the resolved origin label (absent when the resolver returns
 * null — D6b verbatim-retained ids ride the resolver's return untouched) plus
 * the resolved type label, space-joined. The type fill always exists at every
 * reachable call site (D3): a blank/non-string stored type already failed
 * closed, and a resolver that cannot produce a nonblank label is a broken
 * injected contract (fail closed).
 */
function composeCategory(data: Record<string, unknown>, options: SharePayloadOptions): string {
	const typeLabel = options.typeLabelFor(data.type);
	if (typeof typeLabel !== "string" || typeLabel.trim().length === 0) {
		throw new TypeError("share-payload: typeLabelFor must resolve a nonblank type label");
	}
	const originLabel = options.originLabelFor(data.origin);
	if (originLabel !== null && typeof originLabel !== "string") {
		throw new TypeError("share-payload: originLabelFor must return a display label or null");
	}
	const originFill =
		typeof originLabel === "string" && originLabel.trim().length > 0 ? originLabel : null;
	return originFill === null ? typeLabel : `${originFill} ${typeLabel}`;
}

/**
 * Single-pass template fill (remediation 6-2-buy-identity-token-collision):
 * ONE scan substitutes every structural token occurrence from the fills map,
 * and inserted fill values are NEVER rescanned — so a caller-owned/stored
 * user-text fill that itself contains later-token bytes (e.g. a
 * `name_override` or a verbatim unknown type carrying the literal text
 * "{category}") stays byte-verbatim in the composed payload, and no later
 * fill pass can rewrite bytes inside an earlier-inserted value.
 * Metacharacter-safe: the replacer's return rides the output literally (the
 * 3.7-U10 house rule). A template token with no fill entry stays literal.
 */
const TEMPLATE_TOKEN = /\{[A-Za-z_]+\}/g;

function fillTemplateOnce(template: string, fills: Record<string, string>): string {
	return template.replace(TEMPLATE_TOKEN, (token) =>
		Object.hasOwn(fills, token) ? (fills[token] as string) : token,
	);
}

/**
 * Positional multi-token fill (cells 9–12): the token occurrences consume the
 * values in order. Split/join mechanics keep replacement metacharacters in
 * stored values literal (the 3.7-U10 house rule). A frozen cell whose token
 * count does not match the value count cannot fulfill the template contract —
 * fail closed.
 */
function fillTokensPositional(template: string, token: string, values: readonly string[]): string {
	const parts = template.split(token);
	if (parts.length - 1 !== values.length) {
		throw new TypeError(
			`share-payload: the injected shape cell carries ${parts.length - 1} "${token}" tokens for ${values.length} fills`,
		);
	}
	let out = parts[0] as string;
	for (let index = 0; index < values.length; index += 1) {
		out += values[index] + (parts[index + 1] as string);
	}
	return out;
}

/**
 * The tag phrase (D6a): resolved labels only, in stored order, capped at the
 * first three RESOLVED chip words; an id the injected resolver cannot resolve
 * contributes nothing. Stored tags are JSON text (an already-parsed string
 * array is accepted too); malformed payloads — non-JSON text, a non-array
 * parse result, or an array carrying non-string elements — degrade the whole
 * field to absent silently (D9).
 */
function composeTagPhrase(
	data: Record<string, unknown>,
	options: SharePayloadOptions,
): string | null {
	let tags: unknown = data.flavor_tags;
	if (typeof tags === "string") {
		try {
			tags = JSON.parse(tags) as unknown;
		} catch {
			return null;
		}
	}
	if (!Array.isArray(tags)) return null;
	const labels: string[] = [];
	for (const tag of tags) {
		if (typeof tag !== "string") return null;
		const label = options.flavorLabelFor(tag);
		if (label !== null && typeof label !== "string") {
			throw new TypeError("share-payload: flavorLabelFor must return a label or null");
		}
		if (typeof label === "string" && label.trim().length > 0) labels.push(label);
	}
	if (labels.length === 0) return null;
	if (labels.length === 1) return labels[0] as string;
	if (labels.length === 2) {
		return fillTokensPositional(options.shareFriendTagsTwo, "{tag}", labels);
	}
	return fillTokensPositional(options.shareFriendTagsThree, "{tag}", labels.slice(0, 3));
}

/**
 * The answered pole fragment (D7): answered axes only, in the fixed axis
 * order, worded by the consumed endpoint cells (<0.5 the low word, >0.5 the
 * high word). Exactly 0.5 is answered-but-poleless and contributes nothing;
 * explicit null is unset; a stored 0 or 1 is a value; a non-finite or
 * out-of-range stored value degrades that axis to absent silently (D9).
 */
function composePoles(data: Record<string, unknown>, options: SharePayloadOptions): string[] {
	const poles: string[] = [];
	for (const axis of AXIS_COLUMNS) {
		const value = data[axis.column];
		if (value === null || value === undefined) continue;
		if (typeof value !== "number" || !Number.isFinite(value)) continue;
		if (value < 0 || value > 1) continue;
		if (value === 0.5) continue;
		poles.push(value < 0.5 ? (options[axis.low] as string) : (options[axis.high] as string));
	}
	return poles;
}

function composePoleFragment(
	poles: readonly string[],
	options: SharePayloadOptions,
): string | null {
	if (poles.length === 0) return null;
	if (poles.length === 1) return poles[0] as string;
	if (poles.length === 2) {
		return fillTokensPositional(options.shareFriendIntensityTwo, "{pole}", poles);
	}
	return fillTokensPositional(options.shareFriendIntensityThree, "{pole}", poles);
}

/**
 * The friend experience line (cells 13–15): `{tags} — {intensity}.` when both
 * fragments exist, `{tags}.` / `{intensity}.` when one does, and the whole
 * line omitted when neither exists (absent parts are never invented).
 */
function composeExperienceLine(
	tagsPhrase: string | null,
	poleFragment: string | null,
	options: SharePayloadOptions,
): string | null {
	if (tagsPhrase !== null && poleFragment !== null) {
		return fillTemplateOnce(options.shareFriendExperienceBoth, {
			"{tags}": tagsPhrase,
			"{intensity}": poleFragment,
		});
	}
	if (tagsPhrase !== null) {
		return fillTemplateOnce(options.shareFriendExperienceTagsOnly, { "{tags}": tagsPhrase });
	}
	if (poleFragment !== null) {
		return fillTemplateOnce(options.shareFriendExperienceIntensityOnly, {
			"{intensity}": poleFragment,
		});
	}
	return null;
}

/** The unnamed friend intro requires a usable injected date (D5 fail-closed). */
function requireInjectedDate(data: Record<string, unknown>, options: SharePayloadOptions): string {
	const date = options.dateFor(data.logged_at);
	if (date !== null && typeof date !== "string") {
		throw new TypeError("share-payload: dateFor must return a date string or null");
	}
	if (typeof date !== "string" || date.trim().length === 0) {
		throw new TypeError(
			"share-payload: the unnamed friend intro requires a parseable logged_at through the injected date resolver",
		);
	}
	return date;
}

/** Friend anatomy: intro (category) → identity (named only) → experience. */
function composeFriend(data: Record<string, unknown>, options: SharePayloadOptions): string {
	const verdict = requireStoredVerdict(data);
	const category = composeCategory(data, options);
	const identity = composeIdentity(data);
	const lines: string[] = [];
	if (identity !== null) {
		lines.push(
			fillTemplateOnce(options[FRIEND_INTRO_CELLS[verdict]] as string, {
				"{category}": category,
			}),
		);
		lines.push(identity);
	} else {
		lines.push(
			fillTemplateOnce(options[FRIEND_INTRO_UNNAMED_CELLS[verdict]] as string, {
				"{category}": category,
				"{date}": requireInjectedDate(data, options),
			}),
		);
	}
	const experience = composeExperienceLine(
		composeTagPhrase(data, options),
		composePoleFragment(composePoles(data, options), options),
		options,
	);
	if (experience !== null) lines.push(experience);
	return lines.join("\n");
}

/**
 * The find-similar template fill with the pinned omission rules: each absent
 * fragment drops itself AND the separator bytes that exist solely to join it.
 * Unnamed (D1 adjudication): the identity and intensity fragments are never
 * composed; tags still fill.
 */
function composeFindSimilar(data: Record<string, unknown>, options: SharePayloadOptions): string {
	const verdict = requireStoredVerdict(data);
	const category = composeCategory(data, options);
	const identity = composeIdentity(data);
	const named = identity !== null;
	const tagsPhrase = composeTagPhrase(data, options);
	const poleFragment = named ? composePoleFragment(composePoles(data, options), options) : null;

	// The omission rules operate on the RAW template bytes BEFORE any fill
	// (each absent fragment drops itself AND the separator bytes that exist
	// solely to join it); the remaining structural tokens then fill in ONE
	// pass, so verbatim stored bytes inside any fill value (an unknown type or
	// origin riding through) can never be rewritten by a later pass (the
	// token-collision class, remediation 6-2-buy-identity-token-collision).
	let prepared = options.shareFindSimilarTemplate;
	const fills: Record<string, string> = {
		"{type}": options.typeLabelFor(data.type),
		"{verdict}": verdict,
		"{category}": category,
	};
	if (tagsPhrase !== null && poleFragment !== null) {
		fills["{tags}"] = tagsPhrase;
		fills["{intensity}"] = poleFragment;
	} else if (tagsPhrase !== null) {
		fills["{tags}"] = tagsPhrase;
		prepared = prepared.replace(", {intensity}", "");
	} else if (poleFragment !== null) {
		fills["{intensity}"] = poleFragment;
		prepared = prepared.replace("{tags}, ", "");
	} else {
		prepared = prepared.replace(" — {tags}, {intensity}", "");
	}
	if (identity === null) {
		prepared = prepared.replace("{identity} ", "");
	} else {
		fills["{identity}"] = identity;
	}
	return fillTemplateOnce(prepared, fills);
}

/** Buy is named only: an unnamed buy call is structurally invalid (D9). */
function composeBuy(data: Record<string, unknown>, options: SharePayloadOptions): string {
	const identity = composeIdentity(data);
	if (identity === null) {
		throw new TypeError("share-payload: the ai-buy target requires a named entry");
	}
	const category = composeCategory(data, options);
	// ONE single-pass fill: the caller-owned identity text is never rescanned,
	// so a stored name carrying token-shaped bytes (e.g. "{category}") stays
	// byte-verbatim (remediation 6-2-buy-identity-token-collision).
	return fillTemplateOnce(options.shareBuyTemplate, {
		"{category}": category,
		"{identity}": identity,
	});
}

/**
 * Compose the locked-template payload for one target. Pure and deterministic:
 * reads only its explicit per-target allowlist of the stored snapshot, never
 * mutates any input, performs no I/O, owns no copy. Raises TypeError for
 * structurally invalid calls (D9); malformed optional stored fields degrade
 * to absent silently.
 */
export function composeSharePayload(snapshot: unknown, target: unknown, options: unknown): string {
	const data = requireSnapshot(snapshot);
	const resolvedTarget = requireTarget(target);
	const resolvedOptions = requireOptions(options);
	requireStoredType(data);
	requireStoredVerdict(data);
	requireIdentityFacts(data);
	switch (resolvedTarget) {
		case "friend":
			return composeFriend(data, resolvedOptions);
		case "ai-find-similar":
			return composeFindSimilar(data, resolvedOptions);
		case "ai-buy":
			return composeBuy(data, resolvedOptions);
	}
}
