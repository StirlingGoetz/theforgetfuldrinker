import assert from "node:assert/strict";
import { describe, test } from "node:test";

import * as errorsModule from "./errors.ts";

// ATDD Story 2.2 AC1/AC2 (contract pin-downs §A + §C of test-design-story-2-2.md).
// Discovery-based: identifier names are the implementer's choice; the CONTRACT
// points asserted here are not. Importing anything but "./errors.ts" would make
// the red phase pass by accident — the suite must fail red ONLY because the
// module is absent (named import failure), never because of a config error.
// Story 2.5 update (D-25-3 shape A, recorded deviation from the 2.2 seven-pin): the
// locked set is now EIGHT — the original seven plus ERR_TAXONOMY_LOAD_FAILED, the
// taxonomy-load failure class that no original code names (reusing ERR_STORE_READ_FAILED
// would falsify NFR-10 literal truth). Extending the set remains a founder-level decision
// (NFR-9): this extension is flagged to Stirling at step 10 close/merge; if the fallback
// (shape B) is ordered instead, this suite + errors.ts revert to the seven verbatim —
// part of the bounded LIVE_SHAPE flip recorded in the story rulings ledger.

/** The locked codes — exact spellings: the 2.2 original seven + the D-25-3 shape-A extension. */
const REQUIRED_EIGHT = [
	"ERR_BACKUP_FAILED",
	"ERR_ENTRY_NOT_FOUND",
	"ERR_ENTRY_WRITE_FAILED",
	"ERR_PALATE_DERIVE_FAILED",
	"ERR_RESTORE_INVALID",
	"ERR_SHARE_COMPOSE_FAILED",
	"ERR_STORE_READ_FAILED",
	"ERR_TAXONOMY_LOAD_FAILED",
] as const;

const CODE_SHAPE = /^ERR_[A-Z_]+$/;

/** Founder-decision message pinned by AC1 (extending the set is founder-level). */
const FOUNDER_GATE = "locked set is a founder-level decision (NFR-9)";

/**
 * True when an export VALUE is a contract-pin-4-legal vocabulary carrier:
 * an individual code string (^ERR_[A-Z_]+$), OR one array of such strings,
 * OR one object whose every own value is such a string (non-empty).
 * Object branch added per ATDD→DEV Amendment #3 (review BH-1/AA-1): pin 4
 * promises "const exports OR one array/object of such strings — both legal",
 * and discovery must cover every legal carrier it promises.
 */
function isVocabularyCarrier(value: unknown): boolean {
	if (typeof value === "string" && CODE_SHAPE.test(value)) return true;
	if (
		Array.isArray(value) &&
		value.length > 0 &&
		value.every((v) => typeof v === "string" && CODE_SHAPE.test(v))
	) {
		return true;
	}
	if (typeof value === "object" && value !== null && !Array.isArray(value)) {
		const values = Object.values(value);
		if (values.length > 0 && values.every((v) => typeof v === "string" && CODE_SHAPE.test(v))) {
			return true;
		}
	}
	return false;
}

/**
 * Collect every error-code value the module carries, whichever contract-legal
 * carrier the implementer chose: individual code consts (^ERR_[A-Z_]+$ strings),
 * a single codes array, or a single object of such strings (Amendment #3).
 */
function collectCodes(namespace: Record<string, unknown>): string[] {
	const found: string[] = [];
	for (const value of Object.values(namespace)) {
		if (typeof value === "string" && CODE_SHAPE.test(value)) {
			found.push(value);
		} else if (
			Array.isArray(value) &&
			value.length > 0 &&
			value.every((v) => typeof v === "string" && CODE_SHAPE.test(v))
		) {
			found.push(...(value as string[]));
		} else if (typeof value === "object" && value !== null && !Array.isArray(value)) {
			const values = Object.values(value);
			if (values.length > 0 && values.every((v) => typeof v === "string" && CODE_SHAPE.test(v))) {
				found.push(...(values as string[]));
			}
		}
	}
	return [...new Set(found)];
}

/** The locked-set assertion itself, factored so the mutation probe can prove it bites. */
function assertLockedSet(codes: string[]): void {
	assert.equal(
		codes.length,
		8,
		`error vocabulary must hold exactly eight codes (seven 2.2 + the D-25-3 extension; got ${codes.length}: ${JSON.stringify(codes)}) — extending the ${FOUNDER_GATE}`,
	);
	assert.deepEqual(
		[...codes].sort(),
		[...REQUIRED_EIGHT].sort(),
		`error codes must be exactly the locked-set spellings (got ${JSON.stringify(codes)}) — extending or renaming the ${FOUNDER_GATE}`,
	);
}

// F086 (M4): the file's arms grouped under one module subject
// (suite-level failure label; interleaved harness defs ride inside the
// describe scope; assertions byte-preserved, nothing moved).
describe("error vocabulary + cancellation-surface contracts (AC1/AC2)", () => {
	test("AC1: the error vocabulary is EXACTLY the eight locked codes (seven 2.2 + D-25-3; counter printed)", () => {
		const codes = collectCodes(errorsModule as Record<string, unknown>);
		assertLockedSet(codes);
		assert.equal(codes.length, 8, "counter guard: exactly 8 codes counted");
		console.log(`[errors] locked vocabulary exact: ${codes.length}/8 codes verified`);
	});

	test("AC1: every code matches the internal-only machine shape /^ERR_[A-Z_]+$/", () => {
		const codes = collectCodes(errorsModule as Record<string, unknown>);
		assert.equal(codes.length, 8, "non-vacuity: set test already pins the count to 8");
		let checked = 0;
		for (const code of codes) {
			assert.match(
				code,
				CODE_SHAPE,
				`code "${code}" must be a machine-namespaced literal (/^ERR_[A-Z_]+$/)`,
			);
			checked += 1;
		}
		console.log(`[errors] internal-only shape verified on ${checked}/8 codes`);
	});

	test("AC1: ERR_SHARE_SEND_FAILED is absent — as a value AND as an export key (NFR-9)", () => {
		const namespace = errorsModule as Record<string, unknown>;
		const codes = collectCodes(namespace);
		assert.ok(
			Object.keys(namespace).length > 0,
			"the forbidden-token sweep must inspect a nonempty export namespace",
		);
		assert.ok(
			codes.includes("ERR_SHARE_COMPOSE_FAILED"),
			"the expected compose-failure vocabulary code anchors the forbidden-token sweep",
		);
		assert.ok(
			!codes.includes("ERR_SHARE_SEND_FAILED"),
			"ERR_SHARE_SEND_FAILED must never exist as a code value (spine AD-9)",
		);
		for (const key of Object.keys(namespace)) {
			assert.notEqual(
				key,
				"ERR_SHARE_SEND_FAILED",
				"ERR_SHARE_SEND_FAILED must never exist as an export key (spine AD-9)",
			);
		}
		// Value/key surface sweep: no export VALUE of any carrier shape (string,
		// array, object — all serialized) and no export KEY may embed the forbidden
		// name. Limits of this sweep, honestly: JSON.stringify cannot see inside
		// function bodies — a code string assembled inside classifyOsOutcome would
		// be invisible here; that half of the contract is carried by the classifier
		// arms' behavior assertions and the export-purity arm, not by this sweep.
		const surface = JSON.stringify(namespace);
		assert.ok(
			!surface.includes("ERR_SHARE_SEND_FAILED"),
			"ERR_SHARE_SEND_FAILED must never appear anywhere in the module's export surface",
		);
		console.log(
			`[errors] ERR_SHARE_SEND_FAILED verified absent across ${Object.keys(namespace).length} export keys + ${codes.length} code values`,
		);
	});

	test("AC1: module exports nothing but the vocabulary carrier(s) and exactly one classifier function", () => {
		const namespace = errorsModule as Record<string, unknown>;
		const functions: string[] = [];
		let sawVocabulary = false;
		for (const [key, value] of Object.entries(namespace)) {
			if (typeof value === "function") {
				functions.push(key);
				continue;
			}
			// Contract pin 4 carriers (Amendment #3): const string, array, or object —
			// all legal; the classifier function is the only allowed non-carrier export.
			if (value !== null && typeof value !== "function" && isVocabularyCarrier(value)) {
				sawVocabulary = true;
				continue;
			}
			assert.fail(
				`unrelated export "${key}" — errors module exports the vocabulary + the OS-cancellation classifier seam, nothing else`,
			);
		}
		assert.ok(sawVocabulary, "module must export the error-code vocabulary");
		assert.equal(
			functions.length,
			1,
			`exactly one classifier function export expected (the OS-cancellation seam); got ${functions.length}: ${JSON.stringify(functions)}`,
		);
		console.log(
			`[errors] export surface exact: vocabulary + 1 classifier (${functions[0]}), 0 unrelated`,
		);
	});

	test("AC1 contract pin 4 (ATDD→DEV Amendment #3): an OBJECT carrier is discovered AND export-purity-legal — anti-rot probe", () => {
		// Synthetic namespace carrying the seven codes on the OTHER legal carrier
		// (one object of code strings) + one classifier-shaped function. If the
		// object branch of collectCodes or isVocabularyCarrier is removed, this arm
		// fails — the branch can never silently rot (review BH-1/AA-1 remediation).
		const synthetic = {
			ERRORS: {
				ERR_ENTRY_WRITE_FAILED: "ERR_ENTRY_WRITE_FAILED",
				ERR_ENTRY_NOT_FOUND: "ERR_ENTRY_NOT_FOUND",
				ERR_PALATE_DERIVE_FAILED: "ERR_PALATE_DERIVE_FAILED",
				ERR_SHARE_COMPOSE_FAILED: "ERR_SHARE_COMPOSE_FAILED",
				ERR_BACKUP_FAILED: "ERR_BACKUP_FAILED",
				ERR_RESTORE_INVALID: "ERR_RESTORE_INVALID",
				ERR_STORE_READ_FAILED: "ERR_STORE_READ_FAILED",
				ERR_TAXONOMY_LOAD_FAILED: "ERR_TAXONOMY_LOAD_FAILED",
			},
			classify: (value: unknown) => (value ? "surface" : "surface"),
		};
		const codes = collectCodes(synthetic as unknown as Record<string, unknown>);
		assertLockedSet(codes);
		let carriers = 0;
		for (const [key, value] of Object.entries(synthetic)) {
			if (typeof value === "function") continue;
			assert.ok(
				isVocabularyCarrier(value),
				`export-purity classifier must accept the object carrier (export "${key}")`,
			);
			carriers += 1;
		}
		assert.equal(carriers, 1, "non-vacuity: exactly one carrier export was walked");
		console.log("[errors] pin-4 probe: object-carrier namespace discovered (8/8) and purity-legal");
	});

	/**
	 * The OS-cancellation classifier (§C): suppress iff the inbound value is one of
	 * the three pinned SDK-57 cancellation shapes; surface everything else.
	 * Discovered as the module's single function export.
	 */
	function classifier(): (value: unknown) => string {
		const fns = Object.values(errorsModule as Record<string, unknown>).filter(
			(v): v is (value: unknown) => string => typeof v === "function",
		);
		assert.equal(fns.length, 1, "classifier seam must be the single function export");
		const [classifierFn] = fns;
		// Amendment #2 (noUncheckedIndexedAccess): destructure + assert.ok narrows —
		// the index-access form fns[0] cannot typecheck under base.json; semantics unchanged.
		assert.ok(classifierFn, "classifier resolved from the single function export");
		return classifierFn;
	}

	test("AC2 §C: OS cancellation suppresses — document-picker { canceled: true }", () => {
		const shouldHandle = classifier();
		const result = shouldHandle({ canceled: true, assets: null });
		assert.equal(
			result,
			"suppress",
			"document-picker cancellation must suppress (UX-DR8: never an error)",
		);
	});

	test("AC2 §C: OS cancellation suppresses — share-sheet dismissal", () => {
		const shouldHandle = classifier();
		const result = shouldHandle({ action: "dismissedAction", activityType: null });
		assert.equal(result, "suppress", "share-sheet dismissedAction must suppress (UX-DR8)");
	});

	test("AC2 §C: OS cancellation suppresses — CanceledError class and ERR_CANCELED code", () => {
		const shouldHandle = classifier();
		const byName = Object.assign(new Error("canceled"), { name: "CanceledError" });
		assert.equal(shouldHandle(byName), "suppress", 'error with name "CanceledError" must suppress');
		const byCode = Object.assign(new Error("canceled"), { code: "ERR_CANCELED" });
		assert.equal(shouldHandle(byCode), "suppress", 'error with code "ERR_CANCELED" must suppress');
	});

	test("AC2 §C: every non-cancellation surfaces (genuine error, picker success, share success, junk shapes)", () => {
		const shouldHandle = classifier();
		const surfacing: Array<[string, unknown]> = [
			["genuine Error", new Error("disk full")],
			[
				"picker success { canceled: false }",
				{ canceled: false, assets: [{ uri: "file:///tmp/x" }] },
			],
			["share success sharedAction", { action: "sharedAction", activityType: null }],
			["arbitrary object", { some: "thing" }],
			["null", null],
			["undefined", undefined],
		];
		let counted = 0;
		for (const [label, input] of surfacing) {
			assert.equal(
				shouldHandle(input),
				"surface",
				`${label} must surface through the Quiet Error path, never be swallowed`,
			);
			counted += 1;
		}
		console.log(
			`[errors] classifier: 4 cancellation shapes suppress, ${counted} non-cancellations surface`,
		);
	});

	test("AC2 §C hardening: impostor cancellation shapes never suppress (strict-shape discrimination)", () => {
		const shouldHandle = classifier();
		const impostors: Array<[string, unknown]> = [
			// Stringy booleans must never read as a picker cancellation (strict === true).
			["stringy canceled 'true'", { canceled: "true", assets: null }],
			["numeric canceled 1", { canceled: 1, assets: null }],
			// Case-mutated action strings must never read as a share dismissal.
			["case-mutated 'DismissedAction'", { action: "DismissedAction" }],
			["upper 'DISMISSEDACTION'", { action: "DISMISSEDACTION" }],
			// Nested cancellation is not top-level cancellation: a picker result hidden
			// one level down is a data shape, never an OS outcome (top-level only).
			["nested { result: { canceled: true } }", { result: { canceled: true, assets: null } }],
			// A partial object missing the discriminating key is never a cancellation.
			["picker-shaped without canceled key", { assets: null }],
		];
		let counted = 0;
		for (const [label, input] of impostors) {
			assert.equal(
				shouldHandle(input),
				"surface",
				`${label} must SURFACE — only the exact §C shapes suppress (strict discrimination)`,
			);
			counted += 1;
		}
		console.log(`[errors] impostor discrimination: ${counted} adversarial shapes all surface`);
	});

	test("AC2 §C hardening: frozen outcomes, activityType, and non-Error primitives", () => {
		const shouldHandle = classifier();
		// Outcomes arriving frozen (Expo/RN results may be foreign objects) still classify.
		const frozenPicker = Object.freeze({ canceled: true, assets: null });
		const frozenDismissal = Object.freeze({ action: "dismissedAction", activityType: null });
		assert.ok(
			Object.isFrozen(frozenPicker) && Object.isFrozen(frozenDismissal),
			"vacuity guard: probes are genuinely frozen",
		);
		assert.equal(
			shouldHandle(frozenPicker),
			"suppress",
			"frozen picker cancellation still suppresses",
		);
		assert.equal(
			shouldHandle(frozenDismissal),
			"suppress",
			"frozen share dismissal still suppresses",
		);
		// Real RN Share.dismissedAction results may carry an activityType string — dismissal wins.
		assert.equal(
			shouldHandle({
				action: "dismissedAction",
				activityType: "com.apple.UIKit.activity.UIActivityType",
			}),
			"suppress",
			"share dismissal with an activityType present still suppresses",
		);
		// A share success WITH an activityType is a genuine outcome — it must surface.
		assert.equal(
			shouldHandle({
				action: "sharedAction",
				activityType: "com.apple.UIKit.activity.CopyToPasteboard",
			}),
			"surface",
			"share success with activityType must surface",
		);
		// Non-object primitives can never be cancellations — they always surface.
		let primitives = 0;
		for (const primitive of [0, false, "", "canceled", "dismissedAction"]) {
			assert.equal(
				shouldHandle(primitive),
				"surface",
				`primitive ${JSON.stringify(primitive)} must surface — only object shapes can cancel`,
			);
			primitives += 1;
		}
		console.log(
			`[errors] hardening: 2 frozen + 2 activityType outcomes classified, ${primitives} primitives all surface`,
		);
	});

	test("AC1 P1: extending the locked set FAILS LOUDLY — mutation probe naming the founder-level gate", () => {
		const extended = [...REQUIRED_EIGHT, "ERR_TASTEBUD_MELTDOWN"];
		assert.throws(
			() => assertLockedSet(extended),
			(error: unknown) =>
				error instanceof assert.AssertionError &&
				typeof (error as Error).message === "string" &&
				(error as Error).message.includes("founder-level decision (NFR-9)"),
			"a further extension must fail the set test with the founder-level decision named",
		);
		console.log("[errors] mutation probe: beyond-eight extension fails loudly, founder gate named");
	});
});
