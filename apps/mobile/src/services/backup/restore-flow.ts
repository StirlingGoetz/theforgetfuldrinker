// Story 7.5 (FR-47/FR-48; AD-5; ARCHITECTURE §5 item 6) — the restore
// orchestration adapter: ONE mechanism over the CONSUMED engine seams, never a
// fork. Everything injected except the two OS-owned outward bindings this file
// owns (the census-pinned single DEFERRED dynamic-import sites — the ST45-3
// single-importer discipline and the 7.4 `createAppCacheTemp` deferred
// expo-file-system precedent; the Node/render lanes never load either):
//   1. the OS document picker (`expo-document-picker` — the OS-owned outward
//      path; a canceled OR failed picker result lands the SAME silent no-op
//      arm, UX-DR8/E7-R06);
//   2. the picked file's text read (`expo-file-system`'s modern `File` — the
//      constructor-level `content://` behavior stays device-pending exactly as
//      platform.ts's recorded caveat; device presentation stays pending/no-claim).
//
// Flow (the R1–R14 transition-table rows; the bound `quiescenceSeamBinding`):
//   pickAndValidate(): the picker → the file read → the CONSUMED validate
//     decision (validate-before-touch: ZERO writes, the store untouched) →
//     the {m} committed-count READ (the ONLY store consult in the whole
//     pre-gate flow, taken AFTER the file validates — the caller-bound queued
//     read, never inside validation) → the gate outcome composed through the
//     CONSUMED decideRestoreGate seam; a canceled OR FAILED picker (a
//     REJECTED pick-seam promise included — remediation wave 1) is the silent
//     no-op BEFORE any read; an over-cap file is the invalid decision BEFORE
//     any parse (the read-seam cap, sec-2); every invalid/read arm lands the
//     ERR_RESTORE_INVALID decision family with the frozen-reason CELL
//     REFERENCE and zero writes.
//   confirmRestore(): DRAIN FIRST — the sentinel-settle quiescence seam
//     (`drainSnapshotWriterForRestore`: the settle-and-recheck sentinel loop
//     into THE `getSnapshotWriterRuntime()` with ports bound PER ENQUEUE;
//     settle ⟹ quiescent; a rejected settle is caught and mapped QUIESCENT —
//     settle-based, never success-based — and COUNTED silently) → the ONE
//     guarded FIFO replace
//     transaction (data/restore-replace.ts, consumed through the deferred
//     dynamic-import discipline so this engine-core file never statically
//     imports a store module — the ST1-2 purity fence holds; the import is
//     layer-crossing latency, not a fork) → the session-external
//     `discardDraft()` AFTER the commit (the raced-delivery heal; the discard
//     belongs to the CONFIRMED record only) → the record-owned meta EXACT-set
//     replacement AFTER the commit (direct PK upserts + the ADDITIVE
//     `MetaStore.delete` seam OUTSIDE any transaction; device-local keys never
//     touched; a meta-write failure is observed + counted SILENTLY and never
//     unmakes the committed restore) → the success proof = a queued
//     post-commit DATABASE count READ (never a file echo; a count-read failure
//     is the failed-restore arm) → the post-restore snapshot enqueued as the
//     FINAL write (strictly AFTER commit+proof, the 7.2 timestamp-only shape,
//     ports bound PER ENQUEUE) when a folder is configured — an unconfigured
//     folder ends the flow silently and a failed final write is the 7.2
//     silence family (observed + counted, next-save retry, never a surface).
//
// Purity: engine-core imports only; the store FIFO seam is a STRUCTURAL type
// (the 7.2 adapter precedent — no store import); zero copy, zero
// instrumentation, zero UI. The composition root binds THE singletons (the
// 7.2/7.4 precedent).

import type { SnapshotWritePorts, SnapshotWriteRequest, SnapshotWriteResult } from "./atomicity.ts";
import type { SnapshotFifoQueue } from "./auto-snapshot.ts";
import type { FileSystemPort } from "./ports.ts";
import {
	decideRestoreGate,
	RESTORE_GENERIC_REASON_KEY,
	RESTORE_MAX_FILE_TEXT_LENGTH,
	type RestoreValidationDecision,
	type ValidatedSnapshot,
} from "./restore-decisions.ts";
import {
	RECORD_OWNED_SNAPSHOT_META_KEYS,
	readRecordOwnedSnapshotMeta,
	serializeSnapshot,
} from "./serializer.ts";
import type { DrainSnapshotWriterOutcome } from "./writer-runtime.ts";
import { drainSnapshotWriterForRestore, getSnapshotWriterRuntime } from "./writer-runtime.ts";

/** The OS document picker's outcome at the invocation seam: a canceled OR
 * failed pick lands the SAME silent arm (the platforms are indistinguishable
 * here — the R2 row). */
export type RestoreFilePick = { canceled: true } | { canceled: false; uri: string };

/** The flow's injected meta seam: the `StoreRuntime.meta` direct-PK shape with
 * the ADDITIVE `delete` member (the R9 exact-set replacement). */
export type RestoreMetaPort = {
	get(key: string): Promise<string | null>;
	set(key: string, value: string): Promise<void>;
	delete(key: string): Promise<void>;
};

export type RestoreFlowOptions = {
	/**
	 * The OS document picker seam. OPTIONAL: production binds the flow's OWN
	 * deferred `expo-document-picker` binding (the single production import
	 * site, ST45-3); the injected override is the test lanes' seam (the Node
	 * and real-store harnesses never load expo).
	 */
	pickFile?: () => Promise<RestoreFilePick>;
	/**
	 * The picked file's text read. OPTIONAL: production binds the flow's OWN
	 * deferred `expo-file-system` read (the 7.4 deferred-binding precedent);
	 * the injected override is the test lanes' seam.
	 */
	readFile?: (uri: string) => Promise<string>;
	/** The CONSUMED validate-before-touch decision seam (restore-decisions). */
	validate: (text: string) => RestoreValidationDecision;
	/**
	 * The committed catalog count READ — the {m} gate input AND the post-commit
	 * success proof. The composition root binds it as a FIFO queued read (the
	 * 7.2 queuedReadEntries pattern) so it never observes an uncommitted
	 * transaction; the flow calls the seam directly, never re-wrapping it.
	 */
	readCurrentCount: () => Promise<number>;
	/** The dedicated run-time snapshot entry read seam (plain — the flow adds
	 * the FIFO dispatch per enqueue, the 7.2 wave-1 rule). */
	readEntries: () => Promise<readonly unknown[]>;
	/** The folder file-port factory (the persisted-reference binding in production). */
	createFilePort: () => FileSystemPort;
	/** THE store runtime's single-writer FIFO queue (the 7.5 restore lock face). */
	writeQueue: SnapshotFifoQueue;
	/** The driver surface the replace transaction writes through. */
	database: { runAsync(sql: string, params: never): Promise<unknown> };
	/** The `StoreRuntime.meta` direct-PK seam with the ADDITIVE delete member. */
	meta: RestoreMetaPort;
	/** The session-external draft discard act (the 3.8 machinery's discard face). */
	draft: { discardDraft: () => void };
	/** The folder-eligibility consult (the composition root binds the 7.2
	 * eligibility discipline: folder reference first, then the configured
	 * sentinel; a read failure is the silent no-enqueue arm). */
	readFolderConfigured: () => Promise<boolean>;
	/** The ISO 8601 UTC clock (the engine's exportedAt + bookkeeping value). */
	clock: () => string;
};

export type RestorePickOutcome =
	| { outcome: "canceled" }
	| { outcome: "invalid"; reasonKey: string }
	| { outcome: "gate"; currentCount: number; fileCount: number; backupDate: string };

export type RestoreRunOutcome =
	| { outcome: "succeeded"; restoredCount: number }
	| { outcome: "failed" };

export type RestoreFlow = {
	pickAndValidate(): Promise<RestorePickOutcome>;
	confirmRestore(): Promise<RestoreRunOutcome>;
	/** The silent-failure counter (meta writes, proof reads, final writes —
	 * never user-visible, nothing persisted). */
	restoreFailureCount(): number;
};

/** The OS document picker binding — the ONE production `expo-document-picker`
 * import site (DEFERRED so the Node/render lanes never load it). A canceled
 * pick, a failed pick, or a granted pick without a usable asset URI all land
 * the SAME silent arm. REMEDIATION WAVE 1 (the failed-picker funnel, the
 * sec-1/ei-1 converged class): a REJECTED pick-seam promise — the deferred
 * import itself or the `getDocumentAsync` call — is mapped to the SAME
 * canceled family here (the 7.1 platform.ts bare-catch pattern), so a failed
 * pick can never escape into pickAndValidate's catch-all and surface the
 * State D panel where the R2 row binds SILENCE. */
async function pickBackupFileViaOS(): Promise<RestoreFilePick> {
	try {
		const DocumentPicker = await import("expo-document-picker");
		const result = await DocumentPicker.getDocumentAsync();
		if (result.canceled) return { canceled: true };
		const uri = result.assets[0]?.uri;
		if (typeof uri !== "string" || uri.length === 0) return { canceled: true };
		return { canceled: false, uri };
	} catch {
		// A rejected pick-seam promise is indistinguishable from a canceled pick
		// at this seam — the SAME silent arm (UX-DR8/E7-R06).
		return { canceled: true };
	}
}

/** The picked file's text read — the deferred `expo-file-system` binding (the
 * 7.4 `createAppCacheTemp` precedent: the census-pinned static single-binding
 * stays platform.ts; this seam loads it only when a restore actually reads). */
async function readPickedBackupText(uri: string): Promise<string> {
	const { File } = await import("expo-file-system");
	return await new File(uri).text();
}

export function createRestoreFlow(options: RestoreFlowOptions): RestoreFlow {
	const {
		validate,
		readCurrentCount,
		readEntries,
		createFilePort,
		writeQueue,
		database,
		meta,
		draft,
		readFolderConfigured,
		clock,
	} = options;
	let held: ValidatedSnapshot | null = null;
	let silentFailures = 0;

	// Ports bound PER ENQUEUE (the T-Q discipline): a fresh ports object per
	// sentinel/final-write enqueue — never shared identities. The queued run's
	// DB read rides THE store FIFO (the 7.2 wave-1 rule — it can never execute
	// inside an open save transaction). R1 also binds the raw meta/FIFO seam for
	// isolated checkpoint/bookkeeping jobs. Record-flag reads/replacement and
	// the current restore transaction/drain/proof semantics remain unchanged.
	const buildWriterPorts = (): SnapshotWritePorts => ({
		readEntries: async () => await writeQueue.enqueue(() => readEntries()),
		serialize: serializeSnapshot,
		filePort: createFilePort(),
		meta,
		writeQueue,
		clock,
		readRecordMeta: () => readRecordOwnedSnapshotMeta(meta),
	});

	const pickAndValidate = async (): Promise<RestorePickOutcome> => {
		let picked: RestoreFilePick;
		try {
			picked = options.pickFile ? await options.pickFile() : await pickBackupFileViaOS();
		} catch {
			// REMEDIATION WAVE 1 (the failed-picker funnel): a REJECTED pick-seam
			// promise — the injected test seam or the production binding — lands
			// the SAME canceled family (the R2 row binds SILENCE; the 7.1
			// platform.ts bare-catch pattern). The catch-all below stays the R3
			// read/validate family.
			return { outcome: "canceled" };
		}
		// A canceled (or failed) picker is the silent no-op BEFORE any file
		// read or store consult (the R2 row; UX-DR8).
		if (picked.canceled) return { outcome: "canceled" };
		try {
			const text = options.readFile
				? await options.readFile(picked.uri)
				: await readPickedBackupText(picked.uri);
			// The read-seam size cap (sec-2): an over-cap file is the invalid
			// decision BEFORE any parse — the validator enforces the same constant
			// again before JSON.parse (defense in depth; fail-closed either way).
			if (text.length > RESTORE_MAX_FILE_TEXT_LENGTH) {
				held = null;
				return { outcome: "invalid", reasonKey: RESTORE_GENERIC_REASON_KEY };
			}
			// Validate ENTIRELY before any write — the store is untouched here.
			const decision = validate(text);
			if (!decision.ok) {
				held = null;
				return { outcome: "invalid", reasonKey: decision.reasonKey };
			}
			// The ONLY store consult in the whole pre-gate flow: the {m} committed
			// count READ, taken AFTER the file validates (the caller-bound queued
			// read — committed truth, never uncommitted rows).
			const currentCount = await readCurrentCount();
			held = decision.snapshot;
			// The {m}/{n}/{date} composition rides the CONSUMED pure decision
			// seam (decideRestoreGate) — never an inline re-composition.
			const gate = decideRestoreGate(decision.snapshot, currentCount);
			return { outcome: "gate", ...gate };
		} catch {
			// Every read/validate failure lands the invalid decision family —
			// zero writes, zero partial state, never a crash (the R3 row).
			held = null;
			return { outcome: "invalid", reasonKey: RESTORE_GENERIC_REASON_KEY };
		}
	};

	const replaceRecordOwnedMeta = async (
		recordMeta: Readonly<Record<string, string>>,
	): Promise<void> => {
		// The EXACT-set replacement (the R9 row): the device's record-owned meta
		// becomes EXACTLY the snapshot's record-owned set. Present keys upsert;
		// record-owned keys present on the device but absent from the snapshot
		// are DELETED (an absent flag is the restored record's truth). Device-
		// local keys are NEVER touched. Every write failure is observed + counted
		// SILENTLY and never unmakes the committed restore (NFR-10; no new ERR
		// code — ERR_RESTORE_INVALID is the invalid-FILE code, not a meta-failure
		// code).
		for (const key of RECORD_OWNED_SNAPSHOT_META_KEYS) {
			const snapshotValue = recordMeta[key];
			if (snapshotValue !== undefined) {
				try {
					await meta.set(key, snapshotValue);
				} catch {
					silentFailures += 1;
				}
				continue;
			}
			let present: string | null = null;
			try {
				present = await meta.get(key);
			} catch {
				silentFailures += 1;
				continue;
			}
			if (present === null) continue;
			try {
				await meta.delete(key);
			} catch {
				silentFailures += 1;
			}
		}
	};

	const confirmRestore = async (): Promise<RestoreRunOutcome> => {
		const snapshot = held;
		if (snapshot === null) {
			// Fail-closed: the gate must have been accepted first (the ONLY
			// write-authorization point in the flow).
			throw new TypeError("restore: confirmRestore requires a gate-accepted validated snapshot");
		}
		held = null;
		// 1. DRAIN FIRST (the bound sentinel-settle quiescence seam — the
		// settle-and-recheck drain loop): settle (resolved OR rejected)
		// ⟹ quiescent ⟹ the replace cannot race a straggler writer. A rejected
		// settle (and a bounded-loop exhaustion) is observed + counted SILENTLY
		// (the 7.2 silence family; f3) — never surfaced, never a new ERR code.
		const drain: DrainSnapshotWriterOutcome = await drainSnapshotWriterForRestore(
			buildWriterPorts(),
		);
		silentFailures += drain.rejectedSettles + (drain.exhausted ? 1 : 0);
		// 2. The ONE guarded FIFO replace transaction (consumed, never forked —
		// the deferred dynamic import keeps this engine-core file free of static
		// store imports; the ST1-2 census holds). EVERY failure in the window
		// rolls the transaction back best-effort (the pre-restore catalog and the
		// draft row are restored intact) and lands the failed-restore arm — the
		// flow RESOLVES {outcome: "failed"} (the page's ONE State D surface);
		// the discard belongs to the CONFIRMED record only, so the failed arm
		// never reaches it.
		const { runRestoreReplace } = await import("../../data/restore-replace.ts");
		try {
			await runRestoreReplace({
				database,
				writeQueue,
				entries: snapshot.entries,
			});
		} catch {
			return { outcome: "failed" };
		}
		// 3. The session-external draft discard AFTER the commit (the R8 row: the
		// raced-delivery heal; the FAILED arm never reaches this — the rollback
		// preserved the row AND the pending tail).
		draft.discardDraft();
		// 4. The record-owned meta exact-set replacement AFTER the commit (the R9
		// row; failures observed + counted silently).
		await replaceRecordOwnedMeta(snapshot.recordMeta);
		// 5. The success proof: the post-restore DATABASE count (never a file
		// echo). A count-read failure is the failed-restore arm — the proof
		// cannot be claimed without the database reading it.
		let restoredCount: number;
		try {
			restoredCount = await readCurrentCount();
		} catch {
			silentFailures += 1;
			return { outcome: "failed" };
		}
		// 6. The post-restore fresh snapshot as the FINAL write (the R11 row):
		// strictly AFTER commit+proof, the 7.2 timestamp-only shape, ports bound
		// PER ENQUEUE. An unconfigured folder (or an eligibility-read failure)
		// ends the flow silently; a failed write is the 7.2 silence family.
		let configured = false;
		try {
			configured = await readFolderConfigured();
		} catch {
			configured = false;
		}
		if (configured) {
			try {
				const result: SnapshotWriteResult = await getSnapshotWriterRuntime().enqueue(
					buildWriterPorts(),
					{ folderReference: null } satisfies SnapshotWriteRequest,
				);
				if (result.status === "failed") silentFailures += 1;
			} catch {
				silentFailures += 1;
			}
		}
		return { outcome: "succeeded", restoredCount };
	};

	return {
		pickAndValidate,
		confirmRestore,
		restoreFailureCount: () => silentFailures,
	};
}
