import type { SnapshotWritePorts, SnapshotWriteRequest } from "./atomicity.ts";
import { acknowledgePrivate, readConfirmedRecord } from "./confirmed-backup.ts";

const classifySelectedOldAmbiguity = async (
	...args: Parameters<typeof import("./ownership.ts")["classifySelectedOldAmbiguity"]>
) => (await import("./ownership.ts")).classifySelectedOldAmbiguity(...args);

import {
	parseReplacementAuthority,
	ReplacementAuthorityStore,
	validateProjection,
} from "./replacement-authority.ts";
import {
	isCompleteSnapshot,
	parseReplacementJournal,
	sameContent,
	utf8Length,
	validOperation,
} from "./replacement-journal.ts";
import {
	type DocumentIdentity,
	REPLACEMENT_AUTHORITY_PREFIX,
	REPLACEMENT_JOURNAL_PREFIX,
	REPLACEMENT_SPACE_PREFIX,
	type ReplacementContext,
	type ReplacementJournal,
	replacementNames,
	type SelectedFolderContinuation,
	type SnapshotDocuments,
	SPACE_AUTHORITY_PREFIX,
	SPACE_JOURNAL_PREFIX,
} from "./replacement-types.ts";
import {
	allocatePrivateName,
	ConflictRetention,
	canonicalNumber,
	equalPrivate,
	exactPrivate,
	parseClosedPrivate,
	privateFailure,
} from "./retention.ts";

const probeName = (s: string) => `forgetfuldrinker-backup.space.${s}.proof.txt`;
type Probe = {
	id: string;
	operationId: string;
	spaceId: string;
	baseJ: string;
	baseK: string;
	requestedName: string;
	phase: "intent" | "created" | "verified" | "removing" | "removed";
	receipt: (DocumentIdentity & { kind: "file" }) | null;
};
type SpacePending = {
	id: string;
	reason: "older-compatible-ambiguity" | "valid-lost-create" | "valid-interrupted-probe";
	selection: SelectedFolderContinuation;
	old: { spaceId: string | null; j: string | null; k: string | null };
	next: { spaceId: string; j: string; pendingK: string; settledK: string };
	baseline: { j: string; k: null } | null;
	oldProbe: Probe | null;
};
export type ReplacementSpaceRecord = {
	version: 2;
	folder: SnapshotDocuments["reference"];
	fingerprint: string;
	revision: number;
	active: string | null;
	pending: SpacePending | null;
	probe: Probe | null;
};

function validateProbe(v: Probe, s: string, fingerprint: string, folder: unknown) {
	if (
		!exactPrivate(v, [
			"id",
			"operationId",
			"spaceId",
			"baseJ",
			"baseK",
			"requestedName",
			"phase",
			"receipt",
		]) ||
		!validOperation(v.id) ||
		!validOperation(v.operationId) ||
		v.spaceId !== s ||
		v.requestedName !== probeName(s) ||
		!["intent", "created", "verified", "removing", "removed"].includes(v.phase) ||
		typeof v.baseJ !== "string" ||
		typeof v.baseK !== "string"
	)
		privateFailure();
	const k = parseReplacementAuthority(v.baseK, fingerprint, folder, s);
	const j = validateProjection(k, v.baseJ);
	if (
		j.operationId !== v.operationId ||
		j.phase !== "prepared" ||
		j.source !== null ||
		Object.values(j.roles).some(Boolean) ||
		j.bookkeeping ||
		k.transition.fromRevision !== k.revision ||
		k.transition.nextJ !== v.baseJ ||
		k.transition.acceptedJ !== v.baseJ
	)
		privateFailure();
	if (v.phase === "intent") {
		if (v.receipt !== null) privateFailure();
	} else if (
		!exactPrivate(v.receipt, ["name", "uri", "kind"]) ||
		v.receipt.name !== v.requestedName ||
		v.receipt.kind !== "file" ||
		typeof v.receipt.uri !== "string" ||
		!v.receipt.uri.trim()
	)
		privateFailure();
}
export function parseReplacementSpace(
	raw: string,
	fingerprint: string,
	folder: unknown,
): ReplacementSpaceRecord {
	const v = parseClosedPrivate(raw);
	if (
		!exactPrivate(v, [
			"version",
			"folder",
			"fingerprint",
			"revision",
			"active",
			"pending",
			"probe",
		]) ||
		v.version !== 2 ||
		!equalPrivate(v.folder, folder) ||
		v.fingerprint !== fingerprint ||
		!Number.isSafeInteger(v.revision) ||
		(v.revision as number) < 1 ||
		(v.active !== null && !canonicalNumber(v.active))
	)
		privateFailure();
	const s = v as ReplacementSpaceRecord;
	if (s.pending === null) {
		if (s.active === null) privateFailure();
		if (s.probe !== null) validateProbe(s.probe, s.active, fingerprint, folder);
		return s;
	}
	const p = s.pending;
	if (
		s.probe !== null ||
		!exactPrivate(p, ["id", "reason", "selection", "old", "next", "baseline", "oldProbe"]) ||
		!validOperation(p.id) ||
		!["older-compatible-ambiguity", "valid-lost-create", "valid-interrupted-probe"].includes(
			p.reason,
		) ||
		!exactPrivate(p.selection, ["kind", "reference"]) ||
		p.selection.kind !== "selected-folder" ||
		!equalPrivate(p.selection.reference, folder) ||
		!exactPrivate(p.old, ["spaceId", "j", "k"]) ||
		p.old.spaceId !== s.active ||
		!exactPrivate(p.next, ["spaceId", "j", "pendingK", "settledK"]) ||
		!canonicalNumber(p.next.spaceId) ||
		p.next.spaceId === s.active
	)
		privateFailure();
	if (s.active === null) {
		if (
			p.reason !== "older-compatible-ambiguity" ||
			p.old.j !== null ||
			p.old.k !== null ||
			p.oldProbe !== null ||
			!exactPrivate(p.baseline, ["j", "k"]) ||
			p.baseline.k !== null ||
			typeof p.baseline.j !== "string"
		)
			privateFailure();
		parseReplacementJournal(p.baseline.j, fingerprint, folder);
	} else {
		if (p.baseline !== null || typeof p.old.j !== "string" || typeof p.old.k !== "string")
			privateFailure();
		const oldK = parseReplacementAuthority(p.old.k, fingerprint, folder, s.active);
		if (![oldK.transition.acceptedJ, oldK.transition.nextJ].includes(p.old.j)) privateFailure();
		if (p.oldProbe !== null) {
			validateProbe(p.oldProbe, s.active, fingerprint, folder);
			if (p.oldProbe.baseJ !== p.old.j || p.oldProbe.baseK !== p.old.k) privateFailure();
		}
		if (p.reason === "older-compatible-ambiguity") privateFailure();
		if (
			p.reason === "valid-interrupted-probe" &&
			(p.oldProbe === null || !["created", "verified"].includes(p.oldProbe.phase))
		)
			privateFailure();
		if (p.reason === "valid-lost-create") {
			if (p.oldProbe !== null && p.oldProbe.phase !== "intent") privateFailure();
			if (p.oldProbe === null) {
				const oldJ = validateProjection(oldK, p.old.j);
				const role =
					oldJ.phase === "protecting"
						? "P"
						: oldJ.phase === "staging"
							? "T"
							: ["promoting", "repairing"].includes(oldJ.phase)
								? "F"
								: null;
				if (
					!role ||
					oldJ.bookkeeping ||
					oldJ.roles[role] !== null ||
					oldK.transition.kind !== "checkpoint" ||
					oldK.transition.fromRevision !== oldK.revision
				)
					privateFailure();
			}
		}
	}
	const n = p.next;
	if (typeof n.j !== "string" || typeof n.pendingK !== "string" || typeof n.settledK !== "string")
		privateFailure();
	const k = parseReplacementAuthority(n.pendingK, fingerprint, folder, n.spaceId);
	const settled = parseReplacementAuthority(n.settledK, fingerprint, folder, n.spaceId);
	const j = parseReplacementJournal(n.j, fingerprint, folder, n.spaceId);
	const expected = {
		...k,
		transition: {
			...k.transition,
			kind: "checkpoint",
			fromRevision: 1,
			fromOperationId: j.operationId,
			acceptedJ: n.j,
		},
	};
	if (
		k.revision !== 1 ||
		k.transition.kind !== "initialize" ||
		k.transition.fromRevision !== 0 ||
		k.transition.acceptedJ !== null ||
		k.transition.nextJ !== n.j ||
		j.phase !== "prepared" ||
		j.source !== null ||
		Object.values(j.roles).some(Boolean) ||
		j.bookkeeping ||
		!equalPrivate(settled, expected)
	)
		privateFailure();
	return s;
}

/** Dispatch is inside the existing writer slot; selection is a per-job fact, never persisted permission. */
export class ReplacementSpace {
	value: ReplacementSpaceRecord | null = null;
	private raw: string | null = null;
	private j: string | null = null;
	private k: string | null = null;
	selection: SelectedFolderContinuation | null = null;
	needsActivation = false;
	resumedPending = false;
	private reason: SpacePending["reason"] = "older-compatible-ambiguity";
	readonly documents: SnapshotDocuments;
	readonly context: ReplacementContext;
	readonly fingerprint: string;
	constructor(documents: SnapshotDocuments, context: ReplacementContext, fingerprint: string) {
		this.documents = documents;
		this.context = context;
		this.fingerprint = fingerprint;
	}
	get key() {
		return REPLACEMENT_SPACE_PREFIX + this.fingerprint;
	}
	get journalKey() {
		return SPACE_JOURNAL_PREFIX + this.fingerprint;
	}
	get authorityKey() {
		return SPACE_AUTHORITY_PREFIX + this.fingerprint;
	}
	get active() {
		return this.value?.active ?? null;
	}
	private capacity() {
		if ((this.value?.revision ?? 0) >= Number.MAX_SAFE_INTEGER) privateFailure();
	}
	async uuid() {
		const id = await this.context.crypto.uuid();
		if (!validOperation(id)) privateFailure();
		return id;
	}
	async put(value: ReplacementSpaceRecord) {
		this.capacity();
		await this.unchanged();
		const probe = this.value?.probe ?? value.probe;
		if (
			probe &&
			((await this.context.meta.get(this.journalKey)) !== probe.baseJ ||
				(await this.context.meta.get(this.authorityKey)) !== probe.baseK)
		)
			privateFailure();
		const next = { ...value, revision: (this.value?.revision ?? 0) + 1 };
		const raw = JSON.stringify(next);
		parseReplacementSpace(raw, this.fingerprint, this.documents.reference);
		await acknowledgePrivate(this.context.meta, this.key, raw);
		this.raw = raw;
		this.value = next;
	}
	async unchanged() {
		if ((await this.context.meta.get(this.key)) !== this.raw) privateFailure();
	}
	async inspect(ports: SnapshotWritePorts, request: SnapshotWriteRequest) {
		const descriptor = ports.selectedFolderContinuation;
		if (descriptor !== undefined) {
			if (
				!exactPrivate(descriptor, ["kind", "reference"]) ||
				descriptor.kind !== "selected-folder" ||
				!equalPrivate(descriptor.reference, this.documents.reference) ||
				!equalPrivate(descriptor.reference, request.folderReference) ||
				this.documents.reference.platform !== "android-saf" ||
				!ports.proveFolder
			)
				privateFailure();
			this.selection = { kind: "selected-folder", reference: { ...descriptor.reference } };
		}
		this.raw = await this.context.meta.get(this.key);
		this.j = await this.context.meta.get(this.journalKey);
		this.k = await this.context.meta.get(this.authorityKey);
		if (this.raw === null) {
			if (this.j !== null || this.k !== null) privateFailure();
			if (this.selection)
				this.needsActivation = await classifySelectedOldAmbiguity(
					this.documents,
					this.context,
					this.fingerprint,
				);
			return;
		}
		this.value = parseReplacementSpace(this.raw, this.fingerprint, this.documents.reference);
		await readConfirmedRecord(this.context.meta, this.context.crypto);
		await this.retentionBarrier();
		if (this.value.pending) {
			await this.retentionBarrier(true);
			await this.resume();
			this.resumedPending = true;
			return;
		}
		const s = this.active!;
		if (this.j === null || this.k === null) privateFailure();
		const k = parseReplacementAuthority(this.k, this.fingerprint, this.documents.reference, s);
		const inventory = await this.documents.list();
		const namespaceNames = [...Object.values(replacementNames(s)), probeName(s)];
		if (
			inventory.some(
				(d) =>
					d.name.startsWith(`forgetfuldrinker-backup.space.${s}.`) &&
					!namespaceNames.includes(d.name),
			)
		)
			privateFailure();
		if (!this.value.probe && inventory.some((d) => d.name === probeName(s))) privateFailure();
		if (![k.transition.acceptedJ, k.transition.nextJ].includes(this.j)) privateFailure();
		if (this.value.probe) {
			const p = this.value.probe;
			if (p.baseJ !== this.j || p.baseK !== this.k) privateFailure();
			await this.validateKnown();
			const listed = await this.documents.list();
			const found = listed.filter((d) => d.name === p.requestedName || d.uri === p.receipt?.uri);
			if (p.phase === "removing" || p.phase === "removed") {
				if (found.length === 0) {
					await this.put({ ...this.value, probe: { ...p, phase: "removed" } });
					await this.put({ ...this.value!, probe: null });
					return;
				}
				if (
					p.phase === "removed" ||
					!this.selection ||
					found.length !== 1 ||
					!equalPrivate(found[0], p.receipt) ||
					(await this.documents.read(found[0]!)) !==
						"forgetfuldrinker-backup round-trip proof probe"
				)
					privateFailure();
				await this.unchanged();
				await this.documents.remove(found[0]!);
				if (
					(await this.documents.list()).some(
						(d) => d.name === p.requestedName || d.uri === p.receipt!.uri,
					)
				)
					privateFailure();
				await this.put({ ...this.value!, probe: { ...p, phase: "removed" } });
				await this.put({ ...this.value!, probe: null });
				return;
			}
			if (!this.selection) privateFailure();
			if (p.phase !== "intent") {
				if (found.length !== 1 || !equalPrivate(found[0], p.receipt)) privateFailure();
				const text = await this.documents.read(found[0]!);
				if (text !== "" && text !== "forgetfuldrinker-backup round-trip proof probe")
					privateFailure();
				this.reason = "valid-interrupted-probe";
			} else this.reason = "valid-lost-create";
			this.needsActivation = true;
			return;
		}
		if (
			this.selection &&
			k.transition.kind === "checkpoint" &&
			k.transition.fromRevision === k.revision
		) {
			const j = validateProjection(k, this.j);
			const role =
				j.phase === "protecting"
					? "P"
					: j.phase === "staging"
						? "T"
						: ["promoting", "repairing"].includes(j.phase)
							? "F"
							: null;
			if (role && !j.bookkeeping && j.roles[role] === null) {
				const name = replacementNames(s)[role];
				const unknown = inventory.filter((d) => d.name === name);
				if (
					unknown.length === 1 &&
					unknown[0]!.kind === "file" &&
					!k.receipts.some((r) => r.document.uri === unknown[0]!.uri)
				) {
					await this.validateKnown();
					for (const other of ["F", "P", "T"] as const)
						if (
							other !== role &&
							!j.roles[other] &&
							inventory.some((d) => d.name === replacementNames(s)[other])
						)
							privateFailure();
					this.reason = "valid-lost-create";
					this.needsActivation = true;
				}
			}
		}
	}
	private async retentionBarrier(switching = false) {
		const retention = new ConflictRetention(this.documents, this.context, this.fingerprint);
		await retention.load();
		await retention.archives();
		if (switching && (retention.value?.pair?.phase === "collecting" || retention.value?.release))
			privateFailure();
	}
	private async validateKnown(rawJ = this.j, rawK = this.k) {
		const s = this.value!;
		if (!s.active || !rawJ || !rawK) privateFailure();
		const k = parseReplacementAuthority(rawK, this.fingerprint, this.documents.reference, s.active);
		const j = validateProjection(k, rawJ);
		const all = await this.documents.list();
		for (const r of [...Object.values(j.roles), j.source])
			if (r) {
				const matches = all.filter((d) => d.name === r.name || d.uri === r.uri);
				if (matches.length !== 1 || matches[0]!.uri !== r.uri || matches[0]!.kind !== "file") {
					if (
						r === j.source &&
						r.name === replacementNames(s.active).F &&
						j.roles.P &&
						sameContent(j.roles.P, r) &&
						["promoting", "repairing", "established", "needs-recovery", "completed"].includes(
							j.phase,
						) &&
						!all.some((d) => d.uri === r.uri)
					)
						continue;
					privateFailure();
				}
				const text = await this.documents.read(matches[0]!);
				if (
					!isCompleteSnapshot(text) ||
					utf8Length(text) !== r.byteLength ||
					(await this.context.crypto.sha256(text)) !== r.sha256
				)
					privateFailure();
			}
		await this.retentionBarrier();
	}
	async activate(payload: string) {
		if (!this.selection || !this.needsActivation || !isCompleteSnapshot(payload)) privateFailure();
		this.capacity();
		await this.retentionBarrier(true);
		await this.unchanged();
		const all = await this.documents.list();
		const spaceId = allocatePrivateName(
			all,
			(s) => [...Object.values(replacementNames(s)), probeName(s)],
			new Set(this.active === null ? [] : [this.active]),
		);
		if (spaceId === this.active) privateFailure();
		const candidate = {
			byteLength: utf8Length(payload),
			sha256: await this.context.crypto.sha256(payload),
		};
		const j: ReplacementJournal = {
			version: 2,
			spaceId,
			operationId: await this.uuid(),
			folder: { ...this.documents.reference },
			fingerprint: this.fingerprint,
			phase: "prepared",
			candidate,
			source: null,
			roles: { F: null, P: null, T: null },
			bookkeeping: false,
		};
		const store = new ReplacementAuthorityStore(
			this.context,
			this.fingerprint,
			this.documents.reference,
			spaceId,
		);
		const pending = await store.plan(j, "initialize", { base: await store.seed(j, false) });
		const settled = {
			...pending,
			transition: {
				...pending.transition,
				kind: "checkpoint" as const,
				fromRevision: 1,
				fromOperationId: j.operationId,
				acceptedJ: JSON.stringify(j),
			},
		};
		let baseline: SpacePending["baseline"] = null;
		if (this.active === null) {
			if (!(await classifySelectedOldAmbiguity(this.documents, this.context, this.fingerprint)))
				privateFailure();
			const raw = await this.context.meta.get(REPLACEMENT_JOURNAL_PREFIX + this.fingerprint);
			if (
				raw === null ||
				(await this.context.meta.get(REPLACEMENT_AUTHORITY_PREFIX + this.fingerprint)) !== null
			)
				privateFailure();
			baseline = { j: raw, k: null };
		} else await this.validateKnown();
		const p: SpacePending = {
			id: await this.uuid(),
			reason: this.reason,
			selection: this.selection,
			old: { spaceId: this.active, j: this.j, k: this.k },
			next: {
				spaceId,
				j: JSON.stringify(j),
				pendingK: JSON.stringify(pending),
				settledK: JSON.stringify(settled),
			},
			baseline,
			oldProbe: this.value?.probe ?? null,
		};
		await this.put({
			version: 2,
			folder: { ...this.documents.reference },
			fingerprint: this.fingerprint,
			revision: 1,
			active: this.active,
			pending: p,
			probe: null,
		});
		await this.resume();
		this.needsActivation = false;
	}
	private async resume() {
		this.capacity();
		const p = this.value?.pending;
		if (!p) privateFailure();
		if (
			p.baseline &&
			((await this.context.meta.get(REPLACEMENT_JOURNAL_PREFIX + this.fingerprint)) !==
				p.baseline.j ||
				(await this.context.meta.get(REPLACEMENT_AUTHORITY_PREFIX + this.fingerprint)) !== null)
		)
			privateFailure();
		if (p.baseline) {
			if (!(await classifySelectedOldAmbiguity(this.documents, this.context, this.fingerprint)))
				privateFailure();
		} else {
			await this.validateKnown(p.old.j, p.old.k);
			if (p.oldProbe?.receipt) {
				const matches = (await this.documents.list()).filter(
					(d) => d.name === p.oldProbe!.requestedName || d.uri === p.oldProbe!.receipt!.uri,
				);
				if (matches.length !== 1 || !equalPrivate(matches[0], p.oldProbe.receipt)) privateFailure();
				const text = await this.documents.read(matches[0]!);
				if (text !== "" && text !== "forgetfuldrinker-backup round-trip proof probe")
					privateFailure();
			}
		}
		const prefixes = [
			[p.old.j, p.old.k],
			[p.old.j, p.next.pendingK],
			[p.next.j, p.next.pendingK],
			[p.next.j, p.next.settledK],
		];
		const index = prefixes.findIndex(([j, k]) => j === this.j && k === this.k);
		if (index < 0) privateFailure();
		for (let i = index; i < 3; i++) {
			await this.unchanged();
			if (
				(await this.context.meta.get(this.journalKey)) !== this.j ||
				(await this.context.meta.get(this.authorityKey)) !== this.k
			)
				privateFailure();
			if (i === 1) {
				await acknowledgePrivate(this.context.meta, this.journalKey, p.next.j);
				this.j = p.next.j;
			} else {
				const next = i === 0 ? p.next.pendingK : p.next.settledK;
				await acknowledgePrivate(this.context.meta, this.authorityKey, next);
				this.k = next;
			}
		}
		await this.put({ ...this.value!, active: p.next.spaceId, pending: null, probe: null });
	}
	async probeBaseline() {
		this.capacity();
		await this.unchanged();
		const p = this.value?.probe;
		if (
			!p ||
			(await this.context.meta.get(this.journalKey)) !== p.baseJ ||
			(await this.context.meta.get(this.authorityKey)) !== p.baseK
		)
			privateFailure();
	}
	async startProbe(): Promise<Probe> {
		if (!this.active || !this.value || this.value.pending || this.value.probe) privateFailure();
		this.capacity();
		this.j = await this.context.meta.get(this.journalKey);
		this.k = await this.context.meta.get(this.authorityKey);
		if (!this.j || !this.k) privateFailure();
		const j = parseReplacementJournal(
			this.j,
			this.fingerprint,
			this.documents.reference,
			this.active,
		);
		const p: Probe = {
			id: await this.uuid(),
			operationId: j.operationId,
			spaceId: this.active,
			baseJ: this.j,
			baseK: this.k,
			requestedName: probeName(this.active),
			phase: "intent",
			receipt: null,
		};
		if (
			(await this.documents.list()).some((d) =>
				[...Object.values(replacementNames(this.active!)), p.requestedName].includes(d.name),
			)
		)
			privateFailure();
		await this.put({ ...this.value, probe: p });
		return p;
	}
}
