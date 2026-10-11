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
// Baseline 8f218cb: the route module below is the ATDD red — jest names the missing module
// at suite load (file-level red, 2.3 precedent).
import Settings from "./settings.tsx";

// F007 (H5): the S2 chrome + the two 7.1 setup describes stay in this file;
// the 7.3/7.4/7.5/7.6 matrix describes live in
// settings-matrices.render.test.tsx. Every module-scope region (harness,
// mocks, col-0 defs between describes) is present in BOTH files verbatim.

describe("S2-drillin chrome: settings (unit-level)", () => {
	test("back-only DrillInHeader with EXACTLY ONE leading exit; NO BottomBar/GlobalHeader; the string-keyed placeholder body", () => {
		render(<Settings />);
		expect(screen.queryByTestId("drill-in-header")).toBeTruthy();
		expect(screen.getAllByTestId("drill-in-header-exit")).toHaveLength(1);
		expect(screen.queryByTestId("global-bottom-bar")).toBeNull();
		expect(screen.queryByTestId("global-header")).toBeNull();
		// 7.1 SANCTIONED RE-PIN (the tombstone oracle; explicit reason): the
		// placeholder body's production consumer ENDED with 7.1's verified State
		// A→B body replacement — the cell is TOMBSTONED at 7.1 (the 4.6/4.7/6.1
		// posture) and NEVER renders again; the chrome clause itself ( DrillInHeader
		// back exit, one exit, no bars) stays byte-green above. Assertions are
		// otherwise byte-identical to the executed RED freeze.
		expect(screen.queryByText(strings.settingsPlaceholderBody)).toBeNull();
	});
});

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

import { createRestoreFlow } from "../src/services/backup/restore-flow.ts";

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
type RestoreConfirmScript = Array<
	{ outcome: "succeeded"; restoredCount: number } | { outcome: "failed" } | "hold"
>;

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
const STORED_REFERENCE_JSON = JSON.stringify({
	platform: "android-saf",
	uri: "content://com.android.externalstorage.documents/tree/primary%3ABackups",
	displayName: REFERENCE_DISPLAY_NAME,
});

const PICKED_REFERENCE = {
	platform: "android-saf",
	uri: "content://com.android.externalstorage.documents/tree/primary%3ABackups",
	displayName: REFERENCE_DISPLAY_NAME,
} as const;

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

describe("settings: backup setup State A→B (7.1-COMP-001 ATDD RED scaffold)", () => {
	test("7.1-COMP-001 C01-1 [P0] State A renders section 2 ONLY — frozen section label, headline, body copy, the DS page-action primary; DrillInHeader chrome byte-green; the settingsPlaceholderBody tombstone never renders — RED: no section-2 body exists", () => {
		mountRuntime(makeFakeMeta());
		const view = render(<Settings />);
		// RED: the placeholder body is the only content — the frozen State A copy is
		// absent (expected the frozen bytes, received null).
		expect(screen.queryByText(SECTION_LABEL)).not.toBeNull();
		expect(screen.queryByText(HEADLINE)).not.toBeNull();
		expect(screen.queryByText(BODY_COPY)).not.toBeNull();
		expect(screen.getAllByRole("button", { name: CHOOSE_CTA })).toHaveLength(1);
		// The 2.4 chrome clause stays byte-green with the body replacement.
		expect(screen.queryByTestId("drill-in-header")).not.toBeNull();
		expect(screen.getAllByTestId("drill-in-header-exit")).toHaveLength(1);
		// The tombstone oracle: the placeholder body NEVER renders once the body lands
		// (RED today: the placeholder IS the body — received a Text fiber, expected null).
		expect(screen.queryByText(strings.settingsPlaceholderBody)).toBeNull();
		view.unmount();
	});

	test("7.1-COMP-001 C01-2 [P0] the cta tap invokes the picker EXACTLY once at the mocked FolderPickerPort render seam — RED: no CTA exists to press", async () => {
		mountRuntime(makeFakeMeta());
		const pickFolder = jest.fn(
			async (): Promise<FolderPickerOutcome> => ({
				granted: true,
				reference: PICKED_REFERENCE,
			}),
		);
		mockCreateFolderPickerPort.mockReturnValue({ pickFolder });
		const view = render(<Settings />);
		// RED: unable to find the "Choose a backup folder" button (the placeholder
		// body renders no section-2 control).
		await user().press(screen.getByRole("button", { name: CHOOSE_CTA }));
		await act(async () => {});
		expect(pickFolder).toHaveBeenCalledTimes(1);
		expect(mockCreateFolderPickerPort).toHaveBeenCalledTimes(1);
		view.unmount();
	});

	test("7.1-COMP-001 C01-3 [P0] granted → the proof/snapshot orchestration runs → State B status row (✓ + last-backup with the REAL committed timestamp + folder line truncated with ellipsis), ONE SR announcement, ✓ + word never alone — RED: no orchestration, no status row", async () => {
		mountRuntime(makeFakeMeta());
		armHappyPathDoubles();
		const announceSpy = jest
			.spyOn(AccessibilityInfo, "announceForAccessibility")
			.mockImplementation(() => undefined);
		try {
			const view = render(<Settings />);
			// RED: unable to find the CTA — the orchestration cannot even start.
			await user().press(screen.getByRole("button", { name: CHOOSE_CTA }));
			await act(async () => {});
			// State B: the status row renders the REAL committed timestamp — the one
			// the doubles committed, never invented (the relative-date composition is
			// 7.1-NODE-002's lane; this pin is the timestamp it composes FROM).
			expect(screen.queryByText(STATUS_TITLE)).not.toBeNull();
			expect(screen.queryByText(/^Last backup: .+, 12:00$/)).not.toBeNull();
			const folderLine = screen.getByText(`Folder: ${REFERENCE_DISPLAY_NAME}`);
			expect(folderLine.props.numberOfLines).toBe(1);
			// ONE SR announcement for the whole row; ✓ never carries meaning alone
			// (the composed utterance carries the word).
			expect(announceSpy).toHaveBeenCalledTimes(1);
			const utterance = announceSpy.mock.calls[0]?.[0] ?? "";
			expect(utterance).toContain("Backed up");
			// The committed result the runtime double resolved is the displayed truth.
			const runtime = mockGetSnapshotWriterRuntime.mock.results.at(-1)?.value;
			const committed = await (
				runtime as { enqueue: () => Promise<SnapshotWriteResult> }
			).enqueue();
			expect(committed).toEqual({ status: "committed", timestamp: COMMITTED_TIMESTAMP });
			view.unmount();
		} finally {
			announceSpy.mockRestore();
		}
	});

	test("7.1-COMP-001 C01-4 [P0] State E: the invoked button shows the spinner REPLACING the label while the proof/snapshot runs (section 2's ONLY loading state; single-operation semantics) — RED: no flow exists", async () => {
		mountRuntime(makeFakeMeta());
		const gate = deferredOutcome<FolderPickerOutcome>();
		armPickerSequence([gate.promise]);
		const view = render(<Settings />);
		// RED: unable to find the CTA — no State E flow exists.
		await user().press(screen.getByRole("button", { name: CHOOSE_CTA }));
		await act(async () => {});
		// The spinner REPLACES the label (never rendered beside it) and is section 2's
		// ONLY loading state.
		expect(screen.UNSAFE_queryAllByType(ActivityIndicator as never).length).toBeGreaterThan(0);
		expect(screen.queryByText(CHOOSE_CTA)).toBeNull();
		gate.resolve({ granted: false });
		await act(async () => {});
		view.unmount();
	});

	test("7.1-COMP-001 C01-5 [P0] failed setup → the inline ERR_BACKUP_FAILED panel with the frozen reason verbatim, the button stays live (never disabled), manual retry, NO auto-retry, NO toast; ERR_BACKUP_FAILED itself never rendered — RED: no failure panel exists", async () => {
		// Planted probe (5.5 precedent): the reason matcher is live when the bytes
		// exist, so the panel-absence assertion below is never vacuous.
		const probe = render(<Text>{FAILURE_REASON}</Text>);
		expect(screen.getByText(FAILURE_REASON)).toBeTruthy();
		probe.unmount();

		mountRuntime(makeFakeMeta());
		armFailedPathDoubles();
		const view = render(<Settings />);
		// RED: unable to find the CTA — the failure path cannot even start.
		await user().press(screen.getByRole("button", { name: CHOOSE_CTA }));
		await act(async () => {});
		// The inline panel carries the frozen reason VERBATIM.
		expect(screen.queryByText(FAILURE_REASON)).not.toBeNull();
		// The button stays live for MANUAL retry — never disabled, never auto-retried.
		const button = screen.getByRole("button", { name: CHOOSE_CTA });
		expect(button.props.disabled ?? false).toBe(false);
		// No toast anywhere; the code itself is never rendered — only the frozen bytes.
		expect(screen.queryByText(/ERR_BACKUP_FAILED/)).toBeNull();
		// A proof failure never reaches the queue: nothing was enqueued.
		expect(mockGetSnapshotWriterRuntime).not.toHaveBeenCalled();
		view.unmount();
	});

	test("7.1-COMP-001 C01-6 [P0] canceled picker → silent no-op: zero navigation, zero error/message surface, zero announcement, zero state change, nothing enqueued (UX-DR8) — RED: no CTA exists to tap", async () => {
		// Planted probe: the failure-reason matcher is live (the silence census below
		// is never vacuous).
		const probe = render(<Text>{FAILURE_REASON}</Text>);
		expect(screen.getByText(FAILURE_REASON)).toBeTruthy();
		probe.unmount();

		const fake = makeFakeMeta();
		mountRuntime(fake);
		armPickerSequence([Promise.resolve({ granted: false })]);
		const announceSpy = jest
			.spyOn(AccessibilityInfo, "announceForAccessibility")
			.mockImplementation(() => undefined);
		try {
			const view = render(<Settings />);
			// RED: unable to find the CTA — the cancel path cannot even start.
			await user().press(screen.getByRole("button", { name: CHOOSE_CTA }));
			await act(async () => {});
			// Silent no-op: zero navigation…
			expect(__control.calls).toEqual([]);
			// …zero error/message surface…
			expect(screen.queryByText(FAILURE_REASON)).toBeNull();
			// …zero announcement…
			expect(announceSpy).not.toHaveBeenCalled();
			// …zero state change (State A intact, status row absent)…
			expect(screen.queryByText(SECTION_LABEL)).not.toBeNull();
			expect(screen.queryByText(STATUS_TITLE)).toBeNull();
			// …and nothing enqueued: the queue seam is never constructed or driven,
			// and the meta seam records zero writes.
			expect(mockGetSnapshotWriterRuntime).not.toHaveBeenCalled();
			expect(fake.sets).toEqual([]);
			view.unmount();
		} finally {
			announceSpy.mockRestore();
		}
	});

	test("7.1-COMP-001 C01-7 [P0] section-boundary negatives over State A: section 2 ONLY — the out-of-scope controls never render, no save-hook/enqueue on render, zero-nag unchanged — RED: the section-2 anchor is absent (7.3 SANCTIONED RE-PIN, explicit reason: OBJ-5.1-06 Change folder is now the SANCTIONED State B control — the clause below gains the sanctioned-control census while sections 1/3/4 stay never-rendering, the 7.6 negative inventory unchanged; 7.4 SANCTIONED RE-PIN, explicit reason: OBJ-5.1-07/08 the export bytes are now the SANCTIONED section-3 export surface — the W41 arms own their State A/B presence while section 3's RESTORE portion and section 4 stay never-rendering, the 7.5/7.6 negative inventories unchanged; 7.5 SANCTIONED RE-PIN, explicit reason: OBJ-5.1-09 the restore bytes are now the SANCTIONED section-3 RESTORE surface — the W45 arms own their every-state presence while section 4's About bytes stay never-rendering, the 7.6 negative inventory unchanged; 7.6 SANCTIONED RE-PIN, explicit reason: 'Send feedback →' is now the SANCTIONED section-4 mailto: feedback text link (OBJ-5.1-11) — the W46 arms own its EVERY-state presence, its always-live liveness, and the calm arm over a rejected handoff, while title-case 'About' STAYS in the set censused-absent (7.6's section-4 label rides the caps 'ABOUT' bytes — the case-sensitive matcher must not bite them)", async () => {
		// Planted probe: every out-of-scope matcher is live when its bytes exist (the
		// negatives below are never vacuous).
		// render() mounts ONE element node (a bare array child is a type error) — the
		// probe wraps the planted labels in a View instead of a fragment.
		const probe = render(
			<View>
				{OUT_OF_SCOPE_LABELS.map((label) => (
					<Text key={label}>{label}</Text>
				))}
			</View>,
		);
		for (const label of OUT_OF_SCOPE_LABELS) {
			expect(screen.getByText(label)).toBeTruthy();
		}
		probe.unmount();

		mountRuntime(makeFakeMeta());
		const announceSpy = jest
			.spyOn(AccessibilityInfo, "announceForAccessibility")
			.mockImplementation(() => undefined);
		try {
			const view = render(<Settings />);
			// The two-sided "Section 2 ONLY" anchor: State A's frozen section label IS
			// present — RED: the anchor is absent against the placeholder body.
			expect(screen.queryByText(SECTION_LABEL)).not.toBeNull();
			// NO out-of-scope control renders: the section-4 About bytes (7.6).
			// (7.3 re-pin: "Change folder" left the out-of-scope set — the sanctioned
			// State B control is censused below. 7.4 re-pin: "Export a copy now" +
			// "EXPORT / RESTORE" left the out-of-scope set — the sanctioned
			// section-3 export surface is censused by the W41 arms below. 7.5
			// re-pin: "Restore from backup" left the out-of-scope set — the
			// sanctioned section-3 RESTORE surface is censused by the W45 arms
			// below; the About bytes stay absent. 7.6 re-pin: "Send feedback →"
			// left the out-of-scope set — the sanctioned section-4 mailto: text
			// link is censused by the W46 arms (every-state presence, always-live,
			// calm arm), while title-case "About" STAYS censused-absent (7.6's
			// section-4 label is the caps "ABOUT" bytes — the case-sensitive
			// matcher must not bite them).)
			for (const label of OUT_OF_SCOPE_LABELS) {
				expect(screen.queryByText(label)).toBeNull();
				expect(screen.queryByRole("button", { name: label })).toBeNull();
			}
			// NO save-hook/enqueue-on-render: mounting the page never constructs or
			// drives the snapshot queue (7.2 owns post-save automation).
			expect(mockGetSnapshotWriterRuntime).not.toHaveBeenCalled();
			// Zero-nag unchanged: nothing announces on mount (the setup control is a
			// user-initiated action, never a proactive prompt).
			expect(announceSpy).not.toHaveBeenCalled();
			view.unmount();
			// 7.3 SANCTIONED-CONTROL CLAUSE (the re-pin's positive side): State B
			// renders the quiet Change folder control (button role, frozen bytes)
			// while the censused set (title-case "About" after the 7.6 re-pin)
			// stays absent there too — sections 1/3's out-of-scope inventory is
			// the W41/W45 arms' and the section-4 feedback surface is censused
			// present in State B by the W46 arms (7.6's boundary stands).
			mountRuntime(
				makeFakeMeta({
					[KEY_FOLDER_REFERENCE]: STORED_REFERENCE_JSON,
					[KEY_LAST_TIMESTAMP]: COMMITTED_TIMESTAMP,
					[KEY_AUTO_CONFIGURED]: "1",
				}),
			);
			const stateB = render(<Settings />);
			await act(async () => {});
			expect(screen.getByRole("button", { name: CHANGE_LABEL })).toBeTruthy();
			for (const label of OUT_OF_SCOPE_LABELS) {
				expect(screen.queryByText(label)).toBeNull();
				expect(screen.queryByRole("button", { name: label })).toBeNull();
			}
			stateB.unmount();
		} finally {
			announceSpy.mockRestore();
		}
	});

	test("7.1-COMP-001 C01-8 [P0] re-entry guard + epoch/`cancelled` suppression (SANCTIONED WAVE-1 RE-PIN, explicit reason: the old arm exercised a SECOND concurrent attempt — the finding class this wave removes; the re-entry guard now makes a mid-flight press a silent no-op, so the pin asserts the no-op and the single attempt's normal commit) — leaving the page does NOT cancel the engine run; a fresh mount reads persisted truth honestly", async () => {
		mountRuntime(makeFakeMeta());
		const firstAttempt = deferredOutcome<FolderPickerOutcome>();
		const pickSpy = jest.fn<() => Promise<FolderPickerOutcome>>();
		pickSpy.mockReturnValueOnce(firstAttempt.promise);
		mockCreateFolderPickerPort.mockImplementation(() => ({ pickFolder: pickSpy }));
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
		const view = render(<Settings />);
		await user().press(screen.getByRole("button", { name: CHOOSE_CTA }));
		await act(async () => {});
		// State E: the busy button is up, the picker is out to the user.
		expect(screen.UNSAFE_queryAllByType(ActivityIndicator as never).length).toBeGreaterThan(0);
		// The user presses again while attempt 1 is in flight: the re-entry guard
		// makes the press a silent NO-OP — no second picker invocation (the wave-1
		// second-writer path is structurally gone), no epoch bump, no state change.
		await user().press(screen.getByRole("button", { name: CHOOSE_CTA }));
		await act(async () => {});
		expect(pickSpy).toHaveBeenCalledTimes(1);
		expect(screen.UNSAFE_queryAllByType(ActivityIndicator as never).length).toBeGreaterThan(0);
		expect(screen.queryByText(STATUS_TITLE)).toBeNull();
		// The SINGLE in-flight attempt commits normally when the picker resolves —
		// no phantom suppression, State B renders.
		firstAttempt.resolve({ granted: true, reference: PICKED_REFERENCE });
		await act(async () => {});
		expect(screen.queryByText(STATUS_TITLE)).not.toBeNull();
		// Leaving the page mid-setup does NOT cancel the engine run: the unmount is
		// clean, and the fresh mount renders honest persisted truth (the doubles
		// wrote no meta rows — the fresh mount never fabricates State B).
		view.unmount();
		const remount = render(<Settings />);
		await act(async () => {});
		expect(screen.queryByText(SECTION_LABEL)).not.toBeNull();
		expect(screen.queryByText(STATUS_TITLE)).toBeNull();
		remount.unmount();
	});

	test("7.1-COMP-001 C01-9 [P0] remediation wave 1: two rapid presses on the live busy button produce exactly ONE enqueue — the re-entry guard plus THE process-level writer runtime leave no second pipeline (T-Q1 made global)", async () => {
		mountRuntime(makeFakeMeta());
		const gate = deferredOutcome<FolderPickerOutcome>();
		const pickSpy = jest.fn<() => Promise<FolderPickerOutcome>>();
		pickSpy.mockReturnValueOnce(gate.promise);
		mockCreateFolderPickerPort.mockImplementation(() => ({ pickFolder: pickSpy }));
		const enqueueSpy = jest.fn(
			async (): Promise<SnapshotWriteResult> => ({
				status: "committed",
				timestamp: COMMITTED_TIMESTAMP,
			}),
		);
		mockVerifySnapshotTargetOwnership.mockResolvedValue({ status: "clear" });
		mockRunRoundTripProof.mockResolvedValue({ status: "proven" });
		mockGetSnapshotWriterRuntime.mockReturnValue({ enqueue: enqueueSpy } as never);
		mockDecideSetupOutcome.mockImplementation(
			(_attempt: SetupAttempt): SetupDecision => ({
				arm: "configured",
				timestamp: COMMITTED_TIMESTAMP,
			}),
		);
		const view = render(<Settings />);
		// First press: the flow starts (picker pending) and State E's busy button
		// replaces the label.
		await user().press(screen.getByRole("button", { name: CHOOSE_CTA }));
		await act(async () => {});
		expect(screen.UNSAFE_queryAllByType(ActivityIndicator as never).length).toBeGreaterThan(0);
		// The rapid second press on the STILL-LIVE busy button: a silent no-op.
		await user().press(screen.getByRole("button", { name: CHOOSE_CTA }));
		await act(async () => {});
		// The flow completes: the picker resolves once, the proof runs once, and
		// EXACTLY ONE enqueue happened — no second pipeline existed to race it.
		gate.resolve({ granted: true, reference: PICKED_REFERENCE });
		await act(async () => {});
		expect(pickSpy).toHaveBeenCalledTimes(1);
		expect(mockRunRoundTripProof).toHaveBeenCalledTimes(1);
		expect(enqueueSpy).toHaveBeenCalledTimes(1);
		expect(screen.queryByText(STATUS_TITLE)).not.toBeNull();
		view.unmount();
	});

	test("7.1-W1-SP-R [P1] remediation wave 1 (sp-7-1-foreign-file-overwrite): a foreign occupant on a fixed target name refuses the folder BEFORE any proof/enqueue — the frozen failure panel renders, zero deletes, zero writes", async () => {
		const fake = makeFakeMeta();
		mountRuntime(fake);
		armPickerSequence([Promise.resolve({ granted: true, reference: PICKED_REFERENCE })]);
		mockVerifySnapshotTargetOwnership.mockResolvedValue({
			status: "foreign",
			name: "forgetfuldrinker-backup.json",
		});
		// The decision seam rides the REAL pure module for this arm (the mocked
		// specifier's implementations leak across tests under clearAllMocks —
		// the 5.5 harness rule — and this arm's honesty IS the real decision
		// ladder: a guard-refused attempt is {proof: null, …} → the failed arm).
		const realSetupDecisions = jest.requireActual<{
			decideSetupOutcome: typeof decideSetupOutcome;
		}>("../src/services/backup/setup-decisions.ts");
		mockDecideSetupOutcome.mockImplementation(realSetupDecisions.decideSetupOutcome);
		const view = render(<Settings />);
		await user().press(screen.getByRole("button", { name: CHOOSE_CTA }));
		await act(async () => {});
		// The frozen reason panel; the proof and the writer runtime were never
		// consulted (the guard refused before either could run).
		expect(screen.queryByText(FAILURE_REASON)).not.toBeNull();
		expect(mockRunRoundTripProof).not.toHaveBeenCalled();
		expect(mockGetSnapshotWriterRuntime).not.toHaveBeenCalled();
		expect(fake.sets).toEqual([]);
		view.unmount();
	});
});

describe("settings: persisted-reference honesty (7.1-COMP-002 ATDD RED scaffold)", () => {
	test("7.1-COMP-002 C02-1 [P0] relaunch re-open composes State B from the persisted folder reference + committed timestamp ONLY (a fresh mount reads meta, never module memory) — RED: no State B composition exists", async () => {
		const fake = makeFakeMeta({
			[KEY_FOLDER_REFERENCE]: STORED_REFERENCE_JSON,
			[KEY_LAST_TIMESTAMP]: COMMITTED_TIMESTAMP,
			[KEY_AUTO_CONFIGURED]: "1",
		});
		mountRuntime(fake);
		const view = render(<Settings />);
		await act(async () => {});
		// RED: no status row exists (expected the State B row, received null).
		expect(screen.queryByText(STATUS_TITLE)).not.toBeNull();
		expect(screen.queryByText(`Folder: ${REFERENCE_DISPLAY_NAME}`)).not.toBeNull();
		// A fresh mount (the relaunch) re-reads persisted truth — module memory would
		// not re-consult the meta seam.
		const getsBeforeRelaunch = fake.gets.length;
		view.unmount();
		const remount = render(<Settings />);
		await act(async () => {});
		expect(screen.queryByText(STATUS_TITLE)).not.toBeNull();
		expect(fake.gets.length).toBeGreaterThan(getsBeforeRelaunch);
		remount.unmount();
	});

	test("7.1-COMP-002 C02-2 [P0] absent/stray/malformed reference or timestamp NEVER fabricates State B — honest State A (exact-shape counting; a reference present without a timestamp re-opens State A) — RED: no State A body exists", async () => {
		// Planted probe: the status-title matcher is live when the bytes exist.
		const probe = render(<Text>{STATUS_TITLE}</Text>);
		expect(screen.getByText(STATUS_TITLE)).toBeTruthy();
		probe.unmount();

		const arms: Array<[string, Record<string, string>]> = [
			["absent both", {}],
			["reference without timestamp", { [KEY_FOLDER_REFERENCE]: STORED_REFERENCE_JSON }],
			["timestamp without reference", { [KEY_LAST_TIMESTAMP]: COMMITTED_TIMESTAMP }],
			[
				"stray reference json",
				{ [KEY_FOLDER_REFERENCE]: "not-json", [KEY_LAST_TIMESTAMP]: COMMITTED_TIMESTAMP },
			],
			[
				"stray reference shape",
				{
					[KEY_FOLDER_REFERENCE]: JSON.stringify({ platform: "windows-explorer" }),
					[KEY_LAST_TIMESTAMP]: COMMITTED_TIMESTAMP,
				},
			],
			[
				"malformed timestamp",
				{ [KEY_FOLDER_REFERENCE]: STORED_REFERENCE_JSON, [KEY_LAST_TIMESTAMP]: "yesterday" },
			],
		];
		for (const [, seed] of arms) {
			mountRuntime(makeFakeMeta(seed));
			const view = render(<Settings />);
			await act(async () => {});
			// Honest State A: the section-2 body renders; the status row NEVER appears
			// (RED: expected the frozen section label, received null).
			expect(screen.queryByText(SECTION_LABEL)).not.toBeNull();
			expect(screen.queryByText(STATUS_TITLE)).toBeNull();
			view.unmount();
			runtimeAccess.setStoreRuntime(null);
		}
	});

	test("7.1-COMP-002 C02-3 [P0] a committed setup failure never survives a relaunch as configured (no backup_auto_configured write on failure — the observed meta seam proves it) — RED: no failure flow exists", async () => {
		const fake = makeFakeMeta();
		mountRuntime(fake);
		armFailedPathDoubles();
		const view = render(<Settings />);
		// RED: unable to find the CTA — the failure path cannot even start.
		await user().press(screen.getByRole("button", { name: CHOOSE_CTA }));
		await act(async () => {});
		// The failure surface rendered: the frozen reason, the live button.
		expect(screen.queryByText(FAILURE_REASON)).not.toBeNull();
		// Relaunch over the SAME persisted reality: the failure wrote NOTHING — no
		// configured flag, no reference, no timestamp — so the relaunch is honest
		// State A (the real migrated-SQLite arm is 7.1-I01's lane).
		view.unmount();
		const remount = render(<Settings />);
		await act(async () => {});
		expect(screen.queryByText(STATUS_TITLE)).toBeNull();
		expect(screen.queryByText(SECTION_LABEL)).not.toBeNull();
		expect(fake.sets).toEqual([]);
		remount.unmount();
	});

	test("7.1-COMP-002 C02-4 [P0] State B after relaunch NEVER re-runs the round-trip probe — the persisted proof is State B's source (staleness is 7.2's signal; 7.3 SANCTIONED RE-PIN, explicit reason: the dead-folder deferral is CONSUMED — 7.3's landed change flow is how a dead folder surfaces, and it is the ONE inline panel with State B HELD + manual retry, never an automatic re-open; the assertions below stay byte-identical)", async () => {
		const fake = makeFakeMeta({
			[KEY_FOLDER_REFERENCE]: STORED_REFERENCE_JSON,
			[KEY_LAST_TIMESTAMP]: COMMITTED_TIMESTAMP,
			[KEY_AUTO_CONFIGURED]: "1",
		});
		mountRuntime(fake);
		const view = render(<Settings />);
		await act(async () => {});
		// State B composes from the persisted rows alone.
		expect(screen.queryByText(STATUS_TITLE)).not.toBeNull();
		// The proof machinery is never invoked on the relaunch path: no picker, no
		// round-trip probe, no queue.
		expect(mockCreateFolderPickerPort).not.toHaveBeenCalled();
		expect(mockRunRoundTripProof).not.toHaveBeenCalled();
		expect(mockGetSnapshotWriterRuntime).not.toHaveBeenCalled();
		// The relaunch (fresh mount) re-derives the SAME persisted State B — the
		// proof stays uninvoked there too.
		view.unmount();
		const remount = render(<Settings />);
		await act(async () => {});
		expect(screen.queryByText(STATUS_TITLE)).not.toBeNull();
		expect(mockRunRoundTripProof).not.toHaveBeenCalled();
		remount.unmount();
	});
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
const NEW_PICKED_REFERENCE = {
	platform: "android-saf",
	uri: "content://com.android.externalstorage.documents/tree/primary%3ANewBackups",
	displayName: "NewBackups",
} as const;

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
const PINNED_LOCK_SHA256 = "896e6f99c2e60d6f77b50692880f601dea51c8f6c89fcb0d5789f179f0d666cf";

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
