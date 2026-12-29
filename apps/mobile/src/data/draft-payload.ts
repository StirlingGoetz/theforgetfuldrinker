// Story 3.8 (AC1/AC2) — the draft payload projection: serialize/parse/dirty over
// the capture state the log flow holds. Pinned contract (story Dev Notes):
//   payload = { type, origin, flavors, intensity: { sweetDry?, lightFull?,
//   smoothPunchy? }, distillery, expression } — every key OMITTED when unset,
//   fixed key order (type, origin, flavors, intensity, distillery, expression;
//   axes sweetDry, lightFull, smoothPunchy), `intensity` present only when at
//   least one axis is answered, so an all-unset form serializes to exactly {}.
// Parse is TOLERANT (missing keys, explicit nulls, unknown/retired ids and
// malformed payloads resolve to unset/verbatim analogues — never a crash, never
// a silent migration; AD-7), and the content predicate agrees with the read
// seam's resumable-payload rule (draft-read.ts: an object payload with at least
// one key is resumable) by construction: hasDraftUserContent(state) is true
// exactly when serializeDraftPayload(state) emits at least one key.
// Restore-time presentational expansion is derived here (an expanded-family
// type id requires its group expanded to be visible/selected); picker/filter/
// Other-mode sheet state is never draft data. The flavor-expansion half is
// retired with the always-open visual flavor picker (2026-10-31) — flavor
// selections restore verbatim into their own stages.
// L1 pure module: zero RN/Expo/Node-API imports (mobile Node wrapper consumes
// it).

import { hasJournal, type JournalNotes, readJournal } from "../journal.ts";
export interface DraftCaptureState {
	journal?: JournalNotes;
	type: string | null;
	origin: string | null;
	flavors: string[];
	intensity: { sweetDry?: number | null; lightFull?: number | null; smoothPunchy?: number | null };
	distillery: string;
	expression: string;
}

/** The pinned axis order (story contract; the oracle in the freeze mirrors it). */
const INTENSITY_AXES = ["sweetDry", "lightFull", "smoothPunchy"] as const;

/**
 * The Spirit Type wire ids whose chips render only in the expanded type group
 * (the screen's expanded family: american_single_malt, japanese, canadian,
 * world_whisky). A restored selection of one of these ids is only visible when
 * the type group restores expanded.
 */
const EXPANDED_FAMILY_TYPE_IDS: ReadonlySet<string> = new Set([
	"american_single_malt",
	"japanese",
	"canadian",
	"world_whisky",
]);

/** Blank strings are unset for every scalar text field (the projector's rule). */
function isPresentText(value: unknown): value is string {
	return typeof value === "string" && value !== "";
}

function isAnswered(value: unknown): value is number {
	return typeof value === "number" && Number.isFinite(value);
}

export function serializeDraftPayload(state: DraftCaptureState): string {
	const payload: Record<string, unknown> = {};
	if (isPresentText(state.type)) payload.type = state.type;
	if (isPresentText(state.origin)) payload.origin = state.origin;
	if (state.flavors.length > 0) payload.flavors = [...state.flavors];
	if (state.journal && hasJournal(state.journal)) payload.journal = state.journal;
	const intensity: Record<string, number> = {};
	for (const axis of INTENSITY_AXES) {
		const value = state.intensity[axis];
		if (isAnswered(value)) intensity[axis] = value;
	}
	if (Object.keys(intensity).length > 0) payload.intensity = intensity;
	if (isPresentText(state.distillery)) payload.distillery = state.distillery;
	if (isPresentText(state.expression)) payload.expression = state.expression;
	return JSON.stringify(payload);
}

function parseIntensity(value: unknown, normalizeAxes: boolean): DraftCaptureState["intensity"] {
	if (value === null || typeof value !== "object" || Array.isArray(value)) {
		// Absent/null intensity: an already-parsed record (the read seam hands
		// the draftEntry object) normalizes to explicit null axes; a raw-text
		// tolerant scan keeps the unset analogue verbatim ({}).
		return normalizeAxes ? { sweetDry: null, lightFull: null, smoothPunchy: null } : {};
	}
	const record = value as Record<string, unknown>;
	const intensity: DraftCaptureState["intensity"] = {};
	for (const axis of INTENSITY_AXES) {
		const raw = record[axis];
		intensity[axis] = isAnswered(raw) ? raw : null;
	}
	return intensity;
}

function draftJournal(value: unknown) {
	if (!value || typeof value !== "object") return {};
	const journal = readJournal(value as Record<string, unknown>);
	return hasJournal(journal) ? { journal } : {};
}
export function parseDraftPayload(payload: unknown): DraftCaptureState {
	let record: unknown = payload;
	// An already-parsed record (the read seam's draftEntry) normalizes the axes;
	// a raw string is the tolerant scan (unset stays verbatim).
	let normalizeAxes = true;
	if (typeof payload === "string") {
		normalizeAxes = false;
		try {
			record = JSON.parse(payload);
		} catch {
			record = null;
		}
	}
	if (record === null || typeof record !== "object" || Array.isArray(record)) {
		return { type: null, origin: null, flavors: [], intensity: {}, distillery: "", expression: "" };
	}
	const obj = record as Record<string, unknown>;
	return {
		type: isPresentText(obj.type) ? obj.type : null,
		origin: isPresentText(obj.origin) ? obj.origin : null,
		...draftJournal(obj.journal),
		flavors: Array.isArray(obj.flavors)
			? obj.flavors.filter((tag): tag is string => typeof tag === "string")
			: [],
		intensity: parseIntensity(obj.intensity, normalizeAxes),
		distillery: typeof obj.distillery === "string" ? obj.distillery : "",
		expression: typeof obj.expression === "string" ? obj.expression : "",
	};
}

/**
 * The dirty/content predicate: true exactly when the state carries user
 * content — by construction, exactly when the serialized payload has at least
 * one key, which is exactly the read seam's resumable-payload rule. Never
 * derived from presentational state (expansion, sheet, filter are not content).
 */
export function hasDraftUserContent(state: DraftCaptureState): boolean {
	if (isPresentText(state.type)) return true;
	if (isPresentText(state.origin)) return true;
	if (state.flavors.length > 0 || (state.journal && hasJournal(state.journal))) return true;
	for (const axis of INTENSITY_AXES) {
		if (isAnswered(state.intensity[axis])) return true;
	}
	if (isPresentText(state.distillery)) return true;
	if (isPresentText(state.expression)) return true;
	return false;
}

/**
 * Restore-time presentational expansion, derived from the restored selections:
 * an expanded-family type id requires the type group expanded. The flavor
 * half is RETIRED (cask-complete flavors + visual flavor finder, 2026-10-31):
 * the always-open visual picker renders every active tag at once, so no
 * restored flavor selection can ever require an expansion — the `flavorsExpanded`
 * projection and its starter-id oracle are gone (the payload itself is
 * untouched; flavors restore verbatim as before).
 */
export function deriveRestoredExpansion(state: DraftCaptureState): {
	typesExpanded: boolean;
} {
	const typesExpanded = state.type !== null && EXPANDED_FAMILY_TYPE_IDS.has(state.type);
	return { typesExpanded };
}
