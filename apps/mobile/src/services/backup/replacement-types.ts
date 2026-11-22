import type { BackupFolderReference, MetaBookkeepingPort } from "./ports.ts";

export const REPLACEMENT_NAMES = {
	F: "forgetfuldrinker-backup.json",
	P: "forgetfuldrinker-backup.previous.json",
	T: "forgetfuldrinker-backup.tmp.json",
} as const;
export const REPLACEMENT_JOURNAL_PREFIX = "backup_replacement_journal:";
export type ReplacementRole = keyof typeof REPLACEMENT_NAMES;
export type DocumentIdentity = { name: string; uri: string; kind: "file" | "directory" };
/** Native handles are resolved from fresh listings, never constructed from journal URIs. */
export interface SnapshotDocuments {
	reference: BackupFolderReference;
	list(): Promise<readonly DocumentIdentity[]>;
	create(name: string): Promise<DocumentIdentity>;
	read(document: DocumentIdentity): Promise<string>;
	write(document: DocumentIdentity, text: string): Promise<void>;
	remove(document: DocumentIdentity): Promise<void>;
}
export interface ReplacementCrypto {
	sha256(text: string): Promise<string>;
	uuid(): Promise<string>;
}
export type ReplacementContext = { meta: MetaBookkeepingPort; crypto: ReplacementCrypto };
export type ContentIdentity = { byteLength: number; sha256: string };
export type ReplacementReceipt = DocumentIdentity &
	ContentIdentity & {
		creatorOperationId: string | null;
	};
export const REPLACEMENT_PHASES = [
	"prepared",
	"protecting",
	"protected",
	"staging",
	"staged",
	"promoting",
	"established",
	"completed",
	"repairing",
	"needs-recovery",
] as const;
export type ReplacementPhase = (typeof REPLACEMENT_PHASES)[number];
export type ReplacementJournal = {
	version: 1 | 2;
	spaceId?: string;
	operationId: string;
	folder: BackupFolderReference;
	fingerprint: string;
	phase: ReplacementPhase;
	candidate: ContentIdentity;
	source: ReplacementReceipt | null;
	roles: Record<ReplacementRole, ReplacementReceipt | null>;
	bookkeeping: boolean;
};

/** A separate process-wide file lock also covers pre-snapshot acquisition proofs. */
let fileTail: Promise<unknown> = Promise.resolve();
export async function withBackupFileLock<T>(job: () => Promise<T>): Promise<T> {
	const result = fileTail.then(job, job);
	fileTail = result.catch(() => undefined);
	return await result;
}

export const REPLACEMENT_AUTHORITY_PREFIX = "backup_replacement_authority:";
export const BACKUP_LAST_CONFIRMED = "backup_last_confirmed";
export type AuthorityOrigin =
	| { kind: "created"; eventId: string; creatorOperationId: string; role: ReplacementRole }
	| { kind: "v1-current"; operationId: string; role: ReplacementRole }
	| { kind: "legacy-final" }
	| { kind: "read-only-orphan" };
export type AuthorityReceipt = {
	id: string;
	document: DocumentIdentity & { kind: "file" };
	content: ContentIdentity;
	origin: AuthorityOrigin;
};
export type AuthorityOperation = {
	id: string;
	candidate: ContentIdentity;
	source: { receiptId: string; access: "owned" | "legacy-final" | "read-only-orphan" } | null;
	carried: Record<ReplacementRole, string | null>;
};
export type AuthorityEventKind =
	| "initialize"
	| "compatibility-admission"
	| "handoff"
	| "create"
	| "checkpoint"
	| "remove"
	| "remove-clear"
	| "repair"
	| "complete";
export type ReplacementAuthority = {
	version: 1 | 2;
	spaceId?: string;
	folder: BackupFolderReference;
	fingerprint: string;
	revision: number;
	operation: AuthorityOperation;
	receipts: AuthorityReceipt[];
	transition: {
		eventId: string;
		kind: AuthorityEventKind;
		fromRevision: number;
		fromOperationId: string | null;
		toOperationId: string;
		acceptedJ: string | null;
		nextJ: string;
		targetReceiptId: string | null;
		survivorReceiptId: string | null;
	};
};
export type ConfirmedBackup = {
	version: 1 | 2;
	spaceId?: string;
	origin: "native" | "legacy-compatible";
	folder: BackupFolderReference;
	fingerprint: string;
	operationId: string | null;
	timestamp: string;
	candidate: ContentIdentity | null;
	final: ReplacementReceipt | null;
};

export const REPLACEMENT_SPACE_PREFIX = "backup_replacement_space:";
export const SPACE_JOURNAL_PREFIX = "backup_replacement_space_journal:";
export const SPACE_AUTHORITY_PREFIX = "backup_replacement_space_authority:";
export function replacementNames(spaceId: string | null = null): Record<ReplacementRole, string> {
	if (spaceId === null) return REPLACEMENT_NAMES;
	if (!/^[1-9][0-9]*$/.test(spaceId)) throw new Error("backup space identity invalid");
	const base = `forgetfuldrinker-backup.space.${spaceId}`;
	return { F: `${base}.json`, P: `${base}.previous.json`, T: `${base}.tmp.json` };
}
export type SelectedFolderContinuation = {
	kind: "selected-folder";
	reference: BackupFolderReference;
};
