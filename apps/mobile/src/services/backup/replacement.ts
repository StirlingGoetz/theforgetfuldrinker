import {
	isCompleteSnapshot,
	parseReplacementJournal,
	sameContent,
	utf8Length,
	validOperation,
} from "./replacement-journal.ts";
import {
	type ContentIdentity,
	type DocumentIdentity,
	REPLACEMENT_JOURNAL_PREFIX,
	REPLACEMENT_NAMES,
	type ReplacementContext,
	type ReplacementJournal,
	type ReplacementPhase,
	type ReplacementReceipt,
	type ReplacementRole,
	type SnapshotDocuments,
} from "./replacement-types.ts";

const roles = ["F", "P", "T"] as const;
const refuse = () => new Error("backup replacement ownership or recovery is ambiguous");

/** One bounded pass over a bound folder. No payload is persisted in the local ledger. */
export class SnapshotReplacement {
	journal: ReplacementJournal | null = null;
	private key = "";
	private fingerprint = "";
	private uncertainCheckpoint = false;
	private authorityRefused = false;
	private recovered = false;
	private identities = new Map<string, ContentIdentity>();
	readonly documents: SnapshotDocuments;
	readonly context: ReplacementContext;
	constructor(documents: SnapshotDocuments, context: ReplacementContext) {
		this.documents = documents;
		this.context = context;
	}

	async identity(text: string): Promise<ContentIdentity> {
		const cached = this.identities.get(text);
		if (cached) return cached;
		const sha256 = await this.context.crypto.sha256(text);
		if (!/^[a-f0-9]{64}$/.test(sha256)) throw new Error("backup replacement digest unavailable");
		const identity = { byteLength: utf8Length(text), sha256 };
		this.identities.set(text, identity);
		return identity;
	}
	async inventory(): Promise<Map<string, DocumentIdentity>> {
		const found = new Map<string, DocumentIdentity>();
		for (const document of await this.documents.list()) {
			if (
				![...Object.values(REPLACEMENT_NAMES), "forgetfuldrinker-backup-proof.txt"].includes(
					document.name as never,
				)
			)
				continue;
			if (document.kind !== "file" || !document.uri || found.has(document.name))
				this.refuseAuthority();
			found.set(document.name, document);
		}
		if (found.has("forgetfuldrinker-backup-proof.txt")) this.refuseAuthority();
		return found;
	}
	async document(role: ReplacementRole): Promise<DocumentIdentity | null> {
		return (await this.inventory()).get(REPLACEMENT_NAMES[role]) ?? null;
	}
	private refuseAuthority(): never {
		this.authorityRefused = true;
		throw refuse();
	}
	private ownsCurrentReceipt(role: ReplacementRole, receipt: ReplacementReceipt): boolean {
		return (
			this.journal?.roles[role] === receipt &&
			receipt.creatorOperationId !== null &&
			receipt.creatorOperationId === this.journal.operationId
		);
	}
	async resolve(receipt: ReplacementReceipt): Promise<DocumentIdentity> {
		const document = (await this.inventory()).get(receipt.name);
		if (!document || document.uri !== receipt.uri) this.refuseAuthority();
		return document;
	}
	async verify(receipt: ReplacementReceipt, creating?: ReplacementRole): Promise<string> {
		const text = await this.documents.read(await this.resolve(receipt));
		if (!isCompleteSnapshot(text)) {
			const phase = this.journal?.phase;
			const currentWrite =
				creating !== undefined &&
				this.ownsCurrentReceipt(creating, receipt) &&
				((creating === "P" && phase === "protecting") ||
					(creating === "T" && phase === "staging") ||
					(creating === "F" && (phase === "promoting" || phase === "repairing")));
			const interruptedTemp =
				this.ownsCurrentReceipt("T", receipt) &&
				(phase === "staging" || phase === "needs-recovery");
			// A short write with acknowledged creation can use bounded recovery.
			// A verification of retained authority cannot authorize that recovery.
			if (!currentWrite && !interruptedTemp) this.refuseAuthority();
			throw refuse();
		}
		if (!sameContent(receipt, await this.identity(text))) {
			// Explicit retained-content/authority mismatch: failure handling must not
			// rewrite J or mutate either retained generation. Provider exceptions do
			// not take this arm and remain ordinarily recoverable.
			this.refuseAuthority();
		}
		return text;
	}
	private async observeUnowned(document: DocumentIdentity): Promise<ReplacementReceipt> {
		const text = await this.documents.read(document);
		if (!isCompleteSnapshot(text)) throw refuse();
		return { ...document, ...(await this.identity(text)), creatorOperationId: null };
	}
	async checkpoint(phase: ReplacementPhase): Promise<void> {
		if (!this.journal) throw refuse();
		this.journal.phase = phase;
		const raw = JSON.stringify(this.journal);
		this.uncertainCheckpoint = true;
		await this.context.meta.set(this.key, raw);
		if ((await this.context.meta.get(this.key)) !== raw)
			throw new Error("backup replacement checkpoint unconfirmed");
		this.uncertainCheckpoint = false;
	}
	private async initialize(): Promise<void> {
		this.fingerprint = (await this.identity(this.documents.reference.uri)).sha256;
		this.key = REPLACEMENT_JOURNAL_PREFIX + this.fingerprint;
		await this.inventory();
		const raw = await this.context.meta.get(this.key);
		try {
			this.journal =
				raw === null
					? null
					: parseReplacementJournal(raw, this.fingerprint, this.documents.reference);
		} catch (error) {
			// Invalid durable authority cannot be normalized by the failure handler.
			this.authorityRefused = true;
			throw error;
		}
	}
	private async newJournal(
		candidate: ContentIdentity,
		source: ReplacementReceipt | null,
	): Promise<void> {
		const operationId = await this.context.crypto.uuid();
		if (!validOperation(operationId))
			throw new Error("backup replacement operation identity unavailable");
		const prior = this.journal;
		this.journal = {
			version: 1,
			operationId,
			folder: { ...this.documents.reference },
			fingerprint: this.fingerprint,
			phase: "prepared",
			candidate: { byteLength: candidate.byteLength, sha256: candidate.sha256 },
			source,
			roles: {
				F: source?.name === REPLACEMENT_NAMES.F ? source : null,
				P: prior?.roles.P ?? null,
				T: null,
			},
			bookkeeping: false,
		};
		await this.checkpoint("prepared");
	}
	async create(
		role: ReplacementRole,
		text: string,
		phase: ReplacementPhase,
	): Promise<ReplacementReceipt> {
		if (!this.journal) throw refuse();
		if (await this.document(role)) this.refuseAuthority();
		const created = await this.documents.create(REPLACEMENT_NAMES[role]);
		const resolved = await this.document(role);
		if (
			created.kind !== "file" ||
			created.name !== REPLACEMENT_NAMES[role] ||
			!created.uri ||
			resolved?.uri !== created.uri
		)
			this.refuseAuthority();
		const receipt: ReplacementReceipt = {
			...created,
			...(await this.identity(text)),
			creatorOperationId: this.journal.operationId,
		};
		this.journal.roles[role] = receipt;
		// A returned URI is not deletion/write authority until this exact receipt is acknowledged.
		await this.checkpoint(phase);
		if ((await this.documents.read(await this.resolve(receipt))) !== "") this.refuseAuthority();
		await this.documents.write(await this.resolve(receipt), text);
		if ((await this.verify(receipt, role)) !== text) this.refuseAuthority();
		return receipt;
	}
	private async confirmRemoval(
		role: ReplacementRole,
		receipt: ReplacementReceipt,
		priorText: string,
	): Promise<void> {
		const remaining = await this.document(role);
		if (!remaining) return;
		if (remaining.uri !== receipt.uri || (await this.documents.read(remaining)) !== priorText)
			this.refuseAuthority();
		// The provider left the original untouched. Let normal recovery recheck it.
		throw refuse();
	}
	async remove(
		role: ReplacementRole,
		survivor: ReplacementReceipt,
		phase: ReplacementPhase,
		partial = false,
	): Promise<void> {
		if (!this.journal) throw refuse();
		const receipt = this.journal.roles[role];
		if (!receipt || receipt.creatorOperationId === null || receipt.uri === survivor.uri)
			this.refuseAuthority();
		await this.verify(survivor);
		const document = await this.resolve(receipt);
		const actual = await this.documents.read(document);
		const equal = sameContent(receipt, await this.identity(actual)) && isCompleteSnapshot(actual);
		if (
			!equal &&
			!(partial && this.ownsCurrentReceipt(role, receipt) && !isCompleteSnapshot(actual))
		)
			this.refuseAuthority();
		await this.verify(survivor);
		if ((await this.documents.read(await this.resolve(receipt))) !== actual) this.refuseAuthority();
		await this.documents.remove(await this.resolve(receipt));
		await this.confirmRemoval(role, receipt, actual);
		this.journal.roles[role] = null;
		await this.checkpoint(phase);
	}
	private async reconcile(): Promise<void> {
		const journal = this.journal;
		if (!journal) return;
		const inventory = await this.inventory();
		for (const role of roles) {
			const document = inventory.get(REPLACEMENT_NAMES[role]);
			const receipt = journal.roles[role];
			if (document && document.uri !== receipt?.uri) {
				// A no-ledger orphan may be a read-only source, never an owned P/T.
				if (
					role === "F" ||
					document.uri !== journal.source?.uri ||
					journal.source.creatorOperationId !== null
				) {
					this.authorityRefused = true;
					throw refuse();
				}
			}
		}
		if (
			(journal.phase === "prepared" || journal.phase === "staging") &&
			journal.source === null &&
			roles.every((role) => journal.roles[role] === null) &&
			!journal.bookkeeping &&
			inventory.size === 0
		) {
			try {
				// Exact-name filtering cannot prove absence of an unrecorded provider effect.
				if ((await this.documents.list()).length !== 0) throw refuse();
			} catch (error) {
				this.authorityRefused = true;
				throw error;
			}
			return;
		}
		let finalText: string | null = null;
		if (inventory.has(REPLACEMENT_NAMES.F)) {
			const receipt = journal.roles.F;
			if (!receipt) this.refuseAuthority();
			const text = await this.documents.read(await this.resolve(receipt));
			if (isCompleteSnapshot(text)) {
				if (!sameContent(receipt, await this.identity(text))) this.refuseAuthority();
				finalText = text;
			} else if (
				!this.ownsCurrentReceipt("F", receipt) ||
				journal.bookkeeping ||
				!["promoting", "repairing", "needs-recovery"].includes(journal.phase)
			)
				this.refuseAuthority();
		}
		if (journal.phase === "completed") {
			if (finalText === null) this.refuseAuthority();
			if (journal.roles.P) await this.verify(journal.roles.P);
			return;
		}
		if (finalText !== null && journal.roles.F) {
			// Remove only interrupted task-owned fragments; a complete mismatched role is foreign.
			for (const role of ["P", "T"] as const) {
				const receipt = journal.roles[role];
				if (!receipt) continue;
				if (!inventory.has(receipt.name)) {
					journal.roles[role] = null;
					await this.checkpoint(journal.phase);
				} else if (role === "T") {
					await this.remove(role, journal.roles.F, journal.phase, true);
				} else {
					const text = await this.documents.read(await this.resolve(receipt));
					if (isCompleteSnapshot(text)) await this.verify(receipt);
					else await this.remove(role, journal.roles.F, journal.phase, true);
				}
			}
			await this.checkpoint("established");
			return;
		}
		const source = journal.roles.P ?? (journal.source === null ? journal.roles.T : journal.source);
		if (!source || source.name === REPLACEMENT_NAMES.F) {
			this.authorityRefused = true;
			throw refuse();
		}
		const bytes = await this.verify(source);
		await this.checkpoint("repairing");
		if (inventory.has(REPLACEMENT_NAMES.F)) {
			await this.checkpoint("promoting");
			await this.remove("F", source, "repairing", true);
		} else if (journal.roles.F) {
			journal.roles.F = null;
			await this.checkpoint("repairing");
		}
		await this.create("F", bytes, "repairing");
		await this.checkpoint("established");
		// Preserve the T receipt until repaired F is acknowledged and T removal
		// is itself reconciled. A new prepared handoff must not orphan owned T.
		if (journal.roles.T && journal.roles.F) {
			await this.remove("T", journal.roles.F, "repairing", true);
			await this.checkpoint("established");
		}
	}
	/** Recovery alone never writes setup status or timestamps. */
	async recover(): Promise<void> {
		await this.recoverPass();
		this.recovered = true;
	}
	private async recoverPass(): Promise<void> {
		await this.initialize();
		if (this.journal) return await this.reconcile();
		const inventory = await this.inventory();
		const final = inventory.get(REPLACEMENT_NAMES.F);
		if (final) {
			await this.observeUnowned(final);
			if (inventory.has(REPLACEMENT_NAMES.P) || inventory.has(REPLACEMENT_NAMES.T)) throw refuse();
			return;
		}
		const candidates: Array<{ receipt: ReplacementReceipt; text: string }> = [];
		for (const role of ["P", "T"] as const) {
			const document = inventory.get(REPLACEMENT_NAMES[role]);
			if (document) {
				const receipt = await this.observeUnowned(document);
				candidates.push({ receipt, text: await this.verify(receipt) });
			}
		}
		if (!candidates.length) return;
		if (candidates.some((candidate) => candidate.text !== candidates[0]?.text)) throw refuse();
		const source = candidates[0];
		if (!source) throw refuse();
		await this.newJournal(source.receipt, source.receipt);
		await this.checkpoint("repairing");
		await this.create("F", source.text, "repairing");
		await this.checkpoint("established");
	}
	async replace(
		text: string,
		boundary?: (at: "after-temp-write" | "after-rename") => void,
	): Promise<void> {
		if (!isCompleteSnapshot(text))
			throw new Error("backup replacement requires a complete v1 snapshot");
		if (!this.recovered) await this.recover();
		const inventory = await this.inventory();
		const final = inventory.get(REPLACEMENT_NAMES.F);
		const recordedFinal = this.journal?.roles.F ?? null;
		// Database/proof work may have yielded since recovery. Re-prove the
		// recorded F, without starting a second pre-write repair pass.
		if (recordedFinal) await this.verify(recordedFinal);
		else if (this.journal && final) this.refuseAuthority();
		const source = recordedFinal ?? (final ? await this.observeUnowned(final) : null);
		for (const role of ["P", "T"] as const) {
			const present = inventory.get(REPLACEMENT_NAMES[role]);
			const receipt = this.journal?.roles[role];
			if (present && (!receipt || receipt.uri !== present.uri || !receipt.creatorOperationId))
				this.refuseAuthority();
			if (receipt && present) await this.verify(receipt);
		}
		// A single acknowledged handoff carries the old P authority. Never erase J first.
		if (this.journal?.roles.T) throw refuse();
		const candidate = await this.identity(text);
		// Keep verification attached to the durable receipt, even if F changes in place.
		if (recordedFinal) await this.verify(recordedFinal);
		await this.newJournal(candidate, source);
		if (!this.journal) throw refuse();
		if (source) {
			const bytes = await this.verify(source);
			await this.checkpoint("protecting");
			if (this.journal.roles.P) await this.remove("P", source, "protecting");
			await this.verify(source);
			await this.create("P", bytes, "protecting");
			await this.checkpoint("protected");
		}
		await this.checkpoint("staging");
		await this.create("T", text, "staging");
		await this.checkpoint("staged");
		boundary?.("after-temp-write");
		await this.checkpoint("promoting");
		const temp = this.journal.roles.T;
		if (!temp) throw refuse();
		await this.verify(temp);
		if (source) {
			const previous = this.journal.roles.P;
			if (!previous) this.refuseAuthority();
			const retained = await this.verify(previous);
			const actual = await this.verify(source);
			if (retained !== actual) this.refuseAuthority();
			// Legacy F adoption grants this one validated final deletion, not P/T ownership.
			await this.documents.remove(await this.resolve(source));
			await this.confirmRemoval("F", source, actual);
			this.journal.roles.F = null;
			await this.checkpoint("promoting");
		}
		await this.create("F", text, "promoting");
		await this.checkpoint("established");
		boundary?.("after-rename");
	}
	async finish(): Promise<void> {
		if (!this.journal?.roles.F) throw refuse();
		await this.verify(this.journal.roles.F);
		this.journal.bookkeeping = true;
		if (this.journal.roles.T) await this.remove("T", this.journal.roles.F, "established");
		await this.checkpoint("completed");
	}
	/** One immediate pass only; a checkpoint uncertainty never authorizes more file work. */
	async recoverFailure(): Promise<void> {
		if (this.uncertainCheckpoint || this.authorityRefused) return;
		try {
			await this.recover();
		} catch {
			if (this.journal && !this.uncertainCheckpoint && !this.authorityRefused) {
				try {
					await this.checkpoint("needs-recovery");
				} catch {
					/* Retain the prior durable ledger. */
				}
			}
		}
	}
}
