import { acknowledgePrivate } from "./confirmed-backup.ts";
import {
	findAuthority,
	parseReplacementAuthority,
	validateProjection,
} from "./replacement-authority.ts";
import {
	isCompleteSnapshot,
	sameContent,
	utf8Length,
	validOperation,
} from "./replacement-journal.ts";
import type {
	AuthorityReceipt,
	ContentIdentity,
	DocumentIdentity,
	ReplacementAuthority,
	ReplacementContext,
	ReplacementJournal,
	SnapshotDocuments,
} from "./replacement-types.ts";
import {
	REPLACEMENT_AUTHORITY_PREFIX,
	REPLACEMENT_JOURNAL_PREFIX,
	SPACE_AUTHORITY_PREFIX,
	SPACE_JOURNAL_PREFIX,
} from "./replacement-types.ts";

export const RETENTION_PREFIX = "backup_retention_handoff:";
export function privateFailure(): never {
	throw new Error("backup private continuation is invalid or ambiguous");
}
export const exactPrivate = (v: unknown, keys: readonly string[]): v is Record<string, unknown> =>
	typeof v === "object" &&
	v !== null &&
	!Array.isArray(v) &&
	Object.keys(v).length === keys.length &&
	keys.every((k) => Object.hasOwn(v, k));
export const equalPrivate = (a: unknown, b: unknown): boolean =>
	JSON.stringify(a) === JSON.stringify(b);
export const canonicalNumber = (v: unknown): v is string =>
	typeof v === "string" && /^[1-9][0-9]*$/.test(v);
export const privateContent = (v: unknown): v is ContentIdentity =>
	exactPrivate(v, ["byteLength", "sha256"]) &&
	Number.isSafeInteger(v.byteLength) &&
	(v.byteLength as number) >= 0 &&
	typeof v.sha256 === "string" &&
	/^[a-f0-9]{64}$/.test(v.sha256);

/** JSON.parse alone erases duplicate keys, including escaped spellings. Validate before decoding. */
export function parseClosedPrivate(raw: string): unknown {
	const value: unknown = JSON.parse(raw);
	const stack: Array<Set<string> | null> = [];
	const tokens =
		raw.match(/"(?:[^"\\]|\\.)*"|[{}[\]:,]|true|false|null|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g) ??
		[];
	for (let i = 0; i < tokens.length; i++) {
		const token = tokens[i]!;
		if (token === "{") stack.push(new Set());
		else if (token === "[") stack.push(null);
		else if (token === "}" || token === "]") stack.pop();
		else if (token.startsWith('"') && tokens[i + 1] === ":") {
			const keys = stack.at(-1);
			const key = JSON.parse(token) as string;
			if (!keys || keys.has(key)) privateFailure();
			keys.add(key);
		}
	}
	return value;
}

/** N occupied names imply a free member of 1..N+1. Decimal strings never lose precision. */
export function allocatePrivateName(
	items: readonly DocumentIdentity[],
	name: (n: string) => readonly string[],
	reserved: ReadonlySet<string> = new Set(),
): string {
	const names = new Set(items.map((d) => d.name));
	for (let n = 1; n <= items.length + reserved.size + 1; n++)
		if (!reserved.has(String(n)) && name(String(n)).every((s) => !names.has(s))) return String(n);
	return privateFailure();
}
export const keptName = (n: string) => `forgetfuldrinker-backup.kept.${n}.json`;
const kept = /^forgetfuldrinker-backup\.kept\.[1-9][0-9]*\.json$/;
type Archive = {
	id: string;
	eventId: string;
	creatorOperationId: string;
	document: DocumentIdentity & { kind: "file" };
	content: ContentIdentity;
};
type Member = { receipt: AuthorityReceipt; content: ContentIdentity; archive: Archive | null };
type Pair = {
	id: string;
	operationId: string;
	spaceId: string | null;
	baseJ: string;
	baseK: string;
	members: [Member, Member];
	phase: "collecting" | "retained" | "retired";
};
type Copy = {
	id: string;
	member: "A" | "B";
	requestedName: string;
	phase: "intent" | "created" | "copied";
	archive: Archive | null;
};
type Release = {
	eventId: string;
	operationId: string;
	targetReceiptId: string;
	survivorReceiptId: string;
	acceptedJ: string;
	retainedJ: string;
	pendingK: string;
	armedK: string;
	phase: "releasing";
};
export type RetentionRecord = {
	version: 2;
	folder: SnapshotDocuments["reference"];
	fingerprint: string;
	revision: number;
	pair: Pair | null;
	copy: Copy | null;
	release: Release | null;
};

export function parseRetention(raw: string, fingerprint: string, folder: unknown): RetentionRecord {
	const v = parseClosedPrivate(raw);
	if (
		!exactPrivate(v, ["version", "folder", "fingerprint", "revision", "pair", "copy", "release"]) ||
		v.version !== 2 ||
		!equalPrivate(v.folder, folder) ||
		v.fingerprint !== fingerprint ||
		!Number.isSafeInteger(v.revision) ||
		(v.revision as number) < 1
	)
		privateFailure();
	const l = v as RetentionRecord;
	const p = l.pair;
	if (p === null) {
		if (l.copy !== null || l.release !== null) privateFailure();
		return l;
	}
	if (
		!exactPrivate(p, ["id", "operationId", "spaceId", "baseJ", "baseK", "members", "phase"]) ||
		!validOperation(p.id) ||
		!validOperation(p.operationId) ||
		(p.spaceId !== null && !canonicalNumber(p.spaceId)) ||
		typeof p.baseJ !== "string" ||
		typeof p.baseK !== "string" ||
		!["collecting", "retained", "retired"].includes(p.phase) ||
		!Array.isArray(p.members) ||
		p.members.length !== 2
	)
		privateFailure();
	const k = parseReplacementAuthority(p.baseK, fingerprint, folder, p.spaceId);
	const j = validateProjection(k, p.baseJ);
	if (
		![k.transition.acceptedJ, k.transition.nextJ].includes(p.baseJ) ||
		j.operationId !== p.operationId ||
		j.bookkeeping ||
		k.operation.id !== p.operationId ||
		(j.spaceId ?? null) !== p.spaceId
	)
		privateFailure();
	const ids = new Set(k.receipts.map((r) => r.id));
	const uris = new Set(k.receipts.map((r) => r.document.uri));
	const validateArchive = (a: Archive, member: Member, copy?: Copy) => {
		if (
			!exactPrivate(a, ["id", "eventId", "creatorOperationId", "document", "content"]) ||
			!validOperation(a.id) ||
			!validOperation(a.eventId) ||
			!validOperation(a.creatorOperationId) ||
			ids.has(a.id) ||
			!exactPrivate(a.document, ["name", "uri", "kind"]) ||
			!kept.test(a.document.name) ||
			a.document.kind !== "file" ||
			typeof a.document.uri !== "string" ||
			!a.document.uri.trim() ||
			uris.has(a.document.uri) ||
			!privateContent(a.content) ||
			!sameContent(a.content, member.content) ||
			(copy && (copy.id !== a.creatorOperationId || copy.requestedName !== a.document.name))
		)
			privateFailure();
		ids.add(a.id);
		uris.add(a.document.uri);
	};
	for (const [index, m] of p.members.entries()) {
		if (
			!exactPrivate(m, ["receipt", "content", "archive"]) ||
			!privateContent(m.content) ||
			!sameContent(m.content, m.receipt.content) ||
			!k.receipts.some((r) => equalPrivate(r, m.receipt))
		)
			privateFailure();
		if (m.archive !== null) validateArchive(m.archive, m);
		if (
			index === 1 &&
			(sameContent(m.content, p.members[0].content) ||
				m.receipt.document.uri === p.members[0].receipt.document.uri)
		)
			privateFailure();
	}
	const a = p.members[0].receipt,
		b = p.members[1].receipt;
	if (
		!j.source ||
		!sameContent(a.content, j.source) ||
		![j.source, j.roles.F, j.roles.P].some((r) => r && findAuthority(k, r).id === a.id) ||
		a.origin.kind === "read-only-orphan" ||
		![j.roles.F, j.roles.T].some(
			(r) =>
				r &&
				r.creatorOperationId === j.operationId &&
				sameContent(r, j.candidate) &&
				findAuthority(k, r).id === b.id,
		)
	)
		privateFailure();
	if (l.copy !== null) {
		const c = l.copy;
		if (
			p.phase !== "collecting" ||
			!exactPrivate(c, ["id", "member", "requestedName", "phase", "archive"]) ||
			!validOperation(c.id) ||
			!["A", "B"].includes(c.member) ||
			!kept.test(c.requestedName) ||
			!["intent", "created", "copied"].includes(c.phase)
		)
			privateFailure();
		const m = p.members[c.member === "A" ? 0 : 1];
		if (m.archive !== null || (c.member === "B" && p.members[0].archive === null)) privateFailure();
		if (c.phase === "intent") {
			if (c.archive !== null) privateFailure();
		} else {
			if (!c.archive) privateFailure();
			validateArchive(c.archive, m, c);
		}
	}
	if (p.phase !== "collecting" && (!p.members.every((m) => m.archive !== null) || l.copy !== null))
		privateFailure();
	if (l.release !== null) {
		const r = l.release;
		if (
			p.phase !== "retained" ||
			!exactPrivate(r, [
				"eventId",
				"operationId",
				"targetReceiptId",
				"survivorReceiptId",
				"acceptedJ",
				"retainedJ",
				"pendingK",
				"armedK",
				"phase",
			]) ||
			r.phase !== "releasing" ||
			![r.eventId, r.operationId, r.targetReceiptId, r.survivorReceiptId].every(validOperation)
		)
			privateFailure();
		const pending = parseReplacementAuthority(
			r.pendingK,
			fingerprint,
			folder,
			(parseClosedPrivate(r.pendingK) as ReplacementAuthority).spaceId ?? null,
		);
		const armed = parseReplacementAuthority(
			r.armedK,
			fingerprint,
			folder,
			(parseClosedPrivate(r.armedK) as ReplacementAuthority).spaceId ?? null,
		);
		if (
			pending.transition.kind !== "remove" ||
			pending.transition.eventId !== r.eventId ||
			pending.operation.id !== r.operationId ||
			pending.transition.acceptedJ !== r.acceptedJ ||
			pending.transition.nextJ !== r.retainedJ ||
			pending.transition.targetReceiptId !== r.targetReceiptId ||
			pending.transition.survivorReceiptId !== r.survivorReceiptId ||
			pending.transition.fromRevision !== pending.revision - 1 ||
			!equalPrivate(armed, armedRemoval(pending))
		)
			privateFailure();
	}
	return l;
}
export function armedRemoval(k: ReplacementAuthority): ReplacementAuthority {
	return {
		...k,
		transition: {
			...k.transition,
			kind: "remove",
			fromRevision: k.revision,
			fromOperationId: k.operation.id,
			acceptedJ: k.transition.nextJ,
		},
	};
}

/** A bounded conflict journal. It never supplies or expands working-document ownership. */
export class ConflictRetention {
	value: RetentionRecord | null = null;
	private raw: string | null = null;
	readonly documents: SnapshotDocuments;
	readonly context: ReplacementContext;
	readonly fingerprint: string;
	constructor(documents: SnapshotDocuments, context: ReplacementContext, fingerprint: string) {
		this.documents = documents;
		this.context = context;
		this.fingerprint = fingerprint;
	}
	get key() {
		return RETENTION_PREFIX + this.fingerprint;
	}
	async uuid() {
		const id = await this.context.crypto.uuid();
		if (!validOperation(id)) privateFailure();
		return id;
	}
	async load() {
		this.raw = await this.context.meta.get(this.key);
		this.value =
			this.raw === null
				? null
				: parseRetention(this.raw, this.fingerprint, this.documents.reference);
	}
	private capacity() {
		if ((this.value?.revision ?? 0) >= Number.MAX_SAFE_INTEGER) privateFailure();
	}
	private async put(next: Omit<RetentionRecord, "revision"> & { revision?: number }) {
		this.capacity();
		const value = { ...next, revision: (this.value?.revision ?? 0) + 1 } as RetentionRecord;
		const raw = JSON.stringify(value);
		parseRetention(raw, this.fingerprint, this.documents.reference);
		await acknowledgePrivate(this.context.meta, this.key, raw);
		this.value = value;
		this.raw = raw;
	}
	private async unchanged() {
		if ((await this.context.meta.get(this.key)) !== this.raw) privateFailure();
	}
	private async resolve(document: DocumentIdentity) {
		const all = await this.documents.list();
		const matches = all.filter((d) => d.name === document.name || d.uri === document.uri);
		if (matches.length !== 1 || !equalPrivate(matches[0], document)) privateFailure();
		return matches[0]!;
	}
	private async verify(document: DocumentIdentity, content: ContentIdentity) {
		const text = await this.documents.read(await this.resolve(document));
		if (
			!isCompleteSnapshot(text) ||
			utf8Length(text) !== content.byteLength ||
			(await this.context.crypto.sha256(text)) !== content.sha256
		)
			privateFailure();
		return text;
	}
	async archives() {
		await this.unchanged();
		for (const m of this.value?.pair?.members ?? [])
			if (m.archive) await this.verify(m.archive.document, m.content);
	}
	private async working(k: ReplacementAuthority, rawJ: string) {
		await this.unchanged();
		const p = this.value?.pair;
		if (
			!p ||
			!equalPrivate(
				parseReplacementAuthority(p.baseK, this.fingerprint, this.documents.reference, p.spaceId),
				k,
			) ||
			![k.transition.acceptedJ, k.transition.nextJ].includes(rawJ)
		)
			privateFailure();
		const jKey =
			(p.spaceId === null ? REPLACEMENT_JOURNAL_PREFIX : SPACE_JOURNAL_PREFIX) + this.fingerprint;
		const kKey =
			(p.spaceId === null ? REPLACEMENT_AUTHORITY_PREFIX : SPACE_AUTHORITY_PREFIX) +
			this.fingerprint;
		if (
			(await this.context.meta.get(jKey)) !== rawJ ||
			(await this.context.meta.get(kKey)) !== p.baseK
		)
			privateFailure();
		const texts: string[] = [];
		for (const m of p.members) texts.push(await this.verify(m.receipt.document, m.content));
		await this.archives();
		if (
			(await this.context.meta.get(jKey)) !== rawJ ||
			(await this.context.meta.get(kKey)) !== p.baseK
		)
			privateFailure();
		return texts;
	}
	/** Called only on recovery entry, after original inventory and authority admission. */
	async collect(
		j: ReplacementJournal,
		k: ReplacementAuthority,
		rawJ: string,
		confirmed: boolean,
		baseK = JSON.stringify(k),
	) {
		await this.archives();
		if (this.value?.release) return;
		if (this.value?.pair?.phase === "collecting") {
			await this.copyPair(k, rawJ);
			return;
		}
		if (j.bookkeeping || confirmed || !j.source) return;
		if (
			![j.roles.F, j.roles.T].some(
				(r) =>
					r &&
					r.creatorOperationId === j.operationId &&
					sameContent(r, j.candidate) &&
					!sameContent(r, j.source!),
			)
		)
			return;
		const inventory = await this.documents.list();
		const complete = async (r: NonNullable<ReplacementJournal["source"]>) => {
			const d = inventory.find((d) => d.name === r.name && d.uri === r.uri);
			if (!d) return false;
			const text = await this.documents.read(d);
			if (!isCompleteSnapshot(text)) return false;
			if (
				utf8Length(text) !== r.byteLength ||
				(await this.context.crypto.sha256(text)) !== r.sha256
			)
				privateFailure();
			return true;
		};
		let prior: AuthorityReceipt | null = null,
			candidate: AuthorityReceipt | null = null;
		for (const r of [j.roles.P, j.roles.F, j.source])
			if (r && sameContent(r, j.source) && (await complete(r))) {
				const a = findAuthority(k, r);
				if (a.origin.kind !== "read-only-orphan") {
					prior = a;
					break;
				}
			}
		for (const r of [j.roles.F, j.roles.T])
			if (
				r &&
				r.creatorOperationId === j.operationId &&
				sameContent(r, j.candidate) &&
				(await complete(r))
			) {
				candidate = findAuthority(k, r);
				break;
			}
		if (
			!prior ||
			!candidate ||
			sameContent(prior.content, candidate.content) ||
			prior.document.uri === candidate.document.uri
		)
			return;
		if (this.value?.pair?.operationId === j.operationId) return;
		if (this.value?.pair && this.value.pair.phase !== "retired")
			await this.put({ ...this.value, pair: { ...this.value.pair, phase: "retired" } });
		await this.put({
			version: 2,
			folder: { ...this.documents.reference },
			fingerprint: this.fingerprint,
			pair: {
				id: await this.uuid(),
				operationId: j.operationId,
				spaceId: j.spaceId ?? null,
				baseJ:
					k.transition.kind === "create" && k.transition.fromRevision !== k.revision
						? k.transition.nextJ
						: rawJ,
				baseK,
				members: [prior, candidate].map((receipt) => ({
					receipt,
					content: { ...receipt.content },
					archive: null,
				})) as [Member, Member],
				phase: "collecting",
			},
			copy: null,
			release: null,
		});
		await this.copyPair(k, rawJ);
	}
	private async copyPair(k: ReplacementAuthority, rawJ: string) {
		await this.working(k, rawJ);
		for (const index of [0, 1] as const) {
			let l = this.value!,
				p = l.pair!,
				m = p.members[index];
			if (m.archive) continue;
			if (l.copy?.phase !== "copied") {
				this.capacity();
				const before = await this.documents.list();
				const requestedName = keptName(allocatePrivateName(before, (n) => [keptName(n)]));
				const c: Copy = {
					id: await this.uuid(),
					member: index === 0 ? "A" : "B",
					requestedName,
					phase: "intent",
					archive: null,
				};
				await this.put({ ...l, copy: c });
				await this.working(k, rawJ);
				this.capacity();
				const created = await this.documents.create(requestedName);
				if (
					created.name !== requestedName ||
					created.kind !== "file" ||
					!created.uri ||
					before.some((d) => d.uri === created.uri)
				)
					privateFailure();
				await this.resolve(created);
				const archive: Archive = {
					id: await this.uuid(),
					eventId: await this.uuid(),
					creatorOperationId: c.id,
					document: created as Archive["document"],
					content: { ...m.content },
				};
				await this.put({ ...this.value!, copy: { ...c, phase: "created", archive } });
				const texts = await this.working(k, rawJ);
				if ((await this.documents.read(await this.resolve(created))) !== "") privateFailure();
				this.capacity();
				await this.documents.write(await this.resolve(created), texts[index]!);
				if ((await this.verify(created, m.content)) !== texts[index]) privateFailure();
				await this.working(k, rawJ);
				await this.put({ ...this.value!, copy: { ...c, phase: "copied", archive } });
			}
			l = this.value!;
			p = l.pair!;
			m = p.members[index];
			const archive = l.copy?.archive;
			if (!archive || l.copy?.member !== (index === 0 ? "A" : "B")) privateFailure();
			await this.verify(archive.document, m.content);
			await this.working(k, rawJ);
			const members = p.members.map((member, i) =>
				i === index ? { ...member, archive } : member,
			) as [Member, Member];
			await this.put({ ...l, pair: { ...p, members }, copy: null });
		}
		await this.working(k, rawJ);
		await this.put({ ...this.value!, pair: { ...this.value!.pair!, phase: "retained" } });
	}
	async beforeRemoval(current: ReplacementAuthority, actual: string, duplicate: boolean) {
		const pending =
			current.transition.kind === "remove" && current.transition.fromRevision === current.revision
				? { ...current, transition: { ...current.transition, fromRevision: current.revision - 1 } }
				: current;
		await this.archives();
		const l = this.value;
		if (!l?.pair) return;
		if (l.pair.phase === "collecting") privateFailure();
		const target = pending.receipts.find((r) => r.id === pending.transition.targetReceiptId)!;
		if (l.release) {
			this.checkRelease(current);
			return;
		}
		if (
			duplicate ||
			!isCompleteSnapshot(actual) ||
			!l.pair.members.some((m) => sameContent(m.content, target.content))
		)
			return;
		if (l.pair.phase !== "retained") return;
		await this.put({
			...l,
			release: {
				eventId: pending.transition.eventId,
				operationId: pending.operation.id,
				targetReceiptId: target.id,
				survivorReceiptId: pending.transition.survivorReceiptId!,
				acceptedJ: pending.transition.acceptedJ!,
				retainedJ: pending.transition.nextJ,
				pendingK: JSON.stringify(pending),
				armedK: JSON.stringify(armedRemoval(pending)),
				phase: "releasing",
			},
		});
	}
	checkRelease(k: ReplacementAuthority) {
		const r = this.value?.release;
		if (!r) return;
		if ([r.pendingK, r.armedK].includes(JSON.stringify(k))) return;
		const armed = parseReplacementAuthority(
			r.armedK,
			this.fingerprint,
			this.documents.reference,
			(parseClosedPrivate(r.armedK) as ReplacementAuthority).spaceId ?? null,
		);
		const t = k.transition;
		if (
			k.revision !== armed.revision + 1 ||
			k.operation.id !== r.operationId ||
			t.kind !== "remove-clear" ||
			t.acceptedJ !== r.retainedJ ||
			t.targetReceiptId !== r.targetReceiptId ||
			t.survivorReceiptId !== r.survivorReceiptId
		)
			privateFailure();
	}
	async finishRemoval(k: ReplacementAuthority, rawJ: string) {
		const l = this.value,
			r = l?.release;
		if (!l || !r) return;
		await this.archives();
		const armed = parseReplacementAuthority(
			r.armedK,
			this.fingerprint,
			this.documents.reference,
			(parseClosedPrivate(r.armedK) as ReplacementAuthority).spaceId ?? null,
		);
		const target = armed.receipts.find((t) => t.id === r.targetReceiptId)!;
		const survivor = armed.receipts.find((t) => t.id === r.survivorReceiptId)!;
		const j = validateProjection(k, rawJ);
		const expected = JSON.parse(r.retainedJ) as ReplacementJournal;
		const role = (["F", "P", "T"] as const).find(
			(role) => expected.roles[role]?.uri === target.document.uri,
		);
		if (!role) privateFailure();
		expected.roles[role] = null;
		if (
			k.revision !== armed.revision + 1 ||
			k.operation.id !== r.operationId ||
			k.transition.kind !== "checkpoint" ||
			k.transition.fromRevision !== k.revision ||
			k.transition.acceptedJ !== rawJ ||
			k.transition.nextJ !== rawJ ||
			!equalPrivate(j, expected)
		)
			privateFailure();
		if (
			(await this.documents.list()).some(
				(d) => d.name === target.document.name || d.uri === target.document.uri,
			)
		)
			privateFailure();
		await this.verify(survivor.document, survivor.content);
		await this.put({ ...l, release: null });
	}
}
