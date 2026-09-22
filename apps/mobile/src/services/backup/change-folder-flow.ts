// Story 7.3 (FR-44/FR-45; the change-folder trigger) — the change flow is the
// 7.1 setup pipeline RE-INVOKED from State B against the NEW folder. Replaces
// the ATDD RED scaffold stub (scaffold-correction convention: replaced, never
// extended — the draft-payload precedent; the retained sentinel below keeps
// the committed red arms' shims loading byte-green).
//
// Contract (test-design-story-7-3 §7.3-UNIT-001 R31-1…6 + §7.3-UNIT-004
// H31-1…7; the story's C1–C4 rows consumed onto the T-Q1…T-Q7 spine): one
// mechanism, zero forks — the flow consumes the verified engine seams
// UNCHANGED (never re-declared): `isWellFormedFolderReference` (the exact-shape
// predicate) + `verifySnapshotTargetOwnership` BEFORE any proof/snapshot write
// (a foreign occupant refuses honestly with ZERO deletes/overwrites; a
// parseable app-owned envelope is a sanctioned replace target) +
// `runRoundTripProof` re-run against the NEW folder BEFORE any configure
// (contract 11) + enqueue `{folderReference: <new reference>}` (the SETUP
// bookkeeping shape — NEVER the 7.2 timestamp-only shape) into the writer
// instance bound by the composition root (THE `getSnapshotWriterRuntime()`
// process-level instance — ST31-3: no page names a per-press queue factory) +
// `decideSetupOutcome` with the SAME attempt-record mapping the page's
// `toAttempt` implements (consumed UNCHANGED — the State-A fallback commit is
// setup-only semantics and never clobbers a configured State B). The flow
// constructs a file port ONLY for the NEW reference — the OLD folder is
// STRUCTURALLY invisible (no port, no delete, no write, no read: E7-R05
// "verified, not deleted").
//
// Purity holds (ST31/ST1 fences): copy-free / store-free / RN-free / IO-free —
// the module imports only backup services modules and adds NO copy (the frozen
// failure reason rides the decision seam's CELL REFERENCE). The commit arms
// carry no display state: the page owns the epoch/`cancelled` suppression and
// the composed announcement (the flow never speaks).

import { verifySnapshotTargetOwnership } from "./ownership.ts";
import type {
	BackupClock,
	BackupFolderReference,
	FileSystemPort,
	FolderPickerPort,
	MetaBookkeepingPort,
	SnapshotRecordMeta,
	SnapshotSerializer,
} from "./ports.ts";
import { isWellFormedFolderReference } from "./ports.ts";
import type { SnapshotWriterCore } from "./queue.ts";
import { runRoundTripProof } from "./round-trip.ts";
import {
	decideSetupOutcome,
	SETUP_FAILURE_REASON_KEY,
	type SetupAttempt,
	type SetupDecision,
} from "./setup-decisions.ts";

/**
 * The retained scaffold sentinel (the ports.ts marker convention): the
 * committed red arms' `plannedChangeCall` shims match errors against it and
 * convert scaffold-marker rejections into expected-vs-received REDs.
 * Post-implementation no production path produces it.
 */
export const CHANGE_FOLDER_SCAFFOLD_MARKER = "NOT-IMPLEMENTED (Story 7.3 ATDD scaffold)";

/**
 * The change trigger's commit arms (the C1→C4 rows' page mapping):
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
 * The change-folder trigger (C1→C4 over the CONSUMED T-Q1…T-Q7 spine):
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

/** The ONE honest failed arm (the frozen-reason CELL REFERENCE; manual retry only). */
function failedHeld(): ChangeFolderCommit {
	return { arm: "failed-held", reasonKey: SETUP_FAILURE_REASON_KEY, autoRetry: false };
}

/**
 * The SAME attempt-record mapping the page's `toAttempt` implements (consumed
 * UNCHANGED): a committed result is the all-committed attempt; a failed result
 * carries `bookkeeping: {committed: false}` only when the failure step WAS the
 * bookkeeping (post-rename residual class), `null` otherwise.
 */
function toAttempt(
	picker: Extract<Awaited<ReturnType<FolderPickerPort["pickFolder"]>>, { granted: true }>,
	proof: Awaited<ReturnType<typeof runRoundTripProof>>,
	result: Awaited<ReturnType<SnapshotWriterCore["enqueue"]>>,
): SetupAttempt {
	if (result.status === "committed") {
		return {
			picker,
			proof,
			snapshot: { committed: true, timestamp: result.timestamp },
			bookkeeping: { committed: true },
		};
	}
	return {
		picker,
		proof,
		snapshot: { committed: false },
		bookkeeping: result.failedStep === "bookkeeping" ? { committed: false } : null,
	};
}

/**
 * The change-aware commit mapping over the consumed decision seam: configured →
 * the C3 commit (the NEW reference + the committed write's timestamp); every
 * failure → the ONE failed-held arm; `canceled` maps to the silent-remain arm
 * honestly (unreachable past the granted gate — the mapping stays total).
 */
function toChangeCommit(
	decision: SetupDecision,
	reference: BackupFolderReference | null,
): ChangeFolderCommit {
	if (decision.arm === "configured" && reference !== null) {
		return { arm: "committed", reference, timestamp: decision.timestamp };
	}
	if (decision.arm === "canceled") {
		return { arm: "canceled-remain" };
	}
	return failedHeld();
}

export function createChangeFolderFlow(deps: ChangeFolderFlowDeps): ChangeFolderFlow {
	// The generalized re-entry guard (C2/H31-2): the ONE in-flight run's
	// promise; a repeat trigger settles with its outcome — no second picker
	// invocation, no second pipeline, no second enqueue. Released on EVERY
	// settle path (H31-5); the release rides the settlement order so a caller
	// resuming after the await observes the released guard.
	let inFlight: Promise<ChangeFolderCommit> | null = null;

	async function runPipeline(): Promise<ChangeFolderCommit> {
		try {
			const outcome = await deps.picker.pickFolder();
			// Canceled picker: the silent no-op arm (UX-DR8) — picker dismissal
			// happens BEFORE any enqueue, zero writes, nothing announced.
			if (!outcome.granted) {
				return { arm: "canceled-remain" };
			}
			// The exact-shape validation (S01-4): a grant that yielded no persisted
			// permission, or a stray/malformed reference shape, refuses honestly —
			// ZERO enqueues, zero file-port bindings, the old configuration intact.
			if (!isWellFormedFolderReference(outcome.reference)) {
				return toChangeCommit(
					decideSetupOutcome({ picker: outcome, proof: null, snapshot: null, bookkeeping: null }),
					null,
				);
			}
			const reference = outcome.reference;
			// ONE file port — bound for the NEW reference only (the OLD folder is
			// structurally invisible: no port, no delete, no write, no read).
			const filePort = deps.buildFilePort(reference);
			// The pre-existence ownership guard BEFORE any proof/snapshot write: a
			// foreign occupant refuses honestly (frozen reason, zero deletes, zero
			// overwrites); a parseable app-owned envelope is a sanctioned replace
			// target (the guard only ever reads).
			const ownership = await verifySnapshotTargetOwnership(filePort);
			if (ownership.status === "foreign") {
				return toChangeCommit(
					decideSetupOutcome({ picker: outcome, proof: null, snapshot: null, bookkeeping: null }),
					reference,
				);
			}
			// The proof re-runs against the NEW folder BEFORE any configure
			// (contract 11: every folder acquisition proves itself).
			const proof = await runRoundTripProof(filePort);
			if (proof.status !== "proven") {
				// A proof failure never reaches the writer — nothing is enqueued.
				return toChangeCommit(
					decideSetupOutcome({ picker: outcome, proof, snapshot: null, bookkeeping: null }),
					reference,
				);
			}
			// The write rides THE bound writer instance with ports bound PER ENQUEUE
			// — the SETUP bookkeeping shape `{folderReference: <new reference>}`
			// (the reference/flag/timestamp legs run; timestamp refreshed ONLY by
			// the committed bookkeeping, LAST in the wave-1 order). The queued job
			// reads the store at ITS run time (never a captured payload).
			const result = await deps.writer.enqueue(
				{
					readEntries: deps.readEntries,
					serialize: deps.serialize,
					filePort,
					meta: deps.meta,
					clock: deps.clock,
					readRecordMeta: deps.readRecordMeta,
				},
				{ folderReference: reference },
			);
			return toChangeCommit(decideSetupOutcome(toAttempt(outcome, proof, result)), reference);
		} catch {
			// Any unexpected failure lands on the ONE honest failed arm (never a
			// crash, never a fabricated commit); the old configuration stays
			// persisted and the page holds State B for MANUAL retry only.
			return failedHeld();
		}
	}

	return {
		beginChange(): Promise<ChangeFolderCommit> {
			if (inFlight !== null) {
				// The repeat trigger settles with the ONE in-flight run's outcome —
				// the busy control is the guard, never a disabled state.
				return inFlight;
			}
			const run = runPipeline();
			inFlight = run;
			// Release on EVERY settle path; the release reaction is registered
			// before any awaiting caller's, so a caller resuming after the settle
			// observes the open guard (H31-5).
			void run.then(
				() => {
					if (inFlight === run) inFlight = null;
				},
				() => {
					if (inFlight === run) inFlight = null;
				},
			);
			return run;
		},
		isChangeInFlight(): boolean {
			return inFlight !== null;
		},
	};
}
