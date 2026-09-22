// Story 7.3 ATDD RED scaffold — fail-closed NOT-IMPLEMENTED stub (the ports.ts
// SCAFFOLD_MARKER_PREFIX marker convention; the draft-payload RED-scaffold
// precedent). The planned change-folder flow is Story 7.3 DEV's surface: the
// red arms' `plannedChangeCall` shims match this recorded marker and convert
// scaffold-marker rejections into expected-vs-received REDs (expected planned
// change-folder behavior, received the NOT-IMPLEMENTED marker). The DEV leaf
// REPLACES this stub — scaffold-correction convention: replaced, never
// extended — and carries any shape correction with a recorded reason
// (module/file names are the test brief's binding plan, final at
// implementation).
//
// PLANNED SURFACE (the brief's binding plan; test-design-story-7-3
// §7.3-UNIT-001 R31-1…6 + §7.3-UNIT-004 H31-1…7): the change-folder trigger is
// the 7.1 setup pipeline RE-INVOKED from State B — one mechanism, no second
// pipeline. The flow consumes the verified engine seams UNCHANGED (never
// re-declared): `isWellFormedFolderReference` (the exact-shape predicate) +
// `verifySnapshotTargetOwnership` BEFORE any proof/snapshot write (a foreign
// occupant refuses honestly; a parseable app-owned envelope is a sanctioned
// replace target) + `runRoundTripProof` re-run against the NEW folder BEFORE
// any configure (contract 11) + enqueue `{folderReference: <new reference>}`
// (the SETUP bookkeeping shape — NEVER the 7.2 timestamp-only shape) into THE
// `getSnapshotWriterRuntime()` instance bound by the composition root
// (ST31-3: the page never names a per-press queue factory) +
// `decideSetupOutcome` with the SAME attempt-record mapping the page's
// `toAttempt` implements (consumed UNCHANGED — the State-A fallback commit is
// setup-only semantics and never clobbers a configured State B). The flow
// constructs a file port ONLY for the NEW reference — the OLD folder is
// STRUCTURALLY invisible (no port, no delete, no write, no read: E7-R05
// "verified, not deleted").
//
// Purity holds from scaffold time (ST31/ST1 fences): copy-free / store-free /
// RN-free / IO-free — the module imports only backup services modules and adds
// NO copy (the frozen failure reason rides the decision seam's CELL REFERENCE).

import type {
	BackupClock,
	BackupFolderReference,
	FileSystemPort,
	FolderPickerPort,
	MetaBookkeepingPort,
	SnapshotRecordMeta,
	SnapshotSerializer,
} from "./ports.ts";
import type { SnapshotWriterCore } from "./queue.ts";
import type { SETUP_FAILURE_REASON_KEY } from "./setup-decisions.ts";

/**
 * The recorded scaffold sentinel (the ports.ts marker convention): every red
 * arm matches errors against it and converts them into expected-vs-received
 * REDs. Post-implementation no production path produces it.
 */
export const CHANGE_FOLDER_SCAFFOLD_MARKER = "NOT-IMPLEMENTED (Story 7.3 ATDD scaffold)";

/**
 * The change trigger's commit arms (planned contract, the C1→C4 rows' page
 * mapping; names final at implementation):
 * - `canceled-remain`: picker dismissed BEFORE any enqueue — the silent no-op
 *   that REMAINS State B (UX-DR8; zero writes, zero announcements).
 * - `failed-held`: the ONE inline failed arm with the frozen-reason CELL
 *   REFERENCE (`autoRetry: false`) — State B is HELD (the old folder reference
 *   + timestamp stay configured and displayed; manual retry only).
 * - `committed`: the write committed in the NEW folder — the page commits the
 *   NEW display name + the committed timestamp (the ONE composed announcement
 *   from the existing frozen cells is the page's; the flow never speaks).
 */
export type ChangeFolderCommit =
	| { arm: "canceled-remain" }
	| { arm: "failed-held"; reasonKey: typeof SETUP_FAILURE_REASON_KEY; autoRetry: false }
	| { arm: "committed"; reference: BackupFolderReference; timestamp: string };

/**
 * The flow's injected seams (bound by the composition root from the CONSUMED
 * bindings; injected doubles in the red arms): the change picker, the file-port
 * factory that binds ONLY the NEW folder's port, THE process-level writer
 * instance (`getSnapshotWriterRuntime()` — the enqueue binds ports PER ENQUEUE
 * inside the flow), and the enqueue ports' run-time seams.
 */
export type ChangeFolderFlowDeps = {
	/** The change trigger's folder picker (platform binding in the page). */
	picker: FolderPickerPort;
	/** Binds the NEW folder's file port only — never a port for the OLD folder. */
	buildFilePort: (reference: BackupFolderReference) => FileSystemPort;
	/** THE process-level snapshot writer (never a per-press factory, ST31-3). */
	writer: SnapshotWriterCore;
	/** The run-time snapshot entry read seam (read WHEN THE JOB RUNS). */
	readEntries: () => Promise<readonly unknown[]>;
	/** The locked 7.1 deterministic serializer. */
	serialize: SnapshotSerializer["serialize"];
	/** The run-time record-owned meta reader for the snapshot envelope. */
	readRecordMeta: () => Promise<SnapshotRecordMeta>;
	/** `StoreRuntime.meta` direct-PK bookkeeping seam (never the store FIFO). */
	meta: MetaBookkeepingPort;
	/** The ISO 8601 UTC clock (the engine's exportedAt + bookkeeping value). */
	clock: BackupClock;
};

/**
 * The planned change-folder trigger (C1→C4 over the CONSUMED T-Q1…T-Q7 spine):
 * `beginChange()` runs the setup pipeline order byte-equivalent to setup
 * (picker → exact-shape validation → ownership verify → round-trip proof →
 * enqueue the SETUP bookkeeping shape → decideSetupOutcome) with the
 * change-aware commit arms; the re-entry guard is GENERALIZED (a repeat press
 * during a run starts no second pipeline and settles with the in-flight run's
 * outcome — the busy control stays visible + live, NEVER a disabled state);
 * leaving the page never cancels an in-flight run; a superseded epoch's late
 * commit changes nothing visible (the page's epoch pattern is consumed).
 */
export type ChangeFolderFlow = {
	beginChange(): Promise<ChangeFolderCommit>;
	/** Guard observation (C2/H31-2): true while a change run is in flight. */
	isChangeInFlight(): boolean;
};

/** The ONE fail-closed scaffold behavior: every planned call rejects the marker. */
function scaffoldRejection(planned: string): Promise<never> {
	return Promise.reject(
		new Error(
			`${CHANGE_FOLDER_SCAFFOLD_MARKER}: ${planned} — the change-folder flow is Story 7.3 DEV's surface (the red arms carry the planned contract; the DEV leaf replaces this stub, never extends it).`,
		),
	);
}

export function createChangeFolderFlow(_deps: ChangeFolderFlowDeps): ChangeFolderFlow {
	return {
		beginChange(): Promise<ChangeFolderCommit> {
			return scaffoldRejection(
				"beginChange() planned C1 pipeline (picker → validation → ownership verify → round-trip proof → SETUP-shape enqueue → decideSetupOutcome) with the change-aware commit arms + the generalized re-entry guard",
			);
		},
		isChangeInFlight(): boolean {
			// Fail-closed-honest: no run can start from this stub, so none is in
			// flight (the guard is OPEN; the planned arms observe it post-replacement).
			return false;
		},
	};
}
