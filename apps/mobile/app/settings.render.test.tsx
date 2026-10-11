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

describe("settings: change-folder control matrix (7.3-COMP-001 ATDD RED scaffold)", () => {
	test("7.3-COMP-001 W31-1 [P0] the Change folder control exists ONLY in State B — State A keeps the primary as its ONLY control (the L42–43 reservation honored) — RED: the planned State B control does not render yet", async () => {
		// State A: the control must NOT exist there (the negative side of the
		// two-sided clause — trivially true at scaffold, carried as the clause).
		mountRuntime(makeFakeMeta());
		const stateA = render(<Settings />);
		await act(async () => {});
		expect(screen.queryByRole("button", { name: CHANGE_LABEL })).toBeNull();
		expect(screen.getAllByRole("button", { name: CHOOSE_CTA })).toHaveLength(1);
		stateA.unmount();
		runtimeAccess.setStoreRuntime(null);
		// State B: the planned control DOES exist there — RED (received none).
		mountRuntime(
			makeFakeMeta({
				[KEY_FOLDER_REFERENCE]: STORED_REFERENCE_JSON,
				[KEY_LAST_TIMESTAMP]: COMMITTED_TIMESTAMP,
				[KEY_AUTO_CONFIGURED]: "1",
			}),
		);
		const stateB = render(<Settings />);
		await act(async () => {});
		// RED: unable to find the "Change folder" button — the planned State B
		// control is the DEV leaf's surface (expected the control, received none).
		expect(screen.getByRole("button", { name: CHANGE_LABEL })).toBeTruthy();
		stateB.unmount();
	});

	test("7.3-COMP-001 W31-2 [P0] never-disabled census: the control is visible+live with NO accessibilityState disabled anywhere, the platform minimum touch target, visible label = accessible name, ONE merged accessible element — RED: the planned control does not render yet", async () => {
		mountRuntime(
			makeFakeMeta({
				[KEY_FOLDER_REFERENCE]: STORED_REFERENCE_JSON,
				[KEY_LAST_TIMESTAMP]: COMMITTED_TIMESTAMP,
				[KEY_AUTO_CONFIGURED]: "1",
			}),
		);
		const view = render(<Settings />);
		await act(async () => {});
		// RED: unable to find the planned control (expected the never-disabled
		// control, received none — the census binds at DEV).
		const control = screen.getByRole("button", { name: CHANGE_LABEL });
		// PLANNED CONTRACT (binds at DEV): no disabled state anywhere (FR-44
		// includes backup-failing states — the busy control is the guard, not a
		// disabled state); the platform minimum touch target (the render lane's
		// Platform.OS is ios — the same 44pt floor the page computes at module
		// scope from platformConstants.tapTarget); ONE merged accessible element
		// (the role+name match IS the single-element census — the host is the
		// only accessible element carrying the frozen label bytes).
		const state = control.props.accessibilityState as { disabled?: boolean } | undefined;
		expect(state?.disabled ?? false).toBe(false);
		const style = control.props.style as { minHeight?: number };
		expect(style.minHeight ?? 0).toBeGreaterThanOrEqual(platformConstants.tapTarget.minPt);
		expect(screen.getAllByRole("button", { name: CHANGE_LABEL })).toHaveLength(1);
		view.unmount();
	});

	test("7.3-COMP-001 W31-3 [P0] State E on the INVOKED Change folder control (the spinner REPLACES the label; the control stays visible+live; a repeat press is the re-entry-guard SILENT NO-OP — never a disabled state) — RED: the planned control does not render yet", async () => {
		mountRuntime(
			makeFakeMeta({
				[KEY_FOLDER_REFERENCE]: STORED_REFERENCE_JSON,
				[KEY_LAST_TIMESTAMP]: COMMITTED_TIMESTAMP,
				[KEY_AUTO_CONFIGURED]: "1",
			}),
		);
		const gate = deferredOutcome<FolderPickerOutcome>();
		armPickerSequence([gate.promise]);
		const view = render(<Settings />);
		await act(async () => {});
		// RED: unable to find the planned control — the change flow cannot even
		// start (expected the pressable control, received none; the State E edge
		// binds at DEV: the spinner REPLACES the label on the invoked control,
		// the accessible name persists, and the repeat press is the guard no-op).
		await user().press(screen.getByRole("button", { name: CHANGE_LABEL }));
		await act(async () => {});
		// PLANNED CONTRACT (binds at DEV):
		expect(screen.UNSAFE_queryAllByType(ActivityIndicator as never).length).toBeGreaterThan(0);
		// The W31-2 never-disabled census repeated at the BUSY State E instance
		// (the finding's named gap): the busy control is the re-entry guard — the
		// accessible name persists and NO accessibilityState.disabled ever rides it.
		const busyControl = screen.getByRole("button", { name: CHANGE_LABEL });
		const busyState = busyControl.props.accessibilityState as { disabled?: boolean } | undefined;
		expect(busyState?.disabled ?? false).toBe(false);
		await user().press(busyControl);
		await act(async () => {});
		gate.resolve({ granted: false });
		await act(async () => {});
		// Post-settle control liveness (the finding's named gap): after the
		// canceled-remain settle the quiet control is BACK — visible + live for
		// the next manual action; the silent remain never removes the control.
		expect(screen.getByRole("button", { name: CHANGE_LABEL })).toBeTruthy();
		view.unmount();
	});

	test("7.3-COMP-001 W31-4 [P0] ONE enqueue across rapid presses (the render edge of C2: the re-entry guard starts no second pipeline; THE process-level runtime consumption shape; never a per-press queue factory) — RED: the planned control does not render yet", async () => {
		mountRuntime(
			makeFakeMeta({
				[KEY_FOLDER_REFERENCE]: STORED_REFERENCE_JSON,
				[KEY_LAST_TIMESTAMP]: COMMITTED_TIMESTAMP,
				[KEY_AUTO_CONFIGURED]: "1",
			}),
		);
		armHappyPathDoubles();
		// M5/F047: the user-level press drains on its own event cascade, so the
		// first run would already be settled when the second awaited tap lands.
		// Hold the FIRST pipeline at the picker seam until both taps are in —
		// the same rapid-double-tap observable as the raw back-to-back dispatch.
		const heldPick = deferredOutcome<FolderPickerOutcome>();
		armPickerSequence([heldPick.promise]);
		const view = render(<Settings />);
		await act(async () => {});
		// RED: unable to find the planned control (expected the pressable control,
		// received none — the rapid-press edge binds at DEV: exactly ONE pipeline,
		// ONE picker invocation, ONE runtime consumption, ONE enqueue).
		await user().press(screen.getByRole("button", { name: CHANGE_LABEL }));
		await user().press(screen.getByRole("button", { name: CHANGE_LABEL }));
		heldPick.resolve({ granted: true, reference: PICKED_REFERENCE });
		await act(async () => {});
		await act(async () => {});
		// PLANNED CONTRACT (binds at DEV):
		expect(mockCreateFolderPickerPort).toHaveBeenCalledTimes(1);
		expect(mockGetSnapshotWriterRuntime).toHaveBeenCalledTimes(1);
		view.unmount();
	});

	test("7.3-COMP-001 W31-5 [P0] success commit → the NEW folder display name + the committed timestamp; ONE composed announcement from the recomposed frozen format (7.6 SANCTIONED RE-PIN, explicit reason: the utterance-half pin rode the pre-7.6 visible-cell composition — the 7.6 announcement fix obligation recomposes the SR utterance bytes page-locally in the frozen format while the VISIBLE cells stay byte-green, and the ONE-call trigger shape stays exactly as this arm binds) (cancel/failure announce nothing)", async () => {
		mountRuntime(
			makeFakeMeta({
				[KEY_FOLDER_REFERENCE]: STORED_REFERENCE_JSON,
				[KEY_LAST_TIMESTAMP]: COMMITTED_TIMESTAMP,
				[KEY_AUTO_CONFIGURED]: "1",
			}),
		);
		armPickerSequence([Promise.resolve({ granted: true, reference: NEW_PICKED_REFERENCE })]);
		mockVerifySnapshotTargetOwnership.mockResolvedValue({ status: "clear" });
		mockRunRoundTripProof.mockResolvedValue({ status: "proven" });
		mockGetSnapshotWriterRuntime.mockReturnValue({
			enqueue: jest.fn(
				async (): Promise<SnapshotWriteResult> => ({
					status: "committed",
					timestamp: CHANGE_COMMITTED_TIMESTAMP,
				}),
			),
		} as never);
		mockDecideSetupOutcome.mockImplementation(
			(_attempt: SetupAttempt): SetupDecision => ({
				arm: "configured",
				timestamp: CHANGE_COMMITTED_TIMESTAMP,
			}),
		);
		const announceSpy = jest
			.spyOn(AccessibilityInfo, "announceForAccessibility")
			.mockImplementation(() => undefined);
		try {
			const view = render(<Settings />);
			await act(async () => {});
			// RED: unable to find the planned control (expected the pressable control,
			// received none — the success-commit edge binds at DEV: the NEW display
			// name + the committed timestamp ride the status row; the ONE composed
			// announcement rides the existing frozen cells, never new copy).
			await user().press(screen.getByRole("button", { name: CHANGE_LABEL }));
			await act(async () => {});
			// PLANNED CONTRACT (binds at DEV):
			expect(screen.queryByText(`Folder: ${NEW_PICKED_REFERENCE.displayName}`)).not.toBeNull();
			// The OLD folder name is GONE (the finding's named gap): the commit
			// REPLACED the displayed configuration — never a stale old line beside
			// the new one.
			expect(screen.queryByText(`Folder: ${REFERENCE_DISPLAY_NAME}`)).toBeNull();
			// The committed-timestamp display pin (the 7.1 C01-3 sibling class): the
			// status row composes the COMMITTED truth the doubles resolved — the
			// distinct change-commit timestamp is what renders, never the held one.
			expect(screen.queryByText(/^Last backup: .+, 15:30$/)).not.toBeNull();
			// The ONE composed announcement rides the RECOMPOSED frozen format
			// (7.6 SANCTIONED RE-PIN, explicit reason: Story 7.6's announcement
			// fix obligation recomposes the SR utterance bytes page-locally —
			// the word-only title (the ✓ glyph stripped from the UTTERANCE only,
			// never from the visible cell) + the COLON-FREE relative line (the
			// prefix 'Last backup:' is gone from the utterance; the visible cells
			// keep their frozen bytes, re-pinned byte-green above) — the same
			// ONE-call trigger this arm binds; the post-fix byte shape is owned
			// by the W46-7 announcement-format arms, and ✓ never carries meaning
			// alone (the WORD carries it)).
			expect(announceSpy).toHaveBeenCalledTimes(1);
			const utterance = announceSpy.mock.calls[0]?.[0] ?? "";
			expect(utterance).toContain("Backed up");
			expect(utterance).not.toContain("✓");
			expect(utterance).not.toContain("Last backup:");
			expect(utterance).toMatch(/Last backup .+, 15:30/);
			expect(utterance).toContain(`Folder: ${NEW_PICKED_REFERENCE.displayName}`);
			view.unmount();
		} finally {
			announceSpy.mockRestore();
		}
	});

	test("7.3-COMP-001 W31-6 [P0] failure → the ONE inline panel with the frozen reason bytes + State B HELD (the old configuration stays configured and displayed; the control stays live for MANUAL retry; never a State-A clobber) — RED: the planned control does not render yet", async () => {
		mountRuntime(
			makeFakeMeta({
				[KEY_FOLDER_REFERENCE]: STORED_REFERENCE_JSON,
				[KEY_LAST_TIMESTAMP]: COMMITTED_TIMESTAMP,
				[KEY_AUTO_CONFIGURED]: "1",
			}),
		);
		armPickerSequence([Promise.resolve({ granted: true, reference: NEW_PICKED_REFERENCE })]);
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
		const announceSpy = jest
			.spyOn(AccessibilityInfo, "announceForAccessibility")
			.mockImplementation(() => undefined);
		try {
			const view = render(<Settings />);
			await act(async () => {});
			// RED: unable to find the planned control (expected the pressable control,
			// received none — the failure-held edge binds at DEV).
			await user().press(screen.getByRole("button", { name: CHANGE_LABEL }));
			await act(async () => {});
			// PLANNED CONTRACT (binds at DEV): the ONE inline panel with the frozen
			// reason bytes; the status row STAYS (State B held — the State-A fallback
			// commit is setup-only semantics and must never clobber a configured B).
			expect(screen.queryByText(FAILURE_REASON)).not.toBeNull();
			// State B HELD and DISPLAYED (the finding's named gap): the OLD committed
			// timestamp line AND the OLD folder line both remain rendered beside the
			// failure panel — never a State-A clobber, never a blanked status row.
			expect(screen.queryByText(STATUS_TITLE)).not.toBeNull();
			expect(screen.queryByText(/^Last backup: .+, 12:00$/)).not.toBeNull();
			expect(screen.queryByText(`Folder: ${REFERENCE_DISPLAY_NAME}`)).not.toBeNull();
			// Failure announces NOTHING (the finding's named gap — the C4 calm arm):
			// the failed-held commit rides ZERO announcements.
			expect(announceSpy).not.toHaveBeenCalled();
			// The W31-2 never-disabled census repeated at the failure arm (the
			// finding's named gap): the control stays live for MANUAL retry — never
			// an accessibilityState.disabled on the settled failing State B.
			const control = screen.getByRole("button", { name: CHANGE_LABEL });
			const state = control.props.accessibilityState as { disabled?: boolean } | undefined;
			expect(state?.disabled ?? false).toBe(false);
			view.unmount();
		} finally {
			announceSpy.mockRestore();
		}
	});

	test("7.3-COMP-001 W31-7 [P0] canceled picker → silent remain (no error, no message, no announcement, no state change; nothing enqueued; the current folder stays configured; UX-DR8) — RED: the planned control does not render yet", async () => {
		const fake = makeFakeMeta({
			[KEY_FOLDER_REFERENCE]: STORED_REFERENCE_JSON,
			[KEY_LAST_TIMESTAMP]: COMMITTED_TIMESTAMP,
			[KEY_AUTO_CONFIGURED]: "1",
		});
		mountRuntime(fake);
		armPickerSequence([Promise.resolve({ granted: false })]);
		const announceSpy = jest
			.spyOn(AccessibilityInfo, "announceForAccessibility")
			.mockImplementation(() => undefined);
		try {
			const view = render(<Settings />);
			await act(async () => {});
			// RED: unable to find the planned control (expected the pressable control,
			// received none — the silent-remain edge binds at DEV).
			await user().press(screen.getByRole("button", { name: CHANGE_LABEL }));
			await act(async () => {});
			// PLANNED CONTRACT (binds at DEV): zero error, zero message, zero
			// announcement, zero state change, zero enqueues (picker dismissal
			// BEFORE any enqueue), the current folder stays configured.
			expect(announceSpy).not.toHaveBeenCalled();
			expect(screen.queryByText(STATUS_TITLE)).not.toBeNull();
			expect(screen.queryByText(FAILURE_REASON)).toBeNull();
			expect(mockGetSnapshotWriterRuntime).not.toHaveBeenCalled();
			expect(fake.sets).toEqual([]);
			// Post-settle control liveness (the finding's named gap): the silent
			// remain keeps the quiet control live for the next manual action —
			// the canceled-remain settle never removes it.
			expect(screen.getByRole("button", { name: CHANGE_LABEL })).toBeTruthy();
			view.unmount();
		} finally {
			announceSpy.mockRestore();
		}
	});
});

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

describe("settings: export control matrix (7.4-COMP-001 ATDD RED scaffold)", () => {
	test("7.4-COMP-001 W41-1 [P0] the section-3 EXPORT / RESTORE label + the export control render in State A AND State B with IDENTICAL presence (the additive page-action secondary; the sheet handoff is the visible handoff feedback — NO loading state, export NEVER triggers State E) — RED: the planned section-3 surface does not render yet", async () => {
		// State A (no folder configured): the section-3 surface renders.
		mountRuntime(makeFakeMeta());
		const stateA = render(<Settings />);
		await act(async () => {});
		// The frozen section-3 label bytes (the DEV-bound frozen cells).
		expect(screen.queryByText(EXPORT_SECTION_LABEL)).not.toBeNull();
		// The "Export a copy now" control renders.
		expect(screen.getByRole("button", { name: EXPORT_CTA_LABEL })).toBeTruthy();
		// The export control triggers NO State E — no ActivityIndicator appears
		// anywhere from the export path (the sheet appearing IS the visible
		// handoff feedback).
		expect(screen.UNSAFE_queryAllByType(ActivityIndicator as never).length).toBe(0);
		stateA.unmount();
		runtimeAccess.setStoreRuntime(null);
		// State B (configured): IDENTICAL presence.
		mountRuntime(
			makeFakeMeta({
				[KEY_FOLDER_REFERENCE]: STORED_REFERENCE_JSON,
				[KEY_LAST_TIMESTAMP]: COMMITTED_TIMESTAMP,
				[KEY_AUTO_CONFIGURED]: "1",
			}),
		);
		const stateB = render(<Settings />);
		await act(async () => {});
		expect(screen.queryByText(EXPORT_SECTION_LABEL)).not.toBeNull();
		expect(screen.getByRole("button", { name: EXPORT_CTA_LABEL })).toBeTruthy();
		stateB.unmount();
	});

	test("7.4-COMP-001 W41-2 [P0] never-disabled census: the export control is visible+live with NO accessibilityState disabled in ANY arm (incl. backup-failing states — FR-46/AC2), the platform minimum touch target, ONE merged accessible element — RED: the planned control does not render yet", async () => {
		mountRuntime(makeFakeMeta());
		const view = render(<Settings />);
		await act(async () => {});
		// The never-disabled control with the platform minimum touch target
		// (7.4 DEV CORRECTION, recorded: the scaffold read props.style as a flat
		// object, but the CtaButton composes a style ARRAY — the flatten follows
		// the palate suite's flattenedStyleOf precedent; the assertion strength
		// is unchanged: minHeight >= the platform floor on the composed styles).
		const control = screen.getByRole("button", { name: EXPORT_CTA_LABEL });
		const state = control.props.accessibilityState as { disabled?: boolean } | undefined;
		expect(state?.disabled ?? false).toBe(false);
		const style = control.props.style;
		const flattened = (
			Array.isArray(style)
				? Object.assign({}, ...style.filter((entry) => entry !== null && typeof entry === "object"))
				: style
		) as {
			minHeight?: number;
		};
		expect(flattened.minHeight ?? 0).toBeGreaterThanOrEqual(platformConstants.tapTarget.minPt);
		expect(screen.getAllByRole("button", { name: EXPORT_CTA_LABEL })).toHaveLength(1);
		view.unmount();
	});

	test("7.4-COMP-001 W41-3 [P0] ONE sheet invocation per tap (the render edge of X1) — RED: the planned control does not render yet; the sheet-count half is the recorded DEV-binding carry (the manual-export.ts mock registers when the module lands)", async () => {
		mountRuntime(makeFakeMeta());
		const view = render(<Settings />);
		await act(async () => {});
		const exportDouble = armExporterDouble();
		// The composition + handoff: exactly ONE exportNow run and ONE sheet
		// invocation per tap (the recorded DEV-binding carry, now bound).
		await user().press(screen.getByRole("button", { name: EXPORT_CTA_LABEL }));
		await act(async () => {});
		expect(exportDouble.compositions()).toBe(1);
		expect(exportDouble.sheetCalls()).toBe(1);
		view.unmount();
	});

	test("7.4-COMP-001 W41-4 [P0] double-tap during composition → exactly ONE sheet invocation across rapid presses (X2; the re-entry guard starts no second run; the control stays visible + live, NEVER disabled) — RED: the planned control does not render yet; the sheet-count half is the recorded DEV-binding carry", async () => {
		mountRuntime(makeFakeMeta());
		const view = render(<Settings />);
		await act(async () => {});
		// M5/F047: hold the FIRST composition until both taps are in (the
		// user-level press drains on its own cascade; without the hold the first
		// run settles before the second awaited tap lands).
		let releaseFirstComposition!: () => void;
		const firstCompositionHeld = new Promise<void>((resolve) => {
			releaseFirstComposition = resolve;
		});
		const exportDouble = armExporterDouble(["show-transient"], false, firstCompositionHeld);
		// Two rapid presses: the page's re-entry guard starts no second run.
		await user().press(screen.getByRole("button", { name: EXPORT_CTA_LABEL }));
		await user().press(screen.getByRole("button", { name: EXPORT_CTA_LABEL }));
		releaseFirstComposition();
		await act(async () => {});
		// Exactly ONE composition and ONE sheet invocation across the rapid
		// presses; the control stays live (the W41-2 never-disabled census
		// repeats at the in-flight instance).
		expect(exportDouble.compositions()).toBe(1);
		expect(exportDouble.sheetCalls()).toBe(1);
		const control = screen.getByRole("button", { name: EXPORT_CTA_LABEL });
		const state = control.props.accessibilityState as { disabled?: boolean } | undefined;
		expect(state?.disabled ?? false).toBe(false);
		view.unmount();
	});

	test("7.4-COMP-001 W41-5 [P0] tap during setup/change State E → SILENT NO-OP: zero compositions, zero sheet calls (X3 — the transition table's primary proof; export never triggers State E itself) — RED: the planned control does not render yet", async () => {
		mountRuntime(
			makeFakeMeta({
				[KEY_FOLDER_REFERENCE]: STORED_REFERENCE_JSON,
				[KEY_LAST_TIMESTAMP]: COMMITTED_TIMESTAMP,
				[KEY_AUTO_CONFIGURED]: "1",
			}),
		);
		const gate = deferredOutcome<FolderPickerOutcome>();
		armPickerSequence([gate.promise]);
		const view = render(<Settings />);
		await act(async () => {});
		const exportDouble = armExporterDouble();
		try {
			// Enter State E on the EXISTING change-folder control (the landed 7.3
			// surface): the picker promise is held, the page is locked.
			await user().press(screen.getByRole("button", { name: CHANGE_LABEL }));
			await act(async () => {});
			// The export tap while the page is locked: zero compositions, zero
			// sheet calls (the recorded DEV-binding carry, now bound); export
			// never triggered State E.
			await user().press(screen.getByRole("button", { name: EXPORT_CTA_LABEL }));
			await act(async () => {});
			expect(exportDouble.compositions()).toBe(0);
			expect(exportDouble.sheetCalls()).toBe(0);
			view.unmount();
		} finally {
			gate.resolve({ granted: false });
		}
	});

	test("7.4-COMP-001 W41-6 [P0] the transient shows on sharedAction ONLY (X4): the visible transient row + ONE polite announcement composing the frozen transient cell; NO announcement on show-failure arms — RED: the planned control does not render yet", async () => {
		mountRuntime(makeFakeMeta());
		const announceSpy = jest
			.spyOn(AccessibilityInfo, "announceForAccessibility")
			.mockImplementation(() => undefined);
		try {
			const view = render(<Settings />);
			await act(async () => {});
			// The success run: the sheet-level shared resolution commits the
			// transient — the visible row + EXACTLY ONE polite announcement
			// composing the frozen transient cell (✓ never carries meaning alone
			// — the composed cell bytes ride the words).
			armExporterDouble(["show-transient"]);
			await user().press(screen.getByRole("button", { name: EXPORT_CTA_LABEL }));
			await act(async () => {});
			expect(screen.queryByText(EXPORT_SAVED_LABEL)).not.toBeNull();
			expect(announceSpy).toHaveBeenCalledTimes(1);
			expect(announceSpy.mock.calls[0]?.[0]).toContain(EXPORT_SAVED_LABEL);
			view.unmount();
		} finally {
			announceSpy.mockRestore();
		}
	});

	test("7.4-COMP-001 W41-7 [P0] every non-success outcome → ZERO error surface (dismissed/rejected/fail-closed/composition-failure arms render nothing; no ERR_* code ever rendered; X5's render edge) — RED: the planned control does not render yet", async () => {
		mountRuntime(makeFakeMeta());
		const announceSpy = jest
			.spyOn(AccessibilityInfo, "announceForAccessibility")
			.mockImplementation(() => undefined);
		try {
			const view = render(<Settings />);
			await act(async () => {});
			// The dismissed-sheet arm (the other non-success classes ride the same
			// page-level calm arm — the adapter's own ×6 matrix is the Node lane's
			// proof): ZERO error surface, no announcement.
			armExporterDouble(["stay-calm"]);
			await user().press(screen.getByRole("button", { name: EXPORT_CTA_LABEL }));
			await act(async () => {});
			// Zero error surface in every non-success arm — the failure reason
			// panel NEVER renders for the export path (ERR_BACKUP_FAILED's only
			// surface stays 7.1's setup arm) and nothing announces.
			expect(screen.queryByText(FAILURE_REASON)).toBeNull();
			expect(announceSpy).not.toHaveBeenCalled();
			view.unmount();
		} finally {
			announceSpy.mockRestore();
		}
	});

	test("7.4-COMP-001 W41-8 [P0] auto-revert after the DEV-pinned constant (X6): fake timers prove the pinned delay; the transient row disappears; NO announcement on revert; the transient is display furniture, not a prompt — RED: the planned control does not render yet", async () => {
		mountRuntime(makeFakeMeta());
		const announceSpy = jest
			.spyOn(AccessibilityInfo, "announceForAccessibility")
			.mockImplementation(() => undefined);
		try {
			const view = render(<Settings />);
			await act(async () => {});
			// 7.4 DEV CORRECTION (recorded): fake timers are armed BEFORE the
			// press — the scaffold armed them after the transient was already
			// visible, but a timer scheduled under REAL timers cannot be advanced
			// by jest.advanceTimersByTime; arming first proves the SAME pinned
			// delay (the assertion strength is unchanged).
			jest.useFakeTimers();
			try {
				armExporterDouble(["show-transient"]);
				await user().press(screen.getByRole("button", { name: EXPORT_CTA_LABEL }));
				await act(async () => {});
				// The transient is visible, then the pinned delay elapses and it
				// is GONE — automatically, with no user action and NO announcement
				// on revert.
				expect(screen.queryByText(EXPORT_SAVED_LABEL)).not.toBeNull();
				expect(announceSpy).toHaveBeenCalledTimes(1);
				act(() => {
					jest.advanceTimersByTime(EXPORT_REVERT_DELAY_MS);
				});
				expect(screen.queryByText(EXPORT_SAVED_LABEL)).toBeNull();
				expect(announceSpy).toHaveBeenCalledTimes(1);
			} finally {
				jest.useRealTimers();
			}
			view.unmount();
		} finally {
			announceSpy.mockRestore();
		}
	});

	test("7.4-COMP-001 W41-9 [P0] re-tap during the transient starts a FRESH export (X7: newest explicit action wins; the transient superseded/re-armed) — RED: the planned control does not render yet; the sheet-count half is the recorded DEV-binding carry", async () => {
		mountRuntime(makeFakeMeta());
		const view = render(<Settings />);
		await act(async () => {});
		const exportDouble = armExporterDouble(["show-transient", "show-transient"]);
		// First tap: success commit (the transient shows).
		await user().press(screen.getByRole("button", { name: EXPORT_CTA_LABEL }));
		await act(async () => {});
		expect(screen.queryByText(EXPORT_SAVED_LABEL)).not.toBeNull();
		// The re-tap during the transient: a FRESH composition + handoff (the
		// recorded DEV-binding carry, now bound); the transient is superseded/
		// re-armed by the fresh run's outcome.
		await user().press(screen.getByRole("button", { name: EXPORT_CTA_LABEL }));
		await act(async () => {});
		expect(exportDouble.compositions()).toBe(2);
		expect(exportDouble.sheetCalls()).toBe(2);
		expect(screen.queryByText(EXPORT_SAVED_LABEL)).not.toBeNull();
		view.unmount();
	});

	test("7.4-COMP-001 W41-10 [P0] unmount mid-run never surfaces anything late (X8's render edge: leaving the page never cancels an in-flight export; the epoch/cancelled suppression commits nothing on a superseded epoch) — RED: the planned control does not render yet", async () => {
		mountRuntime(makeFakeMeta());
		const announceSpy = jest
			.spyOn(AccessibilityInfo, "announceForAccessibility")
			.mockImplementation(() => undefined);
		try {
			const view = render(<Settings />);
			await act(async () => {});
			let release!: () => void;
			const gate = new Promise<void>((resolve) => {
				release = resolve;
			});
			const exportDouble = armExporterDouble(["show-transient"]);
			exportDouble.setGate(gate);
			// The tap starts a run that stays in flight across the unmount.
			await user().press(screen.getByRole("button", { name: EXPORT_CTA_LABEL }));
			view.unmount();
			// The late sheet resolution: the run continued fire-and-forget but
			// commits nothing visible and announces nothing.
			release();
			await act(async () => {});
			expect(exportDouble.compositions()).toBe(1);
			expect(announceSpy).not.toHaveBeenCalled();
		} finally {
			announceSpy.mockRestore();
		}
	});

	test("7.4-COMP-001 W41-11 [P1] the 7.4 sanctioned re-pin census (7.5 SANCTIONED RE-PIN, explicit reason: OBJ-5.1-09 the restore bytes are now the SANCTIONED section-3 RESTORE surface — the W45 arms own their every-state presence, so the set no longer names the restore byte either; 7.6 SANCTIONED RE-PIN, explicit reason: OBJ-5.1-11 the feedback byte is now the SANCTIONED section-4 mailto: text link — the W46 arms own its every-state presence, so the set no longer names the feedback byte either; the retained set censuses title-case 'About') — GREEN at scaffold (never a red receipt)", () => {
		// The re-pinned set: the export bytes LEFT the out-of-scope set with the
		// recorded 7.4 reason, the restore byte LEFT with the recorded 7.5
		// reason (the block comment above), and the feedback byte LEFT with the
		// recorded 7.6 reason (7.6 lands OBJ-5.1-11 — the W46 arms own the
		// section-4 surface; the retained set censuses title-case "About").
		expect(OUT_OF_SCOPE_LABELS).toEqual(["About"]);
		expect(OUT_OF_SCOPE_LABELS).not.toContain(EXPORT_CTA_LABEL);
		expect(OUT_OF_SCOPE_LABELS).not.toContain(EXPORT_SECTION_LABEL);
		expect(OUT_OF_SCOPE_LABELS).not.toContain("Restore from backup");
		// The planted probe proves the retained matcher live (the C01-7 class).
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
		// The restore byte's presence is owned by the W45 arms below (their RED
		// at scaffold is the missing control lookup) — this census no longer
		// asserts its absence.
	});
});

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

describe("settings: restore matrix (7.5-COMP-001 ATDD RED scaffold)", () => {
	test("7.5-COMP-001 W45-1 [P0] the Restore from backup control renders in EVERY state (A, B, State E, and the temporary C/D overlays) at the FIXED section-3 position — never hidden, never disabled (FR-47/AC1; the overlays replace sections 2–3 while the control stays present beneath)", async () => {
		// State A (no folder configured): the control renders.
		mountRuntime(makeFakeMeta());
		const stateA = render(<Settings />);
		await act(async () => {});
		expect(screen.getByRole("button", { name: RESTORE_CTA_LABEL })).toBeTruthy();
		stateA.unmount();
		runtimeAccess.setStoreRuntime(null);
		// State B (configured): IDENTICAL presence at the fixed position.
		mountRuntime(
			makeFakeMeta({
				[KEY_FOLDER_REFERENCE]: STORED_REFERENCE_JSON,
				[KEY_LAST_TIMESTAMP]: COMMITTED_TIMESTAMP,
				[KEY_AUTO_CONFIGURED]: "1",
			}),
		);
		const stateB = render(<Settings />);
		await act(async () => {});
		expect(screen.getByRole("button", { name: RESTORE_CTA_LABEL })).toBeTruthy();
		stateB.unmount();
		runtimeAccess.setStoreRuntime(null);
		// State E (a backup write in flight on the INVOKED section-2 control):
		// the restore control stays present at its fixed position beneath.
		mountRuntime(makeFakeMeta());
		const heldPicker = deferredOutcome<FolderPickerOutcome>();
		armPickerSequence([heldPicker.promise]);
		const stateE = render(<Settings />);
		await act(async () => {});
		await user().press(screen.getByRole("button", { name: CHOOSE_CTA }));
		await act(async () => {});
		expect(screen.UNSAFE_queryAllByType(ActivityIndicator as never).length).toBeGreaterThan(0);
		expect(screen.getByRole("button", { name: RESTORE_CTA_LABEL })).toBeTruthy();
		stateE.unmount();
		heldPicker.resolve({ granted: false });
		runtimeAccess.setStoreRuntime(null);
		// The temporary GATE overlay: the control stays present beneath.
		mountRuntime(makeFakeMeta());
		armRestoreFlowDouble([
			{ outcome: "gate", currentCount: 3, fileCount: 2, backupDate: GATE_DATE },
		]);
		const gateState = render(<Settings />);
		await act(async () => {});
		await user().press(screen.getByRole("button", { name: RESTORE_CTA_LABEL }));
		await act(async () => {});
		expect(screen.queryByText(RESTORE_GATE_TITLE)).not.toBeNull();
		expect(screen.getAllByRole("button", { name: RESTORE_CTA_LABEL })).toHaveLength(1);
		gateState.unmount();
		runtimeAccess.setStoreRuntime(null);
		// The temporary State C success overlay: the control stays present.
		mountRuntime(makeFakeMeta());
		armRestoreFlowDouble(
			[{ outcome: "gate", currentCount: 3, fileCount: 2, backupDate: GATE_DATE }],
			[{ outcome: "succeeded", restoredCount: 2 }],
		);
		const successState = render(<Settings />);
		await act(async () => {});
		await user().press(screen.getByRole("button", { name: RESTORE_CTA_LABEL }));
		await act(async () => {});
		await user().press(screen.getByRole("button", { name: RESTORE_GATE_CONFIRM }));
		await act(async () => {});
		expect(screen.queryByText(RESTORE_SUCCESS_TITLE)).not.toBeNull();
		expect(screen.getAllByRole("button", { name: RESTORE_CTA_LABEL })).toHaveLength(1);
		successState.unmount();
		runtimeAccess.setStoreRuntime(null);
		// The temporary State D invalid overlay: the control stays present.
		mountRuntime(makeFakeMeta());
		armRestoreFlowDouble([{ outcome: "invalid", reasonKey: "settingsRestoreFailureReason" }]);
		const invalidState = render(<Settings />);
		await act(async () => {});
		await user().press(screen.getByRole("button", { name: RESTORE_CTA_LABEL }));
		await act(async () => {});
		expect(screen.queryByText(RESTORE_FAILURE_TITLE)).not.toBeNull();
		expect(screen.getAllByRole("button", { name: RESTORE_CTA_LABEL })).toHaveLength(1);
		invalidState.unmount();
	});

	test("7.5-COMP-001 W45-2 [P0] never-disabled census + the single-operation window: the control is visible+live with NO accessibilityState disabled in ANY arm, the platform minimum touch target, ONE merged accessible element; during a restore write the OTHER write actions are INERT while an entry-point tap QUEUES BEHIND with a spinner on the tapped control (the R13 arms; never degraded to disabled controls)", async () => {
		mountRuntime(makeFakeMeta());
		const view = render(<Settings />);
		await act(async () => {});
		const control = screen.getByRole("button", { name: RESTORE_CTA_LABEL });
		const state = control.props.accessibilityState as { disabled?: boolean } | undefined;
		expect(state?.disabled ?? false).toBe(false);
		const style = control.props.style;
		const flattened = (
			Array.isArray(style)
				? Object.assign({}, ...style.filter((entry) => entry !== null && typeof entry === "object"))
				: style
		) as {
			minHeight?: number;
		};
		expect(flattened.minHeight ?? 0).toBeGreaterThanOrEqual(platformConstants.tapTarget.minPt);
		expect(screen.getAllByRole("button", { name: RESTORE_CTA_LABEL })).toHaveLength(1);
		view.unmount();
		// The R13 window: a restore write in flight (the confirm held). The OTHER
		// write actions are INERT (the export composition never starts); the
		// spinner is on the invoked restore control only.
		// 7.5 remediation wave 1 (the restore-tap queue-behind remediation): a
		// repeat Restore tap during the window now QUEUES BEHIND the in-flight
		// restore (the founder-ruled entry-point semantics — the R1 "silent
		// no-op" pin is amended): the pick seam is invoked exactly once more
		// AFTER the settle, with the spinner on the tapped control throughout.
		mountRuntime(makeFakeMeta());
		const exportDouble = armExporterDouble();
		let release!: () => void;
		const confirmHold = new Promise<void>((resolve) => {
			release = resolve;
		});
		const restore = armRestoreFlowDouble(
			[
				{ outcome: "gate", currentCount: 3, fileCount: 2, backupDate: GATE_DATE },
				// The queued tap's own pick: lands canceled (the silent arm) —
				// the queued re-entry starts a fresh pick once the window settles.
				{ outcome: "canceled" },
			],
			[{ outcome: "succeeded", restoredCount: 2 }],
		);
		restore.setConfirmGate(confirmHold);
		const runView = render(<Settings />);
		await act(async () => {});
		await user().press(screen.getByRole("button", { name: RESTORE_CTA_LABEL }));
		await act(async () => {});
		await user().press(screen.getByRole("button", { name: RESTORE_GATE_CONFIRM }));
		await act(async () => {});
		// The invoked control shows the spinner; a repeat press QUEUES BEHIND
		// (spinner-on-tapped throughout; the pick seam is NOT invoked yet).
		expect(screen.UNSAFE_queryAllByType(ActivityIndicator as never).length).toBe(1);
		await user().press(screen.getByRole("button", { name: RESTORE_CTA_LABEL }));
		await act(async () => {});
		expect(restore.confirms()).toBe(1);
		expect(restore.picks()).toBe(1);
		// The OTHER write action is inert during the window (single-operation).
		await user().press(screen.getByRole("button", { name: EXPORT_CTA_LABEL }));
		await act(async () => {});
		expect(exportDouble.compositions()).toBe(0);
		expect(exportDouble.sheetCalls()).toBe(0);
		// The export control itself never degrades to a disabled state.
		const exportControl = screen.getByRole("button", { name: EXPORT_CTA_LABEL });
		const exportState = exportControl.props.accessibilityState as
			| { disabled?: boolean }
			| undefined;
		expect(exportState?.disabled ?? false).toBe(false);
		// The settle: the queued Restore tap starts NOW — the pick seam is
		// invoked EXACTLY once more after the settle, and the confirm ran
		// exactly once.
		release();
		await act(async () => {});
		expect(restore.picks()).toBe(2);
		expect(restore.confirms()).toBe(1);
		// The queued pick landed canceled (the silent arm): the sections render
		// and no spinner remains.
		expect(screen.UNSAFE_queryAllByType(ActivityIndicator as never).length).toBe(0);
		runView.unmount();
		// The entry-point queue-behind arm (the founder-ruled PRD L612
		// semantics, the R13 row): a Change folder tap while a restore write is
		// in flight QUEUES BEHIND it with a spinner on the tapped control — the
		// change flow starts only after the restore settles (never disabled).
		// 7.5 remediation wave 1 (the queue-behind deferral strengthening): the
		// change-flow/picker double's invocation count stays 0 during the held
		// window, and the change flow's picker seam is invoked EXACTLY once,
		// only AFTER the settle (the ordering across the doubles' event
		// streams — never the spinner symptom alone).
		mountRuntime(
			makeFakeMeta({
				[KEY_FOLDER_REFERENCE]: STORED_REFERENCE_JSON,
				[KEY_LAST_TIMESTAMP]: COMMITTED_TIMESTAMP,
				[KEY_AUTO_CONFIGURED]: "1",
			}),
		);
		// The change pipeline's picker seam (armed so the post-settle start is
		// deterministic: a canceled pick lands the silent remain arm).
		armPickerSequence([Promise.resolve({ granted: false })]);
		const restore2 = armRestoreFlowDouble(
			[{ outcome: "gate", currentCount: 3, fileCount: 2, backupDate: GATE_DATE }],
			[{ outcome: "succeeded", restoredCount: 2 }],
		);
		let releaseQueue!: () => void;
		const queueHold = new Promise<void>((resolve) => {
			releaseQueue = resolve;
		});
		restore2.setConfirmGate(queueHold);
		const queueView = render(<Settings />);
		await act(async () => {});
		await user().press(screen.getByRole("button", { name: RESTORE_CTA_LABEL }));
		await act(async () => {});
		await user().press(screen.getByRole("button", { name: RESTORE_GATE_CONFIRM }));
		await act(async () => {});
		// The entry-point tap during the window: queued behind (spinner on the
		// tapped control), never disabled.
		await user().press(screen.getByRole("button", { name: CHANGE_LABEL }));
		await act(async () => {});
		expect(screen.UNSAFE_queryAllByType(ActivityIndicator as never).length).toBe(2);
		const changeControl = screen.getByRole("button", { name: CHANGE_LABEL });
		const changeState = changeControl.props.accessibilityState as
			| { disabled?: boolean }
			| undefined;
		expect(changeState?.disabled ?? false).toBe(false);
		// The change flow NEVER started during the held window: the picker seam
		// was invoked zero times while the restore write is in flight.
		expect(mockCreateFolderPickerPort.mock.calls.length).toBe(0);
		// The settle: the queued change flow starts NOW — its picker seam is
		// invoked exactly once, strictly after the restore settled.
		releaseQueue();
		await act(async () => {});
		expect(mockCreateFolderPickerPort.mock.calls.length).toBe(1);
		queueView.unmount();
	});

	test("7.5-COMP-001 W45-3 [P0] three-path identical behavior: the ⚙ header door, the 5.5 milestone suggestion CTA, and the catalog empty-state restore link are the EXISTING no-param /settings surfaces, and the SAME control state renders from every landing; the no-params census pins zero new route params/serializer/path-derived state", async () => {
		// The render lane mounts the REAL /settings route directly (the ⚙ door's
		// landing); the other two paths are the EXISTING no-param surfaces whose
		// push shape is pinned statically (the S3-settings-door L1 arm class).
		mountRuntime(makeFakeMeta());
		const view = render(<Settings />);
		await act(async () => {});
		expect(screen.getByRole("button", { name: RESTORE_CTA_LABEL })).toBeTruthy();
		const firstPresence = screen.getAllByRole("button", { name: RESTORE_CTA_LABEL }).length;
		view.unmount();
		// The SAME control state from every landing: a fresh mount (any entry
		// path lands this same route with NO params) renders the identical
		// control state.
		const view2 = render(<Settings />);
		await act(async () => {});
		expect(screen.getAllByRole("button", { name: RESTORE_CTA_LABEL }).length).toBe(firstPresence);
		view2.unmount();
		// The no-params census (compile-time): the page gains NO route-param
		// reads, NO serializer, NO path-derived state — the three entry paths
		// invoke identical behavior structurally (the EXISTING /settings push
		// sites are pinned by the S3-settings-door static arm).
		const source = require("node:fs").readFileSync(
			require("node:path").join(__dirname, "settings.tsx"),
			"utf8",
		) as string;
		expect(source.includes("useLocalSearchParams")).toBe(false);
		expect(source.includes("useGlobalSearchParams")).toBe(false);
	});

	test("7.5-COMP-001 W45-4 [P0] ONE OS document-picker invocation per tap at the single DEFERRED dynamic-import binding (the R1 seam; a canceled picker double feeds W45-5)", async () => {
		mountRuntime(makeFakeMeta());
		const view = render(<Settings />);
		await act(async () => {});
		// The picker seam: exactly ONE invocation per tap (the flow's
		// pickAndValidate IS the picker step — the single deferred binding is
		// census-pinned by ST45-3; the render lane rides the armed mock).
		const restore = armRestoreFlowDouble(["hold"]);
		await user().press(screen.getByRole("button", { name: RESTORE_CTA_LABEL }));
		await act(async () => {});
		expect(restore.picks()).toBe(1);
		// A repeat tap while the picker/validation phase is in flight: no second
		// picker DURING the window (R1 amended by the 7.5 remediation wave 1 —
		// the tap QUEUES BEHIND the in-flight restore with the spinner on the
		// tapped control; the queued tap's own pick starts only after the
		// settle, pinned by W45-2's queue-behind segment).
		await user().press(screen.getByRole("button", { name: RESTORE_CTA_LABEL }));
		await act(async () => {});
		expect(restore.picks()).toBe(1);
		view.unmount();
	});

	test("7.5-COMP-001 W45-5 [P0] a CANCELED picker is a silent no-op: zero file reads, zero store consults, zero writes, zero surface, zero announcement — the cancel lands BEFORE any file read or store consult (the R2 arm; UX-DR8/E7-R06); 7.5 remediation wave 1: a REJECTED pick seam lands the SAME silent face (the failed-picker funnel — the production mapping proven end-to-end over the REAL flow adapter)", async () => {
		const fake = makeFakeMeta();
		mountRuntime(fake);
		const announceSpy = jest
			.spyOn(AccessibilityInfo, "announceForAccessibility")
			.mockImplementation(() => undefined);
		try {
			const restore = armRestoreFlowDouble([{ outcome: "canceled" }]);
			const view = render(<Settings />);
			await act(async () => {});
			await user().press(screen.getByRole("button", { name: RESTORE_CTA_LABEL }));
			await act(async () => {});
			// Silent no-op: zero surface (no gate, no panel, no toast)…
			expect(screen.queryByText(RESTORE_GATE_TITLE)).toBeNull();
			expect(screen.queryByText(RESTORE_FAILURE_TITLE)).toBeNull();
			// …zero announcement…
			expect(announceSpy).not.toHaveBeenCalled();
			// …zero writes (the confirm never ran; the meta seam recorded no
			// writes)…
			expect(restore.confirms()).toBe(0);
			expect(fake.sets).toEqual([]);
			// …and the underlying State A is intact.
			expect(screen.queryByText(SECTION_LABEL)).not.toBeNull();
			view.unmount();
			runtimeAccess.setStoreRuntime(null);
			// 7.5 remediation wave 1 — the rejected-pick face: the REAL flow
			// adapter (jest.requireActual — the render lane's mock is bypassed at
			// the factory seam) consumes a REJECTING pickFile double; the
			// production mapping lands the canceled family, so the PAGE face is
			// the same silence: zero surface, zero announcement, zero writes.
			const realFlow = jest.requireActual<typeof import("../src/services/backup/restore-flow.ts")>(
				"../src/services/backup/restore-flow.ts",
			);
			let pickCalls = 0;
			mockCreateRestoreFlow.mockImplementation((options) => {
				return realFlow.createRestoreFlow({
					...options,
					pickFile: async () => {
						pickCalls += 1;
						throw new Error("7.5 render harness: the pick seam rejected (simulated)");
					},
				});
			});
			const rejectedFake = makeFakeMeta();
			mountRuntime(rejectedFake);
			const rejectedView = render(<Settings />);
			await act(async () => {});
			await user().press(screen.getByRole("button", { name: RESTORE_CTA_LABEL }));
			await act(async () => {});
			expect(pickCalls).toBe(1);
			// Zero surface: no gate, no invalid panel, no toast.
			expect(screen.queryByText(RESTORE_GATE_TITLE)).toBeNull();
			expect(screen.queryByText(RESTORE_FAILURE_TITLE)).toBeNull();
			expect(screen.queryByText(RESTORE_FAILURE_REASON)).toBeNull();
			// Zero announcement.
			expect(announceSpy).not.toHaveBeenCalled();
			// Zero writes; the underlying State A is intact.
			expect(rejectedFake.sets).toEqual([]);
			expect(screen.queryByText(SECTION_LABEL)).not.toBeNull();
			rejectedView.unmount();
		} finally {
			announceSpy.mockRestore();
		}
	});

	test("7.5-COMP-001 W45-6 [P0] a VALID file renders the frozen confirmation gate with the {m}/{n}/{date} count delta composed from the committed count, the file count, and exportedAt; an empty backup ({n}=0) is VALID and reaches the same gate; NOTHING writes on render (the gate is the ONLY write-authorization point)", async () => {
		const fake = makeFakeMeta();
		mountRuntime(fake);
		const restore = armRestoreFlowDouble([
			{ outcome: "gate", currentCount: 3, fileCount: 2, backupDate: GATE_DATE },
		]);
		const view = render(<Settings />);
		await act(async () => {});
		await user().press(screen.getByRole("button", { name: RESTORE_CTA_LABEL }));
		await act(async () => {});
		// The frozen gate copy: the title verbatim and the {m}/{n}/{date} body
		// COMPOSED from the committed count (3), the file count (2), and the
		// snapshot's exportedAt.
		expect(screen.queryByText(RESTORE_GATE_TITLE)).not.toBeNull();
		expect(screen.queryByText(composeGateBody(3, 2, GATE_DATE))).not.toBeNull();
		expect(screen.getByRole("button", { name: RESTORE_GATE_CONFIRM })).toBeTruthy();
		expect(screen.getByRole("button", { name: RESTORE_GATE_CANCEL })).toBeTruthy();
		// NOTHING writes on render or on the gate: the confirm never ran and the
		// meta seam recorded no writes (the gate is the ONLY write-authorization
		// point).
		expect(restore.confirms()).toBe(0);
		expect(fake.sets).toEqual([]);
		view.unmount();
		runtimeAccess.setStoreRuntime(null);
		// The {n}=0 empty backup: VALID, the same gate, the composed consequence.
		mountRuntime(makeFakeMeta());
		armRestoreFlowDouble([
			{ outcome: "gate", currentCount: 3, fileCount: 0, backupDate: GATE_DATE },
		]);
		const emptyView = render(<Settings />);
		await act(async () => {});
		await user().press(screen.getByRole("button", { name: RESTORE_CTA_LABEL }));
		await act(async () => {});
		expect(screen.queryByText(composeGateBody(3, 0, GATE_DATE))).not.toBeNull();
		emptyView.unmount();
	});

	test("7.5-COMP-001 W45-7 [P0] [Cancel] (or a dismissed gate) changes NOTHING and says NOTHING: zero writes, zero announcement, the underlying A/B state unchanged (the R5 arm; UX-DR8)", async () => {
		const fake = makeFakeMeta();
		mountRuntime(fake);
		const announceSpy = jest
			.spyOn(AccessibilityInfo, "announceForAccessibility")
			.mockImplementation(() => undefined);
		try {
			const restore = armRestoreFlowDouble([
				{ outcome: "gate", currentCount: 3, fileCount: 2, backupDate: GATE_DATE },
			]);
			const view = render(<Settings />);
			await act(async () => {});
			await user().press(screen.getByRole("button", { name: RESTORE_CTA_LABEL }));
			await act(async () => {});
			await user().press(screen.getByRole("button", { name: RESTORE_GATE_CANCEL }));
			await act(async () => {});
			expect(announceSpy).not.toHaveBeenCalled();
			expect(screen.queryByText(RESTORE_GATE_TITLE)).toBeNull();
			// Zero writes: the confirm never ran; the meta seam recorded nothing.
			expect(restore.confirms()).toBe(0);
			expect(fake.sets).toEqual([]);
			// The underlying State A is unchanged.
			expect(screen.queryByText(SECTION_LABEL)).not.toBeNull();
			view.unmount();
		} finally {
			announceSpy.mockRestore();
		}
	});

	test("7.5-COMP-001 W45-8 [P0] [Restore] takes the spinner ON THE INVOKED CONTROL (the label replaced, the accessible name persists) through drain/replace to the success overlay; the OTHER write actions stay inert (the R6/R13 render edge)", async () => {
		mountRuntime(makeFakeMeta());
		let release!: () => void;
		const confirmHold = new Promise<void>((resolve) => {
			release = resolve;
		});
		const restore = armRestoreFlowDouble(
			[{ outcome: "gate", currentCount: 3, fileCount: 2, backupDate: GATE_DATE }],
			[{ outcome: "succeeded", restoredCount: 2 }],
		);
		restore.setConfirmGate(confirmHold);
		const view = render(<Settings />);
		await act(async () => {});
		await user().press(screen.getByRole("button", { name: RESTORE_CTA_LABEL }));
		await act(async () => {});
		await user().press(screen.getByRole("button", { name: RESTORE_GATE_CONFIRM }));
		await act(async () => {});
		// The spinner REPLACES the label on the invoked control while the
		// accessible name persists.
		expect(screen.UNSAFE_queryAllByType(ActivityIndicator as never).length).toBe(1);
		expect(screen.queryByText(RESTORE_CTA_LABEL)).toBeNull();
		expect(screen.getByRole("button", { name: RESTORE_CTA_LABEL })).toBeTruthy();
		// Settling: the success overlay (the composed DB-count proof).
		release();
		await act(async () => {});
		expect(screen.queryByText(RESTORE_SUCCESS_TITLE)).not.toBeNull();
		view.unmount();
	});

	test("7.5-COMP-001 W45-9 [P0] State C renders the success overlay with the post-restore DATABASE-count proof composition ({n} entries restored — never a file echo) + Backup from {date} + [View my catalog] pushing EXACTLY /(tabs)/catalog with NO params (the R10/R14 arms)", async () => {
		mountRuntime(makeFakeMeta());
		armRestoreFlowDouble(
			[{ outcome: "gate", currentCount: 3, fileCount: 2, backupDate: GATE_DATE }],
			[{ outcome: "succeeded", restoredCount: 6 }],
		);
		const view = render(<Settings />);
		await act(async () => {});
		await user().press(screen.getByRole("button", { name: RESTORE_CTA_LABEL }));
		await act(async () => {});
		await user().press(screen.getByRole("button", { name: RESTORE_GATE_CONFIRM }));
		await act(async () => {});
		// The proof is the post-restore DATABASE count (6), NEVER the file's
		// entryCount echo (2) — the composed frozen cell bytes.
		expect(screen.queryByText(RESTORE_SUCCESS_TITLE)).not.toBeNull();
		expect(screen.queryByText(composeProof(6))).not.toBeNull();
		expect(screen.queryByText(composeBackupDate(GATE_DATE))).not.toBeNull();
		expect(screen.queryByText(composeProof(2))).toBeNull();
		// [View my catalog] pushes EXACTLY /(tabs)/catalog with NO params (R14).
		await user().press(screen.getByRole("button", { name: RESTORE_VIEW_CATALOG }));
		await act(async () => {});
		expect(__control.calls).toEqual([{ method: "push", args: ["/(tabs)/catalog"] }]);
		view.unmount();
	});

	test("7.5-COMP-001 W45-10 [P0] State D is EXACTLY ONE invalid panel: the frozen Couldn't restore title + the plain reason (the version-mismatch arm carries the founder-ruled version reason) + the SEEDED errorRestoreInvalidSentence bytes consumed verbatim + [Try another file] re-opening the picker; ERR_RESTORE_INVALID is NEVER rendered (NFR-9 one-code-per-surface); zero store writes", async () => {
		// Arm 1 — the generic reason.
		const fake = makeFakeMeta();
		mountRuntime(fake);
		const restore = armRestoreFlowDouble([
			{ outcome: "invalid", reasonKey: "settingsRestoreFailureReason" },
		]);
		const view = render(<Settings />);
		await act(async () => {});
		await user().press(screen.getByRole("button", { name: RESTORE_CTA_LABEL }));
		await act(async () => {});
		expect(screen.queryByText(RESTORE_FAILURE_TITLE)).not.toBeNull();
		expect(screen.queryByText(RESTORE_FAILURE_REASON)).not.toBeNull();
		expect(screen.queryByText(RESTORE_SENTENCE)).not.toBeNull();
		expect(screen.getByRole("button", { name: RESTORE_TRY_ANOTHER })).toBeTruthy();
		// The code itself is never rendered (NFR-9); zero store writes.
		expect(screen.queryByText(/ERR_RESTORE_INVALID/)).toBeNull();
		expect(fake.sets).toEqual([]);
		// [Try another file] re-opens the picker (the R12 re-entry loop).
		await user().press(screen.getByRole("button", { name: RESTORE_TRY_ANOTHER }));
		await act(async () => {});
		expect(restore.picks()).toBe(2);
		view.unmount();
		runtimeAccess.setStoreRuntime(null);
		// Arm 2 — the version-mismatch arm carries the founder-ruled reason.
		mountRuntime(makeFakeMeta());
		armRestoreFlowDouble([
			{ outcome: "invalid", reasonKey: "settingsRestoreFailureVersionReason" },
		]);
		const versionView = render(<Settings />);
		await act(async () => {});
		await user().press(screen.getByRole("button", { name: RESTORE_CTA_LABEL }));
		await act(async () => {});
		expect(screen.queryByText(RESTORE_FAILURE_VERSION_REASON)).not.toBeNull();
		expect(screen.queryByText(RESTORE_FAILURE_REASON)).toBeNull();
		expect(screen.queryByText(RESTORE_SENTENCE)).not.toBeNull();
		versionView.unmount();
	});

	test("7.5-COMP-001 W45-11 [P0] ONE polite live-region announcement per outcome composed from the frozen overlay cells (success/invalid) and NO announcement on render, on the canceled arms, or on revert", async () => {
		mountRuntime(makeFakeMeta());
		const announceSpy = jest
			.spyOn(AccessibilityInfo, "announceForAccessibility")
			.mockImplementation(() => undefined);
		jest.useFakeTimers();
		try {
			armRestoreFlowDouble(
				[
					{ outcome: "canceled" },
					{ outcome: "gate", currentCount: 3, fileCount: 2, backupDate: GATE_DATE },
					{ outcome: "gate", currentCount: 3, fileCount: 2, backupDate: GATE_DATE },
					{ outcome: "invalid", reasonKey: "settingsRestoreFailureVersionReason" },
				],
				[{ outcome: "succeeded", restoredCount: 6 }],
			);
			const view = render(<Settings />);
			await act(async () => {});
			// No announcement on render (the green half, byte-green now).
			expect(announceSpy).not.toHaveBeenCalled();
			// The canceled picker: silent.
			await user().press(screen.getByRole("button", { name: RESTORE_CTA_LABEL }));
			await act(async () => {});
			expect(announceSpy).not.toHaveBeenCalled();
			// The gate: render + Cancel are silent.
			await user().press(screen.getByRole("button", { name: RESTORE_CTA_LABEL }));
			await act(async () => {});
			await user().press(screen.getByRole("button", { name: RESTORE_GATE_CANCEL }));
			await act(async () => {});
			expect(announceSpy).not.toHaveBeenCalled();
			// The success outcome: EXACTLY ONE announcement composing the frozen
			// overlay cells (the DB-count proof, never a file echo).
			await user().press(screen.getByRole("button", { name: RESTORE_CTA_LABEL }));
			await act(async () => {});
			await user().press(screen.getByRole("button", { name: RESTORE_GATE_CONFIRM }));
			await act(async () => {});
			expect(announceSpy).toHaveBeenCalledTimes(1);
			const successUtterance = announceSpy.mock.calls[0]?.[0] ?? "";
			expect(successUtterance).toContain(RESTORE_SUCCESS_TITLE);
			expect(successUtterance).toContain(composeProof(6));
			expect(successUtterance).toContain(composeBackupDate(GATE_DATE));
			// The invalid outcome: EXACTLY ONE MORE announcement composing the
			// frozen panel cells (the founder-ruled version reason + the sentence).
			// The page announcement SERIALIZER queues it behind the just-spoken
			// success utterance (the paired-announcement truncation remediation) —
			// the queued flush rides the inter-utterance gap timer (fake timers
			// armed before the presses; the W41-8 arming-order precedent).
			await user().press(screen.getByRole("button", { name: RESTORE_CTA_LABEL }));
			await act(async () => {});
			act(() => {
				jest.advanceTimersByTime(120000);
			});
			expect(announceSpy).toHaveBeenCalledTimes(2);
			const invalidUtterance = announceSpy.mock.calls[1]?.[0] ?? "";
			expect(invalidUtterance).toContain(RESTORE_FAILURE_TITLE);
			expect(invalidUtterance).toContain(RESTORE_FAILURE_VERSION_REASON);
			expect(invalidUtterance).toContain(RESTORE_SENTENCE);
			view.unmount();
		} finally {
			jest.useRealTimers();
			announceSpy.mockRestore();
		}
	});

	test("7.5-COMP-001 W45-12 [P0] unmount mid-run never surfaces anything late: leaving the page never cancels an in-flight restore; the epoch/cancelled suppression commits nothing on a superseded epoch (the R6 cancellation bound) — 7.5 remediation wave 1: the held confirm is RELEASED after the unmount (a controllable gate) and the late settle proves zero announcements, zero meta writes, no crash, and the underlying A/B unchanged on re-mount (a cancel-on-unmount implementation fails this arm)", async () => {
		const fake = makeFakeMeta({
			[KEY_FOLDER_REFERENCE]: STORED_REFERENCE_JSON,
			[KEY_LAST_TIMESTAMP]: COMMITTED_TIMESTAMP,
			[KEY_AUTO_CONFIGURED]: "1",
		});
		mountRuntime(fake);
		const announceSpy = jest
			.spyOn(AccessibilityInfo, "announceForAccessibility")
			.mockImplementation(() => undefined);
		try {
			const restore = armRestoreFlowDouble(
				[{ outcome: "gate", currentCount: 3, fileCount: 2, backupDate: GATE_DATE }],
				[{ outcome: "succeeded", restoredCount: 2 }],
			);
			// The controllable confirm gate: the run is HELD while the page
			// unmounts, then RELEASED — the late settle rides the superseded
			// epoch (never a cancel-on-unmount: the run completes normally).
			const hold = deferredOutcome<void>();
			restore.setConfirmGate(hold.promise);
			const view = render(<Settings />);
			await act(async () => {});
			// Start the restore, unmount mid-run.
			await user().press(screen.getByRole("button", { name: RESTORE_CTA_LABEL }));
			await act(async () => {});
			await user().press(screen.getByRole("button", { name: RESTORE_GATE_CONFIRM }));
			await act(async () => {});
			expect(restore.confirms()).toBe(1);
			view.unmount();
			// Release the held confirm AFTER the unmount: the run settles
			// normally (leaving never cancels it) and the late commit changes
			// nothing visible.
			hold.resolve();
			await act(async () => {});
			await act(async () => {});
			// Nothing surfaces late: no announcement, no meta write, no crash
			// (the flow + THE writer run past the unmount; the epoch bump
			// supersedes every late commit).
			expect(announceSpy).not.toHaveBeenCalled();
			expect(fake.sets).toEqual([]);
			// The underlying A/B is unchanged: a fresh mount over the SAME meta
			// re-derives the persisted truth — State B intact, no restore panel,
			// no announcement on the return.
			const remount = render(<Settings />);
			await act(async () => {});
			expect(screen.queryByText(STATUS_TITLE)).not.toBeNull();
			expect(screen.queryByText(RESTORE_SUCCESS_TITLE)).toBeNull();
			expect(screen.queryByText(RESTORE_FAILURE_TITLE)).toBeNull();
			remount.unmount();
		} finally {
			announceSpy.mockRestore();
		}
	});

	test("7.5-COMP-001 W45-13 [P1] the 7.5/7.6 sanctioned re-pin census: the out-of-scope set no longer names the restore bytes (the W45 arms own their every-state presence) and, after the 7.6 SANCTIONED RE-PIN, no longer names the feedback byte (7.6 lands OBJ-5.1-11 — the W46 arms own the section-4 surface) while title-case 'About' stays censused-absent — GREEN at scaffold for the 7.5 half (never a red receipt)", () => {
		// The frozen-copy literals are DISTINCT single additions (compile-time
		// non-vacuity over the planned cell set; the DEV leaf swaps these
		// literals to the frozen en.ts cells when the additive cells land).
		const frozenCopy = [
			RESTORE_CTA_LABEL,
			RESTORE_GATE_TITLE,
			RESTORE_GATE_BODY,
			RESTORE_GATE_CONFIRM,
			RESTORE_GATE_CANCEL,
			RESTORE_SUCCESS_TITLE,
			RESTORE_SUCCESS_PROOF,
			RESTORE_SUCCESS_BACKUP_DATE,
			RESTORE_VIEW_CATALOG,
			RESTORE_FAILURE_TITLE,
			RESTORE_FAILURE_REASON,
			RESTORE_FAILURE_VERSION_REASON,
			RESTORE_TRY_ANOTHER,
			RESTORE_SENTENCE,
		];
		expect(new Set(frozenCopy).size).toBe(frozenCopy.length);
		// 7.6 SANCTIONED RE-PIN (explicit reason): the feedback byte LEFT the
		// out-of-scope set — 7.6 lands OBJ-5.1-11 (the W46 arms own the
		// section-4 surface's every-state presence); the retained set censuses
		// title-case "About" only.
		expect(OUT_OF_SCOPE_LABELS).toEqual(["About"]);
		expect(OUT_OF_SCOPE_LABELS).not.toContain(RESTORE_CTA_LABEL);
		expect(OUT_OF_SCOPE_LABELS).not.toContain(EXPORT_CTA_LABEL);
		expect(OUT_OF_SCOPE_LABELS).not.toContain(EXPORT_SECTION_LABEL);
		// The planted probe proves the retained matcher live (the C01-7 class).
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
		// The section-4 bytes ride the re-pin BOTH-SIDED (the 7.6 reason):
		// title-case "About" NEVER renders (7.6's section-4 label is the caps
		// "ABOUT" bytes — the case-sensitive matcher must not bite them), while
		// "Send feedback →" left the censused-absent set and RENDERS (the
		// sanctioned section-4 feedback surface — the W46 arms own its
		// every-state presence).
		mountRuntime(makeFakeMeta());
		const view = render(<Settings />);
		expect(screen.queryByText("About")).toBeNull();
		expect(screen.queryByText("Send feedback →")).not.toBeNull();
		view.unmount();
	});

	test("7.5-COMP-001 W45-14 [P0] zero-telemetry/zero-nag render negatives: nothing app-side records the restore or its outcome (no storage write, no meta write, no enqueue on render), no toast anywhere, and State E's spinner-on-invoked stays the section's ONLY loading state (no second loading state)", async () => {
		const fake = makeFakeMeta();
		mountRuntime(fake);
		const restore = armRestoreFlowDouble(
			[{ outcome: "gate", currentCount: 3, fileCount: 2, backupDate: GATE_DATE }],
			[{ outcome: "succeeded", restoredCount: 2 }],
		);
		const view = render(<Settings />);
		await act(async () => {});
		// No spinner anywhere on the idle page (the green half, byte-green now).
		expect(screen.UNSAFE_queryAllByType(ActivityIndicator as never).length).toBe(0);
		// Drive the WHOLE restore flow: zero meta writes anywhere app-side (the
		// flow is the mocked seam; the page itself persists nothing).
		await user().press(screen.getByRole("button", { name: RESTORE_CTA_LABEL }));
		await act(async () => {});
		expect(fake.sets).toEqual([]);
		await user().press(screen.getByRole("button", { name: RESTORE_GATE_CONFIRM }));
		await act(async () => {});
		expect(fake.sets).toEqual([]);
		expect(restore.confirms()).toBe(1);
		// The spinner-on-invoked is the section's ONLY loading state: exactly ONE
		// ActivityIndicator during the run, none after (no toast, no second
		// loading state anywhere).
		expect(screen.UNSAFE_queryAllByType(ActivityIndicator as never).length).toBe(0);
		view.unmount();
	});

	// 7.5 remediation wave 1 (f1, the single-operation lock double-release):
	// the lock is OWNERSHIP-based. The 7.5 pick-settle-to-beginChange bridge
	// legitimately creates concurrent holders (the change starts while the
	// confirm runs); under the old shared boolean the FIRST releasee freed the
	// STILL-RUNNING confirm's lock, admitting export/setup taps during the
	// restore write window. This arm proves the exact interleave and the
	// composed-lock silence.
	test("7.5-COMP-001 W45-15 [P0] (7.5 remediation wave 1, f1) the concurrent-holder interleave: hold pick → tap Change folder (queues) → settle pick to gate (the change starts) → tap [Restore] (the confirm begins while the change runs) → settle the change → the change's release frees ONLY its own token — beginExport stays a silent no-op while the confirm window is open, and beginSetup stays silent in its own State A leg", async () => {
		// Segment 1 — State B (the Change folder control's only home): the full
		// interleave with the EXPORT no-op assertion.
		mountRuntime(
			makeFakeMeta({
				[KEY_FOLDER_REFERENCE]: STORED_REFERENCE_JSON,
				[KEY_LAST_TIMESTAMP]: COMMITTED_TIMESTAMP,
				[KEY_AUTO_CONFIGURED]: "1",
			}),
		);
		armHappyPathDoubles();
		armPickerSequence([Promise.resolve({ granted: true, reference: PICKED_REFERENCE })]);
		const exportDouble = armExporterDouble();
		const restore = armRestoreFlowDouble(
			[{ outcome: "gate", currentCount: 3, fileCount: 2, backupDate: GATE_DATE }],
			[{ outcome: "succeeded", restoredCount: 2 }],
		);
		const pickHold = deferredOutcome<void>();
		const confirmHold = deferredOutcome<void>();
		restore.setPickGate(pickHold.promise);
		restore.setConfirmGate(confirmHold.promise);
		const view = render(<Settings />);
		await act(async () => {});
		// Hold the pick.
		await user().press(screen.getByRole("button", { name: RESTORE_CTA_LABEL }));
		await act(async () => {});
		expect(restore.picks()).toBe(1);
		// Tap Change folder while the pick is in flight: queued behind (the
		// entry-point queue-behind semantics; the change flow has NOT started).
		await user().press(screen.getByRole("button", { name: CHANGE_LABEL }));
		await act(async () => {});
		expect(mockCreateFolderPickerPort.mock.calls.length).toBe(0);
		// Settle the pick to the gate: the bridge starts the queued change.
		pickHold.resolve();
		await act(async () => {});
		await act(async () => {});
		expect(screen.queryByText(RESTORE_GATE_TITLE)).not.toBeNull();
		// Tap [Restore] while the change flow is running: the confirm begins
		// (a concurrent holder — the gate is the write-authorization point).
		await user().press(screen.getByRole("button", { name: RESTORE_GATE_CONFIRM }));
		await act(async () => {});
		expect(restore.confirms()).toBe(1);
		// Settle the change flow (its pipeline completes; State B stays held).
		await act(async () => {});
		await act(async () => {});
		await act(async () => {});
		await act(async () => {});
		// The change settled: its spinner is gone (only the restore's remains).
		expect(screen.UNSAFE_queryAllByType(ActivityIndicator as never).length).toBe(1);
		// THE OWNERSHIP ASSERTION: the change's release freed ONLY its own
		// token — the confirm window is still open, so an export tap is a
		// SILENT no-op (under the old shared boolean this tap started an
		// export mid-restore-write).
		await user().press(screen.getByRole("button", { name: EXPORT_CTA_LABEL }));
		await act(async () => {});
		expect(exportDouble.compositions()).toBe(0);
		expect(exportDouble.sheetCalls()).toBe(0);
		// The confirm's own settle lands the success overlay.
		confirmHold.resolve();
		await act(async () => {});
		expect(screen.queryByText(RESTORE_SUCCESS_TITLE)).not.toBeNull();
		view.unmount();
		runtimeAccess.setStoreRuntime(null);
		// Segment 2 — State A: the SETUP no-op while a confirm window is open
		// (the setup CTA renders in State A; the composed lock holds it).
		const fakeA = makeFakeMeta();
		mountRuntime(fakeA);
		const restoreA = armRestoreFlowDouble(
			[{ outcome: "gate", currentCount: 3, fileCount: 2, backupDate: GATE_DATE }],
			[{ outcome: "succeeded", restoredCount: 2 }],
		);
		const confirmHoldA = deferredOutcome<void>();
		restoreA.setConfirmGate(confirmHoldA.promise);
		const viewA = render(<Settings />);
		await act(async () => {});
		await user().press(screen.getByRole("button", { name: RESTORE_CTA_LABEL }));
		await act(async () => {});
		await user().press(screen.getByRole("button", { name: RESTORE_GATE_CONFIRM }));
		await act(async () => {});
		// The confirm window is open (the sections render with the restore
		// spinner): the setup tap is a SILENT no-op — no picker factory call,
		// no second spinner, no State-E busy button. (The factory count is
		// cumulative across this test's segments — assert UNCHANGED.)
		const pickerCallsBeforeSetupTap = mockCreateFolderPickerPort.mock.calls.length;
		await user().press(screen.getByRole("button", { name: CHOOSE_CTA }));
		await act(async () => {});
		expect(mockCreateFolderPickerPort.mock.calls.length).toBe(pickerCallsBeforeSetupTap);
		expect(screen.UNSAFE_queryAllByType(ActivityIndicator as never).length).toBe(1);
		expect(screen.queryByText(STATUS_TITLE)).toBeNull();
		confirmHoldA.resolve();
		await act(async () => {});
		viewA.unmount();
	});

	// 7.5 remediation wave 1 (queue-behind post-unmount start): a queued
	// entry-point tap whose in-flight write settles AFTER the page unmounted
	// must NEVER start its deferred flow — no ghost OS picker over a dead
	// page. Both queue directions are pinned.
	test("7.5-COMP-001 W45-16 [P0] (7.5 remediation wave 1) queued-tap-then-unmount starts NOTHING: a Restore tap queued behind a folder write and a Change folder tap queued behind a restore write are both skipped when the page is gone — zero picker/flow invocations after the settle (the alive gate)", async () => {
		// Direction A — a Restore tap queued behind a SETUP write.
		const fakeA = makeFakeMeta();
		mountRuntime(fakeA);
		const heldSetupPicker = deferredOutcome<FolderPickerOutcome>();
		armPickerSequence([heldSetupPicker.promise]);
		const restoreA = armRestoreFlowDouble([{ outcome: "canceled" }]);
		const viewA = render(<Settings />);
		await act(async () => {});
		await user().press(screen.getByRole("button", { name: CHOOSE_CTA }));
		await act(async () => {});
		// The setup write is in flight (its picker pending); the Restore tap
		// queues behind it.
		await user().press(screen.getByRole("button", { name: RESTORE_CTA_LABEL }));
		await act(async () => {});
		expect(restoreA.picks()).toBe(0);
		viewA.unmount();
		// The setup settles AFTER the unmount: the queued Restore tap is
		// SKIPPED — zero flow invocations, zero picker calls beyond the
		// setup's own pending pick.
		heldSetupPicker.resolve({ granted: false });
		await act(async () => {});
		await act(async () => {});
		expect(restoreA.picks()).toBe(0);
		expect(mockCreateFolderPickerPort.mock.calls.length).toBe(1);
		runtimeAccess.setStoreRuntime(null);
		// Direction B — a Change folder tap queued behind a RESTORE write.
		// (The factory count is cumulative across this test's directions —
		// direction A's setup pick is the baseline.)
		const pickerCallsBeforeDirectionB = mockCreateFolderPickerPort.mock.calls.length;
		mountRuntime(
			makeFakeMeta({
				[KEY_FOLDER_REFERENCE]: STORED_REFERENCE_JSON,
				[KEY_LAST_TIMESTAMP]: COMMITTED_TIMESTAMP,
				[KEY_AUTO_CONFIGURED]: "1",
			}),
		);
		const restoreB = armRestoreFlowDouble(
			[{ outcome: "gate", currentCount: 3, fileCount: 2, backupDate: GATE_DATE }],
			[{ outcome: "succeeded", restoredCount: 2 }],
		);
		const confirmHoldB = deferredOutcome<void>();
		restoreB.setConfirmGate(confirmHoldB.promise);
		const viewB = render(<Settings />);
		await act(async () => {});
		await user().press(screen.getByRole("button", { name: RESTORE_CTA_LABEL }));
		await act(async () => {});
		await user().press(screen.getByRole("button", { name: RESTORE_GATE_CONFIRM }));
		await act(async () => {});
		await user().press(screen.getByRole("button", { name: CHANGE_LABEL }));
		await act(async () => {});
		viewB.unmount();
		// The confirm settles AFTER the unmount: the queued change flow is
		// SKIPPED — zero picker invocations beyond the baseline (no ghost OS
		// picker over the dead page).
		confirmHoldB.resolve();
		await act(async () => {});
		await act(async () => {});
		expect(mockCreateFolderPickerPort.mock.calls.length).toBe(pickerCallsBeforeDirectionB);
	});

	// 7.5 remediation wave 1 (R14, the header-back overlay exit): the
	// transition table's R14 row binds "header back from either overlay → the
	// underlying A/B state" — the automation now proves BOTH overlay exits at
	// the DrillInHeader control: the exact no-param back call and the
	// underlying A/B state on return (a fresh mount re-derives the persisted
	// truth).
	test("7.5-COMP-001 W45-17 [P0] (7.5 remediation wave 1, R14) the header-back overlay exit from State C and State D: the DrillInHeader exit control fires EXACTLY one no-param router.back, nothing app-side records the exit, zero writes, and the underlying A/B state is intact on return (a fresh mount re-derives it)", async () => {
		// State C — the success overlay.
		const fakeC = makeFakeMeta();
		mountRuntime(fakeC);
		armRestoreFlowDouble(
			[{ outcome: "gate", currentCount: 3, fileCount: 2, backupDate: GATE_DATE }],
			[{ outcome: "succeeded", restoredCount: 6 }],
		);
		const viewC = render(<Settings />);
		await act(async () => {});
		await user().press(screen.getByRole("button", { name: RESTORE_CTA_LABEL }));
		await act(async () => {});
		await user().press(screen.getByRole("button", { name: RESTORE_GATE_CONFIRM }));
		await act(async () => {});
		expect(screen.queryByText(RESTORE_SUCCESS_TITLE)).not.toBeNull();
		await user().press(screen.getByTestId("drill-in-header-exit"));
		await act(async () => {});
		// The EXACT no-param back call (the no-params census; nothing app-side
		// records the exit) and zero writes.
		expect(__control.calls).toEqual([{ method: "back", args: [] }]);
		expect(fakeC.sets).toEqual([]);
		viewC.unmount();
		runtimeAccess.setStoreRuntime(null);
		// The underlying A/B state on return: a fresh mount re-derives the
		// persisted truth (State A — the overlay is TEMPORARY, the exit is
		// navigation-only).
		const returnC = render(<Settings />);
		await act(async () => {});
		expect(screen.queryByText(SECTION_LABEL)).not.toBeNull();
		expect(screen.queryByText(RESTORE_SUCCESS_TITLE)).toBeNull();
		returnC.unmount();
		runtimeAccess.setStoreRuntime(null);
		// State D — the invalid overlay (the generic reason arm).
		const fakeD = makeFakeMeta();
		mountRuntime(fakeD);
		armRestoreFlowDouble([{ outcome: "invalid", reasonKey: "settingsRestoreFailureReason" }]);
		const viewD = render(<Settings />);
		await act(async () => {});
		await user().press(screen.getByRole("button", { name: RESTORE_CTA_LABEL }));
		await act(async () => {});
		expect(screen.queryByText(RESTORE_FAILURE_TITLE)).not.toBeNull();
		await user().press(screen.getByTestId("drill-in-header-exit"));
		await act(async () => {});
		expect(__control.calls).toEqual([
			{ method: "back", args: [] },
			{ method: "back", args: [] },
		]);
		expect(fakeD.sets).toEqual([]);
		viewD.unmount();
		runtimeAccess.setStoreRuntime(null);
		const returnD = render(<Settings />);
		await act(async () => {});
		expect(screen.queryByText(SECTION_LABEL)).not.toBeNull();
		expect(screen.queryByText(RESTORE_FAILURE_TITLE)).toBeNull();
		returnD.unmount();
	});
});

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

describe("settings: exhaustive FR-49 assembly (7.6-COMP-001 ATDD RED scaffold)", () => {
	test("7.6-COMP-001 W46-4 [P0] planted out-of-scope matcher liveness FIRST: every deliberate-absence matcher AND the About/feedback re-pin bytes are proven LIVE when their bytes render, before the negative arms run — never vacuous (the C01-7 probe precedent) — GREEN at scaffold (a probe arm, never a red receipt)", () => {
		const probeBytes = [
			...NEGATIVE_INVENTORY.flatMap((entry) => [...entry.bytes]),
			"About",
			ABOUT_SECTION_LABEL,
			FEEDBACK_LABEL,
		];
		// render() mounts ONE element node — the probe wraps the planted bytes
		// in a View (the C01-7 precedent).
		const probe = render(
			<View>
				{probeBytes.map((bytes) => (
					<Text key={bytes}>{bytes}</Text>
				))}
			</View>,
		);
		for (const bytes of probeBytes) {
			expect(screen.getByText(bytes)).toBeTruthy();
		}
		// The case-sensitivity bite check: the title-case "About" matcher never
		// bites the caps "ABOUT" bytes (exact-string matching is case-sensitive
		// — failure mode (f)'s named guard).
		expect(screen.getAllByText("About")).toHaveLength(1);
		expect(screen.getAllByText(ABOUT_SECTION_LABEL)).toHaveLength(1);
		probe.unmount();
	});

	test("7.6-COMP-001 W46-1 [P0] State A exact-inventory census: the FR-49 controls EXACTLY — sections 1/2(setup)/3/4 present, every rendered control maps to a FR-49 row or its frozen cells, NOTHING beyond — RED: the section-4 About surface is absent (the census asserts the POST-assembly inventory)", async () => {
		mountRuntime(makeFakeMeta());
		const view = render(<Settings />);
		await act(async () => {});
		// The presence side — the FR-49 rows ride the byte-green 7.1/7.4/7.5
		// surfaces; the census binds them together with section 4.
		expect(screen.queryByText(SECTION_LABEL)).not.toBeNull();
		expect(screen.queryByText(HEADLINE)).not.toBeNull();
		expect(screen.queryByText(BODY_COPY)).not.toBeNull();
		expect(screen.getAllByRole("button", { name: CHOOSE_CTA })).toHaveLength(1);
		expect(screen.queryByText(EXPORT_SECTION_LABEL)).not.toBeNull();
		expect(screen.getAllByRole("button", { name: EXPORT_CTA_LABEL })).toHaveLength(1);
		expect(screen.getAllByRole("button", { name: RESTORE_CTA_LABEL })).toHaveLength(1);
		// Section 4 (landed): the About rows render the frozen bytes exactly
		// as the census pins.
		expect(screen.queryByText(ABOUT_SECTION_LABEL)).not.toBeNull();
		expect(screen.queryByText(ABOUT_PRIVACY_STATEMENT)).not.toBeNull();
		expect(screen.getByRole("link", { name: FEEDBACK_LABEL })).toBeTruthy();
		// The EXACTLY side: the button-role census admits EXACTLY the chrome exit
		// + the FR-49 controls — zero surplus, zero nagging/tracking/upselling;
		// the feedback text link is the ONE link-role control (the 6.2
		// sparse-note precedent).
		expect(screen.getAllByRole("button")).toHaveLength(4);
		expect(screen.getAllByRole("link", { name: FEEDBACK_LABEL })).toHaveLength(1);
		expectNegativeBytesAbsent76();
		// The tq-2 rendered-text inventory half: EVERY rendered text maps to the
		// FR-49 inventory (a frozen cell, the 2.4 chrome cells, or a composed
		// row) — zero existing-key surplus (the planted `<Text>Helper line</Text>`
		// fails with the surplus bytes named).
		expectRenderedTextsInInventory76(
			[
				"←", // the DrillInHeader back glyph (the 2.4 chrome EXIT_GLYPHS byte)
				strings.settingsActionLabel,
				SECTION_LABEL,
				HEADLINE,
				BODY_COPY,
				CHOOSE_CTA,
				EXPORT_SECTION_LABEL,
				EXPORT_CTA_LABEL,
				RESTORE_CTA_LABEL,
				ABOUT_SECTION_LABEL,
				ABOUT_PRIVACY_STATEMENT,
				FEEDBACK_LABEL,
			],
			[],
		);
		view.unmount();
	});

	test("7.6-COMP-001 W46-2 [P0] State B exact-inventory census: the status row (✓ title + relative line + folder line, the frozen cell bytes) + Change folder REPLACE the State-A setup control; sections 3/4 unchanged; the census's 'exactly' side holds — RED: the section-4 About surface is absent", async () => {
		mountRuntime(
			makeFakeMeta({
				[KEY_FOLDER_REFERENCE]: STORED_REFERENCE_JSON,
				[KEY_LAST_TIMESTAMP]: COMMITTED_TIMESTAMP,
				[KEY_AUTO_CONFIGURED]: "1",
			}),
		);
		const view = render(<Settings />);
		await act(async () => {});
		// The LANDED State B shape (7.1/7.3 byte-green): the status row + Change
		// folder ONLY — no section-label restatement (the FR-45 no-restatement
		// contract the 7.3 record owns).
		expect(screen.queryByText(STATUS_TITLE)).not.toBeNull();
		expect(screen.queryByText(/^Last backup: .+, 12:00$/)).not.toBeNull();
		expect(screen.queryByText(`Folder: ${REFERENCE_DISPLAY_NAME}`)).not.toBeNull();
		expect(screen.getAllByRole("button", { name: CHANGE_LABEL })).toHaveLength(1);
		// The State-A setup control is REPLACED, never duplicated beside the row.
		expect(screen.queryByRole("button", { name: CHOOSE_CTA })).toBeNull();
		expect(screen.queryByText(EXPORT_SECTION_LABEL)).not.toBeNull();
		expect(screen.getAllByRole("button", { name: EXPORT_CTA_LABEL })).toHaveLength(1);
		expect(screen.getAllByRole("button", { name: RESTORE_CTA_LABEL })).toHaveLength(1);
		// Section 4 (landed): the About rows ride the State B page unchanged.
		expect(screen.queryByText(ABOUT_SECTION_LABEL)).not.toBeNull();
		expect(screen.queryByText(ABOUT_PRIVACY_STATEMENT)).not.toBeNull();
		expect(screen.getByRole("link", { name: FEEDBACK_LABEL })).toBeTruthy();
		// The EXACTLY side: Back + Change folder + export + restore = the whole
		// button census; the feedback link is the ONE link-role control.
		expect(screen.getAllByRole("button")).toHaveLength(4);
		expect(screen.getAllByRole("link", { name: FEEDBACK_LABEL })).toHaveLength(1);
		expectNegativeBytesAbsent76();
		// The tq-2 rendered-text inventory half (State B): the status row's
		// composed lines ride the regex rows; everything else is a frozen cell
		// or the 2.4 chrome cells — zero surplus.
		expectRenderedTextsInInventory76(
			[
				"←", // the DrillInHeader back glyph (the 2.4 chrome EXIT_GLYPHS byte)
				strings.settingsActionLabel,
				STATUS_TITLE,
				CHANGE_LABEL,
				EXPORT_SECTION_LABEL,
				EXPORT_CTA_LABEL,
				RESTORE_CTA_LABEL,
				ABOUT_SECTION_LABEL,
				ABOUT_PRIVACY_STATEMENT,
				FEEDBACK_LABEL,
			],
			[/^Last backup: .+$/, /^Folder: .+$/],
		);
		view.unmount();
	});

	test("7.6-COMP-001 W46-3 [P0] section-4 presence through EVERY state: State E (the spinner on the invoked write control) and the temporary gate/C/D panels — the overlays replace sections 2–3 ONLY, section 4 is present 'Always' (spec L118/L194–198) and the feedback control stays default/pressed through them — RED: the section-4 About surface is absent in every state", async () => {
		// State E (a backup write in flight on the invoked section-2 control).
		mountRuntime(makeFakeMeta());
		const heldPicker = deferredOutcome<FolderPickerOutcome>();
		armPickerSequence([heldPicker.promise]);
		const stateE = render(<Settings />);
		await act(async () => {});
		await user().press(screen.getByRole("button", { name: CHOOSE_CTA }));
		await act(async () => {});
		expect(screen.UNSAFE_queryAllByType(ActivityIndicator as never).length).toBeGreaterThan(0);
		// Section 4 rides THROUGH State E (landed — present "Always").
		expect(screen.queryByText(ABOUT_SECTION_LABEL)).not.toBeNull();
		expect(screen.queryByText(ABOUT_PRIVACY_STATEMENT)).not.toBeNull();
		expect(screen.getByRole("link", { name: FEEDBACK_LABEL })).toBeTruthy();
		stateE.unmount();
		heldPicker.resolve({ granted: false });
		runtimeAccess.setStoreRuntime(null);
		// The temporary GATE overlay: sections 2–3 replaced, section 4 present.
		mountRuntime(makeFakeMeta());
		armRestoreFlowDouble([
			{ outcome: "gate", currentCount: 3, fileCount: 2, backupDate: GATE_DATE },
		]);
		const gateState = render(<Settings />);
		await act(async () => {});
		await user().press(screen.getByRole("button", { name: RESTORE_CTA_LABEL }));
		await act(async () => {});
		expect(screen.queryByText(RESTORE_GATE_TITLE)).not.toBeNull();
		// Section 4 rides THROUGH the gate overlay (landed).
		expect(screen.queryByText(ABOUT_SECTION_LABEL)).not.toBeNull();
		expect(screen.queryByText(ABOUT_PRIVACY_STATEMENT)).not.toBeNull();
		expect(screen.getByRole("link", { name: FEEDBACK_LABEL })).toBeTruthy();
		gateState.unmount();
		runtimeAccess.setStoreRuntime(null);
		// The temporary State C success overlay.
		mountRuntime(makeFakeMeta());
		armRestoreFlowDouble(
			[{ outcome: "gate", currentCount: 3, fileCount: 2, backupDate: GATE_DATE }],
			[{ outcome: "succeeded", restoredCount: 2 }],
		);
		const successState = render(<Settings />);
		await act(async () => {});
		await user().press(screen.getByRole("button", { name: RESTORE_CTA_LABEL }));
		await act(async () => {});
		await user().press(screen.getByRole("button", { name: RESTORE_GATE_CONFIRM }));
		await act(async () => {});
		expect(screen.queryByText(RESTORE_SUCCESS_TITLE)).not.toBeNull();
		// Section 4 rides THROUGH the State C overlay (landed).
		expect(screen.queryByText(ABOUT_SECTION_LABEL)).not.toBeNull();
		expect(screen.queryByText(ABOUT_PRIVACY_STATEMENT)).not.toBeNull();
		expect(screen.getByRole("link", { name: FEEDBACK_LABEL })).toBeTruthy();
		successState.unmount();
		runtimeAccess.setStoreRuntime(null);
		// The temporary State D invalid overlay.
		mountRuntime(makeFakeMeta());
		armRestoreFlowDouble([{ outcome: "invalid", reasonKey: "settingsRestoreFailureReason" }]);
		const invalidState = render(<Settings />);
		await act(async () => {});
		await user().press(screen.getByRole("button", { name: RESTORE_CTA_LABEL }));
		await act(async () => {});
		expect(screen.queryByText(RESTORE_FAILURE_TITLE)).not.toBeNull();
		// Section 4 rides THROUGH the State D overlay (landed).
		expect(screen.queryByText(ABOUT_SECTION_LABEL)).not.toBeNull();
		expect(screen.queryByText(ABOUT_PRIVACY_STATEMENT)).not.toBeNull();
		expect(screen.getByRole("link", { name: FEEDBACK_LABEL })).toBeTruthy();
		invalidState.unmount();
	});

	test("7.6-COMP-001 W46-5 [P0] the zero-surplus census in EVERY state (A/B/E + gate/C/D): the EIGHT negative matchers + the tombstone + title-case 'About' never render, the button-role census admits EXACTLY the state's chrome+FR-49 set, and the feedback link is the ONE link-role control — RED: the feedback link census counts 0 against today's section-4-absent page", async () => {
		// State A.
		mountRuntime(makeFakeMeta());
		const stateA = render(<Settings />);
		await act(async () => {});
		expectNegativeBytesAbsent76();
		expect(screen.getAllByRole("button")).toHaveLength(4);
		// The ONE sanctioned link-role control (landed): exactly 1.
		expect(screen.getAllByRole("link", { name: FEEDBACK_LABEL })).toHaveLength(1);
		stateA.unmount();
		runtimeAccess.setStoreRuntime(null);
		// State B.
		mountRuntime(
			makeFakeMeta({
				[KEY_FOLDER_REFERENCE]: STORED_REFERENCE_JSON,
				[KEY_LAST_TIMESTAMP]: COMMITTED_TIMESTAMP,
				[KEY_AUTO_CONFIGURED]: "1",
			}),
		);
		const stateB = render(<Settings />);
		await act(async () => {});
		expectNegativeBytesAbsent76();
		expect(screen.getAllByRole("button")).toHaveLength(4);
		expect(screen.getAllByRole("link", { name: FEEDBACK_LABEL })).toHaveLength(1);
		stateB.unmount();
		runtimeAccess.setStoreRuntime(null);
		// State E (the spinner on the invoked write control; the census holds).
		mountRuntime(makeFakeMeta());
		const heldPicker = deferredOutcome<FolderPickerOutcome>();
		armPickerSequence([heldPicker.promise]);
		const stateE = render(<Settings />);
		await act(async () => {});
		await user().press(screen.getByRole("button", { name: CHOOSE_CTA }));
		await act(async () => {});
		expectNegativeBytesAbsent76();
		expect(screen.getAllByRole("button")).toHaveLength(4);
		expect(screen.getAllByRole("link", { name: FEEDBACK_LABEL })).toHaveLength(1);
		stateE.unmount();
		heldPicker.resolve({ granted: false });
		runtimeAccess.setStoreRuntime(null);
		// The gate overlay: sections 2–3 replaced (no setup/export controls),
		// the restore control present beneath, section 4 present.
		mountRuntime(makeFakeMeta());
		armRestoreFlowDouble([
			{ outcome: "gate", currentCount: 3, fileCount: 2, backupDate: GATE_DATE },
		]);
		const gateState = render(<Settings />);
		await act(async () => {});
		await user().press(screen.getByRole("button", { name: RESTORE_CTA_LABEL }));
		await act(async () => {});
		expect(screen.queryByText(RESTORE_GATE_TITLE)).not.toBeNull();
		expectNegativeBytesAbsent76();
		expect(screen.getAllByRole("button")).toHaveLength(4);
		expect(screen.getAllByRole("button", { name: RESTORE_CTA_LABEL })).toHaveLength(1);
		expect(screen.getAllByRole("link", { name: FEEDBACK_LABEL })).toHaveLength(1);
		gateState.unmount();
		runtimeAccess.setStoreRuntime(null);
		// The State C success overlay.
		mountRuntime(makeFakeMeta());
		armRestoreFlowDouble(
			[{ outcome: "gate", currentCount: 3, fileCount: 2, backupDate: GATE_DATE }],
			[{ outcome: "succeeded", restoredCount: 2 }],
		);
		const successState = render(<Settings />);
		await act(async () => {});
		await user().press(screen.getByRole("button", { name: RESTORE_CTA_LABEL }));
		await act(async () => {});
		await user().press(screen.getByRole("button", { name: RESTORE_GATE_CONFIRM }));
		await act(async () => {});
		expect(screen.queryByText(RESTORE_SUCCESS_TITLE)).not.toBeNull();
		expectNegativeBytesAbsent76();
		expect(screen.getAllByRole("button")).toHaveLength(3);
		expect(screen.getAllByRole("link", { name: FEEDBACK_LABEL })).toHaveLength(1);
		successState.unmount();
		runtimeAccess.setStoreRuntime(null);
		// The State D invalid overlay.
		mountRuntime(makeFakeMeta());
		armRestoreFlowDouble([{ outcome: "invalid", reasonKey: "settingsRestoreFailureReason" }]);
		const invalidState = render(<Settings />);
		await act(async () => {});
		await user().press(screen.getByRole("button", { name: RESTORE_CTA_LABEL }));
		await act(async () => {});
		expect(screen.queryByText(RESTORE_FAILURE_TITLE)).not.toBeNull();
		expectNegativeBytesAbsent76();
		expect(screen.getAllByRole("button")).toHaveLength(3);
		expect(screen.getAllByRole("link", { name: FEEDBACK_LABEL })).toHaveLength(1);
		invalidState.unmount();
	});

	// ── The EIGHT-item deliberate-absence negative inventory (Part a-neg) —
	// GREEN-NOW negative fences: the bytes assert TODAY's-shape absent and stay
	// the E7-REG-001 never-renders fences after assembly. Every matcher is
	// W46-4-proven live (never vacuous); W46-5 extends the census through the
	// overlay states. ──

	test("7.6-COMP-001 N46-1 [P0] no account section (constitution; no OAuth, no server) — GREEN at scaffold: the never-renders negative fence over State A and State B", async () => {
		const bytes = NEGATIVE_INVENTORY[0].bytes;
		mountRuntime(makeFakeMeta());
		const stateA = render(<Settings />);
		await act(async () => {});
		for (const matcher of bytes) expect(screen.queryByText(matcher)).toBeNull();
		stateA.unmount();
		runtimeAccess.setStoreRuntime(null);
		mountRuntime(
			makeFakeMeta({
				[KEY_FOLDER_REFERENCE]: STORED_REFERENCE_JSON,
				[KEY_LAST_TIMESTAMP]: COMMITTED_TIMESTAMP,
				[KEY_AUTO_CONFIGURED]: "1",
			}),
		);
		const stateB = render(<Settings />);
		await act(async () => {});
		for (const matcher of bytes) expect(screen.queryByText(matcher)).toBeNull();
		stateB.unmount();
	});

	test("7.6-COMP-001 N46-2 [P0] no cloud-brand picker (the OS picker shows the brand, the copy never does) — GREEN at scaffold: the never-renders negative fence over State A and State B", async () => {
		const bytes = NEGATIVE_INVENTORY[1].bytes;
		mountRuntime(makeFakeMeta());
		const stateA = render(<Settings />);
		await act(async () => {});
		for (const matcher of bytes) expect(screen.queryByText(matcher)).toBeNull();
		stateA.unmount();
		runtimeAccess.setStoreRuntime(null);
		mountRuntime(
			makeFakeMeta({
				[KEY_FOLDER_REFERENCE]: STORED_REFERENCE_JSON,
				[KEY_LAST_TIMESTAMP]: COMMITTED_TIMESTAMP,
				[KEY_AUTO_CONFIGURED]: "1",
			}),
		);
		const stateB = render(<Settings />);
		await act(async () => {});
		for (const matcher of bytes) expect(screen.queryByText(matcher)).toBeNull();
		stateB.unmount();
	});

	test("7.6-COMP-001 N46-3 [P0] no backup-frequency control (every save, always) — GREEN at scaffold: the never-renders negative fence over State A and State B", async () => {
		const bytes = NEGATIVE_INVENTORY[2].bytes;
		mountRuntime(makeFakeMeta());
		const stateA = render(<Settings />);
		await act(async () => {});
		for (const matcher of bytes) expect(screen.queryByText(matcher)).toBeNull();
		stateA.unmount();
		runtimeAccess.setStoreRuntime(null);
		mountRuntime(
			makeFakeMeta({
				[KEY_FOLDER_REFERENCE]: STORED_REFERENCE_JSON,
				[KEY_LAST_TIMESTAMP]: COMMITTED_TIMESTAMP,
				[KEY_AUTO_CONFIGURED]: "1",
			}),
		);
		const stateB = render(<Settings />);
		await act(async () => {});
		for (const matcher of bytes) expect(screen.queryByText(matcher)).toBeNull();
		stateB.unmount();
	});

	test("7.6-COMP-001 N46-4 [P0] no notifications section (zero-nag) — GREEN at scaffold: the never-renders negative fence over State A and State B", async () => {
		const bytes = NEGATIVE_INVENTORY[3].bytes;
		mountRuntime(makeFakeMeta());
		const stateA = render(<Settings />);
		await act(async () => {});
		for (const matcher of bytes) expect(screen.queryByText(matcher)).toBeNull();
		stateA.unmount();
		runtimeAccess.setStoreRuntime(null);
		mountRuntime(
			makeFakeMeta({
				[KEY_FOLDER_REFERENCE]: STORED_REFERENCE_JSON,
				[KEY_LAST_TIMESTAMP]: COMMITTED_TIMESTAMP,
				[KEY_AUTO_CONFIGURED]: "1",
			}),
		);
		const stateB = render(<Settings />);
		await act(async () => {});
		for (const matcher of bytes) expect(screen.queryByText(matcher)).toBeNull();
		stateB.unmount();
	});

	test("7.6-COMP-001 N46-5 [P0] no telemetry toggle (zero telemetry is the product, never a setting) — GREEN at scaffold: the never-renders negative fence over State A and State B", async () => {
		const bytes = NEGATIVE_INVENTORY[4].bytes;
		mountRuntime(makeFakeMeta());
		const stateA = render(<Settings />);
		await act(async () => {});
		for (const matcher of bytes) expect(screen.queryByText(matcher)).toBeNull();
		stateA.unmount();
		runtimeAccess.setStoreRuntime(null);
		mountRuntime(
			makeFakeMeta({
				[KEY_FOLDER_REFERENCE]: STORED_REFERENCE_JSON,
				[KEY_LAST_TIMESTAMP]: COMMITTED_TIMESTAMP,
				[KEY_AUTO_CONFIGURED]: "1",
			}),
		);
		const stateB = render(<Settings />);
		await act(async () => {});
		for (const matcher of bytes) expect(screen.queryByText(matcher)).toBeNull();
		stateB.unmount();
	});

	test("7.6-COMP-001 N46-6 [P0] no backup-health score (staleness is the notification; no badges, no scores, no gamification) — GREEN at scaffold: the never-renders negative fence over State A and State B", async () => {
		const bytes = NEGATIVE_INVENTORY[5].bytes;
		mountRuntime(makeFakeMeta());
		const stateA = render(<Settings />);
		await act(async () => {});
		for (const matcher of bytes) expect(screen.queryByText(matcher)).toBeNull();
		stateA.unmount();
		runtimeAccess.setStoreRuntime(null);
		mountRuntime(
			makeFakeMeta({
				[KEY_FOLDER_REFERENCE]: STORED_REFERENCE_JSON,
				[KEY_LAST_TIMESTAMP]: COMMITTED_TIMESTAMP,
				[KEY_AUTO_CONFIGURED]: "1",
			}),
		);
		const stateB = render(<Settings />);
		await act(async () => {});
		for (const matcher of bytes) expect(screen.queryByText(matcher)).toBeNull();
		stateB.unmount();
	});

	test("7.6-COMP-001 N46-7 [P0] no encrypted-backup option (founder rule 2026-08-01 — restoration that succeeds beats encryption that locks out its owner) — GREEN at scaffold: the never-renders negative fence over State A and State B", async () => {
		const bytes = NEGATIVE_INVENTORY[6].bytes;
		mountRuntime(makeFakeMeta());
		const stateA = render(<Settings />);
		await act(async () => {});
		for (const matcher of bytes) expect(screen.queryByText(matcher)).toBeNull();
		stateA.unmount();
		runtimeAccess.setStoreRuntime(null);
		mountRuntime(
			makeFakeMeta({
				[KEY_FOLDER_REFERENCE]: STORED_REFERENCE_JSON,
				[KEY_LAST_TIMESTAMP]: COMMITTED_TIMESTAMP,
				[KEY_AUTO_CONFIGURED]: "1",
			}),
		);
		const stateB = render(<Settings />);
		await act(async () => {});
		for (const matcher of bytes) expect(screen.queryByText(matcher)).toBeNull();
		stateB.unmount();
	});

	test("7.6-COMP-001 N46-8 [P0] no push notifications for failure (the campfire ruling — silent retry instead) — GREEN at scaffold: the never-renders negative fence over State A and State B", async () => {
		const bytes = NEGATIVE_INVENTORY[7].bytes;
		mountRuntime(makeFakeMeta());
		const stateA = render(<Settings />);
		await act(async () => {});
		for (const matcher of bytes) expect(screen.queryByText(matcher)).toBeNull();
		stateA.unmount();
		runtimeAccess.setStoreRuntime(null);
		mountRuntime(
			makeFakeMeta({
				[KEY_FOLDER_REFERENCE]: STORED_REFERENCE_JSON,
				[KEY_LAST_TIMESTAMP]: COMMITTED_TIMESTAMP,
				[KEY_AUTO_CONFIGURED]: "1",
			}),
		);
		const stateB = render(<Settings />);
		await act(async () => {});
		for (const matcher of bytes) expect(screen.queryByText(matcher)).toBeNull();
		stateB.unmount();
	});

	// ── Part (b): the status-row SR announcement recomposed in the EXACT
	// frozen format. The render arms ride the AccessibilityInfo recorder spy;
	// the composed utterance is byte-pinned here. The VISIBLE row's frozen cell
	// bytes stay byte-green (CPIN-7.1a holds); NO new en.ts announcement cell. ──

	test("7.6-COMP-001 W46-6 [P0] the setup-commit announcement composes the EXACT frozen format 'Backed up. Last backup {relative date}, {time}. Folder: {name}' — word-only title, colon-free relative segment, no ✓ glyph — RED: the current utterance carries '✓ Backed up' + the colon-prefixed relative line", async () => {
		mountRuntime(makeFakeMeta());
		armHappyPathDoubles();
		const announceSpy = jest
			.spyOn(AccessibilityInfo, "announceForAccessibility")
			.mockImplementation(() => undefined);
		try {
			const view = render(<Settings />);
			await user().press(screen.getByRole("button", { name: CHOOSE_CTA }));
			await act(async () => {});
			expect(announceSpy).toHaveBeenCalledTimes(1);
			const utterance = announceSpy.mock.calls[0]?.[0] ?? "";
			// The frozen format is byte-pinned with a COMPOSED concrete
			// timestamp (the committed truth's clock time; the relative word
			// varies with the run date exactly as the C01-3 visible-row pin
			// tolerates). The landed utterance carries no ✓ glyph and no
			// relative-segment colon prefix.
			expect(utterance).toMatch(/^Backed up\. Last backup .+, 12:00\. Folder: Backups$/);
			// The two recorded-delta negatives, asserted directly:
			expect(utterance).not.toContain("✓");
			expect(utterance).not.toContain("Last backup:");
			view.unmount();
		} finally {
			announceSpy.mockRestore();
		}
	});

	test("7.6-COMP-001 W46-7 [P0] the change-folder-commit announcement: the SAME frozen format, SAME single-call shape (7.3's same-composed-announcement contract — trigger byte-green, bytes recomposed) — RED: the current utterance carries '✓ Backed up' + the colon-prefixed relative line", async () => {
		mountRuntime(
			makeFakeMeta({
				[KEY_FOLDER_REFERENCE]: STORED_REFERENCE_JSON,
				[KEY_LAST_TIMESTAMP]: COMMITTED_TIMESTAMP,
				[KEY_AUTO_CONFIGURED]: "1",
			}),
		);
		armPickerSequence([Promise.resolve({ granted: true, reference: NEW_PICKED_REFERENCE })]);
		mockVerifySnapshotTargetOwnership.mockResolvedValue({ status: "clear" });
		mockRunRoundTripProof.mockResolvedValue({ status: "proven" });
		mockGetSnapshotWriterRuntime.mockReturnValue({
			enqueue: jest.fn(
				async (): Promise<SnapshotWriteResult> => ({
					status: "committed",
					timestamp: CHANGE_COMMITTED_TIMESTAMP,
				}),
			),
		} as never);
		mockDecideSetupOutcome.mockImplementation(
			(_attempt: SetupAttempt): SetupDecision => ({
				arm: "configured",
				timestamp: CHANGE_COMMITTED_TIMESTAMP,
			}),
		);
		const announceSpy = jest
			.spyOn(AccessibilityInfo, "announceForAccessibility")
			.mockImplementation(() => undefined);
		try {
			const view = render(<Settings />);
			await act(async () => {});
			await user().press(screen.getByRole("button", { name: CHANGE_LABEL }));
			await act(async () => {});
			expect(announceSpy).toHaveBeenCalledTimes(1);
			const utterance = announceSpy.mock.calls[0]?.[0] ?? "";
			// The SAME frozen format over the change commit (the NEW folder
			// name + the DISTINCT committed timestamp — the W31-5 committed-truth
			// discipline carries; landed).
			expect(utterance).toMatch(/^Backed up\. Last backup .+, 15:30\. Folder: NewBackups$/);
			expect(utterance).not.toContain("✓");
			expect(utterance).not.toContain("Last backup:");
			view.unmount();
		} finally {
			announceSpy.mockRestore();
		}
	});

	test("7.6-COMP-001 W46-8 [P0] committed-truth-only: the announcement composes from a COMMITTED timestamp only (never invented) and NOTHING announces on render, on the canceled arms, or from the status row outside a commit — RED: the frozen-format committed-clock pin fails against today's composition", async () => {
		// Nothing announces on render (the zero-nag unchanged census; green).
		mountRuntime(makeFakeMeta());
		const renderSpy = jest
			.spyOn(AccessibilityInfo, "announceForAccessibility")
			.mockImplementation(() => undefined);
		try {
			const renderView = render(<Settings />);
			await act(async () => {});
			expect(renderSpy).not.toHaveBeenCalled();
			renderView.unmount();
			runtimeAccess.setStoreRuntime(null);
			// The canceled arm announces nothing (the C01-6 silence class rerun).
			renderSpy.mockClear();
			mountRuntime(makeFakeMeta());
			armPickerSequence([Promise.resolve({ granted: false })]);
			const cancelView = render(<Settings />);
			await act(async () => {});
			await user().press(screen.getByRole("button", { name: CHOOSE_CTA }));
			await act(async () => {});
			expect(renderSpy).not.toHaveBeenCalled();
			cancelView.unmount();
			runtimeAccess.setStoreRuntime(null);
			// The committed arm: the utterance composes the COMMITTED clock time
			// in the frozen shape (landed — no invented announcement).
			renderSpy.mockClear();
			mountRuntime(makeFakeMeta());
			armHappyPathDoubles();
			const view = render(<Settings />);
			await user().press(screen.getByRole("button", { name: CHOOSE_CTA }));
			await act(async () => {});
			expect(renderSpy).toHaveBeenCalledTimes(1);
			const utterance = renderSpy.mock.calls[0]?.[0] ?? "";
			expect(utterance).toMatch(/^Backed up\. Last backup .+, 12:00\. Folder: Backups$/);
			view.unmount();
		} finally {
			renderSpy.mockRestore();
		}
	});

	test("7.6-COMP-001 W46-9 [P0] visible-row byte-green + silence discipline: the visible cells render the frozen bytes with colons intact while the utterance is colon-free/glyph-free; exactly one announcement per commit; the composed format is never a seeded en.ts cell — RED: the utterance/visible contrast fails against today's composition", async () => {
		mountRuntime(makeFakeMeta());
		armHappyPathDoubles();
		const announceSpy = jest
			.spyOn(AccessibilityInfo, "announceForAccessibility")
			.mockImplementation(() => undefined);
		try {
			const view = render(<Settings />);
			await user().press(screen.getByRole("button", { name: CHOOSE_CTA }));
			await act(async () => {});
			// The VISIBLE row keeps the frozen cell bytes (CPIN-7.1a byte-green):
			// ✓ + the colon-prefixed relative line + the folder line.
			expect(screen.queryByText(STATUS_TITLE)).not.toBeNull();
			expect(screen.queryByText(/^Last backup: .+, 12:00$/)).not.toBeNull();
			expect(screen.queryByText(`Folder: ${REFERENCE_DISPLAY_NAME}`)).not.toBeNull();
			// The landed utterance is colon-free and glyph-free while the
			// visible cells keep their colons and the ✓ — the contrast holds.
			expect(announceSpy).toHaveBeenCalledTimes(1);
			const utterance = announceSpy.mock.calls[0]?.[0] ?? "";
			expect(utterance).not.toContain("Last backup:");
			expect(utterance).not.toContain("✓");
			// The composed format is never a seeded cell (NFR-9 — one surface per
			// composed status row; the en.ts source carries no announcement cell).
			const enSource = readFileSync(join(__dirname, "../src/strings/en.ts"), "utf8");
			expect(enSource.includes("Backed up. Last backup")).toBe(false);
			view.unmount();
		} finally {
			announceSpy.mockRestore();
		}
	});

	test("7.6-COMP-001 W46-10 [P0] ✓-never-alone: the word 'Backed up' carries the meaning in the announcement (the ✓ is decorative-adjacent — the utterance STARTS with the word-only title); the export transient's 'Copy saved ✓' and the State-C '✓ Record restored' cells ride the words (7.4/7.5 byte-green reruns; never a bare ✓ anywhere) — RED: the announcement still opens with the ✓ glyph", async () => {
		mountRuntime(makeFakeMeta());
		armHappyPathDoubles();
		const announceSpy = jest
			.spyOn(AccessibilityInfo, "announceForAccessibility")
			.mockImplementation(() => undefined);
		try {
			const view = render(<Settings />);
			await user().press(screen.getByRole("button", { name: CHOOSE_CTA }));
			await act(async () => {});
			expect(announceSpy).toHaveBeenCalledTimes(1);
			const utterance = announceSpy.mock.calls[0]?.[0] ?? "";
			// The word-only title leads the landed utterance (no leading ✓).
			expect(utterance.startsWith("Backed up")).toBe(true);
			view.unmount();
			runtimeAccess.setStoreRuntime(null);
			// The export transient rerun (byte-green): "Copy saved ✓" rides the
			// words — never a bare ✓ Text node anywhere on the page.
			announceSpy.mockClear();
			mountRuntime(makeFakeMeta());
			armExporterDouble(["show-transient"]);
			const exportView = render(<Settings />);
			await act(async () => {});
			await user().press(screen.getByRole("button", { name: EXPORT_CTA_LABEL }));
			await act(async () => {});
			expect(screen.queryByText(EXPORT_SAVED_LABEL)).not.toBeNull();
			expect(screen.queryByText("✓")).toBeNull();
			exportView.unmount();
			runtimeAccess.setStoreRuntime(null);
			// The State-C rerun (byte-green): "✓ Record restored" rides the words.
			mountRuntime(makeFakeMeta());
			armRestoreFlowDouble(
				[{ outcome: "gate", currentCount: 3, fileCount: 2, backupDate: GATE_DATE }],
				[{ outcome: "succeeded", restoredCount: 2 }],
			);
			const restoreView = render(<Settings />);
			await act(async () => {});
			await user().press(screen.getByRole("button", { name: RESTORE_CTA_LABEL }));
			await act(async () => {});
			await user().press(screen.getByRole("button", { name: RESTORE_GATE_CONFIRM }));
			await act(async () => {});
			expect(screen.queryByText(RESTORE_SUCCESS_TITLE)).not.toBeNull();
			expect(screen.queryByText("✓")).toBeNull();
			restoreView.unmount();
		} finally {
			announceSpy.mockRestore();
		}
	});

	// ── Part (c): the Send feedback mailto: intent over the RN core
	// `Linking.openURL` seam (react-native@0.86.2 — zero dependency churn). The
	// seam arms fail at the planned link lookup (the missing-control RED, the
	// W31/W41/W45 precedent); the post-lookup assertions carry the planned
	// contract for the DEV leaf. ──

	test("7.6-COMP-001 W46-11 [P0] seam composition: one feedback tap → Linking.openURL called EXACTLY once with 'mailto:' + the pinned recipient constant; no in-app form; no URL/title/subject extras — the mailto: link is the whole handoff — RED: the planned section-4 control does not render yet", async () => {
		const openURLSpy = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
		try {
			mountRuntime(makeFakeMeta());
			const view = render(<Settings />);
			await act(async () => {});
			// The landed control: the mailto: handoff link renders in section 4.
			await user().press(screen.getByRole("link", { name: FEEDBACK_LABEL }));
			await act(async () => {});
			// PLANNED CONTRACT (binds at DEV): EXACTLY ONE openURL call whose URL
			// is the bounded composition — mailto: + the DEV-pinned recipient
			// constant (never user-derived; the recipient's own byte pin rides
			// the DEV verification artifact), no "?"-query extras, no form.
			expect(openURLSpy).toHaveBeenCalledTimes(1);
			const url = openURLSpy.mock.calls[0]?.[0] ?? "";
			expect(url).toMatch(MAILTO_SHAPE);
			expect(url.includes("?")).toBe(false);
			expect(screen.queryByRole("textbox")).toBeNull();
			// The DEV-constant byte pin (the recorded 7.6 carry: the recipient is
			// RELEASE/STORE-CONFIG data — DEV-pinned in the page source beside the
			// 7.4 auto-revert constant precedent and recorded as
			// release-config-bound in the implementation record; NEVER an en.ts
			// cell — CPIN-7.6b pins the strings-table negative).
			const boundPageSource = readFileSync(join(__dirname, "settings.tsx"), "utf8");
			expect(boundPageSource).toContain('FEEDBACK_MAILTO_RECIPIENT = "feedback@example.com"');
			view.unmount();
		} finally {
			openURLSpy.mockRestore();
		}
	});

	test("7.6-COMP-001 W46-12 [P0] fire-and-forget: the handoff composes NO page state (no spinner, no State E, no overlay, no epoch bump, no write-token acquisition, no navigation, no persisted effect) — RED: the planned section-4 control does not render yet", async () => {
		const openURLSpy = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
		try {
			const fake = makeFakeMeta();
			mountRuntime(fake);
			const view = render(<Settings />);
			await act(async () => {});
			// The landed stateless instant-handoff control.
			await user().press(screen.getByRole("link", { name: FEEDBACK_LABEL }));
			await act(async () => {});
			// PLANNED CONTRACT (binds at DEV): the page state is untouched.
			expect(openURLSpy).toHaveBeenCalledTimes(1);
			expect(screen.UNSAFE_queryAllByType(ActivityIndicator as never).length).toBe(0);
			expect(screen.queryByText(RESTORE_GATE_TITLE)).toBeNull();
			expect(fake.sets).toEqual([]);
			expect(mockGetSnapshotWriterRuntime).not.toHaveBeenCalled();
			expect(__control.calls).toEqual([]);
			view.unmount();
		} finally {
			openURLSpy.mockRestore();
		}
	});

	test("7.6-COMP-001 W46-13 [P0] states + liveness: default/pressed ONLY in every state (A/B/E + gate/C/D) — never loading, never disabled, never a spinner on the link; the tap stays live in State E where the write controls are inert — RED: the planned section-4 control does not render yet", async () => {
		const openURLSpy = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
		try {
			// State A: the link renders, live, never disabled.
			mountRuntime(makeFakeMeta());
			const stateA = render(<Settings />);
			await act(async () => {});
			// The landed always-live control.
			const linkA = screen.getByRole("link", { name: FEEDBACK_LABEL });
			const disabledA = (linkA.props.accessibilityState as { disabled?: boolean } | undefined)
				?.disabled;
			expect(disabledA ?? false).toBe(false);
			stateA.unmount();
			runtimeAccess.setStoreRuntime(null);
			// State B: identical presence.
			mountRuntime(
				makeFakeMeta({
					[KEY_FOLDER_REFERENCE]: STORED_REFERENCE_JSON,
					[KEY_LAST_TIMESTAMP]: COMMITTED_TIMESTAMP,
					[KEY_AUTO_CONFIGURED]: "1",
				}),
			);
			const stateB = render(<Settings />);
			await act(async () => {});
			expect(screen.getByRole("link", { name: FEEDBACK_LABEL })).toBeTruthy();
			stateB.unmount();
			runtimeAccess.setStoreRuntime(null);
			// State E: the write control spins; the link stays LIVE — a press
			// still hands off (the stateless intent is never an inert arm).
			mountRuntime(makeFakeMeta());
			const heldPicker = deferredOutcome<FolderPickerOutcome>();
			armPickerSequence([heldPicker.promise]);
			const stateE = render(<Settings />);
			await act(async () => {});
			await user().press(screen.getByRole("button", { name: CHOOSE_CTA }));
			await act(async () => {});
			expect(screen.UNSAFE_queryAllByType(ActivityIndicator as never).length).toBeGreaterThan(0);
			await user().press(screen.getByRole("link", { name: FEEDBACK_LABEL }));
			await act(async () => {});
			expect(openURLSpy).toHaveBeenCalledTimes(1);
			stateE.unmount();
			heldPicker.resolve({ granted: false });
			runtimeAccess.setStoreRuntime(null);
			// The gate overlay: the link stays present + live beneath.
			mountRuntime(makeFakeMeta());
			armRestoreFlowDouble([
				{ outcome: "gate", currentCount: 3, fileCount: 2, backupDate: GATE_DATE },
			]);
			const gateState = render(<Settings />);
			await act(async () => {});
			await user().press(screen.getByRole("button", { name: RESTORE_CTA_LABEL }));
			await act(async () => {});
			expect(screen.queryByText(RESTORE_GATE_TITLE)).not.toBeNull();
			await user().press(screen.getByRole("link", { name: FEEDBACK_LABEL }));
			await act(async () => {});
			expect(openURLSpy).toHaveBeenCalledTimes(2);
			gateState.unmount();
		} finally {
			openURLSpy.mockRestore();
		}
	});

	test("7.6-COMP-001 W46-14 [P0] the calm arm: a rejected openURL promise (no mail app / scheme unhandled) → the CALM SILENT arm — zero error surface, zero announcement, zero toast, zero ERR code — and the control stays live for the next tap — RED: the planned section-4 control does not render yet", async () => {
		const openURLSpy = jest
			.spyOn(Linking, "openURL")
			.mockRejectedValue(new Error("no mail app installed"));
		try {
			mountRuntime(makeFakeMeta());
			const announceSpy = jest
				.spyOn(AccessibilityInfo, "announceForAccessibility")
				.mockImplementation(() => undefined);
			try {
				const view = render(<Settings />);
				await act(async () => {});
				// The landed control starts the calm arm.
				await user().press(screen.getByRole("link", { name: FEEDBACK_LABEL }));
				await act(async () => {});
				// PLANNED CONTRACT (binds at DEV): the rejected handoff is CALM.
				expect(openURLSpy).toHaveBeenCalledTimes(1);
				expect(screen.queryByText(FAILURE_REASON)).toBeNull();
				expect(screen.queryByText(RESTORE_FAILURE_TITLE)).toBeNull();
				expect(screen.queryByText(/ERR_/)).toBeNull();
				expect(announceSpy).not.toHaveBeenCalled();
				// The control stays live for the next tap.
				await user().press(screen.getByRole("link", { name: FEEDBACK_LABEL }));
				await act(async () => {});
				expect(openURLSpy).toHaveBeenCalledTimes(2);
				view.unmount();
			} finally {
				announceSpy.mockRestore();
			}
		} finally {
			openURLSpy.mockRestore();
		}
	});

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

	test("7.6-COMP-001 W46-16 [P0] the privacy statement renders VERBATIM ('This app collects no data. Everything stays on your device and in your backup folder.' — spec L187 = L256 OBJ-5.1-10, text-md/weight 400, no em dash in these bytes) — RED: the section-4 statement is absent", async () => {
		mountRuntime(makeFakeMeta());
		const view = render(<Settings />);
		await act(async () => {});
		// The landed statement renders the frozen bytes verbatim.
		expect(screen.queryByText(ABOUT_PRIVACY_STATEMENT)).not.toBeNull();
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

	test("7.6-COMP-001 W46-19 [P0] remediation wave 1 (ax-1 class fix): every section label exposes the screen-reader header role — getAllByRole('header') resolves each label by its frozen bytes EXACTLY once, each positioned before its section's first content text, in EVERY state (A/B/E render the section labels; the gate/C/D overlays replace sections 2–3 so ONLY the panel title + ABOUT carry the role there; spec 5.1 L233 discipline — the DS SectionLabel role the page's byte-frozen labels now carry page-locally) — plant-verified non-vacuous (the W46-4 planted-probe precedent)", async () => {
		// State A: all three section labels resolve as headers, in order.
		mountRuntime(makeFakeMeta());
		const stateA = render(<Settings />);
		await act(async () => {});
		expect(screen.getAllByRole("header", { name: SECTION_LABEL })).toHaveLength(1);
		expect(screen.getAllByRole("header", { name: EXPORT_SECTION_LABEL })).toHaveLength(1);
		expect(screen.getAllByRole("header", { name: ABOUT_SECTION_LABEL })).toHaveLength(1);
		assertLabelBeforeContent76(SECTION_LABEL, HEADLINE);
		assertLabelBeforeContent76(EXPORT_SECTION_LABEL, EXPORT_CTA_LABEL);
		assertLabelBeforeContent76(ABOUT_SECTION_LABEL, ABOUT_PRIVACY_STATEMENT);
		stateA.unmount();
		runtimeAccess.setStoreRuntime(null);
		// State B: the AUTOMATIC BACKUP label is REPLACED by the status row (the
		// FR-45 no-restatement contract) — EXPORT + ABOUT carry the role.
		mountRuntime(
			makeFakeMeta({
				[KEY_FOLDER_REFERENCE]: STORED_REFERENCE_JSON,
				[KEY_LAST_TIMESTAMP]: COMMITTED_TIMESTAMP,
				[KEY_AUTO_CONFIGURED]: "1",
			}),
		);
		const stateB = render(<Settings />);
		await act(async () => {});
		expect(screen.queryAllByRole("header", { name: SECTION_LABEL })).toHaveLength(0);
		expect(screen.getAllByRole("header", { name: EXPORT_SECTION_LABEL })).toHaveLength(1);
		expect(screen.getAllByRole("header", { name: ABOUT_SECTION_LABEL })).toHaveLength(1);
		assertLabelBeforeContent76(EXPORT_SECTION_LABEL, EXPORT_CTA_LABEL);
		assertLabelBeforeContent76(ABOUT_SECTION_LABEL, ABOUT_PRIVACY_STATEMENT);
		stateB.unmount();
		runtimeAccess.setStoreRuntime(null);
		// State E (the spinner on the invoked write control): the section labels
		// keep the role through the busy swap.
		mountRuntime(makeFakeMeta());
		const heldPicker = deferredOutcome<FolderPickerOutcome>();
		armPickerSequence([heldPicker.promise]);
		const stateE = render(<Settings />);
		await act(async () => {});
		await user().press(screen.getByRole("button", { name: CHOOSE_CTA }));
		await act(async () => {});
		expect(screen.getAllByRole("header", { name: SECTION_LABEL })).toHaveLength(1);
		expect(screen.getAllByRole("header", { name: EXPORT_SECTION_LABEL })).toHaveLength(1);
		expect(screen.getAllByRole("header", { name: ABOUT_SECTION_LABEL })).toHaveLength(1);
		stateE.unmount();
		heldPicker.resolve({ granted: false });
		runtimeAccess.setStoreRuntime(null);
		// The gate overlay: sections 2–3 are REPLACED — the panel title + ABOUT
		// carry the role; the section-label headers are absent with their
		// sections.
		mountRuntime(makeFakeMeta());
		armRestoreFlowDouble([
			{ outcome: "gate", currentCount: 3, fileCount: 2, backupDate: GATE_DATE },
		]);
		const gateState = render(<Settings />);
		await act(async () => {});
		await user().press(screen.getByRole("button", { name: RESTORE_CTA_LABEL }));
		await act(async () => {});
		expect(screen.getAllByRole("header", { name: RESTORE_GATE_TITLE })).toHaveLength(1);
		expect(screen.queryAllByRole("header", { name: SECTION_LABEL })).toHaveLength(0);
		expect(screen.queryAllByRole("header", { name: EXPORT_SECTION_LABEL })).toHaveLength(0);
		expect(screen.getAllByRole("header", { name: ABOUT_SECTION_LABEL })).toHaveLength(1);
		assertLabelBeforeContent76(ABOUT_SECTION_LABEL, ABOUT_PRIVACY_STATEMENT);
		gateState.unmount();
		runtimeAccess.setStoreRuntime(null);
		// The State C success overlay: the success title + ABOUT carry the role.
		mountRuntime(makeFakeMeta());
		armRestoreFlowDouble(
			[{ outcome: "gate", currentCount: 3, fileCount: 2, backupDate: GATE_DATE }],
			[{ outcome: "succeeded", restoredCount: 2 }],
		);
		const successState = render(<Settings />);
		await act(async () => {});
		await user().press(screen.getByRole("button", { name: RESTORE_CTA_LABEL }));
		await act(async () => {});
		await user().press(screen.getByRole("button", { name: RESTORE_GATE_CONFIRM }));
		await act(async () => {});
		expect(screen.getAllByRole("header", { name: RESTORE_SUCCESS_TITLE })).toHaveLength(1);
		expect(screen.getAllByRole("header", { name: ABOUT_SECTION_LABEL })).toHaveLength(1);
		successState.unmount();
		runtimeAccess.setStoreRuntime(null);
		// The State D invalid overlay: the failure title + ABOUT carry the role.
		mountRuntime(makeFakeMeta());
		armRestoreFlowDouble([{ outcome: "invalid", reasonKey: "settingsRestoreFailureReason" }]);
		const invalidState = render(<Settings />);
		await act(async () => {});
		await user().press(screen.getByRole("button", { name: RESTORE_CTA_LABEL }));
		await act(async () => {});
		expect(screen.getAllByRole("header", { name: RESTORE_FAILURE_TITLE })).toHaveLength(1);
		expect(screen.getAllByRole("header", { name: ABOUT_SECTION_LABEL })).toHaveLength(1);
		invalidState.unmount();
	});

	test("7.6-COMP-001 W46-20 [P0] remediation wave 1 (ca-1/sa-1 class fix): a $-bearing OS folder display name composes VERBATIM at BOTH status-row fills — the VISIBLE row's 'Folder: {name}' fill and the SR utterance's folder segment over the change-commit path — never a String.replace replacement-pattern expansion ($&, $`, $', $$); the frozen announcement shape holds around the verbatim fill", async () => {
		// The $-bearing name exercises the WHOLE replacement-pattern class in
		// one byte string (every member of $&, $`, $', $$ would mangle under a
		// string replacement).
		const dollarName = "Backup $& $` $' $$";
		const dollarReference = JSON.stringify({
			platform: "android-saf",
			uri: "content://com.android.externalstorage.documents/tree/primary%3ADollarBackups",
			displayName: dollarName,
		});
		// The VISIBLE row (State B mounts from the stored reference): the name
		// is inserted verbatim, never pattern-expanded.
		mountRuntime(
			makeFakeMeta({
				[KEY_FOLDER_REFERENCE]: dollarReference,
				[KEY_LAST_TIMESTAMP]: COMMITTED_TIMESTAMP,
				[KEY_AUTO_CONFIGURED]: "1",
			}),
		);
		const stateB = render(<Settings />);
		await act(async () => {});
		expect(screen.queryByText(`Folder: ${dollarName}`)).not.toBeNull();
		stateB.unmount();
		runtimeAccess.setStoreRuntime(null);
		// The SR utterance (the change-commit path composes through the pure
		// module): the SAME verbatim discipline over the committed truth.
		mountRuntime(
			makeFakeMeta({
				[KEY_FOLDER_REFERENCE]: STORED_REFERENCE_JSON,
				[KEY_LAST_TIMESTAMP]: COMMITTED_TIMESTAMP,
				[KEY_AUTO_CONFIGURED]: "1",
			}),
		);
		armPickerSequence([
			Promise.resolve({
				granted: true,
				reference: {
					platform: "android-saf",
					uri: "content://com.android.externalstorage.documents/tree/primary%3ADollarBackups",
					displayName: dollarName,
				},
			}),
		]);
		mockVerifySnapshotTargetOwnership.mockResolvedValue({ status: "clear" });
		mockRunRoundTripProof.mockResolvedValue({ status: "proven" });
		mockGetSnapshotWriterRuntime.mockReturnValue({
			enqueue: jest.fn(
				async (): Promise<SnapshotWriteResult> => ({
					status: "committed",
					timestamp: CHANGE_COMMITTED_TIMESTAMP,
				}),
			),
		} as never);
		mockDecideSetupOutcome.mockImplementation(
			(_attempt: SetupAttempt): SetupDecision => ({
				arm: "configured",
				timestamp: CHANGE_COMMITTED_TIMESTAMP,
			}),
		);
		const announceSpy = jest
			.spyOn(AccessibilityInfo, "announceForAccessibility")
			.mockImplementation(() => undefined);
		try {
			const view = render(<Settings />);
			await act(async () => {});
			await user().press(screen.getByRole("button", { name: CHANGE_LABEL }));
			await act(async () => {});
			expect(announceSpy).toHaveBeenCalledTimes(1);
			const utterance = announceSpy.mock.calls[0]?.[0] ?? "";
			// The frozen announcement shape holds AROUND the verbatim fill:
			// word-only title, colon-free relative segment with the committed
			// clock, folder segment ending in the EXACT $-bearing bytes.
			expect(utterance.startsWith("Backed up. Last backup ")).toBe(true);
			expect(utterance.endsWith(`Folder: ${dollarName}`)).toBe(true);
			expect(utterance).not.toContain("✓");
			expect(utterance).not.toContain("Last backup:");
			// The visible row rides the committed truth with the same verbatim
			// fill (both fills share the class fix).
			expect(screen.queryByText(`Folder: ${dollarName}`)).not.toBeNull();
			view.unmount();
		} finally {
			announceSpy.mockRestore();
		}
	});
});
