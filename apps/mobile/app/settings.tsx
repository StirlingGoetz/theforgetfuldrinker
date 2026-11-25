import { colors, platformConstants, spacing, typeScale } from "@forgetfuldrinker/design-tokens";
import { CtaButton, DrillInHeader } from "@forgetfuldrinker/ui-native";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
	ActivityIndicator,
	Linking,
	Platform,
	Pressable,
	StyleSheet,
	Text,
	View,
} from "react-native";
import { createBackupSnapshotReader } from "../src/data/backup-read.ts";
import { composeBackupLastBackupLine } from "../src/data/backup-relative-date.ts";
import { composeBackupStatusAnnouncement } from "../src/data/backup-relative-date-announcement.ts";
import { composeBackupTimestamp } from "../src/data/backup-timestamp.ts";
import { createStoreQuery, getStoreRuntime } from "../src/data/runtime-access.ts";
import {
	type AnnouncementSerializer,
	createAnnouncementSerializer,
} from "../src/log/announcement-serializer.ts";
import {
	BACKUP_META_KEY_AUTO_CONFIGURED,
	BACKUP_META_KEY_FOLDER_REFERENCE,
	BACKUP_META_KEY_LAST_TIMESTAMP,
	type SnapshotWriteResult,
} from "../src/services/backup/atomicity.ts";
import { decideAutoSnapshotEligibility } from "../src/services/backup/auto-backup-decisions.ts";
import { createPersistedReferenceFilePort } from "../src/services/backup/auto-snapshot.ts";
import type {
	ChangeFolderCommit,
	ChangeFolderFlow,
} from "../src/services/backup/change-folder-flow.ts";
import { createChangeFolderFlow } from "../src/services/backup/change-folder-flow.ts";
import { readConfirmedBackup } from "../src/services/backup/confirmed-backup.ts";
import {
	createAppCacheTemp,
	createManualExporter,
	type ManualExporter,
	shareSnapshotFileViaOS,
} from "../src/services/backup/manual-export.ts";
import { verifySnapshotTargetOwnership } from "../src/services/backup/ownership.ts";
import { createFolderFilePort, createFolderPickerPort } from "../src/services/backup/platform.ts";
import type { BackupFolderReference, FolderPickerOutcome } from "../src/services/backup/ports.ts";
import { isWellFormedFolderReference } from "../src/services/backup/ports.ts";
import {
	RESTORE_GENERIC_REASON_KEY,
	RESTORE_VERSION_REASON_KEY,
	validateSnapshotFile,
} from "../src/services/backup/restore-decisions.ts";
import {
	createRestoreFlow,
	type RestoreFlow,
	type RestorePickOutcome,
} from "../src/services/backup/restore-flow.ts";
import type { RoundTripProofResult } from "../src/services/backup/round-trip.ts";
import { runRoundTripProof } from "../src/services/backup/round-trip.ts";
import {
	readRecordOwnedSnapshotMeta,
	serializeSnapshot,
} from "../src/services/backup/serializer.ts";
import {
	decideSetupOutcome,
	SETUP_FAILURE_REASON_KEY,
	type SetupAttempt,
	type SetupDecision,
} from "../src/services/backup/setup-decisions.ts";
import {
	getSnapshotWriterRuntime,
	observeSnapshotWriterSettlement,
} from "../src/services/backup/writer-runtime.ts";
import { strings } from "../src/strings/en.ts";

// Story 7.1 (FR-41; spec 5.1) — the settings drill-in's section 2: one-time
// backup setup as a PROOF, not a promise (persisted permission → test-file
// round-trip → first full snapshot immediately → State B real timestamp).
// Replaces the 2.4 placeholder body (scaffold-correction convention); the
// DrillInHeader chrome + routing stay byte-identical, outside (tabs). The FULL
// settings page (sections 1/4, page assembly) is 7.6's; post-save automation
// is 7.2's (NO save-hook — the 4.8 emission seam keeps zero consumers). The
// setup button is a user-initiated action (never a proactive prompt — zero-nag
// unchanged); a canceled picker is the silent no-op (UX-DR8); every setup
// failure is the ONE inline ERR_BACKUP_FAILED panel with the frozen reason, the
// button staying live for MANUAL retry only (NFR-9 — the code itself is never
// rendered).
//
// Story 7.4 (FR-46/FR-49; spec 5.1) — 7.4 AMENDS the section partition for
// section 3's EXPORT portion: the `EXPORT / RESTORE` section label renders for
// the FIRST time below section 2 (the set-v-separator-2xl major boundary), with
// the page-local export control (the DS cta-button page-action SECONDARY —
// identical in State A AND State B, never disabled, FR-46) and the transient
// success confirmation ("Copy saved ✓" — shown on the sheet-level shared
// resolution ONLY, ONE polite announcement composing the frozen transient cell,
// auto-reverting after the DEV-pinned constant with no announcement on revert).
// Export works IDENTICALLY with no folder configured and independent of
// automatic backup health: it reads NO backup state whatsoever (no meta
// eligibility read, no folder reference, no writer runtime — it never enqueues
// into getSnapshotWriterRuntime), composes the SAME locked snapshot bytes
// (serializeSnapshot over the dedicated backup-read seam), dispatches its
// run-time entries read through THE StoreRuntime.writeQueue FIFO (the 7.2
// serialization discipline — never a per-tap queue factory), reads the
// record-owned meta DIRECT, and persists NOTHING (an export is NOT a backup
// write). Every non-success outcome — dismissed sheet, rejected promise,
// fail-closed shape, composition failure — lands the SAME calm silent arm
// (UX-DR8; the OS owns the export outcome; NO ERR code exists for the export
// path). A tap during a setup/change State E run is a SILENT no-op (the
// single-operation rule); a repeat tap while an export is in flight is a silent
// no-op (the re-entry guard; the control stays visible + live); a re-tap during
// the transient starts a FRESH export (newest explicit action wins). Leaving the
// page never cancels an in-flight export (fire-and-forget; display commits ride
// the epoch/`cancelled` suppression). Zero telemetry; the control is
// user-initiated — never registered with the zero-nag gate. Restore (OBJ-5.1-09)
// is 7.5's and does NOT render; section 4 (About) stays 7.6's never-rendering.
//
// Remediation wave 1 (setup-retry-second-writer-path / f1 / queue-singleton +
// sp-7-1-foreign-file-overwrite): the setup flow enqueues into THE process-level
// snapshot-writer runtime (`getSnapshotWriterRuntime` — never a per-press queue
// instance), so a second flow can never race the first over the fixed temp/
// final names; and `beginSetup` carries a re-entry guard — a press while a run
// is in flight is a silent no-op (the busy button stays VISIBLE and live —
// never disabled — but re-entry starts no second pipeline; retry after a
// settled failure still works). The pre-existence ownership guard
// (`verifySnapshotTargetOwnership`) runs before any proof/snapshot write: a
// folder already holding a foreign file with one of the app's fixed target
// names fails setup honestly (frozen reason, zero deletes, zero overwrites).
//
// Story 7.3 (FR-44/FR-45): State B gains the page-local quiet `Change folder`
// control (OBJ-5.1-06 — the 7.1 reservation is consumed here) and the change
// trigger is the 7.1 setup pipeline RE-INVOKED from State B through
// `createChangeFolderFlow` (one mechanism, zero forks): canceled picker →
// silent REMAIN State B; failure at any step → the ONE inline panel with the
// frozen reason and State B HELD (the old reference + timestamp stay
// configured and displayed; manual retry only — the setup path's State-A
// fallback commit is setup-only semantics and never clobbers a configured
// State B); success → the NEW display name + committed timestamp through the
// SAME composed status-row announcement. During a run the invoked control
// shows State E (spinner replaces the label; a repeat press is the shared
// re-entry-guard SILENT NO-OP — never an accessibilityState disabled); the
// run start never resets State B to State A; leaving the page does NOT cancel
// an in-flight run (display commits ride the epoch/`cancelled` suppression).
//
// Story 7.5 (FR-47/FR-48; spec 5.1 OBJ-5.1-09/12/13/14/15): section 3 gains
// its RESTORE portion. The `Restore from backup` control (the DS cta-button
// page-action SECONDARY, `space-sm` below export, peer actions, one cluster)
// renders in EVERY state, including all temporary restore overlays, at
// the fixed position, NEVER hidden or disabled (FR-47/AC1); all three entry
// paths (⚙ header, milestone suggestion, empty-catalog restore link) are the
// EXISTING no-param `/settings` surfaces with identical behavior. Tap → the OS
// document picker (the single DEFERRED dynamic-import binding inside
// restore-flow.ts) → the file validated ENTIRELY before any write (the
// consumed restore-decisions seam; the {m} gate count is the only store
// consult, a FIFO queued READ taken AFTER validation) → the confirmation gate
// (the frozen verbatim {m}/{n}/{date} copy; [Restore] commits, [Cancel] is the
// silent zero-write arm) → confirmed: the sentinel-settle drain into THE
// snapshot-writer runtime, the ONE guarded FIFO entries/draft/record-meta
// transaction, the session-external draft discard AFTER acknowledged COMMIT,
// and the actual DATABASE count proof (never a file echo). Only matching proof
// permits verified success and a configured FINAL snapshot (unconfigured → silent end; a
// failed write = the 7.2 silence family). State C composes the DB-count proof
// + "Backup from {date}" + [View my catalog] → /(tabs)/catalog with NO params;
// State D is invalid/proved precommit unchanged ([Try another file] re-opens the picker;
// the version arm carries the founder-ruled reason; ERR_RESTORE_INVALID never
// rendered). Unverified/unknown outcomes have distinct title/body panels,
// existing Catalog/re-pick actions and no unchanged reassurance. During a
// restore run the page is single-operation for write
// actions (spinner on the invoked restore control, other write actions inert)
// while the entry-point controls — Restore and Change folder — never disable:
// a tap during an in-flight write queues behind it with a spinner on the
// tapped control (PRD L612). ONE polite live-region announcement per outcome
// composed from the frozen cells; none on render; the canceled arms silent.
// Zero telemetry; the control is user-initiated — never registered with the
// zero-nag gate. Device OS-picker presentation, native AT, spoken output, and
// representative-ARM evidence stay pending/no-claim.
//
// Remediation wave 1 (7.5 review packet): the single-operation lock is
// OWNERSHIP-based (per-flow tokens — a later-started flow's release can never
// free a still-running flow's lock); a Restore tap during a restore run
// ITSELF queues behind it (restore-queued-behind-restore, the founder-ruled
// entry-point semantics); every deferred auto-start (queued tap starting at a
// settle) is gated on the page-alive ref so a queued-tap-then-unmount never
// opens a ghost OS picker; and the no-runtime restore tap is the clean silent
// no-op (the flow is constructed before any state is armed).

type BackupSectionState =
	| { arm: "state-a"; failed: boolean }
	| { arm: "state-b"; timestamp: string; displayName: string; failed?: boolean };

/**
 * Story 7.5 — the section-3 RESTORE panel arms. The confirmation gate, the
 * verified/invalid/uncertain overlays are TEMPORARY
 * page-local panels that replace the section 2–3 content while the restore
 * control itself stays present beneath (AC1 — never hidden in any state); the
 * panels exit via their primary button or the header back (R14).
 */
type RestorePanel =
	| { kind: "gate"; currentCount: number; fileCount: number; backupDate: string }
	| { kind: "success"; restoredCount: number; backupDate: string }
	| { kind: "invalid"; reasonKey: string }
	| { kind: "unverified" | "unknown" };

/** Defensive narrowing for the decision seam's page-side consumption. */
function isSetupDecision(value: unknown): value is SetupDecision {
	if (typeof value !== "object" || value === null) return false;
	const arm = (value as { arm?: unknown }).arm;
	return arm === "canceled" || arm === "configured" || arm === "failed";
}

function toAttempt(
	picker: Extract<FolderPickerOutcome, { granted: true }>,
	proof: RoundTripProofResult,
	result: SnapshotWriteResult,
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

export default function SettingsScreen() {
	const [state, setState] = useState<BackupSectionState>({ arm: "state-a", failed: false });
	const [busy, setBusy] = useState(false);
	const epochRef = useRef(0);
	const announcerRef = useRef<AnnouncementSerializer | null>(null);
	// Remediation wave 1 (f1 single-operation lock double-release): the page's
	// single-operation lock is OWNERSHIP-based — each flow acquires its OWN
	// token at start and its settle path releases ONLY that token, so a
	// later-started flow's release can never free an earlier still-running
	// flow's lock (the 7.5 pick-settle-to-beginChange bridge legitimately
	// creates concurrent holders; the old shared boolean let the first
	// releasee free the second holder's lock, admitting export/setup taps
	// during the restore write window). Every consumer composes the lock:
	// ANY owner present = the page is locked.
	const writeLockOwnersRef = useRef<Set<object>>(new Set());
	// Story 7.3: ONE change-flow instance per mount (the 7.2 adapter precedent) —
	// the flow owns the generalized re-entry guard; the page's shared guard below
	// keeps a repeat press a SILENT no-op (no second pipeline, no re-application).
	const changeFlowRef = useRef<ChangeFolderFlow | null>(null);
	// Story 7.4: the export state machine — page-local, dies with the mount. The
	// exporter instance is built lazily on the FIRST tap (never on render — the
	// C01-7 no-construction-on-render census), ONE per mount over the
	// boot-scoped singletons; the transient is display-only local state; the
	// re-entry guard keeps a repeat tap a silent no-op; every display commit
	// rides the export epoch (newest explicit action wins; a superseded epoch's
	// late sheet resolution changes nothing visible — X8).
	const [exportTransient, setExportTransient] = useState(false);
	const exporterRef = useRef<ManualExporter | null>(null);
	const exportInFlightRef = useRef(false);
	const exportEpochRef = useRef(0);
	const exportRevertTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	// Story 7.5: the restore state machine — page-local, dies with the mount.
	// The flow instance is built lazily on the FIRST tap (never on render — the
	// C01-7 no-construction-on-render census), ONE per mount over the
	// boot-scoped singletons; the panels are display-only local state; the
	// restore run covers BOTH the pick/validate phase and the confirm/replace
	// phase (the single-operation lock holds across the whole restore
	// operation); every display commit rides the restore epoch (newest explicit
	// action wins; a superseded epoch's late commit changes nothing visible).
	const [restorePanel, setRestorePanel] = useState<RestorePanel | null>(null);
	const [restoreBusy, setRestoreBusy] = useState(false);
	const restoreFlowRef = useRef<RestoreFlow | null>(null);
	const restoreInFlightRef = useRef(false);
	const restoreEpochRef = useRef(0);
	// The founder-ruled entry-point queue-behind semantics (PRD L612): a tap on
	// an entry-point control (Restore, Change folder) during an in-flight write
	// NEVER disables — it queues behind the in-flight write with a spinner on
	// the tapped control; the OTHER write actions stay inert (single-operation).
	// Remediation wave 1 (restore-tap queue-behind): a Restore tap during a
	// restore run ITSELF queues behind it too (restore-queued-behind-restore) —
	// the pick seam is invoked exactly once more after the settle.
	const pendingRestoreRef = useRef(false);
	const pendingChangeRef = useRef(false);
	// Remediation wave 1 (queue-behind post-unmount start): the unmount cleanup
	// sets this ref FALSE before the epoch bumps; every deferred auto-start
	// consumption (the settle drains) consults it and skips the deferred start
	// when the page is gone — a ghost OS picker over a dead page never opens.
	const pageAliveRef = useRef(true);
	const lockGenerationRef = useRef(0);
	const requestReconciliationRef = useRef<() => void>(() => undefined);
	// The gate's backup date is held so the success overlay composes "Backup
	// from {date}" from the SAME accepted file (the proof count is the
	// post-restore DB read; the date is the accepted snapshot's exportedAt).
	const restoreBackupDateRef = useRef<string>("");

	/** Acquire THIS flow's single-operation lock token (the ownership lock). */
	const acquireWriteLock = (): object => {
		const token: object = {};
		writeLockOwnersRef.current.add(token);
		lockGenerationRef.current += 1;
		return token;
	};

	/** Release ONLY the acquired token — never another flow's. */
	const releaseWriteLock = (token: object): void => {
		writeLockOwnersRef.current.delete(token);
	};

	/** The composed single-operation lock: ANY owner present = locked. */
	const isWriteInFlight = (): boolean => writeLockOwnersRef.current.size > 0;

	const getAnnouncer = (): AnnouncementSerializer => {
		if (announcerRef.current === null) {
			announcerRef.current = createAnnouncementSerializer();
		}
		return announcerRef.current;
	};

	useEffect(() => {
		let cancelled = false;
		let readVersion = 0;
		let observation = 1;
		let consumed = 0;
		let opportunity = 1;
		let attempted = 0;
		let inFlight = false;
		const request = (): void => {
			if (
				cancelled ||
				!pageAliveRef.current ||
				inFlight ||
				writeLockOwnersRef.current.size > 0 ||
				consumed >= observation ||
				attempted === opportunity
			)
				return;
			const runtime = getStoreRuntime();
			if (!runtime) return;
			const version = ++readVersion;
			const seen = observation;
			const attempt = opportunity;
			attempted = attempt;
			const epoch = epochRef.current;
			const locks = lockGenerationRef.current;
			inFlight = true;
			const valid = () =>
				!cancelled &&
				pageAliveRef.current &&
				version === readVersion &&
				epoch === epochRef.current &&
				locks === lockGenerationRef.current &&
				!(writeLockOwnersRef.current.size > 0) &&
				runtime === getStoreRuntime() &&
				seen === observation;
			void readConfirmedBackup(runtime.meta)
				.then((derived) => {
					if (!valid()) return;
					consumed = Math.max(consumed, seen);
					if (derived.arm === "state-b")
						setState((previous) => ({
							arm: "state-b",
							timestamp: derived.timestamp,
							displayName: derived.reference.displayName,
							failed: previous.failed === true,
						}));
				})
				.catch(() => {
					// Keep the last confirmed display on an unreadable/invalid observation.
				})
				.finally(() => {
					inFlight = false;
					// An invalidated attempt cannot consume a later event or final release.

					// At most one follow-up for a genuinely newer settlement. Never poll.
					if (opportunity > attempt) request();
				});
		};
		requestReconciliationRef.current = () => {
			opportunity += 1;
			request();
		};
		const unsubscribe = observeSnapshotWriterSettlement?.(() => {
			observation += 1;
			opportunity += 1;
			request();
		});
		request();
		return () => {
			cancelled = true;
			readVersion += 1;
			requestReconciliationRef.current = () => undefined;
			unsubscribe?.();
		};
	}, []);

	useEffect(() => {
		return () => {
			// Remediation wave 1 (queue-behind post-unmount start): the alive gate
			// is cleared BEFORE the epoch bumps — every deferred auto-start
			// consumption consults it and skips the deferred start when the page
			// is gone (the queued entry-point tap never opens a ghost OS picker
			// over a dead page). The in-flight runs themselves are NOT cancelled
			// (the fire-and-forget rule holds; only the DEFERRED starts are gated).
			pageAliveRef.current = false;
			announcerRef.current?.cancel();
			announcerRef.current = null;
			// Story 7.4: leaving the page never cancels an IN-FLIGHT export
			// (fire-and-forget), but its late outcome commits nothing visible and
			// announces nothing (X8): the epoch bump supersedes every pending
			// resolution and the pending revert timer is dropped.
			exportEpochRef.current += 1;
			if (exportRevertTimerRef.current !== null) {
				clearTimeout(exportRevertTimerRef.current);
				exportRevertTimerRef.current = null;
			}
			// Story 7.5: leaving the page never cancels an in-flight restore (the
			// process-level writer/runtime instances coalesce, never race) — the
			// epoch bump supersedes every late commit (nothing surfaces).
			restoreEpochRef.current += 1;
		};
	}, []);

	/**
	 * Remediation wave 1 — the unified settle drain: the queued entry-point
	 * taps (Change folder, Restore) start NOW that the in-flight write settled
	 * (the founder-ruled queue-behind semantics), each begin* re-queuing behind
	 * whatever is still in flight. Skipped entirely when the page is gone (the
	 * alive gate) — the pending queue is cleared instead, so no deferred
	 * auto-start ever opens a picker over an unmounted page.
	 */
	const drainQueuedEntryPoints = (): void => {
		if (!pageAliveRef.current) {
			pendingChangeRef.current = false;
			pendingRestoreRef.current = false;
			return;
		}
		if (pendingChangeRef.current) {
			pendingChangeRef.current = false;
			beginChange();
		}
		if (pendingRestoreRef.current) {
			pendingRestoreRef.current = false;
			beginRestore();
		}
	};

	const announceStateB = (timestamp: string, displayName: string): void => {
		// Story 7.6 DEV Task 3 — the status row reads as ONE announcement in the
		// EXACT frozen format (spec 5.1 L233: "Backed up. Last backup today,
		// 21:14. Folder: {name}"): the word-only title (the ✓ glyph is
		// decorative-adjacent — L234 — the VISIBLE cell keeps it), the
		// COLON-FREE relative segment composed through the existing pure module
		// with the caller-owned relative template, and the folder line (the
		// frozen folder cell's bytes — the composed format is never a seeded
		// en.ts cell, NFR-9). Absent/malformed committed truth never composes
		// (the R01-5 class) — an announcement is never invented from nothing.
		// The VISIBLE row's frozen cells stay byte-green (CPIN-7.1a).
		const utterance =
			composeBackupStatusAnnouncement(timestamp, new Date().toISOString(), displayName, {
				titleWord: STATUS_ANNOUNCEMENT_TITLE_WORD,
				relativeTemplate: STATUS_ANNOUNCEMENT_RELATIVE_TEMPLATE,
				folderTemplate: strings.settingsBackupFolderTemplate,
			}) ?? "";
		if (utterance.length === 0) return;
		getAnnouncer().announce(utterance);
	};

	const applyDecision = (
		epoch: number,
		decision: unknown,
		reference: BackupFolderReference | null,
	): void => {
		if (!pageAliveRef.current || epochRef.current !== epoch) return; // superseded epoch — nothing commits
		setBusy(false);
		if (!isSetupDecision(decision)) {
			setState({ arm: "state-a", failed: true });
			return;
		}
		if (decision.arm === "canceled") return; // silent no-op (unreachable past the short-circuit)
		if (decision.arm === "configured" && reference !== null) {
			setState({
				arm: "state-b",
				timestamp: decision.timestamp,
				displayName: reference.displayName,
				failed: false,
			});
			announceStateB(decision.timestamp, reference.displayName);
			return;
		}
		setState({ arm: "state-a", failed: true });
	};

	const runSetup = async (epoch: number, token: object): Promise<void> => {
		try {
			const picker = createFolderPickerPort();
			const outcome = await picker.pickFolder();
			if (epochRef.current !== epoch) return;
			// Canceled picker: the silent no-op (UX-DR8) — BEFORE any enqueue, no
			// error, no message, no state change beyond leaving State E.
			if (!outcome.granted) {
				if (pageAliveRef.current && epochRef.current === epoch) setBusy(false);
				return;
			}
			// The persisted reference is the ONLY source of State B (S01-4): a grant
			// without a persisted/stray reference is the honest failed arm — the
			// pipeline never runs against a folder we cannot validate.
			if (!isWellFormedFolderReference(outcome.reference)) {
				applyDecision(
					epoch,
					decideSetupOutcome({ picker: outcome, proof: null, snapshot: null, bookkeeping: null }),
					null,
				);
				return;
			}
			const reference = outcome.reference;
			const filePort = createFolderFilePort(reference);
			if (filePort.snapshotDocuments) {
				const runtime = getStoreRuntime();
				if (runtime === null) {
					applyDecision(
						epoch,
						decideSetupOutcome({ picker: outcome, proof: null, snapshot: null, bookkeeping: null }),
						reference,
					);
					return;
				}
				const result = await getSnapshotWriterRuntime().enqueue(
					{
						readEntries: createBackupSnapshotReader(createStoreQuery()).readEntries,
						serialize: serializeSnapshot,
						filePort,
						meta: runtime.meta,
						clock: () => new Date().toISOString(),
						readRecordMeta: () => readRecordOwnedSnapshotMeta(runtime.meta),
						proveFolder: true,
						...(reference.platform === "android-saf"
							? {
									selectedFolderContinuation: Object.freeze({
										kind: "selected-folder" as const,
										reference: Object.freeze({ ...reference }),
									}),
								}
							: {}),
					},
					{ folderReference: reference },
				);
				const proof: RoundTripProofResult =
					result.status === "committed"
						? { status: "proven" }
						: { status: "failed", failedStep: "write", cause: "write-failed" };
				applyDecision(epoch, decideSetupOutcome(toAttempt(outcome, proof, result)), reference);
				return;
			}

			// Remediation wave 1 (sp-7-1-foreign-file-overwrite): the pre-existence
			// ownership guard — a folder already holding a file with one of the
			// app's fixed target names is refused honestly (the frozen reason,
			// zero deletes, zero overwrites) BEFORE any proof/snapshot write; a
			// parseable app-owned snapshot envelope remains a sanctioned replace
			// target.
			const ownership = await verifySnapshotTargetOwnership(filePort);
			if (epochRef.current !== epoch) return;
			if (ownership.status === "foreign") {
				applyDecision(
					epoch,
					decideSetupOutcome({ picker: outcome, proof: null, snapshot: null, bookkeeping: null }),
					reference,
				);
				return;
			}
			// The proof: write → read → delete, each step individually observed.
			const proof = await runRoundTripProof(filePort);
			if (epochRef.current !== epoch) return;
			if (proof.status !== "proven") {
				// A proof failure never reaches the queue — nothing is enqueued.
				applyDecision(
					epoch,
					decideSetupOutcome({ picker: outcome, proof, snapshot: null, bookkeeping: null }),
					reference,
				);
				return;
			}
			const runtime = getStoreRuntime();
			if (runtime === null) {
				applyDecision(
					epoch,
					decideSetupOutcome({
						picker: outcome,
						proof,
						snapshot: { committed: false },
						bookkeeping: null,
					}),
					reference,
				);
				return;
			}
			// First full snapshot, immediately, through THE process-level
			// snapshot-writer runtime (remediation wave 1 — never a per-press queue
			// instance; the FILESYSTEM queue, not the store's FIFO writeQueue; meta
			// bookkeeping rides StoreRuntime.meta directly inside the pipeline).
			const result = await getSnapshotWriterRuntime().enqueue(
				{
					readEntries: createBackupSnapshotReader(createStoreQuery()).readEntries,
					serialize: serializeSnapshot,
					filePort,
					meta: runtime.meta,
					clock: () => new Date().toISOString(),
					readRecordMeta: () => readRecordOwnedSnapshotMeta(runtime.meta),
				},
				{ folderReference: reference },
			);
			if (epochRef.current !== epoch) return;
			applyDecision(epoch, decideSetupOutcome(toAttempt(outcome, proof, result)), reference);
		} catch {
			// Any unexpected failure lands on the ONE honest failed arm (never blank,
			// never a crash); the button stays live for MANUAL retry only.
			if (pageAliveRef.current && epochRef.current === epoch) {
				setBusy(false);
				setState({ arm: "state-a", failed: true });
			}
		} finally {
			// The ownership lock releases ONLY this flow's token on EVERY settle
			// path (decided, canceled, early-returned, or thrown) — retry after a
			// settled run always works, and a later-started flow's lock is never
			// freed by this release (the ownership-token fix).
			releaseWriteLock(token);
			// Story 7.5: a queued entry-point tap starts NOW (the founder-ruled
			// entry-point queue-behind semantics, R13).
			drainQueuedEntryPoints();
			requestReconciliationRef.current();
		}
	};

	const beginSetup = (): void => {
		// Remediation wave 1 re-entry guard: a press while a run is in flight is
		// a silent no-op — the busy button stays visible and live (NEVER disabled),
		// but re-entry starts no second pipeline (the one-writer spine is
		// process-level; the C01-8 epoch arms carry the sanctioned re-pin). Retry
		// after a SETTLED failure still works: the guard releases on every path.
		// The lock is the COMPOSED ownership lock (any flow's token holds it).
		if (isWriteInFlight()) return;
		const token = acquireWriteLock();
		const epoch = ++epochRef.current;
		setBusy(true);
		setState({ arm: "state-a", failed: false });
		void runSetup(epoch, token);
	};

	// ─── Story 7.3: the change-folder trigger (the 7.1 pipeline re-invoked from
	// State B — one mechanism, zero forks; the page owns ONLY the change-aware
	// commit arms, the shared re-entry guard, and the epoch suppression). ───

	const getChangeFlow = (): ChangeFolderFlow => {
		if (changeFlowRef.current === null) {
			// The runtime is non-null whenever State B renders (the change control's
			// only home — State B composes only over a booted store); a null here
			// throws into runChange's honest failed arm, never a crash.
			const runtime = getStoreRuntime();
			if (runtime === null) throw new Error("store runtime unavailable");
			changeFlowRef.current = createChangeFolderFlow({
				// Lazy picker binding: the OS picker port is constructed when the
				// pipeline opens the picker (one port per pipeline, never per press —
				// the C01-7 no-construction-on-render census and W31-4 rapid-press
				// census hold).
				picker: { pickFolder: () => createFolderPickerPort().pickFolder() },
				// The file-port factory binds ONLY the NEW reference's port — the OLD
				// folder is structurally invisible (E7-R05 "verified, not deleted").
				buildFilePort: createFolderFilePort,
				// THE process-level writer consumed at enqueue time — never at mount
				// (C01-7: no construction/enqueue on render), never a per-press
				// factory (ST31-3: the factory tokens are named nowhere here). The
				// observational enqueueCount forwards to the SAME instance (the
				// 7.5 drain's settle-and-recheck loop observes it; the change flow
				// itself never drains).
				writer: {
					enqueue: async (ports, request) =>
						await getSnapshotWriterRuntime().enqueue(ports, request),
					enqueueCount: () => getSnapshotWriterRuntime().enqueueCount(),
				},
				readEntries: createBackupSnapshotReader(createStoreQuery()).readEntries,
				serialize: serializeSnapshot,
				readRecordMeta: () => readRecordOwnedSnapshotMeta(runtime.meta),
				meta: runtime.meta,
				clock: () => new Date().toISOString(),
			});
		}
		return changeFlowRef.current;
	};

	const applyChangeCommit = (epoch: number, commit: ChangeFolderCommit): void => {
		if (!pageAliveRef.current || epochRef.current !== epoch) return; // superseded epoch — nothing commits
		setBusy(false);
		if (commit.arm === "canceled-remain") return; // silent remain (UX-DR8)
		if (commit.arm === "committed") {
			setState({
				arm: "state-b",
				timestamp: commit.timestamp,
				displayName: commit.reference.displayName,
				failed: false,
			});
			announceStateB(commit.timestamp, commit.reference.displayName);
			return;
		}
		// failed-held: the ONE inline panel with the frozen reason and State B
		// HELD — the old reference + timestamp stay configured and displayed;
		// manual retry only; the setup path's State-A fallback commit is
		// setup-only semantics and never clobbers a configured State B.
		setState((prev) =>
			prev.arm === "state-b" ? { ...prev, failed: true } : { arm: "state-a", failed: true },
		);
	};

	const runChange = async (epoch: number, token: object): Promise<void> => {
		try {
			const commit = await getChangeFlow().beginChange();
			applyChangeCommit(epoch, commit);
		} catch {
			// Any unexpected failure lands on the ONE honest failed arm (never
			// blank, never a crash); the button stays live for MANUAL retry only.
			applyChangeCommit(epoch, {
				arm: "failed-held",
				reasonKey: SETUP_FAILURE_REASON_KEY,
				autoRetry: false,
			});
		} finally {
			// The ownership lock releases ONLY this flow's token on EVERY settle
			// path (the change and setup triggers share the composed lock — C2: a
			// press during ANY in-flight run is a silent no-op; a concurrent
			// holder's lock is never freed by this release).
			releaseWriteLock(token);
			// Story 7.5: a queued entry-point tap starts NOW (the founder-ruled
			// entry-point queue-behind semantics, R13).
			drainQueuedEntryPoints();
			requestReconciliationRef.current();
		}
	};

	const beginChange = (): void => {
		// The shared re-entry guard: a press while a run is in flight is a SILENT
		// no-op (the busy control stays visible + live, NEVER an
		// accessibilityState disabled; the guard is the same one beginSetup
		// carries — C2 covers a change tap during a setup run too). The run start
		// NEVER resets State B to State A (the beginSetup hard reset is
		// setup-only semantics); leaving the page does NOT cancel an in-flight
		// run (the flow + THE writer run past the unmount; display commits ride
		// the epoch/`cancelled` suppression).
		// Story 7.5: a Change folder tap while a RESTORE WRITE is in flight
		// (drain/replace/meta/proof — the single-operation window) is NEVER
		// disabled: the entry-point tap QUEUES BEHIND the restore write with a
		// spinner on the tapped control and starts when the restore settles
		// (the founder-ruled PRD L612 semantics; the R13 row).
		if (restoreInFlightRef.current && !pendingChangeRef.current) {
			pendingChangeRef.current = true;
			setBusy(true);
			return;
		}
		if (isWriteInFlight()) return;
		const token = acquireWriteLock();
		const epoch = ++epochRef.current;
		setBusy(true);
		void runChange(epoch, token);
	};

	// ─── Story 7.4: the manual export trigger (section 3, both State A and
	// State B — one mechanism over the consumed seams; the page owns ONLY the
	// trigger, the transient display arms, and the export epoch suppression). ───

	/** The DEV-pinned auto-revert delay (the story's suggested ≈2500 ms). */
	const EXPORT_REVERT_DELAY_MS = 2500;

	// ─── Story 7.6 DEV Task 2 — the DEV-pinned page-local constants (the 7.4
	// auto-revert-constant precedent; release/store-CONFIG data and composed
	// announcement-format bytes, NEVER en.ts copy cells). ───

	/**
	 * R5 CONTACT-1: fixed recipient from the approved release authority.
	 * Independent fixture pins these bytes and the policy's display value.
	 * Store listing and owner-operated inbox verification remain pending.
	 */
	const FEEDBACK_MAILTO_RECIPIENT = "stirling.dev@outlook.com";
	/** The bounded composition: `mailto:` + the pinned recipient — the WHOLE handoff (no in-app form, no "?"-query extras). */
	const FEEDBACK_MAILTO_URL = `mailto:${FEEDBACK_MAILTO_RECIPIENT}`;

	/**
	 * The status-row announcement's composed-format pieces (the RECORDED
	 * DELTA's fix — caller-owned bytes, never a seeded `en.ts` announcement
	 * cell, NFR-9): the word-only title (the ✓ glyph stripped from the
	 * UTTERANCE only — the visible `✓ Backed up` cell stays byte-green,
	 * CPIN-7.1a) and the COLON-FREE relative template matching the frozen
	 * format's relative segment (spec 5.1 L233). The folder template rides the
	 * frozen visible cell (`settingsBackupFolderTemplate` — its bytes ARE the
	 * frozen format's folder segment).
	 */
	const STATUS_ANNOUNCEMENT_TITLE_WORD = "Backed up";
	const STATUS_ANNOUNCEMENT_RELATIVE_TEMPLATE = "Last backup {relative date}, {time}";

	/**
	 * The Send feedback mailto: intent (FR-49; OBJ-5.1-11; NFR-13). An instant
	 * stateless fire-and-forget OUTWARD handoff over the RN core Link API —
	 * the verified INSTALLED declaration: react-native@0.86.2
	 * `types_generated/Libraries/Linking/Linking.d.ts` L34, `openURL` with
	 * `(url: string): Promise<void>` (ZERO dependency churn — `expo-linking`
	 * stays unconsumed). EXACTLY ONE `Linking.openURL` call per tap with
	 * `mailto:` + the DEV-pinned recipient; the composition never rides
	 * user-derived data (the bounded composition, failure mode (b)). A
	 * rejected handoff is the CALM SILENT arm (UX-DR8 — the OS owns the outward
	 * send's outcome; the 6.4/7.4 outcome-silence class): zero error surface,
	 * zero announcement, zero telemetry, and the control stays live for the
	 * next tap. The stateless intent composes NO page state (no epoch bump, no
	 * spinner, no page-lock token — never a State-E inert arm; spec L202 binds
	 * default/pressed only). A user-initiated ACTION — never
	 * zero-nag-registered; zero telemetry.
	 */
	const openFeedbackMailto = (): void => {
		void Linking.openURL(FEEDBACK_MAILTO_URL).catch(() => undefined);
	};

	const getExporter = (): ManualExporter => {
		if (exporterRef.current === null) {
			// The runtime is non-null whenever the page is interactive; a null
			// here throws into beginExport's silent no-op arm, never a crash.
			const runtime = getStoreRuntime();
			if (runtime === null) throw new Error("store runtime unavailable");
			exporterRef.current = createManualExporter({
				// The dedicated snapshot entry read seam, dispatched THROUGH THE
				// store's FIFO (the 7.2 serialization discipline; never a per-tap
				// queue factory — the G01-6 census class).
				readEntries: createBackupSnapshotReader(createStoreQuery()).readEntries,
				// The record-owned meta read stays DIRECT (the standing meta-read
				// rule).
				readRecordMeta: () => readRecordOwnedSnapshotMeta(runtime.meta),
				serialize: serializeSnapshot,
				// THE store runtime's single-writer FIFO queue — the same instance
				// the save path uses (serialization, not awaiting).
				writeQueue: runtime.writeQueue,
				clock: () => new Date().toISOString(),
				cacheTemp: createAppCacheTemp(),
				// The single deferred expo-sharing binding (URI + mimeType ONLY).
				share: shareSnapshotFileViaOS,
				// The State-E single-operation consult: any in-flight write locks
				// the page; the adapter refuses to start anything (belt and
				// braces — the tap handler already checks the composed lock).
				pageLocked: () => isWriteInFlight(),
				// Silent observer: the counter is test-observable, never surfaced.
				onExportFailure: () => undefined,
			});
		}
		return exporterRef.current;
	};

	const armExportRevert = (): void => {
		if (exportRevertTimerRef.current !== null) clearTimeout(exportRevertTimerRef.current);
		exportRevertTimerRef.current = setTimeout(() => {
			exportRevertTimerRef.current = null;
			// Auto-revert is automatic: no user action, NO announcement on revert.
			setExportTransient(false);
		}, EXPORT_REVERT_DELAY_MS);
	};

	const commitExportOutcome = (epoch: number, outcome: "show-transient" | "stay-calm"): void => {
		// The export epoch: a superseded epoch's late sheet resolution changes
		// nothing visible (X8 — reachable across unmount or a newer tap).
		if (exportEpochRef.current !== epoch) return;
		if (outcome === "show-transient") {
			// The ONLY success signal: the visible transient row + ONE polite
			// announcement composing the frozen transient cell (✓ never carries
			// meaning alone — the composed cell bytes ride the words).
			setExportTransient(true);
			getAnnouncer().announce(strings.settingsExportSavedLabel);
			armExportRevert();
			return;
		}
		// The calm silent arm (X5): zero error surface, zero announcement. A
		// previously visible transient is superseded by the fresh outcome
		// (silence) so the ✓ never outlives the run it referred to.
		setExportTransient(false);
	};

	const beginExport = (): void => {
		// The single-operation rule: a tap while ANY write is in flight (State E
		// or a restore write) is a SILENT no-op — no composition, no sheet call
		// (X3). The lock is the COMPOSED ownership lock (the ownership-token
		// remediation: a concurrent holder's release can never admit an export
		// mid-window).
		if (isWriteInFlight()) return;
		// The export re-entry guard: a repeat tap while an export is in flight is
		// a SILENT no-op (X2); the control stays visible + live, NEVER disabled.
		if (exportInFlightRef.current) return;
		let exporter: ManualExporter;
		try {
			exporter = getExporter();
		} catch {
			// No booted store: the silent no-op (never an error surface).
			return;
		}
		exportInFlightRef.current = true;
		const epoch = ++exportEpochRef.current;
		// Fire-and-forget: the save path never awaits or fails because of export
		// work, and leaving the page does not cancel the run.
		void exporter
			.exportNow()
			.then((outcome) => {
				commitExportOutcome(epoch, outcome);
			})
			.finally(() => {
				// The re-entry guard releases on EVERY settle path (success,
				// dismissal, rejection, composition failure) — a re-tap during the
				// transient starts a fresh export (X7; manual retries unbounded).
				exportInFlightRef.current = false;
				requestReconciliationRef.current();
			});
	};

	// ─── Story 7.5: the restore trigger (section 3, every state — one
	// mechanism over the consumed seams; the page owns ONLY the trigger, the
	// panel arms, the single-operation lock, the entry-point queue-behind
	// semantics, the epoch suppression, and the composed announcements). ───

	/** The frozen reason CELL → byte mapping (the version arm owns the
	 * founder-ruled plain reason; every other invalid arm the generic one). */
	const restoreReasonFor = (reasonKey: string): string =>
		reasonKey === RESTORE_VERSION_REASON_KEY
			? strings.settingsRestoreFailureVersionReason
			: strings.settingsRestoreFailureReason;

	const getRestoreFlow = (): RestoreFlow => {
		if (restoreFlowRef.current === null) {
			// The runtime is non-null whenever the page is interactive; a null
			// here throws into the silent no-op arm, never a crash.
			const runtime = getStoreRuntime();
			if (runtime === null) throw new Error("store runtime unavailable");
			restoreFlowRef.current = createRestoreFlow({
				// The dedicated snapshot entry read seam (plain — the flow adds the
				// FIFO dispatch per enqueue, the 7.2 wave-1 rule).
				readEntries: createBackupSnapshotReader(createStoreQuery()).readEntries,
				// The persisted-reference folder port (the same run-time-truth
				// binding the auto path rides; the deferred platform import never
				// loads in the plain-node/render lanes).
				createFilePort: () => createPersistedReferenceFilePort(runtime.meta),
				// The CONSUMED validate-before-touch decision seam.
				validate: (text) => validateSnapshotFile(text),
				// The committed catalog count read — the {m} gate input AND the
				// post-commit success proof — dispatched THROUGH THE store's FIFO
				// as a queued read so it never observes an uncommitted transaction
				// (the 7.2 serialization discipline; committed truth, NFR-10).
				readCurrentCount: async () =>
					await runtime.writeQueue.enqueue(async () => {
						const rows = await createStoreQuery().queryRows(
							'SELECT COUNT(*) AS "n" FROM "entries"',
							[],
						);
						const first = rows[0] as { n?: unknown } | undefined;
						const count = first?.n;
						if (typeof count !== "number" || !Number.isFinite(count)) {
							throw new Error("restore: the catalog count read failed");
						}
						return count;
					}),
				// THE store runtime's single-writer FIFO queue (the 7.5 lock face).
				writeQueue: runtime.writeQueue,
				database: runtime.database,
				// Existing writer/bookkeeping meta; replacement owns raw atomic SQL.
				meta: runtime.meta,
				// The session-external draft discard act (the 3.8 machinery).
				draft: runtime.draft,
				// Folder eligibility read AT the decision point (folder reference
				// first, then the configured sentinel — the 7.2 eligibility
				// discipline consumed; a read failure is the silent no-enqueue arm).
				readFolderConfigured: async () => {
					const referenceText = await runtime.meta.get(BACKUP_META_KEY_FOLDER_REFERENCE);
					const autoConfigured = await runtime.meta.get(BACKUP_META_KEY_AUTO_CONFIGURED);
					return decideAutoSnapshotEligibility({
						autoConfigured,
						folderReferenceText: referenceText,
					});
				},
				clock: () => new Date().toISOString(),
			});
		}
		return restoreFlowRef.current;
	};

	const announceRestoreSuccess = (restoredCount: number, backupDate: string): void => {
		// ONE polite live-region announcement composing the frozen overlay cells
		// (no separate announcement copy; ✓ never carries meaning alone).
		const proof = strings.settingsRestoreSuccessProof.replace("{n}", String(restoredCount));
		const date = strings.settingsRestoreSuccessBackupDate.replace(
			"{date}",
			composeBackupTimestamp(backupDate, strings.settingsRestoreTimestampTemplate) ?? "",
		);
		getAnnouncer().announce(
			[strings.settingsRestoreSuccessTitle, proof, date]
				.filter((part) => part.length > 0)
				.join(". "),
		);
	};

	const announceRestoreInvalid = (reasonKey: string): void => {
		getAnnouncer().announce(
			[
				strings.settingsRestoreFailureTitle,
				restoreReasonFor(reasonKey),
				strings.errorRestoreInvalidSentence,
			].join(". "),
		);
	};

	const commitInvalidPanel = (epoch: number, reasonKey: string): void => {
		if (!pageAliveRef.current || restoreEpochRef.current !== epoch) return;
		setRestorePanel({ kind: "invalid", reasonKey });
		announceRestoreInvalid(reasonKey);
	};

	const uncertainRestoreCopy = (kind: "unverified" | "unknown") =>
		kind === "unverified"
			? [strings.settingsRestoreUnverifiedTitle, strings.settingsRestoreUnverifiedBody]
			: [strings.settingsRestoreUnknownTitle, strings.settingsRestoreUnknownBody];

	const commitUncertainPanel = (epoch: number, kind: "unverified" | "unknown"): void => {
		if (!pageAliveRef.current || restoreEpochRef.current !== epoch) return;
		setRestorePanel({ kind });
		getAnnouncer().announce(uncertainRestoreCopy(kind).join(". "));
	};

	const runRestorePick = async (epoch: number, token: object): Promise<void> => {
		try {
			let flow: RestoreFlow;
			try {
				flow = getRestoreFlow();
			} catch {
				// No booted store: the silent no-op (never an error surface).
				return;
			}
			const outcome: RestorePickOutcome = await flow.pickAndValidate();
			if (restoreEpochRef.current !== epoch) return; // superseded epoch
			setRestoreBusy(false);
			restoreInFlightRef.current = false;
			if (outcome.outcome === "canceled") return; // silent no-op (UX-DR8)
			if (outcome.outcome === "invalid") {
				commitInvalidPanel(epoch, outcome.reasonKey);
				return;
			}
			restoreBackupDateRef.current = outcome.backupDate;
			setRestorePanel({
				kind: "gate",
				currentCount: outcome.currentCount,
				fileCount: outcome.fileCount,
				backupDate: outcome.backupDate,
			});
		} catch {
			// Any unexpected failure lands on the ONE honest invalid arm (never
			// blank, never a crash); zero writes have happened (validate-before-
			// touch) and the control stays live for MANUAL retry only.
			if (restoreEpochRef.current === epoch) {
				setRestoreBusy(false);
				restoreInFlightRef.current = false;
				commitInvalidPanel(epoch, RESTORE_GENERIC_REASON_KEY);
			}
		} finally {
			// The ownership lock releases ONLY this flow's token on EVERY settle
			// path; queued entry-point taps start NOW (the entry-point
			// queue-behind semantics — and a Restore tap queued behind this very
			// restore re-enters here, the restore-queued-behind-restore wire).
			releaseWriteLock(token);
			drainQueuedEntryPoints();
			requestReconciliationRef.current();
		}
	};

	const startRestore = (): void => {
		// Remediation wave 1 (f2, the no-runtime restore tap): the flow instance
		// is constructed BEFORE any state is armed — a no-runtime tap is the
		// clean silent no-op (the beginExport pattern), never a stuck spinner or
		// a wedged re-entry guard.
		try {
			getRestoreFlow();
		} catch {
			return;
		}
		restoreInFlightRef.current = true;
		// The single-operation lock holds across the WHOLE restore operation
		// (pick/validate and confirm/replace alike — the founder-ruled
		// single-operation page for write actions, PRD L612): setup/change/export
		// taps stay inert while the restore runs.
		const token = acquireWriteLock();
		const epoch = ++restoreEpochRef.current;
		setRestoreBusy(true);
		setRestorePanel(null);
		void runRestorePick(epoch, token);
	};

	const beginRestore = (): void => {
		// The entry-point queue-behind semantics (the founder-ruled PRD L612;
		// remediation wave 1 extends it to restore-behind-restore): a Restore tap
		// while ANY write is in flight — INCLUDING a restore run itself (the pick
		// or the confirmed write) — NEVER disables: it QUEUES BEHIND with a
		// spinner on the tapped control and starts when the in-flight write
		// settles (the pick seam is invoked exactly once more after the settle;
		// the R1 "never a second picker" negative is amended to the queue-behind
		// positive — the queued tap starts no second picker DURING the window).
		if (restoreInFlightRef.current || isWriteInFlight()) {
			pendingRestoreRef.current = true;
			setRestoreBusy(true);
			return;
		}
		startRestore();
	};

	const runRestoreConfirm = async (epoch: number, token: object): Promise<void> => {
		let committed = false;
		try {
			const flow = restoreFlowRef.current;
			if (flow === null) throw new Error("restore flow unavailable");
			const outcome = await flow.confirmRestore();
			committed =
				outcome.outcome === "committed-verified" || outcome.outcome === "committed-unverified";
			if (!pageAliveRef.current || restoreEpochRef.current !== epoch) return;
			setRestoreBusy(false);
			restoreInFlightRef.current = false;
			if (outcome.outcome === "canceled") return;
			if (outcome.outcome === "committed-verified") {
				setRestorePanel({
					kind: "success",
					restoredCount: outcome.restoredCount,
					backupDate: restoreBackupDateRef.current,
				});
				announceRestoreSuccess(outcome.restoredCount, restoreBackupDateRef.current);
				return;
			}
			if (outcome.outcome === "precommit-unchanged") {
				commitInvalidPanel(epoch, RESTORE_GENERIC_REASON_KEY);
				return;
			}
			commitUncertainPanel(
				epoch,
				outcome.outcome === "committed-unverified" ? "unverified" : "unknown",
			);
		} catch {
			// An unclassified escape supplies no authority to claim unchanged.
			if (pageAliveRef.current && restoreEpochRef.current === epoch) {
				setRestoreBusy(false);
				restoreInFlightRef.current = false;
				commitUncertainPanel(epoch, committed ? "unverified" : "unknown");
			}
		} finally {
			// The ownership lock releases ONLY this flow's token on EVERY settle
			// path; queued entry-point taps start NOW (the entry-point
			// queue-behind semantics — a Restore tap queued behind this very
			// confirm re-enters here too).
			releaseWriteLock(token);
			drainQueuedEntryPoints();
			requestReconciliationRef.current();
		}
	};

	const beginRestoreConfirm = (): void => {
		// The gate is the ONLY write-authorization point: [Restore] commits the
		// restore flow (drain → atomic entries/draft/meta → discard → proof → final write).
		// The confirm acquires its OWN lock token — a concurrently running
		// change-folder flow keeps ITS token, so neither release can free the
		// other's lock (the ownership-token fix for the concurrent-holder state
		// the pick-settle bridge legitimately creates).
		if (restoreInFlightRef.current) return;
		restoreInFlightRef.current = true;
		const token = acquireWriteLock();
		const epoch = ++restoreEpochRef.current;
		setRestoreBusy(true);
		void runRestoreConfirm(epoch, token);
	};

	const cancelGate = (): void => {
		// [Cancel] (or a dismissed gate): silent — zero writes, no message, the
		// underlying A/B state unchanged (the R5 row; UX-DR8). No app-side
		// cancel exists after the gate acceptance (R6) — a Cancel tap during the
		// confirmed restore run is a silent no-op.
		if (restoreInFlightRef.current) return;
		setRestorePanel(null);
	};

	const tryAnotherFile = (): void => {
		// [Try another file] re-opens the picker (the R12 re-entry loop).
		if (restoreInFlightRef.current) return;
		setRestorePanel(null);
		beginRestore();
	};

	const viewRestoredCatalog = (): void => {
		// [View my catalog] → EXACTLY /(tabs)/catalog with NO params (the
		// restored catalog loads; the R14 row; the no-params census).
		setRestorePanel(null);
		router.push("/(tabs)/catalog");
	};

	const lastBackupLine =
		state.arm === "state-b"
			? (composeBackupLastBackupLine(
					state.timestamp,
					new Date().toISOString(),
					strings.settingsBackupLastBackupTemplate,
				) ?? "")
			: "";
	const folderLine =
		state.arm === "state-b"
			? strings.settingsBackupFolderTemplate.replace("{name}", () => state.displayName)
			: "";

	// Story 7.5 — the composed panel bytes: the gate's {m}/{n}/{date} count
	// delta ({m} = the committed count the queued read returned, {n} = the
	// file count, {date} = the accepted snapshot's UTC date and time) and the success
	// overlay's DB-count proof (never a file echo). Placeholders are filled at
	// compose time; the frozen cells themselves carry no digit tokens.
	const gateBody =
		restorePanel?.kind === "gate"
			? strings.settingsRestoreGateBody
					.replace("{m}", String(restorePanel.currentCount))
					.replace("{n}", String(restorePanel.fileCount))
					.replace(
						"{date}",
						composeBackupTimestamp(
							restorePanel.backupDate,
							strings.settingsRestoreTimestampTemplate,
						) ?? "",
					)
			: "";
	const successProof =
		restorePanel?.kind === "success"
			? strings.settingsRestoreSuccessProof.replace("{n}", String(restorePanel.restoredCount))
			: "";
	const successBackupDate =
		restorePanel?.kind === "success"
			? strings.settingsRestoreSuccessBackupDate.replace(
					"{date}",
					composeBackupTimestamp(
						restorePanel.backupDate,
						strings.settingsRestoreTimestampTemplate,
					) ?? "",
				)
			: "";
	const invalidReason =
		restorePanel?.kind === "invalid" ? restoreReasonFor(restorePanel.reasonKey) : "";

	return (
		<View className="flex-1 bg-bg-base">
			<DrillInHeader
				exit={{
					kind: "back",
					accessibilityLabel: strings.backActionLabel,
					onPress: () => router.back(),
				}}
				title={strings.settingsActionLabel}
			/>
			<View style={styles.body}>
				{/* Story 7.5: the temporary restore panels (gate/C/D) replace the
				    section 2–3 content ONLY while the page is NOT running the
				    restore — during a restore write (spinner-on-invoked) the
				    underlying sections render normally with the other write actions
				    inert (the single-operation window; the R13 queue-behind arms tap
				    the visible entry-point controls). The panels exit via their
				    primary button or the header back (R14). */}
				{restorePanel === null || restoreBusy ? (
					<>
						{state.arm === "state-b" ? (
							<>
								<View testID="settings-backup-status-row" style={styles.statusRow}>
									<Text style={[styles.statusTitle, styles.textPrimary]}>
										{strings.settingsBackupStatusTitle}
									</Text>
									<Text style={[styles.statusLine, styles.textPrimary]}>{lastBackupLine}</Text>
									<Text
										numberOfLines={1}
										ellipsizeMode="tail"
										style={[styles.statusLine, styles.textPrimary]}
									>
										{folderLine}
									</Text>
								</View>
								{state.failed && (
									// Story 7.3: the ONE inline panel over a held State B (the old
									// configuration stays configured and displayed; manual retry only).
									<View testID="settings-backup-failure-panel" style={styles.failurePanel}>
										<Text style={[styles.failureText, styles.textPrimary]}>
											{strings.settingsBackupFailureReason}
										</Text>
									</View>
								)}
								{busy ? (
									// State E on the INVOKED Change folder control: the spinner
									// REPLACES the label (the accessible name persists); the control
									// stays visible + live — a repeat press is the re-entry-guard
									// SILENT NO-OP, never an accessibilityState disabled (FR-44).
									<Pressable
										testID="settings-change-busy-button"
										accessibilityRole="button"
										accessibilityLabel={strings.settingsBackupChangeFolderLabel}
										onPress={beginChange}
										style={styles.changeBusyButton}
									>
										<ActivityIndicator color={colors.textPrimary} size="small" />
									</Pressable>
								) : (
									// The page-local quiet text button (spec 5.1: text-sm weight 500
									// below the status row, space-md gap; platform minimum touch
									// target; visible label = accessible name; ONE merged accessible
									// element — page-local, never promoted to packages/ui-native).
									<Pressable
										testID="settings-change-folder-button"
										accessibilityRole="button"
										accessibilityLabel={strings.settingsBackupChangeFolderLabel}
										onPress={beginChange}
										style={styles.changeButton}
									>
										<Text accessible={false} style={[styles.changeLabel, styles.textPrimary]}>
											{strings.settingsBackupChangeFolderLabel}
										</Text>
									</Pressable>
								)}
							</>
						) : (
							<>
								<Text accessibilityRole="header" style={[styles.sectionLabel, styles.textPrimary]}>
									{strings.settingsBackupSectionLabel}
								</Text>
								<Text style={[styles.headline, styles.textPrimary]}>
									{strings.settingsBackupHeadline}
								</Text>
								<Text style={[styles.bodyCopy, styles.textPrimary]}>
									{strings.settingsBackupBody}
								</Text>
								{state.failed && (
									<View testID="settings-backup-failure-panel" style={styles.failurePanel}>
										<Text style={[styles.failureText, styles.textPrimary]}>
											{strings.settingsBackupFailureReason}
										</Text>
									</View>
								)}
								{busy ? (
									// State E: the spinner REPLACES the label on the invoked button
									// (section 2's ONLY loading state); the host stays live so a
									// retry during an in-flight attempt rides the epoch pattern.
									<Pressable
										testID="settings-backup-busy-button"
										accessibilityRole="button"
										accessibilityLabel={strings.settingsBackupChooseFolderCta}
										onPress={beginSetup}
										style={styles.busyButton}
									>
										<ActivityIndicator color={colors.onAccent} size="small" />
									</Pressable>
								) : (
									<CtaButton
										variant="page-action"
										label={strings.settingsBackupChooseFolderCta}
										onPress={beginSetup}
									/>
								)}
							</>
						)}
						{/* Story 7.4 — section 3 (EXPORT portion): the set-v-separator-2xl
				    major boundary above, then the section label, the export control
				    (page-action SECONDARY, identical in State A and State B, never
				    disabled) and the transient success row. Section 4 (About) stays
				    7.6's never-rendering. */}
						<View style={styles.sectionSeparator} />
						<Text accessibilityRole="header" style={[styles.sectionLabel, styles.textPrimary]}>
							{strings.settingsExportSectionLabel}
						</Text>
						<CtaButton
							variant="page-action"
							emphasis="secondary"
							label={strings.settingsExportCtaLabel}
							onPress={beginExport}
							testID="settings-export-button"
						/>
						{exportTransient && (
							// The ONLY success signal: the visible transient row (auto-reverts
							// after the DEV-pinned constant, no announcement on revert).
							<Text
								testID="settings-export-transient"
								style={[styles.exportTransient, styles.textPrimary]}
							>
								{strings.settingsExportSavedLabel}
							</Text>
						)}
					</>
				) : restorePanel.kind === "gate" ? (
					// Story 7.5 — the confirmation gate (R4): the ONLY
					// write-authorization point in the whole flow; the frozen verbatim
					// copy composes the {m}/{n}/{date} count delta; [Restore] commits,
					// [Cancel] is the silent zero-write arm (R5). An empty backup
					// ({n} = 0) is VALID — the count delta makes its consequence
					// explicit.
					<View testID="settings-restore-gate">
						<Text accessibilityRole="header" style={[styles.restorePanelTitle, styles.textPrimary]}>
							{strings.settingsRestoreGateTitle}
						</Text>
						<Text style={[styles.restorePanelBody, styles.textPrimary]}>{gateBody}</Text>
						<CtaButton
							variant="page-action"
							emphasis="secondary"
							label={strings.settingsRestoreGateConfirmLabel}
							onPress={beginRestoreConfirm}
							testID="settings-restore-gate-confirm"
						/>
						<Pressable
							testID="settings-restore-gate-cancel"
							accessibilityRole="button"
							accessibilityLabel={strings.settingsRestoreGateCancelLabel}
							onPress={cancelGate}
							style={styles.restoreQuietButton}
						>
							<Text accessible={false} style={[styles.changeLabel, styles.textPrimary]}>
								{strings.settingsRestoreGateCancelLabel}
							</Text>
						</Pressable>
					</View>
				) : restorePanel.kind === "success" ? (
					// Story 7.5 — State C, the temporary success overlay (R10/R14):
					// the proof is the post-restore DATABASE count, never a file echo;
					// [View my catalog] pushes EXACTLY /(tabs)/catalog with NO params.
					<View testID="settings-restore-success">
						<Text accessibilityRole="header" style={[styles.restorePanelTitle, styles.textPrimary]}>
							{strings.settingsRestoreSuccessTitle}
						</Text>
						<Text style={[styles.restorePanelBody, styles.textPrimary]}>{successProof}</Text>
						<Text style={[styles.restorePanelBody, styles.textPrimary]}>{successBackupDate}</Text>
						<CtaButton
							variant="page-action"
							label={strings.settingsRestoreViewCatalogLabel}
							onPress={viewRestoredCatalog}
							testID="settings-restore-view-catalog"
						/>
					</View>
				) : restorePanel.kind === "unverified" || restorePanel.kind === "unknown" ? (
					<View testID={`settings-restore-${restorePanel.kind}`}>
						<Text accessibilityRole="header" style={[styles.restorePanelTitle, styles.textPrimary]}>
							{uncertainRestoreCopy(restorePanel.kind)[0]}
						</Text>
						<Text style={[styles.restorePanelBody, styles.textPrimary]}>
							{uncertainRestoreCopy(restorePanel.kind)[1]}
						</Text>
						<CtaButton
							variant="page-action"
							label={strings.settingsRestoreViewCatalogLabel}
							onPress={viewRestoredCatalog}
							testID="settings-restore-view-catalog"
						/>
						<CtaButton
							variant="page-action"
							emphasis="secondary"
							label={strings.settingsRestoreTryAnotherLabel}
							onPress={tryAnotherFile}
							testID="settings-restore-try-another"
						/>
					</View>
				) : (
					// Story 7.5 — State D, invalid/proved precommit unchanged (R12; NFR-9 —
					// EXACTLY ONE surface for ERR_RESTORE_INVALID, the code itself
					// never rendered): the plain reason (the version arm carries the
					// founder-ruled reason) + the SEEDED sentence consumed verbatim +
					// [Try another file] re-opening the picker. Zero writes in every
					// invalid arm — the pre-restore record is untouched.
					<View testID="settings-restore-invalid">
						<Text accessibilityRole="header" style={[styles.restorePanelTitle, styles.textPrimary]}>
							{strings.settingsRestoreFailureTitle}
						</Text>
						<Text style={[styles.restorePanelBody, styles.textPrimary]}>{invalidReason}</Text>
						<Text style={[styles.restorePanelBody, styles.textPrimary]}>
							{strings.errorRestoreInvalidSentence}
						</Text>
						<CtaButton
							variant="page-action"
							emphasis="secondary"
							label={strings.settingsRestoreTryAnotherLabel}
							onPress={tryAnotherFile}
							testID="settings-restore-try-another"
						/>
					</View>
				)}
				{/* Story 7.5 — the ALWAYS-PRESENT restore control (FR-47/AC1): the
				    DS cta-button page-action SECONDARY at the FIXED section-3
				    position (`space-sm` below export, peer actions, one cluster),
				    rendered in EVERY state incl. the temporary overlays, NEVER
				    hidden or disabled; during a restore run the spinner REPLACES the
				    label while the accessible name persists (spinner-on-invoked). */}
				<View style={styles.restoreSlot}>
					{restoreBusy ? (
						<Pressable
							testID="settings-restore-busy-button"
							accessibilityRole="button"
							accessibilityLabel={strings.settingsRestoreCtaLabel}
							onPress={beginRestore}
							style={styles.restoreBusyButton}
						>
							<ActivityIndicator color={colors.textPrimary} size="small" />
						</Pressable>
					) : (
						<CtaButton
							variant="page-action"
							emphasis="secondary"
							label={strings.settingsRestoreCtaLabel}
							onPress={beginRestore}
							testID="settings-restore-button"
						/>
					)}
				</View>
				{/* Story 7.6 DEV Task 2 — section 4 ABOUT (spec 5.1 L184–188; the
				FR-49 page's final section): the set-v-separator-2xl major boundary
				(the spacing table's second 2xl + divider row — L290), the caps
				section label (the founder-confirmed sketch bytes, Sketches L37 —
				the RECORDED COPY-TABLE GAP: the label has NO copy-table row, its
				TEXT rides the confirmed structure, never invented), the privacy
				statement VERBATIM (OBJ-5.1-10 — text-md/400, the house bodyCopy
				anatomy), then the offline policy link and "Send feedback →" mailto: text link (OBJ-5.1-11;
				the 6.2 sparse-note control precedent: link-role merged element,
				visible label = accessible name, text-sm/500 quiet-affordance
				typography, platform minimum touch target, children
				accessible={false}). Section 4 renders in EVERY state (A/B/E + the
				temporary gate/C/D panels — the overlays replace sections 2–3 ONLY,
				spec L120; present "Always" — L118); the control's component states
				are default/pressed ONLY (spec L202 — never loading/disabled, never
				a State-E inert arm; the stateless instant handoff composes no page
				state). A user-initiated ACTION — never zero-nag-registered; zero
				telemetry. */}
				<View testID="settings-about-separator" style={styles.sectionSeparator} />
				<Text accessibilityRole="header" style={[styles.sectionLabel, styles.textPrimary]}>
					{strings.settingsAboutSectionLabel}
				</Text>
				<Text style={[styles.bodyCopy, styles.textPrimary]}>
					{strings.settingsAboutPrivacyStatement}
				</Text>
				<Pressable
					testID="settings-about-privacy-link"
					accessible={true}
					accessibilityRole="link"
					accessibilityLabel={strings.settingsAboutPrivacyLink}
					onPress={() => router.push("/privacy")}
					style={styles.aboutFeedbackLink}
				>
					<Text accessible={false} style={[styles.aboutFeedbackText, styles.textPrimary]}>
						{strings.settingsAboutPrivacyLink}
					</Text>
				</Pressable>
				<Pressable
					testID="settings-about-feedback-link"
					accessible={true}
					accessibilityRole="link"
					accessibilityLabel={strings.settingsAboutFeedbackLink}
					onPress={openFeedbackMailto}
					style={styles.aboutFeedbackLink}
				>
					<Text accessible={false} style={[styles.aboutFeedbackText, styles.textPrimary]}>
						{strings.settingsAboutFeedbackLink}
					</Text>
				</Pressable>
			</View>
		</View>
	);
}

const tapTargetMin =
	Platform.OS === "ios" ? platformConstants.tapTarget.minPt : platformConstants.tapTarget.minDp;

const styles = StyleSheet.create({
	body: {
		flex: 1,
		padding: spacing["space-lg"],
	},
	sectionLabel: {
		fontSize: typeScale["text-xs"],
		fontWeight: "600",
		// 2026-10-22 device-defect fix: the caps label is a section HEADING, so it
		// needs its own breathing room above the control it introduces. Without it
		// "EXPORT / RESTORE" sat hard against "Export a copy now" and "ABOUT"
		// against the privacy statement (device-proven on the AVD).
		marginTop: spacing["space-sm"],
		marginBottom: spacing["space-xs"],
	},
	headline: {
		fontSize: typeScale["text-2xl"],
		fontWeight: "700",
		marginTop: spacing["space-xs"],
	},
	bodyCopy: {
		fontSize: typeScale["text-md"],
		marginTop: spacing["space-sm"],
	},
	failurePanel: {
		marginTop: spacing["space-md"],
		padding: spacing["space-md"],
		borderRadius: spacing["space-xs"],
		backgroundColor: colors.bgSurface,
	},
	failureText: {
		fontSize: typeScale["text-sm"],
	},
	busyButton: {
		minHeight: tapTargetMin,
		alignSelf: "stretch",
		alignItems: "center",
		justifyContent: "center",
		marginTop: spacing["space-md"],
		borderRadius: spacing["space-xs"],
		backgroundColor: colors.accent,
	},
	statusRow: {
		marginTop: spacing["space-md"],
	},
	statusTitle: {
		fontSize: typeScale["text-lg"],
		fontWeight: "600",
	},
	statusLine: {
		fontSize: typeScale["text-md"],
		marginTop: spacing["space-xs"],
	},
	changeButton: {
		minHeight: tapTargetMin,
		alignItems: "flex-start",
		justifyContent: "center",
		marginTop: spacing["space-md"],
	},
	changeLabel: {
		fontSize: typeScale["text-sm"],
		fontWeight: "500",
	},
	changeBusyButton: {
		minHeight: tapTargetMin,
		alignItems: "center",
		justifyContent: "center",
		marginTop: spacing["space-md"],
	},
	// Story 7.4 — the set-v-separator-2xl major boundary above section 3
	// (2xl space + hairline divider, token-only).
	sectionSeparator: {
		// The set-v-separator-2xl major boundary needs BOTH halves: the 2xl space
		// above (closing the previous section) and a gap below, so the following
		// label is not glued to the rule (device-defect fix 2026-10-22).
		marginTop: spacing["space-2xl"],
		marginBottom: spacing["space-md"],
		borderTopWidth: StyleSheet.hairlineWidth,
		borderColor: colors.borderHairline,
	},
	// The transient success row below the export control (spec: the transient is
	// the control's feedback; space-sm gap, text-sm/500 quiet affordance weight).
	exportTransient: {
		fontSize: typeScale["text-sm"],
		fontWeight: "500",
		marginTop: spacing["space-sm"],
	},
	// Story 7.5 — the restore control's FIXED section-3 slot (`space-sm` below
	// export, peer actions, one cluster; spec 5.1 L117 "Always").
	restoreSlot: {
		marginTop: spacing["space-sm"],
	},
	// The temporary gate/overlay panels (spec 5.1: panels gentle fade-in is a
	// device-pending presentation concern; the structure is token-only).
	restorePanelTitle: {
		fontSize: typeScale["text-lg"],
		fontWeight: "700",
		marginTop: spacing["space-md"],
	},
	restorePanelBody: {
		fontSize: typeScale["text-md"],
		marginTop: spacing["space-sm"],
	},
	// The gate's quiet [Cancel] control (the 7.3 quiet text-button anatomy:
	// text-sm/500, platform minimum touch target, visible label = accessible
	// name, ONE merged accessible element).
	restoreQuietButton: {
		minHeight: tapTargetMin,
		alignItems: "flex-start",
		justifyContent: "center",
		marginTop: spacing["space-md"],
	},
	// The restore control's State-E shape: the spinner REPLACES the label (the
	// accessible name persists on the host); visible + live, NEVER disabled.
	restoreBusyButton: {
		minHeight: tapTargetMin,
		alignSelf: "stretch",
		alignItems: "center",
		justifyContent: "center",
		borderRadius: spacing["space-xs"],
		backgroundColor: colors.bgSurface,
		borderWidth: StyleSheet.hairlineWidth,
		borderColor: colors.borderHairline,
	},
	// Story 7.6 — the section-4 feedback link's HOST control: the platform
	// minimum touch target + the left-aligned quiet text-link anatomy (the 6.2
	// sparse-note precedent; ONE merged accessible element — the label text
	// rides the accessible={false} child).
	aboutFeedbackLink: {
		minWidth: tapTargetMin,
		minHeight: tapTargetMin,
		alignItems: "flex-start",
		justifyContent: "center",
		marginTop: spacing["space-sm"],
	},
	// The quiet-affordance typography (spec 5.1 L295: text-sm/500 — the 7.3
	// changeLabel weight twin).
	aboutFeedbackText: {
		fontSize: typeScale["text-sm"],
		fontWeight: "500",
	},
	textPrimary: {
		color: colors.textPrimary,
	},
});
