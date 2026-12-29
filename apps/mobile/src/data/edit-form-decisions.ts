// Story 4.7 — the edit form's production decision module (4.7-UNIT-001; the
// deliberately wrong RED scaffold is REPLACED, never extended — the 3.8
// `draft-payload.ts` precedent). Pure, RN-free, copy-free: stored shapes in,
// contracted decisions out. The pre-fill decisions (slider/text/flavor) are
// consumed by the edit page (`app/entry/[id]/edit.tsx`); `decideOriginRekey`
// and `toggleFlavorSelection` are the RN-free mirrors of the COMPONENT-OWNED
// behaviors (the E3 `ChipGroup` adaptive clear-only-invalid effect and its
// `nextSelection` carry) — the edit page never re-implements the cascade
// (story guardrail: clearing binds to the re-key EVENT, load never clears,
// no preselection seeding); the mirrors exist so the re-key/toggle contract
// stays provable in the plain-Node lane over the same seam the L3 suite feeds.
import { type JournalNotes, journalColumn } from "../journal.ts";
import { isRetiredFlavorIdShape } from "./flavor-custom.ts";
//
// Contracted decisions (story T3–T5/T8 + U01/U02):
//   - decideOriginRekey: clear-only-invalid — a selection valid under the new
//     type's option set survives silently; empty stays empty (no preselection
//     seeding — capture's `irish→Ireland` map has NO edit surface); an invalid
//     or held-retired id clears exactly once per transition.
//   - decideSliderValue: unset-null — stored `null` resolves hollow, stored
//     `0` is a value, malformed resolves absent (never fabricated).
//   - decideTextValue: cleared-accepted — an explicitly cleared empty string
//     is a value (never dropped, never coerced); absent resolves absent.
//   - decideFlavorTags / toggleFlavorSelection: held unknown/retired ids ride
//     verbatim in stored order — never choices, never dropped (round-trip-safe
//     for 4.8's touched-only save).

export interface EditOriginRekeyDecision {
	/** The origin selection under the new type's option set. */
	selection: string | null;
	/** True exactly when this transition cleared a previously selected origin. */
	cleared: boolean;
}

export function decideOriginRekey(
	_newType: string,
	selectedOrigin: string | null,
	originIdsForType: readonly string[],
): EditOriginRekeyDecision {
	if (selectedOrigin === null) return { selection: null, cleared: false };
	return originIdsForType.includes(selectedOrigin)
		? { selection: selectedOrigin, cleared: false }
		: { selection: null, cleared: true };
}

export function decideSliderValue(stored: unknown): number | null {
	return typeof stored === "number" && Number.isFinite(stored) ? stored : null;
}

export function decideTextValue(stored: unknown): string | null {
	return typeof stored === "string" ? stored : null;
}

export function decideFlavorTags(stored: unknown): string[] {
	if (!Array.isArray(stored)) return [];
	return stored.filter((tag): tag is string => typeof tag === "string");
}

export function toggleFlavorSelection(
	selected: readonly string[],
	id: string,
	_visibleOptionIds: readonly string[],
): string[] {
	// The full selection carries held ids verbatim — never filtered against the
	// visible options (the component-owned `nextSelection` behaves identically).
	return selected.includes(id) ? selected.filter((value) => value !== id) : [...selected, id];
}

// ─── 2026-11-01 party-review amendment (founder ruling; deferred-work ledger) ───
//
// The edit page's retired-flavor note: the held selection can carry ids the
// current lexicon no longer offers (retired/unknown tags). They stay in the
// selection verbatim (never tiles, never choices — that contract is
// UNCHANGED), but the founder ruled the edit view must not HIDE them: a
// stored flavor the user cannot see is one they cannot review before a save.
// This list feeds a read-only display line ONLY — it never re-enters the
// selection, never feeds the picker, never persists (the save seam is
// untouched). Pure: display order = first-occurrence order of the held
// selection, junk entries and non-strings contribute nothing, malformed
// inputs resolve to the empty list (the note renders for nobody).
// 2026-11-06 re-scope (spec-exhaustive-flavor-coverage.md): free-text CUSTOM
// ids (unknown to the lexicon, not `flavor-`-shaped) render as the picker's
// "Your flavors" tiles instead — this note now carries only the
// RETIRED-CANONICAL class (`flavor-`-prefixed ids the current lexicon no
// longer offers), so the two unknown-id classes never double-display.
export function listRetiredFlavorIds(
	selection: readonly unknown[],
	knownFlavorOptionIds: readonly string[],
): string[] {
	if (!Array.isArray(selection) || !Array.isArray(knownFlavorOptionIds)) return [];
	const known = new Set(knownFlavorOptionIds);
	const seen = new Set<string>();
	const retired: string[] = [];
	for (const tag of selection) {
		if (typeof tag !== "string" || tag.length === 0) continue;
		if (known.has(tag)) continue;
		if (!isRetiredFlavorIdShape(tag)) continue;
		// Display-only dedupe (first occurrence wins): the list feeds a quiet
		// note line, never the stored selection itself.
		if (seen.has(tag)) continue;
		seen.add(tag);
		retired.push(tag);
	}
	return retired;
}

// ─── Story 4.8 — the save-side pure decisions (4.8-UNIT-001; U01/U02) ───
//
// The page-consumed save decisions over the shipped 4.7 form values: the
// touched-only projection (which columns MAY change), the per-column
// STORED-shape value-diff (which columns DID change — the save's real/no-op
// authority, deliberately NOT the exit gate's dirty predicate: a
// touch-without-change or a facts-join name clear is dirty yet diffs empty →
// no-op save), and the name mapping (a CHANGED name writes `name_override`
// trimmed with empty→NULL; an unchanged or untouched name NEVER writes the
// column, so facts-join entries keep `name_override` NULL across a no-op save
// and a retyped-same value never fabricates an override). Pure, RN-free,
// copy-free — plain-Node testable directly. The 4.8 RED scaffold stub
// (`edit-save-scaffold.ts`) was REPLACED by these exports, never extended.

/** The stored `entries` subset the save diffs against (stored shapes exactly). */
export interface EditStoredRow {
	journal?: JournalNotes;
	type: string;
	distillery: string | null;
	expression: string | null;
	name_override: string | null;
	origin: string | null;
	/** JSON text of the id array (the stored shape — never a parsed array). */
	flavor_tags: string | null;
	slider_sweet_dry: number | null;
	slider_light_full: number | null;
	slider_smooth_punchy: number | null;
	verdict: string;
	notes: string | null;
	price_paid: string | null;
}

/** The composed form values the 4.7 body holds (display shapes exactly). */
export interface EditSaveFormValues {
	journal?: JournalNotes;
	verdict: string;
	/** The name field's current text (the 4.7 pre-fill put the display name here). */
	name: string;
	type: string;
	origin: string | null;
	distillery: string | null;
	expression: string | null;
	flavorTags: readonly string[];
	sliders: { sweetDry: number | null; lightFull: number | null; smoothPunchy: number | null };
	notes: string | null;
	pricePaid: string | null;
}

/**
 * The save decision's input: the entry id, the current form values, the
 * form-field keys touched this session (page-local dirty tracking), the
 * loaded row's STORED shape, and the display-ready name the 4.7 pre-fill
 * loaded (the name-mapping baseline).
 */
export interface EditSaveDecisionInput {
	id: string;
	form: EditSaveFormValues;
	touched: readonly string[];
	stored: EditStoredRow;
	loadedName: string;
}

/** Touched form-field keys → the `entries` columns they MAY change. */
export const FORM_FIELD_COLUMNS: Readonly<Record<string, string>> = {
	verdict: "verdict",
	name: "name_override",
	type: "type",
	origin: "origin",
	distillery: "distillery",
	expression: "expression",
	flavorTags: "flavor_tags",
	nose_flavor_tags: "nose_flavor_tags",
	finish_flavor_tags: "finish_flavor_tags",
	finish_afterfeel: "finish_afterfeel",
	finish_persistence: "finish_persistence",

	"sliders.sweetDry": "slider_sweet_dry",
	"sliders.lightFull": "slider_light_full",
	"sliders.smoothPunchy": "slider_smooth_punchy",
	notes: "notes",
	pricePaid: "price_paid",
};

/** U01 — the touched-only projection: stored-shape values per MAY-change column. */
export interface EditSaveProjection {
	columns: Readonly<Record<string, unknown>>;
	/** True exactly when `name_override` is among the projected columns. */
	nameOverrideWritten: boolean;
}

/**
 * U01 — the touched-only projection: a stored-shape value per MAY-change
 * column for the touched fields ONLY (an untouched column is never projected,
 * so the UPDATE can never rewrite it). The name field maps through the
 * readiness-recorded name decision: a touched name whose trimmed value still
 * equals the loaded display name projects NOTHING (no fabricated override
 * from a retyped-same value); a genuinely changed name projects
 * `name_override` trimmed, empty→NULL (the read-time fallback then applies).
 * Held unknown/retired flavor/origin ids ride verbatim in stored order;
 * degenerate input (unknown touched keys, malformed values) never crashes.
 */
export function projectEditSave(input: EditSaveDecisionInput): EditSaveProjection {
	const { form } = input;
	const columns: Record<string, unknown> = {};
	let nameOverrideWritten = false;
	for (const field of input.touched) {
		const column = FORM_FIELD_COLUMNS[field];
		if (column === undefined) continue;
		if (column === "name_override") {
			const trimmed = form.name.trim();
			if (trimmed === input.loadedName.trim()) continue;
			columns.name_override = trimmed.length > 0 ? trimmed : null;
			nameOverrideWritten = true;
			continue;
		}
		columns[column] = projectedFormValue(column, form);
	}
	return { columns, nameOverrideWritten };
}

function normalizedIdentityFact(value: string | null): string | null {
	if (typeof value !== "string") return null;
	const trimmed = value.trim();
	return trimmed.length > 0 ? trimmed : null;
}

function projectedFormValue(column: string, form: EditSaveFormValues): unknown {
	switch (column) {
		case "verdict":
			return form.verdict;
		case "type":
			return form.type;
		case "origin":
			return form.origin;
		case "distillery":
			return normalizedIdentityFact(form.distillery);
		case "expression":
			return normalizedIdentityFact(form.expression);
		case "nose_flavor_tags":
		case "finish_flavor_tags":
		case "finish_afterfeel":
		case "finish_persistence":
			return journalColumn(form.journal, column);
		case "flavor_tags":
			return JSON.stringify([...form.flavorTags]);
		case "slider_sweet_dry":
			return form.sliders.sweetDry;
		case "slider_light_full":
			return form.sliders.lightFull;
		case "slider_smooth_punchy":
			return form.sliders.smoothPunchy;
		case "notes":
			return form.notes;
		case "price_paid":
			return form.pricePaid;
		default:
			return null;
	}
}

/**
 * U02 — the per-column STORED-shape diff: the save's real/no-op authority.
 * Compares each PROJECTED (touched) column against the loaded row's stored
 * shape; only genuinely different columns come back. The exit gate's dirty
 * predicate is a DIFFERENT authority: a touch-without-change and a
 * facts-join name clear are dirty yet diff empty — the no-op save.
 */
export function diffEditSave(input: EditSaveDecisionInput): readonly string[] {
	const projection = projectEditSave(input);
	const changed: string[] = [];
	for (const [column, value] of Object.entries(projection.columns)) {
		if (storedValueEquals(column, value, input.stored)) continue;
		changed.push(column);
	}
	return changed;
}

function storedValueEquals(column: string, value: unknown, stored: EditStoredRow): boolean {
	switch (column) {
		case "verdict":
			return value === stored.verdict;
		case "type":
			return value === stored.type;
		case "origin":
			return value === stored.origin;
		case "distillery":
			return value === stored.distillery;
		case "expression":
			return value === stored.expression;
		case "name_override":
			return value === stored.name_override;
		case "nose_flavor_tags":
		case "finish_flavor_tags":
		case "finish_afterfeel":
		case "finish_persistence":
			return value === journalColumn(stored.journal, column);
		case "flavor_tags":
			return typeof value === "string" && value === stored.flavor_tags;
		case "slider_sweet_dry":
			return value === stored.slider_sweet_dry;
		case "slider_light_full":
			return value === stored.slider_light_full;
		case "slider_smooth_punchy":
			return value === stored.slider_smooth_punchy;
		case "notes":
			return value === stored.notes;
		case "price_paid":
			return value === stored.price_paid;
		default:
			// Defensive-unreachable: the projection only ever names columns from
			// the locked FORM_FIELD_COLUMNS map (unknown touched keys are
			// skipped there), so no unknown column can reach this switch. The
			// map IS the seam's guard — surfacing such a column as changed
			// (never silently "unchanged") is the fail-loud fallback should the
			// map and this switch ever drift apart.
			return false;
	}
}
