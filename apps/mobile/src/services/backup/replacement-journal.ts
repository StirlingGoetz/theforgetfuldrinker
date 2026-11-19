import { isWellFormedFolderReference } from "./ports.ts";
import {
	type ContentIdentity,
	REPLACEMENT_NAMES,
	REPLACEMENT_PHASES,
	type ReplacementJournal,
	type ReplacementReceipt,
} from "./replacement-types.ts";
import { RECORD_OWNED_SNAPSHOT_META_KEYS, SNAPSHOT_FORMAT_ID } from "./serializer.ts";

const object = (v: unknown): v is Record<string, unknown> =>
	typeof v === "object" && v !== null && !Array.isArray(v);
const keys = (v: Record<string, unknown>, expected: readonly string[]) =>
	Object.keys(v).length === expected.length && expected.every((key) => Object.hasOwn(v, key));
const hex = (v: unknown): v is string => typeof v === "string" && /^[a-f0-9]{64}$/.test(v);
export const validOperation = (v: unknown): v is string =>
	typeof v === "string" &&
	/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(v);
const content = (v: Record<string, unknown>) =>
	Number.isSafeInteger(v.byteLength) && (v.byteLength as number) >= 0 && hex(v.sha256);

export function utf8Length(text: string): number {
	let bytes = 0;
	for (const character of text) {
		const point = character.codePointAt(0) ?? 0;
		bytes += point <= 0x7f ? 1 : point <= 0x7ff ? 2 : point <= 0xffff ? 3 : 4;
	}
	return bytes;
}

/** Reject decoder replacement/normalization: complete readback includes the actual UTF-8 bytes. */
export function isExactUtf8(text: string, actual: Uint8Array): boolean {
	let offset = 0;
	for (const character of text) {
		let point = character.codePointAt(0) ?? 0;
		if (point >= 0xd800 && point <= 0xdfff) point = 0xfffd;
		const expected =
			point <= 0x7f
				? [point]
				: point <= 0x7ff
					? [0xc0 | (point >> 6), 0x80 | (point & 63)]
					: point <= 0xffff
						? [0xe0 | (point >> 12), 0x80 | ((point >> 6) & 63), 0x80 | (point & 63)]
						: [
								0xf0 | (point >> 18),
								0x80 | ((point >> 12) & 63),
								0x80 | ((point >> 6) & 63),
								0x80 | (point & 63),
							];
		for (const byte of expected) if (actual[offset++] !== byte) return false;
	}
	return offset === actual.length;
}
export function sameContent(a: ContentIdentity, b: ContentIdentity): boolean {
	return a.byteLength === b.byteLength && a.sha256 === b.sha256;
}

function receipt(v: unknown, name?: string): v is ReplacementReceipt {
	return (
		object(v) &&
		keys(v, ["name", "uri", "kind", "byteLength", "sha256", "creatorOperationId"]) &&
		(name === undefined
			? Object.values(REPLACEMENT_NAMES).includes(v.name as never)
			: v.name === name) &&
		typeof v.uri === "string" &&
		v.uri.trim().length > 0 &&
		v.kind === "file" &&
		content(v) &&
		(v.creatorOperationId === null || validOperation(v.creatorOperationId))
	);
}
export function parseReplacementJournal(
	raw: string,
	fingerprint: string,
	folder: unknown,
): ReplacementJournal {
	const v: unknown = JSON.parse(raw);
	if (
		!object(v) ||
		!keys(v, [
			"version",
			"operationId",
			"folder",
			"fingerprint",
			"phase",
			"candidate",
			"source",
			"roles",
			"bookkeeping",
		]) ||
		v.version !== 1 ||
		!validOperation(v.operationId) ||
		v.fingerprint !== fingerprint ||
		!isWellFormedFolderReference(v.folder) ||
		JSON.stringify(v.folder) !== JSON.stringify(folder) ||
		!REPLACEMENT_PHASES.includes(v.phase as never) ||
		typeof v.bookkeeping !== "boolean" ||
		!object(v.candidate) ||
		!keys(v.candidate, ["byteLength", "sha256"]) ||
		!content(v.candidate) ||
		(v.source !== null && !receipt(v.source)) ||
		!object(v.roles) ||
		!keys(v.roles, ["F", "P", "T"])
	) {
		throw new Error("backup replacement journal is invalid");
	}
	const uris = new Set<string>();
	for (const role of ["F", "P", "T"] as const) {
		const r = v.roles[role];
		if (r === null) continue;
		if (!receipt(r, REPLACEMENT_NAMES[role]) || uris.has(r.uri))
			throw new Error("backup replacement role is invalid");
		if (role !== "F" && r.creatorOperationId === null)
			throw new Error("backup replacement role lacks creator authority");
		uris.add(r.uri);
	}
	if (v.phase !== "completed") {
		const active = v as ReplacementJournal;
		const { F: final, P: previous, T: temp } = active.roles;
		if (
			(temp &&
				(temp.creatorOperationId !== active.operationId ||
					!sameContent(temp, active.candidate) ||
					["prepared", "protecting", "protected"].includes(active.phase))) ||
			(previous &&
				(previous.creatorOperationId === active.operationId ||
					["protected", "staging", "staged", "promoting", "repairing"].includes(active.phase)) &&
				(previous.creatorOperationId !== active.operationId ||
					active.source === null ||
					!sameContent(previous, active.source))) ||
			(final?.creatorOperationId === active.operationId &&
				!sameContent(final, active.candidate) &&
				(active.source === null || !sameContent(final, active.source)))
		)
			throw new Error("backup replacement active lineage is invalid");
	}
	if (v.phase === "completed" && (!v.bookkeeping || v.roles.F === null || v.roles.T !== null)) {
		throw new Error("backup replacement completed ledger is invalid");
	}
	if (v.phase === "completed") {
		const final = v.roles.F as ReplacementReceipt;
		const previous = v.roles.P as ReplacementReceipt | null;
		if (
			final.creatorOperationId !== v.operationId ||
			!sameContent(final, v.candidate as ContentIdentity) ||
			(v.source === null
				? previous !== null
				: !previous ||
					previous.creatorOperationId !== v.operationId ||
					!sameContent(previous, v.source as ReplacementReceipt))
		)
			throw new Error("backup replacement completed lineage is invalid");
	}
	return v as ReplacementJournal;
}

/** Complete v1 stored shape, without adding limits to producer-supported text/tags.
 * Import's separate transport/validation budgets remain owned by R2. */
export function isCompleteSnapshot(text: string): boolean {
	try {
		const v: unknown = JSON.parse(text);
		if (
			!object(v) ||
			Object.keys(v).join(",") !== "format,version,exportedAt,entryCount,entries,meta" ||
			v.format !== SNAPSHOT_FORMAT_ID ||
			v.version !== 1 ||
			typeof v.exportedAt !== "string" ||
			!Number.isFinite(Date.parse(v.exportedAt)) ||
			!Array.isArray(v.entries) ||
			v.entryCount !== v.entries.length ||
			!object(v.meta) ||
			!Object.entries(v.meta).every(
				([key, value]) =>
					RECORD_OWNED_SNAPSHOT_META_KEYS.includes(key) && typeof value === "string",
			)
		)
			return false;
		const ids = new Set<string>();
		const nullable = ["distillery", "expression", "name_override", "origin", "notes", "price_paid"];
		const sliders = ["slider_sweet_dry", "slider_light_full", "slider_smooth_punchy"];
		const fields = [
			"id",
			"type",
			...nullable,
			"flavor_tags",
			...sliders,
			"verdict",
			"logged_at",
			"activity_at",
		];
		for (const entry of v.entries) {
			if (
				!object(entry) ||
				!keys(entry, fields) ||
				typeof entry.id !== "string" ||
				!entry.id ||
				ids.has(entry.id) ||
				typeof entry.type !== "string" ||
				!entry.type.trim() ||
				!nullable.every((key) => entry[key] === null || typeof entry[key] === "string") ||
				!Array.isArray(entry.flavor_tags) ||
				!entry.flavor_tags.every((tag) => typeof tag === "string") ||
				!sliders.every(
					(key) =>
						entry[key] === null ||
						(typeof entry[key] === "number" &&
							Number.isFinite(entry[key]) &&
							entry[key] >= 0 &&
							entry[key] <= 1),
				) ||
				!["Disliked", "Fine", "Liked", "Loved"].includes(entry.verdict as string) ||
				!["logged_at", "activity_at"].every(
					(key) => typeof entry[key] === "string" && Number.isFinite(Date.parse(entry[key])),
				)
			)
				return false;
			ids.add(entry.id);
		}
		return true;
	} catch {
		return false;
	}
}
