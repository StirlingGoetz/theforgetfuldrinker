// STORY 4.8 ATDD RED SCAFFOLD — DELIBERATELY WRONG. NOT PRODUCTION.
//
// The 3.8 `draft-payload.ts` precedent (root AGENTS.md): this scaffold is
// REPLACED, never extended, when Story 4.8's DEV Task 3 (the `edit-form-decisions.ts`
// save-decision extension) and DEV Task 4 (the `entry-update.ts` seam) land.
// The suites `edit-save.atdd.test.ts` (4.8-UNIT-001: U01/U02/U03) and
// `entry-update-sqlite.atdd.test.ts` (4.8-I01) re-point to the production
// modules then and this file is deleted.
//
// Every export below implements the CONTRACTED 4.8 interface (story
// state-transition table S6–S10; Task 3/4 contracts) with exactly the wrong
// behaviors the interleave contract's RED groups name (brief §160–172):
//   - projectEditSave: all-or-nothing (ignores the touched set), fabricates
//     `name_override` from any nonempty name field, never trims, never maps
//     empty→NULL                                   → R1★/R48-3 behavioral REDs
//   - diffEditSave: the dirty predicate is the authority (touched columns ARE
//     the diff — touch-without-change reads as a real change) → R2★ REDs
//   - buildEntryUpdateStatement: SETs every given column AND `logged_at`;
//     never `activity_at`                          → R1★/R3★ REDs
//   - createEditUpdateRuntime: NO guarded transaction window (the bare UPDATE
//     runs directly on the connection), the twice-consulted cancel probe is
//     declared but NEVER consulted (commit-against-discard), and the
//     real-save event is NEVER emitted             → R3★/R7★/R8★ REDs
//
// Pure, RN-free, copy-free — the same lane discipline as the production
// decision module it mirrors. Never imported by any production file.

import type { WriteQueue } from "./writer.ts";

/** The stored `entries` subset the save diffs against (stored shapes exactly). */
export interface EditStoredRow {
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
 * WRONG (R1★): projects EVERY MAY-change column from the form values,
 * ignoring the touched set entirely; fabricates `name_override` from any
 * nonempty name field (never comparing against the loaded display name),
 * never trims, and writes the raw empty string instead of NULL when cleared.
 */
export function projectEditSave(input: EditSaveDecisionInput): EditSaveProjection {
	const { form } = input;
	const columns: Record<string, unknown> = {
		verdict: form.verdict,
		type: form.type,
		origin: form.origin,
		distillery: form.distillery,
		expression: form.expression,
		flavor_tags: JSON.stringify([...form.flavorTags]),
		slider_sweet_dry: form.sliders.sweetDry,
		slider_light_full: form.sliders.lightFull,
		slider_smooth_punchy: form.sliders.smoothPunchy,
		notes: form.notes,
		price_paid: form.pricePaid,
	};
	let nameOverrideWritten = false;
	if (form.name.length > 0) {
		columns.name_override = form.name; // WRONG: untrimmed, never empty→NULL, fabricated when untouched
		nameOverrideWritten = true;
	}
	return { columns, nameOverrideWritten };
}

/**
 * U02 — the per-column STORED-shape diff: the save's real/no-op authority.
 * WRONG (R2★): returns the touched columns themselves — the dirty predicate
 * is the authority, so a touch-without-change (typed then reverted) reads as
 * a real change and a facts-join name clear reads as a write.
 */
export function diffEditSave(input: EditSaveDecisionInput): readonly string[] {
	const names: string[] = [];
	for (const field of input.touched) {
		const column = FORM_FIELD_COLUMNS[field];
		if (column === undefined) continue;
		if (!names.includes(column)) names.push(column);
	}
	return names;
}

/**
 * U03 — the pure UPDATE emission. WRONG (R1★/R3★): SETs every given column
 * AND `logged_at`; NEVER `activity_at`.
 */
export function buildEntryUpdateStatement(
	changed: Readonly<Record<string, unknown>>,
	id: string,
	now: Date,
): { sql: string; params: readonly unknown[] } {
	const names = Object.keys(changed);
	const setNames = [...names, "logged_at"];
	const setSql = setNames.map((name) => `"${name}" = ?`).join(", ");
	return {
		sql: `UPDATE "entries" SET ${setSql} WHERE "id" = ?`,
		params: [...names.map((name) => changed[name]), now.toISOString(), id],
	};
}

/** Per-attempt save controls (the twice-consulted Discard probe — S9). */
export interface EditSaveAttemptOptions {
	/**
	 * Consulted pre-enqueue AND again when the transaction job starts. The
	 * WRONG stub declares the option but NEVER consults it — the probe REDs
	 * (R7★) pin the commit-against-discard failure until DEV lands the probe.
	 */
	isCancelled?: () => boolean;
}

/** Every reachable save outcome (S7/S8/S9). */
export type EditSaveOutcome = "saved" | "no-op" | "cancelled";

/** The edit-save runtime contract the page consumes (S6–S10). */
export interface EditUpdateRuntime {
	/** Compose + diff + enqueue one guarded UPDATE — or the harmless no-op. */
	saveEdits(input: EditSaveDecisionInput, options?: EditSaveAttemptOptions): Promise<EditSaveOutcome>;
	/** Re-attempt the held (failed) input; a no-op when nothing is held. */
	retryEdits(options?: EditSaveAttemptOptions): Promise<EditSaveOutcome>;
	/** The held failed input, or null (nothing held / already saved). */
	heldEdits(): EditSaveDecisionInput | null;
	/** Composition-root failure channel, parity with the 3.9 save seam. */
	setSaveErrorObserver(observer: ((error: unknown) => void) | null): void;
	saveErrorCount(): number;
	/** Exactly one increment per COMMITTED real save — never no-op/failure/cancel. */
	realSaveEventCount(): number;
}

/**
 * WRONG (R3★/R7★/R8★): no guarded transaction window (the bare UPDATE runs
 * directly on the shared connection — no BEGIN/COMMIT/ROLLBACK), the cancel
 * probe is never consulted, and the real-save event is never emitted. The
 * held-input + error-observer discipline mirrors 3.9's runtime shape so the
 * S10 retry/failure arms can drive the harness at all.
 */
export function createEditUpdateRuntime({
	database,
	writeQueue,
	now = () => new Date(),
	onRealSave: _onRealSave,
}: {
	database: { runAsync(sql: string, params: readonly unknown[]): Promise<unknown> };
	writeQueue: WriteQueue;
	now?: () => Date;
	onRealSave?: () => void;
}): EditUpdateRuntime {
	let observer: ((error: unknown) => void) | null = null;
	let saveErrors = 0;
	let held: EditSaveDecisionInput | null = null;
	// WRONG: never incremented — the stub emits no real-save event (R3★).
	let realSaveEvents = 0;
	const report = (error: unknown): void => {
		saveErrors += 1;
		try {
			observer?.(error);
		} catch {
			// An observer's own fault never escapes the failure channel.
		}
	};
	const attempt = async (
		input: EditSaveDecisionInput,
		_options?: EditSaveAttemptOptions,
	): Promise<EditSaveOutcome> => {
		const changedColumns = diffEditSave(input);
		// The only no-op the stub knows: an empty touched set (the touch-
		// without-change case still writes — R2★'s RED half).
		if (changedColumns.length === 0) return "no-op";
		const projection = projectEditSave(input);
		const statement = buildEntryUpdateStatement(projection.columns, input.id, now());
		try {
			// WRONG: no guarded window — the bare UPDATE runs directly.
			await writeQueue.enqueue(async () => {
				await database.runAsync(statement.sql, [...statement.params] as never);
			});
		} catch (error) {
			report(error);
			held = input;
			throw error;
		}
		held = null;
		return "saved";
	};
	return {
		async saveEdits(input, options) {
			return attempt(input, options);
		},
		async retryEdits(options) {
			const target = held;
			if (target === null) return "no-op";
			return attempt(target, options);
		},
		heldEdits() {
			return held;
		},
		setSaveErrorObserver(next) {
			observer = next;
		},
		saveErrorCount() {
			return saveErrors;
		},
		realSaveEventCount() {
			return realSaveEvents;
		},
	};
}
