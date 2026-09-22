import { colors, platformConstants, spacing, typeScale } from "@forgetfuldrinker/design-tokens";
import { CtaButton, DrillInHeader } from "@forgetfuldrinker/ui-native";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { createBackupSnapshotReader } from "../src/data/backup-read.ts";
import { composeBackupLastBackupLine } from "../src/data/backup-relative-date.ts";
import { createStoreQuery, getStoreRuntime } from "../src/data/runtime-access.ts";
import {
	type AnnouncementSerializer,
	createAnnouncementSerializer,
} from "../src/log/announcement-serializer.ts";
import {
	BACKUP_META_KEY_FOLDER_REFERENCE,
	BACKUP_META_KEY_LAST_TIMESTAMP,
	type SnapshotWriteResult,
} from "../src/services/backup/atomicity.ts";
import type {
	ChangeFolderCommit,
	ChangeFolderFlow,
} from "../src/services/backup/change-folder-flow.ts";
import { createChangeFolderFlow } from "../src/services/backup/change-folder-flow.ts";
import { verifySnapshotTargetOwnership } from "../src/services/backup/ownership.ts";
import { createFolderFilePort, createFolderPickerPort } from "../src/services/backup/platform.ts";
import type { BackupFolderReference, FolderPickerOutcome } from "../src/services/backup/ports.ts";
import { isWellFormedFolderReference } from "../src/services/backup/ports.ts";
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
import { decideBackupSetupState } from "../src/services/backup/setup-state.ts";
import { getSnapshotWriterRuntime } from "../src/services/backup/writer-runtime.ts";
import { strings } from "../src/strings/en.ts";

// Story 7.1 (FR-41; spec 5.1) — the settings drill-in's section 2: one-time
// backup setup as a PROOF, not a promise (persisted permission → test-file
// round-trip → first full snapshot immediately → State B real timestamp).
// Replaces the 2.4 placeholder body (scaffold-correction convention); the
// DrillInHeader chrome + routing stay byte-identical, outside (tabs). The FULL
// settings page (sections 1/3/4, page assembly) is 7.6's; post-save automation
// is 7.2's (NO save-hook — the 4.8 emission seam keeps zero consumers). The
// setup button is a user-initiated action (never a proactive prompt — zero-nag
// unchanged); a canceled picker is the silent no-op (UX-DR8); every setup
// failure is the ONE inline ERR_BACKUP_FAILED panel with the frozen reason, the
// button staying live for MANUAL retry only (NFR-9 — the code itself is never
// rendered).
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

type BackupSectionState =
	| { arm: "state-a"; failed: boolean }
	| { arm: "state-b"; timestamp: string; displayName: string; failed?: boolean };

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
	const inFlightRef = useRef(false);
	const announcerRef = useRef<AnnouncementSerializer | null>(null);
	// Story 7.3: ONE change-flow instance per mount (the 7.2 adapter precedent) —
	// the flow owns the generalized re-entry guard; the page's shared guard below
	// keeps a repeat press a SILENT no-op (no second pipeline, no re-application).
	const changeFlowRef = useRef<ChangeFolderFlow | null>(null);

	const getAnnouncer = (): AnnouncementSerializer => {
		if (announcerRef.current === null) {
			announcerRef.current = createAnnouncementSerializer();
		}
		return announcerRef.current;
	};

	useEffect(() => {
		// The persisted folder reference + committed timestamp are the ONLY State B
		// source (C02 exact-shape honesty): every fresh mount re-reads persisted
		// truth, never module memory; absent/stray/malformed keeps honest State A.
		// State A is the safe default arm — the read can only ever UPGRADE to a
		// validated State B, never fabricate one.
		const epochAtMount = epochRef.current;
		let cancelled = false;
		const runtime = getStoreRuntime();
		if (runtime === null) return undefined;
		void (async () => {
			try {
				const storedReference = await runtime.meta.get(BACKUP_META_KEY_FOLDER_REFERENCE);
				const storedTimestamp = await runtime.meta.get(BACKUP_META_KEY_LAST_TIMESTAMP);
				if (cancelled || epochRef.current !== epochAtMount) return;
				const derived = decideBackupSetupState(storedReference, storedTimestamp);
				if (derived.arm === "state-b") {
					setState({
						arm: "state-b",
						timestamp: derived.timestamp,
						displayName: derived.reference.displayName,
						failed: false,
					});
				}
			} catch {
				// A meta read failure degrades to honest State A — never fabricated truth.
			}
		})();
		return () => {
			cancelled = true;
		};
	}, []);

	useEffect(() => {
		return () => {
			announcerRef.current?.cancel();
			announcerRef.current = null;
		};
	}, []);

	const announceStateB = (timestamp: string, displayName: string): void => {
		// The status row reads as ONE announcement (spec 5.1): ✓ never carries
		// meaning alone — the composed utterance carries the word, the relative
		// timestamp, and the folder name in the frozen cells' bytes.
		const lastBackup =
			composeBackupLastBackupLine(
				timestamp,
				new Date().toISOString(),
				strings.settingsBackupLastBackupTemplate,
			) ?? "";
		const folderLine = strings.settingsBackupFolderTemplate.replace("{name}", displayName);
		const utterance = [strings.settingsBackupStatusTitle, lastBackup, folderLine]
			.filter((part) => part.length > 0)
			.join(". ");
		getAnnouncer().announce(utterance);
	};

	const applyDecision = (
		epoch: number,
		decision: unknown,
		reference: BackupFolderReference | null,
	): void => {
		if (epochRef.current !== epoch) return; // superseded epoch — nothing commits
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

	const runSetup = async (epoch: number): Promise<void> => {
		try {
			const picker = createFolderPickerPort();
			const outcome = await picker.pickFolder();
			if (epochRef.current !== epoch) return;
			// Canceled picker: the silent no-op (UX-DR8) — BEFORE any enqueue, no
			// error, no message, no state change beyond leaving State E.
			if (!outcome.granted) {
				setBusy(false);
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
			if (epochRef.current === epoch) {
				setBusy(false);
				setState({ arm: "state-a", failed: true });
			}
		} finally {
			// The re-entry guard releases on EVERY settle path (decided, canceled,
			// early-returned, or thrown) — retry after a settled run always works.
			inFlightRef.current = false;
		}
	};

	const beginSetup = (): void => {
		// Remediation wave 1 re-entry guard: a press while a run is in flight is
		// a silent no-op — the busy button stays visible and live (NEVER disabled),
		// but re-entry starts no second pipeline (the one-writer spine is
		// process-level; the C01-8 epoch arms carry the sanctioned re-pin). Retry
		// after a SETTLED failure still works: the guard releases on every path.
		if (inFlightRef.current) return;
		inFlightRef.current = true;
		const epoch = ++epochRef.current;
		setBusy(true);
		setState({ arm: "state-a", failed: false });
		void runSetup(epoch);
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
				// factory (ST31-3: the factory tokens are named nowhere here).
				writer: {
					enqueue: async (ports, request) =>
						await getSnapshotWriterRuntime().enqueue(ports, request),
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
		if (epochRef.current !== epoch) return; // superseded epoch — nothing commits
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

	const runChange = async (epoch: number): Promise<void> => {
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
			// The shared re-entry guard releases on EVERY settle path (the change
			// and setup triggers share it — C2: a press during ANY in-flight run is
			// a silent no-op).
			inFlightRef.current = false;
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
		if (inFlightRef.current) return;
		inFlightRef.current = true;
		const epoch = ++epochRef.current;
		setBusy(true);
		void runChange(epoch);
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
			? strings.settingsBackupFolderTemplate.replace("{name}", state.displayName)
			: "";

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
						<Text style={[styles.sectionLabel, styles.textPrimary]}>
							{strings.settingsBackupSectionLabel}
						</Text>
						<Text style={[styles.headline, styles.textPrimary]}>
							{strings.settingsBackupHeadline}
						</Text>
						<Text style={[styles.bodyCopy, styles.textPrimary]}>{strings.settingsBackupBody}</Text>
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
	textPrimary: {
		color: colors.textPrimary,
	},
});
