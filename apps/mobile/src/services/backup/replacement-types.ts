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
	version: 1;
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
