import { StrictInventoryError } from "./android-strict-tree.ts";
import { acknowledgePrivate, readConfirmedRecord } from "./confirmed-backup.ts";
import {
	admitOldJournal,
	findAuthority,
	matchesAuthority,
	ReplacementAuthorityStore,
} from "./replacement-authority.ts";
import {
	isCompleteSnapshot,
	parseReplacementJournal,
	sameContent,
	utf8Length,
	validOperation,
} from "./replacement-journal.ts";
import {
	type AuthorityEventKind,
	type ContentIdentity,
	type DocumentIdentity,
	REPLACEMENT_JOURNAL_PREFIX,
	type ReplacementAuthority,
	type ReplacementContext,
	type ReplacementJournal,
	type ReplacementPhase,
	type ReplacementReceipt,
	type ReplacementRole,
	replacementNames,
	type SnapshotDocuments,
	SPACE_JOURNAL_PREFIX,
} from "./replacement-types.ts";
import { ConflictRetention } from "./retention.ts";

const roles = ["F", "P", "T"] as const;
const refuse = () => new Error("backup replacement ownership or recovery is ambiguous");

/** One bounded pass over a bound folder. No payload is persisted in the local ledger. */
export class SnapshotReplacement {
	journal: ReplacementJournal | null = null;
	private key = "";
	private fingerprint = "";
	private uncertainCheckpoint = false;
	private authorityRefused = false;
	private inventoryClassified = false;
	private metadataOnlyReadFailure = false;
	private listingUnavailable = false;
	private failedTempWrite: { journal: string; authority: string } | null = null;
	private recovered = false;
	private authority: ReplacementAuthorityStore | null = null;
	private retention: ConflictRetention | null = null;
	private identities = new Map<string, ContentIdentity>();
	readonly documents: SnapshotDocuments;
	readonly context: ReplacementContext;
	readonly spaceId: string | null;
	constructor(
		documents: SnapshotDocuments,
		context: ReplacementContext,
		spaceId: string | null = null,
	) {
		this.documents = documents;
		this.context = context;
		this.spaceId = spaceId;
	}

	private get names() {
		return replacementNames(this.spaceId);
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
		this.listingUnavailable = false;
		let listed: readonly DocumentIdentity[];
		try {
			listed = await this.documents.list();
		} catch (error) {
			if (
				error instanceof Error &&
				["backup document metadata unavailable", "backup document identity changed"].includes(
					error.message,
				)
			)
				this.authorityRefused = true;
			this.listingUnavailable = true;
			throw error;
		}
		for (const document of listed) {
			if (
				Object.values(this.names).some(
					(name) => document.name.startsWith(name) && document.name !== name,
				)
			)
				this.refuseAuthority();
			if (
				![...Object.values(this.names), "forgetfuldrinker-backup-proof.txt"].includes(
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
		return (await this.inventory()).get(this.names[role]) ?? null;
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
	private async transfer(
		phase: ReplacementPhase,
		kind: AuthorityEventKind = "checkpoint",
		options: Parameters<ReplacementAuthorityStore["begin"]>[2] = {},
	): Promise<void> {
		if (!this.journal || !this.authority || this.authorityRefused) throw refuse();
		this.journal.phase = phase;
		this.uncertainCheckpoint = true;
		await this.authority.begin(this.journal, kind, options);
		await acknowledgePrivate(this.context.meta, this.key, this.authority.value!.transition.nextJ);
		await this.authority.settle();
		this.uncertainCheckpoint = false;
	}
	async checkpoint(phase: ReplacementPhase): Promise<void> {
		await this.transfer(
			phase,
			phase === "repairing" ? "repair" : phase === "completed" ? "complete" : "checkpoint",
		);
	}
	private async initialize(readOnly = false): Promise<void> {
		this.inventoryClassified = false;
		this.metadataOnlyReadFailure = false;
		this.fingerprint = (await this.identity(this.documents.reference.uri)).sha256;
		this.key =
			(this.spaceId === null ? REPLACEMENT_JOURNAL_PREFIX : SPACE_JOURNAL_PREFIX) +
			this.fingerprint;
		const raw = await this.context.meta.get(this.key);
		this.authority = new ReplacementAuthorityStore(
			this.context,
			this.fingerprint,
			this.documents.reference,
			this.spaceId,
		);
		try {
			this.journal =
				raw === null
					? null
					: parseReplacementJournal(raw, this.fingerprint, this.documents.reference, this.spaceId);
			await this.authority.load(raw);
			if (
				!this.journal &&
				this.authority.value &&
				!(
					this.authority.value.transition.acceptedJ === null &&
					this.authority.value.transition.fromRevision === 0 &&
					["initialize", "compatibility-admission"].includes(this.authority.value.transition.kind)
				)
			)
				this.refuseAuthority();
			if (this.journal && !this.authority.value) admitOldJournal(this.journal);
		} catch (error) {
			this.authorityRefused = true;
			throw error;
		}
		// Provider exceptions retain their bounded recovery controls. Only explicit
		// identity/content/provenance contradictions latch an authority refusal.
		const readFailure = await this.classifyInventory(true);
		let confirmedCompletion = false;
		try {
			const c = await readConfirmedRecord(this.context.meta, this.context.crypto);
			if (
				c &&
				this.journal &&
				c.operationId === this.journal.operationId &&
				(c.fingerprint !== this.journal.fingerprint ||
					!c.final ||
					JSON.stringify(c.final) !== JSON.stringify(this.journal.roles.F) ||
					!c.candidate ||
					!sameContent(c.candidate, this.journal.candidate))
			)
				this.refuseAuthority();
			confirmedCompletion =
				c?.origin === "native" &&
				c.operationId === this.journal?.operationId &&
				c.fingerprint === this.journal.fingerprint &&
				JSON.stringify(c.folder) === JSON.stringify(this.journal.folder) &&
				JSON.stringify(c.final) === JSON.stringify(this.journal.roles.F) &&
				c.candidate !== null &&
				sameContent(c.candidate, this.journal.candidate);
		} catch (error) {
			this.authorityRefused = true;
			throw error;
		}
		if (readFailure) {
			// This permits only the failure marker, never content-dependent provider work.
			this.metadataOnlyReadFailure =
				confirmedCompletion || readFailure.acknowledgedTempWrite === true;
			throw readFailure.error;
		}
		this.retention = new ConflictRetention(this.documents, this.context, this.fingerprint);
		try {
			await this.retention.load();
			await this.retention.archives();
		} catch (error) {
			this.authorityRefused = true;
			throw error;
		}
		this.inventoryClassified = true;
		if (readOnly) return;
		if (this.authority.value && this.journal) {
			if (this.retention.value?.release) {
				if (this.authority.value.transition.kind === "checkpoint") {
					this.uncertainCheckpoint = true;
					await this.retention.finishRemoval(this.authority.value, raw!);
					this.uncertainCheckpoint = false;
				} else this.retention.checkRelease(this.authority.value);
			}
			const k = this.authority.value;
			const effective =
				k.transition.kind === "create" && k.transition.fromRevision !== k.revision
					? parseReplacementJournal(
							k.transition.nextJ,
							this.fingerprint,
							this.documents.reference,
							this.spaceId,
						)
					: this.journal;
			this.uncertainCheckpoint = true;
			await this.retention.collect(effective, k, raw!, confirmedCompletion, this.authority.raw!);
			this.uncertainCheckpoint = false;
			if (k.transition.kind === "remove") await this.gateRecordedRemoval();
		}

		if (
			this.authority.value &&
			this.authority.value.transition.fromRevision !== this.authority.value.revision
		) {
			const k = this.authority.value;
			// Reconcile the one independently recorded event. No provider effect is replayed here.
			this.uncertainCheckpoint = true;
			if (raw !== k.transition.nextJ || k.transition.acceptedJ === k.transition.nextJ)
				await acknowledgePrivate(this.context.meta, this.key, k.transition.nextJ);
			await this.authority.settle();
			this.journal = parseReplacementJournal(
				k.transition.nextJ,
				this.fingerprint,
				this.documents.reference,
				this.spaceId,
			);
			this.uncertainCheckpoint = false;
		}
		if (this.journal && !this.authority.value) {
			const base = await this.authority.seed(this.journal, true);
			await this.transfer(this.journal.phase, "compatibility-admission", { base });
			this.uncertainCheckpoint = true;
			await this.retention.collect(
				this.journal,
				this.authority.value!,
				this.authority.accepted!,
				confirmedCompletion,
				this.authority.raw!,
			);
			this.uncertainCheckpoint = false;
		}

		if (this.authority.value?.transition.kind === "remove") await this.resumeRemoval();
		else if (this.retention.value?.release && this.authority.value) {
			this.uncertainCheckpoint = true;
			await this.retention.finishRemoval(this.authority.value, this.authority.accepted!);
			this.uncertainCheckpoint = false;
		}
	}
	/** Read and classify every source/role before the first metadata or provider mutation. */
	private async classifyInventory(
		deferCompletedReadFailure = false,
	): Promise<{ error: unknown; acknowledgedTempWrite?: boolean } | null> {
		let inventory: Map<string, DocumentIdentity>;
		try {
			inventory = await this.inventory();
		} catch (error) {
			const failed = this.failedTempWrite;
			const k = this.authority?.value;
			if (
				!deferCompletedReadFailure ||
				!this.listingUnavailable ||
				this.authorityRefused ||
				this.uncertainCheckpoint ||
				!failed ||
				!k ||
				this.authority?.accepted !== failed.journal ||
				JSON.stringify(this.journal) !== failed.journal ||
				JSON.stringify(k) !== failed.authority
			)
				throw error;
			// Only this live producer's acknowledged, fully classified pre-write
			// state can retain diagnostic permission. Fresh K/J parsing above and
			// the C check below still precede the phase-only transfer. No inventory
			// or content permission is inferred from the unavailable listing.
			return { error, acknowledgedTempWrite: true };
		}
		const pending = this.authority?.value;
		const j =
			pending?.transition.kind === "create" && pending.transition.fromRevision !== pending.revision
				? parseReplacementJournal(
						pending.transition.nextJ,
						this.fingerprint,
						this.documents.reference,
						this.spaceId,
					)
				: this.journal;
		if (!j) {
			const f = inventory.get(this.names.F);
			if (f && (inventory.has(this.names.P) || inventory.has(this.names.T))) this.refuseAuthority();
			let identity: ContentIdentity | null = null;
			for (const document of inventory.values()) {
				const receipt = await this.observeUnowned(document);
				if (identity && !sameContent(identity, receipt)) this.refuseAuthority();
				identity = receipt;
			}
			return null;
		}
		const k = this.authority?.value;
		const t = k?.transition;
		if (
			deferCompletedReadFailure &&
			j.phase === "completed" &&
			k &&
			t?.kind === "checkpoint" &&
			t.fromRevision === k.revision &&
			t.acceptedJ === t.nextJ &&
			this.authority?.accepted === t.nextJ &&
			roles.every(
				(role) => !j.roles[role] || findAuthority(k, j.roles[role]!).origin.kind === "created",
			)
		) {
			// Closed K/J already admit every origin, including the removed historical source.
			// Check ALL live identities before tolerating an ordinary content-read exception.
			const receipts: ReplacementReceipt[] = [];
			for (const role of roles) {
				const r = j.roles[role];
				const d = inventory.get(this.names[role]);
				if (r ? !d || d.uri !== r.uri : d) this.refuseAuthority();
				if (r) receipts.push(r);
			}
			if (j.source && !receipts.some((r) => r.uri === j.source?.uri)) {
				const d = inventory.get(j.source.name);
				if (d?.uri === j.source.uri) receipts.push(j.source);
			}
			let failure: { error: unknown } | null = null;
			for (const receipt of receipts) {
				let text: string;
				try {
					text = await this.documents.read(inventory.get(receipt.name)!);
				} catch (error) {
					if (
						error instanceof Error &&
						["backup document identity changed", "backup document UTF-8 readback differs"].includes(
							error.message,
						)
					) {
						this.authorityRefused = true;
						throw error;
					}
					failure ??= { error };
					continue;
				}
				// A readable later contradiction wins over an earlier ordinary read failure.
				if (!isCompleteSnapshot(text) || !sameContent(receipt, await this.identity(text)))
					this.refuseAuthority();
			}
			return failure;
		}
		const cleared = t?.kind === "remove-clear";
		const target = k?.receipts.find((r) => r.id === t?.targetReceiptId);
		for (const role of roles) {
			const r = j.roles[role];
			const d = inventory.get(this.names[role]);
			if (d && (!r || d.uri !== r.uri)) {
				const source = j.source;
				// Read-only orphan sources never become owned live roles.
				if (
					!source ||
					source.creatorOperationId !== null ||
					source.uri !== d.uri ||
					source.name !== d.name ||
					role === "F"
				)
					this.refuseAuthority();
				await this.verify(source);
				continue;
			}
			if (!r) continue;
			if (!d) {
				if (
					!target ||
					target.document.uri !== r.uri ||
					!["remove", "remove-clear"].includes(t!.kind)
				)
					this.refuseAuthority();
				if (t!.kind === "remove" && t!.fromRevision !== k!.revision) this.refuseAuthority();
				continue;
			}
			if (cleared && target?.document.uri === r.uri) this.refuseAuthority();
			const text = await this.documents.read(d);
			if (isCompleteSnapshot(text)) {
				if (!sameContent(r, await this.identity(text))) this.refuseAuthority();
			} else {
				const allowed =
					r.creatorOperationId === j.operationId &&
					!j.bookkeeping &&
					((role === "F" && ["promoting", "repairing", "needs-recovery"].includes(j.phase)) ||
						(role === "P" && ["protecting", "needs-recovery"].includes(j.phase)) ||
						(role === "T" && ["staging", "needs-recovery"].includes(j.phase)));
				if (!allowed) this.refuseAuthority();
			}
		}
		if (j.source && !Object.values(j.roles).some((r) => r?.uri === j.source?.uri)) {
			const d = inventory.get(j.source.name);
			if (d?.uri === j.source.uri) await this.verify(j.source);
		}
		if (
			!j.source &&
			roles.every((role) => !j.roles[role]) &&
			(await this.documents.list()).some(
				(d) => this.spaceId === null || Object.values(this.names).includes(d.name),
			)
		)
			this.refuseAuthority();
		if (k) {
			// All metadata projections were closed-parsed before touching the inventory.
			if (t?.kind === "remove" || t?.kind === "remove-clear") {
				const survivor = k.receipts.find((r) => r.id === t.survivorReceiptId);
				const r = Object.values(j.roles).find(
					(r) => r && survivor && matchesAuthority(survivor, r),
				);
				if (!r) this.refuseAuthority();
				await this.verify(r);
			}
		}
		return null;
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
			version: this.spaceId === null ? 1 : 2,
			...(this.spaceId === null ? {} : { spaceId: this.spaceId }),
			operationId,
			folder: { ...this.documents.reference },
			fingerprint: this.fingerprint,
			phase: "prepared",
			candidate: { byteLength: candidate.byteLength, sha256: candidate.sha256 },
			source,
			roles: {
				F: source?.name === this.names.F ? source : null,
				P: prior?.roles.P ?? null,
				T: null,
			},
			bookkeeping: false,
		};
		const authority = this.authority;
		if (!authority) throw refuse();
		if (!authority.value) {
			await this.transfer("prepared", "initialize", {
				base: await authority.seed(this.journal, false),
			});
		} else {
			const base = authority.value;
			const sourceRecord = source ? findAuthority(base, source) : null;
			const carried = {
				F: sourceRecord?.id ?? null,
				P: prior?.roles.P ? findAuthority(base, prior.roles.P).id : null,
				T: null,
			};
			const next: ReplacementAuthority = {
				...base,
				operation: {
					id: operationId,
					candidate: this.journal.candidate,
					source: sourceRecord
						? {
								receiptId: sourceRecord.id,
								access:
									sourceRecord.origin.kind === "legacy-final" ||
									sourceRecord.origin.kind === "read-only-orphan"
										? sourceRecord.origin.kind
										: "owned",
							}
						: null,
					carried,
				},
			};
			await this.transfer("prepared", "handoff", { base: next });
		}
	}
	async create(
		role: ReplacementRole,
		text: string,
		phase: ReplacementPhase,
	): Promise<ReplacementReceipt> {
		this.failedTempWrite = null;
		if (!this.journal) throw refuse();
		if (await this.document(role)) this.refuseAuthority();
		const created = await this.documents.create(this.names[role]);
		const resolved = await this.document(role);
		if (
			created.kind !== "file" ||
			created.name !== this.names[role] ||
			!created.uri ||
			resolved?.uri !== created.uri
		)
			this.refuseAuthority();
		const receipt: ReplacementReceipt = {
			...created,
			...(await this.identity(text)),
			creatorOperationId: this.journal.operationId,
		};
		const authority = this.authority;
		if (!authority?.value) throw refuse();
		const eventId = await authority.uuid();
		const record = await authority.receipt(receipt, {
			kind: "created",
			eventId,
			creatorOperationId: this.journal.operationId,
			role,
		});
		const base = { ...authority.value, receipts: [...authority.value.receipts, record] };
		this.journal.roles[role] = receipt;
		await this.transfer(phase, "create", { base, eventId });
		if ((await this.documents.read(await this.resolve(receipt))) !== "") this.refuseAuthority();
		// A T write may make the provider unavailable. Retain only the exact
		// live create acknowledgement, after all roles/source have been checked.
		if (role === "T") await this.classifyInventory();
		const target = await this.resolve(receipt);
		const admitted =
			role === "T" &&
			phase === "staging" &&
			!this.journal.bookkeeping &&
			!this.uncertainCheckpoint &&
			!this.authorityRefused &&
			findAuthority(authority.value!, receipt).origin.kind === "created"
				? { journal: authority.accepted!, authority: JSON.stringify(authority.value) }
				: null;
		try {
			await this.documents.write(target, text);
		} catch (error) {
			if (
				error instanceof Error &&
				["backup document identity changed", "backup document UTF-8 readback differs"].includes(
					error.message,
				)
			)
				this.authorityRefused = true;
			this.failedTempWrite = admitted;
			throw error;
		}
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
		if (
			!receipt ||
			(receipt.creatorOperationId === null && role !== "F") ||
			receipt.uri === survivor.uri
		)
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
		const authority = this.authority;
		if (!authority?.value) throw refuse();
		const target = findAuthority(authority.value, receipt).id;
		const survivorId = findAuthority(authority.value, survivor).id;
		const eventId = await authority.uuid();
		const options = { target, survivor: survivorId, eventId };
		const planned = await authority.plan(this.journal, "remove", options);
		this.uncertainCheckpoint = true;
		await this.retention?.beforeRemoval(planned, actual, sameContent(receipt, survivor));
		this.uncertainCheckpoint = false;
		await this.transfer(this.journal.phase, "remove", options);
		await this.documents.remove(await this.resolve(receipt));
		await this.confirmRemoval(role, receipt, actual);
		await this.clearRemoval(role, this.journal.phase);
		if (this.journal.phase !== phase) await this.checkpoint(phase);
	}
	private async clearRemoval(role: ReplacementRole, phase: ReplacementPhase): Promise<void> {
		const t = this.authority?.value?.transition;
		if (!this.journal || t?.kind !== "remove") this.refuseAuthority();
		const target = t.targetReceiptId!;
		const survivor = t.survivorReceiptId!;
		this.journal.roles[role] = null;
		await this.transfer(phase, "remove-clear", { target, survivor });
		this.uncertainCheckpoint = true;
		await this.retention?.finishRemoval(this.authority!.value!, this.authority!.accepted!);
		this.uncertainCheckpoint = false;
	}
	private async gateRecordedRemoval(): Promise<void> {
		const k = this.authority?.value;
		if (!k || k.transition.kind !== "remove") this.refuseAuthority();
		const target = k.receipts.find((r) => r.id === k.transition.targetReceiptId)!;
		const survivor = k.receipts.find((r) => r.id === k.transition.survivorReceiptId)!;
		const role = roles.find(
			(role) => this.journal?.roles[role] && matchesAuthority(target, this.journal.roles[role]!),
		);
		const safe = Object.values(this.journal!.roles).find((r) => r && matchesAuthority(survivor, r));
		if (!role || !safe) this.refuseAuthority();
		const present = await this.document(role);
		if (!present) return; // Original armed-absence compatibility supplies no retroactive copy claim.
		await this.verify(safe);
		const actual = await this.documents.read(await this.resolve(this.journal!.roles[role]!));
		this.uncertainCheckpoint = true;
		await this.retention?.beforeRemoval(k, actual, sameContent(target.content, survivor.content));
		this.uncertainCheckpoint = false;
	}
	private async resumeRemoval(): Promise<void> {
		const k = this.authority?.value;
		const j = this.journal;
		if (!k || !j || k.transition.kind !== "remove") this.refuseAuthority();
		const target = k.receipts.find((r) => r.id === k.transition.targetReceiptId)!;
		const survivor = k.receipts.find((r) => r.id === k.transition.survivorReceiptId)!;
		const role = roles.find((role) => j.roles[role] && matchesAuthority(target, j.roles[role]!));
		const safe = Object.values(j.roles).find((r) => r && matchesAuthority(survivor, r));
		if (!role || !safe) this.refuseAuthority();
		await this.verify(safe);
		const d = await this.document(role);
		if (d) {
			const receipt = j.roles[role]!;
			const actual = await this.documents.read(await this.resolve(receipt));
			if (isCompleteSnapshot(actual)) {
				if (!sameContent(receipt, await this.identity(actual))) this.refuseAuthority();
			} else if (
				receipt.creatorOperationId !== j.operationId ||
				!(
					(role === "F" && ["promoting", "repairing", "needs-recovery"].includes(j.phase)) ||
					(role === "P" && ["protecting", "needs-recovery"].includes(j.phase)) ||
					(role === "T" && ["staging", "needs-recovery"].includes(j.phase))
				)
			)
				this.refuseAuthority();
			await this.verify(safe);
			if ((await this.documents.read(await this.resolve(receipt))) !== actual)
				this.refuseAuthority();
			this.uncertainCheckpoint = true;
			await this.retention?.beforeRemoval(k, actual, sameContent(receipt, safe));
			this.uncertainCheckpoint = false;
			await this.documents.remove(await this.resolve(receipt));
			await this.confirmRemoval(role, receipt, actual);
		}
		await this.clearRemoval(role, j.phase);
	}
	private async reconcile(): Promise<void> {
		const journal = this.journal;
		if (!journal) return;
		const inventory = await this.inventory();
		for (const role of roles) {
			const document = inventory.get(this.names[role]);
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
				if (
					(await this.documents.list()).some(
						(d) => this.spaceId === null || Object.values(this.names).includes(d.name),
					)
				)
					throw refuse();
			} catch (error) {
				this.authorityRefused = true;
				throw error;
			}
			return;
		}
		let finalText: string | null = null;
		if (inventory.has(this.names.F)) {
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
					this.refuseAuthority();
				} else if (role === "T") {
					if (
						journal.phase === "promoting" &&
						journal.roles.F.creatorOperationId !== journal.operationId
					)
						await this.checkpoint("repairing");
					if (
						journal.roles.F.creatorOperationId === journal.operationId &&
						sameContent(journal.roles.F, journal.candidate) &&
						journal.phase !== "established"
					)
						await this.checkpoint("established");
					const c = await readConfirmedRecord(this.context.meta, this.context.crypto);
					if (
						c?.operationId === journal.operationId &&
						(c.fingerprint !== journal.fingerprint ||
							!c.final ||
							JSON.stringify(c.final) !== JSON.stringify(journal.roles.F) ||
							!c.candidate ||
							!sameContent(c.candidate, journal.candidate))
					)
						this.refuseAuthority();
					await this.remove(role, journal.roles.F, journal.phase, true);
				} else {
					const text = await this.documents.read(await this.resolve(receipt));
					if (isCompleteSnapshot(text)) await this.verify(receipt);
					else await this.remove(role, journal.roles.F, journal.phase, true);
				}
			}
			if (journal.phase !== "established") await this.checkpoint("established");
			return;
		}
		const source = journal.roles.P ?? (journal.source === null ? journal.roles.T : journal.source);
		if (!source || source.name === this.names.F) {
			this.authorityRefused = true;
			throw refuse();
		}
		const bytes = await this.verify(source);
		await this.checkpoint("repairing");
		if (inventory.has(this.names.F)) {
			await this.checkpoint("promoting");
			await this.remove("F", source, "repairing", true);
		} else if (journal.roles.F) this.refuseAuthority();
		await this.create("F", bytes, "repairing");
		await this.checkpoint("established");
		// Preserve the T receipt until repaired F is acknowledged and T removal
		// is itself reconciled. A new prepared handoff must not orphan owned T.
		if (journal.roles.T && journal.roles.F) {
			// Reclassify every retained role after repair; remove independently proves
			// complete F, exact T and distinct identities before arming deletion.
			await this.classifyInventory();
			await this.remove("T", journal.roles.F, "established", true);
		}
	}
	/** New-writer preflight is read-only, including compatibility classification. */
	async inspect(): Promise<void> {
		await this.initialize(true);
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
		const final = inventory.get(this.names.F);
		if (final) {
			await this.observeUnowned(final);
			if (inventory.has(this.names.P) || inventory.has(this.names.T)) throw refuse();
			return;
		}
		const candidates: Array<{ receipt: ReplacementReceipt; text: string }> = [];
		for (const role of ["P", "T"] as const) {
			const document = inventory.get(this.names[role]);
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
		const final = inventory.get(this.names.F);
		const recordedFinal = this.journal?.roles.F ?? null;
		// Database/proof work may have yielded since recovery. Re-prove the
		// recorded F, without starting a second pre-write repair pass.
		if (recordedFinal) await this.verify(recordedFinal);
		else if (this.journal && final) this.refuseAuthority();
		const source = recordedFinal ?? (final ? await this.observeUnowned(final) : null);
		for (const role of ["P", "T"] as const) {
			const present = inventory.get(this.names[role]);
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
			await this.remove("F", previous, "promoting");
		}
		await this.create("F", text, "promoting");
		await this.checkpoint("established");
		boundary?.("after-rename");
	}
	async finish(): Promise<void> {
		if (!this.journal?.roles.F) throw refuse();
		const confirmed = await readConfirmedRecord(this.context.meta, this.context.crypto);
		if (
			!confirmed ||
			confirmed.origin !== "native" ||
			confirmed.operationId !== this.journal.operationId ||
			confirmed.fingerprint !== this.journal.fingerprint ||
			JSON.stringify(confirmed.folder) !== JSON.stringify(this.journal.folder) ||
			!confirmed.candidate ||
			!sameContent(confirmed.candidate, this.journal.candidate) ||
			JSON.stringify(confirmed.final) !== JSON.stringify(this.journal.roles.F)
		)
			this.refuseAuthority();
		await this.verify(this.journal.roles.F);
		if (this.journal.roles.T) await this.remove("T", this.journal.roles.F, "established");
		this.journal.bookkeeping = true;
		await this.checkpoint("completed");
	}
	/** One immediate pass only; a checkpoint uncertainty never authorizes more file work. */
	async recoverFailure(
		independentMarker?: (checkpoint: () => Promise<void>) => Promise<void>,
	): Promise<void> {
		if (this.uncertainCheckpoint || this.authorityRefused) return;
		try {
			await this.recover();
		} catch (error) {
			// A strict query failure grants no new repair permission. The original live
			// failed-T diagnostic is independently justified by exact acknowledged J/K/C,
			// not by missing rows; keep only that metadata-only exception.
			if (error instanceof StrictInventoryError && !this.metadataOnlyReadFailure) return;
			if (
				this.journal &&
				(this.inventoryClassified || this.metadataOnlyReadFailure) &&
				!this.uncertainCheckpoint &&
				!this.authorityRefused
			) {
				try {
					const k = this.authority?.value;
					// An already acknowledged diagnostic is not a new transition. Repeated
					// failed entries must not consume authority revisions without progress.
					if (
						this.journal.phase === "needs-recovery" &&
						k?.transition.kind === "checkpoint" &&
						k.transition.fromRevision === k.revision &&
						k.transition.acceptedJ === k.transition.nextJ &&
						this.authority?.accepted === k.transition.nextJ &&
						k.transition.nextJ === JSON.stringify(this.journal)
					)
						return;
					const checkpoint = () => this.checkpoint("needs-recovery");
					if (error instanceof StrictInventoryError && independentMarker)
						await independentMarker(checkpoint);
					else await checkpoint();
				} catch {
					/* Retain the prior durable ledger. */
				}
			}
		}
	}
}
