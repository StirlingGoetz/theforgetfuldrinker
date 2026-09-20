// Story 7.1 RED SCAFFOLD — port interfaces + the shared scaffold marker, intentionally
// NOT implemented. Exists only so the ATDD freeze suites (round-trip / setup-decisions /
// queue / atomicity / the settings render harness) compile and fail BEHAVIORALLY on the
// planned seams — an import or compile failure is never an acceptable RED (the 3.8
// `draft-payload.ts` scaffold precedent). Story 7.1 DEV Tasks 2–5 REPLACE these stubs,
// never extend them; interface/type names are scaffold-suggested and final at
// implementation (behavior and bytes bind, the 5.4 scaffold precedent).
//
// Purity holds from scaffold time: nothing here imports Expo/RN/store — the Node lane
// is the proof lane (7.1-STAT-001 ST1-2; the single production expo-file-system
// binding is DEV Task 5's file, still absent at scaffold time).

export const SCAFFOLD_MARKER_PREFIX = "NOT-IMPLEMENTED (Story 7.1 ATDD scaffold)";

/** Throws the deliberate fail-closed scaffold marker on every planned-seam invocation. */
export function notImplemented(what: string): never {
	throw new Error(
		`${SCAFFOLD_MARKER_PREFIX}: ${what} — Story 7.1 DEV replaces this RED scaffold stub, never extends it`,
	);
}

/**
 * The persisted folder reference — the ONLY source of State B (S01-4 exact-shape
 * contract): a platform discriminator, the well-formed SAF URI / security-scoped
 * bookmark bytes, and the folder display name. Stored device-local as the
 * `backup_folder_reference` meta row (key names final at DEV).
 */
export type BackupFolderReference = {
	platform: "android-saf" | "ios-bookmark";
	uri: string;
	displayName: string;
};

/**
 * File operations WITHIN the granted backup folder only (no path escape): the
 * round-trip proof and the snapshot pipeline ride this port; the single production
 * expo-file-system binding is the only real implementation (DEV Task 5).
 */
export interface FileSystemPort {
	write(name: string, content: string): Promise<void>;
	read(name: string): Promise<string>;
	delete(name: string): Promise<void>;
	exists(name: string): Promise<boolean>;
	rename(fromName: string, toName: string): Promise<void>;
}

/**
 * The `StoreRuntime.meta` DIRECT PK upsert seam (never the FIFO `writeQueue`):
 * meta bookkeeping rides exactly this shape (the 5.5 precedent).
 */
export interface MetaBookkeepingPort {
	set(key: string, value: string): Promise<void>;
	get(key: string): Promise<string | null>;
}

/**
 * The OS folder picker outcome. `granted: false` is the user-cancelled picker (the
 * silent no-op arm — UX-DR8); `granted: true` carries the persisted reference, with
 * `null` when the grant did not yield a persisted permission (the honest failed arm).
 */
export type FolderPickerOutcome =
	| { granted: false }
	| { granted: true; reference: BackupFolderReference | null };

export interface FolderPickerPort {
	pickFolder(): Promise<FolderPickerOutcome>;
}

/** The dedicated run-time snapshot entry read seam (never the byte-frozen CATALOG_SELECT). */
export interface SnapshotEntryReader {
	readEntries(): Promise<readonly unknown[]>;
}

/**
 * The deterministic snapshot serializer seam (the 7.1-UNIT-005 envelope contract is
 * DEV-owned; the pipeline consumes it injected so the Node lane stays the proof lane).
 */
export interface SnapshotSerializer {
	serialize(entries: readonly unknown[], exportedAt: string): string;
}

/** Injected clock producing ISO 8601 UTC strings (deterministic in tests). */
export type BackupClock = () => string;
