// UNIT-LEVEL (mocked expo-router + store bridges) — never cited as native navigation/routing proof.
//
// ATDD Story 2.4 — AC1 S2 drill-in chrome (settings) — Coverage Plan S2-drillin-chrome:
// the ⚙ door's landing page. Renders the REAL settings route DIRECTLY (no group
// wrapper) ⇒ back-only DrillInHeader with EXACTLY ONE leading exit; NO
// BottomBar/GlobalHeader; the string-keyed placeholder body (2.2/2.3 Quiet Error
// + voice-rule infrastructure; E7 replaces the body, the doorway + chrome stay).
// The SOLE-DOOR contract (⚙ = the only navigation-chrome settings entry) is
// pinned statically by the S3-settings-door L1 arm (exactly one /settings push
// site); this arm proves the landing page its shape.
// RED at baseline 8f218cb: app/settings.tsx absent — ERR_MODULE_NOT_FOUND names
// the route module.

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { colors, platformConstants, spacing, typeScale } from "@forgetfuldrinker/design-tokens";
import { afterEach, beforeEach, describe, expect, jest, test } from "@jest/globals";
import { act, render, screen, userEvent } from "@testing-library/react-native";
import {
	AccessibilityInfo,
	ActivityIndicator,
	Linking,
	StyleSheet,
	Text,
	View,
} from "react-native";
import { __control } from "../src/__mocks__/expo-router.ts";
import * as runtimeAccess from "../src/data/runtime-access.ts";
import type { SnapshotWriteResult } from "../src/services/backup/atomicity.ts";
import { verifySnapshotTargetOwnership } from "../src/services/backup/ownership.ts";
import { createFolderPickerPort } from "../src/services/backup/platform.ts";
import type { FolderPickerOutcome } from "../src/services/backup/ports.ts";
import { runRoundTripProof } from "../src/services/backup/round-trip.ts";
import {
	decideSetupOutcome,
	type SetupAttempt,
	type SetupDecision,
} from "../src/services/backup/setup-decisions.ts";
import { getSnapshotWriterRuntime } from "../src/services/backup/writer-runtime.ts";
import { strings } from "../src/strings/en.ts";
import { backupFolderReference } from "../src/test-fixtures/backup-folder-reference.ts";
// Baseline 8f218cb: the route module below is the ATDD red — jest names the missing module
// at suite load (file-level red, 2.3 precedent).
import Settings from "./settings.tsx";

// ============================================================================
// Story 7.1 ATDD RED scaffold — test-design-story-7-1 §7.1-COMP-001/§7.1-COMP-002:
// the binding interleave families "permission-persistence" (C02-1/2/3) and
// "failure/cancel" (C01-5/C01-6) plus the dispatch-extended "State A→B surface"
// (C01-1..4/7/8) (story Task 1). The REDs are BEHAVIORAL against the landed 32-line
// placeholder body: no section-2 content exists (the State A copy + tombstone
// census fail against the real received bytes), no picker seam is consumed
// (C01-2/C01-6), no failure panel exists (C01-5), no State B composition exists
// (C02). An import, compile, skip, or zero-work failure is never an acceptable
// RED. The DEV leaf replaces the `src/services/backup` stubs and fills the
// settings body — it never extends this scaffold silently (scaffold corrections
// carry recorded reasons).
//
// The service seams are mocked at the SAME specifiers the DEV page will consume;
// the stub modules exist at scaffold time so the mock registration is valid (the
// 6.1 recorded precedent: a pre-registered mock of a NOT-YET-EXISTING module
// cannot be registered — jest resolves the specifier eagerly — but these stubs
// exist). The meta seam rides the EXISTING `StoreRuntime.meta` holder (the 5.5
// fake-meta precedent — the real migrated-SQLite arm is 7.1-I01, the DEV leaf's
// lane). Frozen copy is asserted as the page-spec 5.1 LITERAL bytes: the en.ts
// additive cells do not exist at scaffold time (this scaffold task must not touch
// en.ts/content.test.ts); the DEV leaf swaps these literals to the frozen cells
// when the additive cells land, with a recorded correction.
// ============================================================================

jest.mock("../src/services/backup/platform.ts", () => ({
	createFolderPickerPort: jest.fn(),
	// 7.1 DEV scaffold correction (recorded): the page binds the picked reference
	// through the production binding's file-port factory, so the platform mock
	// factory must expose the same specifier's full consumed surface. The bare
	// jest.fn() returns undefined in arms that never arm it — harmless, because
	// the mocked proof/queue doubles ignore their port arguments.
	createFolderFilePort: jest.fn(),
}));

// Remediation wave 1 (recorded seam migration): the page consumes THE
// process-level snapshot-writer runtime (`writer-runtime.ts`), never a
// per-press `createSnapshotWriterQueue` instance — the mock migrates with the
// consumption seam (the queue.ts mock is retired with the page's import).
jest.mock("../src/services/backup/writer-runtime.ts", () => ({
	getSnapshotWriterRuntime: jest.fn(),
	setSnapshotWriterRuntime: jest.fn(),
}));

// Remediation wave 1 (sp-7-1-foreign-file-overwrite): the page runs the
// pre-existence ownership guard over the (mock) file port before the proof —
// the guard is mocked here so the mocked file-port factory (a bare jest.fn)
// never reaches the real fs-reading implementation; the guard's own behavior
// is the Node lane's proof (ownership.test.ts over the real tmpdir harness).
jest.mock("../src/services/backup/ownership.ts", () => ({
	verifySnapshotTargetOwnership: jest.fn(),
}));

jest.mock("../src/services/backup/round-trip.ts", () => ({
	runRoundTripProof: jest.fn(),
}));

jest.mock("../src/services/backup/setup-decisions.ts", () => ({
	decideSetupOutcome: jest.fn(),
}));

// Story 7.4 DEV binding (the recorded W41-3/4/5 carry): the manual-export module
// EXISTS since Story 7.4 DEV Task 2, so the render suite registers its mock and
// arms the exporter double — the sheet-count halves of W41-3/4/5 bind here. The
// mock replaces the whole adapter (the page never touches expo-sharing, the
// deferred dynamic import never loads in the render lane).
jest.mock("../src/services/backup/manual-export.ts", () => ({
	createManualExporter: jest.fn(),
	shareSnapshotFileViaOS: jest.fn(),
	createAppCacheTemp: jest.fn(),
}));

import { createManualExporter } from "../src/services/backup/manual-export.ts";

// Story 7.5 DEV binding (the recorded W45-4/5/8/9/10/11/12/14 carry): the
// restore-flow module EXISTS since Story 7.5 DEV, so the render suite registers
// its mock and arms the flow double — the picker/file/flow halves bind here.
// The mock replaces the whole adapter (the page never touches
// expo-document-picker/expo-file-system; the deferred dynamic imports never
// load in the render lane — the ST45-3 single-binding census owns the static
// half).
jest.mock("../src/services/backup/restore-flow.ts", () => ({
	createRestoreFlow: jest.fn(),
}));

import { createRestoreFlow, type RestoreRunOutcome } from "../src/services/backup/restore-flow.ts";

/**
 * M5/F047/F048: the user-level interaction seam — one fresh config-stateless
 * userEvent.setup() per call.
 */
function user() {
	return userEvent.setup();
}

const mockCreateFolderPickerPort = jest.mocked(createFolderPickerPort);
const mockGetSnapshotWriterRuntime = jest.mocked(getSnapshotWriterRuntime);
const mockVerifySnapshotTargetOwnership = jest.mocked(verifySnapshotTargetOwnership);
const mockRunRoundTripProof = jest.mocked(runRoundTripProof);
const mockDecideSetupOutcome = jest.mocked(decideSetupOutcome);
const mockCreateManualExporter = jest.mocked(createManualExporter);
const mockCreateRestoreFlow = jest.mocked(createRestoreFlow);

// ─── Story 7.4: the exporter double (the armed manual-export mock). Each run
// models the FULL production adapter semantics: a composition (one exportNow
// call) that reaches the sheet handoff (one sheet call) unless the scripted
// outcome fails before the handoff. The double NEVER touches expo. ───
type ExportScriptEntry = "show-transient" | "stay-calm" | Error;

function armExporterDouble(
	script: ExportScriptEntry[] = ["show-transient"],
	failCount = false,
	holdFirstRun?: Promise<void>,
) {
	const sheetCalls: number[] = [];
	const compositions: number[] = [];
	let index = 0;
	let gate: Promise<void> | null = null;
	const double = {
		exportNow: async (): Promise<"show-transient" | "stay-calm"> => {
			compositions.push(compositions.length + 1);
			const next = script[index] ?? "show-transient";
			index += 1;
			if (next instanceof Error) {
				// A composition failure: the run settles calm BEFORE any handoff.
				return "stay-calm";
			}
			if (gate) await gate;
			// M5/F047: the optional composition hold — the rapid-double-tap arms
			// keep the first run in flight across the second awaited tap.
			if (holdFirstRun && compositions.length === 1) await holdFirstRun;
			// The sheet handoff happened (shared or dismissed — the sheet was
			// invoked either way; the OS owns the actual save).
			sheetCalls.push(sheetCalls.length + 1);
			return next === "stay-calm" ? "stay-calm" : "show-transient";
		},
		exportFailureCount: () => 0,
	};
	mockCreateManualExporter.mockImplementation(() => double);
	return {
		double,
		sheetCalls: () => sheetCalls.length,
		compositions: () => compositions.length,
		setGate: (promise: Promise<void> | null) => {
			gate = promise;
		},
	};
}

// ─── Story 7.5: the restore-flow double (the armed restore-flow mock). The
// page consumes createRestoreFlow ONCE per mount (lazily on the first tap —
// the C01-7 census); the double scripts the pick outcomes (canceled / invalid
// / gate with the {m}/{n}/{date} composition) and the confirm outcomes
// (succeeded with the post-restore DB count / failed / held), and counts the
// invocations the W45 arms pin. The double NEVER touches expo. ───
type RestorePickScript = Array<
	| { outcome: "canceled" }
	| { outcome: "invalid"; reasonKey: string }
	| { outcome: "gate"; currentCount: number; fileCount: number; backupDate: string }
	| "hold"
>;
type RestoreConfirmScript = Array<RestoreRunOutcome | "hold">;

function armRestoreFlowDouble(
	picks: RestorePickScript,
	confirms: RestoreConfirmScript = [],
): {
	picks: () => number;
	confirms: () => number;
	setConfirmGate: (promise: Promise<void> | null) => void;
	setPickGate: (promise: Promise<void> | null) => void;
} {
	const pickCalls: number[] = [];
	const confirmCalls: number[] = [];
	let pickIndex = 0;
	let confirmIndex = 0;
	let confirmGate: Promise<void> | null = null;
	// 7.5 remediation wave 1 (the W45-15 interleave arm): the pick resolution
	// is holdable at a controllable gate (the confirm gate's mirror) so the
	// concurrent-holder interleave can be choreographed deterministically.
	let pickGate: Promise<void> | null = null;
	const double = {
		pickAndValidate: async () => {
			pickCalls.push(pickCalls.length + 1);
			const next = picks[pickIndex];
			pickIndex += 1;
			if (next === undefined) throw new Error("7.5 render harness: the pick script is exhausted");
			if (next === "hold") return await new Promise<never>(() => undefined);
			if (pickGate) await pickGate;
			return next;
		},
		confirmRestore: async () => {
			confirmCalls.push(confirmCalls.length + 1);
			const next = confirms[confirmIndex];
			confirmIndex += 1;
			if (next === undefined)
				throw new Error("7.5 render harness: the confirm script is exhausted");
			if (next === "hold") return await new Promise<never>(() => undefined);
			if (confirmGate) await confirmGate;
			return next;
		},
		restoreFailureCount: () => 0,
	};
	mockCreateRestoreFlow.mockImplementation(() => double);
	return {
		picks: () => pickCalls.length,
		confirms: () => confirmCalls.length,
		setConfirmGate: (promise: Promise<void> | null) => {
			confirmGate = promise;
		},
		setPickGate: (promise: Promise<void> | null) => {
			pickGate = promise;
		},
	};
}

// Frozen State A/B/E/failure copy bytes (page-spec 5.1 copy table L250–262; the
// suggested en.ts cells bind at DEV Task 6 — never reworded, never shared, NFR-9).
const SECTION_LABEL = "AUTOMATIC BACKUP";
const HEADLINE = "Protect your record";
const BODY_COPY =
	"Back up automatically after every pour you log. Stored as a plain file in a folder you choose — anyone who can open that folder can read it. We never see it.";
const CHOOSE_CTA = "Choose a backup folder";
const STATUS_TITLE = "✓ Backed up";
const FAILURE_REASON = "Couldn't use that folder. It may be read-only or unavailable.";

// Out-of-scope controls (OBJ-5.1-07/08/09) that must NEVER render.
// 7.3 SANCTIONED RE-PIN (recorded reason): OBJ-5.1-06 "Change folder" is
// REMOVED from the out-of-scope set — 7.3 lands the page-local State B control
// (the W31-1 two-sided clause owns its State-B-only existence); the set keeps
// the export/restore/section-3 bytes whose negative inventory stays 7.4/7.5/7.6's.
// 7.4 SANCTIONED RE-PIN (recorded reason): OBJ-5.1-08 "Export a copy now" and
// the OBJ-5.1-07 section label "EXPORT / RESTORE" are REMOVED from the
// out-of-scope set — 7.4 lands the section-3 export surface (the W41 arms own
// its State A/B presence and the C01-7 anchor gains the sanctioned section-3
// neighbor); the set keeps the restore byte whose negative inventory stays
// 7.5's, and section 4 (About) stays 7.6's never-rendering.
// 7.5 SANCTIONED RE-PIN (recorded reason): OBJ-5.1-09 "Restore from backup" is
// REMOVED from the out-of-scope set — 7.5 lands the section-3 RESTORE surface
// (the W45 arms own its every-state presence; the RED at scaffold is the
// missing control lookup, never a census defect); the set now carries the
// section-4 About bytes (the UX-spec-frozen label + feedback affordance) whose
// never-rendering inventory stays 7.6's.
// 7.6 SANCTIONED RE-PIN (recorded reason): "Send feedback →" LEAVES the
// out-of-scope set — 7.6 lands OBJ-5.1-11, the section-4 mailto: feedback
// text link (the W46 arms own its EVERY-state presence; the W46-13/W46-14
// liveness + calm-arm censuses own the control's always-live semantics) —
// while title-case "About" STAYS in the set as a never-renders negative
// (7.6's section-4 label rides the founder-confirmed caps "ABOUT" bytes,
// Sketches L37 — the case-sensitive matcher must not bite the caps bytes,
// failure mode (f)'s named guard; the matcher stays passing, never silently
// dropped). This is the ONLY sanctioned product-side label edit of 7.6.
const OUT_OF_SCOPE_LABELS = ["About"] as const;

// Suggested device-local meta keys (story spec; pinned in the schema.ts
// ownership-split comment at DEV — this scaffold asserts behavior through the
// observed seam, not the key bytes).
const KEY_FOLDER_REFERENCE = "backup_folder_reference";
const KEY_LAST_TIMESTAMP = "backup_last_timestamp";
const KEY_AUTO_CONFIGURED = "backup_auto_configured";

const REFERENCE_DISPLAY_NAME = "Backups";
const COMMITTED_TIMESTAMP = "2026-09-20T12:00:00.000Z";
// The stored device-local reference encoding is DEV-final; this suggested JSON
// shape rides the exact-shape contract (platform discriminator + uri + display
// name) and is corrected with a recorded reason if DEV encodes differently.
const STORED_REFERENCE_JSON = JSON.stringify(
	backupFolderReference({ displayName: REFERENCE_DISPLAY_NAME }),
);

const PICKED_REFERENCE = backupFolderReference({ displayName: REFERENCE_DISPLAY_NAME });

type FakeMetaStore = {
	get: (key: string) => Promise<string | null>;
	set: (key: string, value: string) => Promise<void>;
};

// Controllable meta double bound through the EXISTING StoreRuntime.meta holder
// (the 5.5 render-harness precedent): records every get/set so the arms can pin
// the persisted-truth reads and the zero-write silence contracts.
function makeFakeMeta(seed: Record<string, string> = {}) {
	const map = new Map(Object.entries(seed));
	const gets: string[] = [];
	const sets: Array<{ key: string; value: string }> = [];
	const store: FakeMetaStore = {
		get: jest.fn(async (key: string) => {
			gets.push(key);
			return map.get(key) ?? null;
		}),
		set: jest.fn(async (key: string, value: string) => {
			sets.push({ key, value });
			map.set(key, value);
		}),
	};
	return { store, map, gets, sets };
}

function mountRuntime(fake: ReturnType<typeof makeFakeMeta>): void {
	runtimeAccess.setStoreRuntime({
		database: {},
		meta: fake.store,
		writeQueue: {},
		draft: {},
	} as never);
}

function deferredOutcome<T>(): { promise: Promise<T>; resolve: (value: T) => void } {
	let resolve!: (value: T) => void;
	const promise = new Promise<T>((res) => {
		resolve = res;
	});
	return { promise, resolve };
}

/** Arms the picker port seam with a SEQUENCE of outcomes (one per invocation). */
function armPickerSequence(outcomes: Promise<FolderPickerOutcome>[]): void {
	let index = 0;
	mockCreateFolderPickerPort.mockImplementation(() => ({
		pickFolder: () => {
			const next = outcomes[index] ?? Promise.resolve<FolderPickerOutcome>({ granted: false });
			index += 1;
			return next;
		},
	}));
}

function armHappyPathDoubles(): void {
	armPickerSequence([Promise.resolve({ granted: true, reference: PICKED_REFERENCE })]);
	mockVerifySnapshotTargetOwnership.mockResolvedValue({ status: "clear" });
	mockRunRoundTripProof.mockResolvedValue({ status: "proven" });
	mockGetSnapshotWriterRuntime.mockReturnValue({
		enqueue: jest.fn(
			async (): Promise<SnapshotWriteResult> => ({
				status: "committed",
				timestamp: COMMITTED_TIMESTAMP,
			}),
		),
	} as never);
	mockDecideSetupOutcome.mockImplementation(
		(_attempt: SetupAttempt): SetupDecision => ({
			arm: "configured",
			timestamp: COMMITTED_TIMESTAMP,
		}),
	);
}

function armFailedPathDoubles(): void {
	armPickerSequence([Promise.resolve({ granted: true, reference: PICKED_REFERENCE })]);
	mockVerifySnapshotTargetOwnership.mockResolvedValue({ status: "clear" });
	mockRunRoundTripProof.mockResolvedValue({
		status: "failed",
		failedStep: "write",
		cause: "write-failed",
	});
	mockDecideSetupOutcome.mockImplementation(
		(_attempt: SetupAttempt): SetupDecision => ({
			arm: "failed",
			reasonKey: "settingsBackupFailureReason",
			autoRetry: false,
		}),
	);
}

beforeEach(() => {
	// Clear calls ONLY (the 5.5 harness precedent — resetAllMocks would wipe the
	// safe-area mock implementations jest.setup.ts installs and crash every render
	// with an undefined insets.top). Every flow test arms exactly the doubles its
	// planned path needs; no double implementation is relied on across tests.
	jest.clearAllMocks();
	__control.reset();
});

afterEach(() => {
	// The REDs abort mid-test: drop every app-local seam the arm touched (5.1
	// describe-note precedent — __control.reset() alone is not enough).
	runtimeAccess.setStoreRuntime(null);
	__control.reset();
});

// ============================================================================
// Story 7.3 ATDD RED scaffold — 7.3-COMP-001 (W31-1…W31-7; the E7-R10
// never-disabled control matrix over the C1–C4 render edges). The planned
// State B `Change folder` control + the change-aware page arms (canceled-remain
// / failure-held / success-commit) do NOT render yet — the 7.1 page body is the
// landing state, so every arm below fails BEHAVIORALLY at the planned-control
// query (expected the planned control/bytes, received none) — never an import,
// compile, skip, or zero-work failure. Frozen copy is asserted as the page-spec
// 5.1 LITERAL bytes (the en.ts additive cell does not exist at scaffold time —
// this scaffold task must not touch en.ts/content.test.ts; the DEV leaf swaps
// these literals to the frozen cells when the additive cell lands, with a
// recorded correction). The EXISTING proven C01/C02 freeze suites above stay
// BYTE-GREEN from scaffold time: 7.3's red scaffolds never re-pin 7.1/7.2-proven
// contracts as failing — the W31-8 census/section-boundary re-pins (C01-7 gains
// the SANCTIONED State B control; the zero-button-role census updated; C02-4's
// deferral consumed) and the W31-9 zero-nag posture ride the DEV replacement,
// sanctioned by story Tasks 1–3 with their RED reasons carried from scaffold
// time (trivial-pass negatives/censuses are never carried as red receipts).
// ============================================================================

/** The change target's NEW reference (a distinct folder the picker grants). */
const NEW_PICKED_REFERENCE = backupFolderReference({
	uri: "content://com.android.externalstorage.documents/tree/primary%3ANewBackups",
	displayName: "NewBackups",
});

/**
 * The change commit's DISTINCT committed timestamp: deliberately different from
 * the seeded State B `COMMITTED_TIMESTAMP` so the W31-5 committed-timestamp
 * display pin (the 7.1 C01-3 sibling class) distinguishes the COMMITTED truth
 * from the HELD truth — a commit that silently keeps the held State-B timestamp
 * fails the pin instead of passing it byte-identically.
 */
const CHANGE_COMMITTED_TIMESTAMP = "2026-09-21T15:30:00.000Z";

/**
 * The page-spec 5.1 copy-table literal for the ONE additive control
 * (OBJ-5.1-06). 7.3 DEV CORRECTION (recorded, the scaffold's recorded swap):
 * the literal now rides the FROZEN en.ts cell (`settingsBackupChangeFolderLabel`,
 * byte-pinned CPIN-7.3a) — the additive cell exists, so the render census binds
 * to the seeded bytes instead of a duplicated literal.
 */
const CHANGE_LABEL = strings.settingsBackupChangeFolderLabel;

// ============================================================================
// Story 7.4 ATDD RED scaffold — test-design-story-7-4 §7.4-COMP-001 (W41-1…11):
// the section-3 export render matrix over the LANDED 7.1/7.3 page (the frozen
// C01/C02/W31 arms stay byte-green above; the OUT_OF_SCOPE_LABELS census carries
// the 7.4 SANCTIONED RE-PIN with its recorded reason). The scaffold REDs were
// BEHAVIORAL against the real received page: no section-3 label, no export
// control, no transient row — expected-vs-received against absence. The export
// handoff seam double is now REGISTERED (7.4 DEV binding delivered: the
// manual-export.ts mock + the armed exporter double bind the sheet-count halves
// of W41-3/4/5/9/10). Frozen copy is asserted as the FROZEN CELLS (byte-pinned
// CPIN-7.4a — the 7.4 DEV correction swaps the scaffold literals to the en.ts
// cells; assertions byte-identical).
// ============================================================================

// 7.4 DEV CORRECTION (recorded): the scaffold asserted the page-spec LITERAL
// bytes because the en.ts cells did not exist at scaffold time; the DEV leaf
// swaps these literals to the FROZEN CELLS (byte-pinned CPIN-7.4a) now that the
// additive cells landed. The assertions stay byte-identical (the cell bytes ARE
// the spec bytes).
const EXPORT_SECTION_LABEL = strings.settingsExportSectionLabel;
const EXPORT_CTA_LABEL = strings.settingsExportCtaLabel;
const EXPORT_SAVED_LABEL = strings.settingsExportSavedLabel;
// The DEV-pinned auto-revert constant (story spec: DEV pins ONE named constant,
// suggested ≈2500 ms; the X6 arm proves the pinned delay — the page's pinned
// value is 2500, matching this scaffold's suggested constant).
const EXPORT_REVERT_DELAY_MS = 2500;

// Story 7.5 render matrix (7.5-COMP-001) — the DEV-bound arms: the restore-flow
// mock is registered (the recorded DEV-binding carry), the frozen-copy literals
// are the seeded en.ts cells (the recorded correction), and every arm drives the
// real page through the armed double. The SANCTIONED OUT_OF_SCOPE_LABELS re-pin
// (the block comment above + W45-13) carries the explicit 7.5 reason.

// Story 7.5 DEV binding (the recorded scaffold correction): the frozen-copy
// literals are now the SEEDED en.ts cells — byte-exact per the CPIN-7.5a/b
// census (structure.test.ts ST45-1/ST45-2); the composed panel bytes fill the
// {m}/{n}/{date} placeholders at render time.
const RESTORE_CTA_LABEL = strings.settingsRestoreCtaLabel;
const RESTORE_GATE_TITLE = strings.settingsRestoreGateTitle;
const RESTORE_GATE_BODY = strings.settingsRestoreGateBody;
const RESTORE_GATE_CONFIRM = strings.settingsRestoreGateConfirmLabel;
const RESTORE_GATE_CANCEL = strings.settingsRestoreGateCancelLabel;
const RESTORE_SUCCESS_TITLE = strings.settingsRestoreSuccessTitle;
const RESTORE_SUCCESS_PROOF = strings.settingsRestoreSuccessProof;
const RESTORE_SUCCESS_BACKUP_DATE = strings.settingsRestoreSuccessBackupDate;
const RESTORE_VIEW_CATALOG = strings.settingsRestoreViewCatalogLabel;
const RESTORE_FAILURE_TITLE = strings.settingsRestoreFailureTitle;
const RESTORE_FAILURE_REASON = strings.settingsRestoreFailureReason;
const RESTORE_FAILURE_VERSION_REASON = strings.settingsRestoreFailureVersionReason;
const RESTORE_TRY_ANOTHER = strings.settingsRestoreTryAnotherLabel;
// The SEEDED consumed cell (errorRestoreInvalidSentence) — consumed, never
// re-declared; the State D panel renders its bytes VERBATIM.
const RESTORE_SENTENCE = strings.errorRestoreInvalidSentence;

// The {m}/{n}/{date} gate composition and the DB-count proof composition (the
// placeholders are filled at render time; the frozen cells carry no digit
// tokens — the composed runtime values do, and that is data, never copy).
const GATE_DATE = "2026-09-01T09:00:00.000Z";
const composeGateBody = (m: number, n: number, date: string): string =>
	RESTORE_GATE_BODY.replace("{m}", String(m)).replace("{n}", String(n)).replace("{date}", date);
const composeProof = (n: number): string => RESTORE_SUCCESS_PROOF.replace("{n}", String(n));
const composeBackupDate = (date: string): string =>
	RESTORE_SUCCESS_BACKUP_DATE.replace("{date}", date);

// ============================================================================
// Story 7.6 acceptance — test-design-story-7-6 §Parts a/a-neg/b/c/d/f
// (7.6-COMP-001; E7-R09): the ASSEMBLY + COMPLETION story's evidence families.
// The page carries 7.1's State A→B setup + status row, 7.3's Change folder,
// 7.4's Export, and 7.5's Restore — consumed byte-green, never forked. 7.6
// landed section 4 About (the privacy statement verbatim + the "Send feedback
// →" mailto: text link over the RN core `Linking.openURL` seam) and the
// status-row SR announcement recomposed in the EXACT frozen format ("Backed
// up. Last backup today, 21:14. Folder: {name}" — word-only title, colon-free
// relative segment, the composition only; the VISIBLE row's frozen cell bytes
// stay byte-green).
//
// LANDED-vs-GREEN classification (remediation wave 1 tq-3 — the RED-era
// framing retired to this note; every arm ID/pin is unchanged and every
// assertion is byte-identical to the executed RED freeze):
// - The interleave families W46-1/2/3/5, W46-6..14, and W46-16..18 were
//   authored as binding REDs against the pre-assembly page and were flipped
//   GREEN by the DEV leaf landing section 4 + the recomposed announcement
//   (the sanctioned DEV swap recorded in each family's arms). They are GREEN
//   receipts now — never carried as red receipts.
// - GREEN throughout (negative fences + probes, never red receipts):
//   W46-4 (the planted matcher-liveness probe), N46-1..8 (the EIGHT
//   deliberate-absence never-renders negatives — the E7-REG-001 fences).
// - The SANCTIONED OUT_OF_SCOPE_LABELS re-pin LANDED with the DEV leaf (the
//   C01-7/W41-13/W45-13 census sites re-pinned with explicit 7.6 reasons in
//   the same change); W46-17 asserts the landed post-pin shape.
// - Remediation wave 1 extends the census: W46-19 (the ax-1 header-role
//   census — every section label exposes the screen-reader header role),
//   W46-20 (the ca-1/sa-1 verbatim $-fill census over BOTH status-row
//   fills), and the rendered-text inventory half (tq-2) riding W46-1/W46-2.
//
// No production surface is invented by the test edits: the landed section-4
// shape carries testID `settings-about-separator` and the link-role feedback
// Pressable (the 6.2 sparse-note precedent), and the section labels expose
// `accessibilityRole="header"` page-locally (the DS SectionLabel role; the
// page's byte-frozen labels keep their own styling).
// ============================================================================

// The frozen section-4 copy bytes (page-spec 5.1 L256/L257 OBJ-5.1-10/11 +
// the founder-confirmed sketch caps label — Sketches L37, the recorded
// copy-table gap disposition). 7.6 DEV SWAP (recorded, the 7.3/7.4/7.5
// scaffold precedent): the additive `en.ts` cells are LANDED, so the literals
// ride the FROZEN seeded bytes (CPIN-7.6a byte-pins them) — the page census
// binds to the seeded cells instead of duplicated literals.
const ABOUT_SECTION_LABEL = strings.settingsAboutSectionLabel;
const ABOUT_PRIVACY_STATEMENT = strings.settingsAboutPrivacyStatement;
// The arrow is the EXACT U+2192 codepoint (byte-verified against spec L257;
// the seeded cell carries it — CPIN-7.6a pins the codepoint).
const FEEDBACK_LABEL = strings.settingsAboutFeedbackLink;

const TOMBSTONED_PLACEHOLDER = strings.settingsPlaceholderBody;

// The EIGHT-item deliberate-absence negative inventory (the constitution's
// decisions made visible; story spec §Deliberate-absence negative inventory).
// The matcher bytes are TEST-SIDE census bytes (never page copy), planted-live
// by W46-4 before the negative arms run — never vacuous.
const NEGATIVE_INVENTORY = [
	{
		id: "N46-1",
		absence: "no account section (constitution; no OAuth, no server)",
		bytes: ["Account", "Sign in", "Sign out"],
	},
	{
		id: "N46-2",
		absence: "no cloud-brand picker (the OS picker shows the brand, the copy never does)",
		bytes: ["iCloud", "Google Drive", "Dropbox"],
	},
	{
		id: "N46-3",
		absence: "no backup-frequency control (every save, always)",
		bytes: ["Backup frequency", "Daily backup", "Weekly backup"],
	},
	{
		id: "N46-4",
		absence: "no notifications section (zero-nag)",
		bytes: ["Notifications", "Reminders"],
	},
	{
		id: "N46-5",
		absence: "no telemetry toggle (zero telemetry is the product, never a setting)",
		bytes: ["Telemetry", "Analytics", "Usage data"],
	},
	{
		id: "N46-6",
		absence: "no backup-health score (staleness is the notification; no badges/scores)",
		bytes: ["Backup health", "Health score"],
	},
	{
		id: "N46-7",
		absence: "no encrypted-backup option (founder rule 2026-08-01)",
		bytes: ["Encrypted backup", "Encrypt backups"],
	},
	{
		id: "N46-8",
		absence: "no push notifications for failure (the campfire ruling — silent retry)",
		bytes: ["Push notifications", "Push"],
	},
] as const;

// The DEV-pinned mailto: recipient constant is RELEASE/STORE-CONFIG data
// (the recorded obligation) — the seam arms assert the BOUNDED composition
// shape (mailto: + a single address token, no extras), never a guessed byte;
// the recipient's own byte pin rides the DEV verification artifact.
const MAILTO_SHAPE = /^mailto:[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+$/;

// The zero-churn fence: pnpm-lock.yaml is byte-identical to the pinned dependency
// baseline. A LEGITIMATE future dependency change updates this
// pin with a recorded reason — any unexplained drift is the sequence-defect
// rule trigger (the 7.6 story spec's zero-lockfile-churn binding).
// Re-pinned for Project017 PR691 reconciliation: only Biome 2.5.14, Turbo 2.11.3
// and the two workspace Zod 4.6.5 declarations change the baseline graph.
// security/dependency-change-pr691-reconciled.json records the exact prior/current
// lock hashes and delta; OpenVEX v11 and the X3 lockfile fence bind the same bytes.
// BMAD, held dependency contexts and security overrides remain unchanged.
// Authorized maintenance delta and baseline proof: security/dependency-change-maintenance-20261015.json.
// Re-pinned 2026-10-21 (device-defect fix): the 2026-10-16 BMAD-toolchain commit
// (d20495ec) changed pnpm-lock.yaml WITHOUT re-pinning this fence, so this suite
// failed on untouched `main` and the whole render wrapper could never go green.
// The new value is that commit's RECORDED candidate hash — not a freehand edit:
// security/dependency-change-bmad-20261016.json carries baseLockSha256
// f65a145c… → candidateLockSha256 6cda9e68… together with its reviewed delta.
// Re-pinned 2026-11-13 for the explicit icon/native-splash request through
// security/dependency-change-mobile-branding-20261113.json: expo-splash-screen
// 57.0.11 and its exact ten-package additive graph; OpenVEX v14 matches.
// Story 8.3 receipt: _bmad-output/test-artifacts/story-8-3-x3-lockfile-baseline-decision.json.
// Full immutable-parent bytes prove the prior pin; exactly nine approved importer
// insertions promote three already-resolved packages. Packages/snapshots stay byte-identical.
// PR786: security/dependency-change-pr786-20261208.json proves the prior full bytes
// and only cross-spawn 7.0.6 -> 7.1.2 / shell-quote 1.10.0 -> 1.12.0 plus their five requester edges.
// Image-size source change: security/dependency-change-image-size-20261208.json binds
// the full prior/current bytes and ordinary Metro compatibility.
// security/dependency-change-dependency-high-dec09.json binds eight exact replacements,
// two Zod pins and unchanged unrelated peer contexts to the prior complete lock.
// security/dependency-change-build26.json binds the current full lock, caller overrides,
// decoder and Jest patches, preserving every importer and unrelated peer resolution.
const PINNED_LOCK_SHA256 = "eae6280974918d32cd05480d84c14601341650aab2eb279de45bbe052e870ee6";

/** Flattens a possibly-array RN style into one object (the W41-2 precedent). */
function flattenStyle76(style: unknown): Record<string, unknown> {
	return Array.isArray(style)
		? Object.assign({}, ...style.filter((entry) => entry !== null && typeof entry === "object"))
		: ((style ?? {}) as Record<string, unknown>);
}

/** The zero-surplus negative-content census shared by the exact-inventory arms. */
function expectNegativeBytesAbsent76(): void {
	for (const entry of NEGATIVE_INVENTORY) {
		for (const bytes of entry.bytes) {
			expect(screen.queryByText(bytes)).toBeNull();
		}
	}
	expect(screen.queryByText(TOMBSTONED_PLACEHOLDER)).toBeNull();
	// Title-case "About" NEVER renders (the sanctioned re-pin keeps it a
	// never-renders negative; the caps ABOUT label is the sanctioned byte —
	// the case-sensitive matcher must not bite the caps bytes).
	expect(screen.queryByText("About")).toBeNull();
}

/** Collects every rendered Text child (depth-first, tree order — the 4.5 helper precedent). */
function collectRenderedTexts76(): string[] {
	const nodes = screen.UNSAFE_getAllByType(Text as never) as Array<{
		props: { children?: unknown };
	}>;
	const texts: string[] = [];
	const walk = (child: unknown): void => {
		if (typeof child === "string" || typeof child === "number") texts.push(String(child));
		else if (Array.isArray(child)) child.forEach(walk);
	};
	for (const node of nodes) walk(node.props.children);
	return texts;
}

/**
 * The tq-2 rendered-text inventory half (remediation wave 1): EVERY rendered
 * Text child must map to the FR-49 inventory — a frozen cell, the 2.4 chrome
 * cells, or a composed row — with ZERO surplus (the planted
 * `<Text>Helper line</Text>` fails with the surplus bytes named). The census
 * proves the "existing-key surplus" direction the byte censuses cannot see.
 */
function expectRenderedTextsInInventory76(
	exact: readonly string[],
	composed: readonly RegExp[],
): void {
	const rendered = collectRenderedTexts76();
	const surplus = rendered.filter(
		(text) => !exact.includes(text) && !composed.some((regex) => regex.test(text)),
	);
	expect(surplus).toEqual([]);
}

/**
 * The ax-1 position half (remediation wave 1): the section label's Text
 * precedes its section's first content text in tree order — the heading
 * introduces the content it names (the spec 5.1 L233 discipline).
 */
function assertLabelBeforeContent76(label: string, content: string): void {
	const texts = collectRenderedTexts76();
	const labelIndex = texts.indexOf(label);
	const contentIndex = texts.indexOf(content);
	expect(labelIndex).toBeGreaterThanOrEqual(0);
	expect(contentIndex).toBeGreaterThan(labelIndex);
}

describe("settings: exhaustive FR-49 assembly (7.6-COMP-001 ATDD RED scaffold)", () => {
	// M3/F048: the former single W46-15 static census is split into three
	// INDEPENDENT subjects (page-source transport/form/telemetry, the zero-nag
	// registry membership, the dependency-lock baseline) — each failure now
	// reports and executes on its own. W46-15 lineage: a/b/c below. If the
	// H5 file split (F007) moves these, retain this lineage mapping and the
	// __dirname-relative paths unchanged.
	test("7.6-COMP-001 W46-15a [P0] static census: the page source consumes the RN core Linking seam with EXACTLY ONE openURL call site (OS-owned outward transport — the network-ban gate's consumption), no in-app form, zero telemetry tokens — RED: the mailto: seam is not wired yet", () => {
		const pageSource = readFileSync(join(__dirname, "settings.tsx"), "utf8");
		// The landed RN core Linking seam: the import + EXACTLY ONE openURL
		// call site.
		expect(pageSource.includes("Linking")).toBe(true);
		expect(pageSource.match(/openURL\(/g) ?? []).toHaveLength(1);
		// No in-app form: the mailto: link is the whole handoff.
		expect(pageSource.includes("TextInput")).toBe(false);
		// Zero telemetry: no network client / analytics token anywhere in the
		// page source (only OS-owned outward paths — ARCH §11).
		for (const banned of [
			"fetch(",
			"XMLHttpRequest",
			"WebSocket",
			"expo-analytics",
			"Amplitude",
			"Segment",
		]) {
			expect(pageSource.includes(banned)).toBe(false);
		}
	});

	test("7.6-COMP-001 W46-15b [P0] static census: the zero-nag registry stays EXACTLY its three recorded entries and never names the settings page (the feedback control is a user-initiated ACTION)", () => {
		const registrySource = readFileSync(
			join(__dirname, "..", "..", "..", "scripts/gates/lib/check-zero-nag-prompts.mjs"),
			"utf8",
		);
		for (const recorded of [
			"apps/mobile/app/(tabs)/palate.tsx",
			"apps/mobile/app/log/new.tsx",
			"apps/mobile/app/entry/[id]/edit.tsx",
		]) {
			expect(registrySource).toContain(`file: "${recorded}"`);
		}
		expect(registrySource).not.toContain('file: "apps/mobile/app/settings.tsx"');
	});

	test("7.6-COMP-001 W46-15c [P0] static census: zero unexplained lockfile churn — pnpm-lock.yaml is byte-identical to the recorded dependency baseline (the exact sha-pinned fence)", () => {
		const lockBytes = readFileSync(join(__dirname, "..", "..", "..", "pnpm-lock.yaml"));
		expect(createHash("sha256").update(lockBytes).digest("hex")).toBe(PINNED_LOCK_SHA256);
	});

	// ── Part (d): the About/privacy statement + the ABOUT-label gap
	// disposition. The frozen bytes bind the confirmed sources (spec L256/L257;
	// the founder-confirmed sketch caps label — the recorded copy-table gap). ──

	// INF01/R5 W46-16: re-anchor summary to the exact current-user JSON-files disclosure.
	test("7.6-COMP-001 W46-16 [P0] exact R5 privacy summary renders VERBATIM with text-md/400 and period-separated sentences", async () => {
		mountRuntime(makeFakeMeta());
		const view = render(<Settings />);
		await act(async () => {});
		// INF01/R5: the amended frozen statement replaces the universal location claim.
		expect(screen.queryByText(ABOUT_PRIVACY_STATEMENT)).not.toBeNull();
		expect(ABOUT_PRIVACY_STATEMENT).toBe(
			"No account, tracking or telemetry. Your local record is encrypted. Backups and exports you choose are plain JSON files; shares and feedback use your device's apps.",
		);
		// The typography pin: text-md/weight 400 (spec L185; the house 400-weight
		// style may rely on the RN default weight — an omitted fontWeight IS 400).
		const statement = screen.getByText(ABOUT_PRIVACY_STATEMENT);
		const flat = flattenStyle76(statement.props.style);
		expect(flat.fontSize).toBe(typeScale["text-md"]);
		expect((flat.fontWeight as string | undefined) ?? "400").toBe("400");
		// The byte-shape guard: no em dash rides these bytes (the spec bytes are
		// period-separated sentences).
		expect(ABOUT_PRIVACY_STATEMENT.includes("—")).toBe(false);
		view.unmount();
	});

	test("7.6-COMP-001 W46-17 [P0] the ABOUT-label gap disposition + the SANCTIONED OUT_OF_SCOPE_LABELS re-pin BOTH-SIDED: 'Send feedback →' LEAVES the set (7.6 lands OBJ-5.1-11), title-case 'About' STAYS a never-renders negative while the caps 'ABOUT' label renders (the founder-confirmed sketch bytes — the recorded copy-table gap), and the C01-7 anchor gains the explicit 7.6 re-pin reason — RED: the arms assert the POST-7.6 shape and fail against today's pre-pin set", async () => {
		// The LANDED post-pin set shape: the sanctioned re-pin rode the DEV
		// leaf's change; the C01-7/W41-13/W45-13 census sites carry the
		// explicit 7.6 reasons (this arm binds the shape they carry).
		expect(OUT_OF_SCOPE_LABELS).toEqual(["About"]);
		expect(OUT_OF_SCOPE_LABELS).not.toContain(FEEDBACK_LABEL);
		// The caps ABOUT label renders on the page; title-case "About"
		// NEVER renders (the case-sensitive matcher must not bite the caps
		// bytes — failure mode (f)'s named guard).
		mountRuntime(makeFakeMeta());
		const view = render(<Settings />);
		await act(async () => {});
		expect(screen.queryByText(ABOUT_SECTION_LABEL)).not.toBeNull();
		expect(screen.queryByText("About")).toBeNull();
		view.unmount();
		runtimeAccess.setStoreRuntime(null);
		// The case-sensitivity probe (green): a planted pair proves the
		// title-case matcher live WITHOUT biting the caps bytes (the W46-4
		// byte-level sibling).
		const probe = render(
			<View>
				<Text>{ABOUT_SECTION_LABEL}</Text>
				<Text>About</Text>
			</View>,
		);
		expect(screen.getAllByText("About")).toHaveLength(1);
		expect(screen.getAllByText(ABOUT_SECTION_LABEL)).toHaveLength(1);
		probe.unmount();
		// The C01-7 anchor carries the explicit 7.6 re-pin reason (the
		// 7.3/7.4/7.5 explicit-reason shape; landed).
		const testSource = readFileSync(join(__dirname, "settings.render.test.tsx"), "utf8");
		expect(testSource).toContain("7.6 SANCTIONED RE-PIN");
	});

	test("7.6-COMP-001 W46-18 [P0] section-4 structure: the set-v-separator-2xl major boundary above the section (2xl space + hairline divider — the spacing table's second 2xl + divider row, spec L290) and the feedback link's quiet-affordance typography (text-sm/weight 500, spec L295/L188) at the platform minimum touch target — RED: the section-4 structure is absent", async () => {
		mountRuntime(makeFakeMeta());
		const view = render(<Settings />);
		await act(async () => {});
		// The landed section-4 major boundary (the separator testID is the
		// recorded convention — the token shape is what binds).
		const separator = screen.getByTestId("settings-about-separator");
		const separatorStyle = flattenStyle76(separator.props.style);
		expect(separatorStyle.marginTop).toBe(spacing["space-2xl"]);
		expect(separatorStyle.borderTopWidth).toBe(StyleSheet.hairlineWidth);
		expect(separatorStyle.borderColor).toBe(colors.borderHairline);
		// The quiet-affordance typography: text-sm/500 on the feedback text.
		const linkText = screen.getByText(FEEDBACK_LABEL);
		const linkTextStyle = flattenStyle76(linkText.props.style);
		expect(linkTextStyle.fontSize).toBe(typeScale["text-sm"]);
		expect(linkTextStyle.fontWeight).toBe("500");
		// The platform minimum touch target on the HOST control (the
		// merged-element house rule carried to the feedback text link).
		const link = screen.getByRole("link", { name: FEEDBACK_LABEL });
		const linkStyle = flattenStyle76(link.props.style);
		expect((linkStyle.minHeight as number | undefined) ?? 0).toBeGreaterThanOrEqual(
			platformConstants.tapTarget.minPt,
		);
		view.unmount();
	});
});
