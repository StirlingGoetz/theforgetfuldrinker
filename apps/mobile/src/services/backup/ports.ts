// Story 7.1 (DEV Task 2) — the backup engine's port interfaces. Replaces the
// ATDD RED scaffold stub (the scaffold-correction convention: replaced, never
// extended; the committed freeze suites' `plannedCall` shims still import
// SCAFFOLD_MARKER_PREFIX as their never-matching sentinel, so the constant is
// retained verbatim — `notImplemented` is gone with the stubs it threw).
//
// Purity is the Node lane's proof lane (7.1-STAT-001 ST1-2): nothing here
// imports Expo/RN/store — the ONE production expo-file-system binding is
// `platform.ts` (DEV Task 5; 7.1-STAT-001 ST1-1 single-binding census).

/**
 * Retained sentinel from the ATDD RED scaffold: the committed freeze suites'
 * `plannedCall` shims match errors against it to convert scaffold-marker
 * failures into expected-vs-received REDs. Post-implementation no production
 * path produces it, so the shim's marker branch is dead — the constant stays
 * only so those suites keep loading byte-green.
 */
export const SCAFFOLD_MARKER_PREFIX = "NOT-IMPLEMENTED (Story 7.1 ATDD scaffold)";

/**
 * The persisted folder reference — the ONLY source of State B (S01-4 exact-shape
 * contract): a platform discriminator, the well-formed SAF URI / security-scoped
 * bookmark bytes, and the folder display name. Stored device-local as the
 * `backup_folder_reference` meta row (key names pinned in the schema.ts
 * ownership-split comment).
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
	/** Recoverable production document boundary; legacy injected atomic ports remain compatible. */
	snapshotDocuments?: import("./replacement-types.ts").SnapshotDocuments;
	/** Persisted-reference adapters resolve once when the writer job starts. */
	bindSnapshot?: () => Promise<FileSystemPort>;
	write(name: string, content: string): Promise<void>;
	read(name: string): Promise<string>;
	delete(name: string): Promise<void>;
	exists(name: string): Promise<boolean>;
	rename(fromName: string, toName: string): Promise<void>;
}

/**
 * Raw PK meta seam. R1 wraps protocol/bookkeeping dispatch in standalone FIFO
 * jobs; unrelated raw-meta consumers retain their existing dispatch semantics.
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
 * The deterministic snapshot serializer seam. DEV correction (recorded): the
 * envelope's `meta` field carries record-owned flags only, so the serializer
 * receives the run-time record-owned meta record as its OPTIONAL third argument
 * (a meta-less double stays a valid serializer — the committed queue/atomicity
 * doubles call it with two arguments; V01-3 pins the meta contract).
 */
export interface SnapshotSerializer {
	serialize(
		entries: readonly unknown[],
		exportedAt: string,
		recordMeta?: SnapshotRecordMeta,
	): string;
}

/** Record-owned meta flags exactly as they travel inside the snapshot envelope. */
export type SnapshotRecordMeta = Readonly<Record<string, string>>;

/** Injected clock producing ISO 8601 UTC strings (deterministic in tests). */
export type BackupClock = () => string;

/**
 * The exact-shape reference validation (S01-4; shared by the setup decision
 * module and the persisted-state derivation so the page can never disagree
 * with itself about what "persisted" means): a platform discriminator from the
 * locked pair, a nonblank URI/bookmark, and a nonblank display name.
 */
export function isWellFormedFolderReference(value: unknown): value is BackupFolderReference {
	if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
	const ref = value as Record<string, unknown>;
	if (ref.platform !== "android-saf" && ref.platform !== "ios-bookmark") return false;
	if (typeof ref.uri !== "string" || ref.uri.trim().length === 0) return false;
	if (typeof ref.displayName !== "string" || ref.displayName.trim().length === 0) return false;
	return true;
}
