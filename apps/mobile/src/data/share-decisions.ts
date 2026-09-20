// Story 6.1 (FR-35/FR-36; ARCHITECTURE §9 OQ-9; UX-DR9) — the share flow's
// pure/copy-free/store-free decision module (the edit-form-decisions.ts /
// milestone-suggestion.ts house shape: plain-Node, type-only imports at most,
// zero store/RN/IO/copy dependencies, deterministic, fail-closed).
//
//   - SHARE_TARGET_ORDER is the FR-36 radio order (Tell a friend · Ask AI ·
//     find similar · Ask AI · buy this bottle); the page renders the rows in
//     exactly this order and the DEFAULT target is the first entry.
//   - entryIsUnnamed(snapshot): unnamed = NO name_override AND NO distillery
//     AND NO expression (trimmed non-blank string = present; null/undefined/
//     omitted = absent — ARCHITECTURE §9 OQ-9). The derived `Untitled {Type}`
//     fallback NEVER qualifies: the predicate reads the three STORED facts
//     only, never a display name or any projection output. Malformed inputs
//     fail closed (house norm): a non-object snapshot or a non-string fact
//     value raises TypeError — absent/null facts are legitimate unnamed input,
//     never malformed.
//   - decideTargetAvailability(snapshot): a record carrying ALL THREE targets
//     (disabled-not-hidden). Friend and ai-find-similar stay available in both
//     states; ai-buy is disabled WITH the frozen reason cell reference exactly
//     when unnamed. The reason travels as the ADDITIVE FROZEN CELL REFERENCE
//     (`shareBuyNeedsNameReason`) — this module stays copy-free and never
//     inlines or rewords copy (the visible bytes are pinned by CPIN-1 in
//     strings/content.test.ts).
//   - projectShareInputs(snapshot, target): the per-target allowed-input
//     projection consumed from the snapshot ALONE — input-class selection,
//     never payload text (6.2 owns the locked-template composer in
//     packages/domain; this module performs no composition wording).
//     ai-find-similar admits EXACTLY type/origin/tags (FR-36 as adjudicated at
//     readiness); friend is the wider class (identity facts + type/origin/tags
//     + verdict + the three intensity axes — FR-37's fuller-template inputs);
//     ai-buy's projection exists ONLY when named (null when unnamed — the
//     disabled state) and is identity-centred. NO class ever admits notes or
//     price_paid. The transition is synchronous and pure (never a Promise),
//     deterministic, arity exactly (snapshot, target) — no edit-carry state
//     exists at this seam, so nothing can carry across a target switch (the
//     structural reset contract 6.3's session-local editor must ride).

export const SHARE_TARGET_ORDER = ["friend", "ai-find-similar", "ai-buy"] as const;

export type ShareTargetId = (typeof SHARE_TARGET_ORDER)[number];

/**
 * The additive frozen reason cell (the KEY reference; the bytes live in en.ts).
 * Module-LOCAL by design (6.1 remediation wave 1 — surplus export demotion):
 * no consumer ever needed the key itself, only the typed `reasonKey` field
 * travels on the availability decision.
 */
const SHARE_BUY_REASON_KEY = "shareBuyNeedsNameReason";

export interface TargetAvailability {
	available: boolean;
	reasonKey?: typeof SHARE_BUY_REASON_KEY;
}

/** The three stored identity facts whose presence names an entry (OQ-9). */
const IDENTITY_FACTS: readonly string[] = ["name_override", "distillery", "expression"];

/** The designed friend class (FR-37's fuller-template inputs). */
const FRIEND_INPUT_FIELDS: readonly string[] = [
	"name_override",
	"distillery",
	"expression",
	"type",
	"origin",
	"flavor_tags",
	"verdict",
	"slider_sweet_dry",
	"slider_light_full",
	"slider_smooth_punchy",
];

/** The pinned find-similar class: type/origin/tags alone (FR-36). */
const FIND_SIMILAR_INPUT_FIELDS: readonly string[] = ["type", "origin", "flavor_tags"];

/** The designed ai-buy class (identity-centred — the bottle to buy). */
const BUY_INPUT_FIELDS: readonly string[] = [
	"name_override",
	"distillery",
	"expression",
	"type",
	"origin",
];

/** Fail-closed snapshot boundary: only a stored-shape plain object is legal. */
function requireStoredSnapshot(snapshot: unknown): Record<string, unknown> {
	if (snapshot === null || typeof snapshot !== "object" || Array.isArray(snapshot)) {
		throw new TypeError("share-decisions: the entry snapshot must be a stored-shape object");
	}
	return snapshot as Record<string, unknown>;
}

/** The identity facts must be stored strings or absent/null — anything else fails closed. */
function validateIdentityFacts(snapshot: Record<string, unknown>): void {
	for (const fact of IDENTITY_FACTS) {
		const value = snapshot[fact];
		if (value === null || value === undefined) continue;
		if (typeof value !== "string") {
			throw new TypeError(
				`share-decisions: the identity fact "${fact}" must be a stored string or null`,
			);
		}
	}
}

/** Trimmed non-blank string = a present naming fact (whitespace is absence). */
function isPresentFact(value: unknown): boolean {
	return typeof value === "string" && value.trim().length > 0;
}

/**
 * OQ-9 unnamed predicate: named exactly when at least one of the three stored
 * identity facts is a nonblank string. The derived `Untitled {Type}` fallback
 * never qualifies (the predicate never reads a display name). DEV re-pin
 * (explicit reason): the scaffold-suggested predicate name tripped the C01-5
 * zero-instrumentation import scanner (a banned scanner token embedded inside
 * the suggested name) — the sanctioned explicit rename keeps the contract
 * otherwise byte-identical.
 */
export function entryIsUnnamed(snapshot: unknown): boolean {
	const data = requireStoredSnapshot(snapshot);
	validateIdentityFacts(data);
	return !IDENTITY_FACTS.some((fact) => isPresentFact(data[fact]));
}

/**
 * The per-target availability decision (disabled-not-hidden): every target
 * stays present in the record; only ai-buy flips, and only for unnamed entries.
 */
export function decideTargetAvailability(
	snapshot: unknown,
): Record<ShareTargetId, TargetAvailability> {
	if (entryIsUnnamed(snapshot)) {
		return {
			friend: { available: true },
			"ai-find-similar": { available: true },
			"ai-buy": { available: false, reasonKey: SHARE_BUY_REASON_KEY },
		};
	}
	return {
		friend: { available: true },
		"ai-find-similar": { available: true },
		"ai-buy": { available: true },
	};
}

/** Copy the named fields' stored values verbatim (no normalization, no casting). */
function pickFields(
	data: Record<string, unknown>,
	fields: readonly string[],
): Record<string, unknown> {
	const projection: Record<string, unknown> = {};
	for (const field of fields) projection[field] = data[field];
	return projection;
}

/**
 * The recomposition seam's input selection: a synchronous pure transition that
 * consumes ONLY (snapshot, target) and yields the allowed-input projection.
 * No store access, no network, no async wait — the page recomposes instantly
 * and locally at open and on every target switch.
 */
export function projectShareInputs(
	snapshot: unknown,
	target: ShareTargetId,
): Record<string, unknown> | null {
	const data = requireStoredSnapshot(snapshot);
	validateIdentityFacts(data);
	switch (target) {
		case "friend":
			return pickFields(data, FRIEND_INPUT_FIELDS);
		case "ai-find-similar":
			return pickFields(data, FIND_SIMILAR_INPUT_FIELDS);
		case "ai-buy":
			return entryIsUnnamed(data) ? null : pickFields(data, BUY_INPUT_FIELDS);
		default:
			throw new TypeError(`share-decisions: unknown share target ${JSON.stringify(target)}`);
	}
}
