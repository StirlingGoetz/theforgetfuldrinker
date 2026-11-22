import { acknowledgePrivate } from "./confirmed-backup.ts";
import { isWellFormedFolderReference } from "./ports.ts";
import {
	parseReplacementJournal,
	parseUnambiguousPrivate,
	sameContent,
	validOperation,
} from "./replacement-journal.ts";
import {
	type AuthorityEventKind,
	type AuthorityOrigin,
	type AuthorityReceipt,
	type ContentIdentity,
	REPLACEMENT_AUTHORITY_PREFIX,
	REPLACEMENT_NAMES,
	type ReplacementAuthority,
	type ReplacementContext,
	type ReplacementJournal,
	type ReplacementReceipt,
	type ReplacementRole,
	replacementNames,
	SPACE_AUTHORITY_PREFIX,
} from "./replacement-types.ts";

const roles = ["F", "P", "T"] as const;
function fail(): never {
	throw new Error("backup replacement ownership authority is invalid or ambiguous");
}
const object = (v: unknown): v is Record<string, unknown> =>
	typeof v === "object" && v !== null && !Array.isArray(v);
const exact = (v: unknown, names: string[]): v is Record<string, unknown> =>
	object(v) && Object.keys(v).length === names.length && names.every((k) => Object.hasOwn(v, k));
const content = (v: unknown): v is ContentIdentity =>
	exact(v, ["byteLength", "sha256"]) &&
	Number.isSafeInteger(v.byteLength) &&
	(v.byteLength as number) >= 0 &&
	typeof v.sha256 === "string" &&
	/^[a-f0-9]{64}$/.test(v.sha256);
const equal = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);
const originCreator = (r: AuthorityReceipt): string | null =>
	r.origin.kind === "created"
		? r.origin.creatorOperationId
		: r.origin.kind === "v1-current"
			? r.origin.operationId
			: null;
export function matchesAuthority(r: AuthorityReceipt, receipt: ReplacementReceipt): boolean {
	return (
		r.document.name === receipt.name &&
		r.document.uri === receipt.uri &&
		receipt.kind === "file" &&
		sameContent(r.content, receipt) &&
		originCreator(r) === receipt.creatorOperationId
	);
}
export function findAuthority(
	k: ReplacementAuthority,
	receipt: ReplacementReceipt,
): AuthorityReceipt {
	const found = k.receipts.filter((r) => matchesAuthority(r, receipt));
	if (found.length !== 1) fail();
	return found[0]!;
}

/** This validates all roles, including absent physical roles; existence is a separate proof. */
export function validateProjection(k: ReplacementAuthority, raw: string): ReplacementJournal {
	const names = replacementNames(k.spaceId ?? null);
	const j = parseReplacementJournal(raw, k.fingerprint, k.folder, k.spaceId ?? null);
	const current = j.operationId === k.operation.id;
	if (j.phase === "established" && !j.roles.F) fail();
	if (j.bookkeeping)
		parseReplacementJournal(
			JSON.stringify({ ...j, phase: "completed" }),
			k.fingerprint,
			k.folder,
			k.spaceId ?? null,
		);
	if (current && !sameContent(j.candidate, k.operation.candidate)) fail();
	const s = j.source === null ? null : findAuthority(k, j.source);
	if (current && (k.operation.source?.receiptId ?? null) !== (s?.id ?? null)) fail();
	if (current && s) {
		const access =
			s.origin.kind === "legacy-final" || s.origin.kind === "read-only-orphan"
				? s.origin.kind
				: "owned";
		if (k.operation.source?.access !== access) fail();
	}
	for (const role of roles) {
		const r = j.roles[role];
		if (!r) continue;
		const entry = findAuthority(k, r);
		if (
			r.creatorOperationId === j.operationId &&
			((role === "F" &&
				!["promoting", "repairing", "established", "needs-recovery", "completed"].includes(
					j.phase,
				)) ||
				(role === "P" && j.phase === "prepared"))
		)
			fail();
		if (entry.origin.kind === "created" || entry.origin.kind === "v1-current") {
			if (entry.origin.role !== role) fail();
		}
		if (
			role === "T" &&
			(r.creatorOperationId !== j.operationId ||
				!sameContent(r, j.candidate) ||
				["prepared", "protecting", "protected", "completed"].includes(j.phase))
		)
			fail();
		if (role === "P") {
			if (!j.source) fail();
			if (r.creatorOperationId === j.operationId) {
				if (!sameContent(r, j.source)) fail();
			} else if (current && k.operation.carried.P !== entry.id) fail();
		}
		if (role === "F") {
			if (r.creatorOperationId === j.operationId) {
				if (!sameContent(r, j.candidate) && (!j.source || !sameContent(r, j.source))) fail();
			} else {
				if (!j.source || !equal(r, j.source)) fail();
				if (current && k.operation.carried.F !== entry.id) fail();
				if (
					![
						"prepared",
						"protecting",
						"protected",
						"staging",
						"staged",
						"promoting",
						"repairing",
						"established",
						"needs-recovery",
					].includes(j.phase)
				)
					fail();
			}
		}
	}
	return j;
}

function validOrigin(v: unknown): v is AuthorityOrigin {
	if (!object(v)) return false;
	if (v.kind === "created")
		return (
			exact(v, ["kind", "eventId", "creatorOperationId", "role"]) &&
			validOperation(v.eventId) &&
			validOperation(v.creatorOperationId) &&
			roles.includes(v.role as ReplacementRole)
		);
	if (v.kind === "v1-current")
		return (
			exact(v, ["kind", "operationId", "role"]) &&
			validOperation(v.operationId) &&
			roles.includes(v.role as ReplacementRole)
		);
	return (v.kind === "legacy-final" || v.kind === "read-only-orphan") && exact(v, ["kind"]);
}
const kinds: AuthorityEventKind[] = [
	"initialize",
	"compatibility-admission",
	"handoff",
	"create",
	"checkpoint",
	"remove",
	"remove-clear",
	"repair",
	"complete",
];

/** Closed bounded K; J corroborates an independently minted event, never supplies origins. */
export function parseReplacementAuthority(
	raw: string,
	fingerprint: string,
	folder: unknown,
	spaceId: string | null = null,
): ReplacementAuthority {
	const names = replacementNames(spaceId);
	const v: unknown = spaceId === null ? JSON.parse(raw) : parseUnambiguousPrivate(raw);
	if (
		!exact(v, [
			...(spaceId === null ? [] : ["spaceId"]),
			"version",
			"folder",
			"fingerprint",
			"revision",
			"operation",
			"receipts",
			"transition",
		]) ||
		v.version !== (spaceId === null ? 1 : 2) ||
		(spaceId !== null && v.spaceId !== spaceId) ||
		v.fingerprint !== fingerprint ||
		!isWellFormedFolderReference(v.folder) ||
		!exact(v.folder, ["platform", "uri", "displayName"]) ||
		!equal(v.folder, folder) ||
		!Number.isSafeInteger(v.revision) ||
		(v.revision as number) < 1 ||
		!exact(v.operation, ["id", "candidate", "source", "carried"]) ||
		!validOperation(v.operation.id) ||
		!content(v.operation.candidate) ||
		!exact(v.operation.carried, ["F", "P", "T"]) ||
		v.operation.carried.T !== null ||
		!Array.isArray(v.receipts) ||
		v.receipts.length > 6 ||
		!exact(v.transition, [
			"eventId",
			"kind",
			"fromRevision",
			"fromOperationId",
			"toOperationId",
			"acceptedJ",
			"nextJ",
			"targetReceiptId",
			"survivorReceiptId",
		])
	)
		fail();
	const k = v as ReplacementAuthority;
	const ids = new Set<string>();
	for (const r of k.receipts) {
		if (
			!exact(r, ["id", "document", "content", "origin"]) ||
			!validOperation(r.id) ||
			ids.has(r.id) ||
			!exact(r.document, ["name", "uri", "kind"]) ||
			r.document.kind !== "file" ||
			!Object.values(names).includes(r.document.name as never) ||
			typeof r.document.uri !== "string" ||
			!r.document.uri.trim() ||
			!content(r.content) ||
			!validOrigin(r.origin)
		)
			fail();
		if (
			(r.origin.kind === "legacy-final" && r.document.name !== names.F) ||
			(r.origin.kind === "read-only-orphan" && r.document.name === names.F)
		)
			fail();
		ids.add(r.id);
	}
	for (const role of roles)
		if (k.operation.carried[role] !== null && !ids.has(k.operation.carried[role]!)) fail();
	if (
		k.operation.source !== null &&
		(!exact(k.operation.source, ["receiptId", "access"]) ||
			!ids.has(k.operation.source.receiptId) ||
			!["owned", "legacy-final", "read-only-orphan"].includes(k.operation.source.access))
	)
		fail();
	const t = k.transition;
	if (
		!validOperation(t.eventId) ||
		!kinds.includes(t.kind) ||
		t.toOperationId !== k.operation.id ||
		!Number.isSafeInteger(t.fromRevision) ||
		![k.revision, k.revision - 1].includes(t.fromRevision) ||
		(t.fromOperationId !== null && !validOperation(t.fromOperationId)) ||
		typeof t.nextJ !== "string" ||
		(t.acceptedJ !== null && typeof t.acceptedJ !== "string")
	)
		fail();
	const next = validateProjection(k, t.nextJ);
	if (next.operationId !== k.operation.id) fail();
	const accepted = t.acceptedJ === null ? null : validateProjection(k, t.acceptedJ);
	const settled = t.fromRevision === k.revision;
	if (settled) {
		if (
			!["checkpoint", "remove"].includes(t.kind) ||
			t.acceptedJ !== t.nextJ ||
			t.fromOperationId !== k.operation.id
		)
			fail();
	} else {
		if (k.revision === 1 && !["initialize", "compatibility-admission"].includes(t.kind)) fail();
		if (t.kind === "handoff") {
			if (
				!accepted ||
				accepted.operationId !== t.fromOperationId ||
				accepted.operationId === next.operationId ||
				next.phase !== "prepared" ||
				next.bookkeeping ||
				next.roles.T !== null ||
				!equal(accepted.roles.F, next.source) ||
				!equal(next.roles.F, next.source) ||
				!equal(accepted.roles.P, next.roles.P)
			)
				fail();
		} else if (
			accepted &&
			(accepted.operationId !== next.operationId || t.fromOperationId !== next.operationId)
		)
			fail();
		else if (
			!accepted &&
			(t.fromOperationId !== null || !["initialize", "compatibility-admission"].includes(t.kind))
		)
			fail();
	}
	if (t.kind === "remove" || t.kind === "remove-clear") {
		const target = k.receipts.find((r) => r.id === t.targetReceiptId);
		const survivor = k.receipts.find((r) => r.id === t.survivorReceiptId);
		if (
			!target ||
			!survivor ||
			target.id === survivor.id ||
			target.document.uri === survivor.document.uri ||
			!accepted
		)
			fail();
		const role = roles.find(
			(role) => accepted.roles[role] && matchesAuthority(target, accepted.roles[role]!),
		);
		if (
			!role ||
			!Object.values(accepted.roles).some((r) => r && matchesAuthority(survivor, r)) ||
			(role === "F" && accepted.phase !== "promoting") ||
			(role === "P" &&
				!["protecting", "prepared", "needs-recovery", "established"].includes(accepted.phase)) ||
			(role === "T" &&
				!["staging", "staged", "established", "repairing", "needs-recovery"].includes(
					accepted.phase,
				))
		)
			fail();
		if (
			t.kind === "remove" &&
			(next.phase !== accepted.phase ||
				!equal(accepted.roles, next.roles) ||
				!equal(accepted.source, next.source) ||
				!sameContent(accepted.candidate, next.candidate) ||
				accepted.bookkeeping !== next.bookkeeping)
		)
			fail();
		if (
			t.kind === "remove-clear" &&
			(next.phase !== accepted.phase ||
				!sameContent(next.candidate, accepted.candidate) ||
				next.roles[role] !== null ||
				roles.some((r) => r !== role && !equal(accepted.roles[r], next.roles[r])) ||
				!equal(accepted.source, next.source) ||
				accepted.bookkeeping !== next.bookkeeping)
		)
			fail();
	} else if (t.targetReceiptId !== null || t.survivorReceiptId !== null) fail();
	if (!settled && accepted && t.kind !== "handoff") {
		if (!equal(accepted.source, next.source) || !sameContent(accepted.candidate, next.candidate))
			fail();
		if (t.kind !== "complete" && accepted.bookkeeping !== next.bookkeeping) fail();
	}
	if (!settled && ["checkpoint", "repair", "complete"].includes(t.kind)) {
		if (!accepted || !equal(accepted.roles, next.roles)) fail();
		if (t.kind === "complete") {
			if (accepted.phase !== "established" || next.phase !== "completed" || !next.bookkeeping)
				fail();
		} else {
			const edges: Record<string, readonly string[]> = {
				prepared: [
					"prepared",
					"protecting",
					"staging",
					"established",
					"repairing",
					"needs-recovery",
				],
				protecting: ["protecting", "protected", "established", "repairing", "needs-recovery"],
				protected: ["protected", "staging", "established", "repairing", "needs-recovery"],
				staging: ["staging", "staged", "established", "repairing", "needs-recovery"],
				staged: ["staged", "promoting", "established", "repairing", "needs-recovery"],
				promoting: ["promoting", "established", "repairing", "needs-recovery"],
				repairing: ["repairing", "promoting", "established", "needs-recovery"],
				established: ["established", "needs-recovery"],
				completed: ["completed", "needs-recovery"],
				"needs-recovery": ["needs-recovery", "repairing", "established"],
			};
			if (
				!edges[accepted.phase]?.includes(next.phase) ||
				(t.kind === "repair" ? next.phase !== "repairing" : next.phase === "repairing") ||
				(next.phase === "completed" && accepted.phase !== "completed")
			)
				fail();
		}
	}
	if (!settled && t.kind === "initialize") {
		if (
			accepted !== null ||
			next.phase !== "prepared" ||
			next.bookkeeping ||
			next.roles.P ||
			next.roles.T ||
			k.receipts.some(
				(r) => r.origin.kind !== "legacy-final" && r.origin.kind !== "read-only-orphan",
			)
		)
			fail();
	}
	if (!settled && t.kind === "compatibility-admission") {
		if (t.acceptedJ !== t.nextJ || k.receipts.some((r) => r.origin.kind === "created")) fail();
		admitOldJournal(next);
	}
	if (!settled && t.kind === "create") {
		if (!accepted) fail();
		const added = roles.filter((role) => !equal(accepted.roles[role], next.roles[role]));
		if (added.length !== 1) fail();
		const role = added[0]!;
		const receipt = next.roles[role];
		if (accepted.roles[role] !== null || !receipt) fail();
		if (
			accepted.phase !== next.phase ||
			!sameContent(
				receipt,
				role === "P"
					? (next.source ?? fail())
					: role === "F" && next.phase === "repairing"
						? (next.source ?? next.candidate)
						: next.candidate,
			)
		)
			fail();
		const r = findAuthority(k, receipt);
		if (
			r.origin.kind !== "created" ||
			r.origin.eventId !== t.eventId ||
			r.origin.creatorOperationId !== next.operationId ||
			r.origin.role !== role ||
			!(
				(role === "F" && ["promoting", "repairing"].includes(next.phase)) ||
				(role === "P" && next.phase === "protecting") ||
				(role === "T" && next.phase === "staging")
			)
		)
			fail();
	}
	return k;
}

/** Old records have no carry history. Admit only the explicit unambiguous boundary. */
export function admitOldJournal(j: ReplacementJournal): void {
	const { F, P, T } = j.roles;
	if (j.phase === "completed") return;
	if (j.bookkeeping) {
		if (j.phase !== "established") fail();
		parseReplacementJournal(JSON.stringify({ ...j, phase: "completed" }), j.fingerprint, j.folder);
		return;
	}
	if (j.phase === "established" && !F) fail();
	if (
		P &&
		(j.phase === "prepared" ||
			P.creatorOperationId !== j.operationId ||
			!j.source ||
			!sameContent(P, j.source))
	)
		fail();
	if (
		T &&
		(T.creatorOperationId !== j.operationId ||
			!sameContent(T, j.candidate) ||
			["prepared", "protecting", "protected"].includes(j.phase))
	)
		fail();
	if (F) {
		if (F.creatorOperationId === j.operationId) {
			if (
				!["promoting", "repairing", "established", "needs-recovery"].includes(j.phase) ||
				(!sameContent(F, j.candidate) && (!j.source || !sameContent(F, j.source)))
			)
				fail();
		} else if (
			!j.source ||
			!equal(F, j.source) ||
			!["prepared", "protecting", "protected", "staging", "staged"].includes(j.phase)
		)
			fail();
	}
	if (
		j.source &&
		j.source.name !== REPLACEMENT_NAMES.F &&
		j.source.creatorOperationId !== null &&
		!Object.values(j.roles).some((r) => equal(r, j.source))
	)
		fail();
}

export class ReplacementAuthorityStore {
	value: ReplacementAuthority | null = null;
	raw: string | null = null;
	accepted: string | null = null;
	readonly context: ReplacementContext;
	readonly fingerprint: string;
	readonly folder: ReplacementJournal["folder"];
	readonly spaceId: string | null;
	constructor(
		context: ReplacementContext,
		fingerprint: string,
		folder: ReplacementJournal["folder"],
		spaceId: string | null = null,
	) {
		this.context = context;
		this.fingerprint = fingerprint;
		this.folder = folder;
		this.spaceId = spaceId;
	}
	get key(): string {
		return (
			(this.spaceId === null ? REPLACEMENT_AUTHORITY_PREFIX : SPACE_AUTHORITY_PREFIX) +
			this.fingerprint
		);
	}
	async load(rawJ: string | null): Promise<void> {
		const raw = await this.context.meta.get(this.key);
		this.raw = raw;
		this.value =
			raw === null
				? null
				: parseReplacementAuthority(raw, this.fingerprint, this.folder, this.spaceId);
		if (
			this.value &&
			![this.value.transition.acceptedJ, this.value.transition.nextJ].includes(rawJ)
		)
			fail();
		this.accepted = rawJ;
	}
	async uuid(): Promise<string> {
		const id = await this.context.crypto.uuid();
		if (!validOperation(id)) fail();
		return id;
	}
	async receipt(receipt: ReplacementReceipt, origin: AuthorityOrigin): Promise<AuthorityReceipt> {
		return {
			id: await this.uuid(),
			document: { name: receipt.name, uri: receipt.uri, kind: "file" },
			content: { byteLength: receipt.byteLength, sha256: receipt.sha256 },
			origin,
		};
	}
	async seed(j: ReplacementJournal, compatibility: boolean): Promise<ReplacementAuthority> {
		const receipts: AuthorityReceipt[] = [];
		for (const receipt of [...Object.values(j.roles), j.source]) {
			if (!receipt || receipts.some((r) => matchesAuthority(r, receipt))) continue;
			const role = roles.find((role) => replacementNames(this.spaceId)[role] === receipt.name)!;
			const origin: AuthorityOrigin =
				receipt.creatorOperationId === null
					? { kind: role === "F" ? "legacy-final" : "read-only-orphan" }
					: { kind: "v1-current", operationId: receipt.creatorOperationId, role };
			receipts.push(await this.receipt(receipt, origin));
		}
		const lookup = (r: ReplacementReceipt | null) =>
			r ? receipts.find((e) => matchesAuthority(e, r))!.id : null;
		const source = j.source ? receipts.find((e) => matchesAuthority(e, j.source!))! : null;
		return {
			version: this.spaceId === null ? 1 : 2,
			...(this.spaceId === null ? {} : { spaceId: this.spaceId }),
			folder: this.folder,
			fingerprint: this.fingerprint,
			revision: 0,
			operation: {
				id: j.operationId,
				candidate: j.candidate,
				source: source
					? {
							receiptId: source.id,
							access:
								source.origin.kind === "legacy-final" || source.origin.kind === "read-only-orphan"
									? source.origin.kind
									: "owned",
						}
					: null,
				carried: {
					F: j.roles.F?.creatorOperationId !== j.operationId ? lookup(j.roles.F) : null,
					P: null,
					T: null,
				},
			},
			receipts,
			transition: {
				eventId: await this.uuid(),
				kind: compatibility ? "compatibility-admission" : "initialize",
				fromRevision: 0,
				fromOperationId: null,
				toOperationId: j.operationId,
				acceptedJ: null,
				nextJ: JSON.stringify(j),
				targetReceiptId: null,
				survivorReceiptId: null,
			},
		};
	}
	async persist(k: ReplacementAuthority): Promise<void> {
		const raw = JSON.stringify(k);
		parseReplacementAuthority(raw, this.fingerprint, this.folder, this.spaceId);
		await acknowledgePrivate(this.context.meta, this.key, raw);
		this.value = k;
		this.raw = raw;
	}
	async plan(
		j: ReplacementJournal,
		kind: AuthorityEventKind,
		options: {
			base?: ReplacementAuthority;
			eventId?: string;
			target?: string;
			survivor?: string;
		} = {},
	): Promise<ReplacementAuthority> {
		const base = options.base ?? this.value;
		if (!base || (this.value && this.value.transition.fromRevision !== this.value.revision)) fail();
		if (this.value?.transition.kind === "remove" && kind !== "remove-clear") fail();
		if (kind === "remove-clear" && this.value?.transition.kind !== "remove") fail();
		const k: ReplacementAuthority = {
			...base,
			revision: (this.value?.revision ?? 0) + 1,
			transition: {
				eventId: options.eventId ?? (await this.uuid()),
				kind,
				fromRevision: this.value?.revision ?? 0,
				fromOperationId: this.accepted === null ? null : JSON.parse(this.accepted).operationId,
				toOperationId: j.operationId,
				acceptedJ: this.accepted,
				nextJ:
					kind === "compatibility-admission" && this.accepted !== null
						? this.accepted
						: JSON.stringify(j),
				targetReceiptId: options.target ?? null,
				survivorReceiptId: options.survivor ?? null,
			},
		};
		parseReplacementAuthority(JSON.stringify(k), this.fingerprint, this.folder, this.spaceId);
		return k;
	}
	async begin(
		j: ReplacementJournal,
		kind: AuthorityEventKind,
		options: Parameters<ReplacementAuthorityStore["plan"]>[2] = {},
	): Promise<void> {
		await this.persist(await this.plan(j, kind, options));
	}
	async settle(): Promise<void> {
		const k = this.value;
		if (!k) fail();
		const armed = k.transition.kind === "remove";
		const settled: ReplacementAuthority = {
			...k,
			transition: {
				...k.transition,
				kind: armed ? "remove" : "checkpoint",
				fromRevision: k.revision,
				fromOperationId: k.operation.id,
				acceptedJ: k.transition.nextJ,
				targetReceiptId: armed ? k.transition.targetReceiptId : null,
				survivorReceiptId: armed ? k.transition.survivorReceiptId : null,
			},
		};
		if (!armed) {
			if (k.transition.kind === "remove-clear") {
				settled.operation = { ...k.operation, carried: { ...k.operation.carried } };
				for (const role of roles)
					if (settled.operation.carried[role] === k.transition.targetReceiptId)
						settled.operation.carried[role] = null;
			}
			const j = JSON.parse(k.transition.nextJ) as ReplacementJournal;
			const needed = new Set(
				[...Object.values(j.roles), j.source]
					.filter((r): r is ReplacementReceipt => !!r)
					.map((r) => findAuthority(k, r).id),
			);
			for (const id of Object.values(settled.operation.carried)) if (id) needed.add(id);
			settled.receipts = k.receipts.filter((r) => needed.has(r.id));
		}
		await this.persist(settled);
		this.accepted = settled.transition.nextJ;
	}
}
