// Story 7.4 ATDD RED scaffold — test-design-story-7-4 §L1a 7.4-UNIT-001 (D41-1…6):
// the manual export's outcome decisions as a pure plain-Node seam, mirroring the
// 6.4 `resolveShareSendOutcome` calm contract (share-send-decisions.ts).
//
// The planned production module DOES NOT exist yet (`./export-decisions.ts`), so
// every arm below fails BEHAVIORALLY at the planned-module guard with a named
// missing-export reason — never an import crash, skip, or zero-work failure (the
// 7.2 scaffold precedent). The arm bodies encode the FULL planned contract so
// the DEV leaf (story Task 2) satisfies them by implementing the module;
// scaffold corrections are recorded, never silent. This scaffold task writes NO
// production code (the 7.4 dispatch hard rule): the guard is the only seam.
//
// Purity (copy-free/store-free/RN-free) is asserted from scaffold time: the
// planned module imports nothing Expo/RN/store and owns no copy bytes (the
// transient bytes live in the strings table, consumed by the page — D41-6).

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";

// ---------------------------------------------------------------------------
// The planned 7.4 decision contract (documented here; module/file names are the
// brief's suggestion, final at implementation — behavior is binding).
//
//   export-decisions.ts (pure / copy-free / store-free / RN-free):
//     resolveExportOutcome(action: unknown): ExportOutcome — the OS save
//     sheet's `sharedAction` → "show-transient" (the ONLY success signal; the
//     OS owns the actual save); `dismissedAction` → "stay-calm" (UX-DR8 — the
//     canceled sheet is never an error); anything else raises TypeError
//     fail-closed (the caller maps the fail-closed rejection onto the calm
//     constant — a fail-closed-rejected resolved shape can never become an
//     error surface). NO ERR code exists for the export path (the OS owns
//     failure per FR-46/ARCH §5 item 7) — the module owns none and names none.
//     EXPORT_REJECTION_OUTCOME: "stay-calm" — a REJECTED sheet promise takes
//     the SAME calm arm by construction (the recorded SHARE_SEND_REJECTION_
//     OUTCOME shape). EXPORT_SHEET_ACTIONS: the declared input domain.
// ---------------------------------------------------------------------------

type ExportOutcome = "show-transient" | "stay-calm";

type PlannedDecisions = {
	resolveExportOutcome: (action: unknown) => ExportOutcome;
	EXPORT_REJECTION_OUTCOME: ExportOutcome;
	EXPORT_SHEET_ACTIONS: readonly string[];
};

const DECISIONS_PATH = "./export-decisions.ts";

/**
 * The planned-module guard: every arm fails HERE with the named missing-export
 * reason until the DEV leaf lands the decisions module.
 */
async function plannedDecisions(): Promise<PlannedDecisions> {
	let decisions: PlannedDecisions | undefined;
	try {
		decisions = (await import(DECISIONS_PATH)) as unknown as PlannedDecisions;
	} catch {
		decisions = undefined;
	}
	if (decisions === undefined || typeof decisions.resolveExportOutcome !== "function") {
		assert.fail(
			`Story 7.4 RED (missing export): the planned export decisions module ` +
				`${DECISIONS_PATH} does not exist yet (or its planned exports are absent) — ` +
				`the outcome resolver (Story 7.4 DEV Task 2) is the RED surface; the ` +
				`sharedAction→transient / everything-else→calm decision contract cannot ` +
				`be observed until it lands.`,
		);
	}
	return decisions;
}

describe("export decisions: outcome resolver (7.4-UNIT-001)", () => {
	test("7.4-UNIT-001 D41-1 [P0] sharedAction → the confirm arm (show-transient) — the ONLY success signal; the sheet-level shared resolution is the whole success contract (X4's decision edge) — RED: the planned decisions module is absent", async () => {
		const { resolveExportOutcome, EXPORT_REJECTION_OUTCOME } = await plannedDecisions();
		// PLANNED CONTRACT (binds at DEV):
		assert.equal(resolveExportOutcome("sharedAction"), "show-transient");
		// The outcomes are DISTINCT: a completed handoff never routes the calm arm.
		assert.notEqual(resolveExportOutcome("sharedAction"), EXPORT_REJECTION_OUTCOME);
	});

	test("7.4-UNIT-001 D41-2 [P0] dismissedAction → the calm silent arm (stay-calm; UX-DR8 — a canceled OS save sheet is never an error) — RED: the planned decisions module is absent", async () => {
		const { resolveExportOutcome } = await plannedDecisions();
		// PLANNED CONTRACT (binds at DEV):
		assert.equal(resolveExportOutcome("dismissedAction"), "stay-calm");
	});

	test("7.4-UNIT-001 D41-3 [P0] a REJECTED sheet promise → the SAME calm silent arm by construction (the recorded SHARE_SEND_REJECTION_OUTCOME shape; no ERR code exists for the export path) — RED: the planned decisions module is absent", async () => {
		const { EXPORT_REJECTION_OUTCOME } = await plannedDecisions();
		// PLANNED CONTRACT (binds at DEV): the rejection constant IS the calm arm —
		// a rejected sheet promise can never surface an error (X5's sheet-level
		// rejection class lands the same arm as the dismissal).
		assert.equal(EXPORT_REJECTION_OUTCOME, "stay-calm");
	});

	test("7.4-UNIT-001 D41-4 [P0] a fail-closed-rejected resolved shape → TypeError fail-closed, and the catch path lands the SAME calm arm (never a guessed outcome, never an error surface) — RED: the planned decisions module is absent", async () => {
		const { resolveExportOutcome, EXPORT_REJECTION_OUTCOME } = await plannedDecisions();
		// PLANNED CONTRACT (binds at DEV): an unknown resolved shape fails closed
		// (the house TypeError norm) and the caller maps the rejection onto the
		// calm constant — the fail-closed shape and the rejected promise share the
		// one calm arm (X5's fail-closed class).
		assert.throws(() => resolveExportOutcome("settle:unknown-shape"), TypeError);
		assert.equal(EXPORT_REJECTION_OUTCOME, "stay-calm");
	});

	test("7.4-UNIT-001 D41-5 [P0] malformed inputs fail closed (TypeError for every non-domain value; the declared input domain is exactly the two locked sheet actions) — RED: the planned decisions module is absent", async () => {
		const { resolveExportOutcome, EXPORT_SHEET_ACTIONS } = await plannedDecisions();
		// PLANNED CONTRACT (binds at DEV):
		for (const bad of [undefined, null, "SHARED_ACTION", "Dismissed", "", 42, {}, []]) {
			assert.throws(() => resolveExportOutcome(bad), TypeError);
		}
		assert.deepEqual([...EXPORT_SHEET_ACTIONS], ["sharedAction", "dismissedAction"]);
	});

	test("7.4-UNIT-001 D41-6 [P1] determinism + purity: the same sheet resolution in → the same decision out, forever; the module is copy-free/store-free/RN-free (imports nothing Expo/RN/store, owns no copy bytes) — RED: the planned decisions module is absent", async () => {
		const { resolveExportOutcome } = await plannedDecisions();
		// PLANNED CONTRACT (binds at DEV): determinism — same input, same decision.
		assert.equal(resolveExportOutcome("sharedAction"), resolveExportOutcome("sharedAction"));
		assert.equal(resolveExportOutcome("dismissedAction"), resolveExportOutcome("dismissedAction"));
		// Purity census over the module's own source (compile-time evidence): no
		// Expo/RN/store import and none of the frozen export copy bytes (the
		// transient bytes live in the strings table, never in the decision module).
		const source = readFileSync(join(import.meta.dirname, "export-decisions.ts"), "utf8");
		const forbiddenPatterns = [
			/from\s+"expo-/,
			/from\s+"react-native"/,
			/from\s+"react"/,
			/\/data\//,
		] as const;
		const forbiddenBytes = ["Copy saved", "Export a copy now"] as const;
		for (const pattern of forbiddenPatterns) {
			assert.ok(
				!pattern.test(source),
				`the decisions module must stay pure (found forbidden import pattern: ${pattern.source})`,
			);
		}
		for (const bytes of forbiddenBytes) {
			assert.ok(
				!source.includes(bytes),
				`the decisions module is copy-free (found frozen copy bytes: ${JSON.stringify(bytes)})`,
			);
		}
	});
});
